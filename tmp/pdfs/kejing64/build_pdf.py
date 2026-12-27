# -*- coding: utf-8 -*-
from pathlib import Path
import re,json,html,hashlib
from reportlab.pdfgen import canvas
from reportlab.platypus import BaseDocTemplate,PageTemplate,Frame,Paragraph,Spacer,PageBreak,KeepTogether,Table,TableStyle,Flowable,CondPageBreak
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT,TA_CENTER
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import A4
ROOT=Path(__file__).resolve().parent
chapters=json.loads((ROOT/'chapters.json').read_text())
OUT=Path('/Users/xiaojin/Documents/六十四课经白话教材.pdf')
assert not OUT.exists(),'不覆盖已有同名成品；需另定版本名'
PDF=ROOT/'六十四课经白话教材_排版.pdf'
pdfmetrics.registerFont(TTFont('BookSong','/System/Library/Fonts/Supplemental/Songti.ttc',subfontIndex=6))
pdfmetrics.registerFont(TTFont('BookHei','/System/Library/Fonts/STHeiti Medium.ttc',subfontIndex=0))
pdfmetrics.registerFontFamily('BookSong',normal='BookSong',bold='BookHei',italic='BookSong',boldItalic='BookHei')
INK=colors.HexColor('#203735');TEAL=colors.HexColor('#296A64');MUTED=colors.HexColor('#677873');GOLD=colors.HexColor('#AD864B');LINE=colors.HexColor('#D8E2DD');PALE=colors.HexColor('#F1F6F3')
W,H=A4;LM=51;RM=49;BW=W-LM-RM
styles={
 'body':ParagraphStyle('body',fontName='BookSong',fontSize=11,leading=18,wordWrap='CJK',textColor=INK,spaceAfter=7,allowWidows=0,allowOrphans=0),
 'small':ParagraphStyle('small',fontName='BookSong',fontSize=9,leading=14.7,wordWrap='CJK',textColor=MUTED,spaceAfter=7),
 'heading':ParagraphStyle('heading',fontName='BookHei',fontSize=14,leading=21,spaceBefore=11,spaceAfter=7,textColor=TEAL,keepWithNext=True,wordWrap='CJK'),
 'sub':ParagraphStyle('sub',fontName='BookHei',fontSize=11.5,leading=18,spaceBefore=7,spaceAfter=5,textColor=INK,keepWithNext=True,wordWrap='CJK'),
 'chapter':ParagraphStyle('chapter',fontName='BookHei',fontSize=25,leading=34,textColor=INK,spaceAfter=10,keepWithNext=True,wordWrap='CJK'),
 'quote':ParagraphStyle('quote',fontName='BookSong',fontSize=10,leading=17,wordWrap='CJK',textColor=MUTED,leftIndent=12,rightIndent=12,spaceBefore=4,spaceAfter=10,borderColor=LINE,borderWidth=.5,borderPadding=9),
 'cell':ParagraphStyle('cell',fontName='BookSong',fontSize=10,leading=16,wordWrap='CJK',textColor=INK,spaceAfter=0),
 'cellh':ParagraphStyle('cellh',fontName='BookHei',fontSize=10,leading=16,wordWrap='CJK',textColor=TEAL),
 'lead':ParagraphStyle('lead',fontName='BookHei',fontSize=13,leading=21,wordWrap='CJK',textColor=TEAL,spaceAfter=10),
 'num':ParagraphStyle('num',fontName='BookHei',fontSize=11,leading=16,textColor=GOLD,spaceAfter=7,keepWithNext=True),
}
def clean(s):return str(s).replace('—','-').replace('–','-').replace('\u2011','-').replace('①','（1）').replace('②','（2）')
def p(s,style='body'):
 s=clean(s);s=html.escape(s).replace('\n','<br/>')
 return Paragraph(s,styles[style])
def bullet(s):return p('• '+s)
def table(data,widths=None):
 cells=[[p(v,'cellh' if i==0 else 'cell') for v in r] for i,r in enumerate(data)]
 t=Table(cells,colWidths=widths or [BW/len(data[0])]*len(data[0]),hAlign='LEFT',repeatRows=1)
 t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),PALE),('LINEBELOW',(0,0),(-1,0),.7,TEAL),('LINEBELOW',(0,1),(-1,-1),.35,LINE),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7)]))
 return t
