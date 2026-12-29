// ===== 영웅 연대기 — 무한 모드 「긴눙가가프 : 루프 사이의 틈」 1차 (v0.55) =====
// 기획: docs/무한모드_기획안.md ②-1 · docs/향후계획서.md 5장.
// 한 판(런) = 기억의 섬(기존 사냥터 맵을 빌린 「inf_<맵 id>」)을 차례로 건넘. 몹을 잡아 균열 게이지 100% → 무작위 보스.
// 보스를 잡으면 1단계 오르고, 균열 포탈 3개 중 하나로 다음 섬. 10단계마다 틈의 쉼터(상점 · 저장).
// 게임 코드가 부르는 곳: loadMap → infLoadMap(맵 만들기) · infMapEnter · spawnMob → infMon · killMob → infKill · die → infDie
//   포탈 → infPortal · rollRarity → infRarity · AP(맵 지점) → infAP · ui.js talk → infTalkOpts · render → infDrawTop · infTint
// 상태: G.inf = 지금 런 (저장하지 않음 — 게임을 다시 켜면 마을에서 시작, 보상은 이미 가방에) · P.inf = { frag, best, cp, buy }
const INF_ISLANDS = [   // 기억의 섬 15곳 (막 번호)
  ['field', 0], ['cave', 0], ['alffield', 1], ['svfield1', 2], ['svfield2', 2], ['jtfield1', 3], ['jtfield2', 3], ['vnfield1', 4], ['vnfield2', 4],
  ['msfield1', 5], ['msfield2', 5], ['nffield1', 6], ['nffield2', 6], ['hlfield1', 7], ['hlfield2', 7]];
const INF_ACT_NAME = ['서막', '1막', '2막', '3막', '4막', '5막', '6막', '종막'];
// 1차: 소품형 보스(섬에서 바로 싸움). 지형형(브륀힐드 · 스바르트오름 · 레바테인 · 흐베라 · 무르크 · 니드호그 · 요르문간드)은 2차에서 보스방으로 끌려감
const INF_POOL = ['kingSlime', 'batChief', 'grom', 'mothQueen', 'thornGuard', 'elfCaptain', 'forgeGolem', 'brokk', 'fafnir', 'bergrisi', 'illusionist',
  'hrungnir', 'hildisvini', 'witchfire', 'skoll', 'garm', 'hrym', 'helshadow'];
// v0.56 무한 ②-2: 지형형 보스 7종 — 섬 한가운데 금빛 균열 → 10초 뒤 원래 보스방(「inf_<방 id>」)으로 끌려감 → 처치 → 귀환 포탈 20초 → 틈의 갈림길
const INF_TERRAIN = ['brynhild', 'svartormr', 'laevateinn', 'hvera', 'murkr', 'nidhogg', 'jormungandr'];
const INF_PULL_T = 10, INF_RET_T = 20;   // 끌려가기 · 귀환 대기 (초)
const INF_CROSS_SRC = 'svhub';           // 틈의 갈림길: v0.58 다듬기 — 그롬의 진영 그림 대신 틈의 쉼터 그림(보랏빛 공허, 사람 없음)을 빌림
const INF_BASE = { normal: 105, hard: 185, nightmare: 255, hell: 305 };   // 기준 레벨 = 그 회차 종막 보스 + 5
const INF_STEP = 0.04;                          // 단계마다 HP · 공격력 +4% (레벨 +1 은 따로)
const INF_GAUGE = { mob: 2, elite: 8 };         // 균열 게이지 (기획 1 · 5% → 섬 몹 수가 적어 2 · 8% 로)
const INF_REST_EVERY = 10;
const INF_FRAG_MUL = { normal: 1, hard: 1.5, nightmare: 2, hell: 3 };  // 조각 획득 · 상점 가격 배율
const INF_MODS = {
  boss: { name: '보스 확률 높음', ico: '👁', desc: '균열 게이지 1.5배' },
  gold: { name: '골드 2배', ico: '💰', desc: '몹이 떨어뜨리는 골드 2배' },
  spring: { name: '회복의 샘', ico: '💧', desc: '들어가면 HP · MP 가득' },
  plain: { name: '조용한 섬', ico: '🌫', desc: '특별한 것 없음' },
};
// 2판 상점 (노말 가격 · 하드 ×1.5) — week: 주간 구매 한도
const INF_SHOP = [
  { id: 'stone10', name: '강화석 꾸러미 (10개)', price: 30, give: () => addStack('cons', 'stone', 10) },
  { id: 'dust5', name: '축복의 가루 꾸러미 (5개)', price: 45, give: () => addStack('cons', 'dust', 5) },
  { id: 'optr', name: '장비 옵션 변경권 (랜덤)', price: 60, give: () => addStack('cons', 'opt_rand', 1) },
  { id: 'optp', name: '장비 옵션 변경권 (선택)', price: 240, week: 5, give: () => addStack('cons', 'opt_pick', 1) },
  { id: 'box3', name: '영웅 장비 상자 (부위 무작위)', price: 120, give: () => infBox(3) },
  { id: 'box4', name: '전설 장비 상자 (부위 무작위)', price: 360, week: 3, give: () => infBox(4) },
  { id: 'box4s', name: '전설 장비 상자 (부위 지정)', price: 600, week: 2, pick: true },
];
// 단계 구간별 장비 등급 표 (수동 · 단위 %: 일반 · 고급 · 희귀 · 영웅 · 전설)
const INF_RAR = [[1, [50, 30, 15, 4.5, 0.5]], [10, [38, 32, 20, 8.5, 1.5]], [25, [25, 33, 26, 13, 3]], [50, [15, 30, 30, 19, 6]]];

function infOpen() { return !!(P && ((P.loopMax || 0) >= 1 || P.flags.normalClear || P.cheat)); }
function infOn() { return !!(G.inf && G.map && G.map.inf); }
function infSave() { P.inf = P.inf || { frag: 0, best: 0, cp: 0, buy: {} }; P.inf.buy = P.inf.buy || {}; return P.inf; }
function infCp(v) { const S = infSave(); S.cpL = S.cpL || {}; const k = infLoopId(); if (v != null) S.cpL[k] = v; return S.cpL[k] || 0; }   // 쉼터 기록은 회차별
function infLoopId() { return INF_BASE[P.mode] ? P.mode : 'normal'; }   // v0.60 나이트메어
function infBase() { return INF_BASE[infLoopId()] || 105; }
function infLv() { return infBase() + (G.inf ? G.inf.stage : 0); }

