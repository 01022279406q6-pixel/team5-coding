"""1차 직업 외형 시트(art/jobs/src/job_<직업>_<m|f>_<idle|atk>.webp, 4칸) → media/hero/<직업>_<m|f>_<동작>_<방향>.webp
자르기는 art/cut_mobs.py 의 split_cols·cut_cell 을 그대로 씀. 크기는 초보자(용사) 대기 전면 높이에 맞춤.
달리기 시트(job_<직업>_<성별>_run.webp 또는 run1·run2)는 그림마다 인물 크기가 달라서, 전면 높이를 대기 전면의 97%로 맞춤.
결과는 src/hero_art.js 의 HERO_ART 에 더해짐. 실행: python3 art/cut_jobs.py [직업 …]"""
import glob, json, os, re, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
_src = open(os.path.join(HERE, 'cut_mobs.py'), encoding='utf-8').read()
exec(_src[:_src.index('def sources():')])          # split_cols, cut_cell, SESSION …
OUT = os.path.join(ROOT, 'media', 'hero')
HP = os.path.join(ROOT, 'src', 'hero_art.js')
head, body = open(HP, encoding='utf-8').read().split('const HERO_ART = ', 1)
meta = json.loads(body.strip().rstrip(';'))
groups = {}
for f in sorted(glob.glob(os.path.join(HERE, 'jobs', 'src', 'job_*.webp'))):
    m = re.match(r'job_(\w+?)_([mf])_(idle|atk|run1|run2|run)\.webp$', os.path.basename(f))
    if m and (not sys.argv[1:] or m.group(1) in sys.argv[1:]): groups.setdefault((m.group(1), m.group(2)), {})['run1' if m.group(3) == 'run' else m.group(3)] = f
for (cls, g), poses in sorted(groups.items()):
    cells = {}
    for pose in ('idle', 'atk', 'run1', 'run2'):
        if pose not in poses: continue
        src = Image.open(poses[pose]).convert('RGB')
        if src.width != 2720: src = src.resize((2720, round(src.height * 2720 / src.width)), Image.LANCZOS)
        im = np.array(src)
        # 오른쪽 아래 ✦ 워터마크(희고 채도 낮은 점)를 검게 — 달리기 시트처럼 발 옆에 붙는 경우가 있음
        H, W = im.shape[:2]; bx = im[int(H * 0.8):, int(W * 0.85):].astype(int)
        wm = (bx.min(axis=2) > 55) & (bx.max(axis=2) - bx.min(axis=2) < 28)
        wm = cv2.dilate(wm.astype(np.uint8), np.ones((31, 31), np.uint8)) > 0
        im[int(H * 0.8):, int(W * 0.85):][wm] = 0
        for (x0, x1), d in zip(split_cols(im), DIRS):
            r = cut_cell(np.ascontiguousarray(im[:, x0:x1]), thresh=pose.startswith('run'))   # 달리기 시트는 해상도가 낮아 rembg 가 어두운 바지를 놓침 → 밝기로 오림
            if r: cells[(pose, d)] = r
    base = cells[('idle', 'front')][2]
    k = meta[f'{g}_idle_front']['h'] / base
    for (pose, d), (rgba, ax, hh, box) in cells.items():
        kk = k * (base * 0.97 / cells[(pose, 'front')][2]) if pose.startswith('run') and (pose, 'front') in cells else k
        spr = Image.fromarray(rgba, 'RGBA')
        spr = spr.resize((max(1, round(spr.width * kk)), max(1, round(spr.height * kk))), Image.LANCZOS)
        nm = f'{cls}_{g}_{pose}_{d}'
        spr.save(os.path.join(OUT, nm + '.webp'), quality=90, method=6)
        meta[nm] = {'w': spr.width, 'h': spr.height, 'ax': round(ax * kk, 1), 'ay': round(spr.height * 0.985, 1)}
    print(cls, g, len(cells), 'cells, k', round(k, 3), flush=True)
with open(HP, 'w', encoding='utf-8') as fo:
    fo.write('// 자동 생성: art/cut_hero.py + art/cut_hero_move.py + art/cut_jobs.py\nconst HERO_ART = ' + json.dumps(meta) + ';\n')
