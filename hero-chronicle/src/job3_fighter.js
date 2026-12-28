// ---------- v0.80 J-4 3차 전직 투사 계열: 수라 · 브롤러(dualfist) · 인파이터 · 몽크(vajra) · 카게무샤 · 인법사 (공통 틀은 job3.js) ----------
function j3Fi() { return j3On() && jobRoot() === 'fighter'; }
const IF_FIST = { if_jab: 1, if_body: 1, if_cross: 1, if_last: 1, f_combo: 1, mk_palm: 1 };   // 인파이터의 주먹 스킬
const DF_FIST = { df_fire: 1, df_volt: 1 };
const IP_SEAL = { ip_fire: 'f', ip_water: 'w', ip_volt: 'z' }, IP_MARK = { f: ['火', '#ff8a3c', '#4a1408'], w: ['水', '#5ad4e6', '#06303e'], z: ['雷', '#ffe066', '#4a3206'] };
const KG_MAX = 3;
function fiSet(n) { const S = j3S(); S.g = Math.max(0, Math.min(J3_ID[P.cls].max, n)); return S.g; }
function fiHuge(m) { return !!(HURT_DRAGON[m.d.art || m.type] || m.d.still); }   // 등이 없는 거대한 적
function fiBehind(m) { return fiHuge(m) || (m.face != null && angDiff(Math.atan2(PS.y - m.y, PS.x - m.x), m.face) > 1.9); }
function fiPunch(key, a, r, o) { skPx(key, PS.x, PS.y, Object.assign({ a, rot: true, sc: fxScL(key, a, r + 0.5), h: 10, follow: true }, o || {})); }
function fiWeak(src) { return src && src.d ? src.j3weak > 0 : G.mobs.some(m => !m.dead && m.j3weak > 0); }

// ---- 피해 ----
function j3fDmg(mob, opts) {
  if (opts.dot) return 1; const S = j3S(), c = P.cls, s = opts.sk && SKILLS[opts.sk]; let k = 1; mob.j3sk = opts.sk;
  if (c === 'asura') { if (P.buffs.sr_form) k *= 1.15; }
  else if (c === 'dualfist') {
    if (!opts.sk || DF_FIST[opts.sk]) k *= 1 + 0.12 * Math.floor(S.g);
    if (s && s.cls === 'dualfist' && !opts.splash && ((DF_FIST[opts.sk] && S.backSeq === G.atkSeq) || fiBehind(mob))) k *= 1.15;
    if (s && s.mult >= 10) k *= 1 + pv('df_p_heavy');
  } else if (c === 'infighter') {
    if (!opts.sk || IF_FIST[opts.sk]) k *= 1 + 0.06 * Math.floor(S.g / 10); if (S.g >= 20) k *= 1 + pv('if_p_heart');
  } else if (c === 'kagemusha') { if (opts.sk) k *= 1 + 0.07 * S.clones.length * (1 + pv('kg_p_self')); }
  return k;
}
function j3fOnHit(mob, dmg, opts) {
  if (opts.dot || opts.ally || opts.clone) return; const S = j3S(), c = P.cls;
  if (c === 'asura') {
    S.idle = 0; if (opts.sk === 'sr_v') return; if (G.time - S.hitT > 0.03) { S.hitT = G.time; S.hitN = 0; } if (S.hitN++ >= 3) return;   // 한 번 휘두름에 셋까지만 셈
    const n = (S.v ? 0.5 : 1.5) * (1 + pv('sr_p_hunger')); if (S.v) fiSet(S.g + n); else j3Add(n);
  } else if (c === 'dualfist') {
    S.idle = 0; if (!DF_FIST[opts.sk] || opts.splash || S.crSeq === G.atkSeq) return; S.crSeq = G.atkSeq; if (S.last && S.last !== opts.sk) fiSet(Math.floor(S.g) + 1); S.last = opts.sk;
  } else if (c === 'infighter') {
    if (opts.sk && !IF_FIST[opts.sk]) return; S.idle = 0; if (G.time - S.hitT < 0.03) return; S.hitT = G.time; const o = S.g; fiSet(S.g + 1); if (o < 20 && S.g >= 20) { addText(PS.x, PS.y - 1, '20 연타!', '#ff9a8a', true); sfx('buff'); }
  }
}
function j3fKill(mob) { if (j3Is('asura') && mob.j3sk === 'sr_pounce') { PS.cds.sr_pounce = 0; addText(PS.x, PS.y - 1, '다음 먹잇감', '#ffb070'); } }
function j3fBlock() {   // hurtPlayer 첫머리: true = 이 공격은 맞지 않음
  if (!j3Fi()) return false; const S = j3S();
  if (j3Is('kagemusha') && P.buffs.kg_mirage && S.mir) { S.mir = false; const q = S.clones[0]; skPx('kg_smoke', q ? q.x : PS.x, q ? q.y : PS.y, { sc: 0.65, spd: 1.7, al: 0.85 }); addText(PS.x, PS.y - 0.6, '허깨비', '#c6d2ff', true); sfx('teleport'); return true; }
  return false;
}
function j3Dodged() { if (j3Is('infighter') && PS.j3 && PS.j3.duck > 0) fiDucked(); }   // 더킹 중에 공격이 들어옴
function fiDucked() { const S = j3S(); if (S.duckOk) return; S.duckOk = true; S.idle = 0; S.up = 5; skPx('h_halo', PS.x, PS.y, { h: 30, sc: 0.9 }); addText(PS.x, PS.y - 1.1, '더킹!', '#ffd0c4', true); j3Sfx('if_v', 'crit'); }
function j3fTaken(dmg, src) {
  const S = j3S(), c = P.cls; let k = 1;
  if (c === 'dualfist' && P.buffs.df_guts) { S.store = Math.min(0.4, (S.store || 0) + dmg / P.d.maxHp); S.storeT = 10; k *= 0.75; }
  else if (c === 'infighter') { if (fiWeak(src)) k *= 0.95; }
  else if (c === 'vajra') { k *= 1 - 0.02 * Math.floor(S.g); if (S.stance) { S.stance.got += dmg; k *= 0.5; } if (S.hands > 0) k *= 0.5; }
  else if (c === 'kagemusha' && S.clones.length && !(S.guardT > 0) && dmg >= P.d.maxHp * 0.2) { S.guardT = 8; const q = S.clones.shift(); fiSet(S.clones.length); skPx('kg_burst', q.x, q.y, { sc: 0.45, spd: 1.6 }); addText(q.x, q.y - 0.6, '대신 맞음', '#c6d2ff', true); k *= 0.5; }
  return k === 1 ? dmg : Math.max(1, Math.round(dmg * k));
}
function j3fHurt() { const S = j3S(); if (j3Is('vajra') && !(G.time - S.hurtT < 1)) { S.hurtT = G.time; fiSet(S.g + 1); } }
function j3fRecalc(d) {
  if (!P || !PS.j3 || PS.j3.cls !== P.cls || !j3Fi()) return; const S = PS.j3;
  if (j3Is('asura')) { d.aspd += 0.002 * Math.floor(S.g / 5) * 5; if (P.buffs.sr_form) d.mspd += 0.2; }
  else if (j3Is('kagemusha') && P.buffs.kg_mirage) d.eva = Math.min(0.55, d.eva + 0.15);
}
function j3fMove() {   // 피 냄새: HP가 절반 아래인 적 쪽으로 갈 때
  if (!j3Is('asura') || !P.buffs.sr_scent) return 1; for (const m of G.mobs) if (arOk(m) && m.hp < m.maxHp * 0.5) { const q = Math.hypot(m.x - PS.x, m.y - PS.y); if (q < 12 && angDiff(Math.atan2(m.y - PS.y, m.x - PS.x), PS.face) < 1) return 1.2; } return 1;
}
function j3fBasic(ang) {   // 야수화: 기본 공격이 넓은 할퀴기
  if (!j3Is('asura') || !P.buffs.sr_form) return false; for (const m of mobsInCone(2.4, 130, ang)) damageMob(m, 1.3); const S = j3S(); S.side = !S.side;
  skPx('sr_claw', PS.x + Math.cos(ang) * 0.5, PS.y + Math.sin(ang) * 0.5, { a: ang + (S.side ? 0.3 : -0.3), rot: true, sc: 1.7, h: 8, follow: true }); sfx('swing'); return true;
}