// ---------- 섬 맵 만들기 (MAP_ART 를 빌려 「inf_<id>」 로) ----------
function infIsland(id) { return INF_ISLANDS.find(s => s[0] === id); }
function infTerrRoom(src) { return INF_TERRAIN.some(t => { const r = infRoomOf(t); return r && r.id === src; }); }   // v0.56 지형형 보스방인가
function infBuildMap(mid) {
  const cross = mid === 'inf_cross', src = mid === 'inf_rest' ? 'svhub' : cross ? INF_CROSS_SRC : mid.slice(4), A0 = MAP_ART[cross ? 'inf_rest' : src], room = !cross && infTerrRoom(src);
  if (!MAP_ART[mid]) MAP_ART[mid] = Object.assign({}, A0, { uniques: room ? A0.uniques.filter(u => INF_TERRAIN.includes(u.type)) : [], spawns: mid === 'inf_rest' || cross ? [] : A0.spawns });
  const o = MAP_BUILDERS[src]();   // 원래 맵의 이름 · 색 · 테마만 빌림
  const m = artMap(mid, mid === 'inf_rest' ? '🌀 틈의 쉼터' : cross ? '🌀 틈의 갈림길' : room ? `🌀 기억의 보스방 — ${o.name}` : `🌀 기억의 섬 — ${o.name}`, { ambient: o.ambient, bg: mid === 'inf_rest' ? '#140a26' : o.bg, theme: o.theme, snow: o.snow, home: 'town', inf: true, src });
  m.portals = []; m.npcs = [];
  if (room) { m.infRoom = src; m.bossRoom = true; m.bossMsg = o.bossMsg; m.bossFace = o.bossFace; shapePortals(m); return m; }   // v0.56 보스방: 그 보스만 (잠금 · 기믹은 원래 그대로)
  m.uniques = [];
  if (cross) { m.cross = true; m.safe = true; shapePortals(m); return m; }
  if (mid === 'inf_rest') { m.rest = true; m.safe = true; const c = [m.start.x, m.start.y], at = (dx, dy) => infFree(m, c[0] + dx, c[1] + dy);   // 원래 거점의 시작점 둘레
    const Q = MAP_ART.inf_rest.pts || {}, k = Q.keeper || at(-1.6, -1.8), mm = Q.merchant || at(1.8, -1.2);   /* v0.57 쉼터 그림(#637): 등불 터 · 천막 앞 */ m.npcs.push({ id: 'infkeeper', x: k[0], y: k[1] }, { id: 'infmerchant', x: mm[0], y: mm[1] }); }
  else {   // 단계가 오를수록 다른 막 몬스터가 섞임
    const mix = Math.min(0.5, (G.inf ? G.inf.stage : 0) * 0.02);
    m.spawns = m.spawns.map(s => { if (Math.random() >= mix) return s; const o2 = MAP_ART[INF_ISLANDS[Math.floor(Math.random() * INF_ISLANDS.length)][0]].spawns; const t = o2[Math.floor(Math.random() * o2.length)]; return Object.assign({}, s, { type: t ? t.type : s.type }); });
  }
  shapePortals(m); return m;
}
// 넓게 트인 자리 (보스 · 포탈 · 쉼터 NPC 를 세움). 섬마다 한 번 계산
const INF_SPOT = {};
function infOpenSpot(m) {
  if (INF_SPOT[m.id]) return INF_SPOT[m.id];
  let best = [m.start.x, m.start.y], bs = -1;
  const cand = (m.spawns || []).map(s => [s.x, s.y]); for (let y = 4; y < m.h - 4; y += 3) for (let x = 4; x < m.w - 4; x += 3) cand.push([x, y]);
  for (const [cx, cy] of cand) {
    if (m.isBlocked(cx, cy)) continue; let sc = 0;
    for (let r = 1.5; r <= 9; r += 1.5) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; if (!m.isBlocked(cx + Math.cos(a) * r, cy + Math.sin(a) * r)) sc++; else if (r < 5) sc -= 2; }
    if (sc > bs) { bs = sc; best = [cx, cy]; }
  }
  return INF_SPOT[m.id] = best;
}
// 보스방 지점(AP)을 섬으로 옮겨 줌: 보스 기믹이 AP(G.map.id, 'stake') 처럼 부르면 원래 보스방 자리 + 이동량
function infAP(id, k) {
  const R = G.inf && G.inf.room; if (!R || !G.map || id !== G.map.id || !G.map.inf || G.map.infRoom) return null;   // v0.56 보스방은 자기 지점 그대로
  const q = MAP_ART[R] && MAP_ART[R].pts[k]; if (!q) return null;
  const C = G.inf.apc || (G.inf.apc = {}), key = G.map.id + ':' + R + ':' + k + ':' + G.inf.off[0] + ',' + G.inf.off[1];   // 벽 속이면 가까운 빈 바닥으로 (한 번 계산해 둠)
  if (!C[key]) { const x = q[0] + G.inf.off[0], y = q[1] + G.inf.off[1]; C[key] = typeof infFloorNear === 'function' ? infFloorNear(x, y, 4) : [x, y]; }
  return C[key];
}
// 보스가 원래 있던 방 (MAP_ART 의 uniques 에서 찾음)
function infRoomOf(type) { for (const id in MAP_ART) { if (id === 'showroom' || id.startsWith('inf_')) continue; const u = (MAP_ART[id].uniques || []).find(q => q.type === type); if (u) return { id, u }; } return null; }

// ---------- 몬스터 수치: 기준 레벨 + 단계 ----------
const INF_MON = {};
function infMon(type) {
  if (!infOn()) return null; const d0 = MONSTERS[type]; if (!d0) return null;
  const key = P.mode + ':' + G.inf.stage + ':' + type; if (INF_MON[key]) return INF_MON[key];
  const L0 = loopMon(type);   // 몹은 단계 레벨 그대로, 보스 · 네임드는 +2
  const Lh = infLv() + (d0.boss || d0.named ? 2 : 0), o = Object.assign({}, L0, { lv: Lh, baseLv: d0.lv, infLv: true });
  monStats(d0, o, Lh);
  const k = Math.pow(1 + INF_STEP, G.inf.stage); if (!d0.still) { o.hp = Math.round(o.hp * k); o.atk = Math.round(o.atk * k); }
  return INF_MON[key] = o;
}

