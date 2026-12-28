"""v0.98 OD1 아이콘 시트(4×2, 검은 배경 위 그림) → media/icons/od_*.webp (128×128 어두운 타일) + ICON_ART. 실행: python3 art/cut_od_icons.py"""
import json, os, re
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
KEYS = ['od_majesty', 'od_majesty2', 'od_bleed', 'od_blind', 'od_bent', 'od_silver', 'od_lance', 'od_eye']
im = np.array(Image.open(os.path.join(HERE, 'icons', 'src', 'icons_od.webp')).convert('RGB')); ch, cw = im.shape[0] // 2, im.shape[1] // 4
M = np.zeros((512, 512), np.uint8); cv2.rectangle(M, (44, 0), (468, 512), 255, -1); cv2.rectangle(M, (0, 44), (512, 468), 255, -1)
for x in (44, 468):
    for y in (44, 468): cv2.circle(M, (x, y), 44, 255, -1)
M = cv2.resize(M, (128, 128), interpolation=cv2.INTER_AREA)
for i, k in enumerate(KEYS):
    r, c = divmod(i, 4); cell = im[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]; m = (cell.max(axis=2) > 46).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    ys, xs = np.where(m); x0, x1, y0, y1 = *np.percentile(xs, [.3, 99.7]), *np.percentile(ys, [.3, 99.7]); s = int(max(x1 - x0, y1 - y0) * 1.07); cx, cy = int((x0 + x1) / 2), int((y0 + y1) / 2)
    P = np.zeros((ch * 3, cw * 3, 3), np.uint8); P[ch:2 * ch, cw:2 * cw] = cell; t = P[ch + cy - s // 2:ch + cy - s // 2 + s, cw + cx - s // 2:cw + cx - s // 2 + s]
    t = cv2.resize(t, (128, 128), interpolation=cv2.INTER_AREA).astype(int); bg = np.array([26, 20, 34]); t = np.maximum(t, bg).astype(np.uint8)
    Image.fromarray(np.dstack([t, M]), 'RGBA').save(os.path.join(ROOT, 'media', 'icons', k + '.webp'), quality=92, method=6)
p = os.path.join(ROOT, 'src', 'data.js'); s = open(p, encoding='utf-8').read(); m = re.search(r'const ICON_ART = new Set\((\[.*?\])\);', s)
L = json.loads(m[1]); L += [k for k in KEYS if k not in L]; open(p, 'w', encoding='utf-8').write(s[:m.start(1)] + json.dumps(L, ensure_ascii=False) + s[m.end(1):])
