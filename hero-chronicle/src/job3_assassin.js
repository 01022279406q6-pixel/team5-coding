// ---------- v0.81 J-5 3차 전직 암살자 계열: 팬텀 · 갬블러 · 리퍼 · 베놈 (공통 틀은 job3.js) ----------
function j3Sh() { return j3On() && jobRoot() === 'assassin'; }
const PH_LOOT = { m: ['근접의 힘', '⚔️', '#ff9a7a'], r: ['원거리의 힘', '🏹', '#8fd6ff'], d: ['단단한 힘', '🛡️', '#d8c8a0'], b: ['강자의 힘', '👑', '#ffd84d'] };
const PH_TIME = 30, GB_FULL = 7, VN_MAX = 20, VN_TIME = 6, VN_DOT = 0.2, VN_POP = 0.7, VN_R = 8;
function shSet(n) { const S = j3S(); S.g = Math.max(0, Math.min(J3_ID[P.cls].max, n)); return S.g; }
function shHuge(m) { return !!(m.d.boss || m.d.named || m.d.still); }   // 끌려오지도, 속지도 않는 적
function shLow(m) { return m.maxHp ? m.hp / m.maxHp : 1; }

// ---- 팬텀: 훔친 힘 ----
function phHas(k) { return j3Is('phantom') && PS.j3 && PS.j3.loot && PS.j3.loot.some(q => q.k === k); }
function phKind(m) { return m.d.boss || m.d.named ? 'b' : m.d.ranged || m.d.magic ? 'r' : m.elite || (m.size || 1) >= 1.25 ? 'd' : 'm'; }
function phSteal(m) {
  const S = j3S(), L = S.loot, k = [phKind(m), 'm', 'r', 'd'].find(q => !L.some(o => o.k === q)) || phKind(m), max = PH_TIME * (1 + pv('ph_p_hand'));
  const i = L.findIndex(q => q.k === k); if (i >= 0) L.splice(i, 1); else if (L.length >= 2) L.shift(); L.push({ k, t: max, max }); shSet(L.length); recalc(); const D = PH_LOOT[k];
  addText(PS.x, PS.y - 1, `${D[1]} ${D[0]}`, D[2], true); j3Sfx('ph_steal', 'buff');
}
function phPocket(m) {   // 적마다 한 번만 금화가 나옴
  if (m.phTook) return; m.phTook = true; const n = Math.max(1, Math.round((m.lv || P.lv) * rand(0.6, 1.5) * (m.d.boss ? 10 : m.d.named ? 5 : 1) * (1 + (P.d.goldP || 0)))); P.gold += n; addText(m.x, m.y - 0.6, `+${n} G`, '#ffd84d'); sfx('coin');
}
function j3Bait(m) {   // mobTarget 이 부름: 가짜 보물에 몰림
  if (!j3Is('phantom') || !PS.j3 || shHuge(m) || m.d.ai) return null; for (const z of PS.j3.zones) if (z.k === 'bait' && z.t > 0 && Math.hypot(z.x - m.x, z.y - m.y) < 7) return z; return null;
}
function j3Hide(m) { return !!(P && P.buffs.ph_vanish) && j3Is('phantom') && !shHuge(m) && !m.d.ai && !j3Bait(m); }   // 사라지는 묘기: 일반 몬스터가 나를 놓침

// ---- 피해 ----
function j3sDmg(mob, opts) {
  const S = j3S(), c = P.cls; let k = 1; mob.j3sk = opts.sk;
  if (c === 'venom') return opts.sk === 'vn_dot' || opts.sk === 'vn_v' ? 1 + pv('vn_p_master') : 1;
  if (opts.dot || opts.flat) return 1;
  if (c === 'phantom') { if (phHas('b') && (mob.d.boss || mob.d.named)) k *= 1.15; }
  else if (c === 'gambler') { if (P.buffs.gb_dice) k *= 1 + (S.dice || 0); }
  else if (c === 'reaper') {
    const r = mob.rpR = shLow(mob); if (r <= 0.5) k *= 1 + 0.02 * Math.floor(S.g) + pv('rp_p_hand');
    if (opts.sk === 'rp_exec') k *= 1 + 0.8 * (1 - r); else if (opts.sk === 'rp_bell' && r <= 0.3) k *= 1.3; else if (opts.sk === 'rp_v' && r <= 0.3) k *= 1.5;
  }
  return k;
}
function j3sCrit(mob, opts) { if (opts.dot || opts.ally) return 0; const S = PS.j3; return S && S.sure && S.sure.sk === opts.sk && G.time < S.sure.t ? 1 : 0; }
function j3sCritDmg(mob, opts) { return j3Is('gambler') && PS.j3 ? 0.03 * Math.floor(PS.j3.g) + pv('gb_p_eye') : 0; }
function j3sOnHit(mob, dmg, opts) {
  const S = j3S(), c = P.cls;
  if (c === 'venom') {
    if ((opts.sk === 'vn_dot' || opts.sk === 'vn_v') && P.buffs.vn_blood) { const v = Math.min(S.heal, dmg * 0.05); S.heal -= v; j3Heal(v); }
    if (!opts.dot && opts.sk !== 'vn_v' && SKILLS[opts.sk] && SKILLS[opts.sk].cls === 'venom') vnAdd(mob, opts.sk === 'vn_breath' ? VN_MAX : 1);
    return;
  }
  if (opts.dot || opts.ally || opts.clone || opts.flat) return; S.idle = 0;
  if (c === 'gambler') {
    if (!opts.cr || S.g >= GB_FULL) return; if (S.seq !== G.atkSeq) { S.seq = G.atkSeq; S.seqN = 0; } if (!opts.sk) { if (G.time - S.hitT < 0.4) return; S.hitT = G.time; } else if (S.seqN++ >= 2) return;
    shSet(S.g + 1); if (S.g >= GB_FULL) { addText(PS.x, PS.y - 1.1, '판이 찼다!', '#ffe88a', true); sfx('buff'); }
  } else if (c === 'reaper') {
    if (S.omen && S.omen.m === mob) S.omen.sum += dmg;
    if (mob.d.boss || mob.d.named) {
      mob.rpLost = (mob.rpLost || 0) + dmg / mob.maxHp; let n = Math.min(2, Math.floor(mob.rpLost / 0.05)); mob.rpLost %= 0.05;
      if (shLow(mob) <= 0.5 && G.time - S.hitT >= 1) { S.hitT = G.time; n++; } if (n) j3Add(n);
    }
    if (opts.sk === 'rp_hook') rpPull(mob);
  }
}
function j3sKill(mob) {
  if (!j3Is('reaper')) return; const S = j3S(); j3Add((mob.rpR == null ? 1 : mob.rpR) <= 0.3 ? 2 : 1);
  if (mob.j3sk === 'rp_exec') { PS.cds.rp_exec = 0; addText(PS.x, PS.y - 1, '처형', '#ff9a98', true); }
  if (S.omen && S.omen.m === mob) rpToll(S.omen, true);
}
function j3sTaken(dmg, src) {
  if (!j3Is('phantom')) return dmg; let k = 1; if (P.buffs.ph_vanish) k *= 0.6; if (phHas('d')) k *= 0.88; return k === 1 ? dmg : Math.max(1, Math.round(dmg * k));
}
function j3sRecalc(d) { if (PS.j3 && PS.j3.cls === P.cls && phHas('m')) d.atk *= 1.12; }