// ---- 카게무샤: 분신 ----
function kgAdd(x, y) {   // 분신 하나를 세움. 넘친 가장 오래된 분신을 돌려줌
  const S = j3S(), out = S.clones.length >= KG_MAX ? S.clones.shift() : null; if (G.map.isBlocked(x, y)) { x = PS.x; y = PS.y; }
  S.clones.push({ x, y, face: PS.face, sw: 0, seed: Math.random() * 6 }); fiSet(S.clones.length); skPx('kg_smoke', x, y, { sc: 0.65, spd: 1.7, al: 0.85 }); return out;
}
function kgAct(fn) { j3S().clones.forEach((q, i) => skLater(0.05 + i * 0.05, () => fn(q, i))); }
function kgStrike(x, y, a0) {   // 분신들이 저마다 다른 각도로 같은 곳을 벰
  kgAct((q, i) => { q.face = Math.atan2(y - q.y, x - q.x); q.sw = 0.25; const a = a0 + [2.1, -2.1, 3.14][i]; skPx('kg_slash', x - Math.cos(a) * 1.3, y - Math.sin(a) * 1.3, { a, rot: true, sc: 1.05, h: 12, al: 0.8 }); if (Math.hypot(q.x - x, q.y - y) > 2) addFx({ k: 'trail', x1: q.x, y1: q.y, x2: x, y2: y, col: '#6a7cc8', max: 0.16 }); });
}
const KG_TINT = new Map();
function kgTint(name, im) {   // 어두운 남색으로 물들인 원화 (한 번 만들어 둠)
  let t = KG_TINT.get(name); if (t) return t; if (KG_TINT.size > 16) KG_TINT.clear(); t = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight; const c = t.getContext('2d'); c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(26,32,84,.72)'; c.fillRect(0, 0, t.width, t.height); KG_TINT.set(name, t); return t;
}
function kgDraw(q) {
  const g = P.gender === 'f' ? 'f' : 'm', ac = classLine(P.cls).find(c => c !== 'beginner' && HERO_ART[c + '_' + g + '_idle_front']) || jobRoot(P.cls), dir = heroDir(q.face); let nm = ac + '_' + g + (q.sw > 0 ? '_atk_' : '_idle_') + dir, M = HERO_ART[nm]; if (!M) { nm = ac + '_' + g + '_idle_' + dir; M = HERO_ART[nm]; }
  const [sx, sy] = W2S(q.x, q.y), k = 0.33 * (G.map.charScale || 1); shadow(sx, sy, 18 * (G.map.charScale || 1)); if (!M) return; const im = heroImg(nm); if (!im.complete || !im.naturalWidth) return;
  const n = M.n || 1, fi = n < 2 ? 0 : q.sw > 0 ? Math.min(n - 1, Math.floor((1 - q.sw / 0.25) * n)) : stripFrame(M, (G.time + q.seed) * (M.fps || 10));
  ctx.save(); ctx.globalAlpha *= 0.78 + 0.08 * Math.sin(G.time * 3 + q.seed); ctx.drawImage(kgTint(nm, im), fi * M.w, 0, M.w, M.h, sx - M.ax * k, sy - M.ay * k, M.w * k, M.h * k); ctx.restore();
}
function j3fDrawList(list) { if (j3Is('kagemusha') && PS.j3 && PS.j3.clones && !PS.dead) for (const q of PS.j3.clones) list.push({ s: q.x + q.y, f: () => kgDraw(q) }); }

// ---- 인파이터: 더킹 ----
function fiInTele(t, x, y) { return t.od ? !!t.od.hit && odCovers(t, x, y) : t.shape === 'circle' ? Math.hypot(x - t.x, y - t.y) <= t.r + 0.25 : t.shape === 'cone' ? coneHit(t, x, y) : t.shape === 'line' ? (() => { const rx = x - t.x, ry = y - t.y, al = rx * Math.cos(t.a) + ry * Math.sin(t.a); return al > -0.5 && al < t.len && Math.abs(-rx * Math.sin(t.a) + ry * Math.cos(t.a)) < t.w / 2 + 0.25; })() : false; }
function fiThreat(x, y, sec) {   // 곧 맞을 자리인가
  for (const t of G.tele) if (t.t < sec && fiInTele(t, x, y)) return true;
  for (const m of G.mobs) if (!m.dead && m.wind > 0 && m.wind < sec && Math.hypot(m.x - x, m.y - y) < 1.6 + mobRadius(m)) return true;
  for (const p of G.projs) if (p.from === 'm' && p.dmg) { const rx = x - p.x, ry = y - p.y, v = Math.hypot(p.vx, p.vy) || 1, al = (rx * p.vx + ry * p.vy) / v; if (al > 0 && al < v * sec && Math.abs(-rx * p.vy + ry * p.vx) / v < 0.7) return true; }
  return false;
}

