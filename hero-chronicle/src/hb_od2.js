// ===== 영웅 연대기 — 오딘전 리메이크 ② 2페이즈 「어둠을 삼킨 자, 오딘」 (v0.99) =====
// 기획: docs/오딘_리메이크_기획안.md 4장. 공통 규칙(위엄 · 초당 5줄 · 게이지 · 디버프)은 hb_od1.js.
// 무대: 긴눙가가프의 밑바닥 — 36×36 발판. 0.3초 이상 머문 칸은 25초 뒤 무너지고, 그 위에 있으면 끝. 무너진 칸은 걸어갈 수 없고 회피 · 이동 스킬로 2칸까지 뛰어넘음.
// 1000 ~ 500줄 빠른 물리 → 500줄 반정산 「검은 낙인」 → 500 ~ 250줄 흑마법이 섞임 → 250줄 정산 「금지된 일격」 → 0줄 스쿨드의 실 → 새 세계
const OD2 = {
  N: 36, X0: 53, Y0: 53, DWELL: 0.3, GOLD: 10, RED: 20, FALL: 25, HOP: 2.9, LOW: 40, REGROW_T: 1.2, REGROW_OK: 24, REGROW_KNOT: 8,
  MARK_EVERY: 15, MARK_T: 12, MARK_R: 12, MARK_COST: 0.05, LANCE_T: 8, LANCE_MUL: 1.2, SPRING: 0.2, EYE_T: 10, EYE_SPD: 1.15, HEART: 10,
  AT_BRAND: 500, AT_FORB: 250, BR_N: 3, BR_SIZE: 8, BR_T: 15, BR_GAP: 5, BR_REST: 3,
  FB_T: 28, FB_SEC: 14, FB_MIN: 3.5, FB_FAR: 0.1, FB_R: 2.6, FB_OUT: 1, FB_BITE: 0.5, FB_ONE: 0.6, FB_STRIKE: 6, GROG_FB: 12, WARM: 1.6,
  CD: [[1.8, 2.4], [1.5, 2.1], [1.3, 1.8]], SPD: [1, 1.12, 1.22], FIN_T: 4.2,
};
const OD2_MARK = { silver: 5, lance: 6, spring: 7, eye: 8, root: 9, heart: 10 };   // 발판 시트(media/props/od_tiles.webp)의 칸
const OD2_BAD = { eye: 1, root: 1, heart: 1 };
asDefine({
  odin2: { name: '어둠을 삼킨 자, 오딘', kind: 'boss', power: 320, hpX: 1.57 * 2.5, atkX: 1.2, size: 2.3, shape: 'human', color: '#3a3048', glow: '#8a5aff', spd: 3.0, weapon: 'sword', bars: OD1.LINES,
    ai: 'pattern', pats: ['slam'], spPats: ['ring'], cd: OD.CD2, face: 'odin_4', enrageAt: 0.25, noRewind: true, loot: [] },
});

