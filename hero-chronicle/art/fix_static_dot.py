"""v1.11 몸과 떨어져 늘 같은 자리에 떠 있는 작은 표시(✦ · 칸 번호) 지우기. 실행: python3 art/fix_static_dot.py 띠이름 …  (예: tyr_idle_front)"""
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = json.loads(re.search(r'const MOB_ART = (\{.*?\});', open(R + '/src/mob_art.js', encoding='utf-8').read(), re.S).group(1))
TOL = next((int(a[6:]) for a in sys.argv if a.startswith("--tol=")), 4)
for k in [a for a in sys.argv[1:] if a[0] != "-"]:
    f = f'{R}/media/mobs/{k}.webp'; a = np.array(Image.open(f).convert('RGBA')); w, n = A[k]['w'], A[k]['n']; B = []
    for i in range(n):
        c = a[:, i * w:(i + 1) * w, 3]; l, q = nd.label(c > 16, np.ones((3, 3))); B.append([(o, l, j + 1) for j, o in enumerate(nd.find_objects(l)) if 12 <= (l[o] == j + 1).sum() <= 500])
    C = lambda o: ((o[0].start + o[0].stop) / 2, (o[1].start + o[1].stop) / 2); hit = 0
    for i in range(n):
        for o, l, j in B[i]:
            y, x = C(o)
            if sum(any(abs(C(p[0])[0] - y) < TOL and abs(C(p[0])[1] - x) < TOL for p in B[t]) for t in range(n)) >= max(4, n * .35): a[:, i * w:(i + 1) * w][l == j] = 0; hit += 1
    print(k, n, hit)
    if hit: Image.fromarray(a).save(f, quality=90, method=6)
