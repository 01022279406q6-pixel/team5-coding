"""v1.09 전직 창 원화 자르기: art/ui_v109/job1.webp (2000x1125) → media/ui/jp_*.webp (틀 · 제목 판 · 카드 · 메달 5 · 빈 메달 틀 · 단추 · 별)"""
import cv2, numpy as np, sys
from PIL import Image, ImageDraw
A = np.array(Image.open('art/ui_v109/job1.webp').convert('RGB')).astype(np.float32); O = 'media/ui/jp_'
def poly(size, shapes, ss=4):
    m = Image.new('L', (size[0] * ss, size[1] * ss), 0); d = ImageDraw.Draw(m)
    for P in shapes: d.polygon([(x * ss, y * ss) for x, y in P], fill=255)
    return np.array(m.resize(size, Image.LANCZOS)).astype(np.float32)
def save(a, al, n):
    im = Image.fromarray(np.dstack([a, al]).clip(0, 255).astype(np.uint8), 'RGBA'); im.save(O + n + '.webp', quality=92, method=6); return im
def wipe(a, x0, x1, y0, y1, w=10):   # 글자 자리: 양옆 깨끗한 열 사이를 이어서 채움
    q = a[y0:y1].copy(); L, R = q[:, x0 - w:x0].mean(1), q[:, x1:x1 + w].mean(1); t = np.linspace(0, 1, x1 - x0)[None, :, None]; q[:, x0:x1] = L[:, None] * (1 - t) + R[:, None] * t; a[y0:y1] = q
# --- 큰 틀: 왼쪽 절반만 쓰고 오른쪽은 뒤집음 (9조각: 위 225 · 옆 275 · 아래 141)
X, Y, SW, ST, SB = 46, 51, 275, 225, 141; W, H, MID = 1200, 800, 650
def row(y0, y1): return A[y0:y1, X:X + SW].copy(), A[y0:y1, X + SW + 20:X + SW + 295].copy()
f = np.zeros((H, W, 3), np.float32)
def put(ya, yb, L, M):
    h = yb - ya; m = np.concatenate([M, M[:, ::-1]], 1); m = cv2.resize(m, (MID, h), interpolation=cv2.INTER_AREA); f[ya:yb] = np.concatenate([L, m, L[:, ::-1]], 1)
