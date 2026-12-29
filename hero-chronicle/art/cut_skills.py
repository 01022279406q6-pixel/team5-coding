"""스킬 아이콘 시트(art/icons/src/skills_<n>.webp, 2720×1360, 4×2칸, 둥근 사각 타일) → media/icons/sk_<스킬id>.webp (128×128)
타일은 검은 배경 위 밝은 둥근 사각형이라 밝기로 오려 냄(모서리 둥근 부분은 투명). 실행: python3 art/cut_skills.py [all]  (all 이 없으면 패시브 시트만)"""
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
def rrect(tile):   # v1.11 타일 구석의 어두운 곳이 파먹히던 문제: 밝기 외곽선 대신 타일 상자의 둥근 사각형으로 자름
    ys, xs = np.where(tile); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); r = int((x1 - x0) * .13); f = np.zeros_like(tile); cv2.rectangle(f, (int(x0) + r, int(y0)), (int(x1) - r, int(y1)), 1, -1); cv2.rectangle(f, (int(x0), int(y0) + r), (int(x1), int(y1) - r), 1, -1)
    for cx in (x0 + r, x1 - r):
        for cy in (y0 + r, y1 - r): cv2.circle(f, (int(cx), int(cy)), r, 1, -1)
    return f
import sys
for n, keys in (SHEETS.items() if 'all' in sys.argv[1:] else []):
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
        full = rrect(tile)
        full = cv2.erode(full, np.ones((3, 3), np.uint8))
        a = cv2.GaussianBlur(full.astype(np.float32) * 255, (5, 5), 0)
        rgba = np.dstack([cell, a.astype(np.uint8)])[y:y + h, x:x + w]
        spr = Image.fromarray(rgba, 'RGBA').resize((SIZE, SIZE), Image.LANCZOS)
        spr.save(os.path.join(OUT, 'sk_' + key + '.webp'), quality=90, method=6)
    print('skills', n, 'ok')

# v0.32: 패시브 스킬 아이콘 시트(art/icons/src/icons_passive.webp, 윗줄 6 · 아랫줄 5) → media/icons/sk_<패시브id>.webp
PASSIVE = ['calm', 'w_p_iron', 'w_p_fury', 'm_p_flow', 'm_p_focus', 'a_p_vital', 'a_p_shadow', 'r_p_eagle', 'r_p_range', 'f_p_body', 'f_p_flow']
im = np.array(Image.open(os.path.join(HERE, 'icons', 'src', 'icons_passive.webp')).convert('RGB'))
H, W = im.shape[:2]; im[int(H * .86):, int(W * .93):] = 0   # ✦ 워터마크
m = cv2.morphologyEx((im.max(axis=2) > 40).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
nn, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
tiles = sorted(range(1, nn), key=lambda i: -st[i, cv2.CC_STAT_AREA])[:11]
tiles = sorted(tiles, key=lambda i: (cen[i][1] > H / 2, cen[i][0]))
for key, i in zip(PASSIVE, tiles):
    x, y, w, h = st[i, :4]; tile = (lab == i).astype(np.uint8)
    cnts, _ = cv2.findContours(tile, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    full = rrect(tile); full = cv2.erode(full, np.ones((3, 3), np.uint8))
    a = cv2.GaussianBlur(full.astype(np.float32) * 255, (5, 5), 0)
    rgba = np.dstack([im, a.astype(np.uint8)])[y:y + h, x:x + w]
    Image.fromarray(rgba, 'RGBA').resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, 'sk_' + key + '.webp'), quality=90, method=6)
print('passive', len(tiles), 'ok')

