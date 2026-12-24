// ===== 영웅 연대기 — 진 종막 「아스가르드」 바탕 (v0.59) =====
// 기획: docs/아스가르드_기획안.md · docs/오딘_기획안.md. 지금은 제작자 모드(9406M) 전용 — 헬 회차를 만들 때 비프로스트 끝에 연결.
// build.py 에서 hard_boss.js 다음 · hb_as.js(보스 4 · 시그룬 · 에인헤랴르, 팀원 B) · hb_odin.js(오딘, 팀원 C) 앞에 합쳐짐.
//
// 여기서 하는 것: 9맵 사슬(앞으로만) · 준비의 문 · 베틀 실 표식(체크포인트) · 발할라의 샘 · 「같은 날」(6번 회랑) · 제한 시간 · 되감기 ·
//   Lv 300 / Lv ???(위력 320) 수치 · 로키 대사 · 보스 물약 드랍 · 전리품 · 오딘 2페이즈 맵 옮기기 · 새 세계 엔딩.
// 보스 기믹은 hard_boss.js 의 HB 에 등록 (아스가르드 몬스터(d.as)는 노말 · 하드 상관없이 HB 훅이 돎).
//
// 팀원용 API:
//   asDefine({ id: { name, kind: 'mob'|'named'|'boss', hpX, atkX, defX, power(기본 300), lvShow, … MONSTERS 필드 } })
//   asGoto(mapId, ptName)      아스가르드 안에서 맵 옮기기 (오딘 1 → 2페이즈: asGoto('as_root'))
//   asPt(name)                 지금 맵의 지점 [x, y] (MAP_ART pts) · asPts(prefix, n)
//   asProp(key)                소품 그림 (media/props/<key>.webp, 없으면 null) — prop_as_1 · 2 의 ag_* 키
//   asEnding()                 오딘 2페이즈를 쓰러뜨렸을 때 (팀원 C 가 부름)
//   G.as                       맵마다 새로 시작하는 보관함

// ---------- 맵 사슬 ----------
const AS_CHAIN = [
  { id: 'as_nest', name: '세계수 꼭대기 · 바람의 둥지', kind: 'boss', time: 180, bg: '#8fb4e0' },
  { id: 'as_field', name: '발할라의 들', kind: 'field', bg: '#6a5a2a' },
  { id: 'as_watch', name: '걀라르 망루', kind: 'boss', time: 180, bg: '#8fb4e0' },
  { id: 'as_drill', name: '에인헤랴르 연병장', kind: 'named', time: 120, bg: '#7a8a9a', well: true },
  { id: 'as_yard', name: '빌스키르니르 앞뜰', kind: 'boss', time: 180, bg: '#4a5a6a' },
  { id: 'as_hall', name: '무너진 발할라 회랑', kind: 'field', bg: '#3a3a40', sameDay: true },
  { id: 'as_thor', name: '빌스키르니르 — 토르의 궁', kind: 'boss', time: 180, bg: '#1a2430' },
  { id: 'as_stairs', name: '흘리드스캴프 계단', kind: 'named', time: 120, bg: '#9aa8b8', well: true },
  { id: 'as_loom', name: '흘리드스캴프 — 운명의 베틀', kind: 'boss', time: 720, bg: '#8fb4e0', odin: true },
  { id: 'as_root', name: '세계수 뿌리 아래 · 베틀의 잔해', kind: 'boss', time: 720, bg: '#0c0a08', odin: true, noEntry: true },
];
const AS_IDX = {}; AS_CHAIN.forEach((c, i) => AS_IDX[c.id] = i);
const AS_ELITE = 0.175;   // 헬 회차 규칙: 엘리트 17.5% (6번 회랑은 2배)
function isAs(m) { return !!(m && m.asgard); }
function asOn() { return !!(G.map && G.map.asgard); }