class RuleBox(Flowable):
 def __init__(self,title,text):super().__init__();self.title=title;self.text=text
 def wrap(self,aW,aH):
  self.w=aW;self.ph=p(self.title,'cellh');self.pb=p(self.text,'body');_,self.ht=self.ph.wrap(aW-26,aH);_,self.hb=self.pb.wrap(aW-26,aH);self.h=self.ht+self.hb+30;return aW,self.h
 def draw(self):
  c=self.canv;c.setFillColor(PALE);c.roundRect(0,0,self.w,self.h,7,fill=1,stroke=0);c.setFillColor(TEAL);c.rect(0,0,3,self.h,fill=1,stroke=0)
  self.ph.drawOn(c,13,self.h-13-self.ht);self.pb.drawOn(c,13,12)
class Cover(Flowable):
 def wrap(self,aW,aH):return aW,650
 def draw(self):
  c=self.canv;c.saveState();c.resetTransforms();c.setFillColor(INK);c.rect(0,0,W,H,fill=1,stroke=0);c.restoreState()
  c.setStrokeColor(GOLD);c.setLineWidth(.8);c.line(4,550,BW-4,550)
  c.setFont('BookHei',11);c.setFillColor(colors.HexColor('#C5D9D0'));c.drawString(5,575,'六壬神课 · 学习教材')
  c.setFont('BookHei',34);c.setFillColor(colors.white);c.drawString(4,452,'六十四课经')
  c.setFont('BookSong',24);c.setFillColor(colors.HexColor('#D8E9E1'));c.drawString(5,404,'白话理解与案例讲解')
  c.setStrokeColor(GOLD);c.line(5,365,100,365)
  for y,txt in [(310,'先听懂它在说什么'),(276,'再核对它为什么成立'),(242,'最后用案例看它怎样落到事情上')]:
   c.setFont('BookSong',13);c.setFillColor(colors.HexColor('#D0DFD6'));c.drawString(5,y,txt)
  c.setFont('BookHei',11);c.setFillColor(GOLD);c.drawString(5,108,'64 个课目 · 64 个生活情境 · 11 个完整参数例')
  c.setFont('BookSong',10);c.setFillColor(colors.HexColor('#AFC6BA'));c.drawString(5,60,'依据网站课程、《格局详解》及《大六壬通解》本地资料编写')
  c.drawString(5,37,'2026 年 11 月 26 日  /  个人学习版')
class Book(BaseDocTemplate):
 def __init__(self,path):
  super().__init__(str(path),pagesize=A4,leftMargin=LM,rightMargin=RM,topMargin=49,bottomMargin=46,title='六十四课经白话教材',author='六壬神课 · 个人学习整理',subject='六十四课经：大白话、成立条件、案例讲解与出处')
  f=Frame(LM,46,BW,H-95,id='normal',leftPadding=0,rightPadding=0,topPadding=0,bottomPadding=0)
  self.addPageTemplates(PageTemplate(id='book',frames=[f],onPage=self.page_draw));self.current='阅读说明';self.entries=[]
 def beforeDocument(self):self.current='阅读说明';self.entries=[]
 def page_draw(self,c,d):
  if d.page==1:return
  c.saveState();c.setStrokeColor(LINE);c.setLineWidth(.5);c.line(LM,H-31,W-RM,H-31)
  c.setFillColor(MUTED);c.setFont('BookSong',8);c.drawString(LM,H-24,'六十四课经 · 白话理解与案例讲解')
  c.line(LM,32,W-RM,32);c.drawString(LM,20,'个人学习版  /  依据站内资料编写');c.drawRightString(W-RM,20,str(d.page));c.restoreState()
 def afterFlowable(self,f):
  if getattr(f,'toc_title',None):
   key=f.bookmark;self.canv.bookmarkPage(key);self.canv.addOutlineEntry(f.toc_title,key,0,False)
   self.notify('TOCEntry',(0,f.toc_title,self.page,key));self.entries.append({'title':f.toc_title,'page':self.page,'key':key});self.current=f.toc_title
