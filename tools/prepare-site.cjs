// Only ship the public site and the Firebase Web app's public identifiers.
const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const local = process.argv.includes('--emulators')
const out = local ? '_preview' : '_site'
const config = local
  ? {
      projectId: 'demo-aniimo',
      apiKey: 'demo-key',
      authDomain: 'demo-aniimo.firebaseapp.com',
      appId: 'demo-aniimo',
    }
  : JSON.parse(process.env.FIREBASE_WEB_CONFIG || 'null')
const version = '13.5.1'
const hashes = {
  'firebase-app': '5e91c45ba27eba8764731a071d7892413bd3aede7d5ea3ad718bbb82c61b9115',
  'firebase-auth': 'ff4b1670d5e7b94fb34f9cb5e74268bba34cbc7c3820898ff5c50dd7afeac2a7',
  'firebase-firestore-lite': 'ef7cd75a1347fd49b53c2e77c6f941b2e1b5ec1a8319bf80ac979ea3202f8fb9',
}
fs.mkdirSync(out, { recursive: true })
for (const path of [
  'style.css',
  'app.js',
  'atlas.js',
  'battle-data.js',
  'atlas-data.js',
  'atlas.css',
  'community.js',
  'community.css',
  'machine-data.js',
  'machines.js',
  'simulator.js',
  'homeland.js',
  'guide-data.js',
  'symbols.js',
  'assets',
  'licenses',
])
  fs.cpSync(path, out + '/' + path, { recursive: true })
let html = fs.readFileSync('index.html', 'utf8')
if (config) {
  const allowed = {}
  for (const key of ['projectId', 'apiKey', 'authDomain', 'appId']) {
    if (typeof config[key] !== 'string' || !/^[a-zA-Z0-9.:_-]+$/.test(config[key]))
      throw Error('Invalid Firebase Web config field ' + key)
    allowed[key] = config[key]
  }
  if (
    !local &&
    (config.private_key || config.projectId.startsWith('demo-') || !config.apiKey.startsWith('AIza'))
  )
    throw Error('Use Firebase Web settings, never a service-account key')
  const url = 'https://www.gstatic.com/firebasejs/' + version + '/'
  fs.mkdirSync(out + '/sdk', { recursive: true })
  for (const [file, hash] of Object.entries(hashes)) {
    const name = file + '.js'
    const src = process.env.FIREBASE_SDK_DIR
      ? fs.readFileSync(process.env.FIREBASE_SDK_DIR + '/' + name)
      : execFileSync('curl', ['-fsSL', '--retry', '4', '--retry-all-errors', url + name])
    if (createHash('sha256').update(src).digest('hex') !== hash)
      throw Error('Firebase SDK checksum mismatch: ' + name)
    fs.writeFileSync(
      out + '/sdk/' + name,
      src.toString().replaceAll(url + 'firebase-app.js', './firebase-app.js'),
    )
  }
  html = html.replace(
    'data-firebase=""',
    'data-firebase="' + encodeURIComponent(JSON.stringify(allowed)) + '"',
  )
}
fs.writeFileSync(out + '/index.html', html)
console.log('Prepared', out, local ? '(emulators)' : config ? '(Firebase)' : '(offline planner)')
