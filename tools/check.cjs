const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict')
const read = (file) => fs.readFileSync(file, 'utf8')
const sandbox = vm.createContext({ document: { addEventListener() {} }, console })
vm.runInContext(
  read('guide-data.js') +
    '\nconst {pets}=GUIDE;const total=a=>a.reduce((x,y)=>x+y,0);\n' +
    read('machine-data.js') +
    '\n' +
    read('machines.js') +
    '\n' +
    read('homeland.js') +
    '\n' +
    read('simulator.js'),
  sandbox,
)
const { GUIDE, fresh, repairRoster, simulate, alternatives, allocation, starYield, preference } =
  vm.runInContext(
    '({GUIDE,fresh,repairRoster,simulate,alternatives,allocation,starYield,preference})',
    sandbox,
  )
for (const path of Object.values(GUIDE.icons)) assert(fs.statSync('assets/icons/' + path).size > 500)
const { MACHINES, machineLevel, placementRanges, batchTime, workerMatches } = vm.runInContext(
  '({MACHINES, machineLevel, placementRanges, batchTime, workerMatches})',
  sandbox,
)
const machines = new Map(MACHINES.map((m) => [m.name, m]))
assert.equal(machines.size, 21)
const recipes = MACHINES.flatMap((m) => m.recipes)
assert.equal(new Set(recipes.map((r) => r.key)).size, 262)
assert.equal(recipes.filter((r) => r.event).length, 27)
for (const m of MACHINES) {
  const ranges = placementRanges(m)
  assert.equal(m.counts.length, 25)
  for (let rv = 1; rv <= 25; rv++) {
    const row = ranges.find((a) => rv >= a.start && rv <= a.end)
    assert.equal(row?.lv || 0, machineLevel(m, rv))
    assert.equal(row?.cap || 0, m.counts[rv - 1])
  }
  for (const [i, rv] of m.unlock.entries()) {
    assert.equal(machineLevel(m, rv), i + 1)
    assert(m.recipes.some((r) => r.lv === i + 1))
  }
  for (const r of m.recipes) {
    assert(r.rv >= m.unlock[r.lv - 1] && r.rv <= 25)
    assert.equal(r.seconds.length, 4)
    assert(r.seconds.every((t, i) => Number.isFinite(t) && t > 0 && (!i || t < r.seconds[i - 1])))
    assert.equal(!!m.watts, r.electric > 0)
    assert(r.output.length && [...r.output, ...r.input].every(([title, n]) => title && n > 0))
  }
}
const copper = recipes.find((r) => r.key === 4001054)
assert.equal(batchTime(copper.electric / 1.2), '25分')
assert.equal(batchTime(copper.seconds[3] / 1.2), '18分45秒')
assert.equal(copper.output[1][1], 56)
assert.equal(recipes.find((r) => r.key === 4020082).rv, 22)
assert.equal(recipes.find((r) => r.key === 'quick_shimmering_conch_shards').rv, 25)
assert.equal(recipes.find((r) => r.key === 'faux_wood_frame').rv, 22)
console.log('21 machines, 25 home levels and 262 recipes validated')
const { upgradeProgress, collectedStars, transitionPlan } = vm.runInContext(
  '({upgradeProgress,collectedStars,transitionPlan})',
  sandbox,
)
const emptyInventory = () => null
const near = (a, b) => assert(Math.abs(a - b) < 1e-5, a + ' vs ' + b)
const supplies = ['采蜜鸟屋', '木工台', '烟囱锻烧炉', '舞力能量机', '谜立方制造机']
let checked = 0
for (let rv = 2; rv <= 22; rv++)
  for (const [mode, base] of GUIDE.plans[rv].entries())
    for (const plan of [base, ...(GUIDE.options[rv]?.[mode] || [])]) {
      checked++
      const state = fresh(plan),
        run = () => simulate(plan, state, GUIDE.crops)
      const initial = run()
      assert(plan.lines.every((line) => !('food' in line) && !('ration' in line)))
      near(plan.lines.reduce((sum, l) => sum + l.sale, 0) - plan.seed, plan.net)
      assert(Math.abs(initial.net - plan.net) < 0.001, 'Income mismatch at ' + rv)
      const goal = upgradeProgress(initial, rv + 1, emptyInventory)
      assert(goal.hours > 0 && Number.isFinite(goal.hours))
      for (const name of supplies) {
        const rows = plan.lines.filter((l) => l.facility === name)
        assert.equal(rows.length > 0, machines.get(name).unlock[0] <= rv, name + ' at ' + rv)
        for (const line of rows)
          assert(initial.outputs.find((o) => o.i === plan.lines.indexOf(line)).rate > 0)
      }
      for (const id of Object.keys(plan.keep)) near(initial.kept[id], 1)
      for (const sale of initial.sales) assert(sale.coin > 0)
      const generators = plan.devices.find((d) => d.zone === '供电')?.staff || []
      assert(!plan.lines.some((l) => l.staff.some((i) => generators.includes(i))))
      const rare = plan.members.filter((m) => m.id === 1029301)
      assert(rare.reduce((sum, m) => sum + m.count, 0) <= 1, 'Duplicate rainbow 疾雷耶 at RV' + rv)
      if (mode) {
        for (const d of plan.devices) {
          const crew = d.staff.map((i) => plan.members[i])
          if (d.zone === '供电') {
            assert(crew.every((m) => m.count === 1))
            const prisms = crew.filter((m) => GUIDE.pets[m.id].prism).map((m) => m.id)
            assert.equal(new Set(prisms).size, prisms.length)
            assert.equal(initial.grid.efficiency, 1.2)
          } else assert(crew.every((m) => !GUIDE.pets[m.id].prism))
        }
      }
      if (rv === 22)
        for (const next of [23, 24, 25]) {
          const late = transitionPlan(plan, next)
          const r = simulate(late, fresh(late), GUIDE.crops)
          assert.equal(late.cap, 25 + next)
          near(r.net, late.net)
          near(r.net, initial.net)
          assert(!r.warnings.length)
          assert.equal(r.grid.residents, initial.grid.residents + next - 22)
          const progress = upgradeProgress(r, next + 1, emptyInventory)
          if (next === 25) assert.equal(progress, null)
          else assert(Number.isFinite(progress.hours))
        }
      assert.equal(initial.grid.ratio, 1)
      assert.equal(initial.farm.blocked.size, 0)
      assert.equal(initial.farm.ratio, 1)
      for (const w of initial.farm.crew) {
        assert(w.minutes <= 60 * w.count + 1e-6)
        assert(w.tasks.reduce((s, t) => s + t.minutes, 0) <= w.minutes + 1e-6)
        assert(w.tasks.every((t) => w.skills[t.skill] > 0))
      }
      assert.equal(initial.grid.generators, plan.devices.find((d) => d.zone === '供电')?.count || 0)
      for (const name of ['升温炉', '冷却装置', '日光灯']) {
        const devices = plan.devices.filter((d) => d.name === name)
        const expected = devices.reduce((sum, d) => sum + d.count, 0)
        assert.equal(initial.grid.climateStaff[name], expected, name + ' at ' + rv)
        if (expected) {
          const index = devices[0].staff[0]
          state.staff[index]--
          const reduced = allocation(plan, state)
          assert.equal(reduced.climateStaff[name], expected - 1)
          assert.equal(reduced.residents, initial.grid.residents + 1)
          state.staff[index]++
        }
      }
      assert.equal(initial.grid.working + initial.grid.residents, plan.cap)
      for (const mode of ['match', 'none']) {
        state.personality = mode
        assert(Number.isFinite(run().net))
      }
      state.personality = 'base'
      assert(!initial.shortfalls.length && !initial.warnings.length)
      assert(state.staff.reduce((a, b) => a + b) + plan.haul <= plan.cap)
      for (const line of plan.lines) {
        if (!line.crop) {
          const machine = machines.get(line.facility)
          const recipe = machine.recipes.find((r) => r.key === line.key)
          assert(recipe.rv <= rv && !recipe.event)
          assert.equal(recipe.lv, line.level)
          assert.equal(recipe.output[0][0], line.variant + GUIDE.items[line.id])
          assert.equal(recipe.output[0][1], line.output)
          assert.equal(machine.counts[rv - 1], plan.capacity[line.facility])
          if (line.watts) assert.equal(line.watts, machine.watts * machineLevel(machine, rv))
          else
            for (const i of line.staff) {
              const skill = GUIDE.pets[state.ids[i]].skills[line.skill]
              assert(skill >= recipe.need)
              assert.equal(workerMatches(plan, { ...state, personality: 'none' }, line, i), false)
              assert.equal(
                workerMatches(plan, { ...state, personality: 'base' }, line, i),
                !!line.mbti && plan.matched,
              )
            }
        }
        assert(GUIDE.icons[line.id])
        assert(line.qty > 0 && Number.isInteger(line.qty))
        assert(line.staff.length || line.skill === '电力')
        if (line.shares) assert(Math.abs(line.shares.reduce((a, b) => a + b) - 1) < 0.00001)
        if (line.watts) assert(!line.staff.length && !line.mbti)
        assert(line.sell <= line.rate + 0.0001)
        if (line.skill === '玩耍') {
          const family = { 4001049: 1019, 4001079: 1059, 4001069: 1017, 4001042: 1023 }[line.id]
          for (const i of line.staff) {
            const member = plan.members[i]
            const required = member.requirements.find(([job]) => job === '玩耍')[2]
            assert(required, 'Unrestricted play recipe ' + line.key)
            if (family) assert.equal(required, family)
            for (const id of alternatives(member)) assert.equal(GUIDE.pets[id].family, required)
          }
          if (line.id === 4001042) {
            assert.equal(line.zone, '光照')
            assert.equal(line.mbti, 'N')
            const lamp = plan.devices.find((d) => d.zone === '光照')
            const dark = fresh(plan)
            for (const i of lamp.staff) dark.staff[i] = 0
            assert.equal(simulate(plan, dark, GUIDE.crops).outputs.find((o) => o.id === line.id).rate, 0)
          }
          if (line.id === 4001049) assert.equal(line.mbti, 'J')
        }
        if (line.crop) assert(GUIDE.crops[line.key].min <= rv)
      }
      for (const [idx, m] of plan.members.entries()) {
        assert(GUIDE.icons[m.id])
        assert(mode || !GUIDE.pets[m.id].prism)
        assert(alternatives(m).includes(m.id))
        for (const id of alternatives(m)) {
          state.ids[idx] = id
          assert(Number.isFinite(run().net))
        }
        state.ids[idx] = m.id
      }
      for (const f of Object.keys(plan.capacity))
        assert(plan.lines.filter((l) => l.facility === f).reduce((s, l) => s + l.qty, 0) <= plan.capacity[f])
      state.water = false
      assert(Number.isFinite(run().net))
      state.plots.forEach((plot) => plot.fill(0))
      assert.equal(run().seed, 0)
    }
