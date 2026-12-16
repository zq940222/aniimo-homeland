'use strict'
// The simulation uses the selected recommendation as a steady-state reference.
// Production is routed in dependency order. Shared materials go to earlier lines first.
const fields = ['农田', '林地']
// One observed 40 + 20 layout. These are editable coverage targets for this
// example, not a universal plots-per-worker formula.
const starfrostTargets = { 土: 8, 水: 8, 草: 8, 暗: 2 }
function starfrostPlots() {
  return [
    [[4020081, 30], [4020080, 4], [4001004, 1], [4001001, 1], [4001085, 4]],
    [[4001012, 10], [4020044, 5], [4020043, 1], [4001084, 4]],
  ].map((row) => row.flatMap(([id, n]) => Array(n).fill(id)))
}
function fresh(plan) {
  const plots = fields.map((f) => {
    const row = plan.lines.filter((l) => l.facility === f).flatMap((l) => Array(l.qty).fill(l.key))
    while (row.length < plan.capacity[f]) row.push(0)
    return row
  })
  return {
    plots,
    separateGenerators: true,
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
  // On the maximum-coverage face, minimize total time to show the same
  // work split as the integer optimizer, even when several crews can help.
  const minutes = Array.from({ length: width + 1 }, (_, i) => Number(i > 0 && i < n))
  for (let pivot = 0; pivot < 500; pivot++) {
    let col = objective.findIndex((x, i) => i < width && x < -1e-10)
    if (col < 0) col = minutes.findIndex((x, i) => i < width && Math.abs(objective[i]) < 1e-10 && x < -1e-9)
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
    for (const other of [...matrix, objective, minutes])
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
  const requests = []
  const jobs = new Map(),
    blocked = new Map()
  for (const { c, rate, qty } of plots) {
    if (rate <= 0) continue
    const ops = c.operations.filter((o) => draft.water || o.skill !== '水')
    requests.push({ c, ops, qty, cycles: rate / c.yieldCount })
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
  const coverage = {}, targets = {}, gaps = []
  for (const skill of Object.keys(starfrostTargets)) {
    coverage[skill] = total(crew.filter((w) => w.minutes > 0 && w.skills[skill]).map((w) => w.count))
    const n = draft.farmTargets?.[skill]
    if (!Number.isInteger(n) || n <= 0 || !requests.some((r) => r.ops.some((o) => o.skill === skill))) continue
    targets[skill] = n
    if (n > coverage[skill]) gaps.push(skill + '系差 ' + (n - coverage[skill]) + ' 只')
  }
  return { crew, ratio, blocked, requests, jobs: [...jobs.values()], coverage, targets, gaps }
}

function workerMatches(plan, draft, line, i) {
  if (!line?.mbti) return false
  if (!draft.personality || draft.personality === 'base') return plan.matched
  return (
    draft.personality === 'match' &&
    (draft.types?.[i] || preference(plan, i, draft.ids[i], draft).letters).includes(line.mbti)
  )
}
function simulate(plan, draft, library) {
  const grid = allocation(plan, draft)
  const stock = {},
    prices = {},
    byproducts = {},
    kept = {},
    shortfalls = [],
    outputs = [],
    counts = {},
    warnings = []
  let seed = 0
  const add = (id, n, price) => {
    stock[id] = (stock[id] || 0) + n
    prices[id] = price || 0
  }
  const addSide = (side, batches) => {
    if (!side) return
    const [id, n] = side
    add(id, n * batches)
    byproducts[id] = (byproducts[id] || 0) + n * batches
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
      const fit = workerMatches(plan, draft, line, i)
      const scale = (fit ? 1.2 : 1) / (line?.mbti && plan.matched ? 1.2 : 1)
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
    growing.push({ c, qty, rate: qty * base * (draft.water ? 1 : c.minutes / c.dry) })
  }
  const farm = farmSchedule(plan, draft, growing)
  for (const { c, rate: potential } of growing) {
    const rate = farm.blocked.has(c.key) ? 0 : potential * farm.ratio
    add(c.id, rate, c.price)
    addSide(c.side, rate / c.yieldCount)
    seed += (rate / c.yieldCount) * c.cost
    outputs.push({ id: c.id, key: c.key, rate })
  }
  // Prioritize personal supplies over competing uses of their ingredients.
  for (const id of Object.keys(plan.keep)) kept[id] = 0
  const pending = plan.lines
    .map((l, i) => ({ ...l, i }))
    .filter((l) => !l.crop)
    .sort((a, b) => Number(!!plan.keep[b.id]) - Number(!!plan.keep[a.id]))
  while (pending.length) {
    const k = pending.findIndex(
      (l) => !l.ingredients.some(([id]) => pending.some((a) => a.id === id || a.side?.[0] === id)),
    )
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
    const reserve = Math.min(rate, (plan.keep[l.id] || 0) / 24 - (kept[l.id] || 0))
    if (reserve) kept[l.id] += reserve
    add(l.id, rate - reserve, l.price)
    addSide(l.side, rate / l.output)
    outputs.push({ id: l.id, i: l.i, rate })
  }
  const sales = Object.entries(stock)
    .map(([id, n]) => ({ id, n, coin: n * prices[id] }))
    .filter((a) => a.n > 0.001 && a.coin > 0)
    .sort((a, b) => b.coin - a.coin)
  const net = Object.entries(stock).reduce((s, [id, n]) => s + n * (prices[id] || 0), 0) - seed
  return { net, grid, farm, seed, shortfalls, outputs, counts, warnings, sales, stock, byproducts, kept }
}

// The base member indices are referenced by machines, power and climate.
// Keep those indices stable when the recommended crew needs more groups.
function farmPlan(base, growers) {
  if (!growers) return base
  const members = base.members.map((m) => (fieldOnly(m) ? { ...m, retired: true } : m))
  for (const { id, count } of growers) {
    const jobs = ['土', '草', '水', '暗'].filter((s) => GUIDE.pets[id].skills[s])
    members.push({
      id,
      count,
      jobs,
      requirements: jobs.map((s) => [s, 1, 0]),
      farm: { jobs, reserve: 0 },
      custom: true,
    })
  }
  return { ...base, members }
}
function replant(base, state, growers) {
  const plan = farmPlan(base, growers)
  const types = { ...state.types }
  const ids = plan.members.map((m, i) => (m.custom || m.retired ? m.id : state.ids[i]))
  const staff = plan.members.map((m, i) => (m.retired ? 0 : m.custom ? m.count : state.staff[i]))
  for (const key of Object.keys(types))
    if (+key >= base.members.length || fieldOnly(base.members[key])) delete types[key]
  return { plan, next: { ...state, types, ids, staff, growers } }
}
function farmInput(plan, run, config, rv, mode) {
  const fixed = [],
    costs = new Map()
  const required = { ...run.farm.targets }
  let cap = run.grid.residents
  for (const worker of run.farm.crew) {
    if (fieldOnly(plan.members[worker.i])) cap += worker.count
    else if (worker.minutes > 0) {
      fixed.push({ skills: worker.skills, minutes: worker.minutes })
      for (const skill of Object.keys(required))
        if (worker.skills[skill]) required[skill] = Math.max(0, required[skill] - worker.count)
    }
  }
  // Use requested operations, including work now blocked by a missing skill.
  for (const { ops, cycles } of run.farm.requests) {
    if (!cycles) continue
    for (const op of ops) {
      if (!costs.has(op.skill)) costs.set(op.skill, [0, 0, 0, 0])
      op.minutes.forEach((v, i) => (costs.get(op.skill)[i] += v * cycles))
    }
  }
  const jobs = [...costs].map(([skill, minutes]) => ({ skill, minutes }))
  const unique = new Map()
  for (const [key, pet] of Object.entries(GUIDE.pets)) {
    const ratings = jobs.map((j) => pet.skills[j.skill] || 0)
    if (!ratings.some(Boolean)) continue
    const hash = [pet.prism, ...ratings].join('/')
    const { skills, prism } = pet
    const prev = unique.get(hash)
    if (!prev || (skills.搬运 || 0) > (prev.skills.搬运 || 0))
      unique.set(hash, { id: Number(key), skills, prism })
  }
  const carry = !plan.haul && !fixed.some((w) => w.skills.搬运)
  const pool = [...unique.values()]
  const candidates = pool.filter(
    (c) =>
      !pool.some(
        (other) =>
          c !== other &&
          (c.prism || !other.prism) &&
          (!carry || !c.skills.搬运 || other.skills.搬运) &&
          jobs.every(({ skill }) => (other.skills[skill] || 0) >= (c.skills[skill] || 0)),
      ),
  )
  return {
    jobs,
    required,
    fixed,
    candidates,
    cap,
    carry,
    housing: {
      ...config,
      // The optimizer may free more seats than the current roster has.
      both: config.maximum ? cap : config.both,
      enabled: rv >= 8,
      jar: config.jar || jarCapacity(rv),
    },
    mode,
  }
}

let draft,
  sub = 'plots',
  brush = [0, 0],
  lastDraft,
  samplePreview = null
const simKey = () =>
  (preferGrowers ? 'farm7:' : 'draft7:') + level + ':' + Number(rainbow) + (choice ? ':' + choice : '')
function beginSamplePreview(targets) {
  if (samplePreview) return
  samplePreview = { draft, plan: p, brush, undo: farmUndo }
  draft = { ...structuredClone(draft), plots: starfrostPlots(), farmTargets: targets }
  brush = draft.plots.map((row) => row[0])
  farmUndo = null
}
function endSamplePreview(apply = false) {
  if (!samplePreview) return
  const previewDraft = draft
  const previewBrush = brush
  draft = samplePreview.draft
  p = samplePreview.plan
  brush = samplePreview.brush
  farmUndo = samplePreview.undo
  samplePreview = null
  if (apply) {
    draft.plots = previewDraft.plots
    draft.farmTargets = previewDraft.farmTargets
    brush = previewBrush
  }
}
// Old drafts stored all generators in one row. Insert the new rows at the
// preset indices, before any ordinary or custom growers, keeping their edits.
function migrateDevices(plan, state) {
  if (state?.separateGenerators || !plan.matched || !Array.isArray(state?.staff) || !Array.isArray(state.ids)) return
  const [first, ...extra] = plan.devices.find((d) => d.zone === '供电')?.staff || []
  if (state.staff.length + extra.length !== plan.members.length) return
  if (extra.length) {
    const n = state.staff[first]
    state.staff[first] = Math.min(n, 1)
    extra.forEach((index, j) => {
      state.staff.splice(index, 0, Number(n > j + 1))
      state.ids.splice(index, 0, state.ids[first])
      if (state.types) {
        const shifted = {}
        for (const [key, type] of Object.entries(state.types)) shifted[+key >= index ? +key + 1 : key] = type
        state.types = shifted
      }
    })
  }
  plan.members.forEach((m, i) => {
    if (m.previousId && state.ids[i] === m.previousId) state.ids[i] = m.id
  })
  state.separateGenerators = true
}
function simView() {
  const data = fresh(p)
  try {
    draft = JSON.parse(storage.get(simKey())) || data
  } catch {
    draft = data
  }
  const groups = draft?.growers
  const valid =
    Array.isArray(groups) &&
    groups.length <= p.cap &&
    groups.every(
      (g) =>
        g &&
        Number.isInteger(g.id) &&
        pets[g.id] &&
        Number.isInteger(g.count) &&
        g.count > 0 &&
        g.count <= p.cap,
    )
  const saved = valid ? farmPlan(p, groups) : p
  migrateDevices(saved, draft)
  if (
    (groups != null && !valid) ||
    !draft?.plots ||
    draft.qty?.length !== data.qty.length ||
    draft.staff?.length !== saved.members.length ||
    draft.staff.some(
      (n, i) =>
        !Number.isInteger(n) || n < 0 || n > saved.members[i].count || (saved.members[i].retired && n),
    ) ||
    total(draft.staff) + p.haul > p.cap
  )
    draft = data
  else p = saved
  repairRoster(p, draft)
  if (lastDraft !== simKey()) {
    farmUndo = null
    lastDraft = simKey()
    brush = fields.map((f, j) => draft.plots[j].find(Boolean) || data.plots[j].find(Boolean) || 0)
  }
  return `<div class="studio"><section class="panel board">
  <div class="head"><h2>${ic('layout-grid', 21)}模拟配置</h2>${btn('sim-reset', '恢复推荐', 'reset')}</div>
  <div id="sample-preview"></div><div class="sub"></div><div id="editor"></div></section>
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
        const label =
          f +
          (i + 1) +
          ' · ' +
          (c ? name(c) + (c.needs.includes('暗') ? ' · 暗系收割' : ' · 草系采集') : '空地')
        return simButton(
          'tile',
          c ? img(c.id) : '+',
          `title="${label}" aria-label="${label}" data-index="${j}" data-cell="${i}"`,
        )
      })
      .join('')}</div>
    <div class="legend">${list
      .filter((c) => r.counts[c.key])
      .map(
        (c) =>
          `<span>${img(c.id)}${name(c)} × ${r.counts[c.key]} · ${c.needs.includes('暗') ? '收割' : '采集'}</span>`,
      )
      .join('')}</div>`
}
function picker(j) {
  const list = Object.values(GUIDE.crops).filter((c) => c.facility === fields[j] && c.min <= level)
  modal(
    '选择' + fields[j] + '作物',
    `<p class="hint">选择后点地块换种，或按「铺满」替换该区全部地块。</p><div class="palette">
  ${simButton('plant', '<span>＋ 留空<small>可预留活动地块</small></span>', `data-index="${j}" data-key="0"`, 'reserve-plot')}
  ${list.map((c) => simButton('plant', img(c.id) + `<span>${name(c)}<small>${c.zone} · ${c.yieldCount} 个 / ${num(c.minutes, 1)} 分钟</small><small>${farmTasks(c, draft.water)}</small></span>`, `data-index="${j}" data-key="${c.key}"`, brush[j] === c.key ? 'selected' : '')).join('')}</div>`,
  )
}
function farmSettings(loadPlots) {
  const targets = loadPlots ? starfrostTargets : draft.farmTargets || {}
  modal(
    loadPlots ? '星霜混种 · 40 块农田和 20 块林地' : '种植组能力目标',
    `<form id="farm-settings">
    ${loadPlots ? `<p>农田 · 快速龙舌兰 30、优质土豆 4、棉花 1、甘蔗 1、仔仔姜 4。<br>林地 · 可可 10、快速椰子 5、快速柠檬 1、霜雪松针 4。</p>
    <p>先用临时布局试算，不覆盖本档。点「应用样例」才保存地块与能力目标。示例需要暗系收割 9 块、草系采集 51 块。活动作物计入工时，收获自留。</p>` : ''}
    <p>填希望能参与每项工作的最少只数。兼岗须有剩余工时，同一只可以覆盖多项。填 0 只检查工时，没有对应工序的目标暂不生效。</p>
    ${Object.keys(starfrostTargets).map((skill) =>
      `<label class="model">${skill}系 · ${farmLabels[skill]}<input type="number" min="0" max="${p.cap}" required name="${skill}" value="${targets[skill] || 0}"></label>`
    ).join('')}
    <p class="hint">样例根据一次游戏需求估算，假设土 10 扣除 2 座人工矿山、水 12 扣除 4 口人工水井，草 8 和暗 2 都留给种植。其他设施或布局请按实际调整。目标只约束推荐，应用换班后才会变更人数和住宅收益。</p>
    <div class="farm-actions"><button class="primary" type="submit">${loadPlots ? '开始试算' : '更新推荐'}</button>
    <button class="reset" type="button" id="farm-clear">目标清零</button></div></form>`,
  )
  const form = $('#farm-settings')
  $('#farm-clear').onclick = () => {
    for (const input of form.querySelectorAll('input')) input.value = 0
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const values = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, Number(v)]))
    if (loadPlots) beginSamplePreview(values)
    else draft.farmTargets = values
    dialog.close()
    paintSim()
    if (loadPlots) $('[data-action="sim-sampleCancel"]')?.focus()
  }
}
let farmUndo = null,
  farmChoices = [],
  farmVersion = 0,
  farmTimer,
  farmWorker,
  localFarmEngine,
  farmTab = 0