// ---- 흐르는 시간 ----
function j3fUpdate(dt) {
  const S = j3S(), c = P.cls; for (const m of G.mobs) if (m.j3weak > 0) m.j3weak -= dt;
  if (c === 'asura') {
    const f = P.buffs.sr_form; if (f) { fiSet(S.g - 6 * dt); if (S.g <= 0) { delete P.buffs.sr_form; S.v = false; recalc(); addText(PS.x, PS.y - 1, '숨을 고른다', '#e0b090'); } else S.v = true; }
    else { S.v = false; if (S.idle > 2 && S.g > 0) fiSet(S.g - 10 * dt); }
    const n = Math.floor(S.g / 5); if (n !== S.rn) { S.rn = n; recalc(); }
  } else if (c === 'dualfist') { if (S.idle > 8 && S.g) { fiSet(0); S.last = null; } if (S.storeT > 0 && (S.storeT -= dt) <= 0) S.store = 0; if (S.back > 0) S.back -= dt; }
  else if (c === 'infighter') { if (S.idle > 2.5 + (P.buffs.if_bell ? 1.5 : 0) && S.g) fiSet(0); if (S.duck > 0) S.duck -= dt; if (S.up > 0) S.up -= dt; }
  else if (c === 'vajra') {
    fiSet(S.g + dt / 4 * (P.buffs.vj_calm ? 2 : 1)); j3Heal(P.d.maxHp * (0.001 * Math.floor(S.g) + pv('vj_p_breath')) * dt); if (S.hands > 0) S.hands -= dt;
    if (S.stance && (S.stance.t -= dt) <= 0) { const q = S.stance; S.stance = null; vjRepel(q); }
  } else if (c === 'kagemusha') {
    if (S.guardT > 0) S.guardT -= dt; if (S.map !== G.map.id) { S.map = G.map.id; S.clones.forEach((q, i) => { q.x = PS.x + Math.cos(i * 2.1) * 1.4; q.y = PS.y + Math.sin(i * 2.1) * 1.4; if (G.map.isBlocked(q.x, q.y)) { q.x = PS.x; q.y = PS.y; } }); }
    for (const q of S.clones) { if (q.sw > 0) q.sw -= dt; if (Math.hypot(q.x - PS.x, q.y - PS.y) > 15) { skPx('kg_smoke', q.x, q.y, { sc: 0.65, spd: 1.7, al: 0.85 }); q.x = PS.x - Math.cos(PS.face) * 1.3; q.y = PS.y - Math.sin(PS.face) * 1.3; if (G.map.isBlocked(q.x, q.y)) { q.x = PS.x; q.y = PS.y; } } }
  } else if (c === 'sealmaster') for (const z of S.zones) if (z.k === 'swamp' && (z.n -= dt) <= 0 && z.left > 0) { z.n += 1; z.left--; for (const m of mobsAround(z.x, z.y, z.r)) { damageMob(m, z.mult, { type: 'phys', sk: 'ip_v', el: 'bolt', zap: true, slow: 1.2, noKnock: true }); } for (let i = 0; i < 3; i++) { const a = i * 2.1 + z.left; skPx('h_zap', z.x + Math.cos(a) * z.r * 0.55, z.y + Math.sin(a) * z.r * 0.55, { h: 30, sc: 0.9 }); } sfx('zap'); }
}
function vjRepel(q) {
  const a = j3Aim(), s = SKILLS.vj_repel, k = 1 + Math.min(1, q.got / (P.d.maxHp * 0.25)); PS.face = a; PS.swing = 0.35; G.shake = Math.max(G.shake, 5 + 3 * (k - 1)); if (k > 1.02) addText(PS.x, PS.y - 1, '반탄 ×' + k.toFixed(1), '#fff0a0', true);
  skPx('vj_shot', PS.x + Math.cos(a) * 1.5, PS.y + Math.sin(a) * 1.5, { a, rot: 'p', loop: true, max: 0.4, sc: 0.75 + 0.25 * k, h: 26 }); skRing('vj_wheel', PS.x, PS.y, 2.6, { h: 6 }); fiPunch('vj_fist', a, s.r, { h: 14 }); j3Sfx('vj_repel', 'boom', 'guard'); G.atkSeq = (G.atkSeq || 0) + 1; for (const m of mobsInCone(s.r, s.arc, a)) damageMob(m, q.mult * k, { type: 'phys', sk: 'vj_repel' });
}

// ---- 쓸 수 있는가 · 자동전투 ----
function j3fAny(id, s, mult) {   // 1 · 2차 스킬도 거침
  const S = j3S();
  if (j3Is('infighter') && IF_FIST[id]) { PS.cds[id] *= 1 - 0.03 * Math.floor(S.g / 10); if (S.up > 0) { S.up = 0; mult *= 1.4; addText(PS.x, PS.y - 1.2, '받아치기!', '#ffd0c4', true); } }
  else if (j3Is('sealmaster') && IP_SEAL[id] && P.buffs.ip_quick) PS.cds[id] *= 0.75;
  return { s, mult };
}
function j3fAutoOk(id, m, isBoss, d) {
  const S = j3S();
  if (id === 'df_nova') return S.g >= 2 || G.mobs.length > 5; if (id === 'df_guts') return isBoss || P.hp < P.d.maxHp * 0.7; if (id === 'if_last') return S.g >= 20; if (id === 'if_cross') return S.g >= 20 || S.idle > 1.2;
  if (id === 'vj_repel') return !S.stance; if (id === 'kg_cross' || id === 'kg_night') return S.clones.length >= 2; return true;
}
function j3fAuto(m, isBoss, d) {
  const S = j3S();
  switch (P.cls) {
    case 'asura': return S.g >= 80 && d < 4; case 'dualfist': return d < 9 && !(S.back > 0); case 'infighter': return fiThreat(PS.x, PS.y, 0.32);
    case 'vajra': return S.g >= 3 && (P.hp < P.d.maxHp * 0.6 || (S.g >= 5 && d < 2.8)); case 'kagemusha': return S.clones.length > 0 && d > 4 && S.clones.some(q => Math.hypot(q.x - m.x, q.y - m.y) < d - 2);
    case 'sealmaster': return S.g >= 2 && d < 8 && (ipKey(S) !== 'ww' || P.hp < P.d.maxHp * 0.8);
  } return false;
}

