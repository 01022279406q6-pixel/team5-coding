# pixelfx 이펙트를 게임용 스프라이트 시트로 굽는 스크립트 (v0.9 · v0.74 스킬별 이펙트)
#   python3 art/fx/make_fx.py <pixelfx 체크아웃 경로> [key ...]     key 를 주면 그것만 다시 구움
# pixelfx: https://github.com/patch-gg/pixelfx (MIT) — 고정 커밋 PIXELFX_REV 로 렌더
# art/fx/custom/*.js 는 이 게임용으로 직접 만든 이펙트 (체크아웃의 src/fx/custom 으로 복사해서 구움)
# 결과: media/fx/<key>.webp (프레임 격자) + src/fx_art.js (FX_ART 메타)
import json, os, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

PIXELFX_REV = '5294518ce7c72e48b6100a744596e0acf57f2826'
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
PX = os.path.abspath(sys.argv[1]); ONLY = sys.argv[2:]
GOLD = ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"]
VOLT = ["#0a0f2e", "#172a78", "#2550d0", "#3f8cff", "#7cc8ff", "#c8f0ff", "#ffffff"]
SHADOW = ["#0f0a18", "#2c1a4a", "#432468", "#5e3290", "#8048b8", "#a970e0", "#e0c8ff"]
BLOOD = ["#14040a", "#3a0a14", "#6a101c", "#a01824", "#d42a30", "#ff5a50", "#ff9a8a"]
FIRE = ["#1f0b10", "#4a1118", "#8c1d1c", "#cc3a1a", "#f2701f", "#ffae35", "#ffe27a", "#fff8d6"]
ICE = ["#0c1430", "#162c5c", "#1f4f94", "#2f7fcc", "#58b4ec", "#9bdcff", "#d8f4ff", "#ffffff"]
VENOM = ["#0d1a0c", "#173a14", "#265e18", "#3f8a1e", "#6cb82a", "#a8e04a", "#e0ff8a", "#ffffff"]
LEAF = ["#0c1a0e", "#163418", "#225224", "#357530", "#4f9a3a", "#7cc048", "#b4e070", "#f4ffd0"]
MINT = ["#041c1a", "#0a3a34", "#107060", "#1ca488", "#48d4b0", "#8ff0d8", "#d4fff2", "#ffffff"]
EARTH = ["#1a100a", "#3a2614", "#5e3f22", "#86602f", "#b08748", "#d8b06c", "#f4dca4", "#fffbe8"]
STEEL = ["#0c0e14", "#1c2230", "#2e3648", "#4a5468", "#7e8aa0", "#b4c0d4", "#e4ecf8", "#ffffff"]
BONE = ["#1a1814", "#3a352c", "#5e5648", "#8a806c", "#b8ad96", "#e4dcc8", "#fffaf0", "#ffffff"]
VIOLET = ["#140a26", "#2b1252", "#481c88", "#6b2cc0", "#9a48ec", "#c684ff", "#ecc8ff", "#ffffff"]
CURSED = ["#12040c", "#36081c", "#6a0e30", "#a81a44", "#e83a5a", "#ff7e8a", "#ffd0d0", "#ffffff"]   # 마검: 검붉은 불꽃
INK = ["#0a0814", "#141028", "#221a40", "#3a2c68", "#e83a5a", "#ff9aa0", "#ffe4e4", "#ffffff"]        # 흑염: 검은 몸에 붉은 테
DEMON = ["#0c0416", "#260a30", "#520f48", "#8a1f5c", "#d02a78", "#ff5c98", "#ffb4d4", "#ffffff"]   # v0.77 데몬나이트: 검보라에 진분홍 날
SOUL = ["#04120f", "#0a2a28", "#12504a", "#1f8272", "#46bd98", "#93ecc0", "#dcffe8", "#ffffff"]     # v0.78 네크로맨서: 푸른 도깨비불
ARC = ["#08102e", "#1a2070", "#3a34c0", "#5a68ff", "#5cb8ff", "#a8f0ff", "#ecffff", "#ffffff"]      # 배틀메이지: 남보라에 하늘빛 날
WIND = ["#0e1e0c", "#1f4416", "#3a7424", "#62a836", "#98d850", "#ccf58a", "#f0ffd0", "#ffffff"]      # v0.79 샤프아이: 연둣빛 바람
CRIM = ["#1c0610", "#480e24", "#861a3c", "#c8365a", "#f0607a", "#ff9aa0", "#ffdcd8", "#ffffff"]      # 데드아이: 진홍
BRASS = ["#1c1208", "#40280e", "#6e4818", "#a87428", "#d9a441", "#f2cc70", "#fff0bc", "#ffffff"]     # 웨폰마스터 · 메카닉: 놋쇠
EMBER = ["#1c0808", "#4a0e0c", "#8c1c12", "#d83a1a", "#ff6a24", "#ffa840", "#ffe08a", "#ffffff"]     # 런처: 달아오른 포신
RUNE = ["#1c0828", "#401058", "#74208c", "#ac3cc4", "#e06ae8", "#f8a4f0", "#ffdcf8", "#ffffff"]      # 스핏파이어: 룬탄
WILD = ["#1c0806", "#4a160c", "#8a2c10", "#d05418", "#f08a34", "#ffc060", "#ffe8b0", "#ffffff"]     # v0.80 수라: 들짐승의 갈기
ASURA = ["#12061c", "#2e0e3a", "#641a4e", "#b02c4c", "#f0602e", "#ffa850", "#ffe6b0", "#ffffff"]    # 수라: 여섯 팔의 그림자
RING = ["#20080a", "#561218", "#9c2024", "#e04038", "#ff7a5a", "#ffb896", "#ffeadc", "#ffffff"]     # 인파이터: 붉은 권투 장갑
HALO = ["#1c1404", "#46340a", "#806210", "#c49a1c", "#f0cc3c", "#ffec88", "#fffbd8", "#ffffff"]     # 몽크: 후광
KAGE = ["#060814", "#10142e", "#20264e", "#3c4684", "#6a7cc8", "#a6b8f0", "#e0e8ff", "#ffffff"]     # 카게무샤: 밤 그림자
AQUA = ["#04141e", "#0a3248", "#126080", "#1e98b4", "#4cd0dc", "#9cf0ee", "#e0fffc", "#ffffff"]     # 인법사: 물
PHAN = ["#0c0a1a", "#221a44", "#44347c", "#7460b4", "#a898e0", "#d4ccf8", "#f4f0ff", "#ffffff"]     # v0.81 팬텀: 달빛 은보라
COIN = ["#2a1804", "#5e380a", "#a86a14", "#e0a024", "#ffc83c", "#ffe88a", "#fffbe0", "#ffffff"]     # 갬블러: 금화
REAP = ["#08060c", "#2a1828", "#5a2036", "#a02c40", "#e05060", "#ff9a98", "#ffe4e0", "#ffffff"]     # 리퍼: 검은 몸에 핏빛 날
TOXIN = ["#0a140a", "#16300e", "#2c5812", "#549018", "#8ccc28", "#c4f050", "#f0ffb0", "#ffffff"]    # 베놈: 독
LIGHT = 0.3
AU = lambda glyph, pal, seed=3: ('custom/aura-rise', {'glyph': glyph, 'palette': pal, 'seed': seed}, 20, 1.4)
# key: (pixelfx id, opts, fps, cut 초[, from 초])  — from: 게임에서는 누르는 순간 판정이 나므로 앞의 준비 동작을 잘라냄
FX = {
  # ---------- 공용 (v0.9) ----------
  'slash':     ('melee/sword-slash', {}, 30, 0.55),
  'slash_gold':('melee/sword-slash', {'palette': GOLD}, 30, 0.55),
  'slash_mob': ('melee/sword-slash', {'palette': BLOOD}, 30, 0.45),
  'spin':      ('melee/spin-slash', {}, 30, 0.65),
  'hit':       ('impacts/hit-spark', {}, 30, 0.45),
  'crit':      ('impacts/crit-hit', {}, 30, 0.7),
  'zap':       ('impacts/hit-spark', {'palette': VOLT}, 30, 0.45),
  'poof':      ('spawn/poof', {}, 20, 1.2),
  'poof_dark': ('spawn/poof', {'palette': SHADOW}, 20, 1.0),
  'boom':      ('explosions/small-explosion', {}, 20, 1.8),
  'quake':     ('impacts/ground-slam', {}, 20, 1.7),
  'heal':      ('holy/heal-aoe', {}, 20, 2.2),
  'buff':      ('arcane/mana-burst', {}, 20, 1.4),
  'levelup':   ('ui/level-up', {}, 20, 2.6),
  # ---------- v0.74 맞는 순간 ----------
  'h_blunt':   ('impacts/blunt-hit', {}, 24, 0.55),
  'h_ice':     ('ice/snowflake-burst', {}, 24, 0.95, 0.2),
  'h_fire':    ('impacts/hit-spark', {'palette': FIRE}, 30, 0.45),
  'h_gold':    ('impacts/hit-spark', {'palette': GOLD}, 30, 0.45),
  'h_dark':    ('impacts/hit-spark', {'palette': VIOLET}, 30, 0.45),
  'h_cursed':  ('impacts/hit-spark', {'palette': CURSED}, 30, 0.45),
  'h_holy':    ('impacts/parry', {'palette': GOLD}, 24, 0.55),
  'h_leaf':    ('impacts/hit-spark', {'palette': LEAF}, 30, 0.45),
  'h_zap':     ('lightning/zap-hit', {}, 24, 0.6, 0.08),
  'h_bullet':  ('impacts/bullet-impact', {}, 24, 0.5),
  'h_hex':     ('shadow/hex-sigil', {}, 20, 3.4, 2.3),
  'h_root':    ('nature/root-snare', {}, 20, 1.5, 0.1),
  # ---------- 초보자 · 전사 ----------
  'b_power':   ('melee/heavy-cleave', {'palette': BONE}, 24, 1.05, 0.3),
  'b_heal':    ('nature/healing-bloom', {}, 20, 1.9, 0.3),
  'w_smash':   ('melee/hammer-smash', {'palette': STEEL}, 24, 1.1, 0.13),
  'w_charge':  ('melee/thrust', {'palette': FIRE}, 30, 0.6),
  'w_cry':     AU('horn', FIRE),
  # ---------- 마법사 ----------
  'm_fire':    ('fire/fireball', {}, 20, 1.2),
  'm_nova':    ('ice/frost-nova', {}, 20, 2.0, 0.55),
  'm_shield':  AU('bubble', ICE, 5),
  'p_bolt':    ('projectiles/plasma-shot', {'palette': VIOLET}, 20, 0.8),
  # ---------- 도적(암살자) ----------
  'a_stab':    ('melee/dagger-flurry', {}, 24, 0.8),
  'a_fan':     ('custom/windmill-shuriken', {'size': 11, 'palette': STEEL}, 30, 0.4),
  'a_blink':   ('arcane/blink-out', {'palette': SHADOW}, 24, 1.3, 0.42),
  'a_blinkin': ('melee/double-slash', {'palette': VIOLET}, 24, 0.6),
  'a_poison':  AU('fang', VENOM, 7),
  # ---------- 궁수 ----------
  'p_arrow':   ('projectiles/arrow', {}, 20, 0.6),
  'r_pierce':  ('custom/power-arrow', {}, 20, 0.6),
  'r_multi':   ('projectiles/arrow', {'palette': ["#86520c", "#f0b424", "#ffe066", "#ffffff"], 'wind': '#ffe066'}, 20, 0.6),
  'r_rain':    ('custom/arrow-rain', {}, 24, 0.95),
  'r_hawk':    AU('eye', GOLD, 9),
  # ---------- 무투가 ----------
  'f_combo':   ('custom/fist-flurry', {'hits': 6, 'span': 0.4, 'reach': 54, 'size': 1.15, 'palette': GOLD}, 30, 0.7),
  'f_wave':    ('custom/blade-wave', {'palette': ICE, 'half': 28, 'thick': 8, 'licks': 18}, 20, 0.6),
  'f_kick':    ('melee/uppercut', {}, 24, 0.7),
  'f_ring':    ('impacts/heavy-landing', {}, 24, 0.9),
  'f_qi':      AU('swirl', ICE, 11),
  # ---------- 대검전사 ----------
  'gs_cleave': ('melee/heavy-cleave', {}, 24, 1.25, 0.3),
  'gs_quake':  ('nature/earth-spike', {}, 20, 1.6, 0.25),
  'gs_guard':  AU('tower', STEEL, 13),
  # ---------- 원소술사 ----------
  'el_meteor': ('fire/meteor', {}, 20, 1.9, 0.3),
  'el_blizzard':('ice/blizzard-vortex', {}, 20, 2.0),
  'el_ring':   ('fire/fire-ring', {}, 20, 1.6, 0.25),
  'el_flame':  ('fire/fire-tornado', {}, 20, 2.0),
  'el_icelance':('custom/arrow-rain', {'kind': 'ice', 'palette': ICE, 'count': 9, 'seed': 8}, 24, 1.05),
  'el_bolt':   ('lightning/lightning-strike', {}, 24, 1.35, 0.79),
  # ---------- 소환사 ----------
  'su_wolf':   ('spawn/spawn-portal', {'palette': MINT}, 20, 2.9, 1.5),
  'su_golem':  ('spawn/spawn-portal', {'palette': EARTH, 'seed': 4}, 20, 2.9, 1.5),
  'su_sala':   ('spawn/spawn-portal', {'palette': FIRE, 'seed': 6}, 20, 2.9, 1.5),
  'su_claw':   ('melee/claw-swipe', {'palette': MINT}, 24, 0.6),
  'su_wisp':   AU('wisp', GOLD, 15),
  'su_pact':   AU('pact', MINT, 17),
  'su_tele':   ('arcane/blink-out', {'palette': MINT}, 24, 1.3, 0.42),
  # ---------- 시프 · 그림자 ----------
  'th_flurry': ('melee/spin-slash', {'palette': VENOM, 'seed': 5}, 30, 0.5),
  'th_smoke':  ('explosions/smoke-bomb', {}, 20, 2.6, 1.0),
  'th_luck':   AU('clover', LEAF, 19),
  'as_mark':   ('projectiles/plasma-shot', {'palette': VIOLET, 'seed': 8}, 20, 0.8),
  'as_shadow': ('melee/scythe-reap', {}, 24, 1.35, 0.3),
  'as_veil':   AU('moon', VIOLET, 21),
  # ---------- 레인저 · 거너 ----------
  'rg_volley': ('projectiles/arrow', {'palette': ["#225224", "#4f9a3a", "#b4e070", "#ffffff"], 'wind': '#b4e070'}, 20, 0.6),
  'rg_storm':  ('custom/arrow-rain', {'palette': LEAF, 'count': 22, 'radius': 76, 'seed': 12}, 24, 0.95),
  'rg_trap':   ('ice/frost-nova', {'palette': LEAF, 'seed': 9}, 20, 2.0, 0.55),
  'p_bullet':  ('projectiles/bullet-tracer', {}, 20, 0.6),
  'gn_snipe':  ('projectiles/laser-bolt', {'palette': FIRE}, 20, 0.5),
  'gn_muzzle': ('projectiles/muzzle-pistol', {}, 24, 0.6),
  'gn_shotgun':('projectiles/muzzle-shotgun', {}, 24, 0.75),
  'gn_grenade':('custom/grenade-shot', {}, 20, 0.6),
  # ---------- 격투가 · 몽크 ----------
  'br_rush':   ('melee/uppercut', {'palette': FIRE}, 24, 0.7),
  'br_dash':   ('melee/thrust', {'palette': BLOOD}, 30, 0.6),
  'br_barrage':('custom/fist-flurry', {'hits': 14, 'span': 0.72, 'reach': 74, 'size': 1.5, 'palette': FIRE, 'seed': 9}, 30, 1.0),
  'br_spirit': AU('fist', BLOOD, 23),
  'mk_palm':   ('custom/palm-shot', {}, 20, 0.6),
  'mk_bell':   ('custom/golden-bell', {}, 24, 1.2),
  'mk_zen':    AU('lotus', MINT, 25),
  # ---------- 마검사 ----------
  'sb_thrust': ('melee/thrust', {'palette': CURSED}, 30, 0.6),
  'sb_wave':   ('custom/blade-wave', {'palette': CURSED, 'core': ["#0a0410", "#1c0a24", "#4a0e34"], 'half': 27, 'thick': 13, 'licks': 34}, 20, 0.6),
  'sb_awaken': AU('runeblade', CURSED, 27),
  # ---------- 나이트 ----------
  'kn_guard':  ('holy/divine-shield', {'palette': ICE}, 20, 2.4),
  'kn_block':  ('impacts/shield-block', {}, 24, 0.75),
  'kn_counter':('impacts/parry', {}, 24, 0.8),
  'kn_cut':    ('melee/heavy-cleave', {'palette': GOLD}, 24, 1.05, 0.3),
  'kn_smite':  ('melee/double-slash', {'palette': GOLD}, 24, 0.65),
  'kn_pillar': ('holy/smite', {}, 20, 1.7, 0.55),
  'kn_bash':   ('melee/thrust', {'palette': ICE}, 30, 0.6),
  'kn_aura_war':  AU('sword', BLOOD, 29),
  'kn_aura_iron': AU('shield', STEEL, 31),
  'kn_aura_life': AU('leaf', LEAF, 33),
  'kn_floor_war':  ('arcane/rune-circle', {'palette': BLOOD}, 8, 4.0),
  'kn_floor_iron': ('arcane/rune-circle', {'palette': STEEL}, 8, 4.0),
  'kn_floor_life': ('arcane/rune-circle', {'palette': LEAF}, 8, 4.0),
  # ---------- 헤비거너 · 닌자 ----------
  'hg_gatling':('projectiles/muzzle-smg', {}, 20, 1.0),
  'hg_rocket': ('projectiles/rocket', {}, 20, 1.2),
  'hg_boom':   ('explosions/big-explosion', {}, 20, 1.7, 0.05),
  'hg_flame':  ('fire/flamethrower', {}, 20, 1.6),
  'nj_shuriken':('custom/windmill-shuriken', {}, 30, 0.4),
  'nj_clone':  AU('shades', SHADOW, 35),
  'nj_fire':   ('fire/flame-pillar', {}, 20, 2.0, 0.5),
  # ---------- v0.77 3차 전사: 광전사 ----------
  'bz_flurry': ('melee/claw-swipe', {'palette': BLOOD}, 30, 0.55),
  'bz_price':  ('melee/heavy-cleave', {'palette': BLOOD, 'seed': 5}, 24, 1.05, 0.3),
  'bz_ring':   ('fire/fire-ring', {'palette': BLOOD}, 20, 1.3, 0.25),
  'bz_burst':  ('impacts/crit-hit', {'palette': BLOOD}, 24, 0.7),
  'bz_flame':  ('shadow/shadow-flames', {'palette': BLOOD}, 20, 2.4),
  'bz_rage':   AU('skull', BLOOD, 41),
  # ---------- 디스트로이어 ----------
  'ds_hammer': ('melee/hammer-smash', {'palette': GOLD}, 24, 1.1, 0.13),
  'ds_slam':   ('impacts/ground-slam', {'palette': EARTH}, 20, 1.6),
  'ds_ring':   ('impacts/heavy-landing', {'palette': GOLD}, 24, 0.9),
  'ds_spike':  ('nature/earth-spike', {'palette': EARTH, 'seed': 7}, 20, 1.6, 0.25),
  'ds_whirl':  ('melee/spin-slash', {'palette': EARTH}, 30, 0.6),
  'ds_bolt':   ('lightning/lightning-strike', {'palette': GOLD}, 24, 1.35, 0.79),
  'ds_weight': AU('mountain', EARTH, 43),
  # ---------- 데몬나이트 ----------
  'dk_cut':    ('melee/double-slash', {'palette': DEMON}, 24, 0.65),
  'dk_wave':   ('custom/blade-wave', {'palette': DEMON, 'core': ["#06020c", "#160620", "#3a0c3c"], 'half': 30, 'thick': 15, 'licks': 38, 'seed': 6}, 20, 0.6),
  'dk_heart':  ('melee/thrust', {'palette': DEMON}, 30, 0.6),
  'dk_burst':  ('shadow/dark-explosion', {'palette': DEMON}, 20, 2.6, 0.7),
  'dk_reap':   ('melee/scythe-reap', {'palette': DEMON}, 24, 1.1, 0.3),
  'dk_eclipse':('shadow/eclipse', {'palette': DEMON}, 12, 4.0),
  'dk_flame':  ('shadow/shadow-flames', {'palette': DEMON}, 20, 2.4),
  'dk_pact':   AU('scroll', DEMON, 45),
  # ---------- 뱅가드 ----------
  'vg_thrust': ('melee/thrust', {'palette': VIOLET}, 30, 0.6),
  'vg_star':   ('impacts/parry', {'palette': VIOLET}, 24, 0.6),
  'vg_throw':  ('custom/power-arrow', {'palette': VIOLET}, 20, 0.6),
  'vg_fall':   ('custom/lance-fall', {}, 24, 1.1),
  'vg_one':    AU('heartspear', VIOLET, 47),
  # ---------- 랜서 ----------
  'lc_thrust': ('melee/thrust', {'palette': STEEL}, 30, 0.6),
  'lc_gold':   ('melee/thrust', {'palette': GOLD}, 30, 0.6),
  'lc_push':   ('melee/heavy-cleave', {'palette': ICE, 'seed': 9}, 24, 0.95, 0.3),
  'lc_pillar': ('holy/holy-pillar', {}, 20, 1.8, 0.3),
  # ---------- 팔라딘 ----------
  'pl_strike': ('melee/sword-slash', {'palette': GOLD, 'seed': 6}, 30, 0.55),
  'pl_ring':   ('holy/heal-aoe', {'palette': GOLD}, 20, 1.8, 0.2),
  'pl_floor':  ('arcane/rune-circle', {'palette': GOLD}, 8, 4.0),
  'pl_feather':('holy/feather-burst', {}, 20, 1.8),
  'pl_revive': ('holy/resurrection', {}, 20, 2.6, 0.6),
  'pl_judge':  AU('scales', GOLD, 49),
  'pl_immortal': AU('infinity', ICE, 51),
  # ---------- v0.78 3차 마법사: 소서리스 ----------
  'sc_orb_f':  ('arcane/arcane-orb', {'palette': FIRE}, 12, 2.4),
  'sc_orb_i':  ('arcane/arcane-orb', {'palette': ICE, 'seed': 4}, 12, 2.4),
  'sc_orb_z':  ('arcane/arcane-orb', {'palette': GOLD, 'seed': 5}, 12, 2.4),
  'sc_spikes': ('ice/ice-spikes', {}, 20, 1.7),
  'sc_cloud':  ('lightning/storm-cloud', {}, 12, 3.0),
  'sc_clap':   ('lightning/thunderclap', {}, 24, 1.1),
  'sc_floor':  ('arcane/rune-circle', {'palette': VIOLET}, 8, 4.0),
  # ---------- 배틀메이지 ----------
  'bm_flurry': ('melee/dagger-flurry', {'palette': ARC, 'seed': 4}, 24, 0.8),
  'bm_blink':  ('arcane/blink-out', {'palette': ARC}, 24, 1.3, 0.42),
  'bm_plasma': ('explosions/plasma-explosion', {'palette': ARC}, 24, 1.2),
  'bm_saw_f':  ('projectiles/energy-disc', {'palette': FIRE}, 24, 0.5),
  'bm_saw_i':  ('projectiles/energy-disc', {'palette': ICE}, 24, 0.5),
  'bm_saw_z':  ('projectiles/energy-disc', {'palette': GOLD}, 24, 0.5),
  'bm_armor':  AU('plate', ARC, 53),
  'bm_shell':  ('holy/divine-shield', {'palette': ARC}, 20, 2.4),
  'bm_hole':   ('shadow/black-hole', {'palette': ARC}, 12, 4.0),
  'bm_implode':('explosions/implosion', {'palette': ARC}, 24, 1.6),
  'bm_elec':   ('lightning/electrified', {}, 16, 2.0),
  # ---------- 네크로맨서 ----------
  'nc_arrow':  ('fire/fireball', {'palette': SOUL}, 20, 1.2),
  'nc_rise':   ('spawn/spawn-portal', {'palette': SOUL, 'seed': 8}, 20, 2.9, 1.5),
  'nc_burst':  ('shadow/dark-explosion', {'palette': SOUL}, 20, 2.6, 0.7),
  'nc_bone':   ('nature/earth-spike', {'palette': BONE, 'seed': 9}, 20, 1.6, 0.25),
  'nc_gate':   ('arcane/portal', {'palette': SOUL}, 16, 2.4),
  'nc_hands':  ('shadow/grasping-hands', {'palette': SOUL}, 20, 2.2, 0.2),
  'nc_skulls': ('shadow/necro-skulls', {'palette': SOUL}, 16, 3.0),
  'nc_wisp':   ('fire/spirit-flame', {'palette': SOUL}, 12, 3.0),
  'nc_floor':  ('arcane/rune-circle', {'palette': SOUL}, 8, 4.0),
  'h_soul':    ('impacts/hit-spark', {'palette': SOUL}, 30, 0.45),
  # ---------- 컨버전시 ----------
  'cv_orb':    ('projectiles/plasma-shot', {'palette': MINT}, 20, 0.8),
  'cv_thrust': ('melee/thrust', {'palette': MINT}, 30, 0.6),
  'cv_burst':  ('arcane/mana-burst', {'palette': MINT, 'seed': 6}, 24, 1.3, 0.35),
  'cv_heart':  AU('heart', MINT, 55),
  'cv_shell':  ('holy/divine-shield', {'palette': MINT}, 20, 2.4),
  'cv_one':    AU('triad', GOLD, 57),
  'cv_floor':  ('arcane/rune-circle', {'palette': MINT}, 8, 4.0),
  'cv_flame_w':('shadow/shadow-flames', {'palette': MINT}, 20, 2.4),
  'cv_flame_g':('shadow/shadow-flames', {'palette': EARTH}, 20, 2.4),
  'cv_flame_s':('shadow/shadow-flames', {'palette': FIRE}, 20, 2.4),
  # ---------- v0.79 3차 궁수: 샤프아이 ----------
  'se_arrow':  ('custom/power-arrow', {'palette': WIND, 'turns': 3, 'seed': 5}, 20, 0.6),
  'se_gale':   ('projectiles/arrow', {'palette': [WIND[1], WIND[3], WIND[5], WIND[7]], 'wind': WIND[5], 'seed': 4}, 20, 0.6),
  'se_rain':   ('custom/arrow-rain', {'palette': WIND, 'count': 26, 'radius': 84, 'seed': 14}, 24, 0.95),
  'se_leaf':   ('nature/leaf-storm', {'palette': WIND[1:7], 'leaves': ["#123818", "#2f7a2a", "#6cb83a", "#c8f070", "#1c3a10", "#4a8a20", "#98d850", "#e8ffb0", "#183020", "#3a7a4a", "#8ad890", "#e0ffe0"]}, 16, 2.4),
  'se_hawk':   ('critters/bird', {'palette': ["#1c1008", "#40240e", "#6e441c", "#9a6a30", "#c89a50", "#ecd08c", "#fff6da"]}, 16, 2.4),
  'se_claw':   ('melee/claw-swipe', {'palette': WIND}, 30, 0.55),
  'se_tail':   AU('wing', WIND, 61),
  'h_wind':    ('impacts/hit-spark', {'palette': WIND}, 30, 0.45),
  # ---------- 데드아이 ----------
  'de_arrow':  ('projectiles/arrow', {'palette': [CRIM[1], CRIM[3], CRIM[5], CRIM[7]], 'wind': CRIM[5], 'seed': 6}, 20, 0.6),
  'de_vital':  ('custom/power-arrow', {'palette': CRIM, 'seed': 7}, 20, 0.6),
  'de_last':   ('projectiles/laser-bolt', {'palette': CRIM, 'length': 60}, 20, 0.5),
  'de_open':   ('impacts/crit-hit', {'palette': CRIM}, 24, 0.7),
  'de_charge': ('lightning/charge-up', {'palette': CRIM}, 20, 1.6, 0.1),
  'de_breath': AU('scope', CRIM, 63),
  'h_crim':    ('impacts/hit-spark', {'palette': CRIM}, 30, 0.45),
  # ---------- 웨폰마스터 ----------
  'wm_ap':     ('projectiles/laser-bolt', {'palette': STEEL}, 20, 0.5),
  'wm_line':   ('melee/thrust', {'palette': BRASS}, 30, 0.6),
  'wm_ric':    ('impacts/ricochet', {}, 24, 0.7, 0.05),
  'wm_breath': ('fire/fire-breath', {}, 20, 1.5),
  'wm_dagger': ('projectiles/arrow', {'palette': [STEEL[2], STEEL[4], STEEL[6], STEEL[7]], 'wind': STEEL[5], 'seed': 8}, 20, 0.6),
  'wm_ring':   ('impacts/heavy-landing', {'palette': STEEL}, 24, 0.9),
  'wm_spin':   ('melee/spin-slash', {'palette': STEEL, 'seed': 7}, 30, 0.6),
  'wm_swap':   AU('guns', BRASS, 65),
  # ---------- 스핏파이어 ----------
  'sf_f':      ('projectiles/plasma-shot', {'palette': FIRE, 'seed': 3}, 20, 0.8),
  'sf_i':      ('projectiles/plasma-shot', {'palette': ICE, 'seed': 4}, 20, 0.8),
  'sf_z':      ('projectiles/plasma-shot', {'palette': GOLD, 'seed': 5}, 20, 0.8),
  'sf_r':      ('projectiles/plasma-shot', {'palette': RUNE, 'seed': 6}, 20, 0.8),
  'sf_beam':   ('arcane/arcane-beam', {'palette': RUNE}, 20, 1.2),
  'sf_shell':  ('arcane/mana-burst', {'palette': RUNE, 'seed': 6}, 24, 1.3, 0.35),
  'sf_react':  ('impacts/parry', {'palette': RUNE}, 24, 0.6),
  'sf_floor':  ('arcane/rune-circle', {'palette': RUNE}, 8, 4.0),
  'sf_scope':  AU('scope', RUNE, 67),
  'h_rune':    ('impacts/hit-spark', {'palette': RUNE}, 30, 0.45),
  # ---------- 메카닉 ----------
  'mc_gun':    ('custom/turret', {'palette': BRASS, 'kind': 'gun'}, 10, 1.2),
  'mc_rkt':    ('custom/turret', {'palette': EMBER, 'kind': 'rocket', 'lamp': '#ffd24a'}, 10, 1.2),
  'mc_gen':    ('custom/turret', {'palette': STEEL, 'kind': 'gen'}, 10, 1.2),
  'mc_dome':   ('scifi/force-field', {}, 10, 2.4),
  'mc_over':   AU('gear', BRASS, 69),
  'mc_slam':   ('impacts/ground-slam', {'palette': BRASS}, 20, 1.6),
  # ---------- 런처 ----------
  'ln_gren':   ('custom/grenade-shot', {'palette': EMBER, 'seed': 5}, 20, 0.6),
  'ln_drop':   ('fire/meteor', {'palette': EMBER, 'seed': 5}, 20, 1.9, 0.3),
  'ln_ring':   ('fire/fire-ring', {'palette': EMBER}, 20, 1.4, 0.25),
  'ln_beam':   ('arcane/arcane-beam', {'palette': EMBER}, 20, 1.2),
  'ln_charge': ('lightning/charge-up', {'palette': EMBER}, 20, 1.6, 0.1),
  'ln_stand':  AU('tower', EMBER, 71),
  # ---------- v0.80 3차 투사: 수라 ----------
  'sr_claw':   ('melee/claw-swipe', {'palette': WILD, 'seed': 6}, 30, 0.55),
  'sr_bite':   ('melee/double-slash', {'palette': WILD}, 24, 0.6),
  'sr_dash':   ('melee/thrust', {'palette': WILD}, 30, 0.6),
  'sr_roar':   ('arcane/mana-burst', {'palette': WILD, 'seed': 7}, 24, 1.3, 0.35),
  'sr_ring':   ('impacts/heavy-landing', {'palette': WILD}, 24, 0.9),
  'sr_arm':    ('custom/arm-slam', {'palette': ASURA}, 24, 0.75),
  'sr_flame':  ('shadow/shadow-flames', {'palette': WILD}, 20, 2.4),
  'sr_scent':  AU('paw', WILD, 73),
  'sr_form':   AU('beast', WILD, 75),
  'h_wild':    ('impacts/hit-spark', {'palette': WILD}, 30, 0.45),
  # ---------- 브롤러 ----------
  'df_fire':   ('custom/fist-flurry', {'hits': 1, 'span': 0.1, 'reach': 62, 'size': 2.7, 'palette': FIRE, 'seed': 3}, 30, 0.45),
  'df_volt':   ('custom/fist-flurry', {'hits': 1, 'span': 0.1, 'reach': 62, 'size': 2.7, 'palette': VOLT, 'seed': 4}, 30, 0.45),
  'df_nova':   ('explosions/plasma-explosion', {'palette': VOLT}, 24, 1.2),
  'df_ring':   ('fire/fire-ring', {'palette': FIRE, 'seed': 6}, 20, 1.3, 0.25),
  'df_drag_f': ('custom/dragon-rise', {'palette': FIRE}, 24, 1.35),
  'df_drag_z': ('custom/dragon-rise', {'palette': VOLT, 'turn': -1, 'seed': 6}, 24, 1.35),
  'df_blink':  ('arcane/blink-out', {'palette': VOLT}, 24, 1.3, 0.42),
  'df_guts':   AU('fist', FIRE, 77),
  # ---------- 인파이터 ----------
  'if_jab':    ('custom/fist-flurry', {'hits': 5, 'span': 0.32, 'reach': 58, 'size': 1.55, 'palette': RING, 'seed': 6}, 30, 0.6),
  'if_hook':   ('custom/fist-flurry', {'hits': 1, 'span': 0.1, 'reach': 60, 'size': 2.5, 'palette': RING, 'seed': 8}, 30, 0.45),
  'if_body':   ('melee/uppercut', {'palette': RING}, 24, 0.7),
  'if_dash':   ('melee/thrust', {'palette': RING}, 30, 0.6),
  'if_storm':  ('custom/fist-flurry', {'hits': 22, 'span': 0.85, 'reach': 76, 'size': 1.7, 'palette': RING, 'seed': 9}, 30, 1.1),
  'if_ring':   ('impacts/heavy-landing', {'palette': RING}, 24, 0.9),
  'if_bell':   AU('bell', GOLD, 79),
  'h_ring':    ('impacts/blunt-hit', {'palette': RING}, 24, 0.5),
  # ---------- 몽크 ----------
  'vj_fist':   ('custom/fist-flurry', {'hits': 3, 'span': 0.26, 'reach': 66, 'size': 2, 'palette': HALO, 'seed': 5}, 30, 0.6),
  'vj_wheel':  ('melee/spin-slash', {'palette': HALO, 'seed': 6}, 30, 0.6),
  'vj_floor':  ('arcane/rune-circle', {'palette': HALO}, 8, 4.0),
  'vj_shell':  ('holy/divine-shield', {'palette': HALO}, 20, 2.4),
  'vj_shot':   ('custom/palm-shot', {'palette': HALO, 'size': 1.6}, 20, 0.6),
  'vj_burst':  ('arcane/mana-burst', {'palette': HALO, 'seed': 8}, 24, 1.3, 0.35),
  'vj_palm':   ('custom/arm-slam', {'palette': HALO, 'shape': 'palm', 'scale': 3.2}, 24, 0.75),
  'vj_beads':  AU('beads', HALO, 81),
  'h_halo':    ('impacts/parry', {'palette': HALO}, 24, 0.55),
  # ---------- 카게무샤 ----------
  'kg_cut':    ('melee/double-slash', {'palette': KAGE}, 24, 0.6),
  'kg_slash':  ('melee/sword-slash', {'palette': KAGE}, 30, 0.5),
  'kg_line':   ('melee/thrust', {'palette': KAGE}, 30, 0.6),
  'kg_reap':   ('melee/scythe-reap', {'palette': KAGE}, 24, 1.0, 0.3),
  'kg_smoke':  ('spawn/poof', {'palette': KAGE}, 20, 1.0),
  'kg_burst':  ('shadow/dark-explosion', {'palette': KAGE}, 20, 2.2, 0.7),
  'kg_mask':   AU('mask', KAGE, 83),
  'h_kage':    ('impacts/hit-spark', {'palette': KAGE}, 30, 0.45),
  # ---------- 인법사 ----------
  'ip_shot':   ('fire/fireball', {'seed': 9}, 20, 1.2),
  'ip_wave':   ('custom/blade-wave', {'palette': AQUA, 'half': 30, 'thick': 14, 'licks': 26, 'seed': 6}, 20, 0.6),
  'ip_splash': ('water/splash', {}, 24, 1.5),
  'ip_geyser': ('water/geyser', {}, 24, 3.2, 1.5),
  'ip_swamp':  ('water/whirlpool', {}, 12, 3.0),
  'ip_pillar': ('fire/flame-pillar', {'seed': 7}, 20, 1.8, 0.5),
  'ip_floor':  ('arcane/rune-circle', {'palette': AQUA}, 8, 4.0),
  'ip_shell':  ('arcane/mana-burst', {'palette': AQUA, 'seed': 9}, 24, 1.3, 0.35),
  'ip_hand':   AU('scroll', AQUA, 85),
  'h_aqua':    ('impacts/hit-spark', {'palette': AQUA}, 30, 0.45),
  # ---------- v0.81 3차 암살자: 팬텀 ----------
  'ph_cut':    ('melee/double-slash', {'palette': PHAN}, 24, 0.6),
  'ph_slash':  ('melee/sword-slash', {'palette': PHAN}, 30, 0.5),
  'ph_dash':   ('melee/thrust', {'palette': PHAN}, 30, 0.6),
  'ph_smoke':  ('spawn/poof', {'palette': PHAN}, 20, 1.0),
  'ph_chest':  ('pickups/chest-open', {}, 12, 1.0),
  'ph_boom':   ('shadow/dark-explosion', {'palette': PHAN, 'seed': 5}, 20, 2.2, 0.7),
  'ph_wheel':  ('melee/spin-slash', {'palette': PHAN, 'seed': 5}, 30, 0.6),
  'ph_mask':   AU('domino', PHAN, 87),
  'ph_loot':   AU('loot', PHAN, 89),
  'h_phan':    ('impacts/hit-spark', {'palette': PHAN}, 30, 0.45),
  # ---------- 갬블러 ----------
  'gb_coin':   ('custom/coin-shot', {'palette': COIN[1:7]}, 24, 0.5),
  'gb_fall':   ('custom/coin-fall', {'palette': COIN[1:7]}, 24, 1.05),
  'gb_card':   ('custom/card-burst', {'palette': COIN[1:7]}, 24, 0.95),
  'gb_dart':   ('melee/thrust', {'palette': COIN}, 30, 0.6),
  'gb_ring':   ('impacts/heavy-landing', {'palette': COIN}, 24, 0.9),
  'gb_luck':   AU('clover', COIN, 91),
  'h_coin':    ('impacts/hit-spark', {'palette': COIN}, 30, 0.45),
  # ---------- 리퍼 ----------
  'rp_reap':   ('melee/scythe-reap', {'palette': REAP}, 24, 1.0, 0.3),
  'rp_cut':    ('melee/sword-slash', {'palette': REAP}, 30, 0.5),
  'rp_line':   ('melee/thrust', {'palette': REAP}, 30, 0.6),
  'rp_hook':   ('projectiles/plasma-shot', {'palette': REAP, 'seed': 6}, 20, 0.8),
  'rp_curse':  ('shadow/curse', {'palette': REAP}, 20, 2.6, 0.2),
  'rp_bell':   ('custom/golden-bell', {'palette': REAP}, 20, 1.3),
  'rp_fall':   ('custom/scythe-fall', {'palette': REAP}, 24, 1.4),
  'rp_ring':   ('impacts/heavy-landing', {'palette': REAP}, 24, 0.9),
  'rp_blink':  ('arcane/blink-out', {'palette': REAP}, 24, 1.3, 0.42),
  'rp_aura':   AU('reap', REAP, 93),
  'h_reap':    ('impacts/hit-spark', {'palette': REAP}, 30, 0.45),
  # ---------- 베놈 ----------
  'vn_fang':   ('melee/dagger-flurry', {'palette': TOXIN}, 24, 0.8),
  'vn_shot':   ('custom/venom-shot', {'palette': TOXIN[:7]}, 20, 0.6),
  'vn_cloud':  ('nature/poison-cloud', {'palette': TOXIN}, 10, 4.0),
  'vn_pool':   ('nature/toxic-puddle', {}, 10, 4.0),
  'vn_splash': ('nature/acid-splash', {}, 24, 1.3),
  'vn_breath': ('fire/fire-breath', {'palette': TOXIN}, 16, 1.5),
  'vn_burst':  ('arcane/mana-burst', {'palette': TOXIN, 'seed': 6}, 24, 1.3, 0.35),
  'vn_blood':  AU('vial', TOXIN, 95),
  'h_toxin':   ('impacts/hit-spark', {'palette': TOXIN}, 30, 0.45),
}
os.makedirs(os.path.join(ROOT, 'media/fx'), exist_ok=True)
cdst = os.path.join(PX, 'src/fx/custom'); os.makedirs(cdst, exist_ok=True)
for f in os.listdir(os.path.join(HERE, 'custom')): shutil.copy(os.path.join(HERE, 'custom', f), cdst)
rev = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=PX, capture_output=True, text=True).stdout.strip()
if rev != PIXELFX_REV: print('주의: pixelfx 커밋이 고정값과 다름', rev)
art = os.path.join(ROOT, 'src/fx_art.js'); meta = {}
if ONLY and os.path.exists(art): meta = json.loads(re.search(r'const FX_ART = (.*);', open(art).read()).group(1))

