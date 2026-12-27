"""v0.86 아트 요청서 J3: 3차 직업 움직이는 그림 (art/hero/j3/job3_<직업>_<m|f>_<idle|run|atk>_<fb|side>.webp, 1280×720 · 2칸) → media/hero/*.webp + src/hero_art.js
① 카메라가 당겨지며 몸 크기가 변하는 것을 프레임마다 되돌림 (art/hero/j3_reg.json = 특징점으로 잰 「대기 첫 장 → 그 장면」 변환, art/reg_j3.py)
② 몸(isnet-anime)과 빛(밝기 = 투명도)을 따로 떼어냄 (cut_glow.py) ③ 대기 첫 장의 머리~발 키(HT)를 기준으로 세 동작 · 네 방향의 크기를 맞춤
실행: python3 art/cut_j3.py art/hero/j3 <직업>_<m|f> …"""
import fcntl, json, os, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_motion as CM
import cut_r3_hero as H
import cut_glow as GL
ROOT = CM.ROOT; REG = json.load(open(os.path.join(ROOT, 'art', 'hero', 'j3_reg.json')))
# 대기 첫 장의 (정수리 y, 발 y): 앞 · 뒤 · 왼쪽 · 오른쪽 (무기 · 깃털은 뺌)
HT = {'berserk_m': [(267, 525), (271, 527), (200, 520), (200, 520)], 'berserk_f': [(217, 527), (238, 531), (203, 520), (203, 520)],
      'destroyer_m': [(166, 525), (153, 523), (160, 520), (160, 520)], 'destroyer_f': [(158, 525), (171, 527), (160, 520), (160, 520)],
      'demonkn_m': [(153, 527), (173, 543), (160, 523), (160, 523)], 'demonkn_f': [(160, 528), (0, 492), (160, 518), (160, 518)],
      'vanguard_m': [(192, 527), (217, 537), (193, 525), (193, 525)], 'vanguard_f': [(188, 525), (233, 532), (198, 523), (198, 523)],
      'lancer_m': [(205, 522), (192, 522), (192, 519), (192, 519)], 'lancer_f': [(208, 523), (192, 525), (192, 519), (192, 519)],
      'paladin_m': [(172, 520), (155, 520), (160, 518), (160, 518)], 'paladin_f': [(173, 520), (155, 522), (158, 518), (158, 518)],
      # J3-2 마법사 계열 (모자 · 두건 끝까지)
      'sorceress_m': [(162, 519), (180, 519), (160, 519), (160, 519)], 'sorceress_f': [(202, 519), (160, 519), (160, 519), (160, 519)],
      'battlemage_m': [(184, 519), (160, 521), (163, 519), (163, 519)], 'battlemage_f': [(171, 519), (161, 520), (159, 519), (159, 519)],
      'necromancer_m': [(164, 518), (193, 522), (162, 519), (162, 519)], 'necromancer_f': [(183, 519), (162, 519), (161, 519), (161, 519)],
      'converge_m': [(170, 518), (162, 521), (161, 519), (161, 519)], 'converge_f': [(180, 518), (162, 519), (161, 519), (161, 519)]}
GOAL = {'berserk_m': (212, 212, 240, 240), 'berserk_f': (236, 226, 240, 240), 'sorceress_m': (262,) * 4, 'sorceress_f': (258,) * 4}   # 게임 속 키(px). 광전사는 구부정한 자세라 앞 · 뒤가 작음. 소서리스는 뾰족한 모자만큼 큼
# 달리기 장면의 몸 크기 / 대기 첫 장 (앞 · 뒤 · 측면)
RUNZ = {'berserk_m': (1.28, 1.28, 1.05), 'berserk_f': (1.1, 1.15, 1.2), 'destroyer_m': (1, 1, 1.08), 'destroyer_f': (1, 1, .92), 'demonkn_m': (1, 1, 1.17), 'demonkn_f': (1, 1.05, 1.13),
        'vanguard_m': (.99, .99, 1.16), 'vanguard_f': (.99, .95, 1.1), 'lancer_m': (1, 1, 1.06), 'lancer_f': (1, 1, 1.02), 'paladin_m': (1, 1, 1.02), 'paladin_f': (1, 1, 1.07),
        'sorceress_m': (.94, .96, .98), 'sorceress_f': (.84, .91, .95), 'battlemage_m': (.93, .91, 1), 'battlemage_f': (.95, .8, .95), 'necromancer_m': (.94, .94, .97), 'necromancer_f': (.93, .9, .95), 'converge_m': (.87, .91, .98), 'converge_f': (.91, .95, .95)}
