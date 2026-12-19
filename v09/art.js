/* 《我就想找个班上》像素绘库 v0.7 —— 挂全局 window.ART
 * TapTap 独立像素风：自动 1px 深墨描边 + 两阶明暗 + 有神双眼；零外部图、零台词、零 Emoji。
 * 结构：
 *   ART.bg(id[, tag])      11 张微缩像素实景（360×270，含光影/景深/时代道具）
 *   ART.actor(id)          20×26 像素立绘（描边小人；组合群体直接返回多人排版）
 *   ART.prop(kind, state)  实物道具（描边 + 状态变形；tag 由 story 传入）
 *                          v0.7：修 plaque 全角空格取字 bug（三状态 default/written/hung）、
 *                          strawhat.lifted、book.letter、chair.turn1/turn2、stack.pending、
 *                          form.folded、receipt.slam、landline.ring、phone.group；新增立绘
 *                          xuOffice/xuBadge/suit；证件照统一由 idphoto() 绘制
 *   ART.hotspot(id)        舞台热区（让开的手 / 回头箭头）
 *   ART.icon(name)         单色像素 UI 图标（sound / muted / log / close）
 *   ART.door()             片尾微光小门剪影
 *   ART.hand() / ART.poster()  抹平大手 / 标题主视觉
 */