function localSolve(input) {
  if (!localFarmEngine) {
    const load = (file) =>
      new Promise((resolve, reject) => {
        const tag = document.createElement('script')
        tag.src = 'assets/solver/' + file + '.js'
        tag.onload = resolve
        tag.onerror = reject
        document.head.append(tag)
      })
    localFarmEngine = Promise.all(['highs', 'highs-wasm', 'optimize'].map(load)).then(() => loadFarmEngine())
  }
  return localFarmEngine.then((engine) => optimizeFarm(engine, input))
}
function solveLive(input, seq) {
  if (!input.jobs.length) return Promise.resolve({ growers: [], minutes: 0, ratio: 1 })
  if (location.protocol === 'file:' || !window.Worker) return localSolve(input)
  return new Promise((resolve, reject) => {
    farmWorker ??= new Worker('assets/solver/optimize.js')
    const worker = farmWorker
    function clear() {
      worker.removeEventListener('message', receive)
      worker.removeEventListener('error', fail)
    }
    function fail(err) {
      clear()
      if (worker === farmWorker) {
        worker.terminate()
        farmWorker = null
      }
      reject(err)
    }
    function receive(e) {
      if (e.data.seq !== seq) return
      clear()
      if (e.data.error) reject(Error(e.data.error))
      else resolve(e.data.result)
    }
    worker.addEventListener('message', receive)
    worker.addEventListener('error', fail)
    worker.postMessage({ input, seq })
  })
}
function compareFarms() {
  const host = $('#auto-farm')
  if (!host || !farmChoices.length) return
  const conf = starConfig()
  const current = simulate(p, draft, GUIDE.crops)
  const prior = residential(current.grid, conf, level)
  const same = (a, b) =>
    a.growers.length === b.growers.length &&
    a.growers.every((g, i) => g.id === b.growers[i].id && g.count === b.growers[i].count)
  const distinct = farmChoices.length > 1 && !same(farmChoices[0], farmChoices[1])
  const index = distinct ? farmTab : 0
  const { growers, trial, minutes, plan } = farmChoices[index]
  const grid = trial.grid
  const stars = residential(grid, conf, level)
  const delta = (v, d = 0) => (Math.abs(v) < 0.5 * 10 ** -d ? '0' : (v > 0 ? '+' : '') + num(v, d))
  const count = total(growers.map((g) => g.count))
  const loss = starYield(grid.residents, conf, level).daily - stars.daily
  const net = (trial.net - current.net) * 24
  const currentCrew = current.farm.crew.filter((w) => fieldOnly(p.members[w.i]))
  const unchanged = same({ growers: currentCrew }, farmChoices[index])
  const mixed = trial.farm.crew.filter((w) => !fieldOnly(plan.members[w.i]) && w.tasks.length)
  const assigned = trial.farm.crew.filter((w) => fieldOnly(plan.members[w.i]))
  const duties = (w) => w.tasks.map((t) => t.task + ' ' + w.skills[t.skill] + '级').join(' · ') ||
    '机动补位 · ' + farmSkills(w.id)
  host.innerHTML = `<div class="head"><b>${ic('sprout', 17)} 按作物推荐</b>
 ${level >= 8 ? btn('housing', '住宅设置 ' + ic('settings-2', 14), 'reset') : ''}</div>
 <p>先满足当前作物工时，固定加工、发电与环境岗位。${level >= 8 ? '保星方案优先提高住宅日产，同收益少用虹光。' : '优先节省名额，同人数少用虹光。'}</p>
 ${
   distinct
     ? `<div class="mix-tabs">${farmChoices
         .map(({ trial }, i) => {
           const s = residential(trial.grid, conf, level)
           return simButton(
             'farmTab',
             `<b>${i ? '省工时' : level >= 8 ? '保祈愿星' : '少用虹光'}</b>
   <small>${num(farmChoices[i].minutes, 1)} 分 / 时</small>
   ${level >= 8 ? `<span>${img(1011)}${num(s.daily, 1)} 星 / 天</span>` : ''}`,
             `data-index="${i}" aria-pressed="${index === i}"`,
           )
         })
         .join('')}</div>`
     : ''
 }
 <div class="mix-head"><strong>专职 ${count} 只 · 普通 ${count - grid.farmPrisms} / 虹光 ${grid.farmPrisms}</strong>
 <span>${trial.farm.ratio < 1 ? '工时不足 · ' + num(trial.farm.ratio * 100, 1) + '%' : trial.farm.jobs.length ? '工时充足' : '无需种植'}</span></div>
 ${Object.keys(trial.farm.targets).length ? '<p>换班后覆盖（含兼岗） · ' + coverageText(trial.farm) + '</p>' : ''}
 <div class="mix-roster">${assigned.map((w) => `<div>${face(w.id)}<span><b>${pets[w.id].name} · ${pets[w.id].form} × ${w.count}</b><small>${duties(w)}</small></span></div>`).join('')}</div>
 ${mixed.length ? `<p>兼岗协助 · ${mixed.map((w) => pets[w.id].name + ' × ' + w.count + '（' + duties(w) + '）').join('、')}</p>` : ''}
 <div class="mix-income"><span>${img(1010)}日净收入 ${short(trial.net * 24)}<small>较当前 ${delta(net)} 币</small></span>
 ${level >= 8 ? `<span>${img(1011)}入住 ${stars.seats} 只 · ${num(stars.daily, 1)} 星<small>较当前 ${delta(stars.daily - prior.daily, 1)} 星 / 天</small></span>` : ''}</div>
 ${level >= 8 ? `<p>${conf.maximum ? '按虹光闪耀住满计算，种植使用的虹光另计。可在住宅设置中自定义阵容。' : conf.limited ? `共用虹光 ${conf.pool + conf.dual} 只。${loss ? '同等住宅名额下，派去种地少产 ' + num(loss, 1) + ' 星 / 天。' : '这套分工不损失住宅加成。'}` : '未填共用虹光数量，暂不限虹光，不计其住宅加成。可在住宅设置中填写。'}</p>` : ''}
 ${net < -0.5 ? '<p class="farm-warn">模拟净收入下降，请先核对种子支出和加工余量。</p>' : ''}
 <div class="farm-actions">${unchanged ? '<strong>当前模拟已采用</strong>' : simButton('farmApply', '应用到模拟器', `data-index="${index}"`, 'primary')}
 ${farmUndo?.key === simKey() ? simButton('farmUndo', '撤销换班', '', 'reset') : ''}</div>
 <details><summary>推荐怎么算</summary><p>先尽量让每种作物按计划运转，再比较住宅日产。省工时方案先少占名额，再缩短合计用时。预计每小时共需 ${num(minutes, 1)} 分钟，含兼岗。只限制共用虹光总数，假设各品种可获得。推荐不调整作物和生产线，游戏内需手动派驻。</p></details>`
}
function recommendFarm(run) {
  clearTimeout(farmTimer)
  const host = $('#auto-farm')
  const key = ++farmVersion
  farmChoices = []
  if (!host) return
  const input = farmInput(p, run, starConfig(), level, 'stars')
  farmTimer = setTimeout(async () => {
    const stale = () => key !== farmVersion || !host.isConnected
    try {
      for (const mode of ['stars', 'time']) {
        const result = await solveLive({ ...input, mode }, key)
        if (stale()) return
        if (!result) {
          if (!farmChoices.length)
            host.innerHTML =
              (Object.keys(run.farm.targets).length
                ? '名额或能力不足，无法同时满足覆盖目标和作业要求。可调整种植目标或释放工作名额。'
                : '可用名额或技能不足，暂时无法覆盖全部作物。请释放生产名额或减少地块。') +
              (farmUndo?.key === simKey() ? simButton('farmUndo', '撤销换班', '', 'reset') : '')
          return
        }
        const { plan, next } = replant(variants[choice], draft, result.growers)
        const trial = simulate(plan, next, GUIDE.crops)
        if (trial.farm.blocked.size || trial.farm.gaps.length || trial.grid.residents < 0 || trial.farm.ratio + 1e-6 < result.ratio)
          throw Error('排班校验失败')
        farmChoices.push({ ...result, plan, trial })
        compareFarms()
        if (!input.jobs.length) break
      }
    } catch (error) {
      if (stale()) return
      console.warn(error)
      if (!farmChoices.length)
        host.innerHTML =
          '本次未能完成试算，当前排班已保留。' +
          simButton('retry', '重试', '', 'reset') +
          (farmUndo?.key === simKey() ? simButton('farmUndo', '撤销换班', '', 'reset') : '')
    }
  }, 120)
}