// ---- 리퍼 ----
function rpPull(m) {
  const S = j3S(), a = Math.atan2(m.y - PS.y, m.x - PS.x); S.chain = { m, t: 0.35 };
  if (shHuge(m)) { const D = Math.hypot(m.x - PS.x, m.y - PS.y) - mobRadius(m) - 0.9; if (D > 0.3) { const x = PS.x, y = PS.y; PS.target = null; PS.j3inv = Math.max(PS.j3inv || 0, 0.2); j3Step(a, D); addFx({ k: 'trail', x1: x, y1: y, x2: PS.x, y2: PS.y, col: '#e05060', max: 0.25 }); sfx('dash'); } return; }
  if (m.dead) return; for (let i = 0; i < 60 && Math.hypot(m.x - PS.x, m.y - PS.y) > 1.2 + mobRadius(m); i++) tryMove(m, -Math.cos(a) * 0.2, -Math.sin(a) * 0.2, mobRadius(m) * 0.6); m.stun = Math.max(m.stun, 0.4); sfx('whoosh');
}
function rpToll(o, dead) {   // 죽음의 예고가 끝남. 표식의 주인이 먼저 쓰러지면 둘레의 적에게
  const S = j3S(), m = o.m; S.omen = null; const v = o.sum * 0.12; if (v < 1) return; const x = m.x, y = m.y;
  skPx('rp_curse', x, y, { sc: 1.1, spd: 1.8 }); skRing('rp_ring', x, y, 2.6); G.shake = Math.max(G.shake, 6); j3Sfx('rp_omen', 'boom', 'crit'); G.atkSeq = (G.atkSeq || 0) + 1;
  if (!dead) damageMob(m, 1, { type: 'phys', sk: 'rp_omen', flat: v, noKnock: true }); else for (const q of mobsAround(x, y, 3)) if (q !== m) damageMob(q, 1, { type: 'phys', sk: 'rp_omen', flat: v, noKnock: true });
}
// ---- 베놈 ----
function vnAdd(m, n) { if (m.dead) return; const q = m.vn || (m.vn = { n: 0, t: 0, acc: 0 }); q.n = Math.min(VN_MAX, q.n + n); q.t = VN_TIME; }

// ---- 흐르는 시간 ----
function j3sUpdate(dt) {
  const S = j3S(), c = P.cls; if (S.chain && (S.chain.t -= dt) <= 0) S.chain = null; if (S.die && (S.die.t -= dt) <= 0) S.die = null;
  if (c === 'phantom') { let gone = false; for (const q of S.loot) if ((q.t -= dt) <= 0) gone = true; if (gone) { S.loot = S.loot.filter(q => q.t > 0); shSet(S.loot.length); recalc(); addText(PS.x, PS.y - 1, '훔친 힘이 흩어졌다', '#b8b0d8'); } }
  else if (c === 'reaper') { if (S.omen) { S.omen.t -= dt; if (S.omen.m.dead || !G.mobs.includes(S.omen.m)) S.omen = null; else if (S.omen.t <= 0) rpToll(S.omen); } }
  else if (c === 'venom') {
    S.heal = Math.min(P.d.maxHp * 0.02, S.heal + P.d.maxHp * 0.02 * dt); let top = 0; const k = VN_DOT * 0.5 * j3VMul();
    for (const m of G.mobs.slice()) { const q = m.vn; if (!q || m.dead) continue; q.t -= dt; if (q.t <= 0) { m.vn = null; continue; } q.acc += dt; if (Math.hypot(m.x - PS.x, m.y - PS.y) < VN_R) top = Math.max(top, q.n); if (q.acc >= 0.5) { q.acc -= 0.5; damageMob(m, q.n * k, { type: 'phys', sk: 'vn_dot', dot: true, noKnock: true }); } }
    S.g = top;
    for (const z of S.zones) if (z.k === 'mist' && z.left > 0 && (z.n -= dt) <= 0) { z.n += z.gap; z.left--; for (const m of mobsAround(z.x, z.y, z.r)) damageMob(m, z.mult, { type: 'phys', sk: 'vn_mist', noKnock: true }); }
  }
  for (const m of G.mobs) if (m.vnRot > 0) m.vnRot -= dt;
}

