"""v1.11 암살자(1차) 걷기 · 달리기 다시 자르기: 예전 mask() 는 밝기 34 아래를 버려서 어두운 바지 · 장화가 통째로 사라졌음(다리 없이 떠다님).
→ 문턱을 낮추고(몸과 이어진 어두운 덩어리까지), 오른쪽 띠는 ✦ 표시가 발에 겹쳐 있어 왼쪽 띠를 뒤집어 씀. 실행: python3 art/recut_assassin.py"""
import json, os
import numpy as np, cv2
from PIL import Image
import cut_motion as M
R = M.ROOT; HP = os.path.join(R, 'src', 'hero_art.js')
def mask(c):
    mx = cv2.GaussianBlur(c.max(axis=2), (3, 3), 0).astype(np.int32); m = (mx > 13).astype(np.uint8)
    m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8); k = (lab == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8)
    n2, l2, s2, _ = cv2.connectedComponentsWithStats(1 - k, 4); raw = c.max(axis=2)
    for i in range(1, n2):   # 몸 안의 작은 구멍 · 옷 그늘은 채우고, 새까만 틈(팔 · 다리 사이)은 비움
        if s2[i, 4] < 40 or (s2[i, 4] < 2000 and raw[l2 == i].mean() > 6): k[l2 == i] = 1
    a = cv2.GaussianBlur(k * 255, (3, 3), 0); return np.where(cv2.erode(k, np.ones((3, 3), np.uint8)) > 0, 255, np.minimum(a, np.clip((mx - 8) * 14, 0, 255))).astype(np.uint8)
if __name__ == '__main__':
    head, body = open(HP, encoding='utf-8').read().split('const HERO_ART = ', 1); meta = json.loads(body.strip().rstrip(';'))
    for g in 'mf':
        for pose in ('run', 'walk'):
            fr = M.frames_of(f'{R}/art/jobs/src/anim_assassin_{g}_{pose}.webp'); a, b = M.pick_loop(fr); W = fr[0].shape[1]; CB = M.col_bounds(fr, a, b, W); k = None
            for di, d in enumerate(('front', 'back', 'left')):
                cells = [np.dstack([c, mask(c)]) for c in (fr[i][:, CB[di]:CB[di + 1]].copy() for i in range(a, b))]
                bx = [(xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) for ys, xs in (np.where(c[..., 3] > 40) for c in cells)]
                x0, y0, x1, y1 = min(q[0] for q in bx), min(q[1] for q in bx), max(q[2] for q in bx), max(q[3] for q in bx); cx = []
                for c, q in zip(cells, bx):
                    h = q[3] - q[1]; xx = np.where((c[q[1] + int(h * .15):q[1] + int(h * .55), :, 3] > 60).any(axis=0))[0]; cx.append((xx.min() + xx.max()) / 2)
                k = k or meta[f'assassin_{g}_idle_front']['h'] * (.97 if pose == 'run' else 1) / float(np.median([q[3] - q[1] for q in bx]))
                ax = float(np.median(cx)) - x0; ay = float(np.percentile([q[3] for q in bx], 80)) - y0
                for nm, cl, fx in [(d, cells, ax)] + ([('right', [c[:, ::-1] for c in cells], None)] if d == 'left' else []):
                    cl = [c[y0:y1, x0:x1] for c in cl] if fx is not None else [c[:, ::-1][y0:y1, x0:x1][:, ::-1] for c in cl]
                    w, h = M.save_strip(cl, k, f'{R}/media/hero/assassin_{g}_{pose}_{nm}.webp'); meta[f'assassin_{g}_{pose}_{nm}'] = {'w': w, 'h': h, 'ax': round(ax * k, 1) if fx is not None else round(w - ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cl), 'fps': 10}
            print(g, pose, a, b, CB, round(k, 3), flush=True)
    open(HP, 'w', encoding='utf-8').write(head + 'const HERO_ART = ' + json.dumps(meta) + ';\n')
