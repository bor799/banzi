/* 《我就想找个班上》通用播放引擎 v0.9 闯关版 —— 数据契约驱动
 * 节拍：scene / line / aside / chapter / act / choice / slap / puzzle / work；可选字段 sound / when / key·value / actor / caption / set / auto。
 * 零剧情台词、零剧幕文案；画面与文字全部由 window.STORY（数据）+ window.ART（像素绘库）+ window.PLAY（玩法）驱动。
 * 三条可玩线共用 beginAct 播放流程：STORY.new（特别篇七集，默认入口）/ STORY.acts（原八幕）/ STORY.extras（番外），
 * 由 campaign（'new' | 'main'）区分；各自的进度、幕录解锁与片尾行为独立记账。
 * 原八幕第 8 次 slap 仍是抹平特例；特别篇与番外的拍桌始终是普通拍桌。
 * v0.9 新增：干活节拍（op:'work'，PLAY 两动作：分拣 sort / 时机 time）、底气 3 颗（错扣回补、见底进失败卡）、
 *   失败卡（你活到了第 N 集 / 再来一次从没撑住的那段重开 / 回家）、过场卡（撑过去了）、最远纪录（jiu09-farthest）、
 *   群聊 auto 连播（打完按字数停留后自动下一句，点一下立即快进）、打字机 30ms、切集像素擦除转场、道具落位与选项弹出。
 * choice 带 key 时记录 picked[key]=value，供 when 条件节拍跨集呼应；跳集/重开时 picked 清空（「再看一集」也清空，二刷即二周目）。
 * v0.8 保留：拼图节拍、回合计数胶囊、留句记忆、片尾分享卡与纪实卡、段目三组与重置本机记录。
 */
