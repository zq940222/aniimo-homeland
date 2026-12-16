'use strict'
// Integer worker counts, fractional shares of each hourly operation.
// Multiple abilities on one worker draw from the same 60-minute budget.
function optimizeFarm(highs, input) {
  const { jobs, fixed, candidates, cap, carry, housing, mode } = input
  if (!jobs.length) return { growers: [], minutes: 0, ratio: 1 }
  const rules = [],
    counts = [],
    prisms = [],
    carriers = [],
    work = [],
    vars = []
  const demand = jobs.map(() => [])
  const sum = (terms) => terms.join(' + ')
  for (const [i, c] of [...fixed, ...candidates].entries()) {
    const tasks = []
    for (const [j, job] of jobs.entries()) {
      const cost = job.minutes[c.skills[job.skill] - 1]
      if (!cost) continue
      const x = 'x' + i + 'j' + j
      demand[j].push(x)
      tasks.push(cost + ' ' + x)
    }
    if (!tasks.length) continue
    work.push(...tasks)
    if (c.minutes != null) {
      rules.push(sum(tasks) + ' <= ' + c.minutes)
      continue
    }
    const n = 'n' + i
    counts.push(n)
    vars.push([n, c.id, c.skills])
    if (c.prism) prisms.push(n)
    if (c.skills.搬运) carriers.push(n)
    rules.push(sum(tasks) + ' - 60 ' + n + ' <= 0')
  }
  if (!counts.length || demand.some((a) => !a.length) || (carry && !carriers.length)) return null
  // An individual may cover several skills, but still has just 60 minutes.
  // Fixed helpers have already been deducted by farmInput.
  for (const [skill, n] of Object.entries(input.required || {})) {
    if (!n) continue
    const qualified = vars.filter(([, , skills]) => skills[skill]).map(([n]) => n)
    if (!qualified.length || n > cap) return null
    rules.push(sum(qualified) + ' >= ' + n)
  }
  for (const a of demand) rules.push(sum(a) + ' - coverage = 0')
  rules.push(sum(counts) + ' <= ' + cap)
  if (carry) rules.push(sum(carriers) + ' >= 1')
  // Each residential seat is worth four quarter-units. A single bonus adds
  // two quarters, a double adds five. Allocate shared single rainbows first.
  const { pool, dual, limited, both, single, enabled } = housing
  if (limited && prisms.length) rules.push(sum(prisms) + ' <= ' + (pool + dual))
  const stars = enabled && mode !== 'time'
  if (stars) {
    // A partially filled home and a full jar both limit the value of a free slot.
    rules.push(sum(counts) + ' + residents <= ' + cap)
    rules.push('residents <= ' + (housing.occupants ?? cap), 'ds + ss - residents <= 0')
    rules.push('collected - 4 residents - 5 ds - 2 ss <= 0')
    rules.push('collected <= ' + Math.ceil((4 * housing.jar * (housing.collections || 1)) / housing.base))
    rules.push('ds <= ' + (both + dual), 'ss <= ' + (single + pool))
    if (limited && prisms.length) {
      rules.push(sum(prisms) + ' + ds <= ' + (pool + dual + both))
      rules.push(sum(prisms) + ' + ds + ss <= ' + (pool + dual + both + single))
    }
  }
  function solve(objective, coverage) {
    const lp = [
      'Minimize',
      ' obj: ' + objective,
      'Subject To',
      ...[...rules, coverage].map((s, i) => ' c' + i + ': ' + s),
      'General',
      counts.join(' '),
      'End',
    ].join('\n')
    return highs.solve(lp, { output_flag: false, mip_rel_gap: 0, time_limit: 2 })
  }
  // A quarter of a star multiplier dominates all tie-breakers combined.
  const starMode = mode !== 'time'
  const priority = counts.map(
    (n) => (stars ? 1 : 10000) + (prisms.includes(n) ? (starMode ? 3000 : 0.0001) : 0) + ' ' + n,
  )
  const objective = sum([...priority, ...work]) + (stars ? ' - 200000 collected' : '')
  let result = solve(objective, 'coverage = 1')
  if (result.Status === 'Infeasible') {
    const max = solve('- coverage', 'coverage <= 1')
    if (max.Status !== 'Optimal' || max.Columns.coverage.Primal <= 1e-7) return null
    const rate = Math.min(1, max.Columns.coverage.Primal) - 1e-8
    result = solve(objective, 'coverage = ' + rate)
  }
  if (result.Status !== 'Optimal') throw Error(result.Status)
  const value = (x) => result.Columns[x].Primal
  const growers = vars.map(([n, id]) => ({ id, count: Math.round(value(n)) })).filter((g) => g.count)
  const minutes = work.reduce((v, t) => {
    const [cost, x] = t.split(' ')
    return v + Number(cost) * value(x)
  }, 0)
  return { growers, minutes, ratio: value('coverage') }
}

async function loadFarmEngine() {
  const packed = atob(globalThis.HIGHS_WASM_B64)
  const data = new Uint8Array(packed.length)
  for (let i = 0; i < data.length; i++) data[i] = packed.charCodeAt(i)
  return new Promise((resolve, reject) => {
    globalThis
      .Module({
        instantiateWasm(imports, ready) {
          WebAssembly.instantiate(data, imports).then((w) => ready(w.instance), reject)
          return {}
        },
      })
      .then(resolve, reject)
  })
}
if (typeof module !== 'undefined') module.exports = optimizeFarm
else if (typeof importScripts === 'function') {
  importScripts('highs.js', 'highs-wasm.js')
  const ready = loadFarmEngine()
  self.onmessage = async ({ data: { seq, input } }) => {
    try {
      self.postMessage({ seq, result: optimizeFarm(await ready, input) })
    } catch (error) {
      self.postMessage({ seq, error: String(error) })
    }
  }
}
