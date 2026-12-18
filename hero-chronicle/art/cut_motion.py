"""v0.29 걷기·달리기 움직이는 원화(Gemini GIF → 움직이는 webp, 640×360, 4칸: 전면/후면/측면 왼쪽/측면 오른쪽, 30프레임·100ms)
→ 방향마다 가로로 이어 붙인 프레임 띠: media/hero/<직업>_<m|f>_<walk|run>_<방향>.webp (+ src/hero_art.js 의 HERO_ART 에 n·fps)
   보스 달리기: art/mobs/src/boss_<종류>_run.webp → media/mobs/<종류>_run_<방향>.webp (+ src/mob_art.js 의 MOB_ART)
처음 몇 프레임은 멈춘 자세에서 출발하는 부분이라 빼고, 처음과 끝이 가장 비슷한 구간을 골라 한 바퀴로 씀.
프레임마다 따로 자르지 않고 방향마다 같은 상자로 잘라서 원래의 출렁임·보폭이 그대로 남음.
실행: python3 art/cut_motion.py [이름 일부 …]"""
import glob, json, os, re, sys
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
DIRS = ['front', 'back', 'left', 'right']

def frames_of(path):
    im = Image.open(path); out = []
    for i in range(im.n_frames): im.seek(i); out.append(np.array(im.convert('RGB')))
    return out

def pick_loop(fr):
    """출발 프레임(0~2)을 빼고, 길이 8~22 사이에서 시작·끝이 가장 비슷한 구간"""
    sm = [cv2.resize(f, (160, 90), interpolation=cv2.INTER_AREA).astype(np.float32) for f in fr]
    best = None
    for a in range(3, 12):
        for b in range(a + 8, min(len(fr), a + 23)):
            d = np.abs(sm[a] - sm[b]).mean() + 0.02 * abs(b - a - 14)
            if best is None or d < best[0]: best = (d, a, b)
    return best[1], best[2]

def mask(c):
    """검은 배경: 밝기로 오림 + 작은 티끌 제거 + 몸에 붙은 것만"""
    mx = cv2.GaussianBlur(c.max(axis=2), (3, 3), 0).astype(np.int32)
    al = np.clip((mx - 24) * 9, 0, 255).astype(np.uint8)
    fg = (al > 90).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    if n <= 1: return None
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    bx0, by0 = st[big, 0], st[big, 1]; bx1, by1 = bx0 + st[big, 2], by0 + st[big, 3]
    keep = np.zeros_like(fg)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if i != big:
            if a < 25: continue
            gap = max(bx0 - (x + w), x - bx1, by0 - (y + h), y - by1, 0)
            if gap > 6: continue
        keep[lab == i] = 1
    keep = cv2.dilate(keep, np.ones((3, 3), np.uint8))
    # 몸 안쪽의 어두운 옷(암살자 등)이 구멍 나지 않게: 바깥과 이어지지 않은 구멍은 채움
    filled = keep.copy(); h, w = filled.shape
    ff = np.zeros((h + 2, w + 2), np.uint8); inv = (1 - filled).astype(np.uint8)
    cv2.floodFill(inv, ff, (0, 0), 0)
    holes = inv  # 바깥과 안 이어진 빈 곳
    # 큰 구멍(팔·다리 사이 배경)은 그대로 두고 작은 구멍만 채움
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(holes, 8)
    raw = c.max(axis=2)
    for i in range(1, n2):   # 배경 틈은 거의 새까맣고(평균 ~9), 복면·그림자진 옷은 조금 밝음(평균 15 이상)
        if st2[i, cv2.CC_STAT_AREA] < 60 or raw[lab2 == i].mean() > 14: filled[lab2 == i] = 1
    # 안쪽은 불투명, 가장자리만 부드럽게
    a2 = cv2.GaussianBlur((filled * 255).astype(np.uint8), (3, 3), 0)
    return np.minimum(a2, np.maximum(al, (cv2.erode(filled, np.ones((3, 3), np.uint8)) * 255))).astype(np.uint8)

def kill_watermark(fr):
    """오른쪽 아래 ✦ 워터마크: 모든 프레임에서 움직이지 않는 회색(채도 낮음) 작은 덩어리를 검게"""
    st = np.min([f.max(axis=2) for f in fr], axis=0).astype(int)
    f0 = fr[0].astype(int); gray = (f0.max(axis=2) - f0.min(axis=2)) < 26
    H, W = st.shape; m = np.zeros((H, W), np.uint8)
    y0, x0 = int(H * 0.72), int(W * 0.82)
    m[y0:, x0:] = ((st[y0:, x0:] > 40) & gray[y0:, x0:]).astype(np.uint8)
    n, lab, sts, _ = cv2.connectedComponentsWithStats(m, 8)
    kill = np.zeros_like(m)
    for i in range(1, n):
        if 6 <= sts[i, 4] <= 400 and sts[i, 2] < 40 and sts[i, 3] < 40: kill[lab == i] = 1
    kill = cv2.dilate(kill, np.ones((9, 9), np.uint8)) > 0
    for f in fr: f[kill] = 0

