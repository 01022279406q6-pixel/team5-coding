// ===== 영웅 연대기 — 보스 기믹 · 엔딩 (v0.51: game.js 에서 그대로 옮김, build.py 에서 game.js 바로 다음에 합쳐짐) =====
// 몬스터 AI 의 공통 부분(updateMob · bossAI · doPattern)은 game.js 에 있다. 새 보스 기믹은 이 파일에 추가한다.

// ---------- v0.32 파프니르 독 브레스 기믹 (200줄 중 150줄 · 75줄) ----------
// 장판은 화면에 보이는 원(투기장)을 단위 원으로 펴서 정의: sx 오른쪽, sy 아래. band = 법선 n 방향 거리 t 가 safe 구간이면 안전, 아니면 독.
const GN_SL = [Math.SQRT1_2, Math.SQRT1_2], GN_BK = [-Math.SQRT1_2, Math.SQRT1_2], GN_SH = [-0.5, 0.866];
const GIM_TILES = {
  A1: { k: 'band', n: GN_SL, safe: [[-0.2, 0.2], [0.62, 9], [-9, -0.62]] },   // / 줄무늬, 가운데 안전
  LL: { k: 'band', n: GN_BK, safe: [[0.45, 9]] },                            // 왼쪽 아래만 안전
  UL: { k: 'band', n: GN_SL, safe: [[-9, -0.5]] },                           // 왼쪽 위만 안전
  SH: { k: 'band', n: GN_SH, safe: [[-0.15, 0.2], [0.75, 9], [-9, -0.75]] },  // 완만한 \ 줄무늬
  S3: { k: 'band', n: GN_SL, safe: [[0.05, 0.4], [-9, -0.75], [0.8, 9]] },    // / 줄무늬, 가운데 오른쪽 안전
  UR: { k: 'band', n: GN_BK, safe: [[-9, -0.5]] },                           // 오른쪽 위만 안전
  H: { k: 'hatch' },                                                           // 빗금 = 온 바닥, 터지는 순간 Space 로 넘기기
};
const GIM_PATS = { 1: ['A1', 'LL', 'UL', 'SH'], 2: ['LL', 'UL', 'SH', 'UL'], 3: ['H', 'S3', 'SH'], 4: ['H', 'UR'] };
const GIM_R = 12, GIM_DODGE = 0.35, GIM_DMG = 0.45, GIM_SWEEP = 0.7;   // v0.32.1: 한 번 맞을 때 최대 HP 45%, 빗금 브레스는 0.7초에 걸쳐 왼쪽 아래 → 오른쪽 위로 훑음
function gimNorm(g, x, y) { const dx = x - g.cx, dy = y - g.cy, k = Math.SQRT2 * GIM_R; return [(dx - dy) / k, (dx + dy) / k]; }
function gimDanger(tile, sx, sy) {
  if (tile.k === 'hatch') return true;
  const t = sx * tile.n[0] + sy * tile.n[1];
  return !tile.safe.some(([a, b]) => t >= a && t <= b);
}
function gimCheck(m) {
  if (m.d.gimmick === 'roar') return roarCheck(m);
  if (m.d.gimmick === 'judgment') return judgCheck(m);
  if (m.d.gimmick === 'lava') return lavaCheck(m);
  if (m.d.gimmick === 'ember') return emberCheck(m);
  if (m.d.gimmick === 'spring') return springCheck(m);
  if (m.d.gimmick === 'oblivion') return oblCheck(m);
  if (['chain', 'piles', 'serpent', 'scale'].includes(m.d.gimmick)) return hlCheck(m);   // v0.49 종막
  if (m.d.gimmick !== 'breath' || m.gim) return false;
  const L = bossLines(m).left; m.gimN = m.gimN || 0;
  const at = [150, 75][m.gimN]; if (at == null || L > at) return false;
  m.gimN++; const pat = m.gimN === 1 ? (Math.random() < 0.5 ? 1 : 2) : (Math.random() < 0.5 ? 3 : 4);
  const c = AP(G.map.id, 'center') || [m.x, m.y];
  m.gim = { ph: 'wing', t: 1.6, wing: 1.6, wingMax: 1.6, pat, tiles: GIM_PATS[pat], i: 0, cx: c[0], cy: c[1], hx: m.x, hy: m.y, boom: [] };
  m.wind = 0; m.onWind = null; G.tele = G.tele.filter(t => !t.gimKeep);
  toast(faceTag(m.d.face) + '⚠ 파프니르가 독 날개를 크게 펼친다!', 'boss', 2200); sfx('breath');
  return true;
}
function gimHit(g, why) {
  g.fails++; PS.noHeal = true;   // 한 번이라도 맞으면 기믹이 끝날 때까지 회복 불가(물약 · 회복 스킬 · 자연 회복)
  trueHurt(P.d.maxHp * GIM_DMG, '#8be04a'); addText(PS.x, PS.y - 0.9, why, '#8be04a', true); G.shake = Math.max(G.shake, 9);
}
function gimBoom(m, g) {
  const key = g.tiles[g.i], tile = GIM_TILES[key]; G.shake = Math.max(G.shake, 7); sfx('boom');
  if (tile.k === 'hatch') { g.sweep = { t: 0, prev: -9, done: false }; g.boom.push({ key, t: GIM_SWEEP + 0.4, max: GIM_SWEEP + 0.4, sweep: true }); return; }
  g.boom.push({ key, t: 0.7, max: 0.7 });
  if (PS.dead) return;
  const [sx, sy] = gimNorm(g, PS.x, PS.y); if (gimDanger(tile, sx, sy)) gimHit(g, '독 브레스!');
}
// 빗금: 브레스 줄기가 왼쪽 아래(-1)에서 오른쪽 위(+1)로 차례로 솟음. 앞머리가 내 자리를 지나가는 순간 회피(Space) 중이어야 무사
function gimSweep(g, dt) {
  const w = g.sweep; if (!w || w.done) return;
  w.t += dt; const f = -1.15 + 2.3 * Math.min(1, w.t / GIM_SWEEP);
  if (!PS.dead) {
    const [sx, sy] = gimNorm(g, PS.x, PS.y); const p = (sx - sy) * Math.SQRT1_2;
    if (w.prev < p && f >= p) { if (PS.dashT > 0 || (G.time - (PS.lastDashT || -9)) < GIM_DODGE) addText(PS.x, PS.y - 0.9, '회피 성공!', '#b0ffb0', true); else gimHit(g, '독 브레스!'); }
  }
  w.prev = f; if (w.t >= GIM_SWEEP) w.done = true;
}
function updateGim(m, dt) {
  const g = m.gim; g.t -= dt; for (const b of g.boom) b.t -= dt; g.boom = g.boom.filter(b => b.t > 0);
  gimSweep(g, dt);
  // v0.32.1: 장판이 보이기 시작하면 투기장 원 밖은 즉사
  if ((g.ph === 'show' || g.ph === 'fire') && !PS.dead && P.mapId === G.map.id) { const [sx, sy] = gimNorm(g, PS.x, PS.y); if (sx * sx + sy * sy > 1) { addText(PS.x, PS.y - 0.9, '독 안개에 삼켜졌다!', '#8be04a', true); if (G.map.inf) { if (!(g.oobT > G.time)) { g.oobT = G.time + 1; toast('☠ 투기장 밖은 파프니르의 독 안개! (섬: 1초마다 최대 HP 30%)', 'warn', 1500); trueHurt(P.d.maxHp * 0.3); } } else { toast('☠ 투기장 밖은 파프니르의 독 안개! 즉사했다', 'warn', 2500); trueHurt(P.d.maxHp * 10); } } }   // v0.55 무한 모드 섬: 벽이 없으므로 즉사 대신 큰 피해
  if (g.ph === 'wing') { g.wing = Math.max(0, g.t); if (g.t <= 0) { g.ph = 'fly'; g.t = g.flyMax = 0.9; g.wing = 0; sfx('whoosh'); } }
  else if (g.ph === 'fly') { if (g.t <= 0) { g.ph = 'show'; g.t = 0.5; g.i = 0; g.fails = 0; m.hidden = true; toast('⚠ 장판 순서를 기억하라! 투기장 원 밖으로 나가면 즉사', 'warn', 2500); m.x = -1000; m.y = -1000; } }   // 화면 밖으로 (스킬 · 충돌 대상에서 빠짐)
  else if (g.ph === 'show') { if (g.t <= 0) { g.i++; if (g.i >= g.tiles.length) { g.ph = 'fire'; g.i = 0; g.t = 1; toast(faceTag(m.d.face) + '파프니르: "내 황금에 손대는 자, 독에 녹아 사라져라!"', 'boss', 3000); } else g.t = 0.5; } }
  else if (g.ph === 'fire') { if (g.t <= 0) { gimBoom(m, g); g.i++; if (g.i >= g.tiles.length) { g.ph = 'land'; g.t = g.landMax = 1.0; m.hidden = false; m.x = g.cx; m.y = g.cy; } else g.t = 1; } }
  else if (g.ph === 'land') {
    // 하나도 못 피했으면 물약으로도 못 버팀: 마지막 브레스(빗금은 훑기가 끝난 뒤)까지 다 맞았으면 쓰러짐
    if (!g.judged && (!g.sweep || g.sweep.done)) { g.judged = true; if (g.fails >= g.tiles.length && !PS.dead) { toast('☠ 독 브레스를 하나도 피하지 못했다…', 'warn', 2500); trueHurt(P.d.maxHp * 10); } }
    if (g.t <= 0 && !g.boom.length) { PS.noHeal = false; m.gim = null; m.patCd = 2; addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#b8ff6a', max: 0.6 }); G.shake = 6; } }
}
// ---------- v0.35 흐룽니르 포효 기믹: 130줄에 단 한 번 ----------
// 포효(전조 동작) → 보스 체력 아래 노란 게이지가 차오름. 제한 시간 안에 게이지를 다 깎으면 10초 경직(아무 행동도 안 함),
// 못 깎으면 체력이 최대 체력의 90%까지 즉시 회복되고 공격력 +500% (×6)
const ROAR_LINES_HARD = 24;   // v0.54 하드: 포효 게이지 18 → 24줄
const ROAR_AT = 130, ROAR_WIND = 2.2, ROAR_TIME = 15, ROAR_LINES = 18, ROAR_STUN = 10, ROAR_ATK = 6, ROAR_HEAL = 0.9;
function roarCheck(m) {
  if (m.roarDone || m.roar) return false;
  if (bossLines(m).left > ROAR_AT) return false;
  m.roarDone = true; m.wind = 0; m.onWind = null; m.curPat = null; G.bossTarget = m;
  m.roar = { ph: 'wind', t: ROAR_WIND, max: ROAR_WIND };
  toast(faceTag(m.d.face) + '⚠ 흐룽니르가 하늘을 향해 포효한다!', 'boss', 2400); sfx('roar'); G.shake = Math.max(G.shake, 8);
  addFx({ k: 'ring', x: m.x, y: m.y, r: 5, col: '#ffd84d', max: 1.0 });
  return true;
}
function updateRoar(m, dt) {
  const r = m.roar; r.t -= dt;
  if (r.ph === 'wind') {
    if (r.t <= 0) { const L = bossLines(m); r.ph = 'gauge'; r.t = r.max = ROAR_TIME; r.gauge = r.gaugeMax = L.lineHp * (isHard() ? ROAR_LINES_HARD : ROAR_LINES); toast(`⚠ ${ROAR_TIME}초 안에 흐룽니르의 노란 게이지를 깎아라!`, 'warn', 3000); sfx('whoosh'); }
    return;
  }
  if (r.gauge <= 0) {   // 성공 — 경직
    m.roar = null; m.stun = ROAR_STUN; m.roarStun = true; m.patCd = 2;
    toast(faceTag(m.d.face) + '💥 포효를 끊어 냈다! 흐룽니르가 10초 동안 경직된다', 'good', 3000); sfx('crit'); G.shake = Math.max(G.shake, 10);
    addFx({ k: 'ring', x: m.x, y: m.y, r: 4, col: '#fff3a0', max: 0.8 });
    return;
  }
  if (r.t <= 0) {        // 실패 — 회복 + 공격력 ×6
    m.roar = null; m.hp = Math.max(m.hp, m.maxHp * ROAR_HEAL); m.atk *= ROAR_ATK; m.roarBuff = true; m.patCd = 1.5;
    toast(faceTag(m.d.enrageFace || m.d.face) + '☠ 포효가 완성됐다! 흐룽니르의 체력이 90%로 회복되고 공격력이 500% 올랐다', 'warn', 4000); sfx('die'); G.shake = Math.max(G.shake, 12);
    addFx({ k: 'ring', x: m.x, y: m.y, r: 6, col: '#ff4d4d', max: 1.0 });
  }
}

// ---------- v0.41 5막 무스펠헤임 기믹 ----------
const FIRE_TRAIL_T = 4, FIRE_TRAIL_R = 0.95, FIRE_TRAIL_DMG = 0.05;
const LAVA_WARN = 3.2, LAVA_FLOOD = 4, LAVA_DMG = 0.1, LAVA_CD = 18, LAVA_R = 1.9, LAVA_AREA = 13;
const EMBER_AT = 150, EMBER_T = 15, EMBER_RISE = 1.4, EMBER_STUN = 5, FLAME_AT = [70, 30], FLAME_T = 8, FLAME_WARN = 1.6, FLAME_LEN = 13, FLAME_W = 1.1, FLAME_DMG = 0.12;
// v0.54: 불꽃 줄기 각도들 (노말 3줄 = F.a 기준, 하드 4줄 = F.ha 기준 — 하드는 render.js 의 3줄 그림이 안 그려지게 F.a 를 두지 않음)
function flameAngs(F) { const n = F.n || 3, a0 = F.hb ? F.ha : F.a, out = []; for (let i = 0; i < n; i++) out.push(a0 + i * Math.PI * 2 / n); return out; }
function burnPlayer(v) { if (ccImmune('status')) return; PS.status = { k: 'burn', t: 3, max: 3, v: v || 0.03, name: '화상' }; }
function msTick(dt) {
  if (typeof infBossTick === 'function') infBossTick(dt);   // v0.55 무한: 섬 보스 이동량 보정 · 쓰러진 뒤 치우기 (inf_boss.js)
  if (G.fireTrail && G.fireTrail.length) {
    for (const f of G.fireTrail) f.t -= dt; G.fireTrail = G.fireTrail.filter(f => f.t > 0);
    G.trailCd = (G.trailCd || 0) - dt;
    if (!PS.dead && G.trailCd <= 0 && PS.dashT <= 0 && G.fireTrail.some(f => Math.hypot(f.x - PS.x, f.y - PS.y) < FIRE_TRAIL_R)) { G.trailCd = 0.5; trueHurt(P.d.maxHp * FIRE_TRAIL_DMG, '#ff8a2a'); burnPlayer(); addText(PS.x, PS.y - 0.9, '불길!', '#ff8a2a'); }
  }
  const L = G.lava;
  if (L) {
    L.t -= dt;
    if (L.ph === 'warn' && L.t <= 0) { L.ph = 'flood'; L.t = LAVA_FLOOD; L.tick = 0; sfx('eruption'); G.shake = Math.max(G.shake, 8); toast('🌋 용암이 차올랐다! 검은 섬 위에만 서라', 'warn', 2000); }
    else if (L.ph === 'flood') {
      L.tick -= dt;
      if (L.tick <= 0) { L.tick = 0.5; if (!PS.dead && Math.hypot(PS.x - L.cx, PS.y - L.cy) < LAVA_AREA && !L.safe.some(s => Math.hypot(PS.x - s[0], PS.y - s[1]) < LAVA_R)) { trueHurt(P.d.maxHp * LAVA_DMG, '#ff6a2a'); burnPlayer(0.04); addText(PS.x, PS.y - 0.9, '용암!', '#ff6a2a', true); } }
      if (L.t <= 0) { G.lava = null; toast('용암이 다시 가라앉는다…', 'good', 1600); }
    }
  }
  const F = G.flameLines;
  if (F) {
    F.t -= dt; if (F.warn > 0) F.warn -= dt; else if (F.hb) F.ha += F.spd * dt; else F.a += F.spd * dt;
    if (F.hb && F.warn <= 0) {   // v0.54 하드 「역류」: 한 번 회전에 한 번 방향을 바꿈 (1초 전부터 검이 하얗게 번쩍 — hb_b.js 가 그림)
      if (F.revIn != null) { F.revIn -= dt; if (F.revIn <= 0) { F.revIn = null; F.spd = -F.spd; F.revDone = 1.6; sfx('sword_ring'); G.shake = Math.max(G.shake, 5); } }
      else if (F.revDone > 0) F.revDone -= dt;
    }
    F.cd = (F.cd || 0) - dt;
    if (F.warn <= 0 && !PS.dead && F.cd <= 0 && PS.dashT <= 0) {
      const rx = PS.x - F.cx, ry = PS.y - F.cy, r = Math.hypot(rx, ry);
      if (r < FLAME_LEN && r > 0.6) for (const a of flameAngs(F)) { const along = rx * Math.cos(a) + ry * Math.sin(a), perp = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); if (along > 0 && perp < FLAME_W / 2) { F.cd = 0.5; trueHurt(P.d.maxHp * FLAME_DMG, '#ff8a2a'); burnPlayer(0.04); addText(PS.x, PS.y - 0.9, '회전 불꽃!', '#ff8a2a', true); break; } }
    }
    if (F.t <= 0) G.flameLines = null;
  }
}
// 스바르트오름: 체력 50% 아래에서 18초마다 용암이 차오름 (3.2초 경고 동안 식은 검은 섬 3곳 표시)
function lavaCheck(m) {
  if (m.hp / m.maxHp >= 0.5 || G.lava) return false;
  m.lavaCd = (m.lavaCd == null ? 0 : m.lavaCd); if (m.lavaCd > G.time) return false;
  m.lavaCd = G.time + LAVA_CD;
  const c = AP(G.map.id, 'center') || [m.x, m.y]; const safe = [];
  for (let i = 0; i < 3; i++) { let best = null; for (let k = 0; k < 12; k++) { const q = randomFloor(G.map, c[0], c[1], 7); if (!best || safe.every(s => Math.hypot(s[0] - q[0], s[1] - q[1]) > 4)) { best = q; if (safe.every(s => Math.hypot(s[0] - q[0], s[1] - q[1]) > 4)) break; } } safe.push(best); }
  G.lava = { ph: 'warn', t: LAVA_WARN, cx: c[0], cy: c[1], safe };
  toast(faceTag(m.d.face) + '⚠ 굴이 흔들린다… 용암이 차오른다! 식은 검은 섬으로!', 'boss', 2600); sfx('warn'); sfx('lava_burst');
  return false;
}
// 레바테인: 150줄에 솟구쳐 무적 → 네 화로에 불씨 핵. 15초 안에 다 부수면 5초 기절(받는 피해 +50%), 못 부수면 최대 HP 60% + 남은 핵 하나당 10%
//          70줄 · 30줄에 회전하는 불꽃 줄기 3개 (8초)
function emberCheck(m) {
  const left = bossLines(m).left; m.flN = m.flN || 0;
  if (m.flN < FLAME_AT.length && left <= FLAME_AT[m.flN] && !G.flameLines && !m.ember) {
    m.flN++; const c = AP(G.map.id, 'center') || [m.x, m.y];
    const spd = (Math.random() < 0.5 ? -1 : 1) * 0.55;
    if (isHard()) G.flameLines = { hb: true, n: 4, cx: c[0], cy: c[1], ha: Math.random() * 6.283, spd, t: FLAME_T + FLAME_WARN, warn: FLAME_WARN, revIn: 2.5 + Math.random() * 3 };   // v0.54 하드: 4줄 + 역류
    else G.flameLines = { cx: c[0], cy: c[1], a: Math.random() * 6.283, spd, t: FLAME_T + FLAME_WARN, warn: FLAME_WARN };
    toast(faceTag(m.d.face) + '⚠ 레바테인이 바닥에 꽂히며 불꽃 줄기가 돌기 시작한다!', 'boss', 2400); sfx('sword_ring');
  }
  if (m.emberDone || left > EMBER_AT) return false;
  m.emberDone = true; m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 0; G.bossTarget = m;
  const c = AP(G.map.id, 'center') || [m.x, m.y];
  m.ember = { ph: 'rise', t: EMBER_RISE, cx: c[0], cy: c[1] };
  toast(faceTag(m.d.face) + '⚠ 레바테인이 하늘로 솟구친다! 네 화로에 불씨 핵이 맺힌다', 'boss', 2600); sfx('sword_ring');
  return true;
}
function updateEmber(m, dt) {
  const E = m.ember; E.t -= dt;
  if (E.ph === 'rise') {
    if (E.t > 0) return;
    m.hidden = true; m.x = -1000; m.y = -1000; E.ph = 'cores'; E.t = EMBER_T; E.cores = [];
    for (let i = 0; i < 4; i++) { const q = AP(G.map.id, 'pillar' + i); if (!q) continue; const dx = E.cx - q[0], dy = E.cy - q[1], l = Math.hypot(dx, dy) || 1; const c = spawnMob('embercore', q[0] + dx / l * 1.5, q[1] + dy / l * 1.5, null, false); c.summoned = true; E.cores.push(c); addPx('poof', c.x, c.y, { sc: 1.4 }); }
    sfx('lava_burst'); toast(`🔥 불씨 핵 ${E.cores.length}개! ${EMBER_T}초 안에 모두 부숴라`, 'warn', 2600); return;
  }
  if (E.ph === 'cores') {
    const left = E.cores.filter(c => !c.dead).length;
    if (left === 0) { emberLand(m, true); return; }
    if (E.t <= 0) {
      for (const c of E.cores) if (!c.dead) { c.dead = true; addPx('quake', c.x, c.y, { sc: 1.6 }); }
      if (!PS.dead) { trueHurt(P.d.maxHp * (0.6 + 0.1 * left), '#ff6a2a'); burnPlayer(0.04); addText(PS.x, PS.y - 0.9, '불씨 폭발!', '#ff6a2a', true); }
      G.shake = Math.max(G.shake, 12); sfx('eruption'); emberLand(m, false);
    }
  }
}
function emberLand(m, ok) {
  const E = m.ember; m.ember = null; m.hidden = false; m.x = E.cx; m.y = E.cy; m.patCd = 2;
  addFx({ k: 'ring', x: m.x, y: m.y, r: 3.5, col: '#ffb15a', max: 0.7 }); addPx('quake', m.x, m.y, { sc: 2 }); G.shake = Math.max(G.shake, 8); sfx('boom');
  if (ok) { m.stun = EMBER_STUN; m.vuln = EMBER_STUN; addText(m.x, m.y - 1.4, '불꽃이 꺼졌다!', '#ffd27a', true); toast(`✨ 불씨 핵을 모두 부쉈다! 레바테인이 땅에 박혀 꼼짝 못 한다 (${EMBER_STUN}초 · 받는 피해 +50%)`, 'good', 3000); }
  else toast(faceTag(m.d.face) + '레바테인이 불길을 두르고 다시 내려앉는다…', 'boss', 2200);
}
function coreKill() {
  const b = G.mobs.find(o => o.ember && o.ember.cores); if (!b) return;
  const left = b.ember.cores.filter(c => !c.dead).length; sfx('obsidian');
  if (left > 0) toast(`🔥 불씨 핵 ${4 - left} / 4`, 'good', 1200);
}
// ---------- v0.43 6막 니플헤임 기믹 ----------
// 무르크: 진짜를 때리면 3초 경직(받는 피해 +50%) · 분신이 모두 흩어짐 / 분신을 때리면 그 자리에서 안개 주먹 반격
function mistReveal(m) {
  m.mistOn = false; m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 3; m.vuln = 3;
  for (const o of G.mobs) if (o.d.mistclone && !o.dead) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.4 }); }
  addText(m.x, m.y - 1.6, '진짜다!', '#ffe27a', true); toast('🌫 진짜 무르크를 찾았다! 3초 경직 · 받는 피해 +50%', 'good', 2200); sfx('ice_shatter');
}
function mistCounter(c) {
  addPx('poof', c.x, c.y, { sc: 1.6 }); addText(c.x, c.y - 1.2, '가짜다!', '#b9c8ff', true); sfx('mist_shift');
  tele({ tk: 'red', shape: 'circle', x: PS.x, y: PS.y, r: 1.7, delay: 0.55, dmg: (c.atk || 280) * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.2 }); G.shake = Math.max(G.shake, 6); sfx('boom'); } });
}
// 흐베라: HP 90% 아래에서 16초마다 샘 3곳 중 하나로 숨어 회복(보라 장판). 그 샘 위에 서 있으면 회복이 멈추고, 2초 서 있으면 끌려 나와 2.5초 기절
//          HP 50% 아래에서는 9초마다 파랑 결빙 장판 (밟으면 동상 → 2초 뒤에도 동상이면 1.5초 빙결)
const SPRING_CD = 16, SPRING_T = 6, SPRING_R = 1.6, SPRING_HEAL = 0.015, SPRING_KICK = 2, SPRING_STUN = 2.5, FROSTTILE_CD = 9;
function springCheck(m) {
  const hp = m.hp / m.maxHp;
  if (hp < 0.5 && G.time > (m.frostCd || 0)) {
    m.frostCd = G.time + FROSTTILE_CD; const st = { k: 'slow', t: 2.2, v: 0.5, name: '동상' };
    for (let i = 0; i < 6; i++) { const q = i ? randomFloor(G.map, PS.x, PS.y, 5) : [PS.x, PS.y]; tele({ tk: 'blue', status: st, shape: 'circle', x: q[0], y: q[1], r: 1.4, delay: 1.3 + i * 0.1, dmg: m.atk * 1.2, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1 }); sfx('ice_shatter'); } }); }
    G.delayed.push({ t: 3.6, fn: () => { if (!PS.dead && PS.status && PS.status.name === '동상' && !ccImmune('status')) { PS.status = { k: 'root', t: 1.5, max: 1.5, v: 0, name: '빙결' }; addText(PS.x, PS.y - 0.9, '빙결!', '#7fb6ff', true); sfx('ice'); } } });
    toast(faceTag(m.d.face) + '⚠ 바닥이 얼어붙는다! 파란 장판을 피하라 (동상 → 빙결)', 'boss', 1800);
  }
  if (hp >= 0.9 || G.time < (m.springCd || 0)) return false;
  const sp = [0, 1, 2].map(i => AP(G.map.id, 'spring' + i)).filter(Boolean); if (!sp.length) return false;
  const i = Math.floor(Math.random() * sp.length);
  m.wind = 0; m.onWind = null; m.curPat = null; G.bossTarget = m; addPx('poof', m.x, m.y, { sc: 1.8 }); sfx('spring_surge');
  m.spring = { i, x: sp[i][0], y: sp[i][1], t: SPRING_T, stand: 0, healT: 0 }; m.hidden = true; m.x = sp[i][0]; m.y = sp[i][1];
  toast(faceTag(m.d.face) + '💧 흐베라가 샘 속으로 숨었다! 보라 장판(숨은 샘) 위에 서서 회복을 막아라', 'boss', 2600);
  return true;
}
function updateSpring(m, dt) {
  const S = m.spring; S.t -= dt;
  const on = !PS.dead && Math.hypot(PS.x - S.x, PS.y - S.y) < SPRING_R;
  if (on) { S.stand += dt; if (S.stand >= SPRING_KICK) { springOut(m, true); return; } }
  else { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * SPRING_HEAL * dt); S.healT -= dt; if (S.healT <= 0) { S.healT = 0.8; addText(S.x, S.y - 1.2, '+샘의 회복', '#8fe8ff'); } }
  if (S.t <= 0) springOut(m, false);
}
function springOut(m, ok) {
  m.spring = null; m.hidden = false; m.springCd = G.time + SPRING_CD; m.patCd = 1.5;
  addPx('poof', m.x, m.y, { sc: 1.8 }); sfx('spring_surge');
  if (ok) { m.stun = SPRING_STUN; m.vuln = SPRING_STUN; addText(m.x, m.y - 1.6, '끌려 나왔다!', '#ffe27a', true); toast(`💧 흐베라를 샘에서 끌어냈다! (${SPRING_STUN}초 기절 · 받는 피해 +50%)`, 'good', 2400); }
  else toast(faceTag(m.d.face) + '흐베라가 샘물을 두르고 다시 솟아오른다…', 'boss', 1800);
}
// 니드호그 「망각의 안개」: 160줄에 안개 속으로 사라짐 → 얼음 등불 4개 옆에 2초씩 서서 20초 안에 모두 켜면 5초 기절(받는 피해 +50%)
//   못 켜면 최대 HP 50% + 꺼진 등불 1개마다 10%. 안개 속(켜진 등불 곁 밖)에 있으면 2초마다 최대 HP 5% 서리 피해 · 시야가 좁아짐
//   70줄 · 30줄: 파랑 부채꼴 장판 뒤 서리 브레스(맞으면 2초 빙결)
const OBL_AT = 160, OBL_T = 20, OBL_RISE = 1.2, LAMP_T = 2, LAMP_R = 2.4, LAMP_CLEAR = 3.4, OBL_TICK = 2, OBL_DMG = 0.05, OBL_STUN = 5, NBREATH_AT = [70, 30];
function oblCheck(m) {
  const left = bossLines(m).left; m.brN = m.brN || 0;
  if (m.brN < NBREATH_AT.length && left <= NBREATH_AT[m.brN] && !m.obl) {
    m.brN++; const a0 = Math.atan2(PS.y - m.y, PS.x - m.x), st = { k: 'root', t: 2, v: 0, name: '빙결' };
    for (const k of [-0.44, -0.22, 0, 0.22, 0.44]) tele({ tk: 'blue', status: st, shape: 'line', x: m.x, y: m.y, a: a0 + k, len: 12, w: 1.7, delay: 1.8, dmg: m.atk * 1.8 });
    m.curPat = 'breath'; m.wind = 1.8; m.onWind = () => { sfx('frost_breath'); addFx({ k: 'ring', x: m.x, y: m.y, r: 4, col: '#b9a8ff', max: 0.6 }); };
    toast(faceTag(m.d.face) + '⚠ 니드호그가 숨을 들이마신다… 파란 부채꼴 밖으로! (서리 브레스 · 빙결)', 'boss', 2200); sfx('dragon_roar_deep');
    return true;
  }
  if (m.oblDone || left > OBL_AT) return false;
  m.oblDone = true; m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 0; G.bossTarget = m;
  const c = AP(G.map.id, 'center') || [m.x, m.y];
  m.obl = { ph: 'rise', t: OBL_RISE, cx: c[0], cy: c[1] };
  toast(faceTag(m.d.face) + '⚠ 니드호그가 「망각의 안개」를 토해 낸다! 얼음 등불 4개를 켜라', 'boss', 2800); sfx('dragon_roar_deep'); sfx('mist_shift');
  return true;
}
function updateObl(m, dt) {
  const O = m.obl; O.t -= dt;
  if (O.ph === 'rise') {
    if (O.t > 0) return;
    m.hidden = true; O.ph = 'fog'; O.t = OBL_T; O.tick = OBL_TICK;
    O.lamps = [0, 1, 2, 3].map(i => AP(G.map.id, 'lamp' + i)).filter(Boolean).map(q => ({ x: q[0], y: q[1], p: 0, lit: false }));
    G.fog = O; toast(`🌫 안개가 결투장을 덮었다! ${OBL_T}초 안에 얼음 등불 ${O.lamps.length}개 옆에 ${LAMP_T}초씩 서 있자`, 'warn', 2800); return;
  }
  if (O.ph !== 'fog') return;
  for (const L of O.lamps) {
    if (L.lit) continue;
    if (!PS.dead && Math.hypot(PS.x - L.x, PS.y - L.y) < LAMP_R) { L.p += dt; if (L.p >= LAMP_T) { L.lit = true; sfx('lantern_light'); addText(L.x, L.y - 1.2, '등불이 켜졌다!', '#9fe3ff', true); toast(`🏮 얼음 등불 ${O.lamps.filter(q => q.lit).length} / ${O.lamps.filter(q => !q.fake).length}`, 'good', 1200); } }
    else L.p = Math.max(0, L.p - dt * 0.5);
  }
  if (O.lamps.every(q => q.lit)) { oblLand(m, true); return; }
  if (O.t <= 0) {
    const left = O.lamps.filter(q => !q.lit && !q.fake).length;   // v0.54 하드: 가짜 등불은 세지 않음
    if (!PS.dead) { trueHurt(P.d.maxHp * (0.5 + 0.1 * left), '#b9a8ff'); addText(PS.x, PS.y - 0.9, '망각!', '#b9a8ff', true); }
    G.shake = Math.max(G.shake, 12); sfx('ice_shatter'); oblLand(m, false);
  }
}
function oblLand(m, ok) {
  const O = m.obl; m.obl = null; G.fog = null; m.hidden = false; m.x = O.cx; m.y = O.cy; m.patCd = 2;
  addFx({ k: 'ring', x: m.x, y: m.y, r: 3.8, col: '#b9a8ff', max: 0.7 }); addPx('quake', m.x, m.y, { sc: 2 }); G.shake = Math.max(G.shake, 8); sfx('dragon_roar_deep');
  if (ok) { m.stun = OBL_STUN; m.vuln = OBL_STUN; addText(m.x, m.y - 1.6, '안개가 걷혔다!', '#9fe3ff', true); toast(`✨ 얼음 등불이 모두 켜졌다! 안개가 걷히고 니드호그가 휘청인다 (${OBL_STUN}초 · 받는 피해 +50%)`, 'good', 3000); }
  else toast(faceTag(m.d.face) + '니드호그가 안개 속에서 다시 모습을 드러낸다…', 'boss', 2200);
}
function nfTick(dt) {
  const O = G.fog; if (!O || O.ph !== 'fog' || PS.dead) return;
  O.tick -= dt; if (O.tick > 0) return; O.tick = OBL_TICK;
  if (O.lamps.some(L => L.lit && Math.hypot(PS.x - L.x, PS.y - L.y) < LAMP_CLEAR)) return;
  trueHurt(P.d.maxHp * OBL_DMG, '#b9c8ff'); addText(PS.x, PS.y - 0.9, '서리 안개!', '#b9c8ff');
}
// ---------- v0.49 종막 헬헤임 기믹 ----------
// 가름: 쇠말뚝(stake)에 사슬로 묶임 — 보라 고리(CHAIN_R) 밖으로 끌려 나오면 사슬에 걸려 3초 경직(받는 피해 +50%) 후 고리 안으로 끌려감.
//       경직 뒤 CHAIN_CD 동안은 고리 밖으로 못 나옴. HP 50% 아래에서 12초마다 「피의 울부짖음」(빨강 장판 6개)
const CHAIN_R = 11, CHAIN_STUN = 3, CHAIN_CD = 9, HOWL_CD = 12;
// 흐림: 손톱 더미 3곳(보라) — 더미마다 8초마다 선원 1명(최대 6명). 더미를 부수면 그 더미는 멈춤. 「닻 내리찍기」 = 노랑(에어본)
const PILE_SUMMON = 8, PILE_CAP = 6;
// 헬의 그림자: 금빛 빛줄기 4곳(light0~3) 안에 서 있을 때만 제대로 피해(밖에서는 90% 감소). 주인공 직업 공격을 흉내(mimic)
const LIGHT_R = 2.6, SHADOW_CUT = 0.1;
// 요르문간드: 섬 둘레 6곳(head0~5) 중 한 곳으로 머리(2초 전 보라 표시) · 「독 해일」 파랑 부채꼴(중독) · HP 30% 아래 바깥 고리가 독
const HEAD_WARN = 2, SERPENT_RING_AT = 0.3, SERPENT_SAFE = 8, SERPENT_DMG = 0.04;
// 헬 「삶과 죽음의 저울」: 15초마다 「삶」(검은 쪽 위험) · 「죽음」(금빛 쪽 위험) 3초 경고 → 최대 HP 55%. 200줄에서 헬(분노)로 변신,
//   100줄 · 40줄 「망자의 심판」: 화로 8개 중 4개가 켜짐 → 6초 뒤 켜진 화로 곁(BRAZ_R)이 아니면 최대 HP 80%
const SCALE_CD = 15, SCALE_WARN = 3, SCALE_DMG = 0.55, WRATH_AT = 200, HJUDGE_AT = [100, 40], HJUDGE_T = 6, BRAZ_R = 3, HJUDGE_DMG = 0.8;
function hlCheck(m) {
  const g = m.d.gimmick;
  if (g === 'chain') return chainCheck(m);
  if (g === 'piles') return pileCheck(m);
  if (g === 'serpent') return serpentCheck(m);
  if (g === 'scale') return scaleCheck(m);
  return false;
}
function chainCheck(m) {
  const s = AP(G.map.id, 'stake'); if (!s) return false;
  const dx = m.x - s[0], dy = m.y - s[1], d = Math.hypot(dx, dy);
  if (d > CHAIN_R) {
    const k = (CHAIN_R - 0.6) / d;
    if (G.time >= (m.chainCd || 0)) {
      m.chainCd = G.time + CHAIN_STUN + CHAIN_CD; m.stun = CHAIN_STUN; m.vuln = CHAIN_STUN; m.wind = 0; m.onWind = null; m.curPat = null; m.cStop = true;
      G.shake = Math.max(G.shake, 9); sfx('chain_heavy'); addText(m.x, m.y - 1.4, '사슬에 걸렸다!', '#d9a8ff', true);
      toast(`⛓ 가름이 사슬 끝에 걸려 넘어졌다! (${CHAIN_STUN}초 경직 · 받는 피해 +50%)`, 'good', 2400);
      G.delayed.push({ t: CHAIN_STUN, fn: () => { if (m.dead) return; m.x = s[0] + dx * k; m.y = s[1] + dy * k; addPx('poof', m.x, m.y, { sc: 1.4 }); sfx('chain_heavy'); } });
      return true;
    }
    m.x = s[0] + dx * k; m.y = s[1] + dy * k;   // 경직 뒤 잠깐은 사슬이 팽팽해 고리 밖으로 못 나옴
  }
  if (m.hp / m.maxHp < 0.5 && G.time >= (m.howlCd || 0)) {
    m.howlCd = G.time + HOWL_CD; sfx('hound_howl');
    for (let i = 0; i < 6; i++) { const q = i ? randomFloor(G.map, PS.x, PS.y, 5) : [PS.x, PS.y]; tele({ tk: 'red', shape: 'circle', x: q[0], y: q[1], r: 1.8, delay: 1.2 + i * 0.12, dmg: m.atk * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.1 }); G.shake = Math.max(G.shake, 5); sfx('boom'); } }); }
    toast('🐺 가름의 「피의 울부짖음」! 빨간 장판을 피하라', 'boss', 1800);
  }
  return false;
}
function pileCheck(m) {
  if (!m.piles) {
    m.piles = [0, 1, 2].map(i => AP(G.map.id, 'pile' + i)).filter(Boolean).map(q => infFreePt(q[0], q[1])).map(q => { const c = spawnMob('nailpile', q[0], q[1], null, false);   // v0.55 무한: 섬에서 벽 속이면 빈 바닥으로
      c.summoned = true; c.pileT = PILE_SUMMON * (0.5 + Math.random() * 0.5); return c; });
    toast('⚓ 손톱 더미에서 선원들이 기어 나온다! 보라색 더미를 부숴라', 'boss', 2600); sfx('ship_creak');
  }
  return false;
}
function pileTick(dt) {
  const b = G.mobs.find(o => o.piles && !o.dead); if (!b) return;
  for (const p of b.piles) {
    if (p.dead) continue; p.pileT -= dt; if (p.pileT > 0) continue; p.pileT = PILE_SUMMON;
    if (G.mobs.filter(o => o.type === 'nailcrew' && o.summoned && !o.dead).length >= PILE_CAP) continue;
    const [x, y] = randomFloor(G.map, p.x, p.y, 1.8); const c = spawnMob('nailcrew', x, y, null, false); c.aggro = true; c.summoned = true; addPx('poof', x, y, { sc: 1.3 }); sfx('ship_creak');
  }
}
function pileKill() { const b = G.mobs.find(o => o.piles); if (!b) return; const left = b.piles.filter(p => !p.dead).length; sfx('obsidian'); toast(left ? `⚓ 손톱 더미 ${3 - left} / 3 부숨` : '⚓ 손톱 더미를 모두 부쉈다! 더 이상 선원이 오지 않는다', 'good', 1800); }
function inLight(x, y) { for (let i = 0; i < 4; i++) { const q = hbcLightPos(i);   // v0.54 하드: 빛줄기가 돎 (노말은 AP 그대로)
  if (q && Math.hypot(q[0] - x, q[1] - y) < LIGHT_R) return true; } return false; }
