#!/usr/bin/env node
/**
 * 六壬神课 · 每次进站必背基础测验测试（52题 + 错题加权 + 对错均可进入）：
 *   NODE_PATH=../bazi-course/node_modules node tests_gate.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = __dirname;
let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log('  ✓ ' + msg); }
  else { fail++; console.error('  ✗ ' + msg); }
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'https://nevergiveup0618.github.io/liuren-course/', runScripts: 'dangerously' });
const { window } = dom;
const { document } = window;
window.eval(fs.readFileSync(path.join(ROOT, 'gate.js'), 'utf8'));

const G = window.LiurenGate;
const gate = document.getElementById('entryGate');

ok(G && G.questions.length === 52, `六壬必背题库共 52 题（实得 ${G && G.questions.length}）`);
ok(new Set(G.questions.map(q => q.id)).size === 52, '52 道必背题 ID 全部唯一');
ok(!gate.hidden && document.body.classList.contains('entry-locked'), '每次进站自动弹出测验');

// 1. 顺次点选：答错不拦路，立刻亮出「进入网站」并记录错次
const qOrder = G.questions.find(q => q.id === 'lr_tj_order');
G.render(qOrder);
const wrongFirst = [].slice.call(gate.querySelectorAll('.entry-gate-option')).find(b => b.textContent !== '贵人');
wrongFirst.click();
ok(!gate.querySelector('#entryGateActions').hidden, '顺次点选答错后立刻开放「进入网站」按钮（不拦路）');
ok(G.stats()['lr_tj_order'].miss === 1, '答错记录 miss=1');

// 2. 多选齐选：答错同样不拦路，答对也开放进入
const qMulti = G.questions.find(q => q.id === 'lr_8sha_multi');
G.render(qMulti);
[].slice.call(gate.querySelectorAll('.entry-gate-option')).find(b => b.textContent === '德').click();
gate.querySelector('#entryGateSubmit').click();
ok(!gate.querySelector('#entryGateActions').hidden, '多选答错后立刻开放「进入网站」按钮');
ok(G.stats()['lr_8sha_multi'].miss === 1, '多选答错记录 miss=1');

// 3. 单选答对 + 点击「进入网站」退出遮罩
const qSingle = G.questions.find(q => q.id === 'lr_gui_jwg');
G.render(qSingle);
[].slice.call(gate.querySelectorAll('.entry-gate-option')).find(b => b.textContent === qSingle.ans).click();
ok(!gate.querySelector('#entryGateActions').hidden && gate.querySelector('#entryGateMsg').textContent.includes('答对了'), '单选答对后提示并开放进入');

// 4. 错题加权检验：错 3 次的题权重远高于已做对题
const now = Date.now();
const simStats = {
  lr_tj_order: { seen: 3, miss: 3, ok: 0, lastWrong: 1, t: now },
  lr_gui_jwg: { seen: 2, miss: 0, ok: 2, lastWrong: 0, t: now }
};
const wBad = G.weightOf(qOrder, simStats, now);
const wGood = G.weightOf(qSingle, simStats, now);
ok(wBad > wGood * 10, `错 3 次的题权重(${wBad})远高于做对题(${wGood})，出现次数显著更多`);

// 5. 换一题 + 直接进入
G.render(qSingle);
const beforeTitle = gate.querySelector('#entryGateTitle').textContent;
gate.querySelector('#entryGateSwap').click();
ok(gate.querySelector('#entryGateTitle').textContent !== beforeTitle, '点击「换一题」切换为另一道必背题');
gate.querySelector('#entryGateSkip').click();
ok(gate.classList.contains('done'), '点击「直接进入网站」触发淡出进入');

console.log(`\n✓ 六壬入站测验测试：通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail ? 1 : 0);