window.ART = (function () {
  'use strict';

  /* ── 色板 ── */
  var C = {
    ink: '#332e26', inkSoft: '#4a4436', paper: '#e8dcc0', paper2: '#cbbb96',
    wood: '#8a6a44', wood2: '#6e5233', wood3: '#55402a',
    red: '#b5442e', red2: '#8e3421', gold: '#d8a844', gold2: '#a87f2a',
    cool: '#2b3440', cool2: '#3d4a59', cool3: '#4e5d6d', coolGlass: '#7b93a4',
    white: '#f2efe6', gray: '#9aa3ad', gray2: '#5c6670', black: '#262a30',
    skin: '#e8b088', skin2: '#c48a62', green: '#4a7a4e', green2: '#375e3b',
    yellow: '#e8c34a', straw: '#d8b45e', blue: '#3e5a74', plaid: '#5a7d9a',
    water: '#a8c8d8', led: '#ff6a4a', ledGreen: '#6ae06a',
    out: '#1c1924' /* 统一描边 */
  };

  /* ── 基础工具 ── */
  function rect(x, y, w, h, f) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"/>';
  }
  function R(list) { /* 批量矩形；跳过空行/残行 */
    var out = '', i, r;
    for (i = 0; i < list.length; i++) {
      r = list[i];
      if (!r || r.length < 5 || r[0] === undefined) continue;
      out += rect(r[0], r[1], r[2], r[3], r[4]);
    }
    return out;
  }
  /* RO：带 1px 描边的批量矩形（先把整体轮廓向外扩一圈画成深色） */
  function RO(list) {
    var sil = '', i, r;
    for (i = 0; i < list.length; i++) {
      r = list[i];
      if (!r || r.length < 5 || r[0] === undefined || r[2] <= 0 || r[3] <= 0) continue;
      sil += rect(r[0] - 1, r[1] - 1, r[2] + 2, r[3] + 2, C.out);
    }
    return sil + R(list);
  }
  var GRID_LOG = []; /* 供测试：记录所有 sprite 网格 */
  /* 像素字符画：行用 / 分隔，'.' 透明；pal 字符→颜色或 {f,cls}；可自动描边 */
  function sprite(grid, pal, ox, oy, outline) {
    ox = ox || 0; oy = oy || 0;
    GRID_LOG.push(grid);
    var rows = grid.split('/'), px = [], y, x, c, p;
    for (y = 0; y < rows.length; y++)
      for (x = 0; x < rows[y].length; x++) {
        c = rows[y].charAt(x);
        if (c === '.' || c === ' ') continue;
        px.push([x, y, c]);
      }
    var out = '';
    if (outline) { /* 轮廓：非透明（嘴除外）向四向扩一圈深色 */
      for (y = 0; y < px.length; y++) {
        c = px[y][2];
        if (c === 'm') continue;
        p = pal[c] && pal[c].f ? pal[c].f : pal[c];
        out += rect(ox + px[y][0] - 1, oy + px[y][1], 1, 1, outline);
        out += rect(ox + px[y][0] + 1, oy + px[y][1], 1, 1, outline);
        out += rect(ox + px[y][0], oy + px[y][1] - 1, 1, 1, outline);
        out += rect(ox + px[y][0], oy + px[y][1] + 1, 1, 1, outline);
      }
    }
    for (y = 0; y < px.length; y++) {
      c = px[y][2]; p = pal[c];
      if (!p) continue;
      out += typeof p === 'string'
        ? rect(ox + px[y][0], oy + px[y][1], 1, 1, p)
        : rect(ox + px[y][0], oy + px[y][1], 1, 1, p.f).replace('/>', ' class="' + p.cls + '"/>');
    }
    return out;
  }
  function svg(vb, inner, opts) {
    opts = opts || {};
    var d = vb.split(' ');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + d[2] + '" height="' + d[3] + '" viewBox="' + vb + '" shape-rendering="crispEdges"' +
      ' preserveAspectRatio="' + (opts.par || 'xMidYMax meet') + '" style="aspect-ratio:' + d[2] + ' / ' + d[3] + '"' +
      (opts.cls ? ' class="' + opts.cls + '"' : '') + '>' + inner + '</svg>';
  }
  /* 实物上的小字（由 story 传入，art.js 不含文案） */
  function tag(x, y, size, color, anchor, txt) {
    if (!txt) return '';
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + color + '" text-anchor="' + (anchor || 'middle') +
      '" font-family="PingFang SC, Microsoft YaHei, sans-serif" style="shape-rendering:auto">' + txt + '</text>';
  }
  function group(members) {
    var out = '<span class="px-group">', i, m;
    for (i = 0; i < members.length; i++) {
      m = members[i];
      out += '<span class="px-actor" style="left:' + m.left + '%;bottom:' + (m.bottom || 0) + '%;transform:scale(' + (m.scale || 1) + ')">' + m.art + '</span>';
    }
    return out + '</span>';
  }

  /* ══════════════ 一、像素立绘（20×26，自动描边） ══════════════ */
  var OUT = C.out;
  var FACE = {
    h: '#262233', H: '#3a3450',            /* 发色 + 高光 */
    f: C.skin, F: C.skin2,                 /* 肤色 + 下巴阴影 */
    e: '#262233', w: '#ffffff',            /* 瞳孔 + 亮点 */
    g: '#262233',                          /* 眼镜框 */
    m: { f: '#a8543c', cls: 'px-mouth' }   /* 嘴（说话动画钩子） */
  };
  function person(grid, extra) {
    var pal = {}, k;
    for (k in FACE) pal[k] = FACE[k];
    for (k in (extra || {})) pal[k] = extra[k];
    var h = grid.split('/').length + 2; /* 视口随内容：底部贴沿不悬空 */
    return svg('0 0 22 ' + h, sprite(grid, pal, 1, 1, OUT), { cls: 'px-svg' });
  }
  /* 立绘行说明：0-4 头发/帽，5-9 脸（眼+镜+嘴），10 颈/领，11-20 躯干+手臂，21-23 腿，24-25 鞋（贴地） */

  var ACTORS = {
    /* 格子衫眼镜面试官（第 1、8 幕同一张脸）：黑框眼镜 + 蓝格衬衫 + 胸袋黄笔 */
    interviewer: person([
      '....hhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh...',
      '...hhHHhhhhhhHHhh...',
      '...hhhhhhhhhhhhhh...',
      '...hffffffffffffh...',
      '...hfggggffggggfh...',
      '...hfgelgggglegfh...',
      '...hfggggffggggfh...',
      '...hfffffmmfffffh...',
      '...hffffffffffffh...',
      '...ppppwwppwwpppp...',
      '...ppbpbbppbbpbpp...',
      '...pppppppppypppp...',
      '...fppbpbbppkkppf...',
      '...fppppppppkkppf...',
      '...fppbpbbppbbppf...',
      '...pppppppppppppp...',
      '...ppbpbbppbbpbpp...',
      '...pppppppppppppp...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...KKKKK....KKKKK...',
      '...KKKKK....KKKKK...'
      ].join('/'),
      { p: C.plaid, b: '#47617a', d: '#3d4652', k: '#d8d2c0', y: C.gold, l: '#e4f0f8', K: '#262233' }
    ),
    /* 走廊姑娘：马尾 + 米色外套 + 抱银色笔记本 */
    gal: person([
      '....hhhhhhhhhh...oo.',
      '..hhhhhhhhhhhh..ohh.',
      '.hhhhhhhhhhhhhhhoHh.',
      '.hhhhhhhhhhhhhhhoHh.',
      '.hhffffffffffffffhh.',
      '.hhffewffffewffffhh.',
      '.hhfffffffffffffff..',
      '.hhhfffffmmfffffhh..',
      '..hhffffffffffhhh...',
      '..hhffffffffffhh....',
      '..jjjjjjjjjjjjjj....',
      '..jjjjjjjjjjjjjj....',
      '..jjjjjjcjjjjjjj....',
      '..fjjjjjjjjjjjjjf...',
      '..fjjjjjjjjjjjjjf...',
      '..fLLLLLLLLLLLLf....',
      '..fLLLLLLLLLLLLf....',
      '..fLLkLLLLLLLkLf....',
      '..jjjjjjjjjjjjjj....',
      '..dddd..dddd........',
      '..dddd..dddd........',
      '..dd....dd..........',
      '..dd....dd..........',
      '.KKKK..KKKK.........',
      '.KKKK..KKKK.........'
      ].join('/'),
      { j: '#c8a878', c: '#b39468', L: '#aebcc6', k: '#8d9aa4', d: '#5a4632' }
    ),
    /* 计算器小伙（第 1、8 幕同一张脸）：刺头 + 绿屏计算器 */
    guy: person([
      '...h..h..h..h..h.....',
      '...hhhhhhhhhhhhh.....',
      '..hhhhhhhhhhhhhhh....',
      '...hffffffffffffh....',
      '...ffffffffffffff....',
      '...ffewffffffewfff...',
      '...ffffffffffffff....',
      '...fffffffmmfffff....',
      '...ffffffffffffff....',
      '...ffffffffffffff....',
      '...pppppppppppppp....',
      '...pppppppppppppp....',
      '...ppccccccccccpp....',
      '...ppcggggggggcpp....',
      '...ppcgLLddddgcpp....',
      '...ppcggggggggcpp....',
      '...ffcpccccccccpf....',
      '...ffppppppppppff....',
      '...ffppppppppppff....',
      '...ddddddddddddd.....',
      '...ddd....dddd.......',
      '...dd......ddd.......',
      '...dd......ddd.......',
      '..KKKK....KKKK.......',
      '..KKKK....KKKK.......'
      ].join('/'),
      { p: '#7a6a55', c: C.gray2, g: '#3a4438', L: C.ledGreen, d: '#4a5560', f2: C.gray }
    ),
    /* 走廊第三人：抱银色笔记本 */
    third: person([
      '......hhhhhhhhhhh......',
      '....hhhhhhhhhhhhh......',
      '....hhhhhhhhhhhh.......',
      '....fffffffffffh.......',
      '....ffewffffffef.......',
      '....fffffffffff........',
      '....ffffffmmfff........',
      '....fffffffffff........',
      '....lllllllllll........',
      '....lkkkkkkkkkl........',
      '....lllllllllll........',
      '....lllllllllll........',
      '....llkkkkkkkkl........',
      '....fllllllllllf.......',
      '....fllllllllllf.......',
      '....pppppppppppp.......',
      '....pppppppppppp.......',
      '....pppppppppppp.......',
      '....pppppppppppp.......',
      '....ddddddddddddd......',
      '....ddd.....ddd........',
      '....dd......ddd........',
      '...KKKK....KKKK........',
      '...KKKK....KKKK........'
      ].join('/'),
      { l: '#88919b', k: '#6d767f', p: '#6a5d4a', d: '#3e362c' }
    ),
    /* 瓜皮帽红结+八字胡+盘扣长衫掌柜 */
    shopkeeper: person([
      '....rrrrRRrrrrrr....',
      '..rrrrrrrrrrrrrr....',
      '..rrrrrRRrrrrrrrr...',
      '....rrrRRrrrr.......',
      '....yy..............',
      '..hhhhhhhhhhhhhh....',
      '..hffffffffffffh....',
      '..hffewffffewffh....',
      '..hffffffffffffh....',
      '..hfnfffffffnffh....',
      '..hfffmmmmfffffh....',
      '..hhffffnfffffhh....',
      '..ssssssssssssss....',
      '..sssspspppsss......',
      '..ssssssssssssss....',
      '..fsspspppssssf.....',
      '..ssssssssssssss....',
      '..ssspsspppsssss....',
      '..ssssssssssssss....',
      '..ssssssssssssss....',
      '..ssssssssssssss....',
      '..ssssssssssssss....',
      '..ssssssssssssss....',
      '..hhhh..hhhhhh......',
      '..hhhh..hhhhhh......'
      ].join('/'),
      { r: C.black, y: C.red, n: C.inkSoft, s: '#3f3a52', p: '#5a5470' }
    ),
    /* 烧饼摊主：白头巾 + 围裙 + 手里烧饼 */
    baker: person([
      '.....wwwwwwwwwww.....',
      '...wwwwwwwwwwwww.....',
      '...wwwwwwwwwwwwww....',
      '...wffffffffffffw....',
      '...wfewffffffewff....',
      '...wffffffffffff.....',
      '...wfffffmmfffff.....',
      '...wffffffffffff.....',
      '...wffffffffffff.....',
      '...bbbbbbbbbbbbbb....',
      '...bbsbbbbbbsbbbb....',
      '...bbbbbbbbbbbbbb....',
      '...fbbbbbbbbbbbbf....',
      '...fbkkbbbbkkbbbf....',
      '...bbbbbbbbbbbbbb....',
      '...bbbbttttbbbbbb....',
      '...fbbbbbbbbbbbbf....',
      '...bbbbbbbbbbbbbb....',
      '...bbbbbbbbbbbbbb....',
      '...bbbbbbbbbbbbbb....',
      '...bbbbbbbbbbbbbb....',
      '...bbbbbbbbbbbbbb....',
      '...bbbbbbbbbbbbbb....',
      '...hhhh....hhhhhh....',
      '...hhhh....hhhhhh....'
      ].join('/'),
      { w: C.white, b: '#d9cba8', k: C.inkSoft, t: C.straw }
    ),
    /* 老爹：宽沿草帽 + 耳夹黄铅笔 + 蓝衣 */
    dad: person([
      '..ssssssssssssssss..',
      '.ssssssssssssssssss.',
      'ssssssssssssssssssss',
      '..hhhhhhhhhhhhhh....',
      '..hffffffffffffh....',
      '..hfewffffffewff....',
      '..hffffffffffffh....',
      '..hfffffmmfffffh....',
      '..hffffffffffffh.yy.',
      '..bbbbbbbbbbbbbb....',
      '..bbbbbbbbbbbbbb....',
      '..bbbbbbbbbbbbbb....',
      '..fbccccccccccbf....',
      '..fbccccccccccbf....',
      '..fbcccccjcccbcf....',
      '..fbccccccccccbf....',
      '..fbccccccccccbf....',
      '..fbccccccccccbf....',
      '..bbbbbbbbbbbbbb....',
      '..dddd..dddddd......',
      '..dddd..dddddd......',
      '..dd......ddd.......',
      '..dd......ddd.......',
      '.KKKK...KKKKK.......',
      '.KKKK...KKKKK.......'
      ].join('/'),
      { s: C.straw, b: '#3e5a74', c: '#34506b', j: C.gold, d: '#26344a' }
    ),
    /* 邮递员：大檐绿帽 + 铜扣绿制服 + 邮包斜挎带 */
    postman: person([
      '....gggggggggggg....',
      '..gggggggggggggg....',
      '.gggggggggggggggggg.',
      'gggggggggggggggggggg',
      '..hffffffffffffh....',
      '..hfewffffffewff....',
      '..hffffffffffffh....',
      '..hfffffmmfffffh....',
      '..hffffffffffffh....',
      '..gggggggggggggg....',
      '..gggggkgggggggg....',
      '..gggggggggggggg....',
      '..fggggggggggggf....',
      '..fggccccccccggg....',
      '..gggggkggggggg.....',
      '..gggggggggggggg....',
      '..gggggggggggggg....',
      '..gggggggggggggg....',
      '..gggggggggggggg....',
      '..gggggggggggggg....',
      '..gggggggggggggg....',
      '..gggggggggggggg....',
      '..gggggggggggggg....',
      '..hhhh....hhhhhh....',
      '..hhhh....hhhhhh....'
      ].join('/'),
      { g: C.green, k: C.gold, c: '#d9cba8' }
    ),
    /* 1992 小许：油亮大背头 + 垫肩西装 + 红领带（第 4 幕主角） */
    xu: person([
      '....hhhhhhhhhhhh....',
      '..hhhhhhhhhhhhhh....',
      '.hhHHhhhhhhhhHHhhh..',
      '.hhHHhhhhhhhhHHhhh..',
      '.hhhhhhhhhhhhhhhhh..',
      '..hffffffffffffh....',
      '..hfewffffffewff....',
      '..hffffffffffffh....',
      '..hfffffmmfffffh....',
      '..hffffffffffffh....',
      '..wwwwwwkkwwwwww....',
      '..sssssskkssssss....',
      '..sssssskkssssss....',
      '..fssssskksssssf....',
      '..fssssskksssssf....',
      '..fssssskksssssf....',
      '..sssssskkssssss....',
      '..ssssssssssssss....',
      '..ssssssssssssss....',
      '..ssssssssssssss....',
      '..ssssssssssssss....',
      '..ssssssssssssss....',
      '..ssssssssssssss....',
      '..hhhh....hhhhhh....',
      '..hhhh....hhhhhh....'
      ].join('/'),
      { s: '#3a3644', k: C.red2 }
    ),
    /* 招聘员：歪红领带 + 额角蓝汗滴 */
    recruiter: person([
      '....hhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh...',
      '...hhhhhhhhhhhhhh...',
      '...hffffffffffffh...',
      '...hfffffffffffdh...',
      '...hfewffffffewdh...',
      '...hfffffffffffdh...',
      '...hfffffmmfffffh...',
      '...hffffffffffffh...',
      '...hffffffffffffh...',
      '...wwwwwwttwwwwww...',
      '...aaaaaattaaaaaa...',
      '...aaaaaaattaaaaa...',
      '...faaaaaattaaaaf...',
      '...faaaaaaaattaaf...',
      '...faaaaaaaattaaf...',
      '...aaaaaaaaaaaaaa...',
      '...aaaaaaaaaaaaaa...',
      '...aaaaaaaaaaaaaa...',
      '...aaaaaaaaaaaaaa...',
      '...aaaaaaaaaaaaaa...',
      '...aaaaaaaaaaaaaa...',
      '...aaaaaaaaaaaaaa...',
      '...kkkkk....kkkkk...',
      '...kkkkk....kkkkk...'
      ].join('/'),
      { d: '#7ec8e8', a: '#4a6fa5', t: '#b8443a', k: '#262233' }
    ),
    /* 求职者：双肩包青年 */
    seeker: person([
      '.....hhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh....',
      '...hffffffffffffh....',
      '...hfewffffffewff....',
      '...hffffffffffffh....',
      '...hfffffmmfffffh....',
      '...hffffffffffffh....',
      '...hffffffffffffh....',
      '...jjjjjkkjjjjjjj....',
      '...jjjjjjjjjjjjjj....',
      '...fjjjjjjjjjjjjf....',
      '...fjjjjjjjjjjjjf....',
      '...fjjjjjkjjjjjf.....',
      '...jjjjjjjjjjjjjj....',
      '...jjjjjjjjjjjjjj....',
      '...jjjjjjjjjjjjjj....',
      '...jjjjjjjjjjjjjj....',
      '...jjjjjjjjjjjjjj....',
      '...dddd....dddddd....',
      '...dddd....dddddd....'
      ].join('/'),
      { j: '#7a6a55', k: '#4a4038', d: '#3e362c' }
    ),
    /* 黑中介：油头 + 西装金胸针 */
    agent: person([
      '.....hhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh....',
      '...hhHHhhhhhhHHhh....',
      '...hhhhhhhhhhhhhh....',
      '...hffffffffffffh....',
      '...hfkkffffkkffff....',
      '...hfkkffffkkffff....',
      '...hffffffffffffh....',
      '...hfffffmmfffffh....',
      '...hffffffffffffh....',
      '...ssssssssssssss....',
      '...ssssswwsssssss....',
      '...ssssjwwsssssss....',
      '...fsssswwssssssf....',
      '...fssswwwssssssf....',
      '...fsssswwssssssf....',
      '...ssssssssssssss....',
      '...ssssssssssssss....',
      '...ssssssssssssss....',
      '...ssssssssssssss....',
      '...ssssssssssssss....',
      '...ssssssssssssss....',
      '...ssssssssssssss....',
      '...hhhh....hhhhhh....',
      '...hhhh....hhhhhh....'
      ].join('/'),
      { k: C.black, w: '#c8ccd4', s: '#2e2c38', j: C.gold }
    ),
    /* 大爷：花白发 + 圆老花镜 + 针织背心 */
    elder: person([
      '....WWWWWWWWWWWW....',
      '...WWWWWWWWWWWWWW...',
      '...WWWWhhhhhhWWWW...',
      '...hhhhhhhhhhhhhh...',
      '...hffffffffffffh...',
      '...hfggggffggggfh...',
      '...hfgelgggglegfh...',
      '...hfggggffggggfh...',
      '...hfffffmmfffffh...',
      '...hffffffffffffh...',
      '...vvvWWWWWWWWvvv...',
      '...vvvvvvkvvvvvvv...',
      '...vvvvvvvvvvvvvv...',
      '...fvvvvvvvvvvvvf...',
      '...fvvvvvkvvvvvvf...',
      '...fvvvvvvvvvvvvf...',
      '...fvvvvvvvvvvvvf...',
      '...vvvvvvvvvvvvvv...',
      '...vvvvvvvvvvvvvv...',
      '...vvvvvvvvvvvvvv...',
      '...vvvvvvvvvvvvvv...',
      '...vvvvvvvvvvvvvv...',
      '...vvvvvvvvvvvvvv...',
      '...ddddd....ddddd...',
      '...ddddd....ddddd...'
      ].join('/'),
      { W: '#d6d1c7', l: '#e8eef2', v: '#5e5a4e', k: '#9b8352', d: '#262233' }
    ),
    /* 制服队长老周：蓝大檐帽金徽 + 肩章制服 */
    chief: person([
      '....uuuuuuuuuuuu.....',
      '..uuuuuuuuuuuuuu.....',
      '..uuuuuuUUuuuuuu.....',
      '.uuuuuuuuuuuuuuuuuu..',
      'uuuuuuuuuuuuuuuuuuuu.',
      '..hffffffffffffh.....',
      '..hfewffffffewff.....',
      '..hffffffffffffh.....',
      '..hfffffmmfffffh.....',
      '..hffffffffffffh.....',
      '..nnnnnnnnnnnnnn.....',
      '..nnnnnngnnnnnnn.....',
      '..nSnSnnnnnnSnnnn....',
      '..fnnnnnnnnnnnnf.....',
      '..fnnnngnnnnnnnf.....',
      '..nnnnnnnnnnnnnn.....',
      '..nnnnnnnnnnnnnn.....',
      '..nnnnnnnnnnnnnn.....',
      '..nnnnnnnnnnnnnn.....',
      '..nnnnnnnnnnnnnn.....',
      '..nnnnnnnnnnnnnn.....',
      '..nnnnnnnnnnnnnn.....',
      '..nnnnnnnnnnnnnn.....',
      '..dddd....dddddd.....',
      '..dddd....dddddd.....'
      ].join('/'),
      { u: '#2f3d4c', n: '#3e5165', g: C.gold, S: '#2a3743', d: '#202a34' }
    ),
    /* 车窗里的司机 */
    driver: person([
      '.....hhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh....',
      '...hffffffffffffh....',
      '...hfewffffffewff....',
      '...hffffffffffffh....',
      '...hfffffmmfffffh....',
      '...hffffffffffffh....',
      '...hffffffffffffh....',
      '...cccccccccccccc....',
      '...cccccccccccccc....',
      '...cccccccccccccc....',
      '...cccccccccccccc....',
      '...cccccccccccccc....',
      '...cccccccccccccc....'
      ].join('/'),
      { c: '#4a525c' }
    ),
    /* 现代小许：利落短发 + 白衬衫 + 深色裤（第七幕主角，无领带无油头高光） */
    xuOffice: person([
      '....hhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh...',
      '...hhhhhhhhhhhhhh...',
      '...hffffffffffffh...',
      '...hfewffffffewff...',
      '...hffffffffffffh...',
      '...hfffffmmfffffh...',
      '...hffffffffffffh...',
      '...hffffffffffffh...',
      '...wwwwwwwwwwwwww...',
      '...wwwwwwwwwwwwww...',
      '...wwwwwwwwwwwwww...',
      '...fwwwwwwwwwwwwf...',
      '...fwwwwwwwwwwwwf...',
      '...fwwwwwwwwwwwwf...',
      '...wwwwwwwwwwwwww...',
      '...wwwwwwwwwwwwww...',
      '...wwwwwwwwwwwwww...',
      '...wwwwwwwwwwwwww...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...KKKKK....KKKKK...',
      '...KKKKK....KKKKK...'
      ].join('/'),
      { w: C.white, d: '#3d4652', K: '#262233' }
    ),
    /* 现代小许（翻牌后）：同一人，胸前蓝挂绳连到一块蓝白小工牌 */
    xuBadge: person([
      '....hhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh...',
      '...hhhhhhhhhhhhhh...',
      '...hffffffffffffh...',
      '...hfewffffffewff...',
      '...hffffffffffffh...',
      '...hfffffmmfffffh...',
      '...hffffffffffffh...',
      '...hffffffffffffh...',
      '...wwwwwwbbwwwwww...',
      '...wwwwwwbbwwwwww...',
      '...wwwwwBBBBwwwww...',
      '...fwwwwBkkBwwwwf...',
      '...fwwwwBBBBwwwwf...',
      '...fwwwwwwwwwwwwf...',
      '...wwwwwwwwwwwwww...',
      '...wwwwwwwwwwwwww...',
      '...wwwwwwwwwwwwww...',
      '...wwwwwwwwwwwwww...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...KKKKK....KKKKK...',
      '...KKKKK....KKKKK...'
      ].join('/'),
      { w: C.white, d: '#3d4652', K: '#262233', b: C.blue, B: '#dfe8ee', k: '#3e5a74' }
    ),
    /* 西装求职者：深色西装 + 领带 + 怀里抱着一沓厚厚的米色简历夹 */
    suit: person([
      '....hhhhhhhhhhhh....',
      '...hhhhhhhhhhhhhh...',
      '...hhhhhhhhhhhhhh...',
      '...hffffffffffffh...',
      '...hfewffffffewff...',
      '...hffffffffffffh...',
      '...hfffffmmfffffh...',
      '...hffffffffffffh...',
      '...hffffffffffffh...',
      '...ssssssTTssssss...',
      '...ssssssTTssssss...',
      '...ssssssTTssssss...',
      '...fsPPPPPPPPPPsf...',
      '...fsPPkkkkPPPPsf...',
      '...fsPPPPPPPPPPsf...',
      '...fsPPkkPPPPPPsf...',
      '...fsPPPPPPPPPPsf...',
      '...ssssssssssssss...',
      '...ssssssssssssss...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...dddddddddddddd...',
      '...KKKKK....KKKKK...',
      '...KKKKK....KKKKK...'
      ].join('/'),
      { s: '#2e2c38', T: '#b8443a', P: '#e2d4b0', k: '#b3a483', d: '#26242e', K: '#262233' }
    )
  };

  /* 组合群体 */
  var GROUPS = {
    /* 走廊搭子三人组：姑娘 + 抱电脑 + 计算器小伙 */
    trio: function () {
      return group([
        { art: ACTORS.gal, left: 3, scale: 0.92 },
        { art: ACTORS.third, left: 38, scale: 0.92, bottom: -2 },
        { art: ACTORS.guy, left: 72, scale: 0.92 }
      ]);
    },
    /* 玻璃门外六个描边整齐的白衬衫（完整排在画幅内） */
    six: function () {
      var m = [], i, xs = [1, 16, 31, 46, 61, 74];
      var mini = [
'..hhhhhhhh..',
'.hhhhhhhhhh.',
'..ffffffff..',
'..fewfewff..',
'..ffffffff..',
'..fffmmfff..',
'..ffffffff..',
'.aaa..aaa...',
'aaaaaaaaaaaa',
'aaaaaaaaaaaa',
'aaaaaaaaaaaa',
'aaaaaaaaaaaa',
'aaaaaaaaaaaa',
'aaaaaaaaaaaa',
'............',
'............',
'/...........'
].join('/');
      var miniPal = {
        h: C.black, w: '#ffffff', a: C.white, f: C.skin, e: '#262233',
        m: { f: '#a8543c', cls: 'px-mouth' }
      };
      for (i = 0; i < 6; i++) {
        m.push({ art: svg('0 0 12 16', sprite(mini, miniPal, 1, 1, OUT), { cls: 'px-svg' }), left: xs[i], scale: 0.75, bottom: i % 2 ? -6 : 0 });
      }
      return group(m);
    }
  };

  function actor(id) {
    if (GROUPS[id]) return GROUPS[id]();
    var a = ACTORS[id];
    if (!a) return '';
    return '<span class="px-solo">' + a + '</span>';
  }

  /* ══════════════ 二、微缩实景背景 ══════════════ */
  function bg(vb, inner) { return svg(vb || '0 0 360 270', inner, { par: 'xMidYMid slice', cls: 'px-bg' }); }
  function floor(y, c) { return rect(0, y, 360, 270 - y, c); }
  function wall(c) { return rect(0, 0, 360, 210, c); }

  var BGS = {
    /* 01 互联网公司：落地窗百叶窗 + 斜射日光柱 + 顶灯 + 玻璃隔断 + 绿植 + 墙贴 */
    office: function () {
      return bg(null, R([
        [0, 0, 360, 270, '#d7dee6'], [0, 0, 360, 26, '#c6d0da'],
        [0, 26, 360, 6, '#b3bfcb'],
        [8, 40, 12, 16, '#f7e9b0'], [30, 40, 12, 16, '#f7e9b0'], [52, 40, 12, 16, '#f7e9b0'],
        [8, 40, 4, 120, '#e8dfc0'], [30, 40, 4, 120, '#e8dfc0'], [52, 40, 4, 120, '#e8dfc0'],
        [24, 40, 88, 8, '#9fb0be'], [24, 44, 88, 100, '#eef3f7'], [24, 44, 88, 5, '#9fb0be'],
        [30, 56, 76, 8, '#cfdce6'], [30, 70, 76, 8, '#cfdce6'], [30, 84, 76, 8, '#cfdce6'],
        [30, 98, 76, 8, '#cfdce6'], [30, 112, 76, 8, '#cfdce6'], [30, 126, 76, 8, '#cfdce6'],
        [130, 30, 10, 110, 'rgba(255,236,170,.30)'], [150, 30, 8, 110, 'rgba(255,236,170,.22)'],
        [170, 30, 6, 110, 'rgba(255,236,170,.15)'],
        [200, 44, 130, 6, '#8fa5b5'], [200, 44, 130, 116, '#c2d2de'],
        [210, 56, 110, 96, '#dde9f1'], [220, 66, 42, 78, '#c4d6e2'], [270, 66, 42, 78, '#c4d6e2'],
        [180, 60, 14, 10, '#4a6fa5'], [200, 60, 30, 10, '#4a6fa5'], [236, 60, 20, 10, '#e8b088'],
        [262, 58, 6, 12, '#e8b088'],
        [0, 176, 360, 94, '#a9b6c2'], [0, 176, 360, 5, '#8fa0ae'],
        [318, 130, 22, 46, '#4c6b52'], [324, 112, 8, 20, '#5e7a66'], [316, 124, 26, 6, '#7a5c3a'],
        [150, 200, 60, 4, '#98a5b1']
      ]));
    },
    /* 01b 走廊：磨砂玻璃门 + 绿色 EXIT 标牌 + 顶灯 */
    corridor: function () {
      return bg(null, R([
        [0, 0, 360, 270, '#dde3e9'], [0, 0, 360, 22, '#c8cfd6'],
        [0, 30, 64, 210, '#b7bfc7'], [296, 30, 64, 210, '#b7bfc7'],
        [12, 48, 40, 150, '#8d99a4'], [308, 48, 40, 150, '#8d99a4'],
        [12, 48, 40, 5, '#6f7a85'], [308, 48, 40, 5, '#6f7a85'],
        [20, 96, 24, 16, '#375e3b'], [300, 96, 24, 16, '#375e3b'],
        [96, 52, 60, 10, '#f7f3d8'], [204, 52, 60, 10, '#f7f3d8'],
        [90, 30, 180, 200, '#e8ecef'],
        [96, 120, 58, 8, '#c9d3da'], [206, 120, 58, 8, '#c9d3da'],
        [0, 232, 360, 38, '#9aa5b0'], [0, 232, 360, 6, '#848f9a']
      ]) + tag(108, 166, 10, '#f2efe6', 'middle', 'EXIT') + tag(252, 166, 10, '#f2efe6', 'middle', 'EXIT'));
    },
    /* 02 1926 招牌铺：木格雕花门窗 + 红灯笼金穗 + 青砖墙 + 挂牌木架 */
    signshop: function () {
      return bg(null, R([
        [0, 0, 360, 270, '#b39b74'], [0, 0, 360, 24, '#9c8560'],
        [6, 24, 348, 4, '#7c684a'],
        [30, 40, 130, 210, '#5d4a30'], [36, 46, 118, 198, '#6e5a3b'],
        [48, 52, 10, 186, '#54432b'], [132, 52, 10, 186, '#54432b'],
        [48, 52, 94, 10, '#54432b'], [48, 216, 94, 10, '#54432b'],
        [58, 66, 74, 6, '#54432b'], [58, 200, 74, 6, '#54432b'],
        [96, 76, 8, 120, '#54432b'], [58, 130, 74, 6, '#54432b'],
        [200, 30, 26, 32, '#c2452e'], [200, 24, 26, 6, '#8e3421'], [212, 62, 4, 10, '#d8a844'],
        [240, 30, 26, 32, '#c2452e'], [240, 24, 26, 6, '#8e3421'], [252, 62, 4, 10, '#d8a844'],
        [274, 36, 6, 6, '#e8b088'], [284, 40, 6, 6, '#e8b088'],
        [186, 90, 90, 6, '#7c684a'], [200, 78, 60, 12, '#8a6a44'],
        [0, 226, 360, 44, '#8b7a5d'], [0, 226, 360, 4, '#77683f'],
        [300, 150, 12, 76, '#4a3d2c'], [318, 146, 12, 80, '#4a3d2c'], [336, 152, 11, 74, '#4a3d2c'],
        [302, 144, 8, 8, '#3c3123'], [320, 140, 8, 8, '#3c3123'], [338, 146, 7, 8, '#3c3123']
      ]));
    },
    /* 03 八十年代农村：渐变晚霞云层 + 红砖纹理 + 老挂历 + 木门 + 二八大杠剪影 */
    farm: function () {
      return bg(null, R([
        [0, 0, 360, 40, '#e8b57e'], [0, 40, 360, 14, '#eba76a'], [0, 60, 360, 14, '#f29a5d'],
        [40, 30, 60, 8, '#f2c08a'], [140, 44, 80, 8, '#f2c08a'], [250, 24, 70, 10, '#f2c08a'],
        [0, 0, 360, 24, '#d7a972'],
        [0, 80, 360, 56, '#a0523b'], [0, 80, 360, 4, '#8a4632'],
        [12, 88, 22, 10, '#b56a50'], [42, 88, 22, 10, '#b56a50'], [72, 88, 22, 10, '#b56a50'],
        [12, 104, 22, 10, '#b56a50'], [42, 104, 22, 10, '#b56a50'], [72, 104, 22, 10, '#b56a50'],
        [96, 88, 22, 10, '#b56a50'], [96, 104, 22, 10, '#b56a50'],
        [130, 84, 40, 54, '#e6ddc4'], [136, 92, 28, 8, '#c8462e'], [136, 106, 28, 8, '#5a7d9a'],
        [150, 118, 6, 12, '#8d8065'],
        [210, 74, 80, 62, '#7a4a35'], [216, 82, 68, 48, '#5d3a2c'],
        [236, 90, 10, 40, '#6d4636'], [256, 90, 10, 40, '#6d4636'],
        [0, 140, 360, 14, '#6e5233'], [0, 154, 360, 116, '#7c6a4d'], [0, 154, 360, 4, '#665740'],
        [30, 166, 26, 10, '#5e4f39'], [70, 174, 26, 10, '#5e4f39'], [110, 168, 26, 10, '#5e4f39'],
        [270, 34, 44, 46, '#f4c14a'], [284, 48, 18, 18, '#e0a838'],
        [290, 176, 60, 34, '#1e2226'], [300, 168, 40, 8, '#1e2226'],
        [288, 204, 10, 22, '#1e2226'], [344, 204, 10, 22, '#1e2226'],
        [296, 178, 12, 16, '#33383d']
      ]));
    },
    /* 04 1992 名片社：玻璃推拉门 + 红金门头 + 圆挂钟 + 纸箱 */
    cardshop: function (t) {
      return bg(null, R([
        [0, 0, 360, 270, '#c4b493'], [0, 0, 360, 26, '#a5946f'],
        [0, 26, 360, 34, '#5d4a30'], [70, 30, 220, 26, '#3a3026'],
        [0, 60, 360, 4, '#4a3d2c'],
        [30, 70, 140, 170, '#9fb3bd'], [44, 80, 112, 150, '#c2d3da'],
        [30, 70, 140, 5, '#6d7e88'], [96, 70, 5, 170, '#6d7e88'],
        [200, 70, 130, 170, '#9fb3bd'], [214, 80, 102, 150, '#c2d3da'],
        [200, 70, 130, 5, '#6d7e88'], [262, 70, 5, 170, '#6d7e88'],
        [180, 66, 20, 20, '#e8e2d0'], [184, 70, 12, 12, '#f7f3e2'],
        [184, 70, 2, 12, '#8d8065'], [190, 75, 6, 2, '#8d8065'],
        [320, 100, 26, 40, '#a5946f'], [320, 130, 26, 4, '#8d7c5e'],
        [322, 76, 22, 22, '#bfae8a'],
        [0, 240, 360, 30, '#7a6a4d']
      ]) + tag(180, 49, 16, '#e34a33', 'middle', t));
    },
    /* 05 2003 人才市场：钢架 + 红金横幅 + 编号展位板 + 人群剪影 */
    market: function (t) {
      return bg(null, R([
        [0, 0, 360, 270, '#dfe6ea'], [0, 0, 360, 26, '#cdd7dd'],
        [0, 26, 360, 6, '#b8c4cb'], [180, 26, 6, 30, '#8d99a4'], [60, 26, 6, 30, '#8d99a4'], [300, 26, 6, 30, '#8d99a4'],
        [20, 64, 90, 96, '#3e6a96'], [20, 64, 90, 8, '#2e527a'], [20, 64, 8, 96, '#2e527a'], [102, 64, 8, 96, '#2e527a'],
        [44, 80, 14, 10, '#e8e2d0'], [66, 80, 14, 10, '#e8e2d0'],
        [130, 64, 90, 96, '#4a7aa8'], [130, 64, 90, 8, '#3a5f88'], [130, 64, 8, 96, '#3a5f88'], [212, 64, 8, 96, '#3a5f88'],
        [154, 80, 14, 10, '#e8e2d0'], [176, 80, 14, 10, '#e8e2d0'],
        [250, 64, 90, 96, '#3e6a96'], [250, 64, 90, 8, '#2e527a'], [250, 64, 8, 96, '#2e527a'], [332, 64, 8, 96, '#2e527a'],
        [274, 80, 14, 10, '#e8e2d0'], [296, 80, 14, 10, '#e8e2d0'],
        [40, 20, 280, 24, '#b5442e'], [40, 20, 280, 4, '#8e3421'], [40, 40, 280, 4, '#8e3421'],
        [0, 160, 360, 110, '#8d99a4'], [0, 160, 360, 5, '#7a8792'],
        [300, 108, 12, 52, '#3c4650'], [318, 104, 12, 56, '#3c4650'], [336, 110, 11, 50, '#3c4650'],
        [302, 102, 8, 8, '#2e3740'], [320, 98, 8, 8, '#2e3740'], [338, 104, 7, 8, '#2e3740'],
        [30, 112, 10, 44, '#3c4650'], [46, 108, 10, 48, '#3c4650'],
        [32, 106, 8, 8, '#2e3740'], [48, 102, 8, 8, '#2e3740']
      ]) + tag(180, 37, 13, '#f2e2c4', 'middle', t));
    },
    /* 06 集团大楼：大理石柱 + 顶灯光晕 + 绿箭头闸机 + 落地玻璃幕墙 */
    tower: function () {
      return bg(null, R([
        [0, 0, 360, 270, '#d9cba8'], [0, 0, 360, 30, '#c6b78f'],
        [0, 30, 360, 8, '#a8905a'],
        [160, 34, 40, 10, '#f2ecd4'], [164, 36, 32, 6, '#fffbe8'],
        [20, 44, 60, 170, '#e8dfc8'], [90, 44, 60, 170, '#e8dfc8'],
        [16, 44, 6, 170, '#c9a84a'], [86, 44, 6, 170, '#c9a84a'], [156, 44, 6, 170, '#c9a84a'],
        [250, 44, 90, 170, '#b8cbd8'], [258, 52, 74, 154, '#d5e2ea'],
        [170, 60, 70, 100, '#efe7d2'],
        [176, 130, 14, 84, '#8d8262'], [196, 130, 14, 84, '#8d8262'], [216, 130, 14, 84, '#8d8262'],
        [180, 126, 44, 6, '#a8945e'], [186, 120, 32, 8, '#4a7a4e'],
        [0, 214, 360, 56, '#c3b48c'], [0, 214, 360, 5, '#a8945e'],
        [0, 30, 360, 3, '#8f7a44']
      ]));
    },
    /* 06b 大堂内侧（刷卡后）：闸机近景 */
    towerIn: function () {
      return bg(null, R([
        [0, 0, 360, 270, '#e2d6b4'], [0, 0, 360, 30, '#cdbf99'],
        [0, 30, 360, 6, '#a8905a'],
        [40, 44, 120, 160, '#cfdde6'], [52, 54, 96, 140, '#dfeaf1'],
        [220, 44, 110, 160, '#cfdde6'], [232, 54, 86, 140, '#dfeaf1'],
        [176, 80, 8, 130, '#6d7a86'], [186, 80, 8, 130, '#6d7a86'],
        [176, 108, 18, 8, '#4d5862'],
        [180, 100, 10, 6, '#6ae06a'],
        [0, 216, 360, 54, '#c3b48c'], [0, 216, 360, 5, '#a8945e'],
        [150, 56, 60, 16, '#3e5a74']
      ]));
    },
    /* 06c 玻璃内侧转身看：大面积玻璃 + 六人剪影位 */
    towerGlass: function () {
      return bg(null, R([
        [0, 0, 360, 270, '#2f3a44'], [0, 0, 360, 26, '#28313a'],
        [0, 26, 360, 6, '#1e262d'],
        [10, 40, 340, 180, '#42566a'], [18, 48, 324, 164, '#54708a'],
        [30, 56, 60, 148, '#5d7d99'], [110, 56, 60, 148, '#5d7d99'], [190, 56, 60, 148, '#5d7d99'], [270, 56, 60, 148, '#5d7d99'],
        [0, 224, 360, 46, '#39434d'], [0, 224, 360, 5, '#2e3740'],
        [170, 34, 20, 8, '#c9a84a']
      ]));
    },
    /* 07 便民窗口：磨砂防弹玻璃 + 传声孔 + LED 屏 + 高到离谱的红意见箱 */
    hall: function (t) {
      return bg(null, R([
        [0, 0, 360, 270, '#d3dde3'], [0, 0, 360, 28, '#bcc9d1'],
        [0, 28, 360, 5, '#9fb0bb'],
        [30, 44, 130, 120, '#b9cdd8'], [40, 54, 110, 100, '#d3e2ea'],
        [30, 44, 130, 5, '#8ca0ad'],
        [88, 92, 16, 16, '#a5b3bd'], [92, 96, 8, 8, '#5c6670'],
        [200, 44, 130, 120, '#b9cdd8'], [210, 54, 110, 100, '#d3e2ea'],
        [200, 44, 130, 5, '#8ca0ad'],
        [252, 92, 16, 16, '#a5b3bd'], [256, 96, 8, 8, '#5c6670'],
        [150, 36, 64, 18, '#1e262d'],
        [0, 170, 360, 100, '#a5b3bd'], [0, 170, 360, 5, '#8fa0ab'],
        [318, 34, 26, 22, '#b5442e'], [318, 30, 26, 4, '#8e3421'], [330, 56, 2, 6, '#5c6670'],
        [322, 40, 18, 4, '#8e3421'], [322, 46, 18, 3, '#8e3421']
      ]) + tag(182, 49, 9, '#6ae06a', 'middle', t));
    },
    /* 08 岗亭：暮色写字楼灯窗 + 亭窗框 + 红白道闸 + 完整黑色像素轿车 */
    booth: function () {
      return bg(null, R([
        [0, 0, 360, 270, '#33404d'], [0, 0, 360, 26, '#2b3641'],
        [0, 26, 360, 5, '#1f2831'],
        [10, 40, 150, 180, '#3d4d5c'], [20, 50, 130, 160, '#4d6072'],
        [28, 58, 50, 40, '#6d8496'], [92, 58, 50, 40, '#6d8496'], [28, 106, 50, 40, '#6d8496'], [92, 106, 50, 40, '#6d8496'],
        [34, 64, 38, 30, '#f7e9b0'], [98, 64, 38, 30, '#f7e9b0'], [34, 112, 38, 30, '#f7e9b0'], [98, 112, 38, 30, '#f7e9b0'],
        [186, 88, 130, 10, '#33383d'],
        [182, 96, 138, 44, '#1e2226'],
        [194, 96, 28, 24, '#5d7d99'], [270, 96, 28, 24, '#5d7d99'],
        [200, 100, 12, 14, '#262a30'],
        [188, 140, 28, 22, '#1e2226'], [292, 140, 28, 22, '#1e2226'],
        [190, 96, 6, 12, '#ffd98a'], [426, 96, 0, 0, '#ffd98a'],
        [0, 208, 360, 62, '#39434d'], [0, 208, 360, 5, '#2e3740'],
        [168, 196, 160, 8, '#c2452e'],
        [168, 196, 20, 8, '#e8e2d0'], [206, 196, 20, 8, '#e8e2d0'], [244, 196, 20, 8, '#e8e2d0'], [282, 196, 20, 8, '#e8e2d0'],
        [160, 202, 12, 14, '#8d99a4']
      ]));
    },
    /* v08 出租屋：暖台灯 + 夜窗 + 单人床 + 小桌（第4集《换回小熊》） */
    home: function () {
      return bg(null, R([
        [0, 0, 360, 270, '#3a3444'], [0, 0, 360, 26, '#322c3a'],
        [0, 26, 360, 5, '#2a2432'],
        [24, 44, 110, 130, '#463f54'], [34, 54, 90, 110, '#57506a'],
        [42, 62, 70, 90, '#2e2938'], [48, 70, 26, 34, '#8fa3b8'], [86, 70, 22, 34, '#6d8496'], /* 窗外夜色与远处灯窗 */
        [52, 76, 8, 8, '#f7e9b0'], [90, 80, 6, 6, '#c9d4e0'],
        [176, 56, 16, 6, '#c9a84a'], [178, 62, 4, 26, '#8a6a44'], [186, 62, 4, 26, '#8a6a44'], /* 吊灯 */
        [166, 88, 36, 60, 'rgba(255,224,150,.14)'],
        [0, 196, 360, 74, '#4a4256'], [0, 196, 360, 5, '#3a3344'],
        [232, 130, 92, 66, '#6e5233'], [232, 130, 92, 8, '#8a6a44'], [238, 138, 80, 30, '#e8dcc0'], [238, 138, 80, 4, '#cfc3a4'], /* 床+被 */
        [238, 170, 12, 26, '#55402a'], [306, 170, 12, 26, '#55402a'],
        [70, 150, 96, 8, '#8a6a44'], [78, 158, 8, 38, '#6e5233'], [150, 158, 8, 38, '#6e5233'], /* 小桌 */
        [92, 128, 22, 22, PAPER], [95, 132, 16, 1, C.gray], [95, 136, 12, 1, C.gray], /* 桌上简历 */
        [120, 126, 10, 18, '#2e2c38'], [122, 128, 6, 12, '#9fc2d8'] /* 手机 */
      ]));
    },
    /* v08 长途车站：售票窗 + 时刻表牌 + 排队栏杆 + 长凳（第7集《车开了，手机亮了》） */
    station: function () {
      return bg(null, R([
        [0, 0, 360, 270, '#4a5560'], [0, 0, 360, 26, '#3e4854'],
        [0, 26, 360, 5, '#2e3740'],
        [16, 44, 128, 130, '#5d6d7a'], [26, 54, 108, 110, '#71879a'],
        [36, 62, 40, 60, '#8fa3b8'], [92, 62, 34, 60, '#8fa3b8'], /* 售票玻璃 */
        [52, 96, 12, 10, '#5c6670'], [56, 100, 4, 4, '#39434d'], /* 传声孔 */
        [180, 40, 150, 44, '#2e3740'], [190, 50, 130, 24, '#43505c'], /* 时刻表牌 */
        [196, 56, 44, 3, '#9fc2d8'], [196, 62, 60, 3, '#5c7488'], [262, 56, 40, 3, '#9fc2d8'], [262, 62, 52, 3, '#5c7488'],
        [186, 96, 138, 8, '#555e66'], [196, 104, 8, 44, '#555e66'], [296, 104, 8, 44, '#555e66'], /* 排队栏杆 */
        [210, 104, 4, 4, '#e8c34a'], [262, 104, 4, 4, '#e8c34a'],
        [0, 200, 360, 70, '#5c6670'], [0, 200, 360, 5, '#4a525c'],
        [24, 168, 110, 10, '#8a6a44'], [30, 178, 8, 22, '#6e5233'], [120, 178, 8, 22, '#6e5233'], /* 长凳 */
        [150, 150, 60, 90, 'rgba(255,236,170,.10)'] /* 售票窗暖光 */
      ]));
    }
  };

  function bgById(id, t) { var f = BGS[id]; return f ? f(t) : ''; }

  /* ══════════════ 三、实物桌面道具 ══════════════ */
  var PAPER = C.paper, PAPER2 = '#d9cdb0';

  /* 证件照：8×10（s 为放大倍数）。第五幕抽出的第一份简历与第七幕屏幕淘汰卡共用同一张脸 */
  function idphoto(x, y, s) {
    var u = s || 1;
    function p(dx, dy, w, h, c) { return [x + dx * u, y + dy * u, w * u, h * u, c]; }
    return R([
      p(0, 0, 8, 10, '#cfdbe6'),
      p(1, 1, 6, 2, C.black),
      p(1, 3, 6, 3, C.skin),
      p(2, 4, 1, 1, '#262233'), p(5, 4, 1, 1, '#262233'),
      p(0, 6, 8, 4, '#3a4656')
    ]);
  }

  var PROPS = {
    /* 简历：加粗重点行 + 两道红线 + 卷角（字样由 story 传入 detail 行显示） */
    resume: function () {
      return svg('0 0 36 24', RO([
        [7, 2, 22, 20, PAPER], [8, 6, 20, 2, C.ink],
        [8, 9, 20, 1, C.red], [8, 11, 20, 1, C.red],
        [9, 14, 16, 1, C.gray], [9, 16, 12, 1, C.gray],
        [27, 2, 3, 4, '#cfc3a4'], [28, 3, 2, 2, '#b3a483']
      ]), { cls: 'px-svg' });
    },
    water: function () {
      return svg('0 0 36 24', RO([
        [12, 4, 12, 16, '#dfe8ee'], [13, 8, 10, 10, C.water], [13, 16, 10, 2, '#8fb4c4'],
        [12, 4, 12, 2, '#c8d4dc'], [11, 20, 14, 2, '#c8d4dc']
      ]), { cls: 'px-svg' });
    },
    /* 测试题：fold 竖折八道垂下；open 展开显折痕 + 半个鞋印 */
    test: function (s) {
      if (s === 'open') {
        return svg('0 0 36 24', RO([
          [3, 2, 30, 20, PAPER], [4, 2, 28, 2, '#cfc3a4'],
          [7, 4, 1, 16, PAPER2], [12, 4, 1, 16, PAPER2], [17, 4, 1, 16, PAPER2], [22, 4, 1, 16, PAPER2], [27, 4, 1, 16, PAPER2],
          [5, 6, 6, 1, C.gray], [5, 9, 6, 1, C.gray], [14, 6, 6, 1, C.gray], [19, 9, 6, 1, C.gray],
          [28, 16, 4, 3, C.gray2], [29, 18, 3, 2, C.gray2]
        ]), { cls: 'px-svg' });
      }
      return svg('0 0 36 24', RO([
        [12, 2, 12, 20, PAPER], [13, 2, 10, 1, '#cfc3a4'],
        [13, 5, 10, 1, PAPER2], [13, 8, 10, 1, PAPER2], [13, 11, 10, 1, PAPER2], [13, 14, 10, 1, PAPER2], [13, 17, 10, 1, PAPER2]
      ]), { cls: 'px-svg' });
    },
    brush: function () {
      return svg('0 0 36 24', RO([
        [16, 2, 4, 12, C.wood], [16, 2, 4, 2, '#e8e2d0'],
        [14, 14, 8, 4, C.ink], [15, 18, 6, 2, C.ink], [17, 20, 2, 2, C.black],
        [10, 20, 16, 2, '#3a352c']
      ]), { cls: 'px-svg' });
    },
    /* 小木牌：default 三块空白平放（无字防剧透）/ written 落墨「收·学·徒」/ hung 挂上门梁。
       t 含全角空格（'收　学　徒'）：先去掉所有空白再逐字取，修旧版 charAt 取到空格的 bug */
    plaque: function (s, t) {
      var a = s === 'hung', w = s === 'written';
      var n = s === 'w1' ? 1 : s === 'w2' ? 2 : (w || a ? 3 : 0); /* 闯关版：干活段逐块写，w1/w2 为中间态 */
      var chars = (t || '').replace(/\s+/g, '');
      var xs = a ? [8, 18, 28] : [7, 18, 29];
      var ys = a ? 12 : 17;
      return svg('0 0 36 24', RO((a ? [
        [17, 1, 2, 4, '#54432b'],
        [4, 5, 8, 10, C.wood], [14, 5, 8, 10, C.wood], [24, 5, 8, 10, C.wood],
        [4, 5, 8, 1, C.wood3], [14, 5, 8, 1, C.wood3], [24, 5, 8, 1, C.wood3]
      ] : [
        [3, 10, 8, 10, C.wood], [14, 10, 8, 10, C.wood], [25, 10, 8, 10, C.wood],
        [3, 10, 8, 1, C.wood3], [14, 10, 8, 1, C.wood3], [25, 10, 8, 1, C.wood3]
      ])) + (n > 0
        ? tag(xs[0], ys, 3, C.ink, 'middle', n >= 1 ? chars.charAt(0) : '') +
          tag(xs[1], ys, 3, C.ink, 'middle', n >= 2 ? chars.charAt(1) : '') +
          tag(xs[2], ys, 3, C.ink, 'middle', n >= 3 ? chars.charAt(2) : '')
        : ''), { cls: 'px-svg' });
    },
    /* 旧牌：字朝下（空白木纹）/ revealed 翻出铭牌 / back 背面刻着上一位留的话（t1=那句话） */
    oldplaque: function (s, t1, t2) {
      var rev = s === 'revealed';
      var back = s === 'back';
      return svg('0 0 36 24', RO([
        [17, 1, 2, 3, '#54432b'],
        [8, 4, 20, 14, rev ? C.wood : back ? '#7a5c3a' : C.wood2],
        [8, 4, 20, 2, rev ? C.wood2 : back ? '#5d4a30' : '#5d4a30'],
        [10, 18, 16, 2, rev ? C.wood3 : '#4a3c28'],
        rev ? [12, 8, 2, 8, '#54432b'] : [0, 0, 0, 0, '#54432b'],
        rev ? [17, 8, 2, 8, '#54432b'] : [0, 0, 0, 0, '#54432b'],
        rev ? [22, 8, 2, 8, '#54432b'] : [0, 0, 0, 0, '#54432b'],
        back ? [10, 10, 16, 1, '#5d4a30'] : [0, 0, 0, 0, '#5d4a30']
      ]) + tag(18, 13, 3, rev ? C.ink : C.wood2, 'middle', rev ? t2 : '') +
        (back && t1 ? tag(18, 12.6, 1.8, '#2e2418', 'middle', t1) : ''), { cls: 'px-svg' });
    },
    /* 课本：default 刚包好书皮 / letter 夹进通知书（米色信封边 + 红邮戳，书角平了） */
    book: function (s) {
      if (s === 'letter') {
        return svg('0 0 36 24', RO([
          [7, 4, 22, 16, '#4a7a9a'], [9, 8, 18, 10, PAPER], [12, 4, 4, 16, C.red],
          [10, 9, 13, 6, '#e2d4b0'], [10, 9, 13, 1, '#c9b888'],
          [10, 12, 5, 1, '#c9b888'], [15, 10, 1, 3, '#c9b888'], /* 封口盖折示意 */
          [19, 10, 3, 3, C.red] /* 红色小邮戳 */
        ]), { cls: 'px-svg' });
      }
      return svg('0 0 36 24', RO([
        [7, 4, 22, 16, '#4a7a9a'], [9, 8, 18, 10, PAPER], [12, 4, 4, 16, C.red],
        [11, 10, 14, 1, C.gray], [11, 13, 14, 1, C.gray], [11, 16, 9, 1, C.gray],
        [7, 4, 3, 3, '#3a5f7a'] /* 翘起的书角 */
      ]), { cls: 'px-svg' });
    },
    /* 草帽：default 扣在桌上 / lifted 掀起一角，底下半露磨卷边的小书与铅笔示意（无任何字） */
    strawhat: function (s) {
      if (s === 'lifted') {
        return svg('0 0 36 24', RO([
          [10, 2, 18, 3, C.straw], [12, 5, 14, 4, C.straw], [14, 9, 10, 3, '#c9a84e'],
          [12, 5, 14, 1, '#c9a84e'], [17, 0, 4, 2, '#c9a84e'], /* 掀起上移的帽子 */
          [6, 13, 12, 8, '#4a7a9a'], [7, 14, 10, 6, PAPER], [7, 15, 8, 1, C.gray], [7, 17, 6, 1, C.gray],
          [6, 13, 3, 2, '#3a5f7a'], /* 磨卷边的书角 */
          [21, 15, 7, 2, C.gold], [28, 15, 2, 2, C.wood2], [20, 15, 1, 2, C.ink] /* 铅笔示意 */
        ]), { cls: 'px-svg' });
      }
      return svg('0 0 36 24', RO([
        [6, 14, 24, 4, C.straw], [10, 8, 16, 7, C.straw], [12, 5, 12, 4, '#c9a84e'],
        [10, 12, 16, 2, '#8a6a44'], [16, 2, 4, 3, '#c9a84e']
      ]), { cls: 'px-svg' });
    },
    gate: function (s) {
      var o = s === 'open';
      return svg('0 0 36 24', RO(o ? [
        [4, 2, 4, 20, C.wood2], [28, 2, 4, 20, C.wood2],
        [8, 3, 7, 18, C.wood], [15, 4, 5, 16, C.wood2]
      ] : [
        [4, 2, 4, 20, C.wood2], [28, 2, 4, 20, C.wood2],
        [8, 3, 20, 4, C.wood], [8, 9, 20, 4, C.wood], [8, 15, 20, 4, C.wood]
      ]), { cls: 'px-svg' });
    },
    /* 黑金名片：印刷工 / 总经理（烫金） */
    namecard: function (s, t1, t2) {
      var gm = s === 'gm';
      return svg('0 0 36 24', RO([
        [6, 6, 24, 14, gm ? '#3a3026' : '#4a4038'], [7, 7, 22, 11, gm ? '#2e2620' : '#3a332c'],
        [9, 9, 18, 7, gm ? C.gold : PAPER],
        [10, 9, 4, 1, gm ? '#7a5c14' : C.gray]
      ]) + tag(18, 14.5, 3.4, gm ? '#5a430e' : C.ink, 'middle', gm ? t2 : t1), { cls: 'px-svg' });
    },
    /* 皮转椅：正面 / turn1 turn2 侧转半圈两角度（椅背偏一侧、座面变窄）/ spun 背面（转身） */
    chair: function (s) {
      if (s === 'turn1' || s === 'turn2') {
        var bx = s === 'turn1' ? 8 : 20; /* 椅背偏向左 / 右 */
        return svg('0 0 36 24', RO([
          [bx, 2, 8, 12, '#4a3020'], [bx + 1, 3, 6, 9, '#5d3f28'],
          [12, 14, 12, 3, '#3a2818'], [17, 17, 2, 4, '#6d767f'], [13, 20, 10, 2, '#555e66']
        ]), { cls: 'px-svg' });
      }
      var b = s === 'spun';
      return svg('0 0 36 24', RO([
        [10, 2, 16, 12, '#4a3020'], [11, 3, 14, 9, b ? '#3d2a1c' : '#5d3f28'],
        [12, 14, 12, 3, '#3a2818'], [17, 17, 2, 4, '#6d767f'], [13, 20, 10, 2, '#555e66']
      ]), { cls: 'px-svg' });
    },
    /* 老式座机：螺旋线；fall 被拽歪；ring 听筒旁两道铃声弧线 */
    landline: function (s) {
      var f = s === 'fall', r = s === 'ring';
      return svg('0 0 36 24', RO([
        f ? [14, 6, 16, 10, '#8d3a2a'] : [10, 8, 16, 10, '#8d3a2a'],
        f ? [15, 7, 14, 8, '#a54d3a'] : [11, 9, 14, 8, '#a54d3a'],
        [12, 10, 4, 3, PAPER], [f ? 26 : 20, 11, 4, 3, PAPER],
        f ? [8, 4, 6, 6, '#54432b'] : [4, 14, 6, 4, '#54432b'],
        [2, 18, 6, 1, '#6d5a3a'], [2, 20, 6, 1, '#6d5a3a'], [2, 19, 6, 1, '#8a6a44']
      ]) + (r ? R([ /* 两道铃声弧线（阶梯像素示意） */
        [6, 3, 2, 1, '#555e66'], [5, 4, 1, 1, '#555e66'], [4, 5, 1, 1, '#555e66'], [3, 6, 1, 1, '#555e66'], [3, 7, 1, 1, '#555e66'],
        [9, 4, 1, 1, '#555e66'], [8, 5, 1, 1, '#555e66'], [7, 6, 1, 1, '#555e66'], [6, 7, 1, 1, '#555e66']
      ]) : ''), { cls: 'px-svg' });
    },
    bike: function () {
      return svg('0 0 36 24', RO([
        [4, 14, 8, 8, 'none'], [5, 15, 6, 6, '#555e66'], [24, 15, 6, 6, '#555e66'],
        [10, 10, 14, 2, '#7a3a2a'], [16, 6, 2, 6, '#7a3a2a'], [12, 5, 8, 2, '#7a3a2a'],
        [10, 12, 16, 1, '#3e454c'], [22, 12, 4, 2, '#3e454c']
      ]), { cls: 'px-svg' });
    },
    /* 手写招聘牌：桌面 / held 举起 */
    signboard: function (s, t) {
      var h = s === 'held';
      return svg('0 0 36 24', RO([
        h ? [17, 1, 2, 5, '#54432b'] : [6, 18, 4, 4, '#54432b'],
        h ? [5, 5, 26, 14, C.paper2] : [4, 6, 28, 14, C.paper2],
        [5, 6, 26, 2, '#b3a483']
      ]) + tag(18, h ? 14 : 15, 4, C.ink, 'middle', t), { cls: 'px-svg' });
    },
    /* 简历堆：整摞 / picked 抽出第一份（竖版立起，带第五幕证件照）/ filled 顶上写了字 */
    stack: function (s) {
      var y = s === 'picked' ? 8 : 6;
      var out = RO([
        [8, y + 2, 20, 3, PAPER2], [9, y - 1, 18, 3, PAPER],
        [10, y - 4, 16, 3, PAPER],
        s === 'filled' ? [11, y - 5, 14, 1, C.red] : [10, 0, 0, 0, PAPER],
        [10, y + 4, 16, 1, '#b3a483']
      ]);
      if (s === 'picked') { /* 抽出的那份立在堆旁：竖版纸面 + 证件照（第七幕屏幕同款） */
        out += RO([[24, 2, 10, 16, PAPER], [25, 2, 8, 1, '#cfc3a4']]) + idphoto(25, 3, 1) +
          R([[25, 14, 8, 1, C.gray], [25, 16, 5, 1, C.gray]]);
      }
      if (s === 'pending') { /* 待定：一份单独立在堆旁（带证件照），顶上一道黄色待定条，无叉无勾 */
        out += RO([[24, 2, 10, 16, PAPER], [25, 2, 8, 1, '#cfc3a4']]) + idphoto(25, 3, 1) +
          R([[25, 14, 8, 1, C.gray], [25, 16, 5, 1, C.gray]]) +
          RO([[23, 0, 12, 2, C.yellow]]);
      }
      return svg('0 0 36 24', out, { cls: 'px-svg' });
    },
    pen: function () {
      return svg('0 0 36 24', RO([
        [8, 11, 18, 3, '#2e2c38'], [26, 11, 3, 3, C.gold],
        [29, 11, 3, 3, '#2e2c38'], [6, 12, 2, 1, C.gold]
      ]), { cls: 'px-svg' });
    },
    /* 挂绳工牌：front 出入证 / scan 绿闪 / back 翻面红字 */
    badge: function (s, t1, t2) {
      var back = s === 'back', scan = s === 'scan';
      return svg('0 0 36 24', RO([
        [16, 0, 1, 6, C.blue], [19, 0, 1, 6, C.blue],
        [16, 0, 4, 1, C.blue],
        back ? [10, 6, 16, 16, '#dfe8ee'] : [12, 6, 12, 16, '#dfe8ee'],
        back ? [11, 7, 14, 2, '#b8c8d4'] : [12, 6, 12, 2, '#b8c8d4'],
        back ? [11, 9, 14, 12, '#e2d4d0'] : [13, 8, 10, 10, C.white],
        scan ? [22, 8, 3, 3, C.ledGreen] : [0, 0, 0, 0, C.ledGreen]
      ]) + (back
        ? tag(18, 13, 2.4, C.red, 'middle', t2 ? t2.split('　')[0] : '') + tag(18, 17.5, 2.4, C.red, 'middle', t2 ? t2.split('　')[1] : '')
        : tag(18, 14, 3.4, C.inkSoft, 'middle', t1)), { cls: 'px-svg' });
    },
    /* 红章付费收据：default 正面小章 / slam 翻面红章朝外、整张微微歪斜 */
    receipt: function (s, t) {
      if (s === 'slam') {
        return svg('0 0 36 24', RO([
          [9, 4, 20, 17, PAPER2], /* 歪斜错位的底纸 */
          [10, 3, 19, 17, PAPER], [10, 3, 19, 2, '#cfc3a4'],
          [14, 7, 10, 9, '#d06a50'], [15, 8, 8, 7, '#e07a5a'], [17, 10, 4, 3, '#b5442e'] /* 红章朝外 */
        ]), { cls: 'px-svg' });
      }
      return svg('0 0 36 24', RO([
        [8, 3, 20, 18, PAPER], [8, 3, 20, 2, '#cfc3a4'],
        [11, 7, 14, 1, C.gray], [11, 10, 14, 1, C.gray], [11, 13, 9, 1, C.gray],
        [21, 15, 4, 4, '#d06a50']
      ]) + tag(12, 6, 3.4, C.inkSoft, 'start', t), { cls: 'px-svg' });
    },
    /* 手机：default 熄屏待机（第六幕）/ photo 头像换成工牌照（对话气泡）/ lit 屏幕亮、
       头像换回小熊（第八幕零食袋同款配色）+ 橙色转账卡。转账文字走 story 台词，不上图 */
    phone: function (s) {
      var photo = s === 'photo', lit = s === 'lit';
      var out = RO([
        [13, 3, 10, 18, '#2e2c38'],
        [14, 4, 8, 14, lit ? '#e8f2f8' : photo ? '#d8ecf6' : '#9fc2d8'],
        [14, 5, 8, 5, photo || lit ? '#f4f9fc' : '#c2dcea'],
        [17, 19, 2, 1, '#555e66']
      ]);
      if (photo) { /* 微信对话：我的头像=工牌照（蓝卡浅条），绿泡是我、白泡是爸 */
        out += R([
          [20, 6, 2, 2, '#7ba7c9'], [20, 7, 2, 1, '#e8f0f6'],
          [15, 9, 4, 2, '#95d09a'],
          [15, 12, 3, 2, '#fdfbf4'], [16, 13, 2, 1, '#b9c4cc']
        ]);
      }
      if (lit) { /* 头像换回小熊 + 转账卡片 */
        out += R([
          [19, 6, 3, 3, C.yellow], [19, 6, 1, 1, '#8a5a33'], [21, 6, 1, 1, '#8a5a33'],
          [19, 7, 3, 2, '#8a5a33'], [20, 8, 1, 1, '#c8996a'],
          [14, 10, 8, 3, '#f2a03d'], [15, 11, 6, 1, '#f8c88a'],
          [15, 14, 3, 2, '#fdfbf4'], [16, 15, 2, 1, '#b9c4cc']
        ]);
      }
      if (s === 'group') { /* 亮屏群聊：标题栏 + 左右交替气泡（我方绿、对方白，不写字） */
        out += R([
          [14, 4, 8, 2, '#3e5a74'], [15, 4, 4, 1, '#5a7d9a'],
          [15, 7, 4, 2, '#fdfbf4'], [16, 10, 4, 2, '#95d09a'],
          [15, 13, 4, 2, '#fdfbf4'], [16, 16, 3, 1, '#95d09a']
        ]);
      }
      if (s === 'bear') { /* 头像换回小熊的聊天页：小熊头像 + 「好」那一条白泡（不写字） */
        out += R([
          [19, 6, 3, 3, C.yellow], [19, 6, 1, 1, '#8a5a33'], [21, 6, 1, 1, '#8a5a33'],
          [19, 7, 3, 2, '#8a5a33'], [20, 8, 1, 1, '#c8996a'],
          [15, 10, 4, 2, '#fdfbf4'], [16, 13, 3, 1, '#95d09a']
        ]);
      }
      return svg('0 0 36 24', out, { cls: 'px-svg' });
    },
    /* 第七幕正式工牌：default 背面朝上（无字，防剧透）/ front 翻面——两行字由 story 传入 */
    staffcard: function (s, t1) {
      var front = s === 'front';
      var line = front && t1 ? t1.split('　') : null;
      return svg('0 0 36 24', RO(front ? [
        [16, 0, 1, 5, C.blue], [19, 0, 1, 5, C.blue], [16, 0, 4, 1, C.blue],
        [15, 3, 6, 2, '#8d99a4'],
        [10, 5, 16, 17, '#f4f8fb'], [10, 5, 16, 3, C.blue], [10, 7, 16, 1, '#2e4a6e'],
        [11, 10, 5, 6, '#cfdbe6'], [12, 11, 3, 1, C.black], [12, 12, 3, 2, C.skin], [11, 14, 5, 2, '#3a4656']
      ] : [
        [16, 0, 1, 5, C.blue], [19, 0, 1, 5, C.blue], [16, 0, 4, 1, C.blue],
        [15, 3, 6, 2, '#8d99a4'],
        [10, 5, 16, 17, '#dfe8ee'], [11, 7, 14, 2, '#b8c8d4'],
        [12, 12, 10, 1, '#c9d3dc'], [12, 15, 7, 1, '#c9d3dc']
      ]) + (front && line
        ? tag(21.5, 12.8, 2.1, C.blue, 'middle', line[0]) + tag(21.5, 16, 2.4, C.ink, 'middle', line[1] || '')
        : ''), { cls: 'px-svg' });
    },
    /* 第七幕电脑：AI 招聘助手。default 规则未选（空勾选框）/ checked 规则启用（绿勾+红线）/
       rejected 本人简历淘汰：第五幕同款证件照滑进屏幕底部的淘汰堆，红叉盖在卡上 */
    monitor: function (s) {
      var chk = s === 'checked', rej = s === 'rejected';
      var out = RO([
        [13, 21, 10, 2, '#3e454c'], [16, 18, 4, 3, '#3e454c'], [5, 2, 26, 17, '#2e2c38']
      ]);
      if (rej) {
        out += R([
          [7, 4, 22, 12, '#dfe8ee'],
          [9, 4, 18, 12, '#fdfbf4'], [10, 4, 16, 1, '#cfc3a4']
        ]) + idphoto(10, 5, 1) +
          R([
            [20, 6, 6, 1, C.gray], [20, 8, 6, 1, C.gray], [20, 10, 5, 1, C.gray],
            [21, 5, 1, 1, C.red], [22, 6, 1, 1, C.red], [23, 7, 1, 1, C.red], [24, 8, 1, 1, C.red],
            [24, 5, 1, 1, C.red], [23, 6, 1, 1, C.red], [22, 7, 1, 1, C.red], [21, 8, 1, 1, C.red],
            [7, 14, 22, 1, '#d9cdb0'], [7, 15, 22, 1, '#cbbb96']
          ]);
      } else {
        out += R([
          [7, 4, 22, 12, '#dfe8ee'],
          [7, 4, 22, 3, '#3e5a74'],
          [9, 5, 1, 1, C.led], [11, 5, 1, 1, C.yellow], [13, 5, 1, 1, C.ledGreen],
          [8, 8, 13, 2, '#fdfbf4'], [9, 8, 2, 2, '#cfdbe6'], [12, 8, 7, 1, C.gray],
          [8, 11, 13, 2, '#fdfbf4'], [9, 11, 2, 2, '#cfdbe6'], [12, 11, 7, 1, C.gray],
          [7, 14, 22, 2, '#c6d4de'],
          [8, 14, 2, 2, chk ? C.ledGreen : '#eef3f7']
        ]) + (chk
          ? R([[9, 14, 1, 1, '#f2efe6'], [8, 15, 1, 1, '#f2efe6'], [11, 14, 12, 1, C.red2]])
          : R([[11, 14, 12, 1, '#8d99a4']])) +
          R([[26, 17, 1, 1, C.ledGreen]]);
      }
      return svg('0 0 36 24', out, { cls: 'px-svg' });
    },
    /* 陶瓷茶杯：冒热气 / lift 端起 */
    teacup: function (s) {
      var lift = s === 'lift';
      return svg('0 0 36 24', RO([
        lift ? [13, 6, 10, 8, C.white] : [13, 10, 10, 8, C.white],
        lift ? [12, 5, 12, 2, '#d8d4c8'] : [12, 9, 12, 2, '#d8d4c8'],
        lift ? [23, 8, 3, 4, '#d8d4c8'] : [23, 12, 3, 4, '#d8d4c8'],
        [15, lift ? 7 : 11, 6, 4, '#c88a4a'],
        lift ? [14, 2, 1, 2, '#c9d4da'] : [15, 5, 1, 3, '#c9d4da'],
        lift ? [17, 1, 1, 3, '#c9d4da'] : [18, 4, 1, 3, '#c9d4da'],
        lift ? [20, 2, 1, 2, '#c9d4da'] : [21, 5, 1, 3, '#c9d4da'],
        lift ? [11, 0, 0, 0, C.white] : [11, 19, 14, 2, '#b9ac90']
      ]), { cls: 'px-svg' });
    },
    /* 登记簿：合着 / open 两页 */
    ledger: function (s) {
      var o = s === 'open';
      return svg('0 0 36 24', RO([
        o ? [5, 6, 12, 14, '#8a5a33'] : [8, 5, 20, 14, '#8a5a33'],
        o ? [19, 6, 12, 14, '#8a5a33'] : [9, 6, 18, 12, PAPER],
        o ? [6, 7, 11, 12, PAPER] : [0, 0, 0, 0, PAPER],
        o ? [20, 7, 11, 12, PAPER] : [0, 0, 0, 0, PAPER],
        o ? [7, 9, 9, 1, C.gray] : [11, 9, 14, 1, C.gray],
        o ? [22, 9, 9, 1, C.gray] : [11, 12, 14, 1, C.gray],
        o ? [7, 12, 9, 1, C.gray] : [11, 15, 9, 1, C.gray]
      ]), { cls: 'px-svg' });
    },
    /* 红铁皮意见箱：up 高挂（吊链） / down 桌面 */
    mailbox: function (s, t) {
      var down = s === 'down';
      return svg('0 0 36 24', RO([
        down ? [11, 0, 0, 0, '#5c6670'] : [17, 0, 2, 5, '#5c6670'],
        [10, down ? 8 : 5, 16, 12, C.red],
        [10, down ? 8 : 5, 16, 2, C.red2],
        [15, down ? 8 : 5, 6, 2, '#5a2018'],
        [12, down ? 12 : 9, 12, 1, '#e8b0a0'],
        [13, down ? 16 : 12, 10, 3, '#d06a50']
      ]) + (down ? '' : tag(18, 17, 3, '#f2e2c4', 'middle', t)), { cls: 'px-svg' });
    },
    newspaper: function () {
      return svg('0 0 36 24', RO([
        [5, 8, 26, 10, PAPER2], [6, 6, 24, 10, PAPER],
        [8, 8, 9, 5, C.gray], [19, 8, 9, 1, C.inkSoft], [19, 10, 9, 1, C.inkSoft],
        [8, 14, 20, 1, C.gray], [8, 16, 16, 1, C.gray]
      ]), { cls: 'px-svg' });
    },
    /* 第八幕简历：双下划线 + 右上立体卷角；flat 抹平 */
    resume8: function (s) {
      var flat = s === 'flat';
      return svg('0 0 36 24', RO([
        [7, 2, 22, 20, PAPER], [9, 6, 18, 2, C.ink],
        [10, 10, 18, 1, C.red], [10, 12, 18, 1, C.red],
        [10, 16, 14, 1, C.gray], [10, 18, 10, 1, C.gray]
      ].concat(flat ? [] : [[26, 2, 3, 3, '#b3a483'], [27, 3, 2, 2, '#8d8065']])), { cls: 'px-svg' });
    },
    /* 对讲机：off / on 亮绿灯 / out 递出 / back 收回 */
    walkie: function (s) {
      var on = s === 'on' || s === 'out';
      var out = s === 'out';
      return svg('0 0 36 24', RO([
        [out ? 18 : 12, 2, 2, 6, '#555e66'],
        out ? [18, 8, 12, 12, '#2e2c38'] : [12, 7, 12, 14, '#2e2c38'],
        out ? [19, 9, 10, 10, '#3e3c48'] : [13, 8, 10, 10, '#3e3c48'],
        on ? [out ? 25 : 19, out ? 10 : 9, 3, 2, C.ledGreen] : [0, 0, 0, 0, C.ledGreen],
        [out ? 20 : 14, out ? 20 : 18, 8, 1, '#555e66'],
        [out ? 20 : 14, out ? 22 : 20, 8, 1, '#555e66']
      ]), { cls: 'px-svg' });
    },
    /* 长卷车辆登记表：卷着 / out 展开递出 / folded 叠成一小摞（三四层，边角对齐） */
    form: function (s) {
      if (s === 'folded') {
        return svg('0 0 36 24', RO([
          [10, 13, 16, 3, PAPER2], [11, 10, 14, 3, PAPER], [12, 7, 12, 3, PAPER2], [13, 4, 10, 3, PAPER],
          [13, 4, 10, 1, '#cfc3a4'], [12, 7, 12, 1, '#cfc3a4'], [11, 10, 14, 1, '#cfc3a4']
        ]), { cls: 'px-svg' });
      }
      var o = s === 'out';
      return svg('0 0 36 24', RO([
        o ? [6, 8, 22, 10, PAPER] : [13, 6, 10, 12, PAPER],
        o ? [6, 8, 22, 2, '#cfc3a4'] : [13, 6, 10, 2, '#cfc3a4'],
        o ? [8, 12, 18, 1, C.gray] : [14, 9, 8, 1, PAPER2],
        o ? [8, 15, 14, 1, C.gray] : [14, 12, 8, 1, PAPER2],
        o ? [26, 6, 6, 14, PAPER2] : [17, 2, 2, 4, '#b3a483']
      ]), { cls: 'px-svg' });
    },
    /* 红色立体抬杆键 */
    polekey: function (s) {
      var p = s === 'press';
      return svg('0 0 36 24', RO([
        [10, 16, 16, 5, '#3e454c'], [11, 15, 14, 2, '#555e66'],
        p ? [13, 10, 10, 5, '#d06a50'] : [13, 6, 10, 10, C.red],
        [13, 6, 10, 2, '#e07a5a'], [15, 8, 6, 4, '#e8896a']
      ]), { cls: 'px-svg' });
    },
    /* 黄色小熊图案零食袋（像素小熊脸） */
    cookies: function () {
      return svg('0 0 36 24', RO([
        [8, 4, 20, 17, C.yellow], [8, 4, 20, 3, '#f2d878'], [8, 18, 20, 3, '#c9a838'],
        [14, 8, 8, 7, '#8a5a33'], [14, 7, 2, 2, '#8a5a33'], [19, 7, 2, 2, '#8a5a33'],
        [16, 10, 4, 2, '#5c3d22'], [16, 12, 3, 2, '#5c3d22'],
        [10, 4, 3, 3, '#f2d878'], [23, 4, 3, 3, '#f2d878']
      ]), { cls: 'px-svg' });
    },
    /* ── v0.9 闯关干活层的像素画（玩法道具；登记状态由 story 传入，纸面不写字） ── */
    /* 过闸分拣的小车：reg 已登记（绿牌）/ no 没登记（红牌），一眼可辨 */
    wcar: function (s) {
      var no = s === 'no';
      return svg('0 0 36 24', RO([
        [4, 10, 26, 8, no ? '#6d5540' : '#3e5a74'], [6, 11, 22, 5, no ? '#7d6450' : '#4a6d8c'],
        [10, 5, 12, 6, no ? '#7d6450' : '#4a6d8c'], [12, 6, 8, 3, no ? '#8d7460' : '#5a7d9a'],
        [8, 17, 5, 5, '#262a30'], [22, 17, 5, 5, '#262a30'],
        [9, 18, 3, 3, '#555e66'], [23, 18, 3, 3, '#555e66'],
        [27, 11, 5, 3, no ? '#e07a5a' : C.ledGreen]
      ]), { cls: 'px-svg' });
    },
    /* 筛简历分拣的简历卡：default 普通卡 / me 证件照是小许（自己筛自己那一件） */
    wresume: function (s) {
      var me = s === 'me';
      var out = RO([
        [6, 2, 24, 20, PAPER], [7, 3, 22, 2, '#cfc3a4'],
        [9, 6, 7, 9, '#cfdbe6'], [10, 7, 5, 2, C.black], [10, 9, 5, 3, C.skin], [10, 10, 1, 1, '#262233'], [13, 10, 1, 1, '#262233'], [9, 12, 7, 3, '#3a4656'],
        [18, 7, 11, 1, C.ink], [18, 10, 11, 1, C.gray], [18, 13, 9, 1, C.gray],
        [9, 17, 16, 1, C.gray], [9, 19, 12, 1, C.gray]
      ]);
      if (me) out += R([[5, 1, 26, 22, 'rgba(232,195,74,.0)'], [5, 1, 2, 22, C.gold], [29, 1, 2, 22, C.gold]]);
      return svg('0 0 36 24', out, { cls: 'px-svg' });
    },
    /* 分拣两侧的摞：分对一件长高一点（高度由样式缩放） */
    wstack: function (s) {
      var r = s === 'r';
      return svg('0 0 36 24', RO([
        [r ? 18 : 4, 12, 14, 10, PAPER2], [r ? 20 : 6, 9, 12, 3, PAPER], [r ? 19 : 5, 6, 13, 3, PAPER2],
        [r ? 21 : 7, 3, 11, 3, PAPER],
        [r ? 21 : 7, 3, 11, 1, '#cfc3a4']
      ]), { cls: 'px-svg' });
    },
    /* 底气（命）：full 满心 / empty 空心 */
    life: function (s) {
      var f = s !== 'empty', col = f ? C.red : '#5c6670';
      return svg('0 0 14 12', RO([
        [2, 2, 4, 2, col], [8, 2, 4, 2, col], [1, 3, 12, 4, col],
        [2, 7, 10, 2, col], [4, 9, 6, 1, col], [6, 10, 2, 1, col]
      ].concat(f ? [[6, 3, 2, 2, '#e07a5a']] : [])), { cls: 'px-svg' });
    },
    /* 大图章砸下（干完一段活） */
    stamp: function () {
      return svg('0 0 36 24', RO([
        [14, 1, 8, 3, '#5c6670'], [16, 4, 4, 5, '#555e66'],
        [7, 9, 22, 11, C.red], [7, 9, 22, 3, '#d06a50'], [8, 10, 20, 9, '#e07a5a'],
        [11, 13, 14, 2, '#b5442e'], [14, 16, 8, 1, '#b5442e']
      ]), { cls: 'px-svg' });
    },
    /* 教学件的手指提示 */
    finger: function () {
      return svg('0 0 18 12', sprite([
        '...............ff.',
        '..............fff.',
        '.............fffff',
        '............ffffff',
        '...ff.......ffffff',
        '..ffff.....ffffff.',
        '..ffffffffffffff..',
        '..fffffffffffffff.',
        '..ffffffffffffff..',
        '..fffff...........',
        '..ffff............',
        '..fff.............'
      ].join('/'), { f: C.skin }, 0, 0), { cls: 'px-svg' });
    },
    /* 时机段的标记（沿轨道扫的那个）：brush 笔锋 / sign 牌子 / pen 笔 */
    wmarker: function (s) {
      if (s === 'sign') return PROPS.signboard('held', '');
      if (s === 'pen') return PROPS.pen();
      return PROPS.brush();
    },
    /* v0.9 guard 皮：巡楼的制服大个子（正面脸 / 背面后脑勺），远端三成轨道背对你 */
    guard: function (s) {
      var front = [
        '....uuuuuuuuuuuu....',
        '..uuuuuuuuuuuuuuuu..',
        '..uuuuuuGGGuuuuuu...',
        '..uuuuuuuuuuuuuu....',
        '..hffffffffffffh....',
        '..hfweffffffewfh....',
        '..hffffffffffffh....',
        '..hfffffmmfffffh....',
        '..hffffffffffffh....',
        '..nnnnnnnnnnnnnn....',
        '..nnnnnngnnnnnnn....',
        '..fnnnnnnnnnnnnf....',
        '..fnnnnnnnnnnnnf....',
        '..nnnnnnnnnnnnnn....',
        '..nnnnnnnnnnnnnn....',
        '..nnnnnnnnnnnnnn....',
        '..dddd....dddd......'
      ].join('/');
      var back = [
        '....uuuuuuuuuuuu....',
        '..uuuuuuuuuuuuuuuu..',
        '..uuuuuuGGGuuuuuu...',
        '..uuuuuuuuuuuuuu....',
        '..hhhhhhhhhhhhhh....',
        '..hhhhhhhhhhhhhh....',
        '..hhhhhhhhhhhhhh....',
        '..hhhhhhhhhhhhhh....',
        '..hhhhhhhhhhhhhh....',
        '..nnnnnnnnnnnnnn....',
        '..nnnnnnnnnnnnnn....',
        '..fnnnnnnnnnnnnf....',
        '..fnnnnnnnnnnnnf....',
        '..nnnnnnnnnnnnnn....',
        '..nnnnnnnnnnnnnn....',
        '..nnnnnnnnnnnnnn....',
        '..dddd....dddd......'
      ].join('/');
      return person(s === 'back' ? back : front, { u: '#2e3d50', G: '#d8a844', n: '#3a4c60', g: '#e8c34a', d: '#1d242b' });
    },
    /* v08 中介合同：default 盖着红章的合同纸（首薪行由 story 的 detail 展示，纸面不写字） */
    contract: function () {
      return svg('0 0 36 24', RO([
        [8, 3, 20, 18, PAPER], [8, 3, 20, 2, '#cfc3a4'],
        [10, 7, 14, 1, C.ink], [10, 10, 16, 1, C.gray], [10, 12, 16, 1, C.gray], [10, 14, 12, 1, C.gray],
        [11, 18, 6, 2, '#b9c4cc'], [24, 17, 1, 3, '#b9c4cc'], /* 两处空白签名栏 */
        [22, 5, 5, 5, '#d06a50'], [23, 6, 3, 3, '#e07a5a'] /* 红章 */
      ]), { cls: 'px-svg' });
    },
    /* v08 车票：default 时刻表前的空票根 / bought 已购（班次由 story 的 tag 传入） */
    ticket: function (s, t1) {
      var b = s === 'bought';
      return svg('0 0 36 24', RO([
        [7, 7, 22, 11, b ? '#f2e6c8' : '#d9cdb0'], [7, 7, 22, 2, b ? '#c9b888' : '#b3a483'],
        [12, 7, 1, 11, b ? '#c9b888' : '#b3a483'], /* 撕票线 */
        b ? [14, 10, 10, 2, C.ink] : [0, 0, 0, 0, C.ink],
        b ? [14, 14, 7, 1, '#8a6a44'] : [0, 0, 0, 0, '#8a6a44'],
        b ? [24, 10, 3, 5, C.red] : [0, 0, 0, 0, C.red]
      ]) + (b && t1 ? tag(19, 11.6, 2.2, C.ink, 'middle', t1) : ''), { cls: 'px-svg' });
    },
    /* v08 残页四块（拼图用）：p1–p4 各是一角撕边纸，带铅笔线，不含任何字 */
    torn: function (s) {
      var shapes = {
        p1: [[3, 3, 14, 9], [4, 11, 8, 3]],
        p2: [[19, 2, 13, 10], [24, 11, 6, 3]],
        p3: [[4, 15, 12, 6]],
        p4: [[20, 14, 12, 7], [28, 10, 4, 5]]
      };
      var parts = shapes[s] || shapes.p1;
      var out = '';
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        out += R([[p[0], p[1], p[2], p[3], PAPER], [p[0], p[1], p[2], 1, '#cfc3a4']]);
      }
      return svg('0 0 36 24', out, { cls: 'px-svg' });
    },
    /* v08 拼好的方案残页组：gap 缺第一栏（撕边）/ gapmsg 撕边带铅笔字（t1=上一位留的话） */
    proof: function (s, t1) {
      var msg = s === 'gapmsg' && t1;
      var out = RO([
        [3, 3, 30, 18, PAPER], [3, 3, 30, 2, '#cfc3a4'],
        [5, 6, 6, 13, '#d9cdb0'], [12, 6, 6, 13, PAPER2], [19, 6, 6, 13, PAPER2], /* 三栏字迹示意 */
        [26, 6, 6, 13, PAPER],
        [26, 6, 6, 2, '#cfc3a4'],
        [5, 6, 6, 1, C.gray], [5, 9, 5, 1, C.gray], [12, 9, 5, 1, C.gray], [19, 10, 5, 1, C.gray], [27, 10, 4, 1, C.gray],
        [26, 12, 6, 7, '#e8dcc0'] /* 第一栏缺口（撕边） */
      ]);
      if (msg) out += tag(29, 16.5, 1.6, '#4a5a8a', 'middle', t1); /* 撕边上的铅笔字（可读的最小字号） */
      return svg('0 0 36 24', out, { cls: 'px-svg' });
    }
  };

  function prop(kind, state, t1, t2) {
    var f = PROPS[kind];
    return f ? f(state, t1, t2) : '';
  }

  /* ══════════════ 四、热区 / UI 图标 / 大手 / 小门 / 海报 ══════════════ */
  function hotspot(id) {
    if (id === 'hand') {
      return svg('0 0 20 24', sprite(
        [
          '....ffffffff....',
          '...fffffffffff..',
          '..ffff.ff.ffff..',
          '..ff...ff...f...',
          '..fffffffffff...',
          '...fffffffff....',
          '....fffffff.....',
          '....fffffff.....',
          '....fffffff.....',
          '....fffffff.....',
          '....fffffff.....',
          '....fffffff.....'
        ].join('/'),
        { f: C.skin }
      ), { cls: 'px-svg' });
    }
    if (id === 'behind') {
      /* 回头/转身折返箭头 ↩：水平不倾斜，一眼看懂「转身」 */
      return svg('0 0 16 12', sprite(
        [
          '....aa........',
          '...aaa........',
          '..aaaaaaaaaa..',
          '.aaaaaaaaaaaa.',
          '..aaaaaaaaaaa.',
          '...aaa.....aa.',
          '....aa.....aa.',
          '..........aaa.',
          '...aaaaaaaaa..',
          '...aaaaaaaa...'
        ].join('/'),
        { a: '#ffffff' }, 1, 1
      ), { cls: 'px-svg' });
    }
    return '';
  }
    /* 单色像素 UI 图标（静音键用，居中充满 viewBox） */
  function icon(name) {
    if (name === 'sound') {
      return svg('0 0 14 12', sprite(
        [
          '....kk......',
          '...kkk......',
          '..kkkk..w...',
          '..kkkk.w.w..',
          '..kkkk.w.w.w',
          '..kkkk.w.w.w',
          '..kkkk.w.w..',
          '..kkkk..w...',
          '...kkk......',
          '....kk......'
        ].join('/'),
        { k: C.white, w: '#dce6ec' }, 1, 1
      ), { cls: 'px-svg' });
    }
    if (name === 'muted') {
      return svg('0 0 14 12', sprite(
        [
          '....kk......',
          '...kkk......',
          '..kkkk......',
          '..kkkk.r..r.',
          '..kkkk..rr..',
          '..kkkk..rr..',
          '..kkkk.r..r.',
          '..kkkk......',
          '...kkk......',
          '....kk......'
        ].join('/'),
        { k: C.white, r: C.led }, 1, 1
      ), { cls: 'px-svg' });
    }
    if (name === 'log') { /* 像素小本子：封皮 + 三道浅色行线（台词回看键） */
      return svg('0 0 14 12', sprite(
        [
          '...kkkkkkkk..',
          '...kkkkkkkk..',
          '...kwkkwkkk..',
          '...kkkkkkkk..',
          '...kwkkwkkk..',
          '...kkkkkkkk..',
          '...kwkkwkkk..',
          '...kkkkkkkk..',
          '...kkkkkkkk..',
          '...kkkkkkkk..'
        ].join('/'),
        { k: C.white, w: '#9aa3ad' }, 1, 1
      ), { cls: 'px-svg' });
    }
    if (name === 'close') { /* 像素叉号（抽屉关闭键） */
      return svg('0 0 14 12', sprite(
        [
          '.kk......kk..',
          '..kk....kk...',
          '...kk..kk....',
          '....kkkk.....',
          '.....kk......',
          '....kkkk.....',
          '...kk..kk....',
          '..kk....kk...',
          '.kk......kk..',
          '.............'
        ].join('/'),
        { k: C.white }, 1, 1
      ), { cls: 'px-svg' });
    }
    return '';
  }
    /* 片尾微光小门剪影 */
  function door() {
    return svg('0 0 34 52', RO([
      [4, 2, 26, 48, '#3a4a58'], [7, 5, 20, 45, '#496073'],
      [8, 6, 2, 43, '#ffd98a'], [24, 6, 2, 43, '#ffd98a'],
      [9, 12, 16, 3, 'rgba(255,217,138,.55)'], [9, 26, 16, 3, 'rgba(255,217,138,.55)'],
      [7, 47, 20, 3, '#ffd98a'],
      [2, 0, 30, 3, 'rgba(255,217,138,.16)']
    ]), { cls: 'px-svg' });
  }
  function hand() {
    return svg('0 0 20 14', sprite(
      '.ffffffffff..../ffffffffff...../ff.f.f.f.ff..../ffffffffffff.../fffffffffffff../.ffffffffff..../..ffffffff...../..ffffffff.....',
      { f: C.skin }
    ), { cls: 'px-hand' });
  }
  /* 标题主视觉：像素小许背手站桌前，望向门缝透光的门 */
  function poster() {
    return bg('0 0 120 160', R([
      /* 房间与墙 */
      [0, 0, 120, 160, '#232b34'], [0, 0, 120, 12, '#1d242b'],
      [0, 12, 120, 3, '#2a333d'],
      /* 地板与踢脚线 */
      [0, 116, 120, 4, '#161c22'], [0, 120, 120, 40, '#2e3844'],
      [14, 130, 92, 2, '#28313b'], [14, 142, 92, 2, '#28313b'], [14, 152, 92, 2, '#28313b'],
      /* 门（画面中右）：门框、门板、透光门缝与光晕 */
      [64, 18, 44, 100, '#3a4a58'], [68, 22, 36, 94, '#496073'],
      [68, 22, 36, 3, '#567186'],
      [69, 34, 34, 3, 'rgba(255,217,138,.55)'], [69, 52, 34, 3, 'rgba(255,217,138,.55)'],
      [101, 24, 2, 92, '#ffd98a'], [69, 24, 2, 92, '#ffd98a'],
      [68, 114, 36, 3, '#ffd98a'],
      [61, 18, 3, 100, 'rgba(255,217,138,.18)'], [105, 18, 3, 100, 'rgba(255,217,138,.18)'],
      [61, 12, 48, 7, 'rgba(255,217,138,.10)'],
      /* 门内透出的光洒在地板上 */
      [66, 120, 40, 5, 'rgba(255,217,138,.30)'], [60, 126, 50, 5, 'rgba(255,217,138,.16)'],
      [52, 132, 62, 6, 'rgba(255,217,138,.08)'],
      /* 桌子（前景）：桌面 + 桌腿 + 桌上的简历 */
      [10, 118, 56, 7, '#3d3327'], [10, 118, 56, 2, '#55483a'],
      [14, 125, 5, 20, '#332a20'], [56, 125, 5, 20, '#332a20'],
      [30, 112, 14, 6, PAPER], [31, 114, 12, 1, C.ink], [31, 116, 9, 1, C.red],
      /* 小许背影：站姿全身（放大居中），面向门 */
      [40, 58, 18, 12, C.black],
      [42, 52, 14, 8, C.black],
      [39, 70, 20, 30, '#2e2c38'], [39, 70, 20, 4, '#3a3846'],
      [36, 72, 4, 20, '#2e2c38'], [58, 72, 4, 20, '#2e2c38'],
      [41, 100, 7, 22, '#26242e'], [51, 100, 7, 22, '#26242e'],
      [41, 122, 7, 2, '#1a1820'], [51, 122, 7, 2, '#1a1820'],
      /* 门口光晕照在小许轮廓上 */
      [58, 58, 1, 62, 'rgba(255,217,138,.28)']
    ]));
  }

  /* ══════════════ 导出 ══════════════ */
  return {
    __spriteGrids: function () { return GRID_LOG.slice(); },
    bg: bgById,
    actor: actor,
    prop: prop,
    hotspot: hotspot,
    icon: icon,
    door: door,
    hand: hand,
    poster: poster
  };
})();
