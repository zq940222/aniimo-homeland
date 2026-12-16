'use strict'

// The catalogue can be browsed independently of the preset (including at RV 1).
function machineLevel(machine, rv) {
  return machine.unlock.filter((min) => min <= rv).length
}
function batchTime(seconds) {
  const t = Math.round(seconds)
  return (t >= 60 ? Math.floor(t / 60) + '分' : '') + (t % 60 ? (t % 60) + '秒' : '')
}
function batchItems(pairs) {
  return pairs.map(([title, n]) => title + ' × ' + n).join('、')
}
function currentBatch(line, recipe, grid) {
  if (line.watts) {
    if (!grid.efficiency) return '无供电'
    return (
      '供电 ' + num(grid.efficiency * 100, 1) + '% · ' + batchTime(recipe.electric / grid.efficiency) + '/批'
    )
  }
  const workers = new Set()
  for (const i of line.staff) {
    if (!draft.staff[i]) continue
    const skill = pets[draft.ids[i]].skills[line.skill]
    const fit = workerMatches(p, draft, line, i)
    const seconds = recipe.seconds[skill - 1] / (fit ? 1.2 : 1)
    workers.add(`伊莫 · ${line.skill} Lv.${skill}${fit ? ' +20%' : ''} · ${batchTime(seconds)}/批`)
  }
  return [...workers].join('<br>') || '伊莫缺岗'
}
function machineBoard(run) {
  const byMachine = new Map()
  if (run)
    p.lines.forEach((line, i) => {
      if (line.crop) return
      if (!byMachine.has(line.facility)) byMachine.set(line.facility, [])
      byMachine.get(line.facility).push(i)
    })
  const available = MACHINES.filter((m) => machineLevel(m, level))
  const cards = MACHINES.map((m, index) => {
    const lv = machineLevel(m, level)
    const lines = byMachine.get(m.name) || []
    const count = total(lines.map((i) => draft.qty[i]))
    const group = lines.length ? 0 : lv ? 1 : 2
    const cap = m.counts[level - 1]
    const summary = lv ? `最高 Lv.${lv} · 已用 ${count} / ${cap} 台` : `家园 Lv.${m.unlock[0]} 解锁`
    const rows = lines
      .map((i) => {
        const l = p.lines[i]
        const recipe = m.recipes.find((a) => a.key === l.key)
        const rate = run.outputs.find((o) => o.i === i).rate
        const mode = l.watts ? l.watts + ' W/台' : m.mbti ? '性格 ' + m.mbti : '性格不限'
        return `<div class="editrow">${img(l.id)}<div><b>${name(l)} × ${recipe.output[0][1]}</b> <small class="batch-grade">Lv.${recipe.lv} 起</small>
      <small>${mode} · 约 ${num(rate, 1)}/小时</small>
      <small class="batch-time">${draft.qty[i] ? currentBatch(l, recipe, run.grid) : '已停产'}</small>
      ${l.familyName ? '<small>' + playRule(l) + '</small>' : ''}</div>
      ${stepper('qty', i, draft.qty[i], cap - count + draft.qty[i], name(l) + (l.watts ? '供电' : '伊莫'))}</div>`
      })
      .join('')
    const label = `<span><strong>${m.name}</strong><small>${summary}</small><small class="machine-results" hidden></small></span><span class="machine-link">${m.recipes.length} 个配方${ic('chevron-right', 15)}</span>`
    return {
      group,
      rv: m.unlock[0],
      html: `<section class="machine-card" data-machine="${index}">
      ${simButton('catalog', label, 'data-index="' + index + '"', 'machine-head')}${rows}</section>`,
    }
  }).sort((a, b) => a.group - b.group || a.rv - b.rv)
  return `<div class="machine-tools"><b>可放置 ${available.length} / ${MACHINES.length} 种设备</b>
  <label>${ic('search', 16)}<input type="search" id="machine-search" aria-label="搜索设备或产物" placeholder="搜索设备或产物"></label></div>
  <p class="hint">点击设备查看各级配方和工时。${run ? '同种设备共用台数上限，减至 0 停产。单批时间按当前供电或在岗伊莫估算，不含等料时间。' : '家园 2 级起可放置生产设备。'}</p>
  ${run ? prismDirectory() : ''}
  <div id="machine-list">${['方案内设备', '其他可放置设备', '尚未解锁']
    .map((title, i) => {
      const group = cards.filter((c) => c.group === i)
      return group.length
        ? `<div class="machine-group"><h3>${title}</h3>${group.map((c) => c.html).join('')}</div>`
        : ''
    })
    .join('')}<p hidden class="hint" id="machine-empty">没有匹配的设备或产物。</p></div>`
}
function matchesProduct(recipe, term) {
  return recipe.output.some(([title]) => title.includes(term))
}
function machineSearch() {
  return $('#machine-search').value.trim().replace('煅烧', '锻烧').replace('迷立方', '谜立方')
}
function filterMachines() {
  const term = machineSearch()
  const list = $('#machine-list')
  for (const card of list.querySelectorAll('.machine-card')) {
    const m = MACHINES[card.dataset.machine]
    const byName = m.name.includes(term)
    const matches = byName ? [] : m.recipes.filter((r) => matchesProduct(r, term))
    card.hidden = !byName && !matches.length
    const results = card.querySelector('.machine-results')
    results.hidden = !matches.length
    results.textContent = matches.map((r) => 'Lv.' + r.lv + ' ' + r.output[0][0]).join('、')
  }
  for (const group of list.querySelectorAll('.machine-group'))
    group.hidden = !group.querySelector('.machine-card:not([hidden])')
  $('#machine-empty').hidden = !!list.querySelector('.machine-card:not([hidden])')
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'machine-search') filterMachines()
})

