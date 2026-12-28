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
      'converge_m': [(170, 518), (162, 521), (161, 519), (161, 519)], 'converge_f': [(180, 518), (162, 519), (161, 519), (161, 519)],
      # J3-3 궁수 계열 (깃털 · 활 · 총 · 렌치 · 포는 뺌). mechanic_f 후면 대기는 발이 잘린 원본 대신 달리기 첫 장면에 숨쉬기를 준 것
      'sharpeye_m': [(176, 518), (177, 516), (170, 519), (170, 519)], 'sharpeye_f': [(178, 516), (167, 517), (175, 517), (175, 517)],
      'deadeye_m': [(171, 521), (160, 526), (161, 518), (161, 518)], 'deadeye_f': [(164, 519), (157, 526), (159, 522), (159, 522)],
      'weaponmaster_m': [(162, 516), (160, 519), (158, 516), (158, 516)], 'weaponmaster_f': [(162, 517), (159, 518), (157, 516), (157, 516)],
      'spitfire_m': [(203, 520), (175, 517), (163, 518), (163, 518)], 'spitfire_f': [(161, 519), (168, 517), (175, 516), (175, 516)],
      'mechanic_m': [(162, 517), (181, 516), (175, 517), (175, 517)], 'mechanic_f': [(163, 518), (166, 488), (160, 516), (160, 516)],
      'launcher_m': [(190, 517), (236, 515), (182, 517), (182, 517)], 'launcher_f': [(190, 516), (199, 524), (180, 517), (180, 517)],
      # J3-4 투사 계열 (원본은 art/fix_j3_4.py 로 손본 것)
      'asura_m': [(172, 518), (163, 517), (157, 517), (157, 517)], 'asura_f': [(163, 517), (162, 521), (159, 517), (159, 517)],
      'dualfist_m': [(157, 517), (160, 518), (160, 517), (160, 517)], 'dualfist_f': [(160, 515), (187, 517), (158, 516), (158, 516)],
      'infighter_m': [(160, 514), (174, 515), (168, 510), (168, 510)], 'infighter_f': [(163, 511), (166, 515), (165, 515), (165, 515)],
      'vajra_m': [(164, 511), (161, 518), (168, 520), (168, 520)], 'vajra_f': [(168, 518), (159, 519), (158, 519), (158, 519)],
      'kagemusha_m': [(155, 521), (162, 517), (157, 517), (157, 517)], 'kagemusha_f': [(157, 519), (159, 517), (160, 516), (160, 516)],
      'sealmaster_m': [(162, 517), (163, 517), (159, 516), (159, 516)], 'sealmaster_f': [(158, 516), (161, 519), (159, 519), (159, 519)],
      # J3-5 암살자 계열 (베놈 여 후면 달리기는 art/fix_j3_5.py 로 머리를 바꾼 것)
      'phantom_m': [(157, 520), (159, 592), (156, 516), (156, 516)], 'phantom_f': [(159, 517), (158, 582), (158, 516), (158, 516)],
      'gambler_m': [(170, 519), (164, 517), (168, 517), (168, 517)], 'gambler_f': [(157, 518), (158, 521), (169, 517), (169, 517)],
      'reaper_m': [(158, 518), (161, 555), (159, 518), (159, 518)], 'reaper_f': [(160, 523), (160, 573), (156, 517), (156, 517)],
      'venom_m': [(159, 517), (160, 520), (155, 517), (155, 517)], 'venom_f': [(158, 519), (163, 524), (159, 517), (159, 517)]}