// ---- 스킬 ----
function j3fCast(id, s, lv, ang, mult) {
  const S = j3S(), type = 'phys', x0 = PS.x, y0 = PS.y, hit = (m, k, o) => damageMob(m, k, Object.assign({ type, sk: id, noKnock: true }, o || {}));
  const flurry = (n, gap, draw, o) => { PS.swing = Math.max(PS.swing, n * gap); for (let i = 0; i < n; i++) j3Later(i * gap, () => { const a = j3Aim(); PS.face = a; PS.swing = Math.max(PS.swing, 0.2); draw(a, i); for (const m of mobsInCone(s.r, s.arc, a)) hit(m, mult, o); }); };
  switch (id) {
    // ---- 수라 ----
    case 'sr_claw': j3Sfx('sr_claw', 'swing'); flurry(s.hits + (P.buffs.sr_form ? 2 : 0), s.gap, (a, i) => { skPx('sr_claw', PS.x + Math.cos(a) * 0.6, PS.y + Math.sin(a) * 0.6, { a: a + [0.45, -0.45, 0][i % 3], rot: true, sc: 1.55 + 0.05 * i, h: 4 + (i % 3) * 7, follow: true, spd: 1.3 }); if (i && !SFXBUF.sfx_j3_sr_claw) sfx('swing'); }); return null;
    case 'sr_pounce': { const T = arT(s.dist + 1), D = T ? Math.min(s.dist, Math.max(0.2, Math.hypot(T.x - x0, T.y - y0) - mobRadius(T) - 0.7)) : s.dist, a = T ? arAng(T) : ang; PS.face = a; PS.j3inv = Math.max(PS.j3inv || 0, 0.2); j3Step(a, D); skPx('sr_dash', x0, y0, { a, rot: true, sc: fxScL('w_charge', a, D + 1), h: 8 }); sfx('dash'); G.shake = Math.max(G.shake, 4);
      for (let i = 0; i < s.hits; i++) j3Later(0.05 + i * s.gap, () => { const U = arOk(T) ? T : null, bx = U ? U.x : PS.x + Math.cos(a), by = U ? U.y : PS.y + Math.sin(a); skPx('sr_bite', bx, by, { a: a + (i % 2 ? 0.5 : -0.5), sc: 1.05 + 0.15 * i, h: 10 }); PS.swing = 0.2; sfx('swing'); if (U) hit(U, mult); for (const m of mobsAround(bx, by, 1.2)) if (m !== U) hit(m, mult * 0.6); }); return null; }
    case 'sr_roar': skRing('sr_ring', x0, y0, s.r); skRing('sr_roar', x0, y0, s.r * 0.75, { h: 6 }); G.shake = Math.max(G.shake, 7); sfx('enrage'); for (const m of mobsAround(x0, y0, s.r)) hit(m, mult, m.d.boss || m.d.named ? {} : { stun: s.stun }); if (S.v) fiSet(S.g + 25); else j3Add(25); return null;
    case 'sr_asura': { const T = arT(s.range), [px, py] = T ? [T.x, T.y] : j3Spot(s.range); PS.swing = s.ticks * s.gap; S.arms = s.ticks * s.gap + 0.3; j3Sfx('sr_ult', 'enrage'); addText(PS.x, PS.y - 1.2, '아수라 난무', '#ff9a6a', true);
      for (let i = 0; i < s.ticks; i++) { const at = 0.2 + i * s.gap; skLater(at - 0.12, () => { const U = arOk(T) ? T : null, cx = U ? U.x : px, cy = U ? U.y : py, b = i * 2.4, q = i % 3 === 0 ? 0 : s.r * 0.5; skPx('sr_arm', cx + Math.cos(b) * q, cy + Math.sin(b) * q, { sc: i % 5 === 4 ? 1.25 : 0.85, a: i % 2 ? Math.PI * 0.75 : null, spd: 1.2, al: 0.88 }); });
        j3Later(at, () => { const U = arOk(T) ? T : null, cx = U ? U.x : px, cy = U ? U.y : py; if (U) PS.face = arAng(U); PS.swing = Math.max(PS.swing, 0.2); G.shake = Math.max(G.shake, 3 + (i % 5 === 4 ? 3 : 0)); if (i % 5 === 4) skRing('sr_ring', cx, cy, s.r); if (!SFXBUF.sfx_j3_sr_ult) sfx(i % 2 ? 'swing' : 'boom'); for (const m of mobsAround(cx, cy, s.r)) hit(m, mult); }); } return null; }
    // ---- 브롤러 ----
    case 'df_fire': case 'df_volt': { const f = id === 'df_fire', a = j3Aim(); PS.face = a; if (S.store > 0) { mult *= 1 + S.store; addText(PS.x, PS.y - 1.1, `+${Math.round(S.store * 100)}%`, '#ffc060', true); S.store = 0; S.storeT = 0; } if (S.back > 0) { S.back = 0; S.backSeq = G.atkSeq; }
      j3Later(0.06, () => { fiPunch(id, a, s.r); G.shake = Math.max(G.shake, 5); sfx(f ? 'fire' : 'zap'); sfx('boom'); const L = mobsInCone(s.r, s.arc, a); for (const m of L) hit(m, mult, f ? { burn: true, el: 'fire' } : { el: 'bolt', zap: true });
        if (!f && L.length) { const c = L[0]; G.mobs.filter(m => arOk(m) && !L.includes(m) && Math.hypot(m.x - c.x, m.y - c.y) < 4 + mobRadius(m)).sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y)).slice(0, 2).forEach(m => { addFx({ k: 'bolt', x1: c.x, y1: c.y, x2: m.x, y2: m.y, max: 0.25 }); hit(m, mult * 0.4, { el: 'bolt', zap: true, splash: true }); }); } }); return null; }
    case 'df_nova': { const n = Math.floor(S.g); fiSet(0); mult *= 1 + 0.15 * n; j3Later(0.12, () => { skRing('df_ring', PS.x, PS.y, s.r); skRing('df_nova', PS.x, PS.y, s.r * 0.8, { h: 10 }); G.shake = Math.max(G.shake, 6 + n); j3Sfx('df_nova', 'boom', 'zap'); for (const m of mobsAround(PS.x, PS.y, s.r)) hit(m, mult, { burn: true, el: 'fire' }); }); return null; }
    case 'df_guts': S.store = 0; PS.cc = null; return { s, mult };
    case 'df_dragon': { const T = arT(s.range), [x, y] = T ? [T.x, T.y] : j3Spot(s.range); addFx({ k: 'mark', x, y, r: s.r, col: s.col, max: 0.9 }); PS.swing = 0.9; j3Sfx('df_ult', 'enrage');
      for (let i = 0; i < s.ticks; i++) { const at = 0.3 + i * s.gap; skLater(at - 0.05, () => { const k = i ? 'df_drag_z' : 'df_drag_f'; skPx(k, x, y, { sc: 1.55 }); for (let j = 0; j < 3; j++) { const a = j * 2.094 + i; skPx(k, x + Math.cos(a) * s.r * 0.62, y + Math.sin(a) * s.r * 0.62, { sc: 0.8, a: j % 2 ? Math.PI * 0.75 : null, spd: 1.15 }); } }); j3Later(at, () => { skRing(i ? 'df_nova' : 'df_ring', x, y, s.r * (i ? 0.75 : 1)); G.shake = Math.max(G.shake, 9); if (!SFXBUF.sfx_j3_df_ult) { sfx(i ? 'zap' : 'fire'); sfx('boom'); } for (const m of mobsAround(x, y, s.r)) hit(m, mult, i ? { el: 'bolt', zap: true } : { burn: true, el: 'fire' }); }); } return null; }
    // ---- 인파이터 ----
    case 'if_jab': fiPunch('if_jab', j3Aim(), s.r); flurry(s.hits, s.gap, (a, i) => { if (i % 2 === 0) sfx('swing'); }); return null;
    case 'if_bell': j3Sfx('if_bell'); return { s, mult };
    case 'if_body': { const a = j3Aim(); PS.face = a; PS.cds.if_jab = 0; j3Later(0.07, () => { fiPunch('if_hook', a, s.r, { h: 2 }); skPx('if_body', PS.x + Math.cos(a) * 1.1, PS.y + Math.sin(a) * 1.1, { a, sc: 1.3 }); G.shake = Math.max(G.shake, 5); sfx('boom'); for (const m of mobsInCone(s.r, s.arc, a)) { hit(m, mult); if (!(m.j3weak > 0)) addText(m.x, m.y - 0.8, '힘이 빠진다', '#ffb0a0'); m.j3weak = 6; } }); return null; }
    case 'if_cross': { const T = arT(s.dist + 2), a = T ? arAng(T) : ang, D = T ? Math.min(s.dist, Math.max(0, Math.hypot(T.x - x0, T.y - y0) - mobRadius(T) - 0.8)) : s.dist; PS.face = a; PS.cds.if_jab = 0; if (S.g >= 20) mult *= 1.4; j3Step(a, D); if (D > 0.6) skPx('if_dash', x0, y0, { a, rot: true, sc: fxScL('w_charge', a, D + 1), h: 8 }); sfx('dash');
      j3Later(0.08, () => { fiPunch('if_hook', a, s.r + 0.5, { h: 14 }); if (S.g >= 20) skRing('if_ring', PS.x + Math.cos(a) * 1.4, PS.y + Math.sin(a) * 1.4, 2); G.shake = Math.max(G.shake, 7); sfx('boom'); for (const m of mobsInCone(s.r, s.arc, a)) hit(m, mult); }); return null; }
    case 'if_last': mult *= 1 + 0.2 * S.g / 30; for (let i = 0; i < 3; i++) skLater(i * 0.98, () => fiPunch('if_storm', PS.face, s.r + 0.2)); j3Sfx('if_ult', 'enrage'); flurry(s.hits, s.gap, (a, i) => { G.shake = Math.max(G.shake, i === s.hits - 1 ? 9 : 2); if (i % 2 === 0 && !SFXBUF.sfx_j3_if_ult) sfx('swing'); if (i % 6 === 5) skRing('if_ring', PS.x + Math.cos(a) * 1.3, PS.y + Math.sin(a) * 1.3, 2.2); if (i === s.hits - 1) { fiPunch('if_hook', a, s.r + 1, { h: 14 }); skPx('if_body', PS.x + Math.cos(a) * 1.5, PS.y + Math.sin(a) * 1.5, { a, sc: 1.9 }); sfx('boom'); } }); return null;
    // ---- 몽크 ----
    case 'vj_fist': fiPunch('vj_fist', j3Aim(), s.r); flurry(s.hits, s.gap, () => sfx('swing')); return null;
    case 'vj_arhat': S.ring = s.hits * s.gap; S.ringM = s.hits * s.gap; PS.armorT = Math.max(PS.armorT || 0, S.ring); PS.airArmorT = Math.max(PS.airArmorT || 0, S.ring); sfx('guard'); for (let i = 0; i < s.hits; i++) j3Later(0.1 + i * s.gap, () => { skRing('vj_wheel', PS.x, PS.y, s.r, { h: 4 + (i % 2) * 8, a: i % 2 ? Math.PI * 0.75 : null, follow: true }); if (i % 2 === 0) sfx('whoosh'); for (const m of mobsAround(PS.x, PS.y, s.r)) hit(m, mult); }); return null;
    case 'vj_repel': S.stance = { t: s.stance, max: s.stance, got: 0, mult }; PS.armorT = Math.max(PS.armorT || 0, s.stance); sfx('guard'); return null;
    case 'vj_hands': { S.hands = s.hits * s.gap + 0.3; PS.swing = S.hands; j3Sfx('vj_ult', 'enrage'); skRing('vj_floor', x0, y0, 2, { loop: true, max: S.hands, follow: true });
      for (let i = 0; i < s.hits; i++) { const at = 0.22 + i * s.gap; skLater(at - 0.12, () => { const a = j3Aim(); for (let j = 0; j < 3; j++) { const b = a + (((i * 5 + j * 7) % 9) / 8 - 0.5) * s.arc * Math.PI / 180 * 0.85, q = s.r * (0.3 + 0.62 * ((i * 3 + j * 4) % 7) / 6); skLater(j * 0.05, () => skPx('vj_palm', PS.x + Math.cos(b) * q, PS.y + Math.sin(b) * q, { sc: j ? 0.8 : 1.15, a: (i + j) % 2 ? Math.PI * 0.75 : null, spd: 1.3, al: 0.8 })); } }); j3Later(at, () => { const a = j3Aim(); PS.face = a; PS.swing = Math.max(PS.swing, 0.2); G.shake = Math.max(G.shake, 5); if (!SFXBUF.sfx_j3_vj_ult) sfx('boom'); for (const m of mobsInCone(s.r, s.arc, a)) hit(m, mult); }); } return null; }
    // ---- 카게무샤 ----
    case 'kg_tri': { const T = arT(s.r + 2); flurry(s.hits, s.gap, (a, i) => { skPx('kg_slash', PS.x + Math.cos(a) * 0.4, PS.y + Math.sin(a) * 0.4, { a: a + [0.4, -0.4, 0][i % 3], rot: true, sc: 1.6, h: 4 + i * 6, follow: true }); sfx('swing'); if (i !== 1) kgStrike(arOk(T) ? T.x : PS.x + Math.cos(a) * 1.6, arOk(T) ? T.y : PS.y + Math.sin(a) * 1.6, a + i * 0.5); }); return null; }
    case 'kg_stand': { let [x, y] = j3Spot(s.range); const old = kgAdd(x, y), q = S.clones[S.clones.length - 1]; x = q.x; y = q.y; q.sw = 0.25; j3Sfx('kg_stand', 'teleport'); skRing('kg_reap', x, y, s.r, { h: 6 }); for (const m of mobsAround(x, y, s.r)) hit(m, mult); if (old) { skPx('kg_burst', old.x, old.y, { sc: 0.6, spd: 1.5 }); sfx('boom'); G.shake = Math.max(G.shake, 4); for (const m of mobsAround(old.x, old.y, s.r)) hit(m, mult); } return null; }
    case 'kg_cross': { const [x, y] = j3Spot(s.range), D = Math.hypot(x - x0, y - y0), a = D > 0.2 ? Math.atan2(y - y0, x - x0) : ang; PS.j3inv = Math.max(PS.j3inv || 0, 0.35); j3Step(a, D + 1); skPx('kg_line', x0, y0, { a, rot: true, sc: fxScL('w_charge', a, D + 1.5), h: 10 }); sfx('dash');
      S.clones.forEach((q, i) => { const b = Math.atan2(y - q.y, x - q.x), L = Math.max(1.5, Math.hypot(x - q.x, y - q.y)); skLater(0.05 + i * 0.07, () => skPx('kg_line', x - Math.cos(b) * L, y - Math.sin(b) * L, { a: b, rot: true, sc: fxScL('w_charge', b, L + 1.5), h: 10, al: 0.85 })); q.x = x + Math.cos(b) * 1.5; q.y = y + Math.sin(b) * 1.5; if (G.map.isBlocked(q.x, q.y)) { q.x = PS.x; q.y = PS.y; } q.face = b + Math.PI; q.sw = 0.25; });
      for (let i = 0; i < s.ticks; i++) j3Later(0.08 + i * s.gap, () => { skPx('kg_cut', x, y, { a: a + i * 1.57 + 0.78, sc: 1.5, h: 8 }); G.shake = Math.max(G.shake, 4); sfx('swing'); for (const m of mobsAround(x, y, s.r)) hit(m, mult); }); return null; }
    case 'kg_mirage': S.mir = true; return { s, mult };
    case 'kg_night': { S.night = s.hits * s.gap; S.nightM = S.night; j3Sfx('kg_ult', 'enrage'); for (let i = 0; i < s.hits; i++) { const at = 0.15 + i * s.gap;
        skLater(at - 0.1, () => { const b = i * 2.4, q = s.r * (0.25 + 0.6 * ((i * 5) % 7) / 6), px = PS.x + Math.cos(b) * q, py = PS.y + Math.sin(b) * q; if (i % 2) skRing('kg_reap', px, py, 2.2, { h: 8, a: i % 4 === 1 ? Math.PI * 0.75 : null }); else skPx('kg_line', px - Math.cos(b + 1.57) * 2.2, py - Math.sin(b + 1.57) * 2.2, { a: b + 1.57, rot: true, sc: fxScL('w_charge', b + 1.57, 4.5), h: 14 }); });
        j3Later(at, () => { if (i % 2 === 0 && !SFXBUF.sfx_j3_kg_ult) sfx('swing'); if (i % 5 === 4) { skRing('kg_burst', PS.x, PS.y, s.r * 0.8, { spd: 1.5 }); G.shake = Math.max(G.shake, 5); sfx('boom'); } for (const q of S.clones) q.sw = 0.25; for (const m of mobsAround(PS.x, PS.y, s.r)) hit(m, mult); }); } return null; }
    // ---- 인법사 ----
    case 'ip_fire': { const T = arT(12), a = arAng(T); PS.face = a; ipSeal('f'); arShoot(id, a, s, mult, { o: { burn: true, el: 'fire' } }); sfx('fire'); return null; }
    case 'ip_water': { const a = j3Aim(); PS.face = a; ipSeal('w'); for (let i = 0; i < 3; i++) skLater(i * 0.07, () => { const R = s.r * [0.35, 0.62, 0.88][i]; for (let j = -1; j <= 1; j++) { const b = a + j * 0.52; skPx('ip_wave', x0 + Math.cos(b) * R * 0.8, y0 + Math.sin(b) * R * 0.8, { a: b, rot: 'p', sc: 1 + 0.35 * i, h: 24, dy: 12, max: 0.5 }); } }); skLater(0.16, () => { for (const j of [-0.45, 0, 0.45]) skPx('ip_splash', x0 + Math.cos(a + j) * s.r * 0.72, y0 + Math.sin(a + j) * s.r * 0.72, { sc: 0.9, spd: 1.4 }); }); sfx('whoosh'); sfx('ice');
      for (const m of mobsInCone(s.r, s.arc, a)) { hit(m, mult, { slow: 1 }); if (!m.dead && !m.d.boss && !m.d.named && !m.d.still) { const b = Math.atan2(m.y - PS.y, m.x - PS.x); for (let i = 0; i < 10; i++) tryMove(m, Math.cos(b) * 0.2, Math.sin(b) * 0.2, mobRadius(m) * 0.6); } } return null; }
    case 'ip_volt': ipSeal('z'); return { s, mult };
    case 'ip_quick': return { s, mult };
    case 'ip_genesis': { const [x, y] = j3Spot(s.range); addFx({ k: 'mark', x, y, r: s.r, col: '#4cd0dc', max: s.ticks * s.gap + 0.6 }); skRing('ip_floor', x, y, s.r * 0.8, { loop: true, max: s.ticks * s.gap + 0.8 }); j3Sfx('ip_ult', 'enrage'); addText(PS.x, PS.y - 1.2, '천지개벽', '#bff6f4', true);
      for (let i = 0; i < s.ticks; i++) { const e = 'fwz'[i % 3], at = 0.4 + i * s.gap; skLater(at - 0.08, () => { for (let j = 0; j < 3; j++) { const b = j * 2.094 + i * 0.9, q = j || i % 3 ? s.r * (0.45 + 0.12 * (i % 3)) : 0; ipBurst(e, x + Math.cos(b) * q, y + Math.sin(b) * q, j ? 0.85 : 1.15, i + j); } }); j3Later(at, () => { G.shake = Math.max(G.shake, 6); if (!SFXBUF.sfx_j3_ip_ult) { sfx(e === 'f' ? 'fire' : e === 'w' ? 'ice' : 'zap'); sfx('boom'); } for (const m of mobsAround(x, y, s.r)) hit(m, mult, ipOpt(e)); }); }
      j3Later(0.4 + s.ticks * s.gap, () => { S.all = true; S.seal = ['f', 'z']; fiSet(2); addText(PS.x, PS.y - 1, '세 인이 열렸다', '#bff6f4', true); }); return null; }
  }
  return { s, mult };
}