// ---------- 발판 ----------
function od2K(x, y) { const i = Math.floor(x) - OD2.X0, j = Math.floor(y) - OD2.Y0; return i < 0 || j < 0 || i >= OD2.N || j >= OD2.N ? -1 : j * OD2.N + i; }
function od2C(k) { return [OD2.X0 + k % OD2.N + 0.5, OD2.Y0 + Math.floor(k / OD2.N) + 0.5]; }
function od2T() { const O = odS(); return O && O.tl; }
function od2Map(m) {   // asgard.js buildAs 가 부름: 걷는 곳 = 발판
  m.isBlocked = (x, y) => { const k = od2K(x, y); if (k < 0) return true; const T = od2T(); return !!(T && T.gone[k]); };
  m.shotBlocked = (x, y) => x < OD2.X0 - 4 || y < OD2.Y0 - 4 || x > OD2.X0 + OD2.N + 4 || y > OD2.Y0 + OD2.N + 4;   // 투사체는 빈칸 위를 날아감
  m.hop = od2Hop;
  m.fastWalk = pad => {   // 길찾기 격자: 발판이 바뀔 때마다 다시 만드므로 네 귀퉁이만 봄 (몸 넓이가 한 칸보다 작아 충분)
    const W = m.w * PATH_RES, H = m.h * PATH_RES, g = new Uint8Array(W * H), B = m.isBlocked;
    for (let j = OD2.Y0 * PATH_RES; j < (OD2.Y0 + OD2.N) * PATH_RES; j++) for (let i = OD2.X0 * PATH_RES; i < (OD2.X0 + OD2.N) * PATH_RES; i++) { const x = (i + 0.5) / PATH_RES, y = (j + 0.5) / PATH_RES; g[j * W + i] = B(x - pad, y - pad) || B(x + pad, y - pad) || B(x - pad, y + pad) || B(x + pad, y + pad) ? 0 : 1; }
    return { g, W, H };
  };
  m.block.fill(1); for (let j = 0; j < OD2.N; j++) for (let i = 0; i < OD2.N; i++) m.block[(OD2.Y0 + j) * m.w + OD2.X0 + i] = 0;
}
function od2Dirty() { const m = G.map; m._walk = m._walkS = null; if (PS.target) PS.target.path = null; }
function od2NewTiles() { const n = OD2.N * OD2.N; return { t: new Float32Array(n).fill(-1), gone: new Uint8Array(n), an: new Map(), marks: [], dk: -1, dt: 0, low: 0, chk: 0, fell: 0 }; }
function od2Crack(k) { const T = od2T(); if (!T || k < 0 || T.gone[k] || T.t[k] >= 0) return; T.t[k] = 0; }
function od2CrackBox(x, y, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) od2Crack(od2K(x + i, y + j)); }
function od2Fall(k, quiet) {
  const T = od2T(); if (!T || k < 0 || T.gone[k]) return; T.gone[k] = 1; T.t[k] = -1; T.an.set(k, { t: 0, up: false }); T.marks = T.marks.filter(q => q.k !== k); T.fell++; T.dirty = true;
  if (!quiet) { const [x, y] = od2C(k); if (Math.hypot(x - PS.x, y - PS.y) < 10) odSfx('tile_fall', 'rock'); }
}
function od2Rise(k) { const T = od2T(); if (!T || k < 0 || !T.gone[k]) return false; T.gone[k] = 0; T.t[k] = -1; T.an.set(k, { t: 0, up: true }); T.dirty = true; return true; }
function od2Regrow(n) {   // 나에게 가까운 무너진 칸부터
  const T = od2T(), L = []; for (let k = 0; k < T.gone.length; k++) if (T.gone[k]) { const [x, y] = od2C(k); L.push([Math.hypot(x - PS.x, y - PS.y), k]); }
  L.sort((a, b) => a[0] - b[0]); let c = 0; for (const q of L.slice(0, n)) if (od2Rise(q[1])) c++; if (c) sfx('thread_unravel'); return c;
}
function od2Reach() {   // 내가 걸어서 갈 수 있는 칸 (변이 닿은 칸끼리)
  const T = od2T(), N = OD2.N, s = od2Near(PS.x, PS.y), seen = new Uint8Array(N * N), Q = []; if (s < 0) return { seen, list: Q };
  seen[s] = 1; Q.push(s); for (let h = 0; h < Q.length; h++) { const k = Q[h], i = k % N; for (const q of [i > 0 ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) if (q >= 0 && q < N * N && !seen[q] && !T.gone[q]) { seen[q] = 1; Q.push(q); } }
  return { seen, list: Q };
}
function od2Near(x, y) {   // (x, y) 에서 가장 가까운 멀쩡한 칸
  const T = od2T(), k0 = od2K(x, y); if (k0 >= 0 && !T.gone[k0]) return k0; let b = -1, bd = 1e9;
  for (let k = 0; k < T.gone.length; k++) if (!T.gone[k]) { const [cx, cy] = od2C(k), d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; b = k; } } return b;
}
function od2Free(x, y) { const B = G.map.isBlocked, r = PLAYER_R; return !B(x - r, y - r) && !B(x + r, y - r) && !B(x - r, y + r) && !B(x + r, y + r); }
// 회피 · 이동 스킬: a 쪽으로 dist 까지 — 무너진 칸은 2칸까지 뛰어넘고, 설 수 있는 가장 먼 자리까지의 거리를 돌려줌
function od2Hop(x, y, a, dist) {
  let best = 0, gap = 0; const c = Math.cos(a), s = Math.sin(a), st = 0.1;
  for (let d = st; d <= dist + 1e-6; d += st) { const px = x + c * d, py = y + s * d; if (od2K(px, py) < 0) break; if (G.map.isBlocked(px, py)) { gap += st; if (gap > OD2.HOP) break; } else gap = 0; if (od2Free(px, py)) best = d; }
  return best;
}
let OD2_PIT = false;   // 발판 · 낙인의 즉사: 발 디딜 곳이 없어지는 것이라 계약의 「죽음 유예」로 막지 못함
{ const orig = nmcDefy; nmcDefy = function () { return OD2_PIT ? false : orig(); }; }
function od2PitDie(why) {
  if (PS.dead) return; OD2_PIT = true; try { odKillPlayer(); } finally { OD2_PIT = false; } odStat(why);
  if (!PS.dead) od2Rescue();   // 무적 · 기적으로 버팀 → 가까운 발판으로
}
function od2Rescue() { const k = od2Near(PS.x, PS.y); if (k < 0) return; const [x, y] = od2C(k); addPx('poof', PS.x, PS.y, { sc: 1 }); PS.x = x; PS.y = y; PS.target = null; addPx('poof', x, y, { sc: 1 }); }
function od2TileTick(O, dt) {
  const T = O.tl; for (const [k, q] of T.an) { q.t += dt; if (q.t > 0.55) T.an.delete(k); }
  const b = odBoss(), stop = !b || !b.aggro || PS.dead || O.fin; if (T.dirty) { T.dirty = false; od2Dirty(); }
  if (stop) return;
  // 머문 칸
  const here = od2K(PS.x, PS.y);
  if (PS.dashT > 0 || here < 0) T.dk = -1; else if (here !== T.dk) { T.dk = here; T.dt = 0; } else { T.dt += dt; if (T.dt >= OD2.DWELL) od2Crack(here); }
  // 25초 — 정산 · 세이드의 모래시계 동안 멈춤
  if (!(O.set && O.set.k === 'forb') && !nmcFrozen()) for (let k = 0; k < T.t.length; k++) if (T.t[k] >= 0) {
    const was = T.t[k], v = T.t[k] = was + dt; if (was < OD2.RED && v >= OD2.RED) { const [x, y] = od2C(k); if (Math.hypot(x - PS.x, y - PS.y) < 7) odSfx('tile_crack', 'rock'); }
    if (v >= OD2.FALL) { od2Fall(k); if (k === here && !(PS.dashT > 0)) od2PitDie('tileDeath'); }
  }
  if (T.dirty) { T.dirty = false; od2Dirty(); }
  if (!PS.dead && !(PS.dashT > 0) && G.map.isBlocked(PS.x, PS.y)) od2Rescue();   // 뛰다가 끊겨 빈칸 위에 멈춤
  for (const a of G.allies) if (G.map.isBlocked(a.x, a.y)) { a.x = PS.x; a.y = PS.y; }
  // 갇힘 방지
  T.chk -= dt; if (T.chk <= 0) { T.chk = 0.4; T.reach = od2Reach(); }
  if (T.reach.list.length < OD2.LOW) { T.low += dt; if (T.low >= OD2.REGROW_T) { T.low = 0; od2Regrow(1); T.chk = 0; } } else T.low = 0;
  od2MarkTick(O, T, here, dt);
}

