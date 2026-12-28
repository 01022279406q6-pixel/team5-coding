// ===== 영웅 연대기 — 진 종막 최종 보스 오딘 (팀원 C · v0.59) =====
// 기획: docs/오딘_기획안.md 전부 + docs/아스가르드_기획안.md 7장. 판은 asgard.js(맵 · 제한 시간 · 엔딩) + hard_boss.js(HB 훅).
// 원칙(v0.58 결정): 게임 안 글자로 패턴 · 정산을 설명하지 않는다. 경고는 장판 · 빛 · 소리 · 오딘의 짧은 대사뿐. (게이지 막대 · 이름은 보여 줌)
//
// 1페이즈 odin1 「베틀의 왕. 주신, 오딘」 (as_loom)
//   짤패턴: 궁니르 투척 · 후긴과 무닌 · 슬레이프니르의 여덟 다리 · 드라우프니르 · 미미르의 눈 · 발할라의 부름
//   반정산(게이지 50) 「세 노른의 실」 / 풀정산(100) 「궁니르 심판」 / HP 0 → 「떨어지는 왕」 → asGoto('as_root')
// 2페이즈 odin2 「예언을 부정하는. 떨어진 자, 오딘」 (as_root) — 펜리르의 그림자가 무대를 조금씩 삼킴
//   짤패턴: 되감긴 일격 · 거부된 예언 · 펜리르의 아가리 · 아홉 밤의 매달림 · 실 없는 창 · 스쿨드의 목소리(따로 도는 시계)
//   반정산 「되감기」 / 풀정산 「예언을 부정하는 자」 / HP 8% 아래 「베틀의 붕괴」(30초 버티기) → 스쿨드의 실 → 처치 → asEnding()
// 오딘의 장판은 shape 'od' (엔진의 명중 판정 · 그림을 타지 않고 여기서 판정 · 그림) — 보호막 · 꿰뚫어 봄 · 게이지를 한곳에서 처리하려고.

// ---------- 수치 ----------
const OD = {
  // 운명의 실 게이지
  RATE: 1, HIT: 4, SEAL: 8, GROG_CUT: 3, OVER_MUL: 1.5, SUMMON_RATE: 0.5, SUMMON_GRACE: 8, RAVEN_FORCE: 38,
  // 패턴 간격 · 분노
  CD1: [3.0, 4.2], CD2: [2.8, 3.8], CD_COL: [1.3, 1.9], ENRAGE: 0.3, ENRAGE_CD: 0.8, MELEE_CD: 1.8, MELEE_R: 2.8, WALK: 0.9,
  // 1페이즈 무대
  R1: 18,
  SPEAR_AIM: 1.5, SPEAR_LOCK: 0.35, SPEAR_SPD: 22, SPEAR_LEN: 44, SPEAR_PCT: 0.35, STONE_R: 1.05, DOWN_T: 1.4,
  RAVEN_BACK: 2, RAVEN_R: 1.9, RAVEN_DELAY: 1.0, RAVEN_MULT: 1.6,
  HORSE_N: 4, HORSE_W: 2.6, HORSE_SHIM: 0.45, HORSE_GAP: 0.8, HORSE_TELE: 0.5, HORSE_MULT: 2.2,
  RING_DROP: 0.8, RING_DOT: 0.25, RING_BOOM: 2.0,
  EYE_T: 1.1, EYE_ARC: 100, EYE_LEN: 13, EYE_MULT: 1.0, PIERCE_T: 5, PIERCE_MUL: 1.3,
  SUMMON_MAX: 5,
  // 반정산 1 「세 노른의 실」
  NORN_T: 15, NORN_HITS: 3, NORN_SHUTTLE: 3.5, GROG_HALF: 6, BRAND_T: 30, BRAND_HP: 0.2, BRAND_DEATH: 2,
  // 풀정산 1 「궁니르 심판」
  GJ_T: 30, GJ_SEC: 25, GJ_SAFE: 3.2, GJ_MIN_RUNES: 2, GJ_BOLT: 3, GJ_BOLT_PCT: 0.12, GROG_GJ: 10, GJ_LIFT: 90,
  // 떨어지는 왕
  FALL_T: 3.2,
  // 2페이즈 무대 (펜리르의 그림자)
  R2: 18, R2_MIN: 8, R2_SHRINK: 0.05, R2_GROG: 2, R2_DOT: 0.04,
  ECHO_BACK: 3, ECHO_DELAY: 0.9, DENY_SEAL: 6, DENY_REPEAT: 2, JAW_DELAY: 1.7, JAW_MULT: 2.6,
  HANG_T: 9, HANG_N: 9, HANG_PCT: 0.08, HANG_R: 0.9, SHARD_N: 3, SHARD_T: 7, SHARD_SPD: 7.5, SHARD_MULT: 1.3,
  SKULD_EVERY: [14, 20], SKULD_T: 6, SKULD_R: 1.2,
  // 반정산 2 「되감기」
  RW_BACK: 10, RW_T: 7, RW_HOLD: 1, RW_R: 0.8,
  // 풀정산 2 「예언을 부정하는 자」
  DN_T: 40, DN_SEC: 20, DN_OUT: 1, DN_BITE: 0.5, DN_ONE: 0.6, GROG_DN: 12, DN_CR: 2.6, DN_CD: 4.6, DN_STRIKE: 6,
  // 베틀의 붕괴
  COL_AT: 0.08, COL_T: 30, COL_SKULD: 4, BOUND_MUL: 2, GROG_MUL: 1.5,
};
const OD_COL = { red: '235,30,30', yellow: '255,200,0', blue: '40,120,255', gold: '255,214,90', violet: '150,40,235', silver: '215,228,245' };
const OD_THREAD = [['#ffd84d', '255,216,77'], ['#e6eef8', '230,238,248'], ['#ff4a4a', '255,74,74']];   // 금 · 은 · 붉은 실

// ---------- 몬스터 ----------
asDefine({
  odin1: { name: '베틀의 왕. 주신, 오딘', kind: 'boss', power: 320, hpX: 1.31, atkX: 1.15, size: 2.3, shape: 'human', color: '#d8c79a', glow: '#ffe27a', spd: 2.4, weapon: 'sword',
    ai: 'pattern', pats: ['slam'], spPats: ['ring'], cd: OD.CD1, face: 'odin_1', enrageFace: 'odin_2', enrageAt: OD.ENRAGE, noRewind: true, loot: [] },
  odin2: { name: '예언을 부정하는. 떨어진 자, 오딘', kind: 'boss', power: 320, hpX: 1.57, atkX: 1.2, size: 2.3, shape: 'human', color: '#8a7a5a', glow: '#c8b27a', spd: 2.2, weapon: 'sword',
    ai: 'pattern', pats: ['slam'], spPats: ['ring'], cd: OD.CD2, face: 'odin_3', enrageAt: OD.ENRAGE, noRewind: true, loot: [] },
  ravens: { name: '후긴과 무닌', kind: 'mob', power: 320, noXp: true, loot: [], shape: 'bat', color: '#1c1c26', glow: '#9fb4ff', size: 1, spd: 0, atk: 0 },
  sleipnir: { name: '슬레이프니르', kind: 'mob', power: 320, noXp: true, loot: [], shape: 'dog', color: '#e8e2d2', glow: '#fff3c0', size: 1, spd: 0, atk: 0 },
  fenrir: { name: '펜리르의 그림자 아가리', kind: 'mob', power: 320, noXp: true, loot: [], shape: 'dog', color: '#140c12', glow: '#ff3a3a', size: 1, spd: 0, atk: 0 },
  // 발할라의 부름 — 오딘이 부르는 에인헤랴르 (그림은 에인헤랴르 것, 체력 낮음, 경험치 · 전리품 없음)
  od_spear: { name: '부름받은 에인헤랴르', kind: 'mob', power: 320, hpX: 0.3, atkX: 0.9, art: 'einherjar_spear', spd: 2.6, color: '#c9a24a', weapon: 'sword', noXp: true, loot: [] },
  od_bow: { name: '부름받은 에인헤랴르', kind: 'mob', power: 320, hpX: 0.25, atkX: 0.9, art: 'einherjar_bow', spd: 2.3, color: '#c9a24a', ranged: 6, proj: '#ffe27a', noXp: true, loot: [] },
  // 정산 소품 (hb_ 로 시작 + still → 쓰러져도 보상 없음)
  hb_odthread: { name: '운명의 실', kind: 'mob', still: true, noXp: true, hp: 3, atk: 0, def: 0, size: 1.1, shape: 'slime', color: '#ffd84d', loot: [] },
  hb_oddenial: { name: '부정의 실', kind: 'mob', still: true, noXp: true, hp: 3, atk: 0, def: 0, size: 1.1, shape: 'slime', color: '#6a2a9a', loot: [] },
});
const OD_ACTOR_SC = { ravens: 0.9, sleipnir: 2.2, fenrir: 3.4 };

