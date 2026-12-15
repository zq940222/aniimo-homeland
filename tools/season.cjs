module.exports = (D) => {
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
