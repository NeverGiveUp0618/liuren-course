/* 六壬神课 · 每次进站必背基础测验（gate.js）
   - 52 道核心必背基础题（顺次点选 + 多选齐选 + 快问快答单选）
   - 错题加权高频重现：错得越多出现概率越高
   - 不拦路：无论答对还是答错，都可直接点击「进入网站」进入，也可当场「重练本题」或「换一题」 */
(function (root) {
  'use strict';

  var QUESTIONS = [
    /* ── 一、顺次点选（10 题） ── */
    {
      id: 'lr_tj_order', type: 'order', cols: 3,
      title: '十二天将顺序',
      tip: '按固定次序依次点选十二天将。',
      items: ['贵人', '螣蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'],
      hint: '贵蛇朱合勾青，空白常玄阴后。'
    },
    {
      id: 'lr_9zong_order', type: 'order', cols: 3,
      title: '九宗门取传先后顺序',
      tip: '起三传时，按九宗门先后判定顺序依次点选。',
      items: ['贼克', '比用', '涉害', '遥克', '昴星', '别责', '八专', '伏吟', '返吟'],
      hint: '贼克→比用→涉害→遥克→昴星→别责→八专→伏吟→返吟。'
    },
    {
      id: 'lr_8men_order', type: 'order', cols: 2,
      title: '占断八门顺序',
      tip: '按占断八门的先后次序依次点选。',
      items: ['先锋门', '直事门', '外事门', '内事门', '发端门', '移易门', '归计门', '变体门'],
      hint: '先锋→直事→外事→内事→发端→移易→归计→变体。'
    },
    {
      id: 'lr_pan_steps', type: 'order', cols: 2,
      title: '起一张完整课盘的 6 步顺序',
      tip: '按起课先后顺序依次点选。',
      items: ['月将加时排天地盘', '定贵人排十二天将', '寄宫起四课', '九宗门取三传', '标旬空遁干六亲', '配本命与行年'],
      hint: '先天地盘→天将→四课→三传，再补旬空遁干六亲与年命。'
    },
    {
      id: 'lr_cs_first6', type: 'order', cols: 3,
      title: '十二长生顺序（前六步）',
      tip: '按顺排次序依次点选前六步。',
      items: ['长生', '沐浴', '冠带', '临官', '帝旺', '衰'],
      hint: '长生→沐浴→冠带→临官→帝旺→衰。'
    },
    {
      id: 'lr_cs_last6', type: 'order', cols: 3,
      title: '十二长生顺序（后六步）',
      tip: '接在「衰」之后，依次点选后六步。',
      items: ['病', '死', '墓', '绝', '胎', '养'],
      hint: '病→死→墓→绝→胎→养。'
    },
    {
      id: 'lr_zhishen_1', type: 'order', cols: 2,
      title: '十二支神名（子至巳）',
      tip: '按「子 → 丑 → 寅 → 卯 → 辰 → 巳」依次点选对应支神名。',
      items: ['神后（子）', '大吉（丑）', '功曹（寅）', '太冲（卯）', '天罡（辰）', '太乙（巳）'],
      hint: '子神后、丑大吉、寅功曹、卯太冲、辰天罡、巳太乙。'
    },
    {
      id: 'lr_zhishen_2', type: 'order', cols: 2,
      title: '十二支神名（午至亥）',
      tip: '按「午 → 未 → 申 → 酉 → 戌 → 亥」依次点选对应支神名。',
      items: ['胜光（午）', '小吉（未）', '传送（申）', '从魁（酉）', '河魁（戌）', '登明（亥）'],
      hint: '午胜光、未小吉、申传送、酉从魁、戌河魁、亥登明。'
    },
    {
      id: 'lr_wangshuai_order', type: 'order', cols: 3,
      title: '五行旺衰五态强弱顺序',
      tip: '按气数由最强到最弱依次点选。',
      items: ['旺', '相', '休', '囚', '死'],
      hint: '当令者旺，我生者相，生我者休，克我者囚，我克者死。'
    },
    {
      id: 'lr_qichu_order', type: 'order', cols: 2,
      title: '断课七处扫描顺序',
      tip: '按从先机到归宿依次点选七处。',
      items: ['正时', '日干（干上）', '日支（支上）', '初传', '中传', '末传', '本命行年'],
      hint: '七处：正时、日干、日支、初传、中传、末传、年命。'
    },

    /* ── 二、多选齐选（14 题） ── */
    {
      id: 'lr_8sha_multi', type: 'multi', cols: 3,
      title: '六壬「八煞」是哪八项？',
      tip: '选出全部属于「八煞」的 8 项，点确认提交。',
      correct: ['刑', '冲', '破', '害', '墓', '鬼', '败', '空'],
      wrong: ['德', '合', '禄', '马'],
      hint: '八煞：刑、冲、破、害、墓、鬼、败、空。'
    },
    {
      id: 'lr_9bao_multi', type: 'multi', cols: 3,
      title: '六壬「九宝」是哪九项？',
      tip: '选出全部属于「九宝」的 9 项，点确认提交。',
      correct: ['德', '合', '奇', '仪', '禄', '马', '丁', '生旺', '贵'],
      wrong: ['刑', '破', '空'],
      hint: '九宝：德、合、奇、仪、禄、马、丁、生旺、贵。'
    },
    {
      id: 'lr_4zheng_multi', type: 'multi', cols: 2,
      title: '十干寄宫：哪四宫不寄天干？',
      tip: '地盘四正宫不寄干，选出这 4 个地支。',
      correct: ['子', '午', '卯', '酉'],
      wrong: ['寅', '辰', '巳', '未', '申', '戌'],
      hint: '子、午、卯、酉为四正宫不寄干，十干寄于其余八宫。'
    },
    {
      id: 'lr_zhougui_multi', type: 'multi', cols: 2,
      title: '哪六个占时用「昼贵」？',
      tip: '按占时分昼夜口径，选出全部用昼贵的 6 个时辰。',
      correct: ['卯时', '辰时', '巳时', '午时', '未时', '申时'],
      wrong: ['寅时', '酉时', '戌时', '亥时'],
      hint: '卯辰巳午未申用昼贵，酉戌亥子丑寅用夜贵。'
    },
    {
      id: 'lr_shun_multi', type: 'multi', cols: 2,
      title: '贵人临地盘哪六宫时「顺排」？',
      tip: '选出十二天将顺行排布的 6 个地盘宫位。',
      correct: ['亥', '子', '丑', '寅', '卯', '辰'],
      wrong: ['巳', '午', '未', '申'],
      hint: '贵人临地盘亥子丑寅卯辰顺布，临巳午未申酉戌逆布。'
    },
    {
      id: 'lr_ni_multi', type: 'multi', cols: 2,
      title: '贵人临地盘哪六宫时「逆排」？',
      tip: '选出十二天将逆行排布的 6 个地盘宫位。',
      correct: ['巳', '午', '未', '申', '酉', '戌'],
      wrong: ['亥', '子', '丑', '寅'],
      hint: '巳为地户、亥为天门：巳至戌六宫逆排，亥至辰六宫顺排。'
    },
    {
      id: 'lr_bazhuan_5days', type: 'multi', cols: 2,
      title: '六十甲子干支同宫（八专）是哪五日？',
      tip: '选出全部 5 个干支同宫日。',
      correct: ['甲寅日', '庚申日', '丁未日', '己未日', '癸丑日'],
      wrong: ['乙卯日', '丙午日', '辛酉日'],
      hint: '八专五日：甲寅、庚申、丁未、己未、癸丑（干寄宫与日支同位）。'
    },
    {
      id: 'lr_4meng_multi', type: 'multi', cols: 2,
      title: '地支「四孟」（四长生/四马）是哪四支？',
      tip: '选出全部 4 个孟位地支。',
      correct: ['寅', '申', '巳', '亥'],
      wrong: ['子', '午', '卯', '酉', '辰', '戌'],
      hint: '四孟：寅申巳亥（亦为四长生、四驿马）；涉害平手孟位最先。'
    },
    {
      id: 'lr_4ji_multi', type: 'multi', cols: 2,
      title: '地支「四季」（四墓库）是哪四支？',
      tip: '选出全部 4 个季位（四墓）地支。',
      correct: ['辰', '戌', '丑', '未'],
      wrong: ['寅', '申', '巳', '亥'],
      hint: '四季（四墓）：辰戌丑未。'
    },
    {
      id: 'lr_zixing_multi', type: 'multi', cols: 2,
      title: '地支「自刑」是哪四支？',
      tip: '选出全部 4 个自刑地支（伏吟取传时尤须避自刑）。',
      correct: ['辰', '午', '酉', '亥'],
      wrong: ['子', '卯', '寅', '申'],
      hint: '自刑四支：辰、午、酉、亥（见本支自刑，伏吟遇自刑须另取）。'
    },
    {
      id: 'lr_gui_forbid', type: 'multi', cols: 2,
      title: '天乙贵人「不居」哪两宫？',
      tip: '选出贵人绝不落入的两座天罗地网宫位。',
      correct: ['辰（天罗）', '戌（地网）'],
      wrong: ['丑', '未', '巳', '亥'],
      hint: '辰为天罗、戌为地网，十干昼夜贵人皆不居辰戌二宫。'
    },
    {
      id: 'lr_jijiang_multi', type: 'multi', cols: 3,
      title: '十二天将中的「六吉将」是哪六位？',
      tip: '选出常规属吉的 6 位天将。',
      correct: ['贵人', '六合', '青龙', '太常', '太阴', '天后'],
      wrong: ['螣蛇', '朱雀', '勾陈', '天空', '白虎', '玄武'],
      hint: '六吉将：贵、合、青、常、阴、后；六凶将：蛇、朱、勾、空、虎、玄。'
    },
    {
      id: 'lr_xiongjiang_multi', type: 'multi', cols: 3,
      title: '十二天将中的「六凶将」是哪六位？',
      tip: '选出常规属凶的 6 位天将。',
      correct: ['螣蛇', '朱雀', '勾陈', '天空', '白虎', '玄武'],
      wrong: ['贵人', '六合', '青龙', '太常'],
      hint: '六凶将：蛇（惊怪）、朱（口舌）、勾（争斗）、空（虚诈）、虎（血光）、玄（盗窃）。'
    },
    {
      id: 'lr_special_3chuan', type: 'multi', cols: 2,
      title: '哪五种课式的中末传「不按初上→中上」通例？',
      tip: '选出全部 5 种特殊取中末传的课式。',
      correct: ['昴星', '别责', '八专', '伏吟', '返吟'],
      wrong: ['贼克', '比用', '涉害', '遥克'],
      hint: '贼克/比用/涉害/遥克按初上→中上；昴星/别责/八专/伏吟/返吟各有专法。'
    },

    /* ── 三、算法与口诀快问快答（28 题） ── */
    {
      id: 'lr_gui_jwg', type: 'single',
      title: '甲、戊、庚日贵人落点',
      tip: '甲、戊、庚日的昼贵与夜贵分别是？',
      ans: '昼丑、夜未',
      wrong: ['昼未、夜丑', '昼子、夜申', '昼巳、夜卯'],
      hint: '甲戊庚牛羊（昼丑夜未）。'
    },
    {
      id: 'lr_gui_yj', type: 'single',
      title: '乙、己日贵人落点',
      tip: '乙、己日的昼贵与夜贵分别是？',
      ans: '昼子、夜申',
      wrong: ['昼申、夜子', '昼亥、夜酉', '昼丑、夜未'],
      hint: '乙己鼠猴乡（昼子夜申）。'
    },
    {
      id: 'lr_gui_bd', type: 'single',
      title: '丙、丁日贵人落点',
      tip: '丙、丁日的昼贵与夜贵分别是？',
      ans: '昼亥、夜酉',
      wrong: ['昼酉、夜亥', '昼巳、夜卯', '昼午、夜寅'],
      hint: '丙丁猪鸡位（昼亥夜酉）。'
    },
    {
      id: 'lr_gui_rgx', type: 'single',
      title: '壬、癸日与辛日贵人落点',
      tip: '壬、癸日与辛日的昼夜贵人分别是？',
      ans: '壬癸昼巳夜卯，辛日昼午夜寅',
      wrong: ['壬癸昼卯夜巳，辛日昼寅夜午', '壬癸昼亥夜酉，辛日昼子夜申', '壬癸昼巳夜酉，辛日昼午夜未'],
      hint: '壬癸蛇兔藏（昼巳夜卯），六辛逢马虎（昼午夜寅）。'
    },
    {
      id: 'lr_jigong_yin', type: 'single',
      title: '四个阴干（乙丁辛癸）寄宫',
      tip: '乙、丁、辛、癸分别寄在地盘哪四宫？',
      ans: '乙辰、丁未、辛戌、癸丑',
      wrong: ['乙卯、丁午、辛酉、癸子', '乙寅、丁巳、辛申、癸亥', '乙未、丁戌、辛丑、癸辰'],
      hint: '阴干避四正、寄四隅：乙辰、丁未、辛戌、癸丑。'
    },
    {
      id: 'lr_jigong_yang', type: 'single',
      title: '五个阳干（甲丙戊庚壬）寄宫',
      tip: '甲、丙、戊、庚、壬分别寄在地盘哪几宫？',
      ans: '甲寅、丙戊巳、庚申、壬亥',
      wrong: ['甲卯、丙戊午、庚酉、壬子', '甲寅、丙巳、戊辰、庚申、壬亥', '甲辰、丙戊未、庚戌、壬丑'],
      hint: '阳干寄禄位，戊随丙寄巳、己随丁寄未：甲寅、丙戊巳、庚申、壬亥。'
    },
    {
      id: 'lr_yj_spring', type: 'single',
      title: '春季三个中气对应的月将',
      tip: '雨水后、春分后、谷雨后依次对应哪三个月将？',
      ans: '亥（登明）、戌（河魁）、酉（从魁）',
      wrong: ['寅（功曹）、卯（太冲）、辰（天罡）', '子（神后）、亥（登明）、戌（河魁）', '戌（河魁）、酉（从魁）、申（传送）'],
      hint: '月将过中气换且与月建六合：雨水亥、春分戌、谷雨酉。'
    },
    {
      id: 'lr_yj_summer', type: 'single',
      title: '夏季三个中气对应的月将',
      tip: '小满后、夏至后、大暑后依次对应哪三个月将？',
      ans: '申（传送）、未（小吉）、午（胜光）',
      wrong: ['巳（太乙）、午（胜光）、未（小吉）', '酉（从魁）、申（传送）、未（小吉）', '未（小吉）、午（胜光）、巳（太乙）'],
      hint: '四月小满申、五月夏至未、六月大暑午。'
    },
    {
      id: 'lr_yj_autumn', type: 'single',
      title: '秋季三个中气对应的月将',
      tip: '处暑后、秋分后、霜降后依次对应哪三个月将？',
      ans: '巳（太乙）、辰（天罡）、卯（太冲）',
      wrong: ['申（传送）、酉（从魁）、戌（河魁）', '午（胜光）、巳（太乙）、辰（天罡）', '辰（天罡）、卯（太冲）、寅（功曹）'],
      hint: '七月处暑巳、八月秋分辰、九月霜降卯。'
    },
    {
      id: 'lr_yj_winter', type: 'single',
      title: '冬季三个中气对应的月将',
      tip: '小雪后、冬至后、大寒后依次对应哪三个月将？',
      ans: '寅（功曹）、丑（大吉）、子（神后）',
      wrong: ['亥（登明）、子（神后）、丑（大吉）', '卯（太冲）、寅（功曹）、丑（大吉）', '丑（大吉）、子（神后）、亥（登明）'],
      hint: '十月小雪寅、十一月冬至丑、十二月大寒子。'
    },
    {
      id: 'lr_zeike_pri', type: 'single',
      title: '贼克发用优先级与取神口径',
      tip: '四课中既有「上克下」又有「下贼上」时，按《通解》口径如何发用？',
      ans: '优先取下贼上，且发用一律取上神',
      wrong: ['优先取上克下，且发用一律取上神', '优先取下贼上，且发用一律取下神', '上下克平权，直接按比用法筛阳阴'],
      hint: '有下贼上先取下贼上（重审优先于元首），《通解》统一取上神。'
    },
    {
      id: 'lr_biyong_rule', type: 'single',
      title: '比用法的筛选核心',
      tip: '有两处及以上同类贼或克时，比用法「比」的是什么？',
      ans: '候选上神与日干的阴阳相同（阳日取阳支、阴日取阴支）',
      wrong: ['候选上神与日支的五行相生', '候选上神与占时的阴阳相同', '候选上神与地盘宫位的五行比和'],
      hint: '比用＝俱比于日干阴阳：阳日取阳神，阴日取阴神。'
    },
    {
      id: 'lr_shehai_rule', type: 'single',
      title: '涉害法的数克害与平手规则',
      tip: '比用仍有两处及以上俱比时入涉害，如何定初传？',
      ans: '从所临地盘顺数至本家计受克重数（含寄干），平手取临孟>仲>复等',
      wrong: ['从本家逆数至所临地盘，平手取临季>仲>孟', '只数地盘地支不计寄干，平手一律取第一课', '直接改取四课中力量最旺的支神发用'],
      hint: '涉害起点格算、本家不算、寄干各算一重；重数同则孟(见机)>仲(察微)>复等。'
    },
    {
      id: 'lr_yaoke_rule', type: 'single',
      title: '遥克课：蒿矢与弹射的先后',
      tip: '四课无上下克入遥克，既有「神克日（蒿矢）」又有「日克神（弹射）」时先取哪一个？',
      ans: '先取神克日（蒿矢），无神克日方取日克神（弹射）',
      wrong: ['先取日克神（弹射），无日克神方取神克日', '蒿矢与弹射平权，直接按涉害数重数', '直接跳过遥克进入昴星课'],
      hint: '遥克先蒿矢（二三四课上神克日干），无则弹射（日干克上神）；多则比用。'
    },
    {
      id: 'lr_maoxing_rule', type: 'single',
      title: '昴星课：刚日与柔日的取传口诀',
      tip: '四课全备无克无遥克入昴星，刚日（阳日）与柔日（阴日）如何取三传？',
      ans: '刚日取地盘酉上神发用，中支上末干上；柔日取天盘酉下神发用，中干上末支上',
      wrong: ['刚日取天盘酉下神发用，柔日取地盘酉上神发用', '刚日取地盘卯上神发用，柔日取地盘酉上神发用', '刚柔日皆以地盘酉上神发用，中末按初上中上'],
      hint: '虎视转蓬（刚日）：酉上神→支上→干上；冬蛇掩目（柔日）：天盘酉下神→干上→支上。'
    },
    {
      id: 'lr_bieze_rule', type: 'single',
      title: '别责课：刚日与柔日的初传及中末传',
      tip: '四课不全（仅三课）无克无遥克入别责，如何取三传？',
      ans: '刚日取干合上神，柔日取支前三合位；中末传皆归干上神',
      wrong: ['刚日取支前三合位，柔日取干合上神；中末传归支上神', '刚柔日皆取干上神顺数三位，中末传归支上神', '刚日取驿马发用，柔日取日禄发用'],
      hint: '别责：阳日干合上神、阴日支前三合位发用，中末传一律取干上神。'
    },
    {
      id: 'lr_bazhuan_rule', type: 'single',
      title: '八专课无克时的取传法',
      tip: '干支同宫（仅两课）且无上下克时，阳日与阴日如何取三传？',
      ans: '阳日由干上神顺数三位，阴日由第四课支阴逆数三位；中末传皆归干上神',
      wrong: ['阳日由干上神逆数三位，阴日由支阴顺数三位', '阳日取支上神发用，阴日取干上神发用', '阳阴日皆由干上神顺数三位，中末按初上中上'],
      hint: '八专无克：阳日干阳顺三、阴日支阴逆三（均含起点），中末传归干上神。'
    },
    {
      id: 'lr_fuyin_rule', type: 'single',
      title: '伏吟课无克（自任/自信）取传法',
      tip: '天地盘伏吟且无克时，阳日（自任）与阴日（自信）如何取三传？',
      ans: '阳日干上发用、阴日支上发用；中末依次取所刑，遇自刑则换位/取冲',
      wrong: ['阳日支上发用、阴日干上发用；中末按顺数三位', '阳阴日皆以驿马发用，中末取支上干上', '伏吟无克一律以地盘酉上神发用'],
      hint: '伏吟无克：阳日自任取干上、阴日自信取支上；中末取刑，逢自刑变通取冲。'
    },
    {
      id: 'lr_fanyin_rule', type: 'single',
      title: '返吟课无克（无亲格）取传法',
      tip: '天地盘返吟且四课无克时，三传如何取？',
      ans: '初传取日支驿马，中传取支上神，末传取干上神',
      wrong: ['初传取干上神，中传取支上神，末传取驿马', '初传取日支六冲，中末传按初上中上', '初传取天盘酉下神，中末归干上'],
      hint: '返吟无克（无亲格）：初传驿马→中传支上神→末传干上神。'
    },
    {
      id: 'lr_tj_wx_huotu', type: 'single',
      title: '十二天将五行：火将与土将',
      tip: '十二天将中，哪两将属火、哪四将属土？',
      ans: '火：螣蛇、朱雀；土：贵人、勾陈、天空、太常',
      wrong: ['火：朱雀、白虎；土：贵人、六合、天空、太常', '火：螣蛇、勾陈；土：贵人、青龙、太常、天后', '火：螣蛇、朱雀；土：贵人、玄武、天空、太常'],
      hint: '火＝蛇雀；土＝贵勾空常（土将最多，占四位）。'
    },
    {
      id: 'lr_tj_wx_mujinsui', type: 'single',
      title: '十二天将五行：木、金、水将',
      tip: '十二天将中，木、金、水各是哪两将？',
      ans: '木：六合、青龙；金：白虎、太阴；水：玄武、天后',
      wrong: ['木：青龙、太常；金：白虎、勾陈；水：玄武、太阴', '木：六合、太阴；金：白虎、天空；水：玄武、天后', '木：六合、青龙；金：白虎、玄武；水：太阴、天后'],
      hint: '木＝合龙，金＝虎阴，水＝玄后。'
    },
    {
      id: 'lr_sike_dir', type: 'single',
      title: '传统六壬四课排列方向',
      tip: '标准六壬课盘的四课，从右到左依次是？',
      ans: '第一课（干阳）→ 第二课（干阴）→ 第三课（支阳）→ 第四课（支阴）',
      wrong: ['第四课 → 第三课 → 第二课 → 第一课', '第三课（支阳）→ 第四课（支阴）→ 第一课 → 第二课', '第一课 → 第三课 → 第二课 → 第四课'],
      hint: '四课从右到左：最右第一课（干上），往左依次二、三、四课。'
    },
    {
      id: 'lr_yima_rule', type: 'single',
      title: '四局驿马查法',
      tip: '申子辰、寅午戌、巳酉丑、亥卯未四局的驿马依次是？',
      ans: '寅、申、亥、巳',
      wrong: ['申、寅、巳、亥', '子、午、酉、卯', '巳、亥、寅、申'],
      hint: '三合长生之冲即驿马：申子辰马在寅，寅午戌马在申，巳酉丑马在亥，亥卯未马在巳。'
    },
    {
      id: 'lr_rilu_rule', type: 'single',
      title: '十干日禄查法（注意戊己）',
      tip: '甲乙丙丁戊己庚辛壬癸的日禄，其中乙、丁、己、辛、癸依次在？',
      ans: '乙卯、丁午、己午、辛酉、癸子',
      wrong: ['乙辰、丁未、己未、辛戌、癸丑', '乙寅、丁巳、己巳、辛申、癸亥', '乙卯、丁巳、己未、辛酉、癸亥'],
      hint: '日禄不避四正（与寄宫不同！）：甲寅乙卯、丙戊巳、丁己午、庚申辛酉、壬亥癸子。'
    },
    {
      id: 'lr_ride_rule', type: 'single',
      title: '十干日德查法',
      tip: '十干日德（化鬼解灾）的完整对应是？',
      ans: '甲己寅、乙庚申、丙辛巳、丁壬亥、戊癸巳',
      wrong: ['甲己巳、乙庚亥、丙辛寅、丁壬申、戊癸午', '甲寅、乙辰、丙戊巳、丁己未、庚申辛戌', '甲己子、乙庚午、丙辛卯、丁壬酉、戊癸辰'],
      hint: '阳干德自处，阴干德在合（甲己寅、乙庚申、丙辛巳、丁壬亥、戊癸巳）。'
    },
    {
      id: 'lr_wuxing_mu', type: 'single',
      title: '五行墓库（水土同墓）',
      tip: '六壬中木、火、金、水（土）四行的墓库依次在？',
      ans: '木未、火戌、金丑、水土辰',
      wrong: ['木辰、火未、金戌、水丑', '木未、火丑、金戌、水辰', '木戌、火辰、金未、水丑'],
      hint: '木墓未、火墓戌、金墓丑、水土同墓辰。'
    },
    {
      id: 'lr_taixuan_num', type: 'single',
      title: '太玄数本数口诀（9 至 4）',
      tip: '太玄数中，数字 9、8、7、6、5、4 对应的干支首组分别是？',
      ans: '甲己子午9、乙庚丑未8、丙辛寅申7、丁壬卯酉6、戊癸辰戌5、巳亥4',
      wrong: ['甲己子午1、乙庚丑未2、丙辛寅申3、丁壬卯酉4、戊癸辰戌5、巳亥6', '甲乙9、丙丁8、戊己7、庚辛6、壬癸5、辰戌4', '子午9、卯酉8、寅申7、巳亥6、辰戌5、丑未4'],
      hint: '甲己子午九，乙庚丑未八，丙辛寅申七，丁壬卯酉六，戊癸辰戌五，巳亥单四数。'
    },
    {
      id: 'lr_muweiqie', type: 'single',
      title: '六壬六亲特殊取用：「惟墓为妾」',
      tip: '六壬六亲中，除正妻看妻财外，偏房/情人/小妾常取什么？',
      ans: '日干（或五行）之墓库（如甲乙日取未）',
      wrong: ['日干之长生位', '日干之官鬼位', '日干之子孙位'],
      hint: '六亲通法：生我父母、我生子孙、克我官鬼、我克妻财、同我兄弟，惟墓为妾。'
    }
  ];

  var HKEY = 'liuren_gate_stats_v2';
  function loadStats() {
    try {
      var raw = JSON.parse(localStorage.getItem(HKEY));
      if (raw && typeof raw === 'object') return raw;
      /* 兼容旧版 liuren_gate_hist */
      var old = JSON.parse(localStorage.getItem('liuren_gate_hist') || '{}');
      var out = {};
      Object.keys(old).forEach(function (k) { out[k] = { seen: 1, miss: 0, ok: 1, lastWrong: 0, t: old[k] || 0 }; });
      return out;
    } catch (e) { return {}; }
  }
  function saveStats(m) {
    try { localStorage.setItem(HKEY, JSON.stringify(m)); } catch (e) {}
  }
  function recordResult(id, isGood) {
    var s = loadStats();
    var o = s[id] || { seen: 0, miss: 0, ok: 0, lastWrong: 0, t: 0 };
    o.seen += 1;
    if (isGood) { o.ok += 1; o.lastWrong = 0; }
    else { o.miss += 1; o.lastWrong = 1; }
    o.t = Date.now();
    s[id] = o;
    saveStats(s);
    return o;
  }
  function shuf(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function weightOf(q, stats, now) {
    var o = stats[q.id];
    if (!o) return 6; // 未测新题高权重，确保全库滚一遍
    var hrs = Math.max(0, (now - (o.t || 0)) / 36e5);
    var recency = Math.min(4, hrs / 6);
    // 错得越多权重越高；上次答错额外大幅加权
    return 1 + (o.miss || 0) * 4.5 + (o.lastWrong ? 6 : 0) + recency;
  }
  function pickQuestion(excludeId) {
    var stats = loadStats();
    var now = Date.now();
    var pool = QUESTIONS.filter(function (q) { return q.id !== excludeId; });
    if (!pool.length) pool = QUESTIONS.slice();
    // 若存在错题且还有新题，给错题极高权重混合加权抽样，确保错的多的出现次数显著更多
    var total = 0;
    var weights = pool.map(function (q) {
      var w = weightOf(q, stats, now);
      total += w;
      return w;
    });
    var r = Math.random() * total;
    for (var i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function initGate() {
    if (root.__SKIP_GATE) return;
    var gate = document.getElementById('entryGate');
    if (!gate) return;
    var finished = false, curQ = null;

    function enterSite() {
      finished = true;
      gate.classList.add('done');
      setTimeout(function () {
        gate.hidden = true;
        document.body.classList.remove('entry-locked');
      }, 220);
    }

    function render(q) {
      curQ = q;
      finished = false;
      gate.hidden = false;
      gate.classList.remove('done');
      document.body.classList.add('entry-locked');

      var stats = loadStats();
      var st = stats[q.id];
      var badge = !st ? '新必背题' : (st.miss > 0 ? ('曾错 ' + st.miss + ' 次 · 重点巩固') : ('已对 ' + st.ok + ' 次'));
      var typeLabel = q.type === 'order' ? '顺次点选' : (q.type === 'multi' ? '多选齐选' : '快问快答');
      var cols = q.cols || (q.type === 'single' ? 1 : 2);

      gate.innerHTML =
        '<div class="entry-gate-card">' +
          '<div class="entry-gate-kicker">每次进站必背 · ' + typeLabel + ' · <span class="entry-gate-badge' + (st && st.miss > 0 ? ' warn' : '') + '">' + badge + '</span></div>' +
          '<h2 id="entryGateTitle">' + q.title + '</h2>' +
          '<p class="entry-gate-tip">' + q.tip + '</p>' +
          (q.type === 'order' ? '<div class="entry-gate-progress" id="entryGateProgress" aria-live="polite"></div>' : '') +
          '<div class="entry-gate-options cols-' + cols + '" id="entryGateOptions"></div>' +
          (q.type === 'multi' ? '<button type="button" class="entry-gate-submit" id="entryGateSubmit">确认提交</button>' : '') +
          '<p class="entry-gate-msg" id="entryGateMsg" aria-live="assertive"></p>' +
          '<div class="entry-gate-actions" id="entryGateActions" hidden>' +
            '<button type="button" class="entry-gate-enter" id="entryGateEnter">进入网站 ›</button>' +
            '<button type="button" class="entry-gate-retry" id="entryGateRetry">重练本题</button>' +
          '</div>' +
          '<div class="entry-gate-foot">' +
            '<button type="button" class="entry-gate-link" id="entryGateSwap">换一题（共' + QUESTIONS.length + '题）</button>' +
            '<button type="button" class="entry-gate-link" id="entryGateSkip">直接进入网站</button>' +
          '</div>' +
        '</div>';

      var card = gate.querySelector('.entry-gate-card');
      var optsEl = gate.querySelector('#entryGateOptions');
      var msgEl = gate.querySelector('#entryGateMsg');
      var actEl = gate.querySelector('#entryGateActions');
      var enterBtn = gate.querySelector('#entryGateEnter');
      var retryBtn = gate.querySelector('#entryGateRetry');
      var settled = false;

      enterBtn.onclick = enterSite;
      retryBtn.onclick = function () { render(curQ); };
      gate.querySelector('#entryGateSwap').onclick = function () { render(pickQuestion(curQ.id)); };
      gate.querySelector('#entryGateSkip').onclick = enterSite;

      function settle(isGood, text) {
        if (settled) return;
        settled = true;
        recordResult(q.id, isGood);
        if (isGood) {
          card.classList.remove('wrong');
          msgEl.className = 'entry-gate-msg ok';
          msgEl.textContent = '✓ 答对了！' + q.hint;
        } else {
          card.classList.remove('wrong');
          void card.offsetWidth;
          card.classList.add('wrong');
          msgEl.className = 'entry-gate-msg err';
          msgEl.textContent = text;
        }
        // 不管做对没做对，都立刻开放「进入网站」按钮，绝不拦路
        actEl.hidden = false;
        retryBtn.textContent = isGood ? '再来一题' : '重练本题';
        retryBtn.onclick = function () { render(isGood ? pickQuestion(curQ.id) : curQ); };
      }

      if (q.type === 'order') {
        var progEl = gate.querySelector('#entryGateProgress');
        progEl.style.gridTemplateColumns = 'repeat(' + q.items.length + ',1fr)';
        var at = 0;
        q.items.forEach(function (_, idx) {
          var s = document.createElement('i');
          s.className = 'entry-gate-step';
          s.setAttribute('aria-label', '第' + (idx + 1) + '项');
          progEl.appendChild(s);
        });
        msgEl.textContent = '请依次点选第 1 / ' + q.items.length + ' 项';
        shuf(q.items).forEach(function (name) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'entry-gate-option' + (cols === 1 ? ' single-opt' : '');
          b.textContent = name;
          b.onclick = function () {
            if (settled || b.disabled) return;
            if (name !== q.items[at]) {
              b.classList.add('wrong-opt');
              [].slice.call(optsEl.querySelectorAll('.entry-gate-option')).forEach(function (x) {
                x.disabled = true;
                if (x.textContent === q.items[at]) x.classList.add('picked');
              });
              settle(false, '✗ 第 ' + (at + 1) + ' 位应是「' + q.items[at] + '」（下次会多考这题）· ' + q.hint);
              return;
            }
            b.disabled = true;
            b.classList.add('picked');
            progEl.children[at].classList.add('on');
            at++;
            if (at === q.items.length) settle(true);
            else {
              msgEl.className = 'entry-gate-msg';
              msgEl.textContent = '正确，请选择第 ' + (at + 1) + ' / ' + q.items.length + ' 项';
            }
          };
          optsEl.appendChild(b);
        });
      } else if (q.type === 'multi') {
        var picked = {};
        var submitBtn = gate.querySelector('#entryGateSubmit');
        msgEl.textContent = '共需选出 ' + q.correct.length + ' 项';
        shuf(q.correct.concat(q.wrong)).forEach(function (name) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'entry-gate-option';
          b.textContent = name;
          b.onclick = function () {
            if (settled) return;
            if (picked[name]) { delete picked[name]; b.classList.remove('picked'); }
            else { picked[name] = true; b.classList.add('picked'); }
            msgEl.className = 'entry-gate-msg';
            msgEl.textContent = '已选 ' + Object.keys(picked).length + ' / ' + q.correct.length + ' 项';
          };
          optsEl.appendChild(b);
        });
        submitBtn.onclick = function () {
          if (settled) return;
          submitBtn.hidden = true;
          var chosen = Object.keys(picked);
          var rightSet = {};
          q.correct.forEach(function (x) { rightSet[x] = true; });
          var extra = chosen.filter(function (x) { return !rightSet[x]; });
          var miss = q.correct.filter(function (x) { return !picked[x]; });
          [].slice.call(optsEl.querySelectorAll('.entry-gate-option')).forEach(function (b) {
            b.disabled = true;
            var nm = b.textContent;
            if (rightSet[nm]) b.classList.add('picked');
            else if (picked[nm]) { b.classList.remove('picked'); b.classList.add('wrong-opt'); }
          });
          if (!extra.length && !miss.length) {
            settle(true);
          } else {
            var parts = [];
            if (miss.length) parts.push('漏选 ' + miss.join('、'));
            if (extra.length) parts.push('多选 ' + extra.join('、'));
            settle(false, '✗ ' + parts.join('；') + '（绿色为正确答案，下次会多考这题）· ' + q.hint);
          }
        };
      } else {
        msgEl.textContent = '极速 2 选 1（无论对错均可进入）';
        var wPick = q.wrong[Math.floor(Math.random() * q.wrong.length)];
        shuf([q.ans, wPick]).forEach(function (txt) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'entry-gate-option single-opt';
          b.textContent = txt;
          b.onclick = function () {
            if (settled) return;
            var isGood = txt === q.ans;
            [].slice.call(optsEl.querySelectorAll('.entry-gate-option')).forEach(function (x) {
              x.disabled = true;
              if (x.textContent === q.ans) x.classList.add('picked');
            });
            if (!isGood) b.classList.add('wrong-opt');
            settle(isGood, '✗ 绿色是正确答案（下次会多考这题）· ' + q.hint);
          };
          optsEl.appendChild(b);
        });
      }
    }

    render(pickQuestion(null));
    root.LiurenGate = {
      questions: QUESTIONS,
      render: render,
      pick: pickQuestion,
      stats: loadStats,
      weightOf: weightOf
    };
  }

  if (document.getElementById('entryGate')) initGate();
  else document.addEventListener('DOMContentLoaded', initGate);
})(window);
