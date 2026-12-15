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
  const support = (type) => factor(plan.members.flatMap((m, i) => (m.jobs.includes(type) ? [i] : [])))
  for (const [i, m] of plan.members.entries()) {
    if (draft.staff[i] < m.count) warnings.push({ pet: draft.ids[i], qty: m.count - draft.staff[i] })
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
    const work = Math.min(...c.needs.map(support), draft.water ? support('水') : 1)
    const rate = qty * base * (draft.water ? 1 : c.minutes / c.dry) * work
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
  return { net, grid, seed, shortfalls, outputs, counts, warnings, sales }
}

let draft,
  sub = 'plots',
  brush = [0, 0],
  lastDraft
const simKey = () => 'draft4:' + level + ':' + Number(rainbow) + (choice ? ':' + choice : '')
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
  ${list.map((c) => simButton('plant', img(c.id) + `<span>${name(c)}<small>${c.zone} · ${c.yieldCount} 个 / ${num(c.minutes, 1)} 分钟</small></span>`, `data-index="${j}" data-key="${c.key}"`, brush[j] === c.key ? 'selected' : '')).join('')}</div>`,
  )
}
function maxLine(i) {
  const l = p.lines[i]
  const used = total(p.lines.map((a, j) => (a.facility === l.facility && i !== j ? draft.qty[j] : 0)))
  return p.capacity[l.facility] - used
}
function rows(r) {
  if (sub === 'plots')
    return `<p class="hint">选中作物后点击地块换种。再次点击同种作物可清空地块。</p>
    <label class="water"><input type="checkbox" id="water" ${draft.water ? 'checked' : ''}> 自动浇水</label>${plots(0, r)}${plots(1, r)}`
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
  <div class="money">${num(r.net * h)} <small>家园币</small></div>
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
  switch (action) {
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
              `<div class="sale">${img(o.id)}${items[o.id]} × ${num(o[key] * draft.duration, 1)}<b>${key === 'n' ? '+' + num(o.coin * draft.duration) : ''}</b></div>`,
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
        '<p>按推荐方案稳定运行时的平均产量推算。种植区格子表示地块数量，不模拟真实距离或覆盖范围。默认沿用原配套设施，换种时假设已有同档环境可以覆盖新地块。光照和温度不足时会提示。</p><p>同一作物分布在多个温区时，按推荐比例估算。设备按推荐的单台平均产量线性缩放。加工岗位按能力等级对应的工作速度和人数折算，环境岗位按人数折算，作物按最缺的工种估算。按在岗发电量和实际用电折算电力效率，增加设备假设其他岗位和搬运能力足够，不模拟实际寻路。</p><p>选择按推荐或实际性格时，每组按一种性格计算。推荐字母随在用设备的估计工时调整，冲突时优先匹配工时较长的一项。电力、种植、环境和发电不计性格加成。</p><p>模拟从零库存开始，按原料依赖先后加工，同一原料优先供应列表靠前且可开工的产线。按推荐数量留出口粮，缺少时假设外部补充。剩余物品全部出售，再扣除种子成本。小数为时均值折算。</p>',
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
        score(b) - score(a) ||
        Number(pets[b].prism) - Number(pets[a].prism),
    )
}
function chooseWorker(i) {
  const m = p.members[i]
  modal(
    '更换工作伊莫',
    `<p class="hint">${work(i)} · 同组替换 ${draft.staff[i]} 只。下列伊莫可承担本组全部岗位。种植与环境岗位只按人数折算。</p>` +
      alternatives(m)
        .map((id) =>
          simButton(
            'assign',
            face(id) +
              `<span class="petinfo"><strong>${pets[id].name} · ${pets[id].form}${id === m.id ? '<em>推荐</em>' : ''}</strong>${trait(i, id, true, draft)}
      <span>${m.jobs.map((j) => j + ' Lv.' + pets[id].skills[j]).join(' · ')}</span></span>${draft.ids[i] === id ? ic('check') : ''}`,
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
  return `<div class="editrow">${face(id)}<div><b>${a.name} · ${a.form}</b><small>${work(i)}</small>${trait(i, id, true, draft)}${personalitySelector(i, id)}
    ${simButton('choose', '更换伊莫 ' + ic('chevron-right', 13), 'data-index="' + i + '"', 'reset')}</div>
    ${stepper('staff', i, draft.staff[i], m.count, a.name)}</div>`
}
