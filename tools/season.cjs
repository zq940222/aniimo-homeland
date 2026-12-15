module.exports = (D) => {
  // Build 3846247 omits Shelly's family on quick pearls. Both recipes require it.
  D.recipes.find((r) => r.id === 4020084).fam = 1019
  for (const [id, price] of Object.entries({
    4010015: 7760,
    4010156: 4200,
    4010189: 8070,
    4010209: 8510,
    4010215: 9450,
  }))
    D.items[id].p = price
  D.recipes.find((x) => x.id === 4010156).in = [
    [4001013, 6],
    [4001073, 6],
  ]
}
