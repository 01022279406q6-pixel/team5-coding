// ---------- v0.62 나이트메어 N-2 ⑤: 중요 보스 새 패턴 7 ----------
// 기획: docs/나이트메어_보스기획안.md 3장. 하드 기믹(HB) 위에 하나씩 더 얹음 — 나이트메어 이상 · 스토리 맵에서만 (nmStory).
// 경고는 화면 · 소리 · 짧은 대사만 (패턴을 알려 주는 글 없음).
// v0.63 N-4: 무한 모드 나이트메어 런(nm_coop.js nmInf)에서도 켬 — 균열 보스가 이 7명이면 섬 · 기억의 보스방에서 그대로 (맵 지점은 nmpCenter 로 옮김)
function nmP() { return typeof nmStory === 'function' && (nmStory() || nmInf()); }
// 패턴이 쓰는 「방 가운데」: 스토리 · 기억의 보스방은 그 방 가운데, 섬은 균열 보스가 나타난 자리 (infinite.js 가 G.inf.ctr 에 둠)
function nmpCenter() { const I = G.inf; if (G.map && G.map.inf && !G.map.infRoom && I && I.ctr) return I.ctr; return nmRoomCenter(G.map); }
// 둥지 바위 방향: 스토리는 입구 쪽을 기준으로 좌우, 섬은 보스가 나타날 때 내가 있던 쪽 기준
function nmpFront(c) { const I = G.inf; if (G.map && G.map.inf && !G.map.infRoom && I && I.ctrFrom) return Math.atan2(I.ctrFrom[1] - c[1], I.ctrFrom[0] - c[0]); return Math.atan2(G.map.start.y - c[1], G.map.start.x - c[0]); }
// HB[type][key] 뒤에 나이트메어 동작을 덧붙임 (원래 반환값 유지)
function nmWrap(type, key, fn) {
  const H = HB[type] = HB[type] || {}, orig = H[key];
  H[key] = function (m, a, b) { const r = orig ? orig.call(this, m, a, b) : undefined; if (nmP()) { const r2 = fn(m, a, b, r); if (r2 !== undefined) return r2; } return r; };
}
function nmSay(m, txt) { toast(faceTag(m.d.face) + `${m.d.name}: 「${txt}」`, 'boss', 2600); }

