# v0.40: 2차 직업 동작 띠(media/hero/<직업>_<성별>_<동작>_<방향>.webp)의 검은 잡티 정리
#  1) 효과(빛 · 불꽃) 뒤에 남은 검은 배경: 바깥(투명)과 이어진 아주 어두운 영역을 투명하게, 그 둘레의 어두운 번짐은 밝기만큼만 남김
#  2) 몸에서 떨어진 작고 어두운 부스러기(바닥 파편 · 먼지)를 지움
# 실행: python3 art/clean_specks.py [직업 …]   (hero-chronicle 폴더에서)
import json, os, sys
import numpy as np, cv2
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
J2 = ['greatsword', 'spellblade', 'knight', 'elemental', 'summoner', 'thief', 'shade', 'ranger', 'gunner', 'heavygunner', 'brawler', 'monk', 'ninja']
LUMA0, LUMA_K = 62, 3   # 효과 프레임의 몸 바깥: 휘도 62 이하(검은 · 어두운 보라 연기)는 투명, 147 이상은 그대로
EDGE = 12               # 효과가 칸 테두리에서 잘린 곳(왼 · 오 · 위)은 12px 에 걸쳐 흐리게

def small_dark(al, mx):
    """몸에서 떨어진 작은 덩어리 중 아주 작거나 어두운 것을 지움"""
    fg = (al > 60).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    if n <= 2: return al
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); amax = st[big, cv2.CC_STAT_AREA]
    for i in range(1, n):
        if i == big: continue
        x, y, w, h, a = st[i]
        if a >= amax * 0.03: continue
        sub = lab[y:y + h, x:x + w] == i
        if a < amax * 0.004 or mx[y:y + h, x:x + w][sub].mean() < 70:   # mx = 휘도
            y0, x0 = max(0, y - 1), max(0, x - 1); m = np.zeros_like(fg); m[y:y + h, x:x + w] = sub
            al[cv2.dilate(m, np.ones((3, 3), np.uint8)).astype(bool) & (al < 200) | m.astype(bool)] = 0
    return al

def clean_strip(im, w, n):
    fr = [im[:, i * w:(i + 1) * w].copy() for i in range(n)]
    area = np.array([(f[:, :, 3] > 60).sum() for f in fr]); med = np.median(area)
    fx = area > med * 1.08                       # 큰 효과가 붙은 프레임
    fxr = fx.copy()                              # 효과가 이어지는 구간 전체 + 앞뒤 한 칸 (검은 꼬리 연기가 남는 프레임)
    if fx.any():
        i0, i1 = np.where(fx)[0][[0, -1]]; fxr[max(0, i0 - 1):min(n, i1 + 2)] = True
    for i, f in enumerate(fr):
        al = f[:, :, 3].astype(np.int32); mx = f[:, :, :3].max(axis=2).astype(np.int32)
        if fx[i]:
            j = min((j for j in range(n) if not fx[j]), key=lambda j: abs(j - i), default=None)
            body = (fr[j][:, :, 3] > 60).astype(np.uint8) if j is not None else np.zeros(al.shape, np.uint8)
            body = cv2.dilate(body, np.ones((17, 17), np.uint8)).astype(bool)
            out = ~body & (al > 0)
            lu = (f[:, :, 0] * 0.3 + f[:, :, 1] * 0.59 + f[:, :, 2] * 0.11).astype(np.int32)   # 어두운 보라 연기는 밝기(휘도)가 낮음
            al[out] = np.minimum(al[out], ((lu[out] - LUMA0) * LUMA_K).clip(0, 255))
            hh, ww = al.shape; ramp = np.minimum(1, np.arange(ww) / EDGE); rx = np.minimum(ramp, ramp[::-1])[None, :]
            ry = np.minimum(1, np.arange(hh) / EDGE)[:, None]; v = np.minimum(rx, ry)
            al[out] = (al[out] * v.repeat(hh, 0)[out] if v.shape[0] == 1 else al[out] * np.broadcast_to(v, al.shape)[out]).astype(np.int32)
        lu = (f[:, :, 0] * 0.3 + f[:, :, 1] * 0.59 + f[:, :, 2] * 0.11)
        hh = al.shape[0]; foot = np.zeros(al.shape, bool); foot[int(hh * 0.84):] = True   # 발밑 검은 그림자 원판
        if fxr[i] or ((lu < 24) & (al > 0) & foot).sum() > 300:
            blk = (((lu < 12) | ((lu < 26) & foot)) & (al > 0)).astype(np.uint8)
            k, lab = cv2.connectedComponents(blk, connectivity=8)
            edge = cv2.dilate((al == 0).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
            ids = np.unique(lab[edge & (blk > 0)]); ids = ids[ids > 0]
            if len(ids):
                kill = np.isin(lab, ids).astype(np.uint8)
                core = cv2.erode(kill, np.ones((5, 5), np.uint8))          # 속이 찬(두께 5px 넘는) 덩어리만 — 몸의 얇은 윤곽선은 남김
                n2, lab2 = cv2.connectedComponents(kill, connectivity=8)
                keep = np.unique(lab2[core > 0]); keep = keep[keep > 0]
                kill = np.isin(lab2, keep).astype(np.uint8)
                ring = cv2.dilate(kill, np.ones((7, 7), np.uint8)) & ((lu < 45) & (al > 0)).astype(np.uint8)   # 덩어리를 두른 어두운 테두리
                al[(kill | ring) > 0] = 0
        al = small_dark(al, (f[:, :, 0] * 0.3 + f[:, :, 1] * 0.59 + f[:, :, 2] * 0.11))
        f[:, :, 3] = al.clip(0, 255).astype(np.uint8); im[:, i * w:(i + 1) * w] = f
    return im, int(fx.sum())

def run(classes, poses=('atk', 'idle', 'run', 'walk', 'run1')):
    s = open(os.path.join(ROOT, 'src', 'hero_art.js'), encoding='utf-8').read(); A = json.loads(s[s.index('const HERO_ART = ') + 17:].strip().rstrip(';'))
    for c in classes:
        for g in 'mf':
            for p in poses:
                for d in ('front', 'back', 'left', 'right'):
                    k = f'{c}_{g}_{p}_{d}'
                    if k not in A: continue
                    path = os.path.join(ROOT, 'media', 'hero', k + '.webp'); M = A[k]; w = M['w']; n = M.get('n', 1)
                    im = np.array(Image.open(path).convert('RGBA'))
                    im, nfx = clean_strip(im, w, n)
                    Image.fromarray(im, 'RGBA').save(path, quality=88, method=6)
        print('clean', c, flush=True)

if __name__ == '__main__':
    run(sys.argv[1:] or J2)
