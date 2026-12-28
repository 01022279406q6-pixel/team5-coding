"""v0.86~ 아트 요청서 J3 아이콘 시트(4×2칸, 검은 배경 위 둥근 사각 타일) → media/icons/<키>.webp (128×128) + src/data.js 의 ICON_ART
원본: art/icons/src/icons_j3_<직업>.webp. 실행: python3 art/cut_j3_icons.py [직업 …]"""
import json, os, re, sys
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); OUT = os.path.join(ROOT, 'media', 'icons'); SIZE = 128
SHEETS = {
    'berserk':   ['sk_bz_flurry', 'sk_bz_leap', 'sk_bz_rage', 'sk_bz_price', 'sk_bz_massacre', 'id_berserk', 'sk_bz_p_thirst'],
    'destroyer': ['sk_ds_hammer', 'sk_ds_fissure', 'sk_ds_whirl', 'sk_ds_weight', 'sk_ds_mjolnir', 'id_destroyer', 'sk_ds_p_ground'],
    'demonkn':   ['sk_dk_wave', 'sk_dk_heart', 'sk_dk_pact', 'sk_dk_burst', 'sk_dk_shadow', 'id_demonkn', 'sk_dk_p_hunger'],
    'vanguard':  ['sk_vg_combo', 'sk_vg_charge', 'sk_vg_throw', 'sk_vg_one', 'sk_vg_rain', 'id_vanguard', 'sk_vg_p_long'],
    'lancer':    ['sk_lc_master', 'sk_lc_riposte', 'sk_lc_shield', 'sk_lc_push', 'sk_lc_aegis', 'id_lancer', 'sk_lc_p_repay'],
    'lc_charge': ['sk_lc_charge'],   # 따로 받은 한 장 (J3-1b #1003)
    'paladin':   ['sk_pl_strike', 'sk_pl_judge', 'sk_pl_immortal', 'sk_pl_conse', 'sk_pl_miracle', 'id_paladin', 'sk_pl_p_faith'],
    'sorceress':   ['sk_sc_rain', 'sk_sc_army', 'sk_sc_iceage', 'sk_sc_net', 'sk_sc_end', 'id_sorceress', 'sk_sc_p_sky'],   # J3-2
    'battlemage':  ['sk_bm_flurry', 'sk_bm_flash', 'sk_bm_saw', 'sk_bm_armor', 'sk_bm_sing', 'id_battlemage', 'sk_bm_p_near'],
    'necromancer': ['sk_nc_arrow', 'sk_nc_raise', 'sk_nc_corpse', 'sk_nc_wall', 'sk_nc_gate', 'id_necromancer', 'sk_nc_p_friend'],
    'converge':    ['sk_cv_fist', 'sk_cv_rush', 'sk_cv_heart', 'sk_cv_trio', 'sk_cv_one', 'id_converge', 'sk_cv_p_bond'],
    'sharpeye':     ['sk_se_wind', 'sk_se_gale', 'sk_se_path', 'sk_se_hawk', 'sk_se_far', 'id_sharpeye', 'sk_se_p_run'],   # J3-3
    'deadeye':      ['sk_de_rapid', 'sk_de_vital', 'sk_de_back', 'sk_de_breath', 'sk_de_last', 'id_deadeye', 'sk_de_p_eye'],
    'weaponmaster': ['sk_wm_rifle', 'sk_wm_pistol', 'sk_wm_shotgun', 'sk_wm_melee', 'sk_wm_open', 'id_weaponmaster', 'sk_wm_p_master'],
    'spitfire':     ['sk_sf_shot', 'sk_sf_twin', 'sk_sf_burst', 'sk_sf_scope', 'sk_sf_dragon', 'id_spitfire', 'sk_sf_p_study'],
    'mechanic':     ['sk_mc_gat', 'sk_mc_span', 'sk_mc_rocket', 'sk_mc_wall', 'sk_mc_titan', 'id_mechanic', 'sk_mc_p_fix'],
    'launcher':     ['sk_ln_gren', 'sk_ln_barrage', 'sk_ln_burn', 'sk_ln_stand', 'sk_ln_end', 'id_launcher', 'sk_ln_p_sink'],
    'asura':        ['sk_sr_claw', 'sk_sr_pounce', 'sk_sr_roar', 'sk_sr_scent', 'sk_sr_asura', 'id_asura', 'sk_sr_p_hunger'],   # J3-4
    'dualfist':     ['sk_df_fire', 'sk_df_volt', 'sk_df_nova', 'sk_df_guts', 'sk_df_dragon', 'id_dualfist', 'sk_df_p_heavy'],
    'infighter':    ['sk_if_jab', 'sk_if_body', 'sk_if_cross', 'sk_if_bell', 'sk_if_last', 'id_infighter', 'sk_if_p_heart'],
    'vajra':        ['sk_vj_fist', 'sk_vj_arhat', 'sk_vj_repel', 'sk_vj_calm', 'sk_vj_hands', 'id_vajra', 'sk_vj_p_breath'],
    'kagemusha':    ['sk_kg_tri', 'sk_kg_stand', 'sk_kg_cross', 'sk_kg_mirage', 'sk_kg_night', 'id_kagemusha', 'sk_kg_p_self'],
    'sealmaster':   ['sk_ip_fire', 'sk_ip_water', 'sk_ip_volt', 'sk_ip_quick', 'sk_ip_genesis', 'id_sealmaster', 'sk_ip_p_memory'],
    'phantom':      ['sk_ph_dance', 'sk_ph_steal', 'sk_ph_bait', 'sk_ph_vanish', 'sk_ph_night', 'id_phantom', 'sk_ph_p_hand'],   # J3-5
    'gambler':      ['sk_gb_coin', 'sk_gb_double', 'sk_gb_swap', 'sk_gb_luck', 'sk_gb_allin', 'id_gambler', 'sk_gb_p_eye'],
    'reaper':       ['sk_rp_reap', 'sk_rp_exec', 'sk_rp_hook', 'sk_rp_omen', 'sk_rp_bell', 'id_reaper', 'sk_rp_p_hand'],
    'venom':        ['sk_vn_fang', 'sk_vn_mist', 'sk_vn_rot', 'sk_vn_blood', 'sk_vn_breath', 'id_venom', 'sk_vn_p_master'],
}
def rrect(w, h, r):
    m = np.zeros((h * 4, w * 4), np.uint8); R = r * 4
    cv2.rectangle(m, (R, 0), (w * 4 - R, h * 4), 255, -1); cv2.rectangle(m, (0, R), (w * 4, h * 4 - R), 255, -1)
    for cx, cy in ((R, R), (w * 4 - R, R), (R, h * 4 - R), (w * 4 - R, h * 4 - R)): cv2.circle(m, (cx, cy), R, 255, -1)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)
