'use strict'
const { plans, pets, items, icons, upgrades } = GUIDE
const $ = (sel) => document.querySelector(sel)
const views = {
  plan: ['house', '生产规划'],
  sim: ['layout-grid', '家园模拟器'],
  team: ['paw-print', '工作伊莫'],
  upgrade: ['circle-arrow-up', '升级清单'],
  dex: ['book-open', '伊莫图谱'],
  ...(community ? { community: ['book-open', '玩家攻略'] } : {}),
}
const ic = (name, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SYMBOLS[name]}</svg>`
const img = (id, cls = '') => `<img class="${cls}" src="assets/icons/${icons[id]}" alt="">`
const btn = (action, label, cls = '', extra = '') =>
  `<button class="${cls}" data-action="${action}" ${extra}>${label}</button>`
const num = (n, d = 0) => (n || 0).toLocaleString('zh-CN', { maximumFractionDigits: d })
const short = (n) => (n >= 10000 ? num(n / 10000, 2) + '万' : num(n))
const storage = {
  get(key) {
    try {
      return localStorage.getItem('aniimo:' + key)
    } catch {
      return null
    }
  },
  set(key, v) {
    try {
      localStorage.setItem('aniimo:' + key, v)
    } catch {}
  },
}
let level = Math.max(1, Math.min(25, parseInt(storage.get('level')) || 21))
let preferGrowers = storage.get('ordinaryFields') !== '0'
let rainbow = storage.get('mode') !== '0',
  hours = 24,
  filter = '全部',
  p,
  view
const dialog = $('dialog')
const total = (arr) => arr.reduce((a, b) => a + b, 0)
const name = (l) => l.variant + items[l.id]
const levels = () => Array.from({ length: 25 }, (_, i) => i + 1)
const diamond = '<i class="prism"></i>'
const face = (id) =>
  `<span class="face ${pets[id].prism ? 'rare' : ''}">${img(id)}${pets[id].prism ? diamond : ''}</span>`
const workers = () => total(p.members.map((m) => m.count)) + p.haul
function controls() {
  $('.controls').innerHTML = `<div class="level">
  ${btn('less', ic('chevron-left'), 'step', 'aria-label="上一级" ' + (level === 1 ? 'disabled' : ''))}
  ${btn('levels', `家园等级 <b>Lv. ${level}</b> ${ic('chevron-down', 16)}`, 'choice', 'aria-haspopup="dialog"')}
  ${btn('more', ic('chevron-right'), 'step', 'aria-label="下一级" ' + (level === 25 ? 'disabled' : ''))}</div>
  ${
    level === 1 || view === 'upgrade'
      ? ''
      : `<div class="switch">
  ${btn('rainbow', diamond + (preferGrowers ? '加工虹光优先' : '虹光优先'), rainbow ? 'on' : '', 'aria-pressed="' + rainbow + '"')}
  ${btn('normal', ic('paw-print', 16) + '普通伊莫', !rainbow ? 'on' : '', 'aria-pressed="' + !rainbow + '"')}</div>`
  }${level > 1 && view !== 'upgrade' ? btn('fieldmode', ic(preferGrowers ? 'circle-check' : 'sprout', 16) + '普通种植预设', 'field-mode', 'aria-pressed="' + preferGrowers + '"') : ''}`
}
function heading(icon, title, right = '') {
  return `<div class="head"><h2>${ic(icon, 22)}${title}</h2>${right}</div>`
}
function crops() {
  const crops = p.lines.filter((l) => l.crop)
  const count = (f) => total(crops.filter((l) => l.facility === f).map((l) => l.qty))
  return `<section class="panel crop-panel">
  ${heading('sprout', '种植安排', `<span class="muted">农田 <b>${count('农田')}</b> 块 <i></i> 林地 <b>${count('林地')}</b> 块</span>`)}
  <div class="crops" style="--n:${crops.length === 6 ? 3 : crops.length === 5 ? 5 : Math.min(crops.length, 4)}">${crops
    .map((l) =>
      btn(
        'line-' + p.lines.indexOf(l),
        `<span class="field">${l.facility}</span>${img(l.id)}
    <strong>${name(l)}</strong><b>${l.qty} <small>块</small></b>
    <span class="climate">${climate(l.zone)}</span><small class="harvest">${GUIDE.crops[l.key].needs.includes('暗') ? '暗系收割' : '草系采集'}</small>`,
        'crop ' + (l.facility === '农田' ? 'farm' : 'wood'),
      ),
    )
    .join('')}</div>
  ${
    p.freed !== undefined
      ? `<a class="field-summary" href="#team">${ic('sprout', 16)} ${
          p.members
            .filter((m) => m.farm && !m.farm.reserve)
            .map(
              (m) =>
                (pets[m.id].form === '基础' ? '' : pets[m.id].form + ' · ') +
                pets[m.id].name +
                ' × ' +
                m.count,
            )
            .join('、') || '由其他岗位兼顾'
        } · 查看分工 ${ic('chevron-right', 14)}</a>`
      : ''
  }
  <div class="devices">${ic('droplet', 16)} 全部浇水 ${p.devices.map((d) => `<i></i>${ic(d.zone === '供电' ? 'zap' : d.zone === '光照' ? 'sun' : d.zone.includes('−') ? 'snowflake' : 'flame', 16)} ${d.name} × ${d.count}`).join('')}</div>
  </section>`
}
function climate(zone) {
  let type = !zone ? 'leaf' : zone === '光照' ? 'sun' : zone.includes('−') ? 'snowflake' : 'flame'
  return `<span class="${type}">${ic(type, 14)} ${zone || '常温'}</span>`
}
const eventSeedNote = `<aside class="event-seed-note">${ic('info', 20)}
  <div><strong>收益未含活动种子成本和产出</strong>请按当期活动自行调整种植安排。</div></aside>`
function readyTime(h) {
  if (!h) return '已备齐'
  if (!Number.isFinite(h)) return '当前无法备齐'
  return h >= 24 ? '约 ' + num(h / 24, 1) + ' 天' : '约 ' + num(Math.ceil(h * 10) / 10, 1) + ' 小时'
}
function stockForecast(run, period) {
  const progress = upgradeProgress(run, level + 1, storage.get)
  const supplies = Object.entries(run.kept).map(
    ([id, n]) => '<span>' + items[id] + ' × ' + num(n * period, 2) + '</span>',
  )
  const materials =
    progress?.rows.slice(1) || [4010173, 4010178].map((id) => ({ id, rate: run.stock[id] || 0 }))
  return `<div class="reserves">
    <b>${progress ? '升至 Lv.' + (level + 1) + ' · ' + (progress.hours && isFinite(progress.hours) ? '备齐需' : '') + readyTime(progress.hours) : '满级建材储备'}</b>
    ${materials.map(({ id, rate, gap }) => `<div>${img(id)}${items[id]} +${num(rate * period, 2)}${gap != null ? '<span>' + (gap ? '缺 ' + num(gap) : '已足够') + '</span>' : ''}</div>`).join('')}
    ${progress ? `<a href="#upgrade">${progress.hours ? '受限于' + progress.limiting.map((id) => items[id]).join('、') + ' · ' : ''}调整升级库存 →</a>` : ''}
    <small>${period} 小时自留 · ${supplies.join(' ')}</small>
  </div>`
}
function earning() {
  return `<section class="earn">
    <div class="head"><h2>${ic('coins', 22)}预计收益</h2><div class="period">${[1, 24].map((t) => btn('hours-' + t, t === 1 ? '每小时' : '每天', t === hours ? 'on' : '')).join('')}</div></div>
    <div class="money">${img(1010, 'home-coin')}${num(p.net * hours)} <small>家园币</small></div>
    <div class="balance"><span>销售额 <b>${short((p.net + p.seed) * hours)}</b></span><span>种子支出 <b>−${short(p.seed * hours)}</b></span></div>
    ${stockForecast(simulate(p, fresh(p), GUIDE.crops), hours)}
    ${eventSeedNote}
    ${btn('income', '查看收支明细' + ic('chevron-right', 15), 'ledger')}
  </section>`
}
function playRule(l) {
  const condition =
    l.id === 4001049
      ? ' · 推荐温暖 +1，常温约八成效率'
      : l.id === 4001042
        ? ' · 需要日光灯覆盖，无光停产'
        : ''
  return '仅限' + l.familyName + '家族' + condition
}
function work(i) {
  let list = p.lines.filter((l) => l.staff.includes(i))
  let fields = p.members[i].farm || list.some((l) => l.crop) ? ['种植区'] : []
  const sites = [
    ...new Set([
      ...fields,
      ...list
        .filter((l) => !l.crop)
        .map((l) => (l.familyName ? l.facility + '（' + items[l.id] + '）' : l.facility)),
      ...p.devices.filter((d) => d.staff.includes(i)).map((d) => d.name),
    ]),
  ]
  return sites.join('、')
}
function member(i, full = false) {
  const m = p.members[i],
    a = pets[m.id]
  return btn(
    'pet-' + i,
    `${face(m.id)}<span class="petinfo"><strong>${a.name} ${a.prism ? '<em>虹光</em>' : a.form !== '基础' ? '<small>' + a.form + '</small>' : ''}</strong>
  <span>${work(i)}</span>${trait(i, m.id, full)}${full ? `<span class="skills">${m.jobs.map((j) => j + ' Lv.' + a.skills[j]).join(' · ')}</span>` : ''}</span>
  <b>× ${m.count}</b>${ic('chevron-right', 15)}`,
    'member',
  )
}
function team(full = false) {
  const summary = `<span class="muted"><b>${workers()}</b> / ${p.cap} 只</span>`
  return `<section class="panel ${full ? 'full' : ''}">${heading('paw-print', '推荐伊莫', summary)}
    ${full ? `<p class="hint">每行是一组岗位，同名伊莫的数量需要相加。${p.haul ? '另留 1 只擅长搬运的伊莫，已计入总数。' : '由水系或土系伊莫兼任搬运。'}性格含对应字母时，该设施工作速度可提高 20%。兼岗冲突按工时较长的设施优先，点击头像查看分工。</p>` : ''}
    ${full ? prismDirectory() : ''}
    ${full ? farmBoard(simulate(p, fresh(p), GUIDE.crops).farm, false) : ''}<div class="members">${p.members
      .slice(0, full ? undefined : 6)
      .map((_, i) => member(i, full))
      .join('')}</div>
    ${full ? '' : '<a class="all" href="#team">查看全部岗位 ' + ic('arrow-right', 16) + '</a>'}</section>`
}
function production() {
  const list = p.lines.filter((l) => !l.crop).sort((a, b) => b.sale - a.sale)
  const filters = ['全部', '可出售', '仅供生产', '升级与自留']
  const filtered = list.filter(
    (l) =>
      filter === '全部' ||
      (filter === '可出售'
        ? l.sell > 0
        : filter === '升级与自留'
          ? !l.price || p.keep[l.id] || l.side
          : l.sell === 0),
  )
  return `<section class="panel production">
    ${heading('factory', '生产清单', `<div class="filters">${filters.map((f) => btn('filter-' + f, f, f === filter ? 'on' : '')).join('')}</div>`)}
    <div class="row columns"><span>推荐产物</span><span>生产设施</span><span>用电 / 伊莫</span><span>${hours === 1 ? '每小时' : '每日'}产量</span><span></span></div>
    ${
      filtered
        .map((l) => {
          const a = p.members[l.staff[0]]
          return btn(
            'line-' + p.lines.indexOf(l),
            `<span class="product">${img(l.id)}<strong>${name(l)}</strong></span>
        <span class="machine"><span>${l.facility} × ${l.qty}</span>${l.mbti ? `<small>性格 ${l.mbti}</small>` : l.watts ? `<small>${l.watts * l.qty} W</small>` : ''}</span>
        <span class="assigned">${a ? face(a.id) + pets[a.id].name : ic('zap', 16) + '电力模式'}</span>
        <b>${num(l.rate * hours, 1)}</b>${ic('chevron-right', 16)}`,
            'row',
          )
        })
        .join('') || '<p class="hint">当前方案没有这类产物。</p>'
    }</section>`
}
function render() {
  const page = location.hash.slice(1).split('/')[0]
  view = Object.hasOwn(views, page) ? page : 'plan'
  p = selectPlan()
  const title = {
    plan: '家园生产规划',
    sim: '家园模拟器',
    team: '工作伊莫搭配',
    upgrade: '房车升级清单',
    dex: '伊莫图谱与配队',
    community: '玩家攻略',
  }[view]
  document.title = title + ' · 伊莫家园攻略'
  $('nav').innerHTML = Object.entries(views)
    .map(
      ([key, [icon, label]]) =>
        `<a href="#${key}" ${view === key ? 'aria-current="page"' : ''}>${ic(icon)}${label}</a>`,
    )
    .join('')
  $('#help').innerHTML = ic('circle-help') + '数据说明'
  $('h1').textContent = title
  if (view === 'dex') {
    $('#allocation').innerHTML = ''
    Atlas.render()
    return
  }
  if (view === 'community') {
    $('#allocation').innerHTML = ''
    community.render()
    return
  }
  controls()
  let content
  if (view === 'upgrade') content = upgrade()
  else if (level === 1)
    content =
      `<section class="panel full">${heading('sprout', '从四块农田开始')}<div class="material">${img(4001000)}<strong>小麦 × 4 块</strong></div><p>先手动播种、浇水并收割。完成房车引导，准备 140 家园币和 3 个木块，升到 2 级后可安排 8 只伊莫。</p>${btn('more', '查看 2 级配置 ' + ic('arrow-right'), 'primary')}</section>` +
      (view === 'sim'
        ? `<section class="panel full">${heading('factory', '生产设备')}${machineBoard(null)}</section>`
        : '')
  else
    content =
      (level > 22
        ? `<div class="notice">Lv. ${level} 沿用 22 级产线，名额、口粮和升级需求按本级计算。<a href="#upgrade">查看升级需求 →</a></div>`
        : '') +
      (view === 'sim'
        ? simView()
        : view === 'team'
          ? team(true)
          : `<div class="dashboard">${crops()}${earning()}${production()}${team()}</div>`)
  $('#content').innerHTML = content
  if (view !== 'sim' || !p) paintAllocation()
}

function upgrade() {
  if (level === 25)
    return `<section class="panel full">${heading('circle-check', '已达到本赛季房车等级上限')}<p>可切换到之前的等级查看材料需求。</p><a href="#plan">查看生产方案 →</a></section>`
  const target = level + 1,
    u = upgrades[target]
  const req = {
    21: '宜居值 22,000，达到开拓者 I 并完成对应房车任务',
    22: '宜居值 24,000，40 块 8 级农田和 4 口水井',
    23: '宜居值 26,000，42 块农田和 21 块林地',
    24: '宜居值 28,000，21 块 7 级林地和 2 座花舞风车',
    25: '宜居值 30,000，44 块农田和 22 块林地',
  }
  return `<section class="panel full">${heading('circle-arrow-up', `Lv. ${level} → Lv. ${target}`, ic('clock-3') + ' ' + (u.secs >= 3600 ? num(u.secs / 3600, 1) + ' 小时' : u.secs / 60 + ' 分钟'))}
    <p class="hint">${req[target] || '本页列出升级费用和材料，任务和设施条件请核对房车界面。'}</p>
    <div class="materials">${[[0, u.coin], ...u.mats]
      .map(([id, n]) => {
        const key = target + '-' + id
        return `<article class="stock"><div class="material">${img(id || 1010)}<strong>${id ? items[id] : '家园币'}</strong></div>
      ${['需要', '已有']
        .map((label, index) => {
          const k = key + '-' + index
          return `<label>${label}<input type="number" min="0" step="1" inputmode="numeric" data-key="${k}" value="${Number(storage.get(k) ?? (index ? 0 : n))}"></label>`
        })
        .join('')}<output></output></article>`
      })
      .join('')}</div>
    ${target === 21 || target === 22 ? `<p class="notice">微晶矿板有两种记录。Aniimo Camp 为 ${num(u.mats[1][1])}，Aniimo Wiki 为 ${target === 21 ? '3,720' : '10,580'}。请按游戏面板修改「需要」数量。</p>` : ''}
    ${target >= 23 ? '<p>每个仿木骨架需要 4 个致密木构件，每个陶晶结构件需要 4 块微晶矿板。</p>' : ''}
    ${p ? '<p class="notice" id="ready"></p>' : ''}
    <div class="bottom">修改自动保存在本机 ${btn('reset', '恢复本级默认值', 'primary')}</div></section>`
}
function remaining() {
  const ready = $('#ready')
  const progress = ready && upgradeProgress(simulate(p, fresh(p), GUIDE.crops), level + 1, storage.get)
  if (progress)
    ready.textContent =
      '按当前生产预设，' +
      (progress.hours
        ? readyTime(progress.hours) + '备齐，受限于' + progress.limiting.map((id) => items[id]).join('、')
        : '升级费用和材料已备齐') +
      '。不含升级施工时间、任务和宜居值。'
  document.querySelectorAll('.stock').forEach((el, i) => {
    const [need, have] = [...el.querySelectorAll('input')].map((i) => Math.max(0, Math.floor(+i.value || 0)))
    const row = progress?.rows[i]
    el.querySelector('output').textContent =
      (need > have ? '还差 ' + num(need - have) : '已备齐') +
      (row ? ' · 每天 +' + num(row.rate * 24, 2) + (row.gap ? ' · ' + readyTime(row.hours) : '') : '')
  })
}
function modal(title, body) {
  $('#details').innerHTML =
    `<div class="head"><h2 id="dialogtitle">${title}</h2>${btn('close', ic('x', 20), 'close', 'aria-label="关闭"')}</div>${body}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('.close').focus()
}
function detail(i) {
  const l = p.lines[i],
    links = p.lines.filter((x) => x.ingredients.some(([id]) => id === l.id || id === l.side?.[0]))
  modal(
    img(l.id) + name(l),
    `<div class="desc">${l.facility} Lv.${l.level} 以上 × ${l.qty} ${l.mod ? ' · ' + l.mod : ''}
  <br>${l.zone || l.crop ? climate(l.zone) : ''} ${l.crop ? farmTasks(GUIDE.crops[l.key]) : l.skill === '电力' ? '启用电力模式 · ' + l.watts + ' W / 台' : '能力 · ' + l.skill + ' · 性格 ' + (l.mbti || '不限')}</div>
  ${l.familyName ? '<p class="hint">' + playRule(l) + '</p>' : ''}
  <h3>单次配方</h3><div class="recipe">${l.ingredients.map(([id, n]) => `<span>${icons[id] ? img(id) : ''}${items[id]} × ${n}</span>`).join(' + ') || '直接采集'} ${ic('arrow-right', 15)} <span>${img(l.id)} ${items[l.id]} × ${l.output}</span>${l.side ? ' + <span>' + img(l.side[0]) + items[l.side[0]] + ' × ' + l.side[1] + '</span>' : ''}</div>
  <h3>${hours === 1 ? '每小时' : '每日'}产出去向</h3>
  <p>产出 ${num(l.rate * hours, 1)} · 可售 ${num(l.sell * hours, 1)} · 预留口粮 ${num(l.food * hours, 1)}${p.keep[l.id] ? ' · 自留目标 ' + num((p.keep[l.id] * hours) / 24, 2) : ''}<br>预计销售额 ${img(1010, 'home-coin')}${num(l.sale * hours)} 家园币</p>
  ${links.length ? '<h3>继续加工</h3>' + links.map((x) => btn('line-' + p.lines.indexOf(x), img(x.id) + name(x) + ic('chevron-right', 15), 'linked')).join('') : ''}
  ${l.staff.length ? '<h3>可参与的岗位</h3>' + l.staff.map((j) => member(j)).join('') : '<p>由发电机供电，设备无需单独安排伊莫。</p>'}`,
  )
}
function pet(i) {
  const m = p.members[i],
    a = pets[m.id]
  modal(
    face(m.id) + a.name + ' · ' + a.form + '形态',
    `<p>本组安排 <b>${m.count} 只</b>，负责${work(i)}。</p>
  <div class="recipe">${Object.entries(a.skills)
    .map(([j, v]) => `<span>${j} Lv.${v}</span>`)
    .join('')}</div>
  <p>${trait(i, m.id, true)} ${p.lines.some((l) => l.mbti && l.staff.includes(i)) ? '性格含推荐字母时，对应设施工作速度 +20%。兼岗冲突时优先匹配预计工时较长的岗位。' : '本组岗位没有性格加成，可优先看工作能力。'}</p><h3>可参与的生产</h3>${
    p.lines
      .filter((l) => l.staff.includes(i))
      .map((l) =>
        btn(
          'line-' + p.lines.indexOf(l),
          img(l.id) + name(l) + (l.mbti ? ' · 性格 ' + l.mbti : '') + ic('chevron-right', 14),
          'linked',
        ),
      )
      .join('') || '<p>负责环境或供电设施，建议把伊莫锁定到对应设备。</p>'
  }
  ${prismBackups(i)}
  <button class="ax-link" data-atlas="pet/${m.id}">查看伊莫图谱与配队 ${ic('chevron-right', 14)}</button>
  <p class="hint">同一种伊莫可能分配在多组岗位。优先保证高负荷设施有人工作，再安排空闲时间兼岗。</p>`,
  )
}
function income() {
  modal(
    '预计收支 · ' + (hours === 1 ? '每小时' : '每天'),
    `<p>扣除加工用料、口粮和自留后，仅出售有家园币售价的余量。</p>
    ${p.lines
      .filter((l) => l.sell > 0)
      .sort((a, b) => b.sale - a.sale)
      .map(
        (l) =>
          `<div class="sale">${img(l.id)} ${items[l.id]} × ${num(l.sell * hours, 1)}<b>${img(1010, 'home-coin')}+${num(l.sale * hours)}</b></div>`,
      )
      .join('')}
    <div class="sale">购买种子<b>${img(1010, 'home-coin')}−${num(p.seed * hours)}</b></div>
    <div class="sale">预计净收入<b>${img(1010, 'home-coin')}${num(p.net * hours)} 家园币</b></div>
    <p class="hint">口粮预留量（约）　${
      p.lines
        .filter((l) => l.food)
        .map((l) => items[l.id] + ' × ' + num(l.food * hours, 2))
        .join('、') || '无'
    }。小数为连续生产均值，分项四舍五入。</p>`,
  )
}
function help() {
  modal(
    '数据说明',
    `<h3>方案如何计算</h3><p>先保障升级材料、家园币和日常自留，按备齐下一级所需时间优化，再提高家园币净收入。默认设施、模组与地块升至当级上限，作物持续浇水，按满员预留口粮。每台设施固定一个配方，已解锁的香晶、成长道具和谜立方各按每天自留 24 个规划。林地和矿场的副产物逐级加工，建材留库存。只卖有售价的余量，再扣除种子费。库存影响预计备齐时间，不自动换配方。未计订单、限时活动和建设支出。</p>
  <p>普通方案按最高 3 级能力、无性格加成估算。虹光优先方案按可用最高能力和匹配性格估算，部分岗位仍需普通形态。两者差额包含性格、产线和人员分配变化。能力加成不会缩短固定生长时间。</p>
  <h3>用电与住宅</h3><p>8 级开放住宅区，12 级开放电力。每档重新规划产线和阵容，实际可用住宅位按总容量扣除工作伊莫、发电和搬运计算。各档是离线求解的候选方案。部分求解达到时间限制，采用当时找到的可行方案。电力设备最高按 120% 运行，供电不足按比例降速。住宅区需手动放置伊莫。祈愿星按设置的入住数和收取次数估算，默认住满、每天收一次。收集瓶容量按社区等级表估算，23–25 级请校准实际容量。</p>
  <p>性格字母按设施标注。普通档未计入性格加成，虹光档假定岗位均匹配。兼岗字母相冲时，估算可能偏高，可在模拟器中按推荐性格重算。</p>
  <h3>生产设备与工时</h3>
  <p>设备目录按家园 1–25 级列出放置上限、设备等级与配方。单批时间按一台设备连续工作估算，不含等待、搬运和缺料。详情中的性格开关只用于对比。活动配方需在对应活动期间使用。高等级资料来自 Aniimax S2，未列出新上限的等级沿用上一档台数。</p>
  <h3>适用范围 · 2026.12.16</h3>
  <p>1 级提供引导，2–22 级按等级分别计算。23–25 级沿用 22 级产线作为过渡，名额和口粮按本级计算。数据基于版本 3846247，补入 S2 的龙舌兰糖浆用水和五项售价调整。珍珠按温暖 +1 满速估算，需自行安排温区。走路、休息、缺料、供电不足和版本差异会影响实收。</p>
  <h3>参考资料</h3>
  <p>${[
    ['汐语沙堡配方及家族限制', 'https://aniimotools.dev/systems/homeland/stations/tidewhisper-sandcastle/'],
    ['花舞风车配方及光照要求', 'https://aniimotools.dev/systems/homeland/stations/floral-windmill/'],
    ['住宅与祈愿星', 'https://gamewith.ai/aniimo/zh-hant/articles/home-building-guide'],
    ['性格与工作效率', 'https://aniimo.lin3.net/tools/personality'],
    ['房车等级与名额', 'https://aniimoguide.com/homeland/rv-levels'],
    ['收集瓶容量', 'https://www.aniimoverse.com/guides/homeland-priorities'],
    ['官方更新公告', 'https://steamcommunity.com/app/4126040/announcements/?l=schinese'],
    ['Shinumino 生产模型', 'https://github.com/Shinumino/aniimo-homeland-planner'],
    ['谜立方与成长道具配方', 'https://www.aniimopocket.com/zh-cn/items/recipes/'],
    ['Aniimax S2 配方', 'https://github.com/wunyee/aniimax-emode'],
    ['Aniimo Wiki 中文图鉴', 'https://aniimowiki.dev/zh/homeland/'],
    ['Aniimo Camp 升级资料', 'https://aniimocamp.com/zh-hans/camp/#season-upgrades'],
    ['Beskor 游戏图标', 'https://aniimo.gg/database/'],
  ]
    .map(([n, url]) => `<a target="_blank" rel="noopener noreferrer" href="${url}">${n} ↗</a>`)
    .join('　')}</p>
  <p class="hint">本工具为非官方玩家攻略。游戏图标归原权利人所有，田园横幅由 AI 绘制。</p>`,
  )
}
function refresh() {
  render()
  remaining()
  if (view === 'sim' && p) paintSim()
}
document.addEventListener('click', (e) => {
  if (e.target === dialog) {
    dialog.close()
    return
  }
  const b = e.target.closest('[data-action]')
  if (!b) return
  const [action, val] = b.dataset.action.split('-')
  switch (action) {
    case 'goal':
      storage.set(preferenceKey(), Number(val))
      break
    case 'housing':
      return housing()
    case 'prisms':
      return showPrisms()
    case 'dispatch':
      return dispatch()
    case 'sim':
      return simAction(val, b)
    case 'close':
      return dialog.close()
    case 'line':
      return detail(+val)
    case 'pet':
      return pet(+val)
    case 'income':
      return income()
    case 'help':
      return help()
    case 'levels':
      return modal(
        '选择家园等级',
        `<div class="levels">${levels()
          .map((i) => btn('pick-' + i, i, i === level ? 'selected' : ''))
          .join('')}</div><p class="hint">1 级为新手引导，23–25 级提供过渡方案。</p>`,
      )
    case 'pick':
      dialog.close()
      level = +val
      break
    case 'less':
      level--
      break
    case 'more':
      level++
      break
    case 'fieldmode':
      preferGrowers = !preferGrowers
      storage.set('ordinaryFields', Number(preferGrowers))
      break
    case 'rainbow':
    case 'normal':
      rainbow = action === 'rainbow'
      break
    case 'hours':
      hours = +val
      break
    case 'filter':
      filter = val
      break
    case 'reset':
      document.querySelectorAll('.stock input').forEach((input) => {
        try {
          localStorage.removeItem('aniimo:' + input.dataset.key)
        } catch {}
      })
      break
    default:
      return
  }
  if (!['filter', 'hours'].includes(action)) filter = '全部'
  storage.set('level', level)
  storage.set('mode', +rainbow)
  refresh()
  document
    .querySelector('[data-action="' + (action === 'pick' ? 'levels' : b.dataset.action) + '"]')
    ?.focus({ preventScroll: true })
})
document.addEventListener('input', (e) => {
  const t = e.target
  if (!t.dataset.key) return
  storage.set(t.dataset.key, Math.max(0, Math.floor(+t.value || 0)))
  remaining()
})
window.addEventListener('hashchange', () => {
  dialog.close()
  refresh()
  window.scrollTo(0, 0)
})
refresh()