// ---- 쓸 수 있는가 · 자동전투 ----
function j3sPre(id, s) { if (id === 'rp_omen' && !arT(10)) { if (!arAuto()) { toast('🕯️ 표식을 새길 적이 없습니다', 'warn', 1200); sfx('nope'); } return false; } return true; }
function j3sAny(id, s, mult) {   // 1 · 2차 스킬도 거침
  const S = j3S(), hit = s.mult > 0 && s.kind !== 'buff' && s.kind !== 'heal';
  if (P.cls === 'phantom') { if (phHas('r')) PS.cds[id] *= 0.88; if (hit && S.ready) { S.ready = false; S.sure = { sk: id, t: G.time + (s.fuse || 0) + (s.hits || s.ticks || 1) * (s.gap || 0.2) + 1.2 }; addText(PS.x, PS.y - 1.2, '빈틈!', '#d4ccf8', true); } }
  else if (P.cls === 'gambler' && hit && S.g >= GB_FULL) { S.g = 0; mult *= 2; addText(PS.x, PS.y - 1.3, '잭팟!!', '#ffe88a', true); skPx('gb_card', PS.x, PS.y, { sc: 0.9, follow: true }); G.shake = Math.max(G.shake, 5); j3Sfx('gb_jackpot', 'coin', 'crit'); }
  return { s, mult };
}
function j3sAutoOk(id, m, isBoss, d) {
  const S = j3S(); if (id === 'gb_swap') return d < 3.2; if (id === 'rp_omen') return isBoss && !S.omen; if (id === 'ph_bait') return !S.zones.some(z => z.k === 'bait'); if (id === 'rp_bell') return isBoss || G.mobs.length > 4; return true;
}
function j3sAuto(m, isBoss, d) {
  const S = j3S();
  switch (P.cls) {
    case 'phantom': return P.hp < P.d.maxHp * 0.5 || (S.loot.some(q => q.t < 1.2) && d < 4); case 'gambler': return !P.buffs.gb_dice;
    case 'reaper': return d < 9 && (S.g >= 9 || shLow(m) <= 0.5); case 'venom': return d < VN_R - 1 && ((m.vn && m.vn.n >= 16) || G.mobs.reduce((v, q) => v + (q.vn && !q.dead ? q.vn.n : 0), 0) >= 40);
  } return false;
}