// ---------- 런 시작 · 끝 ----------
function infStart(fromCp, week) {
  if (!infOpen()) return; const S = infSave();
  for (const k in INF_MON) delete INF_MON[k];
  G.inf = { stage: fromCp && !week ? infCp() : 0, gauge: 0, first: true, mod: 'plain', boss: null, room: null, off: [0, 0], frags: 0, t0: G.time, last: null, threads: {}, offer: null, week: week ? infWeek() : 0, fromCp: !!(fromCp && !week) }; G.inf.s0 = G.inf.stage;   // v0.57 무한: 운명의 실 · 주간 틈
  UI.closeModal(); jingle('rewind');
  if (week) { const w = infWeekStep(); infGo(w.island, w.mod); } else infGo(infPickIsland(), 'plain');
  toast(week ? `🗓 이번 주의 틈 — 정해진 길 하나뿐. 쉼터 기록으로 이어 할 수 없고, 쓰러지면 끝!` : `🌀 긴눙가가프 — 루프 사이의 틈. ${G.inf.stage ? G.inf.stage + '단계부터 ' : ''}몹을 쓰러뜨려 <b>균열</b>을 채우자!`, 'good', 4000);
}
function infEnd(why) {
  const I = G.inf; if (!I) return; G.inf = null; const S = infSave();
  if (I.stage > S.best) { S.best = I.stage; S.bestCls = P.cls; }
  for (const k in INF_MON) delete INF_MON[k];
  if (typeof infRecStage === 'function') infRecStage(I);   // v0.57 기록 (틈의 비석)
  if (UI.modal === 'dialog' && I.offer && UI._opts === I.offer.ui) UI.closeModal();   // 실 고르기 창이 열려 있었으면 닫음
  if (typeof recalc === 'function' && P.d) recalc();   // 운명의 실이 사라졌으니 스탯 다시
  const msg = I.week ? `🗓 이번 주의 틈 끝 — ${I.stage}단계 · 연대기 조각 ${I.frags}개 (이번 주 최고 ${infRec().wk.best}단계)` : `🌀 런 끝 — ${I.stage}단계 · 연대기 조각 ${I.frags}개를 얻었다. (최고 ${S.best}단계${infCp() ? ` · 다음엔 ${infCp()}단계 쉼터부터 다시 시작 가능` : ''})`;
  setTimeout(() => toast(msg, why === 'death' ? 'warn' : 'good', 5000), why === 'death' ? 300 : 900);
  saveGame();
}
function infPickIsland(not, rnd) { const ex = [].concat(not || []); let L = INF_ISLANDS.filter(s => !ex.includes(s[0])); if (!L.length) L = INF_ISLANDS; return L[Math.floor((rnd != null ? rnd : Math.random()) * L.length)][0]; }
function infGo(island, mod) {
  const I = G.inf; I.gauge = 0; I.boss = null; I.room = null; I.pull = null; I.ret = null; I.retAt = null; I.mod = mod || 'plain'; I.cur = island;
  loadMap(island === 'rest' ? 'inf_rest' : 'inf_' + island); sfx('rift_portal');
  if (I.mod === 'spring') { P.hp = P.d.maxHp; P.mp = P.d.maxMp; addPx('buff', PS.x, PS.y, { h: 40 }); toast('💧 회복의 샘 — HP · MP 가 가득 찼다', 'good', 2200); }
  else if (island !== 'rest' && infThreadVal('isleHeal')) { P.hp = Math.min(P.d.maxHp, P.hp + P.d.maxHp * infThreadVal('isleHeal')); addPx('buff', PS.x, PS.y, { h: 30 }); }   // v0.57 실: 섬에 들어설 때 HP 회복
}
// loadMap 이 부름: 「inf_」 맵이면 섬을 만들어 돌려줌 (MAP_CACHE 에 넣지 않음 — 들어갈 때마다 새로)
function infLoadMap(id) {
  if (!id.startsWith('inf_')) { if (G.inf) infEnd('leave'); return null; }
  if (!G.inf) return null;   // 런 없이 섬에 들어가려 하면 (저장에서 이어하기 등) 원래 맵으로
  return infBuildMap(id);
}
function infMapEnter(m) {
  if (!m.inf || !G.inf) return;
  for (const o of G.mobs) o.aggro = o.aggro || false;
  if (m.infRoom) { infRoomEnter(m); return; }
  if (m.cross) { infCrossEnter(m); return; }
  // v1.11 아래 두 알림: 뜨기 전에 런이 끝났으면 띄우지 않음 (예외가 나던 문제)
  if (!m.rest) setTimeout(() => G.inf && toast(`🌀 ${G.inf.stage + 1}단계 · ${INF_ACT_NAME[(infIsland(m.src) || [0, 0])[1]]}의 기억 — ${INF_MODS[G.inf.mod].ico} ${INF_MODS[G.inf.mod].name}`, 'good', 2600), 300);
  else if (G.inf.week) { setTimeout(() => toast(`🏕 틈의 쉼터 — 주간 틈은 쉼터 기록이 남지 않는다. 틈지기에게 말을 걸어 다음 섬으로.`, 'good', 3600), 300); }   // v0.57 주간 틈: cp 없음
  else { const S = infSave(); if (G.inf.stage > infCp()) infCp(G.inf.stage); setTimeout(() => G.inf && toast(`🏕 틈의 쉼터 — ${G.inf.stage}단계 기록이 저장되었다. 틈지기에게 말을 걸어 다음 섬으로.`, 'good', 3600), 300); saveGame(); }
}

