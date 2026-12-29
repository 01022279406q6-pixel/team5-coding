"""v1.11 초상화 오른쪽 아래에 남아 있던 ✦ 표시 지우기: 대략 위치(오른쪽 아래 30% 칸을 144로 본 좌표) 둘레에서 별 모양을 찾아 주변 그림으로 메움. 실행: python3 art/fix_face_star.py (한 번만)"""
import os
import numpy as np, cv2
from PIL import Image
F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'media', 'faces')
P = {'brokk_1': (128, 113), 'brynhild_2': (118, 112), 'freyja': (130, 115), 'frosti': (88, 84), 'hel_1': (116, 85), 'hel_2': (118, 84), 'hrungnir_1': (118, 117), 'infkeeper': (113, 82), 'infmerchant': (128, 84), 'loki': (98, 85), 'magni': (94, 84), 'modi': (87, 83), 'nar': (132, 115), 'odin_1': (103, 85), 'odin_2': (104, 85), 'odin_3': (101, 83), 'odin_4': (96, 88), 'sigrun': (92, 84), 'skadi': (130, 112), 'surtr': (120, 114), 'torvald': (125, 80), 'tyr': (129, 88), 'tyr_wrath': (90, 82)}
def star(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1] / r; return ((np.abs(x) ** .55 + np.abs(y) ** .55) <= 1).astype(np.uint8)
def main():
    for k, (px, py) in P.items():
        f = f'{F}/{k}.webp'; a = np.array(Image.open(f).convert('RGBA')); h, w = a.shape[:2]; cx, cy = w * .7 + px / 144 * w * .3, h * .7 + py / 144 * h * .3; q = np.pad(a, ((40, 40), (40, 40), (0, 0)))
        g = (q[..., :3].max(2) * (q[..., 3] / 255.)).astype(np.float32); best = (-9,); X, Y = int(cx) + 40, int(cy) + 40
        for r in (10, 11, 12, 13, 14):
            t = cv2.GaussianBlur(star(r).astype(np.float32), (3, 3), 0); s = r + 9; m = cv2.matchTemplate(g[Y - s:Y + s + 1, X - s:X + s + 1], t, cv2.TM_CCOEFF_NORMED); _, v, _, (mx, my) = cv2.minMaxLoc(m)
            if v > best[0]: best = (v, r, X - s + mx + r, Y - s + my + r)
        v, r, x, y = best; M = np.zeros(q.shape[:2], np.uint8); M[y - r:y + r + 1, x - r:x + r + 1] = star(r); M = cv2.dilate(M, np.ones((5, 5), np.uint8)) * 255
        pre = q[..., :3] * (q[..., 3:] / 255.); rgb = cv2.inpaint(np.ascontiguousarray(q[..., :3]), M, 4, cv2.INPAINT_TELEA); al = cv2.inpaint(np.ascontiguousarray(q[..., 3]), M, 4, cv2.INPAINT_TELEA)
        q[..., :3], q[..., 3] = rgb, al; Image.fromarray(q[40:-40, 40:-40]).save(f, quality=92, method=6); print(k, round(float(v), 2), r, x - 40 - int(cx), y - 40 - int(cy))
if __name__ == '__main__': main()