// ---- 인법사: 인 ----
function ipOpt(e) { return e === 'f' ? { burn: true, el: 'fire' } : e === 'w' ? { slow: 1 } : { el: 'bolt', zap: true }; }
function ipBurst(e, x, y, sc, i) { const a = i % 2 ? Math.PI * 0.75 : null; if (e === 'f') skPx('ip_pillar', x, y, { sc: 0.75 * sc, a, spd: 1.4 }); else if (e === 'w') skPx('ip_geyser', x, y, { sc: 0.95 * sc, a, spd: 1.5, max: 1.2 }); else { skPx('ds_bolt', x, y, { sc: 1.05 * sc, a }); skRing('f_ring', x, y, 1.6 * sc); } }
function ipSeal(e) { const S = j3S(); if (S.all) return; S.seal.push(e); if (S.seal.length > 2) S.seal.shift(); S.sealT = G.time; const o = S.g; fiSet(S.seal.length); j3Sfx('ip_seal'); addText(PS.x, PS.y - 1, IP_MARK[e][0], IP_MARK[e][1], true); if (o < 2 && S.g >= 2) sfx('buff'); }
function ipKey(S) { return S.seal.slice().sort().join(''); }   // ff fw fz ww wz zz
const IP_TECH = { ff: '큰 불', ww: '회복의 물', zz: '한 점 벼락', fw: '폭발하는 김', wz: '감전 늪', fz: '불벼락' };
function ipTech(key, k, T, x, y) {
  const S = j3S(), hit = (m, v, o) => damageMob(m, v * k, Object.assign({ type: 'phys', sk: 'ip_v', noKnock: true }, o || {}));
  j3Sfx('ip_v'); addText(PS.x, PS.y - 1.2, IP_TECH[key], '#e0fffc', true);
  switch (key) {
    case 'ff': skPx('ip_pillar', x, y, { sc: 1.25, spd: 1.3 }); skRing('hg_boom', x, y, 3); G.shake = Math.max(G.shake, 7); sfx('fire'); sfx('boom'); for (const m of mobsAround(x, y, 3)) hit(m, 11, ipOpt('f')); break;
    case 'ww': skRing('ip_shell', PS.x, PS.y, 3); skPx('ip_geyser', PS.x, PS.y, { sc: 1.1, spd: 1.4, max: 1.2, follow: true }); sfx('revive'); { const v = P.d.maxHp * 0.12; j3Heal(v); addText(PS.x, PS.y, '+' + Math.round(v), '#7dff8a', true); } PS.status = null; for (const m of mobsAround(PS.x, PS.y, 3)) hit(m, 8, ipOpt('w')); break;
    case 'zz': skPx('ds_bolt', x, y, { sc: 1.9 }); skLater(0.06, () => skPx('ds_bolt', x, y, { sc: 1.4, a: Math.PI * 0.75 })); skRing('df_nova', x, y, 1.6); G.shake = Math.max(G.shake, 8); sfx('zap'); sfx('boom'); if (arOk(T)) hit(T, 15, { el: 'bolt', zap: true, noDef: true }); else for (const m of mobsAround(x, y, 1)) hit(m, 15, { el: 'bolt', zap: true, noDef: true }); break;
    case 'fw': skRing('hg_boom', x, y, 3.4); for (let i = 0; i < 5; i++) skPx('kg_smoke', x + Math.cos(i * 1.257) * 2, y + Math.sin(i * 1.257) * 2, { sc: 1.05, spd: 1, al: 0.6 }); skPx('ip_splash', x, y, { sc: 1.5, spd: 1.3 }); G.shake = Math.max(G.shake, 7); sfx('boom'); sfx('ice'); for (const m of mobsAround(x, y, 3.4)) hit(m, 10, m.d.boss || m.d.named ? { slow: 1 } : { stun: 0.8 }); break;
    case 'wz': S.zones = S.zones.filter(z => z.k !== 'swamp'); S.zones.push({ k: 'swamp', x, y, r: 3.2, t: 5.2, max: 5.2, n: 0.1, left: 5, mult: 2.4 * k, map: G.map.id }); sfx('ice'); sfx('zap'); break;
    case 'fz': for (let i = 0; i < 3; i++) { const b = i * 2.094 + G.time, q = i ? 1.5 : 0, px = x + Math.cos(b) * q, py = y + Math.sin(b) * q; j3Later(i * 0.12, () => { skPx('ds_bolt', px, py, { sc: 1.25, a: i % 2 ? Math.PI * 0.75 : null }); skPx('ip_pillar', px, py, { sc: 0.7, spd: 1.6 }); G.shake = Math.max(G.shake, 5); sfx('zap'); if (!i) sfx('fire'); for (const m of mobsAround(x, y, 2.8)) hit(m, 3.8, { burn: true, el: 'bolt', zap: true }); }); } break;
  }
}

