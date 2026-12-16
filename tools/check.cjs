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
let checked = 0
for (let rv = 2; rv <= 22; rv++)
  for (const [mode, base] of GUIDE.plans[rv].entries())
    for (const plan of [base, ...(GUIDE.options[rv]?.[mode] || [])]) {
      checked++
      const state = fresh(plan),
        run = () => simulate(plan, state, GUIDE.crops)
      const initial = run()
      assert(Math.abs(initial.net - plan.net) < 0.001, 'Income mismatch at ' + rv)
      assert.equal(initial.grid.ratio, 1)
      assert.equal(initial.farm.blocked.size, 0)
      assert.equal(initial.farm.ratio, 1)
      for (const w of initial.farm.crew) {
        assert(w.minutes <= 60 * w.count + 1e-6)
        assert(w.tasks.reduce((s, t) => s + t.minutes, 0) <= w.minutes + 1e-6)
        assert(w.tasks.every((t) => w.skills[t.skill] > 0))
      }
      assert.equal(initial.grid.generators, plan.devices.find((d) => d.zone === '供电')?.count || 0)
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
const pearl = balanced.lines.find((l) => l.key === 4020084)
const scales = balanced.lines.find((l) => l.key === 4020065)
const castle = pearl.staff[0],
  windmill = scales.staff[0]
assert.equal(balanced.members[castle].id, 1019402)
assert.equal(balanced.members[windmill].id, 1023300)
assert.equal(pearl.familyName, '贝壳星')
assert.equal(scales.familyName, '荧粉蝶')
const legacy = fresh(balanced)
legacy.ids[castle] = 1059403
legacy.types[castle] = 'INTJ'
legacy.types[windmill] = 'ENFP'
legacy.duration = 8
legacy.plots[0][0] = 0
repairRoster(balanced, legacy)
assert.equal(legacy.ids[castle], 1019402)
assert.equal(legacy.types[castle], undefined)
assert.equal(legacy.types[windmill], 'ENFP')
assert.equal(legacy.duration, 8)
assert.equal(legacy.plots[0][0], 0)
const calc = () => simulate(balanced, state, GUIDE.crops)
const grid = calc().grid
assert.equal(allocation(p).residents, 6)
assert.equal(grid.working, 29)
assert.equal(grid.generators, 2)
assert.equal(grid.residents, 17)
assert.equal(grid.load, 2400)
assert.equal(grid.supply, 3000)
assert.equal(grid.efficiency, 1.2)
const gen = balanced.devices.find((d) => d.zone === '供电').staff[0]
const prismChoices = vm.runInContext('prismChoices', sandbox)
for (const [name, skill, count] of [
  ['水井', '水', 9],
  ['矿场', '土', 4],
  ['升温炉', '火', 11],
  ['噼啪发电机', '电', 7],
]) {
  const job =
    balanced.lines.find((l) => l.facility === name && l.staff.length) ||
    balanced.devices.find((d) => d.name === name)
  const index = job.staff[0]
  const ids = alternatives(balanced.members[index]).filter((id) => GUIDE.pets[id].prism)
  assert.equal(ids.length, count, name)
  assert.deepEqual(new Set(ids), new Set(prismChoices(skill)), name)
  for (const id of ids) {
    const trial = fresh(balanced)
    trial.ids[index] = id
    repairRoster(balanced, trial)
    assert.equal(trial.ids[index], id)
    const result = simulate(balanced, trial, GUIDE.crops)
    assert(Number.isFinite(result.net))
    if (index === gen) {
      assert.equal(result.grid.supply, 2 * balanced.supply[GUIDE.pets[id].skills.电 - 1])
      assert.equal(result.grid.efficiency, Math.min(1.2, result.grid.supply / grid.load))
    }
  }
}
console.log('RV21 rainbow alternatives, saved assignments and generator output validated')
state.staff[gen]--
assert.equal(calc().grid.residents, 18)
assert.equal(calc().grid.efficiency, 0.625)
assert(calc().net < balanced.net)
state.staff[gen]++
const defaults = { both: 0, single: 0, base: 120 }
assert.equal(starYield(17, defaults, 21).daily, 2040)
assert.equal(starYield(17, defaults, 21).jar, 7830)
assert.equal(starYield(17, { ...defaults, both: 2, single: 3 }, 21).daily, 2520)
assert.equal(starYield(17, { ...defaults, both: 20, single: 30 }, 21).daily, 4590)
assert.equal(starYield(17, { ...defaults, jar: 2040 }, 21).fill, 24)
const bee = balanced.members.findIndex((m) => GUIDE.pets[m.id].name === '蜜冠蜂')
const prefs = () => preference(balanced, bee, state.ids[bee], state)
assert.equal(prefs().letters, 'FJ')
assert.equal(prefs().skipped.join(''), 'T')
state.personality = 'none'
const none = calc()
state.personality = 'match'
const fit = calc()
assert(fit.net > none.net && fit.net < balanced.net)
const rate = (r, facility) =>
  r.outputs.find(
    (o) => balanced.lines[o.i]?.facility === facility && balanced.lines[o.i]?.staff.includes(bee),
  ).rate
state.types[bee] = 'INTJ'
assert(rate(calc(), '旋转木马磨坊') > rate(fit, '旋转木马磨坊'))
state.qty = balanced.lines.map((l) => (l.facility === '摩天轮纺车' ? 0 : l.qty))
assert.equal(prefs().letters, 'TJ')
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
assert.equal(improved.freed, 1)
assert.equal(allocation(improved).residents, 18)
const crew = improved.members.filter((m) => m.farm)
assert.equal(
  crew.reduce((sum, m) => sum + m.count, 0),
  7,
)
assert.equal(starYield(18, defaults, 21).daily, 2160)
for (const skill of ['水', '草', '土', '暗']) assert(crew.some((m) => GUIDE.pets[m.id].skills[skill]))
console.log(growersChecked, 'ordinary field plans and RV21 coverage validated')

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
  const best = test(improved, baseState, 21)
  const fast = test(improved, baseState, 21, 'time')
  assert.equal(best.grid.farmPrisms, 0)
  assert.equal(best.grid.residents, 18)
  assert.equal(best.stars.daily, 2760)
  assert(fast.result.minutes < best.result.minutes)
  assert(fast.grid.farmPrisms > 0 && fast.grid.farmPrisms < 7)
  assert(fast.stars.daily < best.stars.daily)
  assert.equal(starYield(18, config, 21, 6).daily, 2310)
  assert.equal(starYield(1, config, 21, 6).daily, 270)
  assert.equal(starYield(18, config, 21, 8).shortage, 1)
  const empty = fresh(improved)
  empty.plots.forEach((row) => row.fill(0))
  const cleared = test(improved, empty, 21)
  assert.equal(cleared.grid.residents, 25)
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
