"""v0.76 아트 요청서 R3-2 (#816~#921): 1차 직업 5종 대기 · 공격, 1막 몬스터 7 · 보스 2 · NPC 3, 초보자 · 서막 보스 다시 받은 것
원화: art/hero/r3/hero_<직업>_<m|f>_<idle|atk>_<fb|side>.gif · art/mobs/r3/{boss,mob,npc}_*.gif (1280×720 · 30프레임 · 2칸)
cut_r3_hero.py / cut_r3_mobs.py 와 같은 방법 + ① 공격 · 특수기 도중에 카메라가 당겨져 몸 크기가 변하는 것을 프레임마다 되돌림
(art/mobs/r3/zoom_r32.json = 광학 흐름으로 잰 배율, ENDZ = 눈으로 고친 끝 배율) ② 몸이 옆으로 밀리는 것도 되돌림 ③ 칸마다 rembg
실행: python3 art/cut_r32.py 이름 …   (예: hero_mage_f_atk mob_deer_idle — 대기를 먼저 돌려야 공격 크기가 맞음)
가시덩굴 수호자 · 가시 골렘 전면 · 후면 공격은 art/make_thorn.py"""
import fcntl, json, os, re, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_motion as CM
MASK0 = CM.mask
import cut_r3_hero as H
import cut_glow as GL
MASK_H = CM.mask; CM.mask = MASK0
import cut_r3_mobs as R
MASK_M = CM.mask
ROOT = CM.ROOT; HP = H.HP
ZJ = json.load(open(os.path.join(R.R3, 'zoom_r32.json')))
OLDH = os.path.join(H.SRC, 'old_meta_r32.json')
ENDZ = {'hero_beginner_f_atk_fb': (1.15, None), 'hero_assassin_m_atk_fb': (None, 1.12), 'hero_mage_f_atk_fb': (1.08, None), 'boss_mothQueen_atk_fb': (None, 0.51),
        'boss_batChief_atk_fb': (0.88, None), 'boss_batChief_sp_fb': (1.33, None), 'boss_batChief_atk_side': (1, 1), 'mob_deer_atk_fb': (None, 1.12),
        'boss_kingSlime_atk_fb': (1, 1), 'boss_kingSlime_atk_side': (1, 1), 'boss_kingSlime_sp_fb': (1, 1), 'boss_kingSlime_sp_side': (1, 1),
        'mob_fslime_atk_fb': (0.93, 0.93), 'mob_fslime_atk_side': (0.82, 0.82)}
FLAT = ('kingSlime', 'fslime')   # 모양이 크게 바뀌는 말랑이: 흐름을 믿지 않고 처음 → 끝을 곧게
CW, CH, FY = 800, 800, 600; LAST = 27
_RB1 = R._rb0   # rembg 한 장
CM.rb_alpha = lambda c: np.concatenate([_RB1(np.ascontiguousarray(c[:, i:i + 2 * CW])) for i in range(0, c.shape[1], 2 * CW)], axis=1)
_kw = CM.kill_watermark

def zooms(name, s, n):
    """프레임마다 (배율, 발 y, 몸 가운데 x)"""
    if name not in ZJ: return None
    q = ZJ[name][s]; e = ENDZ.get(name, (None, None))[s]; lz = np.log(np.array(q['z'], float))
    if e: lz = np.log(e) * np.arange(n) / LAST if any(f in name for f in FLAT) else lz + (np.log(e) - lz[LAST]) * np.arange(n) / LAST
    # 부드럽게(한 프레임 튀는 값 없이)
    p = np.pad(lz, 2, mode='edge'); lz = np.convolve(p, [.1, .2, .4, .2, .1], 'valid'); lz -= lz[0]
    t = lz / lz[LAST] if abs(lz[LAST]) > 0.04 else np.arange(n) / LAST
    t = np.clip(t, 0, 1)
    return np.exp(lz), q['foot'][0] + (q['foot'][LAST] - q['foot'][0]) * t, q['cx'][0] + (q['cx'][LAST] - q['cx'][0]) * np.arange(n) / LAST

