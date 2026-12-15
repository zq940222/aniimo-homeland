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
  const fit = (p, f) => {
    const slots = { 回能: '贝瑟斯', 击破: '盔卫士', 输出: '淬刃螳螂', 治疗: '莹冰龙' }
    if (f.role === '辅助') {
      delete slots.回能
      slots.辅助 = p.name
    }
    const order = ['回能', '辅助', '击破', '输出', '治疗'].filter((role) => slots[role])
    return order.map((role) => {
      const sameElement = teams
        .filter((t) => !t.old)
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
 <h3>战斗技能</h3><div class="ax-tags">${f.moves.map(tag).join('')}</div>
 <h3>携带物建议</h3>${picks(f)
   .map((name) => `<div class="ax-option">${itemLink(name)}<span>${effects[name][1]}</span></div>`)
   .join('')}
 ${
   p.preview
     ? ''
     : related.length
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
      `<div class="ax-detail"><div class="ax-tags">${tag(t.kind)} ${t.scene}</div><p>${t.tip}</p><h3>搭配依据</h3><p>${t.note}</p><h3>出场顺序与携带物</h3>${t.steps.map(({ pet, f, move, item }, i) => `<div class="ax-step"><b>${i + 1}</b><div>${petLink(pet, f)}<small>${f.role} · ${move}</small></div>${itemLink(item)}</div>`).join('')}<h3>实战调整</h3><p>${t.swap}</p>${t.old ? '' : `<h3>资料与视频</h3><p class="ax-refs">${t.links.map(([title, url]) => `<a target="_blank" rel="noopener" href="${url}">${title} ↗</a>`).join('')}${t.refs.map((id) => `<a target="_blank" rel="noopener" href="https://aniimo.th.gl/zh-CN/db/skills/skill_${id}">${skillNames[id]} ↗</a>`).join('')}</p><p class="hint">${t.kind === '社区阵容' ? '阵容成员参考社区记录。' : '四人组合依据技能推演。'}技能顺序和配装为本站推演，未在游戏内实测。短视频仅核对公开标题与说明，供延伸参考。</p>`}</div>`,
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
    $('#content').innerHTML =
      `${tab === 'teams' ? '<div class="ax-version"><b>S2 鸣海拾音 · PvE</b><span>2026.12.15 核对 · <a href="https://steamcommunity.com/app/4126040/allnews/?l=schinese" target="_blank" rel="noopener">补丁 v1.2.4168523 ↗</a></span></div>' : ''}<form id="ax-filter">
 <label class="ax-search">${ic('search')}<input type="search" name="keyword" aria-label="${tabs[tab][2]}" placeholder="${tabs[tab][2]}"></label>
 ${tab === 'gear' ? select('attr', '全部属性', [...new Set(gear.map((g) => g.attr))]) : select('element', tab === 'teams' ? '主攻属性' : '全部属性', Object.keys(colors))}
 ${tab === 'dex' ? select('role', '全部定位', Object.keys(defaults)) + select('home', '家园能力', [...new Set(all.flatMap((f) => Object.keys(f.home)))]) + '<label class="ax-prism"><input type="checkbox" name="prism">只看虹光</label>' : ''}
 ${tab === 'teams' ? select('kind', 'S2 全部阵容', ['社区阵容', '机制推演', '旧版参考']) : ''}
 ${button('clear', '重置', 'ax-reset')}</form>
 <div class="ax-meta"><strong aria-live="polite" id="ax-count"></strong><span>${['点选伊莫查看形态、配队与家园能力', '按出场顺序排列 · 点击查看技能与换装', '点击查看使用技巧与相关配队'][Object.keys(tabs).indexOf(tab)]}</span></div>
 <div id="ax-grid" class="ax-${tab}"></div>
 <p class="ax-sources">资料参考 <a href="https://aniimotools.dev/zh-cn/planner/damage/">S2 数据</a> · <a href="https://aniimotools.dev/systems/held-items/">S2 携带物</a> · <a href="https://aniimo.th.gl/zh-CN/db/skills">技能库</a> · <a href="https://aniimowiki.dev/zh/aniimo/">伊莫图鉴</a> · <a href="https://aniimowiki.dev/zh/held-items/">携带物数据</a> · <a href="https://aniimowiki.dev/zh/best-teams/">配队资料</a> · <a href="https://www.enjoygm.com/zh-TW/blog/aniimo/aniimo-elemental-team-comps">元素阵容</a> · <a href="https://gl.ali213.net/html/2026-9/1810881.html">开荒阵容</a><br>玩家整理的 PvE 搭配建议，技能数值及触发条件以游戏内为准。不同形态共用立绘。</p>`
    const form = $('#ax-filter')
    form.onsubmit = (e) => e.preventDefault()
    form.oninput = list
    list()
  }
  function list() {
    const { keyword, element, role, home, prism, attr, kind } = Object.fromEntries(
      new FormData($('#ax-filter')),
    )
    const q = keyword
      .trim()
      .toLowerCase()
      .replaceAll('虹尾鸢', '彩虹鸢尾')
      .replaceAll('蟹匆匆', '蟹葱葱')
      .replaceAll('连冠龙', '莲冠龙')
      .replaceAll('魔陶傀', '魔陶偶')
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
          (kind ? t.kind !== kind : t.old) ||
          (element && t.element !== element) ||
          !includes(
            t.title,
            t.element,
            t.note,
            t.tip,
            t.scene,
            t.kind,
            ...t.steps.map((s) => s.pet.name + s.f.form + s.move + s.item + s.f.form + s.pet.name),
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
  return { render, teams, effects, fit, picks, upgradeInfo, skillNames }
})()
