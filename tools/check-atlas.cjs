const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const ctx = vm.createContext({ document: { addEventListener() {} } })
for (const file of ['guide-data.js', 'atlas-data.js', 'battle-data.js', 'atlas.js'])
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file })
const { pets, gear } = vm.runInContext('ATLAS', ctx)
const { teams, battles, effects, picks, upgradeInfo } = vm.runInContext('Atlas', ctx)
const forms = pets.flatMap((p) => p.forms)
assert.equal(pets.length, 137)
assert.equal(gear.length, 31)
assert.equal(forms.filter((f) => !f.homeOnly).length, 293)
assert.equal(new Set(forms.map((f) => f.id)).size, forms.length)
const workers = vm.runInContext('GUIDE.pets', ctx)
for (const p of pets) {
  for (const f of p.forms.filter((f) => f.form === '虹光')) {
    if (p.preview) assert(!workers[f.id], p.name)
    else {
      assert(workers[f.id]?.prism && !workers[f.id].grower, p.name)
      assert.equal(workers[f.id].family, +p.family)
    }
  }
}
assert.equal(new Set(teams.map((t) => t.element)).size, 9)
for (const o of [...pets, ...gear]) {
  const img = fs.readFileSync('assets/atlas/' + o.art)
  assert.equal(img.toString('ascii', 8, 12), 'WEBP')
}
for (const g of gear) {
  assert.equal(effects[g.name].length, 2)
  assert.ok(g.obtain.length)
  assert.ok(g.builds.every((k) => pets.some((p) => p.key === k)))
  assert.equal(upgradeInfo(g, 0, 5).xp, 1000)
  assert.equal(upgradeInfo(g, 1, 10).xp, 3250)
  assert.equal(upgradeInfo(g, 2, 15).xp, 6750)
  assert.equal(upgradeInfo(g, 2, 15).stat, { 神奇暖绒: 12, 海之潮音: 40, 御浪之盾: 16 }[g.name] || 20)
  assert.throws(() => upgradeInfo(g, 0, 6))
}
for (const [id, p] of Object.entries(workers)) {
  const match = pets.find((x) => x.name === p.name)?.forms.find((f) => f.id === +id)
  assert.ok(match, p.name)
  assert.deepEqual(match.home, p.skills, p.name + ' ' + p.form)
}
assert.equal(new Set(teams.filter((t) => !t.old).map((t) => t.element)).size, 9)
for (const t of teams) {
  if (!t.old) assert.ok(t.refs.length && t.refs.every((id) => vm.runInContext('Atlas.skillNames', ctx)[id]))
  assert.equal(t.steps.length, 4)
  assert.equal(new Set(t.steps.map((s) => s.pet.name)).size, 4, t.title)
  for (const s of t.steps) {
    assert.ok(s.f?.moves.includes(s.move), t.title + ' ' + s.pet.name + ' ' + s.move)
    assert.ok(gear.some((g) => g.name === s.item))
    assert.ok(!s.pet.preview)
    if (!t.old) assert.ok(picks(s.f).includes(s.item), s.item)
  }
}
for (const p of pets)
  for (const f of p.forms) {
    assert.ok(Object.keys(f.home).length)
    if (f.homeOnly) continue
    assert.equal(f.stats.length, 6)
    assert.ok(f.stats.every((x) => Number.isFinite(x) && x > 0))
    assert.ok(f.moves.length)
    assert.ok(picks(f).length >= 2 && picks(f).every((name) => gear.some((g) => g.name === name)))
  }
console.log(
  pets.length,
  'species,',
  forms.length,
  'records,',
  gear.length,
  'items and',
  teams.length,
  'teams validated',
)

const { kitFor, otterCheck } = vm.runInContext('Atlas', ctx)
for (const p of pets)
  for (const f of p.forms) {
    if (f.homeOnly) continue
    const k = kitFor(p, f)
    assert.equal(new Set(k.active).size, 2, p.name)
    assert(
      k.active.every((s) => s !== f.ult && f.moves.includes(s)),
      p.name,
    )
  }
for (const t of teams)
  for (const { pet, f, move } of t.steps) {
    const k = kitFor(pet, f, move)
    assert(k.trait && k.tip && k.ult && f.moves.includes(k.ult), pet.name)
    assert.equal(new Set(k.active).size, 2)
    assert(k.active.includes(move) || k.ult === move, t.title)
    assert(k.active.every((s) => s !== k.ult && f.moves.includes(s)))
  }
const dragon = pets.find((p) => p.name === '莹冰龙')
for (const f of dragon.forms) assert.equal(kitFor(dragon, f).active.includes('流光弹'), f.form === '虹光')
const pair = teams.find((t) => !t.old && t.title === '双獭流水队')
for (const trait of ['魅力四射', '出风头']) assert(pair.steps.some((s) => kitFor(s.pet, s.f).trait === trait))
for (const g of ['m', 'f']) {
  assert.match(otterCheck(g, g), /未满足/)
  assert.match(otterCheck(g, g === 'm' ? 'f' : 'm'), /异性条件满足/)
  assert.match(otterCheck(g, ''), /待选择/)
}
console.log('Form-specific active skills, ultimates, trait notes and otter conditions validated')

const modes = ['摸蛋模式', '抢蛋模式', '全息训练', '全息协战', '野外挑战']
assert.equal(new Set(battles.map((g) => g.title)).size, battles.length)
const { modes: rules, support, linkedRefs } = vm.runInContext('BATTLE', ctx)
for (const mode of modes) {
  assert.equal(!!rules[mode].linked, ['摸蛋模式', '抢蛋模式', '全息协战'].includes(mode))
  assert.ok(rules[mode].rule && rules[mode].refs.length)
  assert.ok(
    battles.some((g) => g.mode === mode && g.kind === '攻略原队'),
    mode,
  )
}
for (const g of battles) {
  assert(modes.includes(g.mode) && g.plan.length && g.adjust && g.refs.length, g.title)
  assert.match(g.date, /^\d{2}\.\d{2}$/)
  for (const [name, url] of [...g.refs, ...rules[g.mode].refs, ...linkedRefs, ...(g.videos || [])])
    assert(name && new URL(url).protocol === 'https:')
  if (g.kind === '本站补全') assert(g.basis && g.videos?.length, g.title)
  assert.equal(g.squad.length, 4, g.title)
  if (g.reserve.length) assert.equal(g.mode, '全息训练')
  const members = [...g.squad, ...g.reserve]
  assert.equal(new Set(members.map((s) => s.pet.name)).size, members.length)
  members.forEach(({ pet, f, job, skills, item }, i) => {
    assert(job && !pet.preview && f && !f.homeOnly, g.title)
    if (item)
      assert(
        gear.some((x) => x.name === item),
        item,
      )
    assert(
      skills.every((s) => f.moves.includes(s) && s !== f.ult),
      pet.name + ' ' + skills,
    )
    if (rules[g.mode].linked) {
      assert(item && g.basis, g.title + ' ' + pet.name)
      if (i === 0) {
        assert.equal(new Set(skills).size, 2, g.title)
        assert(f.ult && f.moves.includes(f.ult), pet.name)
      } else {
        const [core, usage] = support[pet.name]
        assert(usage && skills.length === 1 && skills[0] === core, g.title + ' ' + pet.name)
      }
    }
  })
}
console.log(battles.length, 'battle guides validated across', modes.length, 'modes')
