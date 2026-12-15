# 서막~1막 그림 맵 7장 + 1막 건물 3채 → media/maps/*.webp, src/maps_art.js
# 실행: python3 art/make_maps.py  (hero-chronicle 폴더에서)
# 좌표는 모두 "그림 픽셀" 기준. 그림 1px = 화면 1px (S=1), 타일 1칸 = 그림 64×32px.
import json, os
import numpy as np
import cv2
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
SRC = os.path.join(HERE, 'maps')
OUT_IMG = os.path.join(ROOT, 'media', 'maps')
DEBUG = os.path.join(SRC, '_debug')
os.makedirs(OUT_IMG, exist_ok=True); os.makedirs(DEBUG, exist_ok=True)
S = 1.0
CELL = 8


class Art:
    def __init__(self, key):
        self.key = key
        self.im = Image.open(os.path.join(SRC, f'src_{key}.webp')).convert('RGB')
        self.iw, self.ih = self.im.size
        self.U0 = self.iw / 2; self.V0 = -(self.iw / 2) / 2   # 그림 왼쪽·오른쪽 위 모서리가 월드 0 이 되도록
        self.HW, self.HH = 32 / S, 16 / S
        a = -self.U0 / self.HW; b = (self.ih - self.V0) / self.HH
        self.w = self.h = int(np.ceil((b - a) / 2)) + 2
        self.walk = Image.new('L', (self.iw, self.ih), 0); self.d = ImageDraw.Draw(self.walk)
        self.pts = {}; self.spawns = []; self.uniques = []; self.bld = []

    def W(self, u, v):
        a = (u - self.U0) / self.HW; b = (v - self.V0) / self.HH
        return [round((a + b) / 2, 3), round((b - a) / 2, 3)]

    # 걸을 수 있는 곳(255) / 막힌 곳(0)
    def poly(self, pts, ok=True): self.d.polygon(pts, fill=255 if ok else 0)
    def line(self, pts, w, ok=True): self.d.line(pts, fill=255 if ok else 0, width=w, joint='curve'); [self.ell(x, y, w / 2, w / 2, ok) for x, y in pts]
    def ell(self, x, y, rx, ry=None, ok=True): ry = ry or rx; self.d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=255 if ok else 0)
    def block(self, x, y, rx, ry=None): self.ell(x, y, rx, ry, False)

    def pt(self, name, u, v): self.pts[name] = self.W(u, v)
    def spawn(self, type, u, v, r, n): x, y = self.W(u, v); self.spawns.append({'type': type, 'x': x, 'y': y, 'r': r, 'n': n})
    def unique(self, type, u, v): x, y = self.W(u, v); self.uniques.append({'type': type, 'x': x, 'y': y})

    def export(self):
        m = np.array(self.walk) > 127
        # 그림 테두리 1칸은 늘 막음
        m[:10, :] = m[-10:, :] = False; m[:, :10] = m[:, -10:] = False
        Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(DEBUG, f'{self.key}_walk.png'))
        small = np.array(Image.fromarray((m * 255).astype(np.uint8)).resize((self.iw // CELL, self.ih // CELL), Image.BILINEAR)) > 110
        blocked = (~small).flatten().astype(np.uint8)
        rle = []; cur = 0; n = 0
        for v in blocked:
            if v == cur: n += 1
            else: rle.append(n); cur = v; n = 1
        rle.append(n)
        self.im.save(os.path.join(OUT_IMG, f'{self.key}.webp'), quality=84, method=6)
        # 확인용 겹친 그림
        ov = np.array(self.im).copy(); ov[~m] = (ov[~m] * 0.45).astype(np.uint8); ov[m, 0] = np.minimum(255, ov[m, 0].astype(int) + 50)
        oi = Image.fromarray(ov); dd = ImageDraw.Draw(oi)
        for k, (x, y) in self.pts.items():
            u = self.U0 + (x - y) * self.HW; v = self.V0 + (x + y) * self.HH
            dd.ellipse((u - 12, v - 12, u + 12, v + 12), fill=(0, 200, 255)); dd.text((u + 14, v - 10), k, fill=(255, 255, 255), font_size=26, stroke_width=3, stroke_fill=(0, 0, 0))
        for s in self.spawns + self.uniques:
            u = self.U0 + (s['x'] - s['y']) * self.HW; v = self.V0 + (s['x'] + s['y']) * self.HH
            dd.ellipse((u - 9, v - 9, u + 9, v + 9), fill=(255, 60, 60)); dd.text((u + 10, v), s['type'], fill=(255, 220, 220), font_size=22, stroke_width=3, stroke_fill=(0, 0, 0))
        oi.resize((self.iw // 2, self.ih // 2)).save(os.path.join(DEBUG, f'{self.key}_ov.png'))
        return {'img': f'media/maps/{self.key}.webp', 'S': S, 'U0': self.U0, 'V0': self.V0, 'iw': self.iw, 'ih': self.ih, 'w': self.w, 'h': self.h,
                'mask': {'w': self.iw // CELL, 'h': self.ih // CELL, 'cell': CELL, 'rle': rle},
                'pts': self.pts, 'spawns': self.spawns, 'uniques': self.uniques, 'bld': self.bld}


MAPS = {}

# ===================== 서막 · 햇살 들판 =====================
A = Art('field')
A.poly([(0, 690), (150, 660), (330, 560), (420, 450), (520, 330), (600, 210), (800, 190), (980, 240), (1160, 250), (1240, 170), (1400, 110),
        (1560, 80), (1700, 140), (1900, 140), (2000, 180), (2100, 260), (2100, 450), (2300, 470), (2420, 560), (2380, 760), (2420, 900),
        (2600, 1150), (2480, 1260), (2200, 1220), (2050, 1200), (1900, 1170), (1650, 1160), (1520, 1230), (1420, 1250), (1300, 1300), (1100, 1300),
        (900, 1260), (700, 1260), (500, 1210), (300, 1160), (150, 1060), (80, 900), (0, 800)])
A.poly([(1500, 1180), (1640, 1240), (1760, 1340), (1700, 1400), (1620, 1380), (1480, 1260)])      # 동굴 입구 길
# 고블린 진지 울타리 (아래 왼쪽 틈 = 진지 입구, 맨 위 틈 = 그롬의 진영 문)
A.line([(1180, 320), (1200, 450), (1260, 560), (1380, 620), (1430, 650)], 44, False)
A.line([(1180, 320), (1300, 240), (1440, 180), (1560, 140), (1700, 125)], 44, False)
A.line([(1890, 130), (2000, 180), (2100, 300), (2110, 480)], 44, False)
A.line([(1560, 610), (1700, 650), (1980, 630), (2010, 560), (2110, 480)], 44, False)
A.block(1360, 400, 85, 55); A.block(1500, 280, 80, 55); A.block(1970, 390, 90, 60); A.block(1880, 530, 95, 60)   # 천막
A.block(1660, 440, 70, 42)                                                                                      # 모닥불
A.block(720, 1070, 260, 110); A.block(560, 1010, 90, 60)                                                         # 연못
A.line([(1820, 690), (1880, 780), (1930, 845)], 80, False); A.line([(2070, 905), (2250, 940), (2450, 1015), (2720, 1080)], 90, False)  # 개울(다리는 열어 둠)
A.block(810, 470, 120, 110); A.block(760, 620, 60, 35); A.block(250, 640, 25, 18)                                 # 나무·바위·표지판
A.pt('start', 160, 745); A.pt('town', 30, 745); A.pt('in_town', 160, 745)
A.pt('cave', 1700, 1350); A.pt('in_cave', 1560, 1230)
A.pt('arena', 1795, 175); A.pt('in_arena', 1790, 270)
for t, u, v, r, n in [('slime', 520, 860, 4, 6), ('slime', 380, 980, 3, 4), ('pslime', 700, 1220, 3, 5), ('dog', 950, 420, 4, 5), ('dog', 1050, 1150, 4, 4),
                      ('mush', 1120, 1000, 3, 5), ('mush', 2250, 1120, 3, 4), ('gob', 2230, 620, 3, 5), ('gobA', 2250, 820, 2, 3), ('gob', 2050, 1100, 3, 4),
                      ('gobW', 1560, 400, 2, 4), ('gobS', 1800, 330, 2, 3), ('gobW', 1720, 560, 2, 2)]:
    A.spawn(t, u, v, r, n)
MAPS['field'] = A.export()

# ===================== 서막 · 이끼 동굴 (밝기로 바닥을 찾고 연결 통로를 덧그림) =====================
A = Art('cave')
g = cv2.GaussianBlur(cv2.cvtColor(np.array(A.im), cv2.COLOR_RGB2GRAY), (15, 15), 0)
floor = cv2.erode((g > 28).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (91, 91)))
A.walk.paste(Image.fromarray(floor * 255)); A.d = ImageDraw.Draw(A.walk)
A.ell(130, 110, 120, 80)                                                    # 바깥 빛이 드는 입구
A.line([(130, 110), (330, 330)], 110)
for seg in [[(560, 430), (780, 560)], [(640, 920), (820, 1060)], [(1080, 1080), (1220, 960)],
            [(1300, 900), (1480, 760)], [(1560, 760), (1720, 960), (1880, 1060)]]:
    A.line(seg, 100)
A.block(2270, 1050, 110, 60)                                                  # 점액 웅덩이 한가운데
A.pt('start', 330, 330); A.pt('field', 120, 100); A.pt('in_field', 330, 330)
for t, u, v, r, n in [('bat', 900, 580, 3, 4), ('mslime', 450, 860, 3, 4), ('bat', 880, 1150, 3, 3), ('golem', 880, 1150, 3, 2),
                      ('mslime', 1300, 950, 2, 4), ('golem', 1650, 650, 3, 2), ('bat', 1650, 650, 3, 2), ('golem', 1950, 1250, 3, 3), ('bat', 2100, 1200, 3, 2)]:
    A.spawn(t, u, v, r, n)
A.unique('batChief', 1680, 640); A.unique('kingSlime', 2200, 1220)
MAPS['cave'] = A.export()

# ===================== 서막 보스 · 그롬의 진영 =====================
A = Art('arena')
A.ell(1360, 770, 640, 330)
A.poly([(1250, 1000), (1470, 1000), (1470, 1500), (1250, 1500)])
A.pt('start', 1360, 1180); A.pt('field', 1360, 1430); A.pt('in_field', 1360, 1180)
A.unique('grom', 1360, 620)
MAPS['arena'] = A.export()

# ===================== 1막 · 요정 마을 리오스 =====================
A = Art('alfhub')
A.poly([(220, 250), (700, 200), (1100, 170), (1500, 150), (1900, 200), (2200, 280), (2350, 450), (2480, 560), (2710, 640), (2710, 800), (2520, 820),
        (2480, 950), (2400, 1250), (2100, 1350), (1700, 1420), (1560, 1500), (1130, 1500), (1000, 1400), (700, 1400), (300, 1350), (150, 1150),
        (120, 800), (150, 600), (180, 400)])
A.poly([(220, 1000), (500, 930), (900, 1000), (1000, 1150), (950, 1300), (600, 1330), (250, 1250)], False)   # 연못
A.block(1340, 735, 235, 130)                                                                               # 빛의 수정 분수
A.block(1050, 1365, 70, 45); A.block(1630, 1365, 70, 45)                                                  # 비프로스트 기둥
PLOTS = {  # 건물 부지 (왼쪽, 위, 오른쪽, 아래 꼭짓점)
    'guard': [(710, 270), (1020, 180), (1390, 370), (1080, 480)],
    'shop': [(1570, 440), (1840, 290), (2280, 520), (1960, 660)],
    'pavilion': [(1620, 1090), (1900, 920), (2340, 1100), (2000, 1320)],
}
for p in PLOTS.values(): A.poly(p, False)
A.pt('start', 1340, 1180); A.pt('town', 1340, 1340); A.pt('in_town', 1340, 1180)
A.pt('alffield', 2600, 735); A.pt('in_field', 2400, 745)
A.pt('elara', 1090, 560); A.pt('fio', 1700, 615); A.pt('bard', 1560, 1130)
# 건물 시트 자르기 → 부지 위에 얹기
sheet = Image.open(os.path.join(SRC, 'src_bld_alf.webp')).convert('RGB'); sa = np.array(sheet)
fg = (sa.max(axis=2) > 22).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
comps = sorted([i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 40000], key=lambda i: st[i, cv2.CC_STAT_LEFT])
for key, ci in zip(['guard', 'shop', 'pavilion'], comps):
    x, y, w, h = st[ci, :4]
    sub = sa[y:y + h, x:x + w]; al = (lab[y:y + h, x:x + w] == ci)
    al = cv2.dilate(al.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & (sub.max(axis=2) > 10)
    alpha = cv2.GaussianBlur((al * 255).astype(np.uint8), (3, 3), 0)
    rgba = np.dstack([sub, alpha]); spr = Image.fromarray(rgba, 'RGBA')
    ys, xs = np.where(al); low = ys > h * 0.6
    sl, sr = xs[low].min(), xs[low].max(); by = ys.max(); bx = xs[ys > by - 6].mean()
    L, T_, R, B = PLOTS[key]
    k = (R[0] - L[0]) / (sr - sl) * {'guard': 0.96, 'shop': 0.96, 'pavilion': 0.62}[key]   # 정자는 뒤쪽 길을 가리지 않게 작게
    u = B[0] - bx * k; v = B[1] + 10 - by * k
    spr.save(os.path.join(OUT_IMG, f'b_alf_{key}.webp'), quality=88, method=6)
    cx = sum(p[0] for p in PLOTS[key]) / 4; cy = sum(p[1] for p in PLOTS[key]) / 4
    wx, wy = A.W(cx, cy)
    A.bld.append({'key': f'media/maps/b_alf_{key}.webp', 'u': round(float(u), 1), 'v': round(float(v), 1), 'k': round(float(k), 4), 'sort': round(wx + wy, 2), 'smoke': [], 'sign': None})
    print('bld', key, (w, h), 'k=%.3f' % k)
MAPS['alfhub'] = A.export()

# ===================== 1막 · 빛꽃 들판 =====================
A = Art('alffield')
A.poly([(0, 700), (120, 640), (180, 470), (140, 340), (260, 200), (480, 170), (700, 230), (860, 240), (1000, 330), (1150, 400), (1400, 430),
        (1450, 300), (1580, 240), (1720, 240), (1720, 400), (1700, 520), (1900, 560), (2100, 520), (2400, 560), (2440, 700), (2400, 820),
        (2500, 950), (2560, 1100), (2450, 1250), (2400, 1350), (2000, 1380), (1700, 1320), (1450, 1300), (1400, 1460), (1240, 1460),
        (1180, 1300), (900, 1330), (600, 1340), (300, 1320), (100, 1250), (60, 1100), (0, 950)])
A.block(890, 410, 210, 90); A.block(560, 1120, 330, 130); A.block(2200, 1265, 270, 110)                         # 호수 3곳
for u, v in [(1720, 600), (2000, 540), (2270, 600), (2390, 770), (2280, 940), (2000, 1000), (1730, 950), (1610, 770)]:
    A.block(u, v + 20, 55, 32)                                                                                   # 금빛 수정 받침
for u, v, r in [(1270, 700, 45), (860, 630, 40), (900, 930, 70), (1000, 990, 45), (1560, 1090, 80), (1680, 1120, 40), (440, 560, 60), (800, 1260, 60)]:
    A.block(u, v, r, r * 0.6)                                                                                    # 기둥·폐허·나무
A.pt('start', 170, 770); A.pt('alfhub', 30, 770); A.pt('in_hub', 170, 770)
A.pt('thorn', 1320, 1415); A.pt('in_thorn', 1310, 1250)
A.pt('alfarena', 1650, 270); A.pt('in_arena', 1590, 480)
for t, u, v, r, n in [('fslime', 600, 850, 4, 6), ('fslime', 850, 1220, 3, 5), ('fslime', 300, 1000, 3, 4), ('lightbat', 600, 420, 3, 5), ('lightbat', 1280, 520, 3, 4),
                      ('deer', 1150, 1100, 3, 5), ('deer', 2380, 1080, 3, 4), ('vine', 1500, 1180, 2, 4), ('vine', 2330, 800, 2, 3),
                      ('shade', 420, 330, 3, 4), ('shade', 1550, 430, 2, 3)]:
    A.spawn(t, u, v, r, n)
A.unique('mothQueen', 2000, 770)
MAPS['alffield'] = A.export()

# ===================== 1막 · 가시덩굴 숲 (길을 따라 손으로 그림) =====================
A = Art('thorn')
A.ell(280, 230, 260, 190); A.ell(560, 430, 230, 150)
A.line([(560, 400), (750, 330), (1000, 280), (1250, 300), (1450, 350), (1700, 380), (1950, 350), (2250, 380)], 140)
A.line([(1950, 380), (1950, 600), (1900, 800), (1800, 950)], 130)
A.line([(600, 480), (780, 650), (950, 760), (1150, 850), (1350, 900), (1550, 880), (1750, 950)], 140)
A.line([(450, 560), (330, 760), (250, 960), (320, 1100), (560, 1060), (760, 1160), (1000, 1260), (1250, 1160), (1420, 1050), (1550, 900)], 130)
A.line([(1750, 950), (1950, 1050), (2100, 1150)], 140)
A.ell(2250, 1200, 380, 210)
A.block(2140, 1000, 110, 70)                                                   # 거대 가시 고목 밑동
A.pt('start', 300, 300); A.pt('alffield', 150, 130); A.pt('in_field', 300, 300)
for t, u, v, r, n in [('vine', 950, 300, 3, 4), ('shade', 300, 1000, 2, 3), ('thornGolem', 1000, 800, 3, 3), ('vine', 1100, 1220, 2, 2),
                      ('shade', 1700, 380, 3, 4), ('thornGolem', 1500, 900, 3, 3), ('vine', 1950, 650, 2, 3), ('shade', 700, 1130, 2, 2)]:
    A.spawn(t, u, v, r, n)
A.unique('thornGuard', 2260, 1210)
MAPS['thorn'] = A.export()

# ===================== 1막 보스 · 빛의 전당 수련장 =====================
A = Art('alfarena')
A.ell(1360, 720, 760, 340)
A.poly([(1240, 1000), (1480, 1000), (1480, 1500), (1240, 1500)])
A.pt('start', 1360, 1150); A.pt('alffield', 1360, 1430); A.pt('in_field', 1360, 1150)
A.unique('elfCaptain', 1360, 560); A.unique('elfguard', 1100, 640); A.unique('elfguard', 1620, 640)
MAPS['alfarena'] = A.export()

# ---------- 연결 검사: 시작점에서 모든 지점·스폰에 걸어서 갈 수 있는지 ----------
for key, M in MAPS.items():
    mk = M['mask']; a = np.zeros(mk['w'] * mk['h'], np.uint8); p = 0; v = 0
    for n_ in mk['rle']:
        if v: a[p:p + n_] = 1
        p += n_; v ^= 1
    blocked = a.reshape(mk['h'], mk['w'])
    def cell(x, y):
        u = M['U0'] + (x - y) * 32 / S; vv = M['V0'] + (x + y) * 16 / S
        return int(vv // CELL), int(u // CELL)
    n_, lab = cv2.connectedComponents((1 - blocked).astype(np.uint8), connectivity=8)
    s0 = lab[cell(*M['pts']['start'])]
    bad = []
    for name, (x, y) in M['pts'].items():
        r, c = cell(x, y)
        if not (0 <= r < mk['h'] and 0 <= c < mk['w']) or lab[r, c] != s0: bad.append(name)
    for s in M['spawns'] + M['uniques']:
        if lab[cell(s['x'], s['y'])] != s0: bad.append(s['type'])
    print(key, 'w', M['w'], 'blocked %.0f%%' % (blocked.mean() * 100), 'start-component=', s0, 'unreachable:', bad)

with open(os.path.join(ROOT, 'src', 'maps_art.js'), 'w') as f:
    f.write('// 자동 생성: art/make_maps.py — 직접 고치지 마세요\n')
    f.write('const MAP_ART = ' + json.dumps(MAPS, ensure_ascii=False) + ';\n')
print('maps_art.js', os.path.getsize(os.path.join(ROOT, 'src', 'maps_art.js')) // 1024, 'KB')
