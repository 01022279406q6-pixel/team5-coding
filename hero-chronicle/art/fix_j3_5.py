"""v0.97 아트 요청서 J3-5 원본 손보기: python3 art/fix_j3_5.py → art/hero/j3/job3_venom_f_run_fb.webp
베놈 여 후면 달리기만 초록 머리 · 뾰족한 귀로 와서, 후면 대기 그림의 머리(금발)로 바꿔 끼움. 원본은 받은 그대로의 GIF 폴더를 인자로"""
import os, sys
import numpy as np, cv2
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hero', 'j3')
def load(n):
    im = Image.open(f'{SRC}/job3_{n}.gif'); o = []
    for i in range(im.n_frames): im.seek(i); o.append(np.array(im.convert('RGB')))
    return o
def poly(P, soft=1.2):
    m = np.zeros((720, 640), np.uint8); cv2.fillPoly(m, [np.int32(P)], 255); return cv2.GaussianBlur(m, (0, 0), soft).astype(np.float32) / 255
H = load('venom_f_idle_fb')[0][:, 640:]; F = load('venom_f_run_fb'); L = [f[:, 640:] for f in F]
o = (100, 130); at = lambda P, dx=0, dy=0: [(x + o[0] + dx, y + o[1] + dy) for x, y in P]
head = poly(at([(168, 24), (232, 24), (230, 66), (222, 79), (200, 85), (182, 82), (170, 62)])); t = L[2][130 + 28:130 + 92, 100 + 200:100 + 258]; R = []; k = 1.03
for f, g in zip(F, L):
    r = cv2.matchTemplate(g[130:270, 250:420], t, cv2.TM_CCOEFF_NORMED); _, v, _, p = cv2.minMaxLoc(r); dx, dy = p[0] + 250 - 300, p[1] + 130 - 158
    g = g.astype(np.float32); g *= 1 - poly(at([(196, 22), (262, 22), (262, 66), (250, 78), (244, 80), (214, 80), (208, 78), (196, 66)], dx, dy))[..., None]
    M = np.float32([[k, 0, 229 + o[0] + dx - (200 + o[0]) * k], [0, k, 83 + o[1] + dy - (83 + o[1]) * k]]); h = cv2.warpAffine(H, M, (640, 720), flags=cv2.INTER_CUBIC); a = cv2.warpAffine(head, M, (640, 720))[..., None]
    g = g * (1 - a) + h * a; R.append(Image.fromarray(np.hstack([f[:, :640], np.clip(g, 0, 255).astype(np.uint8)])))
    print((dx, dy, round(v, 2)), end=' ')
R[0].save(f'{OUT}/job3_venom_f_run_fb.webp', save_all=True, append_images=R[1:], duration=100, loop=0, quality=80, method=4)
