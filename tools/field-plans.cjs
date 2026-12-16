// Allocate ordinary growers independently of the manufacturing roster.
// Each continuous variable is the fraction of a job assigned to a species.
// The integer variables are actual worker counts, never one count per skill.
const path = require('node:path')
const fs = require('node:fs')
const vm = require('node:vm')
const skills = ['土', '草', '水', '暗']
function addWorkers(guide) {
  const atlas = vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, '../atlas-data.js'), 'utf8') + ';ATLAS',
  )
  for (const p of atlas.pets)
    for (const f of p.forms) {
      if (guide.pets[f.id]) guide.icons[f.id] ??= '../atlas/' + p.art
      if (
        p.preview ||
        guide.pets[f.id] ||
        (f.form !== '虹光' &&
          !skills.some((s) => f.home[s] >= 3) &&
          skills.filter((s) => f.home[s] >= 2).length < 2)
      )
        continue
      guide.pets[f.id] = {
        name: p.name,
        form: f.form,
        skills: f.home,
        prism: f.form === '虹光',
        family: +p.family,
        fixed: '',
        // Ordinary supplements remain limited to dedicated field work.
        grower: f.form === '虹光' ? undefined : true,
      }
      guide.icons[f.id] = '../atlas/' + p.art
    }
}
function planFields(highs, guide, p) {
  const remove = [],
    fixed = []
  for (const [i, m] of p.members.entries()) {
    if (!m.farm) continue
    if (
      !m.farm.reserve &&
      !p.lines.some((l) => !l.crop && l.staff.includes(i)) &&
      !p.devices.some((d) => d.staff.includes(i))
    )
      remove.push(i)
    else fixed.push(i)
  }
  if (!remove.length) return
  const cap = remove.reduce((sum, i) => sum + p.members[i].count, 0)
  const costs = new Map()
  for (const line of p.lines.filter((l) => l.crop)) {
    const crop = guide.crops[line.key]
    for (const op of crop.operations) {
      if (!costs.has(op.skill)) costs.set(op.skill, [0, 0, 0, 0])
      op.minutes.forEach((v, j) => (costs.get(op.skill)[j] += (v * line.rate) / crop.yieldCount))
    }
  }
  const crew = fixed.map((i) => ({
    i,
    id: p.members[i].id,
    minutes: 60 * (p.members[i].count - p.members[i].farm.reserve),
  }))
  const candidates = new Map()
  for (const [id, pet] of Object.entries(guide.pets)) {
    if (pet.prism || !skills.some((s) => pet.skills[s])) continue
    const key = skills.map((s) => pet.skills[s] || 0).join('/')
    const previous = candidates.get(key)
    if (!previous || (pet.skills.搬运 || 0) > (guide.pets[previous].skills.搬运 || 0))
      candidates.set(key, +id)
  }
  for (const id of candidates.values()) crew.push({ id })
  const terms = (parts) => parts.join(' + ')
  const jobs = [...costs.keys()]
  const counts = [],
    constraints = [],
    objective = [],
    used = []
  const assign = jobs.map(() => [])
  const carriers = []
  for (const [k, w] of crew.entries()) {
    const pet = guide.pets[w.id]
    const tasks = []
    w.vars = []
    for (const [j, s] of jobs.entries()) {
      const minutes = costs.get(s)[pet.skills[s] - 1]
      if (!minutes) continue
      const v = 'u' + k + 'j' + j
      w.vars.push({ s, v })
      assign[j].push(v)
      tasks.push(minutes + ' ' + v)
      // Prefer ordinary workers to borrowing a rare processing worker.
      objective.push((w.i != null && pet.prism ? 500 : 1) * minutes + ' ' + v)
    }
    if (!tasks.length) continue
    const name = 'n' + k
    if (w.i != null) {
      constraints.push(terms(tasks) + ' <= ' + Math.max(0, w.minutes))
    } else {
      counts.push(name)
      const active = 'a' + k
      used.push(active)
      objective.push('1.5 ' + active)
      constraints.push(name + ' - ' + cap + ' ' + active + ' <= 0')
      if (pet.skills.搬运) carriers.push(name)
      w.name = name
      // A saved slot outweighs differences in work time. At equal headcount
      // prefer multi-skill forms and avoid unnecessary walking/slow operations.
      const dual = skills.filter((s) => pet.skills[s]).length > 1
      objective.push(1000000 + (dual ? 0 : 1000) + (pet.skills.搬运 ? 0 : 0.1) + ' ' + name)
      constraints.push(terms(tasks) + ' - 60 ' + name + ' <= 0')
    }
  }
  if (assign.some((a) => !a.length)) return
  assign.forEach((a) => constraints.push(terms(a) + ' = 1'))
  constraints.push(terms(counts) + ' <= ' + cap)
  if (!p.haul) constraints.push(terms(carriers) + ' >= 1')
  const model = [
    'Minimize',
    ' obj: ' + terms(objective),
    'Subject To',
    ...constraints.map((s, i) => ' r' + i + ': ' + s),
    'General',
    counts.join(' '),
    'Binary',
    used.join(' '),
    'End',
  ].join('\n')
  const result = highs.solve(model, { output_flag: false, mip_rel_gap: 0, time_limit: 3 })
  if (result.Status === 'Infeasible') return
  if (result.Status !== 'Optimal') throw Error(result.Status)
  const value = (v) => result.Columns[v].Primal
  const shared = [],
    growers = []
  for (const w of crew) {
    const jobs = w.vars.filter((x) => value(x.v) > 1e-7).map((x) => x.s)
    if (!jobs.length) continue
    if (w.i != null) shared.push(w.i)
    else growers.push([w.id, Math.round(value(w.name)), jobs])
  }
  return { remove, shared, growers }
}
module.exports = async function (guide, root) {
  addWorkers(guide)
  const bin = Buffer.from(require(path.join(root, 'vendor/highs-wasm.js')), 'base64')
  const highs = await require(path.join(root, 'vendor/highs.js'))({
    instantiateWasm: (imp, done) => {
      WebAssembly.instantiate(bin, imp).then((r) => done(r.instance))
      return {}
    },
  })
  for (const [rv, pair] of Object.entries(guide.plans))
    for (const [mode, base] of pair.entries())
      for (const p of [base, ...(guide.options[rv]?.[mode] || [])]) p.fields = planFields(highs, guide, p)
}