// ---- 스킬 ----
function j3sCast(id, s, lv, ang, mult) {
  const S = j3S(), type = 'phys', x0 = PS.x, y0 = PS.y, hit = (m, k, o) => damageMob(m, k, Object.assign({ type, sk: id, noKnock: true }, o || {}));
  const flurry = (n, gap, draw, o) => { PS.swing = Math.max(PS.swing, n * gap); for (let i = 0; i < n; i++) j3Later(i * gap, () => { const a = j3Aim(); PS.face = a; PS.swing = Math.max(PS.swing, 0.2); draw(a, i); for (const m of mobsInCone(s.r, s.arc, a)) hit(m, mult, o); }); };
  switch (id) {
    // ---- 팬텀 ----
    case 'ph_dance': flurry(s.hits, s.gap, (a, i) => { const w = [0.5, -0.5, 0.15, -0.15, 0.7, -0.7][i % 6]; skPx(i % 3 === 2 ? 'ph_cut' : 'ph_slash', PS.x + Math.cos(a + w) * 0.5, PS.y + Math.sin(a + w) * 0.5, { a: a + w, rot: true, sc: 1.45 + 0.05 * i, h: 4 + (i % 3) * 7, follow: true, spd: 1.35 }); sfx('swing'); }); return null;
    case 'ph_steal': { const T = arT(s.dist + 1), a = T ? arAng(T) : ang, D = T ? Math.min(s.dist, Math.hypot(T.x - x0, T.y - y0) + mobRadius(T) + 0.9) : s.dist, got = new Set(); PS.face = a; PS.target = null; PS.j3inv = Math.max(PS.j3inv || 0, 0.25);
      j3Step(a, D, () => { for (const m of mobsAround(PS.x, PS.y, 1.2)) got.add(m); }); skPx('ph_dash', x0, y0, { a, rot: true, sc: fxScL('w_charge', a, D + 1), h: 10 }); skPx('ph_smoke', x0, y0, { sc: 0.6, spd: 1.6, al: 0.8 }); sfx('dash');
      const L = [...got], pick = L.find(m => m.d.boss || m.d.named) || L.find(m => m === T) || L[0]; for (const m of L) { hit(m, mult); if (!m.d.noHit) phPocket(m); } if (pick) phSteal(pick); return null; }
    case 'ph_bait': { const [x, y] = j3Spot(s.range), z = { k: 'bait', bait: true, x, y, r: s.r, t: s.fuse, max: s.fuse, map: G.map.id, dead: false }; S.zones.push(z); skPx('ph_smoke', x, y, { sc: 0.7, spd: 1.5 }); sfx('summon');
      j3Later(s.fuse, () => { if (G.map.id !== z.map) return; z.t = 0; z.dead = true; skRing('ph_boom', x, y, s.r, { spd: 1.5 }); skPx('gb_fall', x, y, { sc: 0.9, t0: 0.22 }); skRing('gb_ring', x, y, s.r); G.shake = Math.max(G.shake, 7); sfx('boom'); sfx('coin'); for (const m of mobsAround(x, y, s.r)) hit(m, mult); }); return null; }
    case 'ph_vanish': S.ready = true; skPx('ph_smoke', x0, y0, { sc: 1.1, spd: 1.2 }); sfx('teleport'); return { s, mult };
    case 'ph_night': { S.night = s.hits * s.gap + 0.3; S.nightM = S.night; PS.swing = S.night; j3Sfx('ph_ult', 'enrage'); addText(PS.x, PS.y - 1.2, '한밤의 대도둑', '#d4ccf8', true);
      for (let i = 0; i < s.hits; i++) j3Later(0.15 + i * s.gap, () => { const L = mobsAround(PS.x, PS.y, s.r); let n = 0; skRing('ph_wheel', PS.x, PS.y, 2.2 + (i % 3) * 1.5, { h: 6 + (i % 2) * 10, a: i % 2 ? Math.PI * 0.75 : null, follow: true });
        for (const m of L) { if (n++ < 7) { const b = i * 2.4 + n * 1.7; skPx(i % 2 ? 'ph_cut' : 'ph_dash', m.x - Math.cos(b) * (i % 2 ? 0 : 1.6), m.y - Math.sin(b) * (i % 2 ? 0 : 1.6), { a: b, rot: true, sc: i % 2 ? 1.2 : fxScL('w_charge', b, 3.4), h: 12 }); } hit(m, mult); } G.shake = Math.max(G.shake, 3); SFXBUF.sfx_j3_ph_ult || sfx(i % 2 ? 'swing' : 'whoosh'); });
      j3Later(0.2 + s.hits * s.gap, () => { const max = PH_TIME * (1 + pv('ph_p_hand')), T = arNear(PS.x, PS.y, s.r + 1), want = [T ? phKind(T) : 'm', 'm', 'r']; S.loot = []; for (const k of want) if (S.loot.length < 2 && !S.loot.some(q => q.k === k)) S.loot.push({ k, t: max, max }); shSet(2); recalc(); skPx('ph_loot', PS.x, PS.y, { follow: true }); addText(PS.x, PS.y - 1, S.loot.map(q => PH_LOOT[q.k][1]).join(' ') + ' 가득!', '#d4ccf8', true); sfx('buff'); }); return null; }
    // ---- 갬블러 ----
    case 'gb_coin': { const a0 = arAng(arT(9)), sp = s.spread * Math.PI / 180; PS.face = a0; for (let i = 0; i < s.count; i++) j3Later((i % 3) * 0.02, () => arShoot(id, a0 - sp / 2 + sp * i / (s.count - 1), s, mult, { ttl: 0.55 })); skPx('gb_dart', x0, y0, { a: a0, rot: true, sc: 0.8, h: 10, al: 0.7 }); j3Sfx('gb_coin', 'coin', 'swing'); return null; }
    case 'gb_double': { const a = arAng(arT(12)), win = S.bad >= 2 || Math.random() < 0.5; S.bad = win ? 0 : (S.bad || 0) + 1; PS.face = a; arShoot(id, a, s, mult * (win ? 1.5 : 0.5)); skPx('gb_dart', x0, y0, { a, rot: true, sc: win ? 1.5 : 0.9, h: 12 }); addText(PS.x, PS.y - 1, win ? '두 배!' : '반…', win ? '#ffe88a' : '#b8a888', win); sfx(win ? 'crit' : 'coin'); return null; }
    case 'gb_swap': { let [x, y] = j3Spot(s.dist); if (arAuto() && arOk(IA.tgt)) { const T = IA.tgt, b = arAng(T); x = T.x + Math.cos(b) * (mobRadius(T) + 1.1); y = T.y + Math.sin(b) * (mobRadius(T) + 1.1); } let k = 1; while (k > 0 && G.map.isBlocked(x0 + (x - x0) * k, y0 + (y - y0) * k)) k -= 0.1; if (k > 0) { PS.x = x0 + (x - x0) * k; PS.y = y0 + (y - y0) * k; } PS.target = null; PS.j3inv = Math.max(PS.j3inv || 0, 0.2);
      const z = { k: 'card', x: x0, y: y0, r: s.r, t: 0.5, max: 0.5, map: G.map.id }; S.zones.push(z); addFx({ k: 'trail', x1: x0, y1: y0, x2: PS.x, y2: PS.y, col: '#ffe88a', max: 0.25 }); skPx('gb_card', PS.x, PS.y, { sc: 0.55, spd: 1.6 }); sfx('teleport');
      j3Later(0.5, () => { if (G.map.id !== z.map) return; skPx('gb_card', x0, y0, { sc: 1.35 }); skRing('gb_ring', x0, y0, s.r); G.shake = Math.max(G.shake, 4); sfx('boom'); for (const m of mobsAround(x0, y0, s.r)) hit(m, mult); }); return null; }
    case 'gb_allin': { mult *= 1 + 0.05 * Math.floor(S.g); S.g = 0; const [x, y] = j3Spot(s.range); addFx({ k: 'mark', x, y, r: s.r, col: s.col, max: s.ticks * s.gap + 0.5 }); addText(PS.x, PS.y - 1.2, '올인!', '#ffe88a', true); j3Sfx('gb_ult', 'enrage');
      for (let i = 0; i < s.ticks; i++) { const at = 0.3 + i * s.gap; skLater(at - 0.22, () => { for (let j = 0; j < 3; j++) { const b = i * 2.4 + j * 2.094, q = s.r * (j ? 0.68 : 0.25); skPx('gb_fall', x + Math.cos(b) * q, y + Math.sin(b) * q, { sc: j ? 0.85 : 1.15, a: (i + j) % 2 ? Math.PI * 0.75 : null, al: 0.92 }); } }); j3Later(at, () => { if (i % 3 === 2) skRing('gb_ring', x, y, s.r); G.shake = Math.max(G.shake, i === s.ticks - 1 ? 8 : 3); if (!SFXBUF.sfx_j3_gb_ult) { sfx('coin'); if (i % 2 === 0) sfx('boom'); } for (const m of mobsAround(x, y, s.r)) hit(m, mult); }); } return null; }
    // ---- 리퍼 ----
    case 'rp_reap': flurry(s.hits, s.gap, (a, i) => { skPx('rp_reap', PS.x + Math.cos(a) * 0.9, PS.y + Math.sin(a) * 0.9, { a: a + (i ? 0.25 : -0.25), sc: 1.8 + 0.15 * i, h: 6 + i * 10, follow: true, spd: 1.4 }); skLater(0.05, () => skPx('rp_cut', PS.x + Math.cos(a) * 0.6, PS.y + Math.sin(a) * 0.6, { a: a + (i ? 0.4 : -0.4), rot: true, sc: 1.7, h: 8, follow: true })); G.shake = Math.max(G.shake, 2); sfx('swing'); }); return null;
    case 'rp_exec': { const a = j3Aim(); PS.face = a; PS.swing = 0.35; j3Later(0.1, () => { for (const h of [4, 16]) skPx('rp_line', PS.x, PS.y, { a, rot: true, sc: fxScL('w_charge', a, s.len + 0.6) * (h > 9 ? 0.85 : 1), h, al: h > 9 ? 0.75 : 1 }); skPx('rp_reap', PS.x + Math.cos(a) * s.len * 0.55, PS.y + Math.sin(a) * s.len * 0.55, { a, sc: 1.9, h: 8, spd: 1.3 }); G.shake = Math.max(G.shake, 5); sfx('whoosh'); sfx('crit'); for (const { m } of j3LineHits(PS.x, PS.y, a, s.len, s.w)) hit(m, mult); }); return null; }
    case 'rp_hook': { const a = arAng(arT(11)); PS.face = a; arShoot(id, a, s, mult, { ttl: 0.6 }); j3Sfx('rp_hook', 'swing'); return null; }
    case 'rp_omen': { const T = arT(10); S.omen = { m: T, t: s.dur, max: s.dur, sum: 0 }; skPx('rp_curse', T.x, T.y, { sc: 1, spd: 1.3 }); addText(T.x, T.y - 1, '죽음의 예고', '#ff9a98', true); sfx('darkness'); return { s, mult }; }
    case 'rp_bell': { const T = arT(s.range), [x, y] = T ? [T.x, T.y] : j3Spot(s.range); S.toll = 1.2; PS.swing = 0.9; addFx({ k: 'mark', x, y, r: s.r, col: s.col, max: 0.95 }); skPx('rp_bell', x, y, { sc: 0.95, h: 46 }); j3Sfx('rp_ult', 'guard'); addText(PS.x, PS.y - 1.2, '마지막 종소리', '#ff9a98', true); skLater(0.38, () => skPx('rp_fall', x, y, { sc: 1.55 }));
      j3Later(0.9, () => { skRing('rp_ring', x, y, s.r * 1.2); G.shake = Math.max(G.shake, 11); if (!SFXBUF.sfx_j3_rp_ult) { sfx('boom'); sfx('crit'); } for (const m of mobsAround(x, y, s.r)) hit(m, mult); }); return null; }
    // ---- 베놈 ----
    case 'vn_fang': { const a = j3Aim(); skPx('vn_fang', x0, y0, { a, sc: Math.max(1.15, fxScL('a_stab', a, s.r + 0.6)), follow: true, spd: 1.5, h: 4 }); flurry(s.hits, s.gap, (b, i) => { if (i % 2) skPx('vn_splash', PS.x + Math.cos(b) * 1.6, PS.y + Math.sin(b) * 1.6, { sc: 0.5, spd: 1.8, a: i % 4 === 1 ? Math.PI * 0.75 : null }); sfx('swing'); }); return null; }
    case 'vn_mist': { const [x, y] = j3Spot(s.range), T = s.ticks * s.gap; S.zones.push({ k: 'mist', x, y, r: s.r, t: T + 0.3, max: T + 0.3, n: 0.1, gap: s.gap, left: s.ticks, mult, map: G.map.id }); skRing('vn_burst', x, y, s.r * 0.8); skPx('vn_splash', x, y, { sc: 1.2 }); j3Sfx('vn_mist', 'teleport'); return null; }
    case 'vn_rot': { const a = arAng(arT(12)); PS.face = a; arShoot(id, a, s, mult); sfx('whoosh'); return null; }
    case 'vn_blood': PS.status = null; S.heal = P.d.maxHp * 0.02; return { s, mult };
    case 'vn_breath': { S.breath = s.hits * s.gap + 0.2; S.breathM = S.breath; PS.swing = S.breath; j3Sfx('vn_ult', 'enrage'); for (let i = 0; i < s.hits; i++) j3Later(0.15 + i * s.gap, () => { const a = j3Aim(); PS.face = a; PS.swing = Math.max(PS.swing, 0.2); G.shake = Math.max(G.shake, 4); if (i % 2 === 0 && !SFXBUF.sfx_j3_vn_ult) sfx('flamethrower');
        for (let j = 0; j < 3; j++) { const b = a + ((((i * 5 + j * 7) % 9) / 8) - 0.5) * s.arc * Math.PI / 180 * 0.8, q = s.r * (0.4 + 0.5 * ((i * 3 + j * 4) % 7) / 6); skLater(j * 0.05, () => skPx('vn_splash', PS.x + Math.cos(b) * q, PS.y + Math.sin(b) * q, { sc: 0.75 + 0.1 * j, spd: 1.6, a: j % 2 ? Math.PI * 0.75 : null, al: 0.85 })); }
        for (const m of mobsInCone(s.r, s.arc, a)) hit(m, mult); }); return null; }
  }
  return { s, mult };
}
function j3sProjHit(mob, opts) { if (opts.sk === 'vn_rot') { const deep = mob.vn && mob.vn.n >= 10; mob.vnRot = 8; mob.vnRotK = deep ? 0.25 : 0.15; skPx('vn_splash', mob.x, mob.y, { sc: 0.9, spd: 1.4 }); addText(mob.x, mob.y - 0.8, deep ? '깊은 부식' : '부식', '#c4f050'); } }

