"""v1.11 2차 직업 12종 다시 자르기 (art/cut_job2.py 의 새 오려내기): 예전 것은 배경 제거 도구 + 밝기 34 문턱이라 어두운 망토 · 바지 · 장화가 사라지거나
칼 빛 · 연기 둘레에 검은 덩어리가 남았음. → 밝은 살 · 천 가까이의 어두운 곳 = 몸(불투명), 나머지(연기 · 빛) = 밝기만큼 투명.
오른쪽 띠는 ✦ 표시가 발에 겹쳐 있어 왼쪽 띠를 뒤집어 씀(반대로 된 것은 GOOD_R · FLIP). 실행: python3 art/recut_job2.py [--out=폴더] 이름 일부 …"""
import glob, json, os, re, sys
import numpy as np, cv2
from PIL import Image
import cut_motion as M
R = M.ROOT; HP = os.path.join(R, 'src', 'hero_art.js'); REF = {'greatsword': 'warrior', 'spellblade': 'warrior', 'knight': 'warrior', 'elemental': 'mage', 'summoner': 'mage', 'thief': 'assassin', 'shade': 'assassin', 'ranger': 'archer', 'gunner': 'archer', 'heavygunner': 'archer', 'brawler': 'fighter', 'monk': 'fighter', 'ninja': 'fighter'}
GOOD_R = {'shade_f_atk'}; FLIP = {'spellblade_f_atk'}
def cc(m): n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8); return n, lab, st
E3 = np.ones((3, 3), np.uint8)
ATK = [0]; GREEN = [0]; SAT = [0]
def body(c):
    raw = c.max(axis=2); mx = cv2.GaussianBlur(raw, (3, 3), 0).astype(np.int32)
    m = cv2.morphologyEx(cv2.morphologyEx((mx > 13).astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    if ATK[0]: seed = cv2.morphologyEx((mx > 32).astype(np.uint8), cv2.MORPH_OPEN, E3); lim = cv2.dilate(seed, np.ones((11, 11), np.uint8)); lim[int(len(m) * (.62 if ATK[0] == 2 else 1)):] = 1; m &= lim   # 공격에는 연기가 섞임
    n, lab, st = cc(m)
    if n < 2 or st[1:, 4].max() < 900 or (ATK[0] and (mx > 70).sum() < 500): return np.clip((mx - 14) * 2.2, 0, 255).astype(np.uint8), m * 0   # 연기 속으로 사라진 장면
    k = np.isin(lab, [i for i in range(1, n) if st[i, 4] > (st[1:, 4].max() * .5 if ATK[0] else 150)]).astype(np.uint8)
    n2, l2, s2, _ = cv2.connectedComponentsWithStats(1 - k, connectivity=4)
    for i in range(1, n2):
        if s2[i, 4] < 40 or (s2[i, 4] < 1500 and raw[l2 == i].mean() > 7): k[l2 == i] = 1
    a = cv2.GaussianBlur(k * 255, (3, 3), 0); solid = np.where(cv2.erode(k, E3) > 0, 255, np.minimum(a, np.clip((mx - 8) * 14, 0, 255)))
    return np.maximum(solid, np.clip((mx - 14) * 2.2, 0, 255)).astype(np.uint8), k
def cut(c):
    al, k = body(c); r, g, b = [c[..., i].astype(int) for i in range(3)]
    if GREEN[0]:   # 로키의 초록 불꽃 둘레 검은 테
        z = cv2.dilate(cv2.morphologyEx(((g > 90) & (g > r * 2) & (g > b * 1.4)).astype(np.uint8), cv2.MORPH_OPEN, E3), cv2.getStructuringElement(2, (25, 25))) > 0; z &= c.max(2) < 70; al[z] = np.minimum(al[z], np.clip((c.max(2)[z].astype(int) - 10) * 4, 0, 255))
    if SAT[0]:   # 도적 · 그림자: 초록 · 보라 칼 빛 둘레의 물든 어둠 = 빛(투명), 회색 옷 = 몸
        q = c.max(2).astype(int); s = q - c.min(2); z = cv2.dilate(((q > 150) & (s > q * .45)).astype(np.uint8), cv2.getStructuringElement(2, (61, 61))) > 0
        z &= (q < 120) & ((s > q * .42) | (q < 20)); z = cv2.morphologyEx(z.astype(np.uint8), cv2.MORPH_OPEN, E3) > 0; al[z] = np.minimum(al[z], np.clip((q[z] - 8) * 1.7, 0, 255))
    n, lab, st = cc(al > 24)
    for i in range(1, n):   # 작은 티끌(압축 얼룩)
        if st[i, 4] < 12 and al[lab == i].max() < 120: al[lab == i] = 0
    big = 1 + int(np.argmax([(al[lab == i] > 60).sum() for i in range(1, n)])) if n > 1 else 0
    for i in range(1, n):   # 몸에서 떨어진 작은 회색 표시(칸 번호)
        if i != big and st[i, 4] < 400 and not ATK[0] and max(st[big, 0] - st[i, 0] - st[i, 2], st[i, 0] - st[big, 0] - st[big, 2], st[big, 1] - st[i, 1] - st[i, 3], st[i, 1] - st[big, 1] - st[big, 3]) > 6: al[lab == i] = 0; k[cv2.dilate((lab == i).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0] = 0
    f = np.clip(al.astype(np.float32) / 255, .25, 1)[..., None]; f[k > 0] = 1
    return np.dstack([np.clip(c / f, 0, 255).astype(np.uint8), al]), k
def cells_of(nm, meta): a = np.array(Image.open(f'{R}/media/hero/{nm}.webp').convert('RGBA'))[..., 3]; w = meta[nm]['w']; return [a[:, i * w:(i + 1) * w] for i in range(meta[nm]['n'])]
def oldh(nm, meta): return float(np.median([np.ptp(np.where(c > 128)[0]) + 1 for c in cells_of(nm, meta)]))
def turned(nm, cl, meta):   # 지금 왼쪽 띠와 견주어 원본 칸이 반대로 보고 있으면 뒤집음
    S = lambda c: cv2.resize(c, (48, 96)).astype(np.float32); o = np.mean([S(c) for c in cells_of(nm + '_left', meta)], 0); q = np.mean([S(np.ascontiguousarray(c[..., 3])) for c in cl], 0); return np.abs(q[:, ::-1] - o).mean() < np.abs(q - o).mean()
def main(argv):
    out = next((a[6:] for a in argv if a.startswith('--out=')), f'{R}/media/hero'); filt = [a for a in argv if a[0] != '-']; K.update((a[4:].split(':')[0], float(a.split(':')[1])) for a in argv if a.startswith('--k=')); new = {}
    head, js = open(HP, encoding='utf-8').read().split('const HERO_ART = ', 1); meta = json.loads(js.strip().rstrip(';'))
    for f in sorted(glob.glob(f'{R}/art/jobs/anim2/job2_*.gif'), key=lambda f: ('_idle' not in f, f)):
        nm = os.path.basename(f)[5:-4]
        if filt and not any(nm.startswith(x) for x in filt): continue
        cls, g, pose = nm.rsplit('_', 2); fr = M.devignette(M.frames_of(f)); idx = list(range(1, len(fr), 2)) if pose == 'atk' else list(range(*M.pick_loop(fr)))
        sub = [fr[i] for i in idx]; ATK[0] = pose == 'atk'; SAT[0] = ATK[0] and cls in ('thief', 'shade'); W = sub[0].shape[1]; CB = M.col_bounds(sub, 0, len(sub), W); k = None
        if nm in GOOD_R: M.inpaint_watermark(sub)
        for d, di in (('front', 0), ('back', 1), ('side', 3 if nm in GOOD_R else 2)):
            q = [cut(np.ascontiguousarray(c[:, CB[di]:CB[di + 1]])) for c in sub]; cells = [x[0] for x in q]; ks = [x[1] for x in q]
            bx = [(xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) for ys, xs in (np.where(c[..., 3] > 30) for c in cells if (c[..., 3] > 30).any())]; kb = [(xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) for ys, xs in (np.where(x) for x in ks if x.any())]
            x0, y0, x1, y1 = min(b[0] for b in bx), min(b[1] for b in bx), max(b[2] for b in bx), max(b[3] for b in bx); cx = []
            for x, b in zip([x for x in ks if x.any()], kb): h = b[3] - b[1]; xx = np.where(x[b[1] + int(h * .15):b[1] + int(h * .55)].any(axis=0))[0]; cx.append((xx.min() + xx.max()) / 2)
            if d == 'front' and pose == 'idle': K[cls + g] = oldh(f'{cls}_{g}_idle_front', meta) / float(np.median([b[3] - b[1] for b in kb]))   # 지금 게임에 있는 크기 그대로
            k = K.setdefault(cls + g, oldh(f'{cls}_{g}_{pose}_front', meta) / float(np.median([b[3] - b[1] for b in kb]))); cl = [c[y0:y1, x0:x1] for c in cells]; ax = float(np.median(cx)) - x0; ay = float(np.percentile([b[3] for b in kb], 80)) - y0; fl = (di == 3) != (nm in FLIP) if nm in GOOD_R | FLIP else d == 'side' and turned(nm, cl, meta)
            for dd in ([d] if d != 'side' else ['left', 'right']):
                fx = d == 'side' and (fl != (dd == 'right')); w, h = M.save_strip([np.ascontiguousarray(c[:, ::-1]) for c in cl] if fx else cl, k, os.path.join(out, f'{nm}_{dd}.webp'))
                new[f'{nm}_{dd}'] = {'w': w, 'h': h, 'ax': round(w - ax * k if fx else ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cl), 'fps': 15 if pose == 'atk' else 10}
        print(nm, len(sub), CB, round(k, 3), flush=True)
    if out == f'{R}/media/hero': meta.update(new); open(HP, 'w', encoding='utf-8').write(head + 'const HERO_ART = ' + json.dumps(meta) + ';\n')
    else: json.dump(new, open(os.path.join(out, 'meta.json'), 'w'))
K = {}
if __name__ == '__main__': main(sys.argv[1:])
