'use strict'
// The two zones share the RV limit. Generator staff are already part of the crew.
const fieldOnly = (m) => m.farm && !m.farm.reserve
function allocation(plan, state) {
  const quantity = (i) => (state ? state.qty[i] : plan.lines[i].qty)
  const count = (i) => (state ? state.staff[i] : plan.members[i].count)
  const id = (i) => (state ? state.ids[i] : plan.members[i].id)
  const gen = plan.devices.find((d) => d.zone === '供电')
  const electric = plan.lines.map((l, i) => ({ ...l, qty: quantity(i) })).filter((l) => l.watts && l.qty)
  const load = total(electric.map((l) => l.watts * l.qty))
  const supply = total((gen?.staff || []).map((i) => count(i) * plan.supply[GUIDE.pets[id(i)].skills.电 - 1]))
  const efficiency = load ? Math.min(1.2, supply / load) : 0
  const working = total(plan.members.map((_, i) => count(i))) + plan.haul
  const generators = total((gen?.staff || []).map(count))
  // Two temperature zones can draw from the same operator group.
  const climateStaff = {}
  for (const name of ['升温炉', '冷却装置', '日光灯']) {
    const groups = plan.devices.filter((d) => d.name === name).flatMap((d) => d.staff)
    climateStaff[name] = total([...new Set(groups)].map(count))
  }
  return {
    working,
    generators,
    climateStaff,
    residents: plan.cap - working,
    farmPrisms: total(plan.members.map((m, i) => (fieldOnly(m) && GUIDE.pets[id(i)].prism ? count(i) : 0))),
    electric,
    load,
    supply,
    efficiency,
    ratio: load ? efficiency / 1.2 : 1,
    generatorIds: (gen?.staff || []).filter((i) => count(i)).map(id),
  }
}
function jarCapacity(rv) {
  // Community estimates stop at RV 22. Higher levels allow a manual override.
  return rv < 12 ? 810 + 270 * (Math.max(rv, 5) - 5) : 2430 + 540 * (Math.min(rv, 22) - 11)
}
function starYield(seats, config, rv, used = 0) {
  // Keep dedicated residential bonuses separate. Fill field jobs with
  // single-bonus rainbows before taking one with a double bonus.
  seats = rv < 8 ? 0 : Math.max(0, Math.min(seats, config.occupants ?? seats))
  const { pool = 0, dual = 0, collections = 1 } = config
  const both = Math.min(seats, config.both + Math.max(0, dual - Math.max(0, used - pool)))
  const single = Math.min(seats - both, config.single + Math.max(0, pool - used))
  const normal = seats - both - single
  const potential = (both * 2.25 + single * 1.5 + normal) * config.base
  const jar = config.jar || jarCapacity(rv)
  const daily = Math.min(potential, jar * collections)
  return {
    seats,
    potential,
    collections,
    both,
    single,
    normal,
    daily,
    jar,
    shortage: config.limited ? Math.max(0, used - pool - dual) : 0,
    fill: potential ? (jar * 24) / potential : Infinity,
  }
}
// Start empty, collect at equal intervals and once at the end of the simulation.
function collectedStars(stars, hours) {
  const interval = 24 / stars.collections
  const full = Math.floor(hours / interval)
  return (
    (full * stars.daily) / stars.collections +
    Math.min(stars.jar, ((hours - full * interval) * stars.potential) / 24)
  )
}
function residential(grid, config, rv) {
  return starYield(grid.residents, config, rv, grid.farmPrisms)
}
function preference(plan, i, id, state) {
  const fixed = GUIDE.pets[id].fixed
  const weight = {}
  for (const [index, l] of plan.lines.entries()) {
    const j = l.staff.indexOf(i)
    if (!l.mbti || j < 0) continue
    const scale = state ? state.qty[index] / l.qty : 1
    weight[l.mbti] = (weight[l.mbti] || 0) + l.effort * (l.shares?.[j] ?? 1) * scale
  }
  const picks = [],
    skipped = []
  for (const pair of ['EI', 'SN', 'TF', 'JP']) {
    const wanted = [...pair].filter((x) => weight[x]).sort((a, b) => weight[b] - weight[a])
    if (!wanted.length) continue
    const must = [...pair].find((x) => fixed.includes(x))
    const pick = must || wanted[0]
    if (wanted.includes(pick)) picks.push(pick)
    skipped.push(...wanted.filter((x) => x !== pick))
  }
  return { letters: picks.join(''), skipped }
}
function trait(i, id = p.members[i].id, verbose = false, state = null) {
  const { letters, skipped } = preference(p, i, id, state)
  if (!letters && !skipped.length) return verbose ? '<span class="trait plain">性格不限</span>' : ''
  const detail = skipped.length ? ' · ' + skipped.join('/') + ' 不兼容' : ''
  return `<span class="trait">推荐性格 ${letters || '受限'}${detail}</span>`
}

