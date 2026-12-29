// ===== 영웅 연대기 — 오딘전 리메이크 ① 공통 규칙 + 1페이즈 「베틀의 왕. 주신, 오딘」 (v0.98) =====
// 기획: docs/오딘_리메이크_기획안.md. 도우미 · 장판 · 그림 바탕은 hb_odin.js. 원칙(v0.58): 글자로 패턴을 설명하지 않음.
// 공통: 체력 1000줄 · 제한 시간 없음 · 초당 5줄까지만 온전히 깎임(무방비 10줄, 넘는 몫 1%) · 버프 [주신의 위엄] 10스택(스택당 받는 피해 −5%, 100줄마다 −1).
// 1페이즈: ① 까마귀 폼 → ② 탑승 폼 → (500줄) 반정산 「궁니르에 모이는 기운」 → ③ 궁니르 폼 → ④ 격노 폼 · 정산 「궁니르 심판」 → 떨어지는 왕
const OD1 = {
  LINES: 1000, CAP: 5, CAP_GROG: 10, LEAK: 0.01, HURT_MIN: 0.06, HURT_GAP: 0.25, MAJ: 10, MAJ_CUT: 0.05,
  AT_RIDE: 750, AT_HALF: 500, AT_RAGE: 250, AT_GJ: 200, GJ_WAIT: 20, GJ_FLOOR: 150,
  // 까마귀
  RV_LINES: 100, RV_CD: [4.4, 5.8], RV_ALONE: 0.7, RV_ORBIT: 4.4, BLEED_T: 5, BLEED_PCT: 0.01, BLEED_MAX: 3, BLIND_T: 4, BLIND_R: 6,
  // 탑승
  RIDE_A: 8, RIDE_B: 6, RIDE_C: 10, HORSE_EDGE: 15, HORSE_MULT: 1.9,
  // 반정산
  HALF_T: 30, HALF_LINES: 100, HALF_FORGET: 50, PIL_EVERY: 3, AIR_R: 6, AIR_T: 2, AIR_PCT: 0.45, GROG_HALF: 5,
  // 궁니르 폼
  STUCK_T: 2, THROW_PCT: 0.2, RING_R: 3.2,
  // 격노 · 정산
  RAGE_SPD: 1.35, RAGE_PHYS: 0.7, BENT_T: 3, BENT_MAX: 3, GJ_T: 30, GJ_HITS: 3, GROG_GJ: 10,
  CD: { raven: [3.0, 4.0], spear: [2.2, 3.0], rage: [2.0, 2.8] }, WARN_MIN: 0.55,
  G_AT: [25, 75],
};
const OD_FACE1 = 'odin_1', OD_FACE2 = 'odin_2';

// ---------- 몬스터 ----------
asDefine({
  odin1: { name: '베틀의 왕. 주신, 오딘', kind: 'boss', power: 320, hpX: 1.31 * 2.5, atkX: 1.15, size: 2.3, shape: 'human', color: '#d8c79a', glow: '#ffe27a', spd: 2.4, weapon: 'sword', bars: OD1.LINES,
    ai: 'pattern', pats: ['slam'], spPats: ['ring'], cd: OD.CD1, face: 'odin_1', enrageFace: 'odin_2', enrageAt: 0.25, noRewind: true, loot: [] },
  // 오딘과 체력을 함께 쓰는 것들 — 진짜로 맞음 (쓰러짐은 여기서 처리: 보상 없음)
  huginn: { name: '후긴', kind: 'boss', power: 320, size: 1.15, shape: 'bat', color: '#1c1c26', glow: '#ff6a5a', spd: 0, noXp: true, loot: [], odPart: 'raven', bars: OD1.RV_LINES },
  muninn: { name: '무닌', kind: 'boss', power: 320, size: 1.15, shape: 'bat', color: '#1c1c26', glow: '#8f9cff', spd: 0, noXp: true, loot: [], odPart: 'raven', bars: OD1.RV_LINES },
  od_horse: { name: '슬레이프니르', kind: 'boss', power: 320, size: 1.7, shape: 'dog', color: '#e8e2d2', glow: '#fff3c0', art: 'sleipnir', spd: 0, noXp: true, loot: [], odPart: 'horse', bars: OD1.LINES },
});

// ---------- 소리 (사운드 요청서 OD1 · 목록은 ui.js 의 SFX_FILES) ----------
function odSfx(k, fb) { if (SFXBUF['sfx_od_' + k]) sfx('od_' + k); else if (fb) sfx(fb); }

// ---------- 공통 규칙: 위엄 · 초당 제한 · 바닥 ----------
function odLine(b) { return b.maxHp / OD1.LINES; }
function odLines(b) { return b.hp / odLine(b); }
function odNew(O) { return !!(O && O.v2); }   // 새 규칙을 쓰는 페이즈
function odCommonInit(O) { O.v2 = true; O.maj = OD1.MAJ; O.bk = 0; O.bkT = G.time; O.ep = 0; O.gk = 0; O.enh = 0; O.bleed = null; O.blindT = 0; O.bent = null; O.hpP = P.hp; O.mpP = P.mp; O.vs = []; O.hitT = -1; O.hitA = O.hitB = 0; O.majFx = 0; }
function odMajMul(O) { return 1 - OD1.MAJ_CUT * O.maj; }
function odMajTick(b, O, dt) {
  if (O.majFx > 0) O.majFx -= dt;
  const n = Math.max(1, Math.min(OD1.MAJ, Math.ceil(odLines(b) / (OD1.LINES / OD1.MAJ) - 1e-6)));
  if (n < O.maj) { O.maj = n; O.majFx = 0.8; odSfx('majesty', 'ice_shatter'); addFx({ k: 'ring', x: b.x, y: b.y, r: 2.6, col: O.ph === 2 ? '#a070ff' : '#ffe27a', max: 0.6 }); addPx('poof', b.x, b.y, { sc: 1.6, h: 60 }); O.shards2 = { t: 0.8, x: b.x, y: b.y }; odStat('majesty'); }
}
function odPartOf(m) { return m.d.odPart; }
function odIsOdin(m) { return m.type === 'odin1' || m.type === 'odin2' || !!m.d.odPart; }
// 여기까지는 내려가지 않음 (줄 수)
function odFloorLine(b, O) {
  if (O.ph === 2) return od2FloorLine(b, O);
  if (O.form === 'raven') return OD1.AT_RIDE; if (O.form === 'ride') return OD1.AT_HALF;
  return O.gjDone ? 0 : OD1.GJ_FLOOR;
}
// boss_gate.js 의 bgCut 이 오딘 · 까마귀 · 말에게 부름 → 이번 피해에서 실제로 깎일 몫
function odCut(m, dmg) {
  const O = odS(), b = odBoss(); if (!O || !b || !odNew(O) || O.fall || !(dmg > 0)) return dmg;
  const raw = dmg, L = odLine(b);
  if (O.horse) {   // 한 번의 범위 공격이 오딘과 말을 함께 맞히면 큰 쪽만
    if (O.hitT !== G.time) { O.hitT = G.time; O.hitA = O.hitB = 0; }
    const was = Math.max(O.hitA, O.hitB); if (m === b) O.hitA += dmg; else O.hitB += dmg; dmg = Math.max(O.hitA, O.hitB) - was;
  }
  const rate = L * (b.odGrog > 0 ? OD1.CAP_GROG : OD1.CAP);
  O.bk = Math.min(rate, O.bk + (G.time - O.bkT) * rate); O.bkT = G.time;
  const full = Math.min(dmg, O.bk); O.bk -= full; let v = full + (dmg - full) * OD1.LEAK;
  if (odPartOf(m) === 'raven') { if (v >= m.hp - 1) { m.odOut = true; v = Math.max(0, m.hp - 1); } }
  else if (!(O.set && O.set.bar != null)) v = Math.min(v, Math.max(0, b.hp - Math.max(1, odFloorLine(b, O) * L)));
  if (v < full) O.bk += full - v;   // v1.11 깎이지 않은 몫은 돌려줌 (750줄에 멈춘 오딘이 광역 공격의 한도를 다 써서 까마귀가 거의 안 깎이던 문제)
  O.dmgSum += Math.max(0, raw - v); return v;
}

