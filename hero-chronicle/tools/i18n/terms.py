#!/usr/bin/env python3
"""묶음끼리 이름이 같은지: 짧은 이름 항목(기술 · 장비 · 사람 · 곳)이 다른 글 안에 나올 때 그 번역도 들어 있는지 본다.
쓰기: python3 tools/i18n/terms.py <언어> [최소 어긋난 횟수]"""
import json, pathlib, re, sys
from collections import defaultdict
l = sys.argv[1]; mn = int(sys.argv[2]) if len(sys.argv) > 2 else 1
D = json.loads((pathlib.Path(__file__).parent / 'lang' / f'{l}.json').read_text('utf-8'))
low = (lambda s: s.lower().replace('’', "'")) if l == 'en' else (lambda s: s)
names = {k.strip(): v.strip() for k, v in D.items() if 2 <= len(k.strip()) <= 14 and re.fullmatch(r'[가-힣A-Za-z0-9 ·:]+', k.strip()) and not re.search(r'(다|요|니|까|며|고|면|서|게|는|은|을|를|의)$', k.strip())}
bad = defaultdict(list)
for k, v in D.items():
    for m in re.finditer(r'[「『〈\[《‘]([^「」『』〈〉\[\]《》‘’{}<>]{2,16})[」』〉\]》’]', k):
        n = m[1].strip()
        if n in names and n != k.strip() and low(names[n]) not in low(v): bad[n].append((k, v))
for n, L in sorted(bad.items(), key=lambda x: -len(x[1])):
    if len(L) >= mn: print(f'{n} = {names[n]}  ×{len(L)}'); [print('    ', k[:70].replace('\n', '⏎'), '=>', v[:110].replace('\n', '⏎')) for k, v in L[:3]]
print(len(bad), 'terms')