function buildAs(id) {
  const c = AS_CHAIN[AS_IDX[id]];
  const m = artMap(id, c.name, { theme: 'as', bg: c.bg, home: 'town', bossRoom: c.kind !== 'field', asgard: true, noWarp: true, eliteRate: AS_ELITE * (c.sameDay ? 2 : 1) });
  const next = AS_CHAIN[AS_IDX[id] + 1];
  if (next && !next.noEntry && MAP_ART[id].pts[next.id]) portalTo(m, next.id, next.id, 'in_back', next.name, { asNext: true, gold: true });
  if (MAP_ART[id].pts.as_out) { const [x, y] = AP(id, 'as_out'); m.portals.push({ x, y, to: 'town', tx: TOWN_ART.eastIn[0], ty: TOWN_ART.eastIn[1], label: '돌아가는 무지개 (포기 — 아스가르드 밖으로)', rainbow: true, asOut: true }); }
  if (id === 'as_root') m.portals = [];
  const L = AS_LOKI_AT[id]; if (L) m.npcs.push({ id: 'loki', x: AP(id, L)[0] + 1.2, y: AP(id, L)[1] - 0.6 });
  return m;
}
for (const c of AS_CHAIN) MAP_BUILDERS[c.id] = () => buildAs(c.id);
function asPt(name) { const A = G.map && MAP_ART[G.map.id]; const q = A && A.pts[name]; return q ? [q[0], q[1]] : null; }
function asPts(prefix, n) { const out = []; for (let i = 0; i < n; i++) { const q = asPt(prefix + i); if (q) out.push(q); } return out; }

// ---------- 수치: Lv 300 (오딘은 이름표 ??? · 위력 320) ----------
// 회차 몬스터와 같은 곡선(MCURVE · LOOP_EXP)에서 「같은 종류 Lv 95」 값 → 레벨 비율. kind 별로 hpX · atkX · defX 배수.
function asStat(kind, st, L, x) { const c = MCURVE[kind][st]; return Math.max(1, Math.round(Math.exp(c[1]) * Math.pow(95, c[0]) * Math.pow(L / 95, LOOP_EXP[st]) * (x || 1))); }
function asDefine(defs) {
  for (const id in defs) {
    const o = Object.assign({ shape: 'human', color: '#c9a24a', glow: '#ffe27a', spd: 2.4, loot: [] }, defs[id]);
    const kind = o.kind || (o.boss ? 'boss' : o.named ? 'named' : 'mob'); if (kind === 'boss') o.boss = true; if (kind === 'named') o.named = true;
    const L = o.power || 300;
    o.act = 8; o.as = true; o.id = id; o.lv = L; o.lvShow = o.lvShow || (L === 300 ? null : '???');
    if (!o.still && !o.core) {
      if (o.hp == null || o.hp > 3) o.hp = asStat(kind, 'hp', L, o.hpX);
      if (o.atk !== 0) o.atk = asStat(kind, 'atk', L, o.atkX);
      o.def = asStat(kind, 'def', L, o.defX);
    }
    o.xp = o.noXp ? 0 : asStat(kind, 'xp', L, 1);
    if ((o.boss || o.named) && !o.sized) { o.size = +((o.size || 1) * (o.boss ? 1.3 : 1.2)).toFixed(2); o.aoe = +((o.aoe || 1) * (o.boss ? 1.2 : 1.1)).toFixed(2); o.sized = true; }
    if ((o.boss || o.named) && o.ai === 'pattern' && o.enrageAt == null) o.enrageAt = 0.3;   // 3-3 광폭화 30%
    if (o.bars == null && (o.boss || o.named)) o.bars = o.boss ? 400 : 300;
    MONSTERS[id] = o;
  }
}
function mobLvTxt(d) { if (!d.lvShow) return d.lv; return P && P.cheat ? `${d.lvShow}(${d.lv})` : d.lvShow; }

// 에인헤랴르 3종 — 기본 수치 (행동 · 방패는 hb_as.js)
asDefine({
  einherjar_spear: { name: '에인헤랴르 창병', kind: 'mob', hpX: 1.15, atkX: 1.1, spd: 2.7, color: '#c9a24a', weapon: 'sword', loot: ['ag_feather'] },
  einherjar_bow: { name: '에인헤랴르 궁병', kind: 'mob', hpX: 1.0, atkX: 1.1, spd: 2.4, color: '#c9a24a', ranged: 6, proj: '#ffe27a', loot: ['ag_feather'] },
  einherjar_sword: { name: '에인헤랴르 검병', kind: 'mob', hpX: 1.3, atkX: 1.05, defX: 1.2, spd: 2.2, color: '#c9a24a', weapon: 'sword', loot: ['ag_shield'] },
});
function asEinherjar(t) { return t === 'einherjar_spear' || t === 'einherjar_bow' || t === 'einherjar_sword'; }

