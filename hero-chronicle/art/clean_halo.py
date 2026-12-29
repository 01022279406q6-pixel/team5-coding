"""v1.11 움직이는 원화의 불빛·입김·먼지 둘레에 남은 검은 바탕을 지움 (그림 크기·발 위치는 그대로).
어두운 곳 가운데 (1) 바깥 투명한 곳과 이어지고 (2) 외곽선보다 두꺼운 덩어리만, 밝기만큼 투명하게.
검은 바탕은 불빛이 터지는 프레임에만 있고 몸은 모든 프레임에 있음 → 조용한 프레임(다섯에 하나)에서 검은 덩어리가 0.4% 를 넘지 않는 가장 높은 밝기를 띠마다 고르고,
그런 밝기가 없거나 검은 덩어리가 3.5%(밝은 몸은 2%) 아래인 프레임은 건드리지 않음 (OVR 로 직접 정할 수도 있음).
몸이 바탕만큼 어두운 것(토르 · 오딘 · 까마귀 · 가시 · 에인헤랴르 …)은 눈으로 견줘 나빠지면 원래대로 둠.
실행: python3 art/clean_halo.py [--hero] [--T=밝기] brynhild_atk cinder_idle …   (방향 없이 쓰면 네 방향)"""
import json, os, re, sys
import numpy as np, cv2
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERO = '--hero' in sys.argv   # 플레이어 직업 그림(media/hero)
A = json.loads(re.search(r'const \w+_ART = (\{.*?\});', open(os.path.join(ROOT, 'src', 'hero_art.js' if HERO else 'mob_art.js'), encoding='utf-8').read(), re.S).group(1))
DBG = '--dbg' in sys.argv
OVR = {'cinder': 24, 'sumsalamander': 60}
DISK = np.hypot(*np.mgrid[-2:3, -2:3]) <= 2.3
BIG = np.hypot(*np.mgrid[-4:5, -4:5]) <= 4.2
def path(k): return os.path.join(ROOT, 'media', 'hero' if HERO else 'mobs', k + '.webp')
def frames(k):
    M = A[k]; im = np.array(Image.open(path(k)).convert('RGBA')).astype(np.float32); return [im[:, i * M['w']:(i + 1) * M['w']] for i in range(M['n'])]
def u8(x): return x.astype(np.uint8)
def opn(x, k, p):   # 둘레를 투명으로 보고 열기
    q = cv2.copyMakeBorder(u8(x), p, p, p, p, cv2.BORDER_CONSTANT, value=1); return cv2.morphologyEx(q, cv2.MORPH_OPEN, u8(k))
def halo(f, T):
    a = f[..., 3]; m = f[..., :3].max(2); p = 4; dk = (m < T) | (a < 30); op = opn(dk, DISK, p)
    n, lab = cv2.connectedComponents(op, connectivity=4); tr = cv2.copyMakeBorder(u8(a < 30), p, p, p, p, cv2.BORDER_CONSTANT, value=1)
    ok = np.zeros(n, bool); ok[np.unique(lab[(tr > 0) & (op > 0)])] = True; ok[0] = False
    h = cv2.dilate(u8(ok[lab]), cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3)))[p:-p, p:-p] > 0
    return h & dk & (a >= 1)
K3 = cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3))
def seed(f, T): h = halo(f, T) & (f[..., 3] > 30); return cv2.morphologyEx(u8(h), cv2.MORPH_OPEN, u8(BIG)) > 0   # 바깥과 이어진 두꺼운 검은 덩어리
def clean(f, T, T2=80):   # 덩어리에서 시작해 14점 안의 어두운 번짐까지 이어서 밝기만큼 옅게 (덩어리가 없는 프레임은 그대로)
    th = seed(f, T)
    if th.sum() < 60: return f.copy(), np.zeros(f.shape[:2], bool)
    tr = f[..., 3] < 30; m = f[..., :3].max(2); T2 = max(T2, T * 1.3); glow = ((m < T2) & (f[..., 3] > 0)) | th; ex = u8(th)
    for _ in range(12): ex = cv2.dilate(ex, K3) & u8(glow)
    ex = ex > 0; h = q = (((opn(ex | tr, DISK, 4)[4:-4, 4:-4] > 0) & ex) | th) & (cv2.dilate(u8(th), K3, iterations=14) > 0)
    g = f.copy(); r = np.clip((m - 3) / T2, 0, 1); g[..., 3] = np.where(q, np.minimum(f[..., 3], 255 * r), f[..., 3]); k = np.where(q, np.clip(r, .25, 1), 1)[..., None]; g[..., :3] = np.clip(f[..., :3] / k, 0, 255)
    # 지운 뒤 남은 어두운 부스러기
    n, lab, st, _ = cv2.connectedComponentsWithStats(u8(g[..., 3] > 24), connectivity=4)
    if n > 2:
        mx = np.zeros(n); np.maximum.at(mx, lab.ravel(), g[..., :3].max(2).ravel()); bad = (st[:, 4] < 60) & (mx < 90); bad[0] = False; g[bad[lab], 3] = 0
    g[g[..., 3] < 6] = 0; return g, h
def pick(k, F, lim):   # → (밝기, 손댈 프레임)
    S = [(f[..., 3] > 30).sum() + 1 for f in F]
    for T in (60, 42, 32, 24, 14):
        v = [seed(f, T).sum() / s for f, s in zip(F, S)]
        if DBG: print(T, [round(float(x), 3) for x in v])
        if sorted(v)[min(len(F) - 1, max(1, len(F) // 5))] < .004: return T, [x > lim for x in v]
    return 0, []
def run(k, T=None):
    F = frames(k)
    body = float(np.median(np.concatenate([f[..., :3].max(2)[f[..., 3] > 200] for f in F])))
    T = T or OVR.get(k.split('_')[0]); on = [True] * len(F)
    if not T: T, on = pick(k, F, .02 if body > 130 else .035)
    if not T or not any(on): return print(k, 'skip', flush=True)
    T2 = min(80, max(30, body * .55))
    o = [clean(f, T, T2)[0] if j else f for f, j in zip(F, on)]
    Image.fromarray(np.concatenate(o, 1).round().astype(np.uint8), 'RGBA').save(path(k), quality=88, method=5)
    print(k, 'T', T, 'T2 %d' % T2, 'frames', ''.join('01'[int(j)] for j in on), flush=True)
if __name__ == '__main__':
    T = None
    for x in sys.argv[1:]:
        if x in ('--hero', '--dbg'): continue
        if x.startswith('--T='): T = int(x[4:]); continue
        for k in ([x] if x in A else [f'{x}_{d}' for d in ('front', 'back', 'left', 'right')]):
            if k in A and A[k].get('n'): run(k, T)