function serpentCheck(m) {
  if (!G.hl && m.hp / m.maxHp < SERPENT_RING_AT) {
    const c = AP(G.map.id, 'center') || [m.x, m.y];
    G.hl = { k: 'ring', cx: c[0], cy: c[1], r: SERPENT_SAFE, tick: 1 };
    toast(faceTag(m.d.face) + '☠ 해자의 독이 섬 가장자리로 넘쳐 오른다! 가운데로 모여라', 'boss', 2800); sfx('poison_wave');
  }
  return false;
}
function scaleCheck(m) {
  const L = bossLines(m).left;
  if (!m.wrath && L <= WRATH_AT) {   // 헬 → 헬(분노)
    m.wrath = true; m.d = loopMon('helwrath'); m.atk = Math.round(m.atk * 1.15); m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 2; m.patCd = 2.5;
    addFx({ k: 'ring', x: m.x, y: m.y, r: 5, col: '#ff4d4d', max: 1 }); addPx('quake', m.x, m.y, { sc: 2.2 }); G.shake = Math.max(G.shake, 14); sfx('bone_hand'); sfx('roar');
    toast(faceTag('hel_2') + '헬: "그만. 이번만큼은… 진심으로 상대해 주지." — 헬이 분노했다!', 'boss', 4000);
    return true;
  }
  m.hjN = m.hjN || 0;
  if (m.wrath && m.hjN < HJUDGE_AT.length && L <= HJUDGE_AT[m.hjN] && !m.hjudg) {
    m.hjN++; const all = []; const cc = AP(G.map.id, 'center') || [m.x, m.y]; for (let i = 0; i < 8; i++) { let q = AP(G.map.id, 'brazier' + i); if (!q) continue; q = [q[0], q[1]]; for (let k = 0; k < 40 && G.map.isBlocked(q[0], q[1]); k++) { const d = Math.hypot(cc[0] - q[0], cc[1] - q[1]) || 1; q[0] += (cc[0] - q[0]) / d * 0.25; q[1] += (cc[1] - q[1]) / d * 0.25; } const d = Math.hypot(cc[0] - q[0], cc[1] - q[1]) || 1; q[0] += (cc[0] - q[0]) / d * 1.2; q[1] += (cc[1] - q[1]) / d * 1.2; all.push(q); }   // 화로 곁 바닥(홀 안쪽)이 안전 지점
    all.sort(() => Math.random() - 0.5); m.hjudg = { t: HJUDGE_T, max: HJUDGE_T, lit: all.slice(0, 4), dark: all.slice(4) };
    m.wind = 0; m.onWind = null; m.curPat = null; G.bossTarget = m; G.scale = null;
    toast(faceTag('hel_2') + '⚠ 「망자의 심판」! 켜진 화로 4개 중 하나 곁으로 피하라', 'boss', 2800); sfx('judgment_bell');
    return true;
  }
  if (m.scaleCd == null) m.scaleCd = G.time + 6;
  if (!G.scale && !m.hjudg && G.time >= m.scaleCd) {
    m.scaleCd = G.time + SCALE_CD; const life = Math.random() < 0.5;
    const c = AP(G.map.id, 'center') || [m.x, m.y];
    G.scale = { life, t: SCALE_WARN, max: SCALE_WARN, cx: c[0], cy: c[1] };
    toast(faceTag(m.d.face) + (life ? '⚖ 헬: "삶!" — <b>검은 쪽</b>이 무너진다! 금빛 쪽으로' : '⚖ 헬: "죽음!" — <b>금빛 쪽</b>이 무너진다! 검은 쪽으로'), 'boss', 2600); sfx('judgment_bell');
  }
  return false;
}
// 금빛(삶) = 화면 왼쪽 반 (x - y < 중심), 검은(죽음) = 오른쪽 반
function onGold(S, x, y) { return (x - y) < (S.cx - S.cy); }
function updateHJudg(m, dt) {
  const J = m.hjudg; J.t -= dt; if (J.t > 0) return;
  m.hjudg = null; m.patCd = 1.5; G.shake = Math.max(G.shake, 12); sfx('boom'); sfx('bone_hand');
  if (!PS.dead && !J.lit.some(q => Math.hypot(q[0] - PS.x, q[1] - PS.y) < BRAZ_R)) { trueHurt(P.d.maxHp * HJUDGE_DMG, '#ff4d4d'); addText(PS.x, PS.y - 0.9, '망자의 심판!', '#ff6a6a', true); }
  else if (!PS.dead) addText(PS.x, PS.y - 0.9, '영혼불이 지켜 줬다!', '#9ff0ff', true);
}
function hlTick(dt) {
  pileTick(dt);
  const S = G.scale;
  if (S) { S.t -= dt; if (S.t <= 0) { G.scale = null; G.shake = Math.max(G.shake, 10); sfx('boom');
    if (!PS.dead && onGold(S, PS.x, PS.y) !== S.life) { trueHurt(P.d.maxHp * SCALE_DMG, S.life ? '#ffd84d' : '#b26bff'); addText(PS.x, PS.y - 0.9, S.life ? '삶의 무게!' : '죽음의 무게!', '#ffe27a', true); }
    else if (!PS.dead) addText(PS.x, PS.y - 0.9, '저울을 피했다!', '#b0ffb0', true); } }
  const H = G.hl;
  if (H && H.k === 'ring' && !PS.dead) { H.tick -= dt; if (H.tick <= 0) { H.tick = 1; if (Math.hypot(PS.x - H.cx, PS.y - H.cy) > H.r) { trueHurt(P.d.maxHp * SERPENT_DMG, '#8be04a'); if (!ccImmune('status')) PS.status = { k: 'poison', t: 3, max: 3, v: 0.02, name: '중독' }; addText(PS.x, PS.y - 0.9, '독의 해자!', '#8be04a'); } } }
  if (H && !G.mobs.some(o => o.d.gimmick === 'serpent' && !o.dead)) G.hl = null;
  if (S && !G.mobs.some(o => o.d.gimmick === 'scale' && !o.dead)) G.scale = null;
}
function hlPattern(m, p, ang) {
  const A = m.atk, boomFx = (t) => { addFx({ k: 'quake', x: t.x, y: t.y, r: t.r, max: 0.45 }); addPx('quake', t.x, t.y, { sc: Math.min(1.8, 0.6 + t.r * 0.35) }); G.shake = 6; sfx('boom'); };
  if (p === 'anchor') {   // 흐림 「닻 내리찍기」: 노랑(에어본)
    tele({ tk: 'yellow', shape: 'circle', x: PS.x, y: PS.y, r: 3, delay: 1.2, dmg: A * 2.0, onHit: (t) => { boomFx(t); sfx('anchor_slam'); G.shake = 9; } });
    m.wind = 1.2; m.onWind = () => {}; return true;
  }
  if (p === 'mimic') {   // 헬의 그림자: 주인공 무기를 흉내
    const w = (P.equip.weapon || {}).wtype, mag = CLASSES[P.cls].type === 'mag';
    sfx('shadow_mimic'); toast(`🌑 헬의 그림자가 너의 「${CLASSES[P.cls].name}」 기술을 흉내 낸다!`, 'boss', 1600);
    if (w === 'bow') { m.wind = 0.7; m.onWind = () => { const a0 = Math.atan2(PS.y - m.y, PS.x - m.x); for (let i = 0; i < 7; i++) orbShot(m, a0 + (i - 3) * 0.16, 9, '#ffd84d', 1.2); sfx('bow'); }; }
    else if (mag || w === 'staff') { for (let i = 0; i < 4; i++) { const q = i ? randomFloor(G.map, PS.x, PS.y, 3.5) : [PS.x, PS.y]; tele({ tk: 'red', shape: 'circle', x: q[0], y: q[1], r: 1.8, delay: 1.0 + i * 0.15, dmg: A * 1.7, onHit: boomFx }); } m.wind = 1.0; m.onWind = () => {}; }
    else { const len = 10; tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a: ang, len, w: 1.8, delay: 0.85, dmg: A * 1.9 }); m.wind = 0.85; m.onWind = () => { for (let i = 0; i < 40; i++) G.delayed.push({ t: i * 0.008, fn: () => tryMove(m, Math.cos(ang) * len / 40, Math.sin(ang) * len / 40, mobRadius(m) * 0.6) }); sfx('dash'); }; }
    return true;
  }
  if (p === 'emerge') {   // 요르문간드: 섬 둘레 6곳 중 한 곳으로 머리 — 2초 전 보라 표시
    const hs = [0, 1, 2, 3, 4, 5].map(i => AP(G.map.id, 'head' + i)).filter(Boolean); if (!hs.length) return false;
    hs.sort((a, b) => Math.hypot(a[0] - PS.x, a[1] - PS.y) - Math.hypot(b[0] - PS.x, b[1] - PS.y));
    const h = Math.random() < 0.7 ? hs[0] : hs[1 + Math.floor(Math.random() * (hs.length - 1))] || hs[0];
    addPx('poof', m.x, m.y, { sc: 2 }); sfx('serpent_hiss'); m.hidden = true; m.wind = HEAD_WARN + 0.1; m.onWind = () => {};
    tele({ tk: 'gimmick', shape: 'circle', x: h[0], y: h[1], r: 3, delay: HEAD_WARN, dmg: A * 2.1, onHit: (q) => { m.hidden = false; m.x = q.x; m.y = q.y; addPx('quake', q.x, q.y, { sc: 2 }); G.shake = Math.max(G.shake, 10); sfx('serpent_hiss'); sfx('boom'); } });
    G.delayed.push({ t: HEAD_WARN + 0.4, fn: () => { if (m.hidden && !m.dead) { m.hidden = false; m.x = h[0]; m.y = h[1]; } } });
    toast('🐍 요르문간드가 독 속으로 잠겼다… 보라 표시에서 머리가 솟는다!', 'warn', 1600); return true;
  }
  if (p === 'poisonwave') {   // 「독 해일」: 파랑 부채꼴(중독)
    tele({ tk: 'blue', status: m.d.status, shape: 'cone', x: m.x, y: m.y, a: ang, len: 12, arc: 1.4, delay: 1.4, dmg: A * 1.7 });
    m.wind = 1.4; m.onWind = () => { sfx('poison_wave'); G.shake = Math.max(G.shake, 6); }; return true;
  }
  if (p === 'hands') {   // 헬(분노) 「망자의 손」: 빨강 · 노랑 장판
    for (let i = 0; i < 7; i++) { const q = i ? randomFloor(G.map, PS.x, PS.y, 5) : [PS.x, PS.y]; tele({ tk: i % 2 ? 'yellow' : 'red', shape: 'circle', x: q[0], y: q[1], r: 1.7, delay: 1.1 + i * 0.12, dmg: A * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.1 }); sfx('bone_hand'); G.shake = Math.max(G.shake, 5); } }); }
    m.wind = 1.1; m.onWind = () => {}; return true;
  }
  return false;
}
function coneHit(t, x, y) { const rx = x - t.x, ry = y - t.y, d = Math.hypot(rx, ry); if (d > t.len) return false; if (d < 0.6) return true; let da = Math.atan2(ry, rx) - t.a; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) <= t.arc / 2; }
// 헬을 쓰러뜨리면 엔딩: 이야기 → 무너지는 비프로스트(라그나로크) → 노말 1회차 클리어 → 서막의 아침
function startEnding() {
  if (G.ending) return;
  if (!G.running || PS.dead || UI.modal) { setTimeout(startEnding, 1500); return; }   // 쓰러졌거나 창이 떠 있으면 잠시 뒤 다시
  G.ending = { ph: 'story' };
  UI.endingStory();
}
function endingToBifrost() {
  G.ending = { ph: 'bifrost', t: 0 }; G.storyBgm = 'ragnarok';
  loadMap('bifrost'); G.shake = 10; sfx('thread_unravel');
  const lines = ['🌈 하늘이 갈라지며 헤르모드의 뿔나팔 소리가 울린다 — 라그나로크.', '🌈 비프로스트가 끝에서부터 금빛 실로 풀려 나간다…', '🌈 다리 끝, 운명의 베틀이 보인다. 앞으로 걸어가자.'];
  lines.forEach((l, i) => setTimeout(() => { if (G.ending && G.ending.ph === 'bifrost') toast(l, 'boss', 3600); }, 800 + i * 3800));
}
function endingTick(dt) {
  if (!G.ending && G.map && G.map.id === 'bifrost' && questActive('g6')) { G.ending = { ph: 'bifrost', t: 0 }; G.storyBgm = 'ragnarok'; }   // 엔딩 도중 저장 · 다시 불러오기
  const E = G.ending; if (!E || E.ph !== 'bifrost' || !G.map || G.map.id !== 'bifrost') return;
  E.t += dt; if (Math.random() < dt * 3) { const [x, y] = randomFloor(G.map, PS.x, PS.y, 7); addPx('poof', x, y, { sc: 0.8 }); }
  const e = AP('bifrost', 'end');
  if ((e && Math.hypot(PS.x - e[0], PS.y - e[1]) < 2.5) || E.t > 40) { E.ph = 'clear'; G.storyBgm = 'ending'; sfx('thread_unravel'); if (questActive('g6')) completeQuest('g6'); else loopClear(); saveGame(); setTimeout(() => UI.showFinalClear(), 600); }
}
function loopClear() {   // v0.50 회차 종막 클리어
  const L = curLoop(), E = L.emblem; P.flags[L.clearFlag] = true;   // v0.51: 회차 표의 필드로
  if (E && !P.flags[E.flag]) { P.flags[E.flag] = true; const it = makeLoopEmblem(E.name, E.lv); if (!addEquip(it)) { if (G.map) dropAt(PS.x, PS.y, { kind: 'item', item: it }); else P.bag.push(it); } }
  if (loopIdx() + 1 < RUN_LOOPS.length) unlockLoop(loopIdx() + 1);   // 다음 회차 열기
}
function endingRewind() {
  G.ending = null; G.storyBgm = null; jingle('rewind');
  loadMap('town'); toast('🌅 …눈을 뜨니 새싹 마을의 그 아침이다. 촌장 호빈이 똑같은 얼굴로 기다리고 있다.', 'good', 5000);
}
function summon(m, types) { for (const t of types) { const [x, y] = randomFloor(G.map, m.x, m.y, 3); const s = spawnMob(t, x, y, null, false); s.aggro = true; s.summoned = true; addFx({ k: 'poof', x, y, col: '#c8ffb0', s: 1, max: 0.5 }); } }