function coverageText(farm) {
  return Object.entries(farm.targets).map(([k, n]) => k + ' ' + farm.coverage[k] + '/' + n).join(' · ')
}
function taskSummary(farm) {
  const kinds = [
    ['土', '开垦'],
    ['草', '播种'],
    ['水', '浇水'],
    ['草', '采集'],
    ['暗', '收割'],
  ]
  function cropsFor(task) {
    return farm.requests.filter((r) => r.ops.some((o) => o.task === task))
  }
  return `<div class="field-skills">${kinds
    .map(([skill, task]) => {
      const count = farm.coverage[skill]
      const need = cropsFor(task).length
      return `<span class="${!need ? 'idle' : count ? '' : 'missing'}">${skill} · ${task}<b>${!need ? '本次无需' : count ? count + ' 只可做' : '缺岗'}</b></span>`
    })
    .join('')}</div>
 <div class="task-crops">${['采集', '收割']
   .map(
     (task) =>
       `<div><b>${task === '采集' ? '草系采集' : '暗系收割'}</b><div>${
         cropsFor(task)
           .map(({ c, qty }) => `<span>${img(c.id)}${name(c)} × ${qty}</span>`)
           .join('') || '本次无需'
       }</div></div>`,
   )
   .join('')}</div>
 <p>一只伊莫可以覆盖多项，人数不相加。草系播种和采集共用工时，暗系收割另算。</p>`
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
        ? farm.gaps.length ? '覆盖未达标' : '平均工时足够'
        : '暂无作物'
  return `<div class="farm-board"><div class="head"><b>${ic('sprout', 17)} 农田与林地 · ${active} 只</b><strong>${status}</strong></div>
 <p>土系开垦，草系播种，水系浇水。成熟后依作物由草系采集或暗系收割，搬运另算。</p>
 ${taskSummary(farm)}
 ${live ? `<div class="farm-actions">${simButton('targets', '调整能力目标', '', 'reset')}<span>${coverageText(farm) || '仅按工时推荐'}</span></div>
 <p>${farm.gaps.length ? '种植组未达目标 · ' + farm.gaps.join('、') + '。' : ''}覆盖按可参与的伊莫统计，未模拟同时成熟时的排队。</p>` : ''}
 ${live ? '<section id="auto-farm" aria-live="polite">正在按当前作物匹配伊莫…</section><h3>当前排班</h3>' : '<a href="#sim" class="field-summary">进入模拟器按作物自动配班 →</a>'}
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
 <details><summary>兼岗怎么选</summary>
 <p>基础蟹葱葱（土 3、草 2）适合开垦较多的地块。山地埋埋（土 2、草 3）偏播种和采集，基础埋埋不能开垦。莲冠龙（草 3、水 2）可以兼顾浇水。</p>
 <p>虹光刺剑玫（草 4、水 3）能播种、采集和浇水，手工 4 不能代替暗系收割。以上三种普通伊莫都能搬运，但都没有暗系收割能力。海滨水露露和海滨水涟涟均可兼顾浇水和收割。种高粱、小麦时可考虑森林淬刃螳螂（草 2、暗 3）或夜晚漂漂獭（水 3、暗 2）。</p></details></div>`
}

