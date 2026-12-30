"""v1.13 아트 요청서 R4 ★3~★5 (art/mobs/r4/*.gif, 1280×720 · 30프레임 · 2칸: _fb = 전면 | 후면, _side = 측면 왼쪽 | 오른쪽)
몸 = rembg 실루엣 ∩ 밝기로 오린 덩어리(불투명), 나머지 빛 · 연기 = 밝기만큼 투명. 오른쪽 = 왼쪽 뒤집기
크기 · 발 자리: 첫 장면을 지금 게임의 대기 그림에 가장 잘 겹치게 맞춤
준비: 실루엣 파일 RB/<파일>_<칸>_<프레임>.png (isnet-general-use)
실행: RB=폴더 python3 art/cut_r4b.py --out=폴더 [이름 …]   →  python3 art/cut_r4b.py --merge=폴더"""
import glob, io, json, os, re, shutil, sys
import numpy as np, cv2
from PIL import Image
import cut_r4 as Q
M = Q.M; Q.REV = '6ce283d'; RB = os.environ.get('RB', ''); SRC = f'{M.ROOT}/art/mobs/r4'
def art(f, n): return json.loads(re.search(r'const %s_ART = (\{.*?\});' % n, Q.git(f'src/{f}_art.js').decode(), re.S).group(1))
H, O = art('hero', 'HERO'), art('mob', 'MOB')
T = {'helshadow': 5, 'nidhogg_rest': 6, 'mistraven': 5, 'illusionist': 4, 'shade_m': 6, 'shade_f': 6}      # 이보다 어두우면 배경
K = {'ninja_m_atk_left': .92, 'monk_m_atk_left': .92, 'shade_f_atk_left': .92}          # 눈으로 고친 크기 배율 {'이름_자세_방향': 배}
IDX = {'forgeGolem_idle_back': [0, 1, 2, 3, 4, 5], 'witchfrost_sp_front': [28, 29, 28, 7, 8, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27]}   # 받은 그림의 앞 7장이 뒷모습이라 끝의 앞모습으로 시작
VIVID = ('helshadow', 'modi', 'thor', 'greatsword_m', 'brokk', 'icewyvern', 'icecrow', 'mistgiant', 'frostgiant', 'witchfrost')   # 몸 색이 진해서 채도만으로는 빛과 못 가르는 것
SOLID = ('ninja_f', 'ninja_m', 'greatsword_m', 'spellblade_f', 'spellblade_m')
def E(k): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
def HOT(m): return cv2.morphologyEx((cv2.GaussianBlur(m, (5, 5), 0) > 190).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
def CH(g):
    """흐린 색 → 색상환 위 자리(채도 · 색상) 32×32"""
    m = np.maximum(g.max(axis=2), 1); n = g / m[..., None]; return [np.clip(v * 15 + 16, 0, 31).astype(int) for v in (n[..., 0] - (n[..., 1] + n[..., 2]) / 2, (n[..., 1] - n[..., 2]) * .87)]
def hist_of(c):
    g = cv2.GaussianBlur(c, (0, 0), 1.5).astype(np.float32); k = (cv2.erode((c.max(axis=2) > 14).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) & ~(cv2.dilate(HOT(c.max(axis=2)).astype(np.uint8), E(31)) > 0); h = np.zeros((32, 32), np.float32); np.add.at(h, tuple(v[k] for v in CH(g)), 1); return cv2.GaussianBlur(h, (0, 0), .8) / max(1, k.sum())
def cut(c, rb, t, rest, atk, key, hist, hot0):
    m = c.max(axis=2); f = m.astype(np.float32); b = Q.big(~Q.flood(m <= t)); tex = cv2.blur(np.abs(f - cv2.GaussianBlur(f, (0, 0), 2)), (7, 7))
    n, l, st, _ = cv2.connectedComponentsWithStats((b & (m < 3)).astype(np.uint8), 4)
    for i in range(1, n):
        if st[i, 4] >= 300 and rb[l == i].mean() < 140: b[l == i] = False   # 다리 사이로 보이는 진짜 배경
    b &= (rb > 110) | (cv2.morphologyEx(((tex > 5) & (m > 60)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0)
    g3 = cv2.GaussianBlur(c, (0, 0), 1.5).astype(np.float32); gm = g3.max(axis=2); sat = (gm - g3.min(axis=2)) / np.maximum(gm, 1); smooth = cv2.blur(np.abs(gm - cv2.GaussianBlur(gm, (0, 0), 5)), (9, 9)); g = np.zeros_like(b)
    def drop(g, n0=120):
        g = cv2.morphologyEx((g & b).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, l, st, _ = cv2.connectedComponentsWithStats(g, 8); return b & ~np.isin(l, [i for i in range(1, n) if st[i, 4] > n0])
    r0 = rest
    if atk and key != 'icecrow':   # 번쩍임 둘레의 어두운 테: 빛무리는 흐리게 봐도 채도가 높음(몸은 낮음)
        hot = HOT(m) & ~hot0; ha = int(hot.sum())
        if ha > (1500 if key == 'helshadow' else 60):
            near = cv2.distanceTransform((~hot).astype(np.uint8), cv2.DIST_L2, 5) < 60 + 2.6 * ha ** .5; odd = hist[tuple(CH(g3))] < .004   # odd = 첫 장면의 몸에는 없는 색
            if key in SOLID: rest = rest | ((rb > 250) & (np.arange(len(m))[:, None] > Q.bb(rest)[1] + .5 * (Q.bb(rest)[3] - Q.bb(rest)[1])))   # 내디딘 어두운 다리
            bk = 5 if key in T else 12; o2 = ~rest & (sat > .45)   # 어두운 옷은 거의 검정만 배경으로 봄
            if key not in VIVID: b = drop(near & (gm < 170) & odd & ((smooth < 7) | (sat > .7)) & (sat > .45) & ~(rest & ((smooth > 9) | (key[:4] in ('spel', 'summ')))))
            g = near & (((gm < 150) & (smooth < 5.5) & o2) | ((gm < bk) & ~rest) | ((gm < 42) & (smooth < 6) & ~rest & (key not in T)) | ((sat > .72) & (gm < 120) & (smooth < 9) & ~rest)); b = drop(cv2.morphologyEx(g.astype(np.uint8), cv2.MORPH_OPEN, E(5)) > 0, 200)
            b = cv2.morphologyEx(b.astype(np.uint8), cv2.MORPH_OPEN, E(3)) > 0
            fr = o2 & (sat > (.42 if key[:4] in ('elem', 'summ') else .6)) & (gm < 125); b &= ~(near & fr & Q.flood(~b | fr))   # 번쩍임 가장자리의 검은 테
            n, l, st, _ = cv2.connectedComponentsWithStats(b.astype(np.uint8), 8); b &= ~np.isin(l, [i for i in range(1, n) if st[i, 4] < 260 and gm[l == i].mean() < 95])
    if key not in T:   # 거의 검은 곳 · 몸 밖의 흐린 휘두른 자국: 바깥에서 이어진 만큼만
        q = gm < 17
        if atk and key in ('brawler_f', 'brawler_m', 'hrungnir'): q |= ~rest & (gm < 58) & (smooth < 6.5)
        hu = cv2.cvtColor(np.clip(g3, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV)[..., 0]
        if key[:4] == 'elem': q |= (sat > .5) & (gm < 78) & ((hu < 108) | (hu > 150)) & (cv2.distanceTransform((~HOT(m)).astype(np.uint8), cv2.DIST_L2, 5) < 34)   # 구슬 둘레
        nh = lambda d: cv2.distanceTransform((~HOT(m)).astype(np.uint8), cv2.DIST_L2, 5) < d
        if key[:4] == 'summ': q |= cv2.morphologyEx((nh(46) & (gm < 82) & (((sat < .3) & (gm < 45)) | (hu < 40) | (gm < 24)) & (smooth < 14) & (np.arange(len(m))[:, None] < Q.bb(rb > 128)[1] + .4 * (Q.bb(rb > 128)[3] - Q.bb(rb > 128)[1]))).astype(np.uint8), cv2.MORPH_OPEN, E(9)) > 0; b &= ~q   # 지팡이 구슬 · 새 둘레
        if key[:4] == 'summ' and atk: b &= ~(cv2.morphologyEx((~r0 & (gm < 78) & (sat > .6) & (hu > 78) & (hu < 106) & (np.arange(len(m))[:, None] < Q.bb(rb > 128)[1] + .4 * (Q.bb(rb > 128)[3] - Q.bb(rb > 128)[1]))).astype(np.uint8), cv2.MORPH_OPEN, E(9)) > 0)
        if key == 'witchfrost': q |= cv2.morphologyEx((nh(70) & (gm < 80) & ((hu < 104) | (gm < 26)) & (smooth < 14)).astype(np.uint8), cv2.MORPH_OPEN, E(9)) > 0; b &= ~q
        if key == 'icecrow' and atk: b &= ~(cv2.morphologyEx((~r0 & (gm < 48) & nh(110) & (smooth < 9) & ((HOT(m) & ~hot0).sum() > 700)).astype(np.uint8), cv2.MORPH_OPEN, E(9)) > 0)
        if key == 'mistgiant': yy = np.where(r0.any(axis=1))[0]; b &= ~(cv2.morphologyEx((((gm < 100) & (smooth < 13) & (np.arange(len(m))[:, None] > yy[0] + .62 * (yy[-1] - yy[0]))) | (gm < 26)).astype(np.uint8), cv2.MORPH_OPEN, E(7)) > 0)   # 발치 안개
        if key == 'npc_baldr' or key == 'baldr': b &= ~(cv2.morphologyEx(((gm < 105) & (sat > .45)).astype(np.uint8), cv2.MORPH_OPEN, E(5)) > 0)   # 황금 띠 둘레
        if key[:4] in ('icew', 'fros'):   # 입김 · 도끼 자국 둘레
            u = (gm < 30) | ((gm < 50) & nh(130)) | (~r0 & ((gm < 64) | (gm < 120) & (sat < .42)) & (smooth < 20)) if key[:4] == 'icew' else (gm < 16) | (~r0 & (gm < 75) & (hu > 80) & (hu < 107) & (smooth < 14)); b &= ~(cv2.morphologyEx(u.astype(np.uint8), cv2.MORPH_OPEN, E(7)) > 0)
        if atk and key[:4] in ('elem', 'thor', 'modi', 'summ', 'spel', 'brok', 'gunn', 'ninj', 'witc'):   # 번쩍임 뒤의 넓은 어두운 얼룩(지팡이처럼 가는 것은 남김)
            u = ~r0 & (((gm < 115) & ((hu < 108) | (hu > 150) | (sat < .3))) if key[:4] == 'elem' else ((gm < 90) & (sat < .3) & (smooth < 11)) if key[:4] == 'gunn' else (gm < 100) & (hu > 82) & (hu < 108) & (sat > .4) if key[:4] == 'ninj' else (gm < (34 if key[:4] == 'summ' else 85)) & (smooth < 14) if key[:4] in ('summ', 'witc') else ((gm < 42) & (smooth < 9)) | ((key == 'thor') & (gm < 95) & (hu > 85) & (hu < 130) & (sat > .4) & (smooth < 11))); q |= cv2.morphologyEx(u.astype(np.uint8), cv2.MORPH_OPEN, E(11)) > 0
        b &= ~Q.flood(~b | q)
        n, l, st, _ = cv2.connectedComponentsWithStats(b.astype(np.uint8), 8); b &= ~np.isin(l, [i for i in range(1, n) if st[i, 4] < 260 and gm[l == i].mean() < 80])
    if key == 'hrungnir': b &= ~(~rest & Q.flood(~b | ((gm < 78) & (smooth < 7) & ~rest)))   # 휘두른 자국 · 눈먼지
    if key == 'icecrow': b &= ~Q.flood(~b | ((sat < .64) & (gm < 105) & (smooth < 7)) | (gm < 36))   # 서리 안개: 몸보다 색이 옅음
    if key == 'forgeGolem':   # 굴뚝 연기
        run = np.array([max((len(q) for q in ''.join('1' if v else '0' for v in row).split('0')), default=0) for row in rest]); ys = np.where(run > run.max() * .6)[0]; top = np.zeros_like(b); top[:ys.min() + 6] = True; b &= ~(Q.flood(~b | (top & (gm < 56) & (sat < .62) & (smooth < 11))) & top)
    n, l, st, _ = cv2.connectedComponentsWithStats(b.astype(np.uint8), 8); b = np.isin(l, [i for i in range(1, n) if st[i, 4] > 60])
    al = np.clip(f / 210, 0, 1); rgb = np.clip(c / np.maximum(al, .035)[..., None], 0, 255); al *= np.clip((f - 10) / 50, 0, 1)
    A = np.maximum(al, cv2.GaussianBlur(cv2.erode(b.astype(np.float32), np.ones((3, 3))), (3, 3), 0))
    return np.dstack([np.where(b[..., None], c, rgb), A * 255]).round().astype(np.uint8), b
def core(b): return Q.big(cv2.morphologyEx(b.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) > 0)
def old(D, nm):
    o = D[nm]; a = np.array(Image.open(io.BytesIO(Q.git(f"media/{'hero' if D is H else 'mobs'}/{nm}.webp"))).convert('RGBA'))[..., 3]
    return [(a[:, i * o['w']:(i + 1) * o['w']] > 128, o['ax'], o['ay']) for i in range(0, o['n'], max(1, o['n'] // 6))]
def fit(b, ref):
    """첫 장면 몸 b 를 대기 그림들에 겹쳐 (배율, 몸에서의 발 x, 발 y, 겹침)"""
    q = 3; x0, y0, x1, y1 = Q.bb(b); c = b[y0:y1, x0:x1].astype(np.float32); best = (-1,)
    for r, ax, ay in ref:
        u0, v0, u1, v1 = Q.bb(r); R = cv2.resize(r[v0:v1, u0:u1].astype(np.float32), None, fx=1 / q, fy=1 / q, interpolation=cv2.INTER_AREA); pad = 40; RP = np.pad(R, pad); s0 = (v1 - v0) / (y1 - y0)
        for s in np.arange(.82, 1.25, .02) * s0:
            X = cv2.resize(c, None, fx=s / q, fy=s / q, interpolation=cv2.INTER_AREA)
            if X.shape[0] >= RP.shape[0] or X.shape[1] >= RP.shape[1]: continue
            I = cv2.matchTemplate(RP, X, cv2.TM_CCORR); _, v, _, (dx, dy) = cv2.minMaxLoc(I); iou = v / (X.sum() + R.sum() - v)
            if iou > best[0]: best = (iou, s, x0 + ((ax - u0) / q + pad - dx) * q / s, y0 + ((ay - v0) / q + pad - dy) * q / s)
    return best
def main(argv):
    out = next(a[6:] for a in argv if a.startswith('--out=')); want = [a for a in argv if a[0] != '-']; J = {}
    for f in glob.glob(f'{SRC}/*.gif'):
        b = os.path.basename(f)[:-4]; g = re.match(r'(mob|boss|god|npc|job2|hero)_(\w+)_(idle|atk|sp|run)_(fb|side)$', b)
        if f and O.get('x') is None and g: J.setdefault(g[2], []).append((dict(idle=0).get(g[3], 1), g[3], g[4], b, H if g[1] in ('job2', 'hero') else O))
    done13 = {'goldboar', 'goatrider', 'helhound', 'beetle', 'frostwolf', 'lavalizard', 'magmalizard', 'firewolf', 'skoll', 'bladeeel', 'sumwolf', 'svartormr', 'frostserpent'}
    for key in sorted(J):
        if key in done13 or (want and key not in want): continue
        t = T.get(key.replace('npc_', ''), 8); newidle = {}
        for _, pose, side, b, D in sorted(J[key], key=lambda x: x[:3]):
            fr = M.frames_of(f'{SRC}/{b}.gif'); M.kill_watermark(fr); pp = 0
            for p, d in ((0, 'front'), (1, 'back')) if side == 'fb' else ((0, 'left'),):
                nm = f'{key}_{pose}_{d}'
                if pose in ('atk', 'sp'): idx = IDX.get(nm, list(range(0, 30, 2)))
                elif nm in IDX: idx = IDX[nm]; pp = 1
                else: a, e, pp, _ = Q.loop(fr); idx = list(range(a, e))
                if not all(os.path.exists(f'{RB}/{b}_{p}_{i}.png') for i in idx): print('실루엣 없음', nm); continue
                P = [np.ascontiguousarray(fr[i][:, p * 640:(p + 1) * 640]) for i in idx]; S = [np.array(Image.open(f'{RB}/{b}_{p}_{i}.png')) for i in idx]
                if key in SOLID: S = [S[0]] + [np.maximum(S[j], np.minimum(S[j - 1], S[j + 1])) for j in range(1, len(S) - 1)] + [S[-1]]   # 번쩍임에 가려진 다리
                if key == 'witchfrost': S = [np.maximum(x, cv2.erode(S[0], E(5))) for x in S]   # 몸은 제자리인데 얼음이 돋으면 치마를 놓침
                P0, S0 = [x.copy() for x in P], [x.copy() for x in S]
                if nm == 'brokk_sp_back':   # 12번째부터 앞모습으로 바뀌어 그려져 있음 → 뒷모습 몸에 빛만 얹음
                    fb = cv2.dilate((fr[28][:, 640:].max(axis=2) > 12).astype(np.uint8), E(13)) > 0
                    for j, i in enumerate(idx):
                        if i < 12: continue
                        q = idx.index(10 if i < 14 else 0); x = P[j].copy(); g = x.max(axis=2); x[fb & (g < 205) & (np.arange(720)[:, None] < Q.bb(fb)[3] - 40)] = 0; P[j] = np.maximum(x, P0[q]); S[j] = np.maximum(S0[q], S[j] * ~fb)
                u = Q.bb(np.max([x.max(axis=2) for x in P], axis=0) > 6); cr = lambda x: np.ascontiguousarray(np.pad(x[u[1]:u[3], u[0]:u[2]], ((6, 6), (6, 6)) + ((0, 0),) * (x.ndim - 2))); P = [cr(x) for x in P]; S = [cr(x) for x in S]
                rest = cv2.dilate(((cv2.GaussianBlur(P[0].max(axis=2), (5, 5), 0) > min(8, t + 1)) & (S[0] > 60)).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0; hi = hist_of(P[0]); h0 = cv2.dilate(HOT(P[0].max(axis=2)).astype(np.uint8), E(15)) > 0; C = [cut(c, r, t, rest, pose in ('atk', 'sp'), key, hi, h0) for c, r in zip(P, S)]; B = [core(x[1]) for x in C]
                ref = newidle.get(d) or old(D, f'{key}_idle_{d}')
                if pose in ('idle', 'run'):   # 키 가운데값 · 발 = 맨 아래, 가로는 몸 가운데끼리
                    bb = [Q.bb(x) for x in B]; rb_ = [Q.bb(x[0]) for x in ref]; h = lambda L: float(np.median([v[3] - v[1] for v in L])); k = h(rb_) / h(bb); cx = lambda L: float(np.median([(v[0] + v[2]) / 2 for v in L])); fx = cx(bb) - (cx(rb_) - ref[0][1]) / k; fy = float(np.median([v[3] for v in bb])) - (float(np.median([v[3] for v in rb_])) - ref[0][2]) / k; q = 0
                else: q, k, fx, fy = fit(B[0], ref)
                if D is H and pose == 'atk': fy = Q.bb(B[0])[3] - float(np.median([Q.bb(x[0])[3] - x[2] for x in ref])) / k   # 영웅은 첫 장면 발끝을 대기 그림과 같은 높이로
                k *= K.get(nm, K.get(f'{key}_{pose}', 1)); V = [Q.bb(x[0][..., 3] > 24) for x in C]; x0, y0, x1, y1 = min(v[0] for v in V), min(v[1] for v in V), max(v[2] for v in V), max(v[3] for v in V)
                cl = [np.ascontiguousarray(x[0][y0:y1, x0:x1]) for x in C]
                if pose == 'idle': newidle[d] = [(cv2.resize(x[y0:y1, x0:x1].astype(np.float32), None, fx=k, fy=k) > .5, (fx - x0) * k, (fy - y0) * k) for x in B[::3]]
                for d2 in (('left', 'right') if d == 'left' else (d,)):
                    n2 = f'{key}_{pose}_{d2}'; w, h2 = M.save_strip([np.ascontiguousarray(c[:, ::-1]) for c in cl] if d2 == 'right' else cl, k, f'{out}/{n2}.webp'); ax = float((fx - x0) * k)
                    o = {'w': w, 'h': h2, 'ax': round(w - ax if d2 == 'right' else ax, 1), 'ay': round(float((fy - y0) * k), 1), 'n': len(cl), 'fps': 15 if pose in ('atk', 'sp') else 10}
                    if pp: o['pp'] = 1
                    o['_D'] = 'hero' if D is H else 'mob'; json.dump(o, open(f'{out}/{n2}.json', 'w'))
                if nm == 'illusionist_atk_back': ill(out)
                print(nm, 'k', round(k, 3), 'iou', round(q, 2), o, flush=True)
def ill(out):
    """환영술사 후면: 받은 그림이 앞모습이라 지금 게임의 뒷모습 대기 그림 뒤에 보랏빛만 얹음"""
    n = 'illusionist_atk_back'; o = json.load(open(f'{out}/{n}.json')); I = O['illusionist_idle_back']; a = np.array(Image.open(f'{out}/{n}.webp').convert('RGBA')); b = np.array(Image.open(io.BytesIO(Q.git('media/mobs/illusionist_idle_back.webp'))).convert('RGBA')); F = []
    L = int(max(o['ax'], I['ax'])) + 2; R = int(max(o['w'] - o['ax'], I['w'] - I['ax'])) + 2; T_ = int(max(o['ay'], I['ay'])) + 2; B_ = int(max(o['h'] - o['ay'], I['h'] - I['ay'])) + 2
    for i in range(o['n']):
        g = a[:, i * o['w']:(i + 1) * o['w']].astype(np.float32); hv = cv2.cvtColor(g[..., :3].astype(np.uint8), cv2.COLOR_RGB2HSV); k = ((hv[..., 0] > 118) & (hv[..., 0] < 160) & (hv[..., 1] > 60) & (hv[..., 2] > 90)) | (hv[..., 2] > 225); g[..., 3] *= cv2.GaussianBlur(cv2.morphologyEx(k.astype(np.float32), cv2.MORPH_OPEN, np.ones((2, 2))), (5, 5), 0) * (i > 5); g[:, :int(o['ax'])] = 0   # 앞모습 왼손은 버림
        j = i * I['n'] // (o['n'] * 2) % I['n']; d = b[:, j * I['w']:(j + 1) * I['w']].astype(np.float32); C = np.zeros((T_ + B_, L + R, 4), np.float32)
        for x, ax, ay in ((g, o['ax'], o['ay']), (d, I['ax'], I['ay'])):
            u, v = round(L - ax), round(T_ - ay); z = C[v:v + x.shape[0], u:u + x.shape[1]]; q = x[..., 3:] / 255; A = q + z[..., 3:] / 255 * (1 - q); z[..., :3] = (x[..., :3] * q + z[..., :3] * z[..., 3:] / 255 * (1 - q)) / np.maximum(A, 1e-3); z[..., 3:] = A * 255
        F.append(C.round().astype(np.uint8))
    w, h = M.save_strip(F, 1, f'{out}/{n}.webp'); o.update(w=w, h=h, ax=float(L), ay=float(T_)); json.dump(o, open(f'{out}/{n}.json', 'w'))
def merge(src):
    for f, n in (('hero', 'HERO'), ('mob', 'MOB')):
        p = f'{M.ROOT}/src/{f}_art.js'; t = open(p, encoding='utf-8').read(); m = re.search(r'const %s_ART = (\{.*?\});' % n, t, re.S); A = json.loads(m.group(1)); c = 0
        for j in glob.glob(f'{src}/*.json'):
            o = json.load(open(j)); k = os.path.basename(j)[:-5]
            if o.pop('_D') != f: continue
            w, h = Image.open(f'{src}/{k}.webp').size; assert (w, h) == (o['w'] * o['n'], o['h']), k
            A[k] = o; shutil.copy(f'{src}/{k}.webp', f"{M.ROOT}/media/{'hero' if f == 'hero' else 'mobs'}/"); c += 1
        open(p, 'w', encoding='utf-8').write(t[:m.start(1)] + json.dumps(A) + t[m.end(1):]); print(f, c)
if __name__ == '__main__':
    a = next((a[8:] for a in sys.argv if a.startswith('--merge=')), None)
    merge(a) if a else main(sys.argv[1:])