SMOKE = ('berserk_m_atk_side',)
RIM = {'berserk': .52, 'destroyer': .52, 'vanguard': .62, 'demonkn': .66, 'paladin': .5, 'battlemage': .76, 'necromancer': .74, 'sorceress': .72, 'converge': .7}   # 색이 이만큼 짙으면 빛무리
MAGE = ('sorceress', 'battlemage', 'necromancer', 'converge')
DIRS = ('front', 'back', 'left', 'right'); BODY = 360; CW, CH, FX, FY = 1200, 1000, 600, 750

def load(src, name):
    p = os.path.join(src, name + '.gif'); return CM.frames_of(p if os.path.exists(p) else p[:-4] + '.webp')   # 저장소에는 webp 로 줄여 보관 (art/hero/j3)

def track(q, n):
    """프레임마다 변환을 부드럽게 이은 것 (배율, dx, dy): p' = z·p + d. 기울기는 버림"""
    P = []
    for i, r in enumerate(q):
        if not r or r[6] < 15: continue
        z = float(np.hypot(r[0], r[3])); ang = abs(np.degrees(np.arctan2(r[3], r[0])))
        if .35 < z < 1.6 and ang < 9 and (r[6] >= 25 or i < 4 or i > n - 5): P.append((i, np.log(z), r, r[6]))
    if not P: return None
    med = lambda S: sorted(S, key=lambda p: -p[3])[0]
    I, L, X, Y = [], [], [], []
    for i, lz, r, w in P: I.append(i); L.append(lz); X.append(r[0] * 320 + r[1] * 350 + r[2]); Y.append(r[3] * 320 + r[4] * 350 + r[5])
    x = np.arange(n); f = lambda v: np.convolve(np.pad(np.interp(x, I, v), 2, mode='edge'), [.1, .2, .4, .2, .1], 'valid')
    return np.exp(f(L)), f(X), f(Y)   # 배율, 대기의 점 (320, 350) 이 간 자리

def warp(c, z, px, py, ht):
    """대기의 (320, 발) 이 칸의 (FX, FY) 에, 키가 BODY 가 되게"""
    k = BODY / (ht[1] - ht[0]) / z; fy = py + (ht[1] - 350) * z; M = np.float32([[k, 0, FX - px * k], [0, k, FY - fy * k]])
    e = np.zeros(c.shape[:2], np.float32); e[1:-1, 1:-1] = 1; e = np.minimum(1, cv2.distanceTransform((e > 0).astype(np.uint8), cv2.DIST_L2, 3) / 40)   # 칸 끝에서 잘린 빛은 서서히 사라지게
    return cv2.warpAffine(c, M, (CW, CH), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC), cv2.warpAffine(e, M, (CW, CH), flags=cv2.INTER_LINEAR)

def seam(fr, lo, a1, l0, l1):
    sm = [cv2.resize(f, None, fx=.2, fy=.2, interpolation=cv2.INTER_AREA).astype(np.float32) for f in fr]; on = np.max([x.max(axis=2) for x in sm], axis=0) > 30
    D = lambda i, j: float(np.abs(sm[i] - sm[j])[on].mean()); step = float(np.median([D(i, i + 1) for i in range(len(fr) - 1)])); best = None
    for a in range(lo, a1):
        for e in range(a + l0, min(len(fr), a + l1 + 1)):
            if best is None or D(a, e) < best[0]: best = (D(a, e), a, e)
    return best[1], best[2], best[0] / step

