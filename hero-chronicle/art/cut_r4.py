"""v1.12 아트 요청서 R4: 옆모습이 잘려 있던 짐승 13종 (art/mobs/r4/*_side.gif, 1280×720 · 30프레임 · 2칸 — 배경이 완전한 0 이라 밝기로 정확히 오림)
크기: 지금 게임에 있는 대기 왼쪽 띠(git 의 예전 그림)의 키에 맞춤. 오른쪽 = 왼쪽 뒤집기
실행: python3 art/cut_r4.py [--out=폴더] [이름 …]"""
import glob, io, json, os, re, subprocess, sys
import numpy as np, cv2
from PIL import Image
import cut_motion as M
R4 = f'{M.ROOT}/art/mobs/r4'; P = f'{M.ROOT}/src/mob_art.js'
# 밝은 몸은 높게: 바깥에서 이어진 이보다 어두운 곳은 몸이 아니라 빛무리 · 입김
T = {'skoll': 62, 'sumwolf': 72, 'goldboar': 45, 'frostserpent': 45, 'frostwolf': 48, 'firewolf': 36, 'goatrider': 22, 'svartormr': 14, 'lavalizard': 34, 'magmalizard': 14, 'bladeeel': 10, 'beetle': 13, 'helhound': 9}
TI = {'skoll': 48, 'lavalizard': 20}   # 대기
SOFT = ('frostserpent', 'frostwolf', 'goldboar', 'goatrider', 'bladeeel')   # 번쩍임 둘레를 결과 상관없이 빛으로
TAIL = ('lavalizard', 'magmalizard')   # 꼬리 끝에 불꽃이 있는 것
SNOUT = ('goatrider', 'frostwolf')   # 주둥이 앞 입김: 밝은 몸보다 앞에 있는 어두운 덩어리
K = {}   # 눈으로 고친 크기 배율
def git(p): return subprocess.run(['git', 'show', f'{REV}:./{p}'], cwd=M.ROOT, capture_output=True).stdout
REV = subprocess.run(['git', 'log', '-1', '--format=%h', '--grep=아트요청서 R4', '--', '.'], cwd=M.ROOT, capture_output=True, text=True).stdout.strip() or 'HEAD'
OLD = json.loads(re.search(r'const MOB_ART = (\{.*?\});', git('src/mob_art.js').decode(), re.S).group(1))
if any(a.startswith('--out=') for a in sys.argv) and not os.environ.get('FULL'):   # 미리 보기는 빠르게
    _sv = Image.Image.save
    Image.Image.save = lambda s, p, **k: _sv(s, p, **dict(k, method=1))
def big(m):
    n, l, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8)
    return l == 1 + int(np.argmax(st[1:, 4])) if n > 1 else m > 0
def flood(q):
    """바깥 테두리에서 이어진 곳"""
    n, l = cv2.connectedComponents(np.pad(q, 1, constant_values=True).astype(np.uint8), connectivity=4); return (l == l[0, 0])[1:-1, 1:-1]