// ---- V ----
function j3sTap() {   // 게이지 말고 다른 조건이 있는 V. true = 여기서 끝
  const S = j3S(); if (PS.j3cd > 0) return false; if (P.cls === 'reaper' && S.g >= 5 && !arT(9)) { if (!arAuto()) { toast('⚰️ 거둘 적이 없습니다', 'warn', 1200); sfx('nope'); } return true; } return false;
}
function j3sIdentity(S, k, ang, x, y) {
  const hit = (m, v, sk) => damageMob(m, v * k, { type: 'phys', sk, noKnock: true });
  switch (P.cls) {
    case 'phantom': { const n = S.loot.length, v = P.d.maxHp * 0.08 * n; S.loot = []; shSet(0); recalc(); j3Heal(v); P.mp = Math.min(P.d.maxMp, P.mp + P.d.maxMp * 0.08 * n); addText(x, y, '+' + Math.round(v), '#7dff8a', true); skRing('ph_boom', x, y, 3.2, { spd: 1.7, al: 0.85 }); skPx('gb_fall', x, y, { sc: 0.9, t0: 0.2 }); skRing('gb_ring', x, y, 3.2); G.shake = Math.max(G.shake, 4 + n); j3Sfx('ph_v', 'coin', 'boom'); for (const m of mobsAround(x, y, 3.2)) hit(m, 7 * n, 'ph_v'); break; }
    case 'gambler': { let n = 1 + Math.floor(Math.random() * 6); if (n === 1 && P.buffs.gb_luck) n = 2 + Math.floor(Math.random() * 5); S.die = { n, t: 1.9, max: 1.9 }; j3Sfx('gb_v', 'click');
      j3Later(0.45, () => { if (n === 1) { PS.j3cd *= 0.5; addText(PS.x, PS.y - 1.6, '1 — 다시 한번', '#b8a888', true); sfx('nope'); } else if (n < 6) { S.dice = 0.06 * (n - 1); P.buffs.gb_dice = { t: 10, max: 10 }; recalc(); addText(PS.x, PS.y - 1.6, `${n} — 피해 +${6 * (n - 1)}%`, '#ffe88a', true); skPx('gb_luck', PS.x, PS.y, { follow: true, spd: 1.3 }); sfx('buff'); } else { shSet(GB_FULL); addText(PS.x, PS.y - 1.6, '6 — 잭팟 장전!', '#fff2a8', true); skPx('gb_card', PS.x, PS.y, { sc: 1.1, follow: true }); G.shake = Math.max(G.shake, 5); sfx('crit'); } }); break; }
    case 'reaper': { S.g -= 5; const T = arT(9), a = Math.atan2(T.y - y, T.x - x), R = mobRadius(T) + 0.95; let to = null; for (const q of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const px = T.x + Math.cos(a + q) * R, py = T.y + Math.sin(a + q) * R; if (!G.map.isBlocked(px, py)) { to = [px, py]; break; } }
      skPx('rp_blink', x, y, { sc: 0.9, spd: 1.6 }); if (to) { PS.x = to[0]; PS.y = to[1]; } PS.target = null; PS.j3inv = Math.max(PS.j3inv || 0, 0.3); const b = PS.face = Math.atan2(T.y - PS.y, T.x - PS.x); addFx({ k: 'trail', x1: x, y1: y, x2: PS.x, y2: PS.y, col: '#e05060', max: 0.25 }); j3Sfx('rp_v', 'teleport');
      j3Later(0.08, () => { skPx('rp_reap', PS.x + Math.cos(b) * 0.4, PS.y + Math.sin(b) * 0.4, { a: b, sc: 2.4, h: 10, spd: 1.3 }); skPx('rp_cut', PS.x + Math.cos(b) * 0.8, PS.y + Math.sin(b) * 0.8, { a: b, rot: true, sc: 1.9, h: 12 }); G.shake = Math.max(G.shake, 6); if (!SFXBUF.sfx_j3_rp_v) { sfx('swing'); sfx('crit'); } if (arOk(T)) hit(T, 11, 'rp_v'); }); break; }
    case 'venom': { let n = 0; for (const m of G.mobs.slice()) { const q = m.vn; if (!q || m.dead || Math.hypot(m.x - x, m.y - y) > VN_R + mobHurt(m)) continue; m.vn = null; if (n++ < 9) { skPx('vn_splash', m.x, m.y, { sc: 0.7 + q.n * 0.015, spd: 1.9 }); skRing('vn_burst', m.x, m.y, 0.9 + q.n * 0.06, { spd: 1.3 }); } hit(m, VN_POP * q.n, 'vn_v'); } S.g = 0; G.shake = Math.max(G.shake, 5 + Math.min(4, n)); j3Sfx('vn_v', 'boom', 'teleport'); break; }
  }
}
function j3sInit(S) { S.hitT = -9; S.bad = 0; if (S.cls === 'phantom') S.loot = []; }
function j3sHot(S) { return { phantom: S.g >= 2, gambler: S.g >= GB_FULL || !!P.buffs.gb_dice, reaper: S.g >= 5, venom: S.g >= 15 }[P.cls]; }
function j3sHudTxt(S) { return P.cls === 'phantom' ? S.loot.map(q => PH_LOOT[q.k][1]).join('') : '' + Math.floor(S.g); }