// ---------- 나에게 걸리는 것: 출혈 · 시야 좁힘 · 꺾인 기운 ----------
function odDebuff(k) {
  const O = odS(); if (!O || PS.dead || PS.dashT > 0) return;   // 회피 중에는 걸리지 않음
  if (k === 'bleed') { const n = Math.min(OD1.BLEED_MAX, (O.bleed ? O.bleed.n : 0) + 1); O.bleed = { n, t: OD1.BLEED_T, acc: O.bleed ? O.bleed.acc : 0 }; addText(PS.x, PS.y - 0.7, '출혈' + (n > 1 ? ' ×' + n : ''), '#ff5a5a'); odStat('bleed'); }
  if (k === 'blind') { O.blindT = OD1.BLIND_T; odStat('blind'); }
  if (k === 'bent') { const n = Math.min(OD1.BENT_MAX, (O.bent ? O.bent.n : 0) + 1); O.bent = { n, t: OD1.BENT_T }; addText(PS.x, PS.y - 0.7, '꺾인 기운' + (n > 1 ? ' ×' + n : ''), '#c8a8ff'); odStat('bent'); }
}
function odDebuffTick(O, dt) {
  if (PS.dead) { O.bleed = null; O.blindT = 0; O.bent = null; O.hpP = P.hp; O.mpP = P.mp; return; }
  if (O.bent) {   // 물약 · 회복 스킬 · 흡혈 · 자연 회복 — 늘어난 몫을 줄임
    const k = Math.pow(0.5, O.bent.n);
    if (P.hp > O.hpP) P.hp = O.hpP + (P.hp - O.hpP) * k; if (P.mp > O.mpP) P.mp = O.mpP + (P.mp - O.mpP) * k;
    O.bent.t -= dt; if (O.bent.t <= 0) O.bent = null;
  }
  if (O.bleed) { const B = O.bleed; B.t -= dt; B.acc += dt; if (B.acc >= 1) { B.acc -= 1; trueHurt(P.d.maxHp * OD1.BLEED_PCT * B.n, '#d0303a'); } if (B.t <= 0) O.bleed = null; }
  if (O.blindT > 0) O.blindT -= dt;
  O.hpP = P.hp; O.mpP = P.mp;
}
const OD_BUFF = {
  od_bleed: { icon: '🩸', name: '출혈', desc: '초마다 체력을 잃는다' }, od_blind: { icon: '🪶', name: '무닌의 깃', desc: '눈앞이 어둡다' }, od_bent: { icon: '💔', name: '꺾인 기운', desc: 'HP · MP 회복량이 줄어든다' },
  od_silver: { icon: '🛡️', name: '은빛 실', desc: '다음 피해를 한 번 막는다' }, od_lance: { icon: '🔱', name: '금빛 창', desc: '주는 피해 +20%' },
};
{ const orig = buffList; buffList = function () {
  const L = orig(), O = odS(); if (!odNew(O)) return L; const add = (id, t, max, n) => L.unshift(Object.assign({ id, t, max, n, pri: 3 }, OD_BUFF[id]));
  if (O.shield) add('od_silver', null, null); if (O.lanceT > 0) add('od_lance', O.lanceT, 8);
  if (O.blindT > 0) add('od_blind', O.blindT, OD1.BLIND_T); if (O.bleed) add('od_bleed', O.bleed.t, OD1.BLEED_T, O.bleed.n); if (O.bent) add('od_bent', O.bent.t, OD1.BENT_T, O.bent.n);
  return L;
}; }
{ const orig = renderBuffs; renderBuffs = function () { orig(); const O = odS(); if (!odNew(O)) return; for (const [id, q] of [['od_bleed', O.bleed], ['od_bent', O.bent]]) if (q) { const el = document.querySelector(`#buffs [data-b="${id}"]`); if (el && el.dataset.n !== String(q.n)) el.dataset.n = q.n; } }; }

// ---------- 움직임 · 예약 ----------
function odMove(o, x, y, d, opt) { o.odMv = Object.assign({ x0: o.x, y0: o.y, x, y, t: 0, d: Math.max(0.01, d) }, opt || {}); if (Math.hypot(x - o.x, y - o.y) > 0.05) o.face = Math.atan2(y - o.y, x - o.x); }
function odMvTick(o, dt) {
  const V = o.odMv; if (!V) return false; V.t += dt; if (V.wait && V.t < V.wait) return true;
  const k = Math.min(1, (V.t - (V.wait || 0)) / V.d); o.x = V.x0 + (V.x - V.x0) * k; o.y = V.y0 + (V.y - V.y0) * k; o.odLift = V.jump ? Math.sin(k * Math.PI) * V.jump : 0;
  if (k >= 1) { o.odMv = null; o.odLift = 0; if (V.done) V.done(); } return true;
}
function odAfter(t, fn) { const O = odS(), ep = O.ep; G.delayed.push({ t, fn: () => { if (odS() === O && O.ep === ep && !O.fall && !PS.dead) fn(); } }); }
function odTo(m) { return Math.atan2(PS.y - m.y, PS.x - m.x); }
function odIn(x, y, pad) { const O = odS(), R = odStageR() - (pad == null ? 1.5 : pad), dx = x - O.cx, dy = y - O.cy, d = Math.hypot(dx, dy) || 1; let k = Math.min(1, R / d); for (let i = 0; i < 24; i++) { const q = [O.cx + dx * k, O.cy + dy * k]; if (odFree(q[0], q[1])) return q; k *= 0.93; } return [O.cx, O.cy]; }
function odEdge(x, y, a, R) { const O = odS(), dx = x - O.cx, dy = y - O.cy, b = dx * Math.cos(a) + dy * Math.sin(a), c = dx * dx + dy * dy - R * R; return -b + Math.sqrt(Math.max(0, b * b - c)); }   // (x, y) 에서 a 쪽으로 무대 끝까지의 거리
function odSpd() { const O = odS(); return O && (O.form === 'rage') && !(O.set) ? OD1.RAGE_SPD : 1; }
function odD(t) { return Math.max(OD1.WARN_MIN, t / odSpd()); }   // 경고 시간 (격노: 짧게, 그래도 0.55초)
function odFly(x0, y0, x1, y1, d, len) { const O = odS(); if (O) O.vs.push({ x0, y0, x1, y1, t: 0, d, len: len || 56 }); }

