const assert=require('assert');
/* Read-along corpus validation and actual lesson DOM interactions. */
const fs = require('fs');
const path = require('path');
let JSDOM;
try { ({ JSDOM } = require('jsdom')); }
catch (e) { ({ JSDOM } = require(path.join(__dirname, '..', 'bazi-course', 'node_modules', 'jsdom'))); }

const dir = __dirname;
const dom = new JSDOM(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), {
  runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://x.test/liuren-course/'
});
const { window } = dom;
window.__READ_DELAY_MS = 40; // 测试专用；线上默认 5 分钟
const doc = window.document;
let scrolls = [];
window.scrollTo = (x, y) => { scrolls.push(typeof x === 'object' ? x.top : y); };
window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
window.Element.prototype.scrollIntoView = function () { scrolls.push('into'); };

// ⚠️ eval 在 strict 下不会把函数声明泄到全局，而浏览器的 <script> 会。
// 去掉这一行指令，才是在模拟真实加载，而不是制造一个测不到函数的假环境。
const run = f => window.eval(fs.readFileSync(path.join(dir, f), 'utf8').replace(/'use strict';\s*/, ''));
run('data/data-meta.js');
run('data/data-course.js');          // 预置，绕开按需加载（另有断言查 ?v=）
run('data/data-basic-course.js');
run('data/data-basic-ref.js');
run('engine.js');            // 起课引擎（起盘台要用）
run('pan-detect.js');        // 起盘台的成格／毕法判定（页面里按需加载，这里预置）
run('data/data-ref.js');
run('data/data-quiz.js');            // 同上，预置绕开按需加载
run('data/data-mufu.js');
run('data/data-tongjie.js');
run('data/data-tongjie-search.js');
run('data/data-extra.js');
// ⭐ 2026-10-23 正文拆块：课例、毕法赋的 html 在 data/q/、data/bf/，点开才加载；这里全部预置
['q', 'bf', 'mf', 'tj'].forEach(k => fs.readdirSync(path.join(dir, 'data', k)).sort().forEach(f => run('data/' + k + '/' + f)));
const BODY = () => window.BODY || {};
run('data/data-ge.js');
run('data/data-review.js');
run('audio/data-audio.js');
let cueLoads=[],corruptCue=false;
const appendScript=doc.head.appendChild.bind(doc.head);
doc.head.appendChild=function(el){
 if(el.tagName==='SCRIPT'&&el.src.includes('audio/data-audio.js')){setTimeout(()=>el.onload&&el.onload(),0);return el;}
 if(el.tagName==='SCRIPT'&&el.src.includes('/audio/cues/')){const src=new URL(el.src).pathname.split('/audio/')[1];cueLoads.push(el);setTimeout(()=>{try{window.eval(fs.readFileSync(dir+'/audio/'+src,'utf8'));if(corruptCue)Object.values(window.DATA_NARRATION_CUES).forEach(c=>c.htmlHash='stale');el.onload&&el.onload()}catch(e){el.onerror&&el.onerror()}},1);return el;}
 return appendScript(el);
};
run('app.js');
run('practice.js');
const $ = s => doc.querySelector(s);
const $$ = s => [].slice.call(doc.querySelectorAll(s));
const M = window.DATA_META, C = window.DATA_COURSE, BC = window.DATA_BASIC_COURSE, Q = window.DATA_QUIZ, GE = window.DATA_GE;



