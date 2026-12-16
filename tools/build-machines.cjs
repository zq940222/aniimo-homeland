// Offline catalogue. Run with the planner export and the Aniimax E-mode checkout (see README).
const fs = require('node:fs')
const path = require('node:path')
const [src, s2] = process.argv.slice(2).map((p) => path.resolve(p))
const planner = path.join(src, 'aniimo-homeland-planner-main')
const D = require(path.join(planner, 'data.js'))
const P = require(path.join(planner, 'planner.js'))
require('./season.cjs')(D)
const names = require(path.join(src, 'names.json'))
const { FACILITIES, FACILITY_WATTS_PER_LEVEL, MODULE_MAX_LEVELS, SPECIAL_RECIPES } = require(
  path.join(s2, 'web/facility-config.js'),
)

// Simplified Chinese additions to names.json, following the S2 locale.
Object.assign(names, {
  BabyGinger: '仔仔姜',
  FrostpineNeedles: '霜雪松针',
  PineNeedleDye: '松针染剂',
  GingerDye: '姜黄染剂',
  PineNeedleWreath: '松针花环',
  PineNeedleGingerbreadHouse: '松针姜饼屋',
  GingerbreadMan: '姜饼人',
  PineNeedleCoaster: '松针杯垫',
  GingerYellowScarf: '姜黄围巾',
  GingerbreadManStocking: '姜饼人袜子',
  CedarwoodIncense: '雪松香',
  PineNeedleGingerTea: '松针姜茶',
  PineNeedleGingerCandy: '松叶姜糖',
  GingerbreadBase: '姜饼胚',
  Starfruit: '杨桃',
  CoffeeCherries: '咖啡果',
  QuickPetals: '快速花瓣',
  Honey: '蜂蜜',
  QuickSweetCone: '快速甜筒',
  ShimmeringConchShards: '绮螺碎片',
  QuickShimmeringConchShards: '快速绮螺碎片',
  GroundCoffee: '咖啡粉',
  ShimmeringConchSand: '绮螺细砂',
  DriedStarfruit: '杨桃干',
  CoffeeBeans: '咖啡豆',
  StarfruitBread: '杨桃果干面包',
  CocoaSorghumCookies: '可可高粱饼干',
  HoneyCoffeeBread: '蜂蜜咖啡面包',
  ShimmeringConchShawl: '绮螺披肩',
  ShimmeringConchCushion: '绮螺绒垫',
  PremiumShimmeringConchShawl: '高级绮螺披肩',
  HoneyBalm: '蜜香膏',
  ShimmeringConchPowder: '绮螺香粉',
  IcedAmericano: '冰美式',
  MochaCone: '摩卡甜筒',
  HoneyStarfruitJuice: '蜂蜜杨桃汁',
  StarfruitJam: '杨桃果酱',
  MochaSauce: '摩卡酱',
  CrystalJelly: '水晶凉粉',
  SavoryCrystalJellySalad: '凉拌凉粉',
  SorghumFlatbread: '高粱炊饼',
  SweetAndSavoryMashedPotatoes: '咸甜马铃薯泥',
  FauxWoodFrame: '仿木骨架',
  CeramoclastComponent: '陶晶结构件',
  SaltPreservedStarfruit: '盐渍杨桃',
  CoffeeHoney: '咖啡蜜',
})
function zh(key) {
  const title = key.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  const name = names[key] || names[title] || names[title.replaceAll(' ', '')]
  if (!name) throw Error('Missing translation: ' + key)
  return name
}
function csv(file) {
  const [header, ...rows] = fs
    .readFileSync(path.join(s2, 'data', file + '.csv'), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(',').map((s) => s.trim()))
  return rows.map((row) => Object.fromEntries(header.map((key, i) => [key, row[i]])))
}
const jobs = new Map(csv('aniimo_requirements').map((r) => [r.name, r]))
const seasonal = csv('starfrost_ode')
const materials = (pairs) => pairs.map(([id, n]) => [zh(D.items[id].n), n])
const machines = FACILITIES.filter((f) => f.hasWorker).map((f) => {
  const base = D.facilities[f.name]
  const rows = D.recipes.filter((r) => r.k === 'processing' && r.fac[0][0] === f.name)
  const { ab, f: formula } = rows[0].ops[0]
  const unlock = Object.values(f.unlocks).map((rv, i) => base.levels[i]?.rv ?? rv)
  const counts = Array.from(
    { length: 25 },
    (_, i) => base.maxCount[i] ?? f.counts[Math.min(i, f.counts.length - 1)],
  )
  // The fifth construction tier is absent from the older export.
  if (['Woodworking Bench', 'Chimney Kiln'].includes(f.name)) counts[21] = f.counts.at(-1)
  const recipes = []
  function add(key, lv, output, input, need, work, electric, mod, condition, event) {
    const [module, rank] = mod || []
    const caps = module && MODULE_MAX_LEVELS[module.toLowerCase().replaceAll(' ', '_')]
    const gate = module ? caps.findIndex((cap) => cap >= +rank) + 1 : 0
    if ((module && !gate) || !unlock[lv - 1] || !work || !need || !!electric !== !!f.supportsEmode)
      throw Error('Invalid recipe ' + key)
    const seconds = [1, 2, 3, 4].map(
      (v) => +((60 * work) / P.workPerMinute(need, v, formula, false)).toFixed(6),
    )
    recipes.push({
      key,
      lv,
      rv: Math.max(unlock[lv - 1], gate, event ? 10 : 1),
      output,
      input,
      need,
      seconds,
      electric: electric || 0,
      event: event ? true : undefined,
      condition: [module && zh(module) + ' Lv.' + rank, condition, event].filter(Boolean).join(' · '),
    })
  }
  for (const r of rows) {
    if (r.ops[0].ab !== ab || r.ops[0].f !== formula) throw Error('Mixed worker formulas: ' + f.name)
    const out = materials(r.out)
    out[0][0] = ({ Quick: '快速', 'High-Speed': '高速' }[r.v] || '') + out[0][0]
    const zone = r.light
      ? '需日光灯'
      : r.id === 4020084
        ? '温暖 +1'
        : { 1: '温暖 +1', '-1': '凉爽 −1', '-2': '寒冷 −2' }[r.temp]
    const event = r.win && (r.win[0] === 1789502400 ? '丰收月活动' : '魔法奇夜活动')
    const condition = [r.fam && zh(D.families[r.fam]) + '家族', zone, r.note && !event && '需解锁配方']
      .filter(Boolean)
      .join(' · ')
    add(r.id, r.fac[0][1], out, materials(r.in), r.ops[0].lv, r.wl, r.e?.t, r.mod, condition, event)
  }
  const extra = csv(f.slug.replaceAll('-', '_')).filter((r) => +r.facility_level > base.levels.length)
  for (const r of [...extra, ...seasonal.filter((r) => r.facility === f.name)]) {
    const job = jobs.get(r.name)
    if (job.facility !== f.name || job.ability !== ab) throw Error('Wrong job: ' + r.name)
    const inputs = r.raw_materials
      ? r.raw_materials.split(';').map((key, i) => [zh(key), +r.required_amount.split(';')[i]])
      : []
    const condition =
      { quick_sweet_cone: '甜甜鱼家族 · 寒冷 −2', quick_petals: '飘飘花家族' }[r.name] ||
      (SPECIAL_RECIPES.some((s) => s.name === r.name) ? '需解锁配方' : '')
    add(
      r.name,
      +r.facility_level,
      [[zh(r.name), +r.yield || 1]],
      inputs,
      +job.min_level,
      +r.workload,
      +r.emode_base_time,
      r.module_requirement?.split(':'),
      condition,
      r.facility && '星霜欢乐颂活动',
    )
  }
  recipes.sort((a, b) => a.lv - b.lv || a.rv - b.rv)
  return {
    name: zh(f.name),
    skill: zh(ab),
    mbti: base.mbti,
    watts: FACILITY_WATTS_PER_LEVEL[f.name] || 0,
    unlock,
    counts,
    recipes,
  }
})
fs.writeFileSync('machine-data.js', 'const MACHINES = ' + JSON.stringify(machines) + ';\n')
