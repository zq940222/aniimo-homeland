'use strict'
// The planner works independently of Firebase, including when opened via file://.
const community = (() => {
  const settings = document.currentScript.dataset.firebase
  if (!settings || location.protocol === 'file:') return null
  const config = JSON.parse(decodeURIComponent(settings))
  const demo = config.projectId === 'demo-aniimo'
  if (demo && !['127.0.0.1', 'localhost'].includes(location.hostname)) return null
  const account = document.querySelector('#account')
  account.hidden = false
  const esc = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    )
  const button = (key, text, cls = '') =>
    `<button type="button" data-club="${key}" class="${cls}">${text}</button>`
  const date = (t) =>
    t.toDate().toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
  const path = () => location.hash.split('/')[1] || 'all'
  const valid = (id) => /^[A-Za-z0-9]{20}$/.test(id)
  let auth,
    A,
    F,
    db,
    version = 0,
    ready,
    posts = [],
    cursor,
    commentCursor
  const user = () => auth?.currentUser
  const nickname = () => user().displayName || '玩家' + user().uid.slice(0, 5)
  const verified = () => user()?.emailVerified
  const clock = () => F.serverTimestamp()
  const author = () => ({ author: user().uid, nickname: nickname(), createdAt: clock() })
  const postRef = (id) => F.doc(db, 'guides', id)
  const collection = (...args) => F.collection(db, ...args)
  const comments = (id) => collection('guides', id, 'comments')
  const saved = () => collection('readers', user().uid, 'saved')
  const mark = (kind, id) =>
    kind === 'save' ? F.doc(saved(), id) : F.doc(db, 'guides', id, 'likes', user().uid)
  const hint = (message) => `<p role="status" class="feedback">${esc(message)}</p>`
  const errorMessage = (e) =>
    ({
      'auth/email-already-in-use': '这个邮箱已注册，可以登录或重设密码。',
      'auth/invalid-credential': '邮箱或密码不匹配，请重试。',
      'auth/invalid-email': '请输入有效的邮箱地址。',
      'auth/wrong-password': '邮箱或密码不匹配，请重试。',
      'auth/user-not-found': '邮箱或密码不匹配，请重试。',
      'auth/weak-password': '密码强度不足，请使用更长的密码。',
      'auth/too-many-requests': '操作过于频繁，请稍后重试。',
      'auth/operation-not-allowed': '邮箱登录服务尚未开启。',
      'auth/network-request-failed': '无法连接登录服务，请检查网络后重试。',
      'permission-denied': '没有操作权限。请确认已验证邮箱，再刷新登录状态。',
      unavailable: '暂时无法连接攻略社区。请检查网络后重试。',
      unverified: '邮箱还未验证，请先点击邮箱里的验证链接。',
      'invalid-input': '请填写完整的内容，昵称不能包含 @ 符号。',
      delivery: '账号已创建，但验证邮件未发出。请稍后在账号页面重新发送。',
    })[e.code] || '操作未完成，请检查网络后重试。'
  function fail(code) {
    throw Object.assign(Error(code), { code })
  }
  function updateAccount() {
    account.textContent = user() ? nickname() : '登录'
    account.title = user() ? '查看账号' : '登录或注册'
  }
  async function connect() {
    const [app, login, store] = await Promise.all(
      ['app', 'auth', 'firestore-lite'].map((name) => import('./sdk/firebase-' + name + '.js')),
    )
    A = login
    F = store
    const client = app.initializeApp(config)
    auth = A.initializeAuth(client, { persistence: A.browserSessionPersistence })
    auth.languageCode = 'zh-CN'
    db = F.getFirestore(client)
    if (demo) {
      A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
      F.connectFirestoreEmulator(db, '127.0.0.1', 8085)
    }
    await auth.authStateReady()
    A.onAuthStateChanged(auth, updateAccount)
  }
  function start() {
    return (ready ??= connect().catch((e) => {
      ready = null
      throw e
    }))
  }
  function accountForm(mode) {
    const register = mode === 'register',
      reset = mode === 'reset'
    const label = register ? '注册账号' : reset ? '找回密码' : '登录'
    modal(
      ic('users-round') + label,
      `<form class="club-form" data-form="${mode}">
    ${demo ? '<p class="demo">本机测试环境 · 仅使用虚构邮箱和测试密码，邮件不会外发。</p>' : ''}
    ${register ? '<label>公开昵称<input name="nickname" autocomplete="nickname" maxlength="20" required placeholder="攻略和评论中显示的名字"></label>' : ''}
    <label>邮箱<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="name@example.com"></label>
    ${reset ? '' : `<label>密码<input name="password" type="password" autocomplete="${register ? 'new' : 'current'}-password" required minlength="${register ? 8 : 1}" placeholder="${register ? '至少 8 个字符' : '请输入密码'}"></label>`}
    <p class="hint">${register ? '邮箱用于登录和找回密码，其他玩家只会看到昵称。注册后请验证邮箱。' : reset ? '我们会向已注册的邮箱发送密码重设链接。' : '登录后可以发布攻略，也能收藏其他玩家的搭配。'}</p>
    <div role="status" class="feedback"></div>
    <button class="primary">${reset ? '发送重设邮件' : label}</button>
    <div class="club-row">${reset || register ? button('login', '返回登录') : button('register', '注册账号') + button('reset', '忘记密码？')}</div>
  </form>`,
    )
  }
  function profile(message = '') {
    if (!user()) return accountForm('login')
    modal(
      ic('users-round') + '我的账号',
      `<div class="club-form">
   <div><b>${esc(nickname())}</b><p class="hint">${esc(user().email)} · ${verified() ? '已验证' : '等待验证'}</p></div>
   ${verified() ? '<div class="club-row"><a href="#community/mine">我的攻略</a><a href="#community/saved">我的收藏</a></div>' : `<p>验证邮箱后，即可发布攻略、点赞、收藏和评论。请在邮箱里打开验证链接，再回来刷新状态。</p>${button('verified', '我已验证，刷新状态', 'primary')}${button('resend', '重新发送验证邮件')}`}
   ${hint(message)}
   ${button('logout', '退出登录', 'light-btn')}
   </div>`,
    )
  }
  function requirePlayer() {
    if (verified()) return true
    profile()
    return false
  }
  async function submitAccount(mode, form) {
    const email = form.elements.email.value.trim()
    if (mode === 'reset') {
      await A.sendPasswordResetEmail(auth, email)
      modal(
        '请查看邮箱',
        '<p>如果这个邮箱已注册，你会收到重设密码的邮件。请同时检查垃圾邮件。</p>' +
          button('login', '返回登录', 'primary'),
      )
      return
    }
    const password = form.elements.password.value
    if (mode === 'register') {
      const displayName = form.elements.nickname.value.trim()
      if (!displayName || displayName.includes('@')) fail('invalid-input')
      const { user: created } = await A.createUserWithEmailAndPassword(auth, email, password)
      try {
        await A.updateProfile(created, { displayName })
        await A.sendEmailVerification(created)
        profile('验证邮件已发送。')
      } catch {
        profile(errorMessage({ code: 'delivery' }))
      }
    } else {
      await A.signInWithEmailAndPassword(auth, email, password)
      if (verified()) dialog.close()
      else profile()
    }
    updateAccount()
    if (view === 'community') render()
  }
  function compose() {
    if (!requirePlayer()) return
    modal(
      ic('book-open') + '发布攻略',
      `<form class="club-form" data-form="post">
   <label>标题<input required name="title" maxlength="60" placeholder="例如 21 级虹光阵容怎么兼顾住宅"></label>
   <label>家园等级<select name="level">${levels()
     .map((i) => `<option value="${i}" ${level === i ? 'selected' : ''}>Lv. ${i}</option>`)
     .join('')}</select></label>
   <label>正文<textarea name="body" required rows="7" maxlength="6000" placeholder="写下生产搭配、性格选择和实测收益…"></textarea></label>
   <small>以「${esc(nickname())}」公开发布，请勿填写联系方式等私人信息。</small>
   <div class="feedback" role="status"></div><button class="primary">发布攻略</button></form>`,
    )
  }
  function postCard(snap) {
    const data = snap.data()
    if (!data?.createdAt)
      return `<div class="club-card"><span class="hint">这篇攻略已被作者删除。</span>${button('unsave/' + snap.id, '取消收藏')}</div>`
    return `<a class="club-card" href="#community/${snap.id}"><div class="club-by"><span class="club-level">Lv. ${data.level}</span>${esc(data.nickname)} · ${date(data.createdAt)}</div>
   <h3>${esc(data.title)}</h3><p>${esc(data.body.slice(0, 160))}</p></a>`
  }
  const tabs = { all: '最新攻略', mine: '我的攻略', saved: '我的收藏' }
  const toolbar = () =>
    `<div class="club-tabs">${Object.entries(tabs)
      .map(
        ([key, label]) =>
          `<a href="#community${key === 'all' ? '' : '/' + key}" ${path() === key ? 'aria-current="page"' : ''}>${label}</a>`,
      )
      .join('')}</div>`
  const empty = (msg) => `<div class="club-empty">${ic('book-open', 36)}<p>${msg}</p></div>`
  async function feed(key, more = false) {
    const token = version
    if (key !== 'all' && !verified()) {
      $('#club-body').innerHTML =
        empty('登录并验证邮箱后，即可查看' + tabs[key] + '。') +
        button('account', user() ? '查看账号' : '登录或注册', 'primary')
      return
    }
    const perPage = 12
    const constraints = [F.limit(perPage)]
    if (key === 'mine') constraints.push(F.where('author', '==', user().uid))
    else constraints.push(F.orderBy('createdAt', 'desc'))
    if (more && cursor) constraints.push(F.startAfter(cursor))
    const result = await F.getDocs(F.query(key === 'saved' ? saved() : collection('guides'), ...constraints))
    const items =
      key === 'saved' ? await Promise.all(result.docs.map((r) => F.getDoc(postRef(r.id)))) : result.docs
    if (version !== token || view !== 'community') return
    cursor = result.docs.at(-1)
    posts = more ? posts.concat(items) : items
    $('#club-body').innerHTML =
      (posts.length
        ? posts.map(postCard).join('')
        : empty(
            {
              all: '还没有玩家发布攻略。来分享你的第一套家园搭配吧！',
              mine: '你还没有发布过攻略。',
              saved: '打开喜欢的攻略，点击收藏就能在这里找到。',
            }[key],
          )) + (result.size === perPage ? button('more', '加载更多', 'light-btn') : '')
  }

  async function loadComments(id, more = false) {
    const token = version
    const q = [F.orderBy('createdAt', 'desc'), F.limit(20)]
    if (more && commentCursor) q.push(F.startAfter(commentCursor))
    const result = await F.getDocs(F.query(comments(id), ...q))
    if (token !== version || view !== 'community') return
    commentCursor = result.docs.at(-1)
    const html = result.docs
      .map((item) => {
        const c = item.data()
        return `<div class="comment"><div class="club-by">${esc(c.nickname)} · ${date(c.createdAt)}
    ${c.author === user()?.uid ? button('removeComment/' + esc(item.id), '删除', 'remove') : ''}</div>
    <div class="prose">${esc(c.body)}</div></div>`
      })
      .join('')
    $('#comments-more').innerHTML =
      result.size === 20 ? button('moreComments', '查看更多评论', 'light-btn') : ''
    if (more) $('#comments').insertAdjacentHTML('beforeend', html)
    else $('#comments').innerHTML = html || '<p class="hint">还没有评论。</p>'
  }
  async function article(id) {
    const token = version
    const data = (await F.getDoc(postRef(id))).data()
    if (token !== version || view !== 'community') return
    if (!data?.createdAt) {
      $('#club-body').innerHTML = empty('攻略不存在或已删除。')
      return
    }
    const [likes, liked, bookmarked] = await Promise.all([
      F.getCount(collection('guides', id, 'likes')),
      verified() ? F.getDoc(mark('like', id)) : null,
      verified() ? F.getDoc(mark('save', id)) : null,
    ])
    if (token !== version || view !== 'community') return
    const active = liked?.exists(),
      isSaved = bookmarked?.exists()
    $('#club-body').innerHTML =
      `<article><div class="club-by"><span class="club-level">Lv. ${data.level}</span>${esc(data.nickname)} · ${date(data.createdAt)}${data.author === user()?.uid ? button('remove', '删除攻略', 'remove') : ''}</div>
   <h2>${esc(data.title)}</h2><div class="prose">${esc(data.body)}</div>
   <div class="club-tools">
     ${button('like', ic('hand-heart') + (active ? '已赞' : '点赞') + ' ' + likes.data().count, active ? 'chosen' : '')}
     ${button('save', ic('sparkle') + (isSaved ? '已收藏' : '收藏'), isSaved ? 'chosen' : '')}
     ${button('share', ic('move-up-right') + '转发')}</div></article>
   <h3>评论</h3>
   ${verified() ? `<form data-form="comment" class="club-form"><textarea required maxlength="600" name="body" rows="2" placeholder="分享你的搭配或提问…" aria-label="写评论"></textarea><div class="club-row"><div role="status" class="feedback"></div><button class="primary">发布评论</button></div></form>` : button('account', user() ? '验证邮箱后发表评论' : '登录后发表评论', 'light-btn')}
   <div id="comments"></div><div id="comments-more"></div>`
    await loadComments(id)
  }
  async function render() {
    const token = ++version,
      key = path()
    const inPost = valid(key)
    $('.controls').innerHTML =
      button('compose', ic('book-open') + '发布攻略', 'primary') +
      (demo ? '<span class="demo">本机模拟 · 无真实邮件</span>' : '')
    $('#content').innerHTML =
      `<section class="panel club">${inPost ? '<a class="back" href="#community">← 返回玩家攻略</a>' : toolbar()}<div class="feedback" role="status" id="community-status"></div><div id="club-body" aria-live="polite">正在读取攻略…</div></section>`
    try {
      await start()
      if (token !== version || view !== 'community') return
      if (inPost) await article(key)
      else await feed(Object.hasOwn(tabs, key) ? key : 'all')
    } catch (e) {
      if (token === version && view === 'community')
        $('#club-body').innerHTML = empty(errorMessage(e)) + button('retry', '重新加载', 'primary')
    }
  }
  function notify(message) {
    const status = dialog.open ? $('dialog .feedback') : $('#community-status')
    if (status) status.textContent = message
    else modal('账号服务', hint(message))
  }
  async function share() {
    const url = location.href,
      title = $('article h2').textContent
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch (e) {
        if (e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      notify('链接已复制，可以转发给好友。')
    } catch {
      modal('转发攻略', `<p>复制链接分享给好友</p><input class="share-link" readonly value="${esc(url)}">`)
      $('.share-link').select()
    }
  }
  async function handle(key, b) {
    const [action, arg] = key.split('/')
    if (action === 'share') return share()
    await start()
    const id = path()
    switch (action) {
      case 'account':
        return profile()
      case 'login':
      case 'register':
      case 'reset':
        return accountForm(action)
      case 'logout':
        await A.signOut(auth)
        dialog.close()
        if (view === 'community') render()
        return
      case 'resend':
        await A.sendEmailVerification(user())
        return profile('验证邮件已发送，请留意收件箱。')
      case 'verified':
        await A.reload(user())
        await A.getIdToken(user(), true)
        if (!verified()) fail('unverified')
        dialog.close()
        if (view === 'community') render()
        return
      case 'compose':
        return compose()
      case 'retry':
        return render()
      case 'more':
        return feed(id, true)
      case 'moreComments':
        return loadComments(id, true)
      case 'like':
      case 'save': {
        if (!requirePlayer()) return
        const ref = mark(action, id),
          was = b.classList.contains('chosen')
        if (was) await F.deleteDoc(ref)
        else await F.setDoc(ref, { createdAt: clock() })
        b.classList.toggle('chosen', !was)
        if (action === 'like') {
          const count = Number(b.textContent.split(' ').at(-1))
          b.innerHTML = ic('hand-heart') + (was ? '点赞' : '已赞') + ' ' + Math.max(0, count + (was ? -1 : 1))
        } else b.innerHTML = ic('sparkle') + (was ? '收藏' : '已收藏')
        return
      }
      case 'unsave':
        await F.deleteDoc(mark('save', arg))
        return render()
      case 'remove':
      case 'removeComment': {
        const label = arg ? '评论' : '攻略'
        return modal(
          '删除' + label,
          `<p>删除后无法恢复，确定要删除这条${label}吗？</p><div class="feedback" role="status"></div>${button('confirmDelete/' + (arg || ''), '确定删除', 'primary')}`,
        )
      }
      case 'confirmDelete':
        if (arg) await F.deleteDoc(F.doc(comments(id), arg))
        else await F.setDoc(postRef(id), { removedAt: clock() })
        dialog.close()
        if (arg) await loadComments(id)
        else location.hash = 'community'
    }
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-club]')
    if (!b || b.disabled) return
    b.disabled = true
    try {
      await handle(b.dataset.club, b)
    } catch (error) {
      notify(errorMessage(error))
    } finally {
      b.disabled = false
    }
  })
  document.addEventListener('submit', async (e) => {
    const form = e.target,
      mode = form.dataset.form
    if (!mode) return
    e.preventDefault()
    const submit = form.querySelector('.primary')
    if (submit.disabled) return
    submit.disabled = true
    const msg = form.querySelector('.feedback')
    msg.textContent = '正在提交…'
    try {
      if (mode === 'post' || mode === 'comment') {
        if (!requirePlayer()) return
        const body = form.elements.body.value.trim()
        if (!body) fail('invalid-input')
        if (mode === 'comment') {
          const id = path()
          await F.addDoc(comments(id), { body, ...author() })
          msg.textContent = '已发布'
          form.reset()
          if (form.isConnected) await loadComments(id)
        } else {
          const title = form.elements.title.value.trim()
          if (!title) fail('invalid-input')
          const doc = await F.addDoc(collection('guides'), {
            body,
            title,
            level: Number(form.elements.level.value),
            ...author(),
          })
          dialog.close()
          location.hash = 'community/' + doc.id
        }
      } else await submitAccount(mode, form)
    } catch (error) {
      msg.textContent = errorMessage(error)
    } finally {
      submit.disabled = false
    }
  })
  document.addEventListener('click', (e) => {
    if (e.target.closest('dialog a[href^="#community"]')) dialog.close()
  })
  start().catch(() => {})
  return { render }
})()