// ---------- 물리 공격 (모두 phys — 격노 폼에서 맞으면 「꺾인 기운」) ----------
function odThrust(m, O) {
  const a = odTo(m), d = odD(0.65); O.lock = d + 0.35; m.face = a; m.wind = d; m.curPat = 'slam';
  odTele(m, { s: 'l', x: m.x, y: m.y, a, len: 5.6, w: 1.6, delay: d, col: 'red', hit: { mult: 1.35, cc: 'red', phys: true }, fx: () => { odSfx('thrust', 'swing'); odFly(m.x, m.y, m.x + Math.cos(a) * 5, m.y + Math.sin(a) * 5, 0.1, 40); } });
  odStat('pat_thrust');
}
function odCombo(m, O) {   // 3연속 베기: 한 걸음씩 따라붙으며
  const gap = odD(0.62); O.lock = gap * 3 + 0.4; m.odPose = 'combo'; m.odPoseD = gap * 3 + 0.2; m._odPose = null;
  for (let i = 0; i < 3; i++) odAfter(i * gap, () => {
    if (m.odGrog > 0) return; const a = odTo(m), q = odIn(m.x + Math.cos(a) * Math.min(1.6, Math.max(0, Math.hypot(PS.x - m.x, PS.y - m.y) - 2)), m.y + Math.sin(a) * Math.min(1.6, Math.max(0, Math.hypot(PS.x - m.x, PS.y - m.y) - 2)));
    odMove(m, q[0], q[1], 0.18); m.face = a;
    odTele(m, { s: 'k', x: q[0], y: q[1], a, arc: (i === 2 ? 200 : 130) * Math.PI / 180, len: i === 2 ? 4.8 : 4.2, delay: gap, col: 'red', hit: { mult: i === 2 ? 1.5 : 1.1, cc: i === 2 ? 'yellow' : 'red', phys: true }, fx: () => { sfx('swing'); odSfx('thrust', 'swing'); } });
  });
  odAfter(O.lock - 0.05, () => { m.odPose = null; m.odPoseD = 0; }); odStat('pat_combo');
}
function odLeap(m, O, n) {   // 도약 내려찍기
  const d = odD(1.0), gap = d + 0.35; n = n || 1; O.lock = gap * n + 0.2;
  for (let i = 0; i < n; i++) odAfter(i * gap, () => {
    if (m.odGrog > 0) return; const q = odIn(PS.x, PS.y, 1); m.wind = d; m.curPat = 'slam'; sfx('whoosh');
    odMove(m, q[0], q[1], d, { jump: 130 });
    odTele(m, { s: 'c', x: q[0], y: q[1], r: 3, delay: d, col: 'red', hit: { mult: 1.7, cc: 'yellow', phys: true }, fx: () => { sfx('anchor_slam'); G.shake = Math.max(G.shake, 8); addPx('quake', q[0], q[1], { sc: 1.8 }); } });
  });
  odStat(n > 1 ? 'enh_leap' : 'pat_leap');
}
function odDashThrust(m, O) {   // 돌진 찌르기
  const a = odTo(m), d = odD(0.75), len = Math.min(11, odEdge(m.x, m.y, a, OD.R1 - 1)), q = odIn(m.x + Math.cos(a) * (len - 1), m.y + Math.sin(a) * (len - 1)); O.lock = d + 0.55; m.face = a; m.wind = d; m.curPat = 'slam';
  odTele(m, { s: 'l', x: m.x, y: m.y, a, len: len + 0.5, w: 2, delay: d, col: 'red', hit: { mult: 1.5, cc: 'red', phys: true }, fx: () => { odSfx('thrust', 'swing'); sfx('whoosh'); odMove(m, q[0], q[1], 0.16); } });
  odStat('pat_dash');
}
// ---------- 마법 ----------
function odLances(m, O, fan) {   // 룬 창 세 줄 (관통)
  const a = odTo(m), d = 1.05; O.lock = d + 0.35; m.face = a; m.wind = d; m.curPat = 'ring'; odSfx('rune', 'magic');
  for (const k of [-1, 0, 1]) {
    const b = a + (fan ? k * 0.32 : 0), x = m.x - (fan ? 0 : Math.sin(a) * k * 2.9), y = m.y + (fan ? 0 : Math.cos(a) * k * 2.9), len = Math.max(4, odEdge(x, y, b, OD.R1));
    odTele(m, { s: 'l', x, y, a: b, len, w: 1.5, delay: d, col: 'violet', hit: { mult: 1.4, cc: 'red', magic: true }, fx: () => { odFly(x, y, x + Math.cos(b) * len, y + Math.sin(b) * len, 0.22, 60); sfx('spear_fall'); } });
  }
  odStat('pat_lances');
}
// 던지고 되부르기: 갈 때 한 번 · 꽂힌 자리 번개 고리 · 2초 뒤 같은 줄로 돌아옴
function odThrow(m, O, angs) {
  const a0 = odTo(m), d = odD(1.0); O.lock = d + 0.3; m.face = a0; m.odPose = 'gungnir'; m.odPoseD = d + 0.2; m._odPose = null; sfx('sword_ring');
  for (const off of angs) {
    const a = a0 + off; let len = odEdge(m.x, m.y, a, OD.R1 - 1.2);
    for (let s = 2; s < len; s += 0.3) { const x = m.x + Math.cos(a) * s, y = m.y + Math.sin(a) * s; if (O.runes.some(q => Math.hypot(q[0] - x, q[1] - y) < OD.STONE_R)) { len = s; break; } }
    const x0 = m.x, y0 = m.y, ex = x0 + Math.cos(a) * len, ey = y0 + Math.sin(a) * len;
    const S = { x: ex, y: ey, a, len, x0, y0, t: d + 0.12 + OD1.STUCK_T, land: d + 0.12, m }; O.stuck.push(S);
    odTele(m, { s: 'l', x: x0, y: y0, a, len, w: 1.4, delay: d, col: 'gold', hit: { pct: OD1.THROW_PCT, col: '#ffd84d', phys: true }, fx: () => { odFly(x0, y0, ex, ey, 0.12, 60); sfx('spear_fall'); sfx('whoosh'); } });
  }
  odAfter(d + 0.15, () => { m.odPose = null; m.odPoseD = 0; });
  O.patCd = Math.min(O.patCd, d + 0.5); odStat(angs.length > 1 ? 'enh_throw' : 'pat_throw');
}
function odStuckTick(m, O, dt) {
  for (const S of O.stuck) {
    S.t -= dt; if (S.land > 0) { S.land -= dt; if (S.land <= 0) { S.on = true; G.shake = Math.max(G.shake, 4); odTele(m, { s: 'c', x: S.x, y: S.y, r: OD1.RING_R, delay: 0.75, col: 'gold', hit: { mult: 1.2, cc: 'red', magic: true }, fx: () => { sfx('zap'); addFx({ k: 'ring', x: S.x, y: S.y, r: OD1.RING_R, col: '#ffe27a', max: 0.4 }); } }); } }
    if (!S.back && S.t <= 0.8) { S.back = true; odTele(m, { s: 'l', x: S.x, y: S.y, a: S.a + Math.PI, len: S.len, w: 1.4, delay: 0.8, col: 'violet', hit: { pct: OD1.THROW_PCT, col: '#c8a8ff', phys: true }, fx: () => { S.gone = true; odFly(S.x, S.y, S.x0, S.y0, 0.14, 60); odSfx('recall', 'whoosh'); } }); }
    if (S.t < -0.5) S.gone = true;
  }
  O.stuck = O.stuck.filter(S => !S.gone);
}

