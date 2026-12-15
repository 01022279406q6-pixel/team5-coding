# 서막 마을 아트 → src/assets.js 생성
# 입력: art/town_clean.png (NPC 1명 지운 마을 그림), art/b_*.png (건물), art/n_*.png (NPC)
# 실행: python3 art/make_assets.py  (hero-chronicle 폴더에서)
import base64, io, json, os
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'src', 'assets.js')

S = 0.85                       # 그림 1px → 화면 0.85px (타일 64px = 그림 75.3px)
HWi, HHi = 32 / S, 16 / S
FX, FY = 992, 560              # 분수 중심(그림 좌표) = 월드 (25, 25)
U0, V0 = FX, FY - 50 * HHi
MAPW = MAPH = 52


def to_world(u, v):
    a = (u - U0) / HWi; b = (v - V0) / HHi
    return round((a + b) / 2, 3), round((b - a) / 2, 3)


def webp_uri(img, q=86):
    buf = io.BytesIO(); img.save(buf, 'WEBP', quality=q, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()


town = Image.open(os.path.join(HERE, 'town_clean.png')).convert('RGB')
IW, IH = town.size

# ---------- 충돌 마스크 (그림 좌표로 그린 뒤 4px 격자로 줄임) ----------
mask = Image.new('L', (IW, IH), 0); d = ImageDraw.Draw(mask)
P = lambda pts: d.polygon(pts, fill=255)
L = lambda pts, w=26: d.line(pts, fill=255, width=w, joint='curve')
C = lambda x, y, rx, ry=None: d.ellipse((x - rx, y - (ry or rx), x + rx, y + (ry or rx)), fill=255)
# 숲 · 테두리
P([(0, 0), (600, 0), (560, 90), (430, 150), (300, 230), (170, 330), (60, 380), (0, 400)])
P([(1500, 0), (2000, 0), (2000, 410), (1890, 390), (1790, 240), (1620, 130), (1500, 70)])
P([(0, 690), (60, 690), (150, 790), (240, 900), (340, 1000), (440, 1125), (0, 1125)])
P([(1840, 830), (2000, 790), (2000, 1125), (1690, 1125), (1760, 1010)])
P([(1770, 600), (2000, 640), (2000, 770), (1800, 690)])                    # 오른쪽 돌담
P([(500, 1125), (560, 1090), (760, 1000), (870, 930), (900, 840), (930, 1125)])  # 아래 돌담 · 물통
# 울타리
L([(0, 445), (65, 455), (150, 465), (240, 480), (340, 492)])
L([(630, 70), (780, 165)])
L([(880, 5), (1000, 72), (1260, 0)])
L([(1565, 470), (1670, 470)])
L([(1735, 462), (1840, 450), (2000, 405)])
L([(0, 765), (80, 712), (160, 662), (250, 625)])
L([(1285, 1000), (1365, 1030), (1450, 1062), (1570, 1095)])
# 소품
C(1280, 150, 75, 55)       # 수레
C(785, 222, 40, 25); C(1130, 250, 35, 22); C(155, 455, 50, 30); C(160, 728, 45, 28); C(1855, 255, 40, 25); C(1250, 1080, 30)
C(1215, 360, 28); C(552, 662, 55, 38)         # 통
C(870, 290, 16); C(920, 905, 16)              # 표지판
P([(1680, 905), (1810, 870), (1830, 950), (1700, 990)])  # 널빤지
# 분수 · 석판
C(FX, FY + 5, 112, 62); P([(1090, 430), (1170, 430), (1180, 540), (1080, 540)])
# 건물 부지 (말뚝 마름모)
PLOTS = {
    'chief': [(210, 300), (520, 140), (810, 300), (495, 480)],
    'shop':  [(1175, 270), (1460, 120), (1775, 285), (1490, 460)],
    'smith': [(180, 790), (485, 650), (785, 795), (480, 975)],
    'hall':  [(1230, 810), (1535, 630), (1835, 785), (1535, 965)],
}
for pts in PLOTS.values(): P(pts)
# 그림 가장자리 (출구 두 곳은 포탈이 있으므로 막지 않아도 되지만 테두리는 막음)
d.rectangle((0, 0, IW, 18), fill=255); d.rectangle((0, IH - 18, IW, IH), fill=255)
d.rectangle((0, 0, 18, IH), fill=255); d.rectangle((IW - 18, 0, IW, IH), fill=255)
CELL = 4
mw, mh = IW // CELL, IH // CELL
small = np.array(mask.resize((mw, mh), Image.NEAREST)) > 127
flat = small.flatten().astype(np.uint8)
rle = []; cur = 0; n = 0
for v in flat:
    if v == cur: n += 1
    else: rle.append(n); cur = v; n = 1
rle.append(n)
mask.save(os.path.join(HERE, '_mask_debug.png'))

# ---------- 건물 배치: 스프라이트 바닥 마름모를 부지 돌판에 맞춤 ----------
STONE = {  # 돌판 마름모 (왼쪽, 오른쪽, 아래 꼭짓점)
    'chief': ((230, 345), (790, 330), (500, 470)),
    'shop':  ((1205, 320), (1755, 335), (1500, 455)),
    'smith': ((200, 840), (770, 840), (490, 965)),
    'hall':  ((1250, 830), (1810, 830), (1535, 970)),
}
SMOKE = {'chief': [(398, 40)], 'smith': [(212, 72)]}   # 원본 스프라이트 좌표의 굴뚝 끝
SIGN = {'chief': '촌장의 집', 'shop': '잡화점', 'smith': '대장간', 'hall': '전직의 전당'}
ASSET = {'town': webp_uri(town, 84)}
bld = []
for key, (Lp, Rp, Bp) in STONE.items():
    im = Image.open(os.path.join(HERE, f'b_{key}.png')).convert('RGBA'); a = np.array(im)[..., 3] > 40
    ys, xs = np.where(a); h = a.shape[0]
    low = ys > h * 0.55
    sl, sr = xs[low].min(), xs[low].max(); by = ys.max(); bx = xs[ys > by - 4].mean()
    k = (Rp[0] - Lp[0]) / (sr - sl) * 1.04
    u = Bp[0] - bx * k; v = Bp[1] + 6 - by * k
    pts = PLOTS[key]; cx = sum(p[0] for p in pts) / 4; cy = sum(p[1] for p in pts) / 4
    wx, wy = to_world(cx, cy)
    ASSET['b_' + key] = webp_uri(im, 88)
    bld.append({'key': 'b_' + key, 'u': round(u, 1), 'v': round(v, 1), 'k': round(k, 4), 'sort': round(wx + wy, 2),
                'smoke': [[round(u + sx * k, 1), round(v + sy * k, 1)] for sx, sy in SMOKE.get(key, [])],
                'sign': None, 'signAt': [round(Bp[0]), round(Bp[1] - 40)]})

# ---------- NPC (그림 속 그 자리에 그대로 겹쳐 그림) ----------
NPC_AT = {'chief': (568, 374), 'merchant': (1370, 368), 'smith': (668, 788), 'trainer': (1456, 886)}
npc = {}
for key, (x0, y0) in NPC_AT.items():
    im = Image.open(os.path.join(HERE, f'n_{key}.png')).convert('RGBA'); a = np.array(im)[..., 3] > 60
    ys, xs = np.where(a)
    fu = x0 + xs[ys > ys.max() - 6].mean(); fv = y0 + ys.max() - 3
    wx, wy = to_world(fu, fv)
    ASSET['n_' + key] = webp_uri(im, 90)
    npc[key] = {'key': 'n_' + key, 'u': x0, 'v': y0, 'h': int(ys.max() - ys.min()), 'x': wx, 'y': wy}

W = lambda u, v: list(to_world(u, v))
art = {
    'S': S, 'U0': round(U0, 3), 'V0': round(V0, 3), 'iw': IW, 'ih': IH, 'w': MAPW, 'h': MAPH,
    'mask': {'w': mw, 'h': mh, 'cell': CELL, 'rle': rle},
    'bld': bld, 'npc': npc,
    'stone': W(1132, 548), 'mina': W(880, 650), 'start': W(990, 705),
    'east': W(1968, 555), 'eastIn': W(1880, 560),
    'north': W(830, 38), 'northIn': W(850, 140),
}
with open(OUT, 'w') as f:
    f.write('// 자동 생성: art/make_assets.py — 직접 고치지 마세요\n')
    f.write('const ASSET_SRC = ' + json.dumps(ASSET) + ';\n')
    f.write('const TOWN_ART = ' + json.dumps(art, ensure_ascii=False) + ';\n')
print('assets.js', os.path.getsize(OUT) // 1024, 'KB')
print(json.dumps({k: v for k, v in art.items() if k not in ('mask',)}, ensure_ascii=False)[:1500])
