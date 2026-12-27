/* 六壬神课（原名六壬课程，2026-10-22 改名）· 路由 / 渲染 / 起盘台 / 搜索 / 阅读位置
   ⚠️ 内容全在 data/*.js（由 build.py 从 content/*.md 生成），本文件不放内容。 */
'use strict';
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
var M = window.DATA_META || { counts: {}, plan: [], list: [] };

var K = {
  read: 'liuren_course_read', last: 'liuren_course_last', pos: 'liuren_course_pos',
  basicread: 'liuren_basic_course_read', basicpos: 'liuren_basic_course_pos',
  counts: 'liuren_course_counts', theme: 'liuren_course_theme',
  progopen: 'liuren_course_progopen',
  qseen: 'liuren_course_qseen', qopen: 'liuren_course_qopen',
  mfseen: 'liuren_course_mfseen', tjseen: 'liuren_course_tjseen',
  st: 'liuren_course_st', stseen: 'liuren_course_st_seen',
  stsess: 'liuren_course_st_sess', wrong: 'liuren_course_wrong',
  wrongsess: 'liuren_course_wrong_sess', sttab: 'liuren_course_st_tab'
};
// ⚠️ 这个项目原本没有 esc——课例的标题/占类是从 md 抄来的纯文本，
//    但插进 innerHTML 前照样得转义，别图省事直接拼。
function esc(t) {
  return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

/* 已读一律手动标：案例圆点、课文已读都不再按停留时间自动点亮（2026-11-09 用户要求）。
   页面底部有「标记为已读」按钮，点一下标上、再点取消。 */
function markSeenLater() {}
function addToggleBtn(box, getOn, setOn) {
  if (!box) return;
  var old = box.querySelector('.read-toggle'); if (old) old.parentNode.removeChild(old);
  var b = document.createElement('button');
  function paint() { var on = getOn(); b.className = 'btn read-toggle' + (on ? ' pri' : ''); b.textContent = on ? '✓ 已读（点一下取消）' : '☐ 标记为已读'; }
  b.style.cssText = 'width:100%;margin:22px 0 0';
  b.onclick = function () { setOn(!getOn()); paint(); };
  paint(); box.appendChild(b);
}
function addSeenBtn(box, storageKey, itemKey) {
  addToggleBtn(box, function () { return !!load(storageKey, {})[itemKey]; },
    function (on) { var v = load(storageKey, {}); if (on) v[itemKey] = Date.now(); else delete v[itemKey]; save(storageKey, v); });
}
function addLessonBtn(box, key, id) {
  addToggleBtn(box, function () { return (load(key, {})[id] || 0) >= 90; },
    function (on) { var r = load(key, {}); if (on) r[id] = 100; else r[id] = Math.min(r[id] || 0, 89); save(key, r); });
}

/* 课程“已读”也要防误触：必须在同一课前台累计停留满 5 分钟，且阅读位置
   到达 90%，两个条件同时满足才写成完成。五分钟以前仍记录阅读位置，但最多
   记到 89%，这样快速拖到底不会立刻点亮“已读”。切课后重新计时。 */
var lessonReadGate = { timer: null, screen: '', id: '', key: '', ready: false,
                       elapsed: 0, started: 0, maxPct: 0 };
function lessonReadDelay() { return Number(window.__READ_DELAY_MS) || 5 * 60 * 1000; }
function saveLessonPct(pct) {
  var g = lessonReadGate;
  if (!g.key || !g.id || cur.scr !== g.screen || String(cur.id) !== String(g.id)) return;
  g.maxPct = Math.max(g.maxPct, pct);
  var shown = Math.min(89, g.maxPct);   // 已读只能手动标，位置最多记到 89%
  var r = load(g.key, {});
  if (shown > (r[g.id] || 0)) { r[g.id] = shown; save(g.key, r); }
}
function finishLessonReadDelay() {
  var g = lessonReadGate;
  g.timer = null;
  if (cur.scr !== g.screen || String(cur.id) !== String(g.id) || document.hidden) return;
  g.elapsed = lessonReadDelay(); g.started = 0; g.ready = true;
  saveLessonPct(g.maxPct);
}
function resumeLessonReadDelay() {
  return;   // 不再计时自动已读
  var g = lessonReadGate;
  if (!g.id || g.ready || g.timer || document.hidden || cur.scr !== g.screen || String(cur.id) !== String(g.id)) return;
  g.started = Date.now();
  g.timer = setTimeout(finishLessonReadDelay, Math.max(0, lessonReadDelay() - g.elapsed));
}
function pauseLessonReadDelay() {
  var g = lessonReadGate;
  if (g.started) { g.elapsed += Date.now() - g.started; g.started = 0; }
  clearTimeout(g.timer); g.timer = null;
}
function startLessonReadDelay(screen, id, key) {
  pauseLessonReadDelay();
  var old = load(key, {})[id] || 0;
  lessonReadGate = { timer: null, screen: screen, id: id, key: key,
                     ready: old >= 90, elapsed: 0, started: 0, maxPct: old };
  resumeLessonReadDelay();
}
function stopLessonReadDelay() {
  pauseLessonReadDelay();
  lessonReadGate = { timer: null, screen: '', id: '', key: '', ready: false,
                     elapsed: 0, started: 0, maxPct: 0 };
}
document.addEventListener('visibilitychange', function () {
  if (document.hidden) pauseLessonReadDelay(); else resumeLessonReadDelay();
});

/* ── 课例编号迁移（一次性）────────────────────────────────
   2026-08-25 把课例号按占类重排成每类连续（求财 1-24、求官 25-46…），
   ⚠️ qseen/qopen 是**按例号存的**，不迁移的话「看过/展开过」的记录会全部错位。
   OLD[i] ＝ 新号 i+1 对应的旧号；跑过一次就打上 K.qnum 标记，不再重复。
   以后再重排，把 QNUM 往上抬一版并换掉 OLD 即可。 */
K.qnum = 'liuren_course_qnum';
var QNUM = 'v2';
var QOLD = [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,186,187,189,22,23,24,25,26,27,28,29,30,31,32,33,34,155,161,162,163,164,169,170,171,183,35,36,37,38,39,40,41,42,43,44,45,46,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,179,180,181,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,145,146,150,151,152,153,92,93,94,95,96,97,98,99,100,101,182,184,185,102,103,104,105,106,107,144,147,148,149,108,109,110,111,112,113,114,115,116,117,174,175,176,118,119,120,121,122,123,124,125,126,188,154,156,157,158,159,160,165,166,167,168,172,173,177,178];
(function migrateQuizNums() {
  try {
    if (localStorage.getItem(K.qnum) === QNUM) return;
    var o2n = {};
    for (var i = 0; i < QOLD.length; i++) o2n[QOLD[i]] = i + 1;
    [K.qseen, K.qopen].forEach(function (k) {
      var v = load(k, null);
      if (!v) return;
      var out = {};
      Object.keys(v).forEach(function (n) { var nn = o2n[+n]; if (nn) out[nn] = v[n]; });
      save(k, out);
    });
    localStorage.setItem(K.qnum, QNUM);
  } catch (e) {}
})();

/* ── 按需加载 data-course.js ───────────────────────────────
   ⚠️ 必须带 ?v=：微信 X5 会无视 query 按路径缓存，但其余浏览器靠它拿到新内容；
   只 bump sw 版本救不了这个按需加载的大文件。 */
var VER = encodeURIComponent(M.built || '0');
/* ⚠️ 2026-10-22：微信 X5 无视 ?v=、按**路径**缓存，用户在微信里整页都是旧版（截图为证）。
   所以 build.py 把静态文件复制进 b/<内容哈希>/，index.html 改指向那里，并在页面里设 window.ASSET。
   按需加载的文件也得走这个前缀，否则数据包照样被 X5 钉在旧版。本地直接开源文件时 ASSET 为空。 */
var ASSET = window.ASSET || '';
var _loading = null;
function needCourse() {
  if (window.DATA_COURSE) return Promise.resolve(window.DATA_COURSE);
  if (_loading) return _loading;
  _loading = new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = ASSET + 'data/data-course.js?v=' + VER;
    s.onload = function () { res(window.DATA_COURSE); };
    s.onerror = function () { _loading = null; rej(new Error('课文加载失败')); };
    document.head.appendChild(s);
  });
  return _loading;
}
var _basicLoading = null;
function needBasicCourse() {
  if (window.DATA_BASIC_COURSE) return Promise.resolve(window.DATA_BASIC_COURSE);
  if (_basicLoading) return _basicLoading;
  _basicLoading = new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = ASSET + 'data/data-basic-course.js?v=' + VER;
    s.onload = function () { res(window.DATA_BASIC_COURSE); };
    s.onerror = function () { _basicLoading = null; rej(new Error('初中级课文加载失败')); };
    document.head.appendChild(s);
  });
  return _basicLoading;
}
var _refLoading = null;
function needRef() {
  if (window.DATA_REF) return Promise.resolve(window.DATA_REF);
  if (_refLoading) return _refLoading;
  _refLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    var retried = false;
    el.src = ASSET + 'data/data-ref.js?v=' + VER;      // ⚠️ 同 data-course.js，按需加载必须带 ?v=
    el.onload = function () { res(window.DATA_REF); };
    el.onerror = function () {
      // 用户可能仍拿着微信缓存的旧 index/app，而旧哈希目录已过期。此时退回
      // 根目录的最新版数据，避免明明联网却显示“网络失败”。
      if (!retried && ASSET) {
        retried = true;
        el.src = 'data/data-ref.js?v=' + VER + '&fallback=1';
        return;
      }
      _refLoading = null; rej(new Error('速查表加载失败'));
    };
    document.head.appendChild(el);
  });
  return _refLoading;
}
var _mindmapLoading = null;
function needMindmap() {
  if (window.DATA_MINDMAP) return Promise.resolve(window.DATA_MINDMAP);
  if (_mindmapLoading) return _mindmapLoading;
  _mindmapLoading = new Promise(function (res, rej) {
    var el = document.createElement('script'), retried = false;
    el.src = ASSET + 'data/data-mindmap.js?v=' + VER;
    el.onload = function () { res(window.DATA_MINDMAP); };
    el.onerror = function () {
      if (!retried && ASSET) { retried = true; el.src = 'data/data-mindmap.js?v=' + VER + '&fallback=1'; return; }
      _mindmapLoading = null; rej(new Error('导图加载失败'));
    };
    document.head.appendChild(el);
  });
  return _mindmapLoading;
}
/* 总览导图：根→5 大块→节点；节点点开看关键词，再点「进入」跳课文。 */
function mmGo(v) { show('lesson', v); }
/* 导图（图形版）：左→右的树，带连线；可拖动、双指/滚轮缩放；点节点展开关键词。 */
function renderMindmap(box, mm) {
  if (!mm || !mm.branches) { box.innerHTML = ''; return; }
  box.innerHTML = '<div class="mm-bar"><button class="on" data-m="g">图</button><button data-m="l">列表</button>' +
    '<input class="mm-q" type="search" placeholder="搜关键词" title="拖动平移 · 双指/滚轮缩放 · 点节点看要点"><span class="mm-prog"></span><button class="mm-fit">复位</button></div>' +
    '<div class="mm-view"><svg class="mm-svg"></svg></div><div class="mm-list" hidden></div>';
  var view = $('.mm-view', box), svg = $('.mm-svg', box), list = $('.mm-list', box);
  renderMindmapList(list, mm);
  $$('.mm-bar [data-m]', box).forEach(function (b) {
    b.onclick = function () {
      $$('.mm-bar [data-m]', box).forEach(function (x) { x.classList.toggle('on', x === b); });
      view.hidden = b.dataset.m !== 'g'; list.hidden = b.dataset.m === 'g';
    };
  });
  var NS = 'http://www.w3.org/2000/svg', open = {}, T = { x: 0, y: 0, k: 1 }, fitted = false;
  var doneKey = 'mm-done:' + location.pathname, done = {};
  try { done = JSON.parse(localStorage.getItem(doneKey) || '{}') || {}; } catch (e) { done = {}; }
  function saveDone() { try { localStorage.setItem(doneKey, JSON.stringify(done)); } catch (e) {} }
  function qwords() { return (($('.mm-q', box) || {}).value || '').trim().split(/\s+/).filter(Boolean); }
  function el(tag, attrs, txt) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (txt != null) e.textContent = txt;
    return e;
  }
  function tw(s, fs) { var w = 0; for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 255 ? fs : fs * 0.58; return w; }
  function links(n) {
    var r = [];
    [['go', n.go], ['go2', n.go2]].forEach(function (p, i) {
      if (p[1] == null || p[1] === '') return;
      r.push({ v: p[1], t: (typeof p[1] === 'number') ? '进入第 ' + p[1] + ' 章 ›' : '进入' + (n.go2 ? (i ? '（下）' : '（上）') : '') + ' ›' });
    });
    return r;
  }
  function wrap(s, n) { var o = []; s = s.replace(/：/, '：\n').split('\n'); s.forEach(function (p) { for (var i = 0; i < p.length; i += n) o.push(p.slice(i, i + n)); }); return o; }
  function mark(gg, n, cx) {
    gg.appendChild(el('circle', { cx: cx, cy: n.y, r: 7, class: 'mm-mk' + (n.on ? ' on' : '') }));
    gg.appendChild(el('path', { d: 'M' + (cx - 3.5) + ',' + n.y + 'h7' + (n.on ? '' : 'M' + cx + ',' + (n.y - 3.5) + 'v7'), class: 'mm-mkp' + (n.on ? ' on' : '') }));
  }
  function draw() {
    svg.innerHTML = '';
    var g = el('g', {}), FS = 13, KH = 26, GAP = 40;
    // 1) 建树：根→大块→节点→（要点 / 章节小标题→更细） ；open 控制展开
    function build() {
      var W = qwords(), root = { t: mm.title, d: 0, ch: [], key: 'r' };
      mm.branches.forEach(function (b, bi) {
        var B = { t: b.t, sub: b.range, d: 1, c: bi % 5, key: 'b' + bi, ch: [], par: root }; root.ch.push(B);
        b.nodes.forEach(function (n, ni) {
          var key = bi + '-' + ni, hay = n.t + n.kw.join('') + (n.sec || []).map(function (x) { return x.t + (x.sub || []).join(''); }).join(''),
            hit = W.length > 0 && W.every(function (w) { return hay.indexOf(w) >= 0; }),
            N = { t: (done[key] ? '✓ ' : '') + n.t, d: 2, c: bi % 5, key: key, ch: [], par: B, tog: true, on: !!open[key] || hit, dim: W.length > 0 && !hit, dn: !!done[key] };
          B.ch.push(N);
          if (!N.on) return;
          n.kw.forEach(function (k) { N.ch.push({ t: k, d: 3, c: bi % 5, kind: 'kw', ch: [], par: N }); });
          (n.sec || []).forEach(function (s, si) {
            var sk = key + '/' + si, has = !!(s.sub && s.sub.length), S = { t: s.t, d: 3, c: bi % 5, kind: has ? 'sec' : 'kw', key: sk, ch: [], par: N, tog: has, on: !!open[sk] || (W.length > 0 && W.every(function (w) { return (s.t + (s.sub || []).join('')).indexOf(w) >= 0; })) };
            N.ch.push(S);
            if (S.on) s.sub.forEach(function (u) { S.ch.push({ t: u, d: 4, c: bi % 5, kind: 'kw', ch: [], par: S }); });
          });
          links(n).forEach(function (l) { N.ch.push({ t: l.t, d: 3, c: bi % 5, kind: 'go', v: l.v, ch: [], par: N }); });
          N.ch.push({ t: done[key] ? '✓ 已复习（点此取消）' : '标记为已复习', d: 3, c: bi % 5, kind: 'done', nk: key, ch: [], par: N });
        });
      });
      return root;
    }
    var root = build(), maxd = {};
    var FSZ = [15, 14, 13, 12, 12];
    (function walk(n) { n.w = tw(n.t, FSZ[n.d]) + (n.d === 0 ? 24 : n.d < 3 ? 24 : 18) + (n.tog ? 20 : 0); maxd[n.d] = Math.max(maxd[n.d] || 0, n.w); n.ch.forEach(walk); })(root);
    var xs = [0];
    for (var d = 1; d <= 4; d++) xs[d] = xs[d - 1] + (maxd[d - 1] || 0) + GAP;
    var y = 0;
    (function place(n) {
      if (!n.ch.length) { var h = n.d <= 2 ? 40 : KH; n.y = y + h / 2; y += h; if (n.d === 1) y += 0; return; }
      n.ch.forEach(place);
      n.y = (n.ch[0].y + n.ch[n.ch.length - 1].y) / 2;
      if (n.d === 1) y += 14;
    })(root);
    var lines = [], nodes = [];
    (function coll(n) { n.ch.forEach(function (c) { lines.push([n, c]); coll(c); }); nodes.push(n); })(root);
    lines.forEach(function (p) {
      var a = p[0], b = p[1], ax = xs[a.d] + maxd[a.d] * 0 + a.w, bx = xs[b.d], m = (ax + bx) / 2, c = b.c == null ? 0 : b.c;
      g.appendChild(el('path', { d: 'M' + ax + ',' + a.y + 'C' + m + ',' + a.y + ' ' + m + ',' + b.y + ' ' + bx + ',' + b.y, class: 'mm-ln', style: '--c:var(--mm' + c + ')' }));
    });
    nodes.forEach(function (n) {
      var x = xs[n.d], c = n.c == null ? 0 : n.c, st = '--c:var(--mm' + c + ')', gg = el('g', {});
      if (n.d === 0) {
        var ls = wrap(n.t, 9), rh = ls.length * 20 + 16, rw = 0; ls.forEach(function (l) { rw = Math.max(rw, tw(l, 15)); });
        n.w = rw + 24;
        gg.appendChild(el('rect', { x: x, y: n.y - rh / 2, width: n.w, height: rh, rx: 8, class: 'mm-rt' }));
        ls.forEach(function (l, i) { gg.appendChild(el('text', { x: x + n.w / 2, y: n.y - rh / 2 + 23 + i * 20, 'text-anchor': 'middle', class: 'mm-t0' }, l)); });
      } else if (n.d === 1) {
        gg.appendChild(el('rect', { x: x, y: n.y - 17, width: n.w, height: 34, rx: 8, class: 'mm-br', style: st }));
        gg.appendChild(el('text', { x: x + n.w / 2, y: n.y + 1, 'text-anchor': 'middle', class: 'mm-t1' }, n.t));
        gg.appendChild(el('text', { x: x + n.w / 2, y: n.y + 28, 'text-anchor': 'middle', class: 'mm-t3' }, n.sub));
      } else if (n.d === 2) {
        gg.setAttribute('class', 'mm-nd' + (n.on ? ' on' : '') + (n.dn ? ' dn' : '') + (n.dim ? ' dim' : '')); gg.style.cursor = 'pointer';
        gg.appendChild(el('rect', { x: x, y: n.y - 15, width: n.w, height: 30, rx: 8, class: 'mm-no', style: st }));
        gg.appendChild(el('text', { x: x + (n.w - 20) / 2 + 2, y: n.y + 5, 'text-anchor': 'middle', class: 'mm-t2' }, n.t));
        gg.addEventListener('click', function () { if (moved) return; open[n.key] = !open[n.key]; draw(); });
        mark(gg, n, x + n.w - 13);
      } else {
        var cls = n.kind === 'done' ? 'mm-donebtn' : n.kind === 'go' ? 'mm-gob' : n.kind === 'sec' ? 'mm-sec' + (n.on ? ' on' : '') : 'mm-kw';
        gg.appendChild(el('rect', { x: x, y: n.y - 11, width: n.w, height: 22, rx: 11, class: cls, style: st }));
        gg.appendChild(el('text', { x: x + 9, y: n.y + 4, class: n.kind === 'go' ? 'mm-t5' : (n.kind === 'sec' && n.on ? 'mm-t5' : 'mm-t4') }, n.t));
        if (n.kind === 'done') { gg.style.cursor = 'pointer'; gg.addEventListener('click', function () { if (moved) return; if (done[n.nk]) delete done[n.nk]; else done[n.nk] = 1; saveDone(); draw(); }); }
        if (n.kind === 'go') { gg.style.cursor = 'pointer'; gg.addEventListener('click', function () { if (!moved) mmGo(n.v); }); }
        if (n.tog) mark(gg, n, x + n.w - 13);
        if (n.kind === 'sec' && n.tog) { gg.style.cursor = 'pointer'; gg.addEventListener('click', function () { if (moved) return; open[n.key] = !open[n.key]; draw(); }); }
      }
      g.appendChild(gg);
    });
    svg.appendChild(g);
    var tot = 0; mm.branches.forEach(function (b) { tot += b.nodes.length; });
    var pg = $('.mm-prog', box); if (pg) pg.textContent = '已复习 ' + Object.keys(done).length + '/' + tot;
    var right = 0; nodes.forEach(function (n) { right = Math.max(right, xs[n.d] + n.w); });
    svg._g = g; svg._bb = { w: right, h: y, fitW: xs[3] };
    apply();
  }
  function apply() { if (svg._g) svg._g.setAttribute('transform', 'translate(' + T.x + ',' + T.y + ') scale(' + T.k + ')'); }
  function fit() {
    var W = view.clientWidth || 340, H = view.clientHeight || 460, bb = svg._bb;
    var k = Math.min(W > 900 ? 1.7 : 1, (W - 16) / (bb.fitW || bb.w), (H - 16) / bb.h);   // 宽屏允许放大，别缩在左上角留大片空白   // 默认只摆到「要点」列之前，宽度按前三列估
    T.k = Math.max(0.35, k); T.x = 8; T.y = 8; apply();
  }
  var moved = false, pts = {}, last = null;
  function dist() { var a = Object.keys(pts).map(function (k) { return pts[k]; }); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
  function zoomAt(cx, cy, f) {
    var r = view.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
    var nk = Math.max(0.25, Math.min(3, T.k * f)); f = nk / T.k;
    T.x = px - (px - T.x) * f; T.y = py - (py - T.y) * f; T.k = nk; apply();
  }
  view.addEventListener('pointerdown', function (e) {
    pts[e.pointerId] = { x: e.clientX, y: e.clientY }; last = { x: e.clientX, y: e.clientY }; moved = false;
    if (Object.keys(pts).length === 2) view._d = dist();
  });
  view.addEventListener('pointermove', function (e) {
    if (!pts[e.pointerId]) return;
    var n = Object.keys(pts).length;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (n === 2) {
      var d = dist(); if (view._d) { var a = Object.keys(pts).map(function (k) { return pts[k]; }); zoomAt((a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, d / view._d); }
      view._d = d; moved = true; return;
    }
    var dx = e.clientX - last.x, dy = e.clientY - last.y;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true; T.x += dx; T.y += dy; last = { x: e.clientX, y: e.clientY }; apply();
  });
  function up(e) { delete pts[e.pointerId]; view._d = 0; last = { x: e.clientX, y: e.clientY }; setTimeout(function () { if (!Object.keys(pts).length) moved = false; }, 30); }
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up); view.addEventListener('pointerleave', up);
  view.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  $('.mm-fit', box).onclick = fit;
  $('.mm-q', box).oninput = function () { draw(); };
  draw();
  // 容器首次可见后再适配（details 折叠时宽度为 0）
  var tries = 0;
  (function wait() { if (view.clientWidth > 0 || tries++ > 20) { if (!fitted) { fitted = true; fit(); } } else setTimeout(wait, 150); })();
}

function renderMindmapList(box, mm) {
  if (!mm || !mm.branches) { box.innerHTML = ''; return; }
  var html = '<div class="mm-root"><b>' + esc(mm.title) + '</b><p>' + esc(mm.intro) + '</p></div>';
  mm.branches.forEach(function (b, i) {
    html += '<div class="mm-b mm-c' + (i % 5) + ' open"><button class="mm-bh"><b>' + esc(b.t) + '</b><span>' + esc(b.range) + '</span></button><div class="mm-ns">';
    b.nodes.forEach(function (n) {
      html += '<div class="mm-n"><button class="mm-nt">' + esc(n.t) + '</button><div class="mm-d"><span>' +
        n.kw.map(esc).join('</span><span>') + '</span><button class="mm-go" data-go="' + n.go + '">进入' + (n.go2 ? '（上）' : '') + ' ›</button>' +
        (n.go2 ? '<button class="mm-go" data-go="' + n.go2 + '">进入（下） ›</button>' : '') + '</div></div>';
    });
    html += '</div></div>';
  });
  box.innerHTML = html;
  $$('.mm-bh', box).forEach(function (h) { h.onclick = function () { h.parentNode.classList.toggle('open'); }; });
  $$('.mm-nt', box).forEach(function (h) { h.onclick = function () { h.parentNode.classList.toggle('open'); }; });
  $$('.mm-go', box).forEach(function (g) { g.onclick = function () { show('lesson', g.dataset.go); }; });
}
var _reviewLoading = null;
function needReview() {
  if (window.DATA_REVIEW) return Promise.resolve(window.DATA_REVIEW);
  if (_reviewLoading) return _reviewLoading;
  _reviewLoading = new Promise(function (res, rej) {
    var el = document.createElement('script'), retried = false;
    el.src = ASSET + 'data/data-review.js?v=' + VER;
    el.onload = function () { res(window.DATA_REVIEW); };
    el.onerror = function () {
      if (!retried && ASSET) { retried = true; el.src = 'data/data-review.js?v=' + VER + '&fallback=1'; return; }
      _reviewLoading = null; rej(new Error('复习卡加载失败'));
    };
    document.head.appendChild(el);
  });
  return _reviewLoading;
}
/* 十一步断课流程（第 17 课）：复习时当目录用，点每一步直达对应课。 */
var FLOW = [
  ['起盘', [['①定四柱', 'L01'], ['②定月将、起天盘', 'L02'], ['③定贵人、排十二天将', 'L03'], ['④日干寄宫、起四课', 'L04'],
            ['⑤九宗门取三传', 'L05'], ['⑥遁干六亲旬空年命', 'L07']]],
  ['立局', [['⑦立太极点', 'L14'], ['⑧扫七处', 'L13']]],
  ['读事', [['⑨定类神', 'L12'], ['⑩读三传', 'L15']]],
  ['落断', [['⑪定应期', 'L16']]]
];
var RV_TEST = false;   // false＝速览（默认，刷完课程快速过要点）；true＝自测（先遮住答案）
function renderReview(all) {
  var out = $('#refList'), kw = $('#rq').value.trim(), words = kw.split(/\s+/).filter(Boolean);
  var hit = (all || []).filter(function (r) {
    return words.every(function (w) { return (r.title + r.text).indexOf(w) >= 0; });
  });
  var html = '';
  if (!words.length) {
    html += '<details class="rv-flow rv-mm" open><summary>总览导图 · 先有整体思路</summary><div id="mmBox"></div></details>';
    html += '<details class="rv-flow" open><summary>十一步断课流程 · 点一步直达那一课</summary>' + FLOW.map(function (st) {
      return '<div class="rv-stage"><b>' + st[0] + '</b><span>' + st[1].map(function (x) {
        return '<button data-go="' + x[1] + '">' + esc(x[0]) + '</button>'; }).join('') + '</span></div>';
    }).join('') + '</details>';
    html += '<div class="rv-tip"><span><button id="rvMode">' + (RV_TEST ? '改为速览' : '改为自测') + '</button></span>' +
      '<span>' + (RV_TEST ? '先答「问」，再点开看答案' : '速览：问与结论全显示，点开看总表') + '</span><button id="rvAll">全部展开</button></div>';
  }
  if (!hit.length) { out.innerHTML = html + '<p class="muted">没找到。换个词试试。</p>'; return; }
  var cur = '';
  hit.forEach(function (r) {
    var g = r.kind === 'main' ? '大六壬通解课程' : '大六壬初中级课程';
    if (g !== cur) { cur = g; html += '<div class="refpart">' + g + '</div>'; }
    html += '<div class="refi rv"><button class="refh"><b>' + esc(r.title) + '</b></button>' +
      '<div class="rv-q"><i>问</i>' + r.q + '</div>' +
      '<div class="rv-a"><i>答</i>' + r.concl + '</div>' +
      '<div class="refb">' +
      (r.table ? '<div class="rv-t">' + esc(r.tt) + '</div>' + r.table : '') +
      (r.rule ? '<div class="rv-r"><b>' + esc(r.rt) + '</b>' + r.rule + '</div>' : '') +
      '<button class="refj" data-id="' + r.id + '" data-k="' + r.kind + '">到第 ' + r.num + ' 课看全文 ›</button></div></div>';
  });
  out.innerHTML = html;
  out.classList.toggle('rv-test', RV_TEST);
  var mmb = $('#mmBox', out);
  if (mmb) needMindmap().then(function (mm) { renderMindmap(mmb, mm); });
  var md_ = $('#rvMode', out);
  if (md_) md_.onclick = function () { RV_TEST = !RV_TEST; renderReview(all); };
  $$('.rv-stage button', out).forEach(function (b) { b.onclick = function () { show('lesson', b.dataset.go); }; });
  var all_ = $('#rvAll', out);
  if (all_) all_.onclick = function () {
    var open = all_.textContent === '全部展开';
    $$('.refi.rv', out).forEach(function (d) { d.classList.toggle('open', open); });
    all_.textContent = open ? '全部收起' : '全部展开';
  };
  $$('.refi', out).forEach(function (d) {
    var head = d.querySelector('.refh'), q = d.querySelector('.rv-q');
    head.onclick = function () { d.classList.toggle('open'); };
    if (q) q.onclick = head.onclick;
    var j = d.querySelector('.refj');
    if (j) j.onclick = function (e) { e.stopPropagation(); show(j.dataset.k === 'basic' ? 'basiclesson' : 'lesson', j.dataset.id); };
  });
}
var _basicRefLoading = null;
function needBasicRef() {
  if (window.DATA_BASIC_REF) return Promise.resolve(window.DATA_BASIC_REF);
  if (_basicRefLoading) return _basicRefLoading;
  _basicRefLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    var retried = false;
    el.src = ASSET + 'data/data-basic-ref.js?v=' + VER;
    el.onload = function () { res(window.DATA_BASIC_REF); };
    el.onerror = function () {
      if (!retried && ASSET) {
        retried = true;
        el.src = 'data/data-basic-ref.js?v=' + VER + '&fallback=1';
        return;
      }
      _basicRefLoading = null; rej(new Error('初中级速查加载失败'));
    };
    document.head.appendChild(el);
  });
  return _basicRefLoading;
}
var _geLoading = null;
function needGe() {
  if (window.DATA_GE) return Promise.resolve(window.DATA_GE);
  if (_geLoading) return _geLoading;
  _geLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'data/data-ge.js?v=' + VER;      // ⚠️ 按需加载必须带 ?v=
    el.onload = function () { res(window.DATA_GE); };
    el.onerror = function () { _geLoading = null; rej(new Error('格局详解加载失败')); };
    document.head.appendChild(el);
  });
  return _geLoading;
}
var _extraLoading = null;
function needExtra() {
  if (window.DATA_EXTRA) return Promise.resolve(window.DATA_EXTRA);
  if (_extraLoading) return _extraLoading;
  _extraLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'data/data-extra.js?v=' + VER;   // ⚠️ 按需加载必须带 ?v=
    el.onload = function () { res(window.DATA_EXTRA); };
    el.onerror = function () { _extraLoading = null; rej(new Error('附篇加载失败')); };
    document.head.appendChild(el);
  });
  return _extraLoading;
}
var _xfLoading = null;
function needXf() {
  if (window.DATA_XF) return Promise.resolve(window.DATA_XF);
  if (_xfLoading) return _xfLoading;
  _xfLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'data/data-xf.js?v=' + VER;      // ⚠️ 按需加载必须带 ?v=
    el.onload = function () { res(window.DATA_XF); };
    el.onerror = function () { _xfLoading = null; rej(new Error('象法速查加载失败')); };
    document.head.appendChild(el);
  });
  return _xfLoading;
}
var _bifaLoading = null;
function needBifa() {
  if (window.DATA_BIFA) return Promise.resolve(window.DATA_BIFA);
  if (_bifaLoading) return _bifaLoading;
  _bifaLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'data/data-bifa.js?v=' + VER;   // ⚠️ 按需加载必须带 ?v=（1.4MB，别进首屏）
    el.onload = function () { res(window.DATA_BIFA); };
    el.onerror = function () { _bifaLoading = null; rej(new Error('毕法赋加载失败')); };
    document.head.appendChild(el);
  });
  return _bifaLoading;
}
var _jsLoading = null;
function needJinsuo() {
  if (window.DATA_JINSUO) return Promise.resolve(window.DATA_JINSUO);
  if (_jsLoading) return _jsLoading;
  _jsLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'data/data-jinsuo.js?v=' + VER;   // ⚠️ 按需加载必须带 ?v=
    el.onload = function () { res(window.DATA_JINSUO); };
    el.onerror = function () { _jsLoading = null; rej(new Error('金锁玉匙加载失败')); };
    document.head.appendChild(el);
  });
  return _jsLoading;
}
var _bodyLoading = {};
/* ⭐ 2026-10-23：课例、毕法赋的正文按块拆进 data/q/、data/bf/，点开哪条才加载哪块。
   列表文件里只有标题和检索文字，所以首次进列表快得多。 */