# v0.33: 2차 스킬 시트(3×2) · 2차 패시브(5×2) · 공용 패시브(4×2) — 둥근 사각 타일을 밝기로 찾아 윗줄 → 아랫줄, 왼쪽 → 오른쪽 순서로
TILES = {
    'skills2_warrior':  ['gs_cleave', 'gs_quake', 'gs_guard', 'bk_rend', 'bk_leap', 'bk_rage'],
    'skills2_mage':     ['el_meteor', 'el_blizzard', 'el_storm', 'su_wolf', 'su_golem', 'su_wisp'],
    'skills2_assassin': ['th_flurry', 'th_smoke', 'th_luck', 'as_mark', 'as_shadow', 'as_veil'],
    'skills2_archer':   ['rg_volley', 'rg_storm', 'rg_trap', 'gn_snipe', 'gn_shotgun', 'gn_grenade'],
    'skills2_fighter':  ['br_rush', 'br_barrage', 'br_spirit', 'mk_palm', 'mk_bell', 'mk_zen'],
    'icons_passive2':   ['gs_p_giant', 'bk_p_blood', 'el_p_amp', 'su_p_bond', 'th_p_greed', 'as_p_exec', 'rg_p_wind', 'gn_p_powder', 'br_p_iron', 'mk_p_inner'],
    # v0.38: 개편으로 새로 생긴 2차 스킬 · 패시브 (아트요청서 4X #251~#254)
    'skills2x_warrior1': ['sb_thrust', 'sb_wave', 'sb_awaken', 'kn_guard', 'kn_counter', 'kn_aura_war'],
    'skills2x_warrior2': ['kn_aura_iron', 'kn_aura_life', 'kn_p_vow', 'sb_p_hunger', 'hg_p_plate', 'nj_p_shadow'],
    'skills2x_mage':     ['el_flame', 'el_icelance', 'el_bolt', 'su_salamander', 'su_pact', 'su_tele'],
    'skills2x_ranged':   ['hg_gatling', 'hg_rocket', 'hg_flame', 'nj_shuriken', 'nj_clone', 'nj_fire'],
    'icons_passive3':   ['c_vigor', 'c_wisdom', 'c_regen', 'c_hunter', 'c_swift', 'c_slayer', 'c_learn', 'c_keen'],
    # v0.43 · v0.44: v0.42 새 패시브 시트 (아트요청서 5-B #421~#433)
    'skills_p1':  ['c_might', 'c_arcana', 'c_guard', 'c_focus', 'c_haste', 'c_vamp', 'c_mind', 'c_herb'],
    'skills_p2':  ['c_tough', 'c_fortune', 'w_p_might', 'w_p_wall', 'w_p_rage', 'w_p_heavy', 'w_p_veteran', 'm_p_arcane'],
    'skills_p3':  ['m_p_mind', 'm_p_thrift', 'm_p_ward', 'm_p_crit', 'a_p_blade', 'a_p_ambush', 'a_p_swift', 'a_p_finish'],
    'skills_p4':  ['a_p_dodge', 'r_p_draw', 'r_p_quick', 'r_p_hunt', 'r_p_keen', 'r_p_light', 'f_p_iron', 'f_p_breath'],
    'skills_p5':  ['f_p_close', 'f_p_guard', 'f_p_spirit', 'gs_p_cleave', 'gs_p_weight', 'gs_p_steady', 'gs_p_break', 'gs_p_titan'],
    'skills_p6':  ['sb_p_rune', 'sb_p_edge', 'sb_p_drain', 'sb_p_flow', 'sb_p_dark', 'kn_p_shield', 'kn_p_honor', 'kn_p_bulwark'],
    'skills_p7':  ['kn_p_rally', 'kn_p_lance', 'el_p_fire', 'el_p_ice', 'el_p_storm', 'el_p_surge', 'el_p_core', 'su_p_pact'],
    'skills_p8':  ['su_p_soul', 'su_p_guard', 'su_p_call', 'su_p_harmony', 'th_p_quick', 'th_p_lucky', 'th_p_pick', 'th_p_slip'],
    'skills_p9':  ['th_p_dirty', 'as_p_dark', 'as_p_poison', 'as_p_veil', 'as_p_bleed', 'as_p_hunt', 'rg_p_far', 'rg_p_nature'],
    'skills_p10': ['rg_p_volley', 'rg_p_track', 'rg_p_eagle', 'gn_p_aim', 'gn_p_reload', 'gn_p_bullet', 'gn_p_roll', 'gn_p_far'],
    'skills_p11': ['hg_p_barrel', 'hg_p_armor', 'hg_p_ammo', 'hg_p_siege', 'hg_p_bulk', 'br_p_combo', 'br_p_knuckle', 'br_p_spirit'],
    'skills_p13': ['nj_p_mist', 'nj_p_step', 'nj_p_fire', 'nj_p_kill'],
    'skills_kn2': ['kn_smite', 'kn_bash'],   # v0.46 나이트 새 공격 스킬
    'skills_p12': ['br_p_chin', 'br_p_heal', 'mk_p_calm', 'mk_p_palm', 'mk_p_body', 'mk_p_qi', 'mk_p_light', 'nj_p_blade'],
}
def rrect(w, h, r):   # 둥근 사각형 투명도(가장자리 부드럽게)
    m = np.zeros((h * 4, w * 4), np.uint8); R = r * 4
    cv2.rectangle(m, (R, 0), (w * 4 - R, h * 4), 255, -1); cv2.rectangle(m, (0, R), (w * 4, h * 4 - R), 255, -1)
    for cx, cy in ((R, R), (w * 4 - R, R), (R, h * 4 - R), (w * 4 - R, h * 4 - R)): cv2.circle(m, (cx, cy), R, 255, -1)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)
for sheet, keys in TILES.items():
    im = np.array(Image.open(os.path.join(HERE, 'icons', 'src', sheet + '.webp')).convert('RGB'))
    H, W = im.shape[:2]   # ✦ 워터마크는 작은 덩어리라 넓이 순으로 걸러짐
    if sheet.startswith('skills_p'):   # v0.44: ✦ 워터마크는 늘 같은 자리(오른쪽 아래 타일 위) — 모서리를 지우지 않고 주변 색으로 메움
        wm = np.zeros((H, W), np.uint8); cv2.circle(wm, (int(W * 1288 / 1408), int(H * 584 / 704)), int(W * 18 / 1408), 1, -1)
        im = cv2.inpaint(np.ascontiguousarray(im), wm, 9, cv2.INPAINT_TELEA)
    m = cv2.morphologyEx((im.max(axis=2) > 8).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    nn, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
    tiles = sorted(range(1, nn), key=lambda i: -st[i, cv2.CC_STAT_AREA])[:len(keys)]
    tiles = sorted(tiles, key=lambda i: (cen[i][1] > H / 2, cen[i][0])); sizes = []
    for key, i in zip(keys, tiles):
        x, y, w, h = st[i, :4]; tile = (lab == i).astype(np.uint8)
        if abs(w - h) > min(w, h) * 0.03:   # 타일 밖으로 삐져나온 칼끝 같은 가는 부분은 빼고 상자를 잡음
            cs = np.where(tile.sum(axis=0) > min(w, h) * 0.6)[0]; rs = np.where(tile.sum(axis=1) > min(w, h) * 0.6)[0]
            x, w, y, h = cs.min(), cs.max() + 1 - cs.min(), rs.min(), rs.max() + 1 - rs.min()
        x, y, w, h = x + 3, y + 3, w - 6, h - 6
        a = rrect(w, h, int(min(w, h) * 0.085))
        rgba = np.dstack([im[y:y + h, x:x + w], a])
        Image.fromarray(rgba, 'RGBA').resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, 'sk_' + key + '.webp'), quality=90, method=6)
        sizes.append((int(w), int(h)))
    print(sheet, len(tiles), sizes)
