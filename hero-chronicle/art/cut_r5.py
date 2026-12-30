"""v1.14 아트 요청서 R5 (art/mobs/r5/*.gif, 640×360 · 30프레임 · 한 방향): 두 배로 키워 cut_r4b 와 같은 방법으로 자름
실루엣: python3 art/cut_r5.py --rb=폴더 [이름]  →  자르기: RB=폴더 python3 art/cut_r5.py --out=폴더 [이름]  →  python3 art/cut_r4b.py --merge=폴더"""
import json, os, sys
import numpy as np, cv2
from PIL import Image
import cut_r4b as B
Q, M = B.Q, B.M
L = {'illusionist_atk_back': 'boss_illusionist_atk_b', 'brokk_sp_back': 'boss_brokk_sp_b', 'modi_sp_front': 'god_modi_sp_f', 'shade_f_atk_front': 'job2_shade_f_atk_f'}
IDX = {'shade_f_atk_front': [0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]}   # 두 번 베는 그림의 첫 번째만
def load(nm):
    fr = M.frames_of(f'{M.ROOT}/art/mobs/r5/{L[nm]}.gif'); M.kill_watermark(fr); idx = IDX.get(nm, list(range(0, 30, 2)))
    return idx, [cv2.resize(fr[i], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC) for i in idx]
def rb(nm, out):
    from rembg import remove, new_session
    s = new_session('isnet-general-use'); idx, P = load(nm)
    for i, p in zip(idx, P): remove(Image.fromarray(p[:, 320:960]), session=s, only_mask=True).save(f'{out}/{nm}_{i}.png')
def near(b, d): return cv2.distanceTransform((~b).astype(np.uint8), cv2.DIST_L2, 5) < d
def paint(c, b):
    f = c.max(axis=2).astype(np.float32); al = np.clip(f / 210, 0, 1); rgb = np.clip(c / np.maximum(al, .035)[..., None], 0, 255); al *= np.clip((f - 10) / 50, 0, 1)
    A = np.maximum(al, cv2.GaussianBlur(cv2.erode(b.astype(np.float32), np.ones((3, 3))), (3, 3), 0)); return np.dstack([np.where(b[..., None], c, rgb), A * 255]).round().astype(np.uint8)
def fix(key, i, P, C):
    """몸 바깥에서 이어진 어두운 테 지우기"""
    if key not in ('modi', 'brokk') or i < (5 if key == 'modi' else 6): return C
    b = C[1]; c = P[i]; g3 = cv2.GaussianBlur(c, (0, 0), 1.5); g = g3.max(axis=2); y = np.arange(len(c))[:, None]; v = Q.bb(B.core(b))
    q = (g < 42) & (y < v[3] - (.8 if i < 9 else .62) * v55(P)) if key == 'modi' else (g < 62)
    q = cv2.morphologyEx(q.astype(np.uint8), cv2.MORPH_OPEN, B.E(5)) > 0; b = b & ~Q.flood(~b | q); b = cv2.morphologyEx(b.astype(np.uint8), cv2.MORPH_OPEN, B.E(3)) > 0
    return paint(c, b), b
def v55(P): v = Q.bb(P[0].max(axis=2) > 20); return v[3] - v[1]
def main(nm, out):
    idx, P = load(nm); key, pose, d = nm.rsplit('_', 2); D = B.H if key == 'shade_f' else B.O; t = 2 if key == 'illusionist' else B.T.get(key, 8)
    S = [np.pad(np.array(Image.open(f"{os.environ['RB']}/{nm}_{i}.png")), ((0, 0), (320, 320))) for i in idx]
    u = Q.bb(np.max([x.max(axis=2) for x in P], axis=0) > 8); cr = lambda x: np.ascontiguousarray(np.pad(x[u[1]:u[3], u[0]:u[2]], ((6, 6), (6, 6)) + ((0, 0),) * (x.ndim - 2))); P = [cr(x) for x in P]; S = [cr(x) for x in S]
    rest = cv2.dilate(((cv2.GaussianBlur(P[0].max(axis=2), (5, 5), 0) > min(8, t + 1)) & (S[0] > 60)).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0; hi = B.hist_of(P[0]); h0 = cv2.dilate(B.HOT(P[0].max(axis=2)).astype(np.uint8), B.E(15)) > 0
    C = [fix(key, i, P, B.cut(c, r, t, rest, True, key, hi, h0)) for i, (c, r) in enumerate(zip(P, S))]
    if key == 'shade_f':   # 번쩍이는 동안(6~9번째) 빛에 가려 빠진 몸: 앞뒤 장면의 몸으로 메움
        lo = np.arange(len(P[0]))[:, None] > Q.bb(C[10][1])[1] + .55 * (Q.bb(C[10][1])[3] - Q.bb(C[10][1])[1]); b = lambda i: cv2.morphologyEx(C[i][1].astype(np.uint8), cv2.MORPH_CLOSE, B.E(9)) > 0
        body = (b(5) & b(10)) | (b(10) & lo)
        for i in range(6, 10):
            g = cv2.GaussianBlur(P[i], (0, 0), 1.5).max(axis=2); m = (body | (C[i][1] & ~(near(body, 60) & (g < 30)))); m = Q.big(m) | (C[i][1] & (g > 60)); C[i] = (paint(P[i], m), m)
    ref = B.old(D, f'{key}_idle_{d}'); b0 = B.core(C[0][1]); q, k, fx, fy = B.fit(b0, ref)
    if D is B.H: fy = Q.bb(b0)[3] - float(np.median([Q.bb(x[0])[3] - x[2] for x in ref])) / k
    V = [Q.bb(x[0][..., 3] > 24) for x in C]; x0, y0, x1, y1 = min(v[0] for v in V), min(v[1] for v in V), max(v[2] for v in V), max(v[3] for v in V)
    w, h = M.save_strip([np.ascontiguousarray(x[0][y0:y1, x0:x1]) for x in C], k, f'{out}/{nm}.webp')
    o = {'w': w, 'h': h, 'ax': round(float((fx - x0) * k), 1), 'ay': round(float((fy - y0) * k), 1), 'n': len(C), 'fps': 15, '_D': 'hero' if D is B.H else 'mob'}; json.dump(o, open(f'{out}/{nm}.json', 'w')); print(nm, 'k', round(k, 3), 'iou', round(q, 2), o, flush=True)
if __name__ == '__main__':
    a = sys.argv[1:]; f = rb if a[0].startswith('--rb=') else main
    for nm in a[1:] or L: f(nm, a[0].split('=')[1])
