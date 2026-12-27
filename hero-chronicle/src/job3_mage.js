// ---------- v0.78 J-2 3차 전직 마법사 계열: 소서리스 · 배틀메이지 · 네크로맨서 · 컨버전시 (공통 틀은 job3.js) ----------
// ---- 소서리스: 원소 구슬 ----
const J3_ELEM = { m_fire: 'f', el_meteor: 'f', el_flame: 'f', sc_army: 'f', m_nova: 'i', el_blizzard: 'i', el_icelance: 'i', sc_iceage: 'i', m_chain: 'z', el_storm: 'z', el_bolt: 'z', sc_net: 'z', sc_rain: '*', sc_end: 'all' };
const J3_EL = { f: 'fire', i: 'frost', z: 'bolt' }, J3_ELS = ['f', 'i', 'z'];
function j3Orb(S, e) { if (S.o[e]) return; S.o[e] = G.time + 0.001; S.g = J3_ELS.filter(k => S.o[k]).length; if (S.g === 3) sfx('buff'); }
function j3Any(id, s, mult) {   // 모든 스킬이 거치는 곳 (1 · 2차 스킬 포함): 구슬 · 범위
  if (j3Fi()) return j3fAny(id, s, mult); if (j3Sh()) return j3sAny(id, s, mult); if (!j3Is('sorceress') || !J3_ELEM[id]) return { s, mult };
  const S = j3S(); S.o = S.o || {}; let w = 1 + pv('sc_p_sky');
  if (S.g >= 3) { w *= 1.3; mult *= 1.3; S.o = {}; S.g = 0; addText(PS.x, PS.y - 1, '원소 순환!', '#d9b8ff', true); skRing('sc_floor', PS.x, PS.y, 2.2, { max: 0.8, loop: true }); }
  if (w > 1) { s = Object.assign({}, s); for (const k of ['r', 'boom', 'w']) if (s[k]) s[k] *= w; }
  const e = J3_ELEM[id];
  if (e === 'all') J3_ELS.forEach(k => j3Orb(S, k));
  else if (e === '*') { const first = J3_ELS.find(k => !S.o[k]) || 'f'; S.first = first; j3Orb(S, first); }
  else j3Orb(S, e);
  return { s, mult };
}
function j3Drop(e, x, y, r, at, i) {   // 원소 하나가 떨어지는 그림. at 초 뒤에 땅에 닿음
  const [k, M] = { f: ['el_meteor', 0.42], i: ['el_icelance', 0.2], z: ['el_bolt', 0.04] }[e], a = i % 2 ? Math.PI * 0.75 : null, t0 = Math.max(0, M - at);
  skLater(at - M, () => { if (e === 'z') { skPx(k, x, y, { sc: 0.55 + r * 0.16, t0, a }); skRing('f_ring', x, y, r * 0.7); } else skRing(k, x, y, r, { t0, a }); });
}
// ---- 배틀메이지 ----
function j3Near(m) { return Math.hypot(m.x - PS.x, m.y - PS.y) <= 3 + mobHurt(m); }
function bmBack(id, go) {   // v0.83 섬광 접근: 2초 안이면 원래 자리로. go 가 없으면 되는지만
  if (id !== 'bm_flash' || !j3Is('battlemage')) return false; const S = j3S(), b = S.back; if (!b || G.time > b.t || b.map !== G.map.id) return false; if (!go) return true;
  S.back = null; if (G.map.isBlocked(b.x, b.y)) return true; skPx('bm_blink', PS.x, PS.y); addFx({ k: 'trail', x1: PS.x, y1: PS.y, x2: b.x, y2: b.y, col: '#7fc4ff', max: 0.3 }); PS.x = b.x; PS.y = b.y; PS.target = null; skPx('bm_blink', b.x, b.y, { sc: 1.1 }); sfx('teleport'); addText(PS.x, PS.y - 1, '제자리로', '#9fd0ff', true);
  PS.cds.bm_flash = Math.max(0, PS.cds.bm_flash || 0) + b.cd * 0.5; return true;
}
// ---- 네크로맨서: 시체 · 군대 ----
function ncGate() { return j3Is('necromancer') && !!PS.j3 && PS.j3.zones.some(z => z.k === 'gate'); }
const NC_MAX = 5, NC_LIFE = 40, NC_CORPSE = 12;
function allyDef(a) { return a.D || ALLY_DEF[a.kind]; }
function ncArmy() { return G.allies.filter(a => a.undead && !a.dead); }
function ncCorpses() { const S = j3S(); return S.dead || (S.dead = []); }
function ncDie(mob) {   // 쓰러진 몬스터를 시체로 적어 둠
  j3Add(1); const d = mob.d, art = d.art || mob.type; if (d.boss || d.named || d.still || typeof MOB_SPR === 'undefined' || !MOB_SPR[art] || !MOB_ART[art + '_base']) return;
  const L = ncCorpses(); L.push({ x: mob.x, y: mob.y, art, name: d.name, size: Math.min(1.35, mob.size * (G.map.mobScale || 1)), shape: d.shape, t: NC_CORPSE, map: G.map.id }); if (L.length > 10) L.shift();
}
function ncTake(x, y, range) { const L = ncCorpses(); let b = null, bs = range; for (const c of L) { const q = Math.hypot(c.x - x, c.y - y); if (q < bs) { bs = q; b = c; } } return b; }
function ncRaise(c) {
  const hp = Math.round(P.d.hpFull * 0.4 * (1 + pv('nc_p_friend'))), k = c || { art: 'helspear', name: '해골 병사', size: 0.85, x: PS.x + rand(-1.2, 1.2), y: PS.y + rand(-1.2, 1.2), shape: 'human' };
  const a = { kind: 'undead', undead: true, sk: 'nc_raise', D: { name: k.name, spd: 3.6, range: 1.0, cd: 1.2, size: k.size }, d: { art: k.art, size: k.size, shape: 'ally', name: k.name, glow: '#46bd98', tint: 'rgba(20,74,66,.42)' }, type: 'undead', x: k.x, y: k.y, face: PS.face, anim: 0, seed: Math.random(), size: k.size, atkT: 0, wind: 0, cd: 0.5, life: NC_LIFE, hp, maxHp: hp };
  if (G.map.isBlocked(a.x, a.y)) { a.x = PS.x; a.y = PS.y; } G.allies.push(a); skPx('nc_rise', a.x, a.y, { sc: 0.75 }); return a;
}
// ---- 컨버전시: 융합 ----
const CV_COL = { wolf: '#8ff0d8', golem: '#d8b06c', salamander: '#ff8a3c' }, CV_FLAME = { wolf: 'cv_flame_w', golem: 'cv_flame_g', salamander: 'cv_flame_s' };
function cvSpirits() { return G.allies.filter(a => !a.undead && !a.ward && !a.dead); }
function cvHas(k) { if (!j3Is('converge')) return false; return !!P.buffs.cv_one || !!(PS.j3 && PS.j3.fuse === k); }
function cvFused() { return j3Is('converge') && !!(P.buffs.cv_one || (PS.j3 && PS.j3.fuse)); }
function cvBack(a) { a.x = PS.x + rand(-1, 1); a.y = PS.y + rand(-1, 1); if (G.map.isBlocked(a.x, a.y)) { a.x = PS.x; a.y = PS.y; } a.wind = 0; a.cd = 0.4; G.allies.push(a); skPx({ wolf: 'su_wolf', golem: 'su_golem', salamander: 'su_sala' }[a.kind], a.x, a.y, { sc: 0.7 }); }
function cvUnfuse(silent) {
  const S = j3S(); if (!S.fuse) return; const k = S.fuse; S.fuse = null; delete P.buffs['cv_f_' + k]; if (S.body && !P.buffs.cv_one) cvBack(S.body); else if (S.body) (S.stow = S.stow || []).push(S.body); S.body = null;
  recalc(); if (P.hp > P.d.maxHp) P.hp = P.d.maxHp; if (!silent) { toast(`☯️ ${ALLY_DEF[k].name}와(과) 떨어졌다`, '', 1200); sfx('teleport'); }
}
function cvFuse() {
  const S = j3S(); if (S.fuse) { cvUnfuse(); PS.j3cd = 1; return; }
  if (P.buffs.cv_one) return;
  const L = cvSpirits(); if (!L.length) { toast('☯️ 합칠 정령이 없습니다 — 먼저 정령을 부르세요', 'warn', 1500); sfx('nope'); return; }
  if (S.g < J3_ID.converge.need) { toast(`☯️ 융합 — 게이지 ${J3_ID.converge.need} 필요 (지금 ${Math.floor(S.g)})`, 'warn', 1200); sfx('nope'); return; }
  const w = aimPoint(), a = L.slice().sort((p, q) => Math.hypot(p.x - w.x, p.y - w.y) - Math.hypot(q.x - w.x, q.y - w.y))[0];
  G.allies = G.allies.filter(o => o !== a); a.wind = 0; a.onWind = null; S.body = a; S.fuse = a.kind; PS.j3cd = 1; recalc();
  addFx({ k: 'trail', x1: a.x, y1: a.y, x2: PS.x, y2: PS.y, col: CV_COL[a.kind], max: 0.3 }); skPx('cv_burst', PS.x, PS.y, { sc: 0.8, follow: true }); skRing('cv_floor', PS.x, PS.y, 2, { loop: true, max: 0.8 }); j3Sfx('cv_v', 'summon'); addText(PS.x, PS.y - 1, a.d.name + ' 융합!', CV_COL[a.kind], true);
}