GOAL = {'berserk_m': (212, 212, 240, 240), 'berserk_f': (236, 226, 240, 240), 'sorceress_m': (262,) * 4, 'sorceress_f': (258,) * 4}   # 게임 속 키(px). 광전사는 구부정한 자세라 앞 · 뒤가 작음. 소서리스는 뾰족한 모자만큼 큼
# 달리기 장면의 몸 크기 / 대기 첫 장 (앞 · 뒤 · 측면)
RUNZ = {'berserk_m': (1.28, 1.28, 1.05), 'berserk_f': (1.1, 1.15, 1.2), 'destroyer_m': (1, 1, 1.08), 'destroyer_f': (1, 1, .92), 'demonkn_m': (1, 1, 1.17), 'demonkn_f': (1, 1.05, 1.13),
        'vanguard_m': (.99, .99, 1.16), 'vanguard_f': (.99, .95, 1.1), 'lancer_m': (1, 1, 1.06), 'lancer_f': (1, 1, 1.02), 'paladin_m': (1, 1, 1.02), 'paladin_f': (1, 1, 1.07),
        'sorceress_m': (.94, .96, .98), 'sorceress_f': (.84, .91, .95), 'battlemage_m': (.93, .91, 1), 'battlemage_f': (.95, .8, .95), 'necromancer_m': (.94, .94, .97), 'necromancer_f': (.93, .9, .95), 'converge_m': (.87, .91, .98), 'converge_f': (.91, .95, .95),
        'sharpeye_m': (.93, .92, .96), 'sharpeye_f': (.93, .9, .98), 'deadeye_m': (.95, .92, .98), 'deadeye_f': (.94, .92, .94), 'weaponmaster_m': (.94, .91, .93), 'weaponmaster_f': (.92, .9, .92),
        'spitfire_m': (1.05, .95, .97), 'spitfire_f': (.94, .92, 1), 'mechanic_m': (.94, .95, 1.01), 'mechanic_f': (.92, .98, 1), 'launcher_m': (.96, 1.21, .95), 'launcher_f': (.93, .97, .96),
        'asura_m': (.98, .96, 1.1), 'asura_f': (1.02, .92, 1.08), 'dualfist_m': (.92, .93, .97), 'dualfist_f': (.98, 1.05, .98), 'infighter_m': (.96, .95, 1.03), 'infighter_f': (1.0, .93, .98),
        'vajra_m': (.95, .9, .92), 'vajra_f': (.94, .9, .92), 'kagemusha_m': (.89, .94, 1.05), 'kagemusha_f': (.9, .9, 1.02), 'sealmaster_m': (.93, .91, .92), 'sealmaster_f': (.95, .91, .94),
        'phantom_m': (.97, .77, 1.0), 'phantom_f': (.9, .77, .97), 'gambler_m': (.97, .95, .98), 'gambler_f': (.93, .92, .99),
        'reaper_m': (.91, .86, 1.0), 'reaper_f': (.94, .79, .98), 'venom_m': (.97, .96, .94), 'venom_f': (.94, .97, .98)}
SMOKE = ('berserk_m_atk_side',)
RIM = {'berserk': .52, 'destroyer': .52, 'vanguard': .62, 'demonkn': .66, 'paladin': .5, 'battlemage': .76, 'necromancer': .74, 'sorceress': .72, 'converge': .7,
       'sharpeye': .53, 'deadeye': .88, 'weaponmaster': .8, 'spitfire': .76, 'mechanic': .86, 'launcher': .88,
       'asura': .8, 'dualfist': .74, 'infighter': .8, 'vajra': .82, 'kagemusha': .7, 'sealmaster': .8, 'phantom': .62, 'gambler': .84, 'reaper': .84, 'venom': .78}   # 색이 이만큼 짙으면 빛무리