const p = GUIDE.plans[21][1],
  d = fresh(p)
const work = () => simulate(p, d, GUIDE.crops)
d.plots[0].fill(0)
assert(work().shortfalls.some((x) => x.id === 4001013))
assert.equal(work().outputs.find((x) => x.id === 4010203).rate, 0)
d.plots[0].fill(4020081)
const i = p.lines.find((l) => l.id === 4001076).staff[0]
d.ids[i] = 1016200
assert(alternatives(p.members[i]).includes(d.ids[i]))
assert(work().net < p.net)
console.log(checked, 'plans validated · income, staffing, facilities, crops, substitutions and material flow')

const balanced = GUIDE.options[21][1][1],
  state = fresh(balanced)
const run21 = (draft) => simulate(balanced, draft, GUIDE.crops)
const supplies21 = run21(state)
assert.equal(state.plots[0].includes(4020055), false)
assert.equal(state.plots[0].filter((key) => key === 4020081).length, 36)
assert(balanced.lines.filter((l) => l.key === 4020081).every((l) => l.zone === '炎热 +2'))
// A manually planted rice plot with no processing demand is entirely saleable.
const rice = fresh(balanced)
rice.plots[0].fill(0)
rice.plots[0][0] = 4020055
const riceRun = run21(rice)
near(riceRun.outputs.find((o) => o.key === 4020055).rate, 158)
near(riceRun.sales.find((sale) => +sale.id === 4001003).coin, 158 * 10)
near(supplies21.byproducts[4001064], 4880)
near(supplies21.byproducts[4001065], 4300.8)
near(supplies21.stock[4010172], 508.235294118 / (8 * 8 * 4))
near(supplies21.stock[4010177], 508.235294118 / 256)
const stocked = (k) => (k.endsWith('-1') ? 1e9 : null)
assert.equal(upgradeProgress(supplies21, 22, stocked).hours, 0)
near(upgradeProgress(supplies21, 22, emptyInventory).hours, 1320 / supplies21.stock[4010177])
near(
  upgradeProgress(supplies21, 22, (k) => (k === '22-4010177-1' ? 1320 : null)).hours,
  1190 / supplies21.stock[4010172],
)
const noTrees = fresh(balanced)
noTrees.plots[1].fill(0)
assert.equal(run21(noTrees).stock[4010172], 0)
for (const [name, id] of [
  ['矿场', 4010177],
  ['木工台', 4010172],
  ['烟囱锻烧炉', 4010177],
  ['采蜜鸟屋', 4001046],
  ['舞力能量机', 150003],
  ['谜立方制造机', 110007],
]) {
  const off = fresh(balanced)
  balanced.lines.forEach((l, i) => {
    if (l.facility === name) off.qty[i] = 0
  })
  const result = run21(off)
  if (id in result.kept) assert.equal(result.kept[id], 0)
  else {
    assert.equal(result.stock[id], 0)
    assert.equal(upgradeProgress(result, 22, emptyInventory).hours, Infinity)
  }
  if (name === '矿场') assert.equal(result.kept[110007], 0)
}
const pearl = p.lines.find((l) => l.key === 4020084)
const scales = p.lines.find((l) => l.key === 4020065)
const castle = pearl.staff[0],
  windmill = scales.staff[0]
