/* 六壬三阶特训（L1 正反对比 120 组 + L2 单项看盘 64 盘 + L3 三步连断 24 盘）回归测试 */
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

let okN = 0, badN = 0;
const ok = (c, m) => { c ? (okN++, console.log('  ✓ ' + m)) : (badN++, console.log('  ✗ ' + m)); };

const dir = __dirname;
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'https://nevergiveup0618.github.io/liuren-course/', runScripts: 'outside-only' });
const w = dom.window, doc = w.document;
w.scrollTo = () => {};
w.requestAnimationFrame = fn => fn();
['data/data-meta.js', 'data/data-st.js', 'data/data-tridrill.js', 'engine.js', 'app.js'].forEach(f => {
  w.eval(fs.readFileSync(path.join(dir, f), 'utf8'));
});

const D = w.LR_DRILL;
ok(D && D.contrast.length === 120 && D.micro.length === 64 && D.chain.length === 24, '六壬三阶数据规模正确（120 / 64 / 24）');

doc.querySelector('.tabbar [data-tab="st"]').click();
setTimeout(() => {
  ok(!!doc.getElementById('tdContrast') && !!doc.getElementById('tdMicro') && !!doc.getElementById('tdChain'), '「练」页顶部三阶入口渲染正常');

  doc.getElementById('tdContrast').click();
  setTimeout(() => {
    ok(!!doc.getElementById('tdCatSel') && doc.querySelectorAll('#tridrillBody .td-opt').length === 2, 'L1 显示单行专题下拉框与极速 2 选 1');
    doc.querySelectorAll('#tridrillBody .td-opt')[0].click();
    ok(!!doc.querySelector('#tdExp .td-pair') && !!doc.getElementById('tdNext'), 'L1 作答后显示对比标签与解析');

    doc.querySelector('.tabbar [data-tab="st"]').click();
    setTimeout(() => {
      doc.getElementById('tdMicro').click();
      setTimeout(() => {
        ok(doc.querySelectorAll('#tridrillBody .td-sike .sk').length === 4 && doc.querySelectorAll('#tridrillBody .td-chuan .ch').length === 3, 'L2 由 engine.js 实时渲染四课三传真盘');
        doc.querySelectorAll('#tridrillBody .td-opt')[0].click();
        ok(!!doc.getElementById('tdNext'), 'L2 单项看盘作答正常');

        doc.querySelector('.tabbar [data-tab="st"]').click();
        setTimeout(() => {
          doc.getElementById('tdChain').click();
          setTimeout(() => {
            ok(doc.querySelectorAll('#tridrillBody .td-step').length === 3, 'L3 显示三步连断进度条');
            doc.querySelectorAll('#tridrillBody .td-opt')[0].click(); doc.getElementById('tdNext').click();
            doc.querySelectorAll('#tridrillBody .td-opt')[0].click(); doc.getElementById('tdNext').click();
            doc.querySelectorAll('#tridrillBody .td-opt')[0].click();
            ok(!!doc.querySelector('#tdExp .td-sum'), 'L3 连断 3 步后展示本课得分与总括');
            const saved = JSON.parse(w.localStorage.getItem('liuren_course_drill') || '{}');
            ok(Object.keys(saved).length === 3, '进度写入 liuren_course_drill（自动纳入云备份）');
            console.log(`\n${badN ? '✗' : '✓'} 通过 ${okN} 项，失败 ${badN} 项`);
            process.exit(badN ? 1 : 0);
          }, 50);
        }, 50);
      }, 50);
    }, 50);
  }, 50);
}, 50);
