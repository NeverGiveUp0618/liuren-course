# -*- coding: utf-8 -*-
from pathlib import Path
import re,json
R=Path('.');work=R/'tmp/pdfs/kejing64'
s=(R/'pan-detect.js').read_text();block=s[s.index('const K64=['):s.index('\n];',s.index('const K64=['))]
rows=[dict(n=int(n),name=name,group=group,key=key) for n,name,group,key in re.findall(r"\{n:(\d+),name:'([^']+)',group:'([^']+)',src:'[^']+',line:\d+,key:'([^']+)'\}",block)]
assert len(rows)==64
sources={k:(R/f'_ref/通解_{k}.txt').read_text() for k in ['上','中']}
# Section boundaries use original standalone headings, not TOC lines.
alias={'迎福课':['迍福课','迊福课','迎福课'],'斫轮课':['斫轮课','甄轮课'],'昴星课':['昴星课','昴宿课'],'赘婿课':['赞婿课','赘婿课']}
for row in rows:
 names=alias.get(row['name'],[row['name']]);hits=[]
 for vol,text in sources.items():
  for name in names:
   for m in re.finditer(r'^'+re.escape(name)+r'[①②③④⑤⑥⑦⑧⑨⑩]*[ \t]*$',text,re.M):
    if vol=='上' and m.start()<text.find('元首课\n\n凡一上'):continue
    following=text[m.end():m.end()+300]
    if re.search(r'凡|盖|课|三传',following):hits.append((vol,m.start(),m.end(),name))
 if not hits and row['name']=='乱首课':
  t=sources['中'];i=t.index('《观月经》①\n\n日为尊者父');hits=[('中',i,i,'乱首课')]
 assert hits,row
 row['loc']=hits[0]
for row in rows:
 vol,start,end,name=row['loc'];text=sources[vol]
 others=[r['loc'][1] for r in rows if r['loc'][0]==vol and r['loc'][1]>start]
 # Last item must end before 物类, which is an extra in this site's 64-item selection.
 extra=text.find('\n物类课\n',end)
 if extra>0:others.append(extra)
 stop=min(others) if others else len(text)
 body=text[end:stop].strip();page=re.findall(r'第\s*(\d+)\s*页',text[:start])[-1]
 paras=[p.strip() for p in re.split(r'\n\s*\n',body) if p.strip()]
 # only substantial prose, excluding the OCR grid rows and running heads
 prose=[p.replace('\n','') for p in paras if len(p.replace('\n',''))>=12 and re.search('[，。；：“]',p)]
 examples=[p for p in prose if re.match(r'(?:例如|如|例[：:]|假如)',p)]
 row.update(volume=vol,pdfPage=int(page),bookPage=int(page)-15 if vol=='上' else int(page)+364,section=body,prose=prose,examples=examples)

(work/'sources.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
lines=[]
for r in rows:
 lines.append(f"\n{r['n']:02} {r['name']}〔通解{r['volume']} 书内{r['bookPage']} /PDF{r['pdfPage']}〕\n定义：{r['prose'][0][:450] if r['prose'] else 'MISSING'}\n示例："+'\n'.join(r['examples'][:2]))
(work/'source_review.txt').write_text('\n'.join(lines))
print('64 sources extracted; example paragraphs:',sum(bool(r['examples']) for r in rows))