// ---------- 균열 게이지 · 보스 ----------
function infKill(mob) {
  if (!infOn()) return; const I = G.inf, d = mob.d;
  { const kh = infThreadVal('killHp'); if (kh && !PS.dead && !mob.summoned) P.hp = Math.min(P.d.maxHp, P.hp + P.d.maxHp * kh); }   // v0.57 실: 처치 시 HP 회복
  if (mob.infBoss) { infBossDown(mob); return; }
  if (I.boss || I.pull || I.offer || I.riftAt || I.retAt || G.map.rest || G.map.infRoom || G.map.cross || d.boss || d.named || mob.escort) return;
  // v1.11 위 줄: 보스를 막 잡고 실 · 포탈을 기다리는 동안에는 균열이 차지 않음 (새 보스가 겹쳐 나오던 문제)
  const g0 = I.gauge; I.gauge = Math.min(100, I.gauge + (mob.elite ? INF_GAUGE.elite + infThreadVal('eliteGauge') : INF_GAUGE.mob) * (I.mod === 'boss' ? 1.5 : 1));
  if (I.gauge >= 100) infSummon(); else if (Math.floor(I.gauge / 25) > Math.floor(g0 / 25)) sfx('rift_gauge');   // v0.57 S100: 25 · 50 · 75%
}
function infSummon() {
  const I = G.inf; const pool = INF_POOL.filter(t => MONSTERS[t] && t !== I.last && infRoomOf(t)).filter(t => typeof INF_PROP_OK === 'undefined' || INF_PROP_OK.includes(t));
  const terr = INF_TERRAIN.filter(t => MONSTERS[t] && t !== I.last && infRoomOf(t)), all = pool.concat(terr);   // v0.56 지형형 7종도 같은 확률로 섞음
  const type = all[Math.floor(infWeekRnd('boss') * all.length)]; if (!type) return; I.last = type;   // v0.57 주간 틈은 씨앗 난수
  if (terr.includes(type)) { infPullStart(type); return; }
  const R = infRoomOf(type), c = infOpenSpot(G.map), M = G.map; I.boss = []; I.pend = true;   // 대기 중에도 boss 가 있어 다시 소환되지 않음
  I.room = R.id; I.off = [c[0] - R.u.x, c[1] - R.u.y]; I.ctr = c.slice(); I.ctrFrom = [PS.x, PS.y];   // v0.63 나이트메어 패턴 · 실 매듭의 「방 가운데」
  const types = [type].concat(MONSTERS[type].twin ? (MAP_ART[R.id].uniques || []).filter(u => u.type !== type && MONSTERS[u.type] && MONSTERS[u.type].twin).map(u => u.type) : []);
  addFx({ k: 'ring', x: c[0], y: c[1], r: 6, col: '#c79bff', max: 1.2 }); G.shake = 10; sfx('rift_tear'); I.circ = { x: c[0], y: c[1], t: G.time };   // v0.57 균열 소환진 (#638)
  toast(`🌀 균열이 찢어졌다 — <b>${MONSTERS[type].name}</b>의 기억이 나타난다!`, 'boss', 3200);
  setTimeout(() => {
    if (!infOn() || G.inf !== I) return; I.pend = false;
    if (G.map !== M) { I.boss = null; I.room = null; return; }   // 그 사이 섬을 떠남
    I.boss = [];
    for (const t of types) { const u = (MAP_ART[R.id].uniques || []).find(q => q.type === t) || R.u; let x = u.x + I.off[0], y = u.y + I.off[1]; if (G.map.isBlocked(x, y)) [x, y] = randomFloor(G.map, c[0], c[1], 3);
      const b = spawnMob(t, x, y, null, false); b.infBoss = true; b.aggro = true; I.boss.push(b); addPx('poof', x, y, { sc: 2 }); }
    for (let i = 0; i < 3; i++) { const s = G.map.spawns[Math.floor(Math.random() * G.map.spawns.length)]; if (!s) break; const [x, y] = randomFloor(G.map, c[0], c[1], 5); const e = spawnMob(s.type, x, y, null, i === 0); e.aggro = true; }
    G.bossTarget = I.boss[0];
    if (typeof nmInfKnots === 'function' && nmInf()) nmInfKnots(c, Math.atan2(I.ctrFrom[1] - c[1], I.ctrFrom[0] - c[0]));   // v0.63 무한 나이트메어: 「오딘의 실」 매듭 3개 (nm_coop.js)
  }, 1100);
}
function infBossDown(mob) {
  const I = G.inf; if (!I.boss || I.boss.some(b => !b.dead && b !== mob && b.hp > 0)) return;   // 쌍둥이는 둘 다 쓰러져야
  I.stage++; const S = infSave();
  let f = Math.round((3 + Math.floor(I.stage / 10)) * (INF_FRAG_MUL[infLoopId()] || 1)); if (I.first) { I.first = false; const day = infDay(); if (!infAutoOn() && S.firstDay !== day) { S.firstDay = day; f += 10; } }
  f = Math.max(1, Math.round(f * infAutoMul('frag'))); infAutoBossKill(!infAutoOn());   // v0.56: 자동 조각 ×0.5 · 실타래   // 첫 보스 +10 은 하루 한 번 · 수동만
  S.frag += f; I.frags += f; if (I.stage > S.best) { S.best = I.stage; S.bestCls = P.cls; }
  infRecStage(I); infWeekBonus(I);   // v0.57 기록 · 엠블럼 · 주간 보너스
  for (const k in INF_MON) delete INF_MON[k];
  const at = [mob.x, mob.y], M = G.map; I.boss = null; I.room = null; I.gauge = 0;
  setTimeout(() => { toast(`🧩 연대기 조각 +${f} (가진 조각 ${S.frag}) · ${I.stage}단계 돌파!`, 'good', 3200); jingle('stageup'); setTimeout(() => sfx('frag_get'), 700); }, 900);   // v0.57 J13 · S99
  infThreadMake();   // v0.57 운명의 실 고르기 (고를 때까지 포탈이 열리지 않음 — infTick)
  if (M.infRoom) I.retAt = { t: G.time + 1.5, map: M };   // v0.56 보스방이면 1.5초 뒤 귀환 포탈 (infTick)
  else I.riftAt = { t: G.time + 2.2, map: M, at };
  saveGame();
}
// 다음 섬 균열 포탈 3개 (10단계마다 쉼터 하나)
function infRifts(at) {
  const m = G.map, I = G.inf; m.portals = m.portals.filter(p => !p.inf);
  const c = G.map.isBlocked(at[0], at[1]) ? infOpenSpot(m) : at;
  let opts;
  if (I.stage > 0 && I.stage % INF_REST_EVERY === 0 && !m.rest) opts = [{ island: 'rest', mod: 'plain', label: '🏕 틈의 쉼터 (저장 · 상점)' }];
  else if (I.week) { const w = infWeekStep(); const A = infIsland(w.island); opts = [{ island: w.island, mod: w.mod, label: `🗓 ${INF_MODS[w.mod].ico} ${INF_ACT_NAME[A[1]]} 섬 · ${INF_MODS[w.mod].name}` }]; }   // v0.57 주간 틈: 정해진 길 하나
  else { const mods = ['boss', 'gold', P.hp < P.d.maxHp * 0.5 ? 'spring' : (Math.random() < 0.4 ? 'spring' : 'plain')].sort(() => Math.random() - 0.5); const used = [I.cur];
    opts = mods.map(md => { const isl = infPickIsland(used); used.push(isl); const A = infIsland(isl); return { island: isl, mod: md, label: `${INF_MODS[md].ico} ${INF_ACT_NAME[A[1]]} 섬 · ${INF_MODS[md].name}` }; }); }
  const placed = [], reach = infReach(m);   // v1.11 걸어서 닿는 자리에만
  opts.forEach((o, i) => { const [x, y] = infRiftSpot(m, c, INF_RIFT_DIR + (i - (opts.length - 1) / 2) * INF_RIFT_ARC, placed, reach); placed.push([x, y]);
    m.portals.push({ x, y, to: 'inf', tx: 0, ty: 0, label: o.label, inf: o, red: false, ax: x - 1.1, ay: y + 1.1, bx: x + 1.1, by: y - 1.1, nx: 0.7, ny: 0.7 }); });
  addFx({ k: 'ring', x: c[0], y: c[1], r: 4, col: '#e8c9ff', max: 1 }); sfx('rift_portal'); G.portalLock = true;
  toast(opts.length > 1 ? '🌀 균열 포탈 3개가 열렸다 — 다음 섬을 고르자' : opts[0].island === 'rest' ? '🏕 쉼터로 가는 균열이 열렸다' : '🗓 이번 주의 길 — 균열 하나가 열렸다', 'good', 3000);
}
const INF_FRAG_IMG = '<img src="media/icons/infrag.webp" alt="" style="width:20px;height:20px;vertical-align:-4px">';   // v0.57 #639
// v0.57 균열 그림(#638): 섬 포탈 = 보라 균열 · 쉼터 · 금빛 균열 · 귀환 = 금빛 균열. drawPortal(render.js) 이 부름 — true 면 그림으로 그림
function infPortalArt(p) {
  if (!p.inf) return false; const warm = p.inf.island === 'rest' || p.inf.pull || p.inf.ret;
  const im = artImg(warm ? 'media/props/inf_restrift.webp' : 'media/props/inf_rift.webp'); if (!im.naturalWidth) return false;
  const [sx, sy] = W2S(p.x, p.y), cs = (G.map && G.map.charScale) || 1, h = 150 * cs / 1.4 * (1 + 0.03 * Math.sin(G.time * 3 + p.x)), w = h * im.naturalWidth / im.naturalHeight;
  ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = warm ? '#ffd88a' : '#9a6bff'; ctx.beginPath(); ctx.ellipse(sx, sy, w * 0.42, w * 0.16, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = 1; ctx.drawImage(im, sx - w / 2, sy - h * 0.92, w, h);
  ctx.font = '700 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('▶ ' + p.label, sx, sy - h * 0.92 - 6, '#fff'); ctx.restore(); return true;
}
// v0.57 균열 소환진(#638): 보스가 찢고 나오기 직전 바닥에 2.6초
function infCircleDraw() {
  const I = G.inf, c = I && I.circ; if (!c) return; const t = G.time - c.t; if (t > 2.6 || t < 0) { I.circ = null; return; }
  const im = artImg('media/props/inf_circle.webp'); if (!im.naturalWidth) return;
  const [sx, sy] = W2S(c.x, c.y), w = 300 * Math.min(1, 0.4 + t * 1.5), h = w * im.naturalHeight / im.naturalWidth;
  ctx.save(); ctx.globalAlpha = Math.min(1, t * 3) * Math.min(1, (2.6 - t) * 2); ctx.translate(sx, sy); ctx.scale(1, 0.62); ctx.rotate(t * 0.6); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
}
// v0.59.2: 균열 3개가 너무 붙어 있던 문제 (반지름 3.2 · 0.9rad → 서로 약 2.8칸). 반지름 7 · 1.0rad(약 6.7칸)로 벌리고,
//   막힌 자리면 둘레를 훑어 이미 놓인 균열과 가장 먼 걷는 자리를 고름 (서로 INF_RIFT_GAP 칸 이상)
const INF_RIFT_R = 7, INF_RIFT_ARC = 1.0, INF_RIFT_GAP = 6, INF_RIFT_DIR = -Math.PI * 3 / 4;   // 화면 위쪽을 가운데로 좌 · 가운데 · 우 부채꼴
// v1.11 지금 선 자리에서 걸어서 닿는 곳인지 묻는 함수 (0.25칸 격자 물 채우기). 벽 너머 외딴 바닥에 균열이 열려 못 들어가던 문제
function infReach(m) {
  const { g, W, H, R } = walkGridFine(m), S = new Uint8Array(W * H), st = []; let n = 0;
  const at = (x, y, r, fn) => { const i0 = Math.floor(x * R), j0 = Math.floor(y * R), k = Math.ceil(r * R); for (let j = Math.max(0, j0 - k); j <= Math.min(H - 1, j0 + k); j++) for (let i = Math.max(0, i0 - k); i <= Math.min(W - 1, i0 + k); i++) if (fn(j * W + i)) return true; return false; };
  at(PS.x, PS.y, 0.5, q => { if (g[q] && !S[q]) { S[q] = 1; st.push(q); } return false; });
  while (st.length) { const q = st.pop(), i = q % W; n++; for (const k of [i > 0 ? q - 1 : -1, i < W - 1 ? q + 1 : -1, q - W, q + W]) if (k >= 0 && k < W * H && g[k] && !S[k]) { S[k] = 1; st.push(k); } }
  return n < 400 ? () => true : (x, y) => at(x, y, 0.25, q => !!S[q]);   // 끼인 자리라 넓이가 너무 작으면 가리지 않음
}
function infRiftSpot(m, c, a0, placed, reach, again) {
  const gap = (x, y) => placed.reduce((g, q) => Math.min(g, Math.hypot(q[0] - x, q[1] - y)), 99);
  const x0 = c[0] + Math.cos(a0) * INF_RIFT_R, y0 = c[1] + Math.sin(a0) * INF_RIFT_R;
  if (!m.isBlocked(x0, y0) && reach(x0, y0) && gap(x0, y0) >= INF_RIFT_GAP) return [x0, y0];
  let best = null, bs = -1e9;
  for (const r of [7, 6, 8, 9, 5, 10, 4]) for (let k = 0; k < 24; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12), x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r;
    if (m.isBlocked(x, y) || m.isBlocked(x + 0.8, y - 0.8) || m.isBlocked(x - 0.8, y + 0.8) || !reach(x, y)) continue;
    const g = Math.min(gap(x, y), 14), sc = g * 3 - Math.abs(r - INF_RIFT_R) - Math.ceil(k / 2) * 0.15;   // 서로 멀리 · 원래 반지름 · 원래 방향 순
    if (sc > bs) { bs = sc; best = [x, y]; }
  }
  if (!best && !again) return infRiftSpot(m, [PS.x, PS.y], a0, placed, reach, true);   // v1.11 보스가 외딴 곳에서 쓰러졌으면 내 둘레에
  return best || infFree(m, x0, y0);
}
function infFree(m, x, y) { return m.isBlocked(x, y) ? randomFloor(m, x, y, 2.5) : [x, y]; }
// 포탈을 밟았을 때 (game.js) — true 면 처리함
function infPortal(p) { if (!p.inf || !G.inf) return false;
  if (p.inf.pull) { infPullGo(); return true; }   // v0.56 금빛 균열 → 보스방
  if (p.inf.ret) { infReturnGo(); return true; }  // v0.56 귀환 포탈 → 틈의 갈림길
  if (G.inf.pend || G.inf.pull) { toast('🌀 균열이 찢어지는 중이다 — 잠시 뒤에', 'warn', 1500); return true; } infGo(p.inf.island, p.inf.mod); return true; }
