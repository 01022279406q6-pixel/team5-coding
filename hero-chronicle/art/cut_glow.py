"""v0.76 공격 그림: 몸과 빛을 따로 떼어냄 (cut_r32.py 가 씀)
검은 배경 위의 빛 효과는 밝기 = 투명도로, 몸은 인물 분리 모델(isnet-anime)이 잡은 곳만 불투명하게.
모델: ~/.u2net/isnet-anime.onnx (https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-anime.onnx)"""
import os
import numpy as np, cv2
_S = [None]
def _net():
    if _S[0] is None:
        import onnxruntime as ort
        so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get('OMP_NUM_THREADS', '2'))
        _S[0] = ort.InferenceSession(os.path.expanduser('~/.u2net/isnet-anime.onnx'), so, providers=['CPUExecutionProvider'])
    return _S[0]
def iso(rgb):
    s = _net(); h, w = rgb.shape[:2]; x = cv2.resize(rgb, (1024, 1024), interpolation=cv2.INTER_LINEAR).astype(np.float32); x = x / max(float(x.max()), 1e-6) - np.float32([.485, .456, .406])
    p = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
    return cv2.resize(((p - p.min()) / max(float(p.max() - p.min()), 1e-6)).astype(np.float32), (w, h))
def iso4(fr, box, dark):
    """여러 장면을 2×2 로 묶어 한 번에(4배 빠름). box = (y0, x0, 변). dark: 어두운 몸(암살자 · 박쥐 · 골렘)용으로 밝게"""
    y0, x0, n = box; out = []
    for q in range(0, len(fr), 4):
        G = np.zeros((1024, 1024, 3), np.uint8); g4 = fr[q:q + 4]
        for i, g in enumerate(g4):
            c = g[y0:y0 + n, x0:x0 + n]; c = np.minimum(np.power(c / 255., .55) * 255, 170).astype(np.uint8) if dark else np.minimum(c, 150)
            G[(i // 2) * 512:(i // 2) * 512 + 512, (i % 2) * 512:(i % 2) * 512 + 512] = cv2.resize(c, (512, 512), interpolation=cv2.INTER_AREA)
        P = iso(G)
        for i in range(len(g4)):
            o = np.zeros(fr[0].shape[:2], np.float32); p = P[(i // 2) * 512:(i // 2) * 512 + 512, (i % 2) * 512:(i % 2) * 512 + 512]; p = p / max(.35, float(np.percentile(p, 99.5)))
            o[y0:y0 + n, x0:x0 + n] = cv2.resize(p, (n, n), interpolation=cv2.INTER_LINEAR).clip(0, 1); out.append(o)
    return out
sharp = lambda B: np.clip((B - .28) / .44, 0, 1)
def tidy(B, mx):
    on = (B > .5).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(1 - on, 4); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    for i in range(1, n):   # 몸 안쪽의 작은 구멍(어두운 옷)을 메움. 정말 빈 틈(검은 배경)은 그대로
        if i not in edge and st[i, 4] < 2600 and np.median(mx[lab == i]) > 16: B[lab == i] = 1
    n, lab, st, _ = cv2.connectedComponentsWithStats((B > .3).astype(np.uint8), 8)
    if n > 2:   # 몸에서 떨어진 작은 조각은 몸이 아님(불꽃 · 잎)
        big = st[1:, 4].max()
        for i in range(1, n):
            if st[i, 4] < big * .06 or (st[i, 4] < big * .4 and np.median(mx[lab == i]) < 62): B[lab == i] = 0   # 어두운 조각은 더 커도 빛의 그림자
    return B
CACHE = os.environ.get('GLOW_CACHE', '/tmp/glow_cache')   # 모델 결과를 저장해 두면 뒷손질만 다시 돌릴 수 있음
def masks(fr, box, name):
    f = os.path.join(CACHE, name + '.npz')
    if os.path.exists(f):
        z = np.load(f)
        if z['b'].shape[0] == len(fr): return z['b'] / 255., z['d'] / 255.
    b, d = np.array(iso4(fr, box, False)), np.array(iso4(fr, box, True)); os.makedirs(CACHE, exist_ok=True)
    np.savez_compressed(f, b=(b * 255).astype(np.uint8), d=(d * 255).astype(np.uint8)); return b, d
BRIGHT = {'fslime': 46, 'lightbat': 60, 'mothQueen': 36, 'deer': 46, 'shade': 34, 'elfguard': 22, 'vine': 20, 'elfCaptain': 26, 'npc_': 24}   # 밝은 몸: 이보다 어두우면서 바깥과 이어진 곳은 배경
SOLID = ('batChief', 'thornGolem', 'assassin')   # 어두운 몸
K = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
def bodies(fr, full=False, name='x'):
    """한 방향의 장면들 → 몸 마스크들. b = 빛을 누른 그림, d = 밝힌 그림(어두운 몸도 잡지만 칼빛까지 잡음 → 굵은 곳과 그 둘레만)"""
    bot = max(int(np.percentile(np.where(g.max(axis=2) > 40)[0], 99.8)) for g in (fr[0], fr[1], fr[-1])); box = (0, 0, 800) if full else (60, 100, 600) if bot <= 645 else (min(200, bot + 25 - 600), 100, 600); size = lambda B: int((B > .6).sum())
    M = [g.max(axis=2) for g in fr]
    T = next((v for k, v in BRIGHT.items() if k in name), 17)
    if 'lime' in name:   # 슬라임: 모델이 왕관만 몸으로 봄. 밝은 몸이라 검은 배경에서 그대로 떠냄
        out = []
        for m in M:
            g = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1); on = np.pad((g > T + 3).astype(np.uint8), 1); n, lab = cv2.connectedComponents(1 - on, connectivity=4)
            out.append(np.where((lab != lab[0, 0])[1:-1, 1:-1], np.clip((g - T + 5) / 16, 0, 1), 0).astype(np.float32)); inner = cv2.erode((lab != lab[0, 0])[1:-1, 1:-1].astype(np.uint8), K(5)) > 0; out[-1][inner] = 1
            n, lab, st, _ = cv2.connectedComponentsWithStats((out[-1] > .3).astype(np.uint8), 8); big = st[1:, 4].max() if n > 1 else 0
            for i in range(1, n):   # 튀는 방울 · 꽃잎 중 어두운 것은 흐리게
                if st[i, 4] < big * .3 and np.median(m[lab == i]) < 110: out[-1][lab == i] = 0
        return out
    b, d = masks(fr, box, name); Bs = []
    for i in range(len(fr)):
        dd = sharp(d[i].astype(np.float32)); bb = sharp(b[i].astype(np.float32)); core = cv2.morphologyEx((np.maximum(dd, bb) > .5).astype(np.uint8), cv2.MORPH_OPEN, K(19))
        # 아주 밝은 빛 바로 옆의 어두운 곳은 몸이 아니라 빛무리 (밝힌 그림이 잡은 것만)
        lm = cv2.dilate(M[i], K(95 if '_mage_' in name else 31)); halo = (lm > (185 if '_mage_' in name else 130)) & (M[i] < lm * .42)
        if '_mage_' not in name: halo &= cv2.morphologyEx((np.maximum(dd, bb) > .5).astype(np.uint8), cv2.MORPH_OPEN, K(33)) == 0   # 몸통은 지킴
        else: bb = np.where(halo & (M[i] < 48) & (lm > 215), 0, bb)
        dd = np.where(halo, 0, dd)
        Bs.append(np.maximum(bb, dd * cv2.GaussianBlur(cv2.dilate(core, K(25)).astype(np.float32), (0, 0), 2)))
        if any(k in name for k in SOLID + ('vine', 'deer', 'elfguard')) and ('_idle' in name or int((M[i] > 225).sum()) < int((M[0] > 225).sum()) * 1.4 + 150):   # 빛이 없는 장면: 검은 배경에서 그대로 떠냄
            Bs[-1] = np.maximum(Bs[-1], cv2.morphologyEx((cv2.GaussianBlur(M[i], (0, 0), 1) > (T if T < 40 else 60)).astype(np.uint8), cv2.MORPH_CLOSE, K(5)).astype(np.float32))
    rest = np.median([size(Bs[0]), size(Bs[1]), size(Bs[-1])]); out = []; good = None; n = len(Bs)
    for i in range(1, n - 1):   # 앞뒤 장에서 모두 몸인 곳은 몸
        if size(Bs[i]) < rest * .97: Bs[i] = np.maximum(Bs[i], np.minimum(Bs[i - 1], Bs[i + 1]) * np.clip((M[i] - 12) / 10., 0, 1))
    for i, B in enumerate(Bs):
        if size(B) < rest * .55 and good is not None: B = np.maximum(B, cv2.erode(good, K(9)) * np.clip((M[i] - 20) / 10., 0, 1)); print('      섬광: 앞 장의 몸 자리를 씀', name, i, flush=True)
        if 'batChief' not in name:   # 앞뒤 장 어디에도 없던 어두운 덩어리 = 번쩍한 빛의 그림자
            near = np.zeros(B.shape, np.uint8)
            for j in (i - 1, i + 1):
                if 0 <= j < n: near |= (Bs[j] > .5).astype(np.uint8)
            B = np.where((cv2.dilate(near, K(37)) == 0) & (M[i] < 60), 0, B)
        if not any(k in name for k in SOLID):   # 몸통에서 먼 어두운 띠가 센 빛 곁에 있으면 칼빛의 그림자
            trunk = cv2.dilate(cv2.morphologyEx((B > .5).astype(np.uint8), cv2.MORPH_OPEN, K(41)), K(31)) > 0
            B = np.where(~trunk & (M[i] < 52) & (cv2.dilate(M[i], K(61)) > 190), 0, B)
        B = tidy(B.astype(np.float32), M[i])
        # 바깥과 이어진 완전히 검은 곳은 배경
        dark = cv2.GaussianBlur(M[i].astype(np.float32), (0, 0), 1.3); low = np.pad(((B < .3) | (dark < T)).astype(np.uint8), 1, constant_values=1); _, lab = cv2.connectedComponents(low, connectivity=4)
        B = np.where((lab == lab[0, 0])[1:-1, 1:-1], np.minimum(B, np.clip((dark - T + 10) / 12, 0, 1)), B).astype(np.float32)
        if size(B) > rest * .7: good = B
        out.append(B)
    return out
def cell(rgb, B, lo=9.0):
    """RGB(검은 배경) + 몸 → RGBA"""
    f = rgb.astype(np.float32); mx = f.max(axis=2)
    L = np.clip((mx - lo) / (246 - lo), 0, 1); A = np.maximum(B, L); near = cv2.GaussianBlur(mx, (0, 0), 1.2)
    A = np.where((B > 0) & (B < .9) & (near < 14), np.minimum(A, near / 14), A); A[A < .03] = 0   # 몸 테두리의 검은 배경 한 줄은 얇게
    c = np.where(B[..., None] > .5, f, np.clip(f / np.maximum(A, .04)[..., None], 0, 255))
    return np.dstack([c, A * 255]).round().astype(np.uint8)
def strip(fr, full=False, name='x'):
    """cut_motion.cut_strip 과 같은 꼴: (칸들, 발 x, 바닥 y, 몸 높이)"""
    Bs = bodies(fr, full, name); cells = [cell(g, B) for g, B in zip(fr, Bs)]; bx, cx = [], []
    for B in Bs:
        ys, xs = np.where(B > .4)
        if not len(ys): continue
        t, b = ys.min(), ys.max() + 1; bx.append((t, b)); q = np.where((B[t + int((b - t) * .15):t + int((b - t) * .55)] > .4).any(axis=0))[0]; cx.append((q.min() + q.max()) / 2 if len(q) else 400)
    al = np.max([c[..., 3] for c in cells], axis=0) > 14; ys, xs = np.where(al); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    return ([np.ascontiguousarray(c[y0:y1, x0:x1]) for c in cells], float(np.median(cx)) - x0, float(np.percentile([b for _, b in bx], 80)) - y0, float(np.median([b - t for t, b in bx])), float(np.mean([b - t for t, b in bx[:2]])))
