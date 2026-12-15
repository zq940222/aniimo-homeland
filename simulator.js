'use strict'
// The simulation uses the selected recommendation as a steady-state reference.
// Production is routed in dependency order. Shared materials go to earlier lines first.
const fields = ['农田', '林地']
function fresh(plan) {
  const plots = fields.map((f) => {
    const row = plan.lines.filter((l) => l.facility === f).flatMap((l) => Array(l.qty).fill(l.key))
    while (row.length < plan.capacity[f]) row.push(0)
    return row
  })
  return {
    plots,
    ids: plan.members.map((m) => m.id),
    qty: plan.lines.map((l) => l.qty),
    staff: plan.members.map((m) => m.count),
    water: true,
    personality: 'base',
    types: {},
    duration: 24,
  }
}
// Small primal simplex. All constraints below have non-negative right sides,
// so slack variables give a feasible starting allocation. Variable 0 is the
// common fraction of crop cycles covered; other variables are worker minutes.
function farmSolution(rows, n) {
  const width = n + rows.length
  const basic = rows.map((_, i) => n + i)
  const matrix = rows.map(({ weights, cap }, i) => [...weights, ...rows.map((_, j) => Number(i === j)), cap])
  const objective = Array(width + 1).fill(0)
  objective[0] = -1
  for (let pivot = 0; pivot < 500; pivot++) {
    const col = objective.findIndex((x, i) => i < width && x < -1e-10)
    if (col < 0) {
      const x = Array(n).fill(0)
      basic.forEach((b, i) => {
        if (b < n) x[b] = Math.max(0, matrix[i][width])
      })
      return x
    }
    let row = -1,
      min = Infinity
    for (const [i, r] of matrix.entries()) {
      if (r[col] <= 1e-10) continue
      const ratio = r[width] / r[col]
      if (ratio < min - 1e-10 || (Math.abs(ratio - min) < 1e-10 && basic[i] < basic[row])) {
        row = i
        min = ratio
      }
    }
    if (row < 0) throw Error('Farm allocation has no upper bound')
    basic[row] = col
    const r = matrix[row],
      scale = r[col]
    for (let j = 0; j <= width; j++) r[j] /= scale
    for (const other of [...matrix, objective])
      if (other !== r) {
        const k = other[col]
        for (let j = 0; j <= width; j++) other[j] -= k * r[j]
      }
  }
  throw Error('Farm allocation exceeded pivot limit')
}
function farmSchedule(plan, draft, plots) {
  const crew = plan.members.flatMap((m, i) => {
    if (!m.farm || !draft.staff[i]) return []
    const id = draft.ids[i]
    const minutes = 60 * draft.staff[i] * Math.max(0, 1 - m.farm.reserve / m.count)
    return [{ i, id, count: draft.staff[i], minutes, skills: GUIDE.pets[id].skills, tasks: [] }]
  })
  const neededSkills = new Set()
  const jobs = new Map(),
    blocked = new Map()
  for (const { c, rate } of plots) {
    const ops = c.operations.filter((o) => draft.water || o.skill !== '水')
    for (const op of ops) neededSkills.add(op.skill)
    const missing = ops.filter((o) => !crew.some((w) => w.minutes > 0 && w.skills[o.skill]))
    if (missing.length) {
      blocked.set(c.key, [...new Set(missing.map((o) => o.skill + '系' + o.task))])
      continue
    }
    for (const o of ops) {
      const key = o.task
      if (!jobs.has(key)) jobs.set(key, { task: key, skill: o.skill, minutes: [0, 0, 0, 0] })
      const j = jobs.get(key)
      o.minutes.forEach((v, l) => (j.minutes[l] += (v * rate) / c.yieldCount))
    }
  }
  const edges = crew.flatMap((w) =>
    [...jobs.values()].flatMap((j) => {
      const cost = j.minutes[w.skills[j.skill] - 1]
      return cost > 0 ? [{ w, j, cost }] : []
    }),
  )
  const rows = [{ weights: [1, ...edges.map(() => 0)], cap: 1 }]
  for (const w of crew) rows.push({ weights: [0, ...edges.map((e) => Number(e.w === w))], cap: w.minutes })
  for (const j of jobs.values())
    if (j.minutes[0] > 0)
      rows.push({ weights: [1, ...edges.map((e) => (e.j === j ? -1 / e.cost : 0))], cap: 0 })
  const [fraction, ...time] = farmSolution(rows, edges.length + 1)
  const ratio = fraction > 1 - 1e-7 ? 1 : fraction
  edges.forEach(({ w, j }, i) => {
    if (time[i] > 1e-6) w.tasks.push({ skill: j.skill, task: j.task, minutes: time[i] })
  })
  return { crew, ratio, blocked, neededSkills, jobs: [...jobs.values()] }
}