assert.equal(p.members[castle].id, 1019402)
assert.equal(p.members[windmill].id, 1023300)
assert.equal(pearl.familyName, '贝壳星')
assert.equal(scales.familyName, '荧粉蝶')
const legacy = fresh(p)
legacy.ids[castle] = 1059403
legacy.types[castle] = 'INTJ'
legacy.types[windmill] = 'ENFP'
legacy.duration = 8
legacy.plots[0][0] = 0
repairRoster(p, legacy)
assert.equal(legacy.ids[castle], 1019402)
assert.equal(legacy.types[castle], undefined)
assert.equal(legacy.types[windmill], 'ENFP')
assert.equal(legacy.duration, 8)
assert.equal(legacy.plots[0][0], 0)
const calc = () => simulate(balanced, state, GUIDE.crops)
const grid = calc().grid
assert.equal(allocation(p).residents, 1)
assert.equal(grid.working, 28)
assert.equal(grid.generators, 2)
assert.equal(grid.residents, 18)
assert.equal(grid.load, 2490)
assert.equal(grid.supply, 3000)
assert.equal(grid.efficiency, 1.2)
const gen = balanced.devices.find((d) => d.zone === '供电').staff[0]
const { generatorSwap, migrateDevices } = vm.runInContext('({generatorSwap,migrateDevices})', sandbox)
assert.equal(grid.generatorCrew.length, 2)
assert.equal(new Set(grid.generatorCrew.map((g) => g.id)).size, 2)
assert.equal(generatorSwap(balanced, grid, gen, 1014302).efficiency, 1.2)
near(generatorSwap(balanced, grid, gen, 1003300).efficiency, (1500 + 9000 / 7) / 2490)
const prismChoices = vm.runInContext('prismChoices', sandbox)
for (const [name, skill, count] of [
  ['水井', '水', 9],
  ['矿场', '土', 4],
  ['升温炉', '火', 11],
  ['噼啪发电机', '电', 7],
]) {
  const source = name === '水井' ? p : balanced
  const job =
    source.lines.find((l) => l.facility === name && l.staff.length) ||
    source.devices.find((d) => d.name === name)
  const index = job.staff[0]
  const ids = alternatives(source.members[index]).filter((id) => GUIDE.pets[id].prism)
  assert.equal(ids.length, count, name)
  assert.deepEqual(new Set(ids), new Set(prismChoices(skill)), name)
  for (const id of ids) {
    const trial = fresh(source)
    trial.ids[index] = id
    repairRoster(source, trial)
    assert.equal(trial.ids[index], id)
    const result = simulate(source, trial, GUIDE.crops)
    assert(Number.isFinite(result.net))
    if (name === '噼啪发电机') {
      assert.equal(result.grid.supply, 1500 + source.supply[GUIDE.pets[id].skills.电 - 1])
      assert.equal(result.grid.efficiency, Math.min(1.2, result.grid.supply / grid.load))
    }
  }
}
console.log('RV21 rainbow alternatives, saved assignments and generator output validated')
state.staff[gen]--
assert.equal(calc().grid.residents, 19)
assert.equal(calc().grid.efficiency, 1500 / 2490)
assert(calc().net < balanced.net)
state.staff[gen]++
const starConfig = vm.runInContext('starConfig', sandbox)
const maximum = starConfig(new Map())
assert.equal(maximum.maximum, true)
const fullHome = starYield(20, maximum, 21, 4)
assert.equal(fullHome.both, 20)
assert.equal(fullHome.daily, 5400)
assert.equal(fullHome.maxPotential, 5400)
assert.equal(starYield(28, maximum, 21).daily, 7560)
assert.equal(starYield(10, maximum, 7).maxPotential, 0)
const smallJar = starYield(13, maximum, 8)
assert.equal(smallJar.maxPotential, 3510)
assert.equal(smallJar.maxDaily, 1620)
assert.equal(smallJar.daily, 1620)
assert.equal(smallJar.minCollections, 3)
assert.equal(starYield(13, { ...maximum, collections: 3 }, 8).daily, 3510)
const saved = new Map([['both', '12'], ['occupants', '12']])
assert.equal(starYield(20, starConfig(saved), 21).daily, 3240)
assert.equal(starYield(20, starConfig(saved), 21).maxDaily, 5400)
saved.set('mode', 'maximum')
assert.equal(starYield(20, starConfig(saved), 21).daily, 5400)
assert.equal(starYield(20, starConfig(new Map([['mode', 'custom']])), 21).daily, 2400)
assert.equal(starYield(20, starConfig(new Map([['occupants', '0']])), 21).daily, 0)
const defaults = { both: 0, single: 0, base: 120 }
const shinyHome = { ...defaults, both: 12, occupants: 12 }
const measured = starYield(20, shinyHome, 21)
assert.equal(measured.both, 12)
assert.equal(measured.normal, 0)
assert.equal(measured.potential, 3240)
assert.equal(measured.daily, 3240)
assert.equal(collectedStars(measured, 24), 3240)
assert.equal(starYield(10, shinyHome, 21).daily, 2700)
assert.equal(starYield(20, { ...shinyHome, occupants: null }, 21).daily, 4200)
assert.equal(starYield(20, { ...shinyHome, jar: 3000 }, 21).daily, 3000)
assert.equal(starYield(17, defaults, 21).daily, 2040)
assert.equal(starYield(17, defaults, 21).jar, 7830)
assert.equal(starYield(17, { ...defaults, both: 2, single: 3 }, 21).daily, 2520)
assert.equal(starYield(17, { ...defaults, both: 20, single: 30 }, 21).daily, 4590)
assert.equal(starYield(17, { ...defaults, jar: 2040 }, 21).fill, 24)
assert.equal(starYield(10, defaults, 7).daily, 0)
assert.equal(starYield(17, { ...defaults, occupants: 0 }, 21).daily, 0)
const jarTest = { ...defaults, both: 2, single: 3, occupants: 10, jar: 1000 }
const once = starYield(20, jarTest, 21)
assert.equal(once.potential, 2 * 270 + 3 * 180 + 5 * 120)
assert.equal(once.daily, 1000)
assert.equal(collectedStars(once, 8), 560)
assert.equal(collectedStars(once, 24), 1000)
const twice = starYield(20, { ...jarTest, collections: 2 }, 21)
assert.equal(twice.daily, 1680)
assert.equal(collectedStars(twice, 24), 1680)
assert.equal(starYield(1, jarTest, 21).daily, 270)
const bee = balanced.members.findIndex((m) => GUIDE.pets[m.id].name === '蜜冠蜂')
const prefs = () => preference(balanced, bee, state.ids[bee], state)
assert.equal(prefs().letters, 'ET')
assert.equal(prefs().skipped.join(''), 'F')
state.personality = 'none'
const none = calc()
state.personality = 'match'
const fit = calc()
assert(fit.net > none.net && fit.net < balanced.net)
const rate = (r, facility) =>
  r.outputs.find(
    (o) => balanced.lines[o.i]?.facility === facility && balanced.lines[o.i]?.staff.includes(bee),
  ).rate
