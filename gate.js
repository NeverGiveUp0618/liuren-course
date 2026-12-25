/* 六壬神课 · 每次进站必背基础测验（gate.js）
   支持三种必背题型：
   - order ：顺次点选（如十二天将顺序、九宗门、占断八门、十二长生）
   - multi ：多选齐选（如八煞、九宝、四正不寄干、昼贵占时、贵人顺排六宫）
   - single：快问快答单选（如贵人口诀算法、阴干寄宫、中气换将、贼克优先级）
   每次进站按「未测→最久未测」智能轮换抽 1 题，答对即进入；支持换一题与本次跳过，绝不卡死。 */
(function (root) {
  'use strict';

  var QUESTIONS = [
    {
      id: 'lr_tj_order',
      type: 'order',
      kicker: '每次进站 · 必背基础',
      title: '十二天将顺序',
      tip: '请按固定次序依次点选十二天将（顺逆排盘都按此顺序展开）。',
      items: ['贵人', '螣蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'],
      hint: '口诀：贵蛇朱合勾青，空白常玄阴后。',
      cols: 3
    },
    {
      id: 'lr_9zong_order',
      type: 'order',
      kicker: '每次进站 · 必背基础',
      title: '九宗门取传先后顺序',
      tip: '起三传时，请按九宗门先后判定顺序依次点选。',
      items: ['贼克', '比用', '涉害', '遥克', '昴星', '别责', '八专', '伏吟', '返吟'],
      hint: '顺序：贼克→比用→涉害→遥克→昴星→别责→八专→伏吟→返吟。',
      cols: 3
    },
    {
      id: 'lr_8men_order',
      type: 'order',
      kicker: '每次进站 · 必背基础',
      title: '占断八门顺序',
      tip: '请按占断八门的先后次序依次点选。',
      items: ['先锋门', '直事门', '外事门', '内事门', '发端门', '移易门', '归计门', '变体门'],
      hint: '顺序：先锋→直事→外事→内事→发端→移易→归计→变体。',
      cols: 2
    },
    {
      id: 'lr_pan_steps',
      type: 'order',
      kicker: '每次进站 · 必背基础',
      title: '起一张完整课盘的步骤',
      tip: '请按起课先后顺序依次点选这 6 步。',
      items: ['月将加时排天地盘', '定贵人排十二天将', '寄宫起四课', '九宗门取三传', '标旬空遁干六亲', '配本命与行年'],
      hint: '先天地盘→天将→四课→三传，再补旬空遁干六亲与年命。',
      cols: 2
    },
    {
      id: 'lr_cs_first6',
      type: 'order',
      kicker: '每次进站 · 必背基础',
      title: '十二长生顺序（前六步）',
      tip: '请按顺序依次点选十二长生前六步。',
      items: ['长生', '沐浴', '冠带', '临官', '帝旺', '衰'],
      hint: '前六步：长生→沐浴→冠带→临官→帝旺→衰。',
      cols: 3
    },
    {
      id: 'lr_cs_last6',
      type: 'order',
      kicker: '每次进站 · 必背基础',
      title: '十二长生顺序（后六步）',
      tip: '接在「衰」之后，请按顺序依次点选十二长生后六步。',
      items: ['病', '死', '墓', '绝', '胎', '养'],
      hint: '后六步：病→死→墓→绝→胎→养。',
      cols: 3
    },
    {
      id: 'lr_8sha_multi',
      type: 'multi',
      kicker: '每次进站 · 必背基础',
      title: '六壬「八煞」是哪八项？',
      tip: '请选出全部属于「八煞」的 8 项，选齐后点确认。',
      correct: ['刑', '冲', '破', '害', '墓', '鬼', '败', '空'],
      wrong: ['德', '合', '禄', '马'],
      hint: '八煞：刑、冲、破、害、墓、鬼、败、空。',
      cols: 3
    },
    {
      id: 'lr_9bao_multi',
      type: 'multi',
      kicker: '每次进站 · 必背基础',
      title: '六壬「九宝」是哪九项？',
      tip: '请选出全部属于「九宝」的 9 项，选齐后点确认。',
      correct: ['德', '合', '奇', '仪', '禄', '马', '丁', '生旺', '贵'],
      wrong: ['刑', '破', '空'],
      hint: '九宝：德、合、奇、仪、禄、马、丁、生旺、贵。',
      cols: 3
    },
    {
      id: 'lr_4zheng_multi',
      type: 'multi',
      kicker: '每次进站 · 必背基础',
      title: '十干寄宫：哪四宫不寄天干？',
      tip: '地盘四正宫不寄任何天干，请选出这 4 个地支。',
      correct: ['子', '午', '卯', '酉'],
      wrong: ['寅', '辰', '巳', '未', '申', '戌'],
      hint: '子、午、卯、酉为四正宫，不寄干；十干寄在其余八宫。',
      cols: 2
    },
    {
      id: 'lr_zhougui_multi',
      type: 'multi',
      kicker: '每次进站 · 必背基础',
      title: '哪六个占时用「昼贵」？',
      tip: '按六壬占时分昼夜口径，请选出全部用昼贵的 6 个时辰。',
      correct: ['卯时', '辰时', '巳时', '午时', '未时', '申时'],
      wrong: ['寅时', '酉时', '戌时', '亥时'],
      hint: '卯辰巳午未申六时用昼贵，酉戌亥子丑寅六时用夜贵。',
      cols: 2
    },
    {
      id: 'lr_shun_multi',
      type: 'multi',
      kicker: '每次进站 · 必背基础',
      title: '贵人临地盘哪六宫时「顺排」？',
      tip: '排十二天将时，贵人落在哪六个地盘宫位上要顺行排布？',
      correct: ['亥', '子', '丑', '寅', '卯', '辰'],
      wrong: ['巳', '午', '未', '申'],
      hint: '贵人临地盘亥子丑寅卯辰顺布，临巳午未申酉戌逆布。',
      cols: 2
    },
    {
      id: 'lr_gui_jwg',
      type: 'single',
      kicker: '每次进站 · 必背算法',
      title: '甲、戊、庚日贵人落点',
      tip: '甲、戊、庚日的昼贵与夜贵分别是哪两支？',
      ans: '昼丑、夜未',
      wrong: ['昼未、夜丑', '昼子、夜申', '昼巳、夜卯'],
      hint: '口诀：甲戊庚牛羊（昼丑夜未）。'
    },
    {
      id: 'lr_gui_yj',
      type: 'single',
      kicker: '每次进站 · 必背算法',
      title: '乙、己日贵人落点',
      tip: '乙、己日的昼贵与夜贵分别是哪两支？',
      ans: '昼子、夜申',
      wrong: ['昼申、夜子', '昼亥、夜酉', '昼丑、夜未'],
      hint: '口诀：乙己鼠猴乡（昼子夜申）。'
    },
    {
      id: 'lr_gui_bd',
      type: 'single',
      kicker: '每次进站 · 必背算法',
      title: '丙、丁日贵人落点',
      tip: '丙、丁日的昼贵与夜贵分别是哪两支？',
      ans: '昼亥、夜酉',
      wrong: ['昼酉、夜亥', '昼巳、夜卯', '昼午、夜寅'],
      hint: '口诀：丙丁猪鸡位（昼亥夜酉）。'
    },
    {
      id: 'lr_gui_rgx',
      type: 'single',
      kicker: '每次进站 · 必背算法',
      title: '壬、癸日与辛日贵人落点',
      tip: '壬、癸日与辛日的昼夜贵人分别是？',
      ans: '壬癸昼巳夜卯，辛日昼午夜寅',
      wrong: ['壬癸昼卯夜巳，辛日昼寅夜午', '壬癸昼亥夜酉，辛日昼子夜申', '壬癸昼巳夜酉，辛日昼午夜未'],
      hint: '口诀：壬癸蛇兔藏（昼巳夜卯），六辛逢马虎（昼午夜寅）。'
    },
    {
      id: 'lr_jigong_yin',
      type: 'single',
      kicker: '每次进站 · 必背算法',
      title: '四个阴干的寄宫',
      tip: '乙、丁、辛、癸四个阴干分别寄在地盘哪四宫？',
      ans: '乙辰、丁未、辛戌、癸丑',
      wrong: ['乙卯、丁午、辛酉、癸子', '乙寅、丁巳、辛申、癸亥', '乙未、丁戌、辛丑、癸辰'],
      hint: '十干寄宫避四正：甲寅乙辰、丙戊巳、丁己未、庚申辛戌、壬亥癸丑。'
    },
    {
      id: 'lr_yuejiang_rule',
      type: 'single',
      kicker: '每次进站 · 必背算法',
      title: '月将换将节点与正月将',
      tip: '月将按什么节气更换？「雨水后、春分前」用哪个月将？',
      ans: '过中气换将，雨水后用亥将（登明）',
      wrong: ['过节气换将，立春后用亥将（登明）', '过中气换将，雨水后用寅将（功曹）', '过节气换将，雨水后用戌将（河魁）'],
      hint: '月将过中气换将，与月建六合：正月雨水后亥将，顺月建逆推十二将。'
    },
    {
      id: 'lr_zeike_pri',
      type: 'single',
      kicker: '每次进站 · 必背算法',
      title: '贼克发用优先级与取神口径',
      tip: '四课中既有「上克下」又有「下贼上」时，按《通解》口径如何发用？',
      ans: '优先取下贼上，且发用一律取上神',
      wrong: ['优先取上克下，且发用一律取上神', '优先取下贼上，且发用一律取下神', '上下克平权，直接按比用法筛阳阴'],
      hint: '有下贼上先取下贼上（重审优先于元首），《通解》统一取上神发用。'
    }
  ];

  var HKEY = 'liuren_gate_hist';
  function loadHist() {
    try { return JSON.parse(localStorage.getItem(HKEY)) || {}; } catch (e) { return {}; }
  }
  function saveHist(m) {
    try { localStorage.setItem(HKEY, JSON.stringify(m)); } catch (e) {}
  }
  function shuf(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pickQuestion(excludeId) {
    var hist = loadHist();
    var pool = QUESTIONS.filter(function (q) { return q.id !== excludeId; });
    if (!pool.length) pool = QUESTIONS.slice();
    var unseen = pool.filter(function (q) { return !hist[q.id]; });
    if (unseen.length) return unseen[Math.floor(Math.random() * unseen.length)];
    pool.sort(function (a, b) { return (hist[a.id] || 0) - (hist[b.id] || 0); });
    var topN = pool.slice(0, Math.min(4, pool.length));
    return topN[Math.floor(Math.random() * topN.length)];
  }
  function markPassed(id) {
    var h = loadHist();
    h[id] = Date.now();
    saveHist(h);
  }

  function initGate() {
    if (root.__SKIP_GATE) return;
    var gate = document.getElementById('entryGate');
    if (!gate) return;
    var locked = false, curQ = null, done = false;

    function closeGate() {
      done = true;
      gate.classList.add('done');
      setTimeout(function () {
        gate.hidden = true;
        document.body.classList.remove('entry-locked');
      }, 280);
    }

    function render(q) {
      curQ = q;
      locked = false;
      done = false;
      gate.hidden = false;
      gate.classList.remove('done');
      document.body.classList.add('entry-locked');

      var typeLabel = q.type === 'order' ? '顺次点选' : (q.type === 'multi' ? '多选齐选' : '快问快答');
      var cols = q.cols || (q.type === 'single' ? 1 : 2);
      gate.innerHTML =
        '<div class="entry-gate-card">' +
          '<div class="entry-gate-kicker">' + q.kicker + ' · ' + typeLabel + '</div>' +
          '<h2 id="entryGateTitle">' + q.title + '</h2>' +
          '<p class="entry-gate-tip">' + q.tip + '</p>' +
          (q.type === 'order' ? '<div class="entry-gate-progress" id="entryGateProgress" aria-live="polite"></div>' : '') +
          '<div class="entry-gate-options cols-' + cols + '" id="entryGateOptions"></div>' +
          (q.type === 'multi' ? '<button type="button" class="entry-gate-submit" id="entryGateSubmit">确认提交</button>' : '') +
          '<p class="entry-gate-msg" id="entryGateMsg" aria-live="assertive"></p>' +
          '<div class="entry-gate-foot">' +
            '<button type="button" class="entry-gate-link" id="entryGateSwap">换一题</button>' +
            '<button type="button" class="entry-gate-link" id="entryGateSkip">本次先跳过</button>' +
          '</div>' +
        '</div>';

      var card = gate.querySelector('.entry-gate-card');
      var optsEl = gate.querySelector('#entryGateOptions');
      var msgEl = gate.querySelector('#entryGateMsg');

      gate.querySelector('#entryGateSwap').onclick = function () { render(pickQuestion(curQ.id)); };
      gate.querySelector('#entryGateSkip').onclick = function () {
        done = true;
        gate.hidden = true;
        document.body.classList.remove('entry-locked');
      };

      function passNow() {
        locked = true;
        markPassed(q.id);
        card.classList.remove('wrong');
        msgEl.className = 'entry-gate-msg ok';
        msgEl.textContent = '✓ 记牢了！' + q.hint;
        setTimeout(closeGate, 450);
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
        function fillOrderBtns() {
          optsEl.innerHTML = '';
          shuf(q.items).forEach(function (name) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'entry-gate-option';
            b.textContent = name;
            b.onclick = function () {
              if (locked || b.disabled) return;
              if (name !== q.items[at]) {
                locked = true;
                card.classList.add('wrong');
                msgEl.className = 'entry-gate-msg err';
                msgEl.textContent = '顺序不对，第 ' + (at + 1) + ' 位应是「' + q.items[at] + '」· ' + q.hint;
                setTimeout(resetOrder, 900);
                setTimeout(function () { if (locked && !done) resetOrder(); }, 2500);
                return;
              }
              b.disabled = true;
              b.classList.add('picked');
              progEl.children[at].classList.add('on');
              at++;
              if (at === q.items.length) passNow();
              else {
                msgEl.className = 'entry-gate-msg';
                msgEl.textContent = '正确，请选择第 ' + (at + 1) + ' / ' + q.items.length + ' 项';
              }
            };
            optsEl.appendChild(b);
          });
        }
        function resetOrder() {
          if (done) return;
          at = 0; locked = false; card.classList.remove('wrong');
          for (var k = 0; k < progEl.children.length; k++) progEl.children[k].classList.remove('on');
          fillOrderBtns();
          msgEl.className = 'entry-gate-msg';
          msgEl.textContent = '已重新打乱，请从第 1 项重新点选';
        }
        msgEl.textContent = '现在请选择第 1 / ' + q.items.length + ' 项';
        fillOrderBtns();
      } else if (q.type === 'multi') {
        var picked = {};
        var allOpts = shuf(q.correct.concat(q.wrong));
        var submitBtn = gate.querySelector('#entryGateSubmit');
        msgEl.textContent = '共需选出 ' + q.correct.length + ' 项';
        allOpts.forEach(function (name) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'entry-gate-option';
          b.textContent = name;
          b.onclick = function () {
            if (locked) return;
            if (picked[name]) { delete picked[name]; b.classList.remove('picked'); }
            else { picked[name] = true; b.classList.add('picked'); }
            var cnt = Object.keys(picked).length;
            card.classList.remove('wrong');
            msgEl.className = 'entry-gate-msg';
            msgEl.textContent = '已选 ' + cnt + ' / ' + q.correct.length + ' 项';
          };
          optsEl.appendChild(b);
        });
        submitBtn.onclick = function () {
          if (locked) return;
          var chosen = Object.keys(picked);
          var rightSet = {};
          q.correct.forEach(function (x) { rightSet[x] = true; });
          var extra = chosen.filter(function (x) { return !rightSet[x]; });
          var miss = q.correct.filter(function (x) { return !picked[x]; });
          if (!extra.length && !miss.length) {
            passNow();
          } else {
            card.classList.remove('wrong');
            void card.offsetWidth;
            card.classList.add('wrong');
            msgEl.className = 'entry-gate-msg err';
            var parts = [];
            if (miss.length) parts.push('漏选 ' + miss.length + ' 项');
            if (extra.length) parts.push('多选了 ' + extra.join('、'));
            msgEl.textContent = parts.join('，') + '。' + q.hint;
          }
        };
      } else {
        var sOpts = shuf([q.ans].concat(q.wrong));
        msgEl.textContent = '点选正确答案即可进入';
        function fillSingleBtns() {
          optsEl.innerHTML = '';
          shuf(sOpts).forEach(function (txt) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'entry-gate-option single-opt';
            b.textContent = txt;
            b.onclick = function () {
              if (locked) return;
              if (txt === q.ans) {
                b.classList.add('picked');
                passNow();
              } else {
                locked = true;
                b.classList.add('wrong-opt');
                card.classList.add('wrong');
                msgEl.className = 'entry-gate-msg err';
                msgEl.textContent = '不对，记住：' + q.hint;
                setTimeout(function () {
                  if (done) return;
                  locked = false;
                  card.classList.remove('wrong');
                  fillSingleBtns();
                  msgEl.className = 'entry-gate-msg';
                  msgEl.textContent = '已重新打乱，请再点选一次确认记住';
                }, 1100);
              }
            };
            optsEl.appendChild(b);
          });
        }
        fillSingleBtns();
      }
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && locked && !done && !gate.hidden) locked = false;
    });
    window.addEventListener('pageshow', function () {
      if (locked && !done && !gate.hidden) locked = false;
    });

    render(pickQuestion(null));
    root.LiurenGate = { questions: QUESTIONS, render: render, pick: pickQuestion };
  }

  if (document.getElementById('entryGate')) initGate();
  else document.addEventListener('DOMContentLoaded', initGate);
})(window);