// ---- 공통 틀이 부르는 곳 ----
function j3mTaken(dmg) {   // 받는 피해. 0 이면 다 막음
  const S = j3S(), c = P.cls;
  if (c === 'battlemage') {
    dmg *= 1 - 0.015 * S.g;
    if (P.buffs.bm_armor && P.mp > 0) { const v = Math.min(P.mp, dmg * 0.2); P.mp -= v; dmg -= v; }
  } else if (c === 'necromancer') {
    for (const z of S.zones) if (z.k === 'wall') { const rx = PS.x - z.x, ry = PS.y - z.y, n = rx * Math.cos(z.a) + ry * Math.sin(z.a), t = -rx * Math.sin(z.a) + ry * Math.cos(z.a); if (n < 0.3 && n > -5 && Math.abs(t) < z.r + 0.8) { dmg *= 0.85; break; } }
  } else if (c === 'converge') {
    if (cvHas('golem')) dmg *= 0.75;
    if (S.sh > 0 && P.buffs.cv_heart) { const v = Math.min(S.sh, dmg); S.sh -= v; dmg -= v; if (S.sh < 1) { S.sh = 0; delete P.buffs.cv_heart; } if (dmg < 1) { addText(PS.x, PS.y, '보호막', '#8ff0d8'); return 0; } }
  }
  return Math.max(1, Math.round(dmg));
}
function j3mDmg(mob, opts) {
  const S = j3S(), c = P.cls;
  if (c === 'battlemage') return opts.type === 'phys' ? 1 : (1 + 0.02 * S.g) * (j3Near(mob) ? 1 + pv('bm_p_near') : 1);
  if (c === 'converge') return cvFused() ? (1 + pv('cv_p_bond')) * (cvHas('salamander') ? 1.2 : 1) : 1;
  return 1;
}
function j3mOnHit(mob, dmg, opts) {   // 동료가 때린 것도 들어옴
  const S = j3S(), c = P.cls; if (opts.dot) return;
  if (c === 'battlemage') { if (!opts.ally && j3Near(mob) && !(G.time - (S.hitT == null ? -9 : S.hitT) < 0.4)) { S.hitT = G.time; j3Add(1); } }
  else if (c === 'necromancer') {
    if (mob.d.boss || mob.d.named) { S.soul = (S.soul || 0) + dmg / mob.maxHp / 0.04; if (S.soul >= 1) { const n = Math.floor(S.soul); S.soul -= n; j3Add(n); } }
    if (opts.sk === 'nc_arrow') S.focus = mob;
  } else if (c === 'converge') { if (opts.ally && !opts.ally.undead && !cvFused() && S.allyT !== G.time) { S.allyT = G.time; j3Add(1); } }
}
function j3mUpdate(dt) {
  const S = j3S(), c = P.cls;
  if (c === 'sorceress') {
    if (P.buffs.sc_flow) { S.v = true; for (const k in PS.cds) if (PS.cds[k] > 0) PS.cds[k] -= dt; } else S.v = false;
  } else if (c === 'battlemage') {
    if (P.buffs.bm_armor || !S.g || G.mobs.some(m => !m.dead && m.hp > 0 && j3Near(m))) S.dec = 0;
    else { S.dec = (S.dec || 0) + dt; if (S.dec >= 2) { S.dec = 0; S.g = Math.max(0, S.g - 1); } }
  } else if (c === 'necromancer') {
    if (S.dead) { for (const q of S.dead) { q.t -= dt; if (q.map !== G.map.id) q.t = 0; } S.dead = S.dead.filter(q => q.t > 0); }
    if (S.focus && (S.focus.dead || S.focus.hp <= 0)) S.focus = null;
    for (const z of S.zones) if (z.k === 'wall') ncWallTick(z, dt);
  } else if (c === 'converge') {
    for (const k in CV_COL) if (S.fuse !== k) delete P.buffs['cv_f_' + k];   // 저장을 다시 열었을 때 남은 표시
    if (S.oneOn && !P.buffs.cv_one) { S.oneOn = false; const L = S.stow || []; S.stow = null; for (const a of L) cvBack(a); recalc(); if (P.hp > P.d.maxHp) P.hp = P.d.maxHp; }
    if (S.fuse) {
      if (!S.oneOn) S.g = Math.max(0, S.g - 3 * dt); P.buffs['cv_f_' + S.fuse] = { t: S.g / 3 + 0.2, max: 33.3 }; if (S.g <= 0) cvUnfuse();
    } else if (!S.oneOn && cvSpirits().length) j3Add(2 * dt);
  }
}
function ncWallTick(z, dt) {
  const nx = Math.cos(z.a), ny = Math.sin(z.a), at = (x, y) => { const rx = x - z.x, ry = y - z.y; return [rx * nx + ry * ny, -rx * ny + ry * nx]; };
  for (const p of G.projs) { if (p.from !== 'm' || p.size < 0) continue; const [n0, t0] = at(p.x, p.y), [n1] = at(p.x + p.vx * dt, p.y + p.vy * dt); if (Math.abs(t0) < z.r && (Math.abs(n0) < 0.35 || n0 * n1 <= 0)) { p.ttl = 0; addPx('poof', p.x, p.y, { sc: 0.4 }); } }
  for (const m of G.mobs) { if (m.dead || m.d.boss || m.d.named || m.d.still) continue; const [n, t] = at(m.x, m.y), R = 0.45 + mobRadius(m); if (Math.abs(t) > z.r || Math.abs(n) >= R) continue; const v = Math.min(R - Math.abs(n), 6 * dt) * (n >= -0.1 ? 1 : -1); tryMove(m, nx * v, ny * v, mobRadius(m) * 0.6); }   // 벽 앞쪽으로 밀려남
}
function j3AllyMul(a) {   // 동료 한 대의 배율
  if (a.undead) return skillMult(SKILLS.nc_raise, P.skills.nc_raise || 1) / NC_MAX * a.D.cd * (1 + pv('nc_p_friend')) * (1 + buffSum('allyAtk'));
  return j3Is('converge') && !cvFused() ? 1.15 : 1;
}
function j3AllyAspd() { return ncGate() ? 0.3 : 0; }
function j3mPre(id, s) {   // 쓸 수 없는 때: MP · 재사용을 쓰기 전에 멈춤
  const no = t => { if (!(typeof IA !== 'undefined' && IA.on)) { toast(t, 'warn', 1400); sfx('nope'); } return false; };
  if (s.kind === 'summon' && j3Is('converge') && (P.buffs.cv_one || (PS.j3 && PS.j3.fuse === s.ally))) return no('☯️ 지금 나와 합쳐져 있는 정령입니다');
  if (id === 'nc_raise') { const n = ncArmy().length; if (n >= NC_MAX) return no('🧟 동료가 이미 다섯입니다'); if (n && j3S().g < 2) return no('🧟 영혼 2가 필요합니다'); }
  if (id === 'nc_corpse' && !ncBlastAt()) return no('💥 터뜨릴 시체도 동료도 가까이 없습니다');
  if (id === 'cv_heart' && !cvSpirits().length && !j3S().body) return no('💞 HP를 나눠 줄 정령이 없습니다');
  if (id === 'cv_trio' && !cvSpirits().length) return no('🎶 함께 공격할 정령이 없습니다');
  if (id === 'cv_one' && P.buffs.cv_one) return false;
  return true;
}
function j3AutoOk(id, m, isBoss, d) {   // 자동전투: 지금 쓸 만한가
  const s = SKILLS[id]; if (!j3On()) return true; if (j3Ar()) return j3aAutoOk(id, m, isBoss, d); if (j3Fi()) return j3fAutoOk(id, m, isBoss, d); if (j3Sh()) return j3sAutoOk(id, m, isBoss, d);
  if (s.kind === 'summon' && id !== 'nc_raise') return !(j3Is('converge') && (P.buffs.cv_one || (PS.j3 && PS.j3.fuse === s.ally)));
  if (id === 'lc_charge') return lcStage() >= 3;
  if (id === 'nc_raise') { const n = ncArmy().length; return n < NC_MAX && (!n || j3S().g >= 2); }
  if (id === 'nc_corpse') return !!ncTake(m.x, m.y, 3.4) || ncArmy().length >= 4;
  if (id === 'cv_heart') return P.hp < P.d.maxHp * 0.7 && j3mPre(id, s);
  if (id === 'cv_trio') return cvSpirits().length > 0;
  return true;
}
function j3Range(s) { if (s === SKILLS.cv_fist) return cvHas('wolf') || cvHas('golem') ? 2.9 : null; return null; }
function ncBlastAt() { const [x, y] = j3Spot(SKILLS.nc_corpse.range), c = ncTake(x, y, 3.5); if (c) return { c, x: c.x, y: c.y }; let b = null, bs = 9; for (const a of ncArmy()) { const q = Math.hypot(a.x - x, a.y - y); if (q < bs) { bs = q; b = a; } } return b ? { a: b, x: b.x, y: b.y } : null; }