// ---------- 전리품 (icons_25) ----------
Object.assign(LOOT, {
  ag_feather: { name: '에인헤랴르의 금빛 깃털', icon: '🪶', price: 900 },
  ag_shield: { name: '금빛 방패 조각', icon: '🛡️', price: 950 },
  ag_bifrost: { name: '비프로스트 파편', icon: '🌈', price: 4000 },
  ag_gjallar: { name: '걀라르호른 조각', icon: '📯', price: 5000 },
  ag_runestone: { name: '천둥 맞은 룬돌', icon: '🪨', price: 5000 },
  ag_wheat: { name: '황금 보리 이삭', icon: '🌾', price: 6000 },
  ag_thread: { name: '끊어진 운명의 실', icon: '🧵', price: 9000 },
  ag_rune8: { name: '여덟 번째 룬', icon: '👁', price: 20000 },
});

// ---------- 로키 ----------
NPCS.loki = { name: '로키', color: '#2e5e3a', hair: '#1a2a1e', title: '거짓의 신' };
const AS_LOKI_AT = { as_nest: 'start', as_field: 'start', as_hall: 'start', as_stairs: 'in_next' };
const AS_LINES = {
  as_nest: ['신들은 오늘이 몇 번째 오늘인지 몰라. 너만 세고 있지.', '저 새? 이름이 없어. 아무도 이름을 지어 준 적이 없거든. 너처럼.'],
  as_field: ['에인헤랴르가 왜 매일 일어나냐고? 오딘이 내일 쓸 병사가 필요하거든. 내일이 오지 않는데도.', '들판의 창은 어제 꽂힌 거야. 그제도, 그끄제도. 늘 같은 자리에.'],
  as_hall: ['토르는 착한 녀석이야. 머리가 나빠서 그렇지. 아버지 말을 의심해 본 적이 없어.', '이 회랑은 매일 무너지고 매일 다시 서. 오늘은 무너진 채로 두자고.'],
  as_stairs: ['오딘은 라그나로크의 예언을 봤어. 자기가 늑대에게 먹히는 날. 그래서 그날이 오기 전의 하루를 영원히 짜기로 한 거야. …자, 끊어 줘.'],
};
function asLines(npc) { if (npc !== 'loki' || !G.map) return null; return AS_LINES[G.map.id] || AS_LINES.as_nest; }

// ---------- 진행 기록 (P.asg) ----------
// cp: 베틀 실 표식이 있는 맵 · done: 이번 도전에서 쓰러뜨린 보스 · out: 한 번이라도 밖으로 나갔는지 · clear: 오딘 처치 횟수
function asg() { return P.asg || (P.asg = { cp: 'as_nest', done: {}, out: false, clear: 0, wells: {} }); }
function asMapDone(id) { const c = AS_CHAIN[AS_IDX[id]]; if (!c || c.kind === 'field') return true; return !!asg().done[id]; }
function asPortalOpen(p) { return !p.asNext || asMapDone(G.map.id); }

