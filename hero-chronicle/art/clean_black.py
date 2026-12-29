"""v1.10 공격 띠에 남은 검은 배경 얼룩 지우기: 불투명한데 새까만 넓은 덩어리(쉬는 자세 첫 장에는 없는 것)를 투명으로, 둘레는 밝기만큼.
실행: python3 art/clean_black.py elfCaptain_atk mush_atk …"""
import json, re, sys, numpy as np
from scipy import ndimage as nd
from PIL import Image
A = json.loads(re.search(r'const MOB_ART = (\{.*?\});', open('src/mob_art.js').read(), re.S).group(1))
def blob(c, T):
    m = c[..., :3].max(2); d = (c[..., 3] > 40) & (m < T); core = nd.binary_opening(d, np.ones((3, 3)), iterations=1); L, q = nd.label(core); z = nd.sum(core, L, range(q + 1)); keep = z > 26; keep[0] = False
    return nd.binary_dilation(keep[L], iterations=4, mask=(m < T + 16)), m
for k in sys.argv[1:]:
    for d in ('front', 'back', 'left', 'right'):
        nm = f'{k}_{d}'; M = A.get(nm); f = f'media/mobs/{nm}.webp'
        if not M: continue
        im = np.array(Image.open(f).convert('RGBA')).astype(np.float32); w = M['w']; T = 26
        r0 = min(blob(im[:, i * w:(i + 1) * w], T)[0].sum() for i in (0, 1)); tot = 0
        for i in range(M['n']):
            c = im[:, i * w:(i + 1) * w]; b, m = blob(c, T)
            if b.sum() <= r0 * 1.6 + 30: continue
            r = nd.binary_dilation(b, iterations=3) & (m < 60); al = np.clip((m - 20) * 4, 0, 255); c[..., 3] = np.where(b, np.minimum(c[..., 3], np.clip((m - 20) * 3, 0, 90)), np.where(r, np.minimum(c[..., 3], al), c[..., 3])); tot += b.sum()
        if tot: Image.fromarray(im.clip(0, 255).astype(np.uint8), 'RGBA').save(f, quality=88, method=6)
        print(nm, 'rest', int(r0), 'removed', int(tot))