def cut(c, key, pose, rest):
    """검은 배경 한 칸 → RGBA. 몸 = 가장 큰 덩어리(불투명), 나머지 = 빛(밝기만큼 투명, 색은 되살림)"""
    t = TI.get(key, T[key]) if pose == 'idle' else T[key]
    if key == 'sumwolf': c = c.copy(); c[(c[..., 0] > c[..., 2] * .72) & (c.max(axis=2) < 140)] = 0   # 뒤에 비치는 누런 연기
    m = c.max(axis=2); s = cv2.GaussianBlur(m, (3, 3), 0) if t > 12 else m; b = big(~flood(s <= t))
    n, l, st, _ = cv2.connectedComponentsWithStats((b & (m < 3)).astype(np.uint8), 4)   # 다리 · 사슬 사이로 보이는 진짜 배경
    for i in range(1, n):
        if st[i, 4] >= 420: b[l == i] = False
    # 몸 밖의 번쩍임 · 꼬리 불꽃 둘레의 어두운 테: 결이 없이 매끈하고 바깥과 이어진 어두운 곳만
    hot = cv2.morphologyEx((cv2.GaussianBlur(m, (5, 5), 0) > 200).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) > 0; h, w = m.shape; ok = np.zeros_like(hot)
    if key == 'bladeeel': hot = cv2.dilate(((m > 150) & (c.min(axis=2) > 165)).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    if key == 'goatrider': hot &= c[..., 2].astype(int) > c[..., 0].astype(int) + 8
    if pose == 'atk': ok |= ~rest
    elif key == 'beetle': b[:, int(w * .4):] &= (rest | (m > 90))[:, int(w * .4):]   # 금빛 위의 어두운 테
    if key in TAIL: ok[:int(h * .8), int(w * (.8 if pose == 'idle' else .75)):] = True
    near = cv2.dilate((hot & ok).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (91, 91))) > 0; ring = lambda k: cv2.dilate((hot & ok).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))) > 0; f = m.astype(np.float32); tex = cv2.blur(np.abs(f - cv2.GaussianBlur(f, (0, 0), 2)), (7, 7))
    b &= ~flood(~b | (near & (m < 120) & (tex < 3.2)) | (ring(17 if key == 'bladeeel' else 61 if key in SOFT and pose == 'atk' else 23) & (m < 120)))
    if key in TAIL: b &= ~(near & (m < 50) & (ok if pose == 'idle' else ok & (~rest | (np.arange(w) > w * .75)) & (np.arange(h)[:, None] < h * .8)))
    if key in SNOUT:
        br = cv2.GaussianBlur(m, (5, 5), 0) > 110; br[:int(h * .38)] = False; xs = np.where(br.sum(axis=0) > 3)[0]; x = xs.min(); b[:, :x + 2] &= m[:, :x + 2] > 88
    b = big(cv2.morphologyEx(b.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0) if t > 12 else big(b)
    al = np.clip(m.astype(np.float32) / 210, 0, 1); rgb = np.clip(c / np.maximum(al, .035)[..., None], 0, 255); al *= np.clip((m.astype(np.float32) - 10) / 50, 0, 1)
    A = np.maximum(al, cv2.GaussianBlur(cv2.erode(b.astype(np.float32), np.ones((3, 3))), (3, 3), 0))
    return np.dstack([np.where(b[..., None], c, rgb), A * 255]).round().astype(np.uint8), b
def bb(b): ys, xs = np.where(b); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def loop(fr):
    sm = [cv2.resize(f, (320, 180), interpolation=cv2.INTER_AREA).astype(np.float32) for f in fr]; D = lambda i, j: float(np.abs(sm[i] - sm[j]).mean()); st = np.median([D(i, i + 1) for i in range(len(fr) - 1)])
    v, a, e = min((D(a, e), a, e) for a in range(0, 14) for e in range(a + 12, min(len(fr), a + 27)))
    return (a, e, 0, v / st) if v < st * 2.2 else (0, 16, 1, v / st)
def old_strip(nm):
    o = OLD[nm]; a = np.array(Image.open(io.BytesIO(git(f'media/mobs/{nm}.webp'))).convert('RGBA'))[..., 3]; return o, [a[:, i * o['w']:(i + 1) * o['w']] > 128 for i in range(o['n'])]
def main(argv):
    out = next((a[6:] for a in argv if a.startswith('--out=')), f'{M.ROOT}/media/mobs'); want = [a for a in argv if a[0] != '-']; new = {}
    for key in sorted({re.match(r'(?:mob|boss)_(\w+?)_(idle|atk)_side', os.path.basename(f)).group(1) for f in glob.glob(f'{R4}/*_side.gif')}):
        if want and key not in want: continue
        o, O = old_strip(f'{key}_idle_left'); ob = [bb(x) for x in O]; oh = float(np.median([b[3] - b[1] for b in ob])); ocx = float(np.median([(b[0] + b[2]) / 2 for b in ob])) - o['ax']; k = None
        for pose in ('idle', 'atk'):
            f = glob.glob(f'{R4}/*_{key}_{pose}_side.gif')
            if not f: continue
            fr = M.frames_of(f[0]); M.kill_watermark(fr); pp = 0
            if pose == 'idle': a, e, pp, q = loop(fr); idx = range(a, e); print(key, 'loop', a, e, 'pp' if pp else '', round(q, 2))
            else: idx = range(0, 30, 2)
            u = bb(np.max([f[:, :640].max(axis=2) for f in fr], axis=0) > 6); P4 = [np.ascontiguousarray(np.pad(x[u[1]:u[3], u[0]:min(640, u[2])], ((4, 4), (4, 4), (0, 0)))) for x in fr]; rs = cv2.dilate((P4[0].max(axis=2) > 6).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0; C = [cut(P4[i], key, pose, rs) for i in idx]; B = [bb(b) for _, b in C]
            rest = B if pose == 'idle' else B[:2]; nh = float(np.median([b[3] - b[1] for b in rest])); cx = float(np.median([(b[0] + b[2]) / 2 for b in rest])); fy = float(np.median([b[3] for b in rest]))
            if k is None: k = oh / nh * K.get(key, 1); off = ocx if pose == 'atk' else 0; K0 = k   # 대기도 새로 받은 것: 발 자리 = 몸 가운데
            else: k = K0
            U = [bb(c[..., 3] > 24) for c, _ in C]; x0, y0, x1, y1 = min(b[0] for b in U), min(b[1] for b in U), max(b[2] for b in U), max(b[3] for b in U); cl = [np.ascontiguousarray(c[y0:y1, x0:x1]) for c, _ in C]
            for d in ('left', 'right'):
                nm = f'{key}_{pose}_{d}'; w, h = M.save_strip([np.ascontiguousarray(c[:, ::-1]) for c in cl] if d == 'right' else cl, k, f'{out}/{nm}.webp'); ax = float((cx - x0) * k - off); m = {'w': w, 'h': h, 'ax': round(w - ax if d == 'right' else ax, 1), 'ay': round(float((fy - y0) * k), 1), 'n': len(cl), 'fps': 10 if pose == 'idle' else 15}
                if pp: m['pp'] = 1
                new[nm] = m
            print('  ', key, pose, round(k, 3), new[nm], 'old', OLD[nm]['w'], OLD[nm]['h'], flush=True)
    if out == f'{M.ROOT}/media/mobs':
        t = open(P, encoding='utf-8').read(); m0 = re.search(r'const MOB_ART = (\{.*?\});', t, re.S); A = json.loads(m0.group(1)); A.update(new); open(P, 'w', encoding='utf-8').write(t[:m0.start(1)] + json.dumps(A) + t[m0.end(1):])
    else:
        for k, v in new.items(): json.dump(v, open(f'{out}/{k}.json', 'w'))
if __name__ == '__main__': main(sys.argv[1:])