// ---------- ① 까마귀 폼 ----------
function odRavenSpawn(m, O) {
  O.rv = ['huginn', 'muninn'].map((t, i) => {
    const r = spawnMob(t, m.x + (i ? 2.4 : -2.4), m.y + (i ? -2.4 : 2.4), null, false); r.maxHp = r.hp = Math.round(odLine(m) * OD1.RV_LINES); r.atk = m.atk; r.def = m.def; r.mdef = m.mdef; r.aggro = true;
    r.odA = i * Math.PI; r.odCd = 2.4 + i * 1.6; r.odBusy = 0; addPx('poof', r.x, r.y, { sc: 1.4 }); return r;
  });
  odSfx('huginn', 'wings'); odAfter(0.5, () => odSfx('muninn', 'wings'));
}
function odRvAlive(O) { return (O.rv || []).filter(r => !r.dead); }
function odRavenDie(r) {
  const O = odS(), b = odBoss(); if (r.odGone) return; r.odGone = true; r.dead = true; r.hp = 0; r.odMv = null; addPx('poof', r.x, r.y, { sc: 1.8 }); addFx({ k: 'ring', x: r.x, y: r.y, r: 2.2, col: '#9fb4ff', max: 0.6 });
  if (r.type === 'huginn') odSfx('huginn', 'wings'); else odSfx('muninn', 'wings');
  const left = odRvAlive(O); if (left.length) { left[0].odCd = Math.min(left[0].odCd, 1.5); odSay(OD_FACE1, r.type === 'huginn' ? '오딘: "생각이… 끊겼다."' : '오딘: "기억이… 흩어진다."'); } else odSay(OD_FACE2, '오딘: "둘 다 돌아오지 않는구나."');
  odStat('ravenDead'); if (b) G.bossTarget = b;
}
function odRavenAtk(r, b, O) {
  const h = r.type === 'huginn', a = odTo(r), col = 'red';
  if (h) {
    odSfx('huginn', 'whoosh');
    if (Math.random() < 0.5) {   // 쪼기
      const q = [PS.x, PS.y], d = 0.8; r.odBusy = 1.5; r.wind = d; r.face = a; odTele(b, { s: 'c', x: q[0], y: q[1], r: 1.5, delay: d, col, hit: { mult: 1.0, bleed: true } }); odMove(r, q[0], q[1], 0.25, { wait: d - 0.25 });
    } else {   // 급강하
      const d = 0.9, len = 10, q = odIn(r.x + Math.cos(a) * len, r.y + Math.sin(a) * len, 0.5); r.odBusy = 1.8; r.wind = d + 0.2; r.face = a;
      odTele(b, { s: 'l', x: r.x, y: r.y, a, len, w: 1.8, delay: d, col, hit: { mult: 1.2, bleed: true, cc: 'red' } }); odMove(r, q[0], q[1], 0.22, { wait: d - 0.05 });
    }
  } else {
    odSfx('muninn', 'wings');
    if (Math.random() < 0.55) {   // 깃털 부채
      const d = 0.9, x = r.x, y = r.y; r.odBusy = 1.5; r.wind = d; r.face = a;
      odTele(b, { s: 'k', x, y, a, arc: 1.25, len: 8, delay: d, col: 'blue', hit: { mult: 0.9, blind: true, magic: true }, fx: () => { for (let i = -2; i <= 2; i++) addFx({ k: 'trail', x1: x, y1: y, x2: x + Math.cos(a + i * 0.28) * 7.6, y2: y + Math.sin(a + i * 0.28) * 7.6, col: '#8f9cff', max: 0.25 }); sfx('whoosh'); } });
    } else {   // 눈가림 날갯짓
      const d = 1.0; const q = odIn(PS.x - Math.cos(a) * 1.8, PS.y - Math.sin(a) * 1.8, 0.5); r.odBusy = 1.9; odMove(r, q[0], q[1], 0.3);
      odAfter(0.3, () => { if (r.dead) return; r.wind = d; odTele(b, { s: 'c', x: q[0], y: q[1], r: 3.5, delay: d, col: 'blue', hit: { mult: 0.8, blind: true, magic: true }, fx: () => { sfx('wings'); addFx({ k: 'ring', x: q[0], y: q[1], r: 3.5, col: '#8f9cff', max: 0.4 }); } }); });
    }
  }
  odStat('rv_' + r.type);
}
const OD_RAVEN_HB = {
  tick(r, dt) {
    const O = odS(), b = odBoss(); if (r.wind > 0) r.wind -= dt; if (!O || !b || O.fall) return true;
    if (odMvTick(r, dt)) return true; if (PS.dead || !b.aggro) return true;
    if (r.odBusy > 0) { r.odBusy -= dt; return true; }
    r.odA += dt * (r.type === 'huginn' ? 0.75 : -0.6); const q = odIn(PS.x + Math.cos(r.odA) * OD1.RV_ORBIT, PS.y + Math.sin(r.odA) * OD1.RV_ORBIT, 0.5), dx = q[0] - r.x, dy = q[1] - r.y, d = Math.hypot(dx, dy), s = Math.min(d, 5.5 * dt);
    if (d > 0.02) { r.x += dx / d * s; r.y += dy / d * s; } r.face = odTo(r);
    r.odCd -= dt * (odRvAlive(O).length < 2 ? 1 / OD1.RV_ALONE : 1); if (r.odCd <= 0) { r.odCd = rand(OD1.RV_CD[0], OD1.RV_CD[1]); odRavenAtk(r, b, O); }
    return true;
  },
  dmgIn(r, dmg) { const O = odS(); return !O || O.fall ? 0 : dmg * odMajMul(O); },
  hit(r, dmg) {   // 오딘의 체력에서도 똑같이 (750줄 아래로는 까마귀만)
    const O = odS(), b = odBoss(); if (!O || !b) return; const v = Math.min(dmg, Math.max(0, b.hp - Math.max(1, odFloorLine(b, O) * odLine(b)))); b.hp -= v; b.aggro = true; O.dmgSum += dmg; G.bossTarget = b;
    if (r.odOut) odRavenDie(r);
  },
  kill: r => odRavenDie(r),
};
HB.huginn = OD_RAVEN_HB; HB.muninn = OD_RAVEN_HB;
function odEnhRaven(m, O) {   // 강화: 두 까마귀가 무대를 가로지르며 깃털 비
  const L = odRvAlive(O), a0 = Math.random() * 6.283; O.lock = 1.2; m.wind = 0.8; m.curPat = 'ring'; odSfx('huginn', 'wings'); odSfx('muninn', 'wings');
  L.forEach((r, i) => {
    const a = a0 + i * 1.45, x0 = PS.x, y0 = PS.y, l1 = odEdge(x0, y0, a + Math.PI, OD.R1 - 1), sx = x0 + Math.cos(a + Math.PI) * l1, sy = y0 + Math.sin(a + Math.PI) * l1, len = l1 + odEdge(x0, y0, a, OD.R1 - 1);
    r.odMv = null; r.odBusy = 4; odMove(r, sx, sy, 0.6, { done: () => { r.face = a; r.wind = 1.4; odTele(m, { s: 'l', x: sx, y: sy, a, len, w: 2.4, delay: 0.95, col: 'red', hit: { mult: 1.4, cc: 'red', bleed: r.type === 'huginn', blind: r.type === 'muninn' } }); odMove(r, sx + Math.cos(a) * len, sy + Math.sin(a) * len, 0.45, { wait: 0.9 }); } });
  });
  for (let i = 0; i < 14; i++) odAfter(1.7 + i * 0.13, () => { const q = i % 4 === 0 ? [PS.x, PS.y] : [PS.x + rand(-5.5, 5.5), PS.y + rand(-5.5, 5.5)]; odTele(m, { s: 'c', x: q[0], y: q[1], r: 1.25, delay: 0.85, col: 'blue', noGauge: true, hit: { mult: 0.8 }, fx: (t) => { addPx('poof', t.x, t.y, { sc: 0.9 }); } }); });
  odStat('enh_ravens');
}

