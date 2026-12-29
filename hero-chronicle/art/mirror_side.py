"""v1.11 옆모습 한쪽이 상했을 때(다리·옷자락이 지워짐, 검은 덩어리, 머리가 잘림) 성한 쪽을 좌우로 뒤집어 대신 씀.
실행: python3 art/mirror_side.py hero brawler_m_idle:left …   (이름:성한쪽 — 반대쪽을 새로 만듦. mobs 도 같음)"""
import json, os, re, sys
from PIL import Image, ImageOps
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); G = sys.argv[1]; MP = os.path.join(ROOT, 'src', 'hero_art.js' if G == 'hero' else 'mob_art.js')
t = open(MP, encoding='utf-8').read(); m = re.search(r'const \w+_ART = (\{.*?\});', t, re.S); A = json.loads(m.group(1))
for x in sys.argv[2:]:
    b, s = x.split(':'); o = 'right' if s == 'left' else 'left'; M = A[f'{b}_{s}']; P = lambda d: os.path.join(ROOT, 'media', G, f'{b}_{d}.webp'); im = Image.open(P(s)).convert('RGBA'); w = M['w']
    out = Image.new('RGBA', im.size)
    for i in range(M.get('n', 1)): out.paste(ImageOps.mirror(im.crop((i * w, 0, (i + 1) * w, M['h']))), (i * w, 0))
    out.save(P(o), quality=88, method=6); A[f'{b}_{o}'] = dict(M, ax=round(w - M['ax'], 1)); print(b, s, '->', o)
open(MP, 'w', encoding='utf-8').write(t[:m.start(1)] + json.dumps(A) + t[m.end(1):])
