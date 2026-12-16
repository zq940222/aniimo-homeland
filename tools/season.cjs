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

// Complete the RV chain used by the planner from the same S2 recipes as the catalogue.
module.exports.progression = (D) => {
  D.rvLevels[21].mats[1][1] = 460
  D.rvLevels[22].mats[1][1] = 1320
  D.rvLevels[23] = {
    coin: 98830000,
    cur: 1010,
    mats: [
      [4010173, 370],
      [4010178, 390],
    ],
    secs: 54000,
  }
  for (const [id, n] of [
    [4010173, 'FauxWoodFrame'],
    [4010178, 'CeramoclastComponent'],
  ]) {
    const prev = D.recipes.find((r) => r.id === id - 1)
    const facility = prev.fac[0][0]
    const f = D.facilities[facility]
    f.levels.push({ lv: 5, rv: 22, pw: 75 })
    f.maxCount[21] = 5
    D.items[id] = { n, p: null, f: null }
    D.recipes.push({
      ...prev,
      id,
      fac: [[facility, 5]],
      in: [[id - 1, 4]],
      out: [[id, 1]],
      e: { id: id * 10 + 1, t: 27 },
    })
  }
}

module.exports.itemNames = {
  Aniipod: '谜立方',
  'Aniipod Pro': '超级立方',
  'Aniipod Mega': '究极立方',
  'Growth Bud': '成长之芽',
  'Growth Flower': '成长之花',
  'Growth Fruit': '成长之果',
  FauxWoodFrame: '仿木骨架',
  CeramoclastComponent: '陶晶结构件',
}
