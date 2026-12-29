// ===== 영웅 연대기 — 진 종막 최종 보스 오딘 (팀원 C · v0.59) =====
// 기획: docs/오딘_기획안.md 전부 + docs/아스가르드_기획안.md 7장. 판은 asgard.js(맵 · 제한 시간 · 엔딩) + hard_boss.js(HB 훅).
// 원칙(v0.58 결정): 게임 안 글자로 패턴 · 정산을 설명하지 않는다. 경고는 장판 · 빛 · 소리 · 오딘의 짧은 대사뿐. (게이지 막대 · 이름은 보여 줌)
//
// v0.98 · v0.99 리메이크: 1페이즈는 hb_od1.js · 2페이즈는 hb_od2.js. 여기는 두 페이즈가 함께 쓰는 바탕 (수치 · 장판 · 피해 · 소환물 · 몸 그림 · 게이지 막대)과 1페이즈가 이어 쓰는 옛 패턴 몇 가지.
// 오딘의 장판은 shape 'od' (엔진의 명중 판정 · 그림을 타지 않고 여기서 판정 · 그림) — 보호막 · 꿰뚫어 봄 · 게이지를 한곳에서 처리하려고.

// ---------- 수치 ----------
const OD = {
  // 운명의 실 게이지
  RATE: 1, HIT: 4,
  // 패턴 간격 · 분노
  CD1: [3.0, 4.2], CD2: [2.8, 3.8], ENRAGE: 0.3, MELEE_R: 2.8, WALK: 0.9,
  // 1페이즈 무대
  R1: 18,
  SPEAR_AIM: 1.5, SPEAR_LOCK: 0.35, SPEAR_SPD: 22, SPEAR_LEN: 44, SPEAR_PCT: 0.35, STONE_R: 1.05, DOWN_T: 1.4,
  RING_DROP: 0.8, RING_DOT: 0.25, RING_BOOM: 2.0,
  EYE_T: 1.1, EYE_ARC: 100, EYE_LEN: 13, EYE_MULT: 1.0, PIERCE_T: 5, PIERCE_MUL: 1.3,
  SUMMON_MAX: 5,
  GJ_SAFE: 3.2, GJ_BOLT: 3, GJ_BOLT_PCT: 0.12, GJ_MIN_RUNES: 2, HORSE_W: 2.6,   // 정산 「궁니르 심판」
  // 떨어지는 왕
  FALL_T: 3.2,
  JAW_DELAY: 1.7, JAW_MULT: 2.6,
  GROG_MUL: 1.5,
};
const OD_COL = { red: '235,30,30', yellow: '255,200,0', blue: '40,120,255', gold: '255,214,90', violet: '150,40,235', silver: '215,228,245' };
const OD_THREAD = [['#ffd84d', '255,216,77'], ['#e6eef8', '230,238,248'], ['#ff4a4a', '255,74,74']];   // 금 · 은 · 붉은 실

// ---------- 몬스터 ----------
asDefine({   // 오딘 본체는 hb_od1.js (odin1) · hb_od2.js (odin2)
  sleipnir: { name: '슬레이프니르', kind: 'mob', power: 320, noXp: true, loot: [], shape: 'dog', color: '#e8e2d2', glow: '#fff3c0', size: 1, spd: 0, atk: 0 },
  fenrir: { name: '펜리르의 그림자 아가리', kind: 'mob', power: 320, noXp: true, loot: [], shape: 'dog', color: '#140c12', glow: '#ff3a3a', size: 1, spd: 0, atk: 0 },
  // 발할라의 부름 — 오딘이 부르는 에인헤랴르 (그림은 에인헤랴르 것, 체력 낮음, 경험치 · 전리품 없음)
  od_spear: { name: '부름받은 에인헤랴르', kind: 'mob', power: 320, hpX: 0.3, atkX: 0.9, art: 'einherjar_spear', spd: 2.6, color: '#c9a24a', weapon: 'sword', noXp: true, loot: [] },
  od_bow: { name: '부름받은 에인헤랴르', kind: 'mob', power: 320, hpX: 0.25, atkX: 0.9, art: 'einherjar_bow', spd: 2.3, color: '#c9a24a', ranged: 6, proj: '#ffe27a', noXp: true, loot: [] },
  // 정산 소품 (hb_ 로 시작 + still → 쓰러져도 보상 없음)
  hb_odthread: { name: '운명의 실', kind: 'mob', still: true, noXp: true, hp: 3, atk: 0, def: 0, size: 1.1, shape: 'slime', color: '#ffd84d', loot: [] },
  hb_oddenial: { name: '부정의 실', kind: 'mob', still: true, noXp: true, hp: 3, atk: 0, def: 0, size: 1.1, shape: 'slime', color: '#6a2a9a', loot: [] },
});
const OD_ACTOR_SC = { sleipnir: 2.2, fenrir: 3.4 };

// ---------- 도우미 ----------
function odS() { return G.hb && G.hb.od; }
function odBoss() { return G.mobs.find(o => (o.type === 'odin1' || o.type === 'odin2') && !o.dead) || null; }
function odSay(face, txt) { toast(faceTag(face) + txt, 'boss', 3000); }
function odShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function odStat(k) { const O = odS(); if (O) O.stat[k] = (O.stat[k] || 0) + 1; }
function odFree(x, y) { return !G.map.isBlocked(x, y); }
function odSpotNear(x, y, r, minD, avoid) {   // 무대 안 빈자리 (다른 자리와 minD 이상 떨어지게)
  const O = odS(), c = [O.cx, O.cy], R = odStageR() - 1;
  for (let k = 0; k < 60; k++) {
    const a = Math.random() * 6.283, rr = Math.random() * r, q = [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
    if (Math.hypot(q[0] - c[0], q[1] - c[1]) > R || !odFree(q[0], q[1])) continue;
    if (avoid && avoid.some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < minD)) continue;
    return q;
  }
  return [x, y];
}
function odStageR() { const O = odS(); return O ? (O.ph === 1 ? OD.R1 : O.R) : 16; }
function odAliveSummons() { return G.mobs.filter(o => !o.dead && (o.type === 'od_spear' || o.type === 'od_bow')); }