// ---------- 문양 발판 ----------
function od2MarkTick(O, T, here, dt) {
  const b = odBoss();
  const hold = O.set && O.set.k === 'forb';
  for (const q of T.marks) {
    if (!hold) q.t -= dt; if (q.k === here && !(PS.dashT > 0)) { q.gone = true; od2MarkGet(O, q); od2Crack(q.k); }
    else if (q.t <= 0) { q.gone = true; const [x, y] = od2C(q.k); if (OD2_BAD[q.m]) od2MarkBad(O, b, q, x, y); else addPx('poof', x, y, { sc: 0.7 }); }
  }
  T.marks = T.marks.filter(q => !q.gone);
  if (O.set) return; O.mkT -= dt; if (O.mkT > 0) return; O.mkT = OD2.MARK_EVERY;
  const L = odShuffle(T.reach.list.filter(k => { const [x, y] = od2C(k), d = Math.hypot(x - PS.x, y - PS.y); return T.t[k] < 0 && d > 2.5 && d < OD2.MARK_R && !T.marks.some(q => q.k === k); })), put = [];
  for (const m of odShuffle(['silver', 'lance', 'spring', 'eye', 'root', 'heart'])) { const i = L.findIndex(k => put.every(q => { const [a, c] = od2C(k), [e, f] = od2C(q); return Math.hypot(a - e, c - f) > 3.2; })); if (i < 0) break; const k = L.splice(i, 1)[0]; put.push(k); T.marks.push({ k, m, t: OD2.MARK_T }); }
  if (put.length) { odSfx('rune', 'magic'); odStat('marks'); }
}
function od2MarkGet(O, q) {
  const [x, y] = od2C(q.k); addFx({ k: 'ring', x, y, r: 1.6, col: OD2_BAD[q.m] ? '#a070ff' : '#ffe9a8', max: 0.5 }); odStat('mk_' + q.m);
  if (OD2_BAD[q.m]) { sfx('ice_shatter'); trueHurt(P.d.maxHp * OD2.MARK_COST, '#a070ff'); return; }
  sfx('buff'); if (q.m === 'silver') O.shield = true; else if (q.m === 'lance') O.lanceT = OD2.LANCE_T;
  else { O.bent = null; P.hp = Math.min(P.d.maxHp, P.hp + P.d.maxHp * OD2.SPRING); P.mp = Math.min(P.d.maxMp, P.mp + P.d.maxMp * OD2.SPRING); O.hpP = P.hp; O.mpP = P.mp; addText(PS.x, PS.y - 0.6, '+' + Math.round(P.d.maxHp * OD2.SPRING), '#7fd8ff'); }
}
function od2MarkBad(O, b, q, x, y) {   // 지우지 않은 검은 문양
  odSfx('rune_dark', 'darkness'); addFx({ k: 'ring', x, y, r: 2, col: '#7a30d0', max: 0.6 }); odStat('bad_' + q.m);
  if (q.m === 'eye') O.eyeT = OD2.EYE_T; else if (q.m === 'root') od2CrackBox(x, y, 1);
  else if (b && !O.fin) { const v = Math.min(odLine(b) * OD2.HEART, b.maxHp - b.hp); b.hp += v; if (v > 0) addText(b.x, b.y - 1.6, '+' + Math.round(v), '#c88cff', true); }
}