function simulate(plan, draft, library) {
  const grid = allocation(plan, draft)
  const stock = {},
    prices = {},
    shortfalls = [],
    outputs = [],
    counts = {},
    warnings = []
  let seed = 0
  const add = (id, n, price) => {
    stock[id] = (stock[id] || 0) + n
    prices[id] = price || 0
  }
  const factor = (indices, line) => {
    if (!indices.length) return 1
    let before = 0,
      after = 0
    for (const [j, i] of indices.entries()) {
      const speed = (id) => line?.rates?.[GUIDE.pets[id].skills[line.skill] - 1] || 1
      const seats = plan.members[i].count
      const share = line?.shares?.[j] ?? seats
      before += share * speed(plan.members[i].id)
      const fit =
        line?.mbti &&
        draft.personality === 'match' &&
        (draft.types?.[i] || preference(plan, i, draft.ids[i], draft).letters).includes(line.mbti)
      const scale =
        !line?.mbti || !draft.personality || draft.personality === 'base'
          ? 1
          : (fit ? 1.2 : 1) / (plan.matched ? 1.2 : 1)
      after += ((share * draft.staff[i]) / seats) * speed(draft.ids[i]) * scale
    }
    return before ? after / before : 0
  }
  const device = (zone) => plan.devices.find((d) => d.zone === zone)
  const climate = (zone) => {
    if (!zone || zone === '常温') return 1
    const d = device(zone)
    if (d) return factor(d.staff)
    return 0
  }
  const growing = []
  for (const [i, m] of plan.members.entries()) {
    if ((!m.farm || m.farm.reserve > 0) && draft.staff[i] < m.count)
      warnings.push({ pet: draft.ids[i], qty: m.count - draft.staff[i] })
  }
  for (const key of draft.plots.flat()) if (key) counts[key] = (counts[key] || 0) + 1
  for (const [key, qty] of Object.entries(counts)) {
    const c = library[key]
    // Preserve the preset's split across climate zones when resizing a crop.
    const groups = plan.lines.filter((l) => l.crop && l.key === c.key)
    if (!groups.length) groups.push({ zone: c.zone, qty: 1, rate: (60 * c.yieldCount) / c.minutes })
    const base =
      total(
        groups.map(({ zone, rate }) => {
          const cover = climate(zone)
          const ambient = c.force ? 0 : zone?.endsWith('2') ? 0.5 : zone?.endsWith('1') ? 0.8 : 1
          if (cover < 1) warnings.push({ zone, id: c.id })
          return rate * (cover + (1 - cover) * ambient)
        }),
      ) / total(groups.map((l) => l.qty))
    growing.push({ c, rate: qty * base * (draft.water ? 1 : c.minutes / c.dry) })
  }
  const farm = farmSchedule(plan, draft, growing)
  for (const { c, rate: potential } of growing) {
    const rate = farm.blocked.has(c.key) ? 0 : potential * farm.ratio
    add(c.id, rate, c.price)
    seed += (rate / c.yieldCount) * c.cost
    outputs.push({ id: c.id, key: c.key, rate })
  }
  const pending = plan.lines.map((l, i) => ({ ...l, i })).filter((l) => !l.crop)
  while (pending.length) {
    const k = pending.findIndex((l) => !l.ingredients.some(([id]) => pending.some((a) => a.id === id)))
    if (k === -1) throw Error('配方出现循环')
    const [l] = pending.splice(k, 1)
    const workforce = l.skill === '电力' ? grid.ratio : factor(l.staff, l)
    const target = ((l.rate * draft.qty[l.i]) / l.qty) * workforce * climate(l.zone)
    let rate = target
    for (const [id, n] of l.ingredients) {
      const possible = ((stock[id] || 0) * l.output) / n
      if (possible < target - 0.001)
        shortfalls.push({ id, for: l.id, qty: ((target - possible) * n) / l.output })
      rate = Math.min(rate, possible)
    }
    for (const [id, n] of l.ingredients) stock[id] = Math.max(0, (stock[id] || 0) - (rate * n) / l.output)
    add(l.id, rate, l.price)
    outputs.push({ id: l.id, i: l.i, rate })
  }
  for (const l of plan.lines)
    if (l.food) {
      if ((stock[l.id] || 0) + 0.001 < l.food) warnings.push({ food: l.id, qty: l.food - (stock[l.id] || 0) })
      stock[l.id] = Math.max(0, (stock[l.id] || 0) - l.food)
    }
  const sales = Object.entries(stock)
    .map(([id, n]) => ({ id, n, coin: n * prices[id] }))
    .filter((a) => a.n > 0.001)
    .sort((a, b) => b.coin - a.coin)
  const net = Object.entries(stock).reduce((s, [id, n]) => s + n * prices[id], 0) - seed
  return { net, grid, farm, seed, shortfalls, outputs, counts, warnings, sales }
}