def cut_strip(fr, a, b, col_w=160):
    """방향별 (프레임 리스트 RGBA, 상자, 발 x, 바닥 y, 몸 높이 중앙값)"""
    kill_watermark(fr)
    res = {}
    for di, d in enumerate(DIRS):
        cells, boxes = [], []
        for i in range(a, b):
            c = fr[i][:, di * col_w:(di + 1) * col_w].copy()
            al = mask(c)
            if al is None: continue
            ys, xs = np.where(al > 40)
            boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
            cells.append(np.dstack([c, al]))
        x0 = min(bx[0] for bx in boxes); y0 = min(bx[1] for bx in boxes)
        x1 = max(bx[2] for bx in boxes); y1 = max(bx[3] for bx in boxes)
        hs = sorted(bx[3] - bx[1] for bx in boxes)
        # 발 x: 프레임마다 몸통(위 15~55%) 가운데의 평균
        cxs = []
        for cell, bx in zip(cells, boxes):
            hh = bx[3] - bx[1]; band = cell[bx[1] + int(hh * 0.15): bx[1] + int(hh * 0.55), :, 3] > 60
            xx = np.where(band.any(axis=0))[0]
            cxs.append((xx.min() + xx.max()) / 2 if len(xx) else (bx[0] + bx[2]) / 2)
        res[d] = ([cl[y0:y1, x0:x1] for cl in cells], float(np.median(cxs)) - x0, float(np.percentile([bx[3] for bx in boxes], 80)) - y0, hs[len(hs) // 2])
    return res

def save_strip(cells, k, path):
    h, w = cells[0].shape[:2]; W2, H2 = max(1, round(w * k)), max(1, round(h * k))
    strip = Image.new('RGBA', (W2 * len(cells), H2))
    for i, c in enumerate(cells): strip.paste(Image.fromarray(c, 'RGBA').resize((W2, H2), Image.LANCZOS), (i * W2, 0))
    strip.save(path, quality=86, method=6)
    return W2, H2

def run_heroes(filt):
    HP = os.path.join(ROOT, 'src', 'hero_art.js')
    head, body = open(HP, encoding='utf-8').read().split('const HERO_ART = ', 1)
    meta = json.loads(body.strip().rstrip(';'))
    for f in sorted(glob.glob(os.path.join(HERE, 'jobs', 'src', 'anim_*.webp'))):
        m = re.match(r'anim_(\w+?)_([mf])_(walk|run)\.webp$', os.path.basename(f))
        if not m or (filt and not any(x in os.path.basename(f) for x in filt)): continue
        cls, g, pose = m.groups()
        fr = frames_of(f); a, b = pick_loop(fr); strips = cut_strip(fr, a, b)
        k = meta[f'{cls}_{g}_idle_front']['h'] * (0.97 if pose == 'run' else 1.0) / strips['front'][3]
        for d, (cells, ax, ay, _) in strips.items():
            nm = f'{cls}_{g}_{pose}_{d}'
            w, h = save_strip(cells, k, os.path.join(ROOT, 'media', 'hero', nm + '.webp'))
            meta[nm] = {'w': w, 'h': h, 'ax': round(ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cells), 'fps': 10}
        print(cls, g, pose, 'frames', a, b, 'k', round(k, 3), flush=True)
    with open(HP, 'w', encoding='utf-8') as fo:
        fo.write('// 자동 생성: art/cut_hero.py + art/cut_hero_move.py + art/cut_jobs.py + art/cut_motion.py\nconst HERO_ART = ' + json.dumps(meta) + ';\n')

def run_bosses(filt):
    MP = os.path.join(ROOT, 'src', 'mob_art.js')
    txt = open(MP, encoding='utf-8').read()
    m0 = re.search(r'const MOB_ART = (\{.*?\});', txt, re.S)
    meta = json.loads(m0.group(1))
    for f in sorted(glob.glob(os.path.join(HERE, 'mobs', 'src', 'boss_*_run.webp'))):
        kind = re.match(r'boss_(\w+)_run\.webp$', os.path.basename(f)).group(1)
        if filt and not any(x in kind for x in filt): continue
        fr = frames_of(f); a, b = pick_loop(fr); strips = cut_strip(fr, a, b)
        ref = meta.get(f'{kind}_idle_front')
        k = ref['h'] * 0.97 / strips['front'][3]
        for d, (cells, ax, ay, _) in strips.items():
            nm = f'{kind}_run_{d}'
            w, h = save_strip(cells, k, os.path.join(ROOT, 'media', 'mobs', nm + '.webp'))
            meta[nm] = {'w': w, 'h': h, 'ax': round(ax * k, 1), 'ay': round(ay * k, 1), 'n': len(cells), 'fps': 10}
        print('boss', kind, 'frames', a, b, 'k', round(k, 3), flush=True)
    txt = txt[:m0.start(1)] + json.dumps(meta) + txt[m0.end(1):]
    open(MP, 'w', encoding='utf-8').write(txt)

if __name__ == '__main__':
    filt = sys.argv[1:]
    run_heroes(filt); run_bosses(filt)