// Verify every versioned timing file against the unmodified course source.
let cueCount=0;
for(const [key,item] of Object.entries(window.DATA_LESSON_AUDIO)){
 assert(item.cues_src,key+' missing timings');
 run(item.cues_src);
 const data=window.DATA_NARRATION_CUES[key+'@'+item.revision];
 const course=key.startsWith('basiclesson:')?BC:C,lesson=course.find(l=>l.id===item.id);
 assert.equal(data.htmlHash,window.narrationHTMLHash(lesson.html));assert.equal(data.revision,item.revision);
 assert(Math.abs(data.duration-item.duration)<.05);
 const body=new JSDOM(lesson.html).window.document.body,nodes=[body,...body.querySelectorAll('*')];
 let last=-1;
 for(const cue of data.cues){
  assert(cue.s>=last&&cue.e>=cue.s&&cue.e<=item.duration+.05,key+' time bounds');last=cue.s;
  assert(cue.r.length,key+' empty target');
  for(const [n,a,b] of cue.r){assert(nodes[n],key+' missing source node');const size=Array.from(nodes[n].textContent.normalize('NFKC')).filter(c=>/[\p{L}\p{N}]/u.test(c)).length;assert(a>=0&&b>=a&&b<=size,key+' range bounds');}
  cueCount++;
 }
}
assert.equal(Object.keys(window.DATA_LESSON_AUDIO).length,45);
console.log('Corpus verified: 45 lessons, '+cueCount+' timed phrases, matching audio/HTML revisions, monotonic time and valid DOM ranges.');