let draft,
  sub = 'plots',
  brush = [0, 0],
  lastDraft
const simKey = () =>
  (preferGrowers ? 'farm5:' : 'draft4:') + level + ':' + Number(rainbow) + (choice ? ':' + choice : '')
function simView() {
  const data = fresh(p)
  try {
    draft = JSON.parse(storage.get(simKey())) || data
  } catch {
    draft = data
  }
  if (!draft.plots || draft.qty?.length !== data.qty.length || draft.staff?.length !== data.staff.length)
    draft = data
  repairRoster(p, draft)
  if (lastDraft !== simKey()) {
    farmUndo = null
    lastDraft = simKey()
    brush = fields.map((f, j) => draft.plots[j].find(Boolean) || data.plots[j].find(Boolean) || 0)
  }
  return `<div class="studio"><section class="panel board">
  <div class="head"><h2>${ic('layout-grid', 21)}模拟配置</h2>${btn('sim-reset', '恢复推荐', 'reset')}</div>
  <div class="sub"></div><div id="editor"></div></section>
  <aside id="projection"></aside></div>`
}
function simButton(action, label, extra = '', cls = '') {
  return btn('sim-' + action, label, cls, extra)
}
function stepper(type, i, num, max, label) {
  const control = (op, sign, disabled) =>
    simButton(
      type,
      sign,
      `data-index="${i}" data-delta="${op}" aria-label="${op === 1 ? '增加' : '减少'}${label}" ${disabled ? 'disabled' : ''}`,
    )
  return `<span class="stepper">${control(-1, '−', num === 0)}<b>${num}</b>${control(1, '+', num >= max)}</span>`
}
function plots(j, r) {
  const f = fields[j],
    row = draft.plots[j]
  if (!row.length) return ''
  const list = Object.values(GUIDE.crops).filter((c) => c.min <= level && c.facility === f)
  const current = GUIDE.crops[brush[j]]
  return `<div class="plot-head"><strong>${ic(j ? 'trees' : 'sprout')} ${f} · ${row.filter(Boolean).length}/${row.length}</strong>
    <div>${simButton('brush', (current ? img(current.id) + name(current) : '留空') + ic('chevron-down', 14), 'data-index="' + j + '"', 'brush')}
    ${simButton('fill', '铺满', 'data-index="' + j + '"', 'fill')}</div></div>
    <div class="plots ${j ? 'forest' : ''}">${row
      .map((k, i) => {
        const c = GUIDE.crops[k]
        const label = f + (i + 1) + ' · ' + (c ? name(c) : '空地')
        return simButton(
          'tile',
          c ? img(c.id) : '+',
          `title="${label}" aria-label="${label}" data-index="${j}" data-cell="${i}"`,
        )
      })
      .join('')}</div>
    <div class="legend">${list
      .filter((c) => r.counts[c.key])
      .map((c) => `<span>${img(c.id)}${name(c)} × ${r.counts[c.key]}</span>`)
      .join('')}</div>`
}
function picker(j) {
  const list = Object.values(GUIDE.crops).filter((c) => c.facility === fields[j] && c.min <= level)
  modal(
    '选择' + fields[j] + '作物',
    `<p class="hint">选择后点地块换种，或按「铺满」替换该区全部地块。</p><div class="palette">
  ${simButton('plant', '＋ 留空', `data-index="${j}" data-key="0"`)}
  ${list.map((c) => simButton('plant', img(c.id) + `<span>${name(c)}<small>${c.zone} · ${c.yieldCount} 个 / ${num(c.minutes, 1)} 分钟</small><small>${farmTasks(c, draft.water)}</small></span>`, `data-index="${j}" data-key="${c.key}"`, brush[j] === c.key ? 'selected' : '')).join('')}</div>`,
  )
}
function maxLine(i) {
  const l = p.lines[i]
  const used = total(p.lines.map((a, j) => (a.facility === l.facility && i !== j ? draft.qty[j] : 0)))
  return p.capacity[l.facility] - used
}