// 장판 ('od' 모양: c 원 · l 줄 · k 부채꼴 · h 반쪽 · s 룬 밖 전부)
function odTele(m, o) {
  const t = { tk: 'od', shape: 'od', od: o, x: o.x, y: o.y, delay: o.delay, onHit: (q) => { if (!PS.dead && odCovers(q, PS.x, PS.y)) odHurt(m, o.hit, !o.noGauge); if (o.fx) o.fx(q); } };
  tele(t);
  return t;
}
function odCovers(t, x, y, mg) {
  const o = t.od; mg = mg == null ? 0.2 : mg;
  if (o.s === 'c') return Math.hypot(x - o.x, y - o.y) <= o.r + mg;
  if (o.s === 'l') { const rx = x - o.x, ry = y - o.y, al = rx * Math.cos(o.a) + ry * Math.sin(o.a), pp = Math.abs(-rx * Math.sin(o.a) + ry * Math.cos(o.a)); return al > -0.5 && al < o.len && pp < o.w / 2 + mg; }
  if (o.s === 'k') return coneHit({ x: o.x, y: o.y, a: o.a, arc: o.arc, len: o.len + mg }, x, y);
  if (o.s === 'r') { const d = Math.hypot(x - o.x, y - o.y); return d > o.r0 - mg * 0.5 && d < o.r + mg; }
  if (o.s === 'h') return (x - o.x) * o.nx + (y - o.y) * o.ny > -mg && Math.hypot(x - o.x, y - o.y) < o.r;
  if (o.s === 's') return Math.hypot(x - o.x, y - o.y) < o.r && !odSafe(x, y);
  return false;
}
// 오딘의 공격이 나에게: h = { mult(공격력 배수) | pct(최대 HP 비율, 방어 무시), cc: 'red'|'yellow', down, pierce, magic }
function odHurt(m, h, pat) {
  const O = odS(); if (!h || PS.dead || !P) return;
  if (O && !h.pct) { if (G.time - (O.hurtAt ?? -9) < OD1.HURT_GAP) return; O.hurtAt = G.time; }   // v1.00: 겹친 장판에 한꺼번에 여러 대 맞지 않음
  if (O && O.shield) {   // 스쿨드의 실 보호막: 다음 공격 하나
    O.shield = false; sfx('guard'); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.6, col: '#e8f0ff', max: 0.5 }); addPx('poof', PS.x, PS.y, { sc: 1.2 }); odStat('shieldUsed'); return;
  }
  const mul = O && O.pierce > 0 ? OD.PIERCE_MUL : 1;
  let r;
  if (h.pct) trueHurt(P.d.maxHp * h.pct * mul, h.col || '#ffd27a');
  else if (m) {   // v1.00: 방어가 아무리 높아도 한 대가 최대 HP 의 6% × 배율은 되게 (피해 감소 · 방패 · 보호막은 그대로 먹음)
    const need = P.d.maxHp * OD1.HURT_MIN * h.mult, def = (h.magic ? P.d.mdef : P.d.def) * nmcDefMul(), k = defTaken(1, def, m.lv); r = hurtPlayer(Math.max(m.atk * h.mult, need / k) * mul, !!h.magic, m);
  }
  if (r === 'guard' || PS.dead) return;
  if (h.cc) applyTeleCC({ tk: h.cc });
  if (h.down && !ccImmune('stagger')) { PS.cc = { k: 'stagger', t: OD.DOWN_T, max: OD.DOWN_T }; PS.target = null; }
  if (O && O.v2) { if (h.bleed) odDebuff('bleed'); if (h.blind) odDebuff('blind'); if (h.phys && (O.form === 'rage' || O.ph === 2)) odDebuff('bent'); }
  if (h.pierce && O) { O.pierce = OD.PIERCE_T; sfx('ice'); }
  if (pat) odGauge(OD.HIT);
  if (O) O.stat.hurt = (O.stat.hurt || 0) + 1;
}
function odKillPlayer() { if (PS.dead || !P) return; G.shake = 16; sfx('boom'); trueHurt(P.hp + P.d.maxHp * 10, '#ff3030'); }
function odGauge(v) { const O = odS(); if (!O || O.set || O.fall || O.bound || O.ph === 0) return; O.g = Math.max(Math.min(0, O.g), Math.min(100, O.g + v)); }   // v0.70: 풀린 룬 유예(음수)는 지키며 더함
function odGroggy(m, t) {
  m.odGrog = Math.max(m.odGrog || 0, t); m.odGrogMax = m.odGrog; m.wind = 0; m.odPose = null;
  addText(m.x, m.y - 1.8, '…!', '#ffe27a', true); G.shake = Math.max(G.shake, 8); sfx('boom'); addPx('quake', m.x, m.y, { sc: 1.8 });
  odStat('groggy');
}
function odSafe(x, y) { const O = odS(); return !!O && O.runes.some((q, i) => O.lit[i] && Math.hypot(x - q[0], y - q[1]) < OD.GJ_SAFE); }
function odDps(m) {   // 결계 · 부정의 실 체력의 바탕: 지금까지 오딘에게 준 초당 피해 (없으면 능력치로 어림)
  const O = odS(), mag = CLASSES[P.cls] && CLASSES[P.cls].type === 'mag';
  const fb = (mag ? P.d.matk : P.d.atk) * 1.6 * (1 + (P.d.bossDmg || 0)) * (1 + P.d.crit * (P.d.critDmg - 1)) * 60 / (60 + m.def * (1 - P.d.pen));
  const meas = O && O.dmgT > 15 ? O.dmgSum / O.dmgT : 0;
  return meas > 0 ? clamp(meas, fb * 0.4, fb * 4) : fb;
}