state.types[bee] = 'ENFP'
assert(rate(calc(), '摩天轮纺车') > rate(fit, '摩天轮纺车'))
state.qty = balanced.lines.map((l) => (l.facility === '旋转木马磨坊' ? 0 : l.qty))
assert.equal(prefs().letters, 'EF')
console.log('Power, residential slots, star yields and personality conflicts validated')

const { farmSchedule, farmInput, replant, residential } = vm.runInContext(
  '({farmSchedule,farmInput,replant,residential})',
  sandbox,
)
const baseline = fresh(balanced)
const crabId = 1016200
const before = simulate(balanced, baseline, GUIDE.crops)
const dry = simulate(balanced, { ...baseline, water: false }, GUIDE.crops)
assert(!dry.farm.jobs.some((j) => j.skill === '水'))
assert(before.farm.jobs.some((j) => j.skill === '水'))
const one = { members: [{ count: 1, id: crabId, farm: { reserve: 0 } }] }
const pair = { ids: [crabId], staff: [1], water: false }
const crop = { c: GUIDE.crops[4020081], rate: 600 }
const single = farmSchedule(one, pair, [crop])
assert(single.ratio > 0 && single.ratio < 1)
assert(single.crew[0].tasks.reduce((s, t) => s + t.minutes, 0) <= 60.00001)
const mixed = farmSchedule(one, pair, [crop, { c: GUIDE.crops[4001008], rate: 60 }])
assert(mixed.blocked.get(4001008).includes('暗系收割'))
assert.equal(mixed.ratio, single.ratio)
console.log('Farm task sharing, harvest requirements, water toggle and RV21 residence tradeoff validated')