// Combine consecutive home levels only when both the grade and the count agree.
function placementRanges(m) {
  const ranges = []
  m.counts.forEach((cap, i) => {
    if (!cap) return
    const lv = machineLevel(m, i + 1),
      last = ranges.at(-1)
    if (last && last.cap === cap && last.lv === lv) last.end = i + 1
    else ranges.push({ start: i + 1, end: i + 1, cap, lv })
  })
  return ranges
}
function machineCatalog(index) {
  const m = MACHINES[index]
  const lv = machineLevel(m, level)
  const search = machineSearch()
  const term = m.name.includes(search) ? '' : search
  const ranges = placementRanges(m)
    .map((a) => {
      const here = a.start <= level && level <= a.end
      return `<span class="${here ? 'current' : ''}">家园 ${a.start}${a.end === a.start ? '' : '–' + a.end} 级<b>${a.cap} 台 · 最高 Lv.${a.lv}</b></span>`
    })
    .join('')
  const current = lv ? '<option value="current">本级常驻 · 设备 Lv.' + lv + '</option>' : ''
  const options = m.unlock
    .map((rv, i) => `<option value="${i + 1}">设备 Lv.${i + 1} · 家园 ${rv} 级</option>`)
    .join('')
  modal(
    ic('factory', 22) + m.name,
    `<section class="machine-book">
    <h3>家园 Lv.${level} · ${lv ? '可放 ' + m.counts[level - 1] + ' 台，最高 Lv.' + lv : '尚未解锁'}</h3>
    <details><summary>各家园等级的放置上限</summary><div class="machine-ranges">${ranges}</div></details>
    ${m.skill !== '玩耍' ? `<details class="machine-prisms"><summary>虹光备选 · ${m.skill}能力</summary>${prismList(prismChoices(m.skill), [m.skill])}</details>` : ''}
    <div class="batch-tools"><select id="machine-grade" aria-label="查看设备等级"><option value="0">全部等级 · 按新增配方</option>${current}${options}</select>
    ${m.mbti ? `<label><input type="checkbox" id="batch-match"> 匹配性格 ${m.mbti}（速度 +20%）</label>` : ''}</div>
    <p class="hint">单台每批，按饱食、环境满足估算，四舍五入到秒。高等级设备保留低等级配方，模组和活动需另满足条件。${m.watts ? '家园 12 级开启供电，功耗按所选设备等级计算。' : '此设备仅支持伊莫工作。'}</p>
    ${term ? '<button class="reset" id="batch-all">已筛选搜索结果 · 查看全部配方</button>' : ''}
    <div id="batch-list"></div></section>`,
  )
  const grade = $('#machine-grade'),
    match = $('#batch-match'),
    clear = $('#batch-all')
  function update() {
    const local = grade.value === 'current'
    const selected = local ? lv : +grade.value
    const filtered = clear && !clear.hidden
    const list = m.recipes.filter(
      (r) =>
        (!local || (r.rv <= level && !r.event)) &&
        (!selected || r.lv <= selected) &&
        (!filtered || matchesProduct(r, term)),
    )
    $('#batch-list').innerHTML =
      m.unlock
        .map((rv, i) => {
          const recipes = list.filter((r) => r.lv === i + 1)
          if (!recipes.length) return ''
          const watts = m.watts * (selected || i + 1)
          return (
            `<h3 class="batch-head">设备 Lv.${i + 1} 起 <small>家园 ${rv} 级${watts ? ' · Lv.' + (selected || i + 1) + ' 耗电 ' + watts + ' W/台' : ''}</small></h3>` +
            recipes.map((r) => batchRow(m, r, !!match?.checked)).join('')
          )
        })
        .join('') || '<p class="hint">该等级暂无匹配配方。</p>'
  }
  grade.onchange = update
  if (match) match.onchange = update
  if (clear)
    clear.onclick = () => {
      clear.hidden = true
      update()
    }
  update()
}
function batchRow(m, r, match) {
  const condition = [r.rv > level || r.rv > m.unlock[r.lv - 1] ? '需家园 Lv.' + r.rv : '', r.condition]
    .filter(Boolean)
    .join(' · ')
  const electric = r.electric
    ? `<span>100% <b>${batchTime(r.electric)}</b></span><span>120% <b>${batchTime(r.electric / 1.2)}</b></span>`
    : '不支持供电'
  const workers = r.seconds
    .map((s, i) =>
      i + 1 < r.need ? '' : `<span>${i + 1} 级 <b>${batchTime(s / (match ? 1.2 : 1))}</b></span>`,
    )
    .join('')
  return `<div class="batch-row"><strong>${batchItems(r.output)}</strong>
    ${r.input.length ? '<small>原料 · ' + batchItems(r.input) + '</small>' : ''}
    ${condition ? '<small class="batch-condition">' + condition + '</small>' : ''}
    <div><b>${ic('zap', 14)} 供电</b><div>${electric}</div></div>
    <div><b>${ic('paw-print', 14)} 伊莫 · ${m.skill}</b><div>${workers}</div></div></div>`
}
