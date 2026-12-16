const HIGHS_WASM_B64 = require('./vendor/highs-wasm.js')
const D = require('./data'),
  P = require('./planner'),
  fs = require('fs')
require('./season.cjs')(D)
require('./season.cjs').progression(D)
async function go() {
  const bin = Buffer.from(HIGHS_WASM_B64, 'base64')
  P.useSolver(
    await require('./vendor/highs.js')({
      instantiateWasm: (imp, done) => {
        WebAssembly.instantiate(bin, imp).then((r) => done(r.instance))
        return {}
      },
    }),
  )
  let keys = process.argv.slice(2)
  if (keys.includes('--all')) {
    keys = []
    for (let rv = 2; rv <= 22; rv++) {
      for (const suffix of ['', 'p']) {
        const key = rv + suffix
        keys.push(key)
        if (rv < 8) continue
        const tags = rv === 21 ? [18, 21, 24, 27, 30] : [0.51, 0.65].map((r) => Math.round(D.rvCaps[rv] * r))
        for (const n of tags) keys.push(key + '_' + n)
      }
    }
  }
  for (const key of keys) {
    const rv = parseInt(key),
      prism = key.split('_')[0].endsWith('p'),
      L = P.rvLimits(D, rv),
      settings = {
        ...P.defaults(D),
        rv,
        cap: L.cap,
        modules: L.modules,
        haulers: 1,
        // Food comes from outside the plan. feed:false would apply the starvation penalty.
        homeAniimo: 0,
        fastRv: rv + 1,
        keep: {
          [rv >= 7 ? 150003 : rv >= 5 ? 150002 : 150001]: 24,
          ...(rv >= 3 ? { [rv >= 9 ? 110007 : rv >= 6 ? 110002 : 110001]: 24 } : {}),
          ...(rv >= 6 ? { 4001046: 24 } : {}),
        },
        reserved: Number(key.split('_')[1] || 0),
        facilities: Object.fromEntries(
          Object.keys(L.facilities).map((f) => [f, { count: L.counts[f], level: L.facilities[f] }]),
        ),
      }
    const result = prism ? P.bestCase(D, settings, true) : P.plan(D, settings)
    console.log(key, result.status, result.coinPerHour, result.fastRv?.reachable, result.warnings)
    if (!result.fastRv?.reachable) throw Error(key + ' could not supply the next RV level')
    fs.writeFileSync('../' + key + '.json', JSON.stringify(result))
    const ro = P.roster(P.released(D, false), result, prism)
    fs.writeFileSync('../r' + key + '.json', JSON.stringify(ro))
  }
}
go()