// ---------- 준비의 문 (UI 창) ----------
function asOpenGate() {
  if (!P) return;
  if (!P.cheat) { toast('🔒 아직 열리지 않은 길이다.', 'warn', 2400); return; }
  const cnt = ids => ids.reduce((s, id) => s + bagCount(id), 0);
  const eq = Object.values(P.equip).filter(Boolean);
  const myth = eq.filter(it => it.myth).map(it => esc(itemLabel(it)));
  const enh = eq.length ? Math.round(eq.reduce((s, it) => s + (it.enh || 0), 0) / eq.length) : 0;
  const S = asg(); const cpName = AS_CHAIN[AS_IDX[S.cp]].name;
  const body = `<div class="qbox">🌈 비프로스트 끝, 금빛 문 너머로 <b>아스가르드</b>가 보인다.<br>
    <b>HP 물약</b> ${cnt(['hp_s', 'hp_m', 'hp_l', 'hp_x'])}개 · <b>MP 물약</b> ${cnt(['mp_s', 'mp_m', 'mp_l', 'mp_x'])}개 · <b>엘릭서</b> ${cnt(['elixir', 'elixir_l'])}개<br>
    <b>장비</b> ${eq.length}부위 · 평균 강화 +${enh}${myth.length ? ` · <b>신화</b> ${myth.join(', ')}` : ''}<br>
    <b>시작 위치</b> ${esc(cpName)}${S.cp !== 'as_nest' ? ' (베틀 실 표식)' : ''}</div>
    <div class="qbox" style="color:#7a2a1a">⚠ 안에서는 <b>상점 · 창고 · 귀환서 · 지역 귀환서 · 워프 · 회차 바꾸기</b>를 쓸 수 없습니다. 물약은 가지고 들어간 것과 보스가 떨어뜨리는 것뿐입니다.</div>
    <div style="color:#5a4a30;font-size:12px;margin-top:6px">🛠 제작자 모드 전용 (헬 회차가 열리면 비프로스트 끝에서 들어갑니다)</div>`;
  const opts = [{ label: '🌅 들어간다', fn: () => { UI.closeModal(); asEnter(); } }];
  if (S.cp !== 'as_nest') opts.push({ label: '↺ 처음(바람의 둥지)부터', fn: () => { UI.closeModal(); P.asg = null; asg(); asEnter(); } });
  opts.push({ label: '아직', fn: () => UI.closeModal() });
  UI.dialog('준비의 문', body, opts);
}
function asEnter() {
  const S = asg(); S.done = {}; S.wells = {};   // 표식 맵부터 다시 — 그 맵 보스는 처음 상태
  loadMap(S.cp, ...AP(S.cp, S.cp === 'as_nest' ? 'start' : 'in_back'));
  toast(S.cp === 'as_nest' ? '🌅 아스가르드 — 멈춘 하루의 신들' : '🧵 베틀 실 표식에서 다시 시작한다', 'boss', 3200);
}
function asLeave() { asg().out = true; }

// ---------- 맵에 들어설 때 ----------
function asMapEnter(m) {
  G.as = {};
  if (!isAs(m)) return;
  const c = AS_CHAIN[AS_IDX[m.id]];
  G.as.limit = c.time || 0; G.as.t = 0; G.as.over = 0; G.as.snaps = []; G.as.rewound = false; G.as.feathers = [];
  if (c.kind !== 'field') for (const o of G.mobs) if (o.unique) o.asBoss = true;
  const S = asg();
  if (AS_IDX[m.id] > AS_IDX[S.cp] && !c.noEntry) { const prev = AS_CHAIN[AS_IDX[m.id] - 1]; if (!prev || asMapDone(prev.id) || prev.kind === 'field') { S.cp = m.id; toast('🧵 베틀 실 표식 — 쓰러지면 여기서 다시 시작한다', 'good', 2600); } }
  if (m.id === 'as_field' || m.id === 'as_hall') for (const o of G.mobs) if (asEinherjar(o.type) && G.map.id === 'as_hall') o.asDay = true;
}

// ---------- 죽음 · 다시 시작 ----------
function asDie() {
  if (!asOn()) return null; const S = asg(); if (G.map.id === 'as_root') { const q = AP('as_loom', 'in_back'); S.cp = 'as_loom'; return { id: 'as_loom', x: q[0], y: q[1], as: true }; }   // v0.65.2 오딘 2페이즈에서 쓰러지면 1페이즈 입구부터 (오딘 1페이즈부터 다시)
  const id = S.cp;
  return { id, x: AP(id, id === 'as_nest' ? 'start' : 'in_back')[0], y: AP(id, id === 'as_nest' ? 'start' : 'in_back')[1], as: true };
}
function asRespawned() { if (!asOn()) return; P.hp = Math.round(P.d.maxHp * 0.5); P.mp = Math.round(P.d.maxMp * 0.5); asg().done = {}; }