function rows(r) {
  if (sub === 'plots')
    return `<aside class="event-seed-note">${ic('sprout', 21)}
    <div><strong>种植安排与能力覆盖</strong>可为种植组设置最低能力人数。仔仔姜和霜雪松针计入工时，产出自留。
    <div class="farm-actions">${simButton('targets', '设置能力目标', '', 'reset')}
    ${!samplePreview && level >= 21 && draft.plots[0].length === 40 && draft.plots[1].length === 20 ? simButton('starfrost', '试算星霜混种样例', '', 'reset') : ''}</div></div></aside>
    <p class="hint">选中作物后点击地块换种，再次点击可清空。</p>
    <label class="water"><input type="checkbox" id="water" ${draft.water ? 'checked' : ''}> 自动浇水</label>${plots(0, r)}${plots(1, r)}${farmBoard(r.farm, true)}`
  if (sub === 'machines') return machineBoard(r)
  return (
    '<p class="hint">可更换伊莫或减少在岗数量。选择「按推荐或实际性格」后，可逐组指定性格。留空的组按推荐字母计算，匹配设施工作速度 +20%。</p>' +
    prismDirectory() +
    farmBoard(r.farm, true) +
    p.members.map((m, i) => (m.retired ? '' : workerRow(m, i))).join('')
  )
}