MAGE = ('sorceress', 'battlemage', 'necromancer', 'converge')
ARCH = ('sharpeye', 'deadeye', 'weaponmaster', 'spitfire', 'mechanic', 'launcher', 'asura', 'dualfist', 'infighter', 'vajra', 'kagemusha', 'sealmaster', 'phantom', 'gambler', 'reaper', 'venom')   # 빛무리 정리는 쏘는 장면에만 (옷 색이 짙어서)
FIXZ = {'infighter_f_atk_side': .915, 'vajra_m_atk_side': .96, 'infighter_m_atk_side': .945}
ZOOM = {'dualfist_m_atk_side': (.525, [440, 454, 463, 479, 486, 502, 514, 515], 176, 259, 9)}   # 앞부분에 카메라가 다가가는 영상: (첫 배율, 장마다 발 줄, 첫 장과 끝 장의 머리띠~발 길이, 가로로 밀린 만큼)
FIGHT = ('asura', 'dualfist', 'infighter', 'vajra', 'kagemusha', 'sealmaster', 'phantom', 'gambler', 'reaper', 'venom')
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
    elif f'{who}_{pose}_{k}' in ZOOM:
        z0, ft, h0, h1, dx = ZOOM[f'{who}_{pose}_{k}']; ft = np.float64(ft + [ft[-1]] * (n - len(ft))); t = (ft - ft[0]) / (ft[-1] - ft[0]); z = z0 * (1 + (h1 / h0 - 1) * t)
        xs = np.where(fr[0].max(axis=2) > 32)[1]; px = np.median(xs) + t * (dx if s else -dx); py = ft - (ht[1] - 350) * z
    elif f'{who}_{pose}_{k}' in FIXZ:   # 대기와 자세가 너무 달라 배율을 못 재는 것: 카메라가 멈춰 있으므로 첫 장에서 잰 값 하나로
        z = np.full(n, FIXZ[f'{who}_{pose}_{k}']); ys, xs = np.where(fr[0].max(axis=2) > 32); px = np.full(n, float(np.median(xs))); py = np.full(n, np.percentile(ys, 99.8) - (ht[1] - 350) * z[0])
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
            if job == 'deadeye': g |= (mx > 16) & (mx - f.min(axis=2) < mx * .5) & (cv2.dilate(mx, GL.K(21)) < 225)   # 거의 검은 활대
            on = ((B > .5) | g).astype(np.uint8)
            nn, lab, st, _ = cv2.connectedComponentsWithStats(on, connectivity=4); keep = np.zeros(nn, bool); keep[np.unique(lab[B > .5])] = True; keep[0] = False; add = keep[lab] & g
            if job == 'necromancer':   # 지팡이의 뼈 머리는 떨어져 있어도 몸. 머리와 손 사이의 어두운 자루도
                bone = cv2.morphologyEx(cv2.morphologyEx((warm & (mx > 45)).astype(np.uint8), cv2.MORPH_OPEN, GL.K(5)), cv2.MORPH_CLOSE, GL.K(21)) > 0
                add |= bone | (cv2.dilate(bone.astype(np.uint8), GL.K(61)) > 0) & (mx > 14) & (mx - f.min(axis=2) < mx * .7) & (cv2.dilate(mx, GL.K(21)) < 225); staff.append(add & (cv2.dilate(bone.astype(np.uint8), GL.K(61)) > 0))
            add = cv2.morphologyEx(add.astype(np.uint8), cv2.MORPH_CLOSE, GL.K(7)); B[:] = np.maximum(B, cv2.GaussianBlur(add.astype(np.float32), (0, 0), .7))
    if who.split('_')[0] in RIM and (pose == 'atk' or who.split('_')[0] not in ARCH):   # 빛나는 갑옷 · 무기 둘레의 어두운 빛무리를 몸으로 본 것: 바깥과 이어진 「어둡고 색이 짙은」 곳은 흐린 빛으로
        core = lambda B, k, d: cv2.dilate(cv2.morphologyEx((B > .5).astype(np.uint8), cv2.MORPH_OPEN, GL.K(k)), GL.K(d)) > 0
        lit = [int((c.max(axis=2) > 225).sum()) for c in C]
        if who.split('_')[0] in ARCH: lit = [n + int(((c.max(axis=2) > 125) & (c.max(axis=2).astype(int) - c.min(axis=2) > c.max(axis=2) * .64)).sum()) for n, c in zip(lit, C)]   # 색이 짙은 빛도
        rest = max(lit[0], lit[1], lit[-1]); flash = [n > rest * 1.4 + 300 for n in lit]; real = flash; first = real.index(True) if True in real else 99; flash = [any(flash[max(0, k - 3):k + 2]) for k in range(len(C))]   # 섬광이 스러지는 장면까지
        calm = [k for k in range(len(C)) if not flash[k]] or [0]
        still = core(np.max([Bs[0], Bs[1], Bs[-1]], axis=0), 75, 23); body = {k: core(Bs[k], 67, 19) for k in calm}   # 가만히 선 장면의 몸통 · 섬광이 없는 장면들의 몸통
        if who.split('_')[0] in ARCH and first < 99:   # 쏘기 앞 장면에는 빛이 없음: 몸에 이어진 것(총구 · 활 끝)은 모두 몸
            for B, c in zip(Bs[:first], C):
                g = cv2.GaussianBlur(c, (0, 0), 1).max(axis=2) > 24; on = (g | (B > .5)).astype(np.uint8); nn, lab = cv2.connectedComponents(on); keep = np.zeros(nn, bool); keep[np.unique(lab[B > .5])] = True; keep[0] = False
                B[:] = np.maximum(B, cv2.GaussianBlur((keep[lab] & g).astype(np.float32), (0, 0), .7))
        Bs0 = [b.copy() for b in Bs] if who.split('_')[0] in ARCH else None
        for i, (B, c) in enumerate(zip(Bs, C)):
            if not flash[i] and (who.startswith('converge') or who.startswith('necromancer') and pose == 'run'): continue   # 어두운 옷에 구멍이 나지 않게 섬광 장면만
            f = cv2.GaussianBlur(c, (0, 0), 1.6).astype(np.float32); mx = f.max(axis=2); sat = mx - f.min(axis=2); t = RIM[who.split('_')[0]]
            job = who.split('_')[0]; mage = job in MAGE + ARCH; glow = cv2.dilate(((mx > 150) & (sat > mx * (.42 if job == 'paladin' else .6)) | mage & (mx > 235) | (job == 'sharpeye') & (mx > 95) & (sat > mx * .56) & (f[..., 1] > f[..., 0] * 1.05)).astype(np.uint8), GL.K(121 if mage and flash[i] else 61 if mage else 45)) > 0
            dim = (mx < (115 if mage else 75)) & ((sat > mx * t) | (mx < ((62 if flash[i] else 50) if job == 'sorceress' else 30 if mage else 36))) & glow
            if job == 'sharpeye': dim &= (f[..., 1] >= f[..., 0]) | (mx < 24)   # 붉은 머리 · 갈색 가죽은 빛이 아님
            iron = (mx > 14) & (sat < mx * .5) if job == 'deadeye' else (mx > 16) & (sat < mx * (.5 if job != 'kagemusha' else .3)) if job in FIGHT else np.zeros(mx.shape, bool); dim &= ~iron   # 데드아이의 빛은 붉은색뿐: 회색 활대 · 장갑은 몸
            if mage: dim[FY - 80:] = False   # 발 둘레는 그대로
            trunk = still | (body[max([k for k in calm if k <= i] or [calm[0]])] | body[min([k for k in calm if k >= i] or [calm[-1]])]) if mage else cv2.dilate(cv2.morphologyEx((B > .5).astype(np.uint8), cv2.MORPH_OPEN, GL.K(67)), GL.K(23)) > 0   # 몸통 · 망토는 지킴
            if job in ARCH:   # 쏘기 바로 앞 장면의 몸(활 · 총 · 포 · 망토)을 지키고, 쏘는 쪽에 새로 생긴 어두운 덩어리(연기 · 빛 고리)만 흐린 빛으로
                bow = job in ('sharpeye', 'deadeye')
                if (not flash[i] or i < first) and not bow: continue
                safe = cv2.dilate((Bs0[max(0, min(i, first) - 1)] > .5).astype(np.uint8), GL.K(9 if bow else 15)) > 0; trunk = trunk | safe
                side = np.zeros(mx.shape, bool)
                if job in FIGHT: side[:FY - 25] = True   # 투사: 손이 앞뒤로 크게 돌아서 빛도 온 둘레에 생김
                elif di == 2: side[:FY - 20, :FX - 30] = True
                elif di == 3: side[:FY - 20, FX + 30:] = True
                else: side[:FY - 130] = True
                if di > 1: dim &= side
                if real[i] or flash[i] and i > first and not bow:
                    blob = cv2.morphologyEx(((B >= .3) & (mx < 70) & ~trunk & ~iron & side).astype(np.uint8), cv2.MORPH_OPEN, GL.K(9)); blob = (cv2.dilate(blob, GL.K(13)) > 0) & (mx < 85) & ~trunk & ~iron & side
                    B *= 1 - np.minimum(1, cv2.GaussianBlur(blob.astype(np.float32), (0, 0), 1) * 1.5)
            if staff: trunk = trunk | (cv2.dilate(staff[i].astype(np.uint8), GL.K(5)) > 0)
            low = (B < .3) | (dim & ~trunk); _, lab = cv2.connectedComponents(low.astype(np.uint8), connectivity=4)
            q = cv2.morphologyEx(((lab == lab[0, 0]) & (B >= .3)).astype(np.uint8), cv2.MORPH_OPEN, GL.K(3)); B *= 1 - np.minimum(1, cv2.GaussianBlur(q.astype(np.float32), (0, 0), 1) * 1.5)
        if who.split('_')[0] in ARCH:   # 빛이 터진 장면: 앞뒤의 어두운 장면에 모두 있는 몸은 몸
            for i in [k for k in range(len(Bs)) if real[k] or flash[k] and k > first]:
                no = real if real[i] else flash; a = [k for k in range(i) if not no[k]]; b = [k for k in range(i + 1, len(Bs)) if not no[k]]
                if a and b: Bs[i][:] = np.maximum(Bs[i], cv2.GaussianBlur(cv2.erode(np.minimum(Bs0[a[-1]], Bs0[b[0]]), GL.K(5)), (0, 0), 1))
    if who.split('_')[0] in ARCH:   # 마무리: 배경은 거의 고른 검정(4)이라 그보다 밝으면서 몸에 이어진 것은 몸, 바깥과 이어진 두꺼운 배경색은 몸이 아님
        job = who.split('_')[0]; M = [cv2.GaussianBlur(c, (0, 0), 1).astype(np.float32) for c in C]
        if pose != 'atk':
            for B, f in zip(Bs, M):
                mx = f.max(axis=2); g = mx > 24
                if job in ('deadeye', 'sealmaster'): g[FY - 135:] |= mx[FY - 135:] > 9
                nn, lab = cv2.connectedComponents((g | (B > .5)).astype(np.uint8)); keep = np.zeros(nn, bool); keep[np.unique(lab[B > .5])] = True; keep[0] = False
                add = (keep[lab] & g).astype(np.uint8)
                if job in ('deadeye', 'sealmaster'): add[FY - 135:] = cv2.morphologyEx(add, cv2.MORPH_CLOSE, GL.K(7))[FY - 135:]
                B[:] = np.maximum(B, cv2.GaussianBlur(add.astype(np.float32), (0, 0), .7))
                if job in ('deadeye', 'sealmaster'): B[FY - 105:] = np.maximum(B, cv2.morphologyEx((B > .5).astype(np.uint8), cv2.MORPH_CLOSE, GL.K(17)).astype(np.float32))[FY - 105:]   # 새까만 부츠의 구멍
        if pose == 'idle' or job == 'dualfist' and pose == 'run':   # 가만히 선 장면: 늘 있는 몸 밖에 잠깐 생기는 어두운 빛 테 · 연기는 흐린 빛으로
            rest = cv2.dilate((np.mean([B > .5 for B in Bs], axis=0) > .72).astype(np.uint8), GL.K(5)) > 0
            for B, f in zip(Bs, M):
                mx = f.max(axis=2); sat = mx - f.min(axis=2); hot = cv2.dilate(((mx > 140) & (sat > mx * .55)).astype(np.uint8), GL.K(61)) > 0
                bad = (job != 'mechanic') & (B > .2) & ~rest & hot & (mx < 110) & ((sat > mx * (.34 if job == 'spitfire' else .55)) | (mx < 26))
                if job in ('launcher', 'mechanic'): puff = (B > .2) & ~rest & (mx < 62) & (sat < mx * .4); puff[FY - 105:] = False; bad |= cv2.morphologyEx(puff.astype(np.uint8), cv2.MORPH_OPEN, GL.K(9)) > 0
                if job in FIGHT:   # 투사: 손 · 무기가 크게 움직이고 색도 짙음 → 바깥과 이어진 새까만 그을음만 (장갑 · 발톱은 몸)
                    far = cv2.dilate(hot.astype(np.uint8), GL.K(151)) > 0 if job == 'dualfist' else hot; far[FY - 150:] = hot[FY - 150:]; soot = (B > .2) & ~rest & far & ((mx < 34) | (job == 'dualfist') & (mx < 64) & (sat > mx * .62) & ((f[..., 0] > f[..., 2]) | (mx < 48))); _, lab = cv2.connectedComponents(((B < .3) | soot).astype(np.uint8), connectivity=4); soot &= lab == lab[0, 0]
                    B *= 1 - np.minimum(1, cv2.GaussianBlur((cv2.dilate(soot.astype(np.uint8), GL.K(5)) * (~rest & (mx < 60))).astype(np.float32), (0, 0), 1) * 1.6); continue
                bad = cv2.dilate(cv2.morphologyEx(bad.astype(np.uint8), cv2.MORPH_OPEN, GL.K(5)), GL.K(7)) * (~rest & (mx < 120)); B *= 1 - np.minimum(1, cv2.GaussianBlur(bad.astype(np.float32), (0, 0), 1) * 1.4)
        for B, f in zip(Bs, M):
            mx = f.max(axis=2); low = ((B < .3) | (mx < (7 if job in ('deadeye', 'sealmaster') else 11))).astype(np.uint8); _, lab = cv2.connectedComponents(low, connectivity=4)
            q = cv2.dilate(cv2.morphologyEx(((lab == lab[0, 0]) & (B >= .3)).astype(np.uint8), cv2.MORPH_OPEN, GL.K(7)), GL.K(3)) * (mx < 14)
            if job in ('deadeye', 'sealmaster'): q[FY - 135:] = 0
            B *= 1 - np.minimum(1, cv2.GaussianBlur(q.astype(np.float32), (0, 0), .8) * 1.4)
    if who.split('_')[0] in FIGHT and pose == 'atk':   # 투사 공격: 칼빛 · 불꽃 곁에 남은 짙은 색 그늘 (몸통 · 팔 · 쇠는 지킴)
        job = who.split('_')[0]; rest = cv2.dilate((np.max([Bs[0], Bs[1], Bs[-1]], axis=0) > .5).astype(np.uint8), GL.K(11)) > 0
        for i, (B, c) in enumerate(zip(Bs, C)):
            f = cv2.GaussianBlur(c, (0, 0), 1.2).astype(np.float32); mx = f.max(axis=2); sat = mx - f.min(axis=2); hot = cv2.dilate(((mx > 170) & (sat > mx * .3) | (mx > 235)).astype(np.uint8), GL.K(91)) > 0
            keep = rest | (cv2.dilate(cv2.morphologyEx((B > .5).astype(np.uint8), cv2.MORPH_OPEN, GL.K(75)), GL.K(11)) > 0) if not flash[i] else rest
            bad = (B > .15) & ~keep & hot & (mx < (52 if job == 'kagemusha' else 72)) & ((sat > mx * .52) | (mx < 22)); bad[FY - 25:] = False
            bad = cv2.dilate(cv2.morphologyEx(bad.astype(np.uint8), cv2.MORPH_OPEN, GL.K(5)), GL.K(7)) * (~keep & (mx < 95) & ((sat > mx * .45) | (mx < 26))); B *= 1 - np.minimum(1, cv2.GaussianBlur(bad.astype(np.float32), (0, 0), .9) * 1.6)
    if who == 'kagemusha_m' and pose == 'atk' and di == 1:   # 휘두른 뒤 발치에 번지는 먹물 연기: 첫 장의 다리 자리만 남김
        leg = cv2.dilate((np.maximum(Bs[0], Bs[1]) > .5).astype(np.uint8), GL.K(23)); leg = np.maximum(leg, np.roll(leg, 14, 1)); leg = cv2.GaussianBlur(leg.astype(np.float32), (0, 0), 1.5)
        for B, c in zip(Bs, C):
            q = leg.copy(); q[:FY - 95] = 1; m = np.maximum(q, ((c.max(axis=2) > 95) & (np.arange(CH)[:, None] < FY - 20)).astype(np.float32)); B *= m; c[(m < .5) & (c.max(axis=2) < 95)] = 0
    if (who, pose) in (('dualfist_m', 'run'), ('sealmaster_f', 'run')) and di > 1 or who.startswith('phantom') and pose == 'atk':   # 달릴 때 뒤로 간 새까만 다리의 구멍
        for B, c in zip(Bs, C):
            v = cv2.GaussianBlur(c, (0, 0), 1).max(axis=2); on = ((B > .5) | (v > 8)).astype(np.uint8); on[:FY - 150] = 0; nn, lab, st, _ = cv2.connectedComponentsWithStats(on, connectivity=4); kp = np.zeros(nn, bool); kp[np.unique(lab[(B > .5) & (on > 0)])] = True; kp[0] = False
            q = cv2.morphologyEx(((B > .5) | kp[lab]).astype(np.uint8), cv2.MORPH_CLOSE, GL.K(21)); q = cv2.morphologyEx(q, cv2.MORPH_OPEN, GL.K(7)).astype(np.float32); q[:FY - 150] = 0; B[:] = np.maximum(B, cv2.GaussianBlur(q, (0, 0), .7)); c[:] = np.where((q > 0)[..., None], np.maximum(c, np.uint8([20, 17, 15])), c)
    if who.split('_')[0] in ('reaper', 'venom') and pose == 'atk':   # 빛(붉은색 · 초록색)이 아닌 회색 · 살색이 몸에 이어져 있으면 몸 (팔 · 낫 · 단검이 비치던 것)
        for B, c in zip(Bs, C):
            f = cv2.GaussianBlur(c, (0, 0), 1).astype(np.float32); mx = f.max(axis=2); sat = mx - f.min(axis=2); skin = (f[..., 1] > f[..., 2] * .55) & (np.minimum(f[..., 1], np.maximum(f[..., 0], f[..., 2])) > mx * .5) & (sat < mx * .62) & (who[0] == 'r')
            q = cv2.morphologyEx(((mx > 26) & (mx < 215) & ((sat < mx * .42) | skin)).astype(np.uint8), cv2.MORPH_OPEN, GL.K(3)); nn, lab = cv2.connectedComponents((q | (B > .5)).astype(np.uint8)); keep = np.zeros(nn, bool); keep[np.unique(lab[B > .5])] = True; keep[0] = False
            q = cv2.morphologyEx((keep[lab] & (q > 0)).astype(np.uint8), cv2.MORPH_CLOSE, GL.K(7)); B[:] = np.maximum(B, cv2.GaussianBlur(q.astype(np.float32), (0, 0), .7))
    if who == 'phantom_m' and pose == 'atk' and di == 1:   # 뒤에 놓인 왼 허벅지는 테두리 한 줄만 있고 속이 배경과 같은 검정: 속을 채움
        for B, c in zip(Bs, C):
            q = np.zeros((CH, CW), np.uint8); on = (B > .5) | (c.max(axis=2) > 26)
            for y in range(FY - 190, FY - 100):
                e = np.flatnonzero(np.diff(np.concatenate([[0], on[y, FX - 90:FX + 70].astype(np.int8), [0]]))); st, en = e[::2], e[1::2]; w = [(a, b) for a, b in zip(st, en) if b - a > 1]
                if len(w) > 1 and w[0][1] - w[0][0] < 16 and w[1][0] - w[0][1] < 75: q[y, FX - 90 + w[0][0]:FX - 90 + min(w[0][0] + 36, w[1][0] + 1)] = 1
            q = cv2.morphologyEx(cv2.morphologyEx(q, cv2.MORPH_CLOSE, GL.K(17)), cv2.MORPH_OPEN, GL.K(9)); B[:] = np.maximum(B, cv2.GaussianBlur(q.astype(np.float32), (0, 0), .8)); c[:] = np.where((q > 0)[..., None], np.maximum(c, np.uint8([17, 16, 20])), c)
    if who.startswith('phantom') and pose == 'atk':   # 팬텀: 보랏빛 칼빛을 두른 어두운 남색 테 → 바깥과 이어진 것만 흐린 빛으로 (몸 자리는 지킴)
        rest = cv2.dilate((np.max([Bs[0], Bs[1], Bs[-1]], axis=0) > .5).astype(np.uint8), GL.K(7)) > 0
        for B, c in zip(Bs, C):
            f = cv2.GaussianBlur(c, (0, 0), 1).astype(np.float32); mx = f.max(axis=2); sat = mx - f.min(axis=2); g = cv2.GaussianBlur(c, (0, 0), 3.5).astype(np.float32); hue = 1 - g.min(axis=2) / np.maximum(g.max(axis=2), 1)   # 옷은 .3 안팎, 칼빛 테는 .45
            arc = cv2.morphologyEx(((mx > 165) & (sat > mx * .12) & (np.abs(f[..., 2] - f[..., 0]) > 8) & (f[..., 1] < np.minimum(f[..., 0], f[..., 2]) - 4)).astype(np.uint8), cv2.MORPH_OPEN, GL.K(5)); nn, lab, st, _ = cv2.connectedComponentsWithStats(arc)
            big = st[:, 4] > 350; big[0] = False
            if not big.any(): continue
            arc = big[lab]; d = cv2.distanceTransform((~arc).astype(np.uint8), cv2.DIST_L2, 5); halo = (B > .1) & ~rest & (d < 52) & (mx < 135) & ((hue > .36) | (mx < 20))
            _, lab = cv2.connectedComponents(((B < .3) | halo).astype(np.uint8), connectivity=4); halo &= lab == lab[0, 0]
            for _ in range(2):   # 테를 지우고 남은 가는 검은 줄
                rem = ((B > .1) & ~halo).astype(np.uint8); halo |= (rem > 0) & (cv2.morphologyEx(rem * ((mx < 85) | rest).astype(np.uint8), cv2.MORPH_OPEN, GL.K(15)) == 0) & (mx < 85) & ((hue > .32) | (mx < 26)) & (cv2.dilate(halo.astype(np.uint8), GL.K(11)) > 0) & ~rest & (d < 60)
            B *= 1 - np.minimum(1, cv2.GaussianBlur(cv2.morphologyEx(halo.astype(np.uint8), cv2.MORPH_OPEN, GL.K(3)).astype(np.float32), (0, 0), 1.2) * 1.5)
    if pose == 'run' and (who.startswith('phantom') or who.startswith('reaper') or who.startswith('venom') and di > 1):   # J3-5: 새까만 바지 · 망토 안쪽의 구멍과 끊긴 뒷다리를 이음
        top, k, dark = {'p': (int(BODY * .45), 33, (16, 15, 19)), 'r': (int(BODY * (.7 if di > 1 else .45)), 43 if who == 'reaper_f' and di > 1 else 27, (17, 14, 15)), 'v': (int(BODY * .42), 27, (20, 17, 13))}[who[0]]
        for B, c in zip(Bs, C):
            m = (B > .5).astype(np.uint8); m[:FY - top] = 0; v = cv2.GaussianBlur(c, (0, 0), 1).astype(np.float32); mx = v.max(axis=2); on = (m | ((mx > 9) & (np.arange(CH)[:, None] > FY - top))).astype(np.uint8)
            nn, lab, st, _ = cv2.connectedComponentsWithStats(on, connectivity=8); kp = np.zeros(nn, bool); kp[np.unique(lab[m > 0])] = True; kp[0] = False; on = (kp[lab] | (m > 0)).astype(np.uint8)
            q = cv2.morphologyEx(cv2.morphologyEx(on, cv2.MORPH_CLOSE, GL.K(k)), cv2.MORPH_OPEN, GL.K(7)) | m; nn, lab, st, _ = cv2.connectedComponentsWithStats(1 - q, connectivity=4); hole = (st[:, 4] < 3000) & (st[:, 1] > FY - top + 2); q = (q | hole[lab]).astype(np.uint8)
            q = cv2.morphologyEx(q, cv2.MORPH_OPEN, GL.K(7)); q[:FY - top] = 0; q = (cv2.GaussianBlur(q.astype(np.float32), (0, 0), 2.5) > .5).astype(np.float32)
            if who[0] == 'v': q *= cv2.dilate(((mx > 90) & (v[..., 1] > np.maximum(v[..., 0], v[..., 2]) * 1.35)).astype(np.uint8), GL.K(41)) == 0   # 초록 칼 사이는 메우지 않음
            new = (q > 0) & (B < .9); B[:] = np.maximum(B, cv2.GaussianBlur(q, (0, 0), .7)); c[:] = np.where(new[..., None], np.maximum(c, np.uint8(dark)), c)
    if who == 'dualfist_m' and pose == 'atk' and di > 1:   # 뒤에 놓인 새까만 다리: 두 테두리 사이를 채움
        for i, (B, c) in enumerate(zip(Bs, C)):
            if i < 3: continue
            q = np.zeros((CH, CW), np.uint8); on = (B > .4) | (c.max(axis=2) > 26) & (np.arange(CH)[:, None] > FY - 170); rear = 1 if di == 2 else -1
            for y in range(FY - 165, FY - 28):
                r = on[y, FX - 170:FX + 170][::rear]; e = np.flatnonzero(np.diff(np.concatenate([[0], r.astype(np.int8), [0]]))); st, en = e[::2], e[1::2]; w = [(a, b) for a, b in zip(st, en) if b - a > 1 and a > 95 and b < 275]
                if len(w) < 2: continue
                b = w[-1][1]
                thin = [u for u in w[:-1] if u[1] - u[0] < 14 and 26 < b - u[0] < 80]; wide = [u for u in w[:-1] if u[1] - u[0] >= 14 and b - u[1] < 60]; a = thin[0][0] if thin else wide[-1][1] - 3 if wide else None
                if a is not None and b - a < 80: line = np.zeros(340, np.uint8); line[a:b] = 1; q[y, FX - 170:FX + 170] = line[::rear]
            q = cv2.morphologyEx(cv2.morphologyEx(q, cv2.MORPH_CLOSE, GL.K(17)), cv2.MORPH_OPEN, GL.K(13)); B[:] = np.maximum(B, cv2.GaussianBlur(q.astype(np.float32), (0, 0), .8)); c[:] = np.where((q > 0)[..., None], np.maximum(c, np.uint8([22, 18, 16])), c)
    if who.startswith('kagemusha'):   # 발치에 떨어져 떠도는 검은 연기 조각은 지움 (몸에서 K9 로 끊어지는 것)
        for B, c in zip(Bs, C):
            m = cv2.morphologyEx((B > .4).astype(np.uint8), cv2.MORPH_OPEN, GL.K(9)); nn, lab, st, _ = cv2.connectedComponentsWithStats(m); big = np.argmax(st[1:, 4]) + 1; other = cv2.dilate(((lab > 0) & (lab != big)).astype(np.uint8), GL.K(13)) * (cv2.dilate((lab == big).astype(np.uint8), GL.K(5)) == 0) * (cv2.GaussianBlur(c, (0, 0), 1).max(axis=2) < 75)
            other[:FY - 110] = 0; B *= 1 - np.minimum(1, cv2.GaussianBlur(other.astype(np.float32), (0, 0), 1) * 1.5); c[(other > 0) & (c.max(axis=2) < 75)] = 0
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
