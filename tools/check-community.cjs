// Local emulators only. No production credentials, tokens or real mailboxes.
const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const project = 'demo-aniimo'
const auth = 'http://127.0.0.1:9099'
const db = 'http://127.0.0.1:8085/v1/projects/' + project + '/databases/(default)/documents'
const id = () => randomBytes(10).toString('hex')
const credentials = () => ({ email: id() + '@example.test', password: id(), returnSecureToken: true })
async function account(method, body) {
  const res = await fetch(auth + '/identitytoolkit.googleapis.com/v1/accounts:' + method + '?key=demo-key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  assert(res.ok, method + ' ' + res.status)
  return res.json()
}
async function verify(user, login) {
  await account('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: user.idToken })
  const data = await (await fetch(auth + '/emulator/v1/projects/' + project + '/oobCodes')).json()
  await account('update', { oobCode: data.oobCodes.find((x) => x.email === login.email).oobCode })
  return account('signInWithPassword', login)
}
async function check(actor, path, method, expected, fields) {
  const headers = { 'Content-Type': 'application/json' }
  if (actor) headers.Authorization = 'Bearer ' + actor.idToken
  let target = db + '/' + path,
    body
  if (fields) {
    const { stamp = 'createdAt', ...data } = fields
    const values = Object.fromEntries(
      Object.entries(data).map(([k, v]) => [
        k,
        typeof v === 'number' ? { integerValue: v } : { stringValue: v },
      ]),
    )
    target = db + ':commit'
    const name = 'projects/' + project + '/databases/(default)/documents/' + path
    body = JSON.stringify({
      writes: [
        {
          update: { name, fields: values },
          updateTransforms: [{ fieldPath: stamp, setToServerValue: 'REQUEST_TIME' }],
        },
      ],
    })
  }
  const res = await fetch(target, { method, headers, body })
  assert.equal(
    res.status,
    expected,
    method + ' ' + path + ' received ' + res.status + ' expected ' + expected,
  )
}
async function run() {
  const login = credentials(),
    other = credentials()
  const unverified = await account('signUp', login)
  const bob = await verify(await account('signUp', other), other)
  const path = 'guides/' + id()
  const guide = {
    author: unverified.localId,
    nickname: '小麦',
    body: '先放日光灯',
    title: '鳞粉攻略',
    level: 21,
  }
  await check(null, path, 'POST', 403, guide)
  await check(unverified, path, 'POST', 403, guide)
  const alice = await verify(unverified, login)
  await check(bob, path, 'POST', 403, guide)
  await check(alice, path, 'POST', 403, { ...guide, email: login.email })
  await check(alice, path, 'POST', 403, { ...guide, title: '  ' })
  await check(alice, path, 'POST', 200, guide)
  await check(null, path, 'GET', 200)
  const saved = 'readers/' + bob.localId + '/saved/' + path.split('/')[1]
  await check(bob, saved, 'POST', 200, {})
  await check(alice, saved, 'GET', 403)
  await check(null, saved, 'GET', 403)
  await check(bob, saved, 'GET', 200)
  const like = path + '/likes/' + bob.localId
  await check(alice, like, 'POST', 403, {})
  await check(bob, like, 'POST', 200, {})
  await check(bob, like, 'POST', 403, {})
  await check(alice, like, 'DELETE', 403)
  await check(bob, like, 'DELETE', 200)
  const reply = path + '/comments/' + id()
  const message = { author: bob.localId, nickname: '可可', body: '谢谢' }
  await check(bob, reply, 'POST', 200, message)
  await check(alice, reply, 'DELETE', 403)
  await check(bob, path, 'POST', 403, { stamp: 'removedAt' })
  await check(alice, path, 'POST', 200, { stamp: 'removedAt' })
  await check(bob, reply, 'GET', 403)
  await check(bob, path + '/comments/' + id(), 'POST', 403, message)
  await check(alice, path, 'POST', 403, guide)
  console.log(
    'Verified email gates, ownership, bookmarks, duplicate likes, comments and deleted posts passed',
  )
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