// ---------- 소환물 (달려드는 슬레이프니르 · 펜리르의 아가리) — 맞지 않음 · 보상 없음 ----------
function odActor(type, x, y, life) {
  const a = spawnMob(type, x, y, null, false); a.hp = 0; a.maxHp = 1; a.size = 0.05; a.odSc = OD_ACTOR_SC[type] || 1; a.odLife = life || 5; a.aggro = true; a.face = Math.atan2(PS.y - y, PS.x - x);
  addPx('poof', x, y, { sc: 1.2 }); odStat('actor_' + type); return a;
}
function odGone(a) { if (!a || a.dead) return; a.dead = true; addPx('poof', a.x, a.y, { sc: 1.1 }); }
const OD_ACTOR_HB = {
  tick(a, dt) {
    a.odLife -= dt; if (a.odLife <= 0) { odGone(a); return true; }
    const T = a.odTo; if (T) { const dx = T.x - a.x, dy = T.y - a.y, d = Math.hypot(dx, dy); if (d > 0.05) { const s = Math.min(d, T.spd * dt); a.x += dx / d * s; a.y += dy / d * s; a.face = Math.atan2(dy, dx); } else if (T.end) odGone(a); }
    a.anim += dt; return true;
  },
  dmgIn() { return 0; },
  draw(a) {
    const [sx, sy] = W2S(a.x, a.y), s = a.odSc * (G.map.mobScale || 1);
    ctx.save(); if (a.odAlpha != null) ctx.globalAlpha = a.odAlpha;
    shadow(sx, sy, 16 * s); const sv = a.size; a.size = a.odSc; drawMobBody(a, sx, sy, s, a.d); a.size = sv;
    ctx.restore(); return true;
  },
};
HB.sleipnir = OD_ACTOR_HB; HB.fenrir = OD_ACTOR_HB;

// ---------- 1페이즈 짤패턴 ----------
function odGungnir(m, O) {   // 창을 뒤로 젖히고 창끝이 금빛 — 반드시 나를 향해. 룬석 · 벽 뒤에 숨어야 막힘
  O.lock = OD.SPEAR_AIM + 0.4; m.odPose = 'gungnir'; m.wind = OD.SPEAR_AIM; m.curPat = 'ring';
  O.aim = { t: OD.SPEAR_AIM, a: Math.atan2(PS.y - m.y, PS.x - m.x) }; sfx('sword_ring');
}
function odGungnirTick(m, O, dt) {
  const A = O.aim; if (!A) return;
  A.t -= dt; if (A.t > OD.SPEAR_LOCK) A.a = Math.atan2(PS.y - m.y, PS.x - m.x);
  if (A.t <= 0) { O.aim = null; m.odPose = null; O.spears.push({ x: m.x, y: m.y, a: A.a, d: 0 }); sfx('spear_fall'); sfx('whoosh'); }
}
function odSpearTick(m, O, dt) {
  for (const s of O.spears) {
    const step = OD.SPEAR_SPD * dt, n = Math.ceil(step / 0.25);
    for (let i = 0; i < n && !s.gone; i++) {
      s.x += Math.cos(s.a) * step / n; s.y += Math.sin(s.a) * step / n; s.d += step / n;
      if (s.d > 1.5 && (G.map.isBlocked(s.x, s.y) || O.runes.some(q => Math.hypot(q[0] - s.x, q[1] - s.y) < OD.STONE_R))) { s.gone = true; addPx('hit', s.x, s.y, { h: 30, sc: 1.4 }); sfx('sword_ring'); G.shake = Math.max(G.shake, 4); odStat('spearBlocked'); break; }
      if (!PS.dead && Math.hypot(PS.x - s.x, PS.y - s.y) < 0.6) { s.gone = true; odHurt(m, { pct: OD.SPEAR_PCT, down: true, col: '#ffd84d' }, true); addPx('crit', PS.x, PS.y, { h: 30, sc: 1.5 }); G.shake = 12; break; }
      if (s.d > OD.SPEAR_LEN) s.gone = true;
    }
  }
  O.spears = O.spears.filter(s => !s.gone);
}
function odPast(sec) { const O = odS(), H = O && O.hist; if (!H || !H.length) return [PS.x, PS.y]; const t = G.time - sec; let q = H[0]; for (const h of H) { if (h.t > t) break; q = h; } return [q.x, q.y]; }
function odDraupnir(m, O) {   // 황금 반지 — 3 · 6 · 9초에 불어나는 장판, 9초에 터짐
  O.lock = 0.9; m.wind = 0.7; m.curPat = 'ring';
  const x = PS.x, y = PS.y;
  odTele(m, { s: 'c', x, y, r: 1.1, delay: OD.RING_DROP, col: 'gold', hit: { mult: 1.2, cc: 'red' }, fx: () => {
    if (G.hb.od !== O) return; sfx('anchor_slam'); G.shake = Math.max(G.shake, 5); addPx('quake', x, y, { sc: 1.2 });
    O.rings.push({ x, y, t: 0, dot: 0, m });
  } });
  odStat('pat_draupnir');
}
function odRingZones(R) {   // [x, y, r] 목록 — 시간에 따라 불어남
  const out = [[R.x, R.y, R.t < 3 ? 1.4 : R.t < 6 ? 1.6 : 2.0]];
  if (R.t >= 3) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; out.push([R.x + Math.cos(a) * 3.4, R.y + Math.sin(a) * 3.4, R.t < 6 ? 1.15 : 1.6]); }
  if (R.t >= 6) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.6; out.push([R.x + Math.cos(a) * 6.6, R.y + Math.sin(a) * 6.6, 1.6]); }
  return out;
}
function odRingTick(O, dt) {
  for (const R of O.rings) {
    const was = R.t; R.t += dt;
    if ((was < 3 && R.t >= 3) || (was < 6 && R.t >= 6)) { sfx('anchor_slam'); addFx({ k: 'ring', x: R.x, y: R.y, r: R.t < 6 ? 4.6 : 8, col: '#ffd84d', max: 0.5 }); }
    if (was < 7.8 && R.t >= 7.8) for (const z of odRingZones(R)) odTele(R.m, { s: 'c', x: z[0], y: z[1], r: z[2], delay: 1.2, col: 'gold', hit: { mult: OD.RING_BOOM, cc: 'yellow' }, fx: (t) => addPx('boom', t.x, t.y, { sc: 1.1 }) });
    R.dot -= dt;
    if (R.dot <= 0 && !PS.dead && odRingZones(R).some(z => Math.hypot(PS.x - z[0], PS.y - z[1]) < z[2])) { R.dot = 0.5; odHurt(R.m, { mult: OD.RING_DOT }, false); }
    if (R.t >= 9.1) R.gone = true;
  }
  O.rings = O.rings.filter(R => !R.gone);
}
function odMimir(m, O) {   // 외눈이 푸르게 번쩍 — 부채꼴 시선, 맞으면 꿰뚫어 봄(받는 피해 +30%)
  O.lock = OD.EYE_T + 0.3; m.wind = OD.EYE_T; m.curPat = 'ring'; m.odEye = OD.EYE_T + 0.3; sfx('lantern_light');
  const a = Math.atan2(PS.y - m.y, PS.x - m.x);
  odTele(m, { s: 'k', x: m.x, y: m.y, a, arc: OD.EYE_ARC * Math.PI / 180, len: OD.EYE_LEN, delay: OD.EYE_T, col: 'blue', hit: { mult: OD.EYE_MULT, pierce: true, magic: true }, fx: () => { sfx('zap'); } });
  odStat('pat_mimir');
}
function odValhalla(m, O) {   // 뿔나팔 짧게 — 에인헤랴르 2~3기
  O.lock = 1.0; m.wind = 0.8; m.curPat = 'ring'; sfx('hermod_horn');
  const n = 2 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const q = odSpotNear(m.x, m.y, 3.5, 1.2, []); const e = spawnMob(Math.random() < 0.5 ? 'od_spear' : 'od_bow', q[0], q[1], null, false);
    e.aggro = true; e.revived = true; e.odBorn = G.time; addPx('poof', q[0], q[1], { sc: 1.4 });
  }
  odStat('pat_valhalla');
}

