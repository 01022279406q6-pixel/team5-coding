"""NPC 대화 초상화(art/npc/src/face_<id>.webp) → 배경·워터마크 제거 → media/faces/<id>.webp"""
import glob, os, sys
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'media', 'faces'); os.makedirs(OUT, exist_ok=True)
S = new_session('isnet-general-use')
LUMA = {'brokk_1', 'hrungnir_1', 'hrungnir_2', 'njord'}
for f in sorted(glob.glob(os.path.join(HERE, 'npc', 'src', 'face_*.webp'))):
    key = os.path.basename(f)[5:-5]
    if sys.argv[1:] and key not in sys.argv[1:]: continue   # 이름을 주면 그것만
    im = Image.open(f).convert('RGB'); c = np.array(im)
    # 오른쪽 아래 ✦ 워터마크: 그 구석의 하얗고 채도 낮은 점을 주변 색으로 메움
    H, W = c.shape[:2]; y0w, x0w = int(H * 0.88), int(W * 0.88)
    box = c[y0w:, x0w:].astype(int); wm = ((box.min(axis=2) > 150) & (box.max(axis=2) - box.min(axis=2) < 40)).astype(np.uint8)
    wm = cv2.dilate(wm, np.ones((9, 9), np.uint8)); m = np.zeros((H, W), np.uint8); m[y0w:, x0w:] = wm
    c = cv2.inpaint(c, m, 7, cv2.INPAINT_TELEA); im = Image.fromarray(c)
    al = np.array(remove(im, session=S))[..., 3]
    if key in LUMA:   # rembg 가 어두운 갑옷을 배경으로 잡는 그림: 밝기로 오린 실루엣(안쪽 구멍 채움)을 더함
        lm = (cv2.GaussianBlur(c.max(axis=2), (5, 5), 0) > 22).astype(np.uint8)
        cnts, _ = cv2.findContours(lm, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        big = max(cnts, key=cv2.contourArea); fill = np.zeros_like(lm); cv2.drawContours(fill, [big], -1, 255, -1)
        al = np.maximum(al, cv2.GaussianBlur(fill, (5, 5), 0))
    fg = (al > 100).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); keep = np.zeros_like(fg)
    for i in range(1, n):
        if i == big or st[i, cv2.CC_STAT_AREA] > st[big, cv2.CC_STAT_AREA] * 0.05: keep[lab == i] = 1
    keep = cv2.dilate(keep, np.ones((5, 5), np.uint8))
    alpha = np.where(keep > 0, al, 0).astype(np.uint8); alpha[alpha < 20] = 0
    ys, xs = np.where(alpha > 40); x0, x1, y0 = xs.min(), xs.max() + 1, ys.min()
    out = Image.fromarray(np.dstack([c, alpha])[y0:, x0:x1])
    out.thumbnail((420, 420), Image.LANCZOS); out.save(os.path.join(OUT, key + '.webp'), quality=88)
    print(key, out.size)
