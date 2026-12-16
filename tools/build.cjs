// Rebuild offline recommendations from a local export. See README for input layout.
const fs = require('node:fs')
const path = require('node:path')
const src = path.resolve(process.argv[2] || '.')
const read = (file) => require(path.join(src, file))
const root = 'aniimo-homeland-planner-main/'
const D = read(root + 'data.js'),
  P = read(root + 'planner.js'),
  names = read('names.json')
const season = require('./season.cjs')
season(D)
season.progression(D)
Object.assign(names, season.itemNames)
const options = {},
  items = {},
  pets = {},
  plans = {},
  assets = {},
  crops = {}
const zh = (text) => {
  if (!names[text]) throw Error('Missing name ' + text)
  return names[text]
}
const round = (n) => +n.toFixed(9)
const zones = {
  'Warm +1': '温暖 +1',
  'Scorching +2': '炎热 +2',
  'Cool -1': '凉爽 −1',
  'Cold -2': '寒冷 −2',
  Light: '光照',
}
const jobName = (job) => zh(job.split(' ')[0])
function item(id, icon = true) {
  items[id] = zh(D.items[id].n)
  if (icon) assets[id] = 'item'
  return id
}
function generate(rv, prism, suffix = '') {
  const file = rv + (prism ? 'p' : '') + suffix + '.json'
  const p = read(file)
  if (!p.inputs.feed || p.food.needPerHour !== 0 || p.eaten.length)
    throw Error(file + ' must use full work speed without reserving food. Re-run solve.cjs.')
  // At RV2 the ideal line-up needs a shared hauling job.
  const roster = file === '2p.json' ? P.idealRoster(D, p, true) : read('r' + file)
  if (!p.fastRv?.reachable || p.fastRv.level !== rv + 1)
    throw Error(file + ' needs an upgrade plan. Re-run solve.cjs.')
  if (roster.total > D.rvCaps[rv] || roster.uncovered.length || p.status !== 'optimal') throw Error(file)
  const generator = p.power?.level && D.power.generators[p.power.level]
  const supply = generator
    ? [1, 2, 3, 4].map((v) =>
        round(
          generator.produce *
            Math.min(1, P.workPerMinute(generator.lv, v, null, false) / generator.unitWorkload),
        ),
      )
    : []
  const members = []
  const cropJobs = new Set(p.lines.flatMap((l) => Object.keys(l.cropJobs || {})))
  // At low RV levels wells/mines can share the same job key as crop work.
  const machineShare = new Map()
  for (const key of cropJobs) {
    const plots = p.lines.reduce((sum, l) => sum + (l.cropJobs?.[key] || 0), 0)
    const machines = p.lines.reduce((sum, l) => sum + (!l.cropJobs && l.worker === key ? l.aniimo : 0), 0)
    machineShare.set(key, machines / (machines + plots))
  }
  // The solver emits locked seats before shared jobs. Keep the generator
  // group separate even if a later item-machine group has identical skills.
  const generators = []
  for (const { aniimo: a, count, jobs } of roster.members) {
    const jobIds = jobs.map((j) => j.job)
    if (p.power?.generators && !generators.length && jobIds[0] === p.power.worker) {
      if (jobs.length !== 1 || count !== p.power.generators)
        throw Error(file + ' has ambiguous generator assignments')
      generators.push(members.length)
    }
    const farmJobs = jobs.filter((j) => cropJobs.has(j.job))
    const reserved = jobs.reduce((sum, j) => sum + (j.time ?? j.load) * (machineShare.get(j.job) ?? 1), 0)
    const old = members.find(
      (m, i) => !generators.includes(i) && m.id === a.id && m.jobIds.join() == jobIds.join(),
    )
    if (old) {
      old.count += count
      if (old.farm) old.farm.reserve += reserved
      for (const j of jobs) old.loads[j.job] += j.load
      continue
    }
    assets[a.id] = 'aniimo'
    pets[a.id] = {
      fixed: a.mbti || '',
      family: a.fam,
      name: zh(a.n),
      form: zh(a.fn).replace('形态', ''),
      prism: a.prismana,
      skills: Object.fromEntries(Object.entries(a.ab).map(([k, v]) => [zh(k), v])),
    }
    const requirements = jobIds.map((j) => P.parseJob(D, j))
    members.push({
      id: a.id,
      farm: farmJobs.length ? { jobs: farmJobs.map((j) => jobName(j.job)), reserve: reserved } : undefined,
      count,
      jobIds,
      loads: Object.fromEntries(jobs.map((j) => [j.job, j.load])),
      requirements: requirements.map((q) => [zh(q.ab), q.lv, q.fam || 0]),
    })
  }
  const staff = (job) => members.flatMap((m, i) => (m.jobIds.includes(job) ? [i] : []))
  if (p.power?.generators && !generators.length) throw Error(file + ' has no generator crew')
  const limits = P.rvLimits(D, rv)
  const capacity = Object.fromEntries(
    Object.entries(limits.counts)
      .filter(([k]) => names[k])
      .map(([k, n]) => [zh(k), n]),
  )
  for (const { id } of P.recipeChoices(D, p.inputs).filter((x) => x.kind === 'production')) {
    const recipe = D.recipes.find((r) => r.id === id)
    const [fruit, yieldCount] = recipe.out[0],
      seed = D.seedShop[recipe.in[0][0]]?.[0]
    if (!seed || seed.cur !== 1010 || crops[id] || recipe.note) continue
    crops[id] = {
      id: item(fruit),
      key: id,
      min: rv,
      facility: zh(recipe.fac[0][0]),
      price: D.items[fruit].p,
      zone: recipe.light
        ? '光照'
        : { 1: '温暖 +1', 2: '炎热 +2', '-1': '凉爽 −1', '-2': '寒冷 −2' }[recipe.temp] || '常温',
      variant: recipe.v === 'Quick' ? '快速' : '',
      yieldCount,
      side: recipe.out[1],
      cost: seed.amt / seed.per,
      minutes: (recipe.t - recipe.wc) / 60,
      dry: recipe.t / 60,
      force: recipe.force,
      operations: recipe.ops
        .filter((o) => o.wl)
        .concat(recipe.wc ? Array(2).fill({ ab: 'Water', lv: 1, f: 3013, wl: 6 }) : [])
        .map((o) => ({
          skill: zh(o.ab),
          task:
            o.ph === 'post'
              ? o.ab === 'Dark'
                ? '收割'
                : '采集'
              : { Earth: '开垦', Grass: '播种', Water: '浇水' }[o.ab],
          minutes: [1, 2, 3, 4].map((v) =>
            round(p.inputs.cropOpOverhead + o.wl / P.workPerMinute(o.lv, v, o.f, false)),
          ),
        })),
      needs: [...new Set(recipe.ops.filter((o) => o.wl).map((o) => zh(o.ab)))],
    }
  }
  const lines = p.lines.map((l) => {
    const recipe = D.recipes.find((x) => x.id === l.recipeId)
    const [id, quantity] = recipe.out[0]
    const sale = p.sold.find((x) => x.id === id)
    // Two mine lines can produce the same item with different power modes.
    const volume = p.lines.reduce((sum, x) => {
      const [output, n] = D.recipes.find((a) => a.id === x.recipeId).out[0]
      return output === id ? sum + x.cyclesPerHour * n : sum
    }, 0)
    const share = (l.cyclesPerHour * quantity) / volume
    const zone = l.zone ? zones[l.zone.match(/\((.*?)\)/)[1]] : ''
    const jobs = l.cropJobs ? Object.keys(l.cropJobs) : l.kind === 'electric' ? [] : [l.worker]
    const crew = [...new Set(jobs.flatMap(staff))].filter((i) => !generators.includes(i))
    if (
      recipe.fam &&
      (!crew.length ||
        crew.some(
          (i) =>
            pets[members[i].id].family !== recipe.fam ||
            !members[i].requirements.some(([, , family]) => family === recipe.fam),
        ))
    ) {
      throw Error(file + ' has stale family assignments for recipe ' + l.recipeId + '. Re-run solve.cjs.')
    }
    const loads = crew.map((i) => members[i].loads[l.worker])
    const hours = loads.reduce((x, y) => x + y, 0)
    const speed = l.speed?.parts?.[0]
    const rates = speed ? [1, 2, 3, 4].map((v) => P.workPerMinute(speed.need, v, speed.f, false)) : null
    return {
      watts: l.pw || 0,
      effort: round(l.aniimo || 0),
      rates,
      key: { 4010173: 'faux_wood_frame', 4010178: 'ceramoclast_component' }[l.recipeId] || l.recipeId,
      side: recipe.out[1],
      familyName: recipe.fam ? zh(D.families[recipe.fam]) : undefined,
      id: item(id),
      facility: zh(l.facility),
      level: recipe.fac.find(([n]) => n === l.facility)[1],
      mod: recipe.mod ? zh(recipe.mod[0]) + ' Lv.' + recipe.mod[1] : '',
      qty: l.benches || Math.round(l.count),
      crop: l.kind === 'crop',
      zone,
      variant: { Quick: '快速', 'High-Speed': '高速' }[recipe.v] || '',
      mbti: l.kind === 'electric' ? '' : l.mbti || '',
      skill: l.kind === 'electric' ? '电力' : jobs.map(jobName).join(' / '),
      staff: crew,
      shares: l.mbti && hours ? loads.map((n) => round(n / hours)) : undefined,
      rate: round(l.cyclesPerHour * quantity),
      ingredients: recipe.in.map(([id, n]) => [item(id, !l.cropJobs), n]),
      output: quantity,
      sale: round((sale?.coin || 0) * share),
      sell: round((sale?.perHour || 0) * share),
      price: D.items[id].p,
    }
  })
  const devices = p.devices.map((d) => ({
    name: zh(d.facility),
    count: d.place,
    zone: zones[d.setting],
    staff: staff(d.worker),
  }))
  if (p.power?.generators)
    devices.push({
      name: zh('Crackle Generator'),
      count: p.power.generators,
      zone: '供电',
      staff: generators,
    })
  return {
    supply,
    capacity,
    matched: prism,
    cap: D.rvCaps[rv],
    haul: Math.min(1, D.rvCaps[rv] - roster.total),
    members: members.map(({ jobIds, loads, ...m }) => ({ ...m, jobs: [...new Set(jobIds.map(jobName))] })),
    keep: p.inputs.keep,
    net: round(p.coinPerHour),
    seed: round(p.bought.reduce((s, x) => s + x.coin, 0)),
    lines,
    devices,
  }
}
const upgrades = {}
for (let i = 2; i <= 23; i++) {
  if (i <= 22) plans[i] = [generate(i, false), generate(i, true)]
  const { coin, mats, secs } = D.rvLevels[i]
  upgrades[i] = { coin, mats: mats.map(([id, n]) => [item(id), n]), secs }
}
// Reserve several labor budgets and keep only distinct, non-dominated solutions.
// Full crews include the extra workers needed to cover fragmented shifts.
const seats = (p) => p.cap - p.haul - p.members.reduce((s, m) => s + m.count, 0)
for (let rv = 8; rv <= 22; rv++) {
  options[rv] = plans[rv].map((base, mode) => {
    const tags = rv === 21 ? [18, 21, 24, 27, 30] : [0.51, 0.65].map((r) => Math.round(base.cap * r))
    const candidates = tags.map((n) => generate(rv, !!mode, '_' + n))
    return candidates
      .filter(
        (a) =>
          seats(a) > seats(base) &&
          !candidates.some(
            (b) =>
              b !== a && seats(b) >= seats(a) && b.net >= a.net && (b.net > a.net || seats(b) > seats(a)),
          ),
      )
      .sort((a, b) => seats(a) - seats(b))
      .filter((a, i, all) => i === 0 || seats(a) !== seats(all[i - 1]))
  })
}
items[1010] = '家园币'
assets[1010] = 'item'
items[1011] = '祈愿星'
assets[1011] = 'item'
for (const [i, coin, wood, ore] of [
  [24, 125750000, 690, 460],
  [25, 152970000, 830, 520],
]) {
  upgrades[i] = {
    coin,
    mats: [
      [4010173, wood],
      [4010178, ore],
    ],
    secs: (i - 8) * 3600,
  }
}
const icons = {}
for (const [id, kind] of Object.entries(assets)) {
  const base = kind === 'item' ? 'ui_item_' + id : 'UI_PetHead_' + id
  const candidates = [base + '.webp', root + 'icons/' + kind + '_' + id + '.png']
  if (kind === 'aniimo' && id.endsWith('00')) candidates.unshift(base.slice(0, -2) + '.webp')
  const file = candidates.find((n) => fs.existsSync(path.join(src, n)))
  if (!file && kind === 'aniimo') continue // Use the atlas fallback in field-plans.
  if (!file && ['110001', '150002'].includes(id)) {
    icons[id] = id + '.svg'
    continue
  }
  if (!file) throw Error('Missing ' + base)
  icons[id] = id + path.extname(file)
  fs.copyFileSync(path.join(src, file), 'assets/icons/' + icons[id])
}
// Starfrost seeds use event currency. Include field work and keep the harvest
// for the event, without buying seeds for coins or assuming sales or side drops.
for (const [id, title, template, zone] of [
  [4001085, '仔仔姜', 4001001, '温暖 +1'],
  [4001084, '霜雪松针', 4001038, '常温'],
]) {
  const { facility, operations, needs } = crops[template]
  items[id] = title
  icons[id] = id + '.svg'
  crops[id] = {
    id, key: id, min: 10, facility, event: true, price: 0, cost: 0, zone, variant: '',
    yieldCount: 8, minutes: 30, dry: 40, force: false, operations, needs,
  }
}
const guide = { plans, options, upgrades, items, pets, icons, crops }
require('./field-plans.cjs')(guide, path.join(src, root)).then(() => {
  fs.writeFileSync('guide-data.js', 'const GUIDE = ' + JSON.stringify(guide) + ';\n')
})
