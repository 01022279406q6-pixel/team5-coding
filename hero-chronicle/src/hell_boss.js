// ========== v0.67 헬 (4번째 루프) H5-2 보스 ① — 제한 시간 · 시간 초과 벌칙 · 되감기 · 광폭화 (공용) ==========
// 기획: docs/헬_기획안.md 1-1 ~ 1-6 · 9장 「H5-2 보스 ①」, 문구: docs/스크립트_헬.md 1-4 ~ 1-7.
// 아스가르드(asgard.js)의 asTimerTick · asRewind · asTimerTop 을 이 파일의 공용 함수로 옮김:
//   hlTimerTick(dt)  매 프레임 (game.js update) — 모래시계 · 시간 초과 벌칙 · 되감기 문턱 · 광폭화 문턱
//   hlRewind(g)      경고 3초가 끝난 순간 — 보스방을 「경고 시작 − 10초」로 되감음
//   hlEnrage(o)      보스 HP 30% 아래 광폭화 (이동 +25% · 패턴 간격 −30% · 붉은 오라)
//   hlTimerTop()     화면: ⌛ 남은 시간 · 붉은 테두리 · 되감기 경고 · (보스 HP 막대 옆 글은 hlHud)
// 켜지는 곳: 아스가르드 보스 · 네임드 방(회차 상관없이 — 지금처럼) + 헬 회차 스토리의 모든 막 보스 · 네임드 (무한 헬은 H5-4).
//   노말 · 하드 · 나이트메어 · 무한 · 쇼룸에서는 아무것도 붙지 않음.
// 보관함: G.hlt (맵마다 새로) — G.hl 은 종막 요르문간드 「뱀의 고리」(boss.js)가 이미 쓰고 있어 이름을 G.hlt 로 함.
//   G.hlt.groups[key] = { key, limit, t, over, atkUp, snaps, snapT, rewound, warn, tickS }
//   key: 보스방 · 아스가르드 = 'room' (쌍둥이 · 분열은 한 묶음, HP 합) / 보스방이 아닌 맵(이끼 동굴의 왕 말랑이 · 박쥐 우두머리)은 보스마다 따로
// 아스가르드 호환: G.as.over · G.as.rewound 는 hb_odin.js · hb_as.js 가 읽으므로 거울로 같이 씀.

// ---------- 수치 (헬_기획안 1-1 ~ 1-4) ----------
const HELL_TIME = { _boss: 180, _named: 120, garm: 180, hrym: 180, helshadow: 180, jormungandr: 180, runeFetter: 180 };   // 1-1: 막 보스 · 4천왕 · 룬 족쇄 3분, 네임드 2분
const HL_OVER = { aspd: 1.5, warn: 0.7, cd: 0.7, regen: 0.1, atkEvery: 30, atkMul: 1.05 };   // 1-2: 공속 +50% · 경고 −30% · 주기 −30% · 1분에 최대 HP 10% · 30초마다 공격력 +5%(곱)
const HL_FLOOR = { cd: 0.5, warn: 0.8 };   // 1-2 하한: 패턴 간격은 원래의 0.5배 아래로 · 경고 시간은 0.8초 아래로 안 내려감
const HL_RW = { at: 0.5, warn: 3, back: 10, keep: 2, snapDt: 0.5, snapN: 28 };   // 1-3: HP 50% · 경고 3초 · 경고 시작 10초 전으로 · 경고 중 피해 ×2 남김 · 0.5초 × 28개(14초)
const HL_ENR = { at: 0.3, spd: 1.25, cd: 0.7 };   // 1-4: HP 30% · 이동 +25% · 패턴 간격 −30%
const HL_TICK_FROM = 10;   // 마지막 10초 째깍

// ---------- 소리 (사운드 E1 이 오기 전까지 있는 소리로 대신 — 이름 · 대체를 여기 한 곳에) ----------
// 파일(media/sfx/sfx_<이름>.mp3)을 넣으면 HL_SFX_READY 에 이름을 적을 것 → SFX_FILES 에 들어가 미리 불러지고, 그 소리를 씀.
// (없는 파일을 미리 부르면 404 가 콘솔 오류로 찍혀 시험이 흔들리므로, 파일이 들어온 것만 적음)
const HL_SFX = { tick: ['hourglass_tick', 'click'], over: ['time_over', 'warn'], rewindWarn: ['rewind_warn', 'warn'], rewind: ['rewind', 'whoosh'], enrage: ['enrage', 'roar'] };
const HL_SFX_READY = ['hourglass_tick', 'time_over', 'rewind_warn', 'rewind', 'enrage'];   // v0.67 사운드 E1 S112~S116 받음
for (const n of HL_SFX_READY) if (!SFX_FILES.includes(n)) SFX_FILES.push(n);
function hlSfx(k) { const S = HL_SFX[k]; if (!S) return; if (SFXBUF['sfx_' + S[0]]) sfx(S[0]); else if (S[1]) sfx(S[1]); }

// ---------- 대사 · 알림 (스크립트_헬 1-4 ~ 1-7 — 패턴을 알려 주는 문구 없음) ----------
const HL_TXT = {
  over: '⌛ 모래시계가 다 떨어졌다',
  rewindWarn: '⏳ 모래가 거꾸로 솟는다…',
  rewind: '⏪ 하루가 되감긴다',
  enrageFirst: '🔥 실이 끊어지기 직전이다 — 보스가 날뛴다',
  rewindBoss: '…방금, 이 말을 했었나?',
  hgBox: '보스와 마주 서자, 보스의 머리 위 하늘에서 금빛 가루가 한 줄기로 모여 떨어지기 시작한다. 모래시계처럼.<br>보스의 몸에 감긴 실이 그 모래가 떨어질 때마다 조금씩, 조금씩 조여 든다.',
  overBox: '마지막 모래가 떨어지자, 보스를 묶은 실이 끝까지 조여진다. 보스의 눈이 흐려지고, 몸이 실을 따라 움직인다. 화면 가장자리가 붉게 물든다.<br>늦었다. 그래도 — 아직 끝난 건 아니다.',
  rewindBox: '세상이 한 번 숨을 들이쉬듯 뒤로 당겨진다. 방금 휘두른 칼이 다시 손에 있고, 방금 받은 상처가 사라져 있다. 보스도 방금 그 자리에 서 있다.<br>보스의 몸 몇 군데에 금빛 실 가루가 들러붙어 반짝인다. 되감긴 실 틈에 끼어 미처 지워지지 못한 자국처럼.<br>위에서 누군가 이 싸움을 되감았다. 손이 떨렸다.',
};
// 보스마다 한 줄 (각 막 「보스방 입장 · 전투 대사」 — H5-3 에서 채움): HL_LINES[type] = { over, rewind, enrage }
const HL_LINES = {};
function hlLine(o, k) { const L = HL_LINES[o.type]; return L && L[k] || null; }
function hlStory() { return isHell() && !!G.map && !G.map.asgard && !G.map.inf; }   // 이야기 상자 · 외침은 헬 스토리에서만 (아스가르드는 자기 이야기가 있음)
function hlFirst(flag, title, txt) { if (!hlStory() || P.flags[flag]) return; P.flags[flag] = true; setTimeout(() => nmbPages([[title, null, txt]]), 400); }

// ---------- 켜는 조건 · 묶음 ----------
function hlOn() { return !!G.map && !G.map.showroom && !G.map.inf && (!!G.map.asgard || isHell()); }
function hlLimitOf(o) {
  if (G.map.asgard) { const c = AS_CHAIN[AS_IDX[G.map.id]]; return c && c.time || 0; }
  return HELL_TIME[o.type] || (o.d.boss ? HELL_TIME._boss : HELL_TIME._named);
}
function hlIsBoss(o) {   // 헬 스토리: 맵에 놓인(unique) 보스 · 네임드 — 분신 · 소품 · 시험용 헬은 빼고
  const d = o.d; return !!o.unique && !!(d.boss || d.named) && !d.still && !d.noHit && !d.clone && !d.mistclone && !d.core;
}
function hlKeyOf(o) { return G.map.asgard || G.map.bossRoom ? 'room' : o.type; }
function hlGrp(key) {
  const H = G.hlt; if (!H) return null;
  return H.groups[key] || (H.groups[key] = { key, limit: 0, t: 0, over: 0, atkUp: 0, snaps: [], snapT: 0, rewound: false, warn: null, tickS: 0 });
}
function hlRoomGrp() { return G.hlt && G.hlt.groups.room || null; }   // 보스방(사망 기억 · hell.js hlKeepSnap 이 읽음)
function hlMembers(g) { return G.mobs.filter(o => !o.dead && o.hlGrp === g.key); }
// 새로 생긴 보스도 붙임 (쌍둥이가 되살아남 · 나중에 나오는 보스 · 작은 왕 말랑이)
function hlTag() {
  const H = G.hlt; if (!H) return;
  for (const o of G.mobs) {
    if (o.dead || o.hlGrp) continue;
    let key = null, lead = false;
    if (G.map.asgard) { if (o.asBoss) { key = 'room'; lead = true; } }
    else if (hlIsBoss(o)) { key = hlKeyOf(o); lead = true; }
    else if (o.type === 'hb_kslime') key = H.groups.room ? 'room' : H.groups.kingSlime ? 'kingSlime' : null;   // 1-3: 분열은 살아 있는 보스 HP 합
    if (!key) continue;
    const g = hlGrp(key); o.hlGrp = key; o.hlLead = lead;
    if (lead) g.limit = Math.max(g.limit, hlLimitOf(o));
  }
}

// ---------- 맵에 들어설 때 (game.js loadMap — nmMapEnter 다음) ----------
function hlMapEnter(m) {
  G.hlt = null; const K = G.hlKeep; G.hlKeep = null;
  if (!hlOn()) return;
  G.hlt = { groups: {}, fx: [], flash: 0 };
  hlTag();
  // 1-6 사망 기억: 남은 시간(45초 규칙은 hell.js 가 이미 적용) · 되감기를 썼는지 · 페이즈 — 초과 상태 · 쌓인 공격력은 풀린 채로
  const g = hlRoomGrp();
  if (K && g && !m.asgard) {
    if (K.left != null) g.t = Math.max(0, g.limit - K.left);
    g.rewound = !!K.rewound;
    for (const o of G.mobs) { const ph = K.phase && K.phase[o.type]; if (ph != null && !o.dead && o.hlGrp && ph > (o.phase || 0)) o.phase = ph; }
  }
  if (m.asgard && G.as) { G.as.over = 0; G.as.rewound = false; }
}

// ---------- 매 프레임 ----------
function hlTimerTick(dt) {
  const H = G.hlt; if (!H) return;
  if (H.flash > 0) H.flash -= dt;
  hlFxTick(dt);
  if (PS.dead) return;
  hlTag();
  for (const key in H.groups) hlGroupTick(H.groups[key], dt);
}
function hlGroupTick(g, dt) {
  const B = hlMembers(g), L = B.filter(o => o.hlLead);
  if (!L.length) { g.warn = null; for (const o of B) o.hlFast = false; return; }   // 경고 중에 보스가 쓰러지면 되감기 없음
  if (!g.limit) return;
  const engaged = B.some(o => o.aggro || G.bossTarget === o);
  if (!engaged && !g.warn) return;   // 보스가 나를 알아챈 순간부터 흐름
  if (!g.started) { g.started = true; if (!G.map.asgard) hlFirst('hl_seen_hg', '⌛ 모래시계', HL_TXT.hgBox); }
  g.t += dt;
  const noRw = L.some(o => o.d.noRewind);   // 오딘은 자기 방식(반정산)이 있음
  // 되감기 (1-3)
  if (!noRw) {
    g.snapT -= dt;
    if (g.snapT <= 0) { g.snapT = HL_RW.snapDt; g.snaps.push({ t: g.t, px: PS.x, py: PS.y, php: P.hp, mobs: B.map(o => ({ o, hp: o.hp, x: o.x, y: o.y })) }); while (g.snaps.length > HL_RW.snapN) g.snaps.shift(); }
    if (g.warn) { g.warn.t -= dt; hlWarnFx(g, B, dt); if (g.warn.t <= 0) hlRewind(g); }
    else if (!g.rewound) {
      const hp = B.reduce((s, o) => s + Math.max(0, o.hp), 0), mx = B.reduce((s, o) => s + o.maxHp, 0);
      if (mx > 0 && hp / mx <= HL_RW.at && g.snaps.length > 4) hlRewindWarn(g, B);
    }
  }
  // 시간 초과 (1-2)
  const left = g.limit - g.t;
  if (!g.over && left > 0 && left <= HL_TICK_FROM) { const s = Math.ceil(left); if (s !== g.tickS) { g.tickS = s; hlSfx('tick'); } }
  if (g.t > g.limit) {
    if (!g.over) hlOverStart(g, L);
    for (const o of B) if (o.hp > 0) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * HL_OVER.regen / 60 * dt);
    const k = Math.floor((g.t - g.limit) / HL_OVER.atkEvery);
    while ((g.atkUp || 0) < k) { g.atkUp = (g.atkUp || 0) + 1; for (const o of B) o.atk = Math.round(o.atk * HL_OVER.atkMul); }
    if (Math.random() < dt * 6) for (const o of L) H_sand(o, '#ffd84d', -1);
  }
  // 광폭화 (1-4) · 패턴 간격 · 공속
  for (const o of L) {
    if (!o.hlEnr && !o.d.noRewind && o.hp > 0 && o.hp / o.maxHp < HL_ENR.at) hlEnrage(o);
    hlCdMul(o, g);
    o.hlFast = !!g.over && !o.d.noRewind;
  }
}
function H_sand(o, col, dir) { const H = G.hlt; if (!H || H.fx.length > 160) return; H.fx.push({ o, ox: rand(-14, 14), z: dir > 0 ? rand(0, 20) : rand(50, 80), vz: dir * rand(30, 60), t: 0, max: rand(0.7, 1.2), col }); }
function hlFxTick(dt) { const H = G.hlt; for (const p of H.fx) { p.t += dt; p.z += p.vz * dt; } H.fx = H.fx.filter(p => p.t < p.max && !p.o.dead); }

// 패턴 간격 곱 (1-2 · 1-4 · 하한) — bossAI 'pattern' 은 m.cdMul 로 patCd 를 곱하고, 오딘은 1/cdMul 로 빨라짐 (hb_odin.js)
function hlCdMul(o, g) {
  let base = (o.hlEnr && !o.d.as ? HL_ENR.cd : 1) * (g.over ? HL_OVER.cd : 1);   // 아스가르드 보스의 광폭화는 원래 있던 분노(enrageAt 0.3 — 이동 ×1.3 · 패턴 ×1.4)가 맡음
  if (base < 1) {
    const already = (hardRules() && !o.d.as ? 0.88 : 1) * (o.enraged ? 1 / 1.4 : 1);   // 하드 「간격 −12%」 · 하드 분노(patCd ×1.4)
    base = Math.max(base, Math.min(1, HL_FLOOR.cd / already));
    o.cdMul = base; o.hlCd = true;
  } else if (o.hlCd) { o.cdMul = 1; o.hlCd = false; }
}

// ---------- 시간 초과 (1-2) ----------
function hlOverStart(g, L) {
  g.over = 1; g.atkUp = 0;
  if (G.map.asgard && G.as) G.as.over = 1;
  toast(HL_TXT.over, 'warn', 3000); hlSfx('over'); G.shake = Math.max(G.shake || 0, 6);
  for (const o of L) { const t = hlLine(o, 'over'); if (t) { hbSay(o, t); break; } }
  hlFirst('hl_seen_over', '⌛ 시간 초과', HL_TXT.overBox);
}
// 경고 시간 ×0.7 (하한 0.8초) — 시간을 넘긴 보스가 살아 있는 동안 그 맵의 모든 장판 경고 (오딘은 자기 방식이 있어 뺌)
function hlOverWarn() {
  const H = G.hlt; if (!H) return false;
  for (const key in H.groups) { const g = H.groups[key]; if (g.over && hlMembers(g).some(o => o.hlLead && !o.d.noRewind)) return true; }
  return false;
}
{ const orig = tele; tele = function (o) {
  if (o && o.delay > HL_FLOOR.warn && hlOverWarn()) o.delay = Math.max(HL_FLOOR.warn, o.delay * HL_OVER.warn);
  return orig(o);
}; }
// 공격 속도 +50% (기본 공격 간격 · 동작 시간) · 패턴 간격 곱을 직접 안 쓰는 AI(그롬 · 왕 말랑이 · 박쥐 우두머리)도 같은 곱으로
{ const orig = updateMob; updateMob = function (m, dt) {
  if (m.hlGrp && !m.dead) {
    if (m.hlFast) { const x = dt * (HL_OVER.aspd - 1); if (m.atkCd > 0) m.atkCd -= x; if (m.wind > 0) m.wind = Math.max(0.0001, m.wind - x); }
    if (m.hlCd && m.cdMul < 1 && m.d.ai && m.d.ai !== 'pattern') m.patCd -= dt * (1 / m.cdMul - 1);
  }
  return orig(m, dt);
}; }
// 기믹 주기 −30%: 시간을 넘긴 보스의 하드 기믹(HB tick)이 1/0.7 배 빠르게 돎
{ const orig = hbMobTick; hbMobTick = function (m, dt) { return orig(m, m.hlFast ? dt / HL_OVER.cd : dt); }; }

// ---------- 되감기 (1-3) ----------
function hlRewindWarn(g, B) {
  g.rewound = true;   // 그 보스방에서 한 번 (경고 중에 쓰러져도 다시 안 씀)
  if (G.map.asgard && G.as) G.as.rewound = true;
  g.warn = { t: HL_RW.warn, start: g.t, hp: new Map(B.map(o => [o, o.hp])) };
  hlSfx('rewindWarn'); toast(HL_TXT.rewindWarn, 'boss', 2600);
}
function hlWarnOn(o) { const H = G.hlt; const g = H && o && o.hlGrp && H.groups[o.hlGrp]; return !!(g && g.warn); }
function hlWarnFx(g, B, dt) { if (Math.random() < dt * 30) for (const o of B) if (o.hlLead) H_sand(o, '#ffe27a', 1); }
function hlRewind(g) {
  const W = g.warn; g.warn = null; if (!W) return;
  const S = g.snaps, at = W.start - HL_RW.back;
  const s = S.find(q => q.t >= at) || S[0]; if (!s) return;
  for (const r of s.mobs) {
    const o = r.o; if (o.dead || !G.mobs.includes(o)) continue;
    const lost = Math.max(0, (W.hp.has(o) ? W.hp.get(o) : o.hp) - o.hp);   // 경고 3초 동안 준 피해 × 2 는 남음
    o.hp = Math.max(1, Math.min(o.maxHp, r.hp - lost * HL_RW.keep));
    if (!G.map.isBlocked(r.x, r.y)) { o.x = r.x; o.y = r.y; }
  }
  if (!G.map.isBlocked(s.px, s.py)) { PS.x = s.px; PS.y = s.py; }
  P.hp = Math.max(1, Math.min(P.d.maxHp, s.php));
  G.tele = []; G.projs = [];   // 장판 · 날아가는 것은 지움 (소품 · 기믹 숫자 · 졸개 · 계약 · 모래시계는 그대로)
  toast(HL_TXT.rewind, 'boss', 2600); G.shake = 10; jingle('rewind'); hlSfx('rewind');
  addFx({ k: 'ring', x: PS.x, y: PS.y, r: 6, col: '#ffe27a', max: 0.8 });
  for (const r of s.mobs) if (!r.o.dead) addFx({ k: 'ring', x: r.o.x, y: r.o.y, r: 2.4, col: '#ffe27a', max: 0.7 });
  G.hlt.flash = 0.6;
  const lead = s.mobs.map(r => r.o).find(o => o.hlLead && !o.dead);
  if (lead && hlStory()) { const t = hlLine(lead, 'rewind') || (!P.flags.hl_seen_rw ? HL_TXT.rewindBoss : null); if (t) setTimeout(() => hbSay(lead, t), 700); }
  hlFirst('hl_seen_rw', '⏪ 되감기', HL_TXT.rewindBox);
}
// 계약 게이지: 되감기 경고 3초 동안 준 피해로 차는 양 ×2 (헬_기획안 1-3 · 1-10)
{ const orig = nmcDmg; nmcDmg = function (mob, dmg) { return orig(mob, hlWarnOn(mob) ? dmg * 2 : dmg); }; }

// ---------- 광폭화 (1-4) ----------
function hlEnrage(o) {
  if (o.hlEnr) return; o.hlEnr = true;
  if (!o.d.as) o.spd = (o.spd || 0) * HL_ENR.spd;   // 아스가르드 보스는 원래 분노가 이동 ×1.3 을 줌
  hlSfx('enrage'); addFx({ k: 'ring', x: o.x, y: o.y, r: 3.2, col: '#ff3b2b', max: 0.8 }); G.shake = Math.max(G.shake || 0, 5);
  if (hlStory()) {
    if (!P.flags.hl_seen_enr) { P.flags.hl_seen_enr = true; toast(HL_TXT.enrageFirst, 'boss', 3200); }
    else { const t = hlLine(o, 'enrage'); if (t) hbSay(o, t); }
  }
}

// ---------- 그리기 ----------
// 바닥: 광폭화 붉은 원 · 되감기 경고 금빛 원 (render.js 의 hbDrawFloor 다음에)
function hlDrawFloor() {
  const H = G.hlt; if (!H) return;
  ctx.save(); worldTransform();
  for (const o of G.mobs) {
    if (o.dead || !o.hlLead || o.hidden) continue;
    const R = 0.55 * (o.size || 1) + 0.5;
    if (o.hlEnr) { const k = 0.5 + 0.5 * Math.sin(G.time * 6 + o.id); ctx.globalAlpha = 0.28 + 0.14 * k; ctx.fillStyle = '#ff2a1a'; ctx.beginPath(); ctx.arc(o.x, o.y, R, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.arc(o.x, o.y, R + 0.15 * k, 0, 7); ctx.stroke(); }
    if (hlWarnOn(o)) { const g = H.groups[o.hlGrp], p = 1 - g.warn.t / HL_RW.warn; ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(o.x, o.y, R + 1.6 * (1 - p), 0, 7); ctx.stroke(); }
  }
  ctx.restore();
}
{ const orig = hbDrawFloor; hbDrawFloor = function () { orig(); hlDrawFloor(); }; }
// 화면 위 (screenTransform 상태 — asDrawTop 이 부름)
function hlTimerTop() {
  const H = G.hlt; if (!H) return;
  // 광폭화 붉은 아지랑이 · 금빛 모래 입자
  for (const o of G.mobs) {
    if (o.dead || !o.hlEnr || o.hidden) continue;
    const [sx, sy] = W2S(o.x, o.y), h = (o._sprH || 60 * (o.size || 1)) * 0.55, r = 30 + 14 * (o.size || 1);
    const gr = ctx.createRadialGradient(sx, sy - h, r * 0.35, sx, sy - h, r); gr.addColorStop(0, 'rgba(255,40,20,0)'); gr.addColorStop(0.7, `rgba(255,50,30,${0.16 + 0.08 * Math.sin(G.time * 7 + o.id)})`); gr.addColorStop(1, 'rgba(255,40,20,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(sx, sy - h, r, 0, 7); ctx.fill();
    if (Math.random() < 0.25) H_sand(o, '#ff6a4a', 1);
  }
  for (const p of H.fx) { const [sx, sy] = W2S(p.o.x, p.o.y); ctx.globalAlpha = Math.max(0, 1 - p.t / p.max); ctx.fillStyle = p.col; ctx.fillRect(sx + p.ox - 1.5, sy - p.z - 1.5, 3, 3); }
  ctx.globalAlpha = 1;
  let over = false, warn = null, show = null;
  for (const key in H.groups) {
    const g = H.groups[key]; if (!hlMembers(g).some(o => o.hlLead)) continue;
    if (g.over) over = true; if (g.warn) warn = g;
    if (g.t > 0 && g.limit && (!show || (G.bossTarget && G.bossTarget.hlGrp === key))) show = g;
  }
  // 되감기 경고: 화면 가장자리에 금빛 실이 감기기 시작
  if (warn) { const p = 1 - warn.warn.t / HL_RW.warn; ctx.save(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2; ctx.shadowColor = '#ffcf5a'; ctx.shadowBlur = 8;
    for (let i = 0; i < 6; i++) { const d = 8 + i * 9 * p, a = (0.25 + 0.6 * p) * (1 - i / 7); ctx.globalAlpha = a; ctx.beginPath();
      for (let x = 0; x <= CW; x += 24) { const y = d + Math.sin(x * 0.03 + G.time * (6 + i) - i) * 4; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.beginPath();
      for (let x = 0; x <= CW; x += 24) { const y = CH - d - Math.sin(x * 0.03 - G.time * (6 + i) + i) * 4; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.restore(); }
  if (H.flash > 0) { ctx.save(); ctx.globalAlpha = Math.min(0.55, H.flash); ctx.fillStyle = '#fff3c0'; ctx.fillRect(0, 0, CW, CH); ctx.restore(); }
  if (over) { ctx.save(); ctx.strokeStyle = 'rgba(255,60,40,' + (0.35 + 0.2 * Math.sin(G.time * 4)) + ')'; ctx.lineWidth = 14; ctx.strokeRect(0, 0, CW, CH); ctx.restore(); }
  // ⌛ 남은 시간: 보스 HP 막대가 떠 있으면 그 옆(hlHud), 아니면 화면 위 가운데
  const bb = typeof document !== 'undefined' && document.getElementById('bossbar');
  if (show && !(bb && bb.style.display === 'block' && G.bossTarget && G.bossTarget.hlGrp && !G.bossTarget.dead)) {   // v0.67 팀장: HP 막대 옆에 이미 보이면 화면 위 글은 안 그림 (겹침 방지)
    ctx.font = '800 18px Pretendard, sans-serif'; ctx.textAlign = 'center';
    strokeText(hlTimeTxt(show), CW / 2, 118, hlTimeCol(show), 4);
  }
}
function hlTimeTxt(g) { const left = Math.max(0, g.limit - g.t); return `⌛ ${hlFmt(Math.floor(left))}${g.over ? ' ▲' + (g.atkUp || 0) : ''}`; }   // 초과 뒤 ▲ = 쌓인 공격력 단계
function hlTimeCol(g) { const left = g.limit - g.t; return g.over ? (Math.sin(G.time * 8) > 0 ? '#ff4a3a' : '#ffb0a0') : left < 30 ? '#ff7b6b' : '#ffe27a'; }
// 보스 HP 막대 옆 ⌛ (DOM — ui.js hudTick 뒤에)
function hlHud() {
  let el = document.getElementById('hlTime');
  const bt = G.bossTarget, H = G.hlt, g = H && bt && bt.hlGrp && H.groups[bt.hlGrp];
  if (!g || !g.limit || !(g.t > 0)) { if (el) el.style.display = 'none'; return; }
  if (!el) { const nm = document.getElementById('bossName'); if (!nm || !nm.parentNode) return; el = document.createElement('span'); el.id = 'hlTime'; el.style.cssText = 'margin-left:10px;font-weight:800;text-shadow:0 1px 2px #000'; nm.parentNode.insertBefore(el, nm.nextSibling); }
  el.style.display = 'inline'; el.style.color = hlTimeCol(g);
  const st = g.over ? 2 : (g.limit - g.t) < 30 ? 1 : 0, im = artImg('media/ui/hourglass_' + st + '.webp');   // v0.67 아트 E1 #723 모래시계 3칸 (평소 · 30초 아래 · 초과)
  const txt = hlTimeTxt(g).replace(/^⌛ /, '') + (bt.hlEnr ? ' 🔥' : '') + (g.warn ? ' ⏪' : '');
  if (im.complete && im.naturalWidth) { if (el.dataset.st !== String(st)) { el.dataset.st = st; el.innerHTML = `<img src="media/ui/hourglass_${st}.webp" style="height:1.5em;vertical-align:-0.42em;margin-right:2px"><b></b>`; } el.querySelector('b').textContent = txt; }
  else { el.dataset.st = ''; el.textContent = '⌛ ' + txt; }
}
{ const orig = UI.hudTick; UI.hudTick = function () { const r = orig.apply(this, arguments); try { hlHud(); } catch (e) { } return r; }; }
