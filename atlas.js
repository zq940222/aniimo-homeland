'use strict'

const Atlas = (() => {
  const { pets, gear } = ATLAS
  const effects = {
    海之潮音: [
      '必暴的水技能可使下一招也必暴，不能连续传递。',
      '优先检查水技能是否保证暴击。普通暴击不满足这个条件。',
    ],
    御浪之盾: [
      '持盾造成或受到伤害时，15% 概率发射威力 20 的冰刺，降低移速和普攻速度。单个目标每秒最多触发一次。',
      '配浪海象的极光之壁维持护盾。史诗 +10 起触发率提高至 30%，传说 +15 可叠冰强化。',
    ],
    盈潮海戒: [
      '辅助或回能定位出战时，携带者攻击提高 10%。',
      '优先给频繁出战的辅助或回能位。传说 +15 能提升当前出战伊莫的攻击与击破资质，不能重复叠加。',
    ],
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
  // Suggested actives, trait to check on this individual, and rotation notes.
  const loadouts = {
    甜妮妮: [
      '甜鱼浪潮',
      '弹弹布丁',
      '糖分爆表',
      '先开甜鱼浪潮。技能或终结技造成伤害后，队友的冰系技能增伤只持续 6 秒，切冰系主力前再用弹弹布丁命中。',
    ],
    浪海象: [
      '破冰掀浪',
      '回旋冰爆',
      '寒潮回流',
      '冰系队友有护盾时回能更快。把极光之壁留到主力登场前，盾破后别再按加速计算。',
    ],
    莹冰龙: [
      '治愈之水',
      '流水弹',
      '水之灵',
      '在水环境里放技能更省能量。队友掉血再用治愈之水，其余时间用流水弹补伤害。',
    ],
    冰海翼: [
      '寒流冰袭',
      '急冻霜爆',
      '冰海寒霜',
      '开寒流冰袭后穿插普攻叠霜痕。看准同一目标有 10 层再用急冻霜爆，引爆后可获得 8 秒护盾。',
    ],
    晶壳蟹: ['冰砾飞舞', '冰刺', '霜蚀破甲', '先叠冰异常，超过 5 层时击破更快，再集中交击破技能。'],
    美梦蝶: [
      '蝶梦光波',
      '能量球',
      '能量充盈',
      '能量上限提高 10 点。先用蝶梦光波给队伍补能，再看余量决定是否用能量球。',
    ],
    魔海蝶: [
      '魔化海蝶',
      '魔爪乱舞',
      '狂厄秉性',
      '魔化后接魔爪乱舞。生命降到一半时击破加成已达上限，及时解除魔化换盾。魔影裁决不能直接击溃首领。',
    ],
    霜锋狼: ['回旋冰刃', '霜刺尾击', '蚀骨霜风', '等目标冰异常超过 5 层再上场，利用额外暴击打回旋冰刃。'],
    烈行龟: [
      '烬火猛冲',
      '爆裂焰迹',
      '蒸汽火炉',
      '全队施加火异常都能攒热压，最多 20 层。先叠层，主力上场前用爆裂焰迹消耗。',
    ],
    獠焰甲: [
      '灼火悍冲',
      '灼浪喷涌',
      '燎原焰甲',
      '先用灼火悍冲攒转速。追加层数不刷新持续时间，快到期就用灼浪喷涌。',
    ],
    贝瑟斯: [
      '电荷涌泉',
      '动感音浪',
      '超负荷',
      '能量低于 20 时放技能可回能。把电荷涌泉留在队友高耗能技能之前。',
    ],
    狼斗士: [
      '火焰飞踢',
      '烬燃爆轰',
      '炽焰',
      '对属性克制的目标有额外伤害。烬燃爆轰蓄满会耗尽剩余能量，补能后优先蓄力。',
    ],
    岩球郎: [
      '粘土球',
      '岩岩冲撞',
      '岩石赋能',
      '单独用粘土球直接挂瓦解。搭配摩托郎时，先用岩岩冲撞造石堆，再让泥球漂移撞碎。',
    ],
    蛮斗蟹: ['蛮斗', '索财刀法', '夺金激励', '交替施放不同技能，贴近捡起掉落的金币才能提高击破效率。'],
    魔陶偶: [
      '裂陶锋芒',
      '泥拳快打',
      '灵活拼装',
      '牵制模式先用裂陶锋芒，再用泥拳快打切炮击模式。切换后的 10 秒内集中输出。',
    ],
    水涟涟: [
      '潮息共鸣',
      '漩水露滴',
      '水露潮潮',
      '目标至少有 10 层元素异常时，让水系队友攻击。额外效果取决于其中的水异常层数。',
    ],
    飞流翼: ['瀑落成潭', '腾流冲击', '涡轮增压', '先造水滩。技能或终结技后穿插强化普攻，最多储存 2 层。'],
    留声螺: [
      '回响之音',
      '浪流牵引',
      '潮曲留响',
      '水系队友暴击攒音符，最多 6 枚。技能命中会消耗 2 枚，主力缺能量时开汐海留声。',
    ],
    星骑士: [
      '流水猛击',
      '流水斩',
      '逐浪之心',
      '入水或吸水后水强化持续 20 秒。让流水猛击覆盖水滩，再靠水用流水斩，三段全中可追击。',
    ],
    雷光貂: [
      '雷光十字',
      '充能冲击',
      '电力续航',
      '技能累计暴击 6 次进入超载，期间技能更省能量，但不能积攒终结技能量。',
    ],
    吊灯水母: [
      '电能冲击',
      '电能激荡',
      '弧光瞬爆',
      '队友获得技能增益后额外获得 20 秒电强化。需要治疗时按住电能冲击，让电系队友留在范围内。',
    ],
    疾雷耶: ['雷电场', '雷霆刻印', '空雷契约', '先挂雷电场，攻击命中叠到 30 层后，用技能或终结技触发强化。'],
    莲冠龙: [
      '活力花丛',
      '绿叶旋风',
      '自然之力',
      '在主力脚下放活力花丛再退场。莲冠龙在后台时，队友每放 3 次技能可生成草地。',
    ],
    枯木鳄: [
      '枯木逢春',
      '鳄口之噬',
      '枯木腐朽',
      '要用技能或终结技打出伤害才能降低草抗。命中后立即换草系主力，减抗持续 10 秒。',
    ],
    彩虹鸢尾: ['鸢影', '疾旋花雨', '聚芳', '先用鸢影召出分身，再用疾旋花雨或普攻末段触发分身光束。'],
    巫帽草: [
      '亢奋魔音',
      '黑洞领域',
      '恶作剧',
      '每 18 秒可用下一次技能命中施加诅咒。诅咒持续 10 秒，让暗系队友普攻回能。',
    ],
    盔卫士: [
      '破防猛击',
      '立体防御',
      '防破共鸣',
      '利用击破加成优先用破防猛击削条。敌人准备重击时用立体防御。',
    ],
    香氛鸟: [
      '暗香铭印',
      '花霰凋零',
      '危险香气',
      '造成伤害可降暗抗 20 秒。挂上暗香后换暗系队友打普攻，技能吃不到暗香的普攻加成。',
    ],
    淬刃螳螂: [
      '暗影突袭',
      '镰影轮舞',
      '狂热战意',
      '突袭贴近后穿插普攻。击败敌人才有 20 秒增伤，最多 2 层，单打首领时别预先算入。',
    ],
    银盔龙: ['疾风冲撞', '疾风反击', '反击大师', '受击后 10 秒内击破更快。抓住反击机会接疾风冲撞。'],
    咕惑枭: [
      '迷波回源',
      '风弹疗法',
      '掠风拾息',
      '先瞄准打中迷波回源。风系暴击可以回能，两次触发至少间隔 0.5 秒。',
    ],
    侦探蝠: [
      '弱点探测',
      '战术踢击',
      '正义审判',
      '探测时把弱点保持在中心约 0.8 秒。技能挂上减益后，全队获得 20 秒风强化。',
    ],
    迷瞳翼: [
      '羽刃追芒',
      '迷瞳棱光',
      '折光羽阵',
      '普攻命中每 3 秒最多掉一根羽毛。趁 15 秒内场上有三根羽毛时用迷瞳棱光。',
    ],
    日耀狮: [
      '沐浴圣光',
      '圣光轰击',
      '太阳之力',
      '用沐浴圣光准备，普攻 4 次触发金日之环，再用强化的圣光轰击。',
    ],
    沐羽鸟: ['泡影汇聚', '泡泡来喽', '泡沫', '每隔 12 秒，下一次技能可以造水滩。留给需要吸水的队友。'],
    漂漂獭: [
      '冲浪',
      '浪涌',
      '魅力四射',
      '与漂漂獭异性的队友获得 16%–28% 水元素强化。冲浪造 4 处水滩，浪涌治疗会吸走附近水滩，主力出手前尽量保留。',
    ],
    胖胖獭: [
      '击水之盾',
      '水炮轰炸',
      '出风头',
      '登场时队里要有与自己异性的羞羞獭家族成员。变粉后击破效率提高 30%，持续 15 秒，冷却 20 秒。开盾后用水炮轰炸造水滩。',
    ],
    卷齿鲨: [
      '破浪鲨袭',
      '卷齿撕咬',
      '破浪之势',
      '移动累计 40 米能提升水强化。先移动接近目标，再用卷齿撕咬。',
    ],
    长号鸥: [
      '圆舞曲',
      '龙卷风',
      '乐团成员',
      '切换给下一只口哨鸥家族成员才有额外回能，队里没有同族时别算这项。',
    ],
    星魔师: ['幻影戏法', '飞星', '魔法大师', '技能后 5 秒内接普攻，避免两招连用错过普攻强化。'],
    簇晶脊龙: ['地震波', '地刺', '土地亲和', '遁地时放技能有额外 20% 击破，优先在遁地期间用地刺。'],
    摩托郎: ['泥球漂移', '泥球切割', '过载引擎', '移动中放技能给引擎蓄能，蓄满后再放要强化的那一招。'],
    幻焰灵: ['诡计火圈', '火焰弹', '灼热火焰', '先放诡计火圈挂 4 层火异常，火焰弹补 3 层。'],
    小火人: [
      '情绪激励',
      '美食投喂',
      '靠谱火伴',
      '能量大于 40 时全队火系增益更高。用情绪激励前看能量，避免连续耗空。',
    ],
    熔岩暴龙: [
      '熔岩冲拳',
      '熔岩岩突',
      '活性化',
      '累计消耗 50 点能量后，贴近目标持续施加火异常，持续 10 秒。',
    ],
    蓬蓬羊: ['云盾', '羊云爆散', '云雾缭绕', '在后台每 5 秒或通过普攻叠层，攒到 4 层后再放技能。'],
    电刺螳螂: ['强化电刃', '电刃乱舞', '电力积蓄', '先强化电刃再用电刃乱舞，技能暴击可以回复 4 点能量。'],
  }
  function kitFor(p, f, move) {
    const plan = loadouts[p.name]
    const [first, second, trait, tip] = plan || []
    const glowing = p.name === '莹冰龙' && f.form === '虹光'
    const active = [...new Set([first, move, glowing ? '流光弹' : second, ...f.moves])]
      .filter((s) => s !== f.ult && f.moves.includes(s))
      .slice(0, 2)
    return {
      active,
      ult: f.ult,
      trait,
      tip: glowing ? '水环境中更省能量。流光弹命中后全队增伤 15%，持续 20 秒，打中再换主力。' : tip,
    }
  }
  function skillAdvice(p, f, move) {
    const { active, ult, trait, tip } = kitFor(p, f, move)
    return `<div class="ax-kit"><div><span>${trait ? '推荐技能' : '通用试配'}</span><b>${active.join(' ＋ ')}</b></div>${ult ? `<div><span>终结技</span><b>${ult}</b></div>` : ''}
    ${trait ? `<p><a href="https://aniimotools.dev/zh-cn/creatures/${p.key}/" target="_blank" rel="noopener">${trait} ↗</a> ${tip}</p>` : ''}</div>`
  }
  function otterCheck(otter, other) {
    if (!otter || !other) return '待选择'
    return otter !== other ? '异性条件满足' : '同性，未满足'
  }
  function otterPanel() {
    return `<section class="ax-otters"><h3>双獭 · 异性条件核对</h3>
    <p>先确认个体带有下列特性。星骑士和胖胖獭可以同性，两者都和漂漂獭异性即可同时满足。</p>
    <div>${['漂漂獭', '星骑士', '胖胖獭'].map((name) => `<label>${name}<select><option value="">未知</option><option value="m">雄 ♂</option><option value="f">雌 ♀</option></select></label>`).join('')}</div>
    <output aria-live="polite"></output></section>`
  }
  let otterChoices = []
  function bindOtters(panel) {
    const selects = Array.from(panel.querySelectorAll('select'))
    selects.forEach((el, i) => (el.value = otterChoices[i] || ''))
    panel.onchange = () => {
      otterChoices = selects.map((el) => el.value)
      const [otter, knight, breaker] = otterChoices
      panel.querySelector('output').innerHTML =
        `<span>魅力四射 → 星骑士 · ${otterCheck(otter, knight)}</span><span>出风头 → 胖胖獭 · ${otterCheck(otter, breaker)}</span>`
    }
    panel.onchange()
  }

  const seasonTeams = [
    [
      '霜痕护盾队',
      '冰',
      '冰海翼站场 · 群怪与长战',
      '甜妮妮开甜鱼浪潮，浪海象开盾，虹光莹冰龙用流光弹命中后切冰海翼。寒流冰袭持续挂霜痕，目标满 10 层再用急冻霜爆。',
      '浪海象的极光之壁是终结技，未就绪时先打普通循环。没有稳定护盾就换猛兽之牙。缺虹光莹冰龙时用基础形态治疗，放弃流光弹增伤。',
      [
        ['甜妮妮', '甜鱼浪潮', '蕴灵之羽'],
        ['浪海象', '极光之壁', '盈潮海戒'],
        ['莹冰龙', '流光弹', '神奇暖绒', '虹光'],
        ['冰海翼', '寒流冰袭', '御浪之盾', '虹光'],
      ],
      '极光之壁提供 20 秒团队盾，流光弹命中后的全队增伤也持续 20 秒。御浪之盾要有盾才触发。寒流冰袭每 2 秒发射 3 枚冰锥，仅靠冰锥且全部命中时，第 4 波才够引爆一次。',
      [
        ['抖音 · 冰海翼配装建议（12.13）', 'https://www.douyin.com/video/7718673711720664329'],
        ['B 站 · 肆念伍六（12.12）', 'https://www.bilibili.com/video/BV1sLyFzME2i/'],
      ],
      ['10200360', '11300160', '10200570', '10200560'],
    ],
    [
      '冰海翼击破队',
      '冰',
      '头目 · 带治疗的四人队',
      '甜妮妮先开甜鱼浪潮，晶壳蟹的冰砾飞舞贴着目标放。莹冰龙按需治疗，击破窗口留给冰海翼叠霜痕、引爆。',
      '冰砾飞舞会向前移动，尽量对准停下的目标。改用浪海象替换晶壳蟹能换来团队盾，但会失去专职击破位。',
      [
        ['甜妮妮', '甜鱼浪潮', '蕴灵之羽'],
        ['晶壳蟹', '冰砾飞舞', '巨兽之角'],
        ['莹冰龙', '治愈之水', '神奇暖绒'],
        ['冰海翼', '急冻霜爆', '猛兽之牙', '虹光'],
      ],
      '甜鱼浪潮可继承，持续 40 秒。晶壳蟹负责击破和累积冰异常。冰异常和霜痕分别计数，只有霜痕能让急冻霜爆消耗 10 层追加伤害。',
      [
        ['阵容出处 · ZakkuVerse 配队记录', 'https://aniimoguide.com/aniidex/frostwingel-prismana'],
        ['B 站 · 天黑别太浪（12.11）', 'https://www.bilibili.com/video/BV1ouCszsErX/'],
      ],
      ['10301291', '10200121', '10200560'],
      '社区阵容',
    ],
    [
      '魔海蝶压血队',
      '冰',
      '击破与续战 · 需控血',
      '甜妮妮铺冰增益，美梦蝶补能，魔海蝶开魔化后用魔爪乱舞。临近危险血线时主动解除魔化拿盾，再由霜锋狼打输出。',
      '怕暴毙就让莹冰龙替换美梦蝶，先保证生存。魔影裁决的低血量击溃对头目和首领无效。',
      [
        ['甜妮妮', '布丁风暴', '蕴灵之羽'],
        ['美梦蝶', '蝶梦光波', '盈潮海戒', '虹光'],
        ['魔海蝶', '魔化海蝶', '巨兽之角', '虹光'],
        ['霜锋狼', '回旋冰刃', '猛兽之牙', '虹光'],
      ],
      '魔化期间有冰强化，血量高于一半时放技能会扣当前生命的 10%，有盾先扣盾。主动结束可换取 25 秒护盾。布丁风暴是终结技，冷却期间用甜鱼浪潮起手。',
      [['抖音 · 魔海蝶冰队（12.13）', 'https://www.douyin.com/video/7718685291176230056']],
      ['10200332', '10200350', '10301300'],
    ],
    [
      '烈行蓄力队',
      '火',
      '头目破防 · 满蓄力爆发',
      '烈行龟先攒热压再用爆裂焰迹。獠焰甲有转速时用灼浪喷涌压击破条，贝瑟斯补能，狼斗士留足能量蓄满烬燃爆轰。',
      '獠焰甲没攒到转速时，不计额外击破。没有新火系成员，可以用熔岩暴龙接熔岩冲拳，保留最后补能、蓄力的顺序。',
      [
        ['烈行龟', '爆裂焰迹', '盈潮海戒'],
        ['獠焰甲', '灼浪喷涌', '巨兽之角'],
        ['贝瑟斯', '电荷涌泉', '蕴灵之羽'],
        ['狼斗士', '烬燃爆轰', '猛兽之牙', '虹光'],
      ],
      '热压换来的全队火伤加成持续 20 秒。每消耗 1 层转速，灼浪喷涌额外造成 15% 击破伤害。满蓄力消耗剩余能量，所以把电荷涌泉放在主力前。',
      [
        ['B 站 · 吵闹的赤酱（S2 火狼）', 'https://www.bilibili.com/video/BV161CfzZE7x/'],
        ['B 站 · 卡安Hero（火队爆发）', 'https://www.bilibili.com/video/BV1ZBCXzuEmB/'],
      ],
      ['10500631', '10500681', '10400470', '10500102'],
    ],
    [
      '魔陶偶炮击队',
      '土',
      '固定目标 · 击破后开炮',
      '岩球郎挂瓦解，贝瑟斯回能，蛮斗蟹近身用蛮斗。接近击破时切魔陶偶，在牵制模式先用裂陶锋芒，再用泥拳快打进炮击模式。',
      '对手频繁位移时等它停下再开炮。缺蛮斗蟹时用簇晶脊龙的地刺补击破。',
      [
        ['岩球郎', '粘土球', '蕴灵之羽'],
        ['贝瑟斯', '电荷涌泉', '盈潮海戒'],
        ['蛮斗蟹', '蛮斗', '巨兽之角'],
        ['魔陶偶', '泥拳快打', '猛兽之牙'],
      ],
      '牵制模式的裂陶锋芒降低 15% 土抗，泥拳快打使其对击破目标额外造成 15% 伤害，均持续 15 秒。不要先切炮击模式，否则技能效果会变。',
      [],
      ['10800801', '10800820', '10800480'],
    ],
    [
      '留声水刃队',
      '水',
      '有水地形 · 范围输出',
      '水涟涟开潮息共鸣，飞流翼用瀑落成潭准备击破。留声螺开汐海留声，星骑士在领域内打流水斩。',
      '汐海留声未就绪时，先用浪流牵引聚怪。无水场地避免依赖吸水强化，改用卷齿鲨的卷齿撕咬追击移动目标。',
      [
        ['水涟涟', '潮息共鸣', '盈潮海戒'],
        ['飞流翼', '瀑落成潭', '巨兽之角'],
        ['留声螺', '汐海留声', '蕴灵之羽'],
        ['星骑士', '流水斩', '猛兽之牙', '虹光'],
      ],
      '汐海留声能立即回复 24–36 点能量，音乐殿堂额外加速回能 10 秒。它不等于水地形，流水斩强化仍需确认附近有水。',
      [],
      ['10301380', '10301350', '10301411', '10301330'],
    ],
    [
      '双獭流水队',
      '水',
      '异性搭配 · 造水与击破',
      '漂漂獭要与星骑士异性才能给它加水强化。胖胖獭也要与漂漂獭异性，才能在登场时提高击破效率。',
      '需要救急就用浪涌回血，之后再造水。缺水滩时，星骑士可把流水猛击换成流水滚动，结束翻滚后再接流水斩。',
      [
        ['留声螺', '汐海留声', '蕴灵之羽'],
        ['漂漂獭', '冲浪', '盈潮海戒'],
        ['胖胖獭', '水炮轰炸', '巨兽之角'],
        ['星骑士', '流水斩', '猛兽之牙', '虹光'],
      ],
      '留声螺补能后，漂漂獭用冲浪铺水。胖胖獭登场后趁 15 秒加成削条，用水炮轰炸补水。击破后立刻换星骑士，在水滩附近打满流水斩。',
      [
        ['漂漂獭 · 魅力四射', 'https://aniimotools.dev/zh-cn/creatures/piopiota/'],
        ['胖胖獭 · 出风头', 'https://aniimotools.dev/zh-cn/creatures/panpanta/'],
      ],
      ['10301380', '10301330'],
    ],
    [
      '雷场追击队',
      '电',
      '移动目标 · 持续输出',
      '贝瑟斯补能，雷光貂突进积累击破。吊灯水母按需用电能冲击维持血量，疾雷耶对目标布雷电场，再开雷霆刻印连续攻击。',
      '目标即将离场时不要开新一轮刻印。缺虹光吊灯水母可用基础形态保留电能冲击。',
      [
        ['贝瑟斯', '电荷涌泉', '蕴灵之羽'],
        ['雷光貂', '充能冲击', '巨兽之角', '虹光'],
        ['吊灯水母', '电能冲击', '盈潮海戒', '虹光'],
        ['疾雷耶', '雷电场', '猛兽之牙', '虹光'],
      ],
      '雷电场跟随目标，适合追击。电能冲击需要持续按住才能让范围内的电系队友持续回血。不要让治疗占完整个击破窗口。',
      [['阵容出处 · Zolrain 电系阵容', 'https://aniimoguide.com/best-teams']],
      ['10400360', '10400350', '10400110'],
      '社区阵容',
    ],
    [
      '花阵分身队',
      '草',
      '草系回能 · 持续输出',
      '莲冠龙在输出位置放活力花丛，枯木鳄辅助，彩虹鸢尾用鸢影召唤分身。能量断档时再切美梦蝶。',
      '首领走出花阵时，优先调整站位。若需要破防，把美梦蝶换成盔卫士，靠莲冠龙单独补能。',
      [
        ['莲冠龙', '活力花丛', '蕴灵之羽'],
        ['枯木鳄', '枯木逢春', '猛兽之牙'],
        ['彩虹鸢尾', '鸢影', '虹之花羽', '虹光'],
        ['美梦蝶', '蝶梦光波', '盈潮海戒', '虹光'],
      ],
      '花阵持续 12 秒，范围内草系队友每秒回能 2.4–3.6，完整覆盖约 28.8–43.2 点。分身持续 30 秒，补能窗口比它短，先安排需要耗能的动作。',
      [],
      ['10600301', '10600640'],
    ],
    [
      '暗香普攻队',
      '暗',
      '持续普攻 · 节省能量',
      '巫帽草补能，盔卫士先压低击破条。香氛鸟挂暗香后切淬刃螳螂，用暗属性普攻穿插镰影轮舞。',
      '如果以技能为主，换猛兽之牙。需要稳住血线时，用莹冰龙替换巫帽草。',
      [
        ['巫帽草', '亢奋魔音', '蕴灵之羽'],
        ['盔卫士', '破防猛击', '巨兽之角'],
        ['香氛鸟', '暗香铭印', '盈潮海戒'],
        ['淬刃螳螂', '镰影轮舞', '裂变刺针'],
      ],
      '暗香持续 20 秒，给暗属性普通攻击提供 50% 额外伤害。裂变刺针也作用于普攻，不能把这两项加成都算进技能伤害。',
      [],
      ['11201190'],
    ],
    [
      '折射风队',
      '风',
      '需要瞄准 · 弱点爆发',
      '银盔龙先削击破条，再切咕惑枭对准目标补能。侦探蝠用弱点探测标记目标，迷瞳翼准备好三根折射羽毛后释放迷瞳棱光。',
      '缺羽毛时先铺羽毛。移动频繁的目标难以保持瞄准，可以把侦探蝠换成莹冰龙保续航。',
      [
        ['银盔龙', '疾风冲撞', '巨兽之角'],
        ['咕惑枭', '迷波回源', '蕴灵之羽'],
        ['侦探蝠', '弱点探测', '盈潮海戒'],
        ['迷瞳翼', '迷瞳棱光', '猛兽之牙'],
      ],
      '迷波回源命中后提高全队回能。侦探蝠要把弱点保持在中心约 0.8 秒。迷瞳棱光在场上有三根自身羽毛时才能利用折射联动。',
      [],
      ['10900650', '10900480', '10900690'],
    ],
    [
      '圣光续航队',
      '光',
      '推图 · 命中增伤',
      '美梦蝶补能后交给盔卫士击破，虹光莹冰龙先用流光弹命中，再切日耀狮用圣光轰击。',
      '能量不足可用沐浴圣光回能。莹冰龙换为基础形态时用治愈之水，仅保留治疗。',
      [
        ['美梦蝶', '蝶梦光波', '蕴灵之羽', '虹光'],
        ['盔卫士', '破防猛击', '巨兽之角'],
        ['莹冰龙', '流光弹', '神奇暖绒', '虹光'],
        ['日耀狮', '圣光轰击', '猛兽之牙'],
      ],
      '流光弹命中提供全队 15% 增伤，持续 20 秒。沐浴圣光给日耀狮回 20 点能量，金日之环强化后可多回 5 点。',
      [],
      ['11300160', '11300140'],
    ],
  ]
  const legacy = [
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
      '沐羽鸟回能，漂漂獭冲浪铺水，急需回血再用浪涌。胖胖獭打出击破后让星骑士连续进攻。',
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
  ]
  const teams = [
    ...seasonTeams,
    ...legacy.map(([title, element, tip, swap, steps]) => [
      title,
      element,
      '早期方案',
      tip,
      swap,
      steps,
      '未按 S2 逐项复核。',
      [],
      [],
      '旧版参考',
    ]),
  ].map(([title, element, scene, tip, swap, steps, note, links, refs, kind = '机制推演']) => ({
    scene,
    old: kind === '旧版参考',
    note,
    links,
    refs,
    kind,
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
    dex: ['伊莫图谱', 'paw-print', '搜伊莫、技能、特性或形态'],
    teams: ['配队攻略', 'users-round', '搜玩法、头目、队员、技能或博主'],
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
        ...matches(f)
          .filter((t) => !t.old)
          .flatMap((t) => t.steps.filter((s) => s.f === f).map((s) => s.item)),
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
    button(
      'team/' + teams.indexOf(t),
      tag(t.element) + t.title + tag(t.kind) + ic('chevron-right', 14),
      'ax-link',
    )
  const { modes } = BATTLE
  const evidence = {
    攻略原队: '资料列出了这套阵容，操作与技能提示结合图谱整理。',
    跨场景参考: '四名成员有出处，本站按场景选择，未核实该场景的通关记录。',
    候选组合: '原攻略列出多名候选，本站从中选出一组，其他人选见下方。',
    本站补全: '资料只确认部分成员，其余由本站补齐。',
  }
  function battleMember([name, job, skills = [], item, form]) {
    const pet = pets.find((p) => p.name === name)
    const f =
      pet.forms.find((f) => !f.homeOnly && f.form === (form || '基础')) ||
      (!form && pet.forms.find((f) => !f.homeOnly && f.form === '虹光'))
    return { pet, f, job, skills, item }
  }
  const battles = BATTLE.guides.map(({ squad, reserve = [], ...guide }, index) => ({
    ...guide,
    index,
    squad: squad.map(battleMember),
    reserve: reserve.map(battleMember),
  }))
  const members = (g) => [...g.squad, ...g.reserve]
  const guideLinks = (keep) => {
    const results = battles.filter((g) => members(g).some(keep))
    return results.length
      ? `<h3>玩法配队</h3><div class="ax-tags">${results
          .map((g) =>
            button(
              'battle/' + g.index,
              tag(g.mode) + g.title + ic('chevron-right', 14),
              'ax-link ax-guide-link',
            ),
          )
          .join('')}</div>`
      : ''
  }
  const links = (refs) =>
    `<div class="ax-refs">${refs
      .map(([name, url]) => `<a target="_blank" rel="noopener" href="${url}">${name} ↗</a>`)
      .join('')}</div>`
  const battleMode = () =>
    `<div class="ax-modes" role="radiogroup" aria-label="玩法">${[
      '全部玩法',
      ...Object.keys(modes),
      '通用资料',
    ]
      .map(
        (name, i) =>
          `<label><input name="mode" type="radio" value="${i ? name : ''}" ${i ? '' : 'checked'}><span>${name}</span></label>`,
      )
      .join('')}</div>`
  function linkedMember({ pet, f, job, skills, item }, i) {
    const title = i ? '支援 ' + i : '主战'
    const note = i ? BATTLE.support[pet.name][1] : '终结技 · ' + f.ult
    return `<section class="ax-lineup">
      <div><b>${title}</b>${petLink(pet, f)}${itemLink(item)}</div>
      <div class="ax-moves">${i ? job : '主战技能'}<strong>${skills.join(' ＋ ')}</strong></div>
      <small>${note}</small></section>`
  }
  function battleCard(g) {
    const portraits = g.squad
      .map(
        ({ pet, f, job, item }) =>
          `<span><span style="--tint:${colors[f.elements[0]]}">${image(pet)}${item ? image(itemByName(item)) : ''}</span>${pet.name}<small>${job}</small></span>`,
      )
      .join('')
    return button(
      'battle/' + g.index,
      `<strong>${tag(g.mode)}${g.title}${ic('chevron-right')}</strong>
      <span class="ax-scene"><b class="ax-proof${g.kind === '本站补全' ? ' ax-suggested' : ''}">${g.kind}</b> ${g.scene}<small>资料 ${g.date}</small></span>
      <span class="ax-squad">${portraits}</span>
      ${g.reserve.length ? '<span class="ax-bench">第五位 · ' + g.reserve[0].pet.name + ' / ' + g.reserve[0].job + '</span>' : ''}
      <span>${g.tip}</span>`,
      'ax-card ax-battle',
    )
  }
  function battleDetail(index) {
    const g = battles[index],
      mode = modes[g.mode]
    const member = ({ pet, f, job, skills, item }) =>
      `<div class="ax-step">${petLink(pet, f)}<div>${job}${skills.length ? '<small>' + skills.join(' · ') + '</small>' : ''}</div>${item ? itemLink(item) : ''}</div>`
    modal(
      g.title,
      `<div class="ax-detail ax-guide">
      <div class="ax-scene">${tag(g.mode)}${g.scene} · ${g.kind} · 2026.${g.date}</div>
      <p>${g.tip}</p><p class="hint">${g.basis || mode.rule}</p>
      <h3>${mode.linked ? '主战与三只支援 · 技能和携带物' : '阵容分工与关键技能'}</h3>
      ${g.squad.map(mode.linked ? linkedMember : member).join('')}
      ${g.reserve.length ? '<h3>第五位 · 按波次替换</h3>' + g.reserve.map(member).join('') : ''}
      <h3>实战顺序</h3><ol>${g.plan.map((step) => '<li>' + step + '</li>').join('')}</ol>
      <h3>调整与限制</h3><p>${g.adjust}</p>
      ${mode.linked ? '<p class="hint">' + mode.rule + '</p>' : ''}
      ${mode.note && !g.pvp ? '<p class="ax-notice">' + mode.note + '</p>' : ''}
      <h3>攻略与规则</h3><p class="hint">${mode.linked ? '支援只使用核心技能。图谱内的通用技能和携带物建议另列。' : evidence[g.kind]} 未注明形态时优先关联基础形态。本站未在游戏内实测。</p>${links([...new Set([...g.refs, ...mode.refs, ...(mode.linked ? BATTLE.linkedRefs : [])])])}
      ${g.videos ? '<h3>博主视频</h3><p class="hint">仅核对公开标题与简介，配装和补位请对照原视频。</p>' + links(g.videos) : ''}
      </div>`,
    )
  }
  function memberAdvice({ pet, f, move, item }, i) {
    return `<article><div class="ax-step"><b>${i + 1}</b><div>${petLink(pet, f)}<small>${f.role} · ${f.form}</small></div>${itemLink(item || picks(f)[0])}</div>${skillAdvice(pet, f, move)}</article>`
  }
  function profile(id) {
    const p = pets.find((p) => p.forms.some((f) => f.id === +id)),
      f = p.forms.find((f) => f.id === +id)
    const family = pets.filter((o) => o.family === p.family && o !== p)
    const related = matches(f).filter((t) => !t.old)
    const stats = ['生命', '攻击', '击破', '物防', '魔防', '回能']
    const forms = p.forms
      .map((v) => button('pet/' + v.id, v.form + (v.homeOnly ? ' · 家园' : ''), v === f ? 'active' : ''))
      .join('')
    modal(
      image(p) + p.name,
      `<div class="ax-detail">
 <div class="ax-tabs">${forms}</div>${p.preview ? `<p class="hint">${p.preview}</p>` : ''}
 ${
   f.homeOnly
     ? '<p>目前只收录了这个形态的家园能力。战斗数据、技能与配队待核实。</p>'
     : `
 <div class="ax-tags">${tags(f)}</div>
 <div class="ax-stats">${f.stats.map((v, i) => `<span>${stats[i]}<b>${v}</b></span>`).join('')}</div>
 <h3>技能选择</h3>${skillAdvice(p, f)}<h3>战斗技能</h3><div class="ax-tags">${f.moves.map(tag).join('')}</div>
 <h3>携带物建议</h3>${picks(f)
   .map((name) => `<div class="ax-option">${itemLink(name)}<span>${effects[name][1]}</span></div>`)
   .join('')}
 ${guideLinks((s) => s.f === f)}
 ${
   related.length
     ? `<h3>通用资料 · 出场顺序</h3><div class="ax-tags">${related.map(teamLink).join('')}</div>`
     : '<p class="hint">暂无该形态的通用配队记录。</p>'
 }`
 }
 <h3>家园能力</h3><div class="ax-tags">${skillList(f)}</div>
 ${family.length ? `<h3>同族伊莫</h3><div class="ax-tags">${family.map((o) => petLink(o)).join('')}</div>` : ''}
 <p class="hint">同种伊莫共用一张立绘。技能为资料库收录的候选招式，实际可装配技能以游戏内形态为准。</p></div>`,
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
    const related = teams.filter((t) => !t.old && t.steps.some((s) => s.item === name))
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
 <p>仅计算基础加成。史诗、传说在 +10 解锁进阶效果，传说在 +15 再解锁一项。<a target="_blank" rel="noopener" href="${g.season ? 'https://aniimotools.dev/systems/held-items/' : 'https://aniimowiki.dev/zh/held-items/' + g.key + '/'}">查看进阶效果与获取限制 ↗</a></p>
 ${
   members.length
     ? `<h3>推荐携带</h3><div class="ax-tags">${members.map((f) => petLink(owner.get(f), f)).join('')}</div>
 <h3>通用资料</h3><div class="ax-tags">${related.map(teamLink).join('')}</div>`
     : ''
 }
 ${guideLinks((s) => s.item === name)}
 ${g.builds.length ? `<details><summary>图鉴配装参考 · ${g.builds.length} 种伊莫</summary><div class="ax-tags">${g.builds.map((key) => petLink(pets.find((p) => p.key === key))).join('')}</div></details>` : ''}
 </div>`,
    )
    $('#ax-quality').onchange = () => updateUpgrade(g)
    $('#ax-level').oninput = () => updateUpgrade(g)
    updateUpgrade(g)
  }
  const skillNames = {
    10200360: '极光之壁',
    11300160: '流光弹',
    10200570: '寒流冰袭',
    10200560: '急冻霜爆',
    10301291: '甜鱼浪潮',
    10200121: '冰砾飞舞',
    10200332: '魔化海蝶',
    10200350: '魔影裁决',
    10301300: '布丁风暴',
    10500631: '爆裂焰迹',
    10500681: '灼浪喷涌',
    10400470: '电荷涌泉',
    10500102: '烬燃爆轰',
    10800801: '裂陶锋芒',
    10800820: '泥拳快打',
    10800480: '粘土球',
    10301380: '汐海留声',
    10301350: '浪流牵引',
    10301411: '潮息共鸣',
    10301330: '流水斩',
    10400360: '雷电场',
    10400350: '雷霆刻印',
    10400110: '电能冲击',
    10600301: '活力花丛',
    10600640: '鸢影',
    11201190: '暗香铭印',
    10900650: '迷波回源',
    10900480: '弱点探测',
    10900690: '迷瞳棱光',
    11300140: '沐浴圣光',
  }
  function teamDetail(index) {
    const t = teams[index]
    modal(
      tag(t.element) + t.title,
      `<div class="ax-detail"><div class="ax-tags">${tag(t.kind)} ${t.scene}</div><p>${t.tip}</p><h3>搭配依据</h3><p>${t.note}</p>${t.steps.some((s) => s.pet.name === '漂漂獭') && t.steps.some((s) => s.pet.name === '胖胖獭') ? otterPanel() : ''}<h3>出场顺序与携带物</h3><p class="hint">按当前形态推荐两招，终结技另列。先核对自己伊莫的特性，再按提示安排出场。</p>${t.steps.map(memberAdvice).join('')}<h3>实战调整</h3><p>${t.swap}</p>${t.old ? '' : `<h3>资料与视频</h3><p class="ax-refs">${t.links.map(([title, url]) => `<a target="_blank" rel="noopener" href="${url}">${title} ↗</a>`).join('')}${t.refs.map((id) => `<a target="_blank" rel="noopener" href="https://aniimo.th.gl/zh-CN/db/skills/skill_${id}">${skillNames[id]} ↗</a>`).join('')}</p><p class="hint">${t.kind === '社区阵容' ? '阵容成员参考社区记录。' : '四人组合依据技能推演。'}技能顺序和配装为本站推演，未在游戏内实测。短视频仅核对公开标题与说明，供延伸参考。</p>`}</div>`,
    )
    const panel = $('.ax-otters')
    if (panel) bindOtters(panel)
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
    ;({ pet: profile, team: teamDetail, battle: battleDetail, gear: itemDetail })[kind](key)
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
 ${tab === 'teams' ? battleMode() : ''}
 <label class="ax-search">${ic('search')}<input type="search" name="keyword" aria-label="${tabs[tab][2]}" placeholder="${tabs[tab][2]}"></label>
 ${tab === 'gear' ? select('attr', '全部属性', [...new Set(gear.map((g) => g.attr))]) : select('element', tab === 'teams' ? '主攻属性' : '全部属性', Object.keys(colors))}
 ${tab === 'dex' ? select('role', '全部定位', Object.keys(defaults)) + select('home', '家园能力', [...new Set(all.flatMap((f) => Object.keys(f.home)))]) + '<label class="ax-prism"><input type="checkbox" name="prism">只看虹光</label>' : ''}
 ${tab === 'teams' ? select('kind', '全部依据', Object.keys(evidence)) : ''}
 ${button('clear', '重置', 'ax-reset')}</form>
 ${tab === 'teams' ? '<div id="ax-mode-info" class="ax-notice"></div>' : ''}
 <div class="ax-meta"><strong aria-live="polite" id="ax-count"></strong><span>${['点选伊莫查看形态、配队与家园能力', '空格可组合搜索 · 如「协战 迷瞳翼」', '点击查看使用技巧与相关配队'][Object.keys(tabs).indexOf(tab)]}</span></div>
 <div id="ax-grid" class="ax-${tab}"></div>
 <p class="ax-sources">资料参考 <a href="https://aniimotools.dev/zh-cn/planner/damage/">S2 数据</a> · <a href="https://aniimotools.dev/systems/held-items/">S2 携带物</a> · <a href="https://aniimo.th.gl/zh-CN/db/skills">技能库</a> · <a href="https://aniimowiki.dev/zh/aniimo/">伊莫图鉴</a> · <a href="https://aniimowiki.dev/zh/held-items/">携带物数据</a> · <a href="https://aniimowiki.dev/zh/best-teams/">配队资料</a> · <a href="https://www.enjoygm.com/zh-TW/blog/aniimo/aniimo-elemental-team-comps">元素阵容</a> · <a href="https://gl.ali213.net/html/2026-9/1810881.html">开荒阵容</a><br>玩家整理的战斗搭配建议，技能数值及触发条件以游戏内为准。不同形态共用立绘。</p>`
    const form = $('#ax-filter')
    form.onsubmit = (e) => e.preventDefault()
    form.oninput = list
    list()
  }
  function list() {
    let { keyword, element, role, home, prism, attr, kind, mode } = Object.fromEntries(
      new FormData($('#ax-filter')),
    )
    if (tab === 'teams') {
      const archive = mode === '通用资料'
      if (archive !== $('#ax-filter').classList.contains('ax-archive')) {
        $('#ax-filter').classList.toggle('ax-archive', archive)
        $('#ax-filter [name=kind]').outerHTML = select(
          'kind',
          '全部依据',
          archive ? ['社区阵容', '机制推演', '旧版参考'] : Object.keys(evidence),
        )
        kind = ''
      }
    }
    const q = keyword
      .trim()
      .toLowerCase()
      .replaceAll('全系', '全息')
      .replaceAll('小队摸蛋', '摸蛋模式')
      .replaceAll('抢蛋大作战', '抢蛋模式')
      .replaceAll('大世界', '野外挑战')
      .replaceAll('虹尾鸢', '彩虹鸢尾')
      .replaceAll('蟹匆匆', '蟹葱葱')
      .replaceAll('连冠龙', '莲冠龙')
      .replaceAll('魔陶傀', '魔陶偶')
    const terms = tab === 'teams' ? q.split(/\s+/) : [q]
    const includes = (...fields) => {
      const value = fields.join(' ').toLowerCase()
      return terms.every((term) => value.includes(term))
    }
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
            includes(
              p.name,
              p.key,
              f.form,
              f.form + p.name,
              f.moves,
              f.role,
              f.elements,
              ...(!f.homeOnly && loadouts[p.name] ? loadouts[p.name].slice(2) : []),
            ),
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
    } else if (tab === 'teams' && mode !== '通用资料') {
      const info = modes[mode]
      $('#ax-mode-info').innerHTML = info
        ? info.rule + (info.video ? links([info.video]) : '')
        : '按玩法选队，日期为攻略或关卡时间。「攻略原队」有完整名单，「本站补全」的支援包含本站建议。往期方案请核对当前区服和关卡。'
      battles.forEach((g) => {
        if (
          (mode && g.mode !== mode) ||
          (kind && g.kind !== kind) ||
          (element && !g.squad[0].f.elements.includes(element))
        )
          return
        if (
          includes(
            g.mode,
            g.pvp ? '' : modes[g.mode].note,
            g.title,
            g.kind,
            g.basis,
            g.scene,
            modes[g.mode].linked ? '主战 支援 核心技能 ' + g.squad[0].f.ult : '',
            g.tip,
            ...g.plan,
            g.adjust,
            ...members(g).flatMap(({ pet, f, job, skills, item }, i) => [
              modes[g.mode].linked ? (i ? '支援' : '主战') + pet.name : '',
              pet.name,
              f.form + pet.name,
              job,
              ...skills,
              item,
            ]),
            ...[...g.refs, ...(g.videos || [])].map(([name]) => name),
          )
        )
          cards.push(battleCard(g))
      })
      count = cards.length + ' 条玩法攻略'
    } else if (tab === 'teams') {
      $('#ax-mode-info').textContent =
        '通用资料按出场顺序排列，含社区阵容、技能推演和旧版记录。未按具体玩法核实。'
      teams.forEach((t, i) => {
        if (
          (kind && t.kind !== kind) ||
          (element && t.element !== element) ||
          !includes(
            t.title,
            t.element,
            t.note,
            t.tip,
            t.scene,
            t.kind,
            ...t.steps.flatMap(({ pet, f, move, item }) => {
              const k = kitFor(pet, f, move)
              return [pet.name, f.form + pet.name, item, ...k.active, k.ult, k.trait, k.tip]
            }),
          )
        )
          return
        cards.push(
          button(
            'team/' + i,
            `<strong>${tag(t.element)} ${t.title}${ic('chevron-right')}</strong><span class="ax-scene">${tag(t.kind)} ${t.scene}</span><span class="ax-squad">${t.steps.map((s) => `<span><span style="--tint:${colors[s.f.elements[0]]}">${image(s.pet)}${image(itemByName(s.item))}</span>${s.pet.name}<small>${s.f.form} · ${s.f.role}</small></span>`).join('')}</span><span>${t.tip}</span>`,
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
  return { render, teams, battles, effects, picks, upgradeInfo, skillNames, kitFor, otterCheck }
})()