// ---- V ----
function j3fTap() {   // 게이지 말고 다른 조건이 있는 V. true = 여기서 끝
  const S = j3S(); if (PS.j3cd > 0) return false; const no = t => { if (!arAuto()) { toast(t, 'warn', 1200); sfx('nope'); } return true; };
  if (P.cls === 'kagemusha' && !S.clones.length) return no('👥 자리를 바꿀 분신이 없습니다'); if (P.cls === 'dualfist' && !arT(9)) return no('🥊 뒤를 잡을 적이 없습니다'); return false;
}
function j3fIdentity(S, k, ang, x, y) {
  switch (P.cls) {
    case 'asura': P.buffs.sr_form = { t: 9999, max: 9999 }; S.v = true; recalc(); skPx('sr_form', x, y, { follow: true }); skRing('sr_ring', x, y, 3); skRing('sr_roar', x, y, 2.2, { h: 6 }); G.shake = Math.max(G.shake, 6); j3Sfx('sr_v', 'enrage'); break;
    case 'dualfist': { const T = arT(9), a = Math.atan2(T.y - y, T.x - x), R = mobRadius(T) + 0.95; let to = null; for (const q of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const px = T.x + Math.cos(a + q) * R, py = T.y + Math.sin(a + q) * R; if (!G.map.isBlocked(px, py)) { to = [px, py]; break; } }
      skPx('df_blink', x, y, { sc: 0.9, spd: 1.6 }); if (to) { PS.x = to[0]; PS.y = to[1]; } PS.target = null; PS.j3inv = Math.max(PS.j3inv || 0, 0.25); PS.face = Math.atan2(T.y - PS.y, T.x - PS.x); S.back = 6; addFx({ k: 'trail', x1: x, y1: y, x2: PS.x, y2: PS.y, col: '#ffe066', max: 0.2 }); skPx('df_blink', PS.x, PS.y, { sc: 0.9, spd: 1.8, t0: 0.15, follow: true }); addText(PS.x, PS.y - 1, '뒤를 잡았다', '#ffd070', true); j3Sfx('df_v', 'teleport'); break; }
    case 'infighter': { const K = Input.keys, ix = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), iy = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0), hot = fiThreat(x, y, 0.5); let a = ix || iy ? Math.atan2(iy - ix, ix + iy) : ang;
      if (arAuto()) { let best = -1; for (let i = 0; i < 8; i++) { const b = ang + i * Math.PI / 4, px = x + Math.cos(b) * 2, py = y + Math.sin(b) * 2; if (G.map.isBlocked(px, py)) continue; const q = (fiThreat(px, py, 0.6) ? 0 : 10) + (iaHazard(px, py) ? 0 : 5) + Math.abs(Math.sin(i * Math.PI / 4)); if (q > best) { best = q; a = b; } } }
      S.duck = 0.35; S.duckOk = false; arRoll(a, 2); PS.j3inv = Math.max(PS.j3inv, 0.35); skPx('if_dash', x, y, { a, rot: true, sc: 0.8, h: 4, al: 0.6 }); if (hot && !fiThreat(PS.x, PS.y, 0.5)) fiDucked(); break; }
    case 'vajra': { const n = Math.floor(S.g); S.g -= n; const v = P.d.maxHp * 0.04 * n; j3Heal(v); addText(x, y, '+' + Math.round(v), '#7dff8a', true); skRing('vj_burst', x, y, 2.7); skRing('vj_wheel', x, y, 2.5, { h: 8 }); G.shake = Math.max(G.shake, 3 + n); j3Sfx('vj_v', 'revive', 'boom'); for (const m of mobsAround(x, y, 2.5)) damageMob(m, 2.76 * n * k, { type: 'phys', sk: 'vj_v' }); break; }
    case 'kagemusha': { const w = aimPoint(); let q = null, bs = 1e9; for (const o of S.clones) { const d = Math.hypot(o.x - w.x, o.y - w.y); if (d < bs) { bs = d; q = o; } } [PS.x, q.x] = [q.x, PS.x]; [PS.y, q.y] = [q.y, PS.y]; q.face = ang; PS.target = null; PS.j3inv = Math.max(PS.j3inv || 0, 0.3); skPx('kg_smoke', PS.x, PS.y, { sc: 0.65, spd: 1.7, al: 0.85 }); skPx('kg_smoke', q.x, q.y, { sc: 0.65, spd: 1.7, al: 0.85 }); addFx({ k: 'trail', x1: x, y1: y, x2: PS.x, y2: PS.y, col: '#a6b8f0', max: 0.25 }); j3Sfx('kg_v', 'teleport'); break; }
    case 'sealmaster': { const T = arT(9), [px, py] = T ? [T.x, T.y] : j3Spot(8), K = k * (1 + pv('ip_p_memory')); skPx('ip_hand', x, y, { follow: true, spd: 1.6, sc: 0.8 });
      if (S.all) { S.all = false; ['fz', 'fw', 'wz'].forEach((q, i) => j3Later(i * 0.25, () => ipTech(q, K, T, px, py))); S.seal = P.buffs.ip_quick ? ['z'] : []; } else { ipTech(ipKey(S), K, T, px, py); S.seal = P.buffs.ip_quick ? [S.seal[1]] : []; } fiSet(S.seal.length); break; }
  }
}
function j3fInit(S) { S.hitT = S.hurtT = -9; S.hitN = 0; if (S.cls === 'kagemusha') { S.clones = []; S.map = G.map && G.map.id; } else if (S.cls === 'sealmaster') S.seal = []; else if (S.cls === 'vajra') S.g = 2; }
function j3fHot(S) { return { asura: S.g >= 60, dualfist: S.g >= 3, infighter: S.g >= 20, vajra: S.g >= 5, kagemusha: S.g >= 3, sealmaster: S.g >= 2 }[P.cls]; }
function j3fHudTxt(S) { return P.cls === 'sealmaster' ? (S.all ? '全' : S.seal.map(e => IP_MARK[e][0]).join('')) : '' + Math.floor(S.g); }

