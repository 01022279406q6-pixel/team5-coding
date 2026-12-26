// v0.74 스킬별 이펙트: 스킬마다 무엇을 어디에 · 얼마나 크게 그릴지. 판정(피해 · 범위 · 시간)은 game.js 그대로이고 여기서는 그림만 정한다.
// 시트는 art/fx/make_fx.py 로 구움. 도트 1칸 = 화면 1.45 × charScale px (drawPx 와 같음)
const SKFX_TILE = 45.25;   // 월드 반지름 1 = 화면 가로 45.25px
// 시트 안에서 바닥 고리의 가로 반지름(도트) — 스킬 범위에 크기를 맞출 때 씀
const SKFX_R0 = { spin: 48, th_flurry: 48, m_nova: 105, rg_trap: 105, el_ring: 92, mk_bell: 98, quake: 100, f_ring: 62, r_rain: 62, rg_storm: 82, el_icelance: 60, kn_floor_war: 50, kn_floor_iron: 50, kn_floor_life: 50, el_meteor: 62, nj_fire: 50, as_shadow: 54, th_smoke: 72, boom: 62, hg_boom: 110, gs_quake: 40, bz_ring: 92, ds_slam: 100, ds_ring: 62, ds_whirl: 48, dk_burst: 100, pl_ring: 92, pl_floor: 50, sc_floor: 50, nc_floor: 50, cv_floor: 50, bm_plasma: 92, bm_implode: 82, bm_hole: 80, nc_burst: 100, cv_burst: 84, sc_clap: 118 };
// 시트 안에서 기준점부터 끝까지의 길이(도트) — 뻗는 이펙트를 스킬 길이에 맞출 때 씀
const SKFX_L0 = { w_charge: 118, br_dash: 118, kn_bash: 118, sb_thrust: 118, hg_flame: 134, gn_shotgun: 98, a_stab: 80, f_combo: 92, br_barrage: 118, w_smash: 78, b_power: 80, gs_cleave: 84, kn_cut: 84, kn_smite: 92 };
// 투사체 그림: 직업 기본 공격과 스킬
const SKFX_PROJ = { nc_arrow: ['nc_arrow', 1.05], m_fire: ['m_fire', 0.95], a_fan: ['a_fan', 1], r_pierce: ['r_pierce', 1.05], r_multi: ['r_multi', 0.95], f_wave: ['f_wave', 1], as_mark: ['as_mark', 1.05], rg_volley: ['rg_volley', 0.95], gn_snipe: ['gn_snipe', 1.35], gn_grenade: ['gn_grenade', 1], mk_palm: ['mk_palm', 1.05], sb_wave: ['sb_wave', 0.95], hg_rocket: ['hg_rocket', 0.85], nj_shuriken: ['nj_shuriken', 1.05], hg_gatling: ['p_bullet', 0.62], salamander: ['m_fire', 0.7], dk_wave: ['dk_wave', 0.95], vg_throw: ['vg_throw', 1.5] };
// 맞는 순간: [그림, 크기, 높이]  (치명타는 언제나 공용 crit)
const SKFX_HIT = {
  b_power: 'h_blunt', w_smash: 'h_blunt', w_charge: 'h_fire', m_fire: 'h_fire', m_nova: 'h_ice', m_chain: 'h_zap', a_stab: 'h_dark', a_fan: 'h_dark', a_blink: 'h_dark', r_pierce: 'h_gold', r_multi: 'h_gold', r_rain: 'h_gold',
  f_combo: 'h_gold', f_wave: 'h_blunt', f_kick: 'h_blunt', gs_cleave: 'h_fire', gs_quake: 'h_blunt', el_meteor: 'h_fire', el_blizzard: 'h_ice', el_flame: 'h_fire', el_icelance: 'h_ice', el_bolt: 'h_zap', el_storm: 'h_zap',
  th_flurry: 'h_leaf', th_smoke: 'h_dark', as_mark: 'h_hex', as_shadow: 'h_dark', rg_volley: 'h_leaf', rg_storm: 'h_leaf', rg_trap: 'h_root', gn_snipe: 'h_bullet', gn_shotgun: 'h_bullet', gn_grenade: 'h_fire',
  br_rush: 'h_blunt', br_barrage: 'h_fire', mk_palm: 'h_holy', mk_bell: 'h_holy', sb_thrust: 'h_cursed', sb_wave: 'h_cursed', kn_counter: 'h_holy', kn_smite: 'h_holy', kn_bash: 'h_blunt', hg_gatling: 'h_bullet', hg_rocket: 'h_fire', hg_flame: 'h_fire', nj_shuriken: 'hit', nj_fire: 'h_fire',
  bz_flurry: 'h_fire', bz_leap: 'h_blunt', bz_price: 'h_fire', bz_massacre: 'h_fire', ds_hammer: 'h_blunt', ds_fissure: 'h_blunt', ds_whirl: 'h_blunt', ds_mjolnir: 'h_zap', ds_shock: 'h_blunt', ds_v: 'h_blunt', dk_wave: 'h_cursed', dk_heart: 'h_cursed', dk_burst: 'h_dark', dk_shadow: 'h_cursed',
  vg_combo: 'h_dark', vg_charge: 'h_dark', vg_throw: 'h_dark', vg_rain: 'h_dark', vg_v: 'h_dark', lc_charge: 'h_holy', lc_riposte: 'h_holy', lc_push: 'h_blunt', lc_aegis: 'h_holy', lc_v: 'h_holy', pl_strike: 'h_holy', pl_judge: 'h_gold', pl_conse: 'h_gold', pl_miracle: 'h_holy',
  sc_rain: 'h_fire', sc_army: 'h_fire', sc_iceage: 'h_ice', sc_net: 'h_zap', sc_end: 'h_zap', bm_flurry: 'h_zap', bm_flash: 'h_dark', bm_saw: 'h_zap', bm_sing: 'h_dark', bm_v: 'h_zap', nc_arrow: 'h_soul', nc_corpse: 'h_soul', nc_gate: 'h_soul', nc_v: 'h_soul', cv_fist: 'h_soul', cv_rush: 'h_soul', cv_trio: 'h_soul', cv_one: 'h_fire',
};
const SKFX_HITPOS = { h_blunt: [0.8, 10], h_ice: [0.62, 0], h_holy: [0.7, 14], h_zap: [0.85, 34], h_bullet: [0.85, 12], h_hex: [0.85, 0], h_root: [1.05, 0] };
const SKFX_LAYER = { m_nova: 1, rg_trap: 1, el_ring: 1, quake: 1, f_ring: 1, bz_ring: 1, ds_slam: 1, ds_ring: 1, pl_ring: 1, sc_floor: 1, nc_floor: 1, cv_floor: 1, nc_rise: 1 };   // 캐릭터 · 몬스터보다 아래(바닥)에 깔림
// 전투가 뭉개지지 않게: 화면에 겹치는 타격 그림 수 제한
const SKFX_HIT_MAX = 40;

