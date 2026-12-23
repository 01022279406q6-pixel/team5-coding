"""v0.59 진 종막 아스가르드 기믹 소품 시트 (art/props/src/prop_as_<1|2>.webp, 1408×704, 4×2칸) → media/props/<키>.webp
cut_props_inf.py 와 같은 방식: rembg(isnet) 실루엣 + 빛나는 소품(GLOW)은 밝기도 투명도로 섞어 검은 배경 위 빛을 살림.
확인용: art/props/_debug/prop_as_<n>.png (회색 바탕 위에 올린 모습)
실행: python3 art/cut_props_as.py [1|2]"""
import os, sys
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'media', 'props'); DBG = os.path.join(HERE, 'props', '_debug')
os.makedirs(OUT, exist_ok=True); os.makedirs(DBG, exist_ok=True)
S = new_session('isnet-general-use')
SHEETS = {
    1: ['ag_branch', 'ag_branch_crack', 'ag_rune_on', 'ag_rune_off', 'ag_wheat_patch', 'ag_feather_drop', 'ag_marker', 'ag_well'],
    2: ['ag_runestone_p', 'ag_denial', 'ag_norn3', 'ag_skuld', 'ag_gungnir', 'ag_draupnir', 'ag_slab', 'ag_mjolnir'],
}
GLOW = {'ag_rune_on', 'ag_wheat_patch', 'ag_feather_drop', 'ag_marker', 'ag_well', 'ag_runestone_p', 'ag_denial', 'ag_norn3', 'ag_skuld', 'ag_gungnir', 'ag_mjolnir'}
CW = 680
for n, keys in SHEETS.items():
    if sys.argv[1:] and str(n) not in sys.argv[1:]: continue
    im = np.array(Image.open(os.path.join(HERE, 'props', 'src', f'prop_as_{n}.webp')).convert('RGB').resize((2720, 1360), Image.LANCZOS))
    im[int(1360 * 0.9):, int(2720 * 0.94):] = 0   # 오른쪽 아래 ✦ 워터마크
    dbg = Image.new('RGBA', (4 * 340, 2 * 340), (96, 100, 110, 255))
    for i, key in enumerate(keys):
        r, c = divmod(i, 4)
        cell = np.ascontiguousarray(im[r * CW:(r + 1) * CW, c * CW:(c + 1) * CW]); mx = cell.max(axis=2).astype(np.float32)
        al = np.array(remove(Image.fromarray(cell), session=S))[..., 3].astype(np.float32)
        if key in GLOW:   # 몸 가까이의 빛만 (멀리 떠 있는 티끌은 약하게)
            near = cv2.GaussianBlur(cv2.dilate((al > 30).astype(np.uint8) * 255, np.ones((61, 61), np.uint8)), (61, 61), 0).astype(np.float32) / 255
            a = np.maximum(al, np.clip((mx - 12) * 2.4, 0, 255) * np.maximum(near, 0.3))
        else:
            a = al.copy()
            dark = cv2.morphologyEx((mx < 20).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))   # 반지 안쪽 등 갇힌 검은 배경
            n2, lab2, st2, _ = cv2.connectedComponentsWithStats(dark, 8)
            for j in range(1, n2):
                if st2[j, cv2.CC_STAT_AREA] > 300: a[(lab2 == j) & (mx < 35)] = 0
        a[mx < 6] = 0; a[(mx < 34) & (al < 170)] = 0; a[a < 16] = 0   # 검은 배경 번짐(보리 이삭 사이 · 실 사이 검은 덩어리)
        if key == 'ag_wheat_patch': a[mx < 50] = 0; a[(mx < 75) & (cv2.erode((al > 128).astype(np.uint8), np.ones((15, 15), np.uint8)) == 0)] = 0   # 이삭 끝의 검은 그을음 테두리
        fg = (a > 60).astype(np.uint8)   # 큰 덩어리와 그 둘레만 (검은 티끌 · 멀리 떨어진 점 제거)
        nn, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
        if nn > 1:
            big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); keep = np.zeros_like(fg)
            for j in range(1, nn):
                if j == big or st[j, cv2.CC_STAT_AREA] > max(150, st[big, cv2.CC_STAT_AREA] * 0.02): keep[lab == j] = 1
            a = np.where(cv2.dilate(keep, np.ones((21, 21), np.uint8)) > 0, a, 0)
        rgb = cell.astype(np.float32)
        if key in GLOW:   # 검은 배경과 섞인 빛 색을 되살림
            k = 255.0 / np.maximum(a, 1)
            rgb = np.where((a < 250)[..., None], np.clip(rgb * np.minimum(k, 4)[..., None], 0, 255), rgb)
        out = np.dstack([rgb.astype(np.uint8), a.astype(np.uint8)])
        ys, xs = np.where(a > 20); out = out[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5]
        spr = Image.fromarray(out, 'RGBA'); spr.thumbnail((340, 340), Image.LANCZOS)   # 기존 소품(hard_* · inf_*)과 비슷한 크기
        spr.save(os.path.join(OUT, key + '.webp'), quality=88, method=6)
        th = spr.copy(); th.thumbnail((330, 330)); dbg.alpha_composite(th, (c * 340 + (340 - th.width) // 2, r * 340 + (340 - th.height) // 2))
        print(key, spr.width, spr.height, flush=True)
    dbg.convert('RGB').save(os.path.join(DBG, f'prop_as_{n}.png'))