// ---------- v0.56 지형형 보스: 금빛 균열 → 보스방 → 귀환 포탈 → 틈의 갈림길 ----------
function infPortalAt(x, y, label, inf) { return { x, y, to: 'inf', tx: 0, ty: 0, label, inf, red: false, gold: !!inf.pull, ax: x - 1.1, ay: y + 1.1, bx: x + 1.1, by: y - 1.1, nx: 0.7, ny: 0.7 }; }
function infRoomName(room) { try { return getMap(room).name; } catch (e) { return room; } }
// 균열 게이지 100% 에서 지형형이 뽑히면: 섬 한가운데 금빛 균열 + 10초 카운트다운
function infPullStart(type) {
  const I = G.inf, M = G.map, R = infRoomOf(type); if (!I || !R) return;
  const c = infOpenSpot(M), name = infRoomName(R.id), p = infPortalAt(c[0], c[1], `🌀 금빛 균열 — ${name}`, { pull: true });
  I.last = type; I.boss = []; I.room = null; I.pend = false;   // boss 가 빈 배열이면 게이지가 다시 차지 않음
  M.portals = M.portals.filter(q => !q.inf); M.portals.push(p); G.portalLock = true;
  I.pull = { type, room: R.id, name, end: G.time + INF_PULL_T, p, map: M };
  addFx({ k: 'ring', x: c[0], y: c[1], r: 6, col: '#ffd84d', max: 1.2 }); G.shake = 10; sfx('rift_tear');
  toast(`🌀 실이 당긴다 — <b>${INF_PULL_T}초</b> 뒤 <b>${name}</b>(으)로 끌려갑니다 (금빛 균열에 들어가면 바로) · ${MONSTERS[type].name}의 기억`, 'boss', 4200);
}
// 섬 · 보스방 바닥의 아이템을 모두 주움 (가방이 차면 남김) — 돌려주는 값: [주운 수, 남긴 수]
function infAutoLoot() {
  let got = 0, left = 0, loot = false;
  for (const o of G.drops) {
    if (o.got) continue;
    if (o.kind === 'gold') { P.gold += o.n; o.got = true; }
    else if (o.kind === 'item') { if (autoDisMatch(o.item) && autoDismantle(o.item)) o.got = true; else if (bagFree('equip') > 0 && addEquip(o.item)) o.got = true; }
    else if (alcPick(o)) { o.got = true; loot = true; }   // v0.73
    else if (o.kind === 'cons' || o.kind === 'loot') { const ex = P.bag.find(e => e.kind === o.kind && e.id === o.id); if ((ex || bagFree(bagTabOf(o)) > 0) && addStack(o.kind, o.id, o.n)) { o.got = true; loot = true; } }
    if (o.got) got++; else left++;
  }
  G.drops = G.drops.filter(o => !o.got);
  if (got || left) { sfx('pick'); toast(`🧲 바닥의 전리품 ${got}개를 모두 주웠다${left ? ` · 가방이 가득 차 ${left}개는 두고 왔다` : ''}`, left ? 'warn' : 'item', 2400); }
  if (loot) questCheck();
  return [got, left];
}
function infWarp(id) { infAutoLoot(); jingle('rewind'); G.shake = 6; loadMap(id); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 3, col: '#ffd84d', max: 0.8 }); }
function infPullGo() {
  const I = G.inf; if (!I || !I.pull || PS.dead) return; const T = I.pull; I.pull = null;
  infWarp('inf_' + T.room);
}
// 보스방 도착: 그 보스만 균열 보스로 (스토리 · 문장 · 룬은 mob.infBoss · G.map.inf 로 막힘)
function infRoomEnter(m) {
  const I = G.inf; I.room = m.infRoom; I.off = [0, 0]; I.offFix = m.infRoom; I.pull = null; I.ret = null; I.pend = false;
  I.boss = G.mobs.filter(o => o.unique && !o.dead && INF_TERRAIN.includes(o.type));
  for (const b of I.boss) b.infBoss = true;
  if (!I.boss.length) { I.boss = null; setTimeout(() => { if (G.map === m && G.inf === I) infReturnOpen(); }, 500); return; }
  G.bossTarget = I.boss[0];
  setTimeout(() => toast(`🌀 ${I.stage + 1}단계 · 실에 끌려 <b>${infRoomName(m.infRoom)}</b>의 기억 속으로 — 보스를 쓰러뜨리기 전에는 나갈 수 없다`, 'boss', 3400), 300);
}
// 보스를 잡으면 보스방 가운데 귀환 포탈 + 20초 줍기 시간
function infReturnOpen() {
  const I = G.inf, M = G.map; if (!I || !M || !M.infRoom) return;
  const q = (MAP_ART[M.infRoom] && MAP_ART[M.infRoom].pts.center) || [PS.x, PS.y], c = infFloorNear(q[0], q[1], 6);
  const p = infPortalAt(c[0], c[1], '🌀 긴눙가가프로', { ret: true });
  M.portals = M.portals.filter(o => !o.inf); M.portals.push(p); G.portalLock = true;   // 발밑에 열려도 바로 넘어가지 않게 (한 번 벗어났다 밟기)
  I.ret = { end: G.time + INF_RET_T, p, map: M };
  addFx({ k: 'ring', x: c[0], y: c[1], r: 4, col: '#e8c9ff', max: 1 }); sfx('rift_portal');
  toast(`🌀 긴눙가가프로 가는 귀환 포탈이 열렸다 — <b>${INF_RET_T}초</b> 동안 전리품을 줍자 (포탈에 들어가면 바로)`, 'good', 3600);
}
function infReturnGo() {
  const I = G.inf; if (!I || PS.dead) return; I.ret = null;
  infWarp('inf_cross');
}
// 틈의 갈림길: 사람 없는 작은 공터 — 다음 섬 균열 포탈 3개(10단계마다 쉼터)가 바로 열림
function infCrossEnter(m) {
  const I = G.inf; I.room = null; I.boss = null; I.pull = null; I.ret = null; I.pend = false;
  const c = infOpenSpot(m), s = infFree(m, c[0], c[1] + 2.6);
  PS.x = s[0]; PS.y = s[1]; const [cx, cy] = iso(PS.x, PS.y); G.cam.x = cx; G.cam.y = cy;
  infRifts(c);
  setTimeout(() => toast(`🌀 틈의 갈림길 — ${I.stage}단계 돌파. 다음 균열을 고르자.`, 'good', 3000), 300);
}
// 매 프레임 (inf_boss.js infBossTick 이 부름): 끌려가기 · 귀환 카운트다운
function infTick() {
  const I = G.inf; if (!I || !G.map || !G.map.inf || PS.dead) return false;
  if (I.offer) { infThreadTick(); return false; }   // v0.57 운명의 실을 고르기 전에는 포탈을 열지 않음
  if (I.riftAt) { if (I.riftAt.map !== G.map) I.riftAt = null; else if (G.time >= I.riftAt.t) { const a = I.riftAt.at; I.riftAt = null; infRifts(a); } }
  if (I.retAt) { if (I.retAt.map !== G.map) I.retAt = null; else if (G.time >= I.retAt.t) { I.retAt = null; infReturnOpen(); } }
  const T = I.pull || I.ret; if (!T) return false;
  if (T.map !== G.map) { I.pull = null; I.ret = null; return false; }
  if (!(I.fxT > G.time)) { I.fxT = G.time + 0.7; addFx({ k: 'ring', x: T.p.x, y: T.p.y, r: 2.2, col: I.pull ? '#ffd84d' : '#e8c9ff', max: 0.7 }); }
  if (G.time < T.end) return false;
  if (I.pull) infPullGo(); else infReturnGo();
  return true;
}
// 자동전투(inf_auto.js)가 부르는 곳
function infPullPortal() { const I = G.inf; return I && I.pull && I.pull.map === G.map ? I.pull.p : null; }
function infReturnPortal() { const I = G.inf; return I && I.ret && I.ret.map === G.map ? I.ret.p : null; }
function infRiftPortals() { return infOn() ? G.map.portals.filter(p => p.inf && p.inf.island) : []; }
function infEnterPortal(p) { if (!p || !p.inf || !infOn() || !G.map.portals.includes(p)) return false; G.portalLock = true; return infPortal(p); }
function infDie() { if (!infOn()) return false; infEnd('death'); return true; }

