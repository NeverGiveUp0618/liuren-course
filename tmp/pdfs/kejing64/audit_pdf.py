from pathlib import Path
import json,re,xml.etree.ElementTree as ET
from pypdf import PdfReader
from reportlab.pdfbase.ttfonts import TTFont
D=Path(__file__).resolve().parent
C=json.loads((D/'chapters.json').read_text());S=json.loads((D/'sources.json').read_text());meta=json.loads((D/'pagination.json').read_text());r=PdfReader(D/'六十四课经白话教材_排版.pdf')
norm=lambda t:re.sub(r'\s+','',t).replace('—','-').replace('–','-').replace('‑','-')
texts=[p.extract_text() for p in r.pages];alltext=norm(''.join(texts));issues=[]
assert len(C)==64 and [c['n'] for c in C]==list(range(1,65))
for c,s in zip(C,S):
 for k in ['plain','detail','case','walk','check','pitfall','material','condition','source']:
  assert c[k] and norm(c[k]) in alltext,(c['n'],k,'missing text')
 if c['quote'] and norm(c['quote']) not in norm(s['section']):issues.append({'n':c['n'],'quote':c['quote']})
 for k in ['note']:
  if c[k]:assert norm(c[k]) in alltext
assert not issues,issues
assert len(meta['entries'])==69 and len(r.outline)==69
for ent in meta['entries']:
 assert norm(ent['title']) in norm(texts[ent['page']-1]),ent
 assert r.get_destination_page_number(next(x for x in r.outline if x['/Title']==ent['title']))+1==ent['page']
links=0
for p in r.pages:
 for a in p.get('/Annots',[]):
  a=a.get_object()
  if a.get('/Subtype')=='/Link':
   links+=1
   assert a.get('/Dest') is not None or a.get('/A') is not None
assert links==138,links
assert all(len(t)>230 for t in texts[1:])
font=TTFont('auditSong','/System/Library/Fonts/Supplemental/Songti.ttc',subfontIndex=6)
missing=sorted({ch for t in texts for ch in t if ord(ch)>127 and ch not in '\n\r\t' and ord(ch) not in font.face.charToGlyph})
assert not missing,missing
root=ET.parse(D/'bbox.html').getroot();bad=[]
for i,page in enumerate(root.iter('{http://www.w3.org/1999/xhtml}page'),1):
 for w in page.iter('{http://www.w3.org/1999/xhtml}word'):
  if float(w.attrib['xMin'])<0 or float(w.attrib['xMax'])>float(page.attrib['width'])+.1 or float(w.attrib['yMin'])<0 or float(w.attrib['yMax'])>float(page.attrib['height'])+.1:bad.append((i,w.text))
assert not bad,bad
report={'pages':len(r.pages),'chapters':len(C),'teaching_cases':64,'full_parameter_examples':sum(bool(c['example']) for c in C),'quotes_source_matched':sum(bool(c['quote']) for c in C),'outlines':len(r.outline),'toc_links':links,'missing_glyphs':missing,'out_of_page_text':bad,'extracted_characters':sum(map(len,texts)),'all_chapter_fields_present':True,'toc_page_targets_verified':True}
(D/'audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps(report,ensure_ascii=False,indent=2))