// ---------- 도우미 ----------
function odS() { return G.hb && G.hb.od; }
function odBoss() { return G.mobs.find(o => (o.type === 'odin1' || o.type === 'odin2') && !o.dead) || null; }
function odSay(face, txt) { toast(faceTag(face) + txt, 'boss', 3000); }
function odShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function odStat(k) { const O = odS(); if (O) O.stat[k] = (O.stat[k] || 0) + 1; }
function odCry(high) {   // 까마귀 울음: 높음 / 낮음 (같은 소리를 빠르게 · 느리게)
  try { if (!muted && SET.sfx > 0 && typeof SFXBUF !== 'undefined' && SFXBUF.sfx_wings && typeof playBuf === 'function') { audioCtx(); playBuf('sfx_wings', 0.9 * SET.sfx / 80, { rate: high ? 1.7 : 0.62 }); return; } } catch (e) { }
  sfx(high ? 'whoosh' : 'wings');
}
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
  const O = odS();
  const t = { tk: 'od', shape: 'od', od: o, x: o.x, y: o.y, delay: o.delay, onHit: (q) => { if (!PS.dead && odCovers(q, PS.x, PS.y)) odHurt(m, o.hit, !o.noGauge); if (o.fx) o.fx(q); } };
  tele(t);
  if (O && O.ph === 2 && O.rec && !o.noRec) O.rec.push(Object.assign({}, o, { fx: null }));
  return t;
}
function odCovers(t, x, y, mg) {
  const o = t.od; mg = mg == null ? 0.2 : mg;
  if (o.s === 'c') return Math.hypot(x - o.x, y - o.y) <= o.r + mg;
  if (o.s === 'l') { const rx = x - o.x, ry = y - o.y, al = rx * Math.cos(o.a) + ry * Math.sin(o.a), pp = Math.abs(-rx * Math.sin(o.a) + ry * Math.cos(o.a)); return al > -0.5 && al < o.len && pp < o.w / 2 + mg; }
  if (o.s === 'k') return coneHit({ x: o.x, y: o.y, a: o.a, arc: o.arc, len: o.len + mg }, x, y);
  if (o.s === 'h') return (x - o.x) * o.nx + (y - o.y) * o.ny > -mg && Math.hypot(x - o.x, y - o.y) < o.r;
  if (o.s === 's') return Math.hypot(x - o.x, y - o.y) < o.r && !odSafe(x, y);
  return false;
}
// 오딘의 공격이 나에게: h = { mult(공격력 배수) | pct(최대 HP 비율, 방어 무시), cc: 'red'|'yellow', down, pierce, magic }
function odHurt(m, h, pat) {
  const O = odS(); if (!h || PS.dead || !P) return;
  if (O && O.shield) {   // 스쿨드의 실 보호막: 다음 공격 하나
    O.shield = false; sfx('guard'); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.6, col: '#e8f0ff', max: 0.5 }); addPx('poof', PS.x, PS.y, { sc: 1.2 }); odStat('shieldUsed'); return;
  }
  const mul = O && O.pierce > 0 ? OD.PIERCE_MUL : 1;
  let r;
  if (h.pct) trueHurt(P.d.maxHp * h.pct * mul, h.col || '#ffd27a');
  else if (m) r = hurtPlayer(m.atk * h.mult * mul, !!h.magic, m);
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
  const O = odS(); m.odGrog = Math.max(m.odGrog || 0, t); m.odGrogMax = m.odGrog; m.wind = 0; m.odPose = null; m.odHang = false; m.odRise = 0;
  addText(m.x, m.y - 1.8, '…!', '#ffe27a', true); G.shake = Math.max(G.shake, 8); sfx('boom'); addPx('quake', m.x, m.y, { sc: 1.8 });
  if (O && O.ph === 2) O.R = Math.min(OD.R2, O.R + OD.R2_GROG);
  odStat('groggy');
}
function odBrand() {
  const O = odS(); if (!O || !P) return; O.brands.push(OD.BRAND_T);
  O.bcap = Math.min(O.bcap == null ? P.hp : O.bcap, P.hp, P.d.maxHp * (1 - OD.BRAND_HP * O.brands.length));
  P.hp = Math.min(P.hp, O.bcap); sfx('darkness'); G.shake = Math.max(G.shake, 8); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 2.2, col: '#a01020', max: 0.7 }); odStat('brand');
}
function odSafe(x, y) { const O = odS(); return !!O && O.runes.some((q, i) => O.lit[i] && Math.hypot(x - q[0], y - q[1]) < OD.GJ_SAFE); }
function odDps(m) {   // 결계 · 부정의 실 체력의 바탕: 지금까지 오딘에게 준 초당 피해 (없으면 능력치로 어림)
  const O = odS(), mag = CLASSES[P.cls] && CLASSES[P.cls].type === 'mag';
  const fb = (mag ? P.d.matk : P.d.atk) * 1.6 * (1 + (P.d.bossDmg || 0)) * (1 + P.d.crit * (P.d.critDmg - 1)) * 60 / (60 + m.def * (1 - P.d.pen));
  const meas = O && O.dmgT > 15 ? O.dmgSum / O.dmgT : 0;
  return meas > 0 ? clamp(meas, fb * 0.4, fb * 4) : fb;
}