// ---------- 보상 ----------
function infRarity(bonus) {
  const st = G.inf.stage + 1; let row = INF_RAR[0][1]; for (const [s, r] of INF_RAR) if (st >= s) row = r;
  const ar = infAutoRar(); if (ar) row = ar;   // v0.56: 자동전투 등급 표
  // v0.58 등급 개편: 위 두 등급은 LOOP_DROP — 주력 % = 스토리 % × (1 + 0.5 × min(1, 단계/50)) · 위 % = 스토리 % × 1.5 (고정). 단계 보스 상자(bonus 3) = 막 보스 행
  const L = loopDrop(), p = L.p[rarTier(bonus || 0)], top = p[1] * INF_TOP_MUL, main = p[0] * (1 + (INF_MAIN_MUL_MAX - 1) * Math.min(1, st / 50));
  const r = Math.random() * 100; if (r < top) return L.top; if (r < top + main) return L.main;
  let x = Math.random() * 100, i = 0; for (; i < 4; i++) { x -= row[i]; if (x < 0) break; }
  return Math.min(L.main - 1, i + (bonus >= 3 && i < 2 ? 1 : 0) + Math.max(0, L.main - 4));   // 아래 등급: 표대로 (보스 상자는 일반 · 고급을 한 칸 올림), 주력−1 까지 — '하드는 한 칸 위'는 없앰
}
function infGoldMul() { return infOn() ? (G.inf.mod === 'gold' ? 2 : 1) * (1 + infThreadVal('gold')) : 1; }   // v0.57 실: 골드
function infItemLv() { return clamp(infLv(), 1, lvCap()); }
function infBox(r, slot) { const it = makeEquip(slot || randomSlot(true), infItemLv(), r, slot === 'weapon' ? CLASS_WEAPON[P.cls] : null); return addEquip(it); }

