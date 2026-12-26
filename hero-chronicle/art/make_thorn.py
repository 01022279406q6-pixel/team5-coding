"""v0.76 가시덩굴 수호자(대기 전면 · 후면, 공격, 특수기) · 가시 골렘(공격 전면 · 후면) — 받지 못한 움직이는 원화를 직접 만듦
재료: art/mobs/thorn_src/ = 예전 멈춘 자세 그림(대기 · 공격 · 특수기). 자세 그림을 휘고 눌러(warp) 움츠림 → 내려치기 → 되돌아옴으로 잇고 흙 · 잎 조각을 더함.
수호자 측면 대기는 받은 GIF(cut_r32.py boss_thornGuard_idle), 골렘 대기도 받은 GIF. 그 다음에 돌릴 것.
실행: python3 art/make_thorn.py"""
import json, math, os, re, sys
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_r3_mobs as R
ROOT = R.ROOT; SRC = os.path.join(R.HERE, 'mobs', 'thorn_src'); MED = os.path.join(ROOT, 'media', 'mobs')
OLD = R.old_meta(); W, H, CX, FY = 760, 620, 380, 540   # 작업 칸: 발 = (380, 540)

POSEK = {('thornGuard', 'atk'): 1.14, ('thornGuard', 'sp'): 1.14, ('thornGolem', 'atk'): 1.08}   # 공격 자세 그림의 몸집을 대기와 같게

def meta(): return json.loads(re.search(r'const MOB_ART = (\{.*?\});', open(R.MP, encoding='utf-8').read(), re.S).group(1))
def put(im, ax, ay, k=1.0):
    """그림을 작업 칸에(발 맞춤), 투명도를 곱한 값(float)으로"""
    a = np.array(im.convert('RGBA')).astype(np.float32) / 255; a[..., :3] *= a[..., 3:]
    return cv2.warpAffine(a, np.float32([[k, 0, CX - ax * k], [0, k, FY - ay * k]]), (W, H), flags=cv2.INTER_CUBIC).clip(0, 1)
def still(key, pose, d):
    M = OLD[f'{key}_{pose}_{d}']; return put(Image.open(os.path.join(SRC, f'{key}_{pose}_{d}.webp')), M['ax'], M['h'], POSEK.get((key, pose), 1.0))
def strip(key, d, i, F):
    M = meta()[f'{key}_idle_{d}']; im = Image.open(os.path.join(MED, f'{key}_idle_{d}.webp')); i %= M['n']
    return put(im.crop((i * M['w'], 0, (i + 1) * M['w'], M['h'])), M['ax'], M['h'], 1 / F)

YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
def warp(im, ht, sy=1.0, lean=0.0, bulge=0.0, arm=0.0, nod=0.0, dx=0.0):
    """ht: 몸 키. sy 세로 늘임 · lean 윗몸이 옆으로 밀림(px) · bulge 가슴 부풂 · arm 양팔 오르내림(px) · nod 머리 숙임(px)"""
    u = np.clip((FY - YY) / (ht * sy), -0.2, 1.4); up = np.clip(u, 0, 1.3)
    x = XX - CX - dx - lean * up ** 1.5; wide = (1 + (1 / sy - 1) * 0.55) * (1 + bulge * np.exp(-((u - 0.62) / 0.2) ** 2))
    sx = x / wide; side = np.clip((np.abs(sx) / (ht * 0.36)), 0, 1) ** 2 * np.exp(-((u - 0.5) / 0.28) ** 2)
    y = FY - u * ht + arm * side - nod * np.clip((u - 0.72) / 0.2, 0, 1)
    y = np.where(YY > FY, YY, y)
    return cv2.remap(im, (sx + CX).astype(np.float32), y.astype(np.float32), cv2.INTER_CUBIC, borderValue=0).clip(0, 1)
def glow(im, g):
    """초록 눈 · 빛을 숨 쉬듯 밝게"""
    a = im[..., 3:]; c = im[..., :3] / np.maximum(a, .01); m = ((c[..., 1] > .62) & (c[..., 0] < c[..., 1] * .62)).astype(np.float32)
    b = cv2.GaussianBlur(m, (0, 0), 4) * g; o = im.copy(); o[..., 1] += b * .55; o[..., 2] += b * .22; o[..., 0] += b * .12; o[..., 3] = np.maximum(o[..., 3], np.minimum(1, b * .6))
    return o.clip(0, 1)
def blur(im, d, ang=90):
    n = max(3, int(d) | 1); k = np.zeros((n, n), np.float32); c = n // 2; r = math.radians(ang)
    for t in np.linspace(-c, c, n * 2): k[int(round(c + t * math.sin(r))), int(round(c + t * math.cos(r)))] = 1
    return cv2.filter2D(im, -1, k / k.sum())
def over(top, bot): return top + bot * (1 - top[..., 3:])