def one(src, who, pose, di):
    k = 'fb' if di < 2 else 'side'; s = di % 2; ht = HT[who][di]; fr = load(src, f'job3_{who}_{pose}_{k}'); CM.kill_watermark(fr)
    fr = [np.ascontiguousarray(f[:, s * 640:s * 640 + 640]) for f in fr]; n = len(fr)
    if ht[0] == 0:   # 정수리를 첫 장에서 바로 잼
        i0 = load(src, f'job3_{who}_idle_{k}')[0][:, s * 640:s * 640 + 640].max(axis=2); ht = (int(np.where((i0 > 45).sum(axis=1) > 8)[0][0]), ht[1]); print('   ', who, DIRS[di], '정수리', ht)
    pp = False
    if pose == 'run':
        z = np.full(n, RUNZ[who][min(di, 2)]); px = np.full(n, 320.); py = np.full(n, 350.)   # 자리는 아래에서 맞춤
        m = np.median([f.max(axis=2) for f in fr[n // 3:]], axis=0); ys, xs = np.where(m > 40); py += np.percentile(ys, 99.5) - (350 + (ht[1] - 350) * z[0]); px[:] = np.median(xs)
    else: z, px, py = track(REG[f'{who}_{pose}_{k}_{s}'], n)
    W = [warp(f, z[i], px[i], py[i], ht) for i, f in enumerate(fr)]
    if pose == 'atk': idx = list(range(1, min(n, 30), 2))[:15]
    elif pose == 'run': a, e, q = seam([w[0] for w in W], 8 if k == 'fb' else 3, 16, 8, 18); idx = list(range(a, e)); print('   ', who, pose, DIRS[di], '구간', a, e, '이음매/한 걸음', round(q, 2))
    else:
        a, e, q = seam([w[0] for w in W], 0, 12, 14, 24); pp = q > 1.6; idx = list(range(0, 15)) if pp else list(range(a, e)); print('   ', who, pose, DIRS[di], '구간', a, e, '이음매/한 걸음', round(q, 2))
    C = [W[i][0] for i in idx]; E = [W[i][1] for i in idx]; x0, y0 = FX - 400, FY - 600
    Bs = []
    for B in GL.bodies([np.ascontiguousarray(c[y0:y0 + 800, x0:x0 + 800]) for c in C], True, f'j3_{who}_{pose}_{DIRS[di]}'):
        o = np.zeros((CH, CW), np.float32); o[y0:y0 + 800, x0:x0 + 800] = B; Bs.append(o)
    if f'{who}_{pose}_{k}' in SMOKE:   # 숨 고를 때의 입김을 몸으로 본 것: 뒤쪽 장면의 얼굴 앞만 흐린 빛으로
        for B, c in zip(Bs[8:], C[8:]):
            m = (cv2.dilate(cv2.GaussianBlur(c.max(axis=2), (0, 0), 2), np.ones((15, 15))) < 95) & (B > .3); m[FY - 190:] = False; m[:, FX - 45 if s == 0 else 0:CW if s == 0 else FX + 45] = False
            B[cv2.dilate(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, GL.K(9)), GL.K(19)) * (c.max(axis=2) < 95) > 0] = 0
    staff = []
    if not (who.startswith('destroyer') and pose == 'atk'):   # 몸에 붙어 있는 무채색(쇠 · 가죽)인데 몸에서 빠진 발끝 · 창대: 몸으로
        for B, c in zip(Bs, C):
            f = cv2.GaussianBlur(c, (0, 0), 1).astype(np.float32); mx = f.max(axis=2); g = (mx > 30) & (mx - f.min(axis=2) < mx * .36); g[FY - 150:FY + 20] |= ((mx > 13) & (mx - f.min(axis=2) < mx * .62))[FY - 150:FY + 20]; g &= cv2.dilate(mx, GL.K(21)) < 225
            job = who.split('_')[0]; warm = (mx > (26 if job == 'necromancer' else 45)) & (mx < 235) & (f[..., 0] > f[..., 2] * 1.04) & (mx - f.min(axis=2) < mx * .55) if job in MAGE[1:] else None   # 빛 곁의 뼈 · 나무 · 살(따뜻한 색): 이 직업들의 빛은 푸른색뿐이라 갈림
            if warm is not None: g |= warm
            on = ((B > .5) | g).astype(np.uint8)
            nn, lab, st, _ = cv2.connectedComponentsWithStats(on, connectivity=4); keep = np.zeros(nn, bool); keep[np.unique(lab[B > .5])] = True; keep[0] = False; add = keep[lab] & g
            if job == 'necromancer':   # 지팡이의 뼈 머리는 떨어져 있어도 몸. 머리와 손 사이의 어두운 자루도
                bone = cv2.morphologyEx(cv2.morphologyEx((warm & (mx > 45)).astype(np.uint8), cv2.MORPH_OPEN, GL.K(5)), cv2.MORPH_CLOSE, GL.K(21)) > 0
                add |= bone | (cv2.dilate(bone.astype(np.uint8), GL.K(61)) > 0) & (mx > 14) & (mx - f.min(axis=2) < mx * .7) & (cv2.dilate(mx, GL.K(21)) < 225); staff.append(add & (cv2.dilate(bone.astype(np.uint8), GL.K(61)) > 0))
            add = cv2.morphologyEx(add.astype(np.uint8), cv2.MORPH_CLOSE, GL.K(7)); B[:] = np.maximum(B, cv2.GaussianBlur(add.astype(np.float32), (0, 0), .7))
    if who.split('_')[0] in RIM:   # 빛나는 갑옷 · 무기 둘레의 어두운 빛무리를 몸으로 본 것: 바깥과 이어진 「어둡고 색이 짙은」 곳은 흐린 빛으로
        core = lambda B, k, d: cv2.dilate(cv2.morphologyEx((B > .5).astype(np.uint8), cv2.MORPH_OPEN, GL.K(k)), GL.K(d)) > 0
        lit = [int((c.max(axis=2) > 225).sum()) for c in C]; rest = max(lit[0], lit[1], lit[-1]); flash = [n > rest * 1.4 + 300 for n in lit]; flash = [any(flash[max(0, k - 3):k + 2]) for k in range(len(C))]   # 섬광이 스러지는 장면까지
        calm = [k for k in range(len(C)) if not flash[k]] or [0]
        still = core(np.max([Bs[0], Bs[1], Bs[-1]], axis=0), 75, 23); body = {k: core(Bs[k], 67, 19) for k in calm}   # 가만히 선 장면의 몸통 · 섬광이 없는 장면들의 몸통
        for i, (B, c) in enumerate(zip(Bs, C)):
            if not flash[i] and (who.startswith('converge') or who.startswith('necromancer') and pose == 'run'): continue   # 어두운 옷에 구멍이 나지 않게 섬광 장면만
            f = cv2.GaussianBlur(c, (0, 0), 1.6).astype(np.float32); mx = f.max(axis=2); sat = mx - f.min(axis=2); t = RIM[who.split('_')[0]]
            job = who.split('_')[0]; mage = job in MAGE; glow = cv2.dilate(((mx > 150) & (sat > mx * (.42 if job == 'paladin' else .6)) | mage & (mx > 235)).astype(np.uint8), GL.K(121 if mage and flash[i] else 61 if mage else 45)) > 0
            dim = (mx < (115 if mage else 75)) & ((sat > mx * t) | (mx < ((62 if flash[i] else 50) if job == 'sorceress' else 30 if mage else 36))) & glow
            if mage: dim[FY - 80:] = False   # 발 둘레는 그대로
            trunk = still | (body[max([k for k in calm if k <= i] or [calm[0]])] | body[min([k for k in calm if k >= i] or [calm[-1]])]) if mage else cv2.dilate(cv2.morphologyEx((B > .5).astype(np.uint8), cv2.MORPH_OPEN, GL.K(67)), GL.K(23)) > 0   # 몸통 · 망토는 지킴
            if staff: trunk = trunk | (cv2.dilate(staff[i].astype(np.uint8), GL.K(5)) > 0)
            low = (B < .3) | (dim & ~trunk); _, lab = cv2.connectedComponents(low.astype(np.uint8), connectivity=4)
            q = cv2.morphologyEx(((lab == lab[0, 0]) & (B >= .3)).astype(np.uint8), cv2.MORPH_OPEN, GL.K(3)); B *= 1 - np.minimum(1, cv2.GaussianBlur(q.astype(np.float32), (0, 0), 1) * 1.5)
    if who.split('_')[0] in ('converge', 'necromancer'):   # 거의 검은 옷 그늘에 난 구멍 메우기: 그늘에는 희미한 점이 남아 있고 진짜 배경은 정확히 0
        for i, (B, c) in enumerate(zip(Bs, C)):
            if flash[i]: continue
            mx = c.max(axis=2); sat = mx.astype(np.float32) - c.min(axis=2); m = (B > .5).astype(np.uint8); area = cv2.morphologyEx(m, cv2.MORPH_CLOSE, GL.K(41)) > 0
            lamp = cv2.dilate(((mx > 150) & (sat > mx * .6)).astype(np.uint8), GL.K(45)) > 0 if who.startswith('necromancer') else np.zeros(mx.shape, bool)
            fill = (cv2.morphologyEx((mx > 4).astype(np.uint8), cv2.MORPH_CLOSE, GL.K(9)) > 0) & area & ~lamp; on = (m > 0) | fill
            nn, lab, st, _ = cv2.connectedComponentsWithStats((~on).astype(np.uint8), connectivity=4); ys = np.where(m)[0]; waist = (ys.min() + ys.max()) / 2
            gap = (st[:, 4] < 1500) & (st[:, 1] > waist); gap[0] = False; fill |= gap[lab]   # 허리 아래의 막힌 작은 틈
            B[:] = np.maximum(B, cv2.GaussianBlur(cv2.morphologyEx(fill.astype(np.uint8), cv2.MORPH_OPEN, GL.K(3)).astype(np.float32), (0, 0), .7))
    bot, mid, tp = [], [], []
    for B in Bs:
        ys, xs = np.where(B > .5); b = np.percentile(ys, 99.9); t = np.percentile(ys, .5); q = np.where((B[int(b - BODY * .75):int(b - BODY * .35)] > .5).sum(axis=0) > 20)[0]; bot.append(b); tp.append(t); mid.append((q.min() + q.max()) / 2 if len(q) else FX)
    N = len(idx); t = np.arange(N) / max(1, N - 1)
    if pose == 'atk': by = np.median(bot[:2]) * (1 - t) + np.median(bot[-2:]) * t; bx = np.full(N, np.mean(mid[:2]))
    elif pose == 'idle': by = np.full(N, np.median(bot)); bx = np.full(N, np.median(mid))
    else: by = np.full(N, np.percentile(bot, 80)); bx = np.convolve(np.pad(mid, 2, mode='wrap'), [.2] * 5, 'valid')   # 달리기: 몸통이 옆으로 흔들리는 것을 눌러 줌
    if pose == 'run': bx = np.median(mid) + .6 * (bx - np.median(mid))
    cells = []
    for c, e, B, x, y in zip(C, E, Bs, bx, by):
        r = GL.cell(c, B); r[..., 3] = np.where(B > .5, r[..., 3], (r[..., 3] * e).round()).astype(np.uint8)
        nn, lab, st, _ = cv2.connectedComponentsWithStats((r[..., 3] > 2).astype(np.uint8), 8); hi = np.zeros(nn, np.uint8); np.maximum.at(hi, lab.ravel(), r[..., 3].ravel())
        bad = (st[:, 4] < 400) & (hi < 90); bad[0] = False; r[bad[lab]] = 0   # 압축 티끌
        cells.append(cv2.warpAffine(r, np.float32([[1, 0, round(FX - x)], [0, 1, round(FY - y)]]), (CW, CH), flags=cv2.INTER_NEAREST))
    al = np.max([c[..., 3] for c in cells], axis=0) > 14; ys, xs = np.where(al); X0, X1, Y0, Y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    g = GOAL.get(who, (240,) * 4)[di] / BODY; key = f'{who}_{pose}_{DIRS[di]}'
    w, h = CM.save_strip([np.ascontiguousarray(c[Y0:Y1, X0:X1]) for c in cells], g, os.path.join(ROOT, 'media', 'hero', key + '.webp'))
    print('  ', key, (w, h), N, '배율', round(z[idx[0]], 2), '→', round(z[idx[-1]], 2), '몸', [round((b - t) * g) for b, t in zip(bot, tp)][::5], '발 흔들림', round((max(bot) - min(bot)) * g), flush=True)
    r = {'w': w, 'h': h, 'ax': round((FX - X0) * g, 1), 'ay': round((FY - Y0) * g, 1), 'n': N, 'fps': 15 if pose == 'atk' else 10}
    if pp: r['pp'] = 1
    return key, r

if __name__ == '__main__':
    src = sys.argv[1]; poses = os.environ.get('POSES', 'idle,run,atk').split(',')
    for who in sys.argv[2:]:
        res = dict(one(src, who, p, d) for p in poses for d in range(4))
        with open(os.path.join(ROOT, 'art', 'hero', '.lock_j3'), 'w') as lk: fcntl.flock(lk, fcntl.LOCK_EX); m = H.load(); m.update(res); H.save(m)