function withBody(kind, it, cb) {
  var B = window.BODY || {}, k = kind + (it.id || it.n);
  if (it.html || B[k]) { cb(it.html || B[k]); return; }
  var key = kind + '/' + it.c;
  if (!_bodyLoading[key]) {
    _bodyLoading[key] = new Promise(function (res, rej) {
      var el = document.createElement('script');
      el.src = ASSET + 'data/' + key + '.js?v=' + VER;   // ⚠️ 按需加载必须带 ?v=
      el.onload = res;
      el.onerror = function () { _bodyLoading[key] = null; rej(new Error('正文加载失败')); };
      document.head.appendChild(el);
    });
  }
  _bodyLoading[key].then(function () { cb((window.BODY || {})[k] || ''); });
}
var _quizLoading = null;
function needQuiz() {
  if (window.DATA_QUIZ) return Promise.resolve(window.DATA_QUIZ);
  if (_quizLoading) return _quizLoading;
  _quizLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'data/data-quiz.js?v=' + VER;    // ⚠️ 同上，按需加载的大文件必须带 ?v=
    el.onload = function () { res(window.DATA_QUIZ); };
    el.onerror = function () { _quizLoading = null; rej(new Error('课例加载失败')); };
    document.head.appendChild(el);
  });
  return _quizLoading;
}
var _mufuLoading = null;
function needMufu() {
  if (window.DATA_MUFU) return Promise.resolve(window.DATA_MUFU);
  if (_mufuLoading) return _mufuLoading;
  _mufuLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'data/data-mufu.js?v=' + VER;
    el.onload = function () { res(window.DATA_MUFU); };
    el.onerror = function () { _mufuLoading = null; rej(new Error('王牧夫案例加载失败')); };
    document.head.appendChild(el);
  });
  return _mufuLoading;
}
var _tongjieLoading = null;
function needTongjie() {
  if (window.DATA_TONGJIE) return Promise.resolve(window.DATA_TONGJIE);
  if (_tongjieLoading) return _tongjieLoading;
  _tongjieLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'data/data-tongjie.js?v=' + VER;
    el.onload = function () { res(window.DATA_TONGJIE); };
    el.onerror = function () { _tongjieLoading = null; rej(new Error('通解案例加载失败')); };
    document.head.appendChild(el);
  });
  return _tongjieLoading;
}
var _tongjieSearchLoading = null;
function needTongjieSearch() {
  if (window.DATA_TONGJIE_SEARCH) return Promise.resolve(window.DATA_TONGJIE_SEARCH);
  if (_tongjieSearchLoading) return _tongjieSearchLoading;
  _tongjieSearchLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'data/data-tongjie-search.js?v=' + VER;
    el.onload = function () { res(window.DATA_TONGJIE_SEARCH); };
    el.onerror = function () { _tongjieSearchLoading = null; rej(new Error('通解全文索引加载失败')); };
    document.head.appendChild(el);
  });
  return _tongjieSearchLoading;
}
var _triDrillLoading = null;
function needTriDrill() {
  if (window.LR_DRILL) return Promise.resolve(window.LR_DRILL);
  if (_triDrillLoading) return _triDrillLoading;
  _triDrillLoading = new Promise(function (res, rej) {
    var el = document.createElement('script'), retried = false;
    el.src = ASSET + 'data/data-tridrill.js?v=' + VER;
    el.onload = function () { res(window.LR_DRILL); };
    el.onerror = function () {
      if (!retried && ASSET) { retried = true; el.src = 'data/data-tridrill.js?v=' + VER + '&fallback=1'; return; }
      _triDrillLoading = null; rej(new Error('三阶特训题库加载失败'));
    };
    document.head.appendChild(el);
  });
  return _triDrillLoading;
}
var _stLoading = null;
function needSt() {
  if (window.DATA_ST) return Promise.resolve(window.DATA_ST);
  if (_stLoading) return _stLoading;
  _stLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    var retried = false;
    el.src = ASSET + 'data/data-st.js?v=' + VER;
    el.onload = function () { res(window.DATA_ST); };
    el.onerror = function () {
      if (!retried && ASSET) {
        retried = true;
        el.src = 'data/data-st.js?v=' + VER + '&fallback=1';
        return;
      }
      _stLoading = null; rej(new Error('章节题库加载失败'));
    };
    document.head.appendChild(el);
  });
  return _stLoading;
}
function lessonById(id) {
  var a = window.DATA_COURSE || [];
  for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
  return null;
}
function basicLessonById(id) {
  var a = window.DATA_BASIC_COURSE || [];
  for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
  return null;
}

/* ── 路由 ───────────────────────────────────────────────
   套壳 view.html 的 iframe 与顶层共享同一条 session history。若本站不碰
   history，读到课文深处一次侧滑会直接退出整个 App 回导航首页。
   所以：前进 pushState，回到栈上已有的屏用 history.go(-n) 折叠，
   popstate 只移动指针**绝不截断栈**（截断会让 forward 找不到原来那屏）。 */
var stack = [], pos = 0, cur = { scr: 'home', id: null };
var TITLES = { home: '六壬神课', courses: '课程', course: '大六壬通解课程', lesson: '',
               basiccourse: '大六壬初中级课程', basiclesson: '', outline: '学习路线',
               lab: '起盘台', search: '搜索', ref: '速查',
               qlist: '课例题库', quiz: '课例', caselist: '案例',
               mflist: '王牧夫入门案例', mufu: '王牧夫案例',
               tjlist: '大六壬通解案例库', tongjie: '通解案例',
               gelist: '格局详解', ge: '格局',
               bflist: '毕法赋', bifa: '毕法', xflist: '象法速查', extra: '附篇', xarch: '附篇',
               jinsuo: '金锁玉匙', practice: '做题练习', drill: '练习', tridrill: '三阶特训',
               st: '章节练习', streport: '章节练习报告' };
var ROOTS = { home: 1, courses: 1, st: 1, qlist: 1, caselist: 1, ref: 1 };
var pendingFind = null;
var scrollPos = {};
var pendingRestoreScroll = null;
function sameId(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
}
function getScrollTop() {
  return window.scrollY || window.pageYOffset || (document.documentElement && document.documentElement.scrollTop) || (document.body && document.body.scrollTop) || 0;
}
function scrScrollKey(scr, id) {
  if (scr === 'st') return id == null ? 'st:list' : '';
  return (scr === 'home' || scr === 'courses' || scr === 'qlist' || scr === 'caselist' || scr === 'ref' || scr === 'mflist' || scr === 'tjlist' || scr === 'gelist' || scr === 'bflist' || scr === 'xflist' || scr === 'jinsuo' || scr === 'search' || scr === 'extra' || scr === 'xarch') ? scr : '';
}
function applyScroll(y) {
  try { window.scrollTo(0, y || 0); } catch (e) {}
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(function () { try { window.scrollTo(0, y || 0); } catch (e) {} });
  }
}

function _apply(scr, id, isBack) {
  stopLessonNarration();
  var prevKey = scrScrollKey(cur.scr, cur.id);
  if (prevKey && (cur.scr !== scr || !sameId(cur.id, id))) {
    scrollPos[prevKey] = getScrollTop();
  }
  if (scr !== 'lesson' && scr !== 'basiclesson') stopLessonReadDelay();
  cur = { scr: scr, id: id };
  $$('.screen').forEach(function (el) { el.classList.remove('active'); });
  var el = $('#s-' + scr);
  if (el) el.classList.add('active');
  $('#btnBack').classList.toggle('on', !(ROOTS[scr] && id == null));
  var tabMap = {
    course: 'courses', basiccourse: 'courses', lesson: 'courses', basiclesson: 'courses',
    practice: 'st', drill: 'st', streport: 'st', lab: 'st',
    mflist: 'caselist', mufu: 'caselist', tjlist: 'caselist', tongjie: 'caselist', qlist: 'caselist', quiz: 'caselist',
    xflist: 'ref', gelist: 'ref', ge: 'ref', jinsuo: 'ref', bflist: 'ref', bifa: 'ref'
  };
  var activeTab = tabMap[scr] || scr;
  $$('.tabbar button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === activeTab); });
  $('#fabToc').classList.toggle('on', scr === 'lesson' || scr === 'basiclesson');
  $('#tocMask').classList.remove('on');
  $('#ttl').textContent = TITLES[scr] || '六壬神课';
  var nextKey = scrScrollKey(scr, id);
  pendingRestoreScroll = (isBack && nextKey && scrollPos[nextKey] != null) ? { key: nextKey, y: scrollPos[nextKey] } : null;
  RENDER[scr] && RENDER[scr](id);
  if (scr !== 'search') save(K.last, { scr: scr, id: id });
  if (scr !== 'lesson' && scr !== 'basiclesson') {
    if (isBack && nextKey && scrollPos[nextKey] != null) applyScroll(scrollPos[nextKey]);
    else window.scrollTo(0, 0);
  }
}
/* 笔记位置钩子（易术堂共用 notes.js 用）：存笔记时记下「现在在哪一节」，笔记本里点「回到出处」就能回来。
 * loc 只放 {scr,id}（站内路由两件套），不放别的，免得以后路由改了存档失效。 */
window.YGN_HOOK = {
  loc: function () { return (cur.scr === 'home' || cur.scr === 'search' || cur.scr === 'mynotes' || cur.scr === 'review') ? null : { scr: cur.scr, id: cur.id }; },
  go: function (l) { if (l && l.scr) show(l.scr, l.id === undefined ? null : l.id); }
};
function show(scr, id, find) {
  pendingFind = find || null;
  if (scr === cur.scr && sameId(id, cur.id)) { if (find) _apply(scr, id); return; }
  for (var k = 0; k <= pos && k < stack.length; k++) {
    if (stack[k].scr === scr && sameId(stack[k].id, id)) {
      if (k < pos) {
        var prevKey = scrScrollKey(cur.scr, cur.id);
        if (prevKey) scrollPos[prevKey] = getScrollTop();
        history.go(k - pos);
        return;
      }
      break;
    }
  }
  stack = stack.slice(0, pos + 1);
  stack.push({ scr: scr, id: id });
  pos = stack.length - 1;
  history.pushState({ i: pos }, '', '');
  _apply(scr, id, false);
}
window.addEventListener('popstate', function (e) {
  var i = (e.state && typeof e.state.i === 'number') ? e.state.i : 0;
  if (i >= stack.length) i = stack.length - 1;
  if (i < 0) i = 0;
  pos = i;
  var t = stack[i] || { scr: 'home', id: null };
  _apply(t.scr, t.id, true);
});
try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}

/* ── 起盘台引擎（第2、3课的两个动作） ───────────────────── */
var Z = '子丑寅卯辰巳午未申酉戌亥'.split('');
var TJN = ['贵', '蛇', '朱', '合', '勾', '青', '空', '虎', '常', '玄', '阴', '后'];
var TJFULL = { 贵: '天乙贵人', 蛇: '螣蛇', 朱: '朱雀', 合: '六合', 勾: '勾陈', 青: '青龙',
               空: '天空', 虎: '白虎', 常: '太常', 玄: '玄武', 阴: '太阴', 后: '天后' };
var GR_D = { 甲: '丑', 戊: '丑', 庚: '丑', 乙: '子', 己: '子', 丙: '亥', 丁: '亥', 辛: '午', 壬: '巳', 癸: '巳' };
var GR_N = { 甲: '未', 戊: '未', 庚: '未', 乙: '申', 己: '申', 丙: '酉', 丁: '酉', 辛: '寅', 壬: '卯', 癸: '卯' };
var ZHOU = '卯辰巳午未申';          // 昼：卯到申用昼贵〔通解上 p23〕
var SHUN = '亥子丑寅卯辰';          // 贵人临此六位顺行（亥天门、巳地户）
var SHEN = { 子: '神后', 丑: '大吉', 寅: '功曹', 卯: '太冲', 辰: '天罡', 巳: '太乙',
             午: '胜光', 未: '小吉', 申: '传送', 酉: '从魁', 戌: '河魁', 亥: '登明' };
var YJM = { 亥: '正月·雨水后', 戌: '二月·春分后', 酉: '三月·谷雨后', 申: '四月·小满后',
            未: '五月·夏至后', 午: '六月·大暑后', 巳: '七月·处暑后', 辰: '八月·秋分后',
            卯: '九月·霜降后', 寅: '十月·小雪后', 丑: '十一月·冬至后', 子: '十二月·大寒后' };
var CELLS = [['巳',1,1],['午',1,2],['未',1,3],['申',1,4],['酉',2,4],['戌',3,4],
             ['亥',4,4],['子',4,3],['丑',4,2],['寅',4,1],['卯',3,1],['辰',2,1]];
function tianpan(yj, zs) {
  var off = (Z.indexOf(yj) - Z.indexOf(zs) + 12) % 12, m = {};
  Z.forEach(function (d) { m[d] = Z[(Z.indexOf(d) + off) % 12]; });
  return m;
}
function tianjiang(gan, shi, tp) {
  var gr = ZHOU.indexOf(shi) >= 0 ? GR_D[gan] : GR_N[gan];
  var dp = Z.filter(function (d) { return tp[d] === gr; })[0];
  var shun = SHUN.indexOf(dp) >= 0, out = {};
  TJN.forEach(function (n, i) {
    var z = Z[((Z.indexOf(gr) + (shun ? i : -i)) % 12 + 12) % 12];
    out[Z.filter(function (k) { return tp[k] === z; })[0]] = n;
  });
  return { tj: out, gr: gr, dp: dp, shun: shun };
}
function panHTML(tp, tj, mid) {
  return '<div class="panwrap"><div class="pan">' + CELLS.map(function (c) {
    return '<div class="gong" style="grid-row:' + c[1] + ';grid-column:' + c[2] + '">' +
      '<span class="tj">' + (tj[c[0]] || '') + '</span>' +
      '<span class="tp">' + (tp[c[0]] || '') + '</span>' +
      '<span class="dp">' + c[0] + '</span></div>';
  }).join('') + '<div class="panmid">' + (mid || '') + '</div></div></div>';
}

/* ── 各屏渲染 ─────────────────────────────────────────── */
var RENDER = {};

