"""연대기 석판 그림(art/npc/src/obj_stone.webp, 검은 배경에 석판 1개) → media/maps/obj_stone.webp
배경 제거는 rembg(isnet). 실행: python3 art/cut_stone.py"""
import os
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
im = Image.open(os.path.join(HERE, 'npc', 'src', 'obj_stone.webp')).convert('RGB')
c = np.array(im); H, W = c.shape[:2]
c[int(H * 0.88):, int(W * 0.9):] = 0          # ✦ 워터마크
al = np.array(remove(Image.fromarray(c), session=new_session('isnet-general-use')))[..., 3]
fg = (al > 100).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); keep = np.zeros_like(fg)
for i in range(1, n):
    if i == big or st[i, cv2.CC_STAT_AREA] > st[big, cv2.CC_STAT_AREA] * 0.01: keep[lab == i] = 1
keep = cv2.dilate(keep, np.ones((9, 9), np.uint8))
a = np.where(keep > 0, al, 0).astype(np.uint8); a[a < 20] = 0
ys, xs = np.where(a > 40)
out = Image.fromarray(np.dstack([c, a])[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
out = out.resize((round(out.width * 320 / out.height), 320), Image.LANCZOS)
out.save(os.path.join(ROOT, 'media', 'maps', 'obj_stone.webp'), quality=90, method=6)
print('stone', out.size)