// ---------- 처치 ----------
function asKill(mob) {
  if (!asOn()) return;
  if (!hardRules()) hbKill(mob);
  const d = mob.d;
  if (G.map.id === 'as_hall' && asEinherjar(mob.type) && !mob.featherless) asFeather(mob);
  if (!mob.asBoss) return;
  // 보스방: 남은 보스가 없으면 이 맵 끝 — 다음 포탈 · 표식 · 물약
  if (G.mobs.some(o => o.asBoss && !o.dead && o !== mob)) return;
  if (d.id === 'odin1') return;   // 1페이즈 → 2페이즈 (hb_odin.js 가 asGoto('as_root'))
  asg().done[G.map.id] = true;
  for (const [id, n] of [['hp_x', 2 + (Math.random() < 0.5 ? 1 : 0)], ['mp_x', 2 + (Math.random() < 0.5 ? 1 : 0)]]) if (CONSUMABLES[id]) for (let i = 0; i < n; i++) dropAt(mob.x + rand(-1, 1), mob.y + rand(-1, 1), { kind: 'cons', id, n: 1 });
  const L = AS_BOSS_LOOT[d.id]; if (L) dropAt(mob.x, mob.y, { kind: 'loot', id: L, n: 1 });
  G.as.t = 0; G.as.limit = 0;
  const c = AS_CHAIN[AS_IDX[G.map.id]];
  if (c.well) { const w = asPt('well'); if (w) { G.as.well = { x: w[0], y: w[1] }; setTimeout(() => toast('⛲ 발할라의 샘이 솟아오른다', 'good', 2600), 1200); } }
  if (d.id === 'odin2') return;
  setTimeout(() => toast('🌈 다음 길이 열렸다', 'good', 2400), 800);
}
const AS_BOSS_LOOT = { eagle: 'ag_feather', heimdall: 'ag_gjallar', sigrun: 'ag_shield', modi: 'ag_runestone', magni: 'ag_runestone', thor: 'ag_wheat', sigrun2: 'ag_bifrost', odin2: 'ag_rune8' };