// ---------- 소환물 (후긴과 무닌 · 슬레이프니르 · 펜리르의 아가리) — 맞지 않음 · 보상 없음 ----------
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
    let lift = a.type === 'ravens' ? 34 + Math.sin(a.anim * 6) * 4 : 0;
    ctx.save(); if (a.odAlpha != null) ctx.globalAlpha = a.odAlpha;
    if (a.type !== 'ravens') shadow(sx, sy, 16 * s);
    ctx.translate(0, -lift); const sv = a.size; a.size = a.odSc; drawMobBody(a, sx, sy, s, a.d); a.size = sv;
    ctx.restore(); return true;
  },
};
HB.ravens = OD_ACTOR_HB; HB.sleipnir = OD_ACTOR_HB; HB.fenrir = OD_ACTOR_HB;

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
function odRavens(m, O) {   // 까마귀 둘: 지난 2초 자리 · 지금 자리 → 1초 뒤 깃털 폭발. 떠날 때 우는 순서 + 날아간 곳 = 실을 끊을 순서
  O.lock = 0.8; m.wind = 0.6; m.curPat = 'slam'; sfx('wings');
  const back = odPast(OD.RAVEN_BACK), now = [PS.x, PS.y];
  const voices = Math.random() < 0.5 ? [true, false] : [false, true];
  const pick = odShuffle([0, 1, 2]); O.clue = [pick[0], pick[1]]; O.clueFresh = true;
  const R = [odActor('ravens', m.x - 0.6, m.y, 6), odActor('ravens', m.x + 0.6, m.y, 6)];
  R[0].odHigh = voices[0]; R[1].odHigh = voices[1]; R[0].odSc *= voices[0] ? 0.85 : 1.1; R[1].odSc *= voices[1] ? 0.85 : 1.1;
  R[0].odTo = { x: back[0], y: back[1], spd: 14 }; R[1].odTo = { x: now[0], y: now[1], spd: 14 };
  G.delayed.push({ t: 0.55, fn: () => {
    for (const q of [back, now]) odTele(m, { s: 'c', x: q[0], y: q[1], r: OD.RAVEN_R, delay: OD.RAVEN_DELAY, col: 'red', hit: { mult: OD.RAVEN_MULT, cc: 'red' }, fx: (t) => { addPx('poof', t.x, t.y, { sc: 1.6 }); sfx('wings'); } });
  } });
  [0, 1].forEach(i => G.delayed.push({ t: 1.8 + i * 0.6, fn: () => {   // 하나씩 울며 떠남
    const r = R[i]; if (!r || r.dead || G.hb.od !== O) return; const a = O.anch[O.clue[i]];
    odCry(r.odHigh); r.odTo = { x: a[0], y: a[1], spd: 11, end: true }; r.odLife = 6;
  } }));
  odStat('pat_ravens');
}
function odPast(sec) { const O = odS(), H = O && O.hist; if (!H || !H.length) return [PS.x, PS.y]; const t = G.time - sec; let q = H[0]; for (const h of H) { if (h.t > t) break; q = h; } return [q.x, q.y]; }
function odSleipnir(m, O) {   // 여덟 다리 말 — 무대를 8방향 중 4방향으로 가름 (날실이 그 순서대로 떨림)
  const dirs = odShuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, OD.HORSE_N).map(k => k * Math.PI / 4);
  const c = [O.cx, O.cy], L = OD.R1 - 1, t0 = 0.5, ts = t0 + OD.HORSE_N * OD.HORSE_SHIM + 0.2;
  O.shim = { dirs, t0: G.time + t0, end: G.time + ts + OD.HORSE_N * OD.HORSE_GAP + 0.6 };
  O.lock = ts + OD.HORSE_N * OD.HORSE_GAP + 0.9; m.wind = 0.5; m.curPat = 'slam';
  const horse = odActor('sleipnir', m.x, m.y - 0.02, O.lock + 1); m.odRide = horse; sfx('herald_dash');
  dirs.forEach((a, i) => {
    const sx = c[0] - Math.cos(a) * L, sy = c[1] - Math.sin(a) * L;
    G.delayed.push({ t: ts + i * OD.HORSE_GAP - 0.3, fn: () => {   // 출발점으로
      if (G.hb.od !== O || m.dead) return; horse.x = sx; horse.y = sy - 0.02; m.x = sx; m.y = sy; addPx('poof', sx, sy, { sc: 1.4 });
      odTele(m, { s: 'l', x: sx, y: sy, a, len: L * 2, w: OD.HORSE_W, delay: OD.HORSE_TELE, col: 'yellow', hit: { mult: OD.HORSE_MULT, cc: 'yellow' } });
    } });
    for (let k = 1; k <= 12; k++) G.delayed.push({ t: ts + i * OD.HORSE_GAP - 0.3 + OD.HORSE_TELE + k * 0.022, fn: () => {
      if (G.hb.od !== O || m.dead) return; const f = k / 12; horse.x = sx + Math.cos(a) * L * 2 * f; horse.y = sy + Math.sin(a) * L * 2 * f - 0.02; horse.face = a; m.x = horse.x; m.y = horse.y + 0.02; m.face = a;
      if (k === 1) { sfx('boar_charge'); G.shake = Math.max(G.shake, 5); }
    } });
  });
  G.delayed.push({ t: O.lock - 0.1, fn: () => {
    if (G.hb.od !== O) return; m.odRide = null; odGone(horse); O.shim = null;
    if (m.dead) return; const q = odSpotNear(c[0], c[1], 6, 0); m.x = q[0]; m.y = q[1]; addPx('poof', m.x, m.y, { sc: 1.6 });
  } });
  odStat('pat_sleipnir');
}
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
function odEcho(m, O) {   // 3초 전에 한 공격을 같은 자리에서 한 번 더 (몸이 반투명하게 겹쳐 보임)
  O.lock = 1.2; m.wind = 1.0; m.curPat = 'slam'; m.odGhost = 1.4; sfx('mist_shift');
  const cs = O.casts.filter(c => G.time - c.t < 6 && G.time - c.t > 0.8); let pick = null, best = 1e9;
  for (const c of cs) { const d = Math.abs(G.time - c.t - OD.ECHO_BACK); if (d < best) { best = d; pick = c; } }
  if (!pick && O.casts.length) pick = O.casts[O.casts.length - 1];
  if (pick && pick.list.length) {
    m.odGhostAt = [pick.mx, pick.my];
    for (const o of pick.list) odTele(m, Object.assign({}, o, { delay: OD.ECHO_DELAY + (o.delay > 1 ? 0.3 : 0), col: 'violet', noRec: true, fx: null }));
  } else odTele(m, { s: 'c', x: m.x, y: m.y, r: 3.2, delay: OD.ECHO_DELAY, col: 'violet', noRec: true, hit: { mult: 1.5, cc: 'red' } });
  odStat('pat_echo');
}
function odDeny(m, O) {   // 내가 방금 같은 스킬만 연달아 썼다면 그 스킬을 부정 (6초 봉인 + 게이지 +8)
  O.lock = 1.0; m.wind = 0.8; m.curPat = 'ring'; sfx('odin_command');
  const L = O.slog.filter(e => G.time - e.t < 12), last = L.slice(-OD.DENY_REPEAT);
  if (last.length === OD.DENY_REPEAT && last.every(e => e.id === last[0].id)) {
    const id = last[0].id; PS.cds[id] = Math.max(PS.cds[id] || 0, OD.DENY_SEAL); O.cdPrev[id] = PS.cds[id]; O.slog = [];
    O.g = Math.min(100, O.g + OD.SEAL); sfx('ice_shatter'); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.8, col: '#ffe27a', max: 0.6 }); odCrackIcon(id); odStat('sealed');
  } else odTele(m, { s: 'c', x: PS.x, y: PS.y, r: 2.4, delay: 1.0, col: 'gold', hit: { mult: 1.4, cc: 'red' } });
  odStat('pat_deny');
}
function odCrackIcon(id) {   // 스킬 칸 위에 금이 감 (봉인 시간 동안)
  try {
    const i = (P.hot || []).indexOf(id); const el = document.getElementById('cd' + i); if (!el || !el.parentElement) return;
    const d = document.createElement('div');
    d.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:5;background:url("data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><g stroke="#fff6c8" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M20 19 L8 4 M20 19 L34 7 M20 19 L37 26 M20 19 L24 37 M20 19 L5 30 M13 10 L9 14 M28 12 L33 16 M28 30 L33 31"/></g></svg>') + '") center/100% 100% no-repeat;filter:drop-shadow(0 0 2px #000)';
    if (getComputedStyle(el.parentElement).position === 'static') el.parentElement.style.position = 'relative';
    el.parentElement.appendChild(d); setTimeout(() => d.remove(), OD.DENY_SEAL * 1000);
  } catch (e) { }
}
function odJaw(m, O) {   // 무대 반쪽을 삼키는 턱 (화면 위 · 아래 · 왼쪽 · 오른쪽)
  O.lock = 2.2; m.wind = 1.2; m.curPat = 'slam';
  const N = [[-1, -1], [1, 1], [-1, 1], [1, -1]][Math.floor(Math.random() * 4)], l = Math.SQRT2, nx = N[0] / l, ny = N[1] / l;
  const R = Math.max(O.R, 8) + 2, j = odActor('fenrir', O.cx + nx * R * 0.55, O.cy + ny * R * 0.55, OD.JAW_DELAY + 0.7); j.face = Math.atan2(-ny, -nx); j.odAlpha = 0.85;
  sfx('hound_howl');
  odTele(m, { s: 'h', x: O.cx, y: O.cy, nx, ny, r: 40, delay: OD.JAW_DELAY, col: 'red', hit: { mult: OD.JAW_MULT, cc: 'yellow' }, fx: () => { sfx('wolf'); G.shake = Math.max(G.shake, 12); addPx('quake', j.x, j.y, { sc: 2.2 }); } });
  odStat('pat_jaw');
}
function odHang(m, O) {   // 세계수 가지에 매달림(무적) — 룬 빛 9개, 9초 안에 지나가며 꺼뜨려야
  O.lock = OD.HANG_T + 1.2; m.odHang = true; m.odPose = 'hang'; sfx('ship_creak');
  const lights = [];
  for (let i = 0; i < OD.HANG_N; i++) lights.push({ q: odSpotNear(O.cx, O.cy, Math.max(4, O.R - 1.5), 2.4, lights.map(l => l.q)), at: G.time + 0.6 + i * 0.18, on: true });
  O.hang = { t: OD.HANG_T + 0.6, lights };
  odStat('pat_hang');
}
function odHangTick(m, O, dt) {
  const H = O.hang; if (!H) return; H.t -= dt;
  for (const L of H.lights) if (L.on && G.time >= L.at && !PS.dead && Math.hypot(PS.x - L.q[0], PS.y - L.q[1]) < OD.HANG_R) { L.on = false; sfx('lantern_light'); addPx('poof', L.q[0], L.q[1], { sc: 1.0 }); }
  const left = H.lights.filter(L => L.on).length;
  if (left === 0 || H.t <= 0) {
    O.hang = null; m.odHang = false; m.odPose = null; O.lock = 0.8; sfx('ship_creak'); addPx('quake', m.x, m.y, { sc: 1.5 });
    if (left) { odHurt(m, { pct: OD.HANG_PCT * left, col: '#9fe0ff' }, true); odStat('hangFail'); } else odStat('hangClear');
  }
}
function odShards(m, O) {   // 부러진 궁니르 조각 3개가 튕겨 다님
  O.lock = 1.0; m.wind = 0.7; m.curPat = 'ring'; sfx('spear_fall');
  const a0 = Math.random() * 6.283;
  for (let i = 0; i < OD.SHARD_N; i++) { const a = a0 + i * 2.094 + rand(-0.3, 0.3); O.shards.push({ x: m.x, y: m.y, vx: Math.cos(a) * OD.SHARD_SPD, vy: Math.sin(a) * OD.SHARD_SPD, t: OD.SHARD_T, cd: 0.4, m }); }
  odStat('pat_shards');
}
function odShardTick(O, dt) {
  const R = O.R + 1;
  for (const s of O.shards) {
    s.t -= dt; s.cd -= dt; if (s.t <= 0) { s.gone = true; addPx('poof', s.x, s.y, { sc: 0.8 }); continue; }
    let nx = s.x + s.vx * dt, ny = s.y + s.vy * dt; const dx = nx - O.cx, dy = ny - O.cy, d = Math.hypot(dx, dy);
    if (d > R) { const ux = dx / d, uy = dy / d, dot = s.vx * ux + s.vy * uy; s.vx -= 2 * dot * ux; s.vy -= 2 * dot * uy; nx = s.x; ny = s.y; sfx('sword_ring'); }
    else if (G.map.isBlocked(nx, ny)) { s.vx = -s.vx; s.vy = -s.vy; nx = s.x; ny = s.y; sfx('sword_ring'); }
    s.x = nx; s.y = ny;
    if (s.cd <= 0 && !PS.dead && Math.hypot(PS.x - s.x, PS.y - s.y) < 0.6) { s.cd = 1.0; odHurt(s.m, { mult: OD.SHARD_MULT, cc: 'red' }, true); }
  }
  O.shards = O.shards.filter(s => !s.gone);
}
function odSkuld(O) {   // 은빛 자리 — 그 위에 서면 다음 오딘 공격 하나를 막는 실
  const q = odSpotNear(PS.x, PS.y, 7, 0); if (Math.hypot(q[0] - PS.x, q[1] - PS.y) < 2.5) { const a = Math.random() * 6.283; const r = [PS.x + Math.cos(a) * 4, PS.y + Math.sin(a) * 4]; if (odFree(r[0], r[1]) && Math.hypot(r[0] - O.cx, r[1] - O.cy) < O.R - 1) { q[0] = r[0]; q[1] = r[1]; } }
  O.skuld = { x: q[0], y: q[1], t: OD.SKULD_T }; sfx('judgment_bell'); odStat('pat_skuld');
}

// ---------- 반정산 1 「세 노른의 실」 ----------
function odNornStart(m, O) {
  const th = asPt('throne') || [O.cx - 8, O.cy - 8];
  addPx('poof', m.x, m.y, { sc: 1.8 }); m.x = th[0]; m.y = th[1]; m.odPose = 'loom'; m.face = Math.PI * 0.25; sfx('loom'); odSay('odin_1', '오딘: "세 노른이 짠다. 나는 고를 뿐."');
  const order = O.clue ? [O.clue[0], O.clue[1], [0, 1, 2].find(i => !O.clue.includes(i))] : odShuffle([0, 1, 2]);
  for (const o of G.mobs) if (o.type === 'hb_odthread') o.dead = true;
  const props = O.anch.map((a, i) => { const p = spawnMob('hb_odthread', a[0], a[1], null, false); p.maxHp = p.hp = 1e12; p.odIdx = i; p.odHits = 0; return p; });
  O.set = { k: 'norn', t: OD.NORN_T, max: OD.NORN_T, order, cut: 0, props, shuttle: 2 };
  O.clueFresh = false; odSettleWarn(); odStat('set_norn');
}
function odNornTick(m, O, dt) {
  const S = O.set; S.t -= dt; S.shuttle -= dt;
  if (S.shuttle <= 0) { S.shuttle = OD.NORN_SHUTTLE; odTele(m, { s: 'c', x: PS.x, y: PS.y, r: 1.8, delay: 1.2, col: 'red', noGauge: true, hit: { mult: 1.3, cc: 'red' } }); }
  if (S.t <= 0) odNornEnd(m, O, false);
}
function odNornCut(p) {   // 실 하나를 3번 때림
  const O = odS(), S = O && O.set; if (!S || S.k !== 'norn' || p.odCut) return;
  if (G.time - (p.odLast || -9) < 0.25) return; p.odLast = G.time; p.odHits++; sfx('thread_unravel'); addPx('hit', p.x, p.y, { h: 20, sc: 1.1 });
  if (p.odHits < OD.NORN_HITS) return;
  p.odCut = true; p.dead = true; addPx('poof', p.x, p.y, { sc: 1.6 }); addFx({ k: 'ring', x: p.x, y: p.y, r: 2, col: OD_THREAD[p.odIdx][0], max: 0.6 });
  const m = odBoss(); if (!m) return;
  if (S.order[S.cut] !== p.odIdx) { odNornEnd(m, O, false); return; }
  S.cut++; if (S.cut >= 3) odNornEnd(m, O, true);
}
function odNornEnd(m, O, ok) {
  const S = O.set; for (const p of S.props) if (!p.dead) { p.dead = true; addPx('poof', p.x, p.y, { sc: 1.2 }); }
  O.set = null; O.halfDone = true; m.odPose = null; O.lock = 0.6; bgOdDone(1);
  const c = odSpotNear(O.cx, O.cy, 3, 0);
  if (ok) { addPx('poof', m.x, m.y, { sc: 1.8 }); m.x = c[0]; m.y = c[1]; odGroggy(m, OD.GROG_HALF); odSay('odin_2', '오딘: "…실이, 엉켰다."'); odStat('norn_ok'); }
  else { odBrand(); addPx('poof', m.x, m.y, { sc: 1.6 }); m.x = c[0]; m.y = c[1]; odSay('odin_1', '오딘: "정해진 대로다."'); odStat('norn_fail'); }
}

// ---------- 풀정산 1 「궁니르 심판」 ----------
function odGjStart(m, O) {
  addPx('poof', m.x, m.y, { sc: 1.8 }); m.x = O.cx; m.y = O.cy; m.odPose = 'gungnir'; m.wind = 0; sfx('odin_command'); sfx('sword_ring');
  odSay('odin_2', '오딘: "궁니르는 빗나가지 않는다."');
  const bar = odDps(m) * OD.GJ_SEC;
  O.lit = O.runes.map(() => true);
  O.set = { k: 'gj', t: OD.GJ_T, max: OD.GJ_T, bar, barMax: bar, bolt: OD.GJ_BOLT, off: odShuffle(O.runes.map((q, i) => i)), offT: OD.GJ_T / (O.runes.length - OD.GJ_MIN_RUNES + 1) };
  O.set.offNext = O.set.offT; odSettleWarn(); odStat('set_gj');
}
function odGjTick(m, O, dt) {
  const S = O.set; S.t -= dt; m.odRise = Math.min(1, (m.odRise || 0) + dt);
  S.offNext -= dt;
  if (S.offNext <= 0 && O.lit.filter(Boolean).length > OD.GJ_MIN_RUNES) { S.offNext = S.offT; const i = S.off.find(k => O.lit[k]); if (i != null) { O.lit[i] = false; sfx('darkness'); addPx('poof', O.runes[i][0], O.runes[i][1], { sc: 1.4 }); } }
  S.bolt -= dt;
  if (S.bolt <= 0) { S.bolt = OD.GJ_BOLT; odTele(m, { s: 's', x: O.cx, y: O.cy, r: 40, delay: 1.2, col: 'gold', noGauge: true, hit: { pct: OD.GJ_BOLT_PCT, col: '#ffe27a' }, fx: () => { sfx('zap'); G.shake = Math.max(G.shake, 5); } }); }
  if (S.bar <= 0) odGjEnd(m, O, true); else if (S.t <= 0) odGjEnd(m, O, false);
}
function odGjEnd(m, O, ok) {
  bgOdDone(2); const S = O.set; O.set = null; O.g = 0; O.halfDone = false; O.lit = O.runes.map(() => true); m.odPose = null; m.odRise = 0;
  G.tele = G.tele.filter(t => !(t.od && t.od.s === 's'));
  if (ok) {
    O.dropSpear = { x: m.x + 1.2, y: m.y + 0.6, t: 0 }; sfx('spear_fall');
    const over = Math.max(0, -S.bar); m.hp = Math.max(1, m.hp - over); addText(m.x, m.y - 2, '-' + Math.round(over), '#c88cff', true);
    odGroggy(m, OD.GROG_GJ); odSay('odin_2', '오딘: "…창이, 손에서…"'); odStat('gj_ok');
  } else {
    G.shake = 18; sfx('boom'); sfx('spear_fall'); addPx('quake', m.x, m.y, { sc: 2.4 }); addFx({ k: 'ring', x: m.x, y: m.y, r: 22, col: '#ffe27a', max: 1.0 });
    odKillPlayer(); O.lock = 1.2; odStat('gj_fail');
  }
  if (O.brands.length >= OD.BRAND_DEATH) { odKillPlayer(); odStat('brandDeath'); }
}

// ---------- 떨어지는 왕 (1 → 2페이즈) ----------
function odStartFall(m) {
  const O = odS(); if (!O || O.fall) return;
  O.fall = { t: 0 }; O.set = null; O.shim = null; O.aim = null; O.spears = []; O.rings = [];
  G.tele = []; G.projs = []; G.delayed = [];
  for (const o of G.mobs) if (!o.dead && o !== m && (o.type === 'od_spear' || o.type === 'od_bow' || o.type === 'ravens' || o.type === 'sleipnir' || o.type === 'hb_odthread' || o.d.odPart)) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.2 }); }
  if (m) { m.odRide = null; m.odPose = null; m.odMv = null; m.odLift = 0; m.odPoseD = 0; m.odRise = 0; m.odGrog = 0; m.wind = 0; m.poison = null; m.burn = null; }
  odSay('odin_2', '오딘: "예언은… 바뀌지 않는다…"'); sfx('giant_wake'); G.shake = 14; odStat('fall');
}
function odFallTick(dt) {
  const O = odS(), F = O && O.fall; if (!F) return;
  F.t += dt; G.shake = Math.max(G.shake, 4 + F.t * 4);
  if (F.t > 1 && !F.s1) { F.s1 = true; sfx('boom'); addPx('quake', O.cx, O.cy, { sc: 2.4 }); }
  if (F.t > 2.2 && !F.s2) { F.s2 = true; sfx('darkness'); }
  if (F.t >= OD.FALL_T && !F.done) { F.done = true; asGoto('as_root'); }
}