def gif2(path, name):
    """GIF 한 개(2칸) → 프레임마다 800×800 칸 2개, 발을 (400, 600) 에"""
    fr = CM.frames_of(path); _kw(fr); n = len(fr); out = []
    zs = [zooms(name, s, n) for s in (0, 1)]
    if zs[0] is None:   # 대기: 크기는 그대로, 칸 가운데 · 발 높이만 맞춤
        f = []
        for s in (0, 1):
            m = np.median([x[:, s * 640:s * 640 + 640].max(axis=2) for x in fr[::5]], axis=0); ys, xs = np.where(m > 40)
            f.append((np.ones(n), np.full(n, float(np.percentile(ys, 99.9))), np.full(n, (xs.min() + xs.max()) / 2)))
        zs = f
    for i in range(n):
        cs = []
        for s in (0, 1):
            z, fy, cx = (v[i] for v in zs[s]); k = 1 / z
            M = np.float32([[k, 0, CW / 2 - cx * k], [0, k, FY - fy * k]])
            cs.append(cv2.warpAffine(fr[i][:, s * 640:s * 640 + 640], M, (CW, CH), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC))
        out.append(np.concatenate(cs, axis=1))
    return out

def loop(fr):
    """대기: 길이 14~24 가운데 이음매(끝 다음 장 = 첫 장)가 보통 한 걸음 차이에 가장 가까운 구간. 빈 배경은 빼고 잼"""
    sm = [cv2.resize(f, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA).astype(np.float32) for f in fr]; on = np.max([x.max(axis=2) for x in sm], axis=0) > 30
    D = lambda i, j: float(np.abs(sm[i] - sm[j])[on].mean()); step = float(np.median([D(i, i + 1) for i in range(len(fr) - 1)])); best = None
    for a in range(0, 10):
        for e in range(a + 14, min(len(fr), a + 25)):
            v = D(a, e); 
            if best is None or v < best[0]: best = (v, a, e)
    print('    loop', best[1:], '이음매', round(best[0], 1), '한 걸음', round(step, 1), flush=True)
    PP[0] = best[0] > step * 1.5
    if NAME[0] in PPN: PP[0] = True; return PPN[NAME[0]]
    return (0, 16) if PP[0] else (best[1], best[2])   # 처음으로 안 돌아오는 그림: 앞 16장을 왕복 재생(메타 pp: 1)

GLOWIDLE = {'mob_lightbat_idle', 'mob_shade_idle', 'mob_vine_idle', 'mob_fslime_idle', 'mob_elfguard_idle', 'npc_fio_idle', 'npc_elara_idle', 'boss_elfCaptain_idle', 'boss_mothQueen_idle', 'mob_deer_idle', 'hero_mage_m_idle', 'hero_mage_f_idle', 'hero_warrior_m_idle', 'hero_warrior_f_idle'}   # rembg 가 둘레의 검은 배경까지 잡던 대기
REF = {}
def glow(f, d):
    c, ax, ay, hm, h0 = GL.strip([np.ascontiguousarray(x) for x in f], any(k in NAME[0] for k in ('Slime', 'slime', 'mothQueen', 'batChief')), NAME[0] + '_' + d); REF[id(c)] = h0; return c, ax, ay, hm

PP = [False]; NAME = ['']; PPN = {'hero_archer_m_idle': (0, 11), 'mob_elfguard_idle': (8, 26)}   # 왕복 재생할 구간. 요정 기사: 처음에 날개가 서서히 나타나는 부분을 뺌 · 궁수 남: 12장째부터 활을 바꿔 쥐며 뒤틀림
def cut(d, b, pose):
    NAME[0] = b
    fb, sd = gif2(os.path.join(d, b + '_fb.gif'), b + '_fb'), gif2(os.path.join(d, b + '_side.gif'), b + '_side')
    fr = [np.ascontiguousarray(np.concatenate([x, y], axis=1)) for x, y in zip(fb, sd)]
    if pose == 'idle':
        a, e = loop(fr); idx = list(range(a, e))
        if b in GLOWIDLE: return {d: glow([fr[i][:, k * CW:k * CW + CW] for i in idx], d) for k, d in enumerate(CM.DIRS)}, idx
    else:   # 공격 · 특수기: 몸과 빛을 따로 (cut_glow.py)
        idx = list(range(1, 29, 2)); return {d: glow([fr[i][:, k * CW:k * CW + CW] for i in idx], d) for k, d in enumerate(CM.DIRS)}, idx
    CM.kill_watermark = lambda f: None; CM.GLOWFX = False; CM.USE_RB = True; CM.ADAPT = False
    try: return CM.cut_strip([fr[i] for i in idx], 0, len(idx), col_w=CW), idx
    finally: CM.kill_watermark = _kw