// ---------- 「같은 날」 — 6번 회랑: 쓰러진 에인헤랴르의 금빛 깃털 ----------
const AS_FEATHER_T = 7, AS_FEATHER_CAP = 40;
function asFeather(mob) { G.as.feathers.push({ x: mob.x, y: mob.y, t: AS_FEATHER_T, type: mob.type, elite: mob.elite }); }
function asSameDayTick(dt) {
  const F = G.as.feathers; if (!F || !F.length) return;
  for (const f of F) {
    if (Math.hypot(f.x - PS.x, f.y - PS.y) < 0.8 && !PS.dead) { f.gone = true; addPx('poof', f.x, f.y, { sc: 0.9 }); sfx('pick'); continue; }
    f.t -= dt; if (f.t > 0) continue; f.gone = true;
    const alive = G.mobs.filter(o => !o.dead && asEinherjar(o.type)).length; if (alive >= AS_FEATHER_CAP) continue;
    const n = Math.min(AS_FEATHER_CAP - alive, 2 + (Math.random() < 0.5 ? 1 : 0));
    const kinds = ['einherjar_spear', 'einherjar_bow', 'einherjar_sword'];
    for (let i = 0; i < n; i++) { const [x, y] = randomFloor(G.map, f.x, f.y, 1.2); const t = i === 0 ? f.type : kinds[Math.floor(Math.random() * 3)];
      const e = spawnMob(t, x, y, null, f.elite ? i === 0 : Math.random() < G.map.eliteRate); e.aggro = true; e.asDay = true; }
    addFx({ k: 'ring', x: f.x, y: f.y, r: 1.6, col: '#ffe27a', max: 0.6 }); addFx({ k: 'ring', x: f.x, y: f.y, r: 0.8, col: '#fff3c0', max: 0.4, fill: true }); sfx('revive');
  }
  G.as.feathers = F.filter(f => !f.gone);
}
function asSameDayDraw() {
  const F = G.as && G.as.feathers; if (!F || !F.length) return;
  const img = asProp('ag_feather_drop');
  for (const f of F) {
    const [sx, sy] = W2S(f.x, f.y); const sh = f.t < 2 ? Math.sin(G.time * 40) * 3 : 0; const k = 0.9 + 0.1 * Math.sin(G.time * 5 + f.x);
    ctx.save(); ctx.translate(sx + sh, sy); ctx.globalAlpha = 0.95;
    if (img) ctx.drawImage(img, -22 * k, -34 * k, 44 * k, 44 * k);
    else { ctx.fillStyle = f.elite ? '#ffd84d' : '#ffe9a8'; ctx.beginPath(); ctx.ellipse(0, -6, 6, 16, 0.5, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(G.time * 6); ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 7, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
}

// ---------- 소품 그림 ----------
const AS_PROP_IMG = {};
function asProp(key) {
  let im = AS_PROP_IMG[key];
  if (!im) { im = AS_PROP_IMG[key] = new Image(); im.onerror = () => { im.bad = true; }; im.src = `media/props/${key}.webp`; }
  return im.complete && !im.bad && im.naturalWidth ? im : null;
}

// ---------- 제한 시간 · 되감기 (헬 회차 공통 규칙 3-3) ----------
const AS_REWIND_BACK = 10, AS_REWIND_KEEP = 3;
function asBosses() { return G.mobs.filter(o => o.asBoss && !o.dead); }
function asTimerTick(dt) {
  const B = asBosses(); if (!B.length || !G.as.limit || PS.dead) return;
  if (!B.some(o => o.aggro || G.bossTarget === o)) return;
  G.as.t += dt;
  // 되감기: 보스 HP(쌍둥이는 합) 50% 에서 한 번 — 오딘은 자기 방식(반정산)이 있어 쓰지 않음
  if (!B[0].d.noRewind) {
    const hp = B.reduce((s, o) => s + o.hp, 0), mx = B.reduce((s, o) => s + o.maxHp, 0);
    G.as.snapT = (G.as.snapT || 0) - dt;
    if (G.as.snapT <= 0) { G.as.snapT = 0.5; G.as.snaps.push({ t: G.as.t, px: PS.x, py: PS.y, php: P.hp, mobs: B.map(o => ({ o, hp: o.hp, x: o.x, y: o.y })) }); while (G.as.snaps.length > 24) G.as.snaps.shift(); }
    if (!G.as.rewound && hp / mx <= 0.5 && G.as.snaps.length > 4) asRewind(B);
  }
  if (G.as.t > G.as.limit) {   // 넘김: 보스 회복 분당 10% · 30초마다 공격력 +5% · 패턴 빨라짐
    if (!G.as.over) { G.as.over = 1; toast('⌛ 모래시계가 다 떨어졌다', 'warn', 3000); for (const o of B) o.cdMul = 0.7; }
    for (const o of B) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.1 / 60 * dt); }
    const k = Math.floor((G.as.t - G.as.limit) / 30); if (k > (G.as.atkUp || 0)) { G.as.atkUp = k; for (const o of B) o.atk = Math.round(o.atk * 1.05); }
  }
}
function asRewind(B) {
  G.as.rewound = true;
  const s = G.as.snaps.find(q => q.t >= G.as.t - AS_REWIND_BACK) || G.as.snaps[0];
  const recent = G.as.snaps.find(q => q.t >= G.as.t - AS_REWIND_KEEP) || s;
  toast('⏪ 하루가 되감긴다', 'boss', 2600); G.shake = 10; jingle('rewind');
  for (const r of s.mobs) { if (r.o.dead) continue; const lost = Math.max(0, (recent.mobs.find(q => q.o === r.o) || r).hp - r.o.hp);
    r.o.hp = Math.max(1, Math.min(r.o.maxHp, r.hp - lost * 2)); r.o.x = r.x; r.o.y = r.y; }
  if (!G.map.isBlocked(s.px, s.py)) { PS.x = s.px; PS.y = s.py; } P.hp = Math.max(1, Math.min(P.d.maxHp, s.php));
  G.tele = []; G.projs = [];
  addFx({ k: 'ring', x: PS.x, y: PS.y, r: 6, col: '#ffe27a', max: 0.8 });
}
function asTimerTop() {
  if (!G.as || !G.as.limit || !asBosses().length || !(G.as.t > 0)) return;
  const left = Math.max(0, G.as.limit - G.as.t), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  ctx.font = '800 18px Pretendard, sans-serif'; ctx.textAlign = 'center';
  strokeText(`⌛ ${mm}:${String(ss).padStart(2, '0')}`, CW / 2, 118, left < 30 ? '#ff7b6b' : '#ffe27a', 4);
  if (G.as.over) { ctx.save(); ctx.strokeStyle = 'rgba(255,60,40,' + (0.35 + 0.2 * Math.sin(G.time * 4)) + ')'; ctx.lineWidth = 14; ctx.strokeRect(0, 0, CW, CH); ctx.restore(); }
}

// ---------- 발할라의 샘 ----------
function asWellTick() {
  const w = G.as.well; if (!w || w.used || PS.dead) return;
  const q = asPt('well_in') || [w.x, w.y + 1];
  if (Math.hypot(PS.x - q[0], PS.y - q[1]) < 1.4) { w.used = true; P.hp = P.d.maxHp; P.mp = P.d.maxMp; addPx('heal', PS.x, PS.y, { sc: 1.6 }); sfx('heal'); toast('⛲ 발할라의 샘 — 몸이 가볍다', 'good', 2400); }
}
function asWellDraw() {
  const w = G.as && G.as.well; if (!w || w.used) return;
  const [sx, sy] = W2S(w.x, w.y); ctx.save(); ctx.globalAlpha = 0.5 + 0.3 * Math.sin(G.time * 3);
  const g = ctx.createRadialGradient(sx, sy - 10, 4, sx, sy - 10, 70); g.addColorStop(0, 'rgba(255,240,170,0.9)'); g.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - 10, 70, 0, 7); ctx.fill(); ctx.restore();
}