RENDER.home = function () {
  var c = M.counts || {};
  var hl = $('#hLesson'); if (hl) hl.textContent = (c.lesson || 0) + (c.basicLesson || 0);
  var hp = $('#hPlan'); if (hp) hp.textContent = (c.planned || 0) + (c.basicLesson || 0);
  var hpan = $('#hPan'); if (hpan) hpan.textContent = (c.pan || 0) + (c.basicPan || 0);
  var hstq = $('#hStQ'); if (hstq) hstq.textContent = c.stQuestions || '—';
  var hcases = $('#hCases'); if (hcases) hcases.textContent = (c.mufu || 0) + (c.tongjie || 0);
  $('#buildInfo').textContent = '内容更新于 ' + (M.built || '');
  var mr = $('#mRef'); if (mr) mr.textContent = c.ref || '—';   // ⚠️ 分母读 counts，别写死
  var mbr = $('#mBasicRef'); if (mbr) mbr.textContent = c.basicRef || '—';
  var mq = $('#mQuiz'); if (mq) mq.textContent = c.quiz || '—';
  var mm = $('#mMufu'); if (mm) mm.textContent = c.mufu || '—';
  var mt = $('#mTongjie'); if (mt) mt.textContent = c.tongjie || '—';
  var cm = $('#cMufu'); if (cm) cm.textContent = c.mufu || '—';
  var ct = $('#cTongjie'); if (ct) ct.textContent = c.tongjie || '—';
  var mtc = $('#mTongjieCourse'); if (mtc) mtc.textContent = c.lesson || '—';
  var mbc = $('#mBasicCourse'); if (mbc) mbc.textContent = c.basicLesson || '—';
  var mg = $('#mGe'); if (mg) mg.textContent = c.ge || '—';
  var mb = $('#mBifa'); if (mb) mb.textContent = c.bifa || '—';
  var mx = $('#mXf'); if (mx) mx.textContent = c.xf || '—';
  var mj = $('#mJs'); if (mj) mj.textContent = c.jinsuo ? (c.jinsuo + '＋' + (c.jinsuob || 0)) : '—';
  var msc = $('#mStCh'); if (msc) msc.textContent = c.stChapters || '—';
  var msq = $('#mStQ'); if (msq) msq.textContent = c.stQuestions || '—';
  var read = load(K.read, {}), done = 0;
  (M.list || []).forEach(function (l) { if ((read[l.id] || 0) >= 90) done++; });
  var total = (M.list || []).length || 1;
  $('#progPct').textContent = done + ' / ' + total + ' 课已读完';
  $('#progBar').style.width = Math.round(done / total * 100) + '%';
  // 25 个课号 chip 占掉大半屏，默认折起来；进度条和"x/25 已读完"照常露在外面
  var pc = $('#progCard'), pt = $('#progTog');
  if (pt && !pt._bound) {
    pt._bound = 1;
    pt.onclick = function () {
      var on = !pc.classList.contains('open');
      pc.classList.toggle('open', on);
      pt.setAttribute('aria-expanded', on ? 'true' : 'false');
      save(K.progopen, on ? 1 : 0);
    };
  }
  if (pc) {
    var on = !!load(K.progopen, 0);
    pc.classList.toggle('open', on);
    if (pt) pt.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  $('#progChips').innerHTML = (M.list || []).map(function (l) {
    var p = read[l.id] || 0;
    return '<span class="chip' + (p >= 90 ? ' done' : '') + '">第' + l.num + '课 ' +
      (p >= 90 ? '已读' : p > 0 ? p + '%' : '未读') + '</span>';
  }).join('');
  var last = load(K.last, null);
  var box = $('#resume');
  if (last && last.scr === 'lesson' && last.id) {
    var it = (M.list || []).filter(function (x) { return x.id === last.id; })[0];
    box.innerHTML = it ? '<button class="mi" id="btnResume"><b>继续读 · 第' + it.num +
      '课</b><span>' + it.short + '</span></button>' : '';
    var b = $('#btnResume');
    if (b) b.onclick = function () { show('lesson', last.id); };
  } else box.innerHTML = '';
  save(K.counts, { lesson: c.lesson, planned: c.planned, done: done,
                   quiz: c.quiz || 0, qseen: Object.keys(load(K.qseen, {})).length,
                   stChapters: c.stChapters || 0, stQuestions: c.stQuestions || 0 });
};


/* ── 格局详解（中册二十五格）───────────────────────────
   定完课体来查断意。列表一屏放得下，不做折叠也不做筛选。 */

RENDER.gelist = function () {
  needGe().then(paintGe);
  if (window.DATA_GE) paintGe(window.DATA_GE);
};
function paintGe(G) {
  $('#geRows').innerHTML = G.map(function (g) {
    return '<div class="gerow" data-ge="' + g.n + '">' +
      '<span class="gn">' + g.n + '</span>' +
      '<span class="gt">' + esc(g.name) + '</span>' +
      '<span class="gl">' + esc(g.line) + '</span></div>';
  }).join('');
  $$('[data-ge]', $('#geRows')).forEach(function (el) {
    el.onclick = function () { show('ge', +el.dataset.ge); };
  });
}
RENDER.ge = function (n) {
  needGe().then(function (G) { paintGeOne(G, n); });
  if (window.DATA_GE) paintGeOne(window.DATA_GE, n);
};
function paintGeOne(G, n) {
  var it = G.filter(function (x) { return x.n === n; })[0];
  if (!it) return;
  $('#ttl').textContent = it.name;
  var prev = G[n - 2], next = G[n];
  $('#geBody').innerHTML = it.html +
    '<div class="row" style="gap:8px;margin:18px 0 8px">' +
    (prev ? '<button class="btn" id="gePrev">‹ ' + esc(prev.name) + '</button>' : '') +
    (next ? '<button class="btn" id="geNext">' + esc(next.name) + ' ›</button>' : '') + '</div>';
  if (prev) $('#gePrev').onclick = function () { show('ge', prev.n); };
  if (next) $('#geNext').onclick = function () { show('ge', next.n); };
  foldLongDocument($('#geBody'));
}

/* ── 附篇（源流 / 八要素）──────────────────────────────
   整篇一条，直接铺 html。两篇都不是课，也没有自测。
   ⚠️ 内容源 content/94-*.md、95-*.md。 */
RENDER.extra = function (id) {
  needExtra().then(function (E) { paintExtra(E, id); });
  if (window.DATA_EXTRA) paintExtra(window.DATA_EXTRA, id);
};
function paintExtra(E, id) {
  var it = (E || []).filter(function (x) { return x.id === id; })[0];
  if (!it) return;
  $('#ttl').textContent = it.title.replace(/^大六壬\s*·\s*/, '');
  var extraBody = $('#extraBody');
  extraBody.innerHTML = it.html;
  // extra 已在列表页预载时，RENDER 会同步画一次、Promise 微任务再画一次；innerHTML
  // 会清掉卡片却不会清 dataset，必须随正文一起重置增强标记。
  delete extraBody.dataset.z9Restored;
  if (id === 'x83') restoreZongmenGuide(extraBody);
  foldLongDocument(extraBody);
  bindDoc(extraBody);
}

/* ── 旧版附篇 · 宗门九课 ───────────────────────────────
   2026-10-22 把旧 App 搬成 markdown 时，只保住了文字；原来的「四步流程、
   十张折叠卡、随机同类真盘、本案推导」全丢了。这里从已迁入的原文重新识别
   十课边界，把原界面恢复出来。随机盘只调用现行 engine.js（《通解》取上神、
   涉害数克害），不再复活旧 App 的下神算法。 */
var Z9_NAMES = ['元首课', '重审课', '知一课', '涉害课', '遥克课',
                '昴星课', '别责课', '八专课', '伏吟课', '返吟课'];

function restoreZongmenGuide(root) {
  if (!root || root.dataset.z9Restored) return;
  root.dataset.z9Restored = '1';
  var hs = [].slice.call(root.querySelectorAll('h2'));
  var head = hs.filter(function (h) { return /九宗门体系与发用流程/.test(h.textContent); })[0];
  if (!head) return;
  var stop = null, n = head.nextElementSibling;
  while (n) {
    if ((n.tagName === 'H1' && /九宗门发用流程/.test(n.textContent)) ||
        (n.tagName === 'H2' && n !== head)) { stop = n; break; }
    n = n.nextElementSibling;
  }

  // 判断流程：原来是四张带课号的卡，不是散落的 20 多行文字。
  var flowTitle = head.nextElementSibling;
  if (flowTitle && /判断流程/.test(flowTitle.textContent)) flowTitle.className = 'z9-flow-title';
  var cur = flowTitle ? flowTitle.nextElementSibling : null;
  while (cur && cur !== stop) {
    if (cur.tagName === 'P' && /^[1-4]$/.test(cur.textContent.trim())) {
      var after = cur.nextElementSibling, card = document.createElement('div');
      card.className = 'z9-step';
      var num = document.createElement('span'); num.className = 'z9-num'; num.textContent = cur.textContent.trim();
      var body = document.createElement('div'); body.className = 'z9-sc';
      cur.parentNode.insertBefore(card, cur); card.appendChild(num); card.appendChild(body); cur.remove();
      while (after && after !== stop && !(after.tagName === 'P' && (/^[1-4]$/.test(after.textContent.trim()) || Z9_NAMES.indexOf(after.textContent.trim()) >= 0 || /九宗门详解/.test(after.textContent)))) {
        var next = after.nextElementSibling; body.appendChild(after); after = next;
      }
      cur = after; continue;
    }
    cur = cur.nextElementSibling;
  }

  // 先在本节范围内固定十个标题节点。不能用 compareDocumentPosition：部分微信
  // WebView 的精简 DOM 没实现这个方法，会让整段增强在第一张卡前中断。
  var titleNodes = {}, scan = head.nextElementSibling;
  while (scan && scan !== stop) {
    if (scan.tagName === 'P' && Z9_NAMES.indexOf(scan.textContent.trim()) >= 0 && !titleNodes[scan.textContent.trim()]) {
      titleNodes[scan.textContent.trim()] = scan;
    }
    scan = scan.nextElementSibling;
  }
  var first = titleNodes[Z9_NAMES[0]];
  if (!first) return;
  var deck = document.createElement('div'); deck.className = 'z9-deck';
  first.parentNode.insertBefore(deck, first);
  Z9_NAMES.forEach(function (name, nameIndex) {
    var title = titleNodes[name];
    if (!title) return;
    var nextTitle = titleNodes[Z9_NAMES[nameIndex + 1]] || null, walk = title.nextElementSibling;
    var end = nextTitle || stop;
    var tag = title.nextElementSibling, details = document.createElement('details');
    details.className = 'z9-card'; details.dataset.z9 = name.replace(/课$/, '');
    var summary = document.createElement('summary');
    summary.innerHTML = '<span><b>' + esc(name) + '</b><small>' + esc(tag && tag !== end ? tag.textContent.trim() : '') + '</small></span><i>＋</i>';
    var body = document.createElement('div'); body.className = 'z9-body';
    details.appendChild(summary); details.appendChild(body); deck.appendChild(details);
    if (tag && tag !== end) { var afterTag = tag.nextElementSibling; title.remove(); tag.remove(); walk = afterTag; }
    else { walk = title.nextElementSibling; title.remove(); }
    while (walk && walk !== end) { var nx = walk.nextElementSibling; body.appendChild(walk); walk = nx; }
    formatZongmenCard(body);
    var btn = document.createElement('button'); btn.className = 'btn z9-random'; btn.type = 'button';
    btn.textContent = '随机起一个“' + name + '”真盘 ↺';
    btn.onclick = function () { randomZongmenPan(details.dataset.z9, btn); };
    body.appendChild(btn);
  });
}

function formatZongmenCard(body) {
  var ps = [].slice.call(body.children), why = ps.filter(function (p) { return /^为什么叫/.test(p.textContent); })[0];
  if (why) {
    var note = document.createElement('div'); note.className = 'z9-name-note'; why.parentNode.insertBefore(note, why);
    var p = why;
    while (p) {
      var nx = p.nextElementSibling; note.appendChild(p);
      if (/^盘面对应/.test(p.textContent)) break;
      p = nx;
    }
    why.className = 'z9-name-title';
  }
  [].slice.call(body.children).forEach(function (p) {
    if (p.tagName === 'P' && /^记：/.test(p.textContent)) p.className = 'z9-mn';
  });
  var dh = [].slice.call(body.children).filter(function (p) { return p.tagName === 'P' && /^📐/.test(p.textContent); })[0];
  if (dh) {
    var derive = document.createElement('div'); derive.className = 'z9-derive'; dh.parentNode.insertBefore(derive, dh);
    var p2 = dh;
    while (p2) { var nx2 = p2.nextElementSibling; derive.appendChild(p2); p2 = nx2; }
    dh.className = 'z9-derive-hd';
    [].slice.call(derive.children).slice(1).forEach(function (p) {
      p.className = /^💡|^⚠|^举例|^为何/.test(p.textContent.trim()) ? 'z9-deg' : 'z9-dstep';
    });
  }
}

function randomZongmenPan(want, btn) {
  var E = window.LiurenEngine, body = btn.closest('.z9-body');
  var old = $('.z9-example', body); if (old) old.remove();
  var box = document.createElement('div'); box.className = 'z9-example';
  body.insertBefore(box, btn); box.innerHTML = '<p class="muted center">正在搜索同类真盘…</p>';
  if (!E) { box.innerHTML = '<p class="muted center">起课引擎未载入，请刷新后重试。</p>'; return; }
  setTimeout(function () {
    var days = [], i, j;
    for (i = 0; i < 10; i++) for (j = 0; j < 12; j++) if (i % 2 === j % 2) days.push(E.G[i] + E.Z[j]);
    var total = days.length * 144, start = Math.floor(Math.random() * total), found = null;
    function same(o) { return o && (o.ke === want || (want === '知一' && (o.ke === '知一' || o.ke === '比用'))); }
    for (i = 0; i < total; i++) {
      var x = (start + i) % total, d = Math.floor(x / 144), r = x % 144;
      var o = E.qike(days[d], E.Z[Math.floor(r / 12)], E.Z[r % 12]);
      if (same(o)) { found = o; break; }
    }
    if (!found) { box.innerHTML = '<p class="muted center">这一轮没有找到，请再点一次。</p>'; return; }
    box.innerHTML = zongmenPanHTML(found) + zongmenDeriveHTML(found, want);
    bindPan(box); btn.textContent = '换一个“' + want + '课”真盘 ↺';
  }, 20);
}

function zongmenPanHTML(o) {
  var rg = o.rgz.charAt(0), rz = o.rgz.charAt(1), generals = tianjiang(rg, o.zs, o.t).tj;
  function jiang(z) { var dp = Z.filter(function (d) { return o.t[d] === z; })[0]; return generals[dp] || ''; }
  var ke = o.sk.slice().reverse().map(function (c) {
    return '<div class="ke"><span class="tj">' + jiang(c.shang) + '</span><span class="lb">第' + (c.i + 1) + '课</span>' +
      '<span class="up">' + c.shang + '</span><span class="dn">' + c.xia + '</span></div>';
  }).join('');
  var sc = o.chuan.map(function (z, i) {
    return '<div class="cr"><span class="lb">' + '初中末'.charAt(i) + '传</span><span class="z">' + z + '</span>' +
      '<span class="ex">' + (jiang(z) || '—') + '</span></div>';
  }).join('');
  var label = o.ke + (o.ge ? ' · ' + o.ge : '');
  return '<div class="z9-pan-head"><b>' + o.rgz + '日 · ' + o.yj + '将 · ' + o.zs + '时</b><span>' + esc(label) + '</span></div>' +
    '<div class="sanchuan">' + sc + '</div><div class="sike">' + ke + '</div>' +
    panHTML(o.t, generals, o.rgz + '日<br>' + o.yj + '将 · ' + o.zs + '时<br><b>' + esc(label) + '</b>');
}

function zongmenDeriveHTML(o, want) {
  var WX = { 甲:'木',乙:'木',寅:'木',卯:'木',丙:'火',丁:'火',巳:'火',午:'火',戊:'土',己:'土',丑:'土',辰:'土',未:'土',戌:'土',庚:'金',辛:'金',申:'金',酉:'金',壬:'水',癸:'水',子:'水',亥:'水' };
  var KM = { 木:'土',土:'水',水:'火',火:'金',金:'木' };
  function ke(a, b) { return KM[WX[a]] === WX[b]; }
  var down = o.sk.filter(function (c) { return ke(c.xia, c.shang); });
  var up = o.sk.filter(function (c) { return ke(c.shang, c.xia); });
  var reason = '';
  if (o.ke === '伏吟') reason = '月将与占时相同，天地盘重合，先按伏吟法取传。';
  else if (o.ke === '返吟') reason = '月将与占时相冲，天地盘对冲，先按返吟法取传。';
  else if (o.ke === '八专') reason = '日干寄宫与日支同宫，四课归并为两课，按八专法取传。';
  else if (o.ke === '元首') reason = '四课只有一处上克下、没有下贼上，唯一上神发用。';
  else if (o.ke === '重审') reason = '四课只有一处下贼上，矛盾从下发动，按重审法发用。';
  else if (o.ke === '比用' || o.ke === '知一') reason = '四课有多处同向克，先按日干阴阳比用，从多候选中知其一。';
  else if (o.ke === '涉害') reason = '比用后仍有多个候选，再沿途数克害，取涉害最深者。';
  else if (o.ke === '遥克') reason = '四课上下无正克，改查日干与各课上神的隔空相克（' + (o.ge || '遥克') + '）。';
  else if (o.ke === '别责') reason = '四课不备且无正克、无遥克，向干合或支合另责一神。';
  else reason = '四课无正克、无遥克且四课俱全，从酉位按昴星法发用。';
  var counts = '下贼上 ' + down.length + ' 处，上克下 ' + up.length + ' 处';
  return '<div class="z9-case-derive"><b>本案逐步推导</b>' +
    '<p><i>1</i>先查特殊结构：月将 ' + o.yj + '、占时 ' + o.zs + '；日课为 ' + o.rgz + '。</p>' +
    '<p><i>2</i>逐课扫克：' + counts + '。</p>' +
    '<p><i>3</i>' + esc(reason) + ' 初传取 <strong>' + o.chuan[0] + '</strong>。</p>' +
    '<p><i>4</i>依本课取传规则得到：初 <strong>' + o.chuan[0] + '</strong> → 中 <strong>' + o.chuan[1] + '</strong> → 末 <strong>' + o.chuan[2] + '</strong>。</p>' +
    (want === '知一' && o.ke === '比用' ? '<small>本盘引擎标为“比用”，归在知一课的同一宗门内学习。</small>' : '') + '</div>';
}

/* ── App 存档（80–92）列表 ─────────────────────────────
   「六壬神课」App 2026-10-22 退役，还没进课程的屏与数据整体收成附篇。
   ⚠️ 多与课文重复——每篇开头写了与哪几课重复、以课文为准。 */
RENDER.xarch = function () {
  var box = $('#xarchList');
  box.innerHTML = '<div class="muted center">载入中…</div>';
  needExtra().then(function (E) {
    // 附篇＝源流＋旧版 App 资料（八要素在「查」组单列，不重复放）
    var xs = (E || []).filter(function (x) { return /^x\d\d$/.test(x.id) || x.id === 'liuyuan'; })
      .sort(function (a, b) { return (a.id === 'liuyuan' ? -1 : 0) - (b.id === 'liuyuan' ? -1 : 0) || a.num - b.num; });
    box.innerHTML = '<p class="muted">不读也不影响起课断课。标「旧版」的来自旧版六壬神课 App，与课文重复的地方以课文为准。</p>' +
      xs.map(function (x) {
        var t = x.title.replace(/^大六壬\s*·\s*/, '');
        return '<button class="mi" data-x="' + x.id + '"><b>' + esc(t) + (/^x/.test(x.id) ? ' <em class="old">旧版</em>' : '') +
          '</b><span>' + esc(x.line.replace(/\*\*/g, '')) + '</span></button>';
      }).join('');
    $$('[data-x]', box).forEach(function (b) { b.onclick = function () { show('extra', b.dataset.x); }; });
  });
};

/* ── 象法速查 ──────────────────────────────────────────
   265 条断法规则，三库：取象法则 / 分类类神 / 百章歌断诀。
   ⚠️ 内容源 content/96-象法速查.md。
   ⚠️ 刻意**不并进「速查」屏**——那屏按第几课分组、每条带「到第 N 课看讲解」，
      象法条目不属于任何一课，塞进去要到处特判。 */
var xfLib = '';
RENDER.xflist = function () {
  var box = $('#xq');
  if (box && !box._bound) {
    box._bound = true;
    var t = null;
    box.oninput = function () { clearTimeout(t); t = setTimeout(paintXf, 160); };
  }
  paintXf();
};
function paintXf() {
  if (window.DATA_XF) { renderXf(window.DATA_XF); return; }
  $('#xfList').innerHTML = '<p class="muted">正在取象法…</p>';
  needXf().then(renderXf).catch(function () {
    $('#xfList').innerHTML = '<p class="muted">象法加载失败，检查网络后重试。</p>';
  });
}
function renderXf(D) {
  var libs = D.libs || [], all = D.items || [];
  $('#xfFilters').innerHTML = ['<button class="chip' + (xfLib ? '' : ' on') +
    '" data-lib="">全部 ' + all.length + '</button>']
    .concat(libs.map(function (l) {
      return '<button class="chip' + (xfLib === l.name ? ' on' : '') +
        '" data-lib="' + esc(l.name) + '">' + esc(l.name) + ' ' + l.n + '</button>';
    })).join('');
  $$('[data-lib]', $('#xfFilters')).forEach(function (b) {
    b.onclick = function () { xfLib = b.dataset.lib; renderXf(D); };
  });

  var kw = ($('#xq').value || '').trim();
  var words = kw.split(/\s+/).filter(Boolean);
  var hit = all.filter(function (r) {
    if (xfLib && r.lib !== xfLib) return false;
    return words.every(function (w) {
      return (r.name + r.grp + r.lib + r.text + r.src).indexOf(w) >= 0;
    });
  });
  if (!hit.length) {
    $('#xfList').innerHTML = '<p class="muted">没找到。换个词试试。</p>';
    return;
  }
  var html = '', cur2 = '';
  hit.forEach(function (r) {
    var g = r.lib + ' · ' + r.grp;
    if (g !== cur2) { cur2 = g; html += '<div class="refg">' + esc(g) + '</div>'; }
    var pv = r.text.replace(/^要点\s*/, '').split('怎么用')[0].trim();
    if (pv.length > 60) pv = pv.slice(0, 58) + '…';
    html += '<div class="refi xfi xl' + Math.max(0, libs.map(function (l) { return l.name; }).indexOf(r.lib)) + '"><button class="refh"><div class="rh-m"><b>' + esc(r.name) +
      '</b>' + (pv ? '<p class="rh-p">' + esc(pv) + '</p>' : '') + '</div></button><div class="refb">' + r.html +
      '<p class="src">〔出处〕' + esc(r.src) + '</p></div></div>';
  });
  $('#xfList').innerHTML = html;
  $$('.refi', $('#xfList')).forEach(function (d) {
    d.querySelector('.refh').onclick = function () { d.classList.toggle('open'); };
  });
}

/* ── 金锁玉匙（初传查表）──────────────────────────────
   《通解》下册外编第一节的发用简断：只看初传天盘字加在地盘哪个字上，查一首诗。
   两排 12 个字点选（上排＝初传，下排＝所临地盘），当场出诗；下面是全表可搜可翻。
   ⚠️ 内容源 content/93-金锁玉匙.md；格子由 build.py 算（每格主条＋又见），这里只画。
   ⚠️ 不并进「速查」屏（那屏按课分组）；id 传「天地」两字可直接定位一格（起课练习用）。 */
var jsSel = { a: '', b: '' }, jsTab = 'a';
RENDER.jinsuo = function (id) {
  if (id && /^[子丑寅卯辰巳午未申酉戌亥]{2}$/.test(id)) { jsSel = { a: id[0], b: id[1] }; jsTab = 'a'; }
  var box = $('#jsq');
  if (box && !box._bound) {
    box._bound = true;
    var t = null;
    box.oninput = function () { clearTimeout(t); t = setTimeout(paintJs, 160); };
  }
  paintJs();
};
function paintJs() {
  if (window.DATA_JINSUO) { renderJs(window.DATA_JINSUO); return; }
  $('#jsList').innerHTML = '<p class="muted">正在取诗诀…</p>';
  needJinsuo().then(renderJs).catch(function () {
    $('#jsList').innerHTML = '<p class="muted">金锁玉匙加载失败，检查网络后重试。</p>';
  });
}
function jsPoem(p) {
  // 诗按句号断行，读起来才像诗；原文里逗号不动
  return esc(p).split('。').filter(Boolean).map(function (x) { return x + '。'; }).join('<br>');
}
function jsChips(p) {
  if (!p || !p.length) return '';
  var show = p.slice(0, 6).map(function (c) { return '<span>' + c[0] + '加' + c[1] + '</span>'; }).join('');
  return '<p class="rh-c">' + show + (p.length > 6 ? '<span class="more">等 ' + p.length + ' 格</span>' : '') + '</p>';
}
function jsEntryHTML(D, e, open) {
  var pairs = e.p.map(function (c) { return c[0] + '加' + c[1]; }).join(' · ');
  var also = e.also.map(function (c) { return c[0] + '加' + c[1]; }).join(' · ');
  return '<div class="refi jse' + (open ? ' open' : '') + '" data-js="' + e.n + '">' +
    '<button class="refh"><i class="jsn">' + e.n + '</i><div class="rh-m"><b>' + esc(e.name) + '</b>' + jsChips(e.p) + '</div></button>' +
    '<div class="refb">' +
    (pairs ? '<p class="jsk">相加：' + esc(pairs) + '</p>' : '') +
    (also ? '<p class="jsk">又见：' + esc(also) + '</p>' : '') +
    (e.gua ? '<p class="jsk">卦：' + esc(e.gua) + '</p>' : '') +
    '<p class="jspoem">' + jsPoem(e.poem) + '</p>' +
    (e.note ? '<p class="jsnote">备注：' + esc(e.note) + '</p>' : '') +
    '<details class="jsq"><summary>原文</summary>' + e.quote + '</details>' +
    '</div></div>';
}
function jsEntryBHTML(e, open) {
  return '<div class="refi jse' + (open ? ' open' : '') + '" data-jsb="' + e.n + '">' +
    '<button class="refh"><i class="jsn">' + e.n + '</i><div class="rh-m"><b>' + esc(e.name) + '</b><p class="rh-p">' +
    esc(e.cond.split(/[，。（]/)[0]) + '</p></div></button>' +
    '<div class="refb">' +
    '<p class="jsk">条件：' + esc(e.cond) + '</p>' +
    '<p class="jspoem">' + jsPoem(e.poem) + '</p>' +
    (e.note ? '<p class="jsnote">备注：' + esc(e.note) + '</p>' : '') +
    '<details class="jsq"><summary>原文</summary>' + e.quote + '</details>' +
    '</div></div>';
}
function renderJs(D) {
  var A = D.a || [], B = D.b || [], grid = D.grid || {};
  function byN(n) { return A.filter(function (x) { return x.n === n; })[0]; }
  // 两排字
  $('#jsPick').innerHTML = [['a', '初传'], ['b', '临于']].map(function (r) {
    return '<div class="jsrow"><span class="jsl">' + r[1] + '</span><div class="jsz">' +
      Z.map(function (z) {
        return '<button class="jz' + (jsSel[r[0]] === z ? ' on' : '') + '" data-r="' + r[0] +
          '" data-z="' + z + '">' + z + '</button>';
      }).join('') + '</div></div>';
  }).join('');
  $$('.jz', $('#jsPick')).forEach(function (b) {
    b.onclick = function () {
      jsSel[b.dataset.r] = (jsSel[b.dataset.r] === b.dataset.z) ? '' : b.dataset.z;
      renderJs(D);
    };
  });
  // 命中格
  var hit = $('#jsHit'), h = '';
  if (jsSel.a && jsSel.b) {
    var c = jsSel.a + jsSel.b, g = grid[c];
    h += '<div class="jshit"><div class="jshk">' + jsSel.a + ' 加 ' + jsSel.b +
      '<span class="muted">（初传 ' + jsSel.a + ' 临地盘 ' + jsSel.b + '）</span></div>';
    if (!g) {
      h += '<p class="muted">原书未列这一格（多为正规课式里排不出的相加）。</p>';
    } else if (g.n === -1) {
      h += '<p class="muted">原书明说这一格「无发用无课，并无类诗」。</p>';
    } else if (g.n === -2) {
      h += '<p class="muted">玄胎课象——原书注「无诗」（' + esc((D.xuantai || {}).gua || '') +
        '）。玄胎课的断意见第 18 课。</p>' + ((D.xuantai || {}).quote || '');
    } else {
      var main = g.n > 0 ? byN(g.n) : null;
      if (main) h += jsEntryHTML(D, main, true);
      (g.alt || []).forEach(function (n) {
        var e = byN(n);
        if (!e) return;
        h += '<p class="muted jsalt">又见（原书两处说法不一，理由在备注）：</p>' + jsEntryHTML(D, e, false);
      });
    }
    h += '</div>';
  } else {
    h += '<p class="muted center">上排点初传的字，下排点它所临的地盘字。</p>';
  }
  hit.innerHTML = h;
  // 页签
  $('#jsTabs').innerHTML = [['a', '象类 ' + A.length], ['b', '神将神煞 ' + B.length], ['i', '怎么用']]
    .map(function (t) {
      return '<button class="chip' + (jsTab === t[0] ? ' sel' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
  $$('[data-tab]', $('#jsTabs')).forEach(function (b) {
    b.onclick = function () { jsTab = b.dataset.tab; renderJs(D); };
  });
  // 列表
  var kw = ($('#jsq').value || '').trim(), words = kw.split(/\s+/).filter(Boolean);
  var list = $('#jsList'), out = '';
  if (jsTab === 'i') {
    out = '<div class="doc">' + (D.intro || '') + (D.xref || '') + '</div>';
  } else if (jsTab === 'a') {
    A.forEach(function (e) {
      var txt = e.name + e.p.join(' ') + e.p.map(function (c) { return c[0] + '加' + c[1]; }).join(' ') + e.poem + e.gua + e.note;
      if (!words.every(function (w) { return txt.indexOf(w) >= 0; })) return;
      out += jsEntryHTML(D, e, false);
    });
  } else {
    B.forEach(function (e) {
      var txt = e.name + e.cond + e.poem + e.note;
      if (!words.every(function (w) { return txt.indexOf(w) >= 0; })) return;
      out += jsEntryBHTML(e, false);
    });
  }
  list.innerHTML = out || '<p class="muted">没找到。换个词试试。</p>';
  $$('.jse', $('#s-jinsuo')).forEach(function (d) {
    d.querySelector('.refh').onclick = function () { d.classList.toggle('open'); };
  });
}

/* ── 毕法赋详解 ────────────────────────────────────────
   100 法、356 格。列表按「法」列，一法一行带它辖下的格名，
   点进去是整条法（含全部格的原文·白话·课盘）。
   ⚠️ 内容源是 content/97-毕法赋详解.md，这里只负责画。
   ⚠️ data-bifa.js 有 1.4MB，只在进这两屏时才加载——别搬进首屏。 */
RENDER.bflist = function () {
  needBifa().then(paintBf);
  if (window.DATA_BIFA) paintBf(window.DATA_BIFA);
};
function paintBf(B) {
  $('#bfRows').innerHTML = B.map(function (f) {
    return '<div class="gerow" data-bf="' + f.n + '">' +
      '<span class="gn">' + f.n + '</span>' +
      '<span class="gt">' + esc(f.ju) + '</span>' +
      '<span class="gl">' + esc(f.pian) +
      (f.ge.length ? '　· ' + esc(f.ge.join('／')) : '') + '</span></div>';
  }).join('');
  $$('[data-bf]', $('#bfRows')).forEach(function (el) {
    el.onclick = function () { show('bifa', +el.dataset.bf); };
  });
}
RENDER.bifa = function (n) {
  needBifa().then(function (B) { paintBfOne(B, n); });
  if (window.DATA_BIFA) paintBfOne(window.DATA_BIFA, n);
};
function paintBfOne(B, n) {
  var it = B.filter(function (x) { return x.n === n; })[0];
  if (!it) return;
  $('#ttl').textContent = '第 ' + it.n + ' 法 · ' + it.pian;
  var prev = B[n - 2], next = B[n];
  withBody('bf', it, function (html) {
  $('#bfBody').innerHTML = html +
    '<div class="row" style="gap:8px;margin:18px 0 8px">' +
    (prev ? '<button class="btn" id="bfPrev">‹ 第 ' + prev.n + ' 法</button>' : '') +
    (next ? '<button class="btn" id="bfNext">第 ' + next.n + ' 法 ›</button>' : '') + '</div>';
  if (prev) $('#bfPrev').onclick = function () { show('bifa', prev.n); };
  if (next) $('#bfNext').onclick = function () { show('bifa', next.n); };
  foldLongDocument($('#bfBody'));
  });
}

/* ── 课例题库 ──────────────────────────────────────────
   按占类折叠。126 例平铺要滚很久，找不到自己想练的那一类。
   ⚠️ 分组口径在 build.py 的 build_quiz（＝md 里的 ## 分类），这里只负责画。 */
var qFilter = { tag: '', star: false };
RENDER.qlist = function () {
  var box = $('#qRows');
  if (!window.DATA_QUIZ) box.innerHTML = '<p class="muted" style="padding:16px">载入课例…</p>';
  needQuiz().then(function (Q) { paintQ(Q); });
  if (window.DATA_QUIZ) paintQ(window.DATA_QUIZ);   // 已加载就同步画，别等 then（测试要断言 DOM）
};
function paintQ(Q) {
  var seen = load(K.qseen, {});
  var tags = {};
  Q.items.forEach(function (it) { (it.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
  var chips = [['', '全部 ' + Q.items.length], ['★', '入门精选 ' +
    Q.items.filter(function (x) { return x.star; }).length]];
  Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; })
    .forEach(function (t) { chips.push([t, t + ' ' + tags[t]]); });
  var selv = qFilter.star ? '★' : qFilter.tag;
  $('#qFilters').innerHTML = chips.map(function (c) {
    return '<span class="chip' + (selv === c[0] ? ' sel' : '') + '" data-qf="' + esc(c[0]) + '">' +
      esc(c[1]) + '</span>';
  }).join('');
  $$('[data-qf]').forEach(function (el) {
    el.onclick = function () {
      var v = el.dataset.qf;
      qFilter = { tag: v === '★' ? '' : v, star: v === '★' };
      paintQ(Q);
    };
  });

  var list = Q.items.filter(function (it) {
    if (qFilter.star) return it.star;
    if (qFilter.tag) return (it.tags || []).indexOf(qFilter.tag) >= 0;
    return true;
  });
  var filtering = !!(qFilter.tag || qFilter.star);
  var open = load(K.qopen, {});
  var byCat = {};
  list.forEach(function (it) { (byCat[it.cat] = byCat[it.cat] || []).push(it); });
  $('#qRows').innerHTML = (Q.topics || []).map(function (tp) {
    var its = byCat[tp.name] || [];
    if (!its.length) return '';
    // ⚠️ 一旦筛了考点，全部展开——否则筛出来的结果藏在折叠里，等于没筛
    var isOpen = filtering || !!open[tp.name];
    var done = its.filter(function (it) { return seen[it.n]; }).length;
    return '<div class="qgrp' + (isOpen ? ' open' : '') + '" data-g="' + esc(tp.name) + '">' +
      '<button class="qgh"><span class="qi">' + esc(tp.name.charAt(0)) + '</span><span class="nm">' + esc(tp.name) + '</span>' +
      '<span class="ct">' + (done ? done + '/' : '') + its.length + '</span><span class="ar">›</span></button>' +
      '<div class="qgb">' + its.map(function (it) {
        return '<div class="qrow" data-q="' + it.n + '">' +
          '<span class="qn">' + it.n + '</span>' +
          '<span class="t">' + (it.star ? '⭐ ' : '') + esc(it.title) + '</span>' +
          '<span class="s"><i class="dot ' + (seen[it.n] ? 'ok' : 'new') + '"></i></span></div>';
      }).join('') + '</div></div>';
  }).join('');
  $$('.qgh', $('#qRows')).forEach(function (b) {
    b.onclick = function () {
      var g = b.parentNode, nm = g.dataset.g;
      g.classList.toggle('open');
      var o = load(K.qopen, {});
      if (g.classList.contains('open')) o[nm] = 1; else delete o[nm];
      save(K.qopen, o);
    };
  });
  $$('[data-q]', $('#qRows')).forEach(function (el) {
    el.onclick = function () { show('quiz', +el.dataset.q); };
  });
}

RENDER.quiz = function (n) {
  needQuiz().then(function (Q) { paintQuiz(Q, n); });
  if (window.DATA_QUIZ) paintQuiz(window.DATA_QUIZ, n);
};
function paintQuiz(Q, n) {
  var it = Q.items.filter(function (x) { return x.n === n; })[0];
  if (!it) return;
  $('#ttl').textContent = '课例 ' + it.n;
  markSeenLater(K.qseen, it.n, 'quiz', it.n);
  var idx = Q.items.map(function (x) { return x.n; }).indexOf(n);
  var prev = Q.items[idx - 1], next = Q.items[idx + 1];
  withBody('q', it, function (html) {
  $('#quizBody').innerHTML = html +
    '<div class="row" style="gap:8px;margin:18px 0 8px">' +
    (prev ? '<button class="btn" id="qPrev">‹ 上一例</button>' : '') +
    (next ? '<button class="btn" id="qNext">下一例 ›</button>' : '') + '</div>';
  if (prev) $('#qPrev').onclick = function () { show('quiz', prev.n); };
  if (next) $('#qNext').onclick = function () { show('quiz', next.n); };
  addSeenBtn($('#quizBody'), K.qseen, it.n);
  buildStickyPan($('#quizBody'));    // 课例也吸顶四课三传，和课文一个待遇
  foldLongDocument($('#quizBody'));
  });
}

/* ── 王牧夫初级案例库 ─────────────────────────────────── */
RENDER.mflist = function () {
  var box = $('#mfRows');
  if (!window.DATA_MUFU) box.innerHTML = '<p class="muted" style="padding:16px">载入案例…</p>';
  needMufu().then(paintMufuList);
  if (window.DATA_MUFU) paintMufuList(window.DATA_MUFU);
};
function paintMufuList(items) {
  var seen = load(K.mfseen, {});
  $('#mfRows').innerHTML = '<div class="qgrp open"><div class="qgb">' + items.map(function (it) {
    return '<div class="qrow" data-mf="' + it.n + '">' +
      '<span class="qn">' + it.n + '</span><span class="t">' + esc(it.title) +
      '<small>' + esc((it.tags || []).join(' · ')) + '</small></span>' +
      '<span class="s"><i class="dot ' + (seen[it.n] ? 'ok' : 'new') + '"></i></span></div>';
  }).join('') + '</div></div>';
  $$('[data-mf]', $('#mfRows')).forEach(function (el) {
    el.onclick = function () { show('mufu', +el.dataset.mf); };
  });
}
RENDER.mufu = function (n) {
  needMufu().then(function (items) { paintMufu(items, n); });
  if (window.DATA_MUFU) paintMufu(window.DATA_MUFU, n);
};
function paintMufu(items, n) {
  var it = items.filter(function (x) { return x.n === n; })[0];
  if (!it) return;
  $('#ttl').textContent = '王牧夫 · 入门例' + it.n;
  markSeenLater(K.mfseen, it.n, 'mufu', it.n);
  var idx = items.map(function (x) { return x.n; }).indexOf(n);
  var prev = items[idx - 1], next = items[idx + 1];
  withBody('mf', it, function (html) {
    $('#mfBody').innerHTML = html + '<div class="row" style="gap:8px;margin:18px 0 8px">' +
      (prev ? '<button class="btn" id="mfPrev">‹ 上一例</button>' : '') +
      (next ? '<button class="btn" id="mfNext">下一例 ›</button>' : '') + '</div>';
    if (prev) $('#mfPrev').onclick = function () { show('mufu', prev.n); };
    if (next) $('#mfNext').onclick = function () { show('mufu', next.n); };
    addSeenBtn($('#mfBody'), K.mfseen, it.n);
    buildStickyPan($('#mfBody'), it.cal);
    foldLongDocument($('#mfBody'));
  });
}

/* ── 《大六壬通解》案例库 ── */
RENDER.tjlist = function () {
  var box = $('#tjRows');
  if (!window.DATA_TONGJIE) box.innerHTML = '<p class="muted" style="padding:16px">载入通解案例…</p>';
  needTongjie().then(paintTongjieList);
  if (window.DATA_TONGJIE) paintTongjieList(window.DATA_TONGJIE);
};
function paintTongjieList(items) {
  var seen = load(K.tjseen, {}), volumes = { '上': {}, '中': {}, '下': {} };
  items.forEach(function (it) {
    if (!volumes[it.volume][it.category]) volumes[it.volume][it.category] = [];
    volumes[it.volume][it.category].push(it);
  });
  $('#tjRows').innerHTML = ['上', '中', '下'].map(function (volume) {
    var cats = volumes[volume], total = Object.keys(cats).reduce(function (n, key) { return n + cats[key].length; }, 0);
    return '<section class="tjvol" data-tj-volume="' + volume + '">' +
      '<button type="button" class="tjfold tjvol-h" aria-expanded="false"><i>' + volume + '</i><b>' + volume +
      '册</b><span>' + total + ' 例</span><em>›</em></button><div class="tjvol-body">' +
      Object.keys(cats).map(function (category) {
        var a = cats[category];
        return '<section class="tjcat"><button type="button" class="tjfold tjcat-h" aria-expanded="false"><b>' +
          esc(category) + '</b><span>' + a.length + ' 例</span><em>›</em></button><div class="tjcat-body">' +
          a.map(function (it) {
            return '<button type="button" class="qrow tjcase" data-tj="' + esc(it.id) + '"><span class="qn">' + it.n +
          '</span><span class="t">' + esc(it.title) + '<small>' + esc(it.volume + '册 · ' + it.category) +
          '</small></span><span class="s"><i class="dot ' + (seen[it.id] ? 'ok' : 'new') + '"></i></span></button>';
          }).join('') + '</div></section>';
      }).join('') + '</div></section>';
  }).join('');
  $$('.tjvol-h', $('#tjRows')).forEach(function (btn) {
    btn.onclick = function () {
      var fold = btn.closest('.tjvol'), on = !fold.classList.contains('open');
      fold.classList.toggle('open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    };
  });
  $$('.tjcat-h', $('#tjRows')).forEach(function (btn) {
    btn.onclick = function () {
      var fold = btn.closest('.tjcat'), on = !fold.classList.contains('open');
      fold.classList.toggle('open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    };
  });
  $$('[data-tj]', $('#tjRows')).forEach(function (el) {
    el.onclick = function () { show('tongjie', el.dataset.tj); };
  });
}
RENDER.tongjie = function (id) {
  needTongjie().then(function (items) { paintTongjie(items, id); });
  if (window.DATA_TONGJIE) paintTongjie(window.DATA_TONGJIE, id);
};
function paintTongjie(items, id) {
  var it = items.filter(function (x) { return x.id === id; })[0];
  if (!it) return;
  $('#ttl').textContent = '通解' + it.volume + '册 · 第' + it.n + '例';
  markSeenLater(K.tjseen, it.id, 'tongjie', it.id);
  var idx = items.map(function (x) { return x.id; }).indexOf(id);
  var prev = items[idx - 1], next = items[idx + 1];
  $('#tjBody').innerHTML = '<p class="muted" style="padding:16px">正在载入案例正文…</p>';
  withBody('tj', it, function (html) {
    $('#tjBody').innerHTML = html + '<div class="row" style="gap:8px;margin:18px 0 8px">' +
      (prev ? '<button class="btn" id="tjPrev">‹ 上一例</button>' : '') +
      (next ? '<button class="btn" id="tjNext">下一例 ›</button>' : '') + '</div>';
    if (prev) $('#tjPrev').onclick = function () { show('tongjie', prev.id); };
    if (next) $('#tjNext').onclick = function () { show('tongjie', next.id); };
    addSeenBtn($('#tjBody'), K.tjseen, it.id);
    buildStickyPan($('#tjBody'), it.cal);
    foldLongDocument($('#tjBody'));
  });
}

RENDER.courses = function () {
  var tongjieN = (M.list || []).length;
  var basicN = (M.basicList || []).length;
  $('#courseEntrances').innerHTML =
    '<div class="course-entrances">' +
      '<button class="course-entry tongjie" data-course-go="course">' +
        '<i>通</i><span><b>大六壬通解课程</b><small>从《大六壬通解》重排的系统课程</small><em>' + tongjieN + ' 课　进入学习 ›</em></span>' +
      '</button>' +
      '<button class="course-entry beginner" data-course-go="basiccourse">' +
        '<i>初</i><span><b>大六壬初中级课程</b><small>公开课与中级校对稿跨课梳理，案例随知识点学习</small><em>' + basicN + ' 课　进入学习 ›</em></span>' +
      '</button>' +
    '</div>';
  $$('[data-course-go]', $('#courseEntrances')).forEach(function (b) {
    b.onclick = function () { show(b.dataset.courseGo); };
  });
};

RENDER.course = function () {
  var read = load(K.read, {});
  var byId = {}; (M.list || []).forEach(function (l) { byId[l.num] = l; });
  var html = '', part = '', pk = 0;
  // 每部分已读几课，写在部分标题右侧（2026-10-22 界面优化）
  var partN = {}, partDone = {};
  // ⭐ 2026-10-23 主修／查阅分层：18 九宗门断意、19 六十四课经、20 神煞、24 毕法赋用法
  //    是「定完课体再查」的，不在第一遍的学习路线上——收进列表底部的「进阶与查阅」，默认折起。
  //    ⚠️ 口径写在 00 总目录「主修与查阅」那段，改这里先改那里。
  var REF_NUMS = { 18: 1, 19: 1, 20: 1, 24: 1 };
  var plan = (M.plan || []).filter(function (p) { return !REF_NUMS[p.num]; });
  var refPlan = (M.plan || []).filter(function (p) { return REF_NUMS[p.num]; });
  plan.forEach(function (p) {
    partN[p.part] = (partN[p.part] || 0) + 1;
    var l = byId[p.num]; if (l && (read[l.id] || 0) >= 90) partDone[p.part] = (partDone[p.part] || 0) + 1;
  });
  function item(p) {
    var l = byId[p.num];
    if (l) {
      var pct = read[l.id] || 0;
      return '<button class="li' + (pct >= 90 ? ' read' : pct > 0 ? ' doing' : '') + '" data-id="' + l.id + '"><span class="n">' + p.num +
        '</span><span class="t"><b>' + l.short + '</b><span>' + (l.line || p.line) +
        '</span></span><span class="mark">' + (pct >= 90 ? '已读' : pct > 0 ? pct + '%' : '') +
        '</span></button>';
    }
    return '<div class="li todo"><span class="n">' + p.num +
      '</span><span class="t"><b>' + p.title + '</b><span>' + p.line +
      '</span></span><span class="mark">待写</span></div>';
  }
  plan.forEach(function (p) {
    if (p.part !== part) {
      if (part) html += '</details>';
      part = p.part; pk++;
      var m = /^第(.)部分\s*[·・]?\s*(.*)$/.exec(part);
      html += '<details class="coursegrp"><summary class="part"><i>' + (m ? m[1] : pk) + '</i><span>' + esc(m ? m[2] : part) + '</span>' +
        '<em>' + (partDone[part] || 0) + ' / ' + partN[part] + '</em></summary>';
    }
    html += item(p);
  });
  if (part) html += '</details>';
  if (refPlan.length) {
    var rd = refPlan.filter(function (p) { var l = byId[p.num]; return l && (read[l.id] || 0) >= 90; }).length;
    html += '<details class="refgrp"><summary class="part"><i>查</i><span>进阶与查阅 · 定完课体再翻</span>' +
      '<em>' + rd + ' / ' + refPlan.length + '</em></summary>' + refPlan.map(item).join('') + '</details>';
  }
  // 学习路线原是首页单独一项，2026-10-22 并到课程列表顶上（首页入口精简）
  $('#courseList').innerHTML = '<button class="mi" id="toOutline"><b>学习路线</b><span>全书结构 · 依赖图 · 三个卡点</span></button>' + html;
  $('#toOutline').onclick = function () { show('outline'); };
  $$('#courseList .li[data-id]').forEach(function (b) {
    b.onclick = function () { show('lesson', b.dataset.id); };
  });
};

RENDER.basiccourse = function () {
  var list = M.basicList || [], read = load(K.basicread, {}), html = '', part = '';
  list.forEach(function (l) {
    if (l.part !== part) {
      if (part) html += '</details>';
      part = l.part;
      var all = list.filter(function (x) { return x.part === part; });
      var done = all.filter(function (x) { return (read[x.id] || 0) >= 90; }).length;
      html += '<details class="coursegrp"><summary class="part"><i>' + esc(part.replace(/部分.*$/, '').replace('第', '')) +
        '</i><span>' + esc(part.replace(/^第.部分\s*[·・]?\s*/, '')) + '</span><em>' + done + ' / ' + all.length + '</em></summary>';
    }
    var pct = read[l.id] || 0;
    html += '<button class="li' + (pct >= 90 ? ' read' : pct > 0 ? ' doing' : '') + '" data-basic-id="' + l.id + '">' +
      '<span class="n">' + l.num + '</span><span class="t"><b>' + esc(l.short) + '</b><span>' + esc(l.line) +
      '</span><small>汇集原稿 ' + l.sources + ' 节' + (l.pan_pending ? ' · 待补盘面 ' + l.pan_pending + ' 处' : '') +
      '</small></span><span class="mark">' + (pct >= 90 ? '已读' : pct > 0 ? pct + '%' : '') + '</span></button>';
  });
  if (part) html += '</details>';
  $('#basicCourseList').innerHTML = '<p class="course-note">公开课与中级校对稿按知识点跨课重组；实战案例放回对应知识课，已找到的课件原盘均已复排。</p>' + html;
  $$('[data-basic-id]', $('#basicCourseList')).forEach(function (b) {
    b.onclick = function () { show('basiclesson', b.dataset.basicId); };
  });
};

RENDER.basiclesson = function (id) {
  var body = $('#basicLessonBody');
  if (basicLessonById(id)) { paintBasicLesson(id); return; }
  body.innerHTML = '<p class="muted">正在取初中级课文…</p>';
  needBasicCourse().then(function () {
    if (cur.scr === 'basiclesson' && cur.id === id) paintBasicLesson(id);
  }).catch(function () { body.innerHTML = '<p class="muted">课文加载失败，检查网络后重试。</p>'; });
};
function paintBasicLesson(id) {
  var body = $('#basicLessonBody'), l = basicLessonById(id), list = M.basicList || [], k = -1;
  if (!l) { body.innerHTML = '<p class="muted">这一课还没写。</p>'; return; }
  $('#ttl').textContent = '初中级第' + l.num + '课';
  body.innerHTML = l.html;
  addLessonNarration(body, 'basiclesson', id, l.html);
  addBasicOverview(body, l);
  startLessonReadDelay('basiclesson', id, K.basicread);
  addLessonBtn(body, K.basicread, id);
  mountChapterSt(body, id);
  bindDoc(body); foldLessonSections(body); buildStickyPan(body); buildToc(l);
  list.forEach(function (x, i) { if (x.id === id) k = i; });
  $('#prevB').disabled = k <= 0; $('#nextB').disabled = k < 0 || k >= list.length - 1;
  $('#prevB').onclick = function () { if (k > 0) show('basiclesson', list[k - 1].id); };
  $('#nextB').onclick = function () { if (k < list.length - 1) show('basiclesson', list[k + 1].id); };
  if (pendingFind) { locate(body, pendingFind); pendingFind = null; }
  else {
    var ps = load(K.basicpos, {})[id] || 0;
    window.scrollTo(0, (load(K.basicread, {})[id] || 0) >= 95 ? 0 : ps);
  }
}

/* 「命理讲解」式的课前内容梳理：不再让读者打开一课后只看到一长串正文。
   目录项直接打开对应的大标题折叠块。 */
function addBasicOverview(body, lesson) {
  var hs = (lesson.heads || []).filter(function (h) { return h && h.a; });
  if (!hs.length) return;
  var nav = document.createElement('nav');
  nav.className = 'basic-overview';
  nav.setAttribute('aria-label', '本课内容梳理');
  nav.innerHTML = '<div class="basic-overview-h"><i>纲</i><b>本课内容梳理</b></div>' +
    '<div class="basic-overview-list">' + hs.map(function (h, i) {
      return '<button type="button" data-basic-anchor="' + esc(h.a) + '"><em>' +
        ('0' + (i + 1)).slice(-2) + '</em><span>' + esc(h.t) + '</span></button>';
    }).join('') + '</div>';
  var firstH2 = body.querySelector('h2');
  if (firstH2) body.insertBefore(nav, firstH2); else body.appendChild(nav);
  $$('[data-basic-anchor]', nav).forEach(function (b) {
    b.onclick = function () {
      var target = document.getElementById(b.dataset.basicAnchor);
      if (!target) return;
      openLessonFold(target);
      setTimeout(function () { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 20);
    };
  });
}

RENDER.lesson = function (id) {
  var body = $('#lessonBody');
  // 数据已在手 → 同步画，别让读者看见一帧空白（测试也才验得到真渲染）
  if (lessonById(id)) { paintLesson(id); return; }
  body.innerHTML = '<p class="muted">正在取课文…</p>';
  needCourse().then(function () {
    if (cur.scr === 'lesson' && cur.id === id) paintLesson(id);
  }).catch(function () {
    body.innerHTML = '<p class="muted">课文加载失败，检查网络后重试。</p>';
  });
};
function paintLesson(id) {
  var body = $('#lessonBody'), l = lessonById(id);
  if (!l) { body.innerHTML = '<p class="muted">这一课还没写。</p>'; return; }
  $('#ttl').textContent = '第' + l.num + '课';
  body.innerHTML = l.html;
  addLessonNarration(body, 'lesson', id, l.html);
  startLessonReadDelay('lesson', id, K.read);
  addLessonBtn(body, K.read, id);
  mountChapterSt(body, id);
  bindDoc(body);
  foldLessonSections(body);
  buildStickyPan(body);
  buildToc(l);
  var list = M.list || [], k = -1;
  list.forEach(function (x, i) { if (x.id === id) k = i; });
  $('#prevL').disabled = k <= 0;
  $('#nextL').disabled = k < 0 || k >= list.length - 1;
  $('#prevL').onclick = function () { if (k > 0) show('lesson', list[k - 1].id); };
  $('#nextL').onclick = function () { if (k < list.length - 1) show('lesson', list[k + 1].id); };
  // 定位：搜索跳转优先，否则回到上次读到的位置（读完过的不再跳回）
  if (pendingFind) { locate(body, pendingFind); pendingFind = null; }
  else {
    var ps = load(K.pos, {})[id] || 0;
    window.scrollTo(0, (load(K.read, {})[id] || 0) >= 95 ? 0 : ps);
  }
}

/* 两套课程共用朗读播放器。音频清单由 A100 批任务同步，正文仍以课程内容源为准。 */
var activeNarration = null, activeNarrationPoll = null, activeNarrationFollow = null;
var narrationManifestPromise = null, narrationManifestLoadedAt = 0;
function stopLessonNarration() {
  if (activeNarrationFollow) activeNarrationFollow.destroy();
  if (activeNarration) { activeNarration.pause(); activeNarration = null; }
  if (activeNarrationPoll) { clearTimeout(activeNarrationPoll); activeNarrationPoll = null; }
}
function needNarrationManifest(force) {
  if (!force && window.DATA_LESSON_AUDIO && Date.now() - narrationManifestLoadedAt < 20000) return Promise.resolve(window.DATA_LESSON_AUDIO);
  if (narrationManifestPromise) return narrationManifestPromise;
  narrationManifestPromise = new Promise(function (resolve, reject) {
    var s = document.createElement('script'), timer, finished = false;
    function done(error) {
      if (finished) return; finished = true;
      clearTimeout(timer); s.remove(); narrationManifestPromise = null;
      if (error) { reject(error); return; }
      narrationManifestLoadedAt = Date.now(); resolve(window.DATA_LESSON_AUDIO || {});
    }
    s.src = 'audio/data-audio.js?t=' + Math.floor(Date.now() / 20000);
    s.onload = function () { done(); };
    s.onerror = function () { done(new Error('朗读清单加载失败')); };
    timer = setTimeout(function () { done(new Error('朗读清单加载超时')); }, 8000);
    document.head.appendChild(s);
  });
  return narrationManifestPromise;
}
function addLessonNarration(body, course, id, sourceHTML) {
  var sourceNodes = [body].concat([].slice.call(body.querySelectorAll('*'))), htmlHash = narrationHTMLHash(sourceHTML || body.innerHTML);
  var box = document.createElement('aside'), itemKey = course + ':' + id;
  box.className = 'lesson-narration'; box.setAttribute('aria-label', '本课文本朗读');
  var title = body.querySelector('h1');
  if (title) title.insertAdjacentElement('afterend', box); else body.insertBefore(box, body.firstChild);
  function current() { return box.isConnected && cur.scr === course && cur.id === id; }
  function retry() {
    if (!current()) return;
    needNarrationManifest(true).then(paint).catch(function () {
      if (!current()) return;
      box.innerHTML = '<span role="status">朗读音频暂时无法加载。</span> <button type="button" class="btn">重试</button>';
      box.querySelector('button').onclick = retry;
    });
  }
  function paint(all) {
    if (!current()) return;
    var item = all[itemKey];
    if (!item || item.status !== 'ready') {
      if (activeNarrationPoll) clearTimeout(activeNarrationPoll);
      box.innerHTML = '<span role="status">' +
        ((item && item.status === 'needs_review') ? '朗读正在核对，完成后即可播放。' : '朗读音频正在制作，完成后即可播放。') + '</span>';
      activeNarrationPoll = setTimeout(retry, 20000); return;
    }
    if (box.dataset.src === item.src) return;
    box.dataset.src = item.src;
    box.innerHTML = '<audio controls preload="metadata" aria-label="本课朗读音频"></audio>' +
      '<div class="narration-tools"><label>语速 <select class="narration-speed" aria-label="朗读语速"><option value="0.8">0.8 倍</option><option value="1">1 倍</option><option value="1.2">1.2 倍</option><option value="1.5">1.5 倍</option></select></label>' +
      '<button type="button" class="btn">回到开头</button><a class="narration-download" download>下载音频</a><span role="status" aria-live="polite">点击播放，可拖动进度；自动记住听到的位置。</span></div>';
    var audio = box.querySelector('audio'), speed = box.querySelector('.narration-speed');
    var status = box.querySelector('[role="status"]');
    var key = 'liuren_narration_' + course + '_' + id + '_' + (item.revision || 'v1'), lastSaved = -5;
    audio.src = item.src; box.querySelector('.narration-download').href = item.src;
    var savedSpeed = Number(load('liuren_narration_speed', 1));
    speed.value = [0.8, 1, 1.2, 1.5].indexOf(savedSpeed) >= 0 ? String(savedSpeed) : '1';
    audio.playbackRate = Number(speed.value);
    audio.addEventListener('loadedmetadata', function () {
      var position = Number(load(key, 0));
      if (isFinite(position) && position > 0 && position < audio.duration - 2) audio.currentTime = position;
    });
    function remember() { if (isFinite(audio.currentTime)) save(key, audio.currentTime); }
    audio.addEventListener('timeupdate', function () {
      if (Math.abs(audio.currentTime - lastSaved) >= 5) { remember(); lastSaved = audio.currentTime; }
    });
    audio.addEventListener('pause', function () { remember(); status.textContent = '已暂停，可继续播放。'; });
    audio.addEventListener('ended', function () { save(key, 0); status.textContent = '本课朗读已结束。'; });
    audio.addEventListener('play', function () {
      if (activeNarration && activeNarration !== audio) activeNarration.pause();
      activeNarration = audio; status.textContent = '正在播放本课朗读';
    });
    audio.addEventListener('error', function () { status.textContent = '音频加载失败，请检查网络后重新进入本课。'; });
    speed.onchange = function () { audio.playbackRate = Number(speed.value); save('liuren_narration_speed', Number(speed.value)); };
    box.querySelector('button').onclick = function () { audio.currentTime = 0; save(key, 0); };
    if (item.chapters && item.chapters.length > 1) {
      var label = document.createElement('label'), select = document.createElement('select');
      label.textContent = '章节 '; select.setAttribute('aria-label', '朗读章节');
      item.chapters.forEach(function (chapter) { var option = document.createElement('option'); option.value = chapter.start; option.textContent = chapter.title; select.appendChild(option); });
      label.appendChild(select); box.querySelector('.narration-tools').insertBefore(label, box.querySelector('button'));
      select.onchange = function () { try { audio.currentTime = Number(select.value); remember(); } catch (e) { status.textContent = '音频正在加载，请稍后选择章节。'; } };
    }
    addNarrationFollow(audio, box, body, item, itemKey, sourceNodes, htmlHash, current);
  }
  box.innerHTML = '<span role="status">正在读取朗读音频…</span>';
  if (window.DATA_LESSON_AUDIO) paint(window.DATA_LESSON_AUDIO);
  needNarrationManifest(false).then(paint).catch(function () { if (!box.dataset.src) retry(); });
}
window.addEventListener('pagehide', stopLessonNarration);

/* 课程正文按最大的分节标题（h2）折叠。
   标题仍保留原 id；从目录或搜索定位时，会先自动展开所在章节。 */
function foldLessonSections(root) {
  var hs = [].slice.call(root.children).filter(function (el) { return el.tagName === 'H2'; });
  hs.forEach(function (h) {
    var details = document.createElement('details');
    details.className = 'lesson-sec';
    var summary = document.createElement('summary');
    var content = document.createElement('div');
    content.className = 'lesson-sec-body';
    root.insertBefore(details, h);
    details.appendChild(summary);
    summary.appendChild(h);
    details.appendChild(content);
    while (details.nextSibling && details.nextSibling.tagName !== 'H2') {
      content.appendChild(details.nextSibling);
    }
  });
}

/* 附篇、格局、毕法与案例详情同样按“最大的正文标题”折叠。
   - 文档第一个 h1 是页名，保留常显；后续 h1 与全部 h2 才是分节。
   - 上一篇／下一篇导航留在折叠外，不能被最后一节一起吞进去。
   - 仍沿用 lesson-sec，使搜索定位与目录打开章节的逻辑保持一致。 */
function foldLongDocument(root) {
  if (!root || [].slice.call(root.children).some(function (el) { return el.classList && el.classList.contains('long-sec'); })) return;
  var kids = [].slice.call(root.children), firstH1 = kids.filter(function (el) { return el.tagName === 'H1'; })[0];
  var hs = kids.filter(function (el) { return el.tagName === 'H2' || (el.tagName === 'H1' && el !== firstH1); });
  function isPager(el) {
    return el && el.nodeType === 1 && el.classList.contains('row') &&
      !!el.querySelector('#gePrev,#geNext,#bfPrev,#bfNext,#qPrev,#qNext,#mfPrev,#mfNext,#tjPrev,#tjNext');
  }
  function isHead(el) { return hs.indexOf(el) >= 0; }
  hs.forEach(function (h) {
    if (!h.parentNode || h.parentNode !== root) return;
    var details = document.createElement('details');
    details.className = 'lesson-sec long-sec';
    var summary = document.createElement('summary'), content = document.createElement('div');
    content.className = 'lesson-sec-body';
    root.insertBefore(details, h); details.appendChild(summary); summary.appendChild(h); details.appendChild(content);
    while (details.nextSibling && !isHead(details.nextSibling) && !isPager(details.nextSibling)) {
      content.appendChild(details.nextSibling);
    }
  });
  // 整篇只有一节时没必要折叠，直接展开（如格局详解里的单条课格）
  var secs = [].slice.call(root.children).filter(function (el) { return el.classList && el.classList.contains('long-sec'); });
  if (secs.length === 1) secs[0].open = true;
}
function openLessonFold(el) {
  var d = el && el.nodeType === 1 ? el.closest('details.lesson-sec') :
          el && el.parentElement ? el.parentElement.closest('details.lesson-sec') : null;
  if (d) d.open = true;
}

RENDER.outline = function () {
  $('#outlineBody').innerHTML = M.outline || '';
  bindDoc($('#outlineBody'));
  foldLongDocument($('#outlineBody'));
};

RENDER.lab = function () {
  if ($('#s-yj').options.length) { labUpdate(); return; }
  Z.forEach(function (z) {
    $('#s-yj').add(new Option(z + '将（' + SHEN[z] + '）· ' + YJM[z], z));
    $('#s-zs').add(new Option(z + '时', z));
  });
  '甲乙丙丁戊己庚辛壬癸'.split('').forEach(function (g) { $('#s-gan').add(new Option(g + '日', g)); });
  $('#s-yj').value = '未'; $('#s-zs').value = '巳'; $('#s-gan').value = '丙';
  labZhiOpts();
  // ⚠️ 用 onchange 属性不用 addEventListener：smoke.js 直接调 .onchange() 驱动
  ['#s-yj', '#s-zs', '#s-zhi'].forEach(function (s) { $(s).onchange = labUpdate; });
  $('#s-gan').onchange = function () { labZhiOpts(); labUpdate(); };
  labUpdate();
};
// 日支只给与日干同阴阳的六个（六十甲子里没有阴阳错配的日子）
function labZhiOpts() {
  var g = $('#s-gan').value, gi = '甲乙丙丁戊己庚辛壬癸'.indexOf(g), old = $('#s-zhi').value;
  $('#s-zhi').innerHTML = '';
  Z.forEach(function (z, i) { if (i % 2 === gi % 2) $('#s-zhi').add(new Option(z, z)); });
  if (old && Z.indexOf(old) % 2 === gi % 2) $('#s-zhi').value = old;
}
function labUpdate() {
  var yj = $('#s-yj').value, zs = $('#s-zs').value, gan = $('#s-gan').value;
  var tp = tianpan(yj, zs), r = tianjiang(gan, zs, tp);
  $('#labPan').innerHTML = panHTML(tp, r.tj, gan + '日 ' + zs + '时<br>' + yj + '将');
  var off = (Z.indexOf(yj) - Z.indexOf(zs) + 12) % 12;
  var zhou = ZHOU.indexOf(zs) >= 0;
  $('#labRead').innerHTML =
    '<b>' + yj + '将加' + zs + '时</b>：' +
    (off ? '天盘整体转了 <b>' + off + '</b> 位。' : '月将与占时同支，天地盘重合＝<b>伏吟</b>。') +
    '<br>' + gan + '日 ' + zs + '时属<b>' + (zhou ? '昼' : '夜') + '</b>（' +
    (zhou ? '卯至申' : '酉至寅') + '）→ 用' + (zhou ? '昼' : '夜') + '贵 <b>' + r.gr + '</b>；' +
    '天盘' + r.gr + '临地盘 <b>' + r.dp + '</b> → 天将<b>' + (r.shun ? '顺行' : '逆行') + '</b>。';
  bindPan($('#labPan'));
  if (typeof window.labFullRender === 'function') window.labFullRender(gan + $('#s-zhi').value, yj, zs);   // 四课三传与成格／毕法初判，见下面 labFullRender
}

/* 做题练习在 practice.js（题目由 engine.js 现算），按需加载，带 ?v=。
   practice.js 加载后会把下面两个占位换成真正的渲染函数。 */
var _prLoading = null, _prStub = {};
function needPractice() {
  if (window.LiurenPractice) return Promise.resolve();
  if (_prLoading) return _prLoading;
  _prLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'practice.js?v=' + VER;
    el.onload = function () { res(); };
    el.onerror = function () { _prLoading = null; rej(new Error('练习脚本加载失败')); };
    document.head.appendChild(el);
  });
  return _prLoading;
}
['practice', 'drill'].forEach(function (name) {
  RENDER[name] = _prStub[name] = function (id) {
    var box = $(name === 'practice' ? '#practiceBody' : '#drillBody');
    if (box) box.innerHTML = '<p class="muted center">加载中…</p>';
    needPractice().then(function () {
      if (RENDER[name] !== _prStub[name]) RENDER[name](id);
    }, function () { if (box) box.innerHTML = '<p class="muted center">练习脚本加载失败，请检查网络后重试。</p>'; });
  };
});

/* 给 practice.js 用的显式接口：文件头是 'use strict'，别指望靠全局变量互相看见。 */
window.LRApp = { $: $, $$: $$, esc: esc, load: load, save: save, show: show, panHTML: panHTML, bindPan: bindPan,
                 zongmenDeriveHTML: zongmenDeriveHTML, RENDER: RENDER };

/* 起盘台的成格／毕法判定在 pan-detect.js（40 KB，_tools/_mk_detect.py 生成），只在起盘台用——按需加载，带 ?v=。 */
var PD = window.PanDetect || null, _pdLoading = null;
function needDetect() {
  if (PD) return Promise.resolve(PD);
  if (_pdLoading) return _pdLoading;
  _pdLoading = new Promise(function (res, rej) {
    var el = document.createElement('script');
    el.src = ASSET + 'pan-detect.js?v=' + VER;
    el.onload = function () { PD = window.PanDetect; res(PD); };
    el.onerror = function () { _pdLoading = null; rej(new Error('判定脚本加载失败')); };
    document.head.appendChild(el);
  });
  return _pdLoading;
}
/* ── 起盘台下半：四课三传＋课体＋格局＋毕法／八煞九宝初判 ──
   旧版六壬神课 App 的「自选起课器」并入。⚠️ 只列程序能判准的条目（App 原则：绝不含糊断）；
   有些格还要年命、太岁才判得全，这里没输入这些，命中的也只是「盘面条件成立」。 */
window.labFullRender = function (rgz, yj, zs) {
  var box = $('#labFull'); if (!box) return;
  if (!PD) { needDetect().then(function () { window.labFullRender(rgz, yj, zs); }); return; }
  var st = PD.makeState(rgz, yj, zs);
  if (!st) { box.innerHTML = ''; return; }
  var h = '<div class="card"><div class="dke"><em>四课</em><table><tr>' + st.sk.slice().reverse().map(function (c, i) {
    return '<td><span class="n">第' + '四三二一'.charAt(i) + '课</span><b>' + c.s + '</b><i>' + c.x + '</i></td>';
  }).join('') + '</tr></table></div>' +
    '<p style="margin:10px 0 4px"><b>三传</b>　初 <b>' + st.cc + '</b> → 中 <b>' + st.zc + '</b> → 末 <b>' + st.mc + '</b>　<span class="muted">' + esc(st.mt) + '</span></p>' +
    '<p class="muted" style="margin:0">旬空：' + st.xi.xun + ' ' + st.xi.k.join('') + '</p></div>';
  var hits = PD.k64Detect(st);
  h += '<div class="card"><b>本盘成格</b>（六十四课经，程序初判）<div class="chips" style="margin-top:6px">' +
    (hits.length ? hits.map(function (n) { return '<span class="chip">' + esc(n) + '</span>'; }).join('') : '<span class="muted">无</span>') + '</div></div>';
  var bf = PD.bfDetect(st);
  h += '<div class="card"><b>可程序判定的毕法</b>' + (bf.length ? bf.map(function (r) {
    return '<p style="margin:6px 0"><b>' + esc(r[0]) + '</b>　' + esc(r[1]) + '</p>';
  }).join('') : '<p class="muted">本课没有命中能程序判定的毕法格局，到「毕法赋」按课体逐条对照。</p>') + '</div>';
  var bj = PD.bjDetect(st);
  if (bj && (bj.sha.length || bj.bao.length)) {
    h += '<div class="card"><b>八煞九宝</b>' +
      (bj.sha.length ? '<p style="margin:6px 0"><span class="muted">八煞：</span>' + bj.sha.map(function (x) { return esc(x.n + '·' + x.d); }).join('；') + '</p>' : '') +
      (bj.bao.length ? '<p style="margin:6px 0"><span class="muted">九宝：</span>' + bj.bao.map(function (x) { return esc(x.n + '·' + x.d); }).join('；') + '</p>' : '') + '</div>';
  }
  box.innerHTML = h;
};

/* ── 吸顶盘 ───────────────────────────────────────────
   八字四柱压成一条钉在顶栏下就行，六壬方盘 330px 见方，照搬会吃掉半屏。
   通用课文吸顶**四课＋三传**；王牧夫案例再在最前面列原案现存的年月日时，
   顺序固定为「年月日时 → 四课 → 三传」。讲解里指代的几乎都是这些（发用／支上神／日上神／中传），
   天地盘反而查得少；要看全盘点一下这条就弹出来。
   ⚠️ 纯 CSS position:sticky，**绝不加"滚过才显示"的开关**：IntersectionObserver
      在套壳 iframe 里时灵时不灵，scroll 事件在 iframe 内编程滚动压根不触发，而 sticky 一直是好的。 */
function buildStickyPan(body, cal) {
  var old = $('#stickyPan'); if (old) old.remove();
  var ke = body.querySelector('.sike'), sc = body.querySelector('.sanchuan'),
      pan = body.querySelector('.pan');
  if (!ke && !sc) return;
  var box = document.createElement('div');
  box.id = 'stickyPan';
  box.className = 'stickypan';
  var h = '';
  if (cal && cal.length) {
    h += '<div class="sp-time"><em>四柱</em>' + cal.map(function (x) {
      var v = x.v || '', g = '', z = v;
      // 原文给足干支时按八字排法拆成「干在上、支在下」。
      // 只给月名／时支时，干位留空，绝不把缺失信息硬算出来。
      if (/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(v)) {
        g = v.charAt(0); z = v.charAt(1);
      } else if (x.k === '月' && /^[子丑寅卯辰巳午未申酉戌亥]月$/.test(v)) {
        z = v.charAt(0);
      }
      return '<span class="spt"><i>' + esc(x.k) + '</i>' +
        '<b class="pg">' + (g ? esc(g) : '&nbsp;') + '</b>' +
        '<b class="pz">' + esc(z) + '</b></span>';
    }).join('') + '</div>';
  }
  if (ke) {
    var cells = [].slice.call(ke.querySelectorAll('.ke')).map(function (k) {
      var t = k.querySelector('.tj'), u = k.querySelector('.up'), d = k.querySelector('.dn');
      return '<i>' + (t ? t.textContent : '') + '</i>' +
        (u ? u.outerHTML : '') + '<s>' + (d ? d.textContent : '') + '</s>';
    });
    h += '<div class="sp-ke"><em>四课</em>' +
      cells.map(function (c, i) {
        return '<span class="spc' + (i === 3 ? ' day' : '') + '">' + c + '</span>';
      }).join('') + '</div>';
  }
  if (sc) {
    var zs = [].slice.call(sc.querySelectorAll('.cr .z')).map(function (z) { return z.outerHTML; });
    h += '<div class="sp-sc"><em>三传</em>' + zs.join('<b>›</b>') + '</div>';
  }
  h += '<span class="sp-more">' + (pan ? '全盘' : '') + '</span>';
  box.innerHTML = h;
  body.insertBefore(box, body.firstChild.nextSibling || body.firstChild);
  // 吸顶内容在手机上可横向拖动；拖动不能被误判成「点开全盘」。
  // 只记录位移，不接管浏览器原生滚动，保证触摸惯性仍然有效。
  var downX = 0, downY = 0, dragged = false;
  box.addEventListener('pointerdown', function (e) {
    downX = e.clientX; downY = e.clientY; dragged = false;
  });
  box.addEventListener('pointermove', function (e) {
    if (Math.abs(e.clientX - downX) > 6 || Math.abs(e.clientY - downY) > 6) dragged = true;
  });
  box.onclick = function () {
    if (dragged) { dragged = false; return; }
    showPanSheet(body);
  };
}
function showPanSheet(body) {
  var mask = $('#tocMask'), box = $('.tocbox', mask);
  var parts = ['<div class="sheet-grip" role="separator" aria-label="上下拖动调节全盘高度" tabindex="0"><i></i><span>拖动调节</span></div>',
    '<div class="toch">本课课盘</div>'];
  // 熟悉盘式：每组固定「三传 → 四课 → 天地盘」，而不是正文里的讲解顺序。
  var pans = [].slice.call(body.querySelectorAll('.panwrap')),
      kes = [].slice.call(body.querySelectorAll('.sike')),
      chuans = [].slice.call(body.querySelectorAll('.sanchuan')),
      groups = Math.max(pans.length, kes.length, chuans.length);
  for (var i = 0; i < groups; i++) {
    parts.push('<div class="sheet-pan-group">' +
      (chuans[i] ? chuans[i].outerHTML : '') +
      (kes[i] ? kes[i].outerHTML : '') +
      (pans[i] ? pans[i].outerHTML : '') + '</div>');
  }
  box.classList.add('pan-sheet');
  var maxH = Math.max(260, window.innerHeight - 58);
  box.style.height = Math.min(maxH, _panSheetHeight || Math.round(window.innerHeight * .72)) + 'px';
  box.innerHTML = parts.join('');
  mask.classList.add('on');
  decoratePanSheet(box, body);
  bindPanSheetResize(box);
  bindPan(box);
}

function decoratePanSheet(box, sourceBody) {
  var groups = $$('.sheet-pan-group', box);
  groups.forEach(function (group) {
    var ke = $('.sike', group), sc = $('.sanchuan', group), pan = $('.pan', group);
    var dayGan = '', dayZhi = '';
    if (ke) {
      $$('.ke', ke).forEach(function (k) {
        var note = $('.nt', k), dn = $('.dn', k);
        if (!note || !dn) return;
        if (/日干/.test(note.textContent)) dayGan = dn.textContent.trim().charAt(0);
        if (/日支/.test(note.textContent)) dayZhi = dn.textContent.trim().charAt(0);
      });
    }

    // 三传改成参考图的横向字段次序：六亲、遁干、传支、天将；初中末标签保留作辅助。
    var marks = {};
    if (sc) {
      $$('.cr', sc).forEach(function (row) {
        var lab = $('.lb', row), z = $('.z', row), ex = $('.ex', row);
        if (!z) return;
        var shortLab = lab ? lab.textContent.replace('传', '') : '';
        (marks[z.textContent.trim()] = marks[z.textContent.trim()] || []).push(shortLab);
        if (!ex || $('.sx-kin', ex)) return;   // 已装饰过（课文里的盘再被全盘弹层复制时）
        var vals = ex.textContent.trim().split(/[　]+/).filter(Boolean);
        var kinMap = { '父母': '父', '兄弟': '兄', '子孙': '子', '妻财': '财', '官鬼': '官' };
        var kinFull = vals.filter(function (v) { return kinMap[v]; })[0] || '',
            dunGan = vals.filter(function (v) { return /^[甲乙丙丁戊己庚辛壬癸]$/.test(v); })[0] || '○',
            jiangFull = '', jiang = '';
        var kin = kinMap[kinFull] || kinFull;
        vals.some(function (v) {
          if (TJN.indexOf(v) >= 0 || Object.keys(TJFULL).some(function (k) { return TJFULL[k] === v; })) {
            jiangFull = v; return true;
          }
          return false;
        });
        jiang = jiangFull;
        Object.keys(TJFULL).some(function (k) {
          if (TJFULL[k] === jiang) { jiang = k; return true; }
          return false;
        });
        var notes = vals.filter(function (v) {
          return v !== kinFull && v !== dunGan && v !== jiangFull && v !== '—';
        });
        ex.innerHTML = '<span class="sx-kin">' + esc(kin) + '</span>' +
          '<span class="sx-dun">' + esc(dunGan) + '</span>' +
          '<span class="sx-jiang">' + esc(jiang) + '</span>' +
          (notes.length ? '<span class="sx-note" title="' + esc(notes.join('·')) + '">' + (/空/.test(notes.join('')) ? '空' : esc(notes.join('·'))) + '</span>' : '');
      });
    }

    if (!pan) return;
    var dun = xunDun(dayGan, dayZhi);
    $$('.gong', pan).forEach(function (gong) {
      var tp = $('.tp', gong), dp = $('.dp', gong), tj = $('.tj', gong);
      if (!tp || !dp || $('.gline', gong)) return;
      var z = tp.textContent.trim(), line = document.createElement('span');
      line.className = 'gline';
      var dg = document.createElement('span'); dg.className = 'dg'; dg.textContent = dun[z] || (dayGan && dayZhi ? '○' : '');
      tp.parentNode.insertBefore(line, tp); line.appendChild(dg); line.appendChild(tp);
      if (tj) tj.title = TJFULL[tj.textContent.trim()] || tj.textContent.trim();
      if ((marks[z] || []).length) gong.classList.add('sc');
      (marks[z] || []).forEach(function (m) {
        var badge = document.createElement('span'); badge.className = 'chuan-mark'; badge.textContent = m;
        gong.appendChild(badge);
      });
    });

    var mid = $('.panmid', pan), ge = '';
    [].slice.call(sourceBody.querySelectorAll('p')).some(function (p) {
      var strong = p.querySelector('strong');
      if (!strong || strong.textContent.trim() !== '格') return false;
      ge = p.textContent.replace(/^格\s*[：:]?\s*/, '').split(/[·，。]/)[0].trim();
      return true;
    });
    if (mid && !mid.querySelector('span') && (dayGan || dayZhi || ge)) {
      mid.innerHTML = (dayGan || dayZhi ? '<b>' + esc(dayGan + dayZhi + '日') + '</b>' : '') +
        (ge ? '<span>' + esc(ge) + '</span>' : '');
    }
  });
}

function xunDun(dayGan, dayZhi) {
  var G = '甲乙丙丁戊己庚辛壬癸'.split(''), out = {};
  var gi = G.indexOf(dayGan), zi = Z.indexOf(dayZhi);
  if (gi < 0 || zi < 0) return out;
  var start = (zi - gi + 12) % 12;
  G.forEach(function (g, i) { out[Z[(start + i) % 12]] = g; });
  return out;
}

var _panSheetHeight = 0;
function bindPanSheetResize(box) {
  var grip = $('.sheet-grip', box), active = false, pointer = null, startY = 0, startH = 0;
  function limits() {
    return { min: Math.min(260, Math.max(180, Math.round(window.innerHeight * .32))),
      max: Math.max(260, window.innerHeight - 58) };
  }
  function setHeight(h) {
    var lim = limits();
    h = Math.max(lim.min, Math.min(lim.max, h));
    box.style.height = Math.round(h) + 'px';
    _panSheetHeight = Math.round(h);
  }
  function stop(e) {
    if (!active) return;
    active = false; box.classList.remove('resizing');
    if (grip.releasePointerCapture && pointer !== null) {
      try { grip.releasePointerCapture(pointer); } catch (_) {}
    }
    pointer = null;
    if (e) e.preventDefault();
  }
  grip.onpointerdown = function (e) {
    active = true; pointer = e.pointerId; startY = e.clientY; startH = box.getBoundingClientRect().height;
    box.classList.add('resizing');
    if (grip.setPointerCapture) grip.setPointerCapture(pointer);
    e.preventDefault();
  };
  grip.onpointermove = function (e) {
    if (!active || (pointer !== null && e.pointerId !== pointer)) return;
    setHeight(startH + startY - e.clientY);
    e.preventDefault();
  };
  grip.onpointerup = stop;
  grip.onpointercancel = stop;
  grip.onkeydown = function (e) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    setHeight(box.getBoundingClientRect().height + (e.key === 'ArrowUp' ? 40 : -40));
    e.preventDefault();
  };
}

/* 课内目录：一课上万字，没这个只能靠搜 */
function buildToc(l) {
  // ⚠️ 目录与「全盘」共用这一个浮层，各自重建整块内容——
  //    早先目录容器是写死在 html 里的，点过全盘后它就被覆盖掉，再点目录直接崩。
  var box = $('.tocbox');
  box.classList.remove('pan-sheet', 'resizing');
  box.style.removeProperty('height');
  var hs = (l.heads || []);
  box.innerHTML = '<div class="toch">本课目录</div><div id="tocList">' + (hs.length
    ? hs.map(function (h) { return '<button class="toci" data-a="' + h.a + '">' + h.t + '</button>'; }).join('')
    : '<p class="muted">本课没有分节。</p>') + '</div>';
  $$('.toci', box).forEach(function (b) {
    b.onclick = function () {
      $('#tocMask').classList.remove('on');
      var el = document.getElementById(b.dataset.a);
      if (el) { openLessonFold(el); el.scrollIntoView({ block: 'start' }); }
    };
  });
}

/* 正文里的式盘：点一格，中间说出这一格怎么读 */
/* 课文里的式盘中宫原来是空的：从盘上方紧邻的文字里读出日柱／月将／占时填上（读不到就留空，不编）。 */
function fillPanMid(root) {
  $$('.panwrap', root).forEach(function (w) {
    var mid = $('.panmid', w);
    if (!mid || mid.textContent.trim()) return;
    var txt = '', el = w.previousElementSibling, n = 0;
    while (el && n < 8) {
      txt = el.textContent + ' ' + txt;
      if (/^H[1-6]$/.test(el.tagName)) break;
      el = el.previousElementSibling; n++;
    }
    var Zc = '子丑寅卯辰巳午未申酉戌亥', Gc = '甲乙丙丁戊己庚辛壬癸';
    var d = txt.match(new RegExp('([' + Gc + '][' + Zc + '])日'));
    var j = txt.match(new RegExp('月将[：:]\\s*([' + Zc + '])')) || txt.match(new RegExp('([' + Zc + '])[土木火金水]?将'));
    var t = txt.match(new RegExp('占时[：:]\\s*([' + Zc + '])')) || txt.match(new RegExp('[' + Gc + '](['  + Zc + '])时'));
    if (!d && !j && !t) return;
    mid.innerHTML = (d ? '<b>' + d[1] + '日</b>' : '') + (j ? '<span>' + j[1] + '将</span>' : '') +
      (t ? '<span>' + t[1] + '时</span>' : '');
  });
}
function bindPan(root) {
  fillPanMid(root);
  $$('.pan .gong', root).forEach(function (g) {
    g.onclick = function () {
      var p = g.closest('.pan'), mid = $('.panmid', p);
      $$('.gong', p).forEach(function (x) { x.classList.remove('hi'); });
      g.classList.add('hi');
      if (!mid) return;
      if (!mid.dataset.orig) mid.dataset.orig = mid.innerHTML;
      var tp = $('.tp', g).textContent, dp = $('.dp', g).textContent, tj = $('.tj', g).textContent;
      mid.innerHTML = tp ? ('<b style="color:var(--ink)">' + tp + ' 加 ' + dp + '</b>' +
        (tj ? '<br>乘 ' + (TJFULL[tj] || tj) : '')) : mid.dataset.orig;
    };
  });
}
/* 课文里的盘原稿顺序是 天地盘→四课→三传；统一改成旧版习惯的 三传→四课→式盘。
   「单元」＝盘块＋它上方的小标签段（如「天地盘」「四课」「三传」）；只重排相邻的完整一组，原文不动。 */
function reorderPans(root) {
  var RANK = { sanchuan: 0, sike: 1, panwrap: 2 };
  function kind(el) {
    if (!el || !el.classList) return null;
    return el.classList.contains('sanchuan') ? 'sanchuan' : el.classList.contains('sike') ? 'sike' :
           el.classList.contains('panwrap') ? 'panwrap' : null;
  }
  function isLabel(el) {
    return el && el.tagName === 'P' && el.textContent.trim().length <= 40 &&
      /^(天地盘|四课|三传)/.test(el.textContent.trim()) && !kind(el);
  }
  var parents = [];
  $$('.panwrap, .sike, .sanchuan', root).forEach(function (el) {
    if (el.parentNode && parents.indexOf(el.parentNode) < 0) parents.push(el.parentNode);
  });
  parents.forEach(function (par) {
    if (par.classList.contains('sheet-pan-group')) return;   // 已整理过的组，不再重复包
    var kids = [].slice.call(par.children), i = 0;
    while (i < kids.length) {
      // 收集连续的单元：[标签]+盘块
      var units = [], j = i;
      while (j < kids.length) {
        var lab = null, k = j;
        if (isLabel(kids[k]) && kind(kids[k + 1])) { lab = kids[k]; k++; }
        if (!kind(kids[k])) break;
        units.push({ els: lab ? [lab, kids[k]] : [kids[k]], kind: kind(kids[k]) });
        j = k + 1;
      }
      var kinds = units.map(function (u) { return u.kind; });
      if (units.length >= 2 && new Set(kinds).size === units.length) {
        var sorted = units.slice().sort(function (a, b) { return RANK[a.kind] - RANK[b.kind]; });
        var same = sorted.every(function (u, n) { return u === units[n]; });
        if (!same) {
          var anchor = units[units.length - 1].els.slice(-1)[0].nextSibling;
          sorted.forEach(function (u) { u.els.forEach(function (e) { par.insertBefore(e, anchor); }); });
        }
        if (kinds.length === 3) {            // 三传/四课/式盘齐了：包成一组，套上与全盘弹层相同的装饰
          var wrap = document.createElement('div');
          wrap.className = 'sheet-pan-group inline-pan';
          par.insertBefore(wrap, sorted[0].els[0]);
          sorted.forEach(function (u) { u.els.forEach(function (e) { wrap.appendChild(e); }); });
        }
      }
      i = Math.max(j, i + 1);
    }
  });
}

/* 标题自适应：标题末尾的「（2026-08-06 追加）」「（面授班）」这类小注缩成小字、整体不拆开；
   标题本身用 balance 均衡断行，不再因为小注就孤零零换一行。 */
function tidyHeadings(root) {
  $$('h1, h2, h3, h4', root).forEach(function (h) {
    if (h.querySelector('.ht')) return;
    var host = h.querySelector('.mht') || h, n = host.lastChild;
    while (n && n.nodeType === 1 && /^(CODE|SPAN)$/.test(n.tagName) && !n.textContent.trim()) n = n.previousSibling;
    if (!n || n.nodeType !== 3) return;
    var m = n.nodeValue.match(/^([\s\S]*?\S)\s*([（(][^（()）]{1,18}[）)])\s*$/);
    if (!m || m[1].replace(/[^一-龥A-Za-z0-9]/g, '').length < 3) return;
    n.nodeValue = m[1] + ' ';
    var sm = document.createElement('small');
    sm.className = 'ht';
    sm.textContent = m[2];
    n.parentNode.insertBefore(sm, n.nextSibling);
  });
}
function bindDoc(root) {
  tidyHeadings(root);
  fillPanMid(root);
  reorderPans(root);
  decoratePanSheet(root, root);
  addPanDerive(root);
  bindPan(root);
  // ⚠️ 编号 ≥ 90 的是附篇，不在 M.list 里，各有各的屏——
  //    只按 lesson 路由的话，[[96-象法速查]] 这类链接点了没反应。
  var EXTRA_ROUTE = { '93': ['jinsuo', null], '94': ['extra', 'liuyuan'], '95': ['extra', 'bayao'],
                      '96': ['xflist', null], '97': ['bflist', null],
                      '98': ['gelist', null], '99': ['qlist', null] };
  $$('a.wiki', root).forEach(function (a) {
    a.onclick = function () {
      var t = a.dataset.wiki || '', m = t.match(/^(\d\d)-/);
      if (!m) return;
      var hn = t.match(/#(\d+)$/);   // 97-#12／98-#5：直达那一法、那一格
      if (hn && (m[1] === '97' || m[1] === '98')) { show(m[1] === '97' ? 'bifa' : 'ge', +hn[1]); return; }
      var r = EXTRA_ROUTE[m[1]];
      if (!r && /^(8\d|9[0-2])$/.test(m[1])) r = ['extra', 'x' + m[1]];   // App 存档 80–92
      if (r) { show(r[0], r[1]); return; }
      var id = 'L' + m[1];
      if ((M.list || []).some(function (x) { return x.id === id; })) show('lesson', id);
    };
  });
}

var REF_MODE = 'main';
RENDER.ref = function () {
  var box = $('#rq');
  if (!box._bound) {
    box._bound = true;
    var t = null;
    box.oninput = function () { clearTimeout(t); t = setTimeout(paintRef, 160); };
  }
  $$('.ref-switch button').forEach(function (b) {
    if (!b._bound) {
      b._bound = true;
      b.onclick = function () {
        REF_MODE = b.dataset.refMode;
        $$('.ref-switch button').forEach(function (x) { x.classList.toggle('on', x === b); });
        box.value = '';
        box.placeholder = REF_MODE === 'review' ? '搜复习卡，如：三传 贵人 月将 应期'
          : REF_MODE === 'basic'
          ? '搜初中级要点，如：涉害 旺衰 求财 应期'
          : '搜表名或表里的字，如：寄宫 驿马 涉害';
        paintRef();
      };
    }
    b.classList.toggle('on', b.dataset.refMode === REF_MODE);
  });
  paintRef();
};
function paintRef() {
  if (REF_MODE === 'review') {
    if (window.DATA_REVIEW) { renderReview(window.DATA_REVIEW); return; }
    $('#refList').innerHTML = '<p class="muted">正在取复习卡…</p>';
    needReview().then(renderReview).catch(function () {
      $('#refList').innerHTML = '<p class="muted">复习卡加载失败，检查网络后重试。</p>';
    });
    return;
  }
  if (REF_MODE === 'basic') {
    if (window.DATA_BASIC_REF) { renderBasicRef(window.DATA_BASIC_REF); return; }
    $('#refList').innerHTML = '<p class="muted">正在取初中级速查…</p>';
    needBasicRef().then(renderBasicRef).catch(function () {
      $('#refList').innerHTML = '<p class="muted">初中级速查加载失败，检查网络后重试。</p>';
    });
    return;
  }
  // 数据已在手就同步画，别让读者看见一帧空白（与课文、搜索的处理一致）
  if (window.DATA_REF) { renderRef(window.DATA_REF); return; }
  $('#refList').innerHTML = '<p class="muted">正在取速查表…</p>';
  needRef().then(renderRef).catch(function () {
    $('#refList').innerHTML = '<p class="muted">速查表加载失败，检查网络后重试。</p>';
  });
}
function renderRef(all) {
  var out = $('#refList'), kw = $('#rq').value.trim();
  var words = kw.split(/\s+/).filter(Boolean);
  var hit = (all || []).filter(function (r) {
    return words.every(function (w) {
      return (r.name + r.sec + r.lesson + r.text).indexOf(w) >= 0;
    });
  });
  if (!hit.length) { out.innerHTML = '<p class="muted">没找到这张表。换个词试试。</p>'; return; }
  var html = '', cur2 = -1;
  hit.forEach(function (r) {
    if (r.num !== cur2) {
      cur2 = r.num;
      html += '<div class="refg"><i>' + r.num + '</i><span>' + r.lesson + '</span></div>';
    }
    html += '<div class="refi"><button class="refh"><b>' + r.name +
      '</b><span>' + r.sec + '</span></button><div class="refb">' + r.html +
      '<button class="refj" data-id="L' + ('0' + r.num).slice(-2) + '">到第 ' + r.num + ' 课看讲解 ›</button></div></div>';
  });
  out.innerHTML = html;
  $$('.refi', out).forEach(function (d) {
    d.querySelector('.refh').onclick = function () {
      d.classList.toggle('open');
      if (d.classList.contains('open')) bindPan(d);
    };
    var j = d.querySelector('.refj');
    if (j) j.onclick = function (e) { e.stopPropagation(); show('lesson', j.dataset.id); };
  });
}
function renderBasicRef(all) {
  var out = $('#refList'), kw = $('#rq').value.trim();
  var words = kw.split(/\s+/).filter(Boolean);
  var hit = (all || []).filter(function (r) {
    return words.every(function (w) {
      return (r.name + r.part + r.lesson + r.text).indexOf(w) >= 0;
    });
  });
  if (!hit.length) { out.innerHTML = '<p class="muted">没找到这条要点。换个词试试。</p>'; return; }
  var html = '', curPart = '', curNum = -1;
  hit.forEach(function (r) {
    if (r.part !== curPart) {
      curPart = r.part;
      html += '<div class="refpart">' + esc(r.part) + '</div>';
    }
    if (r.num !== curNum) {
      curNum = r.num;
      html += '<div class="refg basic"><i>' + r.num + '</i><span>' + esc(r.lesson) + '</span></div>';
    }
    html += '<div class="refi"><button class="refh"><b>' + esc(r.name) +
      '</b><span>第 ' + r.num + ' 课</span></button><div class="refb">' + r.html +
      '<button class="refj" data-id="B' + ('0' + r.num).slice(-2) + '">到初中级第 ' + r.num + ' 课看上下文 ›</button></div></div>';
  });
  out.innerHTML = html;
  $$('.refi', out).forEach(function (d) {
    d.querySelector('.refh').onclick = function () { d.classList.toggle('open'); };
    var j = d.querySelector('.refj');
    if (j) j.onclick = function (e) { e.stopPropagation(); show('basiclesson', j.dataset.id); };
  });
}

/* ── 搜索 ─────────────────────────────────────────────
   1) 一课里的每一处都列出（上限 4 条），多的标「另有 N 处」
   2) 点结果滚到那一处并高亮，不是回到课文顶部
   3) 空格分隔＝多个词都要出现 */
RENDER.search = function () {
  var box = $('#q');
  setTimeout(function () { box.focus(); }, 60);
  if (box._bound) return;
  box._bound = true;
  var t = null;
  box.oninput = function () { clearTimeout(t); t = setTimeout(runSearch, 160); };
};
/* ⭐ 2026-10-22 起全站搜：课文之外，附篇（含旧版 App 存档）、格局、毕法、课例、象法一起搜。
   此前只搜 25 课，附篇里的东西（天时、口诀、八煞九宝…）搜不到等于没有。
   ⚠️ 各包都是按需加载的，第一次搜要等它们下完；任何一包失败不影响其余的。 */
var SRC = {}, SRC_ORDER = ['通解课文', '初中级课文', '附篇', '旧版 App 存档', '格局', '王牧夫', '通解案例', '象法'], _srcStarted = false;
/* 先有什么搜什么，其余几包下完再补进结果——别让一包没下完（或下载失败）把整个搜索卡住。 */
function startSources(onMore) {
  if (_srcStarted) return; _srcStarted = true;
  var add = function (fn) { return function (d) { if (d) { fn(d); onMore(); } }; };
  var put = function (g, x) { (SRC[g] = SRC[g] || []).push(x); };
  needCourse().then(add(function (r) { SRC['通解课文'] = []; r.forEach(function (l) { put('通解课文', { g: '通解课文', t: '第' + l.num + '课 · ' + l.short, text: l.text, go: ['lesson', l.id], body: '#lessonBody' }); }); })).catch(function () {});
  needBasicCourse().then(add(function (r) { SRC['初中级课文'] = []; r.forEach(function (l) { put('初中级课文', { g: '初中级课文', t: '第' + l.num + '课 · ' + l.short, text: l.text, go: ['basiclesson', l.id], body: '#basicLessonBody' }); }); })).catch(function () {});
  needExtra().then(add(function (r) { r.forEach(function (x) { var g = /^x/.test(x.id) ? '旧版 App 存档' : '附篇'; put(g, { g: g, t: x.title.replace(/^大六壬\s*·\s*/, ''), text: x.text, go: ['extra', x.id], body: '#extraBody' }); }); })).catch(function () {});
  needGe().then(add(function (r) { r.forEach(function (x) { put('格局', { g: '格局', t: x.n + '. ' + x.name, text: x.text, go: ['ge', x.n], body: '#geBody' }); }); })).catch(function () {});
  needMufu().then(add(function (r) { (r || []).forEach(function (x) { put('王牧夫', { g: '王牧夫', t: '入门例' + x.n + ' · ' + x.title, text: x.text, go: ['mufu', x.n], body: '#mfBody' }); }); })).catch(function () {});
  Promise.all([needTongjie(), needTongjieSearch()]).then(add(function (pair) {
    var full = {}; (pair[1] || []).forEach(function (x) { full[x.id] = x.text; });
    (pair[0] || []).forEach(function (x) { put('通解案例', { g: '通解案例', t: x.volume + '册第' + x.n + '例 · ' + x.title, text: full[x.id] || x.text, go: ['tongjie', x.id], body: '#tjBody' }); });
  })).catch(function () {});
  needXf().then(add(function (r) { (r.items || []).forEach(function (x) { put('象法', { g: '象法', t: x.name, text: x.name + '　' + x.text, go: ['xflist', null], xf: x.name }); }); })).catch(function () {});
}
function srcList() {
  var out = [];
  SRC_ORDER.forEach(function (g) { out = out.concat(SRC[g] || []); });
  return out;
}
function runSearch() {
  var kw = $('#q').value.trim();
  var out = $('#sres');
  if (kw.length < 1) { out.innerHTML = ''; return; }
  startSources(function () { if ($('#q').value.trim()) paintSearch(srcList(), $('#q').value.trim().split(/\s+/).filter(Boolean)); });
  var words = kw.split(/\s+/).filter(Boolean);
  if (!srcList().length) { out.innerHTML = '<p class="muted">正在取全站内容…</p>'; return; }
  paintSearch(srcList(), words);
}
function paintSearch(all, words) {
  var out = $('#sres'), html = '', g = '', nDoc = 0, cnt = {};
  (all || []).forEach(function (d) {
    var txt = d.text || '';
    if (!words.every(function (w) { return txt.indexOf(w) >= 0; })) return;
    cnt[d.g] = (cnt[d.g] || 0) + 1;
    if (cnt[d.g] > 30) return;                       // 每类最多列 30 篇，别把页面撑爆
    nDoc++;
    if (d.g !== g) { g = d.g; html += '<div class="refg">' + esc(g) + '</div>'; }
    var w0 = words[0], idx = [], p = txt.indexOf(w0);
    while (p >= 0 && idx.length < 40) { idx.push(p); p = txt.indexOf(w0, p + w0.length); }
    var order = idx.slice();
    // 多词时优先显示其他词也在附近的那几处，否则只看得见第一个词、看不出关联
    if (words.length > 1) {
      order.sort(function (a, b) { return near(txt, b, words) - near(txt, a, words); });
    }
    var per = /课文$/.test(d.g) ? 4 : 2;
    order.slice(0, per).forEach(function (at) {
      var s = Math.max(0, at - 26), frag = txt.slice(s, at + 44);
      words.forEach(function (w) { frag = frag.split(w).join('\x01' + w + '\x02'); });
      frag = frag.replace(/[<>&]/g, function (c) {
        return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c];
      }).split('\x01').join('<em>').split('\x02').join('</em>');
      html += '<button class="sr" data-k="' + all.indexOf(d) + '"' + (/lesson$/.test(d.go[0]) ? ' data-id="' + d.go[1] + '"' : '') + ' data-kw="' + esc(w0) +
        '" data-occ="' + idx.indexOf(at) + '"><b>' + esc(d.t) + '</b><span>…' + frag + '…</span></button>';
    });
    if (idx.length > per) html += '<p class="muted">这里另有 ' + (idx.length - per) + ' 处</p>';
  });
  out.innerHTML = html || '<p class="muted">没找到。换个词试试，或用空格分成两个词。</p>';
  $$('.sr', out).forEach(function (b) {
    b.onclick = function () {
      var d = all[+b.dataset.k], find = { kw: b.dataset.kw, occ: +b.dataset.occ };
      if (d.go[0] === 'lesson' || d.go[0] === 'basiclesson') { show(d.go[0], d.go[1], find); return; }
      if (d.xf) {                                    // 象法屏自带筛选框：直接把条目名填进去
        show('xflist'); var q = $('#xq'); if (q) { q.value = d.xf; paintXf(); }
        return;
      }
      show(d.go[0], d.go[1]);
      locateWhenReady(d.body, find);
    };
  });
}
/* 附篇、格局、毕法、课例这几屏是异步铺内容的：等正文里出现关键词再定位。 */
function locateWhenReady(sel, find) {
  var n = 0, iv = setInterval(function () {
    var el = $(sel);
    if (el && el.textContent.indexOf(find.kw) >= 0) { clearInterval(iv); locate(el, find); }
    else if (++n > 40) clearInterval(iv);
  }, 50);
}
function near(txt, at, words) {
  var s = txt.slice(Math.max(0, at - 60), at + 60), n = 0;
  words.forEach(function (w) { if (s.indexOf(w) >= 0) n++; });
  return n;
}
/* 把关键词第 occ 次出现的地方滚到视野中并高亮。
   关键词常被行内标签劈开（如 巳<strong>申</strong>合），所以先把文本节点
   拼成一条串定位，再用 Range 映射回 DOM。 */
function locate(root, find) {
  var kw = find.kw, occ = find.occ || 0;
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  var nodes = [], full = '', n;
  while ((n = walker.nextNode())) { nodes.push({ n: n, at: full.length }); full += n.nodeValue; }
  var p = -1;
  for (var k = 0; k <= occ; k++) p = full.indexOf(kw, p + 1);
  if (p < 0) { window.scrollTo(0, 0); return; }
  var start = null, end = null;
  nodes.forEach(function (it) {
    var a = it.at, b = it.at + it.n.nodeValue.length;
    if (start === null && p >= a && p < b) start = { node: it.n, off: p - a };
    if (end === null && p + kw.length > a && p + kw.length <= b) end = { node: it.n, off: p + kw.length - a };
  });
  if (!start) { window.scrollTo(0, 0); return; }
  openLessonFold(start.node);
  try {
    var r = document.createRange();
    r.setStart(start.node, start.off);
    r.setEnd(end ? end.node : start.node, end ? end.off : start.node.nodeValue.length);
    var mk = document.createElement('mark');
    mk.className = 'hit';
    r.surroundContents(mk);   // 跨节点会抛错 → 退化成滚到该段
    mk.scrollIntoView({ block: 'center' });
  } catch (e) {
    var el = start.node.parentElement;
    if (el) el.scrollIntoView({ block: 'center' });
  }
}

/* ── 阅读进度 ─────────────────────────────────────────── */
var _tick = null;
window.addEventListener('scroll', function () {
  if ((cur.scr !== 'lesson' && cur.scr !== 'basiclesson') || !cur.id) return;
  clearTimeout(_tick);
  _tick = setTimeout(function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var pct = h > 0 ? Math.min(100, Math.round(window.scrollY / h * 100)) : 100;
    var pk = cur.scr === 'basiclesson' ? K.basicpos : K.pos;
    saveLessonPct(pct);
    var ps = load(pk, {}); ps[cur.id] = window.scrollY; save(pk, ps);
  }, 220);
}, { passive: true });

/* ── 主题 ─────────────────────────────────────────────── */
// 两套主题照「六壬神课」App：薰衣草（默认）／朱雀红，按钮显示的是「点了会切到哪套」
var TNAME = { lav: '薰衣草', red: '朱雀红' };
function applyTheme(t) {
  t = t === 'red' ? 'red' : 'lav';
  document.documentElement.setAttribute('data-theme', t);
  var other = t === 'red' ? 'lav' : 'red';
  $('#btnTheme').textContent = TNAME[other];
  $('#btnTheme').setAttribute('aria-label', '配色：现在是' + TNAME[t] + '，点击切到' + TNAME[other]);
  var mc = document.querySelector('meta[name="theme-color"]');
  if (mc) mc.setAttribute('content', t === 'red' ? '#F5F0E6' : '#F3F0F9');
}
$('#btnTheme').onclick = function () {
  var next = load(K.theme, null) === 'red' ? 'lav' : 'red';
  save(K.theme, next);
  applyTheme(next);
};
applyTheme(load(K.theme, null));

/* ── 起动 ─────────────────────────────────────────────── */
$('#btnBack').onclick = function () { history.back(); };
$('#btnSearch').onclick = function () { show('search', null); };
$('#fabToc').onclick = function () {
  var basic = cur.scr === 'basiclesson';
  var body = basic ? $('#basicLessonBody') : $('#lessonBody');
  var l = basic ? basicLessonById(cur.id) : lessonById(cur.id);
  if (l) buildToc(l);
  $('#tocMask').classList.add('on');
};
$('#tocMask').onclick = function (e) { if (e.target === $('#tocMask')) $('#tocMask').classList.remove('on'); };
$$('.mi[data-go], .mode[data-go], .hcard[data-go], .tool-card[data-go], .rq-pill[data-go]').forEach(function (b) {
  // data-id 供「附篇」用——同一个 extra 屏要靠 id 分辨是源流还是八要素
  b.onclick = function () { show(b.dataset.go, b.dataset.id || null); };
});
/* 底栏：四个 tab 都是根屏。再点当前 tab＝回到顶部；跨 tab 切换把历史栈压回栈底，
   免得来回切堆出一长串历史（与命理精讲同一做法）。 */
$$('.tabbar button').forEach(function (b) {
  b.onclick = function () {
    var t = b.dataset.tab;
    if (t === cur.scr) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    stack = [{ scr: t, id: null }];
    pos = 0;
    history.replaceState({ i: 0 }, '', '');
    _apply(t, null);
  };
});
if (window.self !== window.top) document.documentElement.classList.add('wst-frame-guard');
history.replaceState({ i: 0 }, '', '');
stack = [{ scr: 'home', id: null }];
pos = 0;
_apply('home', null);
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}

// 测试钩子（smoke.js 用）：首页不再有「起课练习」入口（并进综合训练），测试直接走路由
window.__go = function (scr, id) { show(scr, id || null); };


/* 毕法赋详解里的盘是旧写法：「盘 庚寅日 月将 酉 加占时 午」＋四课＋天地盘＋一行「三传 申 → 亥 → 寅」，没有三传块、没有天将。
   这里用起课引擎按日干支/月将/占时复算整盘（与书上三传逐字核对，不符就原样保留），换成统一的 三传→四课→式盘 色块样式。 */
function upgradeLegacyPans(root) {
  var E = window.LiurenEngine; if (!E) return;
  var ZC = '[子丑寅卯辰巳午未申酉戌亥]';
  var WX = { 甲:'木',乙:'木',寅:'木',卯:'木',丙:'火',丁:'火',巳:'火',午:'火',戊:'土',己:'土',丑:'土',辰:'土',未:'土',戌:'土',庚:'金',辛:'金',申:'金',酉:'金',壬:'水',癸:'水',子:'水',亥:'水' };
  var SH = { 木:'火',火:'土',土:'金',金:'水',水:'木' }, KM = { 木:'土',土:'水',水:'火',火:'金',金:'木' };
  function kin(dg, z) {
    var a = WX[dg], b = WX[z];
    return a === b ? '兄弟' : SH[a] === b ? '子孙' : SH[b] === a ? '父母' : KM[a] === b ? '妻财' : '官鬼';
  }
  $$('p', root).forEach(function (hp) {
    var st = hp.firstElementChild;
    if (!st || st.tagName !== 'STRONG' || st.textContent.trim() !== '盘' || hp.dataset.up) return;
    var m = hp.textContent.match(new RegExp('([甲乙丙丁戊己庚辛壬癸]' + ZC + ')日.*?月将\\s*(' + ZC + ')\\s*加占时\\s*(' + ZC + ')'));
    if (!m) return;
    var els = [], n = hp.nextElementSibling, san = null;
    while (n && els.length < 6) {
      var isLab = n.tagName === 'P' && /^(天地盘|四课)$/.test(n.textContent.trim());
      if (n.tagName === 'P' && /^三传/.test(n.textContent.trim())) { san = n; break; }
      if (isLab || n.classList.contains('sike') || n.classList.contains('panwrap')) { els.push(n); n = n.nextElementSibling; continue; }
      break;
    }
    var sike = els.filter(function (e) { return e.classList.contains('sike'); })[0];
    var pw = els.filter(function (e) { return e.classList.contains('panwrap'); })[0];
    var cm = san && san.textContent.match(new RegExp('三传\\s*(' + ZC + ')\\s*→\\s*(' + ZC + ')\\s*→\\s*(' + ZC + ')'));
    hp.dataset.up = '1';
    if (!sike || !pw || !cm) return;
    var o = E.qike(m[1], m[2], m[3]);
    if (!o || o.chuan.join('') !== cm[1] + cm[2] + cm[3]) return;   // 与书不符：保持原样，不硬改
    var rg = o.rgz.charAt(0), rz = o.rgz.charAt(1), gens = tianjiang(rg, o.zs, o.t).tj, dun = xunDun(rg, rz);
    function jiang(z) { var dp = Z.filter(function (d) { return o.t[d] === z; })[0]; return gens[dp] || ''; }
    var sc = o.chuan.map(function (z, i) {
      var ex = (dun[z] || '') + '　' + kin(rg, z) + '　' + (jiang(z) || '—') + (dun[z] ? '' : '　空亡');
      return '<div class="cr"><span class="lb">' + '初中末'.charAt(i) + '传</span><span class="z w-' + ({ 木: 'mu', 火: 'huo', 土: 'tu', 金: 'jin', 水: 'shui' })[WX[z]] + '">' + z + '</span><span class="ex">' + ex + '</span></div>';
    }).join('');
    $$('.ke', sike).forEach(function (k) {
      var lb = $('.lb', k), mm = lb && lb.textContent.match(/第(\d)课/);
      if (!mm || $('.tj', k)) return;
      var tj = document.createElement('span'); tj.className = 'tj'; tj.textContent = jiang(o.sk[+mm[1] - 1].shang);
      k.insertBefore(tj, k.firstChild);
    });
    var tmp = document.createElement('div'); tmp.innerHTML = panHTML(o.t, gens, '');
    var wrap = document.createElement('div'); wrap.className = 'sheet-pan-group inline-pan';
    wrap.innerHTML = '<div class="sanchuan">' + sc + '</div>';
    wrap.appendChild(sike); wrap.appendChild(tmp.firstChild);
    hp.parentNode.insertBefore(wrap, hp.nextSibling);
    els.forEach(function (e) { if (e !== sike && e !== pw && e.parentNode) e.parentNode.removeChild(e); });
    pw.parentNode && pw.parentNode.removeChild(pw);
    san.parentNode.removeChild(san);
  });
}


/* 课例盘下面补「看怎么取的三传」：用起课引擎按这张盘自己的日柱与天地盘位置复算，
   且必须与盘上已有的三传完全一致才显示（不一致说明取法口径不同，宁可不显示也不误导）。 */
function addPanDerive(root) {
  var E = window.LiurenEngine; if (!E) return;
  $$('.sheet-pan-group.inline-pan', root).forEach(function (grp) {
    if (grp.dataset.dv || grp.closest('.stickypan, .pan-sheet, #labPan, .z9-body')) return;
    grp.dataset.dv = '1';
    var mid = $('.panmid b', grp), m = mid && mid.textContent.match(/^([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])日/);
    if (!m) return;
    var zi = [].filter.call($$('.gong', grp), function (g) { var d = $('.dp', g); return d && d.textContent.trim() === '子'; })[0];
    var t0 = zi && $('.tp', zi) && $('.tp', zi).textContent.trim();
    if (!t0) return;
    var shown = $$('.sanchuan .cr .z', grp).map(function (z) { return z.textContent.trim(); }).join('');
    var o = E.qike(m[1], t0, '子');
    if (!o || o.chuan.join('') !== shown) return;
    var html = zongmenDeriveHTML(o, o.ke).replace(/<p><i>1<\/i>[^]*?<\/p>/,
      '<p><i>1</i>先查特殊结构：天盘相对地盘的位置（地盘子位上是 ' + t0 + '），日课为 ' + m[1] + '。</p>');
    grp.insertAdjacentHTML('afterend', '<details class="pan-derive"><summary>看怎么取的三传（逐步推导）</summary>' + html + '</details>');
  });
}

/* 兜底：毕法赋/格局/课例题库等屏是按需加载的块，不经过 bindDoc。
   凡是新插入页面、含「未整理」的盘（.panwrap 不在 .sheet-pan-group 里），统一补上 三传→四课→式盘 的整理与色块装饰。 */
(function () {
  var timer = 0, queue = [];
  function flush() {
    timer = 0;
    var els = queue; queue = [];
    els.forEach(function (el) {
      if (!el || !el.isConnected) return;      // 渲染两次时第一次的节点已被替换，跳过
      try { fillPanMid(el); upgradeLegacyPans(el); reorderPans(el); decoratePanSheet(el, el); addPanDerive(el); bindPan(el); } catch (e) {}
    });
  }
  function need(n) {
    if (n.nodeType !== 1) return false;
    var ps = n.classList.contains('panwrap') ? [n] : [].slice.call(n.querySelectorAll('.panwrap'));
    return ps.some(function (p) { return !p.closest('.sheet-pan-group'); });
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      [].forEach.call(m.addedNodes, function (n) {
        if (!need(n)) return;
        var t = n.classList.contains('panwrap') ? n.parentNode : n;
        if (t) queue.push(t);
      });
    });
    if (queue.length && !timer) timer = setTimeout(flush, 30);
  }).observe(document.body, { childList: true, subtree: true });
})();

/* Timing data is versioned independently of audio and loaded only for this lesson. */
function narrationHTMLHash(s) {
  var h = 0;
  for (var i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}
function addNarrationFollow(audio, box, body, item, itemKey, sourceNodes, htmlHash, current) {
  if (!item.cues_src) return;
  if (activeNarrationFollow) activeNarrationFollow.destroy();
  var destroyed = false, data = null, cueIndex = -1, highlighted = [], activeGroupKey = '', listeners = [];
  var blockStartMap = new Map(), blockSpanMap = new Map(), clickableEls = [];
  var following = load('liuren_narration_follow', true) !== false, script, timer, finished = false, lastLongScrollTs = 0;
  var controls = document.createElement('div'); controls.className = 'narration-follow-tools';
  controls.innerHTML = '<label><input type="checkbox" class="narration-follow-toggle"> 居中跟随</label><button type="button" class="btn narration-return">回到朗读处</button><span class="narration-follow-status" role="status" aria-live="polite">正在加载文字定位…</span>';
  box.appendChild(controls);
  var toggle = controls.querySelector('input'), back = controls.querySelector('button'), note = controls.querySelector('[role=status]');
  toggle.checked = following; toggle.disabled = true; back.disabled = true;
  function listen(el, type, fn, options) { el.addEventListener(type, fn, options); listeners.push(function () { el.removeEventListener(type, fn, options); }); }
  function blockOf(el) {
    if (!el || el === body) return null;
    var blk = el.closest ? el.closest('p,li,h1,h2,h3,h4,h5,h6,tr,blockquote,dt,dd') : null;
    return (blk && body.contains(blk) && !box.contains(blk)) ? blk : el;
  }
  function clear() {
    if (window.CSS && CSS.highlights) CSS.highlights.delete('narration-current');
    highlighted.forEach(function (el) { el.classList.remove('narration-current-block'); });
    highlighted = []; activeGroupKey = '';
  }
  function clearClickable() {
    clickableEls.forEach(function (el) { el.classList.remove('narration-clickable'); });
    clickableEls = []; blockStartMap.clear(); blockSpanMap.clear();
  }
  function indexBlocks() {
    clearClickable();
    if (!data || !data.cues) return;
    data.cues.forEach(function (cue) {
      cue.r.forEach(function (r) {
        var el = sourceNodes[r[0]];
        if (!el || !el.isConnected) return;
        var blk = blockOf(el);
        if (!blk || !blk.isConnected) return;
        if (!blockStartMap.has(blk)) {
          blockStartMap.set(blk, cue.s);
          blockSpanMap.set(blk, { s: cue.s, e: cue.e });
          blk.classList.add('narration-clickable');
          clickableEls.push(blk);
        } else {
          var sp = blockSpanMap.get(blk);
          if (cue.s < sp.s) { sp.s = cue.s; blockStartMap.set(blk, cue.s); }
          if (cue.e > sp.e) sp.e = cue.e;
        }
      });
    });
  }
  function resolveTargets(cue) {
    var out = [];
    if (!cue) return out;
    cue.r.forEach(function (r) {
      var el = sourceNodes[r[0]];
      if (!el || !el.isConnected) return;
      var blk = blockOf(el);
      if (blk && blk.isConnected && out.indexOf(blk) < 0) out.push(blk);
    });
    return out;
  }
  function render(cue) {
    var targets = resolveTargets(cue);
    var key = targets.length ? targets.map(function (el) { return sourceNodes.indexOf(el); }).join(',') : '';
    if (key === activeGroupKey && targets.length === highlighted.length) return false;
    clear();
    if (!targets.length) return false;
    targets.forEach(function (el) {
      if (following) openLessonFold(el);
      el.classList.add('narration-current-block');
      highlighted.push(el);
    });
    activeGroupKey = key;
    return true;
  }
  function scrollToCenter(progress, force, onlyLong, minDelta) {
    if (!data || !highlighted.length || !following) return;
    var first = highlighted[0], last = highlighted[highlighted.length - 1];
    if (!first || !first.isConnected) return;
    openLessonFold(first);
    var fr = first.getBoundingClientRect(), lr = (last && last.isConnected ? last : first).getBoundingClientRect();
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var behavior = reduced ? 'auto' : 'smooth';
    if (fr.height === 0 && lr.height === 0 && fr.top === 0 && lr.bottom === 0) {
      if (typeof first.scrollIntoView === 'function') {
        try { first.scrollIntoView({ block: 'center', behavior: behavior }); }
        catch (e) { first.scrollIntoView({ block: 'center' }); }
      }
      return;
    }
    var viewH = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!viewH) return;
    var curScroll = getScrollTop();
    var docH = Math.max(document.documentElement.scrollHeight || 0, document.body.scrollHeight || 0);
    var maxScroll = Math.max(0, docH - viewH);
    var groupTop = curScroll + fr.top, groupBottom = curScroll + lr.bottom;
    var groupH = Math.max(0, groupBottom - groupTop);
    if (onlyLong && !force && groupH <= viewH * 0.78) return;
    var anchorY;
    if (groupH <= viewH * 0.78) {
      anchorY = groupTop + groupH / 2;
    } else {
      var p = Math.max(0, Math.min(1, Number(progress) || 0));
      var pad = Math.min(groupH / 2, viewH * 0.28);
      anchorY = (groupTop + pad) + p * Math.max(0, groupH - pad * 2);
    }
    var target = Math.max(0, Math.min(maxScroll, Math.round(anchorY - viewH / 2)));
    if (!force && Math.abs(target - curScroll) < (minDelta || 2)) return;
    try { window.scrollTo({ top: target, behavior: behavior }); }
    catch (e) { window.scrollTo(0, target); }
  }
  function blockProgress(t) {
    var first = highlighted[0], sp = first && blockSpanMap.get(first);
    if (!sp || sp.e <= sp.s) return 0;
    return Math.max(0, Math.min(1, (t - sp.s) / (sp.e - sp.s)));
  }
  function sync(force) {
    if (destroyed || !current() || !data) return;
    var t = audio.currentTime, cues = data.cues, lo = 0, hi = cues.length;
    while (lo < hi) { var mid = (lo + hi) >>> 1; if (cues[mid].s <= t) lo = mid + 1; else hi = mid; }
    var next = lo - 1;
    if (audio.ended || (next >= 0 && t >= cues[next].e)) next = -1;
    var changedCue = (next !== cueIndex);
    if (changedCue || force) {
      cueIndex = next;
      var changedBlock = render(next < 0 ? null : cues[next]);
      if (!audio.paused || force) {
        if (changedBlock || force) {
          lastLongScrollTs = Date.now();
          scrollToCenter(blockProgress(t), !!force, false, 2);
        } else if (highlighted.length) {
          var now = Date.now();
          if (now - lastLongScrollTs >= 600) {
            lastLongScrollTs = now;
            scrollToCenter(blockProgress(t), false, true, 24);
          }
        }
      }
    } else if (!audio.paused && following && highlighted.length) {
      var now2 = Date.now();
      if (now2 - lastLongScrollTs >= 600) {
        lastLongScrollTs = now2;
        scrollToCenter(blockProgress(t), false, true, 24);
      }
    }
  }
  function updateNote() { note.textContent = following ? '正文会随朗读自动居中；播放时点任意段落可跳转。' : '已暂停跟随，可自由翻看；播放时点任意段落可跳转。'; toggle.checked = following; }
  function updatePlayingClass() { body.classList.toggle('narration-playing', !audio.paused && !audio.ended); }
  function resume() { following = true; updateNote(); sync(true); }
  function manual(event) {
    if (!data || !following || audio.paused) return;
    if (event.type === 'keydown' && (!/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(event.key) || /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(event.target.tagName) || event.target.isContentEditable)) return;
    following = false; updateNote();
  }
  function onBodyClick(event) {
    if (destroyed || !current() || !data || audio.paused) return;
    if (window.getSelection && String(window.getSelection()).trim()) return;
    var t = event.target;
    if (!t || box.contains(t)) return;
    if (t.closest && t.closest('a,button,summary,input,select,textarea,.lesson-narration,.pan-cell,[data-go]')) return;
    var el = t.nodeType === 1 ? t : t.parentElement;
    while (el && el !== body) {
      if (blockStartMap.has(el)) {
        var start = blockStartMap.get(el);
        following = true;
        save('liuren_narration_follow', true);
        updateNote();
        try { audio.currentTime = start; } catch (e) {}
        sync(true);
        return;
      }
      el = el.parentElement;
    }
  }
  toggle.onchange = function () { following = toggle.checked; save('liuren_narration_follow', following); updateNote(); if (following) sync(true); };
  back.onclick = resume;
  ['timeupdate','seeking','seeked','loadedmetadata','play','pause','ended'].forEach(function (type) { listen(audio, type, function () { updatePlayingClass(); sync(type === 'play' || type === 'seeked'); }); });
  listen(body, 'click', onBodyClick);
  listen(window, 'wheel', manual, {passive:true}); listen(window, 'touchmove', manual, {passive:true}); listen(window, 'keydown', manual);
  function finish(error) {
    if (finished) return; finished = true;
    clearTimeout(timer); if (script) { script.remove(); script = null; }
    if (destroyed || !current()) return;
    var found = window.DATA_NARRATION_CUES && window.DATA_NARRATION_CUES[itemKey + '@' + item.revision];
    if (error || !found || found.htmlHash !== htmlHash || found.revision !== item.revision || !found.cues || !found.cues.length) {
      note.textContent = '文字定位暂时不可用，仍可正常收听。'; return;
    }
    data = found; indexBlocks(); toggle.disabled = false; back.disabled = false; updateNote(); sync(!audio.paused);
  }
  script = document.createElement('script'); script.src = item.cues_src;
  script.onload = function () { finish(false); }; script.onerror = function () { finish(true); };
  timer = setTimeout(function () { finish(true); }, 12000); document.head.appendChild(script);
  var controller = {destroy:function () {
    if (destroyed) return; destroyed = true; clearTimeout(timer); if (script) script.remove();
    listeners.forEach(function (off) { off(); }); clear(); clearClickable(); body.classList.remove('narration-playing');
    if (activeNarrationFollow === controller) activeNarrationFollow = null;
  }};
  activeNarrationFollow = controller; return controller;
}


/* ── 章节练习 / 章末内嵌题 / 错题本 / 练习报告（参考盲派八字） ── */
var ST_GROUP_SIZE = 20;
var _stToastTimer = null;
function stToast(msg) {
  var old = $('.st-toast'); if (old) old.remove();
  var d = document.createElement('div');
  d.className = 'st-toast';
  d.textContent = msg;
  document.body.appendChild(d);
  clearTimeout(_stToastTimer);
  _stToastTimer = setTimeout(function () { if (d.parentNode) d.remove(); }, 2200);
}
function stRes() { return load(K.st, {}); }
function stSeenMap() { return load(K.stseen, {}); }
function stSessMap() { return load(K.stsess, {}); }
function stSessGet(sk) { return stSessMap()[sk] || null; }
function stSessSave(sk, data) {
  var m = stSessMap();
  if (data) m[sk] = data; else delete m[sk];
  save(K.stsess, m);
}
function stSessKey(chId, opt) {
  if (opt && opt.sec) return 'ch:' + chId + ':sec:' + opt.sec;
  if (opt && opt.all) return 'ch:' + chId + ':all';
  return 'ch:' + chId;
}
function stSessDoneCnt(sess) {
  if (!sess) return 0;
  var base = sess.baseTotal || 0;
  var doneBase = (sess.done || []).filter(function (d) { return !d.redo; }).length;
  return Math.min(base, doneBase || sess.i || 0);
}
function wrongSessMap() { return load(K.wrongsess, {}); }
function wrongSessGet(sk) { return wrongSessMap()[sk] || null; }
function wrongSessSave(sk, data) {
  var m = wrongSessMap();
  if (data) m[sk] = data; else delete m[sk];
  save(K.wrongsess, m);
}
function wrongSessKey(g) { return 'g:' + g; }
function wrongActiveSessions() {
  var m = wrongSessMap(), out = [];
  Object.keys(m).forEach(function (k) {
    var s = m[k];
    if (s && s.queue && s.i < s.queue.length && (s.done || []).length > 0) out.push(s);
  });
  out.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
  return out;
}
function stAllQs(ch) { return (ch.qs || []).concat(ch.fine || []); }
function stWkey(chId, q) { return chId + '|' + q.q; }
function stSeenMark(chId, q, good) {
  var m = stSeenMap(), k = stWkey(chId, q), o = m[k] || [0, 0, 0];
  m[k] = [Math.round(Date.now() / 1000), good ? 1 : 0, (o[2] || 0) + 1];
  save(K.stseen, m);
}
function stWrongMap() { return load(K.wrong, {}); }
function stWrongMark(chId, q, good, fromBook) {
  var m = stWrongMap(), k = stWkey(chId, q), now = Date.now();
  if (!good) {
    var o = m[k] || { id: chId, c: 0 };
    o.c = (o.c || 0) + 1;
    o.t = now;
    if (fromBook) { o.rev = (o.rev != null ? o.rev : (o.ok || 0)) + 1; o.rt = now; }
    m[k] = o;
    save(K.wrong, m);
  } else if (fromBook && m[k]) {
    m[k].ok = (m[k].ok || 0) + 1;
    m[k].rev = (m[k].rev != null ? m[k].rev : (m[k].ok - 1)) + 1;
    m[k].rt = now;
    save(K.wrong, m);
  }
}
function stWrongRemove(chId, q) {
  var m = stWrongMap(), k = stWkey(chId, q);
  if (m[k]) { delete m[k]; save(K.wrong, m); }
}
function stWrongList(S) {
  var m = stWrongMap(), out = [];
  (S.chapters || []).forEach(function (c) {
    stAllQs(c).forEach(function (q) {
      var k = stWkey(c.id, q), o = m[k];
      if (o) {
        var ok = o.ok || 0;
        var rev = o.rev != null ? o.rev : ok;
        out.push({ ch: c, q: q, k: k, t: o.t || 0, c: o.c || 1, ok: ok, rev: rev, rt: o.rt || 0 });
      }
    });
  });
  out.sort(function (a, b) {
    if (b.c !== a.c) return b.c - a.c;
    var au = a.rev > 0 ? 1 : 0, bu = b.rev > 0 ? 1 : 0;
    if (au !== bu) return au - bu;
    if (a.rev !== b.rev) return a.rev - b.rev;
    if (a.ok !== b.ok) return a.ok - b.ok;
    if (a.rt !== b.rt) return a.rt - b.rt;
    return b.t - a.t;
  });
  return out;
}
function stWrongGroups(list) {
  var groups = [];
  for (var idx = 0; idx < list.length; idx += ST_GROUP_SIZE) {
    groups.push({ g: groups.length + 1, items: list.slice(idx, idx + ST_GROUP_SIZE) });
  }
  return groups;
}
function stBuildQIndex(S) {
  var idx = {};
  (S.chapters || []).forEach(function (c) {
    stAllQs(c).forEach(function (q) { idx[stWkey(c.id, q)] = { ch: c, q: q }; });
  });
  return idx;
}
function stShuffleOpts(q) {
  var wrongs = [];
  for (var k = 0; k < q.opts.length; k++) if (k !== q.ans) wrongs.push(k);
  var pickW = wrongs.length ? wrongs[Math.floor(Math.random() * wrongs.length)] : 0;
  var idx = Math.random() < 0.5 ? [q.ans, pickW] : [pickW, q.ans];
  return { q: q.q, opts: idx.map(function (i) { return q.opts[i]; }), ans: idx.indexOf(q.ans), exp: q.exp, sec: q.sec, t: q.t, _redo: q._redo };
}
function stOrder(pool, chId) {
  var s = stSeenMap(), un = [], wr = [], ok = [];
  pool.forEach(function (q) {
    var v = s[stWkey(chId, q)];
    if (!v) un.push(q);
    else if (!v[1]) wr.push({ q: q, t: v[0] || 0 });
    else ok.push({ q: q, t: v[0] || 0 });
  });
  function shuf(a) {
    for (var j = a.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = a[j]; a[j] = a[r]; a[r] = t; }
    return a;
  }
  wr.sort(function (a, b) { return a.t - b.t; });
  ok.sort(function (a, b) { return a.t - b.t; });
  return shuf(un).concat(wr.map(function (x) { return x.q; })).concat(ok.map(function (x) { return x.q; }));
}
function stHistHtml(done) {
  if (!done || !done.length) return '';
  return '<div class="st-hist">' +
    '<div class="muted" style="margin-bottom:6px;font-size:12.5px">本组已练题目（共 ' + done.length + ' 题）</div>' +
    done.map(function (d, idx) {
      var tagCls = d.skipped ? 'sk' : ((d.good || (d.dropped && !d.chosen)) ? 'ok' : 'no');
      var tagTxt = d.skipped ? '已跳过' : (d.dropped && !d.chosen ? '直接移出' : (d.good ? '✓ 答对' : '✗ 答错'));
      if (d.dropped && d.chosen) tagTxt += ' · 已移出';
      if (d.redo) tagTxt += ' · 回炉';
      var ansLine = d.chosen
        ? '<div class="muted" style="margin-top:3px;font-size:12.5px">你的选择：' + esc(d.chosen) + (!d.good && d.ans ? ' ｜ 正确答案：' + esc(d.ans) : '') + '</div>'
        : (d.ans ? '<div class="muted" style="margin-top:3px;font-size:12.5px">正确答案：' + esc(d.ans) + '</div>' : '');
      return '<div class="st-hist-item">' +
        '<div><span class="st-hist-tag ' + tagCls + '">' + (idx + 1) + '. ' + tagTxt + '</span>' + (d.ch ? '<span class="muted" style="font-size:12px">' + esc(d.ch) + '</span>' : '') + '</div>' +
        '<div style="margin-top:3px">' + esc(d.q) + '</div>' + ansLine + '</div>';
    }).join('') + '</div>';
}
function stOpenLesson(ch) {
  if (!ch) return;
  show(ch.course === 'basic' ? 'basiclesson' : 'lesson', ch.id);
}
function mountChapterSt(body, chId) {
  if (!body || !chId) return;
  var old = $('#chSt', body); if (old) old.remove();
  var slot = document.createElement('div');
  slot.id = 'chSt';
  var anchor = body.querySelector('.read-toggle');
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(slot, anchor);
  else body.appendChild(slot);
  needSt().then(function (S) {
    if (!slot.isConnected) return;
    var ch = (S.chapters || []).filter(function (x) { return x.id === chId; })[0];
    if (!ch || !(ch.qs && ch.qs.length)) return;
    stRun(slot, S, chId, true);
  }).catch(function () {});
}
function backToStList(box, S) {
  if (cur.scr === 'st' && cur.id == null) {
    stList(box, S);
    applyScroll(scrollPos['st:list'] || 0);
  } else {
    show('st', null);
  }
}
/* ── 六壬三阶特训：L1 正反对比 + L2 单项看盘 + L3 三步连断（顶部单行专题下拉框 + 极速 2 选 1） ── */
function tdXunKong(g, z) {
  var G = '甲乙丙丁戊己庚辛壬癸', Z = '子丑寅卯辰巳午未申酉戌亥';
  var gi = G.indexOf(g), zi = Z.indexOf(z);
  if (gi < 0 || zi < 0) return '';
  var start = (zi - gi + 12) % 12;
  return Z.charAt((start + 10) % 12) + Z.charAt((start + 11) % 12);
}

function tdPanHtml(it, hideChuan) {
  var r = (window.LiurenEngine && LiurenEngine.qike) ? LiurenEngine.qike(it.gan + it.zhi, it.yj, it.zs) : null;
  if (!r || !r.sk) return '<div class="td-pan">' + esc(it.gan + it.zhi + '日 · ' + it.yj + '将' + it.zs + '时') + '</div>';
  var xk = tdXunKong(it.gan, it.zhi);
  var isDay = '卯辰巳午未申'.indexOf(it.zs) >= 0;
  // 四课按传统习惯从右到左排列：四课、三课、二课、一课
  var ks = [
    { lb: '四课', u: r.sk[3].shang, d: r.sk[3].xia },
    { lb: '三课', u: r.sk[2].shang, d: r.sk[2].xia },
    { lb: '二课', u: r.sk[1].shang, d: r.sk[1].xia },
    { lb: '一课', u: r.sk[0].shang, d: r.sk[0].xia }
  ];
  var sikeHtml = '<div class="td-sike">' + ks.map(function (k) {
    return '<div class="sk"><small>' + k.lb + '</small><b>' + esc(k.u) + '</b><b>' + esc(k.d) + '</b></div>';
  }).join('') + '</div>';
  var chLabels = ['初传', '中传', '末传'];
  var chuanHtml = '<div class="td-chuan">' + (r.chuan || []).map(function (c, i) {
    var val = hideChuan ? '？' : (c + (xk.indexOf(c) >= 0 ? ' (空)' : ''));
    return '<div class="ch"><span class="muted">' + chLabels[i] + '</span><b>' + esc(val) + '</b></div>';
  }).join('') + '</div>';
  return '<div class="td-pan"><div class="td-pan-top"><span><b>' + esc(it.gan + it.zhi) + '日</b> · ' + esc(it.yj) + '将 ' + esc(it.zs) + '时（' + (isDay ? '昼占' : '夜占') + '）</span><span>' + (xk ? '旬空：<b>' + xk + '</b>' : '') + '</span></div>' +
    '<div class="td-pan-grid">' + sikeHtml + chuanHtml + '</div></div>';
}

RENDER.tridrill = function (arg) {
  var st = (arg && typeof arg === 'object') ? arg : { mode: arg || 'contrast' };
  var mode = (st.mode === 'micro' || st.mode === 'chain') ? st.mode : 'contrast';
  var isMicro = mode === 'micro', isChain = mode === 'chain';
  $('#ttl').textContent = isChain ? 'L3 三步连断' : (isMicro ? 'L2 单项看盘' : 'L1 正反对比');
  var box = $('#tridrillBody');
  box.innerHTML = '<div class="muted center" style="padding:24px 0">载入三阶特训…</div>';

  needTriDrill().then(function (D) {
    var all = (D && D[mode]) || [];
    var cats = [];
    all.forEach(function (x) { if (x.cat && cats.indexOf(x.cat) < 0) cats.push(x.cat); });
    var activeCat = st.cat || '全部', wrongOnly = false;
    var KEY = 'liuren_course_drill';
    function getStat() { return load(KEY, {}); }
    function saveStat(m) { save(KEY, m); }

    function pickList(catName, onlyWrong) {
      var sm = getStat();
      var pool = all.filter(function (x) {
        if (catName && catName !== '全部' && x.cat !== catName) return false;
        if (onlyWrong && !(sm[x.id] && sm[x.id].wrong)) return false;
        return true;
      });
      pool.sort(function (a, b) {
        var sa = sm[a.id] || {}, sb = sm[b.id] || {};
        var wa = sa.wrong ? 1 : 0, wb = sb.wrong ? 1 : 0;
        if (wa !== wb) return wb - wa;
        if (wa && (sb.bad || 0) !== (sa.bad || 0)) return (sb.bad || 0) - (sa.bad || 0);
        var ua = ((sa.ok || 0) + (sa.bad || 0)) === 0 ? 1 : 0;
        var ub = ((sb.ok || 0) + (sb.bad || 0)) === 0 ? 1 : 0;
        if (ua !== ub) return ub - ua;
        return (sa.last || 0) - (sb.last || 0);
      });
      var limit = isChain ? ((catName === '全部' && !onlyWrong) ? 5 : pool.length)
        : ((catName === '全部' && !onlyWrong) ? 12 : pool.length);
      return pool.slice(0, limit);
    }

    var queue = pickList(activeCat, wrongOnly);
    var idx = 0, roundOk = 0, roundWrongIds = [], stepIdx = 0, stepRes = [], streak = 0;

    function renderBar() {
      var sm = getStat();
      var wrongN = all.filter(function (x) { return sm[x.id] && sm[x.id].wrong; }).length;
      var opts = ['<option value="全部"' + (!wrongOnly && activeCat === '全部' ? ' selected' : '') + '>专题：全部 (' + all.length + ')</option>']
        .concat(cats.map(function (c) {
          var n = all.filter(function (x) { return x.cat === c; }).length;
          return '<option value="' + esc(c) + '"' + (!wrongOnly && activeCat === c ? ' selected' : '') + '>' + esc(c) + ' (' + n + ')</option>';
        }));
      var wBtn = wrongN ? '<button type="button" class="btn" id="tdWrongBtn" style="white-space:nowrap;padding:6px 10px;font-size:13px">' + (wrongOnly ? '✓ ' : '') + (isChain ? '错课 ' : '错题 ') + wrongN + '</button>' : '';
      return '<div class="td-bar"><select class="td-sel" id="tdCatSel" aria-label="切换专题">' + opts.join('') + '</select>' + wBtn + '</div>';
    }

    function bindBar() {
      var sel = $('#tdCatSel', box);
      if (sel) sel.onchange = function () {
        activeCat = sel.value || '全部'; wrongOnly = false;
        queue = pickList(activeCat, false); idx = 0; roundOk = 0; roundWrongIds = []; stepIdx = 0; stepRes = [];
        draw();
      };
      var wb = $('#tdWrongBtn', box);
      if (wb) wb.onclick = function () {
        wrongOnly = !wrongOnly;
        queue = pickList(wrongOnly ? '全部' : activeCat, wrongOnly); idx = 0; roundOk = 0; roundWrongIds = []; stepIdx = 0; stepRes = [];
        draw();
      };
    }

    function drawChain() {
      var it = queue[idx], steps = it.steps || [], curStep = steps[stepIdx];
      var flip = Math.random() < 0.5;
      var opts = flip ? [{ t: curStep.w, ok: false }, { t: curStep.a, ok: true }] : [{ t: curStep.a, ok: true }, { t: curStep.w, ok: false }];
      var barHtml = '<div class="td-steps">' + steps.map(function (s, si) {
        var cls = si < stepIdx ? (stepRes[si] ? ' ok' : ' bad') : (si === stepIdx ? ' now' : '');
        var mk = si < stepIdx ? (stepRes[si] ? '✓ ' : '✗ ') : '';
        return '<div class="td-step' + cls + '">' + mk + esc(s.label) + '</div>';
      }).join('') + '</div>';

      var hideCh = stepIdx === 0 && /发用|初传|三传/.test(curStep.q || '');
      box.innerHTML = renderBar() + '<div class="td-prog"><i style="width:' + Math.round(((idx + stepIdx / 3) / queue.length) * 100) + '%"></i></div><div class="card">' +
        '<div class="row spread" style="margin-bottom:6px"><span class="muted">第 ' + (idx + 1) + ' / ' + queue.length + ' 课' + (streak >= 2 ? ' · 🔥连对' + streak : '') + '</span><span class="muted">' + esc(curStep.label) + '</span></div>' +
        '<div id="tdPanWrap">' + tdPanHtml(it, hideCh) + '</div>' + barHtml +
        '<div class="td-focus">' + esc(curStep.focus) + '</div>' +
        '<div class="td-q">' + esc(curStep.q) + '</div>' +
        '<div class="td-opts">' + opts.map(function (o, i) {
          return '<button type="button" class="td-opt" data-di="' + i + '">' + (i === 0 ? 'A. ' : 'B. ') + esc(o.t) + '</button>';
        }).join('') + '</div><div id="tdExp" hidden></div></div>';
      bindBar();

      var answered = false;
      $$('.td-opt', box).forEach(function (btn) {
        btn.onclick = function () {
          if (answered) return; answered = true;
          var pick = opts[+btn.dataset.di];
          stepRes[stepIdx] = !!pick.ok;
          streak = pick.ok ? streak + 1 : 0;
          if (hideCh) { var pw = $('#tdPanWrap', box); if (pw) pw.innerHTML = tdPanHtml(it, false); }
          btn.classList.add(pick.ok ? 'ok' : 'bad');
          if (!pick.ok) $$('.td-opt', box).forEach(function (b2) { if (opts[+b2.dataset.di].ok) b2.classList.add('ok'); });
          var isLast = stepIdx + 1 >= steps.length, sumHtml = '';
          if (isLast) {
            var got = stepRes.filter(Boolean).length, allOk = got === steps.length;
            if (allOk) roundOk++; else if (roundWrongIds.indexOf(it.id) < 0) roundWrongIds.push(it.id);
            var sm = getStat(), rec = sm[it.id] || { ok: 0, bad: 0, last: 0, wrong: 0 };
            rec.last = Date.now();
            if (allOk) { rec.ok = (rec.ok || 0) + 1; rec.wrong = 0; } else { rec.bad = (rec.bad || 0) + 1; rec.wrong = 1; }
            sm[it.id] = rec; saveStat(sm);
            sumHtml = '<div class="td-sum"><b>本课 3 步得分：' + got + ' / 3</b><div style="margin-top:4px">' + esc(it.summary || '') + '</div></div>';
          }
          var exp = $('#tdExp', box); exp.hidden = false; exp.className = 'td-exp';
          exp.innerHTML = '<div><b>' + (pick.ok ? '✅ 这一步判对了' : '❌ 这一步差一点') + '</b></div>' +
            '<div style="margin-top:4px">' + esc(curStep.e) + '</div>' + sumHtml +
            '<div class="td-acts"><button type="button" class="btn pri" id="tdNext">' + (!isLast ? '进入第 ' + (stepIdx + 2) + ' 步 ›' : (idx + 1 < queue.length ? '下一课 ›' : '看本组成绩 ›')) + '</button></div>';
          $('#tdNext', box).onclick = function () {
            if (!isLast) { stepIdx++; drawChain(); } else { idx++; stepIdx = 0; stepRes = []; draw(); }
          };
        };
      });
    }

    function draw() {
      if (!queue.length) {
        box.innerHTML = renderBar() + '<div class="card"><div class="muted center" style="padding:20px 0">' + (wrongOnly ? '🎉 当前没有待巩固错题啦！切回「全部」继续。' : '暂无题目') + '</div></div>';
        bindBar(); return;
      }
      if (idx >= queue.length) {
        var acc = Math.round(roundOk * 100 / queue.length);
        var nextM = isChain ? 'contrast' : (isMicro ? 'chain' : 'micro');
        var nextT = isChain ? '⚡ L1 正反对比' : (isMicro ? '🔗 L3 三步连断' : '🎯 L2 单项看盘');
        box.innerHTML = renderBar() + '<div class="card"><h3 style="margin:0 0 8px">' + (acc >= 75 ? '🎉 ' : '💪 ') + '本组完成：' + roundOk + ' / ' + queue.length + '（' + acc + '%）</h3>' +
          '<div class="td-acts"><button type="button" class="btn pri" id="tdAgain">再来一组</button>' +
          (roundWrongIds.length ? '<button type="button" class="btn" id="tdRedo">专练错项（' + roundWrongIds.length + '）</button>' : '') +
          '<button type="button" class="btn" id="tdSwitch">切到 ' + nextT + '</button></div></div>';
        bindBar();
        $('#tdAgain', box).onclick = function () { queue = pickList(activeCat, wrongOnly); idx = 0; roundOk = 0; roundWrongIds = []; stepIdx = 0; stepRes = []; draw(); };
        var r = $('#tdRedo', box); if (r) r.onclick = function () { queue = all.filter(function (x) { return roundWrongIds.indexOf(x.id) >= 0; }); idx = 0; roundOk = 0; roundWrongIds = []; stepIdx = 0; stepRes = []; draw(); };
        $('#tdSwitch', box).onclick = function () { show('tridrill', { mode: nextM }); };
        return;
      }
      if (isChain) { drawChain(); return; }

      var it = queue[idx], flip = Math.random() < 0.5;
      var hideCh = isMicro && /发用|初传|取.*传/.test(it.q || '');
      var opts = flip ? [{ t: it.w, ok: false }, { t: it.a, ok: true }] : [{ t: it.a, ok: true }, { t: it.w, ok: false }];
      box.innerHTML = renderBar() + '<div class="td-prog"><i style="width:' + Math.round((idx / queue.length) * 100) + '%"></i></div><div class="card">' +
        '<div class="row spread" style="margin-bottom:6px"><span class="muted">' + esc(it.cat) + (streak >= 2 ? ' · 🔥连对' + streak : '') + '</span><span class="muted">第 ' + (idx + 1) + ' / ' + queue.length + ' 题 · 极速 2 选 1</span></div>' +
        (isMicro ? '<div id="tdPanWrap">' + tdPanHtml(it, hideCh) + '</div><div class="td-focus">' + esc(it.focus) + '</div>' : '') +
        '<div class="td-q">' + esc(it.q) + '</div>' +
        '<div class="td-opts">' + opts.map(function (o, i) {
          return '<button type="button" class="td-opt" data-di="' + i + '">' + (i === 0 ? 'A. ' : 'B. ') + esc(o.t) + '</button>';
        }).join('') + '</div><div id="tdExp" hidden></div></div>';
      bindBar();

      var answered = false;
      $$('.td-opt', box).forEach(function (btn) {
        btn.onclick = function () {
          if (answered) return; answered = true;
          var pick = opts[+btn.dataset.di];
          var sm = getStat(), rec = sm[it.id] || { ok: 0, bad: 0, last: 0, wrong: 0 };
          rec.last = Date.now();
          if (pick.ok) { roundOk++; streak++; rec.ok = (rec.ok || 0) + 1; rec.wrong = 0; btn.classList.add('ok'); }
          else {
            streak = 0;
            if (roundWrongIds.indexOf(it.id) < 0) roundWrongIds.push(it.id);
            rec.bad = (rec.bad || 0) + 1; rec.wrong = 1; btn.classList.add('bad');
            $$('.td-opt', box).forEach(function (b2) { if (opts[+b2.dataset.di].ok) b2.classList.add('ok'); });
          }
          if (hideCh) { var pw = $('#tdPanWrap', box); if (pw) pw.innerHTML = tdPanHtml(it, false); }
          sm[it.id] = rec; saveStat(sm);
          var exp = $('#tdExp', box); exp.hidden = false; exp.className = 'td-exp';
          exp.innerHTML = (it.pair ? '<div class="td-pair">' + esc(it.pair) + '</div>' : '') +
            '<div><b>' + (pick.ok ? '✅ 判对了！' : '❌ 差一点，记下这条对比：') + '</b></div>' +
            '<div style="margin-top:4px">' + esc(it.e) + '</div>' +
            '<div class="td-acts"><button type="button" class="btn pri" id="tdNext">' + (idx + 1 < queue.length ? '下一题 ›' : '看本组成绩 ›') + '</button></div>';
          $('#tdNext', box).onclick = function () { idx++; draw(); };
        };
      });
    }

    draw();
  }).catch(function () {
    box.innerHTML = '<div class="muted center" style="padding:24px 0">三阶特训加载失败，请稍后重试。</div>';
  });
};

RENDER.st = function (id) {
  var box = $('#stBody');
  box.innerHTML = '<div class="muted center" style="padding:24px 0">载入章节题库…</div>';
  needSt().then(function (S) {
    if (cur.scr !== 'st' || !sameId(cur.id, id)) return;
    if (id == null) stList(box, S);
    else if (id === 'wrong') stWrongPanel(box, S);
    else if (typeof id === 'object' && id.wrong) stWrongRun(box, S, id);
    else if (typeof id === 'object' && id.panel && id.id) stSecPanel(box, S, id.id);
    else if (typeof id === 'object' && id.id) stRun(box, S, id.id, false, id);
    else stRun(box, S, String(id), false);
  }).catch(function () {
    box.innerHTML = '<div class="muted center" style="padding:24px 0">章节题库加载失败，请检查网络后重试。</div>';
  });
};
function stList(box, S) {
  var res = stRes(), seen = stSeenMap(), wl = stWrongList(S), wn = wl.length;
  var wGroups = Math.ceil(wn / ST_GROUP_SIZE);
  var wAct = wrongActiveSessions();
  var wSub = !wn ? '暂无错题'
    : (wn + ' 道待巩固 · 分 ' + wGroups + ' 组' + (wAct.length ? ' · 进行中 ' + (wAct[0].done ? wAct[0].done.length : wAct[0].i) + '/' + wAct[0].baseTotal : ''));
  var curTab = load(K.sttab, 'main');
  if (curTab !== 'main' && curTab !== 'basic') curTab = 'main';
  var mainChs = (S.chapters || []).filter(function (c) { return c.course === 'main'; });
  var basicChs = (S.chapters || []).filter(function (c) { return c.course === 'basic'; });
  var mainQ = mainChs.reduce(function (a, c) { return a + stAllQs(c).length; }, 0);
  var basicQ = basicChs.reduce(function (a, c) { return a + stAllQs(c).length; }, 0);
  var chs = curTab === 'basic' ? basicChs : mainChs;

  var tdStat = load('liuren_course_drill', {});
  function tdSum(prefix, total, fallback) {
    var done = 0, wrong = 0, okN = 0, allN = 0;
    for (var k in tdStat) {
      if (k.indexOf(prefix) !== 0) continue;
      var s = tdStat[k] || {};
      if ((s.ok || 0) + (s.bad || 0) > 0) done++;
      if (s.wrong) wrong++;
      okN += (s.ok || 0); allN += (s.ok || 0) + (s.bad || 0);
    }
    if (!done) return fallback;
    var acc = allN ? Math.round(okN * 100 / allN) + '%' : '';
    return '已练 ' + done + '/' + total + (acc ? ' · ' + acc : '') + (wrong ? ' · 错 ' + wrong : '');
  }

  var h = '<div class="td-grid3">' +
    '<div class="card tap td-entry" id="tdContrast"><b>⚡ L1 正反对比</b><div class="muted">' + tdSum('lr_ct_', 120, '120 组易混核心 · 2选1') + '</div></div>' +
    '<div class="card tap td-entry" id="tdMicro"><b>🎯 L2 单项看盘</b><div class="muted">' + tdSum('lr_mc_', 64, '64 个真盘 · 单步练') + '</div></div>' +
    '<div class="card tap td-entry" id="tdChain"><b>🔗 L3 三步连断</b><div class="muted">' + tdSum('lr_ch_', 24, '24 个真课 · 3步串线') + '</div></div>' +
    '</div>' +
    '<div class="st-top-grid">' +
    '<div class="card tap st-top-card" id="wrongEntry"><div class="row spread"><div class="st-tc-txt"><b>📕 错题本</b><div class="muted">' + wSub + '</div></div><span class="har">›</span></div></div>' +
    '<div class="card tap st-top-card st-top-sub" id="stReportEntry"><div class="row spread"><div class="st-tc-txt"><b>📊 报告</b><div class="muted">薄弱分析</div></div><span class="har">›</span></div></div>' +
    '</div>' +
    '<div class="st-quick-row">' +
    '<button type="button" class="btn st-qbtn" id="stGoPrac">🎯 规则过关（16类）</button>' +
    '<button type="button" class="btn st-qbtn" id="stGoLab">🧭 实时起盘台</button>' +
    '</div>' +
    '<div class="st-tabs" role="tablist">' +
    '<button type="button" data-sttab="main" class="' + (curTab === 'main' ? 'on' : '') + '"><b>通解课程</b><small>' + mainChs.length + '课 · ' + mainQ + '题</small></button>' +
    '<button type="button" data-sttab="basic" class="' + (curTab === 'basic' ? 'on' : '') + '"><b>初中级课程</b><small>' + basicChs.length + '课 · ' + basicQ + '题</small></button>' +
    '</div>' +
    '<div class="st-note">每组智能轮换 20 题（未做→错题→最久未练），答错回炉，中途退出自动记住进度。</div>';

  var part = '';
  chs.forEach(function (c) {
    if (c.part !== part) { part = c.part; h += '<h3 class="st-lvh">' + esc(part) + '</h3>'; }
    var all = stAllQs(c), doneCnt = 0, okCnt = 0;
    all.forEach(function (q) { var v = seen[stWkey(c.id, q)]; if (v) { doneCnt++; if (v[1]) okCnt++; } });
    var best = res[c.id], acc = doneCnt ? Math.round(okCnt / doneCnt * 100) : null;
    var sess = stSessGet(stSessKey(c.id)), sDone = stSessDoneCnt(sess);
    var inProg = sess && sess.queue && sess.i < sess.queue.length && sDone > 0;
    h += '<div class="card tap st-ch-card" data-st="' + esc(c.id) + '"><div class="st-ch-row"><div class="st-ch-info"><b class="st-ch-ttl">' + esc(c.title) + '</b>' +
      '<div class="st-ch-meta">已练 ' + doneCnt + '/' + all.length + ' 题' + (acc != null ? ' · 正确率 ' + acc + '%' : '') + (inProg ? ' · 续练 ' + sDone + '/' + sess.baseTotal : '') + '</div></div>' +
      '<div class="st-ch-act"><button type="button" class="st-sec-btn" data-stsec="' + esc(c.id) + '">小节</button>' +
      (inProg ? '<span class="st-pill">' + sDone + '/' + sess.baseTotal + '</span>' : (best != null ? '<span class="st-pill' + (best >= 10 ? '' : ' g') + '">最好 ' + best + '</span>' : '<span class="har">›</span>')) +
      '</div></div>' + (doneCnt ? '<div class="bar"><i style="width:' + Math.round(doneCnt / all.length * 100) + '%"></i></div>' : '') + '</div>';
  });
  box.innerHTML = h;
  $$('[data-sttab]', box).forEach(function (b) {
    b.onclick = function () { save(K.sttab, b.dataset.sttab); stList(box, S); };
  });
  $$('[data-st]', box).forEach(function (el) { el.onclick = function () { show('st', el.dataset.st); }; });
  $$('[data-stsec]', box).forEach(function (b) {
    b.onclick = function (e) { e.stopPropagation(); show('st', { id: b.dataset.stsec, panel: true }); };
  });
  $('#wrongEntry', box).onclick = function () { show('st', 'wrong'); };
  var tc = $('#tdContrast', box); if (tc) tc.onclick = function () { show('tridrill', { mode: 'contrast' }); };
  var tm = $('#tdMicro', box); if (tm) tm.onclick = function () { show('tridrill', { mode: 'micro' }); };
  var tch = $('#tdChain', box); if (tch) tch.onclick = function () { show('tridrill', { mode: 'chain' }); };
  $('#stReportEntry', box).onclick = function () { show('streport', null); };
  var gp = $('#stGoPrac', box); if (gp) gp.onclick = function () { show('practice', null); };
  var gl = $('#stGoLab', box); if (gl) gl.onclick = function () { show('lab', null); };
  if (pendingRestoreScroll && pendingRestoreScroll.key === 'st:list') {
    var restoreY = pendingRestoreScroll.y;
    pendingRestoreScroll = null;
    applyScroll(restoreY);
  }
}
function stSecPanel(box, S, chId) {
  var ch = (S.chapters || []).filter(function (c) { return c.id === chId; })[0]; if (!ch) return;
  var all = stAllQs(ch), seen = stSeenMap(), secs = [], map = {};
  all.forEach(function (q) {
    var k = q.sec || '其他';
    if (!map[k]) { map[k] = { sec: k, n: 0, d: 0 }; secs.push(map[k]); }
    map[k].n++; if (seen[stWkey(chId, q)]) map[k].d++;
  });
  var totalDone = all.filter(function (q) { return !!seen[stWkey(chId, q)]; }).length;
  var rotSess = stSessGet(stSessKey(chId)), rotDone = stSessDoneCnt(rotSess);
  var rotIn = rotSess && rotSess.queue && rotSess.i < rotSess.queue.length && rotDone > 0;
  var allSess = stSessGet(stSessKey(chId, { all: true })), allDone = stSessDoneCnt(allSess);
  var allIn = allSess && allSess.queue && allSess.i < allSess.queue.length && allDone > 0;
  box.innerHTML = '<div class="muted" style="margin:0 2px 8px">' + esc(ch.courseName + ' · ' + ch.title) + ' · 共 ' + all.length + ' 题（已练 ' + totalDone + ' 题）</div>' +
    '<div class="row" style="gap:8px;margin-bottom:10px">' +
    '<button class="btn pri" id="secRot" style="flex:1">' + (rotIn ? '继续上次（' + rotDone + '/' + rotSess.baseTotal + ' 题）' : '智能轮换 20 题') + '</button>' +
    '<button class="btn" id="secAll" style="flex:1">' + (allIn ? '继续全刷（' + allDone + '/' + allSess.baseTotal + ' 题）' : '整章全刷（' + all.length + ' 题）') + '</button>' +
    '</div>' +
    secs.map(function (g, idx) {
      var ss = stSessGet(stSessKey(chId, { sec: g.sec, all: true })), sd = stSessDoneCnt(ss);
      var sIn = ss && ss.queue && ss.i < ss.queue.length && sd > 0;
      return '<div class="card tap" data-si="' + idx + '" style="margin:10px 0"><div class="row spread"><b>' + esc(g.sec) + '</b>' +
        (sIn ? '<span class="st-pill">进行中 ' + sd + '/' + ss.baseTotal + '</span>' : '<span class="muted">' + g.d + '/' + g.n + ' 题 ›</span>') + '</div></div>';
    }).join('') +
    '<div class="row" style="gap:8px;margin-top:10px"><button class="btn" id="secBack" style="flex:1">返回章节列表</button><button class="btn" id="secRead" style="flex:0 0 auto">读课文</button></div>';
  $('#secRot', box).onclick = function () { show('st', { id: chId }); };
  $('#secAll', box).onclick = function () { show('st', { id: chId, all: true }); };
  $('#secBack', box).onclick = function () { backToStList(box, S); };
  $('#secRead', box).onclick = function () { stOpenLesson(ch); };
  $$('[data-si]', box).forEach(function (el) {
    el.onclick = function () { show('st', { id: chId, sec: secs[+el.dataset.si].sec, all: true }); };
  });
  window.scrollTo(0, 0);
}
function stWrongPanel(box, S) {
  var list = stWrongList(S);
  if (!list.length) {
    save(K.wrongsess, {});
    box.innerHTML = '<div class="card" style="text-align:center"><div style="font-size:28px">✓</div><div style="margin:8px 0;font-weight:600">错题本是空的</div><div class="muted">在章节练习或章末题里答错的题会自动记到这里，移不移出由你决定</div><button class="btn" id="wBack" style="margin-top:12px;width:100%">回到章节练习</button></div>';
    $('#wBack', box).onclick = function () { backToStList(box, S); };
    return;
  }
  var groups = stWrongGroups(list);
  var unrevTotal = list.filter(function (x) { return x.rev === 0; }).length;
  var active = wrongActiveSessions();
  var resumeCard = '';
  if (active.length) {
    var top = active[0], topDone = (top.done || []).length;
    resumeCard = '<div class="card tap" id="wResumeTop" style="border-color:var(--blue)"><div class="row spread"><div style="flex:1"><b style="font-size:15px">▶ 继续上次错题练习 · 第 ' + (top.g || 1) + ' 组</b>' +
      '<div class="muted" style="margin-top:3px">已练 ' + topDone + ' / ' + top.baseTotal + ' 题（已记住进度与已练内容）</div></div><span class="st-pill">继续</span></div>' +
      '<div class="bar"><i style="width:' + Math.round(topDone / (top.baseTotal || 1) * 100) + '%"></i></div></div>';
  }
  var h = '<div class="muted" style="margin:0 2px 10px;font-size:13px">共 ' + list.length + ' 道错题（未复习 ' + unrevTotal + ' 道）· 分 ' + groups.length + ' 组（每组 ' + ST_GROUP_SIZE + ' 题），优先安排错次多与未复习的题；未练满退出自动记住进度。</div>' +
    resumeCard +
    groups.map(function (grp) {
      var unrev = grp.items.filter(function (x) { return x.rev === 0; }).length;
      var maxC = grp.items.reduce(function (mx, x) { return Math.max(mx, x.c || 1); }, 1);
      var sess = wrongSessGet(wrongSessKey(grp.g));
      var sDone = sess && sess.done ? sess.done.length : 0;
      var inProg = sess && sess.queue && sess.i < sess.queue.length && sDone > 0;
      return '<div class="card tap" data-wg="' + grp.g + '" style="margin:10px 0"><div class="row spread"><div style="flex:1"><b style="font-size:15px">第 ' + grp.g + ' 组</b>' +
        '<div class="muted" style="margin-top:3px;font-size:13px">' + (inProg ? '进行中 ' + sDone + '/' + sess.baseTotal + ' 题 · ' : '') + grp.items.length + ' 题 · 未复习 ' + unrev + ' 题 · 最高错 ' + maxC + ' 次</div></div>' +
        (inProg ? '<span class="st-pill">继续 ' + sDone + '/' + sess.baseTotal + '</span>' : '<span style="color:var(--ink3)">›</span>') +
        '</div>' + (inProg ? '<div class="bar"><i style="width:' + Math.round(sDone / (sess.baseTotal || 1) * 100) + '%"></i></div>' : '') + '</div>';
    }).join('') +
    '<button class="btn" id="wBack" style="width:100%;margin-top:8px">返回章节练习</button>';
  box.innerHTML = h;
  if (active.length && $('#wResumeTop', box)) {
    $('#wResumeTop', box).onclick = function () { show('st', { wrong: true, g: active[0].g || 1 }); };
  }
  $$('[data-wg]', box).forEach(function (el) {
    el.onclick = function () { show('st', { wrong: true, g: +el.dataset.wg }); };
  });
  $('#wBack', box).onclick = function () { backToStList(box, S); };
  window.scrollTo(0, 0);
}
function stWrongRun(box, S, opt) {
  var allList = stWrongList(S);
  var g = (opt && opt.g) ? +opt.g : 1;
  var sk = wrongSessKey(g);
  var saved = !(opt && opt.fresh) ? wrongSessGet(sk) : null;
  var qIndex = stBuildQIndex(S);
  var wm = stWrongMap();
  var list = [], i = 0, fixed = 0, gone = 0, done = [], baseTotal = 0, resumed = false;

  if (saved && saved.queue && saved.queue.length && saved.i < saved.queue.length && (saved.done || []).length > 0) {
    var restored = [], newI = 0;
    saved.queue.forEach(function (k, idx) {
      var found = qIndex[k];
      if (!found) return;
      var o = wm[k];
      var ok = o ? (o.ok || 0) : 0;
      var rev = o ? (o.rev != null ? o.rev : ok) : 0;
      if (idx < saved.i) newI++;
      restored.push({ ch: found.ch, q: found.q, k: k, t: o ? (o.t || 0) : 0, c: o ? (o.c || 1) : 1, ok: ok, rev: rev, rt: o ? (o.rt || 0) : 0 });
    });
    if (restored.length && newI < restored.length) {
      list = restored; i = newI; fixed = saved.fixed || 0; gone = saved.gone || 0;
      done = (saved.done || []).slice(); baseTotal = saved.baseTotal || restored.length; resumed = true;
    } else wrongSessSave(sk, null);
  }
  if (!list.length) {
    if (!allList.length) { wrongSessSave(sk, null); stWrongPanel(box, S); return; }
    var groups = stWrongGroups(allList);
    if (g > groups.length) g = groups.length;
    sk = wrongSessKey(g);
    list = groups[g - 1].items.slice();
    baseTotal = list.length;
  }

  var showHist = false;
  function persist(nextI) {
    if (nextI >= list.length) { wrongSessSave(sk, null); return; }
    if (!done.length) return;
    wrongSessSave(sk, {
      v: 1, g: g, updatedAt: Date.now(), baseTotal: baseTotal, i: nextI, fixed: fixed, gone: gone,
      queue: list.map(function (x) { return x.k || stWkey(x.ch.id, x.q); }), done: done
    });
  }
  if (resumed) stToast('已恢复上次错题进度：已练 ' + done.length + '/' + baseTotal + ' 题');

  function draw() {
    if (i >= list.length) {
      wrongSessSave(sk, null);
      var left = stWrongList(S).length;
      box.innerHTML = '<div class="card" style="text-align:center"><div class="muted">错题本 · 第 ' + g + ' 组完成</div><div style="font-size:32px;font-weight:700;margin:10px 0">答对 ' + fixed + ' / ' + baseTotal + '</div><div class="muted">本组移出 ' + gone + ' 道 · 错题本还剩 ' + left + ' 道</div>' +
        '<div class="row" style="gap:10px;margin-top:12px"><button class="btn pri" id="wAgain" style="flex:1">' + (left ? '下一组（优先20题）' : '返回') + '</button><button class="btn" id="wGroups" style="flex:1">错题分组</button></div>' +
        '<button class="btn" id="wBack" style="width:100%;margin-top:8px">回章节练习</button></div>' +
        (done.length ? '<div id="stHistWrap">' + stHistHtml(done) + '</div>' : '');
      $('#wAgain', box).onclick = function () { if (left) stWrongRun(box, S, { wrong: true, g: 1, fresh: true }); else backToStList(box, S); };
      $('#wGroups', box).onclick = function () { show('st', 'wrong'); };
      $('#wBack', box).onclick = function () { backToStList(box, S); };
      return;
    }
    var it = list[i], q = stShuffleOpts(it.q), answered = false;
    var revTxt = it.rev ? ('已复习 ' + it.rev + ' 次' + (it.ok ? ' · 答对 ' + it.ok + ' 次' : '')) : '未复习';
    var topActions = '<div class="row spread" style="margin:0 2px 8px;gap:8px">' +
      '<div class="muted" style="font-size:13px">错题本 · 第 ' + g + ' 组 · 第 ' + (i + 1) + ' / ' + baseTotal + ' 题 · 错过 ' + it.c + ' 次 · ' + revTxt + '</div>' +
      '<div class="row" style="gap:6px;flex:0 0 auto">' +
      (done.length ? '<button class="btn" id="stHistBtn" style="font-size:12px;padding:4px 8px">' + (showHist ? '收起已练' : '已练(' + done.length + ')') + '</button>' : '') +
      '<button class="btn" id="wPause" style="font-size:12px;padding:4px 8px">暂存退出</button>' +
      '</div></div>';
    box.innerHTML = topActions +
      '<div id="stHistBox">' + (showHist ? stHistHtml(done) : '') + '</div>' +
      '<div class="muted" style="margin:0 2px 6px;font-size:12.5px">' + esc(it.ch.courseName + ' · ' + it.ch.title) + '</div>' +
      '<div class="card"><b style="font-size:15.5px;line-height:1.7">' + esc(q.q) + '</b></div>' +
      q.opts.map(function (o, k) { return '<button class="btn stopt" data-k="' + k + '">' + esc(o) + '</button>'; }).join('') +
      '<div id="stNext"></div>' +
      '<div class="row" id="wPre" style="gap:10px;margin-top:6px"><button class="btn" id="wSkip" style="flex:1">先跳过</button><button class="btn" id="wDrop" style="flex:1">已掌握，移出</button></div>' +
      (done.length ? '<div style="text-align:right;margin-top:8px"><button class="btn" id="wReset" style="font-size:12px;padding:4px 9px">重抽本组</button></div>' : '');
    if ($('#stHistBtn', box)) {
      $('#stHistBtn', box).onclick = function () {
        showHist = !showHist;
        $('#stHistBtn', box).textContent = showHist ? '收起已练' : '已练(' + done.length + ')';
        $('#stHistBox', box).innerHTML = showHist ? stHistHtml(done) : '';
      };
    }
    $('#wPause', box).onclick = function () {
      persist(answered ? i + 1 : i);
      show('st', 'wrong');
      if (done.length) stToast('已暂存进度：' + done.length + '/' + baseTotal + ' 题');
    };
    if ($('#wReset', box)) {
      $('#wReset', box).onclick = function () {
        if (!window.confirm('放弃当前第 ' + g + ' 组已练的 ' + done.length + ' 题进度，重新按优先顺序抽一组？')) return;
        wrongSessSave(sk, null);
        stWrongRun(box, S, { wrong: true, g: g, fresh: true });
      };
    }
    $('#wSkip', box).onclick = function () {
      done.push({ k: it.k || stWkey(it.ch.id, it.q), ch: it.ch.title, q: it.q.q, ans: it.q.opts[it.q.ans], skipped: true, at: Date.now() });
      persist(i + 1); i++; draw();
    };
    $('#wDrop', box).onclick = function () {
      stWrongRemove(it.ch.id, it.q); gone++;
      done.push({ k: it.k || stWkey(it.ch.id, it.q), ch: it.ch.title, q: it.q.q, ans: it.q.opts[it.q.ans], dropped: true, at: Date.now() });
      persist(i + 1); i++; draw();
    };
    $$('.stopt', box).forEach(function (b) {
      b.onclick = function () {
        if (answered) return; answered = true;
        var pre = $('#wPre', box); if (pre) pre.style.display = 'none';
        var k = +b.dataset.k, good = k === q.ans;
        if (good) fixed++;
        stWrongMark(it.ch.id, it.q, good, true);
        stSeenMark(it.ch.id, it.q, good);
        done.push({ k: it.k || stWkey(it.ch.id, it.q), ch: it.ch.title, q: it.q.q, chosen: q.opts[k], ans: q.opts[q.ans], good: good, dropped: false, at: Date.now() });
        persist(i + 1);
        $$('.stopt', box).forEach(function (x) { x.disabled = true; if (+x.dataset.k === q.ans) x.classList.add('stok'); });
        if (!good) b.classList.add('stno');
        $('#stNext', box).innerHTML = '<div class="card" style="margin:6px 0"><div style="font-weight:600;color:' + (good ? 'var(--st-ok)' : 'var(--st-no)') + '">' + (good ? '✓ 答对了' : '✗ 答错了') + '</div><div style="margin-top:6px;line-height:1.75;font-size:14px">' + esc(q.exp || '') + (q.sec ? '<span class="muted">〔' + esc(q.sec) + '〕</span>' : '') + '</div></div>' +
          '<div class="row" style="gap:8px"><button class="btn' + (good ? '' : ' pri') + '" id="stGo" style="flex:1">留在错题本' + (i + 1 >= list.length ? '（看结果）' : ' ›') + '</button><button class="btn' + (good ? ' pri' : '') + '" id="stDrop" style="flex:1">移出错题本</button><button class="btn" id="stRead" style="flex:0 0 auto">回课文</button></div>';
        $('#stGo', box).onclick = function () { i++; draw(); };
        $('#stDrop', box).onclick = function () {
          stWrongRemove(it.ch.id, it.q); gone++;
          if (done.length) done[done.length - 1].dropped = true;
          persist(i + 1); i++; draw();
        };
        $('#stRead', box).onclick = function () { stOpenLesson(it.ch); };
      };
    });
    window.scrollTo(0, 0);
  }
  draw();
}
function stRun(box, S, chId, inline, opt) {
  var ch = (S.chapters || []).filter(function (c) { return c.id === chId; })[0];
  if (!ch) { if (!inline) stList(box, S); return; }
  var queue = [], baseTotal = 0;
  var i = 0, ok = 0, redoTotal = 0, redoOk = 0, done = [], best0 = stRes()[chId];
  var sk = inline ? null : stSessKey(chId, opt);
  var resumed = false;

  if (inline) {
    queue = (ch.qs || []).slice();
    baseTotal = queue.length;
  } else {
    var all = stAllQs(ch);
    var pool = opt && opt.sec ? all.filter(function (q) { return (q.sec || '其他') === opt.sec; }) : all;
    var saved = !(opt && opt.fresh) ? stSessGet(sk) : null;
    if (saved && saved.queue && saved.queue.length && saved.i < saved.queue.length && (saved.done || []).length > 0) {
      var byKey = {};
      all.forEach(function (q) { byKey[stWkey(chId, q)] = q; });
      var restored = [], newI = 0;
      saved.queue.forEach(function (entry, idx) {
        var raw = byKey[entry.k];
        if (!raw) return;
        if (idx < saved.i) newI++;
        restored.push(entry.redo ? { q: raw.q, opts: raw.opts, ans: raw.ans, exp: raw.exp, sec: raw.sec, t: raw.t, _redo: true } : raw);
      });
      if (restored.length && newI < restored.length) {
        queue = restored;
        baseTotal = saved.baseTotal || restored.filter(function (x) { return !x._redo; }).length;
        i = newI; ok = saved.ok || 0; redoTotal = saved.redoTotal || 0; redoOk = saved.redoOk || 0;
        done = (saved.done || []).slice(); resumed = true;
      } else stSessSave(sk, null);
    }
    if (!queue.length) {
      queue = (opt && opt.all) ? stOrder(pool, chId) : stOrder(pool, chId).slice(0, Math.min(ST_GROUP_SIZE, pool.length));
      baseTotal = queue.length;
    }
  }

  var showHist = false;
  function persist(nextI) {
    if (inline || !sk) return;
    if (nextI >= queue.length) {
      if (!(opt && opt.sec)) {
        var res = stRes(); if (res[chId] == null || ok > res[chId]) { res[chId] = ok; save(K.st, res); }
      }
      stSessSave(sk, null);
      return;
    }
    if (!done.length) return;
    stSessSave(sk, {
      v: 1, id: chId, updatedAt: Date.now(), baseTotal: baseTotal, i: nextI, ok: ok, redoTotal: redoTotal, redoOk: redoOk,
      queue: queue.map(function (x) { return { k: stWkey(chId, x), redo: !!x._redo }; }), done: done
    });
  }
  if (resumed) {
    var doneBase0 = Math.min(baseTotal, done.filter(function (d) { return !d.redo; }).length);
    stToast('已恢复上次进度：已练 ' + doneBase0 + '/' + baseTotal + ' 题');
  }

  var head = inline ? '<div class="row spread" style="margin:0 2px 8px"><b style="font-size:15.5px">📝 本章练习</b><span class="muted" style="font-size:13px">' + baseTotal + ' 题' + (best0 != null ? ' · 最好 ' + best0 + '/' + baseTotal : '') + '</span></div>' : '';
  function draw() {
    if (i >= queue.length) {
      if (!inline && sk) stSessSave(sk, null);
      if (inline || !(opt && opt.sec)) {
        var res = stRes(); if (res[chId] == null || ok > res[chId]) { res[chId] = ok; save(K.st, res); }
      }
      var redoMsg = (!inline && redoTotal) ? '<div class="muted" style="margin-bottom:10px">🔁 本组错题回炉 ' + redoTotal + ' 题，第二次答对 ' + redoOk + ' 题</div>' : '';
      var moreLink = inline && (ch.fine && ch.fine.length) ? '<button class="btn" id="stMore" style="flex:1">刷本章全部 ' + stAllQs(ch).length + ' 道细节题</button>' : '';
      box.innerHTML = head + '<div class="card" style="text-align:center"><div class="muted">' + esc(ch.title) + (opt && opt.sec ? ' · ' + esc(opt.sec) : '') + ' · 练习完成</div><div style="font-size:32px;font-weight:700;margin:10px 0">' + ok + ' / ' + baseTotal + '</div>' + redoMsg +
        '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" id="stAgain" style="flex:1">' + (inline ? '再做一遍' : '再来一组') + '</button>' +
        (inline ? moreLink : '<button class="btn" id="stBack" style="flex:1">回章节列表</button><button class="btn" id="stCh" style="flex:0 0 auto">读课文</button>') + '</div></div>' +
        (!inline && done.length ? '<div id="stHistWrap">' + stHistHtml(done) + '</div>' : '');
      $('#stAgain', box).onclick = function () { stRun(box, S, chId, inline, opt ? Object.assign({}, opt, { fresh: true }) : { fresh: true }); };
      if (inline && $('#stMore', box)) {
        $('#stMore', box).onclick = function () { show('st', { id: chId, panel: true }); };
      }
      if (!inline) {
        $('#stBack', box).onclick = function () { backToStList(box, S); };
        $('#stCh', box).onclick = function () { stOpenLesson(ch); };
      }
      return;
    }
    var rawQ = queue[i], q = stShuffleOpts(rawQ), answered = false;
    var tag = rawQ._redo ? '<span class="st-pill" style="margin-right:6px">🔁 刚才错过 · 再练一次</span>' : '';
    var doneBase = Math.min(baseTotal, done.filter(function (d) { return !d.redo; }).length);
    var statusBar = inline
      ? '<div class="muted" style="margin:0 2px 8px;font-size:13px">' + tag + '第 ' + Math.min(i + 1, baseTotal) + ' / ' + baseTotal + ' 题' + (rawQ._redo ? '（回炉）' : '') + '</div>'
      : '<div class="row spread" style="margin:0 2px 8px;gap:8px"><div class="muted" style="font-size:13px">' + tag + esc(ch.title) + ' · 第 ' + Math.min(i + 1, baseTotal) + ' / ' + baseTotal + ' 题' + (rawQ._redo ? '（回炉）' : '') + '</div>' +
        '<div class="row" style="gap:6px;flex:0 0 auto">' +
        (done.length ? '<button class="btn" id="stHistBtn" style="font-size:12px;padding:4px 8px">' + (showHist ? '收起已练' : '已练(' + done.length + ')') + '</button>' : '') +
        '<button class="btn" id="stPause" style="font-size:12px;padding:4px 8px">暂存退出</button></div></div>';
    box.innerHTML = head + statusBar +
      (!inline ? '<div id="stHistBox">' + (showHist ? stHistHtml(done) : '') + '</div>' : '') +
      '<div class="card"><b style="font-size:15.5px;line-height:1.7">' + esc(q.q) + '</b></div>' +
      q.opts.map(function (o, k) { return '<button class="btn stopt" data-k="' + k + '">' + esc(o) + '</button>'; }).join('') +
      '<div id="stNext"></div>' +
      (!inline && done.length ? '<div style="text-align:right;margin-top:8px"><button class="btn" id="stReset" style="font-size:12px;padding:4px 9px">重抽本组</button></div>' : '');
    if (!inline && $('#stHistBtn', box)) {
      $('#stHistBtn', box).onclick = function () {
        showHist = !showHist;
        $('#stHistBtn', box).textContent = showHist ? '收起已练' : '已练(' + done.length + ')';
        $('#stHistBox', box).innerHTML = showHist ? stHistHtml(done) : '';
      };
    }
    if (!inline && $('#stPause', box)) {
      $('#stPause', box).onclick = function () {
        persist(answered ? i + 1 : i);
        backToStList(box, S);
        if (done.length) stToast('已暂存进度：' + Math.min(baseTotal, done.filter(function (d) { return !d.redo; }).length) + '/' + baseTotal + ' 题');
      };
    }
    if (!inline && $('#stReset', box)) {
      $('#stReset', box).onclick = function () {
        if (!window.confirm('放弃本组已练的 ' + doneBase + ' 题进度，重新抽取一组？')) return;
        stSessSave(sk, null);
        stRun(box, S, chId, false, opt ? Object.assign({}, opt, { fresh: true }) : { fresh: true });
      };
    }
    $$('.stopt', box).forEach(function (b) {
      b.onclick = function () {
        if (answered) return; answered = true;
        var k = +b.dataset.k, good = k === q.ans;
        if (!rawQ._redo) {
          if (good) ok++;
          else if (!inline) { redoTotal++; queue.push({ q: rawQ.q, opts: rawQ.opts, ans: rawQ.ans, exp: rawQ.exp, sec: rawQ.sec, t: rawQ.t, _redo: true }); }
        } else if (good) redoOk++;
        stWrongMark(chId, rawQ, good, false);
        stSeenMark(chId, rawQ, good);
        if (!inline) {
          done.push({ k: stWkey(chId, rawQ), q: rawQ.q, chosen: q.opts[k], ans: q.opts[q.ans], good: good, redo: !!rawQ._redo, at: Date.now() });
          persist(i + 1);
        }
        $$('.stopt', box).forEach(function (x) { x.disabled = true; if (+x.dataset.k === q.ans) x.classList.add('stok'); });
        if (!good) b.classList.add('stno');
        $('#stNext', box).innerHTML = '<div class="card" style="margin:6px 0"><div style="font-weight:600;color:' + (good ? 'var(--st-ok)' : 'var(--st-no)') + '">' + (good ? '✓ 答对了' : '✗ 答错了，绿色是正确答案') + '</div><div style="margin-top:6px;line-height:1.75;font-size:14px">' + esc(q.exp || '') + (q.sec ? '<span class="muted">〔' + esc(q.sec) + '〕</span>' : '') + '</div></div><button class="btn pri" id="stGo" style="width:100%;margin-top:6px">' + (i + 1 >= queue.length ? '看成绩' : '下一题 ›') + '</button>';
        $('#stGo', box).onclick = function () { i++; draw(); };
      };
    });
    if (!inline) window.scrollTo(0, 0);
  }
  draw();
}
RENDER.streport = function () {
  var box = $('#stReportBody');
  box.innerHTML = '<div class="muted center" style="padding:24px 0">汇总中…</div>';
  needSt().then(function (S) {
    if (cur.scr !== 'streport') return;
    var readMain = load(K.read, {}), readBasic = load(K.basicread, {});
    var seen = stSeenMap(), wrong = stWrongList(S);
    var totalQs = 0, doneQs = 0, okQs = 0, weakChs = [];
    (S.chapters || []).forEach(function (c) {
      var all = stAllQs(c), cd = 0, co = 0;
      all.forEach(function (q) { var v = seen[stWkey(c.id, q)]; if (v) { cd++; if (v[1]) co++; } });
      totalQs += all.length; doneQs += cd; okQs += co;
      if (cd > 0) weakChs.push({ id: c.id, title: c.title, courseName: c.courseName, cd: cd, total: all.length, acc: Math.round(co / cd * 100) });
    });
    var accAll = doneQs ? Math.round(okQs / doneQs * 100) : 0;
    weakChs.sort(function (a, b) { return a.acc - b.acc || b.cd - a.cd; });
    var groups = [
      { key: 'main', name: '大六壬通解课程', list: M.list || [], read: readMain },
      { key: 'basic', name: '大六壬初中级课程', list: M.basicList || [], read: readBasic }
    ];
    var grpHtml = groups.map(function (g) {
      var chDone = g.list.filter(function (x) { return (g.read[x.id] || 0) >= 90; }).length;
      var chs = (S.chapters || []).filter(function (c) { return c.course === g.key; });
      var qt = 0, qd = 0, qo = 0;
      chs.forEach(function (c) {
        stAllQs(c).forEach(function (q) { qt++; var v = seen[stWkey(c.id, q)]; if (v) { qd++; if (v[1]) qo++; } });
      });
      var acc = qd ? Math.round(qo / qd * 100) + '%' : '—';
      return '<div class="card"><div class="row spread"><b>' + esc(g.name) + '</b><span class="muted" style="font-size:13px">已读 ' + chDone + '/' + g.list.length + ' 课 · 题目 ' + qd + '/' + qt + '（正确率 ' + acc + '）</span></div>' +
        '<div class="bar"><i style="width:' + (qt ? Math.round(qd / qt * 100) : 0) + '%"></i></div></div>';
    }).join('');
    var weakHtml = weakChs.length ? weakChs.slice(0, 10).map(function (w) {
      return '<div class="card tap" data-rpch="' + esc(w.id) + '" style="margin:10px 0"><div class="row spread"><div style="flex:1"><b>' + esc(w.title) + '</b><div class="muted" style="margin-top:2px;font-size:13px">' + esc(w.courseName) + ' · 已练 ' + w.cd + '/' + w.total + ' 题</div></div><span class="st-pill' + (w.acc >= 80 ? ' ok' : '') + '">' + w.acc + '%</span></div></div>';
    }).join('') : '<div class="card muted">还没有章节练习记录，去「章节练习」做一组题就会生成薄弱分析。</div>';
    box.innerHTML = '<div class="card"><b style="font-size:16px">📊 六壬神课章节练习报告</b>' +
      '<div class="row wrap" style="gap:8px;margin-top:10px">' +
      '<span class="st-pill g">章节题 ' + doneQs + '/' + totalQs + '</span>' +
      '<span class="st-pill g">近期正确率 ' + (doneQs ? accAll + '%' : '—') + '</span>' +
      '<span class="st-pill g">待巩固错题 ' + wrong.length + ' 道</span>' +
      '</div></div>' +
      '<h3 class="st-lvh">双课程练习进度</h3>' + grpHtml +
      '<h3 class="st-lvh">薄弱章节排行（按近期正确率从低到高）</h3>' + weakHtml +
      '<div class="row" style="gap:8px;margin-top:12px"><button class="btn pri" id="rpWrong" style="flex:1">打开错题本（' + wrong.length + '）</button><button class="btn" id="rpBack" style="flex:1">回章节练习</button></div>';
    $$('[data-rpch]', box).forEach(function (el) { el.onclick = function () { show('st', el.dataset.rpch); }; });
    $('#rpWrong', box).onclick = function () { show('st', 'wrong'); };
    $('#rpBack', box).onclick = function () { show('st', null); };
  }).catch(function () {
    box.innerHTML = '<div class="muted center" style="padding:24px 0">报告加载失败，请稍后重试。</div>';
  });
};