// Check one group substitution and one seat release. Do not move employees
// where the roster also has a manufacturing, climate or generator commitment.
function farmSuggestions(plan, state) {
  const base = simulate(plan, state, GUIDE.crops)
  const slots = plan.members.flatMap((m, i) =>
    m.farm && m.farm.reserve === 0 && state.staff[i] > 0 ? [i] : [],
  )
  const changes = [
    { i: -1 },
    ...slots.flatMap((i) =>
      alternatives(plan.members[i])
        .filter((id) => id !== state.ids[i] && (plan.freed === undefined || !pets[id].prism))
        .map((id) => ({ i, id })),
    ),
  ]
  const results = []
  for (const { i, id } of changes) {
    for (const j of slots) {
      if (i === j && state.staff[j] === 1) continue
      const next = { ...state, ids: state.ids.slice(), staff: state.staff.slice() }
      if (i >= 0) next.ids[i] = id
      next.staff[j]--
      const trial = simulate(plan, next, GUIDE.crops)
      if (trial.farm.blocked.size || trial.farm.ratio < 1 || trial.net + 1e-6 < base.net) continue
      if (trial.outputs.some((v, k) => v.rate + 1e-6 < base.outputs[k].rate)) continue
      results.push({ i, j, id, next, trial })
    }
  }
  return results.sort((a, b) => (a.i < 0 ? 0 : a.next.staff[a.i]) - (b.i < 0 ? 0 : b.next.staff[b.i]))
}
let farmChoices = [],
  farmUndo = null
function showFarmSuggestions() {
  farmChoices = farmSuggestions(p, draft)
  if (!farmChoices.length)
    return modal(
      '种植兼岗建议',
      '<p>尝试少派 1 只、最多更换 1 组专职种植伊莫后，没有找到能让作物全部运转且各产线不减产的搭配。可以先检查缺岗和地块数量。</p>',
    )
  const stars = (seats) => starYield(seats, starConfig(), level).daily
  const seats = farmChoices[0].trial.grid.residents
  const label = (id) => (pets[id].form === '基础' ? '' : pets[id].form) + pets[id].name
  return modal(
    '种植兼岗建议',
    `<p>以下方案均可多留 1 个住宅名额（${seats - 1} → ${seats}），预计每天多 ${num(stars(seats) - stars(seats - 1), 1)} 星。只调整模拟草稿，游戏内还需自行派驻。</p>` +
      farmChoices
        .map(({ i, j, id, next, trial }, k) => {
          const change = i < 0 ? '保留现有伊莫' : `${label(draft.ids[i])}换成${label(id)} × ${next.staff[i]}`
          const reduce = `${label(draft.ids[j])} ${draft.staff[j]} → ${next.staff[j]} 只`
          return simButton(
            'farmApply',
            `${face(id || draft.ids[j])}<span class="petinfo"><strong>${change}</strong><span>${i === j ? '同组减员' : reduce}</span><span>日产 ${short(trial.net * 24)} 币 · 采用此方案</span></span>${ic('chevron-right', 16)}`,
            `data-index="${k}"`,
            'member',
          )
        })
        .join(''),
  )
}