function j3mCast(id, s, lv, ang, mult) {
  const S = j3S(), type = 'mag', hit = (m, k, o) => damageMob(m, k, Object.assign({ type, sk: id, noKnock: true }, o || {}));
  switch (id) {
    // ---- 소서리스 ----
    case 'sc_rain': { const [x, y] = j3Spot(s.range), f = S.first || 'f', ord = [f, ...J3_ELS.filter(e => e !== f)]; addFx({ k: 'mark', x, y, r: s.r, col: s.col, max: s.ticks * s.gap + 0.3 }); sfx('magic');
      for (let i = 0; i < s.ticks; i++) { const e = ord[i % 3], a = i * 2.4 + ang, q = i ? s.r * 0.45 : 0, at = 0.25 + i * s.gap; j3Drop(e, x + Math.cos(a) * q, y + Math.sin(a) * q, s.r * 0.72, at, i); j3Later(at, () => { if (e === 'f') G.shake = Math.max(G.shake, 3); for (const m of mobsAround(x, y, s.r)) hit(m, mult, { el: J3_EL[e] }); sfx(e === 'f' ? 'boom' : e === 'i' ? 'ice' : 'zap'); }); } return null; }
    case 'sc_army': { const [x, y] = j3Spot(s.range); addFx({ k: 'mark', x, y, r: s.r, col: s.col, max: s.ticks * s.gap + 0.5 }); sfx('fire');
      for (let i = 0; i < s.ticks; i++) { const a = i / s.ticks * 6.283 * 2 + ang, q = s.r * 0.55, at = 0.4 + i * s.gap, px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; j3Drop('f', px, py, s.r * 0.6, at, i); j3Later(at, () => { skRing('boom', px, py, s.r * 0.55); G.shake = Math.max(G.shake, 5); for (const m of mobsAround(x, y, s.r)) hit(m, mult, { el: 'fire' }); sfx('boom'); }); } return null; }
    case 'sc_iceage': { const x = PS.x, y = PS.y; skRing('m_nova', x, y, s.r); sfx('ice');
      for (let i = 0; i < s.hits; i++) { const R = s.r * [0.45, 0.72, 1][i]; j3Later(0.05 + i * s.gap, () => { for (let j = 0; j < 4 + i * 2; j++) { const a = j / (4 + i * 2) * 6.283 + i * 0.4; const lf = Math.cos(a) - Math.sin(a) < 0; skPx('sc_spikes', x + Math.cos(a) * R * 0.72, y + Math.sin(a) * R * 0.72, { a: lf ? Math.PI * 0.75 : null, sc: 0.36 + 0.07 * i, spd: 1.5 }); } if (i) skRing('m_nova', x, y, R, { spd: 1.3 }); }); j3Later(0.18 + i * s.gap, () => { G.shake = Math.max(G.shake, 4); sfx('ice'); for (const m of mobsAround(x, y, s.r)) hit(m, mult, { el: 'frost' }); }); } return null; }
    case 'sc_net': skPx('sc_clap', PS.x, PS.y, { sc: 0.75, spd: 1.2 }); return { s, mult };
    case 'sc_end': { const T = s.hits * s.gap + 0.4; skRing('sc_floor', PS.x, PS.y, s.r * 0.55, { loop: true, max: T, follow: true, al: 0.7 }); for (let i = 0; i < 4; i++) skPx('sc_cloud', PS.x, PS.y, { loop: true, max: T, t0: i * 0.7, sc: 1.15, h: 46, al: 0.85, orb: { follow: true, r: 4.2, a: i / 4 * 6.283 + 0.4, w: 0.35 } }); j3Sfx('sc_ult', 'enrage');
      for (let i = 0; i < s.hits; i++) { const at = 0.45 + i * s.gap; j3Later(Math.max(0, at - 0.42), () => { const L = mobsAround(PS.x, PS.y, s.r); for (let j = 0; j < 3; j++) { const m = L.length ? L[Math.floor(Math.random() * L.length)] : null, a = Math.random() * 6.283, q = 1.5 + Math.random() * (s.r * 0.6 - 1.5), x = m && j < 2 ? m.x + rand(-0.6, 0.6) : PS.x + Math.cos(a) * q, y = m && j < 2 ? m.y + rand(-0.6, 0.6) : PS.y + Math.sin(a) * q; j3Drop(J3_ELS[(i + j) % 3], x, y, 2.1, 0.42, i + j); } });
        j3Later(at, () => { G.shake = Math.max(G.shake, 5); sfx(['boom', 'ice', 'zap'][i % 3]); for (const m of mobsAround(PS.x, PS.y, s.r)) hit(m, mult, { el: J3_EL[J3_ELS[i % 3]] }); }); } return null; }
    // ---- 배틀메이지 ----
    case 'bm_flurry': PS.swing = s.hits * s.gap; for (let i = 0; i < s.hits; i++) j3Later(i * s.gap, () => { const a = j3Aim(); PS.face = a; if (i % 2 === 0) skPx(i % 4 ? 'a_blinkin' : 'bm_flurry', PS.x, PS.y, { a: a + (i % 4 ? 0.3 : -0.2), sc: 1.35, spd: 1.7, follow: true, h: 2 + (i % 3) * 7 }); for (const m of mobsInCone(s.r, s.arc, a)) hit(m, mult); sfx('swing'); }); return null;
    case 'bm_flash': { const [ax, ay] = j3Spot(s.dist); let t = null, bs = 2.4; for (const m of G.mobs) { if (m.dead || m.hp <= 0) continue; const q = Math.hypot(m.x - ax, m.y - ay) - mobHurt(m); if (q < bs && Math.hypot(m.x - PS.x, m.y - PS.y) < s.dist + 1.5 + mobHurt(m)) { bs = q; t = m; } }
      const bx = PS.x, by = PS.y, base = t ? [t.x, t.y] : [ax, ay], a0 = Math.atan2(base[1] - by, base[0] - bx), D = Math.hypot(base[0] - bx, base[1] - by); let L = t ? Math.max(0, D - mobRadius(t) - 0.75) : D; while (L > 0 && G.map.isBlocked(bx + Math.cos(a0) * L, by + Math.sin(a0) * L)) L -= 0.2; if (L > 0) { PS.x = bx + Math.cos(a0) * L; PS.y = by + Math.sin(a0) * L; } PS.face = a0; PS.target = null; S.back = { x: bx, y: by, t: G.time + s.back, map: G.map.id, cd: PS.cds[id] };
      skPx('bm_blink', bx, by); skPx('bm_blink', PS.x, PS.y, { sc: 1.1 }); sfx('teleport'); for (let i = 0; i < s.hits; i++) j3Later(0.05 + i * s.gap, () => { skRing('bm_plasma', PS.x + Math.cos(a0) * 0.5, PS.y + Math.sin(a0) * 0.5, s.r * (0.7 + 0.15 * i), { h: 22, spd: 1.6 }); G.shake = Math.max(G.shake, 3); sfx('zap'); for (const m of mobsAround(PS.x, PS.y, s.r)) hit(m, mult); }); return null; }
    case 'bm_saw': { const T = s.hits * s.gap; ['bm_saw_f', 'bm_saw_i', 'bm_saw_z'].forEach((k, i) => skPx(k, PS.x, PS.y, { loop: true, max: T, sc: 0.95, h: 16, orb: { follow: true, r: s.r * 0.72, a: i / 3 * 6.283, w: -6 } })); sfx('shuriken');
      for (let i = 0; i < s.hits; i++) j3Later(i * s.gap, () => { if (!j3Is('battlemage')) return; const L = mobsAround(PS.x, PS.y, s.r); for (const m of L) hit(m, mult); if (L.length && i % 3 === 0) sfx('shuriken'); }); return null; }
    case 'bm_sing': { const [x, y] = j3Spot(s.range), T = s.ticks * s.gap; addFx({ k: 'mark', x, y, r: s.r, col: s.col, max: T + 0.4 }); skPx('bm_implode', x, y, { sc: fxScR('bm_implode', s.r), h: 30 }); skLater(0.2, () => skPx('bm_hole', x, y, { loop: true, max: T + 0.15, sc: fxScR('bm_hole', s.r * 1.05), h: -62 })); j3Sfx('bm_ult', 'magic');
      for (let i = 0; i < s.ticks; i++) j3Later(0.3 + i * s.gap, () => { if (i % 3 === 0) { const a = i * 2.1; skPx('bm_plasma', x + Math.cos(a) * s.r * 0.4, y + Math.sin(a) * s.r * 0.4, { sc: 0.5, h: 26, spd: 1.6 }); sfx('zap'); } G.shake = Math.max(G.shake, 2); for (const m of mobsAround(x, y, s.r)) hit(m, mult); });
      skLater(0.3 + T, () => { skRing('bm_plasma', x, y, s.r * 1.15, { h: 26 }); G.shake = Math.max(G.shake, 7); sfx('boom'); }); return null; }
    // ---- 네크로맨서 ----
    case 'nc_raise': { let n = 0; while (ncArmy().length < NC_MAX) { if (S.g >= 2) S.g -= 2; else if (ncArmy().length) break; const c = ncTake(PS.x, PS.y, 9); if (c) S.dead = S.dead.filter(q => q !== c); ncRaise(c); n++; } if (n) { j3Sfx('nc_raise', 'summon'); addText(PS.x, PS.y - 1, `되살아난 동료 ${ncArmy().length}`, '#93ecc0', true); } return null; }
    case 'nc_corpse': { const b = ncBlastAt(); if (!b) return null; if (b.c) S.dead = S.dead.filter(q => q !== b.c); else G.allies = G.allies.filter(a => a !== b.a); skRing('nc_burst', b.x, b.y, s.r, { spd: 1.8 }); skRing('f_ring', b.x, b.y, s.r); G.shake = Math.max(G.shake, 5); sfx('boom'); for (const m of mobsAround(b.x, b.y, s.r)) hit(m, mult); return null; }
    case 'nc_wall': { const [x, y] = j3Spot(s.range); S.zones = S.zones.filter(z => z.k !== 'wall'); S.zones.push({ k: 'wall', x, y, a: ang, r: s.r, t: s.dur, max: s.dur, map: G.map.id }); for (let i = -3; i <= 3; i++) { const q = i / 3 * s.r; skLater(Math.abs(i) * 0.03, () => skPx('nc_bone', x - Math.sin(ang) * q, y + Math.cos(ang) * q, { sc: 0.5 + 0.08 * (i & 1), t0: 0.12, spd: 1, a: i % 2 ? Math.PI * 0.75 : null })); } G.shake = Math.max(G.shake, 3); sfx('boom'); return null; }
    case 'nc_gate': { const [x, y] = j3Spot(s.range), T = s.ticks * s.gap; S.zones.push({ k: 'gate', x, y, r: s.r, t: T, max: T, map: G.map.id }); skPx('nc_rise', x, y, { sc: 1.6 }); j3Sfx('nc_ult', 'enrage'); const map = G.map.id;
      for (let i = 0; i < s.ticks; i++) j3Later(0.5 + i * s.gap, () => { if (G.map.id !== map) return; const L = mobsAround(x, y, s.r); for (let j = 0; j < 4; j++) { const m = L[j], a = j * 1.57 + i; skPx('nc_hands', m ? m.x : x + Math.cos(a) * s.r * 0.6, m ? m.y : y + Math.sin(a) * s.r * 0.6, { sc: 0.8, t0: 0.25, spd: 1.5 }); } G.shake = Math.max(G.shake, 2); sfx('whoosh'); for (const m of L) hit(m, mult); }); return null; }
    // ---- 컨버전시 ----
    case 'cv_fist': {
      const one = !!P.buffs.cv_one, k = one ? 'one' : S.fuse; if (cvHas('wolf')) PS.cds[id] *= 0.8;
      if (k === 'wolf') { for (let i = 0; i < s.hits; i++) j3Later(i * s.gap, () => { const a = j3Aim(); PS.face = a; PS.swing = 0.25; skPx('su_claw', PS.x + Math.cos(a) * 0.7, PS.y + Math.sin(a) * 0.7, { a: a + (i - 1) * 0.35, sc: 1.6, h: 4 + i * 5 }); for (const m of mobsInCone(s.r, 120, a)) hit(m, mult); sfx('swing'); }); return null; }
      if (k === 'golem' || one) { const r = one ? s.r * 1.25 : s.r; for (let i = 0; i < s.hits; i++) j3Later(0.04 + i * s.gap * 1.3, () => { PS.swing = 0.25; skRing('ds_slam', PS.x, PS.y, r * (0.75 + 0.12 * i), { al: 0.85 }); if (one) { skPx('su_claw', PS.x, PS.y, { a: PS.face + i * 2.1, sc: 1.7, h: 8 }); skRing('el_ring', PS.x, PS.y, r, { al: 0.7 }); } G.shake = Math.max(G.shake, 3); for (const m of mobsAround(PS.x, PS.y, r)) hit(m, mult); sfx('boom'); }); return null; }
      const fire = k === 'salamander'; for (let i = 0; i < s.hits; i++) j3Later(i * s.gap, () => { const a = j3Aim(); PS.face = a; PS.swing = 0.2; shoot(a, s.speed, mult, { type, sk: id, size: 0.34, color: fire ? '#ff8a2e' : '#8ff0d8', boom: fire ? 1.6 : 0, fire, px: fire ? ['m_fire', 0.95] : ['cv_orb', 1] }); sfx(fire ? 'fire' : 'magic'); }); return null;
    }
    case 'cv_rush': { const sx = PS.x, sy = PS.y, ap = aimPoint(); j3Step(ang, Math.min(s.dist, Math.max(1.5, Math.hypot(ap.x - sx, ap.y - sy)))); const L = Math.max(1.2, Math.hypot(PS.x - sx, PS.y - sy)); for (const [h, al] of [[6, 1], [16, 0.7]]) skPx('cv_thrust', sx, sy, { a: ang, rot: true, sc: fxScL('w_charge', ang, L + 0.8), h, al }); sfx('dash');
      j3Later(0.1, () => { skRing('cv_burst', PS.x, PS.y, s.blast, { h: 8 }); if (cvHas('golem')) skRing('ds_slam', PS.x, PS.y, s.blast); if (cvHas('salamander')) skRing('boom', PS.x, PS.y, s.blast); if (cvHas('wolf')) skPx('su_claw', PS.x, PS.y, { a: ang, sc: 1.8, h: 8 }); G.shake = Math.max(G.shake, 5); sfx('boom'); for (const m of mobsAround(PS.x, PS.y, s.blast)) hit(m, mult); }); return null; }
    case 'cv_heart': { let v = 0; for (const a of cvSpirits().concat(S.body || [], S.stow || [])) { const q = a.hp * 0.5; a.hp -= q; v += q; if (!a.undead && G.allies.includes(a)) addFx({ k: 'trail', x1: a.x, y1: a.y, x2: PS.x, y2: PS.y, col: '#8ff0d8', max: 0.35 }); } S.sh = v * (1 + 0.02 * (lv - 1)); P.buffs[id] = { t: s.dur, max: s.dur }; skPx('cv_heart', PS.x, PS.y, { follow: true }); toast(`💞 보호막 ${Math.round(S.sh).toLocaleString()} (${s.dur}초)`, 'good', 1800); sfx('buff'); return null; }
    case 'cv_trio': { const [x, y] = j3Spot(s.range), L = cvSpirits(); L.forEach((a, i) => { const b = i / L.length * 6.283 + ang, q = 1.1, tx = x + Math.cos(b) * q, ty = y + Math.sin(b) * q; addFx({ k: 'trail', x1: a.x, y1: a.y, x2: tx, y2: ty, col: CV_COL[a.kind], max: 0.3 }); if (!G.map.isBlocked(tx, ty)) { a.x = tx; a.y = ty; } a.face = Math.atan2(y - a.y, x - a.x); a.atkT = 0.8; }); sfx('whoosh');
      for (let i = 0; i < s.ticks; i++) { const a = L[i % L.length], k = a.kind; j3Later(0.12 + i * s.gap, () => { if (k === 'wolf') skPx('su_claw', x, y, { a: a.face + i, sc: 1.7, h: 6 }); else if (k === 'golem') skRing('ds_slam', x, y, s.r); else skRing('boom', x, y, s.r * 0.9); if (i === s.ticks - 1) skRing('cv_burst', x, y, s.r); G.shake = Math.max(G.shake, 3); sfx(k === 'salamander' ? 'boom' : 'swing'); for (const m of mobsAround(x, y, s.r)) hit(m, mult); }); } return null; }
    case 'cv_one': { S.stow = (S.stow || []).concat(cvSpirits()); G.allies = G.allies.filter(a => a.undead || a.ward); S.oneOn = true; P.buffs[id] = { t: s.dur, max: s.dur }; recalc(); skPx('cv_one', PS.x, PS.y, { follow: true, sc: 1.2 }); skRing('cv_floor', PS.x, PS.y, s.r, { loop: true, max: s.dur, follow: true, al: 0.75 }); j3Sfx('cv_ult', 'enrage'); toast('☯️ 「완전한 하나」 — 세 정령과 모두 합쳤다', 'good', 2200);
      for (let i = 0; i < s.hits; i++) j3Later(0.4 + i * 0.95, () => { if (!P.buffs.cv_one) return; skRing('cv_burst', PS.x, PS.y, s.r, { follow: true }); skRing(i % 2 ? 'ds_slam' : 'el_ring', PS.x, PS.y, s.r, { al: 0.7 }); G.shake = Math.max(G.shake, 4); sfx('boom'); for (const m of mobsAround(PS.x, PS.y, s.r)) hit(m, mult); }); return null; }
  }
  return { s, mult };
}
function j3mIdentity(S, k, ang, x, y) {   // V
  switch (P.cls) {
    case 'sorceress': S.o = {}; S.g = 0; S.v = true; P.buffs.sc_flow = { t: 5, max: 5 }; skPx('sc_clap', x, y, { sc: 0.9 }); skPx('buff', x, y, { follow: true }); j3Sfx('sc_v', 'enrage'); toast('🔮 대순환 — 5초', 'good', 1500); break;
    case 'battlemage': { S.g = 0; const cx = x + Math.cos(ang) * 1.3, cy = y + Math.sin(ang) * 1.3; skRing('bm_plasma', cx, cy, 2.8, { h: 22 }); skPx('sc_clap', cx, cy, { sc: 0.8 }); G.shake = 8; j3Sfx('bm_v', 'boom', 'zap'); for (const m of mobsAround(cx, cy, 2.8)) damageMob(m, 14 * k, { type: 'mag', sk: 'bm_v' }); const v = Math.round(P.d.maxMp * 0.2); P.mp = Math.min(P.d.maxMp, P.mp + v); addText(x, y - 0.8, '+' + v + ' MP', '#7fb6ff', true); break; }
    case 'necromancer': { const n = Math.floor(S.g), L = 9, A = ncArmy(), g = A.length ? A : [null, null, null]; S.g = 0; skPx('nc_skulls', x, y, { loop: true, max: 0.9, sc: 1.2, follow: true }); j3Sfx('nc_v', 'dash');
      g.forEach((a, i) => { const q = (i - (g.length - 1) / 2) * 0.7, ox = -Math.sin(ang) * q, oy = Math.cos(ang) * q; for (let r = 0; r < 3; r++) skLater(r * 0.1 + i * 0.02, () => skPx('nc_arrow', x + ox + Math.cos(ang) * (2 + r * 2.9), y + oy + Math.sin(ang) * (2 + r * 2.9), { a: ang, rot: 'p', sc: 0.85, h: 18, max: 0.22, al: 0.85 })); if (!a) return; let R = L * 0.8; while (R > 1 && G.map.isBlocked(x + ox + Math.cos(ang) * R, y + oy + Math.sin(ang) * R)) R -= 0.5; a.x = x + ox + Math.cos(ang) * R; a.y = y + oy + Math.sin(ang) * R; a.wind = 0; });
      j3Later(0.12, () => { G.shake = Math.max(G.shake, 6); for (const { m } of j3LineHits(x, y, ang, L, 3.4)) damageMob(m, 1.2 * n * k * (1 + pv('nc_p_friend')), { type: 'mag', sk: 'nc_v' }); }); break; }
  }
}
// ---- 그림 ----
Object.assign(J3_FX, {
  sorceress: ['sc_orb_f', 'sc_orb_i', 'sc_orb_z', 'sc_spikes', 'sc_cloud', 'sc_clap', 'sc_floor', 'boom', 'h_fire', 'h_ice', 'h_zap'],
  battlemage: ['sc_floor', 'bm_flurry', 'bm_blink', 'bm_plasma', 'bm_saw_f', 'bm_saw_i', 'bm_saw_z', 'bm_armor', 'bm_shell', 'bm_hole', 'bm_implode', 'bm_elec', 'a_blinkin', 'sc_clap', 'h_dark', 'h_zap'],
  necromancer: ['nc_arrow', 'nc_rise', 'nc_burst', 'nc_bone', 'nc_gate', 'nc_hands', 'nc_skulls', 'nc_wisp', 'nc_floor', 'h_soul', 'su_claw'],
  converge: ['cv_orb', 'cv_thrust', 'cv_burst', 'cv_heart', 'cv_shell', 'cv_one', 'cv_floor', 'cv_flame_w', 'cv_flame_g', 'cv_flame_s', 'ds_slam', 'el_ring', 'su_claw', 'h_soul', 'h_fire'],
});
function j3mPx(key, x, y, o) { drawPx(Object.assign({ key, x, y, t: G.time, max: 1e9, loop: true }, o)); }
function j3mOrbs(back) {   // 원소 구슬 셋: 몸 뒤 · 앞으로 나눠 그림
  const S = j3S(); if (!S.o) return; J3_ELS.forEach((e, i) => { if (!S.o[e]) return; const a = G.time * 1.6 + i * 2.094, dx = Math.cos(a) * 0.95, dy = Math.sin(a) * 0.95; if ((dx + dy < 0) !== back) return; j3mPx('sc_orb_' + e, PS.x + dx, PS.y + dy, { sc: 0.42, h: 10, al: 0.95 }); });
}
function j3mFloor() {
  const S = j3S(), c = P.cls;
  if (c === 'sorceress') { if (P.buffs.sc_flow) j3mPx('sc_floor', PS.x, PS.y, { sc: 1.05, al: 0.8 }); j3mOrbs(true); }
  else if (c === 'necromancer') {
    for (const q of S.dead || []) j3mPx('nc_wisp', q.x, q.y, { sc: 0.42, t: G.time + q.x, al: 0.75 * Math.min(1, q.t) });
    for (const z of S.zones) { const al = Math.min(1, z.t * 2);
      if (z.k === 'gate') { j3mPx('nc_floor', z.x, z.y, { sc: fxScR('nc_floor', z.r), al: al * 0.85 }); j3mPx('nc_gate', z.x, z.y, { sc: 1.7, al }); }
      else if (z.k === 'wall' && z.max - z.t > 0.75) for (let i = -3; i <= 3; i++) { const q = i / 3 * z.r, M = FX_ART.nc_bone, fr = Math.floor(M.n * 0.6) + 0.5; drawPx({ key: 'nc_bone', x: z.x - Math.sin(z.a) * q, y: z.y + Math.cos(z.a) * q, t: fr / M.fps, max: 1e9, sc: 0.5 + 0.08 * (i & 1), a: i % 2 ? Math.PI * 0.75 : null, al }); } }
  } else if (c === 'battlemage' && bmBack('bm_flash')) j3mPx('sc_floor', S.back.x, S.back.y, { sc: 0.5, al: 0.35 + 0.35 * Math.min(1, S.back.t - G.time) });
  else if (c === 'converge' && S.fuse && !P.buffs.cv_one) j3mPx('cv_floor', PS.x, PS.y, { sc: 0.85, al: 0.45 });
}
function j3mBody() {
  const S = j3S(), c = P.cls;
  if (c === 'sorceress') j3mOrbs(false);
  else if (c === 'battlemage') { if (S.g >= 5) j3mPx('bm_elec', PS.x, PS.y, { sc: 1.05, al: S.g >= 10 ? 0.85 : 0.5 }); if (P.buffs.bm_armor) j3mPx('bm_shell', PS.x, PS.y, { sc: 0.95, al: 0.5 }); }
  else if (c === 'converge') { const one = P.buffs.cv_one; for (const [i, k] of ['wolf', 'golem', 'salamander'].entries()) if (one || S.fuse === k) j3mPx(CV_FLAME[k], PS.x + (one ? (i - 1) * 0.3 : 0), PS.y - (one ? (i - 1) * 0.3 : 0), { sc: 0.95, al: one ? 0.42 : 0.5, t: G.time + i * 0.7 }); if (P.buffs.cv_heart) j3mPx('cv_shell', PS.x, PS.y, { sc: 1, al: 0.55 }); }
}