// ---------- 상점 (틈지기 · 연대기 석판) ----------
// v1.12 바뀌는 때 (한국 시간): 하루 = 오전 6시, 한 주 = 목요일 오전 6시 (1970-01-01 이 목요일 · 한국 오전 6시 = 세계시 21시)
const INF_RESET = 3 * 3600000;
function infDay() { return Math.floor((Date.now() + INF_RESET) / 86400000); }
function infWeek() { return Math.floor((Date.now() + INF_RESET) / 604800000); }
function infPrice(it) { return it.price; }   // 조각은 회차끼리 같이 쓰므로 가격은 고정 (하드는 조각을 1.5배 얻음)
function infBought(it) { const S = infSave(); if (S.buy.w !== infWeek()) S.buy = { w: infWeek() }; return S.buy[it.id] || 0; }
function infShopHtml() {
  const S = infSave();
  return `<div style="margin-bottom:6px">${INF_FRAG_IMG} 연대기 조각 <b>${S.frag.toLocaleString()}</b> · 최고 기록 <b>${S.best}단계</b>${infCp() ? ` · 쉼터 기록 ${infCp()}단계` : ''}${P.mode === 'hard' ? ' · <span style="color:#ffb35c">하드: 조각 1.5배</span>' : P.mode === 'nightmare' ? ' · <span style="color:#d77bff">나이트메어: 조각 2배</span>' : P.mode === 'hell' ? ' · <span style="color:#e0c48a">헬: 조각 3배</span>' : ''}</div>`;
}
function infShop(back) {
  const opts = INF_SHOP.map(it => { const n = infBought(it), p = infPrice(it), out = it.week && n >= it.week;
    return { label: `${it.name} — 🧩 ${p}${it.week ? ` (이번 주 ${n}/${it.week})` : ''}${out ? ' · 품절' : ''}`, fn: () => infBuy(it, back) }; });
  opts.push({ label: '돌아가기', fn: () => back ? back() : UI.closeModal() });
  UI.face = null; UI.dialog('🧩 연대기 조각 상점', infShopHtml() + '<div style="font-size:12px;opacity:.8">무한 모드에서 보스를 쓰러뜨리면 조각을 얻습니다. 장비 상자는 무한 모드 기준 레벨의 장비가 나옵니다. 주간 한도는 매주 초기화.</div>', opts);
}
function infBuy(it, back) {
  const S = infSave(), p = infPrice(it), again = () => infShop(back);
  if (it.week && infBought(it) >= it.week) { toast('이번 주에는 더 살 수 없다', 'warn'); return again(); }
  if (S.frag < p) { toast(`🧩 조각이 모자라다 (${S.frag} / ${p})`, 'warn'); return again(); }
  const pay = () => { S.frag -= p; if (it.week) S.buy[it.id] = infBought(it) + 1; sfx('frag_get'); toast(`🧩 ${it.name} 구입!`, 'good'); saveGame(); UI.refresh(); again(); };
  if (it.pick) { UI.dialog('부위 고르기', '전설 장비 상자 — 원하는 부위를 고르세요.', SLOTS.filter(s => s !== 'emblem').map(s => ({ label: SLOT_NAMES[s], fn: () => { if (infBox(4, s)) pay(); else again(); } })).concat([{ label: '취소', fn: again }])); return; }
  if (it.give() === false) return again();
  pay();
}
// 대화 선택지 (ui.js talk 가 부름)
function infTalkOpts(npc, opts) {
  if (npc === 'stone' && infOpen()) {
    const S = infSave();
    opts.unshift({ label: '🌀 틈으로 (무한 모드)', fn: () => {
      const o = [{ label: '1단계부터 시작', fn: () => infStart(false) }];
      if (infCp()) o.push({ label: `🏕 ${infCp()}단계 쉼터부터 시작`, fn: () => infStart(true) });
      o.push({ label: `🗓 이번 주의 틈 (이번 주 최고 ${infRec().wk.best}단계)`, fn: () => infWeekMenu() }, { label: '📜 틈의 비석 (기록)', fn: () => infStele(() => talk('stone')) });   // v0.57
      o.push({ label: '🧩 연대기 조각 상점', fn: () => infShop() }, { label: '그만두기', fn: () => UI.closeModal() });
      UI.face = null; UI.dialog('🌀 긴눙가가프 — 루프 사이의 틈', infShopHtml() + `루프가 되감길 때마다 풀려 나간 실이 모이는 곳. 지나온 세계가 조각난 섬처럼 떠 있다.<br>· 몹을 쓰러뜨려 <b>균열</b>을 채우면 보스가 나타남 · 보스 1마리 = 1단계 (적 Lv ${infBase()} + 단계)<br>· 10단계마다 <b>틈의 쉼터</b>에서 저장 · 쓰러지면 런이 끝나지만 얻은 것은 모두 남음`, o);
    } });
  }
  if (npc === 'infkeeper' && infOn()) {
    opts.unshift({ label: '🌀 다음 섬으로', fn: () => { UI.closeModal(); infRifts([PS.x, PS.y - 2]); } }, { label: '🧩 연대기 조각 상점', fn: () => infShop() }, { label: '📜 틈의 비석 (기록)', fn: () => infStele() }, { label: '🏠 마을로 돌아가기 (런 끝)', fn: () => { UI.closeModal(); loadMap('town'); } });
  }
}
const INF_LINES = { infkeeper: ['실이 다시 감기기 전까지, 여기는 잠깐 쉬어 가는 곳이야.', '조각난 기억을 너무 오래 보면… 자기 얼굴도 잊어버린다더군.', '다음 섬은 네가 골라. 틈은 고르는 자에게만 길을 열지.'], infmerchant: ['물약? 조각? 틈에서도 장사는 돼.', '여기 손님은 다 같은 얼굴이야. 너처럼 실 없는 얼굴.'] };

