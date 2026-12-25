#!/usr/bin/env node
/**
 * 六壬神课 · 每次进站必背基础测验测试：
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

ok(G && G.questions.length === 18, `六壬必背题库共 18 题（实得 ${G && G.questions.length}）`);
ok(!gate.hidden && document.body.classList.contains('entry-locked'), '每次进站自动弹出测验并锁定滚动');

// 1. 测顺次点选：十二天将顺序
const qOrder = G.questions.find(q => q.id === 'lr_tj_order');
G.render(qOrder);
const wrongFirst = [].slice.call(gate.querySelectorAll('.entry-gate-option')).find(b => b.textContent !== '贵人');
wrongFirst.click();
ok(gate.querySelector('#entryGateMsg').textContent.includes('贵人'), '顺次点选点错时提示正确第1项与口诀');
// 重渲后按顺序全部点完
G.render(qOrder);
for (const name of qOrder.items) {
  const btn = [].slice.call(gate.querySelectorAll('.entry-gate-option')).find(b => b.textContent === name);
  btn.click();
}
ok(gate.querySelector('#entryGateMsg').textContent.includes('记牢了'), '顺次点选全部点对后提示通过');
ok(!!JSON.parse(window.localStorage.getItem('liuren_gate_hist') || '{}')['lr_tj_order'], '通过记录写入 liuren_gate_hist');

// 2. 测多选齐选：八煞
const qMulti = G.questions.find(q => q.id === 'lr_8sha_multi');
G.render(qMulti);
const oneWrong = [].slice.call(gate.querySelectorAll('.entry-gate-option')).find(b => b.textContent === '德');
oneWrong.click();
gate.querySelector('#entryGateSubmit').click();
ok(gate.querySelector('#entryGateMsg').textContent.includes('多选了'), '多选错选时提示多选/漏选与口诀');
oneWrong.click(); // 取消误选
for (const name of qMulti.correct) {
  [].slice.call(gate.querySelectorAll('.entry-gate-option')).find(b => b.textContent === name).click();
}
gate.querySelector('#entryGateSubmit').click();
ok(gate.querySelector('#entryGateMsg').textContent.includes('记牢了'), '多选选齐八煞后通过');

// 3. 测精准单选：甲戊庚贵人
const qSingle = G.questions.find(q => q.id === 'lr_gui_jwg');
G.render(qSingle);
const ansBtn = [].slice.call(gate.querySelectorAll('.entry-gate-option')).find(b => b.textContent === qSingle.ans);
ansBtn.click();
ok(gate.querySelector('#entryGateMsg').textContent.includes('甲戊庚牛羊'), '单选答对后展示口诀并通过');

// 4. 测换一题与跳过
G.render(qSingle);
const beforeTitle = gate.querySelector('#entryGateTitle').textContent;
gate.querySelector('#entryGateSwap').click();
ok(gate.querySelector('#entryGateTitle').textContent !== beforeTitle, '点击「换一题」切换为另一道必背题');
gate.querySelector('#entryGateSkip').click();
ok(gate.hidden && !document.body.classList.contains('entry-locked'), '点击「本次先跳过」立即隐藏并解锁页面');

console.log(`\n✓ 六壬入站测验测试：通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail ? 1 : 0);
