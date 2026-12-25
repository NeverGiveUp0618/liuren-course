#!/usr/bin/env node
/**
 * 章节题库端到端测试：
 *   NODE_PATH=../bazi-course/node_modules node tests_st.js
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
window.scrollTo = function (x, y) { window.scrollY = y || 0; };
window.confirm = () => true;

// 预加载 meta / course / basic-course / st / engine / app
for (const rel of [
  'data/data-meta.js',
  'data/data-course.js',
  'data/data-basic-course.js',
  'data/data-st.js',
  'engine.js',
  'app.js',
]) {
  window.eval(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

const S = window.DATA_ST;
const M = window.DATA_META;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [].slice.call((r || document).querySelectorAll(s));

console.log('\n== 1. 数据完整性 ==');
ok(S && Array.isArray(S.chapters), 'DATA_ST.chapters 已生成');
ok(S.chapters.length === 45, `45 课全覆盖（通解25 + 初中级20，实得 ${S.chapters.length}）`);
const mainChs = S.chapters.filter(c => c.course === 'main');
const basicChs = S.chapters.filter(c => c.course === 'basic');
ok(mainChs.length === 25, `通解课程 25 章（实得 ${mainChs.length}）`);
ok(basicChs.length === 20, `初中级课程 20 章（实得 ${basicChs.length}）`);
ok(S.chapters.every(c => c.qs.length >= 3 && c.fine.length >= 4), '每章均同时具备章末题(>=3)与精练细题(>=4)');
const totalQ = S.chapters.reduce((a, c) => a + c.qs.length + c.fine.length, 0);
ok(M.counts.stChapters === 45 && M.counts.stQuestions === totalQ, `meta.counts 同步一致（45章 / ${totalQ}题）`);
ok($('#mStQ').textContent === String(totalQ), '首页章节练习入口显示动态题数');

console.log('\n== 2. 课末内嵌章末练习（通解 + 初中级） ==');
window.__go('lesson', 'L01');
setTimeout(() => {
  ok($$('#lessonBody #chSt .stopt').length === 2, '通解第1课末尾内嵌章末练习为极速 2 选 1');
  const firstOpt = $('#lessonBody #chSt .stopt');
  firstOpt.click();
  ok(!!$('#lessonBody #chSt #stGo'), '通解章末题作答后显示解析与手动「下一题」按钮');
  ok($('#lessonBody #chSt #stNext').textContent.includes('〔'), '解析附带小节出处');

  window.__go('basiclesson', 'B01');
  setTimeout(() => {
    ok(!!$('#basicLessonBody #chSt .stopt'), '初中级第1课末尾成功内嵌章末练习');

    console.log('\n== 3. 总章节练习页（双课切换、小节、轮换、回炉、暂存） ==');
    window.__go('st', null);
    setTimeout(() => {
      ok($$('#stBody [data-st]').length === 25, '默认展示通解课程 25 课');
      $('[data-sttab="basic"]', $('#stBody')).click();
      ok($$('#stBody [data-st]').length === 20, '切到初中级展示 20 课');
      $('[data-sttab="main"]', $('#stBody')).click();
      ok($$('#stBody [data-st]').length === 25, '切回通解展示 25 课');

      // 小节面板
      $('[data-stsec="L01"]', $('#stBody')).click();
      setTimeout(() => {
        ok($$('#stBody [data-si]').length >= 3, 'L01 小节面板列出各小节');
        $('#secRot', $('#stBody')).click();
        setTimeout(() => {
          ok($$('#stBody .stopt').length === 2, '进入 L01 智能轮换出 2 个选项（极速 2 选 1）');
          // 故意答错 1 题触发回炉与错题本
          const wrongBtn = $$('#stBody .stopt').find(b => b.dataset.k !== '999');
          // 连续答两题（先故意选错一题，再暂存退出）
          const ch1 = S.chapters.find(c => c.id === 'L01');
          const curStem = $('#stBody .card b').textContent;
          const rawQ = ch1.qs.concat(ch1.fine).find(x => x.q === curStem);
          ok(!!rawQ, '当前题干在 L01 题库中可定位');
          const ansText = rawQ.opts[rawQ.ans];
          const badBtn = $$('#stBody .stopt').find(b => b.textContent !== ansText);
          badBtn.click();
          ok(badBtn.classList.contains('stno'), '答错按钮高亮红框 .stno');
          ok(Object.keys(JSON.parse(window.localStorage.getItem('liuren_course_wrong') || '{}')).length >= 1, '答错自动记入 liuren_course_wrong');
          ok(Object.keys(JSON.parse(window.localStorage.getItem('liuren_course_st_seen') || '{}')).length >= 1, '已练记录写入 liuren_course_st_seen');

          // 暂存退出
          $('#stPause', $('#stBody')).click();
          setTimeout(() => {
            ok($('#stBody').textContent.includes('续练 1/15'), '暂存退出后章节列表显示「续练 1/15」');

            console.log('\n== 4. 错题本（手动保留/移出）与练习报告 ==');
            $('#wrongEntry', $('#stBody')).click();
            setTimeout(() => {
              ok($$('#stBody [data-wg]').length >= 1, '错题本按组列出待巩固错题');
              $('[data-wg="1"]', $('#stBody')).click();
              setTimeout(() => {
                ok($$('#stBody .stopt').length === 2, '错题本内也是极速 2 选 1（2 个选项）');
                ok(!!$('#wSkip', $('#stBody')) && !!$('#wDrop', $('#stBody')), '错题本答前提供「先跳过 / 已掌握，移出」');
                // 选对答案，验证不会自动移出，出现「留在错题本 / 移出错题本」
                const wStem = $('#stBody .card b').textContent;
                const wRaw = ch1.qs.concat(ch1.fine).find(x => x.q === wStem);
                const wAns = wRaw ? wRaw.opts[wRaw.ans] : null;
                const goodBtn = wAns ? $$('#stBody .stopt').find(b => b.textContent === wAns) : $$('#stBody .stopt')[0];
                goodBtn.click();
                ok(!!$('#stGo', $('#stBody')) && !!$('#stDrop', $('#stBody')), '错题本答完后由用户手动决定「留在错题本 / 移出错题本」');
                const beforeDrop = Object.keys(JSON.parse(window.localStorage.getItem('liuren_course_wrong') || '{}')).length;
                ok(beforeDrop >= 1, '答对不会自动移出错题本');
                $('#stDrop', $('#stBody')).click();
                const afterDrop = Object.keys(JSON.parse(window.localStorage.getItem('liuren_course_wrong') || '{}')).length;
                ok(afterDrop === beforeDrop - 1, '点击「移出错题本」后正确移出');

                // 练习报告
                window.__go('streport', null);
                setTimeout(() => {
                  const repTxt = $('#stReportBody').textContent;
                  ok(repTxt.includes('六壬神课章节练习报告'), '练习报告页正常渲染');
                  ok(repTxt.includes('大六壬通解课程') && repTxt.includes('大六壬初中级课程'), '报告展示双课程进度');
                  ok(repTxt.includes('薄弱章节排行'), '报告展示薄弱章节排行');

                  console.log(`\n✓ 通过 ${pass} 项，失败 ${fail} 项`);
                  process.exit(fail ? 1 : 0);
                }, 20);
              }, 20);
            }, 20);
          }, 20);
        }, 20);
      }, 20);
    }, 20);
  }, 20);
}, 20);
