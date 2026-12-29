"""v1.12 교관 뒷모습: 원본 GIF 에도 왼쪽 다리가 거의 새까맣게 비어 있음 → 온전한 오른쪽 다리를 뒤집어 치마 · 칼 뒤에 채워 넣음
실행: python3 art/fix_trainer_leg.py [출력.webp]  (한 번만)"""
import json, os, re, sys
import numpy as np, cv2
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = f'{ROOT}/media/mobs/npc_trainer_idle_back.webp'
m = json.loads(re.search(r'const MOB_ART = (\{.*?\});', open(f'{ROOT}/src/mob_art.js', encoding='utf-8').read(), re.S).group(1))['npc_trainer_idle_back']; w = m['w']
a = np.array(Image.open(P).convert('RGBA')); HEM = 124; PAD = 0
for i in range(m['n']):
    c = a[:, i * w:(i + 1) * w].copy(); al = c[..., 3] > 128; h = c.shape[0]
    row = np.where(al[205:, :])[1]; mid = (row.min() + row.max()) / 2   # 두 발의 가운데
    leg = np.zeros_like(c); xs = np.arange(w); g = c.copy(); g[:HEM] = 0; g[:, :int(mid) + 2] = 0   # 오른쪽 다리
    lum = c[..., :3].max(axis=2); q = (c[..., 0].astype(int) - c[..., 1] > 34) & (np.arange(h)[:, None] < 142); g[q] = 0   # 치맛자락은 빼고
    for x in range(w):
        s = int(round(2 * mid - x))
        if 0 <= s < w: leg[:, x] = g[:, s]
    # 치마 밑으로 이어지게: 다리 윗단을 위로 조금 늘림
    top = [np.where(leg[:, x, 3] > 128)[0] for x in range(w)]
    for x in range(w):
        if len(top[x]) > 20: t = top[x][0]; leg[max(0, t - 14):t, x] = leg[t + 1, x]
    leg[..., :3] = (leg[..., :3] * .82).astype(np.uint8)
    # 원래 그림에서 남길 것: 치마 위 · 오른쪽 다리 · 칼 (남아 있던 새까만 다리 조각은 버림)
    keep = c.copy(); yy, xx = np.mgrid[:h, :w]; rem = (yy > HEM) & (xx < mid) & (lum < 60); lg = cv2.dilate((leg[..., 3] > 60).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; sw = np.array([(np.where((c[y, :int(mid) - 8, 3] > 128) & (lum[y, :int(mid) - 8] > 0))[0][:1].tolist() or [99])[0] for y in range(h)])[:, None]; keep[rem & (lg | (yy > 182) | (xx > sw + 11))] = 0
    # 칼 · 몸 · 새 다리와 떨어진 조각 지우기
    keep[(yy > HEM + 2) & (xx < mid - 8) & (keep[..., 3] > 0) & (xx > 36 - (yy - HEM) * .3) & (lum < 60)] = 0
    A = keep[..., 3:4] / 255.; B = leg[..., 3:4] / 255. * (1 - A); o = A + B
    a[:, i * w:(i + 1) * w] = np.dstack([(keep[..., :3] * A + leg[..., :3] * B) / np.maximum(o, 1e-3), o * 255]).round().astype(np.uint8)
Image.fromarray(a).save(sys.argv[1] if len(sys.argv) > 1 else P, quality=90, method=6)