function fxCs() { return (G.map && G.map.charScale) || 1; }
function fxScR(key, r) { return r * SKFX_TILE / ((SKFX_R0[key] || 60) * 1.45 * fxCs()); }
// 화면에서 그 방향으로 월드 길이 len 이 차지하는 px (쿼터뷰라 방향마다 다름)
function fxScrLen(ang, len) { const c = Math.cos(ang), s = Math.sin(ang); return len * Math.hypot((c - s) * HW, (c + s) * HH); }
function fxScL(key, ang, len) { return Math.max(0.55, fxScrLen(ang, len) / ((SKFX_L0[key] || 80) * 1.45 * fxCs())); }
function skPx(key, x, y, o) { o = o || {}; if (SKFX_LAYER[key] && o.gl == null) o.gl = true; addPx(key, x, y, o); }
function skLater(t, fn) { if (t > 0) G.delayed.push({ t, fn }); else fn(); }
function skRing(key, x, y, r, o) { skPx(key, x, y, Object.assign({ sc: fxScR(key, r) }, o || {})); }
function skHitPx(sk, mob, a) {
  const key = SKFX_HIT[sk]; let n = 0; for (const f of G.fx) if (f.hitFx) n++; if (n >= SKFX_HIT_MAX) return true;
  if (!key) return false;
  if (key === 'h_root' || key === 'h_hex') for (const f of G.fx) if (f.hitFx && f.key === key && f.t < 0.4 && Math.hypot(f.x - mob.x, f.y - mob.y) < 0.5) return true;
  const q = SKFX_HITPOS[key], k = Math.min(2.4, mob.size || 1);
  addPx(key, mob.x, mob.y, { h: (q ? q[1] : 14) * k, sc: (q ? q[0] : 1) * (key === 'h_root' ? k : 1), a: key === 'h_root' || key === 'h_hex' || key === 'h_ice' ? null : a, hitFx: true });
  return true;
}
// 스킬을 쓰는 순간의 그림. o: 스킬 처리 중에 나온 좌표들
function skillFx(id, s, ang, o) {
  if (s.j3) { j3Fx(id, s, ang, o); return; }   // v0.77 3차 스킬
  o = o || {}; const x = PS.x, y = PS.y, dx = Math.cos(ang), dy = Math.sin(ang);
  switch (id) {
    // ---- 부채꼴 ----
    case 'b_power': case 'w_smash': skPx(id, x, y, { a: ang, sc: fxScL(id, ang, s.r + 0.3) }); break;
    case 'a_stab': case 'f_combo': case 'br_barrage': { const span = (s.hits - 1) * (s.gap || 0.11) + 0.3; skPx(id, x, y, { a: ang, sc: Math.max(0.9, fxScL(id, ang, s.r + 0.4)), spd: Math.max(0.8, Math.min(1.6, (FX_ART[id].n / FX_ART[id].fps) / (span + 0.1))), follow: true }); break; }
    case 'gs_cleave': skPx('gs_cleave', x, y, { a: ang, sc: Math.max(1.5, fxScL('gs_cleave', ang, s.r)) });
      [[1.5, 0, 0.45], [2.3, 0.3, 0.5], [2.6, -0.3, 0.5], [3.4, 0, 0.72], [3.6, 0.62, 0.5], [3.6, -0.62, 0.5]].forEach(([r, w, sc], i) => { const a = ang + w; skLater(0.05 + r * 0.05, () => skPx('gs_quake', x + Math.cos(a) * r, y + Math.sin(a) * r, { sc, a: i % 2 ? Math.PI * 0.75 : null, max: 0.8, gl: true })); }); break;
    case 'gn_shotgun': skPx(id, x, y, { a: ang, sc: fxScL(id, ang, s.r), rot: true }); break;
    case 'hg_flame': for (const q of [-1, 1, 0]) skPx(id, x, y, { a: ang, aim: true, off: q * s.arc * Math.PI / 180 * 0.26, rot: 'p', loop: true, t0: q * 0.5 + 0.5, follow: true, sc: Math.max(q ? 0.7 : 0.9, fxScL(id, ang, s.r) * (q ? 0.78 : 1)), max: s.hits * s.gap + 0.12, h: 24 }); break;
    case 'kn_smite': skPx(id, x, y, { a: ang, sc: Math.max(1.1, fxScL(id, ang, s.r)), h: 2 }); skLater(0.12, () => skPx('kn_pillar', x + dx * s.r * 0.62, y + dy * s.r * 0.62, { sc: 0.85 })); break;
    // ---- 둘레 ----
    case 'w_whirl': for (let i = 0; i < s.hits; i++) skLater(i * 0.2, () => skRing('spin', PS.x, PS.y, s.r, { h: 4, follow: true, a: i % 2 ? Math.PI * 0.75 : null })); skRing('f_ring', x, y, s.r * 0.8); break;
    case 'th_flurry': for (let i = 0; i < s.hits; i++) skLater(i * (s.gap || 0.2) * 0.8, () => { skRing('th_flurry', PS.x, PS.y, s.r * (0.8 + 0.07 * i), { h: 2 + i * 6, follow: true, spd: 1.35, a: i % 2 ? Math.PI * 0.75 : null }); const a = ang + i * Math.PI / 2; skPx('a_stab', PS.x + Math.cos(a) * 0.5, PS.y + Math.sin(a) * 0.5, { a, sc: 0.8, spd: 1.6 }); }); break;
    case 'm_nova': skRing(id, x, y, s.r); break;
    case 'rg_trap': skRing(id, x, y, s.r); break;
    case 'f_kick': skPx(id, x, y, { a: ang, sc: 1.15 }); skRing('f_ring', x, y, s.r); break;
    case 'gs_quake': skRing('quake', x, y, s.r); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2, r = s.r * (i % 2 ? 0.88 : 0.68); skLater((i % 3) * 0.05, () => skPx('gs_quake', x + Math.cos(a) * r, y + Math.sin(a) * r, { sc: i % 2 ? 0.5 : 0.66, max: 0.95, a: i % 2 ? Math.PI * 0.75 : null, gl: true })); } break;
    case 'el_blizzard': { const T = s.hits * (s.gap || 0.2) + 0.7; skRing('m_nova', x, y, s.r); for (let i = 0; i < 5; i++) { const a = ang + i / 5 * Math.PI * 2; skPx('el_blizzard', x + Math.cos(a) * s.r * 0.62, y + Math.sin(a) * s.r * 0.62, { loop: true, max: T, sc: 0.95 + (i % 2) * 0.25, t0: i * 0.3, orb: { x, y, r: s.r * 0.62, a, w: 2.2 } }); } break; }
    case 'el_flame': { const T = s.hits * (s.gap || 0.2) + 0.2; skRing('el_ring', x, y, s.r, { follow: true }); skLater(T * 0.45, () => skRing('el_ring', PS.x, PS.y, s.r, { follow: true })); for (let i = 0; i < 3; i++) { const a = ang + i / 3 * Math.PI * 2; skPx('el_flame', x, y, { loop: true, max: T, sc: 0.85, t0: i * 0.4, orb: { follow: true, r: s.r * 0.6, a, w: 3.4 } }); } break; }
    case 'th_smoke': skRing(id, x, y, s.r * 0.9, { al: 0.72, dx: 17 }); break;
    case 'mk_bell': skRing(id, x, y, s.r); break;
    // ---- 돌진 · 순간이동 · 일직선 ----
    case 'w_charge': case 'br_rush': case 'kn_bash': { const k = id === 'br_rush' ? 'br_dash' : id, L = Math.max(1.2, Math.hypot(x - o.sx, y - o.sy)); skPx(k, o.sx, o.sy, { a: ang, rot: true, sc: fxScL(k, ang, L + 0.6), h: 4 }); skRing('f_ring', x, y, 1.5);
      if (id === 'br_rush') skPx('br_rush', x, y, { a: ang, sc: 1.2 }); if (id === 'kn_bash') skPx('kn_block', x, y, { a: ang, sc: 1.15, follow: true }); break; }
    case 'a_blink': skPx('a_blink', o.sx, o.sy); skPx('poof_dark', x, y, { sc: 0.9 }); skPx('a_blinkin', x, y, { a: ang, sc: 1 }); break;
    case 'as_shadow': skPx('a_blink', o.sx, o.sy); skRing('as_shadow', x, y, s.r, { h: 6 }); skLater(0.09, () => skRing('as_shadow', PS.x, PS.y, s.r * 0.85, { h: 16, a: Math.PI * 0.75 })); break;
    case 'su_tele': skPx('su_tele', o.sx, o.sy); skPx('su_tele', x, y, { sc: 1.1 }); break;
    case 'sb_thrust': skPx(id, x, y, { a: ang, rot: true, sc: fxScL(id, ang, s.len), h: 6 }); skLater(0.05, () => skPx(id, x, y, { a: ang, rot: true, sc: fxScL(id, ang, s.len * 0.75), h: 14, al: 0.7 })); break;
    case 'el_bolt': for (let i = 0; i < 6; i++) { const r = 1 + (s.len - 1) * i / 5; skLater(0.02 + i * 0.03, () => skPx('el_bolt', x + dx * r, y + dy * r, { sc: 0.72, spd: 1.35, a: i % 2 ? Math.PI * 0.75 : null })); } break;
    // ---- 투사체 (쏘는 순간) ----
    case 'gn_snipe': case 'gn_grenade': case 'hg_rocket': skPx('gn_muzzle', x, y, { a: ang, rot: true, sc: id === 'gn_snipe' ? 1.3 : 1.1 }); break;
    case 'hg_gatling': skPx(id, x, y, { a: ang, aim: true, rot: true, loop: true, follow: true, sc: 1.05, max: s.shots * s.gap }); break;
    // ---- 반격 ----
    case 'kn_counter': skPx('kn_counter', x + dx * 0.9, y + dy * 0.9, { sc: 1.25 }); skPx('kn_cut', x, y, { a: ang, sc: Math.max(1.2, fxScL('kn_cut', ang, s.r)) }); break;
    // ---- 강화 ----
    case 'nj_clone': skPx(id, x, y, { follow: true }); for (const q of [-1, 1]) skPx('poof_dark', x + q * 0.8, y - q * 0.8, { sc: 0.75 }); break;
    case 'b_heal': skPx('heal', x, y, { follow: true, sc: 0.8 }); skPx('b_heal', x + 0.45, y + 0.45, { sc: 0.8 }); break;
    default: if (s.kind === 'buff' || s.kind === 'aura') skPx(FX_ART[id] ? id : 'buff', x, y, { follow: true });
  }
}
// 떨어지는 스킬 (화살비 · 메테오 · 빙창 · 업화 낙하). t 번째 판정에 맞춰 그림을 미리 시작
function skillRainFx(id, s, tx, ty, i, at) {
  if (s.j3) { skLater(at - 0.2, () => j3RainFx(id, s, tx, ty, i)); return; }
  const M = { r_rain: 0.2, rg_storm: 0.2, el_icelance: 0.2, el_meteor: 0.42, nj_fire: 0.1 }[id]; if (M == null) return;   // 그림 안에서 땅에 닿는 시각
  const start = at - M, go = () => {
    const fl = i % 2 ? Math.PI * 0.75 : null;
    if (id === 'el_meteor') { const a = i * 2.4, r = i ? s.r * 0.42 : 0; skRing(id, tx + Math.cos(a) * r, ty + Math.sin(a) * r, s.r * 0.85, { t0: Math.max(0, -start), a: fl }); }
    else if (id === 'nj_fire') { skRing(id, tx, ty, s.r * 0.6, { t0: Math.max(0, -start), max: 1.05 }); skRing('el_ring', tx, ty, s.r, { t0: 0.05 }); }
    else skRing(id, tx, ty, s.r, { t0: Math.max(0, -start), a: fl });
  };
  skLater(start, go);
}
// 지금 직업이 쓰는 시트만 불러옴 (전부 올리면 메모리를 수백 MB 쓰므로)
const SKFX_COMMON = ['slash', 'slash_gold', 'slash_mob', 'spin', 'hit', 'crit', 'zap', 'poof', 'poof_dark', 'boom', 'quake', 'heal', 'buff', 'levelup', 'f_ring'];
const SKFX_ALSO = { gs_cleave: ['gs_quake'], th_flurry: ['a_stab'], el_blizzard: ['m_nova'], el_flame: ['el_ring'], nj_fire: ['el_ring'], br_rush: ['br_dash'], kn_bash: ['kn_block'], kn_guard: ['kn_block'], kn_counter: ['kn_cut'], kn_smite: ['kn_pillar'], a_blink: ['a_blinkin'], as_shadow: ['a_blink'], el_storm: ['el_bolt'], gn_snipe: ['gn_muzzle'], gn_grenade: ['gn_muzzle'], hg_rocket: ['gn_muzzle', 'hg_boom'], hg_gatling: ['p_bullet'], su_wolf: ['su_claw'], su_golem: ['gs_quake'], su_salamander: ['su_sala', 'm_fire', 'h_fire'], kn_aura_war: ['kn_floor_war'], kn_aura_iron: ['kn_floor_iron'], kn_aura_life: ['kn_floor_life'] };
function skFxKeys(cls) {
  const S = new Set(SKFX_COMMON); const add = k => { if (k && FX_ART[k]) S.add(k); };
  for (const id of usableSkills(cls)) { add(id); add(SKFX_HIT[id]); if (SKFX_PROJ[id]) add(SKFX_PROJ[id][0]); (SKFX_ALSO[id] || []).forEach(add); }
  (J3_FX[cls] || []).forEach(add);
  add('p_arrow'); add('p_bolt'); add('p_bullet'); return S;
}
let SKFX_CLS = null;
function skFxPreload() { if (!P || SKFX_CLS === P.cls) return; SKFX_CLS = P.cls; const keep = skFxKeys(P.cls); for (const k in FX_IMG) if (!keep.has(k)) delete FX_IMG[k]; for (const k of keep) fxImg(k); }
// 계속 켜져 있는 것: 나이트 오라 바닥 문양 · 방패 막기 구슬
function drawSkFloor() {
  if (!P || PS.dead) return;
  for (const k of ['war', 'iron', 'life']) if (P.buffs['kn_aura_' + k]) drawPx({ key: 'kn_floor_' + k, x: PS.x, y: PS.y, t: G.time, max: 1e9, loop: true, sc: 0.95, al: 0.5 });
  j3DrawFloor();
}
function drawSkBody() { j3DrawBody(); if (P && !PS.dead && PS.guardT > 0) drawPx({ key: 'kn_guard', x: PS.x, y: PS.y, t: G.time, max: 1e9, loop: true, sc: 0.95, al: 0.35 + 0.6 * guardPow() }); }
// 번개: 도트 느낌의 세 겹 줄기 + 잔가지 (0.05초마다 새로 갈라짐)
function drawBolt(f, k) {
  const a = W2S(f.x1, f.y1), b = W2S(f.x2, f.y2), ay = a[1] - 30, by = b[1] - 26, L = Math.hypot(b[0] - a[0], by - ay), n = Math.max(3, Math.round(L / 22)); if (f.sd == null) f.sd = Math.random() * 1e3;
  const st = Math.floor(f.t / 0.05), rnd = i => { const v = Math.sin((i + 1) * 12.9898 + (f.sd + st * 7.7) * 78.233) * 43758.5453; return v - Math.floor(v); };
  const nx = -(by - ay) / (L || 1), ny = (b[0] - a[0]) / (L || 1), q = 2, sn = v => Math.round(v / q) * q, pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n, o = i && i < n ? (rnd(i) - 0.5) * 30 : 0; pts.push([sn(a[0] + (b[0] - a[0]) * u + nx * o), sn(ay + (by - ay) * u + ny * o)]); }
  const br = []; for (let i = 1; i < n; i++) if (rnd(i + 50) < 0.55) { const s = rnd(i + 70) < 0.5 ? -1 : 1, p0 = pts[i], p1 = [p0[0] + (b[0] - a[0]) / n * 0.5 + nx * s * 16, p0[1] + (by - ay) / n * 0.5 + ny * s * 16]; br.push([p0, p1, [p1[0] + (rnd(i + 90) - 0.3) * 14, p1[1] + (rnd(i + 110) - 0.3) * 14]]); }
  const path = l => { ctx.beginPath(); l.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
  ctx.save(); ctx.lineJoin = 'miter'; ctx.lineCap = 'butt'; const al = (1 - k * k) * fxAlpha();
  for (const [w, c, m] of [[12, f.c0 || '#2550d0', 0.3], [6, f.c1 || '#3f8cff', 0.85], [2.5, '#ffffff', 1]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.globalAlpha = al * m; path(pts); if (w < 12) { ctx.lineWidth = w * 0.55; br.forEach(path); } }
  ctx.restore(); ctx.globalAlpha = 1;
}
function fxAlpha() { return (SET.fxAlpha == null ? 100 : SET.fxAlpha) / 100; }