// ---------- 반정산 2 「되감기」 ----------
function odRwStart(m, O) {
  m.odPose = 'loom'; jingle('rewind'); sfx('thread_unravel'); odSay('odin_3', '오딘: "다시. 처음부터."');
  const t0 = G.time - OD.RW_BACK, path = O.hist.filter(h => h.t >= t0 - 0.2).map(h => ({ t: h.t, x: h.x, y: h.y, hp: h.hp }));
  const minHp = path.reduce((s, h) => Math.min(s, h.hp), P.hp);
  const acts = O.slog.filter(e => e.t >= t0).map(e => ({ t: e.t }));
  O.set = { k: 'rw', t: OD.RW_T, max: OD.RW_T, path, t0, tau: t0, acts, ov: 0, minHp: Math.max(1, minHp), ex: path.length ? path[0].x : PS.x, ey: path.length ? path[0].y : PS.y };
  odSettleWarn(); odStat('set_rw');
}
function odRwTick(m, O, dt) {
  const S = O.set; S.t -= dt; const was = S.tau; S.tau += dt;
  let q = S.path[0]; for (const h of S.path) { if (h.t > S.tau) break; q = h; }
  if (q) { S.ex += (q.x - S.ex) * Math.min(1, dt * 12); S.ey += (q.y - S.ey) * Math.min(1, dt * 12); }
  for (const a of S.acts) if (a.t > was && a.t <= S.tau) odTele(m, { s: 'c', x: S.ex, y: S.ey, r: 2.2, delay: 0.5, col: 'violet', noGauge: true, noRec: true, hit: { mult: 1.5, cc: 'red' } });
  if (!PS.dead && Math.hypot(PS.x - S.ex, PS.y - S.ey) < OD.RW_R) S.ov += dt;
  if (S.ov >= OD.RW_HOLD) odRwEnd(m, O, true); else if (S.t <= 0) odRwEnd(m, O, false);
}
function odRwEnd(m, O, ok) {
  bgOdDone(1); const S = O.set; O.set = null; O.halfDone = true; m.odPose = null; O.lock = 0.6;
  if (ok) { addFx({ k: 'ring', x: S.ex, y: S.ey, r: 2.4, col: '#c8b2ff', max: 0.6 }); sfx('ice_shatter'); odGroggy(m, OD.GROG_HALF); odSay('odin_3', '오딘: "…끊겼다고?"'); odStat('rw_ok'); }
  else { if (!PS.dead) P.hp = Math.max(1, Math.min(P.hp, S.minHp)); odBrand(); odSay('odin_3', '오딘: "어제로 돌아가라."'); odStat('rw_fail'); }
}