def bake(key):
  fid, opts, fps, cut, *rest = FX[key]; start = rest[0] if rest else 0
  out = os.path.join('/tmp', 'pxfx_' + key)
  opts = dict({'light': LIGHT}, **opts)  # 밝은 맵 위에서 빛 번짐이 탁해지지 않게 빛 세기를 낮춤
  subprocess.run(['node', 'tools/render.mjs', fid, '--no-actor', '--sheet', '--fps', str(fps), '--out', out, '--opts', json.dumps(opts)], cwd=PX, check=True, capture_output=True)
  name = fid.split('/')[1]; d = os.path.join(out, fid)
  J = json.load(open(os.path.join(d, name + '.json'))); sheet = Image.open(os.path.join(d, name + '.png')).convert('RGBA')
  pm = J['meta']['pixelfx']; fw, fh = pm['frameSize']; i0 = int(round(start * fps)); n1 = min(pm['frames'], int(cut * fps) + 1)
  frames = [sheet.crop((f['frame']['x'], f['frame']['y'], f['frame']['x'] + fw, f['frame']['y'] + fh)) for f in J['frames'][i0:n1]]; n = len(frames)
  # 모든 프레임을 합친 영역만 남김 (빈 테두리 잘라 용량 줄이기)
  bb = None
  for im in frames:
    b = im.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox()
    if b: bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
  x0, y0, x1, y1 = bb; w, h = x1 - x0, y1 - y0
  cols = max(1, min(n, 2048 // w)); rows = (n + cols - 1) // cols
  outim = Image.new('RGBA', (cols * w, rows * h))
  for i, im in enumerate(frames): outim.paste(im.crop(bb), ((i % cols) * w, (i // cols) * h))
  dst = os.path.join(ROOT, 'media/fx', key + '.webp'); outim.save(dst, 'WEBP', lossless=True, quality=100, method=6)
  shutil.rmtree(out, ignore_errors=True)
  return key, {'w': w, 'h': h, 'n': n, 'cols': cols, 'fps': fps, 'px': pm['pivot'][0] - x0, 'py': pm['pivot'][1] - y0}, os.path.getsize(dst)

keys = [k for k in FX if not ONLY or k in ONLY]
with ThreadPoolExecutor(4) as ex:
  for key, m, size in ex.map(bake, keys): meta[key] = m; print(key, FX[key][0], m['n'], 'frames', m['w'], 'x', m['h'], size // 1024, 'KB')
meta = {k: meta[k] for k in FX if k in meta}
open(art, 'w').write(
  '// art/fx/make_fx.py 가 만듦 — pixelfx (MIT, github.com/patch-gg/pixelfx) 이펙트를 구운 시트\n'
  'const FX_ART = ' + json.dumps(meta) + ';\n')