def hero_rw(fn):
    with open(os.path.join(H.SRC, '.lock'), 'w') as lk:
        fcntl.flock(lk, fcntl.LOCK_EX); m = H.load(); r = fn(m)
        if r is not False: H.save(m)
        fcntl.flock(lk, fcntl.LOCK_UN); return m

def hero(b):
    _, cls, g, pose = b.split('_'); CM.mask = MASK_H; CM.HOLE_MAX = 700 if pose == 'atk' else None
    old = json.load(open(OLDH)); strips, idx = cut(H.SRC, b, pose)
    pre = f'{cls}_{g}_'; o = old[pre + 'idle_front']; res = {}
    for d, (cells, ax, ay, hm) in strips.items():
        # 대기: 예전 그림의 방향별 키에 맞춤 (측면은 좌우 평균). 공격: 쉬는 자세(처음 두 장) 키 = 대기 키
        t = (old[pre + 'idle_left']['h'] + old[pre + 'idle_right']['h']) / 2 if d in ('left', 'right') else old[pre + 'idle_front']['h']
        ref = float(np.median([R.body_h(c) for c in cells])) if pose == 'idle' else REF[id(cells)]
        k = t / ref
        w, h = CM.save_strip(cells, k, os.path.join(ROOT, 'media', 'hero', f'{pre}{pose}_{d}.webp'))
        res[f'{pre}{pose}_{d}'] = {'w': w, 'h': h, 'ax': round(ax * k, 1), 'ay': round(ay * k - (o['h'] - o['ay']), 1), 'n': len(cells), 'fps': 15 if pose == 'atk' else 10}
        if pose == 'idle' and PP[0]: res[f'{pre}{pose}_{d}']['pp'] = 1
        print('   ', pre + pose, d, 'k', round(k, 3), (w, h), len(cells), flush=True)
    hero_rw(lambda m: m.update(res))

def mob(b):
    key, pose, grp = R.key_of(b + '_fb.gif'); CM.mask = MASK_M; R.CR.DKV[0] = 13
    CM.HOLE_MAX = 700 if pose != 'idle' else None
    old = R.old_meta(); F = R.FG[grp]; side_only = not os.path.exists(os.path.join(R.R3, b + '_fb.gif'))
    if side_only:   # 가시 골렘 공격: 측면만 있음
        tmp = cut_side(b); strips = tmp
    else: strips, _ = cut(R.R3, b, pose)
    res = {}
    for d, (cells, ax, ay, hm) in strips.items():
        ref = float(np.median([R.body_h(c) for c in cells])) if pose == 'idle' else REF[id(cells)]
        k = R.old_h(old, key, d) * F / max(1.0, ref); nm = f'{key}_{pose}_{d}'
        w, h = CM.save_strip(cells, k, os.path.join(ROOT, 'media', 'mobs', nm + '.webp'))
        res[nm] = {'w': w, 'h': h, 'ax': round(ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cells), 'fps': 10 if pose == 'idle' else 15}
        if pose == 'idle' and PP[0]: res[nm]['pp'] = 1
        print('   ', nm, 'k', round(k, 3), (w, h), len(cells), flush=True)
    def put(c):
        c.update(res)
        if pose == 'idle' and not side_only: c[key + '_base'] = round(old[key + '_base'] * F, 1)
    R.meta_rw(put)

def cut_side(b):
    NAME[0] = b
    fr = gif2(os.path.join(R.R3, b + '_side.gif'), b + '_side'); fr = [np.ascontiguousarray(np.concatenate([x, x], axis=1)) for x in fr]
    idle = '_idle' in b
    if idle: a, e = loop(fr); idx = list(range(a, e))
    else: return {d: glow([fr[i][:, k * CW:k * CW + CW] for i in range(1, 29, 2)], d) for d, k in (('left', 0), ('right', 1))}
    CM.kill_watermark = lambda f: None; CM.USE_RB = True; CM.ADAPT = False
    try: s = CM.cut_strip([fr[i] for i in idx], 0, len(idx), col_w=CW)
    finally: CM.kill_watermark = _kw
    return {'left': s['front'], 'right': s['back']}