// Keep machine and environmental workers in their existing groups. Only
// dedicated field slots can be replaced; shared jobs keep their time budget.
function ordinaryFields(base) {
  if (!base.fields) return base
  const { remove, shared, growers } = base.fields
  const index = new Map(),
    members = []
  base.members.forEach((m, i) => {
    if (remove.includes(i)) return
    index.set(i, members.length)
    if (!m.farm || shared.includes(i)) members.push(m)
    else {
      const requirements = m.requirements.filter(
        ([skill, min]) =>
          min !== 1 ||
          !m.farm.jobs.includes(skill) ||
          base.lines.some((l) => !l.crop && l.skill === skill && l.staff.includes(i)),
      )
      members.push({ ...m, farm: undefined, requirements, jobs: [...new Set(requirements.map((r) => r[0]))] })
    }
  })
  for (const [id, count, jobs] of growers)
    members.push({
      id,
      count,
      jobs,
      requirements: jobs.map((s) => [s, 1, 0]),
      farm: { jobs, reserve: 0 },
    })
  const remap = (row) => ({ ...row, staff: row.staff.map((i) => index.get(i)) })
  const lines = base.lines.map((l) =>
    l.crop
      ? {
          ...l,
          staff: members.flatMap((m, i) =>
            m.farm?.jobs.some((skill) => l.skill.includes(skill)) ? [i] : [],
          ),
        }
      : remap(l),
  )
  const freed = total(remove.map((i) => base.members[i].count)) - total(growers.map((g) => g[1]))
  return { ...base, members, lines, devices: base.devices.map(remap), freed }
}

let choice = 0,
  variants = []