// ---------- 패턴 ----------
function od2Stage() { const O = odS(); return O.forbDone ? 2 : O.brDone ? 1 : 0; }
function od2Spd() { const O = odS(); return OD2.SPD[od2Stage()] * (O.eyeT > 0 ? OD2.EYE_SPD : 1); }
{ const orig = odSpd; odSpd = function () { const O = odS(); return O && O.ph === 2 ? od2Spd() : orig(); }; }
function od2In(x, y, pad) { pad = pad == null ? 1.5 : pad; return [clamp(x, OD2.X0 + pad, OD2.X0 + OD2.N - pad), clamp(y, OD2.Y0 + pad, OD2.Y0 + OD2.N - pad)]; }   // 오딘은 떠 있어서 빈칸 위에도 섬
function od2Pose(m, p, d) { m.odPose = p; m.odPoseD = d; m._odPose = null; odAfter(d + 0.05, () => { if (m.odPose === p) { m.odPose = null; m.odPoseD = 0; } }); }
function od2Thrusts(m, O) {   // 검은 찌르기: 방향을 바꿔 3 ~ 5번
  const n = 3 + Math.floor(Math.random() * 3), d = odD(0.62), g = Math.max(0.42, d - 0.12); O.lock = g * (n - 1) + d + 0.25;
  for (let i = 0; i < n; i++) odAfter(i * g, () => {
    if (m.odGrog > 0) return; const a = odTo(m), x = m.x, y = m.y; m.face = a; m.wind = d; od2Pose(m, 'thrust', d + 0.1);
    odTele(m, { s: 'l', x, y, a, len: 13, w: 1.6, delay: d, col: 'violet', hit: { mult: 1.25, cc: 'red', phys: true }, fx: () => { odSfx('thrust', 'swing'); odFly(x, y, x + Math.cos(a) * 12, y + Math.sin(a) * 12, 0.12, 56); } });
  });
  odStat('pat_thrusts');
}
function od2Sweep(m, O) {   // 쓸어 베기: 앞 → 뒤 (멀면 미끄러지듯 다가와서)
  const D = Math.hypot(PS.x - m.x, PS.y - m.y); if (D > 4.4) { const b = odTo(m), q = od2In(PS.x - Math.cos(b) * 2.6, PS.y - Math.sin(b) * 2.6, 1); sfx('whoosh'); O.lock = 1.2; odMove(m, q[0], q[1], 0.32, { done: () => { if (!(m.odGrog > 0) && !O.set && !O.fin) od2SweepGo(m, O); } }); return; }
  od2SweepGo(m, O);
}
function od2SweepGo(m, O) {
  const d = odD(0.7), d2 = odD(0.6), a = odTo(m), x = m.x, y = m.y; O.lock = d + d2 + 0.3; m.face = a; m.wind = d; od2Pose(m, 'sweep', d + 0.15);
  const cut = (b, dl, big) => odTele(m, { s: 'k', x, y, a: b, arc: Math.PI, len: 5.4, delay: dl, col: 'red', hit: { mult: big ? 1.5 : 1.3, cc: big ? 'yellow' : 'red', phys: true }, fx: () => { sfx('swing'); odSfx('thrust', 'swing'); addFx({ k: 'ring', x, y, r: 5, col: '#a070ff', max: 0.25 }); } });
  cut(a, d, false); odAfter(d + 0.02, () => { if (m.odGrog > 0) return; m.face = a + Math.PI; m.wind = d2; od2Pose(m, 'sweep', d2 + 0.1); cut(a + Math.PI, d2, true); }); odStat('pat_sweep');
}
function od2Plunge(m, O, keep) {   // 내려꽂기: 뛰어올라 내 자리에 → 고리가 퍼짐 · 3×3 금
  const d = odD(0.9), q = od2In(PS.x, PS.y, 1); if (!keep) O.lock = d + 0.95; m.wind = d; m.face = odTo(m); od2Pose(m, 'cast', d); sfx('whoosh'); odMove(m, q[0], q[1], d, { jump: 140 });
  odTele(m, { s: 'c', x: q[0], y: q[1], r: 2.8, delay: d, col: 'red', hit: { mult: 1.6, cc: 'yellow', phys: true }, fx: () => {
    sfx('anchor_slam'); G.shake = Math.max(G.shake, 8); addPx('quake', q[0], q[1], { sc: 1.8 }); od2CrackBox(q[0], q[1], 1);
    odTele(m, { s: 'r', x: q[0], y: q[1], r0: 2.8, r: 5.6, delay: odD(0.6), col: 'violet', hit: { mult: 1.2, cc: 'red', magic: true }, fx: () => { addFx({ k: 'ring', x: q[0], y: q[1], r: 5.6, col: '#a070ff', max: 0.35 }); sfx('boom'); } });
  } }); odStat('pat_plunge');
}
function od2Fan(m, O, keep) {   // 갈라지는 창: 다섯 줄 → 줄과 틈이 뒤바뀜
  const a = odTo(m), x = m.x, y = m.y, d = odD(0.85), d2 = odD(0.62), g = 0.3; if (!keep) O.lock = d + d2 + 0.3; m.face = a; m.wind = d; od2Pose(m, 'thrust', d + 0.1);
  const one = (b, dl) => odTele(m, { s: 'l', x, y, a: b, len: 16, w: 1.4, delay: dl, col: 'violet', hit: { mult: 1.3, cc: 'red', phys: true }, fx: () => odFly(x, y, x + Math.cos(b) * 15, y + Math.sin(b) * 15, 0.18, 56) });
  for (let i = -2; i <= 2; i++) one(a + i * g, d); odAfter(d, () => { odSfx('thrust', 'spear_fall'); if (!(m.odGrog > 0)) for (let i = -3; i < 3; i++) one(a + (i + 0.5) * g, d2); }); odAfter(d + d2, () => odSfx('thrust', 'spear_fall')); odStat('pat_fan');
}
function od2Rain(m, O) {   // 그림자 창비: 내가 지나온 칸을 따라
  const n = 10, g = 0.2; O.lock = 1.1; m.wind = 0.7; m.face = odTo(m); od2Pose(m, 'cast', 0.9); odSfx('rune_dark', 'magic');
  for (let i = 0; i < n; i++) odAfter(i * g, () => { const q = i % 5 === 4 ? [PS.x, PS.y] : odPast(0.22); odTele(m, { s: 'c', x: q[0], y: q[1], r: 1.15, delay: odD(0.72), col: 'violet', noGauge: i % 3 > 0, hit: { mult: 0.95, cc: 'red', phys: true }, fx: t => { O.vs.push({ x0: t.x - 0.6, y0: t.y - 0.6, x1: t.x, y1: t.y, t: 0, d: 0.06, len: 40, down: true }); sfx('spear_fall'); } }); });
  odStat('pat_rain');
}
function od2Jaw(m, O) {   // 펜리르의 아가리: 삼킨 쪽 발판 6칸에 금
  odJaw(m, O); const t = G.tele[G.tele.length - 1], o = t && t.od; if (!o || o.s !== 'h') return; const f = o.fx;
  o.fx = q => { f(q); const L = []; for (let k = 0; k < O.tl.gone.length; k++) if (!O.tl.gone[k]) { const [x, y] = od2C(k), v = (x - o.x) * o.nx + (y - o.y) * o.ny; if (v > 0 && Math.hypot(x - PS.x, y - PS.y) < 14) L.push(k); } for (const k of odShuffle(L).slice(0, 6)) od2Crack(k); odSfx('tile_crack', 'rock'); };
}
// 흑마법 (500줄 아래)
function od2Murk(m, O) {   // 고인 어둠: 나를 둘러싼 다섯 자리
  const d = odD(0.95), a0 = Math.random() * 6.283; O.lock = 0.9; m.wind = 0.8; m.face = odTo(m); od2Pose(m, 'cast', 0.9); odSfx('rune_dark', 'magic');
  const L = [[PS.x, PS.y]]; for (let i = 0; i < 4; i++) { const a = a0 + i * 1.571; L.push([PS.x + Math.cos(a) * 4, PS.y + Math.sin(a) * 4]); }
  for (const q of L) odTele(m, { s: 'c', x: q[0], y: q[1], r: 1.9, delay: d, col: 'violet', hit: { mult: 1.35, cc: 'yellow', magic: true }, fx: () => { O.pil.push({ x: q[0], y: q[1], t: 0.7 }); G.shake = Math.max(G.shake, 3); } }); odStat('pat_murk');
}
function od2Cross(m, O) {   // 검은 십자: 발판 줄을 따라 가로세로 → 어긋난 두 줄씩
  const d = odD(0.95), d2 = odD(0.7), x = Math.floor(PS.x) + 0.5, y = Math.floor(PS.y) + 0.5, X = OD2.X0, N = OD2.N; O.lock = 1.1; m.wind = 0.9; m.face = odTo(m); od2Pose(m, 'cast', 0.9); odSfx('rune_dark', 'magic');
  const row = (yy, dl) => odTele(m, { s: 'l', x: X, y: yy, a: 0, len: N, w: 2, delay: dl, col: 'violet', hit: { mult: 1.3, cc: 'red', magic: true }, fx: () => sfx('zap') }), col = (xx, dl) => odTele(m, { s: 'l', x: xx, y: OD2.Y0, a: Math.PI / 2, len: N, w: 2, delay: dl, col: 'violet', hit: { mult: 1.3, cc: 'red', magic: true } });
  row(y, d); col(x, d); odAfter(d, () => { row(y - 3, d2); row(y + 3, d2); col(x - 3, d2); col(x + 3, d2); }); odStat('pat_cross');
}
const OD2_PAT = { thrusts: od2Thrusts, sweep: od2Sweep, plunge: od2Plunge, fan: od2Fan, rain: od2Rain, jaw: od2Jaw, murk: od2Murk, cross: od2Cross };
function od2Pick(O, d) {
  const s = od2Stage(); let p = odBag(O, 'p2' + s, s === 0 ? ['thrusts', 'sweep', 'plunge', 'fan', 'rain', 'thrusts', 'jaw', 'plunge'] : ['thrusts', 'murk', 'sweep', 'fan', 'cross', 'plunge', 'rain', 'murk', 'thrusts', 'cross', 'jaw']);
  if (p === 'jaw' && O.br) p = 'thrusts'; return p;
}