// ---------- v0.40 힐디스빈: 돌진하다 그루터기 · 뿌리 기둥에 부딪히면 기절 ----------
const BOAR_STUN = 3, BOAR_HIT = 1.3;
function boarStun(m, q) {
  m.cStop = true; m.stun = BOAR_STUN; m.vuln = BOAR_STUN; m.wind = 0; m.onWind = null; G.shake = Math.max(G.shake, 10);
  sfx('boar_stun'); addPx('quake', (q[0] + m.x) / 2, (q[1] + m.y) / 2, { sc: 1.6 }); addText(m.x, m.y - 1.2, '기절!', '#ffe27a', true);
  toast('💥 힐디스빈이 기둥에 머리를 박고 기절했다! (3초 · 받는 피해 +50%)', 'good', 2500);
}
// ---------- v0.40 쌍둥이 마녀: 10초 안에 둘 다 쓰러뜨려야 함. 아니면 먼저 쓰러진 쪽이 HP 50%로 되살아남 ----------
const TWIN_T = 10;
function twinKill(mob) {
  const d = mob.d; const other = G.mobs.find(o => o.type === d.twin && !o.dead);
  if (other) { G.twinT = { type: mob.type, t: TWIN_T, x: mob.x, y: mob.y, warned: false }; toast(`⚠ ${d.name} 쓰러짐! ${TWIN_T}초 안에 ${other.d.name}도 쓰러뜨려라`, 'warn', 3000); sfx('warn'); }
  else { G.twinT = null; if (!G.map.inf) questKill('twinwitch'); toast('★ 쌍둥이 마녀를 함께 쓰러뜨렸다!', 'boss', 3000); }
}
function twinTick(m, dt) {
  const T = G.twinT; T.t -= dt;
  if (T.t <= 3 && !T.warned) { T.warned = true; sfx('warn'); }
  if (T.t > 0) return;
  G.twinT = null; const r = spawnMob(T.type, T.x, T.y, null, false); r.unique = true; r.revived = true; r.aggro = true; r.hp = Math.round(r.maxHp * 0.5);
  if (typeof infBossAdd === 'function') infBossAdd(r);   // v0.55 무한: 섬에서 되살아난 마녀도 균열 보스
  addPx('poof', T.x, T.y, { sc: 1.8 }); addFx({ k: 'ring', x: T.x, y: T.y, r: 4, col: m.d.glow || '#fff', max: 0.8 }); sfx('revive'); setTimeout(() => sfx('witch_laugh'), 400);
  toast(`☠ ${m.d.name}이(가) ${MONSTERS[T.type].name}을(를) 되살렸다! (HP 50%)`, 'warn', 3200);
}
// ---------- v0.40 발키리의 환영: 둘 다 잡으면 브륀힐드가 4초 멈춤 ----------
function phantomKill() {
  if (G.mobs.some(o => o.d.phantom && !o.dead)) return;
  const b = G.mobs.find(o => o.type === 'brynhild' && !o.dead); if (!b || b.judg) return;
  b.stun = 4; b.vuln = 4; b.wind = 0; b.onWind = null; addText(b.x, b.y - 1.4, '멈칫!', '#ffe9a8', true);
  toast(faceTag(b.d.face) + '브륀힐드: "자매들이… 흩어졌다…" (4초 멈춤 · 받는 피해 +50%)', 'good', 3000);
}
// ---------- v0.40 브륀힐드 「발키리의 심판」: 140줄에 한 번 ----------
// 하늘로 솟구쳐 무적 → 금빛 원의 8조각 중 4조각이 빛나고(1.8초) 창이 떨어짐. 3번 되풀이, 맞으면 최대 HP 40%
// 조각은 화면에 보이는 원(가로 반지름 JUDG_RX, 세로 JUDG_RY 화면 px)을 단위 원으로 펴서 45도씩 나눔
const JUDG_AT = 140, JUDG_RX = 800, JUDG_RY = 425, JUDG_WARN = 1.8, JUDG_DMG = 0.4, JUDG_WAVES = 3, JUDG_RISE = 1.4, JUDG_LAND = 1.0;
function judgSeg(cx, cy, x, y) { const [a, b] = iso(x, y), [c, d] = iso(cx, cy); const ang = Math.atan2((b - d) / JUDG_RY, (a - c) / JUDG_RX); return Math.floor(((ang + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8; }
function judgWorld(J, s, r) { const a = (s + 0.5) * Math.PI / 4, du = Math.cos(a) * r * JUDG_RX, dv = Math.sin(a) * r * JUDG_RY; return [J.cx + (du / HW + dv / HH) / 2, J.cy + (dv / HH - du / HW) / 2]; }
function judgCheck(m) {
  if (m.judgDone || bossLines(m).left > JUDG_AT) return false;
  m.judgDone = true; m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 0; G.bossTarget = m;
  const c = AP(G.map.id, 'center') || [m.x, m.y];
  m.judg = { ph: 'rise', t: JUDG_RISE, cx: c[0], cy: c[1], wave: 0, segs: [], hitSegs: [], boom: 0 };
  toast(faceTag(m.d.face) + '⚠ 브륀힐드가 날개를 펼치고 하늘로 솟구친다! 「발키리의 심판」', 'boss', 2600); sfx('wings');
  return true;
}
const JUDG_WARN_HARD = 1.5, JUDG_SECOND = 1.2;   // v0.54 하드: 경고를 기획 비율(3 → 2.5)만큼 줄임 · 두 번째 심판까지 1.2초
function judgPick(J) { const a = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5); J.segs = a.slice(0, 4); J.ph = 'warn'; J.t = isHard() ? JUDG_WARN_HARD : JUDG_WARN; sfx('warn'); toast(`⚠ 보라 조각에서 벗어나라! (${J.wave + 1} / ${JUDG_WAVES})`, 'warn', 1600); }
function updateJudg(m, dt) {
  const J = m.judg; J.t -= dt; if (J.boom > 0) J.boom -= dt;
  if (J.ph === 'rise') { if (J.t <= 0) { m.hidden = true; m.x = -1000; m.y = -1000; judgPick(J); } return; }
  if (J.ph === 'warn') { if (J.t <= 0) { J.ph = 'fall'; J.t = 0.35; sfx('spear_fall'); } return; }
  if (J.ph === 'fall') {
    if (J.t > 0) return;
    G.shake = Math.max(G.shake, 8); sfx('boom'); J.boom = 0.6; J.hitSegs = J.segs;
    for (const s of J.segs) for (const r of [0.35, 0.75]) { const [x, y] = judgWorld(J, s, r); addPx('quake', x, y, { sc: 1.3 }); }
    if (!PS.dead && J.segs.includes(judgSeg(J.cx, J.cy, PS.x, PS.y))) { trueHurt(P.d.maxHp * JUDG_DMG, '#ffe27a'); addText(PS.x, PS.y - 0.9, '심판의 창!', '#ffe27a', true); }
    J.wave++;
    if (J.wave >= JUDG_WAVES && isHard() && !J.second) {   // v0.54 하드 「두 번째 심판」: 1.2초 뒤, 안전 지대가 방금의 반대쪽
      J.second = true; J.segs = J.segs.map(s => (s + 4) % 8); J.ph = 'warn'; J.t = JUDG_SECOND; sfx('warn');
      toast(faceTag(m.d.face) + '⚠ 두 번째 심판! 안전 지대가 반대쪽으로 바뀐다', 'boss', 1600); return;
    }
    if (J.wave >= JUDG_WAVES) { J.ph = 'land'; J.t = JUDG_LAND; m.hidden = false; m.x = J.cx; m.y = J.cy; } else { J.ph = 'gap'; J.t = 0.7; }
    return;
  }
  if (J.ph === 'gap') { if (J.t <= 0) judgPick(J); return; }
  if (J.ph === 'land' && J.t <= 0 && J.boom <= 0) { m.judg = null; m.patCd = 2; addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#ffe9a8', max: 0.6 }); G.shake = 6; toast(faceTag(m.d.face) + '브륀힐드: "…피했나. 실 없는 자여."', 'boss', 2200); }
}