// ---- 그림 ----
Object.assign(SKFX_PROJ, { ip_fire: ['ip_shot', 1.15] });
Object.assign(SKFX_HIT, { sr_claw: 'h_wild', sr_pounce: 'h_wild', sr_roar: 'h_wild', sr_asura: 'h_wild', df_fire: 'h_fire', df_volt: 'h_zap', df_nova: 'h_fire', df_dragon: 'h_fire', if_jab: 'h_ring', if_body: 'h_ring', if_cross: 'h_ring', if_last: 'h_ring', vj_fist: 'h_halo', vj_arhat: 'h_halo', vj_repel: 'h_halo', vj_hands: 'h_halo', vj_v: 'h_halo', kg_tri: 'h_kage', kg_stand: 'h_kage', kg_cross: 'h_kage', kg_night: 'h_kage', ip_fire: 'h_fire', ip_water: 'h_aqua', ip_volt: 'h_zap', ip_genesis: 'h_aqua', ip_v: 'h_aqua' });
Object.assign(SKFX_HITPOS, { h_ring: [0.75, 12], h_halo: [0.6, 14] });
Object.assign(SKFX_R0, { sr_ring: 62, sr_roar: 80, df_nova: 92, df_ring: 92, if_ring: 62, vj_wheel: 84, vj_floor: 50, vj_burst: 92, kg_reap: 52, kg_burst: 100, ip_floor: 50, ip_shell: 80, ip_swamp: 58 });
Object.assign(SKFX_LAYER, { sr_ring: 1, if_ring: 1, vj_floor: 1, ip_floor: 1, ip_swamp: 1 });
Object.assign(SKFX_L0, { df_fire: 100, df_volt: 100, if_jab: 88, if_hook: 98, if_storm: 100, vj_fist: 100 });
Object.assign(J3_FX, {
  asura: ['sr_claw', 'sr_bite', 'sr_dash', 'sr_roar', 'sr_ring', 'sr_arm', 'sr_flame', 'sr_scent', 'sr_form', 'h_wild'],
  dualfist: ['df_fire', 'df_volt', 'df_nova', 'df_ring', 'df_drag_f', 'df_drag_z', 'df_blink', 'df_guts', 'cv_flame_s', 'bm_elec', 'h_fire', 'h_zap'],
  infighter: ['if_jab', 'if_hook', 'if_body', 'if_dash', 'if_storm', 'if_ring', 'if_bell', 'h_ring', 'h_halo'],
  vajra: ['vj_fist', 'vj_wheel', 'vj_floor', 'vj_shell', 'vj_shot', 'vj_burst', 'vj_palm', 'vj_beads', 'h_halo'],
  kagemusha: ['kg_cut', 'kg_slash', 'kg_line', 'kg_reap', 'kg_smoke', 'kg_burst', 'kg_mask', 'h_kage'],
  sealmaster: ['ip_shot', 'ip_wave', 'ip_splash', 'ip_geyser', 'ip_swamp', 'ip_pillar', 'ip_floor', 'ip_shell', 'ip_hand', 'ds_bolt', 'df_nova', 'hg_boom', 'kg_smoke', 'h_fire', 'h_zap', 'h_aqua'],
});
Object.assign(SKFX_ALSO, { sr_scent: ['sr_scent'] });
function j3fFx(id) { return { sr_scent: 'sr_scent', df_guts: 'df_guts', if_bell: 'if_bell', vj_calm: 'vj_beads', kg_mirage: 'kg_mask', ip_quick: 'ip_hand' }[id]; }
function vjBeads(back) {   // 기 구슬: 몸 뒤 · 앞으로 나눠 그림
  const S = j3S(), n = Math.floor(S.g), k = fxCs(); for (let i = 0; i < n; i++) { const a = G.time * 1.5 + i / n * 6.283, dx = Math.cos(a) * 0.95, dy = Math.sin(a) * 0.95; if ((dx + dy < 0) !== back) continue; const [sx, sy0] = W2S(PS.x + dx, PS.y + dy), sy = sy0 - 34 * k, R = 7 * k, g = ctx.createRadialGradient(sx - R * 0.35, sy - R * 0.4, 0.5, sx, sy, R); g.addColorStop(0, '#fffbd8'); g.addColorStop(0.45, '#f0cc3c'); g.addColorStop(1, '#8a5a10'); ctx.save(); ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 10; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, R, 0, 7); ctx.fill(); ctx.restore(); }
}
function j3fFloor() {
  const S = j3S(), c = P.cls;
  if (c === 'vajra') { if (S.ring > 0) { j3mPx('vj_floor', PS.x, PS.y, { sc: fxScR('vj_floor', SKILLS.vj_arhat.r), al: Math.min(0.9, S.ring * 2) }); } vjBeads(true); }
  for (const z of S.zones) if (z.k === 'swamp') { const al = Math.min(1, z.t * 2, (z.max - z.t) * 4 + 0.2); ctx.save(); ctx.globalAlpha = al; arEll(z.x, z.y, z.r, 'rgba(20,90,130,.35)', 'rgba(156,240,238,.6)', 2); ctx.restore(); j3mPx('ip_swamp', z.x, z.y, { sc: fxScR('ip_swamp', z.r), al }); }
  if (c === 'kagemusha' && S.night > 0) arEll(PS.x, PS.y, SKILLS.kg_night.r, `rgba(16,20,46,${0.4 * Math.min(1, S.night * 2)})`, 'rgba(106,124,200,.6)', 2);
}
function j3fBody() {   // 몬스터보다 위
  const S = j3S(), c = P.cls, k = fxCs(), dt = Math.min(0.05, Math.max(0, G.time - (S.dt0 || G.time))); S.dt0 = G.time; for (const q of ['ring', 'night', 'arms']) if (S[q] > 0) S[q] -= dt;
  if (c === 'asura') { if (S.v) j3mPx('sr_flame', PS.x, PS.y, { sc: 0.95, al: 0.55 }); }
  else if (c === 'dualfist') { const n = Math.floor(S.g); if (n) for (const f of [0, 1]) { const a = PS.face + (f ? 1.3 : -1.3); j3mPx(f ? 'bm_elec' : 'cv_flame_s', PS.x + Math.cos(a) * 0.5, PS.y + Math.sin(a) * 0.5, { sc: (f ? 0.3 : 0.32) + 0.06 * n, h: 16, al: 0.45 + 0.15 * n }); } }
  else if (c === 'infighter' && S.g >= 5) { const [sx, sy] = W2S(PS.x, PS.y); ctx.save(); ctx.textAlign = 'center'; ctx.font = `800 ${Math.round(15 + S.g / 5)}px Pretendard, sans-serif`; strokeText(Math.floor(S.g) + ' 연타' + (S.up > 0 ? ' ↑' : ''), sx, sy - 96 * k, S.g >= 20 ? '#ff8a70' : '#ffe0d4', 3); ctx.restore(); }
  else if (c === 'vajra') { vjBeads(false); if (S.stance) j3mPx('vj_shell', PS.x, PS.y, { sc: 1.35, al: 0.8 }); }
  else if (c === 'sealmaster' && (S.seal.length || S.all)) { const [sx, sy] = W2S(PS.x, PS.y), L = S.all ? ['f', 'w', 'z'] : S.seal; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 15px "Noto Serif CJK KR", "Batang", serif'; L.forEach((e, i) => { const x = sx + (i - (L.length - 1) / 2) * 30, y = sy - 100 * k + Math.sin(G.time * 3 + i) * 2, M = IP_MARK[e]; ctx.beginPath(); ctx.arc(x, y, 12.5, 0, 7); ctx.fillStyle = M[2]; ctx.fill(); ctx.strokeStyle = M[1]; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = M[1]; ctx.fillText(M[0], x, y + 1); }); ctx.restore(); }
}