// ---------- 500줄 반정산 「검은 낙인」 ----------
function od2BrandStart(m, O) {
  const n = nmcForget('검은 낙인') ? 1 : OD2.BR_N; O.brOn = true; O.br = { n, next: 1.0, z: [] }; O.lock = 1.8; m.wind = 1; od2Pose(m, 'cast', 1.5); odSay('odin_4', '오딘: "발밑을 보아라. 거기가 끝이다."'); odSettleWarn(); odStat('set_brand');
}
function od2BrandPut(O) {
  const B = O.br, S = OD2.BR_SIZE, i = clamp(Math.floor(PS.x) - OD2.X0 - S / 2, 0, OD2.N - S), j = clamp(Math.floor(PS.y) - OD2.Y0 - S / 2, 0, OD2.N - S);
  B.n--; B.next = OD2.BR_GAP; B.z.push({ i, j, x: OD2.X0 + i, y: OD2.Y0 + j, t: OD2.BR_T, tick: 4 }); odSfx('brand_cast', 'darkness'); G.shake = Math.max(G.shake, 6); odStat('brand2');
}
function od2InZone(z, x, y) { return x >= z.x && y >= z.y && x < z.x + OD2.BR_SIZE && y < z.y + OD2.BR_SIZE; }
function od2WayOut(O) {   // 장판에서 걸어 나갈 길이 없으면 가장 짧은 한 줄이 되살아남
  const T = O.tl, zs = O.br.z.filter(z => od2InZone(z, PS.x, PS.y)); if (!zs.length) return; const safe = k => { const [x, y] = od2C(k); return !O.br.z.some(z => od2InZone(z, x, y)); };
  if (od2Reach().list.some(safe)) return; const N = OD2.N, s = od2Near(PS.x, PS.y); let best = null;
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const L = []; let i = s % N, j = Math.floor(s / N); for (;;) { i += di; j += dj; if (i < 0 || j < 0 || i >= N || j >= N) { L.length = 0; break; } const k = j * N + i; if (T.gone[k]) L.push(k); if (safe(k)) { L.ok = true; break; } } if (L.ok && (!best || L.length < best.length)) best = L; }
  if (best) { best.forEach(od2Rise); odStat('wayOut'); }
}
function od2BrandTick(m, O, dt) {
  const B = O.br; if (!B) return; if (B.n > 0) { B.next -= dt; if (B.next <= 0) od2BrandPut(O); }
  B.way = (B.way || 0) - dt; if (B.way <= 0) { B.way = 0.5; od2WayOut(O); }
  for (const z of B.z) {
    z.t -= dt; if (z.t <= z.tick && z.tick > 0) { z.tick--; odSfx('brand_tick', 'warn'); }
    if (z.t <= 0) {
      z.gone = true; odSfx('brand_boom', 'boom'); G.shake = Math.max(G.shake, 16); const c = OD2.BR_SIZE / 2; addPx('quake', z.x + c, z.y + c, { sc: 3 }); addFx({ k: 'ring', x: z.x + c, y: z.y + c, r: 6, col: '#a040ff', max: 0.7 });
      const inn = od2InZone(z, PS.x, PS.y); for (let j = 0; j < OD2.BR_SIZE; j++) for (let i = 0; i < OD2.BR_SIZE; i++) od2Fall((z.j + j) * OD2.N + z.i + i, true); od2Dirty(); if (inn) od2PitDie('brandDeath2');
    }
  }
  B.z = B.z.filter(z => !z.gone); if (B.n <= 0 && !B.z.length) { O.br = null; O.brDone = true; O.lock = Math.max(O.lock, OD2.BR_REST); m.wind = 0; O.ep++; m.odPose = null; G.tele = G.tele.filter(t => t.shape !== 'od'); odStat('brand_done'); }
}

// ---------- 250줄 정산 「금지된 일격」 ----------
function od2Circles(O) {   // 걸어서 닿는 멀쩡한 자리에만 — 첫 원은 내 곁, 나머지는 한달음 거리
  const T = O.tl, R = od2Reach(), N = OD2.N, sc = k => { let n = 0; const i = k % N, j = Math.floor(k / N); for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < N && y < N && R.seen[y * N + x]) n++; } return n; };
  const L = R.list.map(k => ({ k, c: od2C(k), s: sc(k) })), out = [];
  for (let c = 0; c < 3; c++) {
    let pick = null; for (const need of [24, 20, 15, 9, 3]) {
      const ok = L.filter(q => q.s >= need && (c === 0 ? Math.hypot(q.c[0] - PS.x, q.c[1] - PS.y) < 5 : out.every(p => Math.hypot(p[0] - q.c[0], p[1] - q.c[1]) > 6.2) && out.some(p => Math.hypot(p[0] - q.c[0], p[1] - q.c[1]) < 8)));
      if (ok.length) { pick = ok[Math.floor(Math.random() * ok.length)]; break; }
    }
    if (!pick) { const far = L.slice().sort((a, b) => b.s - a.s).find(q => out.every(p => Math.hypot(p[0] - q.c[0], p[1] - q.c[1]) > 4)) || L[0]; pick = far; }
    out.push(pick.c);
  }
  return out;
}
function od2ForbStart(m, O) {
  O.ep++; m.odMv = null; m.odLift = 0; O.rings = []; G.tele = G.tele.filter(t => t.shape !== 'od'); const kn = typeof hlTileN === 'function' ? hlTileN() : 0;
  if (kn && od2Regrow(kn)) setTimeout(() => { if (odS() === O && O.set) odSay('skuld', '스쿨드 (목소리): "…한쪽은 내가 잡고 있어."'); }, 1600);
  const circles = od2Circles(O), cx = (circles[0][0] + circles[1][0] + circles[2][0]) / 3, cy = (circles[0][1] + circles[1][1] + circles[2][1]) / 3; addPx('poof', m.x, m.y, { sc: 1.8 }); m.x = cx; m.y = cy; addPx('poof', cx, cy, { sc: 2 }); m.wind = 0; m.odPose = 'cast'; m.odPoseD = 0; m._odPose = null;
  for (const o of G.mobs) if (o.type === 'hb_oddenial') o.dead = true; const hp = Math.max(1, Math.round(odDps(m) * OD2.FB_SEC / 3));
  const props = circles.map((q, i) => { const a = Math.atan2(q[1] - cy, q[0] - cx); const p = spawnMob('hb_oddenial', q[0] + Math.cos(a) * 1.1, q[1] + Math.sin(a) * 1.1, null, false); p.maxHp = p.hp = hp; p.odIdx = i; return p; });
  O.set = { k: 'forb', t: OD2.FB_T, max: OD2.FB_T, circles, props, out: 0, strike: OD2.FB_STRIKE, warm: 0, msg: 5 }; odSfx('forbidden', 'darkness'); G.shake = Math.max(G.shake, 10); odSettleWarn(); odStat('set_forb');
}
function od2InCircle(x, y) { return odS().set.circles.some(q => Math.hypot(x - q[0], y - q[1]) < OD2.FB_R); }
function od2ForbTick(m, O, dt) {
  const S = O.set; S.t -= dt; S.warm = Math.min(OD2.WARM, S.warm + dt); if (S.msg > 0) S.msg -= dt;
  if (S.warm >= OD2.WARM && !PS.dead) { if (!od2InCircle(PS.x, PS.y)) { S.out += dt; if (S.out >= OD2.FB_OUT) { S.out = 0; sfx('wolf'); G.shake = 12; addPx('quake', PS.x, PS.y, { sc: 1.6 }); odHurt(m, { pct: OD2.FB_BITE, col: '#ff3a3a' }, false); odStat('bite'); } } else S.out = 0; }
  S.strike -= dt; if (S.strike <= 0) { S.strike = OD2.FB_STRIKE; const q = S.circles.find(c => Math.hypot(PS.x - c[0], PS.y - c[1]) < OD2.FB_R) || S.circles[0]; odSfx('rune_dark', 'magic'); odTele(m, { s: 'c', x: q[0], y: q[1], r: OD2.FB_R + 0.1, delay: 1.6, col: 'violet', noGauge: true, hit: { mult: 1.8, cc: 'red', magic: true }, fx: () => O.pil.push({ x: q[0], y: q[1], t: 0.7 }) }); }
  const left = S.props.filter(p => !p.dead).length; if (!left || S.t <= 0) od2ForbEnd(m, O, left);
}
function od2ForbEnd(m, O, left) {
  O.ep++; const S = O.set; O.set = null; O.forbDone = true; m.odPose = null; O.lock = 0.8; O.patCd = 1.5; G.tele = G.tele.filter(t => t.shape !== 'od'); for (const p of S.props) if (!p.dead) { p.dead = true; addPx('poof', p.x, p.y, { sc: 1.4 }); }
  if (!left) { odGroggy(m, OD2.GROG_FB); od2Regrow(OD2.REGROW_OK); odSay('odin_4', '오딘: "…어둠이, 흩어진다…"'); odStat('forb_ok'); return; }
  odSfx('brand_boom', 'boom'); G.shake = 18; addFx({ k: 'ring', x: m.x, y: m.y, r: 22, col: '#a040ff', max: 1.0 });
  if (left === 1) { odHurt(m, { pct: OD2.FB_ONE, col: '#c86bff' }, false); odStat('forb_one'); } else { odKillPlayer(); odStat('forb_fail'); }
}

