"""v1.11 왼쪽·오른쪽이 거꾸로 붙은 띠를 맞바꿈 (뒷걸음질치던 문제). 두 번 실행하면 되돌아가므로 한 번만 실행.
실행: python3 art/fix_facing.py frostwolf_idle frostwolf_atk …"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); MP = os.path.join(ROOT, 'src', 'mob_art.js')
t = open(MP, encoding='utf-8').read(); m = re.search(r'const MOB_ART = (\{.*?\});', t, re.S); A = json.loads(m.group(1))
for k in sys.argv[1:]:
    l, r = [os.path.join(ROOT, 'media', 'mobs', f'{k}_{d}.webp') for d in ('left', 'right')]
    os.rename(l, l + '.t'); os.rename(r, l); os.rename(l + '.t', r)
    A[k + '_left'], A[k + '_right'] = A[k + '_right'], A[k + '_left']
open(MP, 'w', encoding='utf-8').write(t[:m.start(1)] + json.dumps(A) + t[m.end(1):])
