"""v0.98 오딘 리메이크 원화(아트 요청서 OD1): art/mobs/od1/od_<키>_<동작>_<fb|side>.gif (1280×720, fb = 전면 · 후면, side = 왼쪽 · 오른쪽)
→ media/mobs/<키>_<동작>_<방향>.webp + src/mob_art.js. 키: huginn · muninn · sleipnir(run) · odride(탑승: idle = 달리기 · thrust) · odin1(combo) · odin3(idle · sweep · thrust · cast)
크기: 대기는 정해 둔 높이(H), 공격은 첫 자세의 키를 같은 방향 대기에 맞춤(K 로 손질).
실행: python3 art/cut_od1.py [huginn_idle …]  (대기를 먼저 · 여러 개를 동시에 돌려도 됨)"""
import fcntl, json, os, re, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_motion as CM
import cut_remake as CR
ROOT = CM.ROOT; SRC = os.path.join(CM.HERE, 'mobs', 'od1'); MP = os.path.join(ROOT, 'src', 'mob_art.js')
#  이름: (원본, 키, 동작, 대기 높이 px | None, 효과 살리기, fps)
JOBS = {
    'huginn_idle': ('od_huginn_idle', 'huginn', 'idle', 150, None, 12), 'huginn_atk': ('od_huginn_atk', 'huginn', 'atk', None, 700, 15),
    'muninn_idle': ('od_muninn_idle', 'muninn', 'idle', 150, None, 12), 'muninn_atk': ('od_muninn_atk', 'muninn', 'atk', None, 700, 15),
    'sleipnir_run': ('od_sleipnir_run', 'sleipnir', 'run', 260, None, 14),
    'odride_idle': ('od_ride_run', 'odride', 'idle', 380, None, 14), 'odride_thrust': ('od_ride_thrust', 'odride', 'thrust', None, 700, 15),
    'odin1_combo': ('od_odin1_combo', 'odin1', 'combo', None, 700, 15),
    'odin3_idle': ('od_odin3_idle', 'odin3', 'idle', 300, None, 10), 'odin3_sweep': ('od_odin3_sweep', 'odin3', 'sweep', None, 700, 15),
    'odin3_thrust': ('od_odin3_thrust', 'odin3', 'thrust', None, 700, 15), 'odin3_cast': ('od_odin3_cast', 'odin3', 'cast', None, 700, 15),
}
K = {}   # 'odin3_cast_left': 1.05 처럼 눈으로 본 손질 배율
_rb0 = CM.rb_alpha
def rb_halves(c):
    h = c.shape[1] // 2
    return np.concatenate([_rb0(np.ascontiguousarray(c[:, :h])), _rb0(np.ascontiguousarray(c[:, h:]))], axis=1)
CM.rb_alpha = rb_halves
def meta_rw(fn):
    with open(os.path.join(SRC, '.lock'), 'w') as lk:
        fcntl.flock(lk, fcntl.LOCK_EX)
        t = open(MP, encoding='utf-8').read(); m = re.search(r'const MOB_ART = (\{.*?\});', t, re.S); cur = json.loads(m.group(1))
        if fn(cur) is not False: open(MP, 'w', encoding='utf-8').write(t[:m.start(1)] + json.dumps(cur) + t[m.end(1):])
        return cur
def body(cell):   # 창 · 빛처럼 가는 것은 빼고 몸통의 키 · 넓이
    a = (cell[..., 3] > 120).astype(np.uint8); a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    n, l, s, _ = cv2.connectedComponentsWithStats(a, 8)
    if n < 2: return 1.0, 1.0
    j = 1 + int(s[1:, 4].argmax()); return float(s[j, 3]), float(s[j, 4]) ** .5
def run(name):
    src, key, pose, H, hole, fps = JOBS[name]
    CM.GLOWFX = False; CM.USE_RB = True; CM.ADAPT = True; CM.HOLE_MAX = hole; CR.DKV[0] = 13 if not key.endswith('inn') else 0
    fb, sd = CM.frames_of(os.path.join(SRC, src + '_fb.gif')), CM.frames_of(os.path.join(SRC, src + '_side.gif'))
    CM.kill_watermark(fb); CM.kill_watermark(sd); fr = CR.compose(fb, sd)
    if H: a, e = CM.pick_loop(fr); idx = list(range(a, e))
    else: idx = list(range(0, len(fr), 2))
    if key == 'odride' and H and len(idx) > 14: idx = idx[::2]; fps = 8
    strips = CM.cut_strip([fr[i] for i in idx], 0, len(idx)); res = {}; bh = {}
    cur = meta_rw(lambda c: False)
    for d, (cells, ax, ay, hm) in strips.items():
        hs = [body(c) for c in (cells if H else cells[:2])]; h = float(np.median([q[0] for q in hs])); w = float(np.median([q[1] for q in hs])); nm = f'{key}_{pose}_{d}'
        if H: k = H / body_front if d != 'front' else H / h
        else:
            ref = cur.get(f'{key}_idle_{d}_b') or idle_body(cur, key, d); k = ((ref[0] / h) * (ref[1] / w)) ** .5
        if d == 'front' and H: body_front = h; k = H / h
        k *= K.get(nm, 1)
        W2, H2 = CM.save_strip(cells, k, os.path.join(ROOT, 'media', 'mobs', nm + '.webp'))
        res[nm] = {'w': W2, 'h': H2, 'ax': round(ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cells), 'fps': fps}
        print(nm, 'k', round(k, 3), (W2, H2), 'n', len(cells), 'body', h, w, flush=True)
    def put(c):
        c.update(res)
        if pose == 'idle': c[key + '_base'] = H
        if pose == 'run':
            for d in ('front', 'back', 'left', 'right'): c[f'{key}_run_{d}']['fs'] = round(c[key + '_base'] / H * 1.0, 3)
    meta_rw(put)
def idle_body(cur, key, d):
    from PIL import Image
    n = f'{key}_idle_{d}'; M = cur[n]; im = np.array(Image.open(os.path.join(ROOT, 'media', 'mobs', n + '.webp')).convert('RGBA'))
    q = [body(im[:, i * M['w']:(i + 1) * M['w']]) for i in range(min(4, M['n']))]; return np.median([x[0] for x in q]), np.median([x[1] for x in q])
if __name__ == '__main__':
    for n in (sys.argv[1:] or JOBS): run(n)