// ---------- 끝: 삼킨 어둠이 거꾸로 끌어당기고, 스쿨드의 실이 묶음 ----------
function od2Finish(m, O) {
  O.ep++; O.fin = { t: 0 }; O.bound = true; O.set = null; O.br = null; O.vs = []; O.rings = []; m.hp = 1; m.wind = 0; m.odGrog = 0; m.odMv = null; m.odLift = 0; m.odPose = 'cast'; m.odPoseD = 0; m.poison = m.burn = null; G.tele = G.tele.filter(t => t.shape !== 'od');
  od2Regrow(9999);   sfx('judgment_bell'); sfx('thread_unravel'); addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#e8f0ff', max: 1 }); odSay('odin_4', '오딘: "스쿨드… 너까지…"'); odStat('bound');
}
function od2FinTick(m, O, dt) {
  const F = O.fin; F.t += dt; m.face = odTo(m); if (F.t > 1.9 && !F.s) { F.s = true; odSay('odin_4', '오딘: "되감을 실은 내 손으로 놓았다. …그러니 오늘은, 다시 오지 않는다."'); odSfx('awaken', 'darkness'); }
  if (F.t >= OD2.FIN_T && !F.done) { F.done = true; m.hp = 0; killMob(m); }
}

// ---------- 본체 ----------
function od2FloorLine(b, O) { return !O.brOn ? OD2.AT_BRAND : !O.forbDone ? OD2.AT_FORB : 0; }
const OD2_HB = {
  init(m) {
    odInit(m); const O = odS(); odCommonInit(O); O.form = 'dark'; O.stuck = []; O.pil = []; O.R = OD2.N / 2; O.tl = od2NewTiles(); O.tl.reach = { list: [], seen: new Uint8Array(0) }; O.mkT = 8; O.eyeT = 0; O.lanceT = 0; O.br = null; O.fin = null; O.brOn = O.brDone = O.forbDone = false; m.odArt = 'odin3'; od2Dirty(); O.tl.reach = od2Reach();
    odPreload(['odin3_']); asProp('od_tiles'); asProp('od_brand'); od2AuraInit();
  },
  tick(m, dt) {
    const O = odS(); if (!O || !O.tl) { OD2_HB.init(m); return true; }
    if (O.fin) { od2FinTick(m, O, dt); return true; }
    if (odSharedTick(m, O, dt)) return true; if (O.eyeT > 0) O.eyeT -= dt;
    if (!O.said) { O.said = true; odSay('odin_4', '오딘: "실은 끊겼다. 되감지도 않겠다. …세계가 있기 전의 어둠이면 족하다."'); odSfx('awaken', 'giant_wake'); od2Pose(m, 'cast', 1.6); O.lock = 1.8; O.patCd = 1; G.shake = Math.max(G.shake, 8); }
    if (m.hp <= 1.5 && O.forbDone) { od2Finish(m, O); return true; }
    od2BrandTick(m, O, dt); if (PS.dead) return true;
    if (m.odGrog > 0) { m.odGrog -= dt; return true; }
    if (O.set) { od2ForbTick(m, O, dt); return true; }
    if (!O.br) odGaugeTick(m, O, dt); const L = odLines(m);
    if (O.lock > 0 || m.odMv) return true;
    if (!O.brOn && L <= OD2.AT_BRAND + 0.01) { od2BrandStart(m, O); return true; }
    if (O.brDone && !O.forbDone && L <= OD2.AT_FORB + 0.01) { od2ForbStart(m, O); return true; }
    O.patCd -= dt; const d = Math.hypot(PS.x - m.x, PS.y - m.y);
    if (O.enh > 0) { O.enh = 0; od2Fan(m, O); odAfter(0.35, () => od2Plunge(m, O, true)); O.lock = 2.4; O.patCd = 0.5; odStat('enh_p2'); return true; }
    if (O.patCd <= 0) { const cd = OD2.CD[od2Stage()]; O.patCd = rand(cd[0], cd[1]) * (O.br ? 1.35 : 1) / (O.eyeT > 0 ? OD2.EYE_SPD : 1); OD2_PAT[od2Pick(O, d)](m, O); O.stat.pats = (O.stat.pats || 0) + 1; return true; }
    if (m.wind > 0) return true; m.face = odTo(m);
    if (d > OD.MELEE_R - 0.4) { const q = od2In(m.x + Math.cos(m.face) * m.spd * dt, m.y + Math.sin(m.face) * m.spd * dt, 0.5); m.x = q[0]; m.y = q[1]; }
    return true;
  },
  dmgIn(m, dmg) { const O = odS(); if (!O) return dmg; if (O.fin || O.fall || O.set) return 0; return dmg * odMajMul(O) * (m.odGrog > 0 ? OD.GROG_MUL : 1) * (O.lanceT > 0 ? OD2.LANCE_MUL : 1); },
  hit(m, dmg) { const O = odS(); if (O) O.dmgSum += dmg; },
  kill(m) {
    const O = odS(); for (const o of G.mobs) if (!o.dead && o !== m && (o.type === 'fenrir' || o.type === 'hb_oddenial')) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.2 }); }
    if (O) { O.set = null; O.br = null; O.rings = []; O.fin = O.fin || { t: 9, done: true }; O.stat.ending = 1; } G.tele = G.tele.filter(t => t.shape !== 'od');
    if (G.hb.odEnd) return; G.hb.odEnd = true; odSay('odin_4', '오딘: "내일이… 온다는 건가."'); asEnding();
  },
  draw(m) { return odDrawBoss(m); },
  top(m) { odTopBoss(m); },
};
HB.odin2 = OD2_HB;
{ const h = HB.hb_oddenial; h.dmgIn = (p, dmg) => {   // v1.00: 그 실의 원 안에서 때려야 온전히 들어가고, 한 가닥은 아무리 빨라도 3.5초
  const O = odS(), S = O && O.set; if (!S || S.k !== 'forb') return dmg; const c = S.circles[p.odIdx], far = Math.hypot(PS.x - c[0], PS.y - c[1]) > OD2.FB_R + 0.2 ? OD2.FB_FAR : 1, rate = p.maxHp / OD2.FB_MIN * far;
  if (O.lanceT > 0) dmg *= OD2.LANCE_MUL; dmg *= far;
  p.bk = Math.min(rate, (p.bk == null ? rate * 0.3 : p.bk) + (G.time - (p.bkT || G.time)) * rate); p.bkT = G.time; const v = Math.min(dmg, p.bk); p.bk -= v; return Math.max(1, v);
}; }
HB_GLOBAL.tick.push(dt => { const O = odS(); if (!O || !O.tl || !P || G.map.id !== 'as_root') return; if (O.lanceT > 0) O.lanceT -= dt; od2TileTick(O, dt); });