(function () {
  'use strict';

  var S = window.STORY, A = window.ART, PLAY = window.PLAY || null;
  var NX = S.new || null;    // 特别篇整包（七集）；本版必然存在
  var NR = NX && NX.rules ? NX.rules : null; // 闯关规则（底气息数/失败卡/过场卡文案）
  var TYPE_MS = 30;          // 打字机每字间隔（v0.9：45 → 30）
  var SLAP_COUNT = 8;        // 原八幕第 8 次拍桌是抹平特例
  var FINALE_REPLAY_ACT = 5; // 原八幕「再看一幕」回到第六幕（下标 5）

  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), scene = $('scene'), actors = $('actors'),
      propsBox = $('props'), hint = $('hint'), handbox = $('handbox'),
      dialog = $('dialog'), whoEl = $('who'), textEl = $('text'), tapEl = $('tap'),
      choices = $('choices'), slapwrap = $('slapwrap'), slapbtn = $('slapbtn'),
      finale = $('finale'), filmtitle = $('filmtitle'), finaleArt = $('finale-art'), fbtns = $('fbtns'),
      titleScreen = $('title-screen'), titleArt = $('title-art'), filmname = $('filmname'), filmSub = $('film-sub'),
      btnStart = $('btn-start'), btnReplay = $('btn-replay'), btnEnd = $('btn-end'),
      muteBtn = $('mute'), hudNum = $('hud-num'), hudPlace = $('hud-place'),
      hudFill = $('hud-fill'), hud = $('hud'), deskEl = $('desk'), chromeMeta = $('theme-color-meta'),
      hotspot = $('hotspot'), lightbox = $('lightbox'), crowd = $('crowd'),
      lbArt = $('lb-art'), lbLabel = $('lb-label'), lbDetail = $('lb-detail'), lbTip = $('lb-tip'),
      caption = $('caption'), captionTime = $('caption-time'), captionPlace = $('caption-place'),
      logBtn = $('log-btn'), btnMenu = $('btn-menu'),
      sheet = $('sheet'), sheetMask = $('sheet-mask'), sheetCard = $('sheet-card'),
      sheetTitle = $('sheet-title'), sheetClose = $('sheet-close'),
      sheetBody = $('sheet-body'), sheetFoot = $('sheet-foot'),
      roundPill = $('round-pill'), puzzle = $('puzzle'), puzzleGrid = $('puzzle-grid'),
      puzzleSheet = $('puzzle-sheet'), puzzleTip = $('puzzle-tip'),
      share = $('share'), shareBody = $('share-body'),
      docs = $('docs'), docsBody = $('docs-body'),
      filmChallenge = $('film-challenge'), btnShare = $('btn-share'), btnDocs = $('btn-docs'),
      filmFarthest = $('film-farthest'), hearts = $('hearts'),
      work = $('work'), failcard = $('failcard'), fcBrand = $('fc-brand'), fcLine = $('fc-line'), fcBye = $('fc-bye'),
      fcRetry = $('fc-btn-retry'), fcHome = $('fc-btn-home'),
      passcard = $('passcard'), pcStamp = $('pc-stamp'), pcText = $('pc-text'),
      wipe = $('wipe');

  /* ── 运行状态 ── */
  var actIdx = -1, queue = [], qi = 0;
  var slapTotal = 0;              // 已发生的拍桌次数
  var typing = null;              // 打字机句柄
  var typingText = '';            // 正在打的完整句
  var phase = 'title';            // title / play / act / choice / slap / transition / finale / puzzle
  var currentSlap = null;         // 待触发的 slap 节拍
  var MUTED_KEY = 'jiuclass-muted-v1'; // 必须先于 loadMuted() 赋值（var 只提升声明不提升赋值）
  var muted = loadMuted();        // 静音状态本地记忆（隐私模式/file:// 下取不到就默认开声）
  var propStates = {};            // 本幕道具实物状态 { propId: state }
  var curActor = '';              // 当前出场像素小人
  var curBg = '';                 // 当前实景
  var lastActAt = 0;              // 上一次完成必点动作的时刻（揭晓保护期用）
  var nudgeTimer = null;          // 误点引导抖动回收定时器
  var captionTimer = null;        // 切幕字卡淡出定时器
  var wantStreet = false;         // 片尾街车环境声是否应恢复
  var pressedEl = null;           // 当前按压器械（.prop / button / #hotspot）
  var extraKey = null;            // 番外进行中的 key（null = 三个 campaign 之一）
  var picked = {};                // 整局选择记忆 { choiceKey: value }（幕中跨集保留，跳集/重开清空）
  var actLog = [];                // 本幕已播台词日志（回看抽屉用）
  var propDefs = {};              // 本幕道具原始定义（inspect/tapSound/pressFx）
  var speakingEl = null;          // 正在「说话」的实物道具（cast 值为 #道具id）
  var sheetOpen = false;          // 底部抽屉是否展开
  var sheetMode = '';             // log / menu
  var sheetTimer = null;          // 抽屉收起动画结束后再 hidden 的定时器
  var pillReady = false;          // 字卡胶囊是否已包好
  var camp = 'new';               // campaign：'new'（特别篇七集，默认）/ 'main'（原八幕）
  var roundLeft = -1;             // 本集剩余回合（act.rounds 启用；<0 表示本集没有回合制）
  var puzzleLeft = 0;             // 拼图剩余未拼的残页数
  var resetArmed = false;         // 重置按钮的两段确认态
  var resetTimer = null;

  /* ── v0.9 闯关状态：底气 / 干活层 / 失败与重开 / 最远纪录 ── */
  var lives = 0;                  // 本集剩余底气（0 = 该集没有干活段，不显示）
  var lifeGuardUntil = 0;         // 扣完一颗后的保护期时间戳，不连扣
  var workBeat = null;            // 当前 work 节拍（重开时要用）
  var workCtrl = null;            // PLAY 控制器
  var workSnap = null;            // 进干活段前的现场快照（重开时恢复：队列/选择/回合）
  var autoTimer = null;           // 群聊 auto 连播的定时器

  /* ── 上一位玩家留的话（特别篇的跨局记忆）：
     启动时先快照本机已存的句子为 lwPrev（本局用来回显「上一个」），
     本局第七集再留的句子实时写 lwCur 并入库，下一次启动才会变成 lwPrev。 ── */
  var LW_KEY = 'jiu09-lastwords';
  var FAR_KEY = 'jiu09-farthest'; // 闯关最远进度（第几集）
  var lwPrev = (function () {
    try { return (window.localStorage && window.localStorage.getItem(LW_KEY)) || ''; } catch (e) { return ''; }
  })();
  var lwCur = '';                 // 本局留的句子（分享卡用）

  /* ── 静音记忆：localStorage 一律 try/catch，隐私模式与 file:// 取不到不报错 ── */
  function loadMuted() {
    try {
      if (window.localStorage && typeof window.localStorage.getItem === 'function') {
        return window.localStorage.getItem(MUTED_KEY) === '1';
      }
    } catch (e) {}
    return false;
  }
  function saveMuted() {
    try {
      if (window.localStorage && typeof window.localStorage.setItem === 'function') {
        window.localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
      }
    } catch (e) {}
  }

  /* ── 本机记录：localStorage 一律 try/catch，键名统一前缀 jiu09-（按 campaign 分账；与线上 v0.8 的 jiu08- 互不影响） ── */
  var SEEN_KEYS = { main: 'jiu09-seen-main', new: 'jiu09-seen-new' };
  var DONE_KEYS = { main: 'jiu09-done-main', new: 'jiu09-done-new' };
  var EX_KEY = 'jiu09-extras';
  var SAVE_KEY = 'jiu09-episode-start';
  // 记录每一集开场前的选择，续玩只重做当前一集，不继承这集失败后的操作。
  function readSave() {
    try {
      var data = JSON.parse(storeGet(SAVE_KEY) || '{}');
      if (data && Array.isArray(data.entries)) return data;
    } catch (e) {}
    return { entries: [] };
  }
  function checkpoint(i) {
    var save = readSave();
    save.current = i + 1;
    save.entries[i] = picked;
    storeSet(SAVE_KEY, JSON.stringify(save));
  }
  function continueAt() {
    var n = readSave().current;
    if (n === undefined) n = campDone('new') ? 0 : farthestOf();
    return NX && Number.isInteger(n) && n > 0 && n <= NX.acts.length ? n : 0;
  }
  function restoreChoices(i) {
    var entry = readSave().entries[i];
    return i > 0 && entry && typeof entry === 'object' ? entry : {};
  }
  var RESET_KEYS = [SAVE_KEY, SEEN_KEYS.main, SEEN_KEYS.new, DONE_KEYS.main, DONE_KEYS.new, EX_KEY, LW_KEY, FAR_KEY];
  function storeGet(k) {
    try {
      if (window.localStorage && typeof window.localStorage.getItem === 'function') {
        return window.localStorage.getItem(k);
      }
    } catch (e) {}
    return null;
  }
  function storeSet(k, v) {
    try {
      if (window.localStorage && typeof window.localStorage.setItem === 'function') {
        window.localStorage.setItem(k, v);
      }
    } catch (e) {}
  }
  function loadSeen(c) { // 某条线已看过的幕（下标数组）
    try { var v = JSON.parse(storeGet(SEEN_KEYS[c || camp]) || '[]'); if (Array.isArray(v)) return v; } catch (e) {}
    return [];
  }
  function markSeen(i) {
    var a = loadSeen(camp);
    if (a.indexOf(i) < 0) { a.push(i); storeSet(SEEN_KEYS[camp], JSON.stringify(a)); }
  }
  function campDone(c) { return storeGet(DONE_KEYS[c || camp]) === '1'; }
  function markDone() { storeSet(DONE_KEYS[camp], '1'); }
  function markExtra(key) {
    try {
      var v = JSON.parse(storeGet(EX_KEY) || '{}');
      v[key] = 1;
      storeSet(EX_KEY, JSON.stringify(v));
    } catch (e) {}
  }
  function isExtraSeen(key) {
    try { var v = JSON.parse(storeGet(EX_KEY) || '{}'); return !!v[key]; } catch (e) { return false; }
  }
  function resetAll() { // 重置本机记录（保留静音偏好）：清掉三条线的进度与留句
    RESET_KEYS.forEach(function (k) {
      try {
        if (window.localStorage && window.localStorage.removeItem) window.localStorage.removeItem(k);
      } catch (e) {}
    });
    lwPrev = '';
    lwCur = '';
  }
  function refreshLwPrev() { // 开新局（开始/再看一集/段目跳集）时刷新「上一位」快照：
    lwPrev = storeGet(LW_KEY) || ''; // 上一局在第七集留的句子从此刻起生效（本局再留的要下局才被看到）
  }

  /* ── iOS 状态栏/机身配色跟随当前幕色调 ── */
  var CHROME = { retro: '#cbbb96', cool: '#2b3440', black: '#000000' };
  function setChrome(color) {
    if (document.body && document.body.style) document.body.style.backgroundColor = color;
    if (chromeMeta && chromeMeta.setAttribute) chromeMeta.setAttribute('content', color);
  }

  /* ── WebAudio 合成音效（iOS 必须在用户手势内首次创建/恢复） ── */
  var ac = null;
  function unlockSilent(ctx) { // WebKit 解锁：首次手势内同步播放 1 帧静音 buffer
    try {
      var b = ctx.createBuffer(1, 1, ctx.sampleRate);
      var src = ctx.createBufferSource();
      src.buffer = b;
      src.connect(ctx.destination);
      src.start(0);
    } catch (e) {}
  }
  function audio() {
    if (!ac) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try { ac = new Ctx(); unlockSilent(ac); } catch (e) { ac = null; }
      }
    }
    if (ac && ac.state !== 'running') { // iOS 切后台会挂起：每次调用兜底恢复
      try { ac.resume(); } catch (e) {}
    }
    return ac;
  }
  function blip(freq, dur, vol) { // 短促提示音（打字/点击/道具轻叩）
    if (muted) return;
    var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination);
    o.start(); o.stop(a.currentTime + dur);
  }
  function thud() { // 拍桌：低频噪声闷响
    if (muted) return;
    var a = audio(); if (!a) return;
    var len = a.sampleRate * 0.18, buf = a.createBuffer(1, len, a.sampleRate);
    var d = buf.getChannelData(0), i;
    for (i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = a.createBufferSource(); src.buffer = buf;
    var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180;
    var g = a.createGain(); g.gain.value = 0.9;
    src.connect(f).connect(g).connect(a.destination);
    src.start();
  }
  function gateBeep() { // 闸机「滴」：短促高频提示，与普通点击轻叩区分
    if (muted) return;
    var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = 2093;
    g.gain.setValueAtTime(0.14, a.currentTime);
    g.gain.setValueAtTime(0.14, a.currentTime + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.16);
    o.connect(g).connect(a.destination);
    o.start(); o.stop(a.currentTime + 0.18);
  }
  function tone(freq, dur, vol, type, delay) { // 单音（delay 秒后起，供多音音效排程）
    var a = audio(); if (!a) return;
    var t0 = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0); o.stop(t0 + dur);
  }
  function noiseHit(dur, ftype, freq, vol, delay) { // 滤波噪声片段（纸/木/门/电流的「材质」）
    var a = audio(); if (!a) return;
    var t0 = a.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(a.sampleRate * dur));
    var buf = a.createBuffer(1, len, a.sampleRate);
    var d = buf.getChannelData(0), i;
    for (i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = a.createBufferSource(); src.buffer = buf;
    var f = a.createBiquadFilter(); f.type = ftype; f.frequency.value = freq;
    var g = a.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination);
    src.start(t0);
  }
  function playSound(name) { // 命名音效库：未知名称退回普通轻叩；全部尊重静音键
    if (muted) return;
    try {
      switch (name) {
        case 'gate': gateBeep(); break;
        case 'paper': noiseHit(0.13, 'highpass', 1600, 0.4); break;
        case 'click': blip(1900, 0.03, 0.1); break;
        case 'wood': tone(170, 0.09, 0.28, 'triangle'); noiseHit(0.05, 'lowpass', 500, 0.25); break;
        case 'brush': noiseHit(0.2, 'lowpass', 900, 0.16); break;
        case 'bell': tone(1568, 0.5, 0.12); tone(2093, 0.4, 0.05); break;
        case 'spin': { // 由低到高的「呜」
          var a = audio();
          if (a) {
            var o = a.createOscillator(), g = a.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(180, a.currentTime);
            o.frequency.linearRampToValueAtTime(640, a.currentTime + 0.5);
            g.gain.setValueAtTime(0.08, a.currentTime);
            g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.55);
            o.connect(g).connect(a.destination);
            o.start(); o.stop(a.currentTime + 0.55);
          }
          break;
        }
        case 'drop': noiseHit(0.16, 'lowpass', 220, 0.8); noiseHit(0.04, 'bandpass', 1200, 0.3, 0.2); noiseHit(0.04, 'bandpass', 1000, 0.25, 0.32); break;
        case 'radio': noiseHit(0.22, 'bandpass', 1300, 0.3); noiseHit(0.22, 'bandpass', 1300, 0.22, 0.3); break;
        case 'reject': tone(880, 0.14, 0.14, 'square'); tone(587, 0.2, 0.14, 'square', 0.16); break;
        case 'wechat': tone(880, 0.12, 0.12); tone(1318, 0.16, 0.12, 'sine', 0.13); break;
        case 'door': noiseHit(0.18, 'lowpass', 160, 0.9); break;
        case 'horn': tone(415, 0.35, 0.14, 'sawtooth'); tone(554, 0.35, 0.12, 'sawtooth'); break;
        /* v0.9 闯关新音效：对、错、连对、图章、擦除转场、木头脆响（拍桌强化叠层） */
        case 'ok': tone(1320, 0.06, 0.1, 'square'); tone(1760, 0.08, 0.08, 'square', 0.05); break;
        case 'bad': tone(196, 0.14, 0.16, 'square'); noiseHit(0.08, 'lowpass', 300, 0.3); break;
        case 'streak': tone(1320, 0.05, 0.09, 'square'); tone(1568, 0.05, 0.09, 'square', 0.05); tone(2093, 0.08, 0.09, 'square', 0.1); break;
        case 'stamp': noiseHit(0.1, 'lowpass', 260, 0.85); tone(180, 0.08, 0.2, 'triangle', 0.01); blip(1500, 0.03, 0.08); break;
        case 'wipe': noiseHit(0.1, 'highpass', 900, 0.12); noiseHit(0.1, 'highpass', 1400, 0.1, 0.12); break;
        case 'crack': noiseHit(0.04, 'highpass', 2000, 0.35); tone(220, 0.05, 0.12, 'triangle'); break;
        case 'heart': tone(392, 0.1, 0.12, 'triangle'); tone(185, 0.14, 0.13, 'triangle', 0.09); break;
        default: blip(1500, 0.05, 0.05);
      }
    } catch (e) {}
  }
  var streetNode = null;
  function streetNoise(on) { // 片尾街车环境底噪
    if (!on) {
      if (streetNode) { try { streetNode.stop(); } catch (e) {} streetNode = null; }
      return;
    }
    if (muted) return;
    var a = audio(); if (!a) return;
    var buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    var d = buf.getChannelData(0), i;
    for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var src = a.createBufferSource(); src.buffer = buf; src.loop = true;
    var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
    var g = a.createGain(); g.gain.value = 0.05;
    src.connect(f).connect(g).connect(a.destination);
    src.start();
    streetNode = src;
  }

  /* ── 工具 ── */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function setEra(era) {
    stage.classList.remove('retro', 'cool');
    stage.classList.add(era === 'retro' ? 'retro' : 'cool');
    setChrome(CHROME[era === 'retro' ? 'retro' : 'cool']);
  }
  function setScene(id, tag) { // 实景切换
    if (!A || !id || id === curBg) return;
    curBg = id;
    scene.innerHTML = A.bg(id, tag);
    scene.classList.remove('mut');
    void scene.offsetWidth;
    scene.classList.add('mut');
  }
  function setActor(id) { // 出场像素小人（同人不再重绘，避免呼吸动画重启）
    if (!id || id === curActor) return;
    curActor = id;
    actors.innerHTML = A.actor(id);
    actors.classList.remove('talking');
  }
  function stopTalking() { actors.classList.remove('talking'); clearSpeaking(); }
  function actsNow() { // 当前 campaign 的幕数组：特别篇七集或原八幕
    return (camp === 'main' || !NX) ? S.acts : NX.acts;
  }
  function curActObj() { // 当前幕对象：特别篇/原八幕/番外，共用一套播放流程
    return extraKey ? S.extras[extraKey] : actsNow()[actIdx];
  }
  function whenOk(w) { // 条件节拍与条件选项共用的判断：{key,is} / {any:[...]} / {lwAny} / {lwNone}
    if (!w) return true;
    try {
      if (w.any && w.any.length) {
        for (var i = 0; i < w.any.length; i++) if (picked[w.any[i]] !== undefined) return true;
        return false;
      }
      if (w.lwAny) return !!lwPrev;
      if (w.lwNone) return !lwPrev;
      return picked[w.key] === w.is;
    } catch (e) { return false; }
  }
  function lwOf(text) { // %lw% 占位符 → 上一位玩家留的话；没有就退回特别篇默认句
    var v = lwPrev || (NX && NX.ui.lwDefault) || '';
    return String(text == null ? '' : text).replace(/%lw%/g, v);
  }
  function updateHud() {
    if (extraKey) { // 番外进行中：幕序位置显示 extraTag，进度条满格
      var ex = S.extras[extraKey];
      hudNum.textContent = S.ui.extraTag || '';
      hudPlace.textContent = (ex && ex.scene) ? (ex.scene.place || '') : '';
      hudFill.style.width = '100%';
      return;
    }
    var acts = actsNow();
    if (camp === 'main' || !NX) {
      hudNum.textContent = pad2(actIdx + 1) + '/' + pad2(acts.length);
    } else {
      hudNum.textContent = '第' + (actIdx + 1) + '集';
    }
    hudPlace.textContent = acts[actIdx] ? acts[actIdx].scene.place : '';
    hudFill.style.width = Math.round((actIdx + 1) / acts.length * 100) + '%';
  }
  function renderRoundPill() { // 回合计数胶囊（act.rounds 启用才有）
    if (!roundPill) return;
    var act = curActObj();
    if (extraKey || !act || !act.rounds || roundLeft < 0) {
      roundPill.hidden = true;
      if (dialog && dialog.classList) dialog.classList.remove('has-rounds');
      return;
    }
    roundPill.hidden = false;
    roundPill.textContent = act.rounds.label + ' · ' + (roundLeft > 0 ? '还剩' + roundLeft + '回合' : '回合用完');
    if (dialog && dialog.classList) dialog.classList.add('has-rounds'); // 文字让出胶囊高度，不叠字
  }
  function hideAll() {
    dialog.classList.remove('curtain');
    choices.classList.remove('show');
    stage.classList.remove('choosing'); // 选项收起：剧场与桌面高度还原
    slapwrap.classList.remove('show');
    hint.classList.remove('show');
    tapEl.classList.remove('show');
    hotspot.classList.remove('show', 'hand', 'behind');
    lightbox.classList.remove('show');
    stopTalking();
  }
  function keepDialogBottom() { // 对话区内部可滚动时始终露出最新一行的末尾，不让提问被选项切掉半句
    try { if (dialog.scrollHeight > dialog.clientHeight) dialog.scrollTop = dialog.scrollHeight; } catch (e) {}
  }
  function showTap() { tapEl.classList.add('show'); }
  function clearTyping() {
    if (typing) { clearInterval(typing); typing = null; }
  }
  function voiceRate(whoName) { // 打字音音高：先按全名查 voices，再按「（」前部分查；'flat' 固定不抖
    if (!S.voices || !whoName) return 1;
    var v = S.voices[whoName];
    if (v === undefined) {
      var i = whoName.indexOf('（');
      if (i > 0) v = S.voices[whoName.slice(0, i)];
    }
    if (v === 'flat') return 'flat';
    return typeof v === 'number' ? v : 1;
  }
  var curBeatAuto = false;        // 当前句是否 auto 连播（快进也要续链）
  function typeIn(text, done, rate, auto) { // 打字机：点击快进；打字中角色说话微动；auto 群聊连播
    clearTyping();
    cancelAuto();
    curBeatAuto = !!auto;
    typingText = text;
    textEl.textContent = '';
    var i = 0;
    typing = setInterval(function () {
      i++;
      textEl.textContent = text.slice(0, i);
      keepDialogBottom();
      if (i % 2 === 1) {
        var f;
        if (rate === 'flat') f = 1100;
        else f = (1100 + Math.random() * 300) * (typeof rate === 'number' ? rate : 1);
        blip(f, 0.03, 0.03);
      }
      if (i >= text.length) {
        clearTyping(); typing = null; stopTalking();
        if (done) done();
        if (auto) scheduleAuto(); // auto 连播：按字数停留后自动下一句（点一下立即快进）
      }
    }, TYPE_MS);
  }
  function finishTyping() {
    if (typing) {
      clearTyping(); typing = null;
      textEl.textContent = typingText;
      stopTalking();
      showTap(); // 快进完也进入「等轻点」态
      if (curBeatAuto) scheduleAuto(); // auto 链不因快进而断
      return true;
    }
    return false;
  }

  /* ── 实物道具 ── */
  function findProp(id) {
    var els = propsBox.children, i;
    for (i = 0; i < els.length; i++) if (els[i].dataset.pid === id) return els[i];
    return null;
  }
  function drawProp(el) { // 按当前状态重绘单个道具
    var p = el.dataset;
    var art = el.querySelector('.art');
    if (art && A) art.innerHTML = A.prop(p.kind, propStates[p.pid] || 'default', p.tag, p.tag2) || '';
  }
  function applyFx(fx, mutCls) { // 实物状态变化（翻面/滑降/亮灯…）；fx 支持 t 覆盖铭牌文字（%lw% 替换后传入）
    if (!fx) return;
    var i, el, art;
    for (i = 0; i < fx.length; i++) {
      propStates[fx[i].p] = fx[i].s;
      el = findProp(fx[i].p);
      if (!el) continue;
      if (fx[i].t !== undefined) el.dataset.tag = lwOf(fx[i].t);
      drawProp(el);
      art = el.querySelector('.art');
      if (art) {
        art.classList.remove('mut-flip', 'mut-sink', 'mut-fade');
        void art.offsetWidth;
        art.classList.add(mutCls || fx[i].m || 'mut-fade');
      }
    }
  }
  function renderProps(list) {
    propsBox.innerHTML = '';
    propsBox.dataset.n = String((list || []).length); // CSS 按道具数压缩布局（5/6 件防折行溢出）
    handbox.classList.remove('lower');
    propStates = {};
    propDefs = {};
    if (!A) return;
    (list || []).forEach(function (p) {
      propStates[p.id] = 'default';
      propDefs[p.id] = p; // 保留原始定义（inspect/tapSound/pressFx）
      var el = document.createElement('div');
      el.className = 'prop prop-in'; // v0.9：换场景道具依次落位（CSS 动画）
      el.style.animationDelay = ((list || []).indexOf(p) * 60) + 'ms';
      el.dataset.pid = p.id;
      el.dataset.kind = p.kind;
      el.dataset.tag = p.tag || '';
      el.dataset.tag2 = p.tag2 || '';
      if (p.corner) el.dataset.corner = '1';
      var art = document.createElement('span');
      art.className = 'art';
      el.appendChild(art);
      var lb = document.createElement('span');
      lb.className = 'label'; lb.textContent = p.label || '';
      el.appendChild(lb);
      if (p.detail) {
        var dt = document.createElement('span');
        dt.className = 'detail';
        var dtIn = document.createElement('span'); // 内层负责限行裁切，外层不留裁切痕迹
        dtIn.className = 'dt'; dtIn.textContent = p.detail;
        dt.appendChild(dtIn);
        el.appendChild(dt);
      }
      drawProp(el);
      el.addEventListener('click', function (e) { onPropClick(el, e); });
      propsBox.appendChild(el);
    });
  }
  function armProps(targetId) { // 目标实物呼吸高光，其余安静摆放
    var els = propsBox.children, i;
    for (i = 0; i < els.length; i++) {
      els[i].classList.toggle('actable', els[i].dataset.pid === targetId);
    }
  }
  function disarmProps() {
    var els = propsBox.children, i;
    for (i = 0; i < els.length; i++) els[i].classList.remove('actable');
  }
  function resolveAct() { // 完成一次必点动作（桌面道具或舞台热区）
    lastActAt = Date.now(); // 开启揭晓保护期：350ms 内吞掉舞台连点
    var beat = queue[qi - 1];
    hint.classList.remove('show');
    hotspot.classList.remove('show', 'hand', 'behind');
    phase = 'play';
    if (beat && beat.op === 'act') {
      if (beat.sound) playSound(beat.sound); else blip(1500, 0.05, 0.05);
      if (beat.bg) setScene(beat.bg, curActObj().bgTag);
      if (beat.actor) setActor(beat.actor); // 动作完成时切换出场小人
      if (beat.crowd && A) {
        crowd.innerHTML = A.actor(beat.crowd);
        if (beat.soloOff) { actors.innerHTML = ''; curActor = ''; }
      }
      if (beat.actorShift) setActorShift(beat.actorShift);
      applyFx(beat.fx);
      if (beat.spin) spinActors();
    }
    nextBeat();
  }
  function propDef(pid) { return propDefs ? propDefs[pid] : null; }
  function inspectText(pid) { // 当前实物状态对应的细看文案：状态 → default → 退回 detail
    var pd = propDef(pid);
    if (!pd || pd.inspect === undefined || pd.inspect === null) return '';
    var ins = pd.inspect, st = propStates[pid] || 'default';
    if (typeof ins === 'string') return ins;
    if (typeof ins === 'object') {
      if (ins[st] !== undefined) return ins[st];
      if (ins.default !== undefined) return ins.default;
    }
    return '';
  }
  function openLightbox(el, insText) { // 点道具看实物大图与小字细节
    var art = el.querySelector('.art');
    lbArt.innerHTML = art ? art.innerHTML : '';
    lbLabel.textContent = el.children[1] ? el.children[1].textContent : '';
    var d = el.querySelector('.detail');
    var txt = (typeof insText === 'string' && insText) ? insText : (d ? d.textContent : '');
    lbDetail.textContent = txt;
    lbDetail.hidden = !txt;
    lbTip.textContent = S.ui.lightboxTip || '';
    lightbox.classList.add('show');
  }
  function setSpeaking(pid) { // cast 值为 #道具id：说话的实物微亮金光
    clearSpeaking();
    var el = pid ? findProp(pid) : null;
    if (el && el.classList) { el.classList.add('speaking'); speakingEl = el; }
  }
  function clearSpeaking() {
    if (speakingEl && speakingEl.classList) speakingEl.classList.remove('speaking');
    speakingEl = null;
  }
  function onPropClick(el, e) {
    e.stopPropagation();
    audio(); // iOS：道具点击也是手势内解锁点
    var art = el.querySelector('.art');
    if (phase === 'act' && el.classList.contains('actable')) {
      if (art) {
        art.classList.remove('bounce');
        void art.offsetWidth;
        art.classList.add('bounce');
      }
      disarmProps(); // 动作音效由 resolveAct 按节拍字段决定
      resolveAct();
      return;
    }
    var pid = el.dataset.pid, pd = propDef(pid);
    if (pd && pd.tapSound) playSound(pd.tapSound); else blip(1500, 0.05, 0.05);
    if (pd && pd.pressFx && art) { // 先把实物画成 press 状态，约 220ms 后弹回原状态
      var prev = propStates[pid] || 'default';
      propStates[pid] = 'press';
      drawProp(el);
      setTimeout(function () {
        propStates[pid] = prev;
        drawProp(el);
      }, 220);
    }
    openLightbox(el, inspectText(pid));
  }
  function setActorShift(side) { // 群体在场时前景小人让位
    actors.classList.remove('shift-left');
    if (side === 'left') {
      void actors.offsetWidth;
      actors.classList.add('shift-left');
    }
  }
  function spinActors() { // 转椅旋转 → 小人转一圈
    actors.classList.remove('spin');
    void actors.offsetWidth;
    actors.classList.add('spin');
  }

  /* ══ v0.9 闯关：底气 / 干活层 / 失败与重开 / 过场卡 / 最远纪录 / auto 连播 ══ */
  function rulesOf() { return NR || { livesMax: 3, lifeProtectMs: 700, failFreezeMs: 600, passCardMs: 1000,
    fail: { brand: '', alive: '', bye: '', retry: '', home: '' }, pass: {}, farthest: {} }; }
  function storeFarthest(n) { // 闯关最远进度：只增不减
    try {
      var cur = parseInt(storeGet(FAR_KEY) || '0', 10) || 0;
      if (n > cur) storeSet(FAR_KEY, String(n));
    } catch (e) {}
  }
  function farthestOf() {
    try { return parseInt(storeGet(FAR_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }
  function updateFarthestLine() { // 标题页挑战句下的小字
    if (!filmFarthest) return;
    var r = rulesOf(), n = farthestOf();
    filmFarthest.textContent = campDone('new') ? (r.farthest.all || '') : (n > 0 ? (r.farthest.label || '') + '第 ' + n + ' 集' : '');
  }
  function updateHearts() { // 底气像素心：并进集序胶囊（进度条位置换成三颗心）
    if (!hearts) return;
    var cap = hearts.parentElement;
    var inNx = !extraKey && camp === 'new' && NX; // 底气只在特别篇七集显示，原八幕/番外没有干活段
    if (lives <= 0 || !inNx) {
      hearts.hidden = true; hearts.innerHTML = '';
      if (cap && cap.classList) cap.classList.remove('hearts-on');
      if (hearts.classList) hearts.classList.remove('on');
      return;
    }
    var max = rulesOf().livesMax, out = '', i;
    for (i = 0; i < max; i++) out += A ? (A.prop('life', i < lives ? 'full' : 'empty') || '') : '';
    hearts.innerHTML = out;
    hearts.hidden = false;
    if (hearts.classList) hearts.classList.add('on'); // CSS 用 #hearts.on 显示，光去 hidden 不够
    if (cap && cap.classList) cap.classList.add('hearts-on');
  }
  function setHudDim(on) { // 干活期间幕录/回看不可点（变暗），静音键照常
    if (logBtn && logBtn.style) logBtn.style.pointerEvents = on ? 'none' : '';
    if (btnMenu && btnMenu.style) btnMenu.style.pointerEvents = on ? 'none' : '';
    if (logBtn && logBtn.classList) logBtn.classList.toggle('dim', on);
    if (btnMenu && btnMenu.classList) btnMenu.classList.toggle('dim', on);
  }
  function startWipe(mid) { // 像素擦除转场：一半时切换内容
    if (!wipe) { if (mid) mid(); return; }
    playSound('wipe');
    wipe.hidden = false;
    wipe.className = 'run';
    if (mid) setTimeout(mid, 180);
    setTimeout(function () { wipe.className = ''; wipe.hidden = true; }, 400);
  }
  function closeWork(hard) { // 收干活层；hard=true 跳过转场（回家/进片尾等）
    if (workCtrl && workCtrl.stop) workCtrl.stop();
    workCtrl = null;
    workBeat = null;
    work.className = '';
    work.hidden = true;
    setHudDim(false);
    if (!hard) startWipe(null);
  }
  function showPassCard(cb) { // 「撑过去了」过场卡：图章砸下
    cancelAuto();
    var r = rulesOf();
    if (!passcard || !r.pass) { if (cb) cb(); return; }
    playSound('stamp');
    if (pcStamp && A) pcStamp.innerHTML = A.prop('stamp') || '';
    if (pcText) pcText.textContent = r.pass.stamp || '';
    passcard.hidden = false;
    passcard.className = 'run';
    setTimeout(function () {
      passcard.className = '';
      passcard.hidden = true;
      if (cb) cb();
    }, r.passCardMs || 1000);
  }
  function failWork() { // 底气见底：层停住褪灰 → 失败卡
    if (phase !== 'work') return;
    if (workCtrl) workCtrl.freeze();
    playSound('bad');
    work.className = 'work-on dead';
    setTimeout(showFailCard, rulesOf().failFreezeMs || 600);
  }
  var fcTyping = null;            // 失败卡打字 interval（重开/回家前必须清）
  function clearFcTyping() { if (fcTyping) { clearInterval(fcTyping); fcTyping = null; } }
  function showFailCard() { // 失败卡海报：字一个一个打出
    if (!failcard) { goTitleAfterFail(); return; }
    phase = 'failed';
    var r = rulesOf();
    clearFcTyping();
    fcBrand.textContent = r.fail.brand || '';
    fcBye.textContent = r.fail.bye || '';
    fcRetry.textContent = r.fail.retry || '';
    fcHome.textContent = r.fail.home || '';
    var line = (r.fail.alive || '').replace('{n}', String(actIdx + 1));
    fcLine.textContent = '';
    failcard.hidden = false;
    var i = 0;
    fcTyping = setInterval(function () {
      i++;
      fcLine.textContent = line.slice(0, i);
      if (i >= line.length) { clearFcTyping(); }
    }, 70);
  }
  function goTitleAfterFail() {
    clearFcTyping();
    if (failcard) failcard.hidden = true;
    closeWork(true);
    showTitle();
  }
  function retryWork() { // 再来一次：从没撑住的那段活重开（前面的剧情不重看，干活段里记的选择撤回）
    clearFcTyping();
    if (workCtrl && workCtrl.stop) workCtrl.stop(); // 停掉旧控制器
    workCtrl = null;
    if (failcard) failcard.hidden = true;
    if (!workSnap) { goTitleAfterFail(); return; }
    queue = workSnap.queue.slice();
    qi = workSnap.qi;
    picked = JSON.parse(JSON.stringify(workSnap.picked));
    roundLeft = workSnap.roundLeft; // 回合计数一并恢复
    renderRoundPill();
    lives = rulesOf().livesMax;
    updateHearts();
    nextBeat(); // 重新进入同一段活（startWork 自带擦除转场）
  }
  function onWorkMiss() { // 错一次：扣一颗底气（700ms 保护期），见底进失败
    if (phase !== 'work') return;
    if (Date.now() < lifeGuardUntil) return;
    var r = rulesOf();
    lives--;
    lifeGuardUntil = Date.now() + (r.lifeProtectMs || 700);
    playSound('heart');
    stage.classList.remove('shake');
    void stage.offsetWidth;
    stage.classList.add('shake');
    setTimeout(function () { stage.classList.remove('shake'); }, 450);
    updateHearts();
    if (lives <= 0) failWork();
  }
  function onWorkGood(streak) { // 对：连对 3 起角落出「连对 ×N」
    playSound(streak >= 3 ? 'streak' : 'ok');
  }
  function onWorkRound(i) { // 一件/一回合完成：按 fxPer 换实物状态（写招牌逐块出现）；声音只在 onWorkGood 响一声
    if (workBeat && workBeat.fxPer && workBeat.fxPer[i]) applyFx(workBeat.fxPer[i], workBeat.fxMut || 'fade');
  }
  function onWorkDone(result) { // 干完一段：图章砸在干活层内（约 500ms）→ 收层回一颗底气 → 接下一句剧情
    if (result && result.sets) for (var k in result.sets) picked[k] = result.sets[k];
    lives = Math.min(rulesOf().livesMax, lives + 1);
    updateHearts();
    playSound('stamp');
    var stampEl = document.getElementById('work-stamp');
    if (stampEl) {
      stampEl.innerHTML = A ? (A.prop('stamp') || '') : '';
      stampEl.className = 'work-stamp hit';
    }
    setTimeout(function () {
      closeWork(true);
      if (phase === 'work') phase = 'play';
      nextBeat();
    }, 520);
  }
  function onWorkTimeout() { // 时机段整段倒计时耗尽：直接失败
    failWork();
  }
  function closeCaptionNow() { // 干活层不透明：字卡立刻收起，不与规则条叠
    if (captionTimer) { clearTimeout(captionTimer); captionTimer = null; }
    caption.classList.remove('show');
  }
  function startWork(b) { // 进入干活段：快照现场 → PLAY 接管
    if (!PLAY) { nextBeat(); return; } // play.js 缺失时降级跳过（不卡流程）
    workBeat = b;
    workSnap = { queue: queue.slice(), qi: qi - 1, picked: JSON.parse(JSON.stringify(picked)), roundLeft: roundLeft };
    phase = 'work';
    setHudDim(true);
    closeCaptionNow();
    startWipe(function () {
      work.hidden = false;
      work.className = 'work-on';
      var cfg = JSON.parse(JSON.stringify(b));
      cfg.introMs = 600;
      cfg.itemGapMs = 300; // 件与件之间的小间隙：给飞走/开车动画留时间
      cfg.streakFmt = (NX && NX.ui && NX.ui.streakFmt) || '连对 ×{n}';
      var actObj = extraKey ? S.extras[extraKey] : actsNow()[actIdx];
      if (!extraKey && camp === 'new' && actObj && actObj.rounds) cfg.roundLabel = actObj.rounds.label; // 回合胶囊沿用本集的
      workCtrl = PLAY.create(cfg, {
        schedule: function (fn, ms) { return setTimeout(fn, ms); },
        cancel: function (id) { clearTimeout(id); },
        onMiss: onWorkMiss,
        onGood: onWorkGood,
        onRound: onWorkRound,
        onDone: onWorkDone,
        onTimeout: onWorkTimeout,
        onSpend: function () { if (roundLeft > 0) { roundLeft--; renderRoundPill(); } }, // 巡楼每耗一回合同步本集胶囊
        flag: function (name) { return picked[name] !== undefined; },   // guard 皮字幕条件句读跨集标记
        flagSet: function (name) { picked[name] = 'yes'; }              // 拍下单子记证据（ev1/ev2/ev3 等）
      });
      PLAY.mount(work, workCtrl, {});
    });
  }
  function cancelAuto() { // 点一下立即快进：取消 auto 连播定时器
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  }
  function scheduleAuto() { // 群聊 auto：打完字按字数停留后自动下一句；抽屉打开时先不走
    cancelAuto();
    autoTimer = setTimeout(function () {
      autoTimer = null;
      if (sheetOpen) { scheduleAuto(); return; } // 抽屉开着：继续等，不推进
      nextBeat();
    }, dialog.classList.contains('curtain') ? 1750 : Math.min(2600, Math.max(1150, typingText.length * 85)));
  }

  /* ── 测试钩子：仅地址带 #test 时暴露；正常打开没有这个对象 ── */
  function jiuState() {
    return {
      phase: phase, actIdx: actIdx, camp: camp, lives: lives, picked: JSON.parse(JSON.stringify(picked)),
      work: workCtrl ? workCtrl.state() : null, farthest: farthestOf(),
      hudNum: hudNum ? hudNum.textContent : '', place: hudPlace ? hudPlace.textContent : ''
    };
  }
  try {
    if (typeof location !== 'undefined' && location.hash === '#test' && typeof window !== 'undefined') {
      window.__jiu = {
        state: jiuState,
        pass: function (side) { if (workCtrl) workCtrl.forcePass(side); },
        fail: function () { failWork(); },
        answer: function (side) { if (workCtrl) workCtrl.choose(side); },
        press: function () { if (workCtrl) workCtrl.press(); },
        skip: function () { if (workCtrl) workCtrl.skip(); }, // guard 皮「先跟上」：测试/实测驱动用
        tick: function (ms) { if (workCtrl) workCtrl.step(ms); }, // 假时钟：smoke 无 rAF，相位推进靠它
        waitZone: function () { // 测试辅助：页面侧等标记进亮区（真触摸仍由外部发起）
          return new Promise(function (res) {
            var t = setInterval(function () {
              try {
                if (!workCtrl) { clearInterval(t); res(false); return; }
                var w = workCtrl.state();
                if (w.kind === 'time' && w.phase === 'round' && w.inZone) { clearInterval(t); res(true); return; }
                if (w.phase === 'done' || w.phase === 'failed') { clearInterval(t); res(false); return; }
              } catch (e) { clearInterval(t); res(false); }
            }, 16);
          });
        }
      };
    }
  } catch (e) {}

  /* ── 误点引导（Act Nudge）：act 相态点了对话区/背景，不推进剧情，只把视线引回目标 ── */
  function nudgeMiss() {
    var els = propsBox.children, i, target = null;
    for (i = 0; i < els.length; i++) {
      if (els[i].classList && els[i].classList.contains('actable')) { target = els[i]; break; }
    }
    if (!target && hotspot.classList.contains('show')) target = hotspot;
    hint.classList.remove('nudge');
    if (target && target.classList) target.classList.remove('nudge');
    void hint.offsetWidth;
    hint.classList.add('nudge');
    if (target && target.classList) target.classList.add('nudge');
    blip(520, 0.08, 0.05); // 轻叩提示音
    if (nudgeTimer) clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(function () {
      hint.classList.remove('nudge');
      if (target && target.classList) target.classList.remove('nudge');
    }, 620);
  }

  /* ── 节拍推进 ── */
  function beginAct(act) { // 特别篇/原八幕/番外共用的开演流程
    propStates = {};
    propDefs = {};
    actLog = []; // 本幕回看日志清空
    curActor = '';
    curBg = '';
    cancelAuto();
    if (failcard) failcard.hidden = true;
    if (passcard) passcard.hidden = true;
    crowd.innerHTML = '';
    actors.classList.remove('shift-left');
    deskEl.className = act.desk ? 'desk-' + act.desk : ''; // 桌面材质随幕（白办公桌/旧木柜台/农家木桌…）
    setEra(act.era);
    setScene(act.bg, act.bgTag);
    setActor(act.actor);
    renderProps(act.scene.props);
    showCaption(act);
    roundLeft = act.rounds ? act.rounds.start : -1; // 回合计数（特别篇第 5 集用）
    renderRoundPill();
    /* v0.9 闯关：有干活段的集才亮底气，一集开头回满；同时记最远纪录 */
    var hasWork = (act.beats || []).some(function (x) { return x.op === 'work'; });
    lives = hasWork ? rulesOf().livesMax : 0;
    updateHearts();
    if (camp === 'new' && !extraKey) { storeFarthest(actIdx + 1); checkpoint(actIdx); }
    queue = act.beats.slice();
    qi = 0;
    hideAll();
    dialog.hidden = false;
    nextBeat();
  }
  function startAct(i) {
    if (!actsNow()[i]) { showFinale(); return; } // 越界兜底：不因竞态取到 undefined
    actIdx = i;
    updateHud();
    beginAct(actsNow()[i]);
  }
  function startExtra(key) { // 番外：与某一幕同构播放，拍桌是普通拍桌
    var ex = S.extras ? S.extras[key] : null;
    if (!ex || !ex.beats) return;
    closeWork(true);
    if (failcard) failcard.hidden = true;
    if (passcard) passcard.hidden = true;
    extraKey = key;
    titleScreen.hidden = true;
    hud.hidden = false;
    dialog.hidden = false;
    updateHud();
    beginAct(ex);
  }
  function jumpAct(i) { // 段目跳集：从头开演这一集/幕（原八幕第八幕仍是抹平特例）
    extraKey = null;
    titleScreen.hidden = true;
    closeWork(true);
    if (failcard) failcard.hidden = true;
    if (passcard) passcard.hidden = true;
    resetFinale();
    streetNoise(false);
    finale.classList.remove('show');
    finale.hidden = true;
    hud.hidden = false;
    dialog.hidden = false;
    slapTotal = i;
    picked = camp === 'new' ? restoreChoices(i) : {};
    refreshLwPrev();
    startAct(i);
  }
  /* ── 切幕「时间 · 地点」字卡：文字全部来自 STORY 的 scene.time / scene.place ── */
  function ensureCaptionPill() { // 把时间/地点与「 · 」分隔一起包进深色胶囊（只做一次）
    if (pillReady) return;
    pillReady = true;
    try {
      if (!caption || !captionTime || !captionPlace || !document.createElement) return;
      var pill = document.createElement('span');
      pill.className = 'cap-pill';
      pill.appendChild(captionTime);
      if (typeof document.createTextNode === 'function') pill.appendChild(document.createTextNode(' · '));
      else { var sep = document.createElement('span'); sep.textContent = ' · '; pill.appendChild(sep); }
      pill.appendChild(captionPlace);
      caption.appendChild(pill);
    } catch (e) {}
  }
  function showCaption(act) {
    if (!caption || !act || !act.scene) return;
    ensureCaptionPill();
    if (captionTimer) { clearTimeout(captionTimer); captionTimer = null; }
    caption.classList.remove('show');
    if (captionTime) captionTime.textContent = act.scene.time || '';
    if (captionPlace) captionPlace.textContent = act.scene.place || '';
    void caption.offsetWidth; // 重置动画：换幕重新淡入
    caption.classList.add('show');
    captionTimer = setTimeout(function () { caption.classList.remove('show'); }, 2800);
  }
  function nextBeat() {
    cancelAuto(); // 任何推进都取消未触发的 auto 连播（auto 回调自身进来时已置空，无副作用）
    hideAll();
    while (qi < queue.length) {
      var b = queue[qi++];
      if (b && b.when && !whenOk(b.when)) continue; // 条件节拍：不成立整拍跳过（不显示、不进日志）
      runBeat(b);
      return;
    }
    if (extraKey) { showFinale(); return; } // 番外播完（slap 无 after）进片尾
    if (!extraKey && actIdx >= 0) markSeen(actIdx); // 一集演完记一笔（新篇不是每集都有拍桌）
    if (actIdx + 1 < actsNow().length) {
      if (camp === 'new' && NX) { // 撑过去了 → 下一集（回调锁定目标集：过场期间状态变了就作废）
        var nxt = actIdx + 1;
        showPassCard(function () {
          if (extraKey || phase === 'title' || actIdx !== nxt - 1 || qi < queue.length) return;
          startAct(nxt);
        });
        return;
      }
      startAct(actIdx + 1);
      return;
    }
    showFinale();
  }
  function runBeat(b) {
    switch (b.op) {
      case 'scene':
        setEra(curActObj().era);
        renderProps(b.props);
        phase = 'play';
        nextBeat();
        break;
      case 'line':
      case 'aside':
      case 'chapter':
        phase = 'play';
        dialog.classList.toggle('aside', b.op === 'aside');
        dialog.classList.toggle('chapter', b.op === 'chapter');
        dialog.classList.toggle('curtain', !!b.curtain);
        dialog.classList.toggle('haswho', !!b.who);
        whoEl.textContent = b.who || '';
        if (b.bg) setScene(b.bg, curActObj().bgTag);
        if (b.crowd && A) {
          crowd.innerHTML = A.actor(b.crowd); // 背景群体（不被台词切走）
          if (b.soloOff) { actors.innerHTML = ''; curActor = ''; }
        }
        if (b.actor) setActor(b.actor);
        if (b.actorShift) setActorShift(b.actorShift);
        if (b.fx) applyFx(b.fx);
        if (b.set) { for (var sk in b.set) picked[sk] = b.set[sk]; } // 旁白直接记 flag（线索自动到手）
        if (b.caption) { // 幕中切字卡（特别篇第 1 集冷开场闪回用），HUD 地点同步
          showCaption({ scene: b.caption });
          hudPlace.textContent = b.caption.place || hudPlace.textContent;
        }
        // 台词人对应的出场方式：像素小人开口（talking 弹跳），或实物道具「说话」高亮（cast 值为 #道具id）
        var who = b.who ? (curActObj().cast || {})[b.who] : null;
        if (who) {
          if (typeof who === 'string' && who.charAt(0) === '#') setSpeaking(who.slice(1));
          else {
            setActor(who);
            actors.classList.add('talking'); // 只有像素小人说话才张嘴弹跳
          }
        }
        if (b.sound) playSound(b.sound); // 节拍自带命名音效（打字开始时）
        var shownText = lwOf(b.text); // %lw% 占位符在此替换（回看日志也记替换后的）
        actLog.push({ who: b.who || '', text: shownText }); // 回看日志（when 不成立走不到这）
        if (b.op === 'chapter') { typingText = shownText; textEl.textContent = shownText; showTap(); if (b.auto) scheduleAuto(); }
        else typeIn(shownText, showTap, voiceRate(b.who), b.auto); // 打字完进入「等轻点」态；群聊 auto 自动连播
        break;
      case 'act':
        phase = 'act';
        if (b.caption) {
          showCaption({ scene: b.caption });
          hudPlace.textContent = b.caption.place || hudPlace.textContent;
        }
        if (b.target && b.target.charAt(0) === '@') { // 舞台热区（身体动作）
          disarmProps();
          if (A) hotspot.innerHTML = '<span class="hs-vis">' + A.hotspot(b.target.slice(1)) + '</span>'; // 外层触控盒 ≥56px，光圈只包图标
          hotspot.classList.remove('show', 'hand', 'behind');
          void hotspot.offsetWidth;
          hotspot.classList.add('show', b.target.slice(1));
        } else {
          hotspot.classList.remove('show', 'hand', 'behind');
          armProps(b.target);
        }
        hint.textContent = b.hint || '';
        hint.classList.add('show');
        break;
      case 'choice':
        phase = 'choice';
        showChoices(b);
        break;
      case 'puzzle': // 拼残页：一块块拼上，拼完看缺角与「上一个」留的字
        phase = 'puzzle';
        showPuzzle(b);
        break;
      case 'slap':
        phase = 'slap';
        currentSlap = b;
        dialog.classList.remove('aside', 'chapter');
        dialog.classList.toggle('haswho', false);
        whoEl.textContent = '';
        textEl.textContent = b.heart || '';
        slapbtn.textContent = S.ui.slap;
        slapwrap.classList.add('show');
        break;
      case 'work': // v0.9 闯关干活段：sort / time（内容全由节拍数据渲染）
        startWork(b);
        break;
      default:
        nextBeat();
    }
  }

  /* ── choice：先播分支节拍，再接回主线；带 key 时记录 picked[key] = value。
     v0.8 选项新字段：when（不满足的选项不出现）、set（选中即记 flag）、cost（扣一回合）、msg（把这句记给下一位） ── */
  function showChoices(beat) {
    choices.innerHTML = '';
    var opts = [];
    (beat.options || []).forEach(function (o) {
      if (whenOk(o.when)) opts.push(o);
    });
    opts.forEach(function (o) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = o.label;
      btn.className = 'choice-pop'; // v0.9：选项依次弹出（延迟按序号，CSS 动画）
      btn.style.animationDelay = (opts.indexOf(o) * 60) + 'ms';
      if (o.cost && roundLeft > 0 && NX && NX.ui.costTag) { // 会扣回合的选项在按钮上明示；回合用完后不再扣，也就不再标
        var ct = document.createElement('i');
        ct.className = 'cost-tag';
        ct.textContent = NX.ui.costTag;
        btn.appendChild(ct);
      }
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        audio();
        blip(900, 0.06, 0.06);
        if (beat.key) picked[beat.key] = o.value; // 整局选择记忆，供 when 条件节拍呼应
        if (o.set) { for (var sk in o.set) picked[sk] = o.set[sk]; }
        if (o.cost && roundLeft > 0) { roundLeft--; renderRoundPill(); } // 回合计数：犹豫费一回合
        if ((o.msg || beat.msg) && o.label) { lwCur = o.label; storeSet(LW_KEY, o.label); } // 留句（msg 可标在 choice 或选项上）
        choices.classList.remove('show');
        queue = o.beats.concat(queue.slice(qi));
        qi = 0;
        phase = 'play';
        nextBeat();
      });
      choices.appendChild(btn);
    });
    /* 选项出现时剧场与桌面让出高度给对话区（.choosing），提问那一句必须完整可读；
       让位有 0.25s 过渡，过渡中与结束后各贴一次底，保证长句末尾露出 */
    stage.classList.add('choosing');
    choices.classList.add('show');
    keepDialogBottom();
    requestAnimationFrame(keepDialogBottom);
    setTimeout(keepDialogBottom, 320);
  }

  /* ── 拼残页（特别篇第 1 集）：四块残页一块块拼上，拼完露出缺角与「上一个」留的铅笔字 ── */
  function showPuzzle(beat) {
    if (!puzzle || !A) { nextBeat(); return; } // 覆盖层缺失时退化为普通旁白推进，不卡流程
    puzzleLeft = 4;
    puzzleGrid.innerHTML = '';
    for (var i = 0; i < 4; i++) {
      (function (n) {
        var pc = document.createElement('button');
        pc.type = 'button';
        pc.className = 'pz-piece pz-p' + n;
        pc.innerHTML = A.prop('torn', 'p' + n) || '';
        pc.addEventListener('click', function (e) {
          e.stopPropagation();
          if (pc.classList.contains('placed')) return;
          audio();
          playSound('paper');
          pc.classList.add('placed');
          puzzleLeft--;
          if (puzzleLeft <= 0) {
            setTimeout(function () { // 最后一块落位：整表浮现（有留句就带铅笔字）
              if (puzzleSheet) puzzleSheet.innerHTML = A.prop('proof', lwPrev ? 'gapmsg' : 'gap', lwOf('%lw%')) || '';
              if (puzzleTip) puzzleTip.textContent = (NX && NX.ui.puzzleDone) || '';
              playSound('click');
              puzzle.classList.add('done');
            }, 120);
          }
        });
        puzzleGrid.appendChild(pc);
      })(i + 1);
    }
    if (puzzleSheet) puzzleSheet.innerHTML = '';
    if (puzzleTip) puzzleTip.textContent = (NX && NX.ui.puzzleHint) || (beat && beat.hint) || '';
    puzzle.classList.remove('done');
    puzzle.hidden = false;
    void puzzle.offsetWidth;
    puzzle.classList.add('show');
  }
  function closePuzzle() { // 拼完轻点任意处：收覆盖层，继续剧情
    if (!puzzle || phase !== 'puzzle') return;
    if (puzzleLeft > 0) return; // 没拼完不收
    puzzle.classList.remove('show');
    setTimeout(function () { try { puzzle.hidden = true; } catch (e) {} }, 260);
    lastActAt = Date.now();
    phase = 'play';
    nextBeat();
  }

  /* ── 拍桌（主线第 8 次为抹平特例，番外永远是普通拍桌）；transition 态防 iPhone 误连点重入 ── */
  function doSlap() {
    if (phase !== 'slap') return;
    phase = 'transition';
    slapwrap.classList.remove('show');
    var after = (currentSlap && currentSlap.after) ? currentSlap.after.slice() : null;
    currentSlap = null;
    // 抹平特例只在原八幕生效：特别篇与番外的拍桌始终是普通拍桌
    var flatten = camp === 'main' && !extraKey && slapTotal + 1 >= SLAP_COUNT;
    if (!extraKey) {
      slapTotal++;
      markSeen(actIdx); // 本机记录：每条线每一幕拍桌时记一笔
    }
    if (!flatten) {
      /* v0.9 拍桌强化：先顿 80ms 再震（预感→落锤），震幅加大（shake-hard），声音叠木头脆响 */
      setTimeout(function () {
        stage.classList.remove('shake', 'shake-hard');
        void stage.offsetWidth;
        stage.classList.add('shake-hard'); // 大震幅（CSS 减弱动态效果时退化为轻震）
        thud();
        playSound('crack');
        setTimeout(function () { stage.classList.remove('shake-hard'); }, 520);
      }, 80);
      setTimeout(function () {
        if (after) {          // 尾声节拍（捕捉于点击时，避免被后续赋值覆盖）
          queue = after;
          qi = 0;
          nextBeat();
        } else if (!extraKey && camp === 'new' && qi < queue.length) {
          nextBeat(); // 拍桌之后还有转场，让牌子落下、简历接上。
        } else if (extraKey) {
          showFinale();       // 番外拍桌后进片尾
        } else {
          startAct(actIdx + 1);
        }
      }, 480);
    } else {
      // 同样的按钮、同样的提示；落下去是像素大手抹平：无声、不换景、停 1 秒
      var cornerProp = null, els = propsBox.children, i;
      for (i = 0; i < els.length; i++) {
        if (els[i].dataset.corner === '1') cornerProp = els[i];
      }
      if (A) handbox.innerHTML = A.hand();
      if (cornerProp) { // 大手对准要抹平的道具（简历），而不是桌子正中
        var pr = cornerProp.getBoundingClientRect();
        var dr = deskEl.getBoundingClientRect();
        handbox.style.left = (pr.left - dr.left + pr.width / 2) + 'px';
        handbox.style.width = (pr.width + 14) + 'px';
      }
      handbox.classList.add('lower');
      setTimeout(function () {
        if (cornerProp) { // 卷角缓缓被按平
          propStates[cornerProp.dataset.pid] = 'flat';
          drawProp(cornerProp);
          var art = cornerProp.querySelector('.art');
          if (art) art.classList.add('mut-fade');
        }
      }, 850);
      setTimeout(function () {
        handbox.classList.remove('lower');
        if (after) {          // 尾声节拍（捕捉于点击时，避免被后续赋值覆盖）
          queue = after;
          qi = 0;
          nextBeat();
        } else {
          showFinale();
        }
      }, 2000); // 抬手落下约 1 秒 + 停顿 1 秒再出下一句
    }
  }

  /* ── 片尾：纯黑街声两秒 → 小门与片名 → 再 800ms 出按钮；重播/收工复位 ── */
  var finaleTimers = [];
  function laterInFinale(fn, ms) { // 片尾定时器登记在册，离开片尾时统一清掉
    finaleTimers.push(setTimeout(fn, ms));
  }
  function resetFinale() { // 复位片尾：清掉未触发的定时器，小门与片名回到隐藏
    finaleTimers.forEach(clearTimeout);
    finaleTimers = [];
    if (finaleArt) finaleArt.hidden = true;
    filmtitle.hidden = true;
    fbtns.hidden = true;
  }
  function showFinale() {
    phase = 'finale';
    cancelAuto();
    closeWork(true);
    if (failcard) failcard.hidden = true;
    if (passcard) passcard.hidden = true;
    resetFinale();
    dialog.hidden = true;
    hideAll();
    setChrome(CHROME.black); // 片尾切黑，状态栏同步纯黑
    hud.hidden = true;       // 片尾电影感：隐藏 HUD
    if (A && finaleArt) finaleArt.innerHTML = A.door ? A.door() : ''; // 片尾：极克制的微光小门剪影
    wantStreet = !muted;
    streetNoise(true);
    // 片名按线取：番外用 finaleTitle，特别篇用 STORY.new.title，原八幕用全剧片名
    var curEx = extraKey ? S.extras[extraKey] : null;
    filmtitle.textContent = (curEx && curEx.finaleTitle) || (camp === 'new' && NX ? NX.title : S.title);
    if (extraKey) { markExtra(extraKey); } else { if (actIdx >= 0) markSeen(actIdx); markDone(); } // 各线通关各自记账
    btnReplay.textContent = (camp === 'new' && NX) ? (NX.ui.replay || S.ui.replay) : S.ui.replay;
    btnEnd.textContent = S.ui.end;
    // 特别篇片尾多两枚按钮：分享卡与纪实卡
    var nxFinale = camp === 'new' && NX && !extraKey;
    if (btnShare) btnShare.hidden = !nxFinale;
    if (btnDocs) btnDocs.hidden = !nxFinale;
    if (nxFinale) {
      var save = readSave();
      save.current = 0;
      storeSet(SAVE_KEY, JSON.stringify(save));
    }
    if (btnShare && nxFinale) btnShare.textContent = NX.ui.shareBtn || '';
    if (btnDocs && nxFinale) btnDocs.textContent = NX.ui.docsBtn || '';
    finale.hidden = false;
    requestAnimationFrame(function () { finale.classList.add('show'); });
    laterInFinale(function () { // 纯黑车声满两秒，小门与片名一起显现
      if (finaleArt) finaleArt.hidden = false;
      filmtitle.hidden = false;
      laterInFinale(function () { fbtns.hidden = false; }, 800); // 再等 800ms 放按钮
    }, 2000);
  }
  function onReplay() {
    extraKey = null;
    resetFinale();
    streetNoise(false);
    finale.classList.remove('show');
    finale.hidden = true;
    dialog.hidden = false;
    hud.hidden = false;
    picked = {}; // 二刷即二周目：清空本局选择
    refreshLwPrev(); // 上局第七集留的句子，这一局的第 1/2 集就能看到
    if (camp === 'new' && NX) {
      slapTotal = 0;
      startAct(0); // 特别篇「再看一集」：整局重开（约 5–8 分钟），第 1 集就能看到自己上局留的字
      return;
    }
    // 原八幕：本剧每幕恰好一次拍桌，从第六幕续玩，前五次已发生，
    // 计数续到 8 才能让第八幕的拍桌仍是抹平特例
    slapTotal = FINALE_REPLAY_ACT;
    startAct(FINALE_REPLAY_ACT);
  }
  function onEnd() {
    extraKey = null;
    closeWork(true);
    if (failcard) failcard.hidden = true;
    if (passcard) passcard.hidden = true;
    resetFinale();
    streetNoise(false);
    finale.classList.remove('show');
    finale.hidden = true;
    showTitle();
  }

  /* ── 标题页：像素主视觉海报；本版默认入口是特别篇，开场亮出七集挑战 ── */
  function showTitle() {
    phase = 'title';
    actIdx = -1;
    extraKey = null;
    slapTotal = 0;
    roundLeft = -1;
    lives = 0;
    updateHearts();
    renderRoundPill();
    cancelAuto();
    closeWork(true);
    if (failcard) failcard.hidden = true;
    if (passcard) passcard.hidden = true;
    btnMenu.textContent = S.ui.menu || '';
    dialog.hidden = true;
    hideAll();
    scene.innerHTML = '';
    actors.innerHTML = '';
    crowd.innerHTML = '';
    propsBox.innerHTML = '';
    deskEl.className = '';
    curActor = '';
    curBg = '';
    setEra('cool');
    if (A) titleArt.innerHTML = A.poster();
    filmname.textContent = S.title;
    if (filmSub) filmSub.textContent = NX ? '· ' + NX.title + ' ·' : (S.ui.subtitle || '');
    if (filmChallenge) filmChallenge.textContent = NX ? (NX.challenge || '') : '';
    refreshTitleProgress();
    hud.hidden = true; // 标题页没有幕序可显示，隐藏 HUD 胶囊
    titleScreen.hidden = false;
  }
  function refreshTitleProgress() {
    updateFarthestLine();
    var fn = continueAt();
    btnStart.textContent = fn && NX.ui.continueStart
      ? NX.ui.continueStart.replace('{n}', String(fn))
      : (NX ? (NX.ui.start || S.ui.start) : S.ui.start);
  }
  function onStart() {
    picked = {}; // 从标题页开始整局：清空选择记忆
    camp = 'new'; // 开始键永远进特别篇（原八幕与番外从段目进）
    refreshLwPrev(); // 二周目：上一位玩家的留句从此局生效
    titleScreen.hidden = true;
    hud.hidden = false;
    dialog.hidden = false;
    try { // 可选：开始游戏时申请屏幕常亮（不支持/被拒都静默忽略）
      if (typeof navigator !== 'undefined' && navigator.wakeLock && navigator.wakeLock.request) {
        navigator.wakeLock.request('screen').catch(function () {});
      }
    } catch (e) {}
    var fn = continueAt();
    if (fn) picked = restoreChoices(fn - 1);
    startAct(fn ? fn - 1 : 0);
  }

  /* ── 点击舞台：打字中快进，否则下一拍；拼图未拼完时不推进 ── */
  function onStageClick() {
    if (sheetOpen) return;                        // 抽屉打开时舞台点击不推进剧情
    if (phase === 'puzzle') { closePuzzle(); return; }
    if (phase === 'act') { nudgeMiss(); return; } // 误点引导：不推进剧情
    if (Date.now() - lastActAt < 350) return;     // 揭晓保护期：吞掉连点，防跳过翻面后第一句
    if (phase !== 'play') return;
    if (finishTyping()) return;
    nextBeat();
  }
  /* auto 连播期间点一下＝立即快进：任何舞台/对话点击先取消定时器（nextBeat 自身入口也兜底） */

  /* ── iOS 底部抽屉：台词回看 / 幕录 · 番外（文字全部从 STORY.ui 读，缺省空串） ── */
  function iconSvg(name) { // art.js 由另一棒并行补图标：取不到就不画，功能不受影响
    try { return (A && A.icon) ? (A.icon(name) || '') : ''; } catch (e) { return ''; }
  }
  function openSheet(mode) {
    if (!sheet) return;
    sheetMode = mode;
    sheetOpen = true;
    if (mode === 'menu') resetArmed = false; // 重开抽屉时重置按钮的两段确认态复位
    if (sheetTimer) { clearTimeout(sheetTimer); sheetTimer = null; }
    sheetTitle.textContent = mode === 'log' ? (S.ui.logTitle || '') : (S.ui.menuTitle || '');
    sheetClose.innerHTML = iconSvg('close');
    if (sheetClose.setAttribute) sheetClose.setAttribute('title', S.ui.close || '');
    if (sheetCard.classList && sheetCard.classList.toggle) sheetCard.classList.toggle('mode-menu', mode === 'menu'); // 幕录用紧凑行距
    sheetBody.innerHTML = '';
    sheetFoot.textContent = '';
    if (mode === 'log') buildLogRows(); else buildMenuRows();
    sheet.hidden = false;
    void sheet.offsetWidth; // 强制回流：让 0.28s 滑入动画真实起跑
    if (mode !== 'log') { try { sheetBody.scrollTop = 0; } catch (e) {} } // 幕录从第一行看起，不沿用上次的滚动位置
    requestAnimationFrame(function () {
      sheet.classList.add('show');
      if (mode === 'log') { try { sheetBody.scrollTop = sheetBody.scrollHeight; } catch (e) {} } // 回看滚到最新一条
    });
  }
  function closeSheet() {
    if (!sheet || !sheetOpen) return;
    sheetOpen = false;
    sheetMode = '';
    sheet.classList.remove('show');
    sheetTimer = setTimeout(function () { sheet.hidden = true; }, 300);
  }
  function buildLogRows() { // 本幕已播台词：说话人 + 台词，旁白不带说话人
    var i, row;
    if (!actLog.length) {
      row = document.createElement('div');
      row.className = 'sheet-log';
      row.textContent = S.ui.logEmpty || '';
      sheetBody.appendChild(row);
      return;
    }
    for (i = 0; i < actLog.length; i++) {
      row = document.createElement('div');
      row.className = 'sheet-log' + (actLog[i].who ? '' : ' lg-aside');
      if (actLog[i].who) {
        var w = document.createElement('span');
        w.className = 'lg-who';
        w.textContent = actLog[i].who;
        row.appendChild(w);
      }
      var t = document.createElement('span');
      t.textContent = actLog[i].text;
      row.appendChild(t);
      sheetBody.appendChild(row);
    }
  }
  function groupTitle(text) { // 段目分组小标题（文字全部来自 STORY，引擎零文案）
    var h = document.createElement('div');
    h.className = 'sheet-group';
    h.textContent = text || '';
    sheetBody.appendChild(h);
  }
  function menuActRow(c, idx, a, label, deco) { // 一行幕/集按钮；c = 所属 campaign；deco = 新篇七集的关卡站点装饰
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sheet-row act-row'; // 稳定钩子：实测脚本按 .act-row[data-act] 定位
    btn.dataset.act = String(idx);
    btn.dataset.camp = c;
    var seen = loadSeen(c);
    // 解锁规则：该线通关 / 看过这一幕 / **这一线的第 1 集常开**（新玩家与重置后的入口，
    // 否则原八幕永远进不去——开始键只进新篇）。各线进度仍独立记账。
    var unlocked = campDone(c) || seen.indexOf(idx) >= 0 || idx === 0 || (c === 'new' && idx < farthestOf());
    if (!unlocked) { btn.classList.add('locked'); btn.disabled = true; }
    btn.textContent = label;
    if (deco && btn.insertBefore) { // 关卡地图：一列像素站点，过了盖章、当前的亮、锁着的暗（CSS 接管明暗）
      btn.classList.add('station-row');
      if (deco.state) btn.classList.add('st-' + deco.state);
      var node = document.createElement('span');
      node.className = 'st-node';
      if (deco.state === 'done' && A) node.innerHTML = A.prop('stamp') || '';
      btn.insertBefore(node, btn.firstChild);
      if (deco.line) {
        var ln = document.createElement('span');
        ln.className = 'st-line';
        btn.appendChild(ln);
      }
    }
    if (unlocked && seen.indexOf(idx) >= 0) {
      var tag = document.createElement('span');
      tag.className = 'row-tag';
      tag.textContent = S.ui.menuSeen || '';
      btn.appendChild(tag);
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      audio();
      blip(900, 0.06, 0.06);
      closeSheet();
      camp = c; // 从段目进哪条线，就切到哪条线（各线进度独立记账）
      jumpAct(idx);
    });
    sheetBody.appendChild(btn);
    return !unlocked;
  }
  function buildMenuRows() { // 段目：新篇七集 / 原八幕 / 番外，看过或该线通关才可点；番外任何时候可点
    var lockedAny = false, i;
    if (NX) {
      groupTitle(NX.ui.groupNew || '');
      var fn = farthestOf(), doneNew = campDone('new');
      for (i = 0; i < NX.acts.length; i++) {
        var a = NX.acts[i];
        // 关卡地图：过了的盖章（进度越过它/该线通关），当前的亮（最远撑到的那集；没进度时第 1 集是入口）
        var st = (doneNew || fn > i + 1) ? 'done' : (fn === i + 1 || (fn === 0 && i === 0)) ? 'cur' : '';
        lockedAny = menuActRow('new', i, a, '第' + (i + 1) + '集 · ' + (a.scene.time || '') + ' · ' + (a.scene.place || ''),
          { state: st, line: i < NX.acts.length - 1 }) || lockedAny;
      }
      groupTitle(NX.ui.groupMain || '');
    }
    for (i = 0; i < S.acts.length; i++) {
      var m = S.acts[i];
      lockedAny = menuActRow('main', i, m, pad2(i + 1) + ' · ' + (m.scene.time || '') + ' · ' + (m.scene.place || '')) || lockedAny;
    }
    groupTitle(NX ? (NX.ui.groupExtra || '') : (S.ui.extraTag || ''));
    var exKeys = S.extras ? Object.keys(S.extras) : [];
    exKeys.forEach(function (key) {
      var ex = S.extras[key];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sheet-row extra-row'; // 稳定钩子：实测脚本按 .extra-row[data-extra] 定位
      btn.dataset.extra = key;
      btn.textContent = (S.ui.extraTag || '') + ' · ' + (ex.title || '') + ' · ' +
        (ex.scene && ex.scene.time ? ex.scene.time : '') + ' · ' + (ex.scene && ex.scene.place ? ex.scene.place : '');
      if (isExtraSeen(key)) {
        var tag = document.createElement('span');
        tag.className = 'row-tag';
        tag.textContent = S.ui.menuSeen || '';
        btn.appendChild(tag);
      }
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        audio();
        blip(900, 0.06, 0.06);
        closeSheet();
        startExtra(key);
      });
      sheetBody.appendChild(btn);
    });
    var sep = document.createElement('div');
    sep.className = 'sheet-sep';
    sheetBody.appendChild(sep);
    if (NX) { // 重置本机记录：两段确认，误触不误删
      var rb = document.createElement('button');
      rb.type = 'button';
      rb.className = 'sheet-row reset-row';
      rb.textContent = resetArmed ? (NX.ui.resetConfirm || '') : (NX.ui.reset || '');
      if (resetArmed) rb.classList.add('arm');
      rb.addEventListener('click', function (e) {
        e.stopPropagation();
        audio();
        if (!resetArmed) {
          resetArmed = true;
          rb.textContent = NX.ui.resetConfirm || '';
          rb.classList.add('arm');
          if (resetTimer) clearTimeout(resetTimer);
          resetTimer = setTimeout(function () { resetArmed = false; try { rb.classList.remove('arm'); } catch (e2) {} }, 4000);
          return;
        }
        resetArmed = false;
        if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }
        resetAll();
        refreshTitleProgress();
        sheetBody.innerHTML = '';
        sheetFoot.textContent = '';
        buildMenuRows(); // 重置后重建：全部回到锁定态
      });
      sheetBody.appendChild(rb);
    }
    if (lockedAny) sheetFoot.textContent = S.ui.menuLock || '';
  }
  logBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    audio();
    if (sheetOpen && sheetMode === 'log') closeSheet(); else openSheet('log');
  });
  btnMenu.addEventListener('click', function (e) {
    e.stopPropagation();
    audio();
    if (sheetOpen && sheetMode === 'menu') closeSheet(); else openSheet('menu');
  });
  sheetMask.addEventListener('click', function (e) { e.stopPropagation(); closeSheet(); });
  sheetClose.addEventListener('click', function (e) { e.stopPropagation(); closeSheet(); });
  sheetCard.addEventListener('click', function (e) { e.stopPropagation(); }); // 卡片内点击不落到舞台
  /* v0.9 闯关：失败卡的两颗按钮 */
  if (fcRetry) fcRetry.addEventListener('click', function (e) {
    e.stopPropagation();
    audio();
    blip(900, 0.06, 0.06);
    retryWork();
  });
  if (fcHome) fcHome.addEventListener('click', function (e) {
    e.stopPropagation();
    audio();
    blip(700, 0.06, 0.06);
    goTitleAfterFail();
  });
  document.addEventListener('keydown', function (e) { // ESC 收起抽屉
    try { if (e && e.key === 'Escape') closeSheet(); } catch (err) {}
  });

  /* ── 片尾分享卡与纪实卡（特别篇）：内容全部由 STORY.new.share / docs 数据渲染 ── */
  function openShare() {
    if (!share || !NX || camp !== 'new' || extraKey) return;
    audio();
    blip(900, 0.06, 0.06);
    var d = NX.share || {};
    shareBody.innerHTML = '';
    var h1 = document.createElement('div');
    h1.className = 'sh-title';
    h1.textContent = d.title || '';
    shareBody.appendChild(h1);
    var h2 = document.createElement('div');
    h2.className = 'sh-ep';
    h2.textContent = d.ep || '';
    shareBody.appendChild(h2);
    if (d.keptTitle) {
      var kt = document.createElement('div');
      kt.className = 'sh-kept-title';
      kt.textContent = d.keptTitle;
      shareBody.appendChild(kt);
    }
    var ul = document.createElement('ul');
    ul.className = 'sh-lines';
    (d.lines || []).forEach(function (ln) {
      if (!whenOk(ln.when)) return; // 没选过的路不进清单
      var li = document.createElement('li');
      li.textContent = ln.text || '';
      ul.appendChild(li);
    });
    shareBody.appendChild(ul);
    if (d.msgTitle) {
      var mt = document.createElement('div');
      mt.className = 'sh-msg-title';
      mt.textContent = d.msgTitle;
      shareBody.appendChild(mt);
      var ms = document.createElement('div');
      ms.className = 'sh-msg';
      ms.textContent = '「' + (lwCur || (NX.ui.lwDefault || '')) + '」';
      shareBody.appendChild(ms);
    }
    var ft = document.createElement('div');
    ft.className = 'sh-foot';
    ft.textContent = (NX.ui.shareHint || '') || (d.foot || '');
    shareBody.appendChild(ft);
    share.hidden = false;
    void share.offsetWidth;
    share.classList.add('show');
  }
  function closeOverlays() {
    if (share) { share.classList.remove('show'); setTimeout(function () { try { share.hidden = true; } catch (e) {} }, 220); }
    if (docs) { docs.classList.remove('show'); setTimeout(function () { try { docs.hidden = true; } catch (e) {} }, 220); }
  }
  function openDocs() {
    if (!docs || !NX || camp !== 'new' || extraKey) return;
    audio();
    blip(900, 0.06, 0.06);
    var d = NX.docs || {};
    docsBody.innerHTML = '';
    var h1 = document.createElement('div');
    h1.className = 'dc-title';
    h1.textContent = d.title || '';
    docsBody.appendChild(h1);
    if (d.sub) {
      var sb = document.createElement('div');
      sb.className = 'dc-sub';
      sb.textContent = d.sub;
      docsBody.appendChild(sb);
    }
    (d.cards || []).forEach(function (c) {
      var card = document.createElement('div');
      card.className = 'dc-card';
      var nm = document.createElement('div');
      nm.className = 'dc-name';
      nm.textContent = c.name || '';
      card.appendChild(nm);
      var ln = document.createElement('div');
      ln.className = 'dc-line';
      ln.textContent = c.line || '';
      card.appendChild(ln);
      var links = document.createElement('div');
      links.className = 'dc-links';
      (c.links || []).forEach(function (L) {
        var a = document.createElement('a');
        a.href = L.url || '#';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = '▸ ' + (L.label || '看原片');
        links.appendChild(a);
      });
      card.appendChild(links);
      docsBody.appendChild(card);
    });
    if (d.source) {
      var src = document.createElement('div');
      src.className = 'dc-source';
      src.textContent = d.source;
      docsBody.appendChild(src);
    }
    if (d.fact) {
      var fx = document.createElement('div');
      fx.className = 'dc-fact';
      fx.textContent = d.fact;
      docsBody.appendChild(fx);
    }
    var tip = document.createElement('div');
    tip.className = 'dc-tip';
    tip.textContent = d.close || (NX.ui.docClose || '');
    docsBody.appendChild(tip);
    docs.hidden = false;
    void docs.offsetWidth;
    docs.classList.add('show');
  }
  if (btnShare) btnShare.addEventListener('click', function (e) { e.stopPropagation(); openShare(); });
  if (btnDocs) btnDocs.addEventListener('click', function (e) { e.stopPropagation(); openDocs(); });
  if (share) share.addEventListener('click', function (e) { e.stopPropagation(); closeOverlays(); });
  if (docs) docs.addEventListener('click', function (e) { e.stopPropagation(); closeOverlays(); });

  /* ── 静音开关 ── */
  function refreshMute() { // 像素单色图标替代系统 Emoji
    muteBtn.innerHTML = A ? A.icon(muted ? 'muted' : 'sound') : '';
    if (muted) { streetNoise(false); wantStreet = false; }
  }
  muteBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    audio();
    muted = !muted;
    saveMuted();
    refreshMute();
  });

  hotspot.addEventListener('click', function (e) {
    e.stopPropagation();
    audio();
    if (phase === 'act') resolveAct(); // 动作音效由 resolveAct 按节拍字段决定
    else blip(1500, 0.05, 0.05);
  });
  lightbox.addEventListener('click', function (e) {
    e.stopPropagation();
    lightbox.classList.remove('show');
  });

  /* ── 绑定：所有点击回调第一行同步 audio()，保证 iOS 在用户手势内解锁/恢复 ── */
  stage.addEventListener('click', function (e) { audio(); onStageClick(e); });
  slapbtn.addEventListener('click', function (e) { e.stopPropagation(); audio(); doSlap(); });
  btnStart.addEventListener('click', function (e) { e.stopPropagation(); audio(); onStart(); });
  btnReplay.addEventListener('click', function (e) { e.stopPropagation(); audio(); onReplay(); });
  btnEnd.addEventListener('click', function (e) { e.stopPropagation(); audio(); onEnd(); });
  // iOS 切后台/锁屏会挂起 AudioContext：回前台后由下一次任意点击里的 audio() resume；
  // 这里再补一个直接恢复，能成则成，不成也有上面的兜底；
  // 片尾街车环境声：切后台立刻停（避免漏音），回前台且仍在片尾时恢复
  function onVisChange() {
    if (document.hidden) {
      if (streetNode) { streetNoise(false); wantStreet = (phase === 'finale' && !muted); }
    } else {
      if (ac && ac.state !== 'running') { try { ac.resume(); } catch (e) {} }
      if (wantStreet && phase === 'finale' && !muted && !streetNode) streetNoise(true);
    }
  }
  document.addEventListener('visibilitychange', onVisChange);
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('pageshow', function () {
      wantStreet = (phase === 'finale' && !muted);
      onVisChange();
    });
  }

  /* ── iOS 即时按压态 + 触碰涟漪（事件委托，不依赖不可靠的 :active） ── */
  function clearPressed() {
    if (pressedEl && pressedEl.classList) pressedEl.classList.remove('pressed');
    pressedEl = null;
  }
  function spawnRipple(x, y) { // #stage 内按下点生成像素风涟漪，约 450ms 后自动回收
    try {
      if (!stage.getBoundingClientRect || !document.createElement) return;
      var r = stage.getBoundingClientRect();
      if (!r || typeof r.left !== 'number') return;
      var sp = document.createElement('span');
      sp.className = 'ripple';
      if (sp.style) {
        sp.style.left = (x - r.left) + 'px';
        sp.style.top = (y - r.top) + 'px';
      }
      stage.appendChild(sp);
      setTimeout(function () {
        try { stage.removeChild(sp); } catch (e) { try { if (sp.remove) sp.remove(); } catch (e2) {} }
      }, 460);
    } catch (e) {}
  }
  if (typeof document.addEventListener === 'function') {
    document.addEventListener('pointerdown', function (e) {
      try {
        var t = e.target;
        var hit = (t && typeof t.closest === 'function') ? t.closest('.prop, button, #hotspot') : null;
        if (hit && hit.classList) { clearPressed(); pressedEl = hit; hit.classList.add('pressed'); }
        if (stage && typeof stage.contains === 'function' && stage.contains(e.target)) {
          spawnRipple(e.clientX, e.clientY);
        }
      } catch (e2) {}
    }, { passive: true });
    document.addEventListener('pointerup', clearPressed, { passive: true });
    document.addEventListener('pointercancel', clearPressed, { passive: true });
    document.addEventListener('pointerleave', clearPressed, { passive: true });
  }

  // iOS Safari 只在存在 touch 监听时才应用 :active 按压样式
  document.addEventListener('touchstart', function () {}, { passive: true });

  refreshMute();
  logBtn.innerHTML = iconSvg('log'); // 回看键图标（art.js 未就绪时无图标但可点）
  document.getElementById('rotate-hint').textContent = S.ui.landscape || '';
  // iOS Safari 上拦掉捏合缩放手势（start/change/end 全拦）
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('gesturechange', function (e) { e.preventDefault(); });
  document.addEventListener('gestureend', function (e) { e.preventDefault(); });
  showTitle();
})();
