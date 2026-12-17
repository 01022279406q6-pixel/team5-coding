"""스킬 아이콘 시트(art/icons/src/skills_<n>.webp, 2720×1360, 4×2칸, 둥근 사각 타일) → media/icons/sk_<스킬id>.webp (128×128)
타일은 검은 배경 위 밝은 둥근 사각형이라 밝기로 오려 냄(모서리 둥근 부분은 투명). 실행: python3 art/cut_skills.py"""
import os
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'media', 'icons'); os.makedirs(OUT, exist_ok=True)
SHEETS = {
    1: ['b_power', 'b_heal', 'dash', 'w_smash', 'w_whirl', 'w_charge', 'w_cry', None],
    2: ['m_fire', 'm_nova', 'm_chain', 'm_shield', 'a_stab', 'a_fan', 'a_blink', 'a_poison'],
    3: ['r_pierce', 'r_multi', 'r_rain', 'r_hawk', 'f_combo', 'f_wave', 'f_kick', 'f_qi'],
}
SIZE = 128
for n, keys in SHEETS.items():
    im = np.array(Image.open(os.path.join(HERE, 'icons', 'src', f'skills_{n}.webp')).convert('RGB').resize((2720, 1360), Image.LANCZOS))
    for i, key in enumerate(keys):
        if not key: continue
        r, c = divmod(i, 4)
        cell = np.ascontiguousarray(im[r * 680:(r + 1) * 680, c * 680:(c + 1) * 680])
        m = (cell.max(axis=2) > 28).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
        nn, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        x, y, w, h = st[big, :4]
        tile = (lab == big).astype(np.uint8)
        # 타일 속 검은 부분(그림자 등)은 채움: 외곽선 안을 모두 불투명
        cnts, _ = cv2.findContours(tile, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        full = np.zeros_like(tile); cv2.drawContours(full, cnts, -1, 1, -1)
        full = cv2.erode(full, np.ones((3, 3), np.uint8))
        a = cv2.GaussianBlur(full.astype(np.float32) * 255, (5, 5), 0)
        rgba = np.dstack([cell, a.astype(np.uint8)])[y:y + h, x:x + w]
        spr = Image.fromarray(rgba, 'RGBA').resize((SIZE, SIZE), Image.LANCZOS)
        spr.save(os.path.join(OUT, 'sk_' + key + '.webp'), quality=90, method=6)
    print('skills', n, 'ok')
