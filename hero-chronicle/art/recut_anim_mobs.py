"""v1.11 다리 · 몸이 비쳐 보이던 art/mobs/anim 원본 몬스터 · NPC 다시 자르기 (오려내기는 recut_job2.cut, 크기는 지금 게임에 있는 그대로, 오른쪽 = 왼쪽 뒤집기)
실행: python3 art/recut_anim_mobs.py [--out=폴더] 원본이름=종류_동작[*] …   (* = 불꽃 · 연기가 섞인 그림)"""
import json, os, re, sys
import numpy as np, cv2
from PIL import Image
import cut_motion as M, recut_job2 as J
P = f'{M.ROOT}/src/mob_art.js'
def main(argv):
    out = next((a[6:] for a in argv if a.startswith('--out=')), f'{M.ROOT}/media/mobs'); t = open(P, encoding='utf-8').read(); m0 = re.search(r'const MOB_ART = (\{.*?\});', t, re.S); A = json.loads(m0.group(1)); new = {}
    def old(nm): a = np.array(Image.open(f'{M.ROOT}/media/mobs/{nm}.webp').convert('RGBA'))[..., 3]; w = A[nm]['w']; return [a[:, i * w:(i + 1) * w] for i in range(A[nm]['n'])]
    H = lambda c: float(np.median([np.ptp(np.where(x > 128)[0]) + 1 for x in c if (x > 128).any()])); S = lambda c: np.mean([cv2.resize(np.ascontiguousarray(x), (96, 96)).astype(np.float32) for x in c], 0)
    for a in argv:
        if a[0] == '-': continue
        src, key = a.split('='); J.ATK[0] = 2 * int(key[-1] == '*'); J.GREEN[0] = 'loki' in key; key = key.rstrip('*'); atk = not key.endswith('_idle'); fr = M.devignette(M.frames_of(f'{M.ROOT}/art/mobs/anim/{src}.gif'))
        idx = list(range(1, len(fr), 2)) if atk else list(range(*M.pick_loop(fr))); sub = [fr[i] for i in idx]; CB = M.col_bounds(sub, 0, len(sub), sub[0].shape[1])
        for d, di in (('front', 0), ('back', 1), ('left', 2)):
            q = [J.cut(np.ascontiguousarray(c[:, CB[di]:CB[di + 1]])) for c in sub]; cells = [x[0] for x in q]; bx = [(xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) for ys, xs in (np.where(c[..., 3] > 30) for c in cells)]; O = old(f'{key}_{d}'); o = A[f'{key}_{d}']
            x0, y0, x1, y1 = min(b[0] for b in bx), min(b[1] for b in bx), max(b[2] for b in bx), max(b[3] for b in bx); cl = [c[y0:y1, x0:x1] for c in cells]; k = H(old(f'{key}_front')) / H([c[..., 3] for c in (cells if d == 'front' else F)]);
            if d == 'front': F = cells
            if d == 'left' and np.abs(S([c[..., 3] for c in cl])[:, ::-1] - S(O)).mean() < np.abs(S([c[..., 3] for c in cl]) - S(O)).mean(): cl = [np.ascontiguousarray(c[:, ::-1]) for c in cl]
            # 발 자리 = 몸 가운데 · 바닥 (예전 띠와 같은 여백)
            cx = float(np.median([(np.where((c[..., 3] > 128).any(0))[0][[0, -1]]).mean() for c in cl])); oc = float(np.median([(np.where((c > 128).any(0))[0][[0, -1]]).mean() for c in O if (c > 128).any()])); by = float(np.median([np.where((c[..., 3] > 128).any(1))[0][-1] for c in cl])); ob = float(np.median([np.where((c > 128).any(1))[0][-1] for c in O if (c > 128).any()]))
            ax, ay = cx * k + o['ax'] - oc, by * k + o['ay'] - ob
            for dd in ([d] if d != 'left' else ['left', 'right']):
                w, h = M.save_strip([np.ascontiguousarray(c[:, ::-1]) for c in cl] if dd == 'right' else cl, k, f'{out}/{key}_{dd}.webp'); new[f'{key}_{dd}'] = dict(o, w=w, h=h, ax=round(w - ax if dd == 'right' else ax, 1), ay=round(ay, 1), n=len(cl))
        print(key, len(sub), CB, round(k, 3), flush=True)
    if out == f'{M.ROOT}/media/mobs': A.update(new); open(P, 'w', encoding='utf-8').write(t[:m0.start(1)] + json.dumps(A) + t[m0.end(1):])
    else: json.dump(new, open(f'{out}/meta.json', 'w'))
if __name__ == '__main__': main(sys.argv[1:])
