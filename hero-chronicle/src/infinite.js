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
const INF_BASE = { normal: 105, hard: 185 };   // 기준 레벨 = 그 회차 종막 보스 + 5
const INF_STEP = 0.04;                          // 단계마다 HP · 공격력 +4% (레벨 +1 은 따로)
const INF_GAUGE = { mob: 2, elite: 8 };         // 균열 게이지 (기획 1 · 5% → 섬 몹 수가 적어 2 · 8% 로)
const INF_REST_EVERY = 10;
const INF_FRAG_MUL = { normal: 1, hard: 1.5 };  // 조각 획득 · 상점 가격 배율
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
function infLoopId() { return P.mode === 'hard' ? 'hard' : 'normal'; }
function infBase() { return INF_BASE[infLoopId()] || 105; }
function infLv() { return infBase() + (G.inf ? G.inf.stage : 0); }

// ---------- 섬 맵 만들기 (MAP_ART 를 빌려 「inf_<id>」 로) ----------
function infIsland(id) { return INF_ISLANDS.find(s => s[0] === id); }
function infBuildMap(mid) {
  const src = mid === 'inf_rest' ? 'svhub' : mid.slice(4), A0 = MAP_ART[src];
  if (!MAP_ART[mid]) MAP_ART[mid] = Object.assign({}, A0, { uniques: [], spawns: mid === 'inf_rest' ? [] : A0.spawns });
  const o = MAP_BUILDERS[src]();   // 원래 맵의 이름 · 색 · 테마만 빌림
  const m = artMap(mid, mid === 'inf_rest' ? '🌀 틈의 쉼터' : `🌀 기억의 섬 — ${o.name}`, { ambient: o.ambient, bg: o.bg, theme: o.theme, snow: o.snow, home: 'town', inf: true, src });
  m.portals = []; m.npcs = []; m.uniques = [];
  if (mid === 'inf_rest') { m.rest = true; m.safe = true; const c = [m.start.x, m.start.y], at = (dx, dy) => infFree(m, c[0] + dx, c[1] + dy);   // 원래 거점의 시작점 둘레
    const k = at(-1.6, -1.8), mm = at(1.8, -1.2); m.npcs.push({ id: 'infkeeper', x: k[0], y: k[1] }, { id: 'infmerchant', x: mm[0], y: mm[1] }); }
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
  const R = G.inf && G.inf.room; if (!R || !G.map || id !== G.map.id || !G.map.inf) return null;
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
function infStart(fromCp) {
  if (!infOpen()) return; const S = infSave();
  for (const k in INF_MON) delete INF_MON[k];
  G.inf = { stage: fromCp ? infCp() : 0, gauge: 0, first: true, mod: 'plain', boss: null, room: null, off: [0, 0], frags: 0, t0: G.time, last: null };
  UI.closeModal(); jingle('rewind'); infGo(infPickIsland(), 'plain');
  toast(`🌀 긴눙가가프 — 루프 사이의 틈. ${G.inf.stage ? G.inf.stage + '단계부터 ' : ''}몹을 쓰러뜨려 <b>균열</b>을 채우자!`, 'good', 4000);
}
function infEnd(why) {
  const I = G.inf; if (!I) return; G.inf = null; const S = infSave();
  if (I.stage > S.best) { S.best = I.stage; S.bestCls = P.cls; }
  for (const k in INF_MON) delete INF_MON[k];
  const msg = `🌀 런 끝 — ${I.stage}단계 · 연대기 조각 ${I.frags}개를 얻었다. (최고 ${S.best}단계${infCp() ? ` · 다음엔 ${infCp()}단계 쉼터부터 다시 시작 가능` : ''})`;
  setTimeout(() => toast(msg, why === 'death' ? 'warn' : 'good', 5000), why === 'death' ? 300 : 900);
  saveGame();
}
function infPickIsland(not) { const ex = [].concat(not || []); let L = INF_ISLANDS.filter(s => !ex.includes(s[0])); if (!L.length) L = INF_ISLANDS; return L[Math.floor(Math.random() * L.length)][0]; }
function infGo(island, mod) {
  const I = G.inf; I.gauge = 0; I.boss = null; I.room = null; I.mod = mod || 'plain'; I.cur = island;
  loadMap(island === 'rest' ? 'inf_rest' : 'inf_' + island);
  if (I.mod === 'spring') { P.hp = P.d.maxHp; P.mp = P.d.maxMp; addPx('buff', PS.x, PS.y, { h: 40 }); toast('💧 회복의 샘 — HP · MP 가 가득 찼다', 'good', 2200); }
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
  if (!m.rest) setTimeout(() => toast(`🌀 ${G.inf.stage + 1}단계 · ${INF_ACT_NAME[(infIsland(m.src) || [0, 0])[1]]}의 기억 — ${INF_MODS[G.inf.mod].ico} ${INF_MODS[G.inf.mod].name}`, 'good', 2600), 300);
  else { const S = infSave(); if (G.inf.stage > infCp()) infCp(G.inf.stage); setTimeout(() => toast(`🏕 틈의 쉼터 — ${G.inf.stage}단계 기록이 저장되었다. 틈지기에게 말을 걸어 다음 섬으로.`, 'good', 3600), 300); saveGame(); }
}

// ---------- 균열 게이지 · 보스 ----------
function infKill(mob) {
  if (!infOn()) return; const I = G.inf, d = mob.d;
  if (mob.infBoss) { infBossDown(mob); return; }
  if (I.boss || G.map.rest || d.boss || d.named || mob.escort) return;
  I.gauge = Math.min(100, I.gauge + (mob.elite ? INF_GAUGE.elite : INF_GAUGE.mob) * (I.mod === 'boss' ? 1.5 : 1));
  if (I.gauge >= 100) infSummon();
}
function infSummon() {
  const I = G.inf; const pool = INF_POOL.filter(t => MONSTERS[t] && t !== I.last && infRoomOf(t)).filter(t => typeof INF_PROP_OK === 'undefined' || INF_PROP_OK.includes(t));
  const type = pool[Math.floor(Math.random() * pool.length)]; if (!type) return; I.last = type;
  const R = infRoomOf(type), c = infOpenSpot(G.map), M = G.map; I.boss = []; I.pend = true;   // 대기 중에도 boss 가 있어 다시 소환되지 않음
  I.room = R.id; I.off = [c[0] - R.u.x, c[1] - R.u.y];
  const types = [type].concat(MONSTERS[type].twin ? (MAP_ART[R.id].uniques || []).filter(u => u.type !== type && MONSTERS[u.type] && MONSTERS[u.type].twin).map(u => u.type) : []);
  addFx({ k: 'ring', x: c[0], y: c[1], r: 6, col: '#c79bff', max: 1.2 }); G.shake = 10; sfx('portal');
  toast(`🌀 균열이 찢어졌다 — <b>${MONSTERS[type].name}</b>의 기억이 나타난다!`, 'boss', 3200);
  setTimeout(() => {
    if (!infOn() || G.inf !== I) return; I.pend = false;
    if (G.map !== M) { I.boss = null; I.room = null; return; }   // 그 사이 섬을 떠남
    I.boss = [];
    for (const t of types) { const u = (MAP_ART[R.id].uniques || []).find(q => q.type === t) || R.u; let x = u.x + I.off[0], y = u.y + I.off[1]; if (G.map.isBlocked(x, y)) [x, y] = randomFloor(G.map, c[0], c[1], 3);
      const b = spawnMob(t, x, y, null, false); b.infBoss = true; b.aggro = true; I.boss.push(b); addPx('poof', x, y, { sc: 2 }); }
    for (let i = 0; i < 3; i++) { const s = G.map.spawns[Math.floor(Math.random() * G.map.spawns.length)]; if (!s) break; const [x, y] = randomFloor(G.map, c[0], c[1], 5); const e = spawnMob(s.type, x, y, null, i === 0); e.aggro = true; }
    G.bossTarget = I.boss[0];
  }, 1100);
}
function infBossDown(mob) {
  const I = G.inf; if (!I.boss || I.boss.some(b => !b.dead && b !== mob && b.hp > 0)) return;   // 쌍둥이는 둘 다 쓰러져야
  I.stage++; const S = infSave();
  let f = Math.round((3 + Math.floor(I.stage / 10)) * (INF_FRAG_MUL[infLoopId()] || 1)); if (I.first) { I.first = false; const day = Math.floor(Date.now() / 86400000); if (S.firstDay !== day) { S.firstDay = day; f += 10; } }   // 첫 보스 +10 은 하루 한 번
  S.frag += f; I.frags += f; if (I.stage > S.best) { S.best = I.stage; S.bestCls = P.cls; }
  for (const k in INF_MON) delete INF_MON[k];
  const at = [mob.x, mob.y]; I.boss = null; I.room = null; I.gauge = 0;
  setTimeout(() => { toast(`🧩 연대기 조각 +${f} (가진 조각 ${S.frag}) · ${I.stage}단계 돌파!`, 'good', 3200); sfx('levelup'); }, 900);
  setTimeout(() => { if (infOn() && G.inf === I) infRifts(at); }, 2200);
  saveGame();
}
// 다음 섬 균열 포탈 3개 (10단계마다 쉼터 하나)
function infRifts(at) {
  const m = G.map, I = G.inf; m.portals = m.portals.filter(p => !p.inf);
  const c = G.map.isBlocked(at[0], at[1]) ? infOpenSpot(m) : at;
  let opts;
  if (I.stage > 0 && I.stage % INF_REST_EVERY === 0 && !m.rest) opts = [{ island: 'rest', mod: 'plain', label: '🏕 틈의 쉼터 (저장 · 상점)' }];
  else { const mods = ['boss', 'gold', P.hp < P.d.maxHp * 0.5 ? 'spring' : (Math.random() < 0.4 ? 'spring' : 'plain')].sort(() => Math.random() - 0.5); const used = [I.cur];
    opts = mods.map(md => { const isl = infPickIsland(used); used.push(isl); const A = infIsland(isl); return { island: isl, mod: md, label: `${INF_MODS[md].ico} ${INF_ACT_NAME[A[1]]} 섬 · ${INF_MODS[md].name}` }; }); }
  opts.forEach((o, i) => { const a = -Math.PI / 2 + (i - (opts.length - 1) / 2) * 0.9, [x, y] = infFree(m, c[0] + Math.cos(a) * 3.2, c[1] + Math.sin(a) * 3.2);
    m.portals.push({ x, y, to: 'inf', tx: 0, ty: 0, label: o.label, inf: o, red: false, ax: x - 1.1, ay: y + 1.1, bx: x + 1.1, by: y - 1.1, nx: 0.7, ny: 0.7 }); });
  addFx({ k: 'ring', x: c[0], y: c[1], r: 4, col: '#e8c9ff', max: 1 }); sfx('portal'); G.portalLock = true;
  toast(opts.length > 1 ? '🌀 균열 포탈 3개가 열렸다 — 다음 섬을 고르자' : '🏕 쉼터로 가는 균열이 열렸다', 'good', 3000);
}
function infFree(m, x, y) { return m.isBlocked(x, y) ? randomFloor(m, x, y, 2.5) : [x, y]; }
// 포탈을 밟았을 때 (game.js) — true 면 처리함
function infPortal(p) { if (!p.inf || !G.inf) return false; if (G.inf.pend) { toast('🌀 균열이 찢어지는 중이다 — 잠시 뒤에', 'warn', 1500); return true; } infGo(p.inf.island, p.inf.mod); return true; }
function infDie() { if (!infOn()) return false; infEnd('death'); return true; }

// ---------- 보상 ----------
function infRarity(bonus) {
  const st = G.inf.stage + 1; let row = INF_RAR[0][1]; for (const [s, r] of INF_RAR) if (st >= s) row = r;
  let x = Math.random() * 100, i = 0; for (; i < 4; i++) { x -= row[i]; if (x < 0) break; }
  return Math.min(4, i + (curLoop().rarB || 0) + (bonus >= 3 && i < 2 ? 1 : 0));   // 하드는 한 칸 위 · 보스 상자는 일반 · 고급을 한 칸 올림
}
function infGoldMul() { return infOn() && G.inf.mod === 'gold' ? 2 : 1; }
function infItemLv() { return clamp(infLv(), 1, lvCap()); }
function infBox(r, slot) { const it = makeEquip(slot || randomSlot(true), infItemLv(), r, slot === 'weapon' ? CLASS_WEAPON[P.cls] : null); return addEquip(it); }

// ---------- 상점 (틈지기 · 연대기 석판) ----------
function infWeek() { return Math.floor(Date.now() / 604800000); }
function infPrice(it) { return it.price; }   // 조각은 회차끼리 같이 쓰므로 가격은 고정 (하드는 조각을 1.5배 얻음)
function infBought(it) { const S = infSave(); if (S.buy.w !== infWeek()) S.buy = { w: infWeek() }; return S.buy[it.id] || 0; }
function infShopHtml() {
  const S = infSave();
  return `<div style="margin-bottom:6px">🧩 연대기 조각 <b>${S.frag.toLocaleString()}</b> · 최고 기록 <b>${S.best}단계</b>${infCp() ? ` · 쉼터 기록 ${infCp()}단계` : ''}${P.mode === 'hard' ? ' · <span style="color:#ffb35c">하드: 조각 1.5배</span>' : ''}</div>`;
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
  const pay = () => { S.frag -= p; if (it.week) S.buy[it.id] = infBought(it) + 1; sfx('buy'); toast(`🧩 ${it.name} 구입!`, 'good'); saveGame(); UI.refresh(); again(); };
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
      o.push({ label: '🧩 연대기 조각 상점', fn: () => infShop() }, { label: '그만두기', fn: () => UI.closeModal() });
      UI.face = null; UI.dialog('🌀 긴눙가가프 — 루프 사이의 틈', infShopHtml() + `루프가 되감길 때마다 풀려 나간 실이 모이는 곳. 지나온 세계가 조각난 섬처럼 떠 있다.<br>· 몹을 쓰러뜨려 <b>균열</b>을 채우면 보스가 나타남 · 보스 1마리 = 1단계 (적 Lv ${infBase()} + 단계)<br>· 10단계마다 <b>틈의 쉼터</b>에서 저장 · 쓰러지면 런이 끝나지만 얻은 것은 모두 남음`, o);
    } });
  }
  if (npc === 'infkeeper' && infOn()) {
    opts.unshift({ label: '🌀 다음 섬으로', fn: () => { UI.closeModal(); infRifts([PS.x, PS.y - 2]); } }, { label: '🧩 연대기 조각 상점', fn: () => infShop() }, { label: '🏠 마을로 돌아가기 (런 끝)', fn: () => { UI.closeModal(); loadMap('town'); } });
  }
}
const INF_LINES = { infkeeper: ['실이 다시 감기기 전까지, 여기는 잠깐 쉬어 가는 곳이야.', '조각난 기억을 너무 오래 보면… 자기 얼굴도 잊어버린다더군.', '다음 섬은 네가 골라. 틈은 고르는 자에게만 길을 열지.'], infmerchant: ['물약? 조각? 틈에서도 장사는 돼.', '여기 손님은 다 같은 얼굴이야. 너처럼 실 없는 얼굴.'] };