// ---------- 2페이즈 짤패턴 ----------
function odJaw(m, O) {   // 무대 반쪽을 삼키는 턱 (화면 위 · 아래 · 왼쪽 · 오른쪽)
  O.lock = 2.2; m.wind = 1.2; m.curPat = 'slam';
  const N = [[-1, -1], [1, 1], [-1, 1], [1, -1]][Math.floor(Math.random() * 4)], l = Math.SQRT2, nx = N[0] / l, ny = N[1] / l;
  const R = Math.max(O.R, 8) + 2, j = odActor('fenrir', O.cx + nx * R * 0.55, O.cy + ny * R * 0.55, OD.JAW_DELAY + 0.7); j.face = Math.atan2(-ny, -nx); j.odAlpha = 0.85;
  sfx('hound_howl');
  odTele(m, { s: 'h', x: O.cx, y: O.cy, nx, ny, r: 40, delay: OD.JAW_DELAY, col: 'red', hit: { mult: OD.JAW_MULT, cc: 'yellow' }, fx: () => { sfx('wolf'); G.shake = Math.max(G.shake, 12); addPx('quake', j.x, j.y, { sc: 2.2 }); } });
  odStat('pat_jaw');
}
// ---------- 떨어지는 왕 (1 → 2페이즈) ----------
function odStartFall(m) {
  const O = odS(); if (!O || O.fall) return;
  O.fall = { t: 0 }; O.set = null; O.aim = null; O.spears = []; O.rings = [];
  G.tele = []; G.projs = []; G.delayed = [];
  for (const o of G.mobs) if (!o.dead && o !== m && (o.type === 'od_spear' || o.type === 'od_bow' || o.type === 'sleipnir' || o.type === 'hb_odthread' || o.d.odPart)) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.2 }); }
  if (m) { m.odPose = null; m.odMv = null; m.odLift = 0; m.odPoseD = 0; m.odGrog = 0; m.wind = 0; m.poison = null; m.burn = null; }
  odSay('odin_2', '오딘: "예언은… 바뀌지 않는다…"'); sfx('giant_wake'); G.shake = 14; odStat('fall');
}
function odFallTick(dt) {
  const O = odS(), F = O && O.fall; if (!F) return;
  F.t += dt; G.shake = Math.max(G.shake, 4 + F.t * 4);
  if (F.t > 1 && !F.s1) { F.s1 = true; sfx('boom'); addPx('quake', O.cx, O.cy, { sc: 2.4 }); }
  if (F.t > 2.2 && !F.s2) { F.s2 = true; sfx('darkness'); }
  if (F.t >= OD.FALL_T && !F.done) { F.done = true; asGoto('as_root'); }
}

function odSettleWarn() { sfx('warn'); if (typeof mythFire === 'function') mythFire('bossWarn', { dur: 4 }); }   // 에기스햘름: 정산 시작 신호

