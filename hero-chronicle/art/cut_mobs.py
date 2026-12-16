# 몬스터·보스·NPC 시트(Gemini, 2720×1530, 4칸: 전면/후면/측면 왼쪽/측면 오른쪽) → 방향별 스프라이트
# 실행: python3 art/cut_mobs.py  → media/mobs/*.webp + src/mob_art.js
#   원본: art/mobs/src/{mob|boss}_<종류>_<idle|atk|sp>.webp , art/npc/src/npc_<id>.webp
# 배경 제거는 rembg(isnet-general-use). 칸 아래 글자(전면·후면…)와 ✦ 워터마크는 자동으로 지움.
import glob, json, os, re, sys
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
SESSION = new_session('isnet-general-use')
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
OUT = os.path.join(ROOT, 'media', 'mobs'); DBG = os.path.join(HERE, 'mobs', '_debug')
os.makedirs(OUT, exist_ok=True); os.makedirs(DBG, exist_ok=True)
DIRS = ['front', 'back', 'left', 'right']
TH = {'mob': 260, 'boss': 360, 'npc': 300}     # 대기·전면 기준 저장 높이(px)

def split_cols(im):
    """4칸 경계: 밝은 픽셀이 가장 적은 세로줄을 680·1360·2040 근처에서 찾음"""
    H, W = im.shape[:2]
    fg = (im.max(axis=2) > 30)[: int(H * 0.82)]   # 아래 글자 줄은 빼고
    prof = cv2.blur(fg.sum(axis=0).astype(np.float32)[None], (31, 1))[0]
    cuts = [0]
    for c in (W // 4, W // 2, W * 3 // 4):
        lo, hi = c - 220, c + 220
        cuts.append(lo + int(np.argmin(prof[lo:hi])))
    cuts.append(W)
    return list(zip(cuts[:-1], cuts[1:]))

THRESH = {('vine', 'idle', 'front')}   # rembg 가 몸통 일부를 놓치는 칸: 새까만 배경이라 밝기로 오림
MAIN_ONLY = {('batChief', 'sp')}
GLOW = {'lightbat'}   # 검은 배경 위 빛 가루: 밝기를 투명도로 쓰고 색을 되살림(검게 번지지 않게)   # 검은 배경 위 반투명 음파 고리가 검게 남는 그림: 본체만 남김

def cut_cell(c, main_only=False, thresh=False, glow=False):
    if thresh: al = np.clip((cv2.GaussianBlur(c.max(axis=2), (3, 3), 0).astype(np.int32) - 18) * 8, 0, 255).astype(np.uint8)
    else: al = np.array(remove(Image.fromarray(c), session=SESSION))[..., 3]
    fg = (al > 100).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(fg, 8)
    if n <= 1: return None
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    by1 = st[big, cv2.CC_STAT_TOP] + st[big, cv2.CC_STAT_HEIGHT]
    bx0, bx1 = st[big, cv2.CC_STAT_LEFT], st[big, cv2.CC_STAT_LEFT] + st[big, cv2.CC_STAT_WIDTH]
    by0 = st[big, cv2.CC_STAT_TOP]
    keep = np.zeros_like(fg)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if i != big:
            if main_only: continue
            if a < 400: continue                                   # 먼지·✦ 워터마크
            if y > by1 + 6: continue                               # 발밑보다 아래에 있는 덩어리 = 칸 아래 글자
            gap = max(bx0 - (x + w), x - bx1, by0 - (y + h), 0)
            if gap > 140: continue                                 # 본체에서 멀리 떨어진 것
        keep[lab == i] = 1
    keep = cv2.dilate(keep, np.ones((5, 5), np.uint8))
    alpha = np.where(keep > 0, al, 0).astype(np.uint8); alpha[alpha < 20] = 0
    # 팔·다리 사이에 갇힌 검은 배경 구멍: 굵은(가는 외곽선이 아닌) 새까만 덩어리를 투명하게
    mx = c.max(axis=2)
    dark = cv2.morphologyEx((mx < 22).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(dark, 8)
    hole = np.zeros_like(dark)
    for i in range(1, n2):
        if st2[i, cv2.CC_STAT_AREA] > 150: hole[lab2 == i] = 1
    hole = cv2.dilate(hole, np.ones((5, 5), np.uint8)) & (mx < 45).astype(np.uint8)
    alpha[hole > 0] = 0
    ys, xs = np.where(alpha > 40)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    if glow:   # 몸통(rembg 불투명)은 그대로, 가장자리·빛 가루는 밝기 = 투명도, 색 = 원래 색/투명도
        mxf = c.max(axis=2).astype(np.float32)
        ga = np.clip(mxf * 1.6, 0, 255)
        near = cv2.GaussianBlur(cv2.dilate((al > 30).astype(np.uint8) * 255, np.ones((61, 61), np.uint8)), (61, 61), 0).astype(np.float32) / 255
        body = (alpha >= 230) & (mxf > 70)
        a2 = np.where(body, 255, ga * near); a2[a2 < 20] = 0
        k2 = 255.0 / np.maximum(a2, 1)
        c = np.where((a2 < 255)[..., None], np.clip(c.astype(np.float32) * k2[..., None], 0, 255), c).astype(np.uint8)
        alpha = a2.astype(np.uint8)
    rgba = np.dstack([c, alpha])[y0:y1, x0:x1]
    # 발 위치: 아래 12% 줄에서 보이는 부분의 가운데
    hh = y1 - y0; low = alpha[y0 + int(hh * 0.88):y1, x0:x1] > 40
    lx = np.where(low.any(axis=0))[0]
    ax = (lx.min() + lx.max()) / 2 if len(lx) else (x1 - x0) / 2
    return rgba, ax, hh, (x0, y0, x1, y1)

def sources():
    out = []
    for f in sorted(glob.glob(os.path.join(HERE, 'mobs', 'src', '*.webp'))):
        m = re.match(r'(mob|boss)_(\w+?)_(idle|atk|sp)\.webp$', os.path.basename(f))
        if m: out.append((m.group(1), m.group(2), m.group(3), f))
    for f in sorted(glob.glob(os.path.join(HERE, 'npc', 'src', 'npc_*.webp'))):
        out.append(('npc', os.path.basename(f)[4:-5], 'idle', f))
    return out

only = set(sys.argv[1:])
meta = {}; mp = os.path.join(ROOT, 'src', 'mob_art.js')
if os.path.exists(mp) and only: meta = json.loads(re.search(r'const MOB_ART = (.*);', open(mp).read()).group(1))
groups = {}
for kind, name, pose, f in sources():
    if only and name not in only: continue
    groups.setdefault((kind, name), []).append((pose, f))
for (kind, name), poses in groups.items():
    poses.sort(key=lambda p: ['idle', 'atk', 'sp'].index(p[0]))
    cells = {}
    for pose, f in poses:
        src = Image.open(f).convert('RGB')
        if src.width != 2720: src = src.resize((2720, round(src.height * 2720 / src.width)), Image.LANCZOS)   # 2000×1125 등도 같은 배율로
        im = np.array(src)
        for (x0, x1), d in zip(split_cols(im), DIRS):
            r = cut_cell(np.ascontiguousarray(im[:, x0:x1]), (name, pose) in MAIN_ONLY, (name, pose, d) in THRESH, name in GLOW)
            if r: cells[(pose, d)] = r
    base = cells[('idle', 'front')][2]
    k = min(1.0, TH[kind] / base)
    key = ('npc_' if kind == 'npc' else '') + name
    for (pose, d), (rgba, ax, hh, box) in cells.items():
        spr = Image.fromarray(rgba, 'RGBA')
        spr = spr.resize((max(1, round(spr.width * k)), max(1, round(spr.height * k))), Image.LANCZOS)
        nm = f'{key}_{pose}_{d}'
        spr.save(os.path.join(OUT, nm + '.webp'), quality=88, method=6)
        meta[nm] = {'w': spr.width, 'h': spr.height, 'ax': round(ax * k, 1), 'ay': spr.height}
    meta[key + '_base'] = round(base * k, 1)   # 대기·전면 높이 (게임에서 크기 맞출 때 기준)
    # 확인용: 방향 4칸 × 동작
    rows = sorted({p for p, _ in cells}, key=['idle', 'atk', 'sp'].index)
    sheet = Image.new('RGBA', (4 * 300, len(rows) * 300), (40, 60, 40, 255))
    for ri, p in enumerate(rows):
        for ci, d in enumerate(DIRS):
            if (p, d) not in cells: continue
            s = Image.open(os.path.join(OUT, f'{key}_{p}_{d}.webp')); s.thumbnail((290, 290))
            sheet.alpha_composite(s, (ci * 300 + (300 - s.width) // 2, ri * 300 + 295 - s.height))
    sheet.convert('RGB').save(os.path.join(DBG, key + '.png'))
    print(key, len(cells), 'cells, k', round(k, 3), flush=True)
with open(mp, 'w') as fo:
    fo.write('// 자동 생성: art/cut_mobs.py — 몬스터·보스·NPC 방향별 스프라이트 {w,h,ax,ay}, <종류>_base = 대기 전면 높이\n')
    fo.write('const MOB_ART = ' + json.dumps(meta, sort_keys=True) + ';\n')