// ---------- ② 탑승 폼 ----------
function odHorseSpawn(m, O, x, y) { const h = spawnMob('od_horse', x, y, null, false); h.maxHp = m.maxHp; h.hp = Math.max(2, m.hp); h.atk = m.atk; h.def = m.def; h.mdef = m.mdef; h.aggro = true; O.horse = h; return h; }
function odHorseGone(O) { const h = O.horse; if (h) { h.dead = true; h.hp = 0; O.horse = null; } }
HB.od_horse = {
  tick(h, dt) { if (h.wind > 0) h.wind -= dt; const O = odS(), b = odBoss(); if (b) h.hp = Math.max(2, b.hp); odMvTick(h, dt); if (O && O.horse !== h) h.dead = true; return true; },
  dmgIn(h, dmg) { const O = odS(), b = odBoss(); return !O || !b || O.fall || O.set ? 0 : dmg * odMajMul(O) * (b.odGrog > 0 ? OD.GROG_MUL : 1); },
  hit(h, dmg) { const O = odS(), b = odBoss(); if (!O || !b) return; b.hp -= dmg; b.flash = 0.12; b.aggro = true; O.dmgSum += dmg; h.hp = Math.max(2, b.hp); G.bossTarget = b; },
};
function odRideStart(m, O) {
  O.ep++; O.form = 'ride'; O.lock = 2.2; O.rings = []; odSay(OD_FACE1, '오딘: "여덟 발굽이여, 오라."'); sfx('herald_dash'); odSfx('hoof', 'boar_charge');
  const a = -Math.PI * 0.75, x = O.cx + Math.cos(a) * OD1.HORSE_EDGE, y = O.cy + Math.sin(a) * OD1.HORSE_EDGE, h = odHorseSpawn(m, O, x, y); addPx('poof', x, y, { sc: 2 }); G.shake = Math.max(G.shake, 6);
  O.ride = { st: 'a', t: -1.4, i: 0, ha: a }; odStat('form_ride');
}
function odRideGo(O, st) { O.ride.st = st; O.ride.t = 0; O.ride.i = 0; }
function odCharge(m, O, h, tx, ty, delay) {   // 지금 자리(무대 끝)에서 (tx, ty) 를 지나 반대쪽 끝으로
  const a = Math.atan2(ty - h.y, tx - h.x), x = h.x, y = h.y, len = Math.max(6, odEdge(x, y, a, OD1.HORSE_EDGE)); h.face = a; h.wind = 0;
  odTele(m, { s: 'l', x, y, a, len, w: OD.HORSE_W, delay, col: 'yellow', hit: { mult: OD1.HORSE_MULT, cc: 'yellow' }, fx: () => { odSfx('hoof', 'boar_charge'); G.shake = Math.max(G.shake, 6); } });
  odMove(h, x + Math.cos(a) * len, y + Math.sin(a) * len, 0.38, { wait: delay - 0.12 }); h.face = a;
}
function odRideTick(m, O, dt) {
  const R = O.ride, h = O.horse, end = odLines(m) <= OD1.AT_HALF + 0.01; R.t += dt;
  const free = O.lock <= 0 && !m.odMv && !(h && h.odMv);
  if (end && free) { odHalfStart(m, O); return; }
  if (R.t < 0) return;
  if (R.st === 'a') {
    if (h && !h.odMv) { R.ha = Math.atan2(h.y - O.cy, h.x - O.cx) + dt * 0.55; const x = O.cx + Math.cos(R.ha) * OD1.HORSE_EDGE, y = O.cy + Math.sin(R.ha) * OD1.HORSE_EDGE; h.face = R.ha + Math.PI / 2; h.x = x; h.y = y; O.hoofT = (O.hoofT || 0) - dt; if (O.hoofT <= 0) { O.hoofT = 1.6; odSfx('hoof'); } }
    const seq = [[0.3, () => odLances(m, O, false)], [2.4, () => odDraupnir(m, O)], [4.3, () => odLances(m, O, true)], [6.2, () => odLances(m, O, false)]];
    if (R.i < seq.length && R.t >= seq[R.i][0] && O.lock <= 0) { seq[R.i][1](); R.i++; }
    if (R.t >= OD1.RIDE_A && O.lock <= 0) odRideGo(O, 'b'); else if (O.lock <= 0) odWalk(m, O, dt);
  } else if (R.st === 'b' || R.st === 'e') {
    if (R.i === 0 && !R.th) { R.th = true; const q = asPt('throne') || [O.cx - 8, O.cy - 8], p = odIn(q[0], q[1], 3.5); odMove(m, p[0], p[1], 0.45, { jump: 60 }); m.odPose = 'loom'; }
    m.face = odTo(m);
    const n = R.st === 'b' ? 4 : 8, gap = R.st === 'b' ? 1.4 : 0.8, dl = R.st === 'b' ? 0.7 : 0.6;
    if (h && R.i < n && R.t >= 0.6 + R.i * gap && !h.odMv) {
      if (R.st === 'e') { const a = R.a0 == null ? (R.a0 = Math.atan2(h.y - O.cy, h.x - O.cx)) : R.a0 + R.i * Math.PI * 0.75; h.x = O.cx + Math.cos(a) * OD1.HORSE_EDGE; h.y = O.cy + Math.sin(a) * OD1.HORSE_EDGE; addPx('poof', h.x, h.y, { sc: 1.3 }); odCharge(m, O, h, O.cx, O.cy, dl); }
      else { const off = R.i === 3 ? 0 : rand(-2.4, 2.4), a = Math.atan2(PS.y - h.y, PS.x - h.x); odCharge(m, O, h, PS.x - Math.sin(a) * off, PS.y + Math.cos(a) * off, dl); }
      R.i++;
    }
    if (R.i >= n && h && !h.odMv && R.t > 0.6 + n * gap) { m.odPose = null; R.th = false; R.a0 = null; if (R.st === 'b' && O.enh > 0) { O.enh = 0; odRideGo(O, 'e'); odStat('enh_horse'); } else odRideGo(O, 'c'); }
  } else if (R.st === 'c') {
    if (!m.odArt) {   // 말에 오름
      if (h && !h.odMv && !R.call) { R.call = true; odMove(h, m.x, m.y, 0.55, { done: () => { odHorseGone(O); m.odArt = 'odride'; m.odPose = null; addPx('poof', m.x, m.y, { sc: 1.6 }); odSfx('hoof', 'boar_charge'); R.t = 0; R.i = 0; R.dir = Math.random() < 0.5 ? 1 : -1; } }); }
      return;
    }
    const seq = [[0.9, () => odRideRun(m, O)], [3.2, () => odRidePierce(m, O)], [5.6, () => odRideTriple(m, O)], [8.2, () => odRideRun(m, O)]];
    if (R.i < seq.length && R.t >= seq[R.i][0] && O.lock <= 0) { seq[R.i][1](); R.i++; return; }
    if (R.t >= OD1.RIDE_C && O.lock <= 0 && !m.odMv) { odDismount(m, O, false); R.call = false; odRideGo(O, 'a'); return; }
    if (O.lock <= 0 && !m.odMv) {   // 크게 돎
      const a = Math.atan2(m.y - O.cy, m.x - O.cx) + R.dir * dt * 0.75, rr = Math.hypot(m.x - O.cx, m.y - O.cy), r2 = rr + clamp(11.5 - rr, -6 * dt, 6 * dt); m.x = O.cx + Math.cos(a) * r2; m.y = O.cy + Math.sin(a) * r2; m.face = a + R.dir * Math.PI / 2; O.hoofT = (O.hoofT || 0) - dt; if (O.hoofT <= 0) { O.hoofT = 1.1; odSfx('hoof'); }
    }
  }
}
function odDismount(m, O, gone) {
  const x = m.x, y = m.y; m.odArt = null; m.odPose = null; m.odPoseD = 0; const q = odIn(m.x + 1.5, m.y + 1.5, 3); m.x = q[0]; m.y = q[1]; addPx('poof', x, y, { sc: 1.6 });
  if (!gone) { const h = odHorseSpawn(m, O, x, y), a = Math.atan2(y - O.cy, x - O.cx); odMove(h, O.cx + Math.cos(a) * OD1.HORSE_EDGE, O.cy + Math.sin(a) * OD1.HORSE_EDGE, 0.5); }
  return [x, y];
}
function odRideRun(m, O) {   // 달리며 찌르기
  const a = odTo(m), d = 0.8, len = Math.min(16, odEdge(m.x, m.y, a, OD1.HORSE_EDGE)), x = m.x, y = m.y; O.lock = d + 0.6; m.face = a; m.odPose = 'thrust'; m.odPoseD = d + 0.3; m._odPose = null;
  odTele(m, { s: 'l', x, y, a, len: len + 0.8, w: 2.4, delay: d, col: 'red', hit: { mult: 1.7, cc: 'yellow', phys: true }, fx: () => { odSfx('thrust', 'swing'); odSfx('hoof', 'boar_charge'); G.shake = Math.max(G.shake, 5); } });
  odMove(m, x + Math.cos(a) * len, y + Math.sin(a) * len, 0.34, { wait: d - 0.08, done: () => { m.odPose = null; } }); m.face = a; odStat('ride_run');
}
function odRidePierce(m, O) {   // 긴 관통 창
  const a = odTo(m), d = 0.95, len = odEdge(m.x, m.y, a, OD.R1), x = m.x, y = m.y; O.lock = d + 0.4; m.face = a; m.odPose = 'thrust'; m.odPoseD = d + 0.2; m._odPose = null; sfx('sword_ring');
  odTele(m, { s: 'l', x, y, a, len, w: 1.9, delay: d, col: 'gold', hit: { pct: 0.25, col: '#ffd84d', down: true, phys: true }, fx: () => { odFly(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, 0.2, 80); odSfx('thrust', 'spear_fall'); m.odPose = null; } }); odStat('ride_pierce');
}
function odRideTriple(m, O) {
  const g = 0.55; O.lock = g * 3 + 0.5;
  for (let i = 0; i < 3; i++) odAfter(i * g, () => { const a = odTo(m), x = m.x, y = m.y, len = 12; m.face = a; m.odPose = 'thrust'; m.odPoseD = g + 0.1; m._odPose = null; odTele(m, { s: 'l', x, y, a, len, w: 1.5, delay: g + 0.05, col: 'red', hit: { mult: 1.15, cc: 'red', phys: true }, fx: () => { odSfx('thrust', 'swing'); odFly(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, 0.12, 50); if (i === 2) m.odPose = null; } }); });
  odStat('ride_triple');
}

// ---------- 50% 반정산 「궁니르에 모이는 기운」 ----------
function odHalfStart(m, O) {
  O.ep++; let hx = m.x, hy = m.y; if (m.odArt) [hx, hy] = odDismount(m, O, true); else if (O.horse) { hx = O.horse.x; hy = O.horse.y; } odHorseGone(O);
  const run = odActor('sleipnir', hx, hy, 3), a = Math.atan2(hy - O.cy, hx - O.cx); run.odTo = { x: hx + Math.cos(a) * 14, y: hy + Math.sin(a) * 14, spd: 13, end: true };   // 말은 무지개 쪽으로 사라짐
  O.ride = null; O.rings = []; O.aim = null; O.spears = []; G.tele = G.tele.filter(t => t.shape !== 'od'); m.odMv = null; m.odLift = 0; m.wind = 0; m.odPoseD = 0;
  addPx('poof', m.x, m.y, { sc: 1.8 }); m.x = O.cx; m.y = O.cy; m.face = Math.PI / 4; m.odPose = 'gungnir'; addPx('poof', m.x, m.y, { sc: 2 });
  const n = nmcForget('궁니르에 모이는 기운') ? OD1.HALF_FORGET : OD1.HALF_LINES, bar = odLine(m) * n;
  O.form = 'half'; O.set = { k: 'half', t: OD1.HALF_T, max: OD1.HALF_T, bar, barMax: bar, pil: 1.6 };
  odSay(OD_FACE2, '오딘: "모여라, 궁니르."'); odSettleWarn(); odStat('set_half');
}
function odHalfTick(m, O, dt) {
  const S = O.set; S.t -= dt; S.pil -= dt;
  if (S.pil <= 0) {
    S.pil = OD1.PIL_EVERY; const L = [[PS.x, PS.y]]; for (let i = 0; i < 5; i++) L.push([PS.x + rand(-6, 6), PS.y + rand(-6, 6)]); odSfx('rune', 'magic');
    for (const q of L) odTele(m, { s: 'c', x: q[0], y: q[1], r: 1.6, delay: 1.05, col: 'violet', noGauge: true, hit: { mult: 1.3, cc: 'yellow', magic: true }, fx: (t) => { O.pil.push({ x: q[0], y: q[1], t: 0.7 }); G.shake = Math.max(G.shake, 3); } });
  }
  if (S.bar <= 0) odHalfEnd(m, O, true); else if (S.t <= 0) odHalfEnd(m, O, false);
}
function odHalfEnd(m, O, ok) {
  O.ep++; O.set = null; m.odPose = null; O.form = 'spear'; O.patCd = 2; O.lock = 0.4; G.tele = G.tele.filter(t => t.shape !== 'od');
  if (ok) {
    odSfx('shield_break', 'ice_shatter'); addFx({ k: 'ring', x: m.x, y: m.y, r: 3.4, col: '#c88cff', max: 0.7 }); G.shake = Math.max(G.shake, 10);
    let dx = O.cx - PS.x, dy = O.cy - PS.y, d = Math.hypot(dx, dy); if (d < 0.5) { dx = 1; dy = 0; d = 1; } const q = [O.cx + dx / d * 9, O.cy + dy / d * 9];   // 나와 반대쪽 허공
    O.air = { x: q[0], y: q[1], t: 0, x0: m.x, y0: m.y };
    odTele(m, { s: 'c', x: q[0], y: q[1], r: OD1.AIR_R, delay: OD1.AIR_T, col: 'gold', noGauge: true, hit: { pct: OD1.AIR_PCT, col: '#ffd84d', cc: 'yellow' }, fx: () => { O.air = null; odSfx('airburst', 'boom'); G.shake = 16; addPx('quake', q[0], q[1], { sc: 2.6 }); addFx({ k: 'ring', x: q[0], y: q[1], r: OD1.AIR_R, col: '#ffe27a', max: 0.8 }); } });
    odGroggy(m, OD1.GROG_HALF); odSay(OD_FACE2, '오딘: "…빗나갔다고? 궁니르가?"'); odStat('half_ok');
  } else { odFly(m.x, m.y, PS.x, PS.y, 0.12, 80); sfx('spear_fall'); G.shake = 18; addFx({ k: 'ring', x: PS.x, y: PS.y, r: 5, col: '#c88cff', max: 0.8 }); odKillPlayer(); odStat('half_fail'); }
}