// ---------- 풀정산 2 「예언을 부정하는 자」 ----------
function odDnStart(m, O) {
  addPx('poof', m.x, m.y, { sc: 1.8 }); m.x = O.cx; m.y = O.cy; m.odPose = 'loom'; sfx('hound_howl'); sfx('darkness');
  odSay('odin_3', '오딘: "늑대에게 삼켜진다는 예언 따위!"');
  const a0 = Math.random() * 6.283, circles = [];
  for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094; let q = [O.cx + Math.cos(a) * OD.DN_CD, O.cy + Math.sin(a) * OD.DN_CD]; if (!odFree(q[0], q[1])) q = odSpotNear(O.cx, O.cy, OD.DN_CD + 1, 3.5, circles); circles.push(q); }
  const hp = Math.max(1, Math.round(odDps(m) * OD.DN_SEC / 3)); for (const o of G.mobs) if (o.type === 'hb_oddenial') o.dead = true;
  const props = circles.map((q, i) => { const a = Math.atan2(O.cy - q[1], O.cx - q[0]); const p = spawnMob('hb_oddenial', q[0] + Math.cos(a) * 1.2, q[1] + Math.sin(a) * 1.2, null, false); p.maxHp = p.hp = hp; p.odIdx = i; return p; });
  O.set = { k: 'dn', t: OD.DN_T, max: OD.DN_T, circles, props, out: 0, strike: OD.DN_STRIKE, R0: O.R, shrink: 0 };
  odSettleWarn(); odStat('set_dn');
}
function odInCircle(x, y) { const S = odS().set; return S.circles.some(q => Math.hypot(x - q[0], y - q[1]) < OD.DN_CR); }
function odDnTick(m, O, dt) {
  const S = O.set; S.t -= dt; S.shrink = Math.min(1, S.shrink + dt / 1.5); O.R = S.R0 * (1 - S.shrink);
  if (S.shrink >= 1 && !PS.dead) {
    if (!odInCircle(PS.x, PS.y)) { S.out += dt; if (S.out >= OD.DN_OUT) { S.out = 0; sfx('wolf'); G.shake = 12; addPx('quake', PS.x, PS.y, { sc: 1.6 }); odHurt(m, { pct: OD.DN_BITE, col: '#ff3a3a' }, false); odStat('bite'); } }
    else S.out = 0;
  }
  S.strike -= dt;
  if (S.strike <= 0) { S.strike = OD.DN_STRIKE; const q = S.circles.find(c => Math.hypot(PS.x - c[0], PS.y - c[1]) < OD.DN_CR) || S.circles[0]; odTele(m, { s: 'c', x: q[0], y: q[1], r: OD.DN_CR + 0.1, delay: 1.6, col: 'violet', noGauge: true, noRec: true, hit: { mult: 1.8, cc: 'red' } }); }
  const left = S.props.filter(p => !p.dead).length;
  if (left === 0 || S.t <= 0) odDnEnd(m, O, left);
}
function odDnEnd(m, O, left) {
  bgOdDone(2); const S = O.set; O.set = null; O.g = 0; O.halfDone = false; m.odPose = null; O.lock = 0.8;
  for (const p of S.props) if (!p.dead) { p.dead = true; addPx('poof', p.x, p.y, { sc: 1.4 }); }
  if (left === 0) { O.R = OD.R2; odGroggy(m, OD.GROG_DN); odSay('odin_3', '오딘: "…늑대가, 물러난다고?"'); odStat('dn_ok'); }
  else {
    O.R = Math.max(OD.R2_MIN, S.R0);
    if (left === 1) { odHurt(m, { pct: OD.DN_ONE, col: '#c86bff' }, false); odStat('dn_one'); } else { odKillPlayer(); odStat('dn_fail'); }
  }
  if (O.brands.length >= OD.BRAND_DEATH) { odKillPlayer(); odStat('brandDeath'); }
}

// ---------- 베틀의 붕괴 (2페이즈 HP 8% 아래, 한 번) ----------
function odColStart(m, O) {
  const colT = typeof hlColT === 'function' ? hlColT() : OD.COL_T;   // v0.70 헬 · 풀린 룬 8개: 30 → 24초 (hell_end.js)
  O.colDone = true; O.set = { k: 'col', t: colT, max: colT }; O.skuldT = 1.5; m.odPose = null;
  odSay('odin_3', '오딘: "베틀이여, 나와 함께 무너져라!"'); sfx('giant_wake'); sfx('loom'); G.shake = 14; addPx('quake', m.x, m.y, { sc: 2.4 }); odSettleWarn(); odStat('set_col');
  if (colT < OD.COL_T) setTimeout(() => { if (odS() === O && O.set && O.set.k === 'col') odSay('skuld', '스쿨드 (목소리): "…한쪽은 내가 잡고 있어."'); }, 1600);
}
function odColEnd(m, O) {
  O.set = null; O.bound = true; m.wind = 0; m.odPose = null; m.odHang = false; O.hang = null; O.shards = []; O.rings = [];
  G.tele = G.tele.filter(t => t.shape !== 'od'); sfx('judgment_bell'); sfx('thread_unravel'); addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#e8f0ff', max: 1 });
  odSay('odin_3', '오딘: "스쿨드… 너까지…"'); odStat('bound');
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
  G.hb.od = { ph, cx: c[0], cy: c[1], g: 0, halfDone: false, set: null, lock: 1.5, patCd: 2.5, bag: [], meleeCd: 1, brands: [], bcap: null, pierce: 0, shield: false,
    runes, lit: runes.map(() => true), anch, clue: null, clueFresh: false, spears: [], aim: null, rings: [], shards: [], hang: null, skuld: null, skuldT: rand(OD.SKULD_EVERY[0], OD.SKULD_EVERY[1]),
    R: OD.R2, hist: [], histT: 0, slog: [], cdPrev: {}, rec: [], casts: [], dmgSum: 0, dmgT: 0, fall: null, colDone: false, bound: false, said: false, stat: {} };
  if (typeof hlKnotGrace === 'function') G.hb.od.g = -hlKnotGrace() * OD.RATE;   // v0.70 헬 · 풀린 룬: 페이즈 시작 때 시간 몫 유예 3초 × n (hell_end.js)
  if (typeof MOB_SPR !== 'undefined') { for (const [k, h] of [['odin1', 66], ['odin2', 64], ['ravens', 44], ['sleipnir', 70], ['fenrir', 80]]) if (!MOB_SPR[k] && MOB_ART[k + '_base']) MOB_SPR[k] = { h, hover: k === 'ravens' ? 14 : 0 }; }   // 원화가 들어왔는데 크기 표가 아직 없으면
}
function odPick(m, O) {
  const list = O.ph === 1 ? ['gungnir', 'ravens', 'sleipnir', 'draupnir', 'mimir', 'valhalla'] : ['echo', 'deny', 'jaw', 'hang', 'shards'];
  if (O.ph === 1 && !O.clueFresh && O.g >= OD.RAVEN_FORCE && !O.halfDone) { O.bag = O.bag.filter(p => p !== 'ravens'); return 'ravens'; }
  if (!O.bag.length) O.bag = odShuffle(list);
  let p = O.bag.shift();
  if (p === 'valhalla' && odAliveSummons().length >= OD.SUMMON_MAX) p = O.bag.shift() || 'mimir';
  if (p === 'echo' && !O.casts.length) p = 'deny';
  if (p === 'hang' && O.set && O.set.k === 'col') p = O.bag.shift() || 'shards';   // 붕괴 중에는 빠르게 섞음
  return p;
}
const OD_PAT = { gungnir: odGungnir, ravens: odRavens, sleipnir: odSleipnir, draupnir: odDraupnir, mimir: odMimir, valhalla: odValhalla, echo: odEcho, deny: odDeny, jaw: odJaw, hang: odHang, shards: odShards };
function odRunPat(m, O, p) {
  O.rec = []; OD_PAT[p](m, O); O.stat.pats = (O.stat.pats || 0) + 1;
  if (O.ph === 2 && p !== 'echo' && O.rec.length) { O.casts.push({ t: G.time, list: O.rec, mx: m.x, my: m.y }); if (O.casts.length > 6) O.casts.shift(); }
  O.rec = null;
}
const ODIN_HB = {
  init(m) { odInit(m); },
  tick(m, dt) {
    const O = odS(); if (!O) { odInit(m); return true; }
    if (m.wind > 0) m.wind -= dt; if (m.odEye > 0) m.odEye -= dt; if (m.odGhost > 0) m.odGhost -= dt;
    if (O.fall) { m.wind = 0; return true; }
    if (m.poison && m.hp < m.maxHp * 0.03) m.poison = null; if (m.burn && m.hp < m.maxHp * 0.03) m.burn = null;   // 지속 피해로 페이즈를 건너뛰지 않게
    // 어그로 · 첫 대사
    const d = Math.hypot(PS.x - m.x, PS.y - m.y);
    if (!m.aggro && !PS.dead && (d < 12 || m.hp < m.maxHp)) m.aggro = true;
    if (PS.dead) return true;
    if (!m.aggro) return true;
    if (!O.said) { O.said = true; odSay(m.d.face, O.ph === 1 ? '오딘: "실 없는 자여. 이 베틀 앞에 선 것이 처음이라 믿느냐."' : '오딘: "보아라. 여기가 뿌리 아래다. 내일은 없다."'); }
    O.dmgT += dt;
    if (O.bound) { m.face = Math.atan2(PS.y - m.y, PS.x - m.x); return true; }
    if (m.hp <= 1 && O.ph === 1) { odStartFall(m); return true; }
    if (O.lock > 0) O.lock -= dt;
    // 반복 요소
    odSpearTick(m, O, dt); odGungnirTick(m, O, dt); odRingTick(O, dt); if (O.ph === 2) { odShardTick(O, dt); odHangTick(m, O, dt); }
    if (m.odRide) { m.x = m.odRide.x; m.y = m.odRide.y + 0.02; }
    if (m.odGrog > 0) { m.odGrog -= dt; return true; }
    // 정산
    const S = O.set;
    if (S) {
      if (S.k === 'norn') { odNornTick(m, O, dt); return true; }
      if (S.k === 'gj') { odGjTick(m, O, dt); return true; }
      if (S.k === 'rw') { odRwTick(m, O, dt); return true; }
      if (S.k === 'dn') { odDnTick(m, O, dt); return true; }
      if (S.k === 'col') { S.t -= dt; if (S.t <= 0) { odColEnd(m, O); return true; } }
    }
    // 2페이즈: 그림자 · 스쿨드
    if (O.ph === 2 && !S) O.R = Math.max(OD.R2_MIN, O.R - OD.R2_SHRINK * dt);
    if (O.ph === 2) { O.skuldT -= dt; if (O.skuldT <= 0 && !O.skuld) { O.skuldT = S && S.k === 'col' ? OD.COL_SKULD : rand(OD.SKULD_EVERY[0], OD.SKULD_EVERY[1]); odSkuld(O); } }
    if (O.ph === 2 && !O.colDone && !S && O.lock <= 0 && m.hp / m.maxHp < OD.COL_AT) { odColStart(m, O); return true; }
    // 게이지
    if (!S) {
      const mul = G.as && G.as.over ? OD.OVER_MUL : 1; if (!(typeof nmcFrozen === 'function' && nmcFrozen())) O.g = Math.min(100, O.g + OD.RATE * mul * bgOdGauge(m) * dt);   // v0.69 세이드의 모래시계: 시간으로 차는 몫만 멈춤 (맞아서 차는 몫 · 소환 몫은 그대로)
      for (const e of odAliveSummons()) if (G.time - (e.odBorn || G.time) > OD.SUMMON_GRACE) O.g = Math.min(100, O.g + OD.SUMMON_RATE * dt);
      if (O.lock <= 0 && !m.odRide && !O.hang) {
        if (O.g >= 100) { O.ph === 1 ? odGjStart(m, O) : odDnStart(m, O); return true; }
        if (O.g >= 50 && !O.halfDone) { O.ph === 1 ? odNornStart(m, O) : odRwStart(m, O); return true; }
      }
    }
    // 짤패턴
    const col = S && S.k === 'col';
    const sp = (m.cdMul ? 1 / m.cdMul : 1) * (m.hp / m.maxHp < OD.ENRAGE ? 1 / OD.ENRAGE_CD : 1);
    O.patCd -= dt * sp;
    if (O.patCd <= 0 && O.lock <= 0 && !m.odRide && !O.hang) { const cd = col ? OD.CD_COL : O.ph === 1 ? OD.CD1 : OD.CD2; O.patCd = rand(cd[0], cd[1]); odRunPat(m, O, odPick(m, O)); return true; }
    // 걷기 · 찌르기
    if (O.lock > 0 || m.odRide || O.hang || m.wind > 0) return true;
    m.face = Math.atan2(PS.y - m.y, PS.x - m.x); O.meleeCd -= dt;
    if (d > OD.MELEE_R - 0.4) tryMove(m, Math.cos(m.face) * m.spd * OD.WALK * dt, Math.sin(m.face) * m.spd * OD.WALK * dt, mobRadius(m) * 0.6);
    else if (O.meleeCd <= 0) { O.meleeCd = OD.MELEE_CD; m.wind = 0.5; m.curPat = 'slam'; odTele(m, { s: 'l', x: m.x, y: m.y, a: m.face, len: OD.MELEE_R + 0.8, w: 1.5, delay: 0.5, col: 'red', noGauge: true, noRec: true, hit: { mult: 1.3, cc: 'red' } }); }
    return true;
  },
  dmgIn(m, dmg) {
    const O = odS(); if (!O) return dmg;
    if (O.fall) return 0;
    const S = O.set;
    if (S && (S.k === 'norn' || S.k === 'rw' || S.k === 'dn' || S.k === 'col')) return 0;
    if (m.odHang) return 0;
    if (S && S.k === 'gj') return dmg;   // 결계가 받음 (hit 에서 되돌림)
    if (O.bound) dmg *= OD.BOUND_MUL; else if (m.odGrog > 0) dmg *= OD.GROG_MUL;
    if (O.ph === 1 && dmg >= m.hp) { dmg = Math.max(0, m.hp - 1); G.delayed.push({ t: 0, fn: () => odStartFall(m) }); }
    if (O.ph === 2 && !O.colDone && m.hp - dmg < m.maxHp * OD.COL_AT * 0.5) dmg = Math.max(0, m.hp - m.maxHp * OD.COL_AT * 0.5);   // 붕괴는 반드시 한 번
    return dmg;
  },
  hit(m, dmg) {
    const O = odS(); if (!O) return;
    const S = O.set;
    if (S && S.k === 'gj') { m.hp += dmg; S.bar -= dmg; m.flash = 0.12; return; }
    O.dmgSum += dmg;
    if (m.odGrog > 0) O.g = Math.max(Math.min(0, O.g), O.g - dmg / m.maxHp * 100 * OD.GROG_CUT);
  },
  kill(m) {
    const O = odS();
    if (m.type === 'odin1') { if (O && !O.fall) odStartFall(null); return; }   // 지속 피해 등으로 쓰러짐 → 그래도 떨어지는 왕
    for (const o of G.mobs) if (!o.dead && o !== m && (o.type === 'od_spear' || o.type === 'od_bow' || o.type === 'fenrir' || o.type === 'hb_oddenial')) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.2 }); }
    if (O) { O.set = null; O.shards = []; O.rings = []; O.skuld = null; O.stat.ending = 1; }
    G.tele = G.tele.filter(t => t.shape !== 'od');
    if (G.hb.odEnd) return; G.hb.odEnd = true;
    odSay('odin_3', '오딘: "내일이… 온다는 건가."');
    asEnding();
  },
  draw(m) { return odDrawBoss(m); },
  floor(m) { },
  top(m) { odTopBoss(m); },
};
HB.odin1 = ODIN_HB; HB.odin2 = ODIN_HB;