function paintSim() {
  const r = simulate(p, draft, GUIDE.crops),
    h = draft.duration
  const diff = Math.round((r.net - p.net) * h) || 0
  $('[data-action="sim-reset"]').disabled = Boolean(samplePreview)
  $('#sample-preview').innerHTML = samplePreview
    ? `<aside class="event-seed-note">${ic('sprout', 21)}<div><strong>正在试算星霜混种样例</strong>
    退出或刷新会保留原配置。应用只保存试算地块和能力目标，不保存临时换班或设备调整。
    <div class="farm-actions">${simButton('sampleApply', '应用样例', '', 'primary')}
    ${simButton('sampleCancel', '退出试算', '', 'reset')}</div></div></aside>`
    : ''
  $('.sub').innerHTML = [
    ['plots', '种植区'],
    ['machines', '生产设备'],
    ['staffTab', '工作伊莫'],
  ]
    .map(([key, label]) =>
      simButton(key, label, '', (key === 'staffTab' ? 'staff' : key) === sub ? 'active' : ''),
    )
    .join('')
  const search = $('#machine-search')?.value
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
  if (search && sub === 'machines') {
    $('#machine-search').value = search
    filterMachines()
  }
  paintAllocation()
  recommendFarm(r)
  const stars = residential(r.grid, starConfig(), level)
  const conflicts = p.members.flatMap((m, i) => {
    const { skipped } = preference(p, i, draft.ids[i], draft)
    return draft.staff[i] && skipped.length ? [pets[draft.ids[i]].name] : []
  })
  const notes = [
    ...r.farm.gaps.map((gap) => '种植覆盖目标 · ' + gap),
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
    ...Object.entries(r.kept)
      .filter(([id, n]) => n < p.keep[id] / 24 - 1e-6)
      .map(([id, n]) => items[id] + ' 自留不足，缺 ' + num((p.keep[id] / 24 - n) * h, 2)),
    ...r.shortfalls.map((a) => `${items[a.for]} 缺 ${items[a.id]} × ${num(a.qty * h, 1)}`),
    ...r.warnings.map((w) =>
      w.pet ? `${pets[w.pet].name} 缺 ${w.qty} 只` : `${items[w.id]} 缺少${w.zone}环境`,
    ),
  ]
  $('#projection').innerHTML = `<div class="earn">
  <div class="head"><h2>${ic('coins', 21)}模拟净收入</h2><div class="period">${[1, 8, 24].map((t) => simButton('time', t + 'h', 'data-index="' + t + '"', h === t ? 'on' : '')).join('')}</div></div>
  <div class="money">${img(1010, 'home-coin')}${num(r.net * h)} <small>家园币</small></div>
  <div class="balance"><span>对比推荐<b>${diff > 0 ? '+' : ''}${num(diff)}</b></span><span>种子支出<b>${short(r.seed * h)}</b></span></div>
  ${level >= 8 ? `<div class="starline">${img(1011)}入住 ${stars.seats} 只 · ${h} 小时可收 ${num(collectedStars(stars, h), 1)} 星</div>` : ''}
  ${stockForecast(r, h)}
  ${eventSeedNote}
  ${simButton('results', '查看产量和销售明细 ' + ic('chevron-right', 16), '', 'ledger')}</div>
  <section class="panel">${heading('clipboard-list', '生产检查')}
  ${level >= 12 ? `<div class="checks"><span>用电 / 供电</span><b>${num(r.grid.load)} / ${num(r.grid.supply)} W</b></div>` : ''}
  <div class="checks"><span>工作伊莫（含搬运）</span><b>${total(draft.staff) + p.haul} / ${p.cap}</b></div>
  ${notes.length ? `<div class="warnings">${notes.map((t) => '<div>' + t + '</div>').join('')}</div>` : '<p class="ok">当前配比可满足计划用料</p>'}
  <p class="hint">${samplePreview ? '当前为临时试算，尚未保存。' : '修改已自动保存。切换等级或阵容会分别保留配置。'}</p>
  ${simButton('math', '查看模拟规则 ' + ic('info', 15), '', 'reset')}</section>`
  if (!samplePreview) storage.set(simKey(), JSON.stringify(draft))
}
function simAction(action, b) {
  const i = +b.dataset.index
  if (['assign', 'staff', 'confirm'].includes(action)) farmUndo = null
  switch (action) {
    case 'starfrost':
      if (!samplePreview) return farmSettings(true)
      return
    case 'sampleApply':
    case 'sampleCancel':
      if (!samplePreview) return
      endSamplePreview(action === 'sampleApply')
      sub = 'plots'
      paintSim()
      $('[data-action="sim-starfrost"]')?.focus({ preventScroll: true })
      return
    case 'targets':
      return farmSettings(false)
    case 'catalog':
      return machineCatalog(i)
    case 'retry':
      break
    case 'farmTab':
      farmTab = i
      return compareFarms()
    case 'farmApply': {
      if (!farmChoices[i]) return
      farmUndo = {
        key: simKey(),
        ids: draft.ids,
        staff: draft.staff,
        growers: draft.growers,
        types: draft.types,
      }
      const { plan, next } = replant(variants[choice], draft, farmChoices[i].growers)
      draft = next
      p = plan
      break
    }
    case 'farmUndo':
      if (farmUndo?.key !== simKey()) return
      for (const k of ['growers', 'staff', 'ids', 'types']) draft[k] = farmUndo[k]
      p = farmPlan(variants[choice], draft.growers)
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
      if (!eligible(p.members[i], +b.dataset.id)) return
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
      if (action === 'staff' && +b.dataset.delta > 0 && allocation(p, draft).residents < 1) return
      draft[action][i] += Number(b.dataset.delta)
      break
    case 'time':
      draft.duration = i
      break
    case 'reset':
      if (samplePreview) return
      return modal(
        '恢复推荐配置',
        '<p>这会替换当前等级、当前阵容的模拟配置，其他方案会保留。</p>' +
          simButton('confirm', '恢复推荐', '', 'primary'),
      )
    case 'confirm':
      p = variants[choice]
      draft = fresh(p)
      brush = draft.plots.map((row) => row[0])
      dialog.close()
      break
    case 'results': {
      const r = simulate(p, draft, GUIDE.crops)
      const inventoryTable = (stock) =>
        table(
          Object.entries(stock).map(([id, rate]) => ({ id, rate })),
          'rate',
        )
      const materials = Object.fromEntries(
        Object.entries(r.stock).filter(
          ([id, n]) => n > 1e-6 && (+id === 4001064 || +id === 4001065 || (+id >= 4010169 && +id <= 4010178)),
        ),
      )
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
          '<h3>自留道具与香晶</h3>' +
          inventoryTable(r.kept) +
          '<h3>林地和矿场副产物（加工前）</h3>' +
          inventoryTable(r.byproducts) +
          '<h3>建材净入库（扣除继续加工）</h3>' +
          (inventoryTable(materials) || '<p>暂无建材入库</p>') +
          '<h3>各产线总产量</h3>' +
          table(r.outputs, 'rate'),
      )
    }
    case 'math':
      return modal(
        '模拟规则',
        '<p>按推荐方案稳定运行时的平均产量推算。种植区格子表示地块数量，不模拟真实距离或覆盖范围。默认沿用原配套设施，换种时假设已有同档环境可以覆盖新地块。光照和温度不足时会提示。</p><p>同一作物分布在多个温区时，按推荐比例估算。设备按推荐的单台平均产量线性缩放。加工岗位按能力等级对应的工作速度和人数折算，环境岗位按人数折算，种植组按每小时实际作物轮次和工序分配时间，先留出原方案中的非种植工时。每道工序预估走动半分钟，自动浇水按两次算。缺少必要能力的作物停产，其余作物按共同可完成比例估算。按在岗发电量和实际用电折算电力效率，增加设备假设其他岗位和搬运能力足够，不模拟实际寻路。</p><p>选择按推荐或实际性格时，每组按一种性格计算。推荐字母随在用设备的估计工时调整，冲突时优先匹配工时较长的一项。电力、种植、环境和发电不计性格加成。</p><p>模拟从零库存开始，按原料依赖先后加工，同一原料优先供应列表靠前且可开工的产线。林地副产木块、矿场副产矿砂按实际批次入账，逐级加工为建材。香晶、成长道具和谜立方优先自留，每天各 24 个。仅出售有售价的余量，再扣除种子成本。祈愿星按空瓶开始、等间隔收取并在结束时清瓶估算。小数为时均值折算。</p>',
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
  const generator = p.devices.some((d) => d.zone === '供电' && d.staff.includes(i))
  const grid = generator && allocation(p, draft)
  const preview = (id) => {
    const skills = m.jobs.map((j) => j + ' Lv.' + pets[id].skills[j]).join(' · ')
    if (generator) {
      const watts = p.supply[pets[id].skills.电 - 1]
      const next = generatorSwap(p, grid, i, id)
      const effect = !draft.staff[i] ? '本组未上岗' : !grid.load ? '暂无用电' :
        '全家园 ' + num(next.efficiency * 100, 2) + '% · ' +
        (next.efficiency + 1e-9 >= grid.efficiency ? '效率不降' : '效率下降')
      return skills + ' · ' + num(watts, 1) + ' W/台 · ' + effect
    }
    if (!m.farm) return skills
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
  const ids = alternatives(m)
  const groups = fieldOnly(m) || !rainbow ? [false, true] : [true, false]
  const content = groups
    .map((prism) => {
      const occupied = (id) => prism && draft.ids.some((other, j) => j !== i && draft.staff[j] && other === id)
      const choices = ids.filter((id) => pets[id].prism === prism)
        .sort((a, b) => Number(occupied(a)) - Number(occupied(b)))
      if (!choices.length) return ''
      return (
        `<h3>${prism ? '虹光伊莫' : '普通及其他形态'} · ${choices.length} 种</h3>` +
        choices
          .map((id) =>
            simButton(
              'assign',
              face(id) +
                `<span class="petinfo"><strong>${pets[id].name} · ${pets[id].form}${occupied(id) ? '<em>已在其他岗位</em>' : id === m.id ? '<em>推荐</em>' : ''}</strong>${trait(i, id, true, draft)}
      <span>${preview(id)}</span></span>${draft.ids[i] === id ? ic('check') : ''}`,
              `data-index="${i}" data-id="${id}"`,
              'member',
            ),
          )
          .join('')
      )
    })
    .join('')
  modal(
    '更换工作伊莫',
    `<p class="hint">${work(i)} · 同组替换 ${draft.staff[i]} 只。下列伊莫可承担本组全部岗位。${m.farm ? '种植工时按当前地块重新分配。' : generator ? '按当前方案的发电机等级估算供电。' : p.devices.some((d) => d.staff.includes(i)) ? '环境岗位按在岗人数折算。' : '请留意能力等级和性格对效率的影响。'}</p>` +
      content,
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
    ${stepper('staff', i, draft.staff[i], Math.min(m.count, draft.staff[i] + allocation(p, draft).residents), a.name)}</div>`
}