const ordinaryFields = vm.runInContext('ordinaryFields', sandbox)
assert.equal(GUIDE.items[1010], '家园币')
assert.notEqual(GUIDE.icons[1010], GUIDE.icons[1011])
for (const image of ['assets/prismana.webp', 'assets/icons/' + GUIDE.icons[1010]]) {
  assert.equal(fs.readFileSync(image).toString('ascii', 8, 12), 'WEBP')
}
let growersChecked = 0
for (const [rv, plans] of Object.entries(GUIDE.plans)) {
  for (const [mode, base] of plans.entries()) {
    for (const original of [base, ...(GUIDE.options[rv]?.[mode] || [])]) {
      const plan = ordinaryFields(original)
      const result = simulate(plan, fresh(plan), GUIDE.crops)
      assert(Math.abs(result.net - original.net) < 0.001, 'Farm income at ' + rv)
      assert.equal(result.farm.blocked.size, 0)
      assert.equal(result.farm.ratio, 1)
      assert(result.grid.residents >= allocation(original).residents)
      assert(
        plan.members.every((m) => m.jobs.length && (!m.farm || m.farm.reserve || !GUIDE.pets[m.id].prism)),
      )
      for (const line of [...plan.lines, ...plan.devices]) {
        assert(line.staff.every((i) => plan.members[i]))
        if (line.crop) assert(line.staff.length)
      }
      growersChecked++
    }
  }
}
assert.equal(growersChecked, checked)
const improved = ordinaryFields(balanced)
const { starfrostPlots, starfrostTargets } = vm.runInContext('({starfrostPlots,starfrostTargets})', sandbox)
const seasonal = { ...fresh(improved), plots: starfrostPlots(), farmTargets: starfrostTargets }
assert.equal(seasonal.plots[0].length, 40)
assert.equal(seasonal.plots[1].length, 20)
const harvest = seasonal.plots.flat().map((k) => GUIDE.crops[k])
assert.equal(harvest.filter((c) => c.needs.includes('暗')).length, 9)
assert.equal(harvest.filter((c) => c.event).length, 8)
assert(harvest.every((c) => c.operations.filter((o) => o.skill === '水').length === 2))
const eventRun = simulate(improved, seasonal, GUIDE.crops)
assert.equal(eventRun.farm.coverage.土, 2)
assert.equal(eventRun.farm.coverage.水, 5)
assert.equal(eventRun.farm.coverage.草, 3)
assert.equal(eventRun.farm.coverage.暗, 4)
assert.equal(eventRun.farm.gaps.length, 3)
assert.equal(eventRun.farm.requests.length, 9)
for (const id of [4001084, 4001085]) {
  assert(eventRun.stock[id] > 0)
  assert(!eventRun.sales.some((sale) => +sale.id === id))
}
assert.equal(simulate(improved, { ...seasonal, water: false }, GUIDE.crops).farm.targets.水, undefined)
// The example can also cover all four targets without borrowing any processing workers.
const standalone = replant(
  { ...improved, members: improved.members.map((m) => m.farm?.reserve ? { ...m, farm: undefined } : m) },
  seasonal,
  [[1016200, 3], [1068301, 3], [1038301, 2], [1004500, 5]].map(([id, count]) => ({ id, count })),
)
const independent = simulate(standalone.plan, standalone.next, GUIDE.crops).farm
assert.deepEqual(independent.coverage, starfrostTargets)
assert.equal(independent.ratio, 1)
assert.equal(independent.crew.reduce((sum, w) => sum + w.count, 0), 13)
for (const plan of [balanced, improved, ordinaryFields(GUIDE.options[21][1][0])]) {
  const [first, ...extra] = plan.devices.find((d) => d.zone === '供电').staff
  const old = fresh(plan)
  delete old.separateGenerators
  old.ids = plan.members.map((m) => m.previousId || m.id)
  old.staff[first] = 1 + extra.length
  for (const i of [...extra].reverse()) {
    old.ids.splice(i, 1)
    old.staff.splice(i, 1)
  }
  const custom = structuredClone(old)
  custom.ids[first] = 1014301
  custom.staff[first]--
  custom.types[custom.staff.length - 1] = 'ESTJ'
  migrateDevices(plan, old)
  assert.deepEqual(old, fresh(plan))
  migrateDevices(plan, custom)
  migrateDevices(plan, custom)
  const lastOldIndex = plan.members.findLastIndex((_, i) => !extra.includes(i))
  assert.equal(custom.types[lastOldIndex], 'ESTJ')
  assert.equal(custom.staff[extra.at(-1)], 0)
  assert.equal(allocation(plan, custom).generators, extra.length)
  assert([first, ...extra].every((i) => custom.ids[i] === 1014301))
}
assert.equal(improved.freed, 2)
assert.equal(allocation(improved).residents, 20)
const crew = improved.members.filter((m) => m.farm)
assert.equal(
  crew.reduce((sum, m) => sum + m.count, 0),
  7,
)
assert.equal(starYield(18, defaults, 21).daily, 2160)
for (const skill of ['水', '草', '土', '暗']) assert(crew.some((m) => GUIDE.pets[m.id].skills[skill]))
console.log(growersChecked, 'ordinary field plans and RV21 coverage validated')