// ---------- 오딘 본체 ----------
function odInit(m) {
  const ph = m.type === 'odin1' ? 1 : 2;
  const c = asPt('center') || [m.x, m.y];
  let runes = ph === 1 ? asPts('rune', 8) : [];
  if (ph === 1 && runes.length < 8) { runes = []; for (let i = 0; i < 8; i++) runes.push([c[0] + Math.cos(i * Math.PI / 4) * 14, c[1] + Math.sin(i * Math.PI / 4) * 14]); }
  const near = (a) => { let b = runes[0], bd = 1e9; for (const q of runes) { const [sx, sy] = [q[0] - q[1] - (c[0] - c[1]), q[0] + q[1] - (c[0] + c[1])]; const d = (sx - a[0]) ** 2 + (sy - a[1]) ** 2; if (d < bd) { bd = d; b = q; } } return b; };
  const inward = (q) => { const dx = c[0] - q[0], dy = c[1] - q[1], l = Math.hypot(dx, dy) || 1; return [q[0] + dx / l * 2.6, q[1] + dy / l * 2.6]; };
  const anch = ph === 1 ? [near([-40, 0]), near([0, 40]), near([40, 0])].map(inward) : [];   // 화면 왼쪽 · 아래 · 오른쪽 룬석 앞 = 금 · 은 · 붉은 실
  G.hb.od = { ph, cx: c[0], cy: c[1], g: 0, set: null, lock: 1.5, patCd: 2.5, meleeCd: 1, pierce: 0, shield: false,
    runes, lit: runes.map(() => true), anch, spears: [], aim: null, rings: [],
    R: OD.R1, hist: [], histT: 0, dmgSum: 0, dmgT: 0, fall: null, bound: false, said: false, stat: {} };
  if (typeof hlKnotGrace === 'function') G.hb.od.g = -hlKnotGrace() * OD.RATE;   // v0.70 헬 · 풀린 룬: 페이즈 시작 때 시간 몫 유예 3초 × n (hell_end.js)
  if (typeof MOB_SPR !== 'undefined') { for (const [k, h] of [['odin1', 66], ['odin2', 64], ['sleipnir', 70], ['fenrir', 80]]) if (!MOB_SPR[k] && MOB_ART[k + '_base']) MOB_SPR[k] = { h, hover: 0 }; }   // 원화가 들어왔는데 크기 표가 아직 없으면
}

