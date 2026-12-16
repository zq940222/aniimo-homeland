const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const ctx = vm.createContext({ document: { addEventListener() {} } })
for (const file of ['guide-data.js', 'atlas-data.js', 'atlas.js'])
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file })
const { pets, gear } = vm.runInContext('ATLAS', ctx)
const { teams, effects, fit, picks, upgradeInfo } = vm.runInContext('Atlas', ctx)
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
    const team = fit(p, f)
    assert.equal(new Set(team.map((s) => s.pet.name)).size, 4, p.name)
    assert.ok(team.some((s) => s.f === f))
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
