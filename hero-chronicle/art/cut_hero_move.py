# 용사(초보자) 남/여 이동 시트(걷기·뛰기 × 왼발/오른발 × 4방향) → 스프라이트
# 실행: python3 art/cut_hero_move.py  (cut_hero.py 다음에)  → media/hero/*.webp + src/hero_art.js 에 합침
# 시트: 1500×2000, 4줄(걷기 왼발 / 걷기 오른발 / 뛰기 왼발 / 뛰기 오른발) × 4칸(전면/후면/측면 좌/측면 우)
import json, os, re
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
SES_G = new_session('isnet-general-use')   # 방패·무기까지 잘 잡음 (받침이 남기도 함)
SES_A = new_session('isnet-anime')         # 받침은 깨끗이 지움 (방패가 흐려지기도 함)
UP = 3                                      # 칸이 작아서 3배로 키운 뒤 배경 제거
def rb(c, ses):
    im = Image.fromarray(c); big = im.resize((im.width * UP, im.height * UP), Image.LANCZOS)
    return np.array(remove(big, session=ses).resize(im.size, Image.LANCZOS))[..., 3]
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
OUT = os.path.join(ROOT, 'media', 'hero'); DBG = os.path.join(HERE, 'hero', '_debug')
os.makedirs(DBG, exist_ok=True)
JS = os.path.join(ROOT, 'src', 'hero_art.js')
meta = json.loads(re.search(r'= (\{.*\});', open(JS, encoding='utf-8').read()).group(1))
DIRS = ['front', 'back', 'left', 'right']
POSES = ['walk1', 'walk2', 'run1', 'run2']
SHEET = {  # 그림이 있는 줄(y)과 칸(x) 범위 — 글자 줄은 빼고
    'm': {'rows': [(264, 577), (711, 1025), (1159, 1472), (1608, 1921)], 'cols': [(125, 344), (469, 688), (812, 1031), (1156, 1375)]},
    'f': {'rows': [(268, 583), (717, 1031), (1167, 1477), (1613, 1923)], 'cols': [(99, 321), (459, 681), (819, 1041), (1179, 1401)]},
}
for g, S in SHEET.items():
    im = np.array(Image.open(os.path.join(HERE, 'hero', f'src_{g}_move.webp')).convert('RGB'))
    cut = {}
    for (y0, y1), pose in zip(S['rows'], POSES):
        for (x0, x1), d in zip(S['cols'], DIRS):
            X0, X1, Y0, Y1 = x0 - 12, x1 + 3, y0 - 8, y1 + 6
            c = im[Y0:Y1, X0:X1].copy(); H, W = c.shape[:2]
            nb = c.max(axis=2) > 30
            ys, xs = np.where(nb)
            low = ys > H * 0.62
            xl = xs[low].min(); xr = xs[low].max()
            yl = ys[low][xs[low] == xl].mean(); yr = ys[low][xs[low] == xr].mean()
            cx = (xl + xr) / 2; cy = (yl + yr) / 2          # 받침 윗면 중심 = 발 기준점
            half = (xr - xl) / 2
            tile = np.zeros((H, W), np.uint8)   # 받침(윗면 + 옆면) 영역: 여기서는 anime 결과만 씀
            cv2.fillPoly(tile, [np.array([[xl - 4, yl], [cx, cy - half / 2 - 4], [xr + 4, yr], [xr + 4, yr + 40], [cx, cy + half / 2 + 40], [xl - 4, yl + 40]], np.int32)], 1)
            ag, aa = rb(c, SES_G), rb(c, SES_A)
            al = np.where(tile == 1, aa, np.maximum(ag, aa)).astype(np.uint8)
            tin = tile == 1
            if (aa[tin] > 128).mean() > 0.3 and (ag[tin] > 128).mean() < (aa[tin] > 128).mean():   # anime 가 받침을 남겼으면 general 결과로
                al = np.where(tin, ag, al).astype(np.uint8)
            print('  tile kept', round(float((al[tin] > 128).mean()), 2))
            fg = cv2.morphologyEx((al > 128).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))   # 가는 줄무늬 제거
            n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
            keep = np.zeros_like(fg)
            if n > 1:
                big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
                for i in range(1, n):
                    if st[i, cv2.CC_STAT_AREA] > 250 or i == big: keep[lab == i] = 1
            keep = cv2.dilate(keep, np.ones((3, 3), np.uint8))
            alpha = np.where(keep > 0, al, 0).astype(np.uint8); alpha[alpha < 24] = 0
            ys2, xs2 = np.where(alpha > 0)
            cut[(pose, d)] = (c, alpha, (xs2.min(), xs2.max() + 1, ys2.min(), ys2.max() + 1), cx, cy)
    # 크기: 걷기 그림의 키를 대기 그림 키에 맞춤 (한 시트 안에서는 같은 배율)
    hw = np.median([cut[('walk1', d)][2][3] - cut[('walk1', d)][2][2] for d in DIRS])
    hi = np.median([meta[f'{g}_idle_{d}']['h'] for d in DIRS])
    k = hi / hw
    for (pose, d), (c, alpha, (bx0, bx1, by0, by1), cx, cy) in cut.items():
        rgba = np.dstack([c, alpha])[by0:by1, bx0:bx1]
        spr = Image.fromarray(rgba, 'RGBA')
        spr = spr.resize((max(1, round(spr.width * k)), max(1, round(spr.height * k))), Image.LANCZOS)
        name = f'{g}_{pose}_{d}'
        spr.save(os.path.join(OUT, name + '.webp'), quality=90, method=6)
        meta[name] = {'w': spr.width, 'h': spr.height, 'ax': round(float((cx - bx0) * k), 1), 'ay': round(float((cy - by0) * k), 1)}
        dbg = c.copy(); dbg[alpha == 0] = (dbg[alpha == 0] * 0.25).astype(np.uint8); cv2.circle(dbg, (int(cx), int(cy)), 4, (255, 0, 0), -1)
        Image.fromarray(dbg).save(os.path.join(DBG, name + '.png'))
        print(name, meta[name])
with open(JS, 'w', encoding='utf-8') as f:
    f.write('// 자동 생성: art/cut_hero.py + art/cut_hero_move.py\nconst HERO_ART = ' + json.dumps(meta) + ';\n')
