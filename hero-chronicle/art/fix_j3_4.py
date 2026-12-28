"""v0.96 아트 요청서 J3-4 원본 손보기: python3 art/fix_j3_4.py <원본 GIF 폴더> → art/hero/j3/*.webp
① 몽크 옆모습 대기: 왼쪽 · 오른쪽 칸이 바뀌어 온 것을 되돌림 ② 브롤러 전면: 불 · 번개 손이 동작마다 달라서 한쪽(불 = 화면 오른쪽)으로 거울 뒤집기
③ 몽크 옆모습 달리기: 머리(남 = 민머리, 여 = 검은 머리)를 대기 그림의 머리로 ④ 카게무샤 남 옆모습 달리기: 다른 인물이 와서 여자 달리기 몸 + 남자 머리"""
import os, sys, glob
import numpy as np, cv2
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hero', 'j3'); ONLY = sys.argv[2:]
def load(n):
    im = Image.open(f'{SRC}/job3_{n}.gif'); o = []
    for i in range(im.n_frames): im.seek(i); o.append(np.array(im.convert('RGB')))
    return o
def poly(P, soft=1.2):
    m = np.zeros((720, 640), np.uint8); cv2.fillPoly(m, [np.int32(P)], 255); return cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32) / 255
def track(L, i0, box):   # 기준 장면의 머리 상자를 다른 장면에서 찾음 → (dx, dy)
    x, y, w, h = box; t = L[i0][y:y + h, x:x + w]; o = []
    for f in L:
        r = cv2.matchTemplate(f[y - 45:y + h + 45, x - 60:x + w + 60], t, cv2.TM_CCOEFF_NORMED); _, v, _, p = cv2.minMaxLoc(r); o.append((p[0] - 60, p[1] - 45, v))
    print('  머리 찾기', [(a, b, round(v, 2)) for a, b, v in o][::4]); return o
def paste(f, head, mask, k, src, dst):   # head 의 src 점이 dst 로 가게, 배율 k
    M = np.float32([[k, 0, dst[0] - src[0] * k], [0, k, dst[1] - src[1] * k]]); h = cv2.warpAffine(head, M, (640, 720), flags=cv2.INTER_AREA); a = cv2.warpAffine(mask, M, (640, 720))[..., None]
    return (f * (1 - a) + h * a)
def both(L): return [np.hstack([f, f[:, ::-1]]) for f in L]
def z(P, o): return [(o[0] + x / 5, o[1] + y / 5) for x, y in P]   # 5배로 키운 그림에서 읽은 점
def white(f):
    m = ((f.min(axis=2) > 135)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(m[:330]); b = st[1:][st[1:, 4].argmax()]; return b[:4]
def fixed(n):
    F = load(n)
    if n in ('vajra_m_idle_side', 'vajra_f_idle_side'): return [np.hstack([f[:, 640:], f[:, :640]]) for f in F]
    if n in ('dualfist_m_idle_fb', 'dualfist_m_run_fb', 'dualfist_f_run_fb'): return [np.hstack([f[:, :640][:, ::-1], f[:, 640:]]) for f in F]
    if n == 'vajra_m_run_side':
        L = [f[:, :640] for f in F]; H = load('vajra_m_idle_side')[0][:, 640:]; o = (253, 158); r = (222, 160)
        m = poly(z([(195, 30), (480, 30), (530, 370), (500, 330), (478, 295), (440, 298), (375, 335), (330, 362), (300, 345), (255, 340), (195, 260)], o))
        T = track(L, 12, (262, 164, 60, 60)); R = []
        for f, (dx, dy, v) in zip(L, T):
            f = f.astype(np.float32); e = poly([(x + dx, y + dy) for x, y in z([(190, 40), (250, 40), (240, 200), (190, 200)], r)]); f *= 1 - e[..., None]   # 이마 앞의 흐린 빛
            R.append(paste(f, H, m, .9, (o[0] + 218 / 5, o[1] + 48 / 5), (r[0] + 232 / 5 + dx, r[1] + 48 / 5 + dy)))
        return both(R)
    if n == 'vajra_f_run_side':
        L = [f[:, :640] for f in F]; H = load('vajra_f_idle_side')[0][:, 640:]; o = (250, 148); r = (241, 155)
        m = poly(z([(190, 30), (440, 30), (470, 160), (500, 230), (470, 300), (420, 330), (360, 345), (320, 365), (290, 350), (235, 350), (190, 270)], o))
        T = track(L, 12, (262, 160, 60, 60)); R = []
        for f, (dx, dy, v) in zip(L, T):
            f = f.astype(np.float32); mx = f.max(axis=2); a = poly([(x + dx, y + dy) for x, y in z([(120, 30), (380, 40), (720, 200), (760, 600), (440, 600), (410, 420), (360, 330), (300, 280), (230, 150)], r)]) * np.clip((105 - mx) / 25, 0, 1) * np.clip((mx - 9) / 8, 0, 1)
            hair = np.clip(mx[..., None] * np.float32([1.9, .95, .62]) + np.float32([6, 0, 0]), 0, 255); f = f * (1 - a[..., None]) + hair * a[..., None]
            R.append(paste(f, H, m, .915, (o[0] + 212 / 5, o[1] + 50 / 5), (r[0] + 122 / 5 + dx, r[1] + 46 / 5 + dy)))
        return both(R)
    if n == 'kagemusha_m_run_side':
        L = [f[:, :640] for f in load('kagemusha_f_run_side')]; H = load('kagemusha_m_idle_side')[0][:, :640]; o = (237, 149); hb = white(H); R = []
        m = poly(z([(230, 20), (520, 20), (520, 230), (470, 262), (400, 300), (340, 318), (300, 310), (285, 285), (230, 270)], o))
        W = np.float32([white(f) for f in L]); W = np.stack([np.convolve(np.pad(W[:, i], 1, mode='edge'), [.25, .5, .25], 'valid') for i in range(4)], 1); k = float(np.median(W[:, 3]) / hb[3]); print('  가면', hb, W[::6].round(), '배율', round(k, 2))
        for f, (x, y, w, h) in zip(L, W):
            f = f.astype(np.float32); mx = f.max(axis=2); warm = np.clip((f[..., 0] - f[..., 2] - 4) / 6, 0, 1); a = poly([(x - 6, y - 22), (x + 60, y - 22), (x + 150, y + 10), (x + 150, y + 52), (x + 62, y + 48), (x + 48, y + 30), (x + 10, y + 8)]) * warm
            f = f * (1 - a[..., None])
            R.append(paste(f, H, m, k, (hb[0], hb[1]), (x, y)))
        return both(R)
    return F
for p in sorted(glob.glob(f'{SRC}/job3_*.gif')):
    n = os.path.basename(p)[5:-4]
    if ONLY and n not in ONLY: continue
    F = [Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)) for f in fixed(n)]; F[0].save(f'{OUT}/job3_{n}.webp', save_all=True, append_images=F[1:], duration=100, loop=0, quality=80, method=4)