L, M = row(Y, Y + ST); k = 258 - Y; L[k + 4:, 98 - X:] = L[k:k + 1, 98 - X:]
for i in range(148, ST): M[i] = L[i, -8:].mean(0)   # 안내 글이 걸친 줄은 깨끗한 어두운 바탕으로
put(0, ST, L, M)
L, M = row(1096 - SB, 1096); put(H - SB, H, L, M)
hh = H - SB - ST; edge = cv2.resize(A[300:930, X:98], (98 - X, hh), interpolation=cv2.INTER_AREA); c0, c1 = f[ST - 1, 98 - X:W // 2], f[H - SB, 98 - X:W // 2]; c0, c1 = cv2.GaussianBlur(c0[None], (0, 0), 20)[0], cv2.GaussianBlur(c1[None], (0, 0), 20)[0]
t = np.linspace(0, 1, hh)[:, None, None]; inn = c0[None] * (1 - t) + c1[None] * t; half = np.concatenate([edge, inn], 1); f[ST:H - SB] = np.concatenate([half, half[:, ::-1]], 1)
g = lambda P, dy=0: [(x - X, y - Y + dy) for x, y in P]; dB = H - (1096 - Y); tl, bl = g([(46, 55), (50, 51), (141, 51), (120, 90), (52, 150), (46, 150)]), g([(46, 999), (60, 1009), (140, 1096), (50, 1096), (46, 1091)], dB)
mir = lambda P: [(W - x, y) for x, y in P]
save(f, poly((W, H), [[(5, 3), (W - 5, 3), (W - 5, H - 7), (5, H - 7)], tl, bl, mir(tl), mir(bl)]), 'frame')
# --- 제목 판
x0, y0, x1, y1 = 600, 26, 1400, 192; a = A.copy(); wipe(a, 845, 1155, 92, 172); p = a[y0:y1, x0:x1]; w, h = x1 - x0, y1 - y0
cr = [(910, 56), (912, 49), (924, 49), (944, 40), (962, 44), (984, 38), (1000, 27)]; cr = cr + [(2000 - x, y) for x, y in cr[::-1]]
al = np.maximum(poly((w, h), [[(x - x0, y - y0) for x, y in cr]]), poly((w, h), [[(0, 55 - y0), (w, 55 - y0), (w, 181 - y0), (780, 181 - y0), (650, 190 - y0), (150, 190 - y0), (20, 181 - y0), (0, 181 - y0)]]))
fe = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / 18, 0, 1); save(p, al * fe[None], 'title')
# --- 카드
c = A[271:901, 101:443].copy(); h, w = c.shape[:2]; v = c[:, 13:22].mean(1); v[:50] = c[:50, 55:75].mean(1); v[-50:] = c[-50:, 55:75].mean(1); v[:14] = v[14]; v[-14:] = v[-15]; v = cv2.GaussianBlur(v[:, None], (1, 61), 0).reshape(h, 1, 3); fill = np.repeat(v, w, 1); m = np.zeros((h, w), np.float32); m[12:-12, 14:-14] = 1
for yy, xx in ((0, 0), (0, w - 48), (h - 48, 0), (h - 48, w - 48)): m[yy:yy + 48, xx:xx + 48] = 0
m = cv2.GaussianBlur(m, (0, 0), 1.5)[..., None]; c = c * (1 - m) + fill * m; save(c, poly((w, h), [[(6, 1), (w - 6, 1), (w - 1, 6), (w - 1, h - 6), (w - 6, h - 1), (6, h - 1), (1, h - 6), (1, 6)]]), 'card')
# --- 메달
def medal(cx, cy, r0=0):
    R = 88; q = A[cy - R:cy + R, cx - R:cx + R].copy(); S = []
    S.append([(R + 73.5 * np.cos(i / 60 * np.pi), R + 73.5 * np.sin(i / 60 * np.pi)) for i in range(120)])
    for i in range(8): an = i * np.pi / 4; S.append([(R + r * np.cos(an + d), R + r * np.sin(an + d)) for r, d in ((70, -.13), (84.5, 0), (70, .13))])
    al = poly((2 * R, 2 * R), S)
    if r0: yy, xx = np.mgrid[0:2 * R, 0:2 * R]; al *= np.clip(np.hypot(xx - R + .5, yy - R + .5) - r0, 0, 1)
    return q, al
for n, cx in zip(('warrior', 'mage', 'assassin', 'archer', 'fighter'), (272, 636, 1000, 1364, 1727)): save(*medal(cx, 377), n)
save(*medal(272, 377, 58), 'ring')
# --- 단추 · 별
a = A.copy(); wipe(a, 886, 1114, 988, 1037, 8); bx, by = 828, 975; q = [(829, 1012), (846, 991), (855, 976), (1146, 976), (1155, 991), (1171, 1012), (1155, 1031), (1146, 1048), (855, 1048), (846, 1031)]; save(a[by:1049, bx:1172], poly((344, 74), [[(x - bx, y - by) for x, y in q]]), 'btn')
c = A[98:166, 854:922].astype(np.uint8); big = cv2.resize(c, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC); m = np.zeros(big.shape[:2], np.uint8); cv2.grabCut(big[..., ::-1].copy(), m, (16, 16, big.shape[1] - 32, big.shape[0] - 32), np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_RECT); al = cv2.GaussianBlur(((m == 1) | (m == 3)).astype(np.float32) * 255, (0, 0), 2)
save(big.astype(np.float32), al, 'star')
if len(sys.argv) > 1:
    o = Image.new('RGB', (1900, 1150), (70, 110, 90)); z = lambda n, x, y: o.paste(Image.open(O + n + '.webp'), (x, y), Image.open(O + n + '.webp')); z('frame', 10, 10); z('title', 210, 830); z('card', 1230, 10); z('btn', 1230, 660); z('star', 1600, 660)
    for i, n in enumerate(('warrior', 'mage', 'assassin', 'archer', 'fighter', 'ring')): z(n, 1600 + (i % 2) * 140 - 20, 10 + (i // 2) * 190)
    o.save(sys.argv[1])