// ---------- 자동전투: 곧 무너질 칸 · 낙인 · 원 밖을 피함 (inf_auto.js iaHazard 가 부름) ----------
function od2Hazard(x, y) {
  const O = odS(); if (!O || !O.tl || O.fin) return null; const k = od2K(x, y); if (k < 0) return null;
  if (O.set) return O.set.k === 'forb' && O.set.warm > 0.5 && !od2InCircle(x, y) ? 'forb' : null;
  if (O.tl.t[k] > OD2.RED - 3) return 'tile'; if (O.br && O.br.z.some(z => z.t < 11 && od2InZone(z, x, y))) return 'brand'; return null;
}

// ---------- 그리기: 발판 (odFloor 가 맨 먼저 부름 · worldTransform 상태로 돌려줌) ----------
const OD2_CELL = { w: 144, h: 96, cx: 72, top: 6 };
function od2DrawField(O) {
  const T = O.tl, im = asProp('od_tiles'), N = OD2.N, C = OD2_CELL, mk = {}; for (const q of T.marks) mk[q.k] = q; screenTransform();
  for (let s = 0; s <= 2 * N - 2; s++) for (let i = Math.max(0, s - N + 1); i <= Math.min(N - 1, s); i++) {
    const j = s - i, k = j * N + i, an = T.an.get(k); if (T.gone[k] && !an) continue; let [x, y] = W2S(OD2.X0 + i, OD2.Y0 + j); if (x < -72 || x > CW + 72 || y < -170 || y > CH + 60) continue;
    let al = 1; if (an) { const f = Math.min(1, an.t / 0.55); if (an.up) { al = f; y += (1 - f) * 26; } else { al = 1 - f; y += f * f * 150; } }
    const t = T.t[k], q = mk[k]; let c = q ? OD2_MARK[q.m] : t < 0 ? ((i * 7 + j * 13 + ((i * j) % 5)) % 4 === 0 ? 1 : 0) : t < OD2.GOLD ? 2 : t < OD2.RED ? 3 : 4; if (T.gone[k]) c = 4;
    if (t >= OD2.RED) { x += Math.sin(G.time * 55 + k) * 1.4; y += Math.cos(G.time * 47 + k * 3) * 0.8; }
    if (al < 1) ctx.globalAlpha = al; if (im) ctx.drawImage(im, c * C.w, 0, C.w, C.h, x - C.cx / 2, y - C.top / 2, C.w / 2, C.h / 2); else { ctx.fillStyle = ['#55657a', '#50607a', '#44546a', '#8a7440', '#a03a20'][Math.min(4, c)] || '#6a5aa0'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 32, y + 16); ctx.lineTo(x, y + 32); ctx.lineTo(x - 32, y + 16); ctx.fill(); }
    if (q || t >= OD2.RED) {   // 문양 · 곧 무너질 칸은 빛으로 또렷하게
      const col = q ? (OD2_BAD[q.m] ? '170,90,255' : q.m === 'silver' ? '225,235,255' : q.m === 'lance' ? '255,214,90' : '90,200,255') : '255,60,20', p = 0.5 + 0.5 * Math.sin(G.time * (q ? (q.t < 3 ? 14 : 5) : 16)); ctx.strokeStyle = `rgba(${col},${0.45 + 0.5 * p})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + 30, y + 16); ctx.lineTo(x, y + 30); ctx.lineTo(x - 30, y + 16); ctx.closePath(); ctx.stroke();
      if (!q) { ctx.fillStyle = `rgba(255,50,10,${0.12 + 0.2 * p})`; ctx.fill(); }
    }
    if (al < 1) ctx.globalAlpha = 1;
  }
  worldTransform(); const S = O.set, img = asProp('od_brand');
  if (O.br) for (const z of O.br.z) {
    const f = 1 - z.t / OD2.BR_T, n = OD2.BR_SIZE, p = 0.5 + 0.5 * Math.sin(G.time * (4 + f * 14)); ctx.save(); ctx.fillStyle = `rgba(30,4,50,${0.4 + 0.25 * f})`; ctx.fillRect(z.x, z.y, n, n); ctx.fillStyle = `rgba(150,40,235,${0.12 + 0.35 * f * p})`; ctx.fillRect(z.x, z.y, n, n);
    ctx.globalAlpha = Math.min(1, (OD2.BR_T - z.t) * 2) * (0.75 + 0.25 * p); if (img) ctx.drawImage(img, z.x, z.y, n, n); ctx.globalAlpha = 1; ctx.strokeStyle = `rgba(215,150,255,${0.6 + 0.4 * p})`; ctx.lineWidth = 0.14; ctx.strokeRect(z.x, z.y, n, n); ctx.restore();
  }
  if (S && S.k === 'forb') {
    const f = S.warm / OD2.WARM, R = OD2.FB_R; ctx.save(); ctx.beginPath(); ctx.rect(OD2.X0 - 60, OD2.Y0 - 60, OD2.N + 120, OD2.N + 120); for (const q of S.circles) { ctx.moveTo(q[0] + R, q[1]); ctx.arc(q[0], q[1], R, 0, 7, true); } ctx.fillStyle = `rgba(8,2,14,${0.7 * f})`; ctx.fill('evenodd');
    S.circles.forEach((q, i) => { const on = !S.props[i].dead; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 0.24; ctx.beginPath(); ctx.arc(q[0], q[1], R, 0, 7); ctx.stroke(); ctx.strokeStyle = on ? 'rgba(205,150,255,1)' : 'rgba(150,150,180,.8)'; ctx.lineWidth = 0.12; ctx.stroke(); ctx.strokeStyle = 'rgba(180,120,255,.5)'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.arc(q[0], q[1], R * 0.82, 0, 7); ctx.stroke();
      ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(G.time * 0.4); for (let n = 0; n < 8; n++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(R * 0.84, 0); ctx.lineTo(R * 0.97, 0.12); ctx.lineTo(R * 0.97, -0.12); ctx.closePath(); ctx.stroke(); } ctx.restore(); });
    ctx.restore();
  }
}
function od2AuraInit() { const O = odS(); O.aura = []; for (let i = 0; i < 16; i++) O.aura.push([Math.random(), Math.random() * 6.283, 0.5 + Math.random() * 0.6]); }
function od2Top() {
  const O = odS(); if (!O || O.ph !== 2 || !O.tl) return; const b = odBoss();
  // 오딘 둘레에 피어오르는 어둠 · 외눈에서 흐르는 검은 실
  if (b && O.aura) { const [x, y] = W2S(b.x, b.y), H = b._sprH || 150; ctx.save(); for (const q of O.aura) { const k = (G.time * 0.45 * q[2] + q[0]) % 1, a = q[1] + G.time * 0.3; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.4; ctx.fillStyle = '#5a2aa0'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 34 * (1 - k * 0.4), y - 8 - k * H * 0.85 - (b.odLift || 0), 3 + 5 * (1 - k), 0, 7); ctx.fill(); } ctx.restore(); }
  const num = (txt, x, y, size, col) => { ctx.font = `900 ${size}px Pretendard, sans-serif`; ctx.textAlign = 'center'; strokeText(txt, x, y, col, 5); };
  if (O.br) { const Z = O.br.z, c = OD2.BR_SIZE / 2; for (const z of Z) { const [x, y] = W2S(z.x + c, z.y + c); num(String(Math.ceil(z.t)), x, y + 16, z.t < 4 ? 58 : 46, z.t < 4 ? '#ff8aa0' : '#e6c8ff'); } if (Z.length) num(Z.map(z => Math.ceil(z.t)).join(' · '), CW / 2, bbY(146), 30, Z[0].t < 4 ? '#ff8aa0' : '#e6c8ff'); }
  const S = O.set; if (S && S.k === 'forb') {
    if (b) { const [bx, by] = W2S(b.x, b.y); for (const p of S.props) { if (p.dead) continue; const [ax, ay] = W2S(p.x, p.y); ctx.save(); ctx.strokeStyle = '#8a3ad0'; ctx.shadowColor = '#c86bff'; ctx.shadowBlur = 12; ctx.lineWidth = 4; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(ax, ay - 40); ctx.quadraticCurveTo((ax + bx) / 2 + Math.sin(G.time * 3 + p.odIdx) * 14, Math.min(ay, by) - 110, bx, by - 70); ctx.stroke(); ctx.restore(); }
      const f = 1 - S.t / S.max, h = (b._sprH || 150) + 26, r = 12 + f * 34; const g = ctx.createRadialGradient(bx, by - h, 0, bx, by - h, r); g.addColorStop(0, '#0a0212'); g.addColorStop(0.6, 'rgba(90,20,160,.95)'); g.addColorStop(1, 'rgba(190,90,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by - h, r, 0, 7); ctx.fill(); }
    num(String(Math.ceil(S.t)), CW / 2, bbY(146), 30, S.t < 8 ? '#ff8aa0' : '#e6c8ff');
    if (S.msg > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, S.msg, (5 - S.msg) * 3); num('오딘이 금지된 흑마법으로 일격을 준비하고 있습니다', CW / 2, CH * 0.3, Math.min(30, CW / 34), '#e6c8ff'); ctx.restore(); }
  }
  if (O.fin && b) { const f = Math.min(1, O.fin.t / 1.5), [x, y] = W2S(b.x, b.y); ctx.save(); ctx.strokeStyle = 'rgba(232,240,255,.9)'; ctx.shadowColor = '#cfe0ff'; ctx.shadowBlur = 10; ctx.lineWidth = 1.8; for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, X = x + Math.cos(a) * 520, Y = y - 420 + Math.sin(a) * 120; ctx.beginPath(); ctx.moveTo(X, Y); ctx.quadraticCurveTo(x + Math.cos(a) * 160, y - 260, X + (x - X) * f, Y + (y - 60 - (i % 4) * 22 - Y) * f); ctx.stroke(); } ctx.restore(); }
}
HB_GLOBAL.top.push(od2Top);