// ---- 그림 ----
Object.assign(SKFX_PROJ, { gb_coin: ['gb_coin', 0.95], gb_double: ['gb_coin', 1.7], rp_hook: ['rp_hook', 1.2], vn_rot: ['vn_shot', 1.35] });
Object.assign(SKFX_HIT, { ph_dance: 'h_phan', ph_steal: 'h_phan', ph_bait: 'h_phan', ph_night: 'h_phan', ph_v: 'h_phan', gb_coin: 'h_coin', gb_double: 'h_coin', gb_swap: 'h_coin', gb_allin: 'h_coin', rp_reap: 'h_reap', rp_exec: 'h_reap', rp_hook: 'h_reap', rp_omen: 'h_reap', rp_bell: 'h_reap', rp_v: 'h_reap', vn_fang: 'h_toxin', vn_mist: 'h_toxin', vn_rot: 'h_toxin', vn_breath: 'h_toxin', vn_v: 'h_toxin' });
Object.assign(SKFX_R0, { ph_boom: 100, ph_wheel: 70, gb_ring: 62, rp_ring: 62, vn_burst: 80, vn_cloud: 96, vn_pool: 44 });
Object.assign(SKFX_LAYER, { gb_ring: 1, rp_ring: 1, vn_pool: 1 });
Object.assign(J3_FX, {
  phantom: ['ph_cut', 'ph_slash', 'ph_dash', 'ph_smoke', 'ph_chest', 'ph_boom', 'ph_wheel', 'ph_mask', 'ph_loot', 'gb_fall', 'gb_ring', 'h_phan'],
  gambler: ['gb_coin', 'gb_fall', 'gb_card', 'gb_dart', 'gb_ring', 'gb_luck', 'h_coin'],
  reaper: ['rp_reap', 'rp_cut', 'rp_line', 'rp_hook', 'rp_curse', 'rp_bell', 'rp_fall', 'rp_ring', 'rp_blink', 'rp_aura', 'h_reap'],
  venom: ['vn_fang', 'vn_shot', 'vn_cloud', 'vn_pool', 'vn_splash', 'vn_breath', 'vn_burst', 'vn_blood', 'h_toxin'],
});
function j3sFx(id) { return { ph_vanish: 'ph_mask', gb_luck: 'gb_luck', rp_omen: 'rp_aura', vn_blood: 'vn_blood' }[id]; }
function shPips(n, max, on, off) { const [sx, sy] = W2S(PS.x, PS.y), k = fxCs(), y = sy - 98 * k; ctx.save(); for (let i = 0; i < max; i++) { const x = sx + (i - (max - 1) / 2) * 10; ctx.beginPath(); ctx.arc(x, y, 3.8, 0, 7); ctx.fillStyle = i < n ? on : 'rgba(10,8,16,.55)'; ctx.fill(); ctx.strokeStyle = off; ctx.lineWidth = 1.3; ctx.stroke(); } ctx.restore(); }
const DIE_PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
function gbDie(D) {   // 머리 위에서 구르다 멈추는 주사위
  const [sx, sy] = W2S(PS.x, PS.y), k = fxCs(), e = D.max - D.t, roll = e < 0.45, n = roll ? 1 + Math.floor(e * 24) % 6 : D.n, R = 15 * k * (roll ? 1 : 1 + 0.5 * Math.max(0, 0.7 - e) * 2), y = sy - 122 * k - (roll ? Math.abs(Math.sin(e * 14)) * 22 * k : 0);
  ctx.save(); ctx.globalAlpha *= Math.min(1, D.t * 3); ctx.translate(sx, y); ctx.rotate(roll ? e * 20 : 0); ctx.shadowColor = '#ffc83c'; ctx.shadowBlur = roll ? 6 : 16; ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.roundRect(-R, -R, R * 2, R * 2, R * 0.35); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#a86a14'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = n === 1 ? '#d02a2a' : '#2a1804'; for (const [a, b] of DIE_PIP[n]) { ctx.beginPath(); ctx.arc(a * R * 0.5, b * R * 0.5, R * (n === 1 ? 0.24 : 0.17), 0, 7); ctx.fill(); } ctx.restore();
}
function rpChain(x, y, h) {   // 나와 갈고리를 잇는 사슬
  const [ax, ay0] = W2S(PS.x, PS.y), [bx, by0] = W2S(x, y), ay = ay0 - 24 * fxCs(), by = by0 - (h || 24) * fxCs(), L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.floor(L / 9)), a = Math.atan2(by - ay, bx - ax); ctx.save();
  for (let i = 0; i <= n; i++) { ctx.save(); ctx.translate(ax + (bx - ax) * i / n, ay + (by - ay) * i / n + Math.sin(i * 0.6 + G.time * 20) * 1.5); ctx.rotate(a); ctx.strokeStyle = i % 2 ? '#ff9a98' : '#a02c40'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 5, i % 2 ? 2.6 : 1.2, 0, 0, 7); ctx.stroke(); ctx.restore(); } ctx.restore();
}
function j3sFloor() {
  const S = j3S();
  for (const z of S.zones) {
    const al = Math.max(0, Math.min(1, z.t * 2, (z.max - z.t) * 5 + 0.2));
    if (z.k === 'mist') { ctx.save(); ctx.globalAlpha = al; arEll(z.x, z.y, z.r, 'rgba(60,110,20,.34)', 'rgba(196,240,80,.55)', 2); ctx.restore(); j3mPx('vn_pool', z.x, z.y, { sc: fxScR('vn_pool', z.r * 0.8), al: al * 0.8 }); }
    else if (z.k === 'bait') { const q = 1 - z.t / z.max; arEll(z.x, z.y, z.r, 'rgba(116,96,180,.18)', 'rgba(212,204,248,.55)', 2); arEll(z.x, z.y, z.r * q, 'rgba(255,200,60,.16)', null); j3mPx('ph_chest', z.x, z.y, { sc: 1 + 0.08 * Math.sin(G.time * (6 + 20 * q)), al }); }
    else if (z.k === 'card') { const [sx, sy] = W2S(z.x, z.y); ctx.save(); ctx.translate(sx, sy - 14); ctx.rotate(Math.sin(G.time * 30) * 0.12); ctx.fillStyle = '#fffbe8'; ctx.strokeStyle = '#a86a14'; ctx.lineWidth = 2; ctx.shadowColor = '#ffc83c'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.roundRect(-11, -16, 22, 32, 3); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke(); ctx.fillStyle = '#c8202c'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0); ctx.fill(); ctx.restore(); }
  }
  if (S.night > 0) arEll(PS.x, PS.y, SKILLS.ph_night.r, `rgba(12,10,30,${0.5 * Math.min(1, S.night * 2)})`, 'rgba(168,152,224,.6)', 2);
  if (S.omen && !S.omen.m.dead) arEll(S.omen.m.x, S.omen.m.y, 0.9 + mobRadius(S.omen.m), 'rgba(160,44,64,.25)', 'rgba(255,154,152,.7)', 2);
}
function j3sBody() {   // 몬스터보다 위
  const S = j3S(), c = P.cls, k = fxCs(), dt = Math.min(0.05, Math.max(0, G.time - (S.dt0 || G.time))); S.dt0 = G.time; for (const q of ['night', 'breath']) if (S[q] > 0) S[q] -= dt;
  if (c === 'phantom') { if (S.loot.length) { const [sx, sy] = W2S(PS.x, PS.y); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '14px sans-serif'; S.loot.forEach((q, i) => { const x = sx + (i - (S.loot.length - 1) / 2) * 32, y = sy - 102 * k + Math.sin(G.time * 3 + i) * 2, D = PH_LOOT[q.k]; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fillStyle = 'rgba(18,14,40,.85)'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 13, -1.571, -1.571 + 6.283 * Math.min(1, q.t / q.max)); ctx.strokeStyle = D[2]; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(D[1], x, y + 1); }); ctx.restore(); } }
  else if (c === 'gambler') { if (S.g >= 1) shPips(Math.floor(S.g), GB_FULL, S.g >= GB_FULL && Math.floor(G.time * 8) % 2 ? '#ffffff' : '#ffc83c', '#a86a14'); if (S.die) gbDie(S.die); }
  else if (c === 'reaper') {
    if (S.g >= 1) shPips(Math.floor(S.g), 10, '#e05060', S.g >= 5 ? '#ff9a98' : '#5a2036'); if (S.chain) rpChain(S.chain.m.x, S.chain.m.y); for (const p of G.projs) if (p.sk === 'rp_hook') rpChain(p.x, p.y);
    if (S.omen) { const m = S.omen.m, [sx, sy] = W2S(m.x, m.y), y = sy - (62 + 34 * Math.min(2.4, m.size || 1)) * k; ctx.save(); ctx.textAlign = 'center'; ctx.font = `800 ${Math.round(17 * k)}px Pretendard, sans-serif`; strokeText('💀 ' + Math.ceil(S.omen.t), sx, y, '#ff9a98', 3); ctx.restore(); }
  } else if (c === 'venom') {
    for (const z of S.zones) if (z.k === 'mist') j3mPx('vn_cloud', z.x, z.y, { sc: fxScR('vn_cloud', z.r), al: 0.62 * Math.max(0, Math.min(1, z.t * 2, (z.max - z.t) * 5 + 0.2)) });
    if (S.breath > 0) { const s = SKILLS.vn_breath, al = Math.min(1, S.breath * 4); for (const w of [-0.5, 0, 0.5]) j3mPx('vn_breath', PS.x + Math.cos(PS.face) * 0.4, PS.y + Math.sin(PS.face) * 0.4, { a: PS.face + w, rot: true, sc: Math.max(1.6, fxScL('hg_flame', PS.face + w, s.r)), h: 22, al: al * (w ? 0.75 : 1) }); }
    ctx.save(); ctx.textAlign = 'center'; for (const m of G.mobs) { const q = m.vn; if (!q || m.dead) continue; const [sx, sy] = W2S(m.x, m.y), full = q.n >= VN_MAX, y = sy + 15; ctx.beginPath(); ctx.arc(sx, y, full ? 10.5 : 8.5, 0, 7); ctx.fillStyle = 'rgba(16,34,10,.85)'; ctx.fill(); ctx.beginPath(); ctx.arc(sx, y, full ? 10.5 : 8.5, -1.571, -1.571 + 6.283 * q.n / VN_MAX); ctx.strokeStyle = full ? '#f0ffb0' : '#8ccc28'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.font = '800 10px Pretendard, sans-serif'; ctx.fillStyle = full ? '#f0ffb0' : '#c4f050'; ctx.fillText(q.n, sx, y + 3.5); } ctx.restore();
  }
}