// ---------- 그리기 ----------
function infTint() {   // 보랏빛 공허 필터 + 가장자리 안개
  if (G.map.rest || G.map.cross) return;   // v0.58 갈림길도 쉼터 그림 · v0.57 쉼터는 그림이 이미 보랏빛 공허 (#637) — 필터를 덮으면 탁해짐
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(200,180,235)'; ctx.fillRect(0, 0, CW, CH); ctx.restore();
  const g = ctx.createRadialGradient(CW / 2, CH / 2, Math.min(CW, CH) * 0.35, CW / 2, CH / 2, Math.max(CW, CH) * 0.75); g.addColorStop(0, 'rgba(60,30,100,0)'); g.addColorStop(1, 'rgba(40,20,80,.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
}
function infDrawTop() {
  if (!infOn()) return; const I = G.inf, S = infSave(), M = G.map;
  const T = I.pull || I.ret, left = T ? Math.max(0, T.end - G.time) : 0, slim = M.rest || M.cross;
  ctx.save(); ctx.textAlign = 'left'; const x = 18, y = 78, w = 230;   // 왼쪽 위 캐릭터 창 아래 (보스 HP 줄 · 맵 이름과 겹치지 않게)
  ctx.fillStyle = 'rgba(24,12,44,.72)'; ctx.fillRect(x - 6, y - 18, w + 12, slim ? 28 : 50); ctx.strokeStyle = 'rgba(200,160,255,.6)'; ctx.lineWidth = 1; ctx.strokeRect(x - 6, y - 18, w + 12, slim ? 28 : 50);
  ctx.font = '800 14px Pretendard, sans-serif'; { const t1 = `${I.week ? '🗓' : '🌀'} ${M.rest ? '틈의 쉼터' : M.cross ? '틈의 갈림길' : (I.stage + 1) + '단계'} · Lv ${infLv()} · `, im = artImg('media/icons/infrag.webp'); strokeText(t1, x, y, '#e8d4ff', 3); const x2 = x + ctx.measureText(t1).width;   // v0.57 조각 아이콘 (#639)
    if (im.naturalWidth) { ctx.drawImage(im, x2, y - 14, 18, 18); strokeText(String(S.frag), x2 + 20, y, '#e8d4ff', 3); } else strokeText('🧩 ' + S.frag, x2, y, '#e8d4ff', 3); }
  if (!slim) {   // v0.56 끌려가기 · 보스방 · 귀환 카운트다운
    const k = T ? left / (I.pull ? INF_PULL_T : INF_RET_T) : M.infRoom ? 1 : I.boss ? 1 : I.gauge / 100; ctx.fillStyle = 'rgba(10,5,20,.8)'; ctx.fillRect(x, y + 8, w, 8);
    ctx.fillStyle = I.pull ? '#ffd84d' : I.ret ? '#e8c9ff' : I.boss ? '#ff6bd5' : '#b48cff'; ctx.fillRect(x, y + 8, w * k, 8);
    const txt = I.pull ? `🌀 실이 당긴다 — ${Math.ceil(left)}초 뒤 ${I.pull.name}` : I.ret ? `🌀 귀환 포탈 — ${Math.ceil(left)}초 뒤 자동 귀환` : M.infRoom ? `기억의 보스방 · 이탈 불가` : I.boss ? '균열 보스 출현!' : `균열 ${Math.floor(I.gauge)}% · ${INF_MODS[I.mod].ico} ${INF_MODS[I.mod].name}`;
    ctx.font = '700 11px Pretendard, sans-serif'; strokeText(txt, x, y + 28, I.pull ? '#ffe9a0' : '#e8d4ff', 3);
  }
  if (T) {   // 화면 위 가운데 띠
    const msg = I.pull ? `🌀 실이 당긴다 — ${Math.ceil(left)}초 뒤 ${I.pull.name}(으)로 끌려갑니다` : `🌀 긴눙가가프로 — ${Math.ceil(left)}초 뒤 자동 귀환 (포탈에 들어가면 바로)`;
    const by = Math.max(Math.round(CH * 0.2), bbY(130)), bw = Math.min(CW - 40, 560);
    ctx.fillStyle = I.pull ? 'rgba(60,40,6,.72)' : 'rgba(30,14,54,.72)'; ctx.fillRect(CW / 2 - bw / 2, by - 20, bw, 34);
    ctx.fillStyle = I.pull ? '#ffd84d' : '#c9a6ff'; ctx.fillRect(CW / 2 - bw / 2, by + 11, bw * left / (I.pull ? INF_PULL_T : INF_RET_T), 3);
    ctx.textAlign = 'center'; ctx.font = '800 16px Pretendard, sans-serif'; strokeText(msg, CW / 2, by + 3, I.pull ? '#ffe9a0' : '#efe0ff', 3);
  }
  ctx.restore();
  infThreadHud(x + w + 12, y - 18);   // v0.57 고른 운명의 실 아이콘 줄 — 무한 칸 오른쪽 (아래는 실타래 게이지 자리) (inf_meta.js)
}