COL = [(118, 150, 62), (150, 178, 84), (92, 74, 48), (126, 100, 62), (66, 96, 40), (214, 226, 170)]
def bits(t, seed, n, x0, spread, v=300, up=1.0, g=760, size=7, y0=0):
    """흙 · 잎 · 가시 조각: t초 뒤 자리 (2배로 그려 줄임)"""
    if t <= 0: return np.zeros((H, W, 4), np.float32)
    rs = np.random.RandomState(seed); im = np.zeros((H * 2, W * 2, 4), np.float32)
    for i in range(n):
        a = rs.uniform(-math.pi * .95, -math.pi * .05); sp = v * rs.uniform(.35, 1); life = rs.uniform(.3, .62); c = np.array(COL[rs.randint(len(COL))]) / 255; s0 = size * rs.uniform(.5, 1.25); r0, r1 = rs.uniform(0, 6.3), rs.uniform(-9, 9); xs = rs.uniform(-1, 1)
        q = t / life
        if q >= 1: continue
        x = CX + x0 + xs * spread + math.cos(a) * sp * t; y = FY - y0 + math.sin(a) * sp * up * 1.6 * t + .5 * g * t * t
        if y > FY + 14: y = FY + 14
        s = s0 * (1 - q * q * .7); an = r0 + r1 * t
        p = np.array([(math.cos(an) * s * 1.5, math.sin(an) * s * 1.5), (math.cos(an + 1.7) * s * .55, math.sin(an + 1.7) * s * .55), (-math.cos(an) * s, -math.sin(an) * s), (math.cos(an - 1.7) * s * .55, math.sin(an - 1.7) * s * .55)])
        pts = ((p + (x, y)) * 2 * 8).astype(np.int32)
        cv2.fillPoly(im, [pts], (*[float(v_) for v_ in c], 1.0), cv2.LINE_AA, 3)
        cv2.line(im, tuple(int(v_) for v_ in pts[0]), tuple(int(v_) for v_ in pts[2]), (*[float(min(1, v_ * 1.4)) for v_ in c], 1.0), 1, cv2.LINE_AA, 3)
    return cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).clip(0, 1)
def dust(t, x0, w, k=1.0):
    """발밑 흙먼지(납작한 고리가 퍼짐)"""
    if t <= 0 or t > .45: return np.zeros((H, W, 4), np.float32)
    q = t / .45; r = w * (.45 + .75 * q); e = np.hypot((XX - CX - x0) / r, (YY - FY + 4) / (r * .3))
    n = .72 + .28 * np.sin(np.arctan2(YY - FY + 4, XX - CX - x0) * 9 + 2); a = np.exp(-((e - .85) / .2) ** 2) * n * (1 - q) * .55 * k
    return np.dstack([a * .62, a * .58, a * .38, a]).astype(np.float32)

def save(key, pose, d, fr, F, fps, extra=None):
    al = np.max([f[..., 3] for f in fr], axis=0) > .06; ys, xs = np.where(al); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    w, h = max(1, round((x1 - x0) * F)), max(1, round((y1 - y0) * F)); out = Image.new('RGBA', (w * len(fr), h))
    for i, f in enumerate(fr):
        c = cv2.resize(f[y0:y1, x0:x1], (w, h), interpolation=cv2.INTER_AREA); a = c[..., 3:]; c = np.concatenate([np.where(a > .004, c[..., :3] / np.maximum(a, .004), 0), a], axis=2)
        out.paste(Image.fromarray((c.clip(0, 1) * 255).round().astype(np.uint8), 'RGBA'), (i * w, 0))
    nm = f'{key}_{pose}_{d}'; out.save(os.path.join(MED, nm + '.webp'), quality=88, method=6)
    m = {'w': w, 'h': h, 'ax': round((CX - x0) * F, 1), 'ay': round((FY - y0) * F, 1), 'n': len(fr), 'fps': fps}
    R.meta_rw(lambda c: c.update({nm: m})); print(nm, m, flush=True)

def idle(key, d, F, n=16):
    im = still(key, 'idle', d); ht = OLD[f'{key}_idle_{d}']['h']; fr = []
    for i in range(n):
        p = 2 * math.pi * i / n; s = math.sin(p)
        fr.append(glow(warp(im, ht, sy=1 + .012 * s, lean=3.2 * math.sin(p - .9), bulge=.028 * s, arm=5 * math.sin(p - .7), nod=2.4 * math.sin(p + .5)), .35 + .35 * s) if d != 'back' else warp(im, ht, sy=1 + .012 * s, lean=-3.2 * math.sin(p - .9), bulge=.028 * s, arm=5 * math.sin(p - .7), nod=-2 * math.sin(p + .5)))
    save(key, 'idle', d, fr, F, 9)