// Run the simulator entry point with in-memory browser storage and a minimal DOM.
{
  const disk = new Map()
  const files = ['symbols.js', 'guide-data.js', 'homeland.js', 'machine-data.js', 'machines.js', 'simulator.js', 'app.js']
  const launch = () => {
    const elements = new Map()
    const context = {
      community: null,
      location: { hash: '#sim' },
      document: {
        addEventListener() {},
        querySelectorAll: () => [],
        querySelector(selector) {
          if (['#auto-farm', '#ready', '#machine-search'].includes(selector)) return null
          if (!elements.has(selector)) elements.set(selector, { focus() {}, showModal() {}, close() {} })
          return elements.get(selector)
        },
      },
      localStorage: { getItem: (key) => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, String(value)) },
      window: { addEventListener() {} },
      clearTimeout() {},
      structuredClone,
      FormData: class {
        *[Symbol.iterator]() {
          yield* [['土', '6'], ['水', '8'], ['草', '8'], ['暗', '2']]
        }
      },
    }
    vm.createContext(context)
    vm.runInContext(files.map(read).join('\n;\n'), context)
    return (code) => vm.runInContext(code, context)
  }

  let page = launch()
  const saved = () => JSON.parse(page('storage.get(simKey())'))
  const start = () => page("simAction('starfrost', { dataset: {} }); $('#farm-settings').onsubmit({ preventDefault() {} })")
  const edit = () => {
    const staffIndex = page('draft.staff.findIndex((n) => n > 0)')
    assert(staffIndex >= 0)
    page(`simAction('qty', { dataset: { index: '0', delta: '1' } });
      simAction('staff', { dataset: { index: '${staffIndex}', delta: '-1' } });
      simAction('time', { dataset: { index: '8' } });
      draft.plots[0][0] = 0; paintSim()`)
  }
  page("draft.plots[0][0] = draft.plots[0][1] = 0; draft.farmTargets = { 土: 3 }; draft.qty[0]++; draft.staff[0] = 0; paintSim()")
  const original = saved()
  start()
  assert.match(page("$('#sample-preview').innerHTML"), /应用样例/)
  assert.deepEqual(saved(), original)
  page("simAction('sampleCancel', { dataset: {} })")
  assert.deepEqual(saved(), original)
  start()
  edit()
  assert.deepEqual(saved(), original)
  page = launch()
  assert.equal(page('samplePreview'), null)
  assert.deepEqual(saved(), original)
  start()
  page("location.hash = '#plan'; refresh(); location.hash = '#sim'; refresh()")
  assert.equal(page('samplePreview'), null)
  assert.deepEqual(saved(), original)
  start()
  edit()
  const preview = JSON.parse(page('JSON.stringify(draft)'))
  for (const field of ['qty', 'staff', 'duration']) assert.notDeepEqual(preview[field], original[field])
  const { plots, farmTargets } = preview
  assert.notDeepEqual(plots, original.plots)
  assert.notDeepEqual(farmTargets, original.farmTargets)
  page("simAction('sampleApply', { dataset: {} })")
  page = launch()
  assert.deepEqual(saved(), { ...original, plots, farmTargets })
  console.log('Starfrost preview, cancel, reload, navigation and selective apply validated')
}