const farmLabels = { 土: '开垦', 草: '播种 / 采集', 水: '浇水', 暗: '收割', 搬运: '入库' }
function farmSkills(id) {
  return Object.entries(farmLabels)
    .flatMap(([key, task]) => (pets[id].skills[key] ? [`${key}${pets[id].skills[key]} ${task}`] : []))
    .join(' · ')
}
function farmTasks(c, water = true) {
  return [
    ...new Set(c.operations.filter((o) => water || o.skill !== '水').map((o) => o.skill + '系' + o.task)),
  ].join(' · ')
}
function farmBoard(farm, live) {
  const crew = farm.crew
  const active = total(crew.map((w) => w.count))
  const status = farm.blocked.size
    ? farm.blocked.size + ' 种作物缺岗'
    : farm.ratio < 1
      ? '预计完成 ' + num(farm.ratio * 100, 1) + '%'
      : farm.jobs.length
        ? '人手充足'
        : '暂无作物'
  return `<div class="farm-board"><div class="head"><b>${ic('sprout', 17)} 农田与林地 · ${active} 只</b><strong>${status}</strong></div>
 <p>土系开垦，草系播种，水系浇水。成熟后依作物由草系采集或暗系收割，搬运另算。</p>
 ${p.freed !== undefined ? `<p class="grower-info">专职种植优先用普通形态${p.freed ? '，预设比原排班省 ' + p.freed + ' 个名额' : ''}。兼岗伊莫先完成加工或环境任务。${live ? '两种排班的草稿独立保存。' : ''}</p>` : ''}
 <div class="field-skills">${Object.entries(farmLabels)
   .slice(0, 4)
   .map(([k, label]) => {
     const count = total(crew.filter((w) => w.minutes > 0 && w.skills[k]).map((w) => w.count))
     const needed = farm.neededSkills.has(k)
     return `<span class="${!needed ? 'idle' : count ? '' : 'missing'}">${k} · ${label}<b>${!needed ? '本次无需' : count ? count + ' 只可做' : '缺岗'}</b></span>`
   })
   .join('')}</div><p>一只伊莫可以覆盖多项，人数不相加。</p>
 ${[...farm.blocked].map(([key, missing]) => `<p class="farm-warn">${items[GUIDE.crops[key].id]} 缺${missing.join('、')}，暂时停产。</p>`).join('')}
 ${crew
   .map((w) => {
     const a = pets[w.id]
     const used = total(w.tasks.map((t) => t.minutes))
     const link = live ? `data-action="sim-choose" data-index="${w.i}"` : `data-action="pet-${w.i}"`
     return `<button class="farm-worker" ${link}>${face(w.id)}<span><b>${a.name} · ${a.form} × ${w.count}</b><small>${w.tasks.map((t) => t.task + ' ' + num(t.minutes, 1) + ' 分').join(' · ') || '本小时无需种植作业'}</small><small>${farmSkills(w.id)}</small></span><span>${num(used, 1)} / ${num(w.minutes, 1)} 分${ic('chevron-right', 14)}</span></button>`
   })
   .join('')}
 <p>每只每小时共 60 分钟，已扣除兼任其他岗位的时间。按组汇总，点击伊莫${live ? '试换人选' : '查看岗位'}。</p>
 ${live && level >= 8 ? `<div class="farm-actions">${simButton('farmSuggest', '试算少派 1 只', '', 'primary')}${farmUndo?.key === simKey() ? simButton('farmUndo', '撤销兼岗调整', '', 'reset') : ''}</div>` : ''}
 <details><summary>兼岗怎么选</summary>
 <p>基础蟹葱葱（土 3、草 2）适合开垦较多的地块。山地埋埋（土 2、草 3）偏播种和采集，基础埋埋不能开垦。莲冠龙（草 3、水 2）可以兼顾浇水。</p>
 <p>三者都能搬运，但都没有暗系收割能力。海滨水露露和海滨水涟涟均可兼顾浇水和收割。种高粱、小麦时可考虑森林淬刃螳螂（草 2、暗 3）或夜晚漂漂獭（水 3、暗 2）。</p></details></div>`
}

function rows(r) {
  if (sub === 'plots')
    return `<p class="hint">选中作物后点击地块换种。再次点击同种作物可清空地块。</p>
    <label class="water"><input type="checkbox" id="water" ${draft.water ? 'checked' : ''}> 自动浇水</label>${plots(0, r)}${plots(1, r)}${farmBoard(r.farm, true)}`
  if (sub === 'machines')
    return (
      `<p class="hint">按本级可用台数调整推荐产线。相同设施共用上限，减至 0 可停产。</p>` +
      p.lines
        .map((l, i) => {
          if (l.crop) return ''
          const rate = r.outputs.find((o) => o.i === i).rate
          return `<div class="editrow">${img(l.id)}<div><b>${name(l)}</b><small>${l.facility} · ${l.watts ? '电力 ' + l.watts * draft.qty[i] + ' W' : l.skill + (l.mbti ? ' · 性格 ' + l.mbti : '')} · 约 ${num(rate, 1)}/小时</small>${l.familyName ? '<small>' + playRule(l) + '</small>' : ''}</div>
      ${stepper('qty', i, draft.qty[i], maxLine(i), name(l))}</div>`
        })
        .join('')
    )
  return (
    '<p class="hint">可更换伊莫或减少在岗数量。选择「按推荐或实际性格」后，可逐组指定性格。留空的组按推荐字母计算，匹配设施工作速度 +20%。</p>' +
    farmBoard(r.farm, true) +
    p.members.map(workerRow).join('')
  )
}

