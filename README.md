# 伊莫家园攻略

离线优先的中文 Web 工具，默认房车 21 级、加工虹光优先、种植优先普通。双击 `index.html` 即可使用。也可在项目目录执行 `python3 -m http.server 5178 --bind 127.0.0.1`，访问 [家园模拟器](http://127.0.0.1:5178/#sim)。规划器可离线使用。模拟草稿只保存在当前浏览器和访问地址下，玩家社区需要联网并接入 Firebase。

[在线使用](https://zq940222.github.io/aniimo-homeland/) · [家园模拟器](https://zq940222.github.io/aniimo-homeland/#sim) · [伊莫图谱](https://zq940222.github.io/aniimo-homeland/#dex) · [配队攻略](https://zq940222.github.io/aniimo-homeland/#dex/teams) · [携带物](https://zq940222.github.io/aniimo-homeland/#dex/gear) · [部署记录](https://github.com/zq940222/aniimo-homeland/actions/workflows/pages.yml)

![家园模拟器](preview.png)

## 使用

- **生产规划** 切换家园等级和虹光／普通方案。点击作物、产物或伊莫查看数量、配方、模组、岗位和销售明细。
- **生产与住宅** 8 级起对比不同分工的家园币、每日可收祈愿星和升级备料时间。生产人数已含发电、加热、制冷、光照和搬运，点击「查看分工」核对岗位。「住宅设置」可填写住宅专用和共用的加成伊莫数量，调整实际入住总数、基础日产、本级收集瓶容量和每天收取次数。住宅区需要在游戏内手动派驻。
- **住宅最高收益** 默认按虹光闪耀住满计算，每只每天 270 星，种植所用虹光另计。页面分别列出本档和当前这组预设的最高日产。收集瓶容量不足时，还会给出当前可收上限和收齐所需次数。已保存的阵容会保留，可在「住宅设置」切回「虹光闪耀住满」。
- **按实际入住计算** 选择「自定义阵容」，在「住宅专用的加成伊莫」中填入 12 只虹光闪耀，点「只住这批虹光闪耀」将入住总数设为 12。名额足够时，按默认基础日产计算为 12 × 270 = 3,240 星，实收还受瓶容量和收取次数限制。若总数留空，剩余名额会按其他可用加成伊莫和普通伊莫补满。
- **家园模拟器** 从当前方案开始，先选作物，再点击单块或铺满整个种植区。可以切换浇水、调整推荐设备台数、减少在岗人员，或用满足能力与家族要求的伊莫替换整组。对比 1、8、24 小时净收益和原料缺口。「恢复推荐」仅清除当前等级、阵容、分工档位的模拟草稿。
- **家园模拟器 → 生产设备** 按设备分组，支持搜索设备和产物。点击设备名查看各家园等级可放置的台数和设备等级上限。默认按设备等级列出新增配方，选择具体等级可看累计配方，「本级常驻」按当前家园的设备和模组上限排除限时配方。包含 21 种设备的 235 条常驻配方和 27 条活动配方，列出单批原料、产量、副产物和解锁条件。
- **单批工时** 在产行按实际供电效率或当班伊莫能力和模拟性格设置估算。详情对比 100% 和 120% 供电、各档伊莫能力及匹配性格后的时间，按饱食和环境满足计算。工时不含等料、休息和搬运。查阅配方和切换对比条件不改变排产，仍可用加减按钮调整推荐产线的台数。
- **稀有虹光平替** 加工虹光优先的方案里，专职升温、冷却和光照优先使用达标的基础形态。发电按当前用电量优先用普通伊莫，保留达到原有效率所需的最少虹光，避开其他岗位已使用的虹光。各档最多安排 1 只虹光疾雷耶。其他生产岗位仍可能需要多只同种虹光，手动换人时可按实际持有量调整。
- **发电机换人** 点击「生产与住宅」中的发电伊莫查看平替，进入模拟器可逐台更换，预览全家园电力效率。21 级均衡档用电 2,490 W，达到 120% 需 2,988 W。虹光疾雷耶和虹光电刺螳螂各发 1,500 W，其中任一只都可换成虹光雷光貂或虹光吊灯水母。换入 1 只电 Lv.3 的基础形态后，效率约为 111.88%。旧模拟草稿会将原发电组拆分到各台，默认人选沿用新推荐，手动改过的人选和在岗数量保留。
- **虹光备选** 在「工作伊莫」「生产设备」或「查看分工」中点击「查看各设备的虹光备选」，按能力等级查看水井、矿场、升温炉、噼啪发电机、冷却装置和日光灯的人选。发电岗位列出单台发电量。点头像看图谱，模拟器里的「更换」可替换当前整组。单设备名单不考虑兼岗，实际换人会同时检查本组全部能力和家族条件。活动限定形态需已持有，预告形态不参与排班。
- **工作伊莫** 每一行是一组岗位。同名不同组的数量需要相加。一个岗位可能分时负责多种产物。点击伊莫可查看各设施需要的性格字母。例如 21 级虹光均衡方案，摩托郎在矿场优先选 P，香氛鸟在采蜜鸟屋优先选 I，钱兜兜在星落吊床优先选 F。
- **玩耍岗位** 按配方限定家族。[汐语沙堡](https://aniimotools.dev/systems/homeland/stations/tidewhisper-sandcastle/)的两种珍珠都用贝壳星家族，优先星骑士（J）。甜妮妮适合甜筒。珍珠按温暖 +1 满速估算，需自行安排温区，常温约八成效率。[花舞风车](https://aniimotools.dev/systems/homeland/stations/floral-windmill/)的两种鳞粉都用荧粉蝶家族，优先美梦蝶（N），无光照时停产。
- **性格试算** 在「家园模拟器 → 工作伊莫」选择「按推荐或实际性格」。默认按各组推荐字母计算，也能指定每组的四字母性格。兼岗出现相斥字母时优先保证预计工时较长的岗位，切换设备数量会更新推荐。匹配可让对应设施的工作速度提高 20%，实际净收入还受原料和下游产能影响。种植、环境、发电和电力设备不计性格加成。
- **升级清单** 按游戏界面调整所需数量与已有库存，自动计算缺口。备齐时间取家园币与各项材料的「缺口 ÷ 每小时净增」最大值。清单和分工卡按预设计算，模拟器侧栏按当前草稿计算。未计升级施工时间、任务和宜居值，修改库存不自动重排产线。21、22 级微晶矿板在两个社区来源的数字不同，默认使用 Aniimo Camp 列出的 460、1,320，页面同时展示另一组记录。

## 种植兼岗

默认开启「普通种植预设」，只决定初始排班。先固定非种植岗位，再由 HiGHS 按技能等级和可用工时安排普通形态专职种植。优先节省名额，同等人数优先多项能力。已经承担其他工作的虹光伊莫仍可用剩余工时帮忙。关闭开关可查看原排班，两套模拟草稿分开保存。

21 级虹光均衡档安排 36 块快速龙舌兰（全部炎热 +2）、3 块优质土豆和 1 块玫瑰。莲冠龙 2 只、蟹葱葱和珊瑚龙各 1 只专职种植，扭蛋章鱼兼岗。普通种植预设下住宅名额从 18 增至 20。默认按虹光闪耀住满，均衡档每天可收 5,400 星。同组预设中，住宅优先档的 28 个名额每天最多可收 7,560 星。每天净收入约 1,550.25 万家园币、致密木构件 47.65 个、微晶矿板 47.65 块。默认空库存时，约 27.7 天备齐 22 级费用和材料。

工作伊莫和模拟器按配方列出土系开垦、草系播种、水系浇水，以及草系采集或暗系收割。每只每小时共 60 分钟，按预设中非种植岗位占用的时间先作预留。由种植组按自身全部相关能力分担各道工序，搬运维持独立预算。工时按能力等级、作物轮次、每道工序 0.5 分钟的走动估值及开启自动浇水时的两次浇水计算。缺岗的作物单独停产，其余按能共同完成的最大比例估算。

在「家园模拟器 → 种植区」换种、清空、铺满地块或调整浇水后，系统按当前作物重算专职种植组合。草系负责播种和采集，暗系负责收割。只种龙舌兰时无需暗系收割，优质土豆则需要。推荐名单按实际分配的工序列出等级。当前排班另列每组每小时的工时。点击「应用到模拟器」才会改变草稿，可以撤销换班。

- **保祈愿星** 先尽量让所有作物按计划运转，工时不足时求最大共同完成比例。保持加工、发电、温区和兼岗人员不变，在剩余名额内混搭普通和虹光，优先让住宅每天可收的祈愿星最多，同收益优先少用虹光。
- **省工时** 在相同完成比例下，先少占名额，再缩短合计作业时间。两套组合相同时只显示一套。收益按当前模拟产线试算，不自动换作物或配方。
- **自定义阵容** 将住宅专用伊莫与可在种植和住宅之间调配的虹光分开填。共用数量含专职种植中的虹光，不重复填加工或兼岗。推荐优先派单加成虹光种地，住宅先安排双加成。共用两项留空时假设可获得任意虹光，不计未填的住宅加成。任一项有值时，合计数为专职种植虹光上限，空项按零计。填零可限制为普通组合。未限制各品种的拥有量。

## 伊莫图谱与配队

- **图谱** 收录 137 种伊莫的 293 个战斗形态。可按名称、技能、属性、定位、家园能力及虹光筛选。不同形态共用该种的立绘，点开切换形态查看数值。另有 6 条仅家园能力的虹光记录，包含胖胖獭、花舞兰、飘飘花、巫帽草、烈行龟和小火人。
- **配队攻略** 按摸蛋、抢蛋、全息训练、全息协战和野外挑战筛选，共 23 条。用空格同时搜玩法、成员、技能或博主，例如「全系训练 巫帽草」。首位展示核心伊莫，详情另列实战顺序、替补、装备条件与资料链接。通用资料保留原有 23 套配队，不再为缺少记录的伊莫自动凑队。
- **资料范围** 2026-12-16 对照[国服 S2 公告](https://www.taptap.cn/moment/879366983802423518?group_id=931803)、[全息协战规则](https://www.taptap.cn/moment/851244944717776303?group_id=931803)、[AniimoData 训练记录](https://aniimodata.com/guides/holo-three-trials/)与 [GameWith 协战候选](https://gamewith.ai/aniimo/zh-hant/articles/holo-battle-interlink-guide)。攻略原队按来源名单整理，跨场景参考沿用其他场景的四只，候选组合由本站从推荐池选取，「本站补全」按已知核心补足队员及配装。B 站和抖音视频仅核对公开标题和简介。旧版 PvP 和往期关卡有单独标记，未在游戏内实测。
- **联结配队** 摸蛋 6 条、抢蛋 4 条、全息协战 4 条。每队列出主战两招与终结技、三个支援各自的[核心技能](https://aniimo.kr/zh-cn/tier-list/egg-heist)和四件携带物，可搜「支援贝瑟斯 电荷涌泉」。资料包括[玩家混沌摸蛋队](https://www.taptap.cn/moment/876792596591021401)、[迷瞳翼回能队](https://aniimodata.com/guides/egg-heist-hypnyto/)与[国服 S2 狼斗士视频](https://www.douyin.com/video/7718662376135855414)。列表日期对应原始资料，详情分别标注名单来源和本站调整。携带物与地宫内装备是两类物品。
- **双獭流水队** 可选择三只伊莫的性别，分别核对[漂漂獭的魅力四射](https://aniimotools.dev/zh-cn/creatures/piopiota/)能否强化星骑士和[胖胖獭的出风头](https://aniimotools.dev/zh-cn/creatures/panpanta/)能否由漂漂獭触发。请先确认个体的实际特性。
- **携带物** 31 种携带物可按名称、效果和伊莫检索。查看获取途径时请在游戏内确认首领奖励条件和商店库存。选择品质、拖动等级可查看基础加成和累计经验，试算不包含进阶效果。
- 2026-12-15 参考[官方 S2 与补丁公告](https://steamcommunity.com/app/4126040/allnews/?l=schinese)、[AniimoTools 物种和形态](https://aniimotools.dev/zh-cn/planner/damage/)、[携带物](https://aniimotools.dev/systems/held-items/)、[技能库](https://aniimo.th.gl/zh-CN/db/skills)和[社区阵容](https://aniimoguide.com/best-teams)。S2 新增图标与数据来自 AniimoTools。阵容内附技能和视频链接，短视频只依据公开标题及说明作为延伸阅读。按形态限制筛选技能。无专门攻略的伊莫按资料中的默认技能和可用列表试配，实际解锁情况以游戏为准。鸣海螺与号胜象为 12 月 18 日活动预览。
- 早期战斗与配装数据、立绘和物品图标来自 [Aniimo Wiki 图鉴](https://aniimowiki.dev/zh/aniimo/)和[携带物目录](https://aniimowiki.dev/zh/held-items/)，游戏素材权利归原权利人。搭配参考 [Wiki 阵容](https://aniimowiki.dev/zh/best-teams/)、[元素配队](https://www.enjoygm.com/zh-TW/blog/aniimo/aniimo-elemental-team-comps)及[开荒攻略](https://gl.ali213.net/html/2026-9/1810881.html)。社区数据可能与当前游戏版本有差异。
- 已提交静态数据，网站运行不依赖外部图鉴服务。如需重新生成，用 `python3 tools/build-atlas.py 资料目录` 读取本地的 `dex.html`、`held-items.html`、`held/<道具英文标识>.html`、`art/*.webp` 和 Aniimax E-mode 的 `aniimo_homeland.csv`。另需将 AniimoTools 伤害计算器的本地物种清单保存到 `s2/calc.json`、技能分片保存到 `s2/s0.json` 至 `s2/s7.json`，配装分片保存到 `s2/build-kit0.json` 至 `s2/build-kit7.json`，相关图标保存到 `s2/art/`。运行 `node tools/check-atlas.cjs` 核对形态、技能、家园能力、阵容、素材与强化上限。

## 数据与边界

- 生产预设采用 2026-12-16 快照。1 级提供新手指引和设备预览。2–22 级每级有普通、虹光两种阵容，8–22 级另有住宅分工选择，共 108 套预设。21 级有 6 档，首次使用默认均衡。产线与岗位顺序已改变，模拟草稿使用新存储键，旧草稿保留在本机，住宅与升级库存设置沿用。23–25 级沿用 22 级产线作为过渡，按[房车等级表](https://aniimoguide.com/homeland/rv-levels)将名额提高到 48、49、50 ，未重新优化新增配方和岗位。
- 各档在满足日常自留后，先优化下次升级所需的家园币与材料备齐时间，再优化净收入。舞力能量机从 2 级起、谜立方制造机从 3 级起采用已解锁的最高档[成长道具与立方配方](https://www.aniimopocket.com/zh-cn/items/recipes/)。6 级起启用采蜜鸟屋、木工台与烟囱锻烧炉。自留目标为每天各 24 个成长道具、立方和香晶，这是规划假设。林地和矿场按实际批次副产木块和矿砂，逐级加工至下一次升级需要的成品。升级建材和自留物品不计销售。
- 基于 [Shinumino 的规划器](https://github.com/Shinumino/aniimo-homeland-planner) 3846247 数据，按照 [S2 公告](https://steamcommunity.com/app/4126040/announcements/?l=schinese) 和 [Aniimax E-mode](https://github.com/wunyee/aniimax-emode) 修正五项售价和龙舌兰糖浆配方。常驻产线假设当级设施、地块和模组已升满，伊莫按正常效率工作，不预留或扣除口粮，卖出有售价的剩余产物，扣除种子费。没有计算限时活动、订单和建造费用。普通模式按 3 级能力上限估算，虹光按最优能力与性格匹配估算。模型差额包含阵容、配方和性格变化。
- 设备目录于 2026-12-16 整理。优先沿用规划器的解锁表、工作量和供电计时，补入 [Aniimax 设备表](https://github.com/wunyee/aniimax-emode/blob/main/web/facility-config.js)和 [S2 配方](https://github.com/wunyee/aniimax-emode/tree/main/data)。两份资料不同处，汐语沙堡 4 级按家园 19 级解锁，木工台和烟囱锻烧炉按家园 22 级开放第 5 级与第 5 台。高等级未给出新台数的沿用上一档。23–25 级可按本级上限增减原有产线，预设功耗和排班仍沿用 22 级。
- 模拟按推荐配置的稳定时均产量折算，按依赖顺序消耗原料并限制下游产量。同原料优先供给自留产线，其余分给靠前且能开工的产线，不自动重排配方。改变台数按原有单台平均产量缩放，换岗按工种速度和人数比例折算。发电量由发电岗位的人数和能力决定，用电按运行台数计算，电力效率为供电除以用电，最高 120%。设备停产后需在工作伊莫页手动减员才能空出名额。假设运输缺额可补充，地块网格不模拟寻路、实时生长过程和物理覆盖范围。结果供规划参考。
- 住宅名额按房车容量扣除所有工作伊莫和额外搬运计算。各档是多次求解后去重的候选配置，其中 25 次求解达到时间限制，采用可行解，未证明全局最优。按[住宅指南](https://gamewith.ai/aniimo/zh-hant/articles/home-building-guide)估算每只每天普通 120 星、单加成 180 星、双加成 270 星，入住总数留空时假定派满。每天可收量取理论日产和「瓶容量 × 每天收取次数」的较小值，默认每天一次。模拟按空瓶开始、等间隔清瓶、结束时收取余量计算。[收集瓶容量](https://www.aniimoverse.com/guides/homeland-priorities)为社区估值，23–25 级暂用 22 级参考容量，可自行校准。住宅区祈愿星与星落吊床的星星单独统计。
- [中文译名](https://aniimowiki.dev/zh/homeland/)与[升级资料](https://aniimocamp.com/zh-hans/camp/#season-upgrades)来自社区。图标取自 [Beskor](https://aniimo.gg/database/) 的公开物品与伊莫图鉴，版权归游戏原权利人所有。项目为非官方玩家工具，未获得游戏素材再发布授权。横幅为原创 AI 插画。UI 线框图标来自 Lucide。组件许可在 `licenses/`。

## 玩家攻略和账号

接入 Firebase 后，玩家可使用邮箱和密码注册、验证邮箱、登录、退出、重设密码。浏览和转发公开攻略不要求登录。发布、点赞、收藏和评论需要验证邮箱。公开内容包含昵称和账号标识，邮箱仅交给 Firebase Authentication。其他用户可以看到点赞记录，收藏只对本人可读。关闭标签页后登录会话结束。删除攻略会清掉标题和正文，保留删除时间防止复用原链接，关联评论和点赞会停止展示，数据库内的子集合不会自动清除。

### 生产环境

1. 在 [Firebase 控制台](https://console.firebase.google.com/) 建立 Spark 方案的独立项目，添加一个 Web 应用。启用 Authentication 中的邮箱和密码方式，配置授权域名 `zq940222.github.io`，检查邮件模板。不要启用短信登录或结算。
2. 创建默认 Cloud Firestore 数据库，采用生产模式。用已登录的 Firebase CLI 执行 `firebase deploy --only firestore:rules --project 项目ID`。规则更新后需重新部署规则。仅在该攻略站的专用项目中部署。
3. 在 GitHub 仓库的 Actions Variables 中设置 `FIREBASE_WEB_CONFIG`，填入 Web 应用配置 JSON，包含 `projectId`、`apiKey`、`authDomain`、`appId`。这些字段会出现在网页中。切勿放入服务账号、私钥、密码或访问令牌。重新运行 Pages 工作流。
4. 验证公开网站上的邮箱注册、邮件链接、找回密码和双账号互动。请关注[认证发信上限](https://firebase.google.com/docs/auth/limits)和 [Firestore 免费额度](https://firebase.google.com/docs/firestore/quotas)。SDK 随站点发布，登录与同步仍依赖 Firebase 接口可用。

未设置变量时，构建会保留原有规划器并隐藏社区入口。无配置的本地文件也不会连接生产环境。

### 本机模拟

在项目根目录用 Firebase CLI 和 Java 21 或更高版本运行 `firebase emulators:start --only auth,firestore --project demo-aniimo`。另开终端执行下列命令。

```sh
node tools/check-community.cjs
node tools/prepare-site.cjs --emulators
python3 -m http.server 5179 --bind 127.0.0.1 --directory _preview
```

访问 [本地玩家攻略](http://127.0.0.1:5179/#community)。仅使用虚构邮箱和测试密码，验证或重置链接见模拟器终端。测试数据库与生产隔离，重启默认不保留数据。构建工具会校验 Firebase SDK 的 SHA-256，也可以通过 `FIREBASE_SDK_DIR` 指定已缓存的官方 SDK 目录。

## 自动部署

推送到 GitHub 的 `main` 分支后，[Deploy homepage](https://github.com/zq940222/aniimo-homeland/actions/workflows/pages.yml) 会检查 JavaScript 语法，并运行 `node tools/check.cjs` 和 `node tools/check-atlas.cjs`。检查通过后，两站独立发布。检查失败时，两站都保留上次成功部署的版本。仅推送到 Gitee 不会触发此工作流。

- [GitHub Pages](https://zq940222.github.io/aniimo-homeland/) 沿用可选的 `FIREBASE_WEB_CONFIG`。[查看部署版本](https://zq940222.github.io/aniimo-homeland/version.txt)
- [Cloudflare Pages](https://aniimo.qzai.org/) 发布静态版，不启用登录和社区。Wrangler 将 `_site` 上传到 `aniimo-homeland` 项目的生产分支 `main`。[查看部署版本](https://aniimo.qzai.org/version.txt)

两个版本文件记录对应的 Git 提交 SHA。若某一站发布失败，可在 Actions 里重跑失败的任务，或从 `main` 手动运行工作流。Cloudflare 的账户 ID 放在 GitHub 环境 `cloudflare-pages` 的变量 `CLOUDFLARE_ACCOUNT_ID` 中，令牌放在该环境的密钥 `CLOUDFLARE_API_TOKEN` 中。仅允许 `main` 分支使用该环境，令牌只需当前账户的 Cloudflare Pages 编辑权限。

## 维护

- 设备目录可独立重建。在 Node.js 24 下运行 `node tools/build-machines.cjs <外部工作目录> <Aniimax E-mode 仓库目录>` 生成 `machine-data.js`。前者需要下文的规划器目录和 `names.json`，后者需要 `web/facility-config.js` 和 `data/*.csv`。
- 运行 `node tools/check.cjs` 核对 25 级设备上限、262 条配方、单批工时、108 套预设、收益、名额、供电、性格冲突、星星产出、配方、替换和缺料行为。网页仅依赖根目录的 HTML、CSS、JS 和 assets 文件。
- 家园币使用 [物品 1010](https://aniimotools.dev/assets/items/ui_item_1010.webp)，虹光角标参考 [AniimoTools 遭遇图标](https://aniimotools.dev/zh-cn/encounter/)。
- `tools/solve.cjs` 与 `tools/build.cjs` 用于重新生成静态数据。备好外部工作目录，内含上游 `aniimo-homeland-planner-main/`（含其 vendor）、英中词典 `names.json`，以及已获准使用的 `ui_item_<ID>.webp`、`UI_PetHead_<ID>.webp` 图标。基础形态头像可使用五位物种号。构建脚本亦支持上游同名 PNG 回退。缺少头像时沿用本站图谱立绘。基础谜立方与成长之花使用本站 SVG 示意图。
- 将 `tools/solve.cjs` 和 `tools/season.cjs` 复制到上游目录，进入该目录后运行 `node solve.cjs --all`。单独重算可指定档位，如 `node solve.cjs 21p 21p_21`。后缀的数字是求解时预留的工时预算，最终住宅名额按实际排班人数重新计算。返回本项目根目录，确认已生成 `atlas-data.js`，执行 `node tools/build.cjs <外部工作目录>`，再跑检查。生产预设直接读取静态数据。模拟器的实时推荐按需加载本地附带的 [HiGHS](assets/solver/HIGHS-JS-LICENSE) 1.15.3，在浏览器内计算。在线页面使用 Web Worker，直接打开本地文件时在主线程计算。