// 정산 소품: 운명의 실(3번 때림) · 부정의 실(체력)
HB.hb_odthread = {
  dmgIn() { return 1; },
  draw(p) {   // 실 매듭 한 가닥 (금 · 은 · 붉은) + 맞은 횟수 구슬
    const [sx, sy] = W2S(p.x, p.y), C = OD_THREAD[p.odIdx] || OD_THREAD[0];
    ctx.save();
    odMark(sx, sy, 28, C[0], 0.5 + 0.5 * Math.sin(G.time * 6 + p.odIdx));
    ctx.globalAlpha = 1; ctx.lineCap = 'round';
    const sh = p.odHits ? Math.sin(G.time * 50) * p.odHits : 0;
    const strand = () => { for (const o of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(sx + o, sy); ctx.bezierCurveTo(sx + o - 10 + sh, sy - 22, sx + o + 10 - sh, sy - 44, sx + o * 0.4, sy - 66); ctx.stroke(); } };
    ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 7; strand(); ctx.shadowColor = C[0]; ctx.shadowBlur = 14; ctx.strokeStyle = C[0]; ctx.lineWidth = 4; strand();
    ctx.shadowBlur = 0;
    for (let i = 0; i < OD1.GJ_HITS; i++) { ctx.fillStyle = i < p.odHits ? C[0] : 'rgba(30,20,10,.7)'; ctx.beginPath(); ctx.arc(sx + (i - 1) * 12, sy - 78, 4.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.restore(); return true;
  },
};
HB.hb_oddenial = {
  kill(p) { sfx('thread_unravel'); addFx({ k: 'ring', x: p.x, y: p.y, r: 1.8, col: '#c86bff', max: 0.6 }); odStat('denialCut'); },
  draw(p) {
    const [sx, sy] = W2S(p.x, p.y); const img = asProp('ag_denial');
    ctx.save(); odMark(sx, sy, 26, '#d08bff', 0.5 + 0.5 * Math.sin(G.time * 5 + p.odIdx));
    ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 8; if (img) ctx.drawImage(img, sx - 29, sy - 84, 58, 84); else { ctx.strokeStyle = '#b070ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 60); ctx.stroke(); } ctx.shadowBlur = 0;
    const w = 50, y = sy - 94; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(sx - w / 2 - 1, y - 1, w + 2, 6); ctx.fillStyle = '#c86bff'; ctx.fillRect(sx - w / 2, y, w * Math.max(0, p.hp / p.maxHp), 4);
    ctx.restore(); return true;
  },
};

// ---------- 그리기: 오딘 몸 (자세 · 뛰어오름 · 휘청임) ----------
function odPoseOf(m) { if (m.odPose) return m.odPose; return m.odArt ? 'idle' : null; }
function odDrawPose(m, pose) {   // 원화에 그 자세가 있으면 (odin1: gungnir · loom / odin2: hang)
  if (typeof MOB_ART === 'undefined' || typeof MOB_SPR === 'undefined') return false;
  const ak = m.odArt || mobArtKey(m), cfg = MOB_SPR[ak]; if (!cfg || !MOB_ART[ak + '_base']) return false;
  if (pose === 'gungnir' && !MOB_ART[ak + '_gungnir_front']) pose = 'sp';   // 원화 쪽 이름은 odin1_sp (궁니르)
  const nm = ak + '_' + pose + '_' + heroDir(m.face), M = MOB_ART[nm]; if (!M) return false; const im = mobImg(nm); if (!im.complete || !im.naturalWidth) return false;
  const [sx, sy] = W2S(m.x, m.y), s = m.size * (G.map.mobScale || 1), k = cfg.h * s / MOB_ART[ak + '_base'] * (M.fs || 1);
  if (m._odPose !== pose) { m._odPose = pose; m._odPs = G.time; }
  ctx.save(); ctx.translate(sx, sy); if (m.d.glow) { ctx.shadowColor = m.d.glow; ctx.shadowBlur = 16; }
  const put = () => { if (M.n) { const fi = m.odPoseD > 0 ? Math.min(M.n - 1, Math.floor((G.time - m._odPs) / m.odPoseD * M.n)) : Math.floor((G.time - m._odPs) * M.fps) % M.n; ctx.drawImage(im, fi * M.w, 0, M.w, M.h, -M.ax * k, -M.ay * k, M.w * k, M.h * k); } else ctx.drawImage(im, -M.ax * k, -M.ay * k, M.w * k, M.h * k); };
  put(); if (m.flash > 0) { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'lighter'; put(); }
  ctx.restore(); m._sprH = M.ay * k; return true;
}
function odDrawBoss(m) {
  const O = odS(); if (O && O.fall) { if (O.fall.t > 1.6) return true; }
  const pose = odPoseOf(m), grog = m.odGrog > 0;
  const fallK = O && O.fall ? O.fall.t / 1.6 : 0;
  if (!pose && !grog && !fallK && !(m.odLift > 0) && !(O && O.bound)) return false;
  const [sx, sy] = W2S(m.x, m.y);
  const lift = m.odLift || 0;
  if (lift > 0) { ctx.save(); ctx.globalAlpha = 0.5; shadow(sx, sy, 22); ctx.restore(); }
  ctx.save();
  ctx.translate(0, -lift);
  if (fallK) { ctx.globalAlpha = Math.max(0, 1 - fallK); ctx.translate(0, fallK * fallK * 160); }
  if (grog) { ctx.translate(sx, sy); ctx.rotate(Math.sin(G.time * 3) * 0.12); ctx.translate(-sx, -sy); }
  if (!(pose && odDrawPose(m, pose))) drawMob0(m);
  ctx.restore();
  if (grog) { ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const a = G.time * 3 + i * 2.1; ctx.fillText('✦', sx + Math.cos(a) * 24, sy - (m._sprH || 90) - 14 + Math.sin(a) * 6); } }
  if (O && O.bound) { ctx.save(); ctx.strokeStyle = 'rgba(232,240,255,.85)'; ctx.lineWidth = 2; const H = m._sprH || 110; for (let i = 0; i < 6; i++) { const y = sy - H * (0.14 + i * 0.12); ctx.beginPath(); ctx.ellipse(sx, y, H * 0.24, H * 0.07, Math.sin(G.time + i) * 0.2, 0, 7); ctx.stroke(); } ctx.restore(); }
  return true;
}

// ---------- 그리기: 바닥 (worldTransform) ----------
function odFloor() {
  const O = odS(); if (!O) return; const m = odBoss(); if (O.tl) od2DrawField(O);   // v0.99 2페이즈 발판 (hb_od2.js)
  // 1페이즈: 실 매듭(금 · 은 · 붉은 실 자리) · 날실 떨림 · 창 조준선 · 반지 · 금 간 바닥
  if (O.ph === 1) {
    O.anch.forEach((a, i) => { ctx.globalAlpha = 0.7; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 0.2; ctx.beginPath(); ctx.arc(a[0], a[1], 0.55, 0, 7); ctx.stroke(); ctx.globalAlpha = 0.6 + 0.25 * Math.sin(G.time * 2 + i); ctx.strokeStyle = OD_THREAD[i][0]; ctx.lineWidth = 0.11; ctx.beginPath(); ctx.arc(a[0], a[1], 0.55, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(a[0], a[1], 0.3, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; });
    if (O.aim && m) { ctx.save(); ctx.setLineDash([0.4, 0.3]); ctx.strokeStyle = O.aim.t < OD.SPEAR_LOCK ? 'rgba(255,90,40,.9)' : 'rgba(255,226,122,.7)'; ctx.lineWidth = 0.07; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + Math.cos(O.aim.a) * 30, m.y + Math.sin(O.aim.a) * 30); ctx.stroke(); ctx.restore(); }
    if (O.fall) { const k = Math.min(1, O.fall.t / 2); ctx.save(); ctx.strokeStyle = 'rgba(20,10,0,.85)'; ctx.lineWidth = 0.18; for (let i = 0; i < 14; i++) { let a = i * 0.449 + 0.3, x = O.cx, y = O.cy; ctx.beginPath(); ctx.moveTo(x, y); for (let s = 0; s < 8 * k; s++) { a += Math.sin(i * 7 + s * 3) * 0.35; x += Math.cos(a) * 2.4; y += Math.sin(a) * 2.4; ctx.lineTo(x, y); } ctx.stroke(); } if (O.fall.t > 1.2) { ctx.fillStyle = `rgba(0,0,0,${Math.min(0.85, (O.fall.t - 1.2) * 0.6)})`; ctx.beginPath(); ctx.arc(O.cx, O.cy, (O.fall.t - 1.2) * 12, 0, 7); ctx.fill(); } ctx.restore(); }
  }
  for (const R of O.rings) for (const z of odRingZones(R)) { const g = ctx.createRadialGradient(z[0], z[1], 0, z[0], z[1], z[2]); g.addColorStop(0, 'rgba(255,230,120,.55)'); g.addColorStop(0.75, 'rgba(255,190,40,.4)'); g.addColorStop(1, 'rgba(200,140,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(z[0], z[1], z[2], 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 0.18; ctx.beginPath(); ctx.arc(z[0], z[1], z[2], 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(255,215,90,1)'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(z[0], z[1], z[2] * 0.82, 0, 7); ctx.stroke(); }
  // 오딘의 장판
  for (const t of G.tele) if (t.shape === 'od') odDrawTele(t);
  screenTransform(); odStones(); worldTransform();
}
function odStones() {   // 룬석 (1페이즈: 창을 막는 돌. 궁니르 심판 때 하나씩 꺼짐) — 바닥 층에 화면 좌표로
  const O = odS(); if (!O || O.ph !== 1) return; const img = asProp('ag_runestone_p');
    O.runes.forEach((q, i) => {
      const [x, y] = W2S(q[0], q[1]); if (x < -80 || x > CW + 80 || y < -120 || y > CH + 80) return;
      const lit = O.lit[i]; odMark(x, y, 30, lit ? '#bfeaff' : '#55606a', lit ? 0.5 + 0.5 * Math.sin(G.time * 3 + i) : 0); ctx.save(); if (!lit) ctx.filter = 'grayscale(1) brightness(0.45)'; else { ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 8; }
      if (img) ctx.drawImage(img, x - 32, y - 76, 64, 81); else { ctx.fillStyle = '#6a7a8a'; ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x - 10, y - 46); ctx.lineTo(x + 10, y - 50); ctx.lineTo(x + 14, y); ctx.fill(); }
      ctx.filter = 'none'; ctx.shadowBlur = 0; if (lit && O.set && O.set.k === 'gj2') { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(G.time * 4 + i); ctx.fillStyle = '#bfeaff'; ctx.beginPath(); ctx.arc(x, y - 44, 9, 0, 7); ctx.fill(); }
      ctx.restore();
    });
}
function odMark(sx, sy, rx, col, pulse) {   // v0.65.2 기믹 오브젝트가 맵 바닥에 묻히지 않게: 어두운 받침 + 굵은 밝은 테두리
  const k = pulse == null ? 1 : pulse; ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.ellipse(sx, sy, rx * 1.15, rx * 0.5, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.beginPath(); ctx.ellipse(sx, sy, rx, rx * 0.42, 0, 0, 7); ctx.stroke();
  ctx.globalAlpha = 0.65 + 0.35 * k; ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.lineWidth = 3; ctx.strokeStyle = col; ctx.stroke();
  ctx.restore();
}
function odDrawTele(t) {
  const o = t.od, k = 1 - t.t / t.max, C = OD_COL[o.col] || OD_COL.red;
  const edge = () => { ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 0.24; ctx.stroke(); ctx.strokeStyle = `rgba(${C},1)`; ctx.lineWidth = 0.12; ctx.stroke(); };
  ctx.fillStyle = `rgba(${C},.44)`;
  if (o.s === 'c') { ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fill(); edge(); ctx.fillStyle = `rgba(${C},.6)`; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * k, 0, 7); ctx.fill(); }
  else if (o.s === 'l') { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a); ctx.beginPath(); ctx.rect(0, -o.w / 2, o.len, o.w); ctx.fill(); edge(); ctx.fillStyle = `rgba(${C},.6)`; ctx.fillRect(0, -o.w / 2, o.len * k, o.w); ctx.restore(); }
  else if (o.s === 'r') { const q = o.r0 + (o.r - o.r0) * k; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.arc(o.x, o.y, o.r0, 0, 7, true); ctx.fill('evenodd'); edge(); ctx.fillStyle = `rgba(${C},.6)`; ctx.beginPath(); ctx.arc(o.x, o.y, q, 0, 7); ctx.arc(o.x, o.y, o.r0, 0, 7, true); ctx.fill('evenodd'); }
  else if (o.s === 'k') { ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, o.len, o.a - o.arc / 2, o.a + o.arc / 2); ctx.closePath(); ctx.fill(); edge(); ctx.fillStyle = `rgba(${C},.6)`; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, o.len * k, o.a - o.arc / 2, o.a + o.arc / 2); ctx.closePath(); ctx.fill(); }
  else if (o.s === 'h') {
    const L = odStageR() + 8; ctx.save(); ctx.beginPath(); if (G.map.id === 'as_root') ctx.rect(OD2.X0, OD2.Y0, OD2.N, OD2.N); else ctx.arc(o.x, o.y, L, 0, 7); ctx.clip(); ctx.translate(o.x, o.y); ctx.rotate(Math.atan2(o.ny, o.nx));
    ctx.fillStyle = `rgba(20,4,8,${0.35 + 0.35 * k})`; ctx.fillRect(0, -L, L, 2 * L); ctx.fillStyle = `rgba(${C},.35)`; ctx.fillRect(0, -L, L * k, 2 * L);
    ctx.fillStyle = `rgba(240,230,220,${0.5 + 0.4 * k})`; for (let y = -L; y < L; y += 1.1) { const h = 0.5 + k * 1.2 + 0.2 * Math.sin(y * 3); ctx.beginPath(); ctx.moveTo(0.05, y); ctx.lineTo(-h, y + 0.45); ctx.lineTo(0.05, y + 0.9); ctx.fill(); }
    ctx.restore();
  } else if (o.s === 's') {
    const O = odS(); ctx.save(); ctx.beginPath(); ctx.arc(o.x, o.y, OD.R1 + 4, 0, 7);
    O.runes.forEach((q, i) => { if (O.lit[i]) { ctx.moveTo(q[0] + OD.GJ_SAFE, q[1]); ctx.arc(q[0], q[1], OD.GJ_SAFE, 0, 7, true); } });
    ctx.fillStyle = `rgba(${C},${0.12 + 0.3 * k})`; ctx.fill('evenodd'); ctx.restore();
  }
}

