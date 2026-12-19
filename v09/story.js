/* 《我就想找个班上》剧本数据 v0.8 —— v0.7 全量保留 + 特别篇《车开了，手机亮了》
 * 原八幕与番外《零投诉》逐字沿用 v0.7（正本《我就想找个班上-v0.7.md》），只在引擎里按 campaign 区分。
 * 特别篇（STORY.new）对照正本《我就想找个班上-v0.8-车开了手机亮了.md》：七集群像剧。
 * v0.8 相对 v0.7 的数据扩展（引擎对应支持）：
 *   STORY.new：特别篇整包（title/challenge/ui/acts/share/docs），新玩家默认进新篇
 *   act.rounds {label,start}：本集回合计数（界面小胶囊）；choice 选项 cost:true 扣一回合
 *   选项新字段：when（选项按条件隐藏）、set（选中即记 flag）、msg:true（把这句记给下一位玩家）
 *   节拍新字段：caption {time,place}（幕中切字卡）、set（旁白直接记 flag）、op:'puzzle'（拼残页）
 *   when 新形态：{any:[keys]} 任一成立 / {lwAny} / {lwNone}（上一位玩家留没留过话）
 *   文案占位符 %lw%：上一位玩家在第七集留下的话（首玩为 STORY.new.ui.lwDefault）
 *   STORY.new.share / docs：片尾分享卡与「片中后来呢」纪实卡（含来源链接与虚构声明）
 * 道具新增 kind：contract 中介合同 / ticket 车票 / torn 残页 / proof 拼好的方案；phone 增 bear 态；oldplaque 增 back 态
 */