// ---------- ④ 격노 폼 · 정산 「궁니르 심판」 ----------
function odRageStart(m, O) { O.ep++; O.form = 'rage'; O.rageT = 0; O.lock = 1.2; O.patCd = 1.4; O.stuck = []; m.odPose = null; m.enraged = true; G.tele = G.tele.filter(t => t.shape !== 'od'); odSay(OD_FACE2, '오딘: "운명은 내 손으로 벤다."'); sfx('enrage'); sfx('odin_command'); G.shake = Math.max(G.shake, 10); addFx({ k: 'ring', x: m.x, y: m.y, r: 4, col: '#ff5a3a', max: 0.8 }); odStat('form_rage'); }
function odGj2Start(m, O) {
  O.ep++; O.lit = O.runes.map(() => true); O.stuck = []; O.rings = []; O.aim = null; m.odPose = null; m.odMv = null; m.odLift = 0; G.tele = G.tele.filter(t => t.shape !== 'od');
  for (const o of G.mobs) if (o.type === 'hb_odthread') o.dead = true;
  const props = O.anch.map((a, i) => { const p = spawnMob('hb_odthread', a[0], a[1], null, false); p.maxHp = p.hp = 1e12; p.odIdx = i; p.odHits = 0; return p; });
  O.set = { k: 'gj2', t: OD1.GJ_T, max: OD1.GJ_T, props, bolt: OD.GJ_BOLT, off: odShuffle(O.runes.map((q, i) => i)), offT: OD1.GJ_T / (O.runes.length - OD.GJ_MIN_RUNES + 1) }; O.set.offNext = O.set.offT; O.lock = 1.5; O.patCd = 2.5;
  sfx('odin_command'); sfx('sword_ring'); odSay(OD_FACE2, '오딘: "궁니르는 빗나가지 않는다."'); odSettleWarn(); odStat('set_gj');
}
function odGj2Tick(m, O, dt) {
  const S = O.set; S.t -= dt; S.offNext -= dt;
  if (S.offNext <= 0 && O.lit.filter(Boolean).length > OD.GJ_MIN_RUNES) { S.offNext = S.offT; const i = S.off.find(k => O.lit[k]); if (i != null) { O.lit[i] = false; sfx('darkness'); addPx('poof', O.runes[i][0], O.runes[i][1], { sc: 1.4 }); } }
  S.bolt -= dt; if (S.bolt <= 0) { S.bolt = OD.GJ_BOLT; odTele(m, { s: 's', x: O.cx, y: O.cy, r: 40, delay: 1.2, col: 'gold', noGauge: true, hit: { pct: OD.GJ_BOLT_PCT, col: '#ffe27a' }, fx: () => { sfx('zap'); G.shake = Math.max(G.shake, 5); } }); }
  if (S.t <= 0) { odGj2End(m, O, false); return true; }
  // 무적으로 돌아다니며 물리 공격
  if (O.lock <= 0 && !m.odMv) { O.patCd -= dt; if (O.patCd <= 0) { O.patCd = rand(2.2, 3); if (Math.random() < 0.5) odCombo(m, O); else odThrust(m, O); } else odWalk(m, O, dt); }
}
function odThreadHit(p) {   // 실 한 가닥을 3번 때림
  const O = odS(), S = O && O.set; if (!S || S.k !== 'gj2' || p.odCut) return;
  if (G.time - (p.odLast || -9) < 0.25) return; p.odLast = G.time; p.odHits++; sfx('thread_unravel'); addPx('hit', p.x, p.y, { h: 20, sc: 1.1 }); if (p.odHits < OD1.GJ_HITS) return;
  p.odCut = true; p.dead = true; addPx('poof', p.x, p.y, { sc: 1.6 }); addFx({ k: 'ring', x: p.x, y: p.y, r: 2, col: OD_THREAD[p.odIdx][0], max: 0.6 }); odSfx('recall', 'ice_shatter');
  const m = odBoss(); if (m && S.props.every(q => q.dead)) odGj2End(m, O, true);
}
HB.hb_odthread.hit = p => { p.hp = p.maxHp; odThreadHit(p); };
function odGj2End(m, O, ok) {
  O.ep++; const S = O.set; O.set = null; O.gjDone = true; O.lit = O.runes.map(() => true); m.odPose = null; m.odMv = null; m.odLift = 0; m.wind = 0; for (const p of S.props) if (!p.dead) { p.dead = true; addPx('poof', p.x, p.y, { sc: 1.2 }); } G.tele = G.tele.filter(t => t.shape !== 'od');
  if (ok) { O.dropSpear = { x: O.cx + 1.2, y: O.cy + 0.6, t: 0 }; sfx('spear_fall'); odGroggy(m, OD1.GROG_GJ); odSay(OD_FACE2, '오딘: "…창이, 손에서…"'); odStat('gj_ok'); }
  else { G.shake = 18; sfx('boom'); odSfx('airburst', 'spear_fall'); addPx('quake', O.cx, O.cy, { sc: 2.4 }); addFx({ k: 'ring', x: O.cx, y: O.cy, r: 22, col: '#ffe27a', max: 1.0 }); odKillPlayer(); O.lock = 1.2; odStat('gj_fail'); }
}