// ---------- 그리기 ----------
function infTint() {   // 보랏빛 공허 필터 + 가장자리 안개
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(200,180,235)'; ctx.fillRect(0, 0, CW, CH); ctx.restore();
  const g = ctx.createRadialGradient(CW / 2, CH / 2, Math.min(CW, CH) * 0.35, CW / 2, CH / 2, Math.max(CW, CH) * 0.75); g.addColorStop(0, 'rgba(60,30,100,0)'); g.addColorStop(1, 'rgba(40,20,80,.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
}
function infDrawTop() {
  if (!infOn()) return; const I = G.inf, S = infSave();
  ctx.save(); ctx.textAlign = 'left'; const x = 18, y = 78, w = 230;   // 왼쪽 위 캐릭터 창 아래 (보스 HP 줄 · 맵 이름과 겹치지 않게)
  ctx.fillStyle = 'rgba(24,12,44,.72)'; ctx.fillRect(x - 6, y - 18, w + 12, G.map.rest ? 28 : 50); ctx.strokeStyle = 'rgba(200,160,255,.6)'; ctx.lineWidth = 1; ctx.strokeRect(x - 6, y - 18, w + 12, G.map.rest ? 28 : 50);
  ctx.font = '800 14px Pretendard, sans-serif'; strokeText(`🌀 ${G.map.rest ? '틈의 쉼터' : (I.stage + 1) + '단계'} · Lv ${infLv()} · 🧩 ${S.frag}`, x, y, '#e8d4ff', 3);
  if (!G.map.rest) {
    const k = I.boss ? 1 : I.gauge / 100; ctx.fillStyle = 'rgba(10,5,20,.8)'; ctx.fillRect(x, y + 8, w, 8);
    ctx.fillStyle = I.boss ? '#ff6bd5' : '#b48cff'; ctx.fillRect(x, y + 8, w * k, 8);
    ctx.font = '700 11px Pretendard, sans-serif'; strokeText(I.boss ? '균열 보스 출현!' : `균열 ${Math.floor(I.gauge)}% · ${INF_MODS[I.mod].ico} ${INF_MODS[I.mod].name}`, x, y + 28, '#e8d4ff', 3);
  }
  ctx.restore();
}