(async()=>{
window.HTMLMediaElement.prototype.pause=function(){this.dispatchEvent(new window.Event('pause'))};
let mediaPaused=false;
window.show('basiclesson','B01');await new Promise(r=>setTimeout(r,30));
let audio=doc.querySelector('#basicLessonBody audio');Object.defineProperty(audio,'paused',{get:()=>mediaPaused,configurable:true});
const source=window.DATA_BASIC_COURSE.find(l=>l.id==='B01'),original=new JSDOM(source.html).window.document.body;
const originalNodes=[original,...original.querySelectorAll('*')];
const manifest=window.DATA_LESSON_AUDIO['basiclesson:B01'],cues=window.DATA_NARRATION_CUES['basiclesson:B01@'+manifest.revision].cues;
assert(!doc.querySelector('.narration-return').disabled,'cue loader ready');
assert(!doc.querySelector('.narration-mini'),'no floating controller in basic course');
let toggle=doc.querySelector('.narration-follow-toggle');assert(toggle.checked);
let cue=cues.find(c=>c.s>150&&originalNodes[c.r[0][0]].closest('h2')===null);
audio.currentTime=cue.s+.05;audio.dispatchEvent(new window.Event('seeked'));
let marked=doc.querySelector('.narration-current-block');assert(marked,'fallback highlight exists');
assert.equal(marked.textContent,originalNodes[cue.r[0][0]].textContent,'original node retained after overview and folding');
if(marked.closest('details.lesson-sec'))assert(marked.closest('details.lesson-sec').open,'fold expanded');
let before=scrolls.length;window.dispatchEvent(new window.WheelEvent('wheel'));assert(!toggle.checked,'manual scroll suspends follow');
cue=cues.find(c=>c.s>200);audio.currentTime=cue.s+.05;audio.dispatchEvent(new window.Event('timeupdate'));assert.equal(scrolls.length,before,'manual navigation respected');
doc.querySelector('.narration-return').click();assert(toggle.checked,'return resumes');assert(scrolls.length>before,'return scrolls');
let select=doc.querySelector('[aria-label="朗读章节"]');select.value=select.options[2].value;select.dispatchEvent(new window.Event('change'));audio.dispatchEvent(new window.Event('seeked'));assert(doc.querySelector('.narration-current-block'),'chapter seek retains highlight');
// Test paragraph-level highlighting, click-to-read-from-paragraph, and centered scrolling.
let playCalls=0;window.HTMLMediaElement.prototype.play=function(){playCalls++;mediaPaused=false;this.dispatchEvent(new window.Event('play'));return Promise.resolve();};
audio.currentTime=cues[30].s+.05;audio.dispatchEvent(new window.Event('seeked'));
assert(doc.querySelector('.narration-current-block'),'paragraph highlight installed');
const clickables=doc.querySelectorAll('#basicLessonBody .narration-clickable');
assert(clickables.length>10,'paragraphs marked clickable');
const targetPara=[...clickables].find(el=>el.tagName==='P'&&!el.classList.contains('narration-current-block'));
assert(targetPara,'found another paragraph to click');
// When audio is paused, clicking a paragraph must NOT start playback or seek.
mediaPaused=true;
const pausedTime=audio.currentTime, pausedPlays=playCalls;
targetPara.click();
assert.equal(audio.currentTime,pausedTime,'clicking paragraph while paused does not seek');
assert.equal(playCalls,pausedPlays,'clicking paragraph while paused does not start playback');
// When audio is playing, clicking a paragraph seeks to that paragraph.
mediaPaused=false;
const prevTime=audio.currentTime;
targetPara.click();
assert(audio.currentTime!==prevTime,'clicking paragraph while playing seeks audio');
assert(targetPara.classList.contains('narration-current-block'),'clicked paragraph highlighted');
// Verify real centered scrolling on normal timeupdate paragraph change (non-zero rect).
Object.defineProperty(doc.documentElement,'scrollHeight',{value:3000,configurable:true});
Object.defineProperty(window,'innerHeight',{value:800,configurable:true});
const nextCue=cues.find(c=>c.s>audio.currentTime+25);
const nextEl=doc.querySelector('#basicLessonBody .narration-clickable:not(.narration-current-block)');
const origRect=window.Element.prototype.getBoundingClientRect;
window.Element.prototype.getBoundingClientRect=function(){return {top:900,bottom:960,height:60,left:0,right:400,width:400};};
const scrollsBefore=scrolls.length;
audio.currentTime=nextCue.s+.05;audio.dispatchEvent(new window.Event('timeupdate'));
window.Element.prototype.getBoundingClientRect=origRect;
assert(scrolls.length>scrollsBefore,'normal playback paragraph change scrolls to center');
assert.equal(scrolls[scrolls.length-1],530,'scroll target centers paragraph at viewport midpoint');
const links=doc.querySelectorAll('#basicLessonBody a').length;
audio.playbackRate=1.5;audio.currentTime=cues[55].s+.1;audio.dispatchEvent(new window.Event('timeupdate'));assert.equal(doc.querySelectorAll('#basicLessonBody a').length,links,'links preserved');
window.show('lesson','L01');assert(!doc.querySelector('#basicLessonBody .narration-current-block'),'navigation clears highlights');await new Promise(r=>setTimeout(r,30));assert.equal(doc.querySelectorAll('.narration-mini').length,0,'no floating controller in main course');
let nextAudio=doc.querySelector('#lessonBody audio');assert(nextAudio,'second course works');nextAudio.currentTime=50;nextAudio.dispatchEvent(new window.Event('seeked'));assert(doc.querySelector('#lessonBody .narration-current-block'),'second course alignment loaded');
window._apply('home',null);await new Promise(r=>setTimeout(r,5));assert(!doc.querySelector('.narration-current-block'));assert(!doc.querySelector('.narration-mini'));assert.equal(window.activeNarrationFollow,null);
// Leave before a cue request completes: it must never attach stale highlights or controls.
window._apply('basiclesson','B01');window._apply('home',null);await new Promise(r=>setTimeout(r,30));assert(!doc.querySelector('.narration-mini'));assert(!doc.querySelector('.narration-current-block'));
corruptCue=true;window._apply('basiclesson','B02');await new Promise(r=>setTimeout(r,30));assert(doc.querySelector('#basicLessonBody audio'),'stale cue retains audio');assert(doc.querySelector('#basicLessonBody .narration-follow-toggle').disabled,'HTML mismatch disables incorrect text sync');assert(doc.querySelector('#basicLessonBody .narration-follow-status').textContent.includes('暂时不可用'));window._apply('home',null);
console.log('Read-along passed: both courses, actual cue files, paragraph highlight, click-to-read, centered scroll, chapters, manual scrolling, resume, playback rate, unchanged links, cleanup, late loading.');window.close();
})().catch(e=>{console.error(e);process.exitCode=1;window.close()});