async function checkMix() {
  const engine = require('../assets/solver/highs.js')
  const wasm = Buffer.from(require('../assets/solver/highs-wasm.js'), 'base64')
  const optimize = require('../assets/solver/optimize.js')
  const highs = await engine({
    instantiateWasm(imports, ready) {
      WebAssembly.instantiate(wasm, imports).then((w) => ready(w.instance))
      return {}
    },
  })
  const config = { ...defaults, pool: 5, dual: 2, limited: true }
  const test = (base, state, rv, mode = 'stars', conf = config) => {
    const initial = simulate(base, state, GUIDE.crops)
    const input = farmInput(base, initial, conf, rv, mode)
    const result = optimize(highs, input)
    assert(result, 'no solution at level ' + rv)
    const { plan, next } = replant(base, state, result.growers)
    const run = simulate(plan, next, GUIDE.crops)
    assert.equal(initial.grid.supply, run.grid.supply)
    assert.equal(initial.grid.load, run.grid.load)
    assert.equal(run.farm.blocked.size, 0)
    assert.ok(run.farm.ratio >= result.ratio - 1e-6)
    const minutes = run.farm.crew.flatMap((w) => w.tasks).reduce((s, t) => s + t.minutes, 0)
    assert(Math.abs(result.minutes - minutes) < 0.01, rv + ' minutes ' + minutes + ' / ' + result.minutes)
    assert(run.grid.residents >= 0)
    assert(Number.isFinite(run.net))
    if (conf.limited) assert(run.grid.farmPrisms <= conf.pool + conf.dual)
    for (const [i, m] of base.members.entries()) {
      if (m.farm && !m.farm.reserve) continue
      assert.equal(next.staff[i], state.staff[i])
      assert.equal(next.ids[i], state.ids[i])
    }
    return { ...run, stars: residential(run.grid, conf, rv), result }
  }
  const baseState = fresh(improved)
  const covered = test(improved, seasonal, 21, 'stars', maximum)
  assert.equal(covered.farm.gaps.length, 0)
  assert.equal(covered.farm.ratio, 1)
  assert.equal(covered.grid.residents, 13)
  assert.equal(covered.stars.daily, 3510)
  const impossible = farmInput(improved, eventRun, maximum, 21, 'stars')
  impossible.cap = 1
  assert.equal(optimize(highs, impossible), null)
  const full = test(improved, baseState, 21, 'stars', maximum)
  assert.equal(full.stars.daily, full.grid.residents * 270)
  assert(full.stars.daily >= 5400)
  const best = test(improved, baseState, 21)
  const fast = test(improved, baseState, 21, 'time')
  const capped = test(improved, baseState, 21, 'stars', { ...config, occupants: 10, jar: 300 })
  assert.equal(capped.stars.daily, 300)
  assert.equal(capped.grid.farmPrisms, 0)
  assert.equal(best.grid.farmPrisms, 0)
  assert.equal(best.grid.residents, 20)
  assert.equal(best.stars.daily, 3000)
  assert(fast.result.minutes < best.result.minutes)
  assert(fast.grid.farmPrisms > 0 && fast.grid.farmPrisms < 7)
  assert(fast.stars.daily < best.stars.daily)
  assert.equal(starYield(18, config, 21, 6).daily, 2310)
  assert.equal(starYield(1, config, 21, 6).daily, 270)
  assert.equal(starYield(18, config, 21, 8).shortage, 1)
  const empty = fresh(improved)
  empty.plots.forEach((row) => row.fill(0))
  const cleared = test(improved, empty, 21)
  assert.equal(cleared.grid.residents, 24)
  const bare = replant(improved, empty, [])
  for (const [key, task, other] of [
    [4020081, '采集', '收割'],
    [4020080, '收割', '采集'],
  ]) {
    bare.next.plots[0].fill(key)
    const before = simulate(bare.plan, bare.next, GUIDE.crops)
    assert(before.farm.blocked.size)
    const input = farmInput(bare.plan, before, config, 21, 'time')
    const { growers } = optimize(highs, input)
    const { plan, next } = replant(improved, bare.next, growers)
    const after = simulate(plan, next, GUIDE.crops)
    assert.equal(after.farm.ratio, 1)
    assert.equal(after.farm.blocked.size, 0)
    assert(after.farm.jobs.some((j) => j.task === task))
    assert(!after.farm.jobs.some((j) => j.task === other))
    assert(Number.isFinite(after.net) && after.net > before.net)
    if (task === '采集') assert(growers.some((g) => g.id === 1032302))
  }
  const wheat = fresh(improved)
  wheat.plots[0].fill(4001000)
  wheat.plots[1].fill(0)
  const packed = test(improved, wheat, 21)
  assert(packed.farm.ratio > 0 && packed.farm.ratio < 1)
  wheat.water = false
  assert(!test(improved, wheat, 21).farm.jobs.some((j) => j.task === '浇水'))
  let solved = 0
  for (const [rv, pair] of Object.entries(GUIDE.plans))
    for (const [mode, base] of pair.entries())
      for (const b of [base, ...(GUIDE.options[rv]?.[mode] || [])]) {
        const plan = ordinaryFields(b)
        const check = test(plan, fresh(plan), +rv, 'stars', { ...config, pool: 0, dual: 0 })
        assert.equal(check.farm.ratio, 1, 'ordinary plan ' + rv)
        assert(Math.abs(check.net - plan.net) < 0.001)
        assert(check.grid.residents >= allocation(plan).residents)
        solved++
      }
  assert.equal(solved, checked)
  console.log(
    solved,
    'dynamic recommendations validated, plus shared rainbow limits, stars, picking and harvesting',
  )
}
checkMix().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