// ---------- 그리기: 화면 위 (screenTransform) ----------
function odTop() {
  const O = odS(); if (!O) return; const m = odBoss();
  // 떨어진 궁니르
  if (O.dropSpear) { const D = O.dropSpear; D.t += 1 / 60; const [x, y] = W2S(D.x, D.y), img2 = asProp('ag_gungnir'), h = Math.max(0, 200 - D.t * 600); if (D.t > 12) O.dropSpear = null; else { ctx.save(); ctx.translate(x, y - h); ctx.rotate(0.9); if (img2) ctx.drawImage(img2, -50, -12, 100, 24); else { ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(50, 0); ctx.stroke(); } ctx.restore(); } }
  // 날아가는 궁니르
  const drawSpear = (x, y, a, len) => { const [sx, sy] = W2S(x, y), [tx, ty] = W2S(x + Math.cos(a), y + Math.sin(a)); odSpearAt(sx, sy - 40, Math.atan2(ty - sy, tx - sx), len); };
  for (const s of O.spears) drawSpear(s.x, s.y, s.a, 56);
  // 창끝 금빛 · 외눈
  if (m && O.aim) { const [x, y0] = W2S(m.x, m.y), h = (m._sprH || 100) * 0.92, y = y0 + 10; const r = 8 + 6 * Math.sin(G.time * 20); const g = ctx.createRadialGradient(x + 26, y - h - 10, 0, x + 26, y - h - 10, r * 3); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.4, 'rgba(255,220,100,.8)'); g.addColorStop(1, 'rgba(255,200,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 26, y - h - 10, r * 3, 0, 7); ctx.fill(); }
  if (m && m.odEye > 0) { const [x, y] = W2S(m.x, m.y), h = (m._sprH || 100) - (m.odRise || 0) * 0; const g = ctx.createRadialGradient(x + 4, y - h * 0.88, 0, x + 4, y - h * 0.88, 26); g.addColorStop(0, 'rgba(230,250,255,1)'); g.addColorStop(0.35, 'rgba(90,170,255,.9)'); g.addColorStop(1, 'rgba(40,110,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 4, y - h * 0.88, 26, 0, 7); ctx.fill(); }
  // 나에게 붙은 것: 꿰뚫어 봄 · 실 보호막
  if (!PS.dead) {
    const [px, py] = W2S(PS.x, PS.y);
    if (O.pierce > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, O.pierce) * (0.7 + 0.3 * Math.sin(G.time * 9)); const g = ctx.createRadialGradient(px, py - 104, 0, px, py - 104, 14); g.addColorStop(0, '#eaffff'); g.addColorStop(0.5, '#4aa0ff'); g.addColorStop(1, 'rgba(40,110,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py - 104, 14, 9, 0, 0, 7); ctx.fill(); ctx.restore(); }
    if (O.shield) { ctx.save(); ctx.strokeStyle = 'rgba(235,242,255,.9)'; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(px, py - 30, 20, 34, G.time * 1.5 + i * 1.05, 0, 7); ctx.stroke(); } ctx.restore(); }
  }
  // 떨어지는 왕: 화면이 어두워짐
  if (O.fall && O.fall.t > 2) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, (O.fall.t - 2) / (OD.FALL_T - 2))})`; ctx.fillRect(0, 0, CW, CH); }
}
function odTopBoss(m) {   // 운명의 실 게이지 (보스 체력 막대 아래) · 결계 · 정산 시간 실
  const O = odS(); if (!O || O.fall || !m.aggro || m !== G.bossTarget && !(Math.hypot(m.x - PS.x, m.y - PS.y) < 22)) return;
  const w = Math.min(560, CW * 0.7), x0 = CW / 2 - w / 2;
  let y = bbY(85) + 10;
  if (O.set && O.set.bar != null) {   // 보라색 결계
    const S = O.set, k = Math.max(0, S.bar / S.barMax);
    ctx.fillStyle = 'rgba(10,0,20,.75)'; ctx.fillRect(x0 - 2, y - 2, w + 4, 9); ctx.fillStyle = '#9a3aff'; ctx.fillRect(x0, y, w * k, 5); ctx.fillStyle = 'rgba(230,200,255,.5)'; ctx.fillRect(x0, y, w * k, 1.5);
    y += 9;
  }
  const g = Math.max(0, O.g) / 100;   // v0.70: 풀린 룬 유예(안쪽 값 음수)는 화면에 0
  ctx.fillStyle = 'rgba(20,12,0,.75)'; ctx.fillRect(x0 - 2, y - 2, w + 4, 9);
  const grd = ctx.createLinearGradient(x0, 0, x0 + w, 0); grd.addColorStop(0, '#b8862a'); grd.addColorStop(0.5, '#ffd84d'); grd.addColorStop(1, '#fff3c0');
  ctx.fillStyle = grd; ctx.fillRect(x0, y, w * g, 5);
  ctx.strokeStyle = 'rgba(255,250,220,.6)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i <= w * g; i += 6) { ctx.moveTo(x0 + i, y + 1); ctx.lineTo(x0 + i + 4, y + 5); } ctx.stroke();
  OD1.G_AT.forEach((q, i) => { ctx.fillStyle = O.gk > i ? 'rgba(255,255,255,.25)' : '#fff6d0'; ctx.fillRect(x0 + w * q / 100 - 1, y - 3, 2, 12); });
  if (O.set) { const k = Math.max(0, O.set.t / O.set.max); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x0 + w / 2 - w / 2 * k, y + 7, w * k, 1.5); }
  if (g >= 0.9 && !O.set) { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(G.time * 10); ctx.fillStyle = '#fff'; ctx.fillRect(x0, y, w * g, 6); ctx.globalAlpha = 1; }
  odPartBars(O, x0, y + 13, w);
}

// ---------- 맵에 남는 것 (몬스터와 상관없이): 자취 기록 · 꿰뚫어 봄 · 떨어지는 왕 ----------
function odGlobalTick(dt) {
  const O = odS(); if (!O || !P) return;
  odFallTick(dt);
  O.histT -= dt; if (O.histT <= 0) { O.histT = 0.1; O.hist.push({ t: G.time, x: PS.x, y: PS.y, hp: P.hp }); while (O.hist.length && O.hist[0].t < G.time - 13) O.hist.shift(); }
  if (O.pierce > 0) O.pierce -= dt;
}
HB_GLOBAL.tick.push(odGlobalTick);
HB_GLOBAL.floor.push(odFloor);
HB_GLOBAL.top.push(odTop);

// v0.59 팀장: 오딘이 부르는 에인헤랴르는 에인헤랴르 원화를 씀
if (MONSTERS.od_spear && !MONSTERS.od_spear.art) MONSTERS.od_spear.art = 'einherjar_spear';
if (MONSTERS.od_bow && !MONSTERS.od_bow.art) MONSTERS.od_bow.art = 'einherjar_bow';
