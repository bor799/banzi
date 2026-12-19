/* 《我就想找个班上》闯关玩法引擎 v0.9 —— 挂全局 window.PLAY
 * 两个动作：分拣 sort（东西一件件到你手上，限时分到两边）、时机 time（看准那一下，点）。
 * 逻辑与绘制分离：create() 返回纯逻辑控制器（不碰 DOM，可被 tests/play.js 的假时钟驱动），
 * mount() 把控制器画进干活层 DOM 并用 requestAnimationFrame 步进（单帧 dt 上限 50ms）。
 * 只认数据：规则、按钮字、弹字、气泡、连对格式全部来自 cfg（story.js），这里不出一句台词。
 * 判定一律 pointerdown；document.hidden 时 rAF 自动停摆，回来 dt 被夹到 ≤50ms，计时不会跳。
 */
window.PLAY = (function () {
  'use strict';

  function create(cfg, hooks) {
    hooks = hooks || {};
    var H = {
      schedule: hooks.schedule || function (fn, ms) { return setTimeout(fn, ms); },
      cancel: hooks.cancel || function (id) { clearTimeout(id); },
      onMiss: hooks.onMiss || function () {},   // 错一次（引擎扣底气；reason 为弹字）
      onGood: hooks.onGood || function () {},   // 对一次（连对计数引擎自己看 state().streak）
      onRound: hooks.onRound || function () {}, // 一件/一回合完成（引擎按 fxPer 换实物状态）
      onDone: hooks.onDone || function () {},   // 整段干完（result = {good,bad,sets}）
      onTimeout: hooks.onTimeout || function () {}, // time 整段倒计时耗尽 → 引擎直接进失败
      flag: hooks.flag || function () { return false; },     // 跨集标记读取（guard 皮的字幕条件句）
      flagSet: hooks.flagSet || function () {},              // 跨集标记写入（拍下单子记证据）
      onSpend: hooks.onSpend || function () {}               // guard 皮每耗一回合（本集回合胶囊同步）
    };
    var items = cfg.items || [];
    var c = {
      cfg: cfg,
      kind: cfg.kind === 'time' ? 'time' : 'sort',
      phase: 'intro',            // intro / item / slow / gap / round / done / failed
      frozen: false,
      idx: 0,
      itemTimer: 0, itemLimit: 0, hasLimit: false,
      slowLeft: 0, gap2Left: 0,
      introLeft: cfg.introMs || 600,
      streak: 0, good: 0, bad: 0, goodIdx: 0, badIdx: 0,
      pop: '', bubble: '',
      roundIdx: -1, markerT: 0, markerPos: 0, dir: 1, travelMs: 1000, windowMs: 0, gapLeft: 0,
      totalLeft: (cfg.totalMs || 0) > 0 ? cfg.totalMs : -1,
      capText: '', results: [], capLog: [],
      roundsLeft: cfg.rounds || 0, // guard 皮：回合预算（拍下不扣，先跟上/被看见扣）
      sets: {}, result: null
    };
    var farMode = cfg.zoneAt === 'far'; // guard 皮：亮区改为轨道远端一段（保安背对你）
    var farFrom = cfg.farFrom || 0.7;
    function itemNow() { return items[c.idx]; }
    function limitFor(i) { // 每件限时从 tFrom 线性收到 tTo
      if (items[i] && items[i].t != null) return items[i].t;
      var f = cfg.tFrom || 3000, t = cfg.tTo || f;
      if (items.length < 2) return f;
      return Math.round(f + (t - f) * (i / (items.length - 1)));
    }
    function popGood() { return (cfg.pop && cfg.pop.good) || '稳'; }
    function popBad() { return (cfg.pop && cfg.pop.bad) || '错了'; }
    function nextBark(kind) {
      var arr = cfg.barks && cfg.barks[kind];
      if (!arr || !arr.length) return '';
      if (kind === 'good') { var v = arr[c.goodIdx % arr.length]; c.goodIdx++; return v; }
      var w = arr[c.badIdx % arr.length]; c.badIdx++; return w;
    }
    function startItem() {
      var it = itemNow();
      c.pop = ''; c.bubble = '';
      c.hasLimit = !(c.idx === 0 && cfg.tutorial) && !(it && it.slow); // 教学件不计时；慢件限时条停住
      c.itemLimit = c.hasLimit ? limitFor(c.idx) : 0;
      c.itemTimer = c.itemLimit;
      c.phase = (it && it.slow) ? 'slow' : 'item';
      if (c.phase === 'slow') c.slowLeft = cfg.slowMs || 1200;
    }
    function advance() {
      if (c.frozen) return; // 最后一件扣光底气时，不得同时触发通关
      c.idx++;
      if (c.idx >= items.length) { finish(); return; }
      var gap = cfg.itemGapMs || 0;
      if (gap > 0 && !items[c.idx].slow) { c.phase = 'gap2'; c.gap2Left = gap; }
      else startItem();
    }
    function finish() {
      c.phase = 'done';
      c.result = { good: c.good, bad: c.bad, sets: c.sets };
      H.onDone(c.result);
    }
    function mergeSet(side) {
      var it = itemNow();
      if (!it || it.side !== 'any') return;
      var m = side === 'L' ? it.setL : it.setR;
      if (m) for (var k in m) c.sets[k] = m[k];
    }
    function hitOk() {
      c.good++; c.streak++;
      c.pop = popGood();
      var b = nextBark('good'); if (b) c.bubble = b;
      H.onGood(c.streak);
    }
    function hitMiss(reason) {
      c.bad++; c.streak = 0;
      c.pop = reason || popBad();
      var b = nextBark('bad') || cfg.bubbleOnMiss || cfg.bubble; if (b) c.bubble = b;
      H.onMiss(c.pop);
    }
    function startRound(i) {
      c.roundIdx = i;
      c.phase = 'round';
      c.windowMs = (cfg.window && cfg.window[i] != null) ? cfg.window[i] : 420;
      c.travelMs = (cfg.travel && cfg.travel[i] != null) ? cfg.travel[i] : 1000;
      c.markerT = 0; c.markerPos = 0; c.dir = 1;
      c.pop = ''; c.bubble = '';
    }
    /* guard 皮：回合结束进字幕相位（拍下/先跟上）；被看见不进字幕，费回合直接走 */
    function endRoundCapture(outcome) {
      if (c.frozen) return;
      c.results[c.roundIdx] = outcome;
      if (outcome !== 'good') { // 先跟上/被看见费一回合；拍下不扣（细看不扣回合）
        c.roundsLeft--;
        H.onSpend(c.roundIdx, outcome); // 本集回合胶囊同步
      }
      if (outcome === 'bad') { c.phase = 'gap'; c.gapLeft = cfg.gapMs || 500; return; }
      var text = (cfg.cap && cfg.cap[outcome] && cfg.cap[outcome][c.roundIdx]) || '';
      var extras = (cfg.cap && cfg.cap.extra) || [];
      for (var i = 0; i < extras.length; i++) {
        var e = extras[i];
        if (e.round !== c.roundIdx) continue;
        if (e.onGood && outcome !== 'good') continue;
        if (e.flag && !H.flag(e.flag)) continue;
        if (e.text) text += (text ? '\n' : '') + e.text;
        if (e.set) H.flagSet(e.set);
      }
      if (outcome === 'good' && cfg.flags && cfg.flags[c.roundIdx]) H.flagSet(cfg.flags[c.roundIdx]);
      c.capText = text;
      c.capLog.push(text);
      c.phase = 'cap'; // 读多久都不计时，点一下进下一回合
    }
    function capAdvance() {
      c.capText = '';
      c.phase = 'gap';
      c.gapLeft = cfg.gapMs || 500;
    }
    var ctrl = {
      cfg: cfg,
      kind: c.kind,
      /* ── 分拣：点左右两个按钮（判定在 pointerdown） ── */
      choose: function (side) {
        if (c.frozen || c.kind !== 'sort' || c.phase !== 'item') return false;
        var it = itemNow();
        if (it && it.record) c.sets[it.record] = side;
        var ok = !!it && (it.side === side || it.side === 'any');
        if (ok) {
          mergeSet(side);
          hitOk();
          H.onRound(c.idx);
          advance();
        } else {
          hitMiss();
          advance();
        }
        return true;
      },
      /* ── 时机：点画面任意处；guard 皮里兼作「字幕读完了，进下一回合」 ── */
      press: function () {
        if (c.frozen || c.kind !== 'time') return false;
        if (c.phase === 'cap') { capAdvance(); return true; }
        if (c.phase !== 'round') return false;
        if (farMode) { // 保安背对你（远端三成）才能拍；被看见扣底气、单子作废、费一回合
          if (c.markerPos >= farFrom) {
            hitOk();
            H.onRound(c.roundIdx);
            endRoundCapture('good');
          } else {
            hitMiss((cfg.pop && cfg.pop.early) || '被看见');
            if (cfg.bubbleOnSeen) c.bubble = cfg.bubbleOnSeen;
            endRoundCapture('bad');
          }
          return true;
        }
        var half = (c.windowMs / 2) / c.travelMs;
        if (c.markerPos >= 0.5 - half && c.markerPos <= 0.5 + half) {
          hitOk();
          H.onRound(c.roundIdx);
          c.phase = 'gap';
          c.gapLeft = cfg.gapMs || 500;
        } else if ((c.markerPos < 0.5) === (c.dir > 0)) {
          hitMiss((cfg.pop && cfg.pop.early) || '早了');
        } else {
          hitMiss((cfg.pop && cfg.pop.late) || '晚了');
        }
        return true;
      },
      /* ── guard 皮：「先跟上」常驻按钮——不拍，费一回合，出跟着走的字幕 ── */
      skip: function () {
        if (c.frozen || c.kind !== 'time' || c.phase !== 'round') return false;
        c.pop = '';
        endRoundCapture('skip');
        return true;
      },
      /* ── 步进：dt 毫秒（生产由 mount 的 rAF 传入并夹 ≤50ms；测试用假时钟自由喂） ── */
      step: function (dt) {
        if (c.frozen) return;
        dt = Math.max(0, dt);
        if (c.totalLeft > 0 && (c.phase === 'round' || c.phase === 'gap')) {
          c.totalLeft -= dt;
          if (c.totalLeft <= 0) { c.totalLeft = 0; c.frozen = true; c.phase = 'failed'; H.onTimeout(); return; }
        }
        if (c.phase === 'intro') {
          c.introLeft -= dt;
          if (c.introLeft <= 0) { if (c.kind === 'sort') startItem(); else startRound(0); }
          return;
        }
        if (c.phase === 'slow') { // 慢件：字幕停约 1.2 秒自动放行，然后慢慢选（不计时）
          c.slowLeft -= dt;
          if (c.slowLeft <= 0) c.phase = 'item';
          return;
        }
        if (c.phase === 'gap2') { // 件与件之间的小间隙：给飞走/开车动画留时间
          c.gap2Left -= dt;
          if (c.gap2Left <= 0) startItem();
          return;
        }
        if (c.phase === 'item' && c.hasLimit) {
          c.itemTimer -= dt;
          if (c.itemTimer <= 0) { c.itemTimer = 0; hitMiss((cfg.pop && cfg.pop.late) || popBad()); advance(); }
          return;
        }
        if (c.phase === 'gap') {
          c.gapLeft -= dt;
          if (c.gapLeft <= 0) {
            // guard 皮回合用完：剩下的单子不再看，直接结束；其余还有件就进下一回合
            if (c.roundIdx + 1 < (cfg.rounds || 0) && (!farMode || c.roundsLeft > 0)) startRound(c.roundIdx + 1); else finish();
          }
          return;
        }
        if (c.phase === 'round') { // 匀速三角波：可预期，不加缓动
          c.markerT += dt;
          var period = c.travelMs * 2;
          var p = c.markerT % period;
          c.dir = p < c.travelMs ? 1 : -1;
          c.markerPos = p < c.travelMs ? p / c.travelMs : 2 - p / c.travelMs;
        }
      },
      /* ── 失败冻结：底气见底或整段超时后由引擎调，所有计时立刻停 ── */
      freeze: function () {
        if (c.frozen) return;
        c.frozen = true;
        c.phase = 'failed';
      },
      /* ── 只读快照（测试钩子 __jiu.state() 与绘制共用） ── */
      state: function () {
        var it = itemNow();
        var half = c.travelMs > 0 ? (c.windowMs / 2) / c.travelMs : 0;
        var zs = farMode ? farFrom : 0.5 - half;
        var ze = farMode ? 1 : 0.5 + half;
        return {
          kind: c.kind, phase: c.phase, frozen: c.frozen, skin: cfg.skin || '',
          idx: c.idx, count: items.length,
          item: it ? { label: it.label, sub: it.sub, artState: it.artState, side: it.side, slow: !!it.slow, pause: it.pause || '' } : null,
          hasLimit: c.hasLimit, itemLeft: Math.max(0, Math.round(c.itemTimer)), itemLimit: c.itemLimit,
          streak: c.streak, good: c.good, bad: c.bad, sets: c.sets,
          roundIdx: c.roundIdx, rounds: cfg.rounds || 0, markerPos: c.markerPos, dir: c.dir,
          windowMs: c.windowMs, travelMs: c.travelMs,
          zoneStart: zs, zoneEnd: ze, inZone: c.markerPos >= zs && c.markerPos <= ze,
          totalLeft: c.totalLeft, pop: c.pop, bubble: c.bubble, result: c.result,
          capText: c.capText, results: c.results, capLog: c.capLog,
          roundsLeft: farMode ? Math.max(0, c.roundsLeft)
            : (cfg.rounds ? Math.max(0, cfg.rounds - Math.max(0, c.roundIdx)) : 0)
        };
      },
      /* ── 测试/实测钩子：按数据走「过」路，零失误；preferSide 决定 any 件往哪边放 ── */
      forcePass: function (preferSide) {
        if (c.frozen) return;
        if (c.kind === 'sort') {
          if (c.phase === 'intro') { c.introLeft = 0; this.step(1); }
          if (c.phase === 'slow') { c.slowLeft = 0; this.step(1); }
          var guard = 0;
          while (c.phase !== 'done' && c.phase !== 'failed' && guard++ < 200) {
            if (c.phase === 'slow') { c.slowLeft = 0; this.step(1); continue; } // 慢件字幕走完再选
            if (c.phase === 'gap2') { c.gap2Left = 0; this.step(1); continue; }
            var it = itemNow();
            var side = it && it.side === 'any' ? (preferSide || cfg.preferSide || 'L') : (it ? it.side : 'L');
            this.choose(side);
          }
        } else {
          var guard2 = 0;
          while (c.phase !== 'done' && c.phase !== 'failed' && guard2++ < 200) {
            if (c.phase === 'intro') { c.introLeft = 0; this.step(1); continue; }
            if (c.phase === 'gap') { c.gapLeft = 0; this.step(1); continue; }
            if (c.phase === 'cap') { this.press(); continue; } // 字幕相位：点一下进下一回合
            if (c.phase === 'round') {
              c.markerPos = farMode ? (farFrom + 1) / 2 : 0.5; // guard 皮：走到远端背对区再拍
              this.press(); continue;
            }
            break;
          }
        }
      }
    };
    return ctrl;
  }

  /* ── 绘制（4.3 版面）：不透明干活层，活动区画这一关的「活」，marker 就是会动的东西 ── */
  function mount(el, ctrl, opts) {
    var doc = el.ownerDocument || document;
    var A = window.ART;
    function mk(tag, cls, parent) {
      var n = doc.createElement(tag);
      if (cls) n.className = cls;
      (parent || el).appendChild(n);
      return n;
    }
    el.innerHTML = '';
    el.className = 'work-on ' + (ctrl.kind === 'time' ? 'work-time' : 'work-sort') + ' skin-' + (ctrl.cfg.skin || '');
    var rule = mk('div', 'work-rule'); rule.textContent = ctrl.cfg.rule || '';
    var tip = mk('div', 'work-tip'); // 操作提示 + 手指：第一次判定后淡出
    if (ctrl.cfg.hint) {
      tip.textContent = ctrl.cfg.hint;
      if (A) { var f = mk('span', 'tip-finger', tip); f.innerHTML = A.prop('finger') || ''; }
    }
    var stage = mk('div', 'work-stage');
    var timer = null; // 限时条：只给分拣，排在活动区和按钮之间的正常流里
    if (ctrl.kind === 'sort') {
      timer = mk('div', 'work-timer');
      timer.appendChild(doc.createElement('i'));
    }
    var pop = mk('div', 'work-pop', stage); // 弹字/连对画在活动区内（规格：活动区上方三分之一），不压提示行
    var streakEl = mk('div', 'work-streak', stage);
    var bubble = mk('div', 'work-bubble');
    var btns = mk('div', 'work-btns');
    var btnL = mk('button', 'work-btn work-btn-l', btns); btnL.type = 'button';
    var btnR = mk('button', 'work-btn work-btn-r', btns); btnR.type = 'button';
    btnL.textContent = ctrl.cfg.left || ''; btnR.textContent = ctrl.cfg.right || '';
    if (!btnL.textContent) btnL.hidden = true; // 没有字的两颗通用按钮不画（如保安巡楼只有「先跟上」）
    if (!btnR.textContent) btnR.hidden = true;
    var timetip = mk('div', 'work-timetip');
    timetip.textContent = (window.STORY && window.STORY.new && window.STORY.new.ui && window.STORY.new.ui.timeTip) || '';
    var stampEl = mk('div', 'work-stamp'); stampEl.id = 'work-stamp';
    if (A) stampEl.innerHTML = A.prop('stamp') || '';
    var last = null, raf = 0, alive = true; // rAF 循环状态（stop 时关掉）
    /* ── 活动区：按皮搭建（不透明，画这一关的活） ── */
    var skin = ctrl.cfg.skin || 'gate';
    var wgRoad, wgBarrier, wgCar, wgArt, wgPlate, total, cursor;
    var wrCard, wrCardPhoto, wrCardName, wrCardYears, wrPileL, wrPileR, wrTagL, wrTagR;
    var wbPlanks = [], wbLine, wbBrush;
    var wsPlank, wsPole;
    var wfRows = [], wfPen;
    var guGuard, guList, guCap, btnSkip, roundcap; // guard：保安/单子/字幕条/先跟上按钮/回合胶囊
    var fnCurl, fnCreases = [], fnMarker;          // finger：卷角/折痕/手指
    var tkLight, tkMarker;                          // ticket：「到你了」灯牌/手
    var track, zoneEl;
    if (skin === 'gate') {
      wgRoad = mk('div', 'wg-road', stage);
      mk('div', 'wg-post', stage); // 闸机立柱：栏杆铰在它顶上
      wgBarrier = mk('div', 'wg-barrier', stage);
      wgCar = mk('div', 'wg-car', stage);
      wgArt = mk('div', 'wg-art', wgCar);
      wgPlate = mk('div', 'wg-plate', wgCar);
    } else if (skin === 'resume') {
      var wrDesk = mk('div', 'wr-desk', stage);
      wrPileL = mk('div', 'wr-pile wr-pile-l', wrDesk);
      wrPileR = mk('div', 'wr-pile wr-pile-r', wrDesk);
      wrTagL = mk('div', 'wr-tag', wrPileL);
      wrTagR = mk('div', 'wr-tag', wrPileR);
      wrCard = mk('div', 'wr-card', stage);
      wrCardPhoto = mk('div', 'wr-photo', wrCard);
      wrCardName = mk('div', 'wr-name', wrCard);
      wrCardYears = mk('div', 'wr-years', wrCard);
    } else if (skin === 'brush') {
      var wbCounter = mk('div', 'wb-counter', stage);
      for (var bi = 0; bi < 3; bi++) wbPlanks.push(mk('div', 'wb-plank', wbCounter));
      wbLine = mk('div', 'wb-line', stage);
      wbBrush = mk('div', 'wb-brush', stage);
      if (A) wbBrush.innerHTML = A.prop('wmarker', 'brush') || '';
    } else if (skin === 'sign') {
      wsPole = mk('div', 'ws-pole', stage);
      wsPlank = mk('div', 'ws-plank', wsPole);
      wsPlank.textContent = ctrl.cfg.signText || '';
    } else if (skin === 'form') {
      var wfSheet = mk('div', 'wf-sheet', stage);
      for (var fi = 0; fi < 3; fi++) wfRows.push(mk('div', 'wf-row', wfSheet));
      wfPen = mk('div', 'wf-pen', stage);
      if (A) wfPen.innerHTML = A.prop('wmarker', 'pen') || '';
    } else if (skin === 'finger') {
      var fnSheet = mk('div', 'fn-sheet', stage);
      fnCurl = mk('div', 'fn-curl', fnSheet);
      for (var ci = 0; ci < 5; ci++) fnCreases.push(mk('div', 'fn-crease', fnSheet));
      fnMarker = mk('div', 'fn-marker', stage);
      if (A) fnMarker.innerHTML = A.prop('finger') || '';
    } else if (skin === 'guard') {
      mk('div', 'gu-hall', stage);
      guGuard = mk('div', 'gu-guard', stage);
      if (A) { guGuard.innerHTML = A.prop('guard', 'front') || ''; guGuard._back = false; }
      var guDesk = mk('div', 'gu-desk', stage);
      guList = mk('div', 'gu-list', guDesk);
      if (A) guList.innerHTML = A.prop('receipt') || '';
      guCap = mk('div', 'gu-cap', stage);
      roundcap = mk('div', 'work-roundcap', stage);
      btnSkip = mk('button', 'work-btn work-skip', btns); btnSkip.type = 'button';
      btnSkip.textContent = ctrl.cfg.skipLabel || '先跟上';
    } else if (skin === 'ticket') {
      var tkBooth = mk('div', 'tk-booth', stage);
      tkLight = mk('div', 'tk-light', tkBooth);
      tkLight.textContent = '到你了';
      mk('div', 'tk-counter', stage);
      tkMarker = mk('div', 'tk-marker', stage);
      if (A) tkMarker.innerHTML = A.prop('finger') || '';
    }
    if (ctrl.kind === 'time') { // 轨道 + 亮区画在活动区底部内侧；整段倒计时只在有 totalMs 时画
      track = mk('div', 'work-track', stage);
      zoneEl = mk('div', 'work-zone', track);
      cursor = mk('div', 'work-cursor', track);
      if (ctrl.cfg.totalMs) {
        total = mk('div', 'work-total', stage); total.appendChild(doc.createElement('i'));
      }
    }
    var slowCap = null;
    if (ctrl.kind === 'sort') { // 慢件字幕（筛简历最后一份的「证件照是我自己。」）：这一件还在手上就一直显示，选了才收
      slowCap = mk('div', 'gu-cap cap-slow', stage);
    }
     /* ── 事件：判定一律 pointerdown ── */
    var lastPaintIdx = -1, lastSheet = -1, leftPile = 0, rightPile = 0;
    if (el.addEventListener) {
      el.addEventListener('pointerdown', function (e) {
        if (ctrl.kind !== 'time') return;
        if (e.target && e.target.closest && e.target.closest('.work-btn')) return;
        try { ctrl.press(); } catch (err) {}
      });
    }
    if (btnL.addEventListener) {
      btnL.addEventListener('pointerdown', function (e) { e.preventDefault(); onChoose('L'); });
      btnR.addEventListener('pointerdown', function (e) { e.preventDefault(); onChoose('R'); });
    }
    if (btnSkip && btnSkip.addEventListener) { // 不冒泡到层（层上的 pointerdown 是时机判定）
      btnSkip.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        try { if (ctrl.state().phase === 'cap') ctrl.press(); else ctrl.skip(); } catch (err) {}
      });
    }
    function onChoose(side) {
      var st0 = ctrl.state();
      if (st0.phase !== 'item' || st0.frozen) return;
      var it0 = st0.item;
      var willOk = it0 && (it0.side === side || it0.side === 'any');
      if (ctrl.cfg.skin === 'gate' && wgBarrier && wgCar) {
        if (willOk && side === 'L') { wgBarrier.classList.add('up'); wgCar.classList.add('out-r'); } // 放行：栏杆抬起、车开走
        else if (willOk) { wgCar.classList.add('back-l'); } // 拦下：车后退
        else { wgCar.classList.add('miss-shake'); } // 分错：抖红
      } else if (ctrl.cfg.skin === 'resume' && wrCard) {
        if (side === 'L') leftPile++; else rightPile++;
        wrCard.className = 'wr-card item-in ' + (willOk ? (side === 'L' ? 'fly-l' : 'fly-r') : 'miss-shake'); // 卡飞向那一摞
      }
      try { ctrl.choose(side); } catch (err) {}
    }
    /* ── 绘制：换件/换回合才重建内容；会动的用 transform/类，不整帧重写 ── */
    function paint() {
      var st = ctrl.state();
      var round = Math.max(0, st.roundIdx);
      var progress = ctrl.kind === 'sort' ? Math.min(st.idx + 1, st.count) + ' / ' + st.count : (round + 1) + ' / ' + st.rounds;
      var part = (ctrl.cfg.steps || [])[round] || '';
      var heading = ctrl.cfg.rule + '  ' + (part ? part + ' ' : '') + progress;
      if (rule.textContent !== heading) rule.textContent = heading;
      if (pop.textContent !== st.pop) pop.textContent = st.pop;
      pop.className = 'work-pop' + (st.pop ? ' show' : '');
      if (bubble.textContent !== st.bubble) bubble.textContent = st.bubble;
      bubble.className = 'work-bubble' + (st.bubble ? ' show' : '');
      var fmt = ctrl.cfg.streakFmt || '';
      var streakText = st.streak >= 3 ? fmt.replace('{n}', String(st.streak)) : '';
      if (streakEl.textContent !== streakText) streakEl.textContent = streakText;
      streakEl.className = 'work-streak' + (st.streak >= 3 ? ' show' : '');
      if (tip && st.good > 0 && tip.className !== 'work-tip gone') tip.className = 'work-tip gone';
      if (ctrl.kind === 'sort') {
        if (timer) {
          var pct = st.hasLimit && st.itemLimit > 0 ? Math.max(0, st.itemLeft / st.itemLimit) : 1;
          var bar = timer.firstChild;
          if (bar && bar.style) { bar.style.width = Math.round(pct * 100) + '%'; bar.className = pct < 0.25 && st.hasLimit ? 'urgent' : ''; }
          timer.className = 'work-timer' + (st.hasLimit ? '' : ' paused');
        }
        btns.className = 'work-btns show';
        if (timetip) timetip.className = 'work-timetip';
        if (slowCap) {
          var ptxt = (st.item && st.item.slow && st.item.pause) ? st.item.pause : '';
          if (slowCap.textContent !== ptxt) slowCap.textContent = ptxt;
          slowCap.className = 'gu-cap cap-slow' + (ptxt ? ' show' : '');
        }
      } else {
        if (ctrl.cfg.skin === 'guard') { // guard：常驻「先跟上」，不显示通用时机提示
          btns.className = 'work-btns show only-skip';
          if (timetip) timetip.className = 'work-timetip';
          if (btnSkip) {
            var prompt = st.phase === 'cap' ? (round + 1 === st.rounds ? '看完了' : '看下一张') : (ctrl.cfg.skipLabel || '先跟上') + ' · −1';
            if (btnSkip.textContent !== prompt) btnSkip.textContent = prompt;
          }
        } else {
          btns.className = 'work-btns';
          if (timetip) timetip.className = 'work-timetip show';
        }
        if (roundcap && ctrl.cfg.roundLabel) { // 与本集回合胶囊同格式：「保安巡楼 · 还剩3回合 / 回合用完」
          var rc = ctrl.cfg.roundLabel + ' · ' + (st.roundsLeft > 0 ? '还剩' + st.roundsLeft + '回合' : '回合用完');
          if (roundcap.textContent !== rc) roundcap.textContent = rc;
        }
        if (guCap) {
          if (guCap.textContent !== (st.capText || '')) guCap.textContent = st.capText || '';
          guCap.className = 'gu-cap' + (st.capText ? ' show' : '');
        }
        if (track && zoneEl && st.travelMs > 0) {
          cursor.style.left = (st.markerPos * 100) + '%';
          cursor.className = 'work-cursor' + (st.inZone ? ' lit' : '');
          cursor.style.visibility = st.phase === 'intro' ? 'hidden' : 'visible';
          var zw = Math.max(4, (st.zoneEnd - st.zoneStart) * 100);
          zoneEl.style.width = zw + '%';
          zoneEl.style.left = (st.zoneStart * 100) + '%';
        }
        if (total && total.firstChild && st.totalLeft > 0 && ctrl.cfg.totalMs) {
          total.firstChild.style.width = Math.max(0, Math.round(st.totalLeft / ctrl.cfg.totalMs * 100)) + '%';
        }
      }
      paintStage(st);
    }
    function setPos(el, pos) { // CSS calc 边距用 --pos；老环境/测试桩回退 left 百分比
      if (!el || !el.style) return;
      if (el.style.setProperty) el.style.setProperty('--pos', pos.toFixed(4));
      else el.style.left = Math.round(pos * 100) + '%';
    }
    function paintStage(st) {
      if (ctrl.kind === 'sort') {
        // 滑出期间仍是旧件。下一件可操作时才换图，避免连点把下一张提前送走。
        if (st.phase === 'gap2' || st.idx === lastPaintIdx) return;
        lastPaintIdx = st.idx;
      }
      var it = st.item;
      var completed = st.roundIdx + (st.phase === 'gap' || st.phase === 'done' ? 1 : 0);
      if (ctrl.cfg.skin === 'gate' && it) {
        if (wgPlate) wgPlate.textContent = it.label || '';
        if (wgCar) {
          wgCar.className = 'wg-car item-in';
          if (A && it.artState) wgArt.innerHTML = A.prop('wcar', it.artState) || '';
        }
        if (wgBarrier) wgBarrier.className = 'wg-barrier';
      } else if (ctrl.cfg.skin === 'resume' && it) {
        if (wrCard) wrCard.className = 'wr-card item-in' + (it.artState === 'me' ? ' me' : '');
        if (wrCardName) wrCardName.textContent = it.label || '';
        if (wrCardYears) wrCardYears.textContent = it.sub || '';
        if (wrCardPhoto && A) wrCardPhoto.innerHTML = A.prop('wresume', it.artState === 'me' ? 'me' : 'default') || '';
        if (wrTagL) wrTagL.textContent = ctrl.cfg.left || '';
        if (wrTagR) wrTagR.textContent = ctrl.cfg.right || '';
        if (wrPileL) wrPileL.style.height = (18 + Math.min(6, leftPile) * 7) + 'px';
        if (wrPileR) wrPileR.style.height = (18 + Math.min(6, rightPile) * 7) + 'px';
      } else if (ctrl.cfg.skin === 'brush') {
        var texts = ctrl.cfg.plankTexts || [];
        for (var i = 0; i < wbPlanks.length; i++) {
          var ch = i < completed ? (texts[i] || '') : '';
          if (wbPlanks[i].textContent !== ch) wbPlanks[i].textContent = ch;
          wbPlanks[i].className = 'wb-plank' + (i < completed ? ' written' : '');
        }
        setPos(wbBrush, st.markerPos); // calc 留出标记宽度的左右边距
      } else if (ctrl.cfg.skin === 'sign') {
        var tilt = Math.round((st.markerPos - 0.5) * 28); // 杆顶左右各歪 14°，中间是正的；牌子绕自己的底边中点转（先平移回正再转）
        if (wsPlank && wsPlank.style) wsPlank.style.transform = 'translateX(-50%) rotate(' + tilt + 'deg)';
        if (wsPole && wsPole.style) wsPole.style.transform = 'rotate(' + (tilt / 2) + 'deg)';
      } else if (ctrl.cfg.skin === 'form') {
        for (var r = 0; r < wfRows.length; r++) wfRows[r].className = 'wf-row' + (r < completed ? ' filled' : '');
        setPos(wfPen, st.markerPos);
      } else if (ctrl.cfg.skin === 'finger') {
        for (var fc = 0; fc < fnCreases.length; fc++) fnCreases[fc].className = 'fn-crease' + (fc < completed ? ' flat' : '');
        if (fnCurl) {
          fnCurl.style.transform = 'scale(' + Math.max(0, 1 - completed / st.rounds) + ')';
          fnCurl.className = 'fn-curl' + (completed >= st.rounds ? ' flat' : '');
        }
        setPos(fnMarker, st.markerPos);
      } else if (ctrl.cfg.skin === 'guard') {
        if (A && guList && st.roundIdx >= 0 && lastSheet !== st.roundIdx) {
          lastSheet = st.roundIdx;
          guList.innerHTML = A.prop(['receipt', 'contract', 'badge'][lastSheet]) || '';
        }
        if (guGuard) {
          setPos(guGuard, st.markerPos);
          var back = st.markerPos >= (ctrl.cfg.farFrom || 0.7); // 远端三成算背对你
          if (A && guGuard._back !== back) { guGuard._back = back; guGuard.innerHTML = A.prop('guard', back ? 'back' : 'front') || ''; }
        }
      } else if (ctrl.cfg.skin === 'ticket') {
        if (tkLight) {
          var active = st.phase === 'round' && st.inZone;
          tkLight.className = 'tk-light' + (active ? ' lit' : '');
          var sign = active ? '到你了' : (st.phase === 'round' || st.phase === 'intro' ? '请稍候' : '办好了');
          if (tkLight.textContent !== sign) tkLight.textContent = sign;
        }
        setPos(tkMarker, st.markerPos);
      }
    }
    paint();
    function frame(ts) {
      if (!alive) return;
      var dt = last == null ? 16 : Math.min(50, ts - last);
      last = ts;
      try { ctrl.step(dt); } catch (e) {}
      paint();
      raf = doc.defaultView && doc.defaultView.requestAnimationFrame ? doc.defaultView.requestAnimationFrame(frame) : 0;
    }
    if (doc.defaultView && doc.defaultView.requestAnimationFrame) raf = doc.defaultView.requestAnimationFrame(frame);
    ctrl.stop = function () {
      alive = false;
      if (raf && doc.defaultView && doc.defaultView.cancelAnimationFrame) doc.defaultView.cancelAnimationFrame(raf);
      el.innerHTML = '';
      el.className = '';
    };
    return ctrl;
  }

  return { create: create, mount: mount };
})();