"""아이콘 시트(art/icons/src/icons_<n>.webp, 2720×1360, 4×2칸) → media/icons/<키>.webp (128×128)
배경 제거는 rembg(isnet). 빛 가루처럼 반짝이는 아이콘(GLOW)은 밝기도 투명도로 섞어 반짝임을 살림.
실행: python3 art/cut_icons.py"""
import os
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session
S = new_session('isnet-general-use')
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'media', 'icons'); os.makedirs(OUT, exist_ok=True)
DBG = os.path.join(HERE, 'icons', '_debug'); os.makedirs(DBG, exist_ok=True)
SHEETS = {
    27: ['bf_mid', 'bf_alf', 'bf_sva', 'bf_jot', 'bf_van', 'bf_mus', 'bf_nif', 'bf_hel'],   # v0.76 #922 막 특산품
    28: ['alpow', 'nm_loompiece'],   # v0.76 #923 연금 가루 · 실 베틀 조각 (2칸)
    1: ['hp_s', 'hp_m', 'mp_s', 'mp_m', 'ap_e', 'sp_e', 'recall', 'jobscroll'],
    2: ['jelly', 'pjelly', 'fang', 'spore', 'earring', 'gear', 'wing', 'moss'],
    3: ['pebble', 'flag', 'ribbon', 'crown', 'petal', 'wingdust', 'horn', 'thorn'],
    4: ['shadowdust', 'song', 'rune', 'stone', 'dust', 'gold', 'elixir', 'shard'],
    5: ['w_sword', 'w_staff', 'w_dagger', 'w_bow', 'w_knuckle', 's_helm', 's_top', 's_bottom'],
    6: ['s_shoulder', 's_glove', 's_neck', 's_ring', 's_earring', 's_bracelet', 's_emblem', 'pendant'],
    7: ['charcoal', 'emberwing', 'bronzegear', 'shell', 'lavascale', 'cursedcoin', 'helmshard', 'redrune'],   # 2막 전리품
    8: ['s_shoes', 'pbook'],                                                                                    # v0.31 신발 · 패시브 스킬북 (2칸)
    9: ['snowjelly', 'wolffang', 'wispcrystal', 'goathorn', 'trollhide', 'giantbone', 'wyvernscale', 'frostrune'],              # v0.35 3막 전리품
    10: ['barleyear', 'boarbristle', 'honeydrop', 'vanirscroll', 'selkiehide', 'ravenfeather', 'spearshard', 'greenrune'],   # v0.40 4막 전리품
    11: ['magmacore', 'flamefang', 'obsidianshard', 'spiritember', 'firefeather', 'muspelhelm', 'serpentscale', 'orangerune'],   # v0.41 5막 전리품
    13: ['apsp_reset', 'opt_rand', 'opt_pick', 'enh5'],   # v0.48 캐시상점 상품 (윗줄 4칸)
    12: ['frostcore', 'frostscale', 'iciclecrystal', 'bonearrow', 'icehorn', 'rustyhelm', 'crowfeather', 'mistrune'],   # v0.44 6막 전리품
    14: ['hlhelm', 'hlchain', 'soulorb', 'deadnail', 'bladescale', 'helplate', 'halffeather', 'rune7'],   # v0.49 종막 전리품
    20: ['th_edge', 'th_keen', 'th_haste', 'th_glass', 'th_ward', 'th_vigor', 'th_blink', 'th_brew'],   # v0.57 I2 #644 운명의 실
    21: ['th_leech', 'th_dew', 'th_rift', 'th_coin', 'th_swift', 'hp_x', 'mp_x', 'h_namemark'],   # v0.57 I2 #645
    19: ['infrag', 'infthread', 'infauto', 'infspool'],   # v0.57 무한 모드 (윗줄 4칸, 1408×704)
    22: ['my_weapon', 'my_helm', 'my_shoulder', 'my_top', 'my_bottom', 'my_glove', 'my_shoes', 'my_neck'],   # v0.58.1 icon-M1 #646 신화
    23: ['my_ring', 'my_earring', 'my_bracelet', 'my_emblem', 'as_midgard', 'as_alfheim', 'as_svartalf', 'as_jotunheim'],   # #647 신화 4 · 고대 세트 문장 4
    25: ['ag_feather', 'ag_shield', 'ag_bifrost', 'ag_gjallar', 'ag_runestone', 'ag_wheat', 'ag_thread', 'ag_rune8'],   # v0.59 #705 아스가르드 전리품
    24: ['as_vanaheim', 'as_muspel', 'as_niflheim', 'as_helheim'],   # #648 고대 세트 문장 4 (한 줄 4칸, 2048×512)
    'rune': ['rune_frost', 'rune_burn', 'rune_shock', 'rune_fixed', 'rune_forge'],                              # v0.32 룬 부여 (5칸, 2000×800)
}
GRID = {28: (2, 1), 8: (2, 1), 'rune': (5, 1), 24: (4, 1)}
SRC = {28: (2720, 1360), 'rune': (2720, 1088), 24: (2720, 680)}   # 원본 비율대로 키울 크기. 없으면 2720×1360   # (가로 칸, 세로 칸). 없으면 4×2
GLOW = {'bf_alf', 'bf_mus', 'bf_nif', 'bf_hel', 'alpow', 'nm_loompiece', 'ag_feather', 'ag_bifrost', 'ag_runestone', 'ag_thread', 'ag_rune8', 'my_ring', 'my_earring', 'th_edge', 'th_haste', 'th_blink', 'th_leech', 'th_dew', 'th_rift', 'infrag', 'infthread', 'soulorb', 'halffeather', 'rune7', 'apsp_reset', 'opt_rand', 'opt_pick', 'enh5', 'magmacore', 'flamefang', 'spiritember', 'firefeather', 'orangerune', 'mistrune', 'iciclecrystal', 'honeydrop', 'greenrune', 'wispcrystal', 'frostrune', 'wyvernscale', 'rune_frost', 'rune_burn', 'rune_shock', 'rune_fixed', 'rune_forge', 'redrune', 'cursedcoin', 'wingdust', 'dust', 'shadowdust', 'spore', 'song', 'ap_e', 'sp_e', 'crown', 'rune', 'stone'}
HAZE = {'bf_alf', 'bf_hel', 'alpow', 'bf_mus'}
LUMA = {'wingdust'}
SIZE = 128
WM = {22: (1293, 585, 20), 24: (1935, 395, 28)}   # 칸 안쪽에 찍힌 ✦ 워터마크 (원본 좌표 x, y, 반지름) → 지우고 메움
import sys
for n, keys in SHEETS.items():
    if sys.argv[1:] and str(n) not in sys.argv[1:]: continue   # 번호를 주면 그 시트만
    SW, SH = SRC.get(n, (2720, 1360)); gx, gy = GRID.get(n, (4, 2)); cw = SW // gx; ch = SH // gy
    src = Image.open(os.path.join(HERE, 'icons', 'src', f'icons_{n}.webp')).convert('RGB')
    if n in WM:
        x, y, r = WM[n]; arr = np.array(src); mk = np.zeros(arr.shape[:2], np.uint8); cv2.circle(mk, (x, y), r, 255, -1)
        src = Image.fromarray(cv2.inpaint(arr, mk, 7, cv2.INPAINT_TELEA))
    src = src.resize((SW, SH), Image.LANCZOS)
    im = np.array(src)
    # 오른쪽 아래 ✦ 워터마크 지우기
    im[int(SH * 0.9):, int(SW * 0.94):] = 0
    dbg = Image.new('RGBA', (8 * 140, 150), (60, 60, 70, 255))
    for i, key in enumerate(keys):
        r, c = divmod(i, gx)
        cell = np.ascontiguousarray(im[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw])
        al = np.array(remove(Image.fromarray(cell), session=S))[..., 3].astype(np.float32)
        mx = cell.max(axis=2).astype(np.float32)
        if key in GLOW:   # 밝기 = 투명도(검은 배경 위 빛), 색은 투명도로 나눠 되살림
            near = cv2.GaussianBlur(cv2.dilate((al > 30).astype(np.uint8) * 255, np.ones((81, 81), np.uint8)), (81, 81), 0).astype(np.float32) / 255
            la = np.clip((mx - 12) * 2.2, 0, 255) * np.maximum(near, 0.35)
            a = np.maximum(al, la)
        else:
            a = al.copy()
            # 반지·팔찌 안쪽처럼 갇힌 새까만 배경을 투명하게
            dark = cv2.morphologyEx((mx < 20).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
            n2, lab2, st2, _ = cv2.connectedComponentsWithStats(dark, 8)
            for j in range(1, n2):
                if st2[j, cv2.CC_STAT_AREA] > 300: a[(cv2.dilate((lab2 == j).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0) & (mx < 35)] = 0
        if key in LUMA:   # rembg 가 가루를 덩어리로 잡는 것: 밝기만으로
            a = np.clip((mx - 10) * 2.0, 0, 255)
        if key in HAZE:   # rembg 가 물건 둘레의 어두운 빛무리까지 잡는 것: 바깥과 이어진 어두운 곳은 밝기만큼만 (v0.76)
            low = (cv2.GaussianBlur(mx, (5, 5), 0) < (95 if key in ('bf_alf', 'bf_mus') else 40)).astype(np.uint8); nh, lh, _, _ = cv2.connectedComponentsWithStats(low, 8)
            edge = np.unique(np.concatenate([lh[0], lh[-1], lh[:, 0], lh[:, -1]])); out_ = np.isin(lh, edge[edge > 0])
            a = np.where(out_, np.minimum(a, np.clip((mx - 14) * 1.6, 0, 255)), a)
        a[a < 18] = 0
        fg = (a > 60).astype(np.uint8)
        nn, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
        if nn > 1:
            big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); keep = np.zeros_like(fg)
            for j in range(1, nn):
                if j == big or st[j, cv2.CC_STAT_AREA] > max(120, st[big, cv2.CC_STAT_AREA] * 0.02): keep[lab == j] = 1
            keep = cv2.dilate(keep, np.ones((25, 25), np.uint8))
            a = np.where(keep > 0, a, 0)
        col = cell.astype(np.float32)
        if key in GLOW:
            k = 255.0 / np.maximum(a, 1)
            col = np.where((a < 250)[..., None], np.clip(col * np.minimum(k, 4)[..., None], 0, 255), col)
        ys, xs = np.where(a > 30)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        rgba = np.dstack([col.astype(np.uint8), a.astype(np.uint8)])[y0:y1, x0:x1]
        spr = Image.fromarray(rgba, 'RGBA'); spr.thumbnail((SIZE - 8, SIZE - 8), Image.LANCZOS)
        out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0)); out.alpha_composite(spr, ((SIZE - spr.width) // 2, (SIZE - spr.height) // 2))
        out.save(os.path.join(OUT, key + '.webp'), quality=90, method=6)
        dbg.alpha_composite(out, (i * 140 + 6, 11))
    dbg.convert('RGB').save(os.path.join(DBG, f'icons_{n}.png'))
    print('icons', n, 'ok', flush=True)