DIRX = {'front': 0.25, 'back': -0.25, 'left': -1, 'right': 1}; DT = 1 / 15
def attack(key, pose, d, F, smash=False):
    """14장: 움츠림(0~3) → 자세 그림으로 확 바뀜(4~5) → 때림(6) → 버팀 → 되돌아옴(11~13)"""
    dx = DIRX[d]; hi = OLD[f'{key}_idle_{d}']['h']; ha = OLD[f'{key}_{pose}_{d}']['h'] * POSEK.get((key, pose), 1.0)
    base = [still(key, 'idle', d)] * 14 if key == 'thornGuard' and d in ('front', 'back') else [strip(key, d, i, F) for i in range(14)]
    P = still(key, pose, d); fr = []
    B = lambda i, **k: warp(base[i], hi, **k)
    A = lambda **k: warp(P, ha, **k)
    if pose == 'sp':    # 두 팔을 치켜들며 덩굴을 불러냄
        seq = [B(0, sy=.985, nod=3), B(1, sy=.95, nod=8, arm=-4), B(2, sy=.9, nod=14, arm=-8, bulge=.03), B(3, sy=.875, nod=17, arm=-10, bulge=.04),
               blur(A(sy=.84, arm=8), 15), A(sy=1.07, bulge=.05), A(sy=1.035, bulge=.05, nod=-4), A(sy=1.0, bulge=.03), A(sy=1.012, bulge=.045, lean=2.5), A(sy=1.0, bulge=.03, lean=-2.5), A(sy=1.012, bulge=.045, lean=2), A(sy=.97, nod=5),
               B(12, sy=.94, nod=8, arm=-5), B(13, sy=.985, nod=2)]
        t0 = 4
        for i, f in enumerate(seq):
            t = (i - t0) * DT; g = max(0, 1 - abs(i - 6) / 4)
            f = glow(f, .2 + 1.1 * g) if d != 'back' else f
            fr.append(over(bits(t, 11, 34, 0, 150, v=330, g=520, size=6.5), over(bits(t - .13, 12, 22, 0, 170, v=260, g=420, size=5.5), over(f, dust(t, 0, 190)))))
    elif smash:         # 가시 골렘: 덩굴 채찍을 치켜든 자세 → 온몸으로 내려침
        L = 26 * dx
        seq = [B(0, sy=.985), B(1, sy=.95, nod=5, lean=-L * .3), B(2, sy=.91, nod=9, lean=-L * .5),
               blur(A(sy=.9, lean=-L * .4), 11), A(sy=1.05, lean=-L), A(sy=1.065, lean=-L * 1.25, bulge=.03), A(sy=1.04, lean=-L * 1.1, bulge=.04),
               blur(A(sy=.86, lean=L * 1.2, nod=8), 25), B(8, sy=.8, nod=22, lean=L * .8, arm=16), B(9, sy=.84, nod=17, lean=L * .6, arm=11), B(10, sy=.9, nod=10, lean=L * .4, arm=6), B(11, sy=.95, nod=5, lean=L * .2), B(12, sy=.985, nod=2), B(13)]
        for i, f in enumerate(seq):
            t = (i - 7) * DT; fr.append(over(bits(t, 21, 36, 60 * dx, 90, v=360, g=820, size=6.5), over(f, dust(t, 50 * dx, 170, 1.2))))
    else:               # 수호자: 팔을 뒤로 뺐다가 땅을 훑어 내려침
        L = 30 * dx
        seq = [B(0, sy=.99), B(1, sy=1.015, lean=-L * .4, nod=-3), B(2, sy=1.035, lean=-L * .8, arm=9, nod=-6, bulge=.03), B(3, sy=1.04, lean=-L, arm=13, nod=-7, bulge=.045),
               blur(A(sy=1.12, lean=-L * .5, dx=-10 * dx), 21), blur(A(sy=.93, lean=L * .5, dx=8 * dx), 9), A(sy=.95, lean=L * .55, dx=9 * dx), A(sy=.985, lean=L * .4, dx=6 * dx), A(sy=1.0, lean=L * .3, dx=4 * dx), A(sy=1.0, lean=L * .2), A(sy=1.01, lean=L * .1),
               B(11, sy=.93, nod=9, arm=-5, lean=L * .3), B(12, sy=.97, nod=4, lean=L * .15), B(13, sy=.995)]
        for i, f in enumerate(seq):
            t = (i - 4.4) * DT; fr.append(over(bits(t, 31, 34, 70 * dx, 100, v=340, g=800, size=7), over(f, dust(t, 50 * dx, 190, 1.2))))
    save(key, pose, d, fr, F, 15)

if __name__ == '__main__':
    F = R.FG['boss']; only = sys.argv[1:]
    if only == ['golem']:
        for d in ('front', 'back'): attack('thornGolem', 'atk', d, R.FG['mob'], smash=True)
        sys.exit()
    for d in ('front', 'back'): idle('thornGuard', d, F)
    R.meta_rw(lambda c: c.update({'thornGuard_base': round(OLD['thornGuard_base'] * F, 1)}))
    for d in ('front', 'back', 'left', 'right'):
        for p in ('atk', 'sp'): attack('thornGuard', p, d, F)
    for d in ('front', 'back'): attack('thornGolem', 'atk', d, R.FG['mob'], smash=True)