// 정산 소품: 운명의 실(3번 때림) · 부정의 실(체력)
HB.hb_odthread = {
  dmgIn() { return 1; },
  hit(p) { p.hp = p.maxHp; odNornCut(p); },
  draw(p) {   // 실 매듭 한 가닥 (금 · 은 · 붉은) + 맞은 횟수 구슬
    const [sx, sy] = W2S(p.x, p.y), C = OD_THREAD[p.odIdx] || OD_THREAD[0];
    ctx.save();
    odMark(sx, sy, 28, C[0], 0.5 + 0.5 * Math.sin(G.time * 6 + p.odIdx));
    ctx.globalAlpha = 1; ctx.lineCap = 'round';
    const sh = p.odHits ? Math.sin(G.time * 50) * p.odHits : 0;
    const strand = () => { for (const o of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(sx + o, sy); ctx.bezierCurveTo(sx + o - 10 + sh, sy - 22, sx + o + 10 - sh, sy - 44, sx + o * 0.4, sy - 66); ctx.stroke(); } };
    ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 7; strand(); ctx.shadowColor = C[0]; ctx.shadowBlur = 14; ctx.strokeStyle = C[0]; ctx.lineWidth = 4; strand();
    ctx.shadowBlur = 0;
    for (let i = 0; i < OD.NORN_HITS; i++) { ctx.fillStyle = i < p.odHits ? C[0] : 'rgba(30,20,10,.7)'; ctx.beginPath(); ctx.arc(sx + (i - 1) * 12, sy - 78, 4.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2; ctx.stroke(); }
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

// ---------- 그리기: 오딘 몸 (자세 · 솟아오름 · 매달림 · 잔상 · 휘청임) ----------
function odPoseOf(m) { if (m.odHang) return 'hang'; if (m.odPose) return m.odPose; return m.odArt ? 'idle' : null; }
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
  const pose = odPoseOf(m), rise = m.odRise > 0 ? m.odRise : 0, hang = m.odHang, ride = !!m.odRide, ghost = m.odGhost > 0, grog = m.odGrog > 0;
  const fallK = O && O.fall ? O.fall.t / 1.6 : 0;
  if (!pose && !rise && !ride && !ghost && !grog && !fallK && !(m.odLift > 0) && !(O && O.bound)) return false;
  const [sx, sy] = W2S(m.x, m.y);
  const lift = rise * OD.GJ_LIFT + (hang ? 70 : 0) + (ride ? 26 : 0) + (m.odLift || 0);
  if (rise || hang || m.odLift > 0) { ctx.save(); ctx.globalAlpha = 0.5; shadow(sx, sy, 22); ctx.restore(); }
  if (hang) { const b = asProp('ag_branch'); if (b) ctx.drawImage(b, sx - 90, sy - lift - 190, 180, 90); else { ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(sx - 90, sy - lift - 140); ctx.lineTo(sx + 90, sy - lift - 150); ctx.stroke(); } ctx.strokeStyle = '#c8a860'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy - lift - 145); ctx.lineTo(sx, sy - lift - 90); ctx.stroke(); }
  if (ghost && m.odGhostAt) { const [gx, gy] = W2S(m.odGhostAt[0], m.odGhostAt[1]); ctx.save(); ctx.globalAlpha = 0.3; ctx.translate(gx - sx, gy - sy); ctx.filter = 'hue-rotate(220deg) brightness(1.3)'; drawMob0(m); ctx.restore(); }
  ctx.save();
  ctx.translate(0, -lift);
  if (fallK) { ctx.globalAlpha = Math.max(0, 1 - fallK); ctx.translate(0, fallK * fallK * 160); }
  if (grog) { ctx.translate(sx, sy); ctx.rotate(Math.sin(G.time * 3) * 0.12); ctx.translate(-sx, -sy); }
  if (ghost) { ctx.save(); ctx.globalAlpha = 0.35; ctx.translate(10, -4); drawMob0(m); ctx.restore(); ctx.globalAlpha = 0.75; }
  if (!(pose && odDrawPose(m, pose))) drawMob0(m);
  ctx.restore();
  if (grog) { ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) { const a = G.time * 3 + i * 2.1; ctx.fillText('✦', sx + Math.cos(a) * 24, sy - (m._sprH || 90) - 14 + Math.sin(a) * 6); } }
  if (O && O.bound) { ctx.save(); ctx.strokeStyle = 'rgba(232,240,255,.85)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { const y = sy - 20 - i * 18; ctx.beginPath(); ctx.ellipse(sx, y, 30, 9, Math.sin(G.time + i) * 0.2, 0, 7); ctx.stroke(); } ctx.restore(); }
  return true;
}

// ---------- 그리기: 바닥 (worldTransform) ----------
function odFloor() {
  const O = odS(); if (!O) return; const m = odBoss();
  // 1페이즈: 실 매듭(금 · 은 · 붉은 실 자리) · 날실 떨림 · 창 조준선 · 반지 · 금 간 바닥
  if (O.ph === 1) {
    O.anch.forEach((a, i) => { ctx.globalAlpha = 0.7; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 0.2; ctx.beginPath(); ctx.arc(a[0], a[1], 0.55, 0, 7); ctx.stroke(); ctx.globalAlpha = 0.6 + 0.25 * Math.sin(G.time * 2 + i); ctx.strokeStyle = OD_THREAD[i][0]; ctx.lineWidth = 0.11; ctx.beginPath(); ctx.arc(a[0], a[1], 0.55, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(a[0], a[1], 0.3, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; });
    if (O.set && O.set.k === 'gj') O.runes.forEach((q, i) => { if (!O.lit[i]) return; const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], OD.GJ_SAFE); g.addColorStop(0, 'rgba(170,230,255,.45)'); g.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], OD.GJ_SAFE, 0, 7); ctx.fill(); });
    const Sh = O.shim; if (Sh) Sh.dirs.forEach((a, i) => {
      const t0 = Sh.t0 + i * OD.HORSE_SHIM; if (G.time < t0) return; const hot = G.time < t0 + 0.6;
      ctx.save(); ctx.translate(O.cx, O.cy); ctx.rotate(a); ctx.strokeStyle = hot ? 'rgba(255,240,170,.95)' : 'rgba(255,230,150,.35)'; ctx.lineWidth = hot ? 0.14 : 0.06;
      for (const off of [-0.5, 0, 0.5]) { ctx.beginPath(); for (let k = -OD.R1; k <= OD.R1; k += 0.5) { const y = off + (hot ? Math.sin(k * 3 + G.time * 40) * 0.12 : 0); k === -OD.R1 ? ctx.moveTo(k, y) : ctx.lineTo(k, y); } ctx.stroke(); }
      ctx.restore();
    });
    if (O.aim && m) { ctx.save(); ctx.setLineDash([0.4, 0.3]); ctx.strokeStyle = O.aim.t < OD.SPEAR_LOCK ? 'rgba(255,90,40,.9)' : 'rgba(255,226,122,.7)'; ctx.lineWidth = 0.07; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + Math.cos(O.aim.a) * 30, m.y + Math.sin(O.aim.a) * 30); ctx.stroke(); ctx.restore(); }
    if (O.fall) { const k = Math.min(1, O.fall.t / 2); ctx.save(); ctx.strokeStyle = 'rgba(20,10,0,.85)'; ctx.lineWidth = 0.18; for (let i = 0; i < 14; i++) { let a = i * 0.449 + 0.3, x = O.cx, y = O.cy; ctx.beginPath(); ctx.moveTo(x, y); for (let s = 0; s < 8 * k; s++) { a += Math.sin(i * 7 + s * 3) * 0.35; x += Math.cos(a) * 2.4; y += Math.sin(a) * 2.4; ctx.lineTo(x, y); } ctx.stroke(); } if (O.fall.t > 1.2) { ctx.fillStyle = `rgba(0,0,0,${Math.min(0.85, (O.fall.t - 1.2) * 0.6)})`; ctx.beginPath(); ctx.arc(O.cx, O.cy, (O.fall.t - 1.2) * 12, 0, 7); ctx.fill(); } ctx.restore(); }
  }
  for (const R of O.rings) for (const z of odRingZones(R)) { const g = ctx.createRadialGradient(z[0], z[1], 0, z[0], z[1], z[2]); g.addColorStop(0, 'rgba(255,230,120,.55)'); g.addColorStop(0.75, 'rgba(255,190,40,.4)'); g.addColorStop(1, 'rgba(200,140,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(z[0], z[1], z[2], 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 0.18; ctx.beginPath(); ctx.arc(z[0], z[1], z[2], 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(255,215,90,1)'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(z[0], z[1], z[2] * 0.82, 0, 7); ctx.stroke(); }
  // 2페이즈: 펜리르의 그림자 · 룬 원 · 룬 빛 · 스쿨드의 자리
  if (O.ph === 2) {
    const S = O.set, holes = S && S.k === 'dn' ? S.circles : null;
    ctx.save(); ctx.beginPath(); ctx.arc(O.cx, O.cy, 60, 0, 7);
    if (holes && O.R < 0.5) for (const q of holes) { ctx.moveTo(q[0] + OD.DN_CR, q[1]); ctx.arc(q[0], q[1], OD.DN_CR, 0, 7, true); }
    else { ctx.moveTo(O.cx + O.R, O.cy); ctx.arc(O.cx, O.cy, Math.max(0.1, O.R), 0, 7, true); if (holes) for (const q of holes) { ctx.moveTo(q[0] + OD.DN_CR, q[1]); ctx.arc(q[0], q[1], OD.DN_CR, 0, 7, true); } }
    ctx.fillStyle = 'rgba(8,4,10,.72)'; ctx.fill('evenodd');
    if (O.R > 0.5) { ctx.fillStyle = 'rgba(30,6,14,.85)'; const n = Math.max(12, Math.round(O.R * 3)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + G.time * 0.05, h = 0.6 + 0.25 * Math.sin(G.time * 3 + i * 1.7); ctx.beginPath(); ctx.moveTo(O.cx + Math.cos(a - 0.08) * (O.R + 0.3), O.cy + Math.sin(a - 0.08) * (O.R + 0.3)); ctx.lineTo(O.cx + Math.cos(a) * (O.R - h), O.cy + Math.sin(a) * (O.R - h)); ctx.lineTo(O.cx + Math.cos(a + 0.08) * (O.R + 0.3), O.cy + Math.sin(a + 0.08) * (O.R + 0.3)); ctx.fill(); } }
    ctx.restore();
    if (holes) for (const q of holes) { ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 0.22; ctx.beginPath(); ctx.arc(q[0], q[1], OD.DN_CR, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(215,180,255,1)'; ctx.lineWidth = 0.12; ctx.beginPath(); ctx.arc(q[0], q[1], OD.DN_CR, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(160,220,255,.5)'; ctx.beginPath(); ctx.arc(q[0], q[1], OD.DN_CR * 0.7, G.time, G.time + 4); ctx.stroke(); }
    if (O.skuld) { const k = O.skuld; const g = ctx.createRadialGradient(k.x, k.y, 0, k.x, k.y, OD.SKULD_R + 0.4); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.6, 'rgba(210,225,255,.55)'); g.addColorStop(1, 'rgba(190,210,255,0)'); ctx.globalAlpha = Math.min(1, k.t) * (0.8 + 0.2 * Math.sin(G.time * 5)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(k.x, k.y, OD.SKULD_R + 0.4, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 0.22; ctx.beginPath(); ctx.arc(k.x, k.y, OD.SKULD_R, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.1; ctx.stroke(); ctx.globalAlpha = 1; }
  }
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
      ctx.filter = 'none'; ctx.shadowBlur = 0; if (lit && O.set && (O.set.k === 'gj' || O.set.k === 'gj2')) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(G.time * 4 + i); ctx.fillStyle = '#bfeaff'; ctx.beginPath(); ctx.arc(x, y - 44, 9, 0, 7); ctx.fill(); }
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
  else if (o.s === 'k') { ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, o.len, o.a - o.arc / 2, o.a + o.arc / 2); ctx.closePath(); ctx.fill(); edge(); ctx.fillStyle = `rgba(${C},.6)`; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, o.len * k, o.a - o.arc / 2, o.a + o.arc / 2); ctx.closePath(); ctx.fill(); }
  else if (o.s === 'h') {
    const L = odStageR() + 3; ctx.save(); ctx.beginPath(); ctx.arc(o.x, o.y, L, 0, 7); ctx.clip(); ctx.translate(o.x, o.y); ctx.rotate(Math.atan2(o.ny, o.nx));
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
  if (O.ph === 1) {
    // 반정산 실: 실 자리 → 옥좌의 오딘
    if (O.set && O.set.k === 'norn' && m) {
      const [bx, by] = W2S(m.x, m.y), S = O.set; const n3 = asProp('ag_norn3'); if (n3) { ctx.save(); ctx.globalAlpha = 0.95; ctx.drawImage(n3, bx + 30, by - 120, 70, 100); ctx.restore(); }
      for (const p of S.props) { if (p.dead) continue; const [ax, ay] = W2S(p.x, p.y), C = OD_THREAD[p.odIdx]; ctx.save(); ctx.strokeStyle = C[0]; ctx.globalAlpha = 0.35 + 0.55 * (S.t / S.max); ctx.lineWidth = 3; ctx.shadowColor = C[0]; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(ax, ay - 50); ctx.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 120, bx, by - 80); ctx.stroke(); ctx.restore(); }
    }
    // 떨어진 궁니르
    if (O.dropSpear) { const D = O.dropSpear; D.t += 1 / 60; const [x, y] = W2S(D.x, D.y), img2 = asProp('ag_gungnir'), h = Math.max(0, 200 - D.t * 600); if (D.t > 12) O.dropSpear = null; else { ctx.save(); ctx.translate(x, y - h); ctx.rotate(0.9); if (img2) ctx.drawImage(img2, -50, -12, 100, 24); else { ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(50, 0); ctx.stroke(); } ctx.restore(); } }
  }
  // 날아가는 궁니르 · 창 조각
  const drawSpear = (x, y, a, len) => { const [sx, sy] = W2S(x, y), [tx, ty] = W2S(x + Math.cos(a), y + Math.sin(a)); odSpearAt(sx, sy - 40, Math.atan2(ty - sy, tx - sx), len); };
  for (const s of O.spears) drawSpear(s.x, s.y, s.a, 56);
  for (const s of O.shards) drawSpear(s.x, s.y, Math.atan2(s.vy, s.vx) + G.time * 8, 18);
  // 창끝 금빛 · 외눈
  if (m && O.aim) { const [x, y0] = W2S(m.x, m.y), h = (m._sprH || 100) * 0.92, y = y0 + 10; const r = 8 + 6 * Math.sin(G.time * 20); const g = ctx.createRadialGradient(x + 26, y - h - 10, 0, x + 26, y - h - 10, r * 3); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.4, 'rgba(255,220,100,.8)'); g.addColorStop(1, 'rgba(255,200,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 26, y - h - 10, r * 3, 0, 7); ctx.fill(); }
  if (m && m.odEye > 0) { const [x, y] = W2S(m.x, m.y), h = (m._sprH || 100) - (m.odRise || 0) * 0; const g = ctx.createRadialGradient(x + 4, y - h * 0.88, 0, x + 4, y - h * 0.88, 26); g.addColorStop(0, 'rgba(230,250,255,1)'); g.addColorStop(0.35, 'rgba(90,170,255,.9)'); g.addColorStop(1, 'rgba(40,110,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 4, y - h * 0.88, 26, 0, 7); ctx.fill(); }
  // 2페이즈: 아홉 밤의 룬 빛 · 되감기 잔상 · 부정의 실 · 스쿨드
  if (O.hang) { const on = asProp('ag_rune_on'), off = asProp('ag_rune_off'); for (const L of O.hang.lights) { if (G.time < L.at) continue; const [x, y] = W2S(L.q[0], L.q[1]); odMark(x, y, 22, L.on ? '#bff3ff' : '#55606a', L.on ? 0.6 + 0.4 * Math.sin(G.time * 6 + L.q[0]) : 0); ctx.save(); if (L.on) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(G.time * 6 + L.q[0]); const g = ctx.createRadialGradient(x, y - 10, 0, x, y - 10, 30); g.addColorStop(0, 'rgba(200,240,255,.9)'); g.addColorStop(1, 'rgba(100,200,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 10, 30, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } const im = L.on ? on : off; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 6; if (im) ctx.drawImage(im, x - 24, y - 40, 48, 48); else if (L.on) { ctx.fillStyle = '#bff3ff'; ctx.fillRect(x - 4, y - 24, 8, 16); } ctx.shadowBlur = 0; ctx.restore(); } }
  if (O.set && O.set.k === 'rw') { const S = O.set, [x, y] = W2S(S.ex, S.ey); ctx.save(); ctx.globalAlpha = 0.45 + 0.15 * Math.sin(G.time * 8); ctx.shadowColor = '#c8b2ff'; ctx.shadowBlur = 18; ctx.fillStyle = '#c8d2ff'; ctx.beginPath(); ctx.ellipse(x, y - 22, 9, 18, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 46, 8, 0, 7); ctx.fill(); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#e0d8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 16 + 6 * (S.ov / OD.RW_HOLD), 7, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  if (O.set && O.set.k === 'dn' && m) { const [bx, by] = W2S(m.x, m.y); for (const p of O.set.props) { if (p.dead) continue; const [ax, ay] = W2S(p.x, p.y); ctx.save(); ctx.strokeStyle = '#8a3ad0'; ctx.shadowColor = '#c86bff'; ctx.shadowBlur = 12; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ax, ay - 40); ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 70 + Math.sin(G.time * 3 + p.odIdx) * 10, bx, by - 80); ctx.stroke(); ctx.restore(); } }
  if (O.skuld) { const k = O.skuld, img = asProp('ag_skuld'), [x, y] = W2S(k.x, k.y); ctx.save(); ctx.globalAlpha = Math.min(1, k.t); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 8; if (img) ctx.drawImage(img, x - 36, y - 50, 72, 72); ctx.restore(); }
  // 나에게 붙은 것: 낙인 · 꿰뚫어 봄 · 실 보호막
  if (!PS.dead) {
    const [px, py] = W2S(PS.x, PS.y);
    if (O.brands.length) { ctx.save(); ctx.globalAlpha = 0.75 + 0.2 * Math.sin(G.time * 5); ctx.strokeStyle = '#d01828'; ctx.lineWidth = 2.5; for (let i = 0; i < O.brands.length; i++) { ctx.beginPath(); ctx.ellipse(px, py, 22 + i * 7, 9 + i * 3, 0, 0, 7); ctx.stroke(); } ctx.font = '900 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff3040'; for (let i = 0; i < O.brands.length; i++) ctx.fillText('ᛟ', px - 8 * (O.brands.length - 1) + i * 16, py - 92); ctx.restore(); }
    if (O.pierce > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, O.pierce) * (0.7 + 0.3 * Math.sin(G.time * 9)); const g = ctx.createRadialGradient(px, py - 104, 0, px, py - 104, 14); g.addColorStop(0, '#eaffff'); g.addColorStop(0.5, '#4aa0ff'); g.addColorStop(1, 'rgba(40,110,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py - 104, 14, 9, 0, 0, 7); ctx.fill(); ctx.restore(); }
    if (O.shield) { ctx.save(); ctx.strokeStyle = 'rgba(235,242,255,.9)'; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(px, py - 30, 20, 34, G.time * 1.5 + i * 1.05, 0, 7); ctx.stroke(); } ctx.restore(); }
  }
  // 떨어지는 왕: 화면이 어두워짐
  if (O.fall && O.fall.t > 2) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, (O.fall.t - 2) / (OD.FALL_T - 2))})`; ctx.fillRect(0, 0, CW, CH); }
}
function odTopBoss(m) {   // 운명의 실 게이지 (보스 체력 막대 아래) · 결계 · 정산 시간 실
  const O = odS(); if (!O || O.fall || !m.aggro || m !== G.bossTarget && !(Math.hypot(m.x - PS.x, m.y - PS.y) < 22)) return;
  const w = Math.min(560, CW * 0.7), x0 = CW / 2 - w / 2;
  let y = 85;
  if (O.set && O.set.bar != null) {   // 보라색 결계
    const S = O.set, k = Math.max(0, S.bar / S.barMax);
    ctx.fillStyle = 'rgba(10,0,20,.75)'; ctx.fillRect(x0 - 2, y - 2, w + 4, 9); ctx.fillStyle = '#9a3aff'; ctx.fillRect(x0, y, w * k, 5); ctx.fillStyle = 'rgba(230,200,255,.5)'; ctx.fillRect(x0, y, w * k, 1.5);
    y += 9;
  }
  const g = Math.max(0, O.g) / 100, sett = !!O.set && O.set.k !== 'col';   // v0.70: 풀린 룬 유예(안쪽 값 음수)는 화면에 0
  ctx.fillStyle = 'rgba(20,12,0,.75)'; ctx.fillRect(x0 - 2, y - 2, w + 4, 9);
  const grd = ctx.createLinearGradient(x0, 0, x0 + w, 0); grd.addColorStop(0, '#b8862a'); grd.addColorStop(0.5, '#ffd84d'); grd.addColorStop(1, '#fff3c0');
  ctx.fillStyle = grd; ctx.fillRect(x0, y, w * g, 5);
  ctx.strokeStyle = 'rgba(255,250,220,.6)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i <= w * g; i += 6) { ctx.moveTo(x0 + i, y + 1); ctx.lineTo(x0 + i + 4, y + 5); } ctx.stroke();
  if (O.v2) OD1.G_AT.forEach((q, i) => { ctx.fillStyle = O.gk > i ? 'rgba(255,255,255,.25)' : '#fff6d0'; ctx.fillRect(x0 + w * q / 100 - 1, y - 3, 2, 12); }); else { ctx.fillStyle = O.halfDone ? 'rgba(255,255,255,.25)' : '#fff6d0'; ctx.fillRect(x0 + w / 2 - 1, y - 3, 2, 12); }
  if (sett || (O.set && O.set.k === 'col')) { const k = Math.max(0, O.set.t / O.set.max); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x0 + w / 2 - w / 2 * k, y + 7, w * k, 1.5); }
  if (g >= 0.9 && !O.set) { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(G.time * 10); ctx.fillStyle = '#fff'; ctx.fillRect(x0, y, w * g, 6); ctx.globalAlpha = 1; }
  if (O.v2) odPartBars(O, x0, y + 13, w);
}

// ---------- 맵에 남는 것 (몬스터와 상관없이): 자취 기록 · 스킬 기록 · 낙인 · 꿰뚫어 봄 · 떨어지는 왕 ----------
function odGlobalTick(dt) {
  const O = odS(); if (!O || !P) return;
  odFallTick(dt);
  O.histT -= dt; if (O.histT <= 0) { O.histT = 0.1; O.hist.push({ t: G.time, x: PS.x, y: PS.y, hp: P.hp }); while (O.hist.length && O.hist[0].t < G.time - 13) O.hist.shift(); }
  for (const id in PS.cds) { const v = PS.cds[id] || 0, pv0 = O.cdPrev[id] || 0; if (v > pv0 + 0.3) { O.slog.push({ id, t: G.time }); if (O.slog.length > 20) O.slog.shift(); } O.cdPrev[id] = v; }
  if (O.pierce > 0) O.pierce -= dt;
  if (O.brands.length) {
    O.brands = O.brands.map(b => b - dt).filter(b => b > 0);
    if (!O.brands.length) O.bcap = null; else if (!PS.dead) { if (O.bcap == null) O.bcap = P.hp; P.hp = Math.min(P.hp, O.bcap); O.bcap = Math.min(O.bcap, P.hp); }
  }
  if (O.skuld) { const k = O.skuld; k.t -= dt; if (!PS.dead && Math.hypot(PS.x - k.x, PS.y - k.y) < OD.SKULD_R) { O.shield = true; O.skuld = null; sfx('buff'); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.4, col: '#e8f0ff', max: 0.6 }); odStat('shieldGot'); } else if (k.t <= 0) O.skuld = null; }
  // 2페이즈: 그림자 밖은 펜리르가 갉아먹음
  if (O.ph === 2 && !O.fall && !PS.dead && !(O.set && O.set.k === 'dn') && Math.hypot(PS.x - O.cx, PS.y - O.cy) > O.R && odBoss() && odBoss().aggro) {
    O.dotT = (O.dotT || 0) - dt; if (O.dotT <= 0) { O.dotT = 0.5; trueHurt(P.d.maxHp * OD.R2_DOT * 0.5, '#a04060'); }
  }
}
HB_GLOBAL.tick.push(odGlobalTick);
HB_GLOBAL.floor.push(odFloor);
HB_GLOBAL.top.push(odTop);

// v0.59 팀장: 오딘이 부르는 에인헤랴르는 에인헤랴르 원화를 씀
if (MONSTERS.od_spear && !MONSTERS.od_spear.art) MONSTERS.od_spear.art = 'einherjar_spear';
if (MONSTERS.od_bow && !MONSTERS.od_bow.art) MONSTERS.od_bow.art = 'einherjar_bow';