window.STORY = {
  title: '我就想找个班上',
  ui: {
    start: '开始',
    slap: '拍桌',
    replay: '再看一幕',
    end: '收工',
    landscape: '本剧竖屏演出，请竖起手机',
    subtitle: '一张桌子 · 八段人生 · 一百年',
    lightboxTip: '轻点任意处收回',
    logTitle: '本幕回看',
    logEmpty: '这一幕才刚开始。',
    close: '收起',
    menu: '幕录 · 番外',
    menuTitle: '幕录 · 番外',
    menuSeen: '看过',
    menuLock: '看完一遍，随便回。',
    extraTag: '番外'
  },
  voices: {
    '爹': 0.72, '爸': 0.7, '娘（灶屋里）': 1.3, '邮递员': 1.15,
    '掌柜': 0.85, '烧饼摊主': 1.1, '顾客': 0.95,
    '招聘员': 0.9, '求职者': 1.05, '西装': 1.0,
    '中介': 0.8, '保安': 0.8, '主管': 0.88, 'AI 招聘助手': 'flat',
    '队长': 0.78, '面试官': 1.05, '司机': 0.95, '后车司机': 1.15,
    '姑娘': 1.25, '小伙': 1.15, '大爷': 0.9, '主任': 0.85,
    '姑娘（群里）': 1.25, '小伙（群里）': 1.15, '妈（群里）': 1.3, '售票员': 0.9,
    '我（压低嗓子）': 0.85, '顾客（听筒里）': 0.95, '爹（一把按住）': 0.72
  },
  acts: [
    /* ── 01 周五 17:58 · 互联网公司《面试搭子》 ── */
    {
      era: 'cool',
      bg: 'office', bg2: 'corridor', desk: 'office',
      actor: 'interviewer',
      cast: { '面试官': 'interviewer' },
      scene: {
        time: '周五 17:58', place: '互联网公司',
        props: [
          { id: 'resume', kind: 'resume', label: '简历', tag: '期望双休', detail: '最近一份工作　10 个月', tapSound: 'paper', inspect: '「期望双休」加粗，底下两道线。最近一份工作，十个月。' },
          { id: 'water', kind: 'water', label: '一杯水', tapSound: 'click', inspect: '一杯没动过的水。水面纹丝不动，比我简历上任何一行都稳。' },
          { id: 'test', kind: 'test', label: '测试题', tag: '第三部分　新品上市推广方案', detail: '第三部分　新品上市推广方案', tapSound: 'paper',
            inspect: { default: '折了八道的纸。右下角半个鞋印，不知道是谁的尺码。', open: '第三部分，新品上市推广方案。前两部分翻遍了，没有。' } },
          { id: 'phone1', kind: 'phone', label: '手机', tapSound: 'click',
            inspect: { default: '屏幕黑着。背面贴着一张招聘平台的贴纸。', group: '项目群，47 条未读。「第三部分的老师方便语音吗？」下面跟着三个「@全体成员」。' } }
        ]
      },
      beats: [
        { op: 'aside', text: '桌上是简历、一杯没动过的水。面试官的笔在「期望双休」下面画了两道线。' },
        { op: 'line', who: '面试官', text: '我看你这双休，加粗了。' },
        { op: 'line', who: '我', text: '嗯。' },
        { op: 'line', who: '面试官', text: '还加了下划线。' },
        { op: 'line', who: '我', text: '上回没加。' },
        { op: 'aside', text: '面试官点点头，把笔帽扣上。咔哒。', sound: 'click' },
        { op: 'line', who: '面试官', text: '放心，周末连我都不来。最后有个小测试，周一上班前发我就行。' },
        { op: 'act', target: 'test', hint: '展开测试题', sound: 'paper', fx: [{ p: 'test', s: 'open', m: 'flip' }] },
        { op: 'aside', text: '一张折了八道的纸从桌边垂下去。他把题纸塞给我。最下面一行「第三部分　新品上市推广方案」。右下角有半个鞋印。' },
        { op: 'line', who: '我', text: '前两部分呢？' },
        { op: 'line', who: '面试官', text: '不用管，做好你自己的就行。' },
        { op: 'choice', key: 'act1', options: [
          { label: '把卷子推回去', value: 'push', beats: [
            { op: 'aside', text: '我说「不好意思，我周末休息。」他说「理解。」' },
            { op: 'line', who: '面试官', text: '回去等通知吧。' },
            { op: 'aside', text: '门啪地关上。', sound: 'door' }
          ]},
          { label: '圈住周一', value: 'monday', beats: [
            { op: 'aside', text: '我说「那我周一上班了再做。」他很诧异，「可你还没入职啊。」' },
            { op: 'line', who: '面试官', text: '回去等通知吧。' },
            { op: 'aside', text: '门啪地关上。', sound: 'door' }
          ]}
        ]},
        { op: 'aside', text: '走廊里，三个抱着电脑的人齐刷刷站起来。姑娘拦住我，后头的小伙把计算器都掏出来了。', bg: 'corridor', crowd: 'trio', soloOff: true },
        { op: 'line', who: '姑娘', text: '哥，你第几部分？' },
        { op: 'line', who: '我', text: '第三。' },
        { op: 'line', who: '姑娘', text: '可算出来了。我写第二部分，市场调研。' },
        { op: 'line', who: '小伙', text: '我第四部分，预算。哥，你打算花多少？' },
        { op: 'line', who: '我', text: '我不做了。' },
        { op: 'aside', text: '三个人互相看了一眼。' },
        { op: 'line', who: '姑娘', text: '那你自己在群里说一声吧。' },
        { op: 'line', who: '我', text: '什么群？' },
        { op: 'line', who: '姑娘', text: '项目群。别说你是来面试的啊。' },
        { op: 'line', who: '我', text: '怎么了？' },
        { op: 'line', who: '姑娘', text: '客户在里头。' },
        { op: 'aside', text: '手机叮一声。群消息「第三部分的老师方便语音吗？」', sound: 'wechat' },
        { op: 'act', target: 'phone1', hint: '点开项目群', sound: 'click', fx: [{ p: 'phone1', s: 'group', m: 'fade' }] },
        { op: 'aside', text: '手机亮了。群名「新品上市·冲刺群」。写第一部分的那位五分钟前刚退群，群主正把他往回@。' },
        { op: 'line', who: '小伙', text: '哥，加个微信。下回面试还搭伴。' },
        { op: 'line', who: '我', text: '这回加。' },
        { op: 'slap', heart: '往前倒一百年。找个师傅，踏踏实实学门手艺。' }
      ]
    },

    /* ── 02 1926 · 招牌铺《差一个字》 ── */
    {
      era: 'retro',
      bg: 'signshop', desk: 'wood',
      actor: 'shopkeeper',
      cast: { '掌柜': 'shopkeeper', '烧饼摊主': 'baker' },
      scene: {
        time: '1926', place: '招牌铺',
        props: [
          { id: 'brush', kind: 'brush', label: '毛笔', tapSound: 'brush', inspect: '毛笔，笔锋还很新。掌柜的说过，学徒第一年只准研墨。' },
          { id: 'plaques', kind: 'plaque', label: '小木牌', tag: '收　学　徒', tapSound: 'wood',
            inspect: { default: '三块巴掌宽的木牌，刨得很光，一个字都没有。', written: '收、学、徒。一字一块，写大点，桥那头得瞧得见。', hung: '三块牌子挂上了门梁。风一吹，哐当哐当，像在喊人。' } },
          { id: 'old', kind: 'oldplaque', label: '旧牌子', tag: '收　学　徒', tag2: '不　收　学　徒', tapSound: 'wood',
            inspect: { default: '旧牌子，字朝下。木头上有一圈手汗浸出来的印子。', revealed: '不。这个字写得真好，一看就练过很多遍。' } }
        ]
      },
      beats: [
        { op: 'aside', text: '叮声变铜铃。桌上摆着一溜巴掌宽的小木牌。门外排着十几个人，最后一个踮脚往里瞧。', sound: 'bell' },
        { op: 'line', who: '我', text: '掌柜的，您这儿招学徒？' },
        { op: 'line', who: '掌柜', text: '会写字吗？' },
        { op: 'line', who: '我', text: '管饭吗？' },
        { op: 'line', who: '掌柜', text: '管。剩的。' },
        { op: 'choice', key: 'act2', options: [
          { label: '管饭就行，学成再说', value: 'rice', beats: [
            { op: 'aside', text: '我说「管饭就行，学成再说。」' },
            { op: 'aside', text: '掌柜的把算盘往怀里一收。' },
            { op: 'line', who: '掌柜', text: '爽快。写字。' }
          ]},
          { label: '学徒有休沐吗', value: 'rest', beats: [
            { op: 'aside', text: '我说「学徒有休沐吗？」' },
            { op: 'aside', text: '掌柜的上下打量我一遍。' },
            { op: 'line', who: '掌柜', text: '有。掌柜的死了，徒弟能歇三天。' }
          ]}
        ]},
        { op: 'line', who: '我', text: '您说写什么？' },
        { op: 'line', who: '掌柜', text: '收、学、徒。一字一块。写大点，桥那头得瞧得见。' },
        { op: 'act', target: 'brush', hint: '提笔落墨', sound: 'brush', fx: [{ p: 'plaques', s: 'written', m: 'fade' }] },
        { op: 'aside', text: '一笔带过，三个字写完。掌柜把「徒」拿远了看，点头。门外有人问「里头那个成了吗？」' },
        { op: 'act', target: 'plaques', hint: '把三块木牌挂上门', sound: 'wood', fx: [{ p: 'plaques', s: 'hung', m: 'fade' }] },
        { op: 'aside', text: '门外的人念出「收——学——徒！」队尾也跟着鼓起掌来。我回头冲掌柜作了个揖。' },
        { op: 'line', who: '我', text: '师傅，那我明儿几点来？' },
        { op: 'line', who: '掌柜', text: '等会儿。还差一个字。' },
        { op: 'aside', text: '他从柜台底下摸出一块旧牌子，递过来，字朝下。' },
        { op: 'act', target: 'old', hint: '把旧牌挂到最左边', sound: 'wood', fx: [{ p: 'old', s: 'revealed', m: 'flip' }] },
        { op: 'aside', text: '翻过来。不　收　学　徒。' },
        { op: 'aside', text: '队散了。隔壁卖烧饼的探出头。', actor: 'baker' },
        { op: 'line', who: '烧饼摊主', text: '哟，这个「不」字写得真好。谁写的？' },
        { op: 'line', who: '掌柜', text: '上一个。' },
        { op: 'aside', text: '牌子还在晃。队尾那人刚从桥那边跑过来，读完，掉头又跑回去。', actor: 'shopkeeper' },
        { op: 'slap', heart: '回去念书！我们家怎么也得出个大学生。' }
      ]
    },

    /* ── 03 八十年代初 · 村里收工后《咱家那个大学生》 ── */
    {
      era: 'retro',
      bg: 'farm', desk: 'farm',
      actor: 'dad',
      cast: { '爹': 'dad', '爹（一把按住）': 'dad', '邮递员': 'postman' },
      scene: {
        time: '八十年代初', place: '村里收工后',
        props: [
          { id: 'book', kind: 'book', label: '课本', tapSound: 'paper', inspect: { default: '我的课本，刚包好书皮，书角还翘着。', letter: '通知书夹在课本里。书角让人捋平了。' } },
          { id: 'hat', kind: 'strawhat', label: '草帽', tapSound: 'brush', inspect: { default: '爹的草帽，扣在桌上，底下压着什么。', lifted: '半本《成人自学数学题解》，封皮磨卷了边。' } },
          { id: 'gate', kind: 'gate', label: '院门', tapSound: 'wood', inspect: { default: '院门虚掩着。门轴该上油了，一推准响。', open: '院门敞着。车铃由远及近。' } }
        ]
      },
      beats: [
        { op: 'aside', text: '两双沾泥的鞋并排搁在院门口。我在给自己的课本包书皮。爹把草帽往桌上一扣，盖住了他的小本子。' },
        { op: 'line', who: '爹', text: '你们考完对答案没？' },
        { op: 'line', who: '我', text: '没。怕影响心情。' },
        { op: 'line', who: '爹', text: '对。吃饭。' },
        { op: 'aside', text: '他给我夹了一筷子菜。憋了半天。' },
        { op: 'line', who: '爹', text: '那道水池子，一根管进水，一根管出水……你算几个钟头？' },
        { op: 'line', who: '我', text: '十二。' },
        { op: 'aside', text: '爹默默地把刚才那筷子菜夹了回去。' },
        { op: 'aside', text: '草帽底下露出一角纸。' },
        { op: 'act', target: 'hat', hint: '掀开草帽', sound: 'brush', fx: [{ p: 'hat', s: 'lifted', m: 'flip' }] },
        { op: 'aside', text: '半本《成人自学数学题解》。水池那道题旁边，铅笔写着一个「16」。' },
        { op: 'line', who: '爹（一把按住）', text: '看什么。你娘记工分的本子。', sound: 'brush', fx: [{ p: 'hat', s: 'default', m: 'flip' }] },
        { op: 'line', who: '我', text: '娘记工分用算水池子？' },
        { op: 'line', who: '爹', text: '……吃饭。' },
        { op: 'act', target: 'gate', hint: '推开院门', sound: 'wood', fx: [{ p: 'gate', s: 'open', m: 'fade' }] },
        { op: 'aside', text: '车铃响。邮递员捏着个大信封，隔老远就喊「老许家！大学录取通知书！」娘在灶屋里一激动，锅盖掉了。', actor: 'postman', sound: 'bell' },
        { op: 'aside', text: '我拿裤腿擦擦手。爹也拿裤腿擦擦手。' },
        { op: 'line', who: '邮递员', text: '许建国！' },
        { op: 'line', who: '我', text: '那是我爸。他是家长，我是考生。' },
        { op: 'line', who: '邮递员', text: '这封是成人班的。许建国同学！' },
        { op: 'act', target: '@hand', hint: '把伸出去的手往旁边一让' },
        { op: 'aside', text: '爹从耳朵上取下铅笔，挤过来。', actor: 'dad' },
        { op: 'line', who: '爹', text: '到！' },
        { op: 'line', who: '娘（灶屋里）', text: '谁考上了？' },
        { op: 'line', who: '我', text: '你对象！' },
        { op: 'aside', text: '爹把通知书夹进我的课本，顺手把我卷起来的书角捋平了。', sound: 'paper', fx: [{ p: 'book', s: 'letter', m: 'fade' }] },
        { op: 'line', who: '爹', text: '书皮也给我包一个呗。' },
        { op: 'line', who: '我', text: '……几个钟头？' },
        { op: 'line', who: '爹', text: '十六。' },
        { op: 'slap', heart: '行，许同学。你上学，我下海。' }
      ]
    },

    /* ── 04 1992 · 小许名片社《麻烦转一下》 ── */
    {
      era: 'retro',
      bg: 'cardshop', bgTag: '小许名片社', desk: 'wood',
      actor: 'xu',
      cast: { '顾客': '#phone', '顾客（听筒里）': '#phone' },
      scene: {
        time: '1992', place: '小许名片社',
        props: [
          { id: 'card', kind: 'namecard', label: '名片盒', tag: '许印刷工', tag2: '许总经理', detail: '设计（总经理兼）｜送货（总经理兼）｜客服（总经理兼）', tapSound: 'paper',
            inspect: { default: '名片盒。最上面一张：许印刷工。', gm: '许总经理。背面三行小字，后面都跟着「总经理兼」。' } },
          { id: 'chair', kind: 'chair', label: '转椅', spin: true, tapSound: 'click',
            inspect: { default: '转椅，二手的。往左转是设计，往右转是送货。', turn1: '椅子转到设计部。听筒换到了左耳。', turn2: '椅子转到送货部。布鞋已穿好。', spun: '椅子转过了头，电话线绷得笔直。' } },
          { id: 'phone', kind: 'landline', label: '座机', tapSound: 'click', inspect: { default: '座机。电话线够长，长到能绕到门口。', fall: '座机躺在地上。听筒里还在喊许总。' } },
          { id: 'bike', kind: 'bike', label: '自行车', tapSound: 'wood', inspect: '二八大杠，后座绑着送货的绳子。车钥匙插着，没拔。' }
        ]
      },
      beats: [
        { op: 'aside', text: '书皮变成一张烫金名片。一张转椅、一部座机、一辆靠在门口的自行车。新店开张，先给自己印一盒。' },
        { op: 'act', target: 'card', hint: '把职务从「印刷工」拨到「总经理」', sound: 'click', fx: [{ p: 'card', s: 'gm', m: 'flip' }] },
        { op: 'aside', text: '咔嚓。烫金的「许总经理」弹出来。我拿袖口蹭蹭那三个金字。' },
        { op: 'line', who: '我（对着玻璃练）', text: '小许啊，这个事，你去落实一下。' },
        { op: 'aside', text: '门口一声车铃。我下意识站起来。', sound: 'bell' },
        { op: 'line', who: '我', text: '哎！' },
        { op: 'aside', text: '电话响了。我坐回去，压低声音。', sound: 'bell' },
        { op: 'line', who: '我', text: '您好，小许名片社。' },
        { op: 'line', who: '顾客', text: '我找你们许总。' },
        { op: 'line', who: '我（稳重）', text: '我就是。' },
        { op: 'line', who: '顾客', text: '许总，名片的字还得放大。麻烦转一下设计。' },
        { op: 'act', target: 'chair', hint: '转半圈椅子', spin: true, sound: 'spin', fx: [{ p: 'chair', s: 'turn1', m: 'fade' }] },
        { op: 'aside', text: '听筒从右耳换到左耳。' },
        { op: 'line', who: '我（细声）', text: '喂，设计。' },
        { op: 'line', who: '顾客', text: '设计师傅，字加粗，纸用最厚的。你们许总那儿好批吗？' },
        { op: 'choice', key: 'act4', options: [
          { label: '我得请示一下许总', value: 'boss', beats: [
            { op: 'aside', text: '我捂住话筒，清了清嗓子。' },
            { op: 'line', who: '我（压低嗓子）', text: '可以批。' },
            { op: 'line', who: '我', text: '许总说，可以。' }
          ]},
          { label: '这事设计就能定', value: 'self', beats: [
            { op: 'aside', text: '我说「这事设计就能定。」' },
            { op: 'aside', text: '电话那头很满意。' },
            { op: 'line', who: '顾客', text: '还是你们小公司快。' }
          ]}
        ]},
        { op: 'line', who: '顾客', text: '改好了今天能送吗？转一下送货的。' },
        { op: 'act', target: 'chair', hint: '再转半圈', spin: true, sound: 'spin', fx: [{ p: 'chair', s: 'turn2', m: 'fade' }] },
        { op: 'aside', text: '蹬掉拖鞋，踩进布鞋，抓起车钥匙晃两下。' },
        { op: 'line', who: '我（气喘）', text: '喂！您说！' },
        { op: 'line', who: '顾客', text: '师傅，您现在到哪儿了？' },
        { op: 'aside', text: '我低头看了一眼。' },
        { op: 'line', who: '我', text: '鞋穿好了。' },
        { op: 'aside', text: '顾客沉默。' },
        { op: 'line', who: '顾客', text: '麻烦转回许总。' },
        { op: 'act', target: 'chair', hint: '转椅子', spin: true, sound: 'spin', fx: [{ p: 'chair', s: 'spun', m: 'fade' }] },
        { op: 'aside', text: '电话线绷直，座机被拽下桌面。啪。', sound: 'drop', fx: [{ p: 'phone', s: 'fall', m: 'sink' }] },
        { op: 'line', who: '顾客（听筒里）', text: '……许总？你们公司地板挺结实啊。' },
        { op: 'slap', heart: '我就干一个人的活。坐着，分分文件。' }
      ]
    },

    /* ── 05 2003 · 人才市场《工作经验》 ── */
    {
      era: 'cool',
      bg: 'market', bgTag: '人才招聘会', desk: 'blue',
      actor: 'recruiter',
      cast: { '招聘员': 'recruiter', '求职者': 'seeker', '西装': 'suit' },
      scene: {
        time: '2003', place: '人才市场',
        props: [
          { id: 'sign', kind: 'signboard', label: '招聘牌', tag: '急聘人事助理', detail: '急聘人事助理｜有经验者优先', tapSound: 'wood',
            inspect: { default: '急聘人事助理。有经验者优先。举牌子的人胳膊已经酸了。', held: '招聘牌在我手里。牌子比人先入了职。' } },
          { id: 'stack', kind: 'stack', label: '简历堆', tapSound: 'paper',
            inspect: { default: '一摞简历，最上面那份折了角。', picked: '抽出来的第一份。证件照是我自己。', filled: '工作经历一栏，新添了一行：「负责贵公司人事初筛。」', pending: '待定。简历单独放在一边，谁也没敢再碰。' } },
          { id: 'pen', kind: 'pen', label: '笔', tapSound: 'click', inspect: '招聘员的笔。笔帽上有牙印。' }
        ]
      },
      beats: [
        { op: 'aside', text: '扩音器里有人找走失的同学。折叠桌上摞满简历。招聘员举着一块「急聘人事助理」的牌子，胳膊酸得直打颤。' },
        { op: 'line', who: '我', text: '您好，我想应聘人事助理。' },
        { op: 'line', who: '招聘员', text: '太好了！你先帮我举一下。' },
        { op: 'act', target: 'sign', hint: '接过牌子', sound: 'wood', fx: [{ p: 'sign', s: 'held', m: 'fade' }] },
        { op: 'aside', text: '人潮挤过来。招聘员往旁边让了让，我顺势被挤到招聘桌里面。有人管我叫老师了。' },
        { op: 'line', who: '求职者', text: '老师，咱们单位有宿舍吗？' },
        { op: 'line', who: '我（小声问右边）', text: '咱们单位有宿舍吗？' },
        { op: 'line', who: '招聘员', text: '有。' },
        { op: 'line', who: '我（立刻坐直）', text: '有。' },
        { op: 'line', who: '西装', text: '老师，我这三年经验，咱们这儿双休吗？' },
        { op: 'choice', key: 'act5', options: [
          { label: '先放待定，我替你记着', value: 'hold', beats: [
            { op: 'aside', text: '我说「先放待定，我替你记着。」' },
            { op: 'aside', text: '他千恩万谢地走了，像真的被记住了。' }
          ]},
          { label: '小声问右边', value: 'ask', beats: [
            { op: 'line', who: '我（小声问右边）', text: '咱们双休吗？' },
            { op: 'aside', text: '招聘员头也不抬。' },
            { op: 'line', who: '招聘员', text: '想得美。' },
            { op: 'aside', text: '我坐直了。' },
            { op: 'line', who: '我（立刻坐直）', text: '想得美。' }
          ]}
        ]},
        { op: 'aside', text: '广播从「请有序入场」切到「请各单位准备撤展」。' },
        { op: 'line', who: '招聘员', text: '小许，帮我筛一下简历。没工作经验的，先拿出去。' },
        { op: 'act', target: 'stack', hint: '抽出第一份简历', sound: 'paper', fx: [{ p: 'stack', s: 'picked', m: 'fade' }] },
        { op: 'aside', text: '证件照是自己。' },
        { op: 'aside', text: '我看了他一眼。他点点头。我把自己放到一边。' },
        { op: 'line', who: '招聘员', text: '怎么不接着筛了？' },
        { op: 'line', who: '我', text: '我能问一下，我哪儿不合适吗？' },
        { op: 'line', who: '招聘员', text: '谁刷的你啊？' },
        { op: 'line', who: '我', text: '我。' },
        { op: 'aside', text: '招聘员把我的简历翻回来，指着空白的「工作经历」。' },
        { op: 'line', who: '招聘员', text: '你看，你这儿什么都没写。' },
        { op: 'act', target: 'pen', hint: '拿起他的笔', sound: 'click' },
        { op: 'aside', text: '我往上填了一行。「负责贵公司人事初筛。」', sound: 'brush', fx: [{ p: 'stack', s: 'filled', m: 'fade' }] },
        { op: 'line', who: '招聘员', text: '筛了多少人？' },
        { op: 'line', who: '我', text: '一个。没过。' },
        { op: 'aside', text: '招聘员把简历从淘汰堆抽出来，放回待定。我俩一起盯着它，谁也没敢再碰。', sound: 'paper', fx: [{ p: 'stack', s: 'pending', m: 'fade' }] },
        { op: 'slap', heart: '我算看明白了。想进个好单位，里头得有人。' }
      ]
    },

    /* ── 06 今天 · 集团大楼门口《里面有人》 ── */
    {
      era: 'cool',
      bg: 'tower', desk: 'marble',
      actor: 'agent',
      cast: { '中介': 'agent', '保安': null },
      scene: {
        time: '今天', place: '集团大楼门口',
        props: [
          { id: 'badge', kind: 'badge', label: '挂绳工牌', tag: '出入证', tag2: '临时访客　限时十五分钟', tapSound: 'click',
            inspect: { default: '挂绳工牌。正面两个字：出入。', scan: '滴。闸机绿了。', back: '临时访客，限时十五分钟。倒计时已经开始了。' } },
          { id: 'receipt', kind: 'receipt', label: '收据', tag: '收讫', detail: '就业服务费｜不含劳动合同', tapSound: 'paper',
            inspect: { default: '就业服务费。不含劳动合同。红章倒是真的。', slam: '收据拍在玻璃上，红章朝外。六个人为它鼓了掌。' } },
          { id: 'mobile', kind: 'phone', label: '手机', tapSound: 'click', inspect: { default: '手机屏幕亮着，是他发过的广告：「包进国企，进不去全退。」' } }
        ]
      },
      beats: [
        { op: 'aside', text: '中介和我并排坐在大堂外的台阶上。手机里是他发过的广告「包进国企，进不去全退」。我手上捏着一张已经付过钱的收据。' },
        { op: 'line', who: '我', text: '大哥，你确定你在里头有人？' },
        { op: 'line', who: '中介', text: '你看我这几天，哪天没来？' },
        { op: 'aside', text: '他掏出一根挂绳，亲手给我戴好，把我揉皱的衬衫领子一点一点翻出来。' },
        { op: 'line', who: '中介', text: '来，挺胸。你现在代表单位形象了。' },
        { op: 'act', target: 'badge', hint: '刷卡进门', sound: 'gate', fx: [{ p: 'badge', s: 'scan', m: 'fade' }] },
        { op: 'aside', text: '滴。闸机张开。大堂挑高三层，皮鞋响得特别好听。我故意多走了两步。', bg: 'towerIn' },
        { op: 'act', target: 'badge', hint: '翻过胸牌', sound: 'click', fx: [{ p: 'badge', s: 'back', m: 'flip' }] },
        { op: 'aside', text: '「临时访客　限时十五分钟」。' },
        { op: 'line', who: '我（拨电话）', text: '你收我那么多钱，就给我办了张访客证？' },
        { op: 'line', who: '中介', text: '小许，先别转身。往前走两步，跟前台打个招呼。' },
        { op: 'line', who: '我', text: '凭什么？' },
        { op: 'line', who: '中介（声音忽然离手机很远）', text: '大家往里看，白衬衫那个。' },
        { op: 'act', target: '@behind', hint: '转身', bg: 'towerGlass', crowd: 'six', actorShift: 'left' },
        { op: 'aside', text: '隔着玻璃，中介正领着六个跟我穿得一模一样的人。', bg: 'towerGlass' },
        { op: 'line', who: '中介', text: '上礼拜才报的名。今天已经挂上工牌了。' },
        { op: 'aside', text: '六个人热烈鼓掌。我举起访客证，拼命指着上面的字。' },
        { op: 'line', who: '中介', text: '看，还跟我打招呼呢。' },
        { op: 'line', who: '我（举着访客证）', text: '别信他！这上面写着，十五分钟！' },
        { op: 'choice', key: 'act6', options: [
          { label: '把收据拍在玻璃上', value: 'slam', beats: [
            { op: 'aside', text: '收据拍在玻璃上，红章那面朝外。', sound: 'door', fx: [{ p: 'receipt', s: 'slam', m: 'sink' }] },
            { op: 'aside', text: '六个人热烈鼓掌。' },
            { op: 'line', who: '中介', text: '看，多喜庆。' }
          ]},
          { label: '冲他们摆手', value: 'wave', beats: [
            { op: 'aside', text: '我拼命摆手。' },
            { op: 'aside', text: '六个人齐刷刷跟我摆手。' },
            { op: 'line', who: '中介', text: '行了行了，别聊了，人家上班忙。' }
          ]}
        ]},
        { op: 'aside', text: '保安走过来，瞄了一眼我的胸牌，又看了看表。' },
        { op: 'line', who: '保安', text: '还剩十一分钟。' },
        { op: 'slap', heart: '我也不是没戴过真的。' }
      ]
    },

    /* ── 07 上份工作 · 招聘组《带新人》 ── */
    {
      era: 'cool',
      bg: 'office', desk: 'office',
      actor: 'xuOffice',
      cast: { '保安': null, '主管': null, 'AI 招聘助手': '#screen7', '爸': '#mobile7', '爸（转账）': '#mobile7', '我（微信）': '#mobile7' },
      scene: {
        time: '上份工作', place: '招聘组',
        props: [
          { id: 'badge7', kind: 'staffcard', label: '工牌', tag: '正式员工　小许', tapSound: 'click',
            inspect: { default: '工牌背面朝上。挂绳洗得有点发白。', front: '正式员工，小许。照片是入职那天特意去拍的。' } },
          { id: 'screen7', kind: 'monitor', label: '电脑', detail: 'AI 招聘助手　简历初筛', tapSound: 'click',
            inspect: { default: '电脑屏幕上，AI 招聘助手在等人教它规矩。', checked: '规则已启用：不足一年，自动淘汰。', rejected: '淘汰。工作经历：十个月。' } },
          { id: 'mobile7', kind: 'phone', label: '手机', tapSound: 'click',
            inspect: { default: '手机息着屏。头像是一只小熊。', photo: '头像换成了工牌照。', lit: '头像换回了小熊。最新一条：爸·转账·房租。' } }
        ]
      },
      beats: [
        { op: 'chapter', text: '上份工作 · 入职第一天' },
        { op: 'act', target: 'badge7', hint: '翻过工牌', sound: 'gate', actor: 'xuBadge', fx: [{ p: 'badge7', s: 'front', m: 'flip' }] },
        { op: 'aside', text: '这回，照片底下印着「正式员工　小许」。' },
        { op: 'line', who: '我', text: '我在闸机口来回走了四趟。' },
        { op: 'line', who: '保安', text: '落东西了？' },
        { op: 'line', who: '我', text: '没。听个响。' },
        { op: 'aside', text: '滴。', sound: 'gate' },
        { op: 'act', target: 'mobile7', hint: '换微信头像', sound: 'wechat', fx: [{ p: 'mobile7', s: 'photo', m: 'fade' }] },
        { op: 'aside', text: '头像从那只小熊，换成了工牌照。' },
        { op: 'line', who: '我（微信）', text: '爸，房租不用打了。' },
        { op: 'line', who: '爸', text: '好。' },
        { op: 'chapter', text: '入职第十个月 · 招聘组' },
        { op: 'line', who: '主管', text: '小许，带个新人。以后简历初筛都归它。' },
        { op: 'line', who: '我', text: '终于有人喊我师傅了。' },
        { op: 'line', who: 'AI 招聘助手', text: '老师，社招这批，经验不到一年的怎么处理？' },
        { op: 'line', who: '主管', text: '按老规矩。' },
        { op: 'act', target: 'screen7', hint: '勾选「不足一年，自动淘汰」', sound: 'click', fx: [{ p: 'screen7', s: 'checked', m: 'fade' }] },
        { op: 'line', who: 'AI 招聘助手', text: '那正好一年的呢？' },
        { op: 'line', who: '我', text: '留着。我再干俩月就够了。' },
        { op: 'line', who: 'AI 招聘助手', text: '老师，「期望双休」加粗又画线的，怎么标？' },
        { op: 'choice', key: 'act7', options: [
          { label: '标成「有主见」', value: 'bold', beats: [
            { op: 'aside', text: '我说「有主见。」' },
            { op: 'aside', text: '它照做了。' },
            { op: 'aside', text: '第二天，这批人全被排进了周六的面试。' }
          ]},
          { label: '先别卡这个', value: 'skip', beats: [
            { op: 'aside', text: '我说「先别卡这个。」' },
            { op: 'aside', text: '它停了一下。' },
            { op: 'line', who: 'AI 招聘助手', text: '老师，您这份也画了。' },
            { op: 'line', who: '我', text: '那是加粗。' }
          ]}
        ]},
        { op: 'aside', text: '会议纪要发到了群里。「初筛已全部自动化。招聘助理岗撤销。离职前可申请内部转岗。」' },
        { op: 'line', who: '主管', text: '另外，感谢小许对模型的耐心标注。' },
        { op: 'line', who: '我', text: '还有个招聘专员。就在我工位对面。' },
        { op: 'act', target: 'screen7', hint: '投递内部岗位', sound: 'reject', fx: [{ p: 'screen7', s: 'rejected', m: 'sink' }] },
        { op: 'aside', text: '屏幕上，我那张证件照又滑进了淘汰堆。' },
        { op: 'line', who: 'AI 招聘助手', text: '老师，您也投了？' },
        { op: 'line', who: '我', text: '嗯。你把我捞出来，放待定。' },
        { op: 'line', who: 'AI 招聘助手', text: '老师，您没教我这个。' },
        { op: 'aside', text: '手机亮了。', sound: 'wechat' },
        { op: 'act', target: 'mobile7', hint: '点开手机', sound: 'click', fx: [{ p: 'mobile7', s: 'lit', m: 'fade' }] },
        { op: 'aside', text: '聊天框里，我的头像换回了小熊。上一条还是入职那天的「好」。' },
        { op: 'line', who: '爸（转账）', text: '房租' },
        { op: 'line', who: '我（微信）', text: '我还没跟你说呢。' },
        { op: 'line', who: '爸', text: '你那工牌挂了十个月，今天换回熊了。' },
        { op: 'slap', heart: '我去看大门。别人六十才当保安，我二十几就当上了，少走三十年弯路。' }
      ]
    },

    /* ── 08 周六 08:59 · 那栋楼的保安亭《最后一个小测试》 ── */
    {
      era: 'cool',
      bg: 'booth', desk: 'booth',
      actor: 'chief',
      cast: { '队长': 'chief', '司机': 'driver', '面试官': 'interviewer', '后车司机（摇下窗，是昨天拿计算器的小伙）': 'guy' },
      scene: {
        time: '周六 08:59', place: '那栋楼的保安亭',
        props: [
          { id: 'resume8', kind: 'resume8', label: '简历', corner: true, tapSound: 'paper',
            inspect: { default: '简历。「期望双休」底下还是那两道线。纸角有点翘。', flat: '简历。「期望双休」底下还是那两道线。纸角平了。' } },
          { id: 'radio', kind: 'walkie', label: '对讲机', tapSound: 'radio',
            inspect: { default: '对讲机，频道 1。机身贴着一张纸：「有事叫我。周」', on: '按住了。频道里全是呼吸声。', out: '对讲机在车窗里。队长在那头越说越温柔。', back: '对讲机回到了桌上。频道里安静了。' } },
          { id: 'form', kind: 'form', label: '登记表', tapSound: 'paper',
            inspect: { default: '车辆登记表，长长的一卷。抬头第一栏：车牌号。', out: '登记表从车窗垂下去，一直垂到后车。', folded: '登记表叠好了，一折压一折，边角对齐。' } },
          { id: 'pole', kind: 'polekey', label: '抬杆键', tapSound: 'click', pressFx: true,
            inspect: { default: '红色抬杆键。按下去，杆就起来。', press: '抬杆键弹了回来。杆没动。' } },
          { id: 'cookies', kind: 'cookies', label: '小熊饼干', tapSound: 'brush', inspect: '一包小熊饼干。袋子上印着一只没睡醒的熊。' }
        ]
      },
      beats: [
        { op: 'aside', text: '队长起身，把椅子让给我。我手里只有一张折好的简历。窗外车流声。' },
        { op: 'line', who: '队长', text: '来面试保安的？你先坐，我去趟厕所。今天查岗，车没登记，一辆也别放。' },
        { op: 'aside', text: '刚坐下，车喇叭响。车窗只开一条缝。', actor: 'driver', sound: 'horn' },
        { op: 'line', who: '司机', text: '师傅，抬一下。' },
        { op: 'line', who: '我', text: '得先登记。' },
        { op: 'line', who: '司机', text: '你问问老周，他敢不敢拦我？' },
        { op: 'act', target: 'radio', hint: '按住对讲机', sound: 'radio', fx: [{ p: 'radio', s: 'on', m: 'fade' }] },
        { op: 'aside', text: '我刚说了声「周队」，司机凑过来，隔着我的手喊「老周！是我！」', actor: 'chief' },
        { op: 'line', who: '队长', text: '小许，谁放谁负责！他有意见你叫他直接跟我说！', sound: 'radio' },
        { op: 'act', target: 'radio', hint: '把对讲机递进车窗', sound: 'click', fx: [{ p: 'radio', s: 'out', m: 'fade' }] },
        { op: 'aside', text: '玻璃降到底。周五那位面试官。', actor: 'interviewer' },
        { op: 'line', who: '队长（突然温柔）', text: '哎呀，您周末怎么还来了？' },
        { op: 'line', who: '面试官', text: '来收方案啊。第三部分没人做，我得自己补。' },
        { op: 'line', who: '我', text: '您不是说，周末连您都不来吗？', when: { key: 'act1', is: 'push' } },
        { op: 'line', who: '我', text: '您不是说，周一上班前发我就行吗？', when: { key: 'act1', is: 'monday' } },
        { op: 'aside', text: '他认出了我。' },
        { op: 'line', who: '面试官', text: '你……上这儿上班了？' },
        { op: 'line', who: '我', text: '面试。队长上厕所，我替他看会儿。' },
        { op: 'aside', text: '他看看我，又看看拦在车头的杆。' },
        { op: 'line', who: '面试官', text: '你这个面试也有实操啊？' },
        { op: 'act', target: 'form', hint: '递出车辆登记表', fx: [{ p: 'form', s: 'out', m: 'fade' }] },
        { op: 'aside', text: '我把笔帽一扣。咔哒。', sound: 'click' },
        { op: 'line', who: '我', text: '最后有个小测试。' },
        { op: 'aside', text: '纸从车窗垂下去，滚过轮胎，滚到后车。', sound: 'paper' },
        { op: 'line', who: '后车司机（摇下窗，是昨天拿计算器的小伙）', text: '哥，你第几部分？', actor: 'guy' },
        { op: 'aside', text: '他下车蹲着叠表。我替他捡起最后一截。', actor: 'interviewer', sound: 'paper', fx: [{ p: 'form', s: 'folded', m: 'fade' }] },
        { op: 'aside', text: '队长回来了，从我手里接过对讲机。', actor: 'chief', sound: 'radio', fx: [{ p: 'radio', s: 'back', m: 'fade' }] },
        { op: 'line', who: '队长', text: '小许，明天周日，还能来一天吗？' },
        { op: 'aside', text: '简历上，「期望双休」底下还是那两道线。纸角让我攥皱了。' },
        { op: 'slap', after: [
          { op: 'line', who: '我', text: '能。' },
          { op: 'aside', text: '队长转身要走。' },
          { op: 'line', who: '我', text: '周队。' },
          { op: 'line', who: '队长', text: '哎？' },
          { op: 'line', who: '我', text: '那我明天来，算上班吗？' }
        ]}
      ]
    }
  ],
  extras: {
    /* ── 番外《零投诉》：便民服务大厅，独立入口，不占主线八拍 ── */
    zero: {
      title: '零投诉', finaleTitle: '零投诉', standalone: true,
      era: 'cool', bg: 'hall', bgTag: '今日投诉 0', desk: 'office', actor: 'xuOffice',
      cast: { '大爷': 'elder', '主任': '#phone0' },
      scene: {
        time: '今天', place: '便民服务大厅',
        props: [
          { id: 'cup', kind: 'teacup', label: '热茶', tapSound: 'click',
            inspect: { default: '热茶，还冒着气。综合咨询岗，今天第一天。', lift: '茶杯端起来了。右手指左，左手指右。' } },
          { id: 'log', kind: 'ledger', label: '意见登记簿', tapSound: 'paper',
            inspect: { default: '意见登记簿，合着的。封皮挺新。', open: '一月到十二月，白花花一整本。' } },
          { id: 'box', kind: 'mailbox', label: '意见箱', tag: '意见箱', tapSound: 'wood',
            inspect: { default: '意见箱，挂在紧贴天花板的地方。得仰着头才能投。', down: '意见箱在桌上。一个上午，塞满了。' } },
          { id: 'news', kind: 'newspaper', label: '报纸', tapSound: 'paper', inspect: '今天的报纸。头版标题被人用笔圈了一下。' },
          { id: 'phone0', kind: 'landline', label: '座机', tapSound: 'click',
            inspect: { default: '座机。主任的专线。', ring: '座机在响。主任打来的。' } }
        ]
      },
      beats: [
        { op: 'aside', text: '我把收据拍上玻璃。镜头转到玻璃里面，接过收据的也是我。综合咨询岗。手边一杯热茶，一张今天的报纸。' },
        { op: 'line', who: '我', text: '哎，这个班好。' },
        { op: 'act', target: 'cup', hint: '端起茶杯', fx: [{ p: 'cup', s: 'lift', m: 'fade' }] },
        { op: 'aside', text: '有人问复印在哪儿。右手指左。有人问厕所在哪儿。左手指右。第三个人从两条胳膊中间探出头。' },
        { op: 'line', who: '大爷', text: '小同志，能不能听我提个意见？' },
        { op: 'line', who: '我', text: '大爷，您写下来，往意见箱里投就成。' },
        { op: 'line', who: '大爷', text: '我想提的就是，你们这个意见箱，挂太高了。' },
        { op: 'act', target: 'log', hint: '翻开意见登记簿', sound: 'paper', fx: [{ p: 'log', s: 'open', m: 'flip' }] },
        { op: 'aside', text: '从一月翻到十二月，白花花一整本。' },
        { op: 'line', who: '我', text: '大爷，咱这儿从来没人反映过这个问题啊。' },
        { op: 'aside', text: '大爷看我。我看大爷。两人一起抬头。镜头往上摇了一次，没找着。再摇一次，意见箱紧贴天花板。' },
        { op: 'act', target: 'box', hint: '把意见箱移到桌上', sound: 'wood', fx: [{ p: 'box', s: 'down', m: 'sink' }] },
        { op: 'aside', text: '大爷塞进去一封信。身后的人纷纷从口袋里掏信。有人把刚叠成纸飞机的那封展开，捋平，投进去。', sound: 'paper' },
        { op: 'aside', text: '座机响。', sound: 'bell', fx: [{ p: 'phone0', s: 'ring', m: 'fade' }] },
        { op: 'line', who: '主任', text: '小许，去年咱们全年零投诉。你今天刚来，怎么一上午收了四十六封？' },
        { op: 'line', who: '我', text: '我把箱子放下来了。' },
        { op: 'aside', text: '电话那头静了一下。' },
        { op: 'line', who: '主任', text: '四十六封，都反映什么？' },
        { op: 'line', who: '我', text: '让咱把箱子放下来。' },
        { op: 'aside', text: '大爷又回来。我条件反射把箱子往怀里一抱。', actor: 'elder' },
        { op: 'line', who: '大爷', text: '这封表扬你的。你给我找个地方投。' },
        { op: 'aside', text: '两人同时抬头。切。' },
        { op: 'slap', heart: '我去看大门。给我一把椅子，谁也别让我做主。' }
      ]
    }
  },

  /* ═══ 特别篇《车开了，手机亮了》：七集群像剧，新玩家默认从这里进 ═══
     对照正本《我就想找个班上-v0.8-车开了手机亮了.md》逐字落地。 */
  new: {
    id: 'car',
    title: '车开了，手机亮了',
    challenge: '这场地狱面试，你能撑到第几集？',
    ui: {
      start: '进第 1 集',
      continueStart: '继续 · 第 {n} 集',
      replay: '再看一集',
      menuLock: '看完一遍，七集随便回。',
      shareBtn: '分享卡',
      docsBtn: '片中后来呢',
      reset: '重置本机记录',
      resetConfirm: '再点一次，全部重置',
      groupNew: '新篇 · 车开了，手机亮了',
      groupMain: '原八幕',
      groupExtra: '番外',
      lwDefault: '先把价钱问清，再把手艺亮出',
      puzzleHint: '把残页拼上去',
      puzzleDone: '拼好了。轻点任意处继续。',
      costTag: '费一回合', // 第 5 集：会扣回合的选项，按钮上明示
      docClose: '回到片尾',
      shareHint: '截图发给你的搭子 · 纯本地，没有排行榜',
      streakFmt: '连对 ×{n}',
      timeTip: '看准亮区，点屏幕任意处',
      workHintTag: '干活'
    },
    rules: { /* 闯关规则（引擎读取）：底气息数、失败卡、过场卡、最远纪录的文案全在这里 */
      livesMax: 3,
      lifeProtectMs: 700,      // 扣完一颗底气后的保护期，不连扣
      failFreezeMs: 600,       // 底气见底：干活层停住褪灰，到出失败卡的间隔
      passCardMs: 1000,        // 「撑过去了」过场卡停留时长
      fail: {
        brand: '《我就想找个班上》',
        alive: '你活到了第 {n} 集',
        bye: '回去等通知吧。',
        retry: '再来一次',
        home: '回家'
      },
      pass: { stamp: '撑过去了' },
      farthest: { label: '最远：', all: '七集都撑过来了' }
    },
    acts: [
      /* ── 第1集 · 周六 08:59 保安亭 → 周五 17:58 互联网公司《第三部分呢》 ── */
      {
        era: 'cool',
        bg: 'booth', desk: 'booth',
        actor: 'interviewer',
        cast: { '面试官': 'interviewer', '姑娘（群里）': '#phone1', '小伙（群里）': '#phone1' },
        scene: {
          time: '周六 08:59', place: '那栋楼的保安亭',
          props: [
            { id: 'form1', kind: 'form', label: '登记表', tapSound: 'paper',
              inspect: '车辆登记表，长长的一卷。抬头第一栏：车牌号。' },
            { id: 'radio1', kind: 'walkie', label: '对讲机', tapSound: 'radio',
              inspect: '对讲机，频道 1。机身贴着一张纸：「有事叫我。周」' },
            { id: 'pole1', kind: 'polekey', label: '抬杆键', tapSound: 'click', pressFx: true,
              inspect: { default: '红色抬杆键。按下去，杆就起来。', press: '抬杆键弹了回来。杆升到一半。' } }
          ]
        },
        beats: [
          /* v0.9 闯关：开局 10 秒内就在玩——过闸教学（台词照 v0.8 保留，只挪位置） */
          { op: 'work', kind: 'sort', skin: 'gate',
            rule: '车没登记，一辆也别放。', hint: '点下面对应的按钮',
            left: '放行', right: '拦下',
            items: [
              { label: '已登记', sub: '京A·88·9527', side: 'L', artKind: 'wcar', artState: 'reg' },
              { label: '没登记', sub: '京B·16·0086', side: 'R', artKind: 'wcar', artState: 'no' },
              { label: '已登记', sub: '京C·59·1103', side: 'L', artKind: 'wcar', artState: 'reg' }
            ],
            tFrom: 3000, tTo: 3000, tutorial: true,
            pop: { good: '过', bad: '放错了', late: '超时了' } },
          { op: 'aside', text: '车窗降下来。是昨天那位面试官。' },
          { op: 'line', who: '面试官', text: '第三部分呢？' },
          { op: 'line', who: '我', text: '……杆还没抬呢。' },
          { op: 'act', target: 'pole1', hint: '按下抬杆', sound: 'click', fx: [{ p: 'pole1', s: 'press', m: 'fade' }] },
          { op: 'aside', text: '杆升到一半。喇叭响了一声。不对——这不是现在。', sound: 'horn' },
          { op: 'aside', text: '周五 17:58，互联网公司。桌上是简历、一杯没动过的水。测试卷从桌角滚到脚边。',
            bg: 'office', caption: { time: '周五 17:58', place: '互联网公司' },
            fx: [{ p: 'pole1', s: 'default' }] },
          { op: 'scene', props: [
            { id: 'resume1', kind: 'resume', label: '简历', tag: '期望双休', detail: '最近一份工作　10 个月', tapSound: 'paper',
              inspect: '「期望双休」加粗，底下两道线。最近一份工作，十个月。' },
            { id: 'test1', kind: 'test', label: '测试题', tag: '第三部分　新品上市推广方案', detail: '第三部分　新品上市推广方案', tapSound: 'paper',
              inspect: '撕过的。四个部分，四个人的字迹。第一部分那一栏是空的。' },
            { id: 'phone1', kind: 'phone', label: '手机', tapSound: 'click', inspect: '项目群：「新品上市·冲刺群」。群主正在把退群的那位往回@。' }
          ] },
          { op: 'line', who: '面试官', text: '周末双休，加粗还画线。最后有个小测试，周一上班前发我就行。' },
          { op: 'act', target: 'test1', hint: '捡起测试卷', sound: 'paper' },
          { op: 'aside', text: '纸是撕过的。四张残页，拼起来是一份《新品上市推广方案》。' },
          { op: 'puzzle' },
          { op: 'aside', text: '拼好了。第三、第四部分字迹都不一样，像四个人写的——因为就是四个人写的。',
            when: { lwNone: true } },
          { op: 'aside', text: '第一部分「市场洞察」那一栏缺着一角，只剩撕边。',
            when: { lwNone: true } },
          { op: 'aside', text: '拼好了。第三、第四部分字迹都不一样。第一部分缺着一角——撕边上，有行铅笔字：「%lw%」。',
            when: { lwAny: true } },
          { op: 'aside', text: '项目群炸了。写第一部分的那位，五分钟前刚退群。', sound: 'wechat' },
          { op: 'line', who: '姑娘（群里）', text: '哥，第一部分的人跑了。咱们仨的，缺他那块。', auto: true },
          { op: 'line', who: '小伙（群里）', text: '我第四部分，预算。哥，趁热——报价要不要对齐？别回头互相踩。', auto: true },
          { op: 'choice', key: 'q1', options: [
            { label: '追出去问退群的人', value: 'chase', beats: [
              { op: 'aside', text: '走廊电梯口，我拦住他。', bg: 'corridor', actor: 'third' },
              { op: 'aside', text: '他塞给我一张揉皱的纸就走：「按部分结，一页五十，署名没有。你自己掂量。」' },
              { op: 'aside', text: '纸上印着：甲方，某品牌市场部 李总。乙方签名栏：空白。',
                set: { clueA: 'yes' } },
              { op: 'line', who: '我', text: '第一部分你还写吗？' },
              { op: 'aside', text: '他进了电梯，只留一句：「群里今天又进了个人。也写第一部分。」', sound: 'door' }
            ]},
            { label: '留在群里对报价', value: 'align', beats: [
              { op: 'line', who: '姑娘（群里）', text: '我要署名。作品集里得有整案。', auto: true },
              { op: 'line', who: '小伙（群里）', text: '四个部分的钱加起来，不够一个整案的市价。人家是把一份活拆成四份，便宜买。', auto: true },
              { op: 'aside', text: '话没说完，群主「李总 · 某品牌市场部」发了定金红包。手气最佳：8.88。', sound: 'wechat', set: { clueB: 'yes' } }
            ]}
          ]},
          { op: 'slap', heart: '写方案的桌子，连个署名都不给。' }
        ]
      },

      /* ── 第2集 · 1926 招牌铺《上一个》 ── */
      {
        era: 'retro',
        bg: 'signshop', desk: 'wood',
        actor: 'shopkeeper',
        cast: { '掌柜': 'shopkeeper' },
        scene: {
          time: '1926', place: '招牌铺',
          props: [
            { id: 'brush2', kind: 'brush', label: '毛笔', tapSound: 'brush', inspect: '毛笔，笔锋还很新。掌柜的说过，学徒第一年只准研墨。' },
            { id: 'plaque2', kind: 'plaque', label: '小木牌', tag: '收　学　徒', tapSound: 'wood',
              inspect: { default: '三块空白小木牌。', written: '收、学、徒，一字一块。', hung: '挂在门上，桥那头都瞧得见。' } },
            { id: 'old2', kind: 'oldplaque', label: '旧牌子', tag: '收　学　徒', tag2: '不　收　学　徒', tapSound: 'wood',
              inspect: { default: '柜台底下摸出来的旧牌子，字朝下。', revealed: '不收学徒。', back: '背面刻着一行小字。' } }
          ]
        },
        beats: [
          { op: 'aside', text: '叮声变铜铃。桌上摆着一溜巴掌宽的小木牌。', sound: 'bell' },
          { op: 'line', who: '掌柜', text: '会写字吗？管饭。剩的。' },
          /* v0.9 闯关：写招牌时机段，三回合各写一个字，写好一块桌上多一块 */
          { op: 'work', kind: 'time', skin: 'brush', markerArt: 'brush',
            rule: '收、学、徒，一字一块。', hint: '笔锋走到亮框里，点一下落墨',
            plankTexts: ['收', '学', '徒'],
            rounds: 3, window: [420, 360, 300], travel: [1000, 1000, 1000],
            pop: { good: '落', early: '早了', late: '晚了' },
            bubble: '歪了。',
            fxPer: [
              [{ p: 'plaque2', s: 'w1' }],
              [{ p: 'plaque2', s: 'w2' }],
              [{ p: 'plaque2', s: 'written' }]
            ] },
          { op: 'aside', text: '收、学、徒，一字一块。门外有人念出声：「收——学——徒！」',
            sound: 'brush' },
          { op: 'act', target: 'plaque2', hint: '把三块木牌挂上门', sound: 'wood',
            fx: [{ p: 'plaque2', s: 'hung' }] },
          { op: 'act', target: 'old2', hint: '把旧牌翻过来', sound: 'wood',
            fx: [{ p: 'old2', s: 'revealed' }] },
          { op: 'aside', text: '不　收　学　徒。' },
          { op: 'act', target: 'old2', hint: '再看背面', sound: 'wood',
            fx: [{ p: 'old2', s: 'back', t: '%lw%' }] },
          { op: 'aside', text: '背面还刻着一行小字：「%lw%」。' },
          { op: 'line', who: '我', text: '这是谁刻的？' },
          { op: 'line', who: '掌柜', text: '上一个。上上个月那个，没等出师就走了，临走刻的。' },
          { op: 'line', who: '我', text: '刻给谁看？' },
          { op: 'line', who: '掌柜', text: '刻给下一个。（顿）哦，你就是下一个。' },
          { op: 'choice', key: 'q2', options: [
            { label: '也用铅笔添一行', value: 'leave', beats: [
              { op: 'aside', text: '我想了想，把耳朵上的铅笔取下来。', sound: 'wood' },
              { op: 'choice', key: 'q2msg', options: [
                { label: '先翻面，再点头。', value: 'flip', beats: [{ op: 'aside', text: '刻上了。掌柜瞟了一眼：「这牌子上的字，进出都不问价。」' }] },
                { label: '工钱问清，再落笔。', value: 'pay', beats: [{ op: 'aside', text: '刻上了。掌柜瞟了一眼：「这牌子上的字，进出都不问价。」' }] },
                { label: '上一个人留下的，替他传下去。', value: 'pass', beats: [{ op: 'aside', text: '刻上了。掌柜瞟了一眼：「这牌子上的字，进出都不问价。」' }] }
              ]},
              { op: 'aside', text: '这句话，会跟着牌子留给下一位。' }
            ]},
            { label: '把翻面经验带走', value: 'take', beats: [
              { op: 'aside', text: '我不刻。我把牌子多翻了两遍，手记住了那个劲儿。', sound: 'wood', set: { flipSkill: 'yes' } },
              { op: 'line', who: '我', text: '翻过一次面的手，第二次就快了。' }
            ]}
          ]},
          { op: 'slap', heart: '牌子会翻面，人也得翻面。' },
          { op: 'aside', text: '牌子从柜台缝里掉下去。我伸手去捞——捞上来一沓折好的简历。' }
        ]
      },

      /* ── 第3集 · 2003 人才市场《负责初筛》 ── */
      {
        era: 'cool',
        bg: 'market', desk: 'blue',
        actor: 'recruiter',
        cast: { '招聘员': 'recruiter', 'AI 招聘助手': '#screen3' },
        scene: {
          time: '2003', place: '人才市场',
          props: [
            { id: 'sign3', kind: 'signboard', label: '招聘牌', tag: '急聘人事助理', detail: '急聘人事助理｜有经验者优先', tapSound: 'wood',
              inspect: '「急聘人事助理」。招聘员举了一上午，胳膊酸得直打颤。' },
            { id: 'stack3', kind: 'stack', label: '简历堆', tapSound: 'paper',
              inspect: { default: '折叠桌上摞满简历。', pending: '待定堆。每一份都没被看过。' } },
            { id: 'pen3', kind: 'pen', label: '笔', tapSound: 'click', inspect: '招聘员的笔。笔帽上有牙印。' }
          ]
        },
        beats: [
          { op: 'aside', text: '铜铃变扩音器。折叠桌上摞满简历。招聘员举着「急聘人事助理」的牌子，胳膊直打颤。', sound: 'radio' },
          { op: 'line', who: '我', text: '您好，我想应聘人事助理。' },
          { op: 'line', who: '招聘员', text: '太好了！你先帮我举一下。' },
          { op: 'act', target: 'sign3', hint: '接过牌子', sound: 'wood' },
          /* v0.9 闯关：举牌子时机段 */
          { op: 'work', kind: 'time', skin: 'sign', markerArt: 'sign',
            signText: '急聘人事助理',
            rule: '牌子举稳。', hint: '牌子晃回中间那一下，点它扶正',
            rounds: 3, window: [400, 340, 300], travel: [1000, 1000, 1000],
            pop: { good: '稳', early: '早了', late: '晚了' },
            bubble: '举直点。' },
          { op: 'aside', text: '人潮挤过来。我被挤进招聘桌里面。有人管我叫老师了。' },
          { op: 'line', who: '招聘员', text: '小许，帮我筛一下。没工作经验的，先拿出去。' },
          /* v0.9 闯关：筛简历分拣段（招牌关）——10 份限时，第 10 份是自己（慢件 + 两边都行） */
          { op: 'work', kind: 'sort', skin: 'resume',
            rule: '经验不满一年的，先拿出去。', left: '留下', right: '拿出去',
            items: [
              { label: '王建军', sub: '5 年', side: 'L', artKind: 'wresume', artState: 'default' },
              { label: '李晓', sub: '7 个月', side: 'R', artKind: 'wresume', artState: 'default' },
              { label: '陈志强', sub: '2 年', side: 'L', artKind: 'wresume', artState: 'default' },
              { label: '赵敏', sub: '11 个月', side: 'R', artKind: 'wresume', artState: 'default' },
              { label: '孙涛', sub: '1 年', side: 'L', artKind: 'wresume', artState: 'default' },
              { label: '周丽', sub: '10 个月', side: 'R', artKind: 'wresume', artState: 'default' },
              { label: '吴刚', sub: '3 年', side: 'L', artKind: 'wresume', artState: 'default' },
              { label: '郑小雨', sub: '9 个月', side: 'R', artKind: 'wresume', artState: 'default' },
              { label: '冯磊', sub: '4 年', side: 'L', artKind: 'wresume', artState: 'default' },
              { label: '小许', sub: '10 个月', side: 'any', slow: true, pause: '证件照是我自己。',
                artKind: 'wresume', artState: 'me', setL: { keep: 'yes' }, setR: { keep: 'no' } }
            ],
            tFrom: 2600, tTo: 1500,
            pop: { good: '分对', bad: '分错', late: '太慢了' },
            bubble: '老师，看仔细。' },
          { op: 'choice', key: 'q3', options: [
            { label: '给待定堆盖「人工复核」', value: 'review', beats: [
              { op: 'aside', text: '章落下去。机器看走眼的，总得有人再看一遍。', sound: 'drop', set: { review: 'yes' } },
              { op: 'aside', text: '截止铃响。我自己的那份，还没填完。' }
            ]},
            { label: '抢截止，先交自己的', value: 'rush', beats: [
              { op: 'aside', text: '我把待定堆往边上一放。后勤把那一堆拉走了。连看都没看。', sound: 'drop', set: { rush: 'yes' } }
            ]}
          ]},
          /* v0.9 闯关：填自己的简历时机段——整段 14 秒倒计时，超时直接失败 */
          { op: 'work', kind: 'time', skin: 'form', markerArt: 'pen',
            rule: '截止前，把自己的填完。', hint: '笔尖对准亮框，点一下写一行',
            rounds: 3, window: [360, 360, 360], travel: [1000, 950, 900], totalMs: 14000,
            pop: { good: '一行', early: '早了', late: '写歪了' } },
          { op: 'aside', text: '「负责贵公司人事初筛。」' },
          { op: 'aside', text: '红章落下去。抬起头来，章变成了一枚发光的按钮。' },
          { op: 'scene', props: [
            { id: 'screen3', kind: 'monitor', label: '电脑', detail: 'AI 招聘助手　简历初筛', tapSound: 'click',
              inspect: '屏幕上是初筛规则页。红章的位置，现在是一枚按钮。' }
          ] },
          { op: 'line', who: 'AI 招聘助手', text: '老师，经验不足一年，自动淘汰吗？' },
          { op: 'line', who: '我', text: '……十个月，算不足一年吗？' },
          { op: 'line', who: 'AI 招聘助手', text: '老师，您教我。' },
          { op: 'aside', text: '手机在兜里亮了。', sound: 'wechat' }
        ]
      },

      /* ── 第4集 · 这周 出租屋《换回小熊》 ── */
      {
        era: 'cool',
        bg: 'home', desk: 'office',
        actor: 'xu',
        cast: { '爸': '#phone4', '爸（转账）': '#phone4', '妈（群里）': '#phone4' },
        scene: {
          time: '这周', place: '出租屋',
          props: [
            { id: 'phone4', kind: 'phone', label: '手机', tapSound: 'click',
              inspect: { default: '聊天框里，头像已经换回了小熊。上一条还是入职那天的「好」。', bear: '小熊头像。爸那边的「好」还停在入职那天。' } },
            { id: 'resume4', kind: 'resume8', label: '简历', corner: true, tapSound: 'paper',
              inspect: '简历。「期望双休」底下还是那两道线。纸角有点翘。' }
          ]
        },
        beats: [
          { op: 'aside', text: '出租屋。台灯，桌子。', fx: [{ p: 'phone4', s: 'bear' }] },
          { op: 'act', target: 'phone4', hint: '点开微信', sound: 'wechat' },
          { op: 'line', who: '爸（转账）', text: '房租' },
          { op: 'line', who: '我', text: '爸，这个月我——' },
          { op: 'choice', key: 'q4', options: [
            { label: '照实说：还在找', value: 'honest', beats: [
              { op: 'line', who: '我', text: '还在找。' },
              { op: 'line', who: '爸', text: '嗯。饭要吃。' },
              { op: 'aside', text: '过了一会儿，爸转来一条链接：「你王叔说，这家包进国企，进不去全退。」',
                sound: 'wechat', set: { honest: 'yes' } },
              { op: 'line', who: '妈（群里）', text: '王叔家孩子进去半年了，稳定。' }
            ]},
            { label: '绷住：快定了', value: 'brace', beats: [
              { op: 'line', who: '我', text: '快定了。' },
              { op: 'line', who: '爸', text: '好！定了家里摆席！' },
              { op: 'aside', text: '过了一会儿，爸转来一条链接：「万一你那边黄了呢？这家包进国企。」',
                sound: 'wechat', set: { brace: 'yes' } }
            ]}
          ]},
          /* v0.9 闯关：捋卷角时机段——五回合全游戏最慢的一段，每过一回合卷角舒平一格 */
          { op: 'work', kind: 'time', skin: 'finger', markerArt: 'finger',
            rule: '把卷角捋平。', hint: '手指滑到卷角上，点一下',
            rounds: 5, window: [520, 490, 460, 430, 400], travel: [1200, 1200, 1200, 1200, 1200],
            pop: { good: '捋平了', early: '早了', late: '没捋到' } },
          { op: 'aside', text: '我捏着简历角，把它捋平。这个动作是爹教的。',
            fx: [{ p: 'resume4', s: 'flat' }] },
          { op: 'aside', text: '八十年代，爹把我课本上卷起的书角捋平，说：书皮也给我包一个呗。', sound: 'paper' },
          { op: 'line', who: '我', text: '包进国企……包书皮我都会。' },
          { op: 'line', who: '我', text: '李总那儿坐两站车。去看看。' }
        ]
      },

      /* ── 第5集 · 这周 集团大楼《十五分钟》⟳3回合 ── */
      {
        era: 'cool',
        bg: 'tower', desk: 'marble',
        actor: 'agent',
        cast: { '中介': 'agent', '保安': null },
        scene: {
          time: '这周', place: '集团大楼',
          props: [
            { id: 'badge5', kind: 'badge', label: '挂绳工牌', tag: '出入证', tag2: '临时访客　限时十五分钟', tapSound: 'click',
              inspect: { default: '挂绳工牌。正面两个字：出入。', scan: '滴。闸机绿了。', back: '临时访客，限时十五分钟。倒计时已经开始了。' } },
            { id: 'receipt5', kind: 'receipt', label: '收据', tag: '收讫', detail: '就业服务费 3980｜不含劳动合同', tapSound: 'paper',
              inspect: { default: '就业服务费 3980。不含劳动合同。红章倒是真的。' } },
            { id: 'contract5', kind: 'contract', label: '中介合同', detail: '首薪一万二｜转正补齐', tapSound: 'paper',
              inspect: '中介合同。首薪一万二，转正补齐。甲方签名：李总。乙方签名栏：空白。' },
            { id: 'mobile5', kind: 'phone', label: '手机', tapSound: 'click',
              inspect: '手机屏幕亮着，是他发过的广告：「包进国企，进不去全退。」' }
          ]
        },
        rounds: { label: '保安巡楼', start: 3 },
        beats: [
          { op: 'aside', text: '中介和我并排坐在台阶上。手机里是他发过的广告：「包进国企，进不去全退。」我手上捏着一张已经付过钱的收据。' },
          { op: 'line', who: '我', text: '大哥，你确定你在里头有人？' },
          { op: 'line', who: '中介', text: '你看我这几天，哪天没来？' },
          { op: 'aside', text: '他掏出一根挂绳，亲手给我戴好，把我揉皱的衬衫领子一点一点翻出来。' },
          { op: 'line', who: '中介', text: '来，挺胸。你现在代表单位形象了。' },
          { op: 'act', target: 'badge5', hint: '刷卡进门', sound: 'gate', bg: 'towerIn',
            fx: [{ p: 'badge5', s: 'scan', m: 'fade' }] },
          { op: 'aside', text: '滴。闸机张开。大堂挑高三层，皮鞋响得特别好听。我故意多走了两步。', bg: 'towerIn' },
          { op: 'act', target: 'badge5', hint: '翻过胸牌', sound: 'click',
            fx: [{ p: 'badge5', s: 'back', m: 'flip' }] },
          { op: 'aside', text: '「临时访客　限时十五分钟」。' },
          { op: 'line', who: '我（拨电话）', text: '你收我那么多钱，就给我办了张访客证？' },
          { op: 'line', who: '中介', text: '小许，先别转身。往前走两步，跟前台打个招呼。' },
          { op: 'line', who: '我', text: '凭什么？' },
          { op: 'line', who: '中介（声音忽然离手机很远）', text: '大家往里看，白衬衫那个。' },
          { op: 'act', target: '@behind', hint: '转身', bg: 'towerGlass', crowd: 'six', actorShift: 'left' },
          { op: 'aside', text: '隔着玻璃，中介正领着六个跟我穿得一模一样的人。', bg: 'towerGlass' },
          { op: 'line', who: '中介', text: '上礼拜才报的名。今天已经挂上工牌了。' },
          { op: 'aside', text: '保安开始巡楼。桌上三样东西，一样一样看。细看不扣回合，跟着走的人费一回合。', sound: 'radio' },
          /* v0.9 闯关：保安巡楼——回合第一次真的有后果：背对拍下记证据，面对被看见，先跟上费回合 */
          { op: 'work', kind: 'time', skin: 'guard', markerArt: 'guard',
            rule: '保安背过身，再拍。', hint: '保安走到另一头、背对你时，点桌上的单子',
            rounds: 3, travel: [1400, 1400, 1400], zoneAt: 'far', farFrom: 0.7,
            skipLabel: '先跟上', bubbleOnSeen: '看什么呢。',
            flags: ['ev1', 'ev2', 'ev3'],
            pop: { good: '拍下了', early: '被看见', late: '被看见' },
            cap: {
              good: [
                '收款人：某咨询工作室。不是这家公司。',
                '拍下了。首薪一万二，转正补齐——白纸黑字。\n「首薪一万二，转正补齐。」甲方签名：李总。乙方签名栏：空白。',
                '工牌背面：用工单位，某某人力资源公司。中介嘴里说的是：国企直签。'
              ],
              skip: [
                '中介一路寒暄。我跟不上。',
                '我把合同折好放回去。中介还在寒暄。',
                '先信一眼。大堂的灯太亮了，照得人容易点头。'
              ],
              extra: [
                { round: 0, flag: 'clueA', set: 'ev1',
                  text: '这格式我见过——和电梯口那张合同，一个模子。收款人那栏，是一家「咨询工作室」。' },
                { round: 1, onGood: true, flag: 'flipSkill', set: 'evFlip',
                  text: '翻过一次面的手，先把工牌翻了个面——背面盖章：「此面朝客户。」' }
              ]
            } },
          { op: 'aside', text: '六个人里，等进门的那位掏出了计算器。走廊里的小伙！' },
          { op: 'choice', key: 'q5', options: [
            { label: '把证据亮给他', value: 'show', when: { any: ['ev1', 'ev2', 'ev3'] }, beats: [
              { op: 'line', who: '我', text: '哥。收款人、用工单位、首薪——你先看这三行。' },
              { op: 'line', who: '小伙（群里）', text: '……我正要转账。哥，你这三条，够我跑单了。' },
              { op: 'aside', text: '他把手机揣回去。我这 3980，先搁自己兜里。', set: { warned: 'yes' } }
            ]},
            { label: '隔窗喊他小心', value: 'shout', beats: [
              { op: 'aside', text: '我举着收据拼命摆手。他抬头看见我。举着手机的那只手，停住了。', set: { shout: 'yes' } }
            ]},
            { label: '被保安请出去', value: 'out', beats: [
              { op: 'aside', text: '保安指指我的胸牌：十五分钟，到了。' },
              { op: 'aside', text: '群里，姑娘忽然把那张合同甩了进去：「比着这个，再付钱。」', set: { savedLate: 'yes' } }
            ]}
          ]},
          { op: 'line', who: '中介', text: '看，还跟我打招呼呢。' },
          { op: 'aside', text: '保安瞄了一眼我的胸牌，又看了看表。' },
          { op: 'line', who: '保安', text: '还剩十一分钟。' },
          { op: 'line', who: '我', text: '十一分钟够了。够我走到对面那个保安亭。' }
        ]
      },

      /* ── 第6集 · 周六 08:59 保安亭《攻守互换》 ── */
      {
        era: 'cool',
        bg: 'booth', desk: 'booth',
        actor: 'chief',
        cast: { '队长': 'chief', '司机': 'driver', '面试官': 'interviewer', '后车司机': 'guy', '小伙（群里）': null, '姑娘（群里）': null },
        scene: {
          time: '周六 08:59', place: '那栋楼的保安亭',
          props: [
            { id: 'resume6', kind: 'resume8', label: '简历', corner: true, tapSound: 'paper',
              inspect: '简历。「期望双休」底下还是那两道线。纸角有点翘。' },
            { id: 'radio6', kind: 'walkie', label: '对讲机', tapSound: 'radio',
              inspect: '对讲机，频道 1。机身贴着一张纸：「有事叫我。周」' },
            { id: 'form6', kind: 'form', label: '登记表', tapSound: 'paper',
              inspect: { default: '车辆登记表，长长的一卷。抬头第一栏：车牌号。', folded: '登记表叠好了，一折压一折，边角对齐。' } },
            { id: 'pole6', kind: 'polekey', label: '抬杆键', tapSound: 'click', pressFx: true,
              inspect: { default: '红色抬杆键。按下去，杆就起来。', press: '抬杆键弹了回来。杆没动。' } }
          ]
        },
        beats: [
          { op: 'aside', text: '队长起身，把椅子让给我。我手里只有一张折好的简历。窗外车流声。' },
          { op: 'line', who: '队长', text: '来面试保安的？你先坐，我去趟厕所。今天查岗，车没登记，一辆也别放。' },
          /* v0.9 闯关：查岗六辆车——回到开头那道闸，限时从 2400 收到 1500 */
          { op: 'work', kind: 'sort', skin: 'gate',
            rule: '车没登记，一辆也别放。', hint: '点下面对应的按钮',
            left: '放行', right: '拦下', bubbleOnMiss: '谁放谁负责！',
            items: [
              { label: '已登记', sub: '京A·31·2216', side: 'L', artKind: 'wcar', artState: 'reg' },
              { label: '没登记', sub: '京D·88·0041', side: 'R', artKind: 'wcar', artState: 'no' },
              { label: '老周的朋友 · 没登记', sub: '京B·07·3320', side: 'R', artKind: 'wcar', artState: 'no' },
              { label: '李总的车 · 已登记', sub: '京A·88·9527', side: 'L', artKind: 'wcar', artState: 'reg' },
              { label: '送水的 · 没登记', sub: '京C·52·9187', side: 'R', artKind: 'wcar', artState: 'no' },
              { label: '已登记', sub: '京E·19·6653', side: 'L', artKind: 'wcar', artState: 'reg' }
            ],
            tFrom: 2400, tTo: 1500,
            pop: { good: '过', bad: '放错了', late: '超时了' } },
          { op: 'aside', text: '刚坐下，车喇叭响。车窗只开一条缝。', actor: 'driver', sound: 'horn' },
          { op: 'line', who: '司机', text: '师傅，抬一下。' },
          { op: 'line', who: '我', text: '得先登记。' },
          { op: 'line', who: '司机', text: '你问问老周，他敢不敢拦我？' },
          { op: 'act', target: 'radio6', hint: '按住对讲机', sound: 'radio' },
          { op: 'aside', text: '我刚说了声「周队」，司机凑过来，隔着我的手喊「老周！是我！」' },
          { op: 'line', who: '队长（对讲机）', text: '小许，谁放谁负责！他有意见你叫他直接跟我说！' },
          { op: 'act', target: 'radio6', hint: '把对讲机递进车窗', sound: 'radio' },
          { op: 'aside', text: '玻璃降到底。周五那位面试官。', actor: 'interviewer' },
          { op: 'line', who: '面试官', text: '来收方案啊。第三部分没人做，我得自己补。' },
          { op: 'choice', key: 'q6', options: [
            { label: '把证据拍在车窗上', value: 'showdown', when: { any: ['ev1', 'ev2', 'ev3', 'clueA'] }, beats: [
              { op: 'aside', text: '收据、合同、工牌，一张张拍在玻璃上。', sound: 'drop' },
              { op: 'line', who: '我', text: '李总的市场部。一页五十，署名没有。用工单位是人力公司。' },
              { op: 'aside', text: '他看了很久，划开手机。客户群里，此刻还有人正领「第五部分」。', set: { planUsed: 'yes' } },
              { op: 'line', who: '我', text: '到底招几个人？' },
              { op: 'line', who: '面试官', text: '招人的不是我。我就是个跑腿的。' }
            ]},
            { label: '只放行，不多话', value: 'pass', beats: [
              { op: 'aside', text: '杆抬了。车没动。' },
              { op: 'aside', text: '群里，姑娘甩出一张截图：客户发布会现场照。方案已经在用了。', sound: 'wechat', set: { planUsed: 'yes' } },
              { op: 'line', who: '面试官', text: '看见了？客户都开发布会了。咱们争的，是一笔已经花出去的钱。' }
            ]}
          ]},
          { op: 'line', who: '小伙（群里）', text: '这个头像……第一部分换了个号又进来了。领了第五部分。', auto: true },
          { op: 'choice', key: 'q7', options: [
            { label: '跟姑娘把署名接龙下去', value: 'fight', beats: [
              { op: 'aside', text: '姑娘在群里发起接龙：整案由四部分拼成，署名栏写四个人。', auto: true },
              { op: 'line', who: '我', text: '小许，第三部分。', auto: true },
              { op: 'line', who: '小伙（群里）', text: '第四部分。', auto: true },
              { op: 'aside', text: '第五部分没接。他说：先看看第一单怎么算。', set: { fight: 'yes' } }
            ]},
            { label: '退群，保住车票', value: 'quit', beats: [
              { op: 'aside', text: '我打开群设置。退之前又看了一眼：定金红包，李总的头像，发布会的实拍图。' },
              { op: 'line', who: '我', text: '群有价值。只是价值没付给我们。' },
              { op: 'aside', text: '车票 278 块，还在卡里。', set: { quit: 'yes' } }
            ]}
          ]},
          { op: 'line', who: '面试官', text: '你……上这儿上班了？' },
          { op: 'line', who: '我', text: '面试。队长上厕所，我替他看会儿。' },
          { op: 'line', who: '面试官', text: '你这个面试也有实操啊？' },
          { op: 'act', target: 'form6', hint: '递出车辆登记表', sound: 'click',
            fx: [{ p: 'form6', s: 'folded' }] },
          { op: 'aside', text: '我把笔帽一扣。咔哒。' },
          { op: 'line', who: '我', text: '最后有个小测试。' },
          { op: 'aside', text: '纸从车窗垂下去，滚过轮胎，滚到后车。' },
          { op: 'line', who: '后车司机', text: '哥，你第几部分？', actor: 'guy' },
          { op: 'aside', text: '他下车蹲着叠表。我替他捡起最后一截。' },
          { op: 'line', who: '我', text: '您这句「最后有个小测试」，上礼拜也对第一部分说过吧。', when: { key: 'q1', is: 'chase' } },
          { op: 'line', who: '面试官', text: '……他没做完。', when: { key: 'q1', is: 'chase' } },
          { op: 'line', who: '我', text: '您对多少个人说过「最后有个小测试」？', when: { key: 'q1', is: 'align' } },
          { op: 'line', who: '面试官', text: '……都是第一次听。', when: { key: 'q1', is: 'align' } },
          { op: 'aside', text: '车终于抬杆走了。我看了眼手机：回家的大巴，11:40。', actor: 'chief' },
          { op: 'line', who: '我', text: '明天还来。今天，先回家拿床被子。' }
        ]
      },

      /* ── 第7集 · 周六 10:20 长途车站《车开了，手机亮了》 ── */
      {
        era: 'cool',
        bg: 'station', desk: 'office',
        actor: 'xu',
        cast: { '姑娘': '#phone7', '小伙': '#phone7', '爸': '#phone7', '妈（群里）': '#phone7' },
        scene: {
          time: '周六 10:20', place: '长途车站',
          props: [
            { id: 'ticket7', kind: 'ticket', label: '车票', tag: '11:40　回家', detail: '278 块｜靠窗', tapSound: 'paper',
              inspect: { default: '时刻表贴在窗上。回家的大巴，11:40。', bought: '278 块，靠窗。票背面还空着。' } },
            { id: 'phone7', kind: 'phone', label: '手机', tapSound: 'click', inspect: '手机亮着。群里的消息一条接一条。' }
          ]
        },
        beats: [
          { op: 'aside', text: '售票窗，时刻表，排队。' },
          /* v0.9 闯关：买票时机段——叫号、递钱、接票，窗口亮「到你了」才能递 */
          { op: 'work', kind: 'time', skin: 'ticket', markerArt: 'finger',
            rule: '轮到你，再把钱递进去。', hint: '窗口亮起「到你了」的那一下，点窗口',
            rounds: 3, window: [420, 380, 340], travel: [1000, 1000, 1000],
            pop: { good: '递进去了', early: '还没到你', late: '还没到你' } },
          { op: 'aside', text: '278 块，靠窗。', sound: 'paper',
            fx: [{ p: 'ticket7', s: 'bought' }] },
          { op: 'line', who: '售票员', text: '明儿还来？' },
          { op: 'line', who: '我', text: '来。今晚回，明早走。' },
          { op: 'aside', text: '黑屏。片名浮现：《我就想找个班上 · 大结局》。', sound: 'bell' },
          { op: 'aside', text: '两秒。片名被一条消息横幅顶开了。', sound: 'wechat' },
          { op: 'aside', text: '车响了。手机亮了。', sound: 'horn' },
          { op: 'line', who: '姑娘', text: '试稿费预付到账，50。整案署名，下周一接着谈。', when: { key: 'q7', is: 'fight' }, auto: true },
          { op: 'line', who: '我', text: '分你一半。', when: { key: 'q7', is: 'fight' }, auto: true },
          { op: 'line', who: '姑娘', text: '你算的吧。', when: { key: 'q7', is: 'fight' }, auto: true },
          { op: 'line', who: '小伙', text: '哥，我没交钱。你那三条，够我跑单了。', when: { key: 'q5', is: 'show' }, auto: true },
          { op: 'line', who: '小伙', text: '差一点交了。你隔玻璃一摆手，我把手机放下了。', when: { key: 'q5', is: 'shout' }, auto: true },
          { op: 'line', who: '小伙', text: '差一点交了。姑娘甩群里的那张合同，救了我。', when: { key: 'q5', is: 'out' }, auto: true },
          { op: 'line', who: '爸', text: '到站叫我。', when: { key: 'q4', is: 'honest' }, auto: true },
          { op: 'line', who: '妈（群里）', text: '被子晒了。', when: { key: 'q4', is: 'honest' }, auto: true },
          { op: 'line', who: '爸', text: '定了？你妈翻菜谱呢。', when: { key: 'q4', is: 'brace' }, auto: true },
          { op: 'line', who: '我', text: '还没。周日先站岗。', when: { key: 'q4', is: 'brace' }, auto: true },
          { op: 'line', who: '爸', text: '嗯。被子晒了。', when: { key: 'q4', is: 'brace' }, auto: true },
          { op: 'aside', text: '群退了。再没有红包通知。', when: { key: 'q7', is: 'quit' }, auto: true },
          { op: 'line', who: '我', text: '没有 offer。' },
          { op: 'aside', text: '车开了。手机亮着。' },
          { op: 'line', who: '我', text: '车开了，手机亮了。' },
          { op: 'choice', key: 'q8', msg: true, options: [
            { label: '先翻面，再点头。', value: 'flip', beats: [{ op: 'aside', text: '写在车票背面，折好，放回兜里。' }] },
            { label: '工钱问清，再落笔。', value: 'pay', beats: [{ op: 'aside', text: '写在车票背面，折好，放回兜里。' }] },
            { label: '没有署名的桌子，别坐太稳。', value: 'stable', beats: [{ op: 'aside', text: '写在车票背面，折好，放回兜里。' }] }
          ]}
        ]
      }
    ],
    share: {
      title: '这场地狱面试，你能撑到第几集？',
      ep: '我撑到了第 7 集',
      keptTitle: '保住了',
      msgTitle: '留给下一位',
      lines: [
        { text: '回家的车票 · 278 块' },
        { when: { key: 'q7', is: 'quit' }, text: '退群保住的清净' },
        { when: { key: 'q7', is: 'fight' }, text: '署名谈判的下半场' },
        { when: { key: 'q5', is: 'show' }, text: '小伙的 3980' },
        { when: { key: 'q5', is: 'shout' }, text: '小伙没交的中介费' },
        { when: { key: 'q5', is: 'out' }, text: '小伙没交的中介费' },
        { when: { key: 'q3', is: 'review' }, text: '待定堆的人工复核' },
        { when: { key: 'q4', is: 'honest' }, text: '爸的「到站叫我」' },
        { when: { key: 'q2', is: 'leave' }, text: '留给下一位的一句话' }
      ]
    },
    docs: {
      title: '片中后来呢',
      sub: '本篇人物皆为虚构。下面两位是纪录片里真实的人，跟拍一年多。',
      source: '出处：BBC News 中文《上岸》（YouTube 公开频道）',
      cards: [
        { name: '小张，22 岁',
          line: '在北京投了上百份简历，跟拍一年多。37分34秒，返乡；39分43秒，收到了好消息。',
          links: [
            { label: '返乡 37:34', url: 'https://www.youtube.com/watch?v=4QO1Io4IrOE&t=2254s' },
            { label: '收到好消息 39:43', url: 'https://www.youtube.com/watch?v=4QO1Io4IrOE&t=2383s' }
          ] },
        { name: '小晒，25 岁',
          line: '家里付了 23 万元，希望帮他找一份国企工作，结果陷入招聘骗局。',
          links: [
            { label: '看原片', url: 'https://www.youtube.com/watch?v=4QO1Io4IrOE' }
          ] }
      ],
      fact: '个案：小张求职返乡、小晒家里付了 23 万元希望帮他找一份国企工作、结果陷入招聘骗局，均为片中两位的真实经历。设定：四个求职者拼同一份方案、1926 与 2003 的穿越、全部群聊、台词与结局，均为游戏虚构；车上亮屏一幕是原创镜头，不是纪录片画面；本篇不含任何对就业难度的统计。',
      close: '回到片尾'
    }
  }
};