function paintSim() {
  const r = simulate(p, draft, GUIDE.crops),
    h = draft.duration
  const diff = Math.round((r.net - p.net) * h) || 0
  $('.sub').innerHTML = [
    ['plots', '种植区'],
    ['machines', '生产设备'],
    ['staffTab', '工作伊莫'],
  ]
    .map(([key, label]) =>
      simButton(key, label, '', (key === 'staffTab' ? 'staff' : key) === sub ? 'active' : ''),
    )
    .join('')
  $('#editor').innerHTML =
    (sub === 'staff'
      ? `<label class="model">性格加成<select id="fit">${[
          ['base', p.matched ? '推荐方案（全匹配）' : '推荐方案（无加成）'],
          ['match', '按推荐或实际性格'],
          ['none', '不计性格加成'],
        ]
          .map(
            ([key, label]) =>
              `<option value="${key}" ${(draft.personality || 'base') === key ? 'selected' : ''}>${label}</option>`,
          )
          .join('')}</select></label>`
      : '') + rows(r)
  paintAllocation()
  const stars = starYield(r.grid.residents, starConfig(), level)
  const conflicts = p.members.flatMap((m, i) => {
    const { skipped } = preference(p, i, draft.ids[i], draft)
    return draft.staff[i] && skipped.length ? [pets[draft.ids[i]].name] : []
  })
  const notes = [
    ...[...r.farm.blocked].map(
      ([key, missing]) => items[GUIDE.crops[key].id] + ' 缺' + missing.join('、') + '，请调整种植组',
    ),
    ...(r.farm.ratio < 1 ? ['种植工时不足，可运转作物预计完成 ' + num(r.farm.ratio * 100, 1) + '%'] : []),
    ...(p.matched && (!draft.personality || draft.personality === 'base') && conflicts.length
      ? [
          conflicts.join('、') +
            ' 无法匹配全部岗位。当前收益按全匹配估算，可在「工作伊莫」按推荐或实际性格重算。',
        ]
      : []),
    ...(r.grid.ratio < 0.999999
      ? [
          '电力效率 ' +
            num(r.grid.efficiency * 100, 1) +
            '%，达到 120% 还差 ' +
            num(r.grid.load * 1.2 - r.grid.supply, 1) +
            ' W',
        ]
      : []),
    ...r.shortfalls.map((a) => `${items[a.for]} 缺 ${items[a.id]} × ${num(a.qty * h, 1)}`),
    ...r.warnings.map((w) =>
      w.pet
        ? `${pets[w.pet].name} 缺 ${w.qty} 只`
        : w.food
          ? `口粮需补充 ${items[w.food]} × ${num(w.qty * h, 1)}`
          : `${items[w.id]} 缺少${w.zone}环境`,
    ),
  ]
  $('#projection').innerHTML = `<div class="earn">
  <div class="head"><h2>${ic('coins', 21)}模拟净收入</h2><div class="period">${[1, 8, 24].map((t) => simButton('time', t + 'h', 'data-index="' + t + '"', h === t ? 'on' : '')).join('')}</div></div>
  <div class="money">${img(1010, 'home-coin')}${num(r.net * h)} <small>家园币</small></div>
  <div class="balance"><span>对比推荐<b>${diff > 0 ? '+' : ''}${num(diff)}</b></span><span>种子支出<b>${short(r.seed * h)}</b></span></div>
  ${level >= 8 ? `<div class="starline">${img(1011)}住宅 ${r.grid.residents} 只 · ${h} 小时约 ${num((stars.daily * h) / 24, 1)} 星</div>` : ''}
  ${simButton('results', '查看产量和销售明细 ' + ic('chevron-right', 16), '', 'ledger')}</div>
  <section class="panel">${heading('clipboard-list', '生产检查')}
  ${level >= 12 ? `<div class="checks"><span>用电 / 供电</span><b>${num(r.grid.load)} / ${num(r.grid.supply)} W</b></div>` : ''}
  <div class="checks"><span>工作伊莫（含搬运）</span><b>${total(draft.staff) + p.haul} / ${p.cap}</b></div>
  ${notes.length ? `<div class="warnings">${notes.map((t) => '<div>' + t + '</div>').join('')}</div>` : '<p class="ok">当前配比可满足计划用料</p>'}
  <p class="hint">修改已自动保存。切换等级或阵容会分别保留配置。</p>
  ${simButton('math', '查看模拟规则 ' + ic('info', 15), '', 'reset')}</section>`
  storage.set(simKey(), JSON.stringify(draft))
}
function simAction(action, b) {
  const i = +b.dataset.index
  if (['assign', 'staff', 'confirm'].includes(action)) farmUndo = null
  switch (action) {
    case 'farmSuggest':
      return showFarmSuggestions()
    case 'farmApply': {
      farmUndo = { key: simKey(), ids: draft.ids, staff: draft.staff }
      const next = farmChoices[i].next
      draft.ids = next.ids
      draft.staff = next.staff
      farmChoices = []
      dialog.close()
      break
    }
    case 'farmUndo':
      if (farmUndo?.key !== simKey()) return
      draft.ids = farmUndo.ids
      draft.staff = farmUndo.staff
      farmUndo = null
      break
    case 'plots':
    case 'machines':
    case 'staffTab':
      sub = action === 'staffTab' ? 'staff' : action
      break
    case 'choose':
      return chooseWorker(i)
    case 'assign':
      if (draft.ids[i] !== +b.dataset.id && draft.types) delete draft.types[i]
      draft.ids[i] = +b.dataset.id
      dialog.close()
      break
    case 'brush':
      return picker(i)
    case 'plant':
      brush[i] = +b.dataset.key
      dialog.close()
      break
    case 'tile': {
      const j = +b.dataset.cell,
        row = draft.plots[i]
      row[j] = row[j] === brush[i] ? 0 : brush[i]
      break
    }
    case 'fill':
      draft.plots[i].fill(brush[i])
      break
    case 'qty':
    case 'staff':
      draft[action][i] += Number(b.dataset.delta)
      break
    case 'time':
      draft.duration = i
      break
    case 'reset':
      return modal(
        '恢复推荐配置',
        '<p>这会替换当前等级、当前阵容的模拟配置，其他方案会保留。</p>' +
          simButton('confirm', '恢复推荐', '', 'primary'),
      )
    case 'confirm':
      draft = fresh(p)
      brush = draft.plots.map((row) => row[0])
      dialog.close()
      break
    case 'results': {
      const r = simulate(p, draft, GUIDE.crops)
      const table = (list, key) =>
        list
          .map(
            (o) =>
              `<div class="sale">${img(o.id)}${items[o.id]} × ${num(o[key] * draft.duration, 1)}<b>${key === 'n' ? img(1010, 'home-coin') + '+' + num(o.coin * draft.duration) : ''}</b></div>`,
          )
          .join('')
      return modal(
        draft.duration + ' 小时模拟明细',
        '<h3>净余可售</h3>' +
          (table(r.sales, 'n') || '<p>暂无剩余物品</p>') +
          '<h3>各产线总产量</h3>' +
          table(r.outputs, 'rate'),
      )
    }
    case 'math':
      return modal(
        '模拟规则',
        '<p>按推荐方案稳定运行时的平均产量推算。种植区格子表示地块数量，不模拟真实距离或覆盖范围。默认沿用原配套设施，换种时假设已有同档环境可以覆盖新地块。光照和温度不足时会提示。</p><p>同一作物分布在多个温区时，按推荐比例估算。设备按推荐的单台平均产量线性缩放。加工岗位按能力等级对应的工作速度和人数折算，环境岗位按人数折算，种植组按每小时实际作物轮次和工序分配时间，先留出原方案中的非种植工时。每道工序预估走动半分钟，自动浇水按两次算。缺少必要能力的作物停产，其余作物按共同可完成比例估算。按在岗发电量和实际用电折算电力效率，增加设备假设其他岗位和搬运能力足够，不模拟实际寻路。</p><p>选择按推荐或实际性格时，每组按一种性格计算。推荐字母随在用设备的估计工时调整，冲突时优先匹配工时较长的一项。电力、种植、环境和发电不计性格加成。</p><p>模拟从零库存开始，按原料依赖先后加工，同一原料优先供应列表靠前且可开工的产线。按推荐数量留出口粮，缺少时假设外部补充。剩余物品全部出售，再扣除种子成本。小数为时均值折算。</p>',
      )
  }
  paintSim()
}
document.addEventListener('change', (e) => {
  if (e.target.matches('.actual-type')) {
    draft.types ??= {}
    draft.types[e.target.dataset.index] = e.target.value
    paintSim()
  }
  if (e.target.id === 'fit') {
    draft.personality = e.target.value
    paintSim()
  }
  if (e.target.id === 'water') {
    draft.water = e.target.checked
    paintSim()
  }
})
function eligible(m, id) {
  const pet = pets[id]
  return (
    pet &&
    (!pet.grower || (m.farm && m.farm.reserve === 0)) &&
    m.requirements.every(([job, min, family]) => (!family || family === pet.family) && pet.skills[job] >= min)
  )
}
// Earlier saves allowed any Leisure worker on the quick pearl recipe.
function repairRoster(plan, state) {
  state.ids = plan.members.map((m, i) => {
    const id = state.ids?.[i]
    if (eligible(m, id)) return id
    if (state.types) delete state.types[i]
    return m.id
  })
}
function alternatives(m) {
  const score = (id) => total(m.jobs.map((j) => pets[id].skills[j]))
  return Object.keys(pets)
    .map(Number)
    .filter((id) => eligible(m, id))
    .sort(
      (a, b) =>
        Number(b === m.id) - Number(a === m.id) ||
        (m.farm && !m.farm.reserve ? Number(pets[a].prism) - Number(pets[b].prism) : 0) ||
        score(b) - score(a) ||
        Number(pets[b].prism) - Number(pets[a].prism),
    )
}
function chooseWorker(i) {
  const m = p.members[i]
  const preview = (id) => {
    if (!m.farm) return m.jobs.map((j) => j + ' Lv.' + pets[id].skills[j]).join(' · ')
    const ids = [...draft.ids]
    ids[i] = id
    const farm = simulate(p, { ...draft, ids }, GUIDE.crops).farm
    const info = farm.blocked.size
      ? farm.blocked.size + ' 种作物缺岗'
      : farm.jobs.length
        ? '预计完成 ' + num(farm.ratio * 100, 1) + '%'
        : '暂无作物'
    return farmSkills(id) + '<br>' + info
  }
  modal(
    '更换工作伊莫',
    `<p class="hint">${work(i)} · 同组替换 ${draft.staff[i]} 只。下列伊莫可承担本组全部岗位。${m.farm ? '下方按当前地块和全组能力重新分配种植工时。' : '环境岗位按人数折算。'}</p>` +
      alternatives(m)
        .map((id) =>
          simButton(
            'assign',
            face(id) +
              `<span class="petinfo"><strong>${pets[id].name} · ${pets[id].form}${id === m.id ? '<em>推荐</em>' : ''}</strong>${trait(i, id, true, draft)}
      <span>${preview(id)}</span></span>${draft.ids[i] === id ? ic('check') : ''}`,
            `data-index="${i}" data-id="${id}"`,
            'member',
          ),
        )
        .join(''),
  )
}
function personalitySelector(i, id) {
  if (draft.personality !== 'match' || !p.lines.some((l) => l.mbti && l.staff.includes(i))) return ''
  const fixed = pets[id].fixed
  const types = ['EI', 'SN', 'TF', 'JP'].reduce(
    (codes, pair) =>
      codes.flatMap((c) =>
        [...pair]
          .filter((x) => fixed.includes(x) || ![...pair].some((y) => fixed.includes(y)))
          .map((x) => c + x),
      ),
    [''],
  )
  return `<select class="actual-type" aria-label="${pets[id].name}实际性格" data-index="${i}"><option value="">按推荐</option>${types.map((t) => `<option ${draft.types?.[i] === t ? 'selected' : ''}>${t}</option>`).join('')}</select>`
}
function workerRow(m, i) {
  const id = draft.ids[i],
    a = pets[id]
  return `<div class="editrow">${face(id)}<div><b>${a.name} · ${a.form}</b><small>${work(i)}</small>${m.farm ? `<small>${farmSkills(id)}</small>` : ''}${trait(i, id, true, draft)}${personalitySelector(i, id)}
    ${simButton('choose', '更换伊莫 ' + ic('chevron-right', 13), 'data-index="' + i + '"', 'reset')}</div>
    ${stepper('staff', i, draft.staff[i], m.count, a.name)}</div>`
}