def dehaze(path, w, n, T=44, small=0):
    """띠에 남은 검은 배경 · 빛 가루 둘레의 검은 덩어리: 바깥과 이어진 어두운 곳은 밝기만큼만 남기고, 떨어져 나온 어두운 조각은 지움"""
    from PIL import Image
    a = np.array(Image.open(path).convert('RGBA')).astype(np.float32); mx = a[..., :3].max(axis=2)
    for i in range(n):
        c = a[:, i * w:(i + 1) * w]; m = cv2.GaussianBlur(mx[:, i * w:(i + 1) * w], (3, 3), 0); al = c[..., 3]
        low = np.pad(((al < 24) | (m < T)).astype(np.uint8), 1, constant_values=1); _, lab = cv2.connectedComponents(low, connectivity=4)
        out = (lab == lab[0, 0])[1:-1, 1:-1]; al2 = np.where(out, np.minimum(al, np.clip((m - 10) / (T - 10), 0, 1) * 255), al)
        k = np.clip(al / np.maximum(al2, 1), 1, 2.2)[..., None]; c[..., :3] = np.where((out & (al2 < al))[..., None], np.clip(c[..., :3] * k, 0, 255), c[..., :3])
        c[..., 3] = al2
        # 몸에서 떨어진 빛 가루 · 물방울: 검은 배경 위의 빛 → 밝기 = 투명도, 색은 되살림
        n2, l2, st, _ = cv2.connectedComponentsWithStats(((al2 > 60) & (m > 52)).astype(np.uint8), 8)
        if n2 > 2:
            big = 1 + int(np.argmax(st[1:, 4])); body = cv2.dilate((l2 == big).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            raw = c[..., :3].max(axis=2); t = np.clip((raw - 16) / 170, 0, 1); off = ~body
            c[..., :3] = np.where(off[..., None], np.clip(c[..., :3] / np.maximum(t, .15)[..., None], 0, 255), c[..., :3]); c[..., 3] = np.where(off, np.minimum(c[..., 3], t * 255), c[..., 3])
    Image.fromarray(a.round().astype(np.uint8), 'RGBA').save(path, quality=86, method=6)

if __name__ == '__main__':
    if sys.argv[1:] == ['old']:   # 예전(멈춘 그림) 크기를 한 번 적어 둠
        if not os.path.exists(OLDH):
            json.dump({k: v for k, v in H.load().items() if re.match(r'(beginner|warrior|mage|archer|assassin|fighter)_[mf]_idle_', k)}, open(OLDH, 'w'), indent=0)
        cur = json.loads(re.search(r'const MOB_ART = (\{.*?\});', open(R.MP, encoding='utf-8').read(), re.S).group(1)); o = json.load(open(R.OLD))
        for key in 'fslime lightbat deer shade vine elfguard thornGolem thornGuard mothQueen elfCaptain npc_bard npc_fio npc_elara'.split():
            for k, v in cur.items():
                if k.startswith(key + '_') and k not in o and (k.endswith('_base') or 'n' not in v): o[k] = v
        json.dump(o, open(R.OLD, 'w'), indent=0); sys.exit()
    if sys.argv[1] == 'dehaze':   # python3 art/cut_r32.py dehaze <밝기> 띠이름 …
        A = json.loads(re.search(r'const MOB_ART = (\{.*?\});', open(R.MP, encoding='utf-8').read(), re.S).group(1)); A.update(H.load())
        for nm in sys.argv[3:]: dehaze(os.path.join(ROOT, 'media', 'hero' if re.match('(beginner|warrior|mage|archer|assassin|fighter)_[mf]_', nm) else 'mobs', nm + '.webp'), A[nm]['w'], A[nm]['n'], int(sys.argv[2]))
        sys.exit()
    for b in sys.argv[1:]: print(b, flush=True); (hero if b.startswith('hero') else mob)(b)
