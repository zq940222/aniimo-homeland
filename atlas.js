'use strict'

const Atlas = (() => {
  const { pets, gear } = ATLAS
  const effects = {
    巨兽之角: ['每升一级，击破增加 0.7。', '让专职击破手持续压低破防条，优先给等级较高的队员。'],
    猛兽之牙: ['每升一级，攻击增加 0.7。', '适合常驻输出。练级过渡时不用调整技能顺序。'],
    巨龟之甲: ['每升一级，物防和魔防各增加 0.7。', '需要长时间留场、面对混合伤害时选它。'],
    蕴灵之羽: ['每升一级，回能增加 0.7。', '关键技能总差一点能量时，先给负责补能的队员。'],
    猎心吊坠: ['暴击时有 50% 概率追加一次威力 10 的伤害。', '先堆暴击，再搭配多段攻击增加触发机会。'],
    先遣哨笛: ['目标生命高于 70% 时，最终伤害提高 25%。', '交给开场打第一轮爆发的队员，敌人残血时换人。'],
    终焉铃铛: ['目标生命低于 30% 时，最终伤害提高 30%。', '适合收尾，进入斩杀阶段前预留能量。'],
    无上秘剂: [
      '最终伤害提高 50%，但生命上限变为 1。辅助定位无法生效。',
      '高风险！只在能稳定避伤的挑战中考虑，日常推图不推荐。',
    ],
    命运骰子: ['伤害在原来的 70% 到 150% 之间随机浮动。', '适合能反复尝试的短战，追求稳定通关时换猛兽之牙。'],
    伏击披风: [
      '处于隐身状态或从背后攻击时，伤害增幅提高 25%。',
      '等敌人锁定队友再绕后，正面作战很难吃满加成。',
    ],
    蓄能电池: ['大招伤害提高 30%。', '把大招留在击破后释放。普攻占比高时收益有限。'],
    爆燃拳套: ['当前每有 10 点能量，伤害增幅提高 5%。', '先攒能打输出，最后再用高耗能技能。'],
    复仇发条: [
      '受击后获得标记，下一次击破伤害提高 30%。',
      '承受一次可控伤害后接高击破技能，避免小招消耗标记。',
    ],
    回响魔典: [
      '连续使用相同技能，每层伤害加成 5%，最多 5 层。',
      '适合能连续施放同一招的输出，注意提前补能。',
    ],
    裂变刺针: ['普通攻击有 50% 概率造成双倍伤害。', '适合靠普攻驻场的队员，技能爆发队优先考虑其他选择。'],
    招福铃铛: ['施放技能有 20% 概率恢复 5 点能量。', '给频繁施法的队员。不要依赖一次触发来衔接下一招。'],
    神奇暖绒: [
      '溢出治疗量的 10% 转给生命比例最低的队员。',
      '适合治疗量充足的队伍，群体掉血时先保证直接治疗。',
    ],
    行军水壶: ['每移动 10 米，恢复 1.4% 生命。', '适合边跑边打或长途探索，原地站桩时换防御装。'],
    自然之息: ['静止 3 秒后减伤 25%，移动后失效。', '留给能在安全位置持续施法的队员，需要躲招时先移动。'],
    引雷长针: [
      '对 3 米内的敌人持续造成相当于自身生命上限 2% 的电伤害。',
      '适合高生命近战，目标频繁拉远时换掉。',
    ],
    传承护符: [
      '每受击 10 次，获得生命上限 4% 的护盾，持续 5 秒。',
      '适合吸收多段小伤害，面对单次重击很难及时触发。',
    ],
    浴火之羽: ['阵亡后以 10% 生命复活，冷却 180 秒。', '给不可替代的队员，复活后立刻撤出并治疗。'],
    海之珍珠: [
      '在水域中移速提高 25%、回能提高 15%，离水后保留 2 秒。',
      '水域作战时发挥稳定。仅有水属性并不能代替场地条件。',
    ],
    春之草籽: ['在草地上每秒恢复 0.5% 生命。', '适合草地长战或探索，进场前先确认地面类型。'],
    虹之花羽: ['召唤的分身额外造成 30% 伤害。', '推荐彩虹鸢尾配合鸢影。没有分身机制时换通用输出装。'],
    沉息束带: [
      '进入战斗后每 5 秒积攒一层，最多三层。下一次伤害技能或大招消耗层数，每层提高 15% 暴击率，持续 3 秒。',
      '用队友铺场，攒满后再切入爆发，避免用小技能起手。',
    ],
    破隙目镜: [
      '暴击时，按本次击破量的 30% 回复自身击破值。自身已满则改为对敌额外造成 30% 击破。',
      '适合暴击稳定的击破手，低暴击时优先巨兽之角。',
    ],
    异兆骨笛: [
      '施加元素异常后，全元素伤害增幅提高 10%，持续 10 秒，最多三层。',
      '选能持续挂异常的队员，留意续层时间。仅造成元素伤害不一定触发。',
    ],
  }

  // Members are listed in play order. Pin both the form and the featured move.
  const teams = [
    [
      '新手开荒',
      '暗',
      '先铺场再击破，把第一轮爆发留给淬刃螳螂。',
      '遇到连续伤害时，让莹冰龙提前入场，别等打完整套。',
      [
        ['日耀狮', '沐浴圣光', '蕴灵之羽'],
        ['银盔龙', '疾风冲撞', '巨兽之角'],
        ['淬刃螳螂', '镰影轮舞', '猛兽之牙'],
        ['莹冰龙', '治愈之水', '神奇暖绒'],
      ],
    ],
    [
      '流水连斩',
      '水',
      '沐羽鸟回能，漂漂獭接浪涌。胖胖獭打出击破后让星骑士连续进攻。',
      '在水域里可把星骑士的猛兽之牙换成海之珍珠，改善追击与回能。',
      [
        ['沐羽鸟', '泡影汇聚', '蕴灵之羽'],
        ['漂漂獭', '浪涌', '招福铃铛', '夜晚'],
        ['胖胖獭', '水炮轰炸', '巨兽之角'],
        ['星骑士', '流水斩', '猛兽之牙', '虹光'],
      ],
    ],
    [
      '破浪追击',
      '水',
      '美梦蝶负责回能，先用水涟涟辅助，再由飞流翼击破，卷齿鲨接管输出。',
      '如果卷齿鲨很难持续施加异常，改带猛兽之牙，放弃叠层。',
      [
        ['美梦蝶', '蝶梦光波', '蕴灵之羽', '虹光'],
        ['水涟涟', '潮息共鸣', '招福铃铛'],
        ['飞流翼', '瀑落成潭', '巨兽之角'],
        ['卷齿鲨', '卷齿撕咬', '异兆骨笛'],
      ],
    ],
    [
      '风系速攻',
      '风',
      '先让咕惑枭补能。长号鸥和侦探蝠轮流辅助，迷瞳翼攒好束带再进场。',
      '这套没有专职击破手。对手很难破防时，长号鸥的位置换银盔龙。',
      [
        ['咕惑枭', '迷波回源', '蕴灵之羽'],
        ['长号鸥', '圆舞曲', '招福铃铛'],
        ['侦探蝠', '弱点探测', '蕴灵之羽'],
        ['迷瞳翼', '迷瞳棱光', '沉息束带'],
      ],
    ],
    [
      '暗影戏法',
      '暗',
      '巫帽草起手，香氛鸟铺好辅助效果。盔卫士破防后立刻切星魔师。',
      '如果输出时间短，可以让星魔师在队友铺场时积攒沉息束带。',
      [
        ['巫帽草', '亢奋魔音', '蕴灵之羽'],
        ['香氛鸟', '暗香铭印', '招福铃铛'],
        ['盔卫士', '破防猛击', '巨兽之角'],
        ['星魔师', '幻影戏法', '猛兽之牙'],
      ],
    ],
    [
      '花影分身',
      '草',
      '用两名回能队员错开补能。枯木鳄打完辅助后，彩虹鸢尾用鸢影发挥分身加成。',
      '回能有富余时，第二轮可跳过美梦蝶。缺少虹之花羽时先用猛兽之牙。',
      [
        ['莲冠龙', '活力花丛', '蕴灵之羽'],
        ['枯木鳄', '枯木逢春', '招福铃铛'],
        ['彩虹鸢尾', '鸢影', '虹之花羽', '虹光'],
        ['美梦蝶', '蝶梦光波', '蕴灵之羽', '虹光'],
      ],
    ],
    [
      '冰刃续航',
      '冰',
      '贝瑟斯补能，晶壳蟹接击破，霜锋狼集中输出。莹冰龙负责拉回血线。',
      '对战高伤害目标时，给莹冰龙留足治疗能量再开始下一轮。',
      [
        ['贝瑟斯', '电荷涌泉', '蕴灵之羽'],
        ['晶壳蟹', '凝华斩击', '巨兽之角'],
        ['霜锋狼', '回旋冰刃', '猛兽之牙', '虹光'],
        ['莹冰龙', '治愈之水', '神奇暖绒', '虹光'],
      ],
    ],
    [
      '岩土突进',
      '土',
      '先由贝瑟斯和岩球郎准备，簇晶脊龙用地刺击破，摩托郎贴近后再输出。',
      '敌人移动频繁时，等它停下再接地刺和泥球切割。',
      [
        ['贝瑟斯', '电荷涌泉', '蕴灵之羽'],
        ['岩球郎', '粘土球', '招福铃铛'],
        ['簇晶脊龙', '地刺', '巨兽之角'],
        ['摩托郎', '泥球切割', '猛兽之牙'],
      ],
    ],
    [
      '熔岩爆发',
      '火',
      '幻焰灵和小火人先后准备，再由熔岩暴龙击破，最后切狼斗士近身爆发。',
      '没有虹光时，两名核心都可以先用基础形态练习这套顺序。',
      [
        ['幻焰灵', '诡计火圈', '蕴灵之羽'],
        ['小火人', '情绪激励', '招福铃铛'],
        ['熔岩暴龙', '熔岩冲拳', '巨兽之角', '虹光'],
        ['狼斗士', '烬燃爆轰', '猛兽之牙', '虹光'],
      ],
    ],
    [
      '圣光稳推',
      '光',
      '美梦蝶回能，盔卫士打出破防后让日耀狮进攻。受伤时穿插莹冰龙的治疗。',
      '初次挑战时优先保住治疗位，溢出治疗少可以改带浴火之羽。',
      [
        ['美梦蝶', '蝶梦光波', '蕴灵之羽', '虹光'],
        ['盔卫士', '破防猛击', '巨兽之角'],
        ['日耀狮', '圣光轰击', '猛兽之牙'],
        ['莹冰龙', '治愈之水', '神奇暖绒', '虹光'],
      ],
    ],
    [
      '电刃连击',
      '电',
      '蓬蓬羊与吊灯水母提供辅助，雷光貂打破防，电刺螳螂集中连用电刃乱舞。',
      '若能量不够连招，把蓬蓬羊换成贝瑟斯补能，或将魔典换成猛兽之牙。',
      [
        ['蓬蓬羊', '羊云爆散', '招福铃铛'],
        ['吊灯水母', '电能激荡', '蕴灵之羽'],
        ['雷光貂', '充能冲击', '巨兽之角'],
        ['电刺螳螂', '电刃乱舞', '回响魔典'],
      ],
    ],
  ].map(([title, element, tip, swap, steps]) => ({
    title,
    element,
    tip,
    swap,
    steps: steps.map(([name, move, item, form = '基础']) => {
      const pet = pets.find((p) => p.name === name)
      return { pet, f: pet.forms.find((f) => f.form === form), move, item }
    }),
  }))

  const all = pets.flatMap((p) => p.forms)
  for (const [id, h] of Object.entries(GUIDE.pets)) {
    if (!all.some((f) => f.id === Number(id))) {
      const p = pets.find((p) => p.name === h.name)
      p.forms.push({ id: Number(id), form: h.form, home: h.skills, homeOnly: true })
    }
  }
  const colors = {
    火: '#ffe4d9',
    水: '#d9edff',
    草: '#e2f3c9',
    冰: '#d9f6fa',
    光: '#fff0cb',
    暗: '#ece1fa',
    风: '#d9f3e9',
    电: '#fff4b8',
    土: '#f4e6d0',
  }
  const defaults = {
    输出: ['猛兽之牙', '先遣哨笛'],
    击破: ['巨兽之角', '复仇发条'],
    辅助: ['招福铃铛', '蕴灵之羽'],
    治疗: ['神奇暖绒', '蕴灵之羽'],
    回能: ['蕴灵之羽', '招福铃铛'],
  }
  const tabs = {
    dex: ['伊莫图谱', 'paw-print', '搜伊莫、技能或形态'],
    teams: ['配队攻略', 'users-round', '搜队员、队名或携带物'],
    gear: ['携带物', 'gem', '搜名称、效果或适用伊莫'],
  }
  const image = (o) => `<img loading="lazy" src="assets/atlas/${o.art}" alt="">`
  const button = (action, text, cls = '') =>
    `<button type="button" class="${cls}" data-atlas="${action}">${text}</button>`
  const itemByName = (name) => gear.find((g) => g.name === name)
  const tag = (s) => `<span class="ax-tag" style="background:${colors[s] || 'var(--mint)'}">${s}</span>`
  const tags = (f) => (f.homeOnly ? tag('仅家园') : Array.from(f.elements, tag).join('') + tag(f.role))
  const skillList = (f) =>
    Object.entries(f.home)
      .map(([s, n]) => tag(s + ' Lv.' + n))
      .join('')
  const matches = (f) => teams.filter((t) => t.steps.some((s) => s.f === f))
  const owner = new Map(pets.flatMap((p) => p.forms.map((f) => [f, p])))
  const picks = (f) =>
    [
      ...new Set([
        ...matches(f).flatMap((t) => t.steps.filter((s) => s.f === f).map((s) => s.item)),
        ...gear.filter((g) => g.builds.includes(owner.get(f).key)).map((g) => g.name),
        ...(defaults[f.role] || []),
      ]),
    ].slice(0, 3)
  const gearMatches = new Map()
  function recommended(g) {
    if (!gearMatches.has(g))
      gearMatches.set(
        g,
        pets.filter((p) => p.forms.some((f) => !f.homeOnly && picks(f).includes(g.name))),
      )
    return gearMatches.get(g)
  }
  const petLink = (p, f = p.forms[0]) =>
    button('pet/' + f.id, image(p) + p.name + (f.form === '基础' ? '' : ' · ' + f.form), 'ax-link')
  const itemLink = (name) => button('gear/' + name, image(itemByName(name)) + name, 'ax-link')
  const teamLink = (t) =>
    button('team/' + teams.indexOf(t), tag(t.element) + t.title + ic('chevron-right', 14), 'ax-link')
  const fit = (p, f) => {
    const slots = { 回能: '贝瑟斯', 击破: '盔卫士', 输出: '淬刃螳螂', 治疗: '莹冰龙' }
    if (f.role === '辅助') {
      delete slots.回能
      slots.辅助 = p.name
    }
    const order = ['回能', '辅助', '击破', '输出', '治疗'].filter((role) => slots[role])
    return order.map((role) => {
      const sameElement = teams
        .flatMap((t) => t.steps)
        .find((s) => s.f.role === role && s.f.elements.includes(f.elements[0]) && s.pet.family !== p.family)
      if (role !== f.role && sameElement) return sameElement
      const member = role === f.role ? p : pets.find((x) => x.name === slots[role])
      return { pet: member, f: role === f.role ? f : member.forms[0] }
    })
  }
  function profile(id) {
    const p = pets.find((p) => p.forms.some((f) => f.id === +id)),
      f = p.forms.find((f) => f.id === +id)
    const family = pets.filter((o) => o.family === p.family && o !== p)
    const related = matches(f)
    const stats = ['生命', '攻击', '击破', '物防', '魔防', '回能']
    const forms = p.forms
      .map((v) => button('pet/' + v.id, v.form + (v.homeOnly ? ' · 家园' : ''), v === f ? 'active' : ''))
      .join('')
    modal(
      image(p) + p.name,
      `<div class="ax-detail">
 <div class="ax-tabs">${forms}</div>
 ${
   f.homeOnly
     ? '<p>目前只收录了这个形态的家园能力。战斗数据、技能与配队待核实。</p>'
     : `
 <div class="ax-tags">${tags(f)}</div>
 <div class="ax-stats">${f.stats.map((v, i) => `<span>${stats[i]}<b>${v}</b></span>`).join('')}</div>
 <h3>战斗技能</h3><div class="ax-tags">${f.moves.map(tag).join('')}</div>
 <h3>携带物建议</h3>${picks(f)
   .map((name) => `<div class="ax-option">${itemLink(name)}<span>${effects[name][1]}</span></div>`)
   .join('')}
 ${
   related.length
     ? `<h3>收录配队 · 查看出场顺序</h3><div class="ax-tags">${related.map(teamLink).join('')}</div>`
     : `<h3>按定位试配</h3><div class="ax-tags">${fit(p, f)
         .map((x) => petLink(x.pet, x.f))
         .join(
           '',
         )}</div><p>优先从已收录阵容中挑选同属性队员，再补齐输出、击破、治疗和辅助或回能。未核验技能联动。</p>`
 }`
 }
 <h3>家园能力</h3><div class="ax-tags">${skillList(f)}</div>
 ${family.length ? `<h3>同族伊莫</h3><div class="ax-tags">${family.map((o) => petLink(o)).join('')}</div>` : ''}
 <p class="hint">同种伊莫共用一张立绘，形态以名称为准。</p></div>`,
    )
  }
  function upgradeInfo(g, tier, lv) {
    const { bonus, exp, caps } = ATLAS.enhancement
    if (lv > caps[tier]) throw Error('等级超出品质上限')
    return {
      stat: Number((g.base[tier] * (1 + bonus[lv]) * 100).toFixed(2)),
      xp: exp.slice(0, lv).reduce((a, b) => a + b, 0),
    }
  }
  function updateUpgrade(g) {
    const tier = Number($('#ax-quality').value),
      range = $('#ax-level')
    range.max = ATLAS.enhancement.caps[tier]
    const lv = Number(range.value),
      { stat, xp } = upgradeInfo(g, tier, lv)
    $('#ax-upgrade').textContent = `+${lv} · ${g.attr} +${stat}% · 累计 ${xp.toLocaleString('zh-CN')} 经验`
  }
  function itemDetail(name) {
    const g = itemByName(name),
      [effect, tip] = effects[name]
    const related = teams.filter((t) => t.steps.some((s) => s.item === name))
    const members = [
      ...new Set(related.flatMap((t) => t.steps.filter((s) => s.item === name).map((s) => s.f))),
    ]
    modal(
      image(g) + name,
      `<div class="ax-detail">${tag(g.attr)}<p>${effect}</p><h3>怎么用</h3><p>${tip}</p>
 <h3>获取途径</h3><div class="ax-tags">${g.obtain.map(tag).join('')}</div>
 <h3>强化试算</h3><div class="ax-calc">
 <select aria-label="品质" id="ax-quality"><option value="0">稀有</option><option value="1">史诗</option><option value="2" selected>传说</option></select>
 <input type="range" id="ax-level" aria-label="强化等级" min="0" max="15" value="15">
 <output id="ax-upgrade"></output></div>
 <p>仅计算基础加成。史诗、传说在 +10 解锁进阶效果，传说在 +15 再解锁一项。<a target="_blank" rel="noopener" href="https://aniimowiki.dev/zh/held-items/${g.key}/">查看进阶效果与获取限制 ↗</a></p>
 ${
   members.length
     ? `<h3>推荐携带</h3><div class="ax-tags">${members.map((f) => petLink(owner.get(f), f)).join('')}</div>
 <h3>相关配队</h3><div class="ax-tags">${related.map(teamLink).join('')}</div>`
     : ''
 }
 ${g.builds.length ? `<details><summary>图鉴配装参考 · ${g.builds.length} 种伊莫</summary><div class="ax-tags">${g.builds.map((key) => petLink(pets.find((p) => p.key === key))).join('')}</div></details>` : ''}
 </div>`,
    )
    $('#ax-quality').onchange = () => updateUpgrade(g)
    $('#ax-level').oninput = () => updateUpgrade(g)
    updateUpgrade(g)
  }
  function teamDetail(index) {
    const t = teams[index]
    modal(
      tag(t.element) + t.title,
      `<div class="ax-detail"><p>${t.tip}</p><h3>出场顺序与携带物</h3>${t.steps.map(({ pet, f, move, item }, i) => `<div class="ax-step"><b>${i + 1}</b><div>${petLink(pet, f)}<small>${f.role} · ${move}</small></div>${itemLink(item)}</div>`).join('')}<h3>实战调整</h3><p>${t.swap}</p></div>`,
    )
  }
  let history = [],
    tab = 'dex'
  function openPage(route, back = false) {
    if (!dialog.open || !$('.ax-detail')) history = []
    if (!back) {
      if (
        route.startsWith('pet/') &&
        history.at(-1)?.startsWith('pet/') &&
        pets.some((p) => [route, history.at(-1)].every((r) => p.forms.some((f) => 'pet/' + f.id === r)))
      )
        history.pop()
      history.push(route)
    }
    const [kind, key] = route.split('/')
    ;({ pet: profile, team: teamDetail, gear: itemDetail })[kind](key)
    if (history.length > 1)
      $('.ax-detail').insertAdjacentHTML(
        'afterbegin',
        button('back', ic('chevron-left', 15) + '返回上页', 'ax-back'),
      )
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-atlas]')
    if (!b) return
    const route = b.dataset.atlas
    if (route === 'back') {
      history.pop()
      openPage(history.at(-1), true)
    } else if (route === 'clear') {
      $('#ax-filter').reset()
      list()
    } else openPage(route)
  })
  function select(name, label, options) {
    return `<select name="${name}" aria-label="${label}"><option value="">${label}</option>${options.map((v) => `<option>${v}</option>`).join('')}</select>`
  }
  function render() {
    const part = location.hash.split('/')[1]
    tab = Object.hasOwn(tabs, part) ? part : 'dex'
    $('.controls').innerHTML = `<div class="ax-tabs">${Object.entries(tabs)
      .map(
        ([key, [label, icon]]) =>
          `<a href="#dex${key === 'dex' ? '' : '/' + key}" ${key === tab ? 'aria-current="page"' : ''}>${ic(icon, 17)}${label}</a>`,
      )
      .join('')}</div>`
    $('#content').innerHTML = `<form id="ax-filter">
 <label class="ax-search">${ic('search')}<input type="search" name="keyword" aria-label="${tabs[tab][2]}" placeholder="${tabs[tab][2]}"></label>
 ${tab === 'gear' ? select('attr', '全部属性', [...new Set(gear.map((g) => g.attr))]) : select('element', tab === 'teams' ? '主攻属性' : '全部属性', Object.keys(colors))}
 ${tab === 'dex' ? select('role', '全部定位', Object.keys(defaults)) + select('home', '家园能力', [...new Set(all.flatMap((f) => Object.keys(f.home)))]) + '<label class="ax-prism"><input type="checkbox" name="prism">只看虹光</label>' : ''}
 ${button('clear', '重置', 'ax-reset')}</form>
 <div class="ax-meta"><strong aria-live="polite" id="ax-count"></strong><span>${['点选伊莫查看形态、配队与家园能力', '按出场顺序排列 · 点击查看技能与换装', '点击查看使用技巧与相关配队'][Object.keys(tabs).indexOf(tab)]}</span></div>
 <div id="ax-grid" class="ax-${tab}"></div>
 <p class="ax-sources">资料参考 <a href="https://aniimowiki.dev/zh/aniimo/">伊莫图鉴</a> · <a href="https://aniimowiki.dev/zh/held-items/">携带物数据</a> · <a href="https://aniimowiki.dev/zh/best-teams/">配队资料</a> · <a href="https://www.enjoygm.com/zh-TW/blog/aniimo/aniimo-elemental-team-comps">元素阵容</a> · <a href="https://gl.ali213.net/html/2026-9/1810881.html">开荒阵容</a><br>玩家整理的 PvE 搭配建议，技能数值及触发条件以游戏内为准。不同形态共用立绘。</p>`
    const form = $('#ax-filter')
    form.onsubmit = (e) => e.preventDefault()
    form.oninput = list
    list()
  }
  function list() {
    const { keyword, element, role, home, prism, attr } = Object.fromEntries(new FormData($('#ax-filter')))
    const q = keyword.trim().toLowerCase().replaceAll('虹尾鸢', '彩虹鸢尾')
    const includes = (...fields) => fields.join(' ').toLowerCase().includes(q)
    const cards = []
    let count
    if (tab === 'dex') {
      let n = 0,
        extra = 0
      for (const p of pets) {
        const found = p.forms.filter(
          (f) =>
            (!element || f.elements?.includes(element)) &&
            (!role || role === f.role) &&
            (!home || f.home[home]) &&
            (!prism || f.form === '虹光') &&
            includes(p.name, p.key, f.form, f.form + p.name, f.moves, f.role, f.elements),
        )
        if (!found.length) continue
        for (const f of found) f.homeOnly ? extra++ : n++
        const f = found[0]
        cards.push(
          button(
            'pet/' + f.id,
            `<span class="ax-art" style="--tint:${colors[f.elements?.[0]] || 'var(--mint)'}">${image(p)}<small>${f.form}${found.length > 1 ? ' +' + (found.length - 1) : ''}</small></span><strong>${p.name}</strong><span class="ax-tags">${tags(f)}</span>`,
            'ax-card',
          ),
        )
      }
      count = `${cards.length} 种 · ${n} 个战斗形态${extra ? ' + ' + extra + ' 个家园记录' : ''}`
    } else if (tab === 'teams') {
      teams.forEach((t, i) => {
        if (
          (element && t.element !== element) ||
          !includes(t.title, t.element, ...t.steps.map((s) => s.pet.name + s.f.form + s.move + s.item))
        )
          return
        cards.push(
          button(
            'team/' + i,
            `<strong>${tag(t.element)} ${t.title}${ic('chevron-right')}</strong><span class="ax-squad">${t.steps.map((s) => `<span><span style="--tint:${colors[s.f.elements[0]]}">${image(s.pet)}${image(itemByName(s.item))}</span>${s.pet.name}<small>${s.f.form} · ${s.f.role}</small></span>`).join('')}</span><span>${t.tip}</span>`,
            'ax-card',
          ),
        )
      })
      count = cards.length + ' 套配队'
    } else {
      gear.forEach((g) => {
        const names = recommended(g).map((p) => p.name)
        if (
          (attr && g.attr !== attr) ||
          !includes(g.name, g.attr, g.key, ...g.obtain, ...effects[g.name], ...names)
        )
          return
        cards.push(
          button(
            'gear/' + g.name,
            `<strong>${image(g)}${g.name}${tag(g.attr)}</strong><span>${effects[g.name][0]}</span>`,
            'ax-card',
          ),
        )
      })
      count = cards.length + ' 种携带物'
    }
    $('#ax-count').textContent = count
    $('#ax-grid').innerHTML =
      cards.join('') || `<div class="ax-empty">没有匹配的结果。${button('clear', '清除筛选')}</div>`
  }
  return { render, teams, effects, fit, picks, upgradeInfo }
})()