story=[]
def add(*items):story.extend(items)
def title(txt,key):
 x=p(txt,'chapter');x.toc_title=txt;x.bookmark=key;add(x)
def sec(txt):add(p(txt,'heading'))
def page():add(PageBreak())
add(Cover());page()
title('怎样使用这本教材','reading')
add(p('这本书按“听懂意思、核对条件、放进案例”的顺序学习。课名帮助找到观察方向，不能替代完整断课。','lead'))
for txt in [
'每课先用大白话和生活类比说明它在描述什么，再列成立条件与核对顺序，最后配生活情境或原书参数例。生活情境是本次编写的教学设例，不是声称真实发生过的占验。',
'64 个生活情境都应理解为：已先按前页条件核对相应结构，接下来学习怎样取象；不能由生活故事反推一定成了哪课。11 个完整参数例另列日干支、月将、占时及四课三传。其中寻找书本一例有原书报告的实际反馈，其余主要用于排式核对，不冒充11则有验实占。',
'课体有不同层级。九宗门先回答怎样取三传；三光、亨通、轩盖等可以叠加，补充同一盘的其他特征。不可把所有课名当成彼此排斥的64种命运。',
'条件讲“有没有这个结构”，断意讲“这个结构在本次问题里可能怎样表现”。举例说，合有利于合作形成，也可能使纠纷难散；动适合出行，未必适合守住不变。',
'白话与案例拆解属于本次教学整理；原书定义摘句用独立引文框，出处注明书内页和该册PDF文件页。原资料异说、疑字与网站复算不合处单列，不把缺环补成确定结论。',
'本书采用网站的64条次序，无禄与绝嗣合讲。网站课名“迎福”与原资料“迍福／迊福”异写并注。网站《格局详解》的66个编号来自既有详解与后补课目的组合，不能直接把编号当成另一套完整64课。孤寡与物类的范围差异见附录。'
]:add(p(txt))
add(RuleBox('读案例时只抓三问','它为什么算这一课？这一步到底支持了什么？还缺哪些条件，才可以把判断往下推进？'))
page()
title('先弄懂这些词','terms')
add(table([['词','先用大白话理解'],['日干','本次判断的本人或主方锚点；不是每个占类都把其他人混作同一角色。'],['日辰／日支','日辰有时合称干支，单称辰常指日支；不能一概当成辰龙这个地支。'],['四课','干支上下连取的四组关系。看清谁在上、谁在下，以及是否有重复课。'],['三传','初、中、末三层推进；不是直接对应固定的三个月或三个人。'],['发用／用神','本处通常指初传与事情启动点，不等于八字喜用神。'],['月将／月建／月宿','月将用于加时排盘；月建用于月令等；月宿是太阴所躔宿位。三者不能互换。'],['年命／行年','本命与按规则推得的行年等个人定位，不可根据故事随意猜。'],['天将','贵人、青龙、白虎等十二天将；与月将不是同一层。'],['旺相休囚死','时令状态，用来考察是否有气与能否承接，不是仅凭名字判人的生死。'],['救神／解救','能实际作用于问题点的关系。盘上有一项吉象，不代表它已接到了需要解救的位置。']],[90,BW-90]))
add(p('四课表统一按传统阅读方向排：从右向左看第一、二、三、四课；因此印在纸上从左到右为第四、第三、第二、第一课。','small'))
page()
add(p('目录','chapter'),p('页码为本PDF实际页序，可直接点击条目跳转；PDF书签提供同样的章节入口。','small'))
toc=TableOfContents();toc.levelStyles=[ParagraphStyle('toc0',fontName='BookSong',fontSize=10.5,leading=17,leftIndent=0,firstLineIndent=0,spaceBefore=0,textColor=INK,wordWrap='CJK')];toc.dotsMinLevel=0;toc.tableStyle=TableStyle([('TOPPADDING',(0,0),(-1,-1),1),('BOTTOMPADDING',(0,0),(-1,-1),1),('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),0)])
add(toc);page()
GROUP_TITLES={'发用九宗':'第一编　先会取用：九宗门的十种课体','吉庆贵显':'第二编　支持与成就：吉庆贵显','动阻隐伏':'第三编　行动与关系：动阻隐伏','凶厄刑害':'第四编　阻力与解救：凶厄刑害','综合取象':'第五编　组合与取象：综合判断'}
for c in chapters:
 n=c['n'];label=f"{n:02d}  {c['name']}"
 add(p(GROUP_TITLES[c['group']],'small'));title(label,'lesson-%02d'%n)
 add(p(c['tag'],'lead'))
 sec('一、先用大白话理解');add(p(c['plain']))
 sec('二、再看讲解');add(RuleBox('先认成立条件',c['condition']),Spacer(1,8),p(c['detail']))
 add(p('怎样一步步核对','sub'),p(c['check']))
 if c['quote']:add(p('原书定义摘句','sub'),p(c['quote'],'quote'))
 add(p('出处：'+c['source'],'small'))
 sec('三、配一个生活情境来理解')
 add(p('教学设例 · 非真实占验','small'),p(c['case']),p('对应的局部识别材料','sub'),p(c['material']),p('把课体放回这件事','sub'),p(c['walk']))
 if c['example']:
  ex=c['example'];pan=ex['pan'];add(CondPageBreak(235));add(p('再看一个有参数的原书例','sub'),p(ex['title'],'lead'))
  add(p(f"日干支：{ex['day']}　月将：{ex['yj']}　占时：{ex['h']}。完整参数来源见下；未给完整公历年月，不补造日期或贵人天将。",'small'))
  sk=pan['sk'][::-1]
  add(table([['四课','第四课','第三课','第二课','第一课'],['上神']+[x['shang'] for x in sk],['下神']+[x['xia'] for x in sk]],[65]+[(BW-65)/4]*4),Spacer(1,8))
  add(table([['三传','初传','中传','末传'],['传支']+pan['chuan']],[65]+[(BW-65)/3]*3))
  add(p('本站现行取传：'+pan['ke']+(' · '+pan.get('ge','') if pan.get('ge') else ''),'small'))
  for i,line in enumerate(c['exampleSteps'],1):add(p(f'{i}. '+line))
  add(p('案例来源：'+ex.get('sourcePage',ex['src']+'；见本章原书出处页起。')+' 三传按本站现行引擎复算，复算只是核排式，不代替现实反馈。','small'))
 if c['note']:
  add(p('异说或待核处','sub'),p(c['note'],'quote'))
 add(p('这一课最容易读错的地方','sub'),p(c['pitfall']))
 if n<64:page()
page();title('附录一　放在一起，才不容易混','compare')
for heading,text in [
('元首与重审','元首是一处上克下，重审是一处下贼上。两者先说明发端关系，并不是把现实的人永远分成上级和下级。'),
('知一与涉害','二者都可能从多候选进入。知一是相比筛完能取一位；仍不能定，才按涉害的深浅及复等规则继续。'),
('昴星、别责与八专','先检查实际课数、干支同位及克贼。课数与无克条件不同，不能看到“无克”就任挑一个宗门。个别网站示例与现引擎不合处见第07课，保留核对。'),
('三光、三阳、三阴与六纯','三光看日辰用等；三阳三阴看贵人前后顺逆、旺衰及其他组合；六纯看课传阴阳纯一。不要把名称里的三、六当作同一套数法。'),
('合欢、和美与解离','合欢偏看干支之合及吉将，和美着重四课的和合呼应，解离则核双方与接口的克贼。表面合可能底下害；单一冲又未必足够成解离。'),
('游子、斩关、返吟与伏吟','游子看四季土与动神；斩关先有阻隔，再看解关；返吟是冲位反复；伏吟是本位不动。这些可在一课叠见，分别解释不同层面。'),
('亨通与殃咎','一条关系生到日干，另一条压力克到日干。先逐段画出，再查空亡与救应，不以“有生”或“有克”一句包掉。'),
('天狱、天网与鬼墓','天狱着重囚死墓及生扶来源受罡系，天网核时与用同克日，鬼墓核鬼、墓与日辰关系。三个名称都不能直接换成现实灾难。')]:
 add(p(heading,'sub'),p(text))
page();title('附录二　课名、异写与范围','variants')
add(table([['项目','本书怎么处理'],['返吟／反吟','沿网站课目写返吟；检索古籍时兼查反吟。'],['昴星／昴宿','沿网站写昴星；两种名称在资料中均可见。'],['斫轮／甄轮','正文用斫轮，斫读zhuó，指用斧砍削；旧歌诀的甄轮按异写检索。'],['赘婿／赞婿','赘读zhuì，借依附居处作象。赞婿等见于提取文本，不据异字新增一种课。'],['淫泆／淫佚','泆读yì，传统课名用字；正文只解释相应关系，不作道德定罪。'],['迎福／迍福／迊福','迍读zhūn，有困顿意。本书保留网站迎福检索名，并说明八迍五福的原义。'],['无禄／绝嗣','本站64目合列一课；课内分两个相反的克贼方向，不删除其中一说。'],['戊／戌，己／巳，句／旬','不是所有地方都能批量替换。铸印、闭口、具体盘位须按上下文核字，不能拿误识符号编新法。'],['孤寡课','网站《格局详解》另有独立详解，但未列入起盘台K64的64条。本书不伪装它已占用其中一个编号；见下文补记。'],['物类课','原书在杂状之后另列物类。此册以网站64条为范围，不再加成第65课。']],[105,BW-105]))
add(p('补记：孤寡怎样理解','sub'),p('孤寡先从四季前后等规定查孤、寡神，再看天盘地盘及与日辰年命的联系。可以先理解为缺少相应接应、处在孤单位置，不可望文生义断某人必孤独终老。具体规则另见网站《格局详解》第9条及《通解》中册同名条；本书不把它与无禄绝嗣混成一个条件。'))
add(p('为什么保留这些说明','sub'),p('同一份网站兼收课经、格局详解、古籍异说与程序初判，名字、编号和条件宽窄并不天然一致。学习教材应把层级交代清楚，而不是为了凑齐数字悄悄换掉课目。'))
page();title('附录三　怎样回查出处与继续学习','sources')
add(p('这本教材的主要来源','sub'))
for text in ['六壬神课网站：第19课《六十四课经：怎么用，而不是怎么背》；第5、6课取三传；《格局详解》同名条。网站地址：https://nevergiveup0618.github.io/liuren-course/。','《大六壬通解》上册第五章与中册第五章，依据本地OCR校对文本回查。上册书内页=该册PDF页-15；中册书内页=该册PDF页+364。本书各章出处已经换算。','64目次序按网站起盘台K64列表，名称及条件同时与课文核对；完整参数例用网站现行取传引擎复算。程序识别与古籍严格条件不合者，保留说明。']:
 add(p(text))
add(p('三个层次不要混','sub'),table([['层次','本书用途'],['原书定义与参数','帮助核对本课究竟凭什么成立；摘句有出处，不把异字悄悄当新规则。'],['白话与生活情境','本次教学解释，用于理解关系；不冒称古籍原话、实占记录或确定预测。'],['现实反馈','目前只对原书明确记载的内容报告其记述；排出一张盘并不能验证历史结果。']],[100,BW-100]))
add(p('建议的学习次序','sub'),p('第一遍读每课白话与误区，建立64个“观察角度”。第二遍回到成立条件，拿已有盘逐项核，不先背吉凶。第三遍对照案例：先遮住解释，自己说出“凭什么成立、能说到哪里、还缺什么”。'))
add(p('本版核对重点','sub'),p('64课目顺序与覆盖完整；每课白话、讲解、教学案例与出处齐备；11个参数例的三传均复算。别责、轩盖、天网等来源与现引擎差异保留，不宣称全部古籍条文或所有历史反馈已逐字考证。'))
add(p('整理日期：2026年11月26日。文件供个人学习阅读与做笔记使用。','small'))
doc=Book(PDF);doc.multiBuild(story)
(ROOT/'pagination.json').write_text(json.dumps({'pages':doc.page,'entries':doc.entries,'output':str(OUT)},ensure_ascii=False,indent=2)+'\n')
print('Built',doc.page,'pages',PDF)