// ---------- 본체 ----------
function odWalk(m, O, dt) {
  const d = Math.hypot(PS.x - m.x, PS.y - m.y); m.face = odTo(m); if (d > OD.MELEE_R - 0.4) tryMove(m, Math.cos(m.face) * m.spd * OD.WALK * dt, Math.sin(m.face) * m.spd * OD.WALK * dt, mobRadius(m) * 0.6);
}
function odGaugeTick(m, O, dt) {   // 운명의 실: 25 · 75 에서 강화 패턴 한 번씩, 100 이면 0 으로
  if (O.set) return; if (!nmcFrozen()) O.g += OD.RATE * dt;
  while (O.gk < OD1.G_AT.length && O.g >= OD1.G_AT[O.gk]) { O.gk++; O.enh++; O.enhFx = 1; sfx('loom'); }
  if (O.g >= 100) { O.g -= 100; O.gk = 0; }
}
function odBag(O, k, list) { const B = O.bags || (O.bags = {}); if (!B[k] || !B[k].length) B[k] = odShuffle(list); return B[k].shift(); }
function odRunNew(m, O, p) {
  if (p === 'gungnir') odGungnir(m, O); else if (p === 'draupnir') odDraupnir(m, O); else if (p === 'mimir') odMimir(m, O); else if (p === 'thrust') odThrust(m, O);
  else if (p === 'valhalla') { if (odAliveSummons().length >= OD.SUMMON_MAX) odMimir(m, O); else odValhalla(m, O); }
  else if (p === 'throw') odThrow(m, O, [0]); else if (p === 'combo') odCombo(m, O); else if (p === 'leap') odLeap(m, O, 1); else if (p === 'dash') odDashThrust(m, O);
  if (O.form === 'rage') { O.lock /= OD1.RAGE_SPD; } O.stat.pats = (O.stat.pats || 0) + 1;
}
function odEnhance(m, O) {
  O.enh = 0;   // 밀린 것은 한 번만
  if (O.form === 'raven') { if (odRvAlive(O).length) odEnhRaven(m, O); else odLances(m, O, true); }
  else if (O.form === 'spear') odThrow(m, O, [-0.42, 0, 0.42]); else if (O.form === 'rage') odLeap(m, O, 3);
  O.patCd = Math.max(O.patCd, O.lock + 0.6);
}
function odSharedTick(m, O, dt) {   // 두 페이즈가 함께 쓰는 앞부분 → true 면 이번 프레임 끝
  if (m.wind > 0) m.wind -= dt; if (m.odEye > 0) m.odEye -= dt; if (O.enhFx > 0) O.enhFx -= dt;
  if (O.fall) { m.wind = 0; return true; }
  const d = Math.hypot(PS.x - m.x, PS.y - m.y); if (!m.aggro && !PS.dead && (d < 12 || m.hp < m.maxHp)) m.aggro = true;
  if (PS.dead || !m.aggro) return true;
  if (!G.bossTarget || G.bossTarget.dead || odPartOf(G.bossTarget)) G.bossTarget = m;
  O.dmgT += dt; if (O.lock > 0) O.lock -= dt; odMajTick(m, O, dt); odMvTick(m, dt); odRingTick(O, dt);
  return false;
}
function odPreload(L) { if (typeof MOB_ART !== 'undefined') for (const k in MOB_ART) if (!k.endsWith('_base') && L.some(q => k.startsWith(q))) mobImg(k); }   // 처음 나올 때 깜박이지 않게 미리 불러옴
const OD1_HB = {
  init(m) { odInit(m); const O = odS(); odCommonInit(O); O.form = 'raven'; O.stuck = []; O.pil = []; odPreload(['huginn_', 'muninn_', 'odride_', 'odin1_', 'sleipnir_run']); },
  tick(m, dt) {
    const O = odS(); if (!O) { OD1_HB.init(m); return true; }
    if (odSharedTick(m, O, dt)) return true;
    if (!O.said) { O.said = true; odSay(m.d.face, '오딘: "실 없는 자여. 이 베틀 앞에 선 것이 처음이라 믿느냐."'); odRavenSpawn(m, O); O.patCd = 3; }
    if (m.hp <= 1.5 && O.gjDone) { odStartFall(m); return true; }
    odSpearTick(m, O, dt); odGungnirTick(m, O, dt); odStuckTick(m, O, dt);
    if (m.odGrog > 0) { m.odGrog -= dt; return true; }
    if (O.set) { if (O.set.k === 'half') odHalfTick(m, O, dt); else odGj2Tick(m, O, dt); return true; }
    odGaugeTick(m, O, dt); const L = odLines(m);
    // 폼 넘기기
    if (O.form === 'raven' && L <= OD1.AT_RIDE + 0.01 && !odRvAlive(O).length && O.lock <= 0) { odRideStart(m, O); return true; }
    if (O.form === 'ride') { odRideTick(m, O, dt); return true; }
    if (O.form === 'spear' && L <= OD1.AT_RAGE && O.lock <= 0 && !m.odMv) { odRageStart(m, O); return true; }
    if (O.form === 'rage') { O.rageT += dt; if (!O.gjDone && O.lock <= 0 && !m.odMv && (O.rageT >= OD1.GJ_WAIT || L <= OD1.AT_GJ)) { odGj2Start(m, O); return true; } }
    if (O.lock > 0 || m.odMv) return true;
    // 짤패턴
    O.patCd -= dt * (O.form === 'rage' ? OD1.RAGE_SPD : 1);
    if (O.enh > 0 && !O.stuck.length) { odEnhance(m, O); return true; }
    if (O.patCd <= 0) {
      const cd = OD1.CD[O.form]; O.patCd = rand(cd[0], cd[1]); let p;
      if (O.stuck.length) p = odBag(O, 'away', ['valhalla', 'mimir', 'mimir']);   // 창이 손에 없는 동안
      else if (O.form === 'raven') p = odBag(O, 'raven', ['gungnir', 'draupnir', 'mimir', 'thrust']);
      else if (O.form === 'spear') p = odBag(O, 'spear', ['throw', 'thrust', 'throw', 'draupnir', 'throw', 'combo']);
      else p = Math.random() < OD1.RAGE_PHYS ? odBag(O, 'phys', ['combo', 'leap', 'dash', 'combo', 'dash', 'leap']) : odBag(O, 'mag', ['mimir', 'throw', 'draupnir']);
      odRunNew(m, O, p); return true;
    }
    if (m.wind > 0 || O.stuck.length || O.aim) return true;
    O.meleeCd -= dt; if (Math.hypot(PS.x - m.x, PS.y - m.y) <= OD.MELEE_R && O.meleeCd <= 0) { O.meleeCd = O.form === 'rage' ? 2.2 : 3.2; odThrust(m, O); return true; }
    odWalk(m, O, dt); return true;
  },
  dmgIn(m, dmg) { const O = odS(); if (!O) return dmg; if (O.fall || (O.set && O.set.k === 'gj2')) return 0; return dmg * odMajMul(O) * (m.odGrog > 0 ? OD.GROG_MUL : 1); },
  hit(m, dmg) { const O = odS(); if (!O) return; O.dmgSum += dmg; if (O.set && O.set.k === 'half') { m.hp += dmg; O.set.bar -= dmg; } },
  kill(m) { const O = odS(); if (O && !O.fall) odStartFall(null); },
  draw(m) { return odDrawBoss(m); },
  top(m) { odTopBoss(m); },
};
HB.odin1 = OD1_HB;

// ---------- 매 프레임 (맵에 남는 것) ----------
function odGlobal2(dt) {
  const O = odS(); loopSet('sfx_od_charge', !!(O && O.set && O.set.k === 'half' && !PS.dead), 0.7); if (!odNew(O) || !P) return; odDebuffTick(O, dt);
  for (const v of O.vs) v.t += dt; O.vs = O.vs.filter(v => v.t < v.d + 0.08); if (O.pil) { for (const q of O.pil) q.t -= dt; O.pil = O.pil.filter(q => q.t > 0); }
  if (O.air) O.air.t += dt; if (O.shards2) { O.shards2.t -= dt; if (O.shards2.t <= 0) O.shards2 = null; }
  if (G.bossTarget && odPartOf(G.bossTarget)) { const b = odBoss(); if (b) G.bossTarget = b; }
}
HB_GLOBAL.tick.push(odGlobal2);