// ======================================================================
// 3-1 그롬 「거인의 함성」 — HP 80%부터 25초(분노 18초)마다, 서 있는 깃발마다 반지름 5 함성 고리 → 피해 + 밀려남
// ======================================================================
const NMP_SHOUT_AT = 0.8, NMP_SHOUT_CD = 25, NMP_SHOUT_CD_RAGE = 18, NMP_SHOUT_WARN = 1.5, NMP_SHOUT_R = 5;
nmWrap('grom', 'tick', (m, dt) => {
  const S = G.hb.nmShout;
  if (S) {
    S.t -= dt; if (S.t > 0) { if (S.drum > 0 && (S.drum -= dt) <= 0 && S.beat < 3) { S.beat++; S.drum = 0.45; sfx('hit'); } return; }
    G.hb.nmShout = null; const fl = (G.hb.flags || []).filter(f => f.mob && !f.mob.dead);
    let best = null, bd = 1e9; for (const f of fl) { addFx({ k: 'ring', x: f.x, y: f.y, r: NMP_SHOUT_R, col: '#ff6a4a', max: 0.6 }); const d = Math.hypot(PS.x - f.x, PS.y - f.y); if (d < bd) { bd = d; best = f; } }
    sfx('roar'); G.shake = Math.max(G.shake, 9);
    if (best && bd < NMP_SHOUT_R && !PS.dead) { const k = bd / NMP_SHOUT_R; if (!PS.god) trueHurt(P.d.maxHp * (0.25 - 0.15 * k), '#ff8a6a'); nmKnock(best.x, best.y, 6 - 4 * k); G.hb.nmShoutHits = (G.hb.nmShoutHits || 0) + 1; }
    return;
  }
  if (!m.aggro || m.hp / m.maxHp >= NMP_SHOUT_AT) return;
  if (m.nmShoutCd == null) m.nmShoutCd = 3;
  m.nmShoutCd -= dt; if (m.nmShoutCd > 0) return;
  m.nmShoutCd = m.enraged ? NMP_SHOUT_CD_RAGE : NMP_SHOUT_CD;
  if (!(G.hb.flags || []).some(f => f.mob && !f.mob.dead)) return;
  G.hb.nmShout = { t: NMP_SHOUT_WARN, drum: 0.01, beat: 0 }; G.hb.nmShoutN = (G.hb.nmShoutN || 0) + 1; nmSay(m, '모두 내 깃발 아래로!');
});
function nmFree(x, y) { const r = PLAYER_R; return !G.map.isBlocked(x, y) && !G.map.isBlocked(x + r, y) && !G.map.isBlocked(x - r, y) && !G.map.isBlocked(x, y + r) && !G.map.isBlocked(x, y - r) && !HB_BLOCK.some(f => f(x, y)); }
// (x, y) 에서 멀어지는 쪽으로 n 칸 밀기 — 벽에 부딪히면 1초 기절
function nmKnock(x, y, n) {
  let a = Math.atan2(PS.y - y, PS.x - x); if (!isFinite(a)) a = 0; const steps = Math.ceil(n / 0.25);
  for (let i = 0; i < steps; i++) G.delayed.push({ t: i * 0.012, fn: () => {
    if (PS.dead || PS._nmWall) return; const nx = PS.x + Math.cos(a) * 0.25, ny = PS.y + Math.sin(a) * 0.25;
    if (!nmFree(nx, ny)) { PS._nmWall = true; if (!ccImmune('stagger')) { PS.cc = { k: 'stagger', t: 1, max: 1 }; PS.target = null; } addText(PS.x, PS.y - 0.9, '쿵!', '#ffb07a', true); G.shake = Math.max(G.shake, 6); G.hb.nmWallStun = (G.hb.nmWallStun || 0) + 1; return; }
    PS.x = nx; PS.y = ny;
  } });
  G.delayed.push({ t: steps * 0.012 + 0.05, fn: () => { PS._nmWall = false; } });
}
HB_GLOBAL.floor.push(() => {
  const S = G.hb.nmShout; if (!S || !nmP()) return; const k = 1 - S.t / NMP_SHOUT_WARN;
  for (const f of G.hb.flags || []) { if (!f.mob || f.mob.dead) continue;
    ctx.globalAlpha = 0.16 + 0.22 * k; ctx.fillStyle = '#ff3b2a'; ctx.beginPath(); ctx.arc(f.x, f.y, NMP_SHOUT_R, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.85; ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 0.1; ctx.stroke(); ctx.beginPath(); ctx.arc(f.x, f.y, NMP_SHOUT_R * k, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
});

// ======================================================================
// 3-2 에이린 「맹세의 검무」 — 빛의 검진 3번에 1번(HP 50% 아래 2번에 1번) 거꾸로(6→1). 거꾸로일 때 판 테두리 금빛
// ======================================================================
const NMP_SWORD_DMG = 0.15, NMP_BRAND_T = 3, NMP_BRAND_MUL = 1.2;
{ const orig = hbaElfSwords;
  hbaElfSwords = function (m) {
    orig(m); if (!nmP() || !G.hb.swords) return;
    m.nmSwN = (m.nmSwN || 0) + 1; G.hb.nmSwHits = 0;
    if (m.enraged) {   // 분노: 검 8자루
      const S = G.hb.swords, cx = S.reduce((v, q) => v + q.x, 0) / S.length, cy = S.reduce((v, q) => v + q.y, 0) / S.length, a0 = Math.atan2(S[0].y - cy, S[0].x - cx), a1 = Math.atan2(S[1].y - cy, S[1].x - cx), dir = Math.sin(a1 - a0) >= 0 ? 1 : -1;
      G.hb.swords = []; for (let i = 0; i < 8; i++) { const a = a0 + dir * i * Math.PI / 4, t = ELF_SWORD_WARN + i * ELF_SWORD_GAP; G.hb.swords.push({ n: i + 1, x: cx + Math.cos(a) * ELF_SWORD_R, y: cy + Math.sin(a) * ELF_SWORD_R, t, max: t }); }
    }
    const rev = m.nmSwN % (m.hp / m.maxHp < 0.5 ? 2 : 3) === 0; G.hb.swordsRev = rev;
    if (!rev) return;
    const N = G.hb.swords.length; for (const s of G.hb.swords) { s.t = s.max = ELF_SWORD_WARN + (N - s.n) * ELF_SWORD_GAP; }
    G.hb.nmRevN = (G.hb.nmRevN || 0) + 1; sfx('judgment_bell'); nmSay(m, '맹세는 거꾸로도 지켜진다.');
  }; }
{ const orig = hbaSwordHit;
  hbaSwordHit = function (m, s) {
    if (!nmP()) return orig(m, s);
    addFx({ k: 'ring', x: s.x, y: s.y, r: ELF_SWORD_HIT, col: '#fff3a0', max: 0.35 }); addPx('zap', s.x, s.y, { h: 10 }); sfx('sword_ring');
    if (PS.dead || PS.god || Math.hypot(PS.x - s.x, PS.y - s.y) > ELF_SWORD_HIT + 0.2) return;
    trueHurt(P.d.maxHp * NMP_SWORD_DMG, '#fff3a0'); addText(PS.x, PS.y - 0.9, '빛의 검!', '#fff3a0', true); G.hb.swordHits = (G.hb.swordHits || 0) + 1;
    G.hb.nmSwHits = (G.hb.nmSwHits || 0) + 1;
    if (G.hb.nmSwHits >= 2) { G.nmBrand = G.time + NMP_BRAND_T; addText(PS.x, PS.y - 1.4, '맹세의 낙인', '#ffd34d', true); }
  }; }
function nmBrandMul() { return G.nmBrand > G.time ? NMP_BRAND_MUL : 1; }
HB_GLOBAL.floor.push(() => {   // 거꾸로 판: 검 여섯 자리를 두르는 금빛 테두리
  const S = G.hb.swords; if (!S || !G.hb.swordsRev || !nmP()) return;
  let cx = 0, cy = 0; for (const s of S) { cx += s.x; cy += s.y; } cx /= S.length; cy /= S.length;
  ctx.globalAlpha = 0.85 + 0.15 * Math.sin(G.time * 10); ctx.strokeStyle = '#ffc83a'; ctx.lineWidth = 0.22;
  ctx.beginPath(); ctx.arc(cx, cy, ELF_SWORD_R + ELF_SWORD_HIT + 0.35, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
});

// ======================================================================
// 3-3 파프니르 「황금 탐욕」 — HP 70 · 40 · 15%: 금화 무더기 6개. 3개째 주우면 그쪽으로 돌진 — 둥지 바위 뒤면 박혀 4초 기절
// ======================================================================
const NMP_GREED_AT = [0.7, 0.4, 0.15], NMP_GOLD_N = 6, NMP_GOLD_GET = 3, NMP_GOLD_T = 30, NMP_DASH_WARN = 1, NMP_DASH_DMG = 0.35, NMP_DASH_STUN = 4, NMP_DASH_VULN = 1.25, NMP_ROCK_R = 1.0;
nmWrap('fafnir', 'tick', (m, dt) => {
  const H = G.hb;
  if (!H.nmRocks) { const c = nmpCenter(), a = nmpFront(c); H.nmRocks = [1, -1].map(s => hbaSpot(c[0], c[1], a + s * Math.PI / 2, 5, 1.0)); }
  m.nmGreedN = m.nmGreedN || 0;
  if (!m.gim && m.nmGreedN < NMP_GREED_AT.length && m.hp / m.maxHp < NMP_GREED_AT[m.nmGreedN] && !H.nmGold) {
    m.nmGreedN++; const c = nmpCenter();
    H.nmGold = { piles: hbbSpots(c[0], c[1], 8, NMP_GOLD_N, 2.6).map(q => ({ x: q[0], y: q[1] })), got: 0, t: NMP_GOLD_T };
    sfx('coin'); nmSay(m, '내 것이다. 전부.'); const el = document.getElementById('goldHud'); if (el) { el.classList.add('nmShake'); setTimeout(() => el.classList.remove('nmShake'), 1200); }
  }
  const Gd = H.nmGold;
  if (Gd && !Gd.dash) {
    Gd.t -= dt;
    for (const p of Gd.piles) if (!p.got && !PS.dead && Math.hypot(PS.x - p.x, PS.y - p.y) < 0.95) { p.got = true; Gd.got++; sfx('coin'); addText(p.x, p.y - 0.8, '금화 ' + Gd.got, '#ffd84d', true); }
    if (Gd.got >= NMP_GOLD_GET) { Gd.dash = { t: NMP_DASH_WARN, a: Math.atan2(PS.y - m.y, PS.x - m.x), x: m.x, y: m.y, len: Math.hypot(PS.x - m.x, PS.y - m.y) + 4 }; m.wind = NMP_DASH_WARN + 0.3; m.onWind = () => {}; sfx('warn'); addFx({ k: 'ring', x: m.x, y: m.y, r: 1.6, col: '#ffd84d', max: 0.5 }); }
    else if (Gd.t <= 0) {   // 아무것도 안 주웠으면 금화가 굳어 벽으로
      if (!Gd.got) for (const p of Gd.piles) (H.walls = H.walls || []).push({ x: p.x, y: p.y, t: FAF_WALL_T });
      H.nmGold = null;
    }
  }
  if (Gd && Gd.dash) { Gd.dash.t -= dt; if (Gd.dash.t <= 0) { nmFafDash(m, Gd.dash); H.nmGold = null; } return true; }
});
function nmFafDash(m, D) {
  const ca = Math.cos(D.a), sa = Math.sin(D.a); let stop = D.len, rock = null;
  for (const r of G.hb.nmRocks || []) { const rx = r[0] - D.x, ry = r[1] - D.y, al = rx * ca + ry * sa, pp = Math.abs(-rx * sa + ry * ca); if (al > 0 && al < stop && pp < NMP_ROCK_R + mobRadius(m) * 0.5) { stop = al - NMP_ROCK_R - 0.3; rock = r; } }
  let x = D.x, y = D.y; for (let d = 0; d < stop; d += 0.25) { const nx = D.x + ca * d, ny = D.y + sa * d; if (G.map.isBlocked(nx, ny)) break; x = nx; y = ny; }
  addFx({ k: 'trail', x1: D.x, y1: D.y, x2: x, y2: y, col: '#ffd84d', max: 0.4 }); m.x = x; m.y = y; sfx('boar_charge'); G.shake = Math.max(G.shake, 8);
  const rx = PS.x - D.x, ry = PS.y - D.y, al = rx * ca + ry * sa, pp = Math.abs(-rx * sa + ry * ca);
  if (!PS.dead && al > -0.5 && al < Math.hypot(x - D.x, y - D.y) + 1 && pp < 1.4) { if (!PS.god) trueHurt(P.d.maxHp * NMP_DASH_DMG, '#ffd84d'); nmKnock(m.x, m.y, 3); addText(PS.x, PS.y - 0.9, '탐욕의 돌진!', '#ffd84d', true); G.hb.nmDashHit = (G.hb.nmDashHit || 0) + 1; }
  if (rock) { m.stun = NMP_DASH_STUN; m.nmVulnT = G.time + NMP_DASH_STUN; addPx('quake', rock[0], rock[1], { sc: 1.8 }); sfx('boom'); addText(m.x, m.y - 1.6, '쿵! 바위에 박혔다', '#7dff8a', true); G.hb.nmRockStun = (G.hb.nmRockStun || 0) + 1; if (typeof nmcGimmick === 'function') nmcGimmick(); }
}
HB_BLOCK.push((x, y) => { const R = G.hb && G.hb.nmRocks; if (!R || !nmP() || !infRoomIs('hoard')) return false; for (const r of R) if (Math.hypot(x - r[0], y - r[1]) < 0.8) return true; return false; });   // v0.63 무한: 파프니르를 부른 섬도
HB_GLOBAL.floor.push(() => {
  if (!nmP()) return; const Gd = G.hb.nmGold;
  if (Gd) {
    for (const p of Gd.piles) if (!p.got && !Gd.dash) { ctx.globalAlpha = 0.85; ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(p.x, p.y, 0.55, 0, 7); ctx.fill(); ctx.strokeStyle = '#a8740a'; ctx.lineWidth = 0.08; ctx.stroke(); ctx.globalAlpha = 1; }
    const D = Gd.dash; if (D) { ctx.save(); ctx.translate(D.x, D.y); ctx.rotate(D.a); ctx.globalAlpha = 0.3 + 0.35 * (1 - D.t / NMP_DASH_WARN); ctx.fillStyle = '#ff3b3b'; ctx.fillRect(0, -1.1, D.len, 2.2); ctx.restore(); ctx.globalAlpha = 1; }
  }
});
HB_GLOBAL.top.push(() => {   // 둥지 바위 (회색 바위 덩어리)
  const R = G.hb.nmRocks; if (!R || !nmP() || !G.mobs.some(o => o.type === 'fafnir' && !o.dead)) return;
  for (const r of R) { const [sx, sy] = W2S(r[0], r[1]); shadow(sx, sy, 30);
    ctx.fillStyle = '#5a5248'; ctx.beginPath(); ctx.ellipse(sx, sy - 18, 30, 24, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#7a7064'; ctx.beginPath(); ctx.ellipse(sx - 6, sy - 30, 20, 14, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a342c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy - 18, 30, 24, 0, 0, 7); ctx.stroke(); }
});

// ======================================================================
// 3-4 흐룽니르 「돌 심장의 맥박」 — 포효 중 파편 3개가 둘레를 돎(반지름 4, 한 바퀴 8초) · 2초마다 파편 둘레 1.2칸 얼음 파동
// ======================================================================
const NMP_ORB_R = 4, NMP_ORB_LAP = 8, NMP_PULSE = 2, NMP_PULSE_R = 1.2, NMP_PULSE_DMG = 0.15;
nmWrap('hrungnir', 'tick', (m, dt) => {
  const S = (m.hbShards || []).filter(s => !s.dead); if (!S.length || !m.roar) { m.nmPulse = NMP_PULSE; return; }
  if (!m.nmBeatSaid) { m.nmBeatSaid = true; nmSay(m, '심장이 뛴다… 아직 멈추지 않는다!'); }
  m.nmOrb = (m.nmOrb || 0) + dt * Math.PI * 2 / NMP_ORB_LAP;
  m.hbShards.forEach((s, i) => { if (s.dead) return; const x = m.x + Math.cos(m.nmOrb + i * Math.PI * 2 / 3) * NMP_ORB_R, y = m.y + Math.sin(m.nmOrb + i * Math.PI * 2 / 3) * NMP_ORB_R; if (!G.map.isBlocked(x, y)) { s.x = x; s.y = y; } });
  m.nmPulse = (m.nmPulse == null ? NMP_PULSE : m.nmPulse) - dt;
  if (m.nmPulse > 0) return;
  m.nmPulse = NMP_PULSE; sfx('heart_shard'); G.hb.nmPulseN = (G.hb.nmPulseN || 0) + 1;
  let hit = false; for (const s of S) { addFx({ k: 'ring', x: s.x, y: s.y, r: NMP_PULSE_R + 0.4, col: '#8fd0ff', max: 0.45 }); if (!PS.dead && Math.hypot(PS.x - s.x, PS.y - s.y) < NMP_PULSE_R + mobRadius(s)) hit = true; }
  if (hit && !PS.god) { trueHurt(P.d.maxHp * NMP_PULSE_DMG, '#8fd0ff'); if (!ccImmune('status')) PS.status = { k: 'slow', t: 2, max: 2, v: 0.45, name: '동상' }; addText(PS.x, PS.y - 0.9, '얼음 파동!', '#8fd0ff', true); G.hb.nmPulseHits = (G.hb.nmPulseHits || 0) + 1; }
});
HB_GLOBAL.floor.push(() => {   // 맥박 직전 파편이 푸르게 부풂
  if (!nmP()) return; const m = G.mobs.find(o => o.type === 'hrungnir' && !o.dead); if (!m || !m.roar || !(m.nmPulse < 0.6)) return;
  const k = 1 - m.nmPulse / 0.6;
  for (const s of m.hbShards || []) { if (s.dead) continue; ctx.globalAlpha = 0.2 + 0.4 * k; ctx.fillStyle = '#8fd0ff'; ctx.beginPath(); ctx.arc(s.x, s.y, (NMP_PULSE_R + mobRadius(s)) * (0.6 + 0.4 * k), 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
});

// ======================================================================
// 3-5 브륀힐드 「발할라의 문」 — 심판이 끝나면, 그 뒤 45초마다: 에인헤랴르 전사 4명이 실 매듭 곁을 지킴 (매듭 받는 피해 −80%)
//      v0.68 헬 판: 네 귀퉁이에서 창을 꽂고 섬 — 모래시계 1.5배 (nmGateOpenHell · hell_bosses.js hlbTimeMul)
// ======================================================================
const NMP_GATE_CD = 45, NMP_GATE_WARN = 1.5, NMP_EIN_N = 4, NMP_EIN_HP = 0.02, NMP_EIN_LIFE = 30, NMP_EIN_GUARD = 3, NMP_EIN_KNOT_CUT = 0.8, NMP_KNOT_BACK_GUARD = 25;
MONSTERS.nm_einherjar = Object.assign({}, MONSTERS.einherjar_sword || {}, { id: 'nm_einherjar', name: '에인헤랴르 전사', art: 'einherjar_sword', as: false, lv: 60, hp: 1000, atk: 100, def: 60, xp: 0, noXp: true, loot: [], noSpawn: true, named: false, boss: false });
nmWrap('brynhild', 'tick', (m, dt) => {
  if (m.judg) { m.nmJudgSeen = true; return; }
  if (m.nmJudgSeen && !m.nmGateOn) { m.nmGateOn = true; m.nmGateCd = 0.5; }
  if (!m.nmGateOn || !m.aggro || m.hidden) return;
  const W = G.hb.nmGate;
  if (W) { W.t -= dt; if (W.t <= 0) { G.hb.nmGate = null; nmGateOpen(m); } return; }
  m.nmGateCd -= dt; if (m.nmGateCd > 0) return; m.nmGateCd = NMP_GATE_CD;
  G.hb.nmGate = { t: NMP_GATE_WARN }; sfx('hermod_horn'); nmSay(m, '발할라의 문이 열린다. 일어나라, 전사들이여!');
});
// v0.68 헬 (헬_기획안 2-4): 매듭이 없으므로 전사 4명이 보스방 네 귀퉁이에 서서 창을 땅에 꽂음 — 살아 있는 동안 모래시계가 빨리 흐름
//   (흐름 배율은 hell_bosses.js hlbTimeMul — e.hlbSpear 표시를 셈) · 전사 HP · 30초 · 45초마다 · 경고(금빛 문 · 뿔나팔 · 대사)는 나이트메어와 같음
const NMP_EIN_CORNER = 9;   // 보스방 가운데에서 귀퉁이까지 (벽이면 안쪽으로)
function nmGateOpenHell(m) {
  const c = nmpCenter();
  for (let i = 0; i < NMP_EIN_N; i++) {
    const [x, y] = hbaSpot(c[0], c[1], Math.PI / 4 + i * Math.PI / 2, NMP_EIN_CORNER, 0.8);
    const e = spawnMob('nm_einherjar', x, y, null, false); e.summoned = true; e.maxHp = e.hp = Math.max(100, Math.round(m.maxHp * NMP_EIN_HP)); e.atk = Math.round(m.atk * 0.55); e.def = Math.round(m.def * 0.6); e.mdef = Math.round(e.def * 0.7);
    e.nmGuard = [x, y]; e.nmLife = NMP_EIN_LIFE; e.aggro = true; e.hlbSpear = true; addPx('poof', x, y, { sc: 1.4 });
  }
  G.hb.nmGateN = (G.hb.nmGateN || 0) + 1; G.shake = Math.max(G.shake, 5); sfx('spear_fall');
}
function nmGateOpen(m) {
  if (isHell()) return nmGateOpenHell(m);
  const K = G.nmKnots, spots = K && K.list.length ? K.list.map(k => [k.x, k.y]) : [[m.x + 3, m.y], [m.x - 3, m.y]];
  const alive = K ? K.list.filter(k => !k.dead).map(k => [k.x, k.y]) : []; const use = alive.length ? alive : spots;
  for (let i = 0; i < NMP_EIN_N; i++) {
    const g = use[i % use.length], [x, y] = randomFloor(G.map, g[0], g[1], 1.6);
    const e = spawnMob('nm_einherjar', x, y, null, false); e.summoned = true; e.maxHp = e.hp = Math.max(100, Math.round(m.maxHp * NMP_EIN_HP)); e.atk = Math.round(m.atk * 0.55); e.def = Math.round(m.def * 0.6); e.mdef = Math.round(e.def * 0.7);
    e.nmGuard = g; e.nmLife = NMP_EIN_LIFE; e.aggro = true; addPx('poof', x, y, { sc: 1.4 });
  }
  if (K && K.back > NMP_KNOT_BACK_GUARD) K.back = NMP_KNOT_BACK_GUARD;
  G.hb.nmGateN = (G.hb.nmGateN || 0) + 1; G.shake = Math.max(G.shake, 5);
}
HB.nm_einherjar = {
  tick(m, dt) {
    m.nmLife -= dt; if (m.nmLife <= 0) { hbaGone(m); return true; }
    const g = m.nmGuard; if (!g) return false;
    if (Math.hypot(PS.x - g[0], PS.y - g[1]) < NMP_EIN_GUARD + 1.5 && !PS.dead) return false;   // 지키는 자리 가까이 오면 싸움
    const dx = g[0] - m.x, dy = g[1] - m.y, d = Math.hypot(dx, dy);
    if (d > 1.0) { const st = m.spd * dt; const nx = m.x + dx / d * st, ny = m.y + dy / d * st; if (!G.map.isBlocked(nx, ny)) { m.x = nx; m.y = ny; } m.face = Math.atan2(dy, dx); m.state = 'walk'; } else m.state = 'idle';
    return true;
  },
};
function nmEinGuarding(k) { for (const o of G.mobs) if (o.type === 'nm_einherjar' && !o.dead && Math.hypot(o.x - k.x, o.y - k.y) < NMP_EIN_GUARD) return true; return false; }
HB_GLOBAL.top.push(() => {   // 하늘 문
  const W = G.hb.nmGate; if (!W || !nmP()) return; const k = 1 - W.t / NMP_GATE_WARN, x = CW / 2, y = bbY(120);
  ctx.globalAlpha = Math.min(1, k * 2); const g = ctx.createRadialGradient(x, y, 0, x, y, 120); g.addColorStop(0, 'rgba(255,240,180,.9)'); g.addColorStop(1, 'rgba(255,210,90,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 120, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 46, y + 60); ctx.lineTo(x - 46, y - 20); ctx.arc(x, y - 20, 46, Math.PI, 0); ctx.lineTo(x + 46, y + 60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 66 + 92 * (1 - k)); ctx.lineTo(x, y + 60); ctx.stroke(); ctx.globalAlpha = 1;
});

// ======================================================================
// 3-6 레바테인 「라그나로크의 불씨」 — 불꽃 줄기 끝 쪽에 8초 남는 불길. 역류 뒤 불길도 줄기를 따라 돎. 분노 뒤 줄기 5개
// ======================================================================
const NMP_EMBER_T = 8, NMP_EMBER_W = 1.2, NMP_EMBER_IN = 0.55, NMP_EMBER_DROP = 0.2, NMP_EMBER_DMG = 0.06;
HB_GLOBAL.tick.push(dt => {
  if (!nmP()) return; const H = G.hb, F = G.flameLines, L = G.mobs.find(o => o.type === 'laevateinn' && !o.dead);
  if (F && F.hb && L) {
    if (L.enraged && F.n === 4 && !F.nmN) { F.n = 5; F.nmN = true; }
    if (F.warn <= 0) {
      F.nmDrop = (F.nmDrop || 0) - dt;
      if (F.nmDrop <= 0) { F.nmDrop = NMP_EMBER_DROP; for (const a of flameAngs(F)) (H.nmFire = H.nmFire || []).push({ a, t: NMP_EMBER_T, cx: F.cx, cy: F.cy }); }
      if (F.revIn == null) for (const f of H.nmFire || []) f.a += F.spd * dt;   // 역류 뒤 불길도 같은 쪽으로
    }
  }
  const E = H.nmFire; if (!E || !E.length) return;
  for (const f of E) f.t -= dt; H.nmFire = E.filter(f => f.t > 0);
  H.nmFireCd = (H.nmFireCd || 0) - dt; if (H.nmFireCd > 0 || PS.dead || PS.god) return;
  for (const f of H.nmFire) {
    const rx = PS.x - f.cx, ry = PS.y - f.cy, r = Math.hypot(rx, ry); if (r < FLAME_LEN * NMP_EMBER_IN || r > FLAME_LEN) continue;
    const al = rx * Math.cos(f.a) + ry * Math.sin(f.a), pp = Math.abs(-rx * Math.sin(f.a) + ry * Math.cos(f.a));
    if (al > 0 && pp < NMP_EMBER_W / 2) { H.nmFireCd = 1; trueHurt(P.d.maxHp * NMP_EMBER_DMG, '#ff7a2a'); burnPlayer(0.03); addText(PS.x, PS.y - 0.9, '불길!', '#ff7a2a', true); H.nmFireHits = (H.nmFireHits || 0) + 1; break; }
  }
});
HB_GLOBAL.floor.push(() => {
  const E = G.hb.nmFire; if (!E || !E.length || !nmP()) return; ctx.lineCap = 'butt';
  for (const f of E) { const k = Math.min(1, f.t / 1.5), r0 = FLAME_LEN * NMP_EMBER_IN;
    ctx.globalAlpha = 0.22 * k; ctx.strokeStyle = '#ff5a1a'; ctx.lineWidth = NMP_EMBER_W;
    ctx.beginPath(); ctx.moveTo(f.cx + Math.cos(f.a) * r0, f.cy + Math.sin(f.a) * r0); ctx.lineTo(f.cx + Math.cos(f.a) * FLAME_LEN, f.cy + Math.sin(f.a) * FLAME_LEN); ctx.stroke(); }
  ctx.globalAlpha = 1;
});

// ======================================================================
// v0.68 헬 판: 혼자 · 40초마다 (헬 광폭화 뒤 30초) — NMP_COIL_CD_HELL
// 3-9 요르문간드 「세계를 두른 뱀」 — 45초마다 보스방 반쪽(무작위 방향 반원)을 8초 동안 독으로 (2초 경고: 비늘 그림자가 둘레를 기어감)
// ======================================================================
const NMP_COIL_CD = 45, NMP_COIL_CD_ALONE = 30, NMP_COIL_WARN = 2, NMP_COIL_T = 8, NMP_COIL_R = 22, NMP_COIL_DMG = 0.06;
const NMP_COIL_CD_HELL = 40, NMP_COIL_CD_HELL_ENR = 30;   // v0.68 헬 (헬_기획안 2-4): 혼자 · 40초마다, 헬 광폭화(HP 30%) 뒤 30초 — 반쪽 독 8초 · 1초마다 6% 그대로
nmWrap('jormungandr', 'tick', (m, dt) => {
  const C = G.hb.nmCoil;
  if (C) {
    C.t -= dt;
    if (C.t <= NMP_COIL_T && !C.on) { C.on = true; sfx('poison_wave'); G.shake = Math.max(G.shake, 6); }
    if (C.on) { C.tick -= dt; if (C.tick <= 0 && !PS.dead && !PS.god) { C.tick = 1; if (nmInCoil(C, PS.x, PS.y)) { trueHurt(P.d.maxHp * NMP_COIL_DMG, '#8be04a'); if (!ccImmune('status')) PS.status = { k: 'poison', t: 3, max: 3, v: 0.02, name: '중독' }; addText(PS.x, PS.y - 0.9, '독!', '#8be04a', true); G.hb.nmCoilHits = (G.hb.nmCoilHits || 0) + 1; } } }
    if (C.t <= 0) G.hb.nmCoil = null;
    return;
  }
  if (!m.aggro) return;
  if (m.nmCoilCd == null) m.nmCoilCd = 12;
  if (isHell() && m.hlEnr && m.nmCoilCd > NMP_COIL_CD_HELL_ENR) m.nmCoilCd = NMP_COIL_CD_HELL_ENR;   // 광폭화 순간 남은 기다림도 30초로 줄임
  m.nmCoilCd -= dt; if (m.nmCoilCd > 0) return;
  const hs = G.mobs.some(o => o.type === 'helshadow' && !o.dead); if (hs) G.hb.nmHelSeen = true;
  m.nmCoilCd = isHell() ? (m.hlEnr ? NMP_COIL_CD_HELL_ENR : NMP_COIL_CD_HELL) : (G.hb.nmHelSeen && !hs) || nmPairAlone(m) ? NMP_COIL_CD_ALONE : NMP_COIL_CD;   // 같은 방의 헬의 그림자가 쓰러지면 30초 (다시 들어와 이미 쓰러져 있어도)
  const c = nmpCenter(); G.hb.nmCoil = { cx: c[0], cy: c[1], a: Math.random() * 6.283, t: NMP_COIL_T + NMP_COIL_WARN, tick: 0, on: false };
  G.hb.nmCoilN = (G.hb.nmCoilN || 0) + 1; sfx('serpent_hiss'); nmSay(m, '세계는 내 몸 안에 있다.');
});
function nmInCoil(C, x, y) { const rx = x - C.cx, ry = y - C.cy; return Math.hypot(rx, ry) < NMP_COIL_R && rx * Math.cos(C.a) + ry * Math.sin(C.a) > 0; }
HB_GLOBAL.floor.push(() => {
  const C = G.hb.nmCoil; if (!C || !nmP()) return;
  if (C.on) { const k = Math.min(1, C.t / 1.2); ctx.globalAlpha = 0.3 * k; ctx.fillStyle = '#5fbf2a'; ctx.beginPath(); ctx.moveTo(C.cx, C.cy); ctx.arc(C.cx, C.cy, NMP_COIL_R, C.a - Math.PI / 2, C.a + Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
  else {   // 비늘 그림자가 반원 둘레를 기어감
    const k = 1 - (C.t - NMP_COIL_T) / NMP_COIL_WARN; ctx.globalAlpha = 0.75; ctx.strokeStyle = '#2a5a1a'; ctx.lineWidth = 0.9; ctx.setLineDash([0.9, 0.5]);
    ctx.beginPath(); ctx.arc(C.cx, C.cy, NMP_COIL_R * 0.55, C.a - Math.PI / 2, C.a - Math.PI / 2 + Math.PI * k); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
});

// ======================================================================
// v0.63 종막 4천왕 2 + 2 — 분노 순서 (기획 6-1 · 6-2): 짝이 먼저 쓰러지면 남은 쪽 기믹이 더 세짐
//   가름(흐림이 먼저): 사슬 고리 반지름 9 → 8 · 피의 울부짖음 장판 +2
//   흐림(가름이 먼저): 부순 손톱 더미 다시 생김 25 → 18초
//   헬의 그림자(요르문간드가 먼저): 내 스킬 따라 쓰기 3초 → 2초
//   요르문간드(그림자가 먼저): 「세계를 두른 뱀」 45 → 30초 (위 3-9)
// ======================================================================
const NMP_GARM_R = 8, NMP_GARM_HOWL_ADD = 2, NMP_PILE_RE = 18, NMP_ECHO_T = 2;
function nmpGarmIn(x, y, ss) {   // 반지름 8 고리 둘 안쪽으로
  const R = NMP_GARM_R - 0.8;
  for (let k = 0; k < 6; k++) for (const s of ss) { const d = Math.hypot(x - s[0], y - s[1]); if (d > R) { x = s[0] + (x - s[0]) * R / d; y = s[1] + (y - s[1]) * R / d; } }
  return [x, y];
}
nmWrap('garm', 'tick', (m, dt, _, r) => {
  if (!nmPairAlone(m)) return;
  const ss = hbcStakes(); if (!ss) return;
  if (m.hbHowl && m.nmHowl !== m.hbHowl) {   // 피의 울부짖음: 겹친 곳에 2개 더
    m.nmHowl = m.hbHowl; const mid = [(ss[0][0] + ss[1][0]) / 2, (ss[0][1] + ss[1][1]) / 2];
    for (let i = 0; i < NMP_GARM_HOWL_ADD; i++) { let q = mid; for (let k = 0; k < 20; k++) { q = randomFloor(G.map, mid[0], mid[1], 6); if (hbcInLens(q[0], q[1], ss, NMP_GARM_R)) break; }
      tele({ tk: 'red', shape: 'circle', x: q[0], y: q[1], r: 1.8, delay: 1.5 + i * 0.12, dmg: m.atk * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.1 }); G.shake = Math.max(G.shake, 5); sfx('boom'); } }); }
  }
  if (r) return;
  const out = ss.find(s => Math.hypot(m.x - s[0], m.y - s[1]) > NMP_GARM_R); if (!out) return;
  if (G.time >= (m.chainCd || 0) && !(m.stun > 0)) {   // 짧아진 사슬 끝에 걸림 (하드와 같은 경직)
    m.chainCd = G.time + CHAIN_STUN + CHAIN_CD; m.stun = CHAIN_STUN; m.vuln = CHAIN_STUN; m.wind = 0; m.onWind = null; m.curPat = null; m.cStop = true;
    G.shake = Math.max(G.shake, 9); sfx('chain_heavy'); addText(m.x, m.y - 1.4, '사슬에 걸렸다!', '#d9a8ff', true); G.hb.nmGarmChain = (G.hb.nmGarmChain || 0) + 1;
    G.delayed.push({ t: CHAIN_STUN, fn: () => { if (m.dead) return; const q = nmpGarmIn(m.x, m.y, ss); m.x = q[0]; m.y = q[1]; addPx('poof', m.x, m.y, { sc: 1.4 }); sfx('chain_heavy'); } });
    return true;
  }
  if (!(m.stun > 0)) { const q = nmpGarmIn(m.x, m.y, ss); m.x = q[0]; m.y = q[1]; }
});
nmWrap('garm', 'floor', (m) => {   // 짧아진 고리: 붉은 점선
  if (!nmPairAlone(m)) return; const ss = hbcStakes(); if (!ss) return;
  ctx.globalAlpha = 0.6 + 0.25 * Math.sin(G.time * 4); for (const s of ss) hbcRing(s[0], s[1], NMP_GARM_R, '#ff5a5a', 0.13, [0.5, 0.35]); ctx.globalAlpha = 1;
});
nmWrap('hrym', 'tick', (m) => {
  if (!nmPairAlone(m)) return; const H = G.hb.hr; if (!H || !m.piles) return;
  H.nmAdj = H.nmAdj || [];
  for (let i = 0; i < m.piles.length; i++) {
    if (H.re[i] == null) { H.nmAdj[i] = null; continue; } if (H.nmAdj[i] === H.re[i]) continue;
    const left = H.re[i] - G.time; if (left > HBC_PILE_WARN && left <= HBC_PILE_RE + 0.1) H.re[i] -= HBC_PILE_RE - NMP_PILE_RE;   // 25초짜리만 (60초 쉬기는 그대로)
    H.nmAdj[i] = H.re[i];
  }
});
nmWrap('helshadow', 'tick', (m) => {
  if (!nmPairAlone(m)) return; const E = G.hb.echo; if (!E || !E.q || E.q.nm) return;
  E.q.nm = true; E.q.at = Math.min(E.q.at, G.time + NMP_ECHO_T);
});

// ---------- 공통 피해 배수 (nmDmgMul 에서) ----------
function nmPatMul(mob) {
  let k = 1;
  if (mob.nmKnot && nmEinGuarding(mob)) k *= 1 - NMP_EIN_KNOT_CUT;   // 발할라의 전사가 지키는 매듭
  if (mob.nmVulnT > G.time) k *= NMP_DASH_VULN;   // 파프니르: 바위에 박힘
  return k;
}
