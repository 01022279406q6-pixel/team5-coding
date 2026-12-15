# 용사(초보자) 남/여 시트 4장 → 방향별 스프라이트 (검은 배경 + 돌 받침 제거, rembg isnet 사용)
# 실행: python3 art/cut_hero.py  → media/hero/*.webp + src/hero_art.js
import json, os
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
SESSION = new_session('isnet-general-use')
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
OUT = os.path.join(ROOT, 'media', 'hero'); DBG = os.path.join(HERE, 'hero', '_debug')
os.makedirs(OUT, exist_ok=True); os.makedirs(DBG, exist_ok=True)
COLS = [(0, 520), (520, 1000), (1000, 1480), (1480, 1960)]
DIRS = ['front', 'back', 'left', 'right']
TARGET_H = 250            # 저장 높이(px). 게임에서는 약 절반 크기로 그려 고해상도 화면에서도 선명
meta = {}
for sheet in ['f_idle', 'm_idle', 'f_atk', 'm_atk']:
    im = np.array(Image.open(os.path.join(HERE, 'hero', f'src_{sheet}.webp')).convert('RGB'))
    for (x0, x1), dname in zip(COLS, DIRS):
        y0, y1 = 190, 1010
        c = im[y0:y1, x0:x1].copy(); H, W = c.shape[:2]
        nb = c.max(axis=2) > 20
        nb = cv2.morphologyEx(nb.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
        ys, xs = np.where(nb)
        low = ys > H * 0.62                        # 받침이 있는 아랫부분
        xl = xs[low].min(); xr = xs[low].max()
        yl = ys[low][xs[low] == xl].mean(); yr = ys[low][xs[low] == xr].mean()
        cx = (xl + xr) / 2; cy = (yl + yr) / 2; half = (xr - xl) / 2
        top = cy - half / 2
        # 배경 제거: rembg(isnet) — 돌 받침까지 깔끔히 떨어짐 (pip install "rembg[cpu]")
        al = np.array(remove(Image.fromarray(c), session=SESSION))[..., 3]
        fg = (al > 128).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
        keep = np.zeros_like(fg)
        if n > 1:
            big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
            for i in range(1, n):
                if st[i, cv2.CC_STAT_AREA] > 1500 or i == big: keep[lab == i] = 1
                alpha = np.where(keep > 0, al, 0).astype(np.uint8)
        alpha[alpha < 24] = 0
        ys2, xs2 = np.where(keep > 0)
        bx0, bx1, by0, by1 = xs2.min(), xs2.max() + 1, ys2.min(), min(H, ys2.max() + 1)
        rgba = np.dstack([c, alpha])[by0:by1, bx0:bx1]
        spr = Image.fromarray(rgba, 'RGBA')
        k = TARGET_H / 760.0                       # 시트 속 인물 키 ≈ 760px 기준으로 같은 비율로 줄임
        spr = spr.resize((max(1, int(spr.width * k)), max(1, int(spr.height * k))), Image.LANCZOS)
        name = f'{sheet}_{dname}'
        spr.save(os.path.join(OUT, name + '.webp'), quality=90, method=6)
        meta[name] = {'w': spr.width, 'h': spr.height, 'ax': round((cx - bx0) * k, 1), 'ay': round((cy - by0) * k, 1)}
        dbg = c.copy(); dbg[keep == 0] = (dbg[keep == 0] * 0.25).astype(np.uint8); cv2.circle(dbg, (int(cx), int(cy)), 8, (255, 0, 0), -1)
        Image.fromarray(dbg).resize((W // 2, H // 2)).save(os.path.join(DBG, name + '.png'))
        print(name, meta[name])
with open(os.path.join(ROOT, 'src', 'hero_art.js'), 'w') as f:
    f.write('// 자동 생성: art/cut_hero.py + art/cut_hero_move.py\nconst HERO_ART = ' + json.dumps(meta) + ';\n')