const preferenceKey = () => 'goal:' + level + ':' + Number(rainbow)
// RV 23–25 keep the RV 22 layout but add one seat per level.
function transitionPlan(plan, rv) {
  return { ...plan, cap: plan.cap + rv - 22 }
}
function selectPlan() {
  const rv = Math.min(22, level)
  variants = level < 2 ? [] : [plans[rv][+rainbow], ...(GUIDE.options[rv]?.[+rainbow] || [])]
  if (level > 22) variants = variants.map((plan) => transitionPlan(plan, level))
  if (preferGrowers) variants = variants.map(ordinaryFields)
  const saved = storage.get(preferenceKey())
  const defaultIndex = Math.floor((variants.length - 1) / 2)
  choice = saved === null ? defaultIndex : Number(saved)
  if (!variants[choice]) choice = 0
  return variants[choice]
}
function starConfig(form) {
  const read = (key) =>
    form ? form.get(key) : storage.get('star:' + key + (key === 'jar' ? ':' + level : ''))
  const get = (key, def) => Math.max(0, Number(read(key) ?? def) || 0)
  return {
    limited: ['pool', 'dual'].some((k) => !!read(k)),
    pool: get('pool', 0),
    dual: get('dual', 0),
    both: get('both', 0),
    single: get('single', 0),
    base: get('base', 120) || 120,
    occupants: read('occupants') ? get('occupants', 0) : null,
    collections: get('collections', 1) || 1,
    jar: get('jar', 0),
  }
}
function paintAllocation() {
  const host = $('#allocation')
  host.innerHTML = distribution()
}
function distribution() {
  if (!p || level < 8 || view === 'upgrade') return ''
  const conf = starConfig()
  const current = view === 'sim' ? draft : null
  const a = allocation(p, current),
    stars = residential(a, conf, level)
  const netChange = (p.net - variants[0].net) * 24
  const extra = stars.daily - residential(allocation(variants[0]), conf, level).daily
  const gain = extra > 0 ? '+' + num(extra, 1) : num(extra, 1)
  const offset =
    netChange && view !== 'sim'
      ? `<small>比生产优先${netChange < 0 ? '少' : '多'} ${short(Math.abs(netChange))} 家园币 / 天，祈愿星 ${gain} / 天</small>`
      : ''
  return `<section class="panel split">
 ${heading('house', '生产与住宅', btn('housing', ic('settings-2', 15) + '住宅设置', 'reset'))}
 <div class="tiers" style="--tiers:${variants.length}">${variants
   .map((plan, i) => {
     const v = allocation(plan),
       s = residential(v, conf, level)
     const progress =
       level < 25 && upgradeProgress(simulate(plan, fresh(plan), GUIDE.crops), level + 1, storage.get)
     const label =
       i === 0
         ? '生产优先'
         : i === variants.length - 1
           ? '住宅优先'
           : i === Math.floor((variants.length - 1) / 2)
             ? '均衡'
             : '住宅 ' + v.residents + ' 只'
     return btn(
       'goal-' + i,
       `<strong>${label}</strong><span>${img(1010)}${short(plan.net * 24)} 币</span><span>${img(1011)}${num(s.daily, 1)} 星</span><small>生产 ${v.working} · 入住 ${s.seats}${progress ? '<br>升级备料 ' + readyTime(progress.hours) : ''}</small>`,
       choice === i ? 'picked' : '',
       'aria-pressed="' + (choice === i) + '"',
     )
   })
   .join('')}</div>
 <div class="alloc"><div><strong>${ic('zap', 16)} ${level < 12 ? '12 级解锁电力' : a.load ? `用电 ${num(a.load)} W / 发电 ${num(a.supply)} W` : '全部由伊莫工作'}</strong>
 <small>生产 ${a.working} 只，含搬运 ${p.haul} ${a.load ? ' · 电力效率 ' + num(a.efficiency * 100, 1) + '%' : ''}</small>
 <small>已计入发电 ${a.generators} · 加热 ${a.climateStaff.升温炉} · 制冷 ${a.climateStaff.冷却装置} · 光照 ${a.climateStaff.日光灯}</small></div>
 <div><strong>${img(1011)}入住 ${stars.seats} / ${a.residents} 只 · 可收 ${num(stars.daily, 1)} 星 / 天</strong>
 <small>虹光闪耀 ${stars.both} · 单加成 ${stars.single} · 普通 ${stars.normal}${stars.daily ? ' · 约 ' + num(stars.fill, 1) + ' 小时满瓶' : ''}</small>
 <small>理论日产 ${num(stars.potential, 1)} 星 · ${level > 22 && !conf.jar ? '参考 22 级' : ''}瓶容量 ${num(stars.jar)} · 每天收 ${stars.collections} 次${stars.daily < stars.potential ? '，满瓶损失 ' + num(stars.potential - stars.daily, 1) + ' 星' : ''}</small></div>
 ${btn('dispatch', '查看分工 ' + ic('chevron-right', 15), 'primary')}</div>
 <div class="alloc-note"><small>各档为每日估算，${p.matched ? '假设性格全匹配。' : '未计性格加成。'}${stars.shortage ? `当前专职种植还缺 ${stars.shortage} 只可调配虹光，收益按补齐后估算。` : ''}${current ? '下方人数和星数随模拟更新，上方为预设。' : conf.occupants == null ? '默认住宅派满，可在住宅设置填写实际入住数。' : '入住数受剩余名额限制。'}</small>${offset}</div></section>`
}
function housing() {
  const c = starConfig(),
    a = allocation(p, view === 'sim' ? draft : null)
  const jar = jarCapacity(level)
  const field = (key, title, val, max) =>
    `<label>${title}<input type="number" min="${key === 'base' ? 1 : 0}" max="${max}" required step="1" name="${key}" value="${val}"></label>`
  const shared = (key, title) =>
    `<label>${title}<input type="number" min="0" max="9999" step="1" name="${key}" placeholder="未设置" value="${c.limited ? c[key] : ''}"></label>`
  modal(
    img(1011) + '住宅区祈愿星',
    `<form id="housing">
 <p>当前有 ${a.residents} 个住宅名额。总数留空按派满估算，填 0 表示无人入住。未指定加成的住户按普通伊莫计算。</p>
 <label>计划入住总数（含普通）<input type="number" min="0" max="9999" step="1" name="occupants" value="${c.occupants ?? ''}" placeholder="派满"></label>
 <h3>住宅专用的加成伊莫</h3>
 ${field('both', '虹光闪耀（×2.25）', c.both, 9999)}
 <button type="button" id="only-both" class="reset">只住这批虹光闪耀</button>
 ${field('single', '仅闪耀或仅虹光（×1.5）', c.single, 9999)}
 <output id="star-preview" aria-live="polite"></output>
 <h3>种植与住宅共用的虹光</h3>
 <p class="hint">填可调配总数，含已派去专职种植的虹光。不要在上方重复填写，也不含加工或兼岗伊莫。优先派单加成去种地，余下回住宅。</p>
 ${shared('pool', '仅虹光（×1.5）')}
 ${shared('dual', '虹光闪耀（×2.25）')}
 <p class="hint">两项都留空时，推荐不限虹光数量，未填的虹光不计住宅加成。填任一项后，另一空项按 0 算。填 0 可只用普通伊莫种植。</p>
 <h3>产量与收集瓶</h3>
 ${field('base', '普通伊莫每只基础日产', c.base, 99999)}
 ${field('jar', '本级收集瓶容量（0 用' + (level > 22 ? ' 22 级' : '') + '参考值 ' + num(jar) + '）', c.jar, 9999999)}
 <label>每天收取次数<input type="number" min="1" max="24" required step="1" name="collections" value="${c.collections}"></label>
 <p class="hint">普通、单加成、双加成每只理论日产分别为 ${num(c.base)}、${num(c.base * 1.5, 2)}、${num(c.base * 2.25, 2)} 星。默认每天收取一次，多次按等间隔估算。满瓶后停止积累，收取后恢复。住宅区祈愿星与星落吊床产出的「星星」分开计算。</p>
 <button type="submit" class="primary">应用到各档方案</button></form>`,
  )
  const form = $('#housing')
  const preview = () => {
    const config = starConfig(new FormData(form))
    const s = residential(a, config, level)
    const parts = [
      ['虹光闪耀', s.both, 2.25],
      ['单加成', s.single, 1.5],
      ['普通', s.normal, 1],
    ].filter(([, n]) => n)
    const detail = parts.map(([name, n, factor]) => name + ' ' + n + ' × ' + num(config.base * factor, 2))
    $('#star-preview').textContent = [
      '本档入住 ' + s.seats + ' / ' + a.residents + ' 只 · 每天可收 ' + num(s.daily, 2) + ' 星',
      detail.length ? detail.join(' + ') + ' = ' + num(s.potential, 2) + ' 星 / 天' : '无人入住',
      config.occupants > a.residents ? '本档住宅名额不足，按可入住数量计算。' : '',
      s.daily < s.potential ? '受瓶容量和收取次数限制，每天少收 ' + num(s.potential - s.daily, 2) + ' 星。' : '',
    ].filter(Boolean).join('\n')
    $('#only-both').disabled = !(config.both > 0)
  }
  form.oninput = preview
  $('#only-both').onclick = () => {
    form.elements.occupants.value = form.elements.both.value
    preview()
  }
  preview()
  form.onsubmit = (e) => {
    e.preventDefault()
    for (const [key, val] of new FormData(e.target))
      storage.set('star:' + key + (key === 'jar' ? ':' + level : ''), val)
    dialog.close()
    refresh()
  }
}
// This reference covers a single facility. Whole-group swaps still use every
// requirement, including shared work and family restrictions, in alternatives().
const supportSkills = {
  水井: '水',
  矿场: '土',
  升温炉: '火',
  噼啪发电机: '电',
  冷却装置: '冰',
  日光灯: '光',
}
function prismDirectory() {
  if (!p || !Object.keys(supportSkills).some((name) => p.capacity[name])) return ''
  return btn('prisms', diamond + '查看各设备的虹光备选' + ic('chevron-right', 15), 'prism-link')
}
function prismChoices(skill) {
  return Object.keys(pets)
    .map(Number)
    .filter((id) => pets[id].prism && pets[id].skills[skill])
    .sort((a, b) => pets[b].skills[skill] - pets[a].skills[skill])
}
function prismList(ids, skills, generator = false) {
  const groups = new Map()
  for (const id of ids) {
    const pet = pets[id]
    const ability = skills.map((j) => j + ' Lv.' + pet.skills[j]).join(' · ')
    const supply = generator ? ' · ' + num(p.supply[pet.skills.电 - 1], 1) + ' W/台' : ''
    const key = ability + supply
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(`<button data-atlas="pet/${id}">${face(id)}${pet.name}</button>`)
  }
  return [...groups]
    .map(([key, buttons]) => `<div class="prism-tier"><b>${key}</b><div>${buttons.join('')}</div></div>`)
    .join('')
}
function prismAssignments(name) {
  if (view !== 'sim') return ''
  const staff = new Set([
    ...p.devices.filter((d) => d.name === name).flatMap((d) => d.staff),
    ...p.lines.filter((l) => l.facility === name).flatMap((l) => l.staff),
  ])
  return [...staff]
    .map((i) =>
      simButton(
        'choose',
        '更换 ' + pets[draft.ids[i]].name + ' × ' + draft.staff[i] + ic('chevron-right', 14),
        'data-index="' + i + '"',
        'reset',
      ),
    )
    .join(' ')
}
function showPrisms() {
  const facilities = Object.entries(supportSkills).filter(([name]) => p.capacity[name])
  modal(
    diamond + '设备虹光备选',
    `<p class="hint">按单个设备的家园能力分组，点击头像查看图谱。整组换人还需满足兼岗要求。发电量按当前方案的发电机等级估算。</p>` +
      facilities
        .map(([name, skill]) => {
          const ids = prismChoices(skill)
          const mbti = MACHINES.find((m) => m.name === name)?.mbti
          return `<h3 class="prism-title">${name} · ${ids.length} 种${mbti ? ' · 推荐性格 ' + mbti : ''}</h3>${prismAssignments(name)}${prismList(ids, [skill], name === '噼啪发电机')}`
        })
        .join(''),
  )
}
function prismBackups(i) {
  const member = p.members[i]
  const ids = alternatives(member).filter((id) => id !== member.id && pets[id].prism)
  if (!ids.length) return ''
  const generator = p.devices.some((d) => d.zone === '供电' && d.staff.includes(i))
  return `<h3>本组虹光备选 · ${ids.length} 种</h3>${prismList(ids, member.jobs, generator)}<p class="hint">以上伊莫可承担本组全部岗位。可在「家园模拟器 → 工作伊莫」中更换，查看实际收益变化。</p>`
}
function dispatch() {
  const current = view === 'sim' ? draft : null,
    a = allocation(p, current)
  const memberName = (i) => pets[current ? current.ids[i] : p.members[i].id].name
  const climateTeams = new Map()
  for (const d of p.devices) {
    if (d.zone === '供电') continue
    const key = d.name + '/' + d.staff.join(',')
    if (!climateTeams.has(key)) climateTeams.set(key, { name: d.name, staff: d.staff, zones: [] })
    climateTeams.get(key).zones.push(d.zone + ' × ' + d.count)
  }
  const team = (d) =>
    d.staff
      .map((i) => [memberName(i), current ? current.staff[i] : p.members[i].count])
      .filter(([, n]) => n)
      .map(([name, n]) => name + ' × ' + n)
      .join('、') || '缺人'
  const group = (power) =>
    p.lines
      .map((l, i) => {
        const qty = current ? current.qty[i] : l.qty
        if (l.crop || !qty || Boolean(l.watts) !== power) return ''
        const crew = l.staff.filter((j) => !current || current.staff[j]).map(memberName)
        return `<div class="route">${img(l.id)}<div><b>${name(l)}</b><small>${l.facility} × ${qty}</small>${l.familyName ? '<small>' + playRule(l) + '</small>' : ''}</div><div>${power ? num(l.watts * qty) + ' W' : crew.join('、') || '缺人'}${l.mbti ? '<small>性格 ' + l.mbti + '</small>' : ''}</div></div>`
      })
      .join('')
  modal(
    '用电与伊莫分工',
    `${prismDirectory()}<h3>${ic('zap')} 用电设备 · ${num(a.load)} W</h3>
 ${a.load ? `<p>发电机 × ${a.generators} · ${a.generatorIds.map((id) => pets[id].name).join('、') || '缺少发电伊莫'} · 供电 ${num(a.supply)} W<br>达到 120% 效率需 ${num(a.load * 1.2)} W</p>` : ''}
 ${group(true) || '<p>本档没有用电设备。</p>'}
 <h3>${ic('paw-print')} 伊莫直接工作</h3>
 <p>农田、林地由伊莫负责。另预留搬运 ${p.haul} 只。${[...climateTeams.values()]
   .map((d) => '<br>' + d.name + '（' + d.zones.join('、') + '） · ' + team(d))
   .join('')}</p>
 ${group(false)}
 <p class="hint">兼岗会在多条产线显示，同一只只占一个名额。伊莫性格含对应字母时，该设施工作速度 +20%。电力模式无性格加成。</p>`,
  )
}

// Checklist quantities are one-time targets. Steady output remains available
// for later levels or building upgrades once this target is met.
function upgradeProgress(run, target, get) {
  const u = GUIDE.upgrades[target]
  if (!u) return null
  const rows = [[0, u.coin], ...u.mats].map(([id, amount]) => {
    const value = (index, fallback) =>
      Math.max(0, Math.floor(Number(get(target + '-' + id + '-' + index) ?? fallback) || 0))
    const gap = Math.max(0, value(0, amount) - value(1, 0))
    const rate = id ? run.stock[id] || 0 : run.net
    const hours = !gap ? 0 : rate > 0 ? gap / rate : Infinity
    return { id, gap, rate, hours }
  })
  const hours = Math.max(...rows.map((r) => r.hours))
  return { rows, hours, limiting: rows.filter((r) => r.hours === hours).map((r) => r.id || 1010) }
}