// ---------- 그리기 ----------
function odSpearAt(sx, sy, ang, len, glow) { const img = asProp('ag_gungnir'); ctx.save(); ctx.translate(sx, sy); ctx.shadowColor = glow || '#ffe27a'; ctx.shadowBlur = 14; ctx.rotate(ang + (img ? Math.PI * 0.75 : 0)); if (img) ctx.drawImage(img, -len * 0.71, -len * 0.71, len * 1.42, len * 1.42); else { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke(); } ctx.restore(); }
function odTop2() {
  const O = odS(); if (!odNew(O)) return; const b = odBoss(), glow = O.ph === 2 ? '#a070ff' : '#ffe27a';
  // 정산: 실 → 무대 가운데 떠 있는 궁니르
  if (O.set && O.set.k === 'gj2') {
    const [bx, by] = W2S(O.cx, O.cy), h = 130 + Math.sin(G.time * 3) * 6; const g = ctx.createRadialGradient(bx, by - h, 0, bx, by - h, 90); g.addColorStop(0, 'rgba(255,240,170,.75)'); g.addColorStop(1, 'rgba(255,210,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by - h, 90, 0, 7); ctx.fill();
    for (const p of O.set.props) { if (p.dead) continue; const [ax, ay] = W2S(p.x, p.y), C = OD_THREAD[p.odIdx]; ctx.save(); ctx.strokeStyle = C[0]; ctx.globalAlpha = 0.9; ctx.lineWidth = 3; ctx.shadowColor = C[0]; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(ax, ay - 50); ctx.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 150 + Math.sin(G.time * 2 + p.odIdx) * 10, bx, by - h); ctx.stroke(); ctx.restore(); }
    odSpearAt(bx, by - h, -Math.PI / 2 + Math.PI, 95);
  }
  // 반정산: 보랏빛 보호막 · 모이는 기운
  if (O.set && O.set.k === 'half' && b) {
    const S = O.set, [x, y] = W2S(b.x, b.y), H = (b._sprH || 180) * 0.62, k = Math.max(0, S.bar / S.barMax); ctx.save();
    const g = ctx.createRadialGradient(x, y - H, H * 0.3, x, y - H, H * 1.15); g.addColorStop(0, 'rgba(150,80,255,.08)'); g.addColorStop(0.8, `rgba(160,90,255,${0.22 + 0.2 * k})`); g.addColorStop(1, 'rgba(210,170,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - H, H, H * 1.15, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(225,195,255,${0.45 + 0.35 * Math.sin(G.time * 6)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y - H, H * 0.97, H * 1.1, 0, 0, 7); ctx.stroke();
    if (k < 0.7) { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5; const n = Math.round((1 - k) * 14); for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.6, r = H * (0.55 + (i % 3) * 0.16); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r, y - H + Math.sin(a) * r); ctx.lineTo(x + Math.cos(a + 0.25) * r * 1.25, y - H + Math.sin(a + 0.25) * r * 1.2); ctx.stroke(); } }
    const f = 1 - S.t / S.max; for (let i = 0; i < 16; i++) { const q = (G.time * (0.5 + f) + i / 16) % 1, a = i * 2.39 + G.time * 0.4, r = (1 - q) * 170; ctx.globalAlpha = q; ctx.fillStyle = '#e6c8ff'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y - H * 1.9 + Math.sin(a) * r * 0.5, 2.5, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  if (O.pil) for (const q of O.pil) { const [x, y] = W2S(q.x, q.y), k = q.t / 0.7, h = 130 * Math.sin(Math.min(1, (1 - k) * 2.5) * Math.PI / 2); ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6); const g = ctx.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(230,200,255,0)'); g.addColorStop(0.5, 'rgba(180,110,255,.75)'); g.addColorStop(1, 'rgba(250,235,255,.95)'); ctx.fillStyle = g; ctx.fillRect(x - 16, y - h, 32, h); ctx.fillStyle = '#fff'; ctx.font = '900 22px serif'; ctx.textAlign = 'center'; ctx.fillText('ᛟᚨᚱ'[Math.floor(q.x * 3) % 3 | 0] || 'ᛟ', x, y - h * 0.45); ctx.restore(); }
  // 꽂힌 창 · 날아가는 창 · 허공의 창
  if (O.stuck) for (const S of O.stuck) if (S.on) { const [x, y] = W2S(S.x, S.y); odMark(x, y, 24, S.back ? '#c8a8ff' : glow, 0.5 + 0.5 * Math.sin(G.time * (S.back ? 20 : 6))); odSpearAt(x + (S.back ? Math.sin(G.time * 60) * 2 : 0), y - 44, 1.35, 52, S.back ? '#c8a8ff' : glow); }
  for (const v of O.vs) { const k = Math.min(1, v.t / v.d), [sx, sy] = W2S(v.x0 + (v.x1 - v.x0) * k, v.y0 + (v.y1 - v.y0) * k), [ax, ay] = W2S(v.x0, v.y0), [bx, by] = W2S(v.x1, v.y1); odSpearAt(sx, sy - 40, Math.atan2(by - ay, bx - ax), v.len, glow); }
  if (O.air) { const A = O.air, k = Math.min(1, A.t / 0.5), [x0, y0] = W2S(A.x0, A.y0), [x1, y1] = W2S(A.x, A.y), x = x0 + (x1 - x0) * k, y = y0 - 80 + (y1 - 210 - y0 + 80) * k; odSpearAt(x, y, k < 1 ? Math.atan2(y1 - 210 - y0, x1 - x0) : Math.PI / 2, 80 + A.t * 12); }
  // 위엄 한 조각이 깨짐
  if (O.shards2) { const S = O.shards2, k = 1 - S.t / 0.8, [x, y] = W2S(S.x, S.y); ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = glow; for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.3, r = 20 + k * 110; ctx.save(); ctx.translate(x + Math.cos(a) * r, y - 110 + Math.sin(a) * r * 0.8 + k * k * 60); ctx.rotate(a + k * 5); ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 4); ctx.lineTo(-5, 6); ctx.fill(); ctx.restore(); } ctx.restore(); }
  odBlindDraw(O);
}
function odBlindDraw(O) {   // 시야 좁힘: 내 둘레 6칸만. 위험한 자리의 테두리는 어둠 위로 희미하게
  if (!(O.blindT > 0)) return; const [x, y] = W2S(PS.x, PS.y), rx = OD1.BLIND_R * 45, al = Math.min(1, O.blindT * 1.6, (OD1.BLIND_T - O.blindT) * 4 + 0.2);
  ctx.save(); ctx.translate(x, y - 16); ctx.scale(1, 0.62); const g = ctx.createRadialGradient(0, 0, rx * 0.72, 0, 0, rx * 1.12); g.addColorStop(0, 'rgba(6,6,16,0)'); g.addColorStop(1, `rgba(6,6,16,${0.9 * al})`); ctx.fillStyle = g; ctx.fillRect(-CW * 2, -CH * 3, CW * 4, CH * 6); ctx.restore();
  worldTransform(); for (const t of G.tele) if (t.shape === 'od') odTeleEdge(t, 0.5); screenTransform();
}
function odTeleEdge(t, al) {
  const o = t.od; ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = `rgb(${OD_COL[o.col] || OD_COL.red})`; ctx.lineWidth = 0.1; ctx.beginPath();
  if (o.s === 'c') ctx.arc(o.x, o.y, o.r, 0, 7); else if (o.s === 'r') { ctx.arc(o.x, o.y, o.r, 0, 7); ctx.moveTo(o.x + o.r0, o.y); ctx.arc(o.x, o.y, o.r0, 0, 7); } else if (o.s === 'l') { ctx.translate(o.x, o.y); ctx.rotate(o.a); ctx.rect(0, -o.w / 2, o.len, o.w); } else if (o.s === 'k') { ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, o.len, o.a - o.arc / 2, o.a + o.arc / 2); ctx.closePath(); }
  ctx.stroke(); ctx.restore();
}
HB_GLOBAL.top.push(odTop2);

function odPartBars(O, x0, y, w) {   // 까마귀 체력 (오딘 막대 아래 작은 막대 둘)
  const L = (O.form === 'raven' && O.rv) || []; const bw = Math.min(200, w * 0.38);
  L.forEach((r, i) => {
    const x = i ? x0 + w - bw : x0, k = r.dead ? 0 : Math.max(0, r.hp / r.maxHp); ctx.save(); ctx.globalAlpha = r.dead ? 0.45 : 1; ctx.fillStyle = 'rgba(8,8,16,.8)'; ctx.fillRect(x - 2, y - 2, bw + 4, 12);
    ctx.fillStyle = i ? '#7f8ff0' : '#d8503f'; ctx.fillRect(x, y, bw * k, 8); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x, y, bw * k, 2.5);
    ctx.font = '800 11px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(r.d.name + (r.dead ? '' : ' x' + Math.ceil(k * OD1.RV_LINES)), x + bw / 2, y + 8, '#fff', 3); ctx.restore();
  });
}

// 보스 체력 막대 옆 [주신의 위엄] (DOM)
function odMajHud() {
  let el = document.getElementById('odMaj'); const bt = G.bossTarget, O = odS();
  if (!odNew(O) || !bt || bt.dead || (bt.type !== 'odin1' && bt.type !== 'odin2') || O.fall) { if (el) el.style.display = 'none'; return; }
  if (!el) { const nm = document.getElementById('bossName'); if (!nm || !nm.parentNode) return; el = document.createElement('span'); el.id = 'odMaj'; el.innerHTML = '<img alt=""><b></b>'; nm.parentNode.insertBefore(el, nm.nextSibling); }
  el.style.display = 'inline-flex'; const s = O.ph === 2 ? 'od_majesty2' : 'od_majesty'; if (el.dataset.k !== s) { el.dataset.k = s; el.firstChild.src = 'media/icons/' + s + '.webp'; }
  const t = String(O.maj); if (el.lastChild.textContent !== t) { el.lastChild.textContent = t; el.title = `[주신의 위엄] ${O.maj}스택 — 오딘이 받는 피해 −${O.maj * 5}%`; } el.classList.toggle('brk', O.majFx > 0);
}