// ---------- 베틀 실 표식 그림 (입구) ----------
function asMarkerDraw() {
  if (!asOn() || asg().cp !== G.map.id || G.map.id === 'as_nest') return;
  const q = asPt('in_back'); if (!q) return; const [sx, sy] = W2S(q[0] + 1.2, q[1] + 0.4); const img = asProp('ag_marker');
  if (img) ctx.drawImage(img, sx - 26, sy - 52, 52, 52);
  else { ctx.fillStyle = '#8a6a3a'; ctx.fillRect(sx - 3, sy - 34, 6, 34); ctx.fillStyle = '#ffd84d'; ctx.fillRect(sx - 6, sy - 30, 12, 10); }
}

// ---------- 매 프레임 · 그리기 훅 (game.js · render.js 에서 부름) ----------
function asTick(dt) {
  if (!asOn()) return;
  if (!hardRules()) hbTick(dt);
  asTimerTick(dt); asWellTick(); if (G.map.id === 'as_hall') asSameDayTick(dt);
}
function asDrawFloor() { if (!asOn()) return; ctx.save(); screenTransform(); asWellDraw(); asSameDayDraw(); asMarkerDraw(); ctx.restore(); }
function asDrawTop() { if (!asOn()) return; ctx.save(); screenTransform(); asTimerTop(); ctx.restore(); }

// ---------- 맵 옮기기 · 엔딩 ----------
function asGoto(id, pt) { const q = AP(id, pt || 'start'); loadMap(id, q[0], q[1]); }
function asEnding() {
  const S = asg(); S.clear = (S.clear || 0) + 1; S.done.as_loom = S.done.as_root = true;
  if (!S.out) P.flags.emb_as_newworld = true;
  P.flags.asClear = true; S.cp = 'as_nest'; S.out = false; saveGame();
  setTimeout(() => {
    G.storyBgm = 'ending_newworld';
    const pages = [
      ['로키', 'loki', '…끊겼네. 정말로 끊겼어.'],
      ['로키', 'loki', '들려? 바람 소리가 달라. 어제와 다른 바람이야.'],
      ['로키', 'loki', '내일이 와. 처음으로.'],
    ];
    const show = i => { const [n, f, t] = pages[i]; UI.face = f; UI.dialog(n, t, [{ label: i < pages.length - 1 ? '▶' : '🌅 새 세계로', fn: () => { if (i < pages.length - 1) show(i + 1); else { UI.closeModal(); UI.face = null; toast(S.out ? '🌅 새 세계 — 오딘을 쓰러뜨렸다' : '🌅 새 세계의 첫 장 — 한 번도 물러서지 않고 오딘을 쓰러뜨렸다', 'boss', 6000); loadMap('town'); } } }]); };
    show(0);
  }, 2600);
}
