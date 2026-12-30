#!/usr/bin/env python3
"""번역 결과(out/<언어>.<묶음>.txt)와 extra.tsv 를 lang/<언어>.json 으로 합친다. 번체는 간체를 OpenCC(s2twp)로 바꾸고 zhtw_fix.tsv 로 다듬는다.
쓰기: python3 tools/i18n/merge.py <작업 폴더>   (작업 폴더가 없으면 지금 lang/*.json 에 extra.tsv 만 더함)"""
import json, pathlib, re, sys, glob
H = pathlib.Path(__file__).parent; D = H / 'lang'
def load(l): p = D / f'{l}.json'; return json.loads(p.read_text('utf-8')) if p.exists() else {}
T = {l: load(l) for l in ('en', 'zh-CN', 'ja')}
if len(sys.argv) > 1:
    W = pathlib.Path(sys.argv[1]); E = {e['i']: e['text'] for e in json.loads((W / 'entries.json').read_text('utf-8'))}
    for l in T:
        for f in sorted(W.glob(f'out/{l}.*.txt')):
            for line in f.read_text('utf-8').split('\n'):
                m = re.match(r'(\d+)\t(.*)$', line)
                if m and int(m[1]) in E: T[l][E[int(m[1])]] = m[2].replace('⏎', '\n')
x = H / 'extra.tsv'   # ko, en, zh-CN, ja — 나중에 더한 글 · 고친 번역 (항상 이김)
if x.exists():
    for line in x.read_text('utf-8').split('\n'):
        c = line.split('\t')
        if len(c) == 4 and not line.startswith('#'):
            for l, v in zip(('en', 'zh-CN', 'ja'), c[1:]): T[l][c[0].replace('⏎', '\n')] = v.replace('⏎', '\n')
f = H / 'fix.tsv'
if f.exists():
    for line in f.read_text('utf-8').split('\n'):
        c = line.split('\t')
        if len(c) == 4 and line[0] != '#':
            for k in T[c[0]]:
                if c[1] in k: T[c[0]][k] = T[c[0]][k].replace(c[2], c[3])
def quote(v, l):   # 대사 안의 곧은 따옴표를 그 언어의 따옴표로 (태그 · 속성 안은 그대로)
    P = re.split(r'(<[^>]*>)', v); txt = P[0::2]
    if any(re.search(r'[<>=]', x) for x in txt): return v
    for q, (a, b) in {'"': '「」' if l == 'ja' else '“”', "'": '『』' if l == 'ja' else '‘’'}.items():
        if sum(x.count(q) for x in txt) % 2: continue
        o = 0
        for i, x in enumerate(txt):
            r = ''
            for ch in x:
                if ch == q: r += b if o else a; o ^= 1
                else: r += ch
            txt[i] = r
    P[0::2] = txt; v = ''.join(P)
    if l == 'ja':   # 「 안의 「 는 『
        r, d = '', 0
        for ch in v:
            if ch == '「': r += '『' if d % 2 else '「'; d += 1
            elif ch == '」': d = max(0, d - 1); r += '』' if d % 2 else '」'
            else: r += ch
        if v.count('「') == v.count('」'): v = r
    return v
def marks(v, outer, inner, en=False):   # 낫표 · 굽은 따옴표를 그 언어의 겉 / 속 따옴표로 통일
    st, r = [], ''
    for ch in v:
        if ch in '「“『' or (ch == '‘' and not en): q = inner if len(st) % 2 else outer; st.append(q); r += q[0]
        elif ch in '」”』' or (ch == '’' and not en): q = st.pop() if st else outer; r += q[1]
        else: r += ch
    return r
for l in T: T[l] = {k: quote(v, l) for k, v in T[l].items()}
T['en'] = {k: marks(v, '“”', '‘’', True) for k, v in T['en'].items()}
T['zh-CN'] = {k: marks(v, '“”', '‘’') for k, v in T['zh-CN'].items()}
from opencc import OpenCC
cc = OpenCC('s2twp'); fx = [l.split('\t') for l in (H / 'zhtw_fix.tsv').read_text('utf-8').split('\n') if '\t' in l and l[0] != '#'] if (H / 'zhtw_fix.tsv').exists() else []
tw = {}
for k, v in T['zh-CN'].items():
    parts = re.split(r'(<[^>]*>)', v); r = ''.join(p if p.startswith('<') and not re.search('[\u4e00-\u9fff]', p) else cc.convert(p) for p in parts)
    for a, b in fx: r = r.replace(a, b)
    tw[k] = marks(r, '「」', '『』')
T['zh-TW'] = tw
for l, t in T.items(): (D / f'{l}.json').write_text(json.dumps(t, ensure_ascii=False, indent=0, sort_keys=True), 'utf-8'); print(l, len(t))
