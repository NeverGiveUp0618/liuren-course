#!/usr/bin/env python3
"""六壬神课章节题库质检脚本：
用法：
  python3 check_questions.py              # 检查全部章末题 + 精练题库
  python3 check_questions.py <file.json>  # 检查指定文件
"""
import glob, io, json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
QD = os.path.join(ROOT, 'content', '题目')
FQD = os.path.join(ROOT, 'content', '精练题库')

BAN_Q = re.compile(
    r'视频|例中|本例|此例|如上例|上例|该例|那个案例|这个盘|上表|上文|本章|本课|讲义|哪份|版本|页码|'
    r'老师(?:说|认为|讲)|讲者(?:说|认为|讲)|叶飘然|为何断|为什么断|待裁定|存疑|口诀是什么|后半句|前半句|下一句|上一句|'
    r'学习态度|治学态度|学习路径|练习路径|学习方法|术数观|世界观|迷信|宿命|初学者|新手|哪部典籍|作者|源流|星座|如何看待|应持何种态度|最科学|最务实|核心目的'
)
BAN_OPT = re.compile(r'以上都对|以上都不|都不对|视频|均正确|均错误|全部正确|全不对')
ABS_OPT = re.compile(r'完全无|毫无|绝对不|永远不|从不|随便|任意|一律不|全都不|根本不|纯属|无需考虑|直接忽略|可以不看')
TYPES = {'rule', 'diff', 'calc', 'xiang', 'step'}


def norm(s):
    return re.sub(r'[\s*⭐⚠️️`·•]', '', s)


def headings(md):
    hs = []
    for m in re.finditer(r'^##\s+(.+)$', md, re.M):
        hs.append(m.group(1).replace('**', '').strip())
    return hs


def resolve_md(fp):
    """Map content/(题目|精练题库)/(通解|初中级)/xxx.json -> content/xxx.md or content-basic/xxx.md"""
    parts = os.path.normpath(fp).split(os.sep)
    fname = os.path.splitext(parts[-1])[0] + '.md'
    course = parts[-2]
    if course == '通解':
        return os.path.join(ROOT, 'content', fname), '通解'
    if course == '初中级':
        return os.path.join(ROOT, 'content-basic', fname), '初中级'
    return None, None


def check_file(fp):
    errs = []
    is_fine = (os.sep + '精练题库' + os.sep) in fp
    md_path, course = resolve_md(fp)
    if not md_path or not os.path.exists(md_path):
        return ['找不到对应课文 ' + str(md_path)], 0
    md = io.open(md_path, encoding='utf-8').read()
    hs = [norm(h) for h in headings(md)]

    # 如果是精练题库，载入对应章末题题干防重题
    old_stems = set()
    if is_fine:
        end_fp = os.path.join(QD, course, os.path.basename(fp))
        if os.path.exists(end_fp):
            try:
                old_stems = {norm(x['q']) for x in json.load(io.open(end_fp, encoding='utf-8'))}
            except Exception:
                pass

    try:
        qs = json.load(io.open(fp, encoding='utf-8'))
    except Exception as ex:
        return ['JSON 解析失败：%s' % ex], 0
    if not isinstance(qs, list):
        return ['顶层必须是数组'], 0

    if is_fine:
        if not 3 <= len(qs) <= 80:
            errs.append('精练题数 %d 不在 3–80' % len(qs))
    else:
        if not 3 <= len(qs) <= 12:
            errs.append('章末题数 %d 不在 3–12' % len(qs))

    seen = set()
    longest_ans = 0
    for i, x in enumerate(qs):
        if x.get('disabled'):
            continue
        tag = '#%d %s' % (i + 1, str(x.get('q', ''))[:18])
        for k in ('t', 'q', 'a', 'w', 'e', 'sec'):
            if k not in x:
                errs.append('%s 缺字段 %s' % (tag, k))
        if any(k not in x for k in ('t', 'q', 'a', 'w', 'e', 'sec')):
            continue
        if x['t'] not in TYPES:
            errs.append('%s 题型 %s 不合法' % (tag, x['t']))
        w = x['w']
        if not isinstance(w, list) or len(w) != 3 or len(set(w)) != 3:
            errs.append('%s 干扰项必须是 3 个互不相同的' % tag)
            continue
        opts = [x['a']] + w
        if len(set(opts)) != 4:
            errs.append('%s 选项有重复/正解混入干扰项' % tag)
        qn = norm(x['q'])
        if qn in seen:
            errs.append('%s 题干重复' % tag)
        if qn in old_stems:
            errs.append('%s 题干与章末题重复' % tag)
        seen.add(qn)
        if BAN_Q.search(x['q']):
            errs.append('%s 题干含禁用词/残缺指代：%s' % (tag, BAN_Q.search(x['q']).group(0)))
        for o in opts:
            if BAN_OPT.search(o):
                errs.append('%s 选项含禁用语：%s' % (tag, o))
            if len(o) > 48:
                errs.append('%s 选项过长(%d字)' % (tag, len(o)))
            if not o.strip():
                errs.append('%s 有空选项' % tag)
        if len(x['a']) > max(len(o) for o in w):
            longest_ans += 1
        if len(x['a']) > 16 and len(x['a']) > 1.25 * max(len(o) for o in w):
            errs.append('%s 正解明显最长(%d vs %d)' % (tag, len(x['a']), max(len(o) for o in w)))
        abs_w = sum(1 for o in w if ABS_OPT.search(o))
        if abs_w >= 2 and not ABS_OPT.search(x['a']):
            errs.append('%s 干扰项含 %d 个绝对化凑数项' % (tag, abs_w))
        if len(x['e']) < 8 or len(x['e']) > 200:
            errs.append('%s 解析长度 %d 不合适(8–200)' % (tag, len(x['e'])))
        if '〔' in x['e']:
            errs.append('%s 解析里不要自己写〔出处〕' % tag)
        sec = norm(re.sub(r'^#+\s*', '', x['sec']))
        if not sec or not any(h == sec or h.startswith(sec) or sec.startswith(h) for h in hs):
            errs.append('%s 小节「%s」在本课 ## 标题里找不到' % (tag, x['sec']))

    if qs and longest_ans > max(3, int(len(qs) * 0.55)):
        errs.append('正解为最长选项的比例偏高：%d/%d' % (longest_ans, len(qs)))
    return errs, len(qs)


if __name__ == '__main__':
    if len(sys.argv) > 1:
        files = sys.argv[1:]
    else:
        files = sorted(
            glob.glob(os.path.join(QD, '*', '*.json')) +
            glob.glob(os.path.join(FQD, '*', '*.json'))
        )
    total_q = 0
    end_q = 0
    fine_q = 0
    bad = 0
    for f in files:
        es, n = check_file(f)
        total_q += n
        if (os.sep + '精练题库' + os.sep) in f:
            fine_q += n
        else:
            end_q += n
        if es:
            bad += 1
            print('FAIL', os.path.relpath(f, ROOT), len(es), 'errs:')
            for e in es[:15]:
                print('  -', e)
    print(f'Checked {len(files)} files (end={end_q}, fine={fine_q}, total={total_q}), {bad} files failed')
    sys.exit(1 if bad else 0)