done = []
for job, keys in SHEETS.items():
    if sys.argv[1:] and job not in sys.argv[1:]: continue
    im = np.array(Image.open(os.path.join(HERE, 'icons', 'src', 'icon_lc_charge.webp' if job == 'lc_charge' else f'icons_j3_{job}.webp')).convert('RGB')); ch, cw = im.shape[:2] if job == 'lc_charge' else (im.shape[0] // 2, im.shape[1] // 4)
    for i, key in enumerate(keys):
        r, c = divmod(i, 4); cell = np.ascontiguousarray(im[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]); m = (cell.max(axis=2) > 40).astype(np.uint8)
        xs = np.where(m.sum(axis=0) > ch * .25)[0]; ys = np.where(m.sum(axis=1) > cw * .25)[0]; x0, x1, y0, y1 = xs[0] + 3, xs[-1] - 2, ys[0] + 3, ys[-1] - 2
        t = cell[y0:y1, x0:x1]; h, w = t.shape[:2]; print(key, w, h)
        Image.fromarray(np.dstack([t, rrect(w, h, round(w * .085))]), 'RGBA').resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(OUT, key + '.webp'), quality=90, method=6); done.append(key)
p = os.path.join(ROOT, 'src', 'data.js'); s = open(p, encoding='utf-8').read(); m = re.search(r'const ICON_ART = new Set\((\[.*?\])\);', s)
L = json.loads(m[1]); L += [k for k in done if k not in L]; open(p, 'w', encoding='utf-8').write(s[:m.start(1)] + json.dumps(L, ensure_ascii=False) + s[m.end(1):])
