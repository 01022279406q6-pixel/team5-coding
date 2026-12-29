// ---------- v0.61 나이트메어 N-2: 「오딘의 실」 · 2인 협공 「이어진 실」 · 실 자국 퀘스트 ----------
// 기획: docs/나이트메어_보스기획안.md 1-1 · 1-2 · 2장. 나이트메어 이상 회차 · 스토리 맵에서만 (무한 · 아스가르드 제외).
// - 오딘의 실: 보스 · 네임드가 있는 보스방 가장자리에 실 매듭 3개. 묶인 만큼 보스가 받는 피해 −10%씩 · 패턴 간격 짧아짐.
//   셋 다 끊으면 보스 5초 기절 → 10초 받는 피해 +30%, 40초 뒤 다시 3개.
// - 협공: 막 보스방에 그 막의 네임드가 함께 (네임드는 자기 맵에 나오지 않음 — 그 자리는 「실 자국」 조사 퀘스트).
//   둘 다 「보스 하나 HP × 0.8」. HP 차이 20% 넘으면 3초 경고 → 뒤처진 쪽 최대 HP 10% 회복 (줄이면 취소). 15초에 한 번.
//   한쪽이 먼저 쓰러지면 남은 쪽은 바로 분노 + 공격력 +15%. 퀘스트는 둘 다 쓰러뜨려야.
const NM_KNOT_N = 3, NM_KNOT_HP = 0.015, NM_KNOT_CUT = 0.1, NM_KNOT_SPD = 0.1, NM_KNOT_BACK = 40, NM_KNOT_STUN = 5, NM_KNOT_VULN = 10, NM_KNOT_VULN_MUL = 1.3;
const NM_PAIR_HP = 0.8, NM_PAIR_GAP = 0.2, NM_PAIR_WARN = 3, NM_PAIR_HEAL = 0.1, NM_PAIR_CD = 15, NM_PAIR_ATK = 1.15;
// 막 보스방 → { 막 보스, 함께 나오는 네임드, 그 막의 메인 퀘스트 }
const NM_PAIRS = {
  arena:      { boss: 'grom',       named: 'kingSlime',   q: 'm5' },
  alfarena:   { boss: 'elfCaptain', named: 'mothQueen',   q: 'a4' },
  hoard:      { boss: 'fafnir',     named: 'brokk',       q: 'b5' },
  hrungnir:   { boss: 'hrungnir',   named: 'illusionist', q: 'c5' },
  valkyrie:   { boss: 'brynhild',   named: 'hildisvini',  q: 'd5' },
  surtthrone: { boss: 'laevateinn', named: 'skoll',       q: 'e5' },
  // v0.63 종막 4천왕 2 + 2 (기획 6장): 두 번 — 가름의 굴에 흐림이, 그림자 회랑에 요르문간드가 끌려옴
  //   퀘스트는 같은 ID g2 · g4 (목표만 「둘 다 처치」로). n_g2 · n_g4 가 QUESTS 에 생기면 nmBind 가 그쪽으로 옮김
  gnipa:      { boss: 'garm',       named: 'hrym',        q: 'g2', final: true },
  shadowhall: { boss: 'helshadow',  named: 'jormungandr', q: 'g4', final: true },
};
// 네임드가 원래 있던 자리 → 「빈 자리의 실 자국 조사」 (퀘스트 ID 그대로, 목표만 바뀜)
const NM_TRACE = {
  m3: { map: 'cave',     type: 'kingSlime',   say: '도리',   line: '왕 말랑이가 있던 자리에 금빛 실 자국만 남아 있다. 실은 그롬의 진영 쪽으로 끌려갔다.' },
  a2: { map: 'alffield', type: 'mothQueen',   say: '엘라라', line: '날개 가루 위로 금빛 실이 끌려간 자국 — 빛의 전당 쪽이다.' },
  b4: { map: 'smithy',   type: 'brokk',       say: '에이트리', line: '식은 화로. 망치는 없고, 실 자국이 황금 둥지 쪽으로 길게 끌려가 있다.' },
  c4: { map: 'utgard',   type: 'illusionist', say: '스카디', line: '깨진 거울마다 금빛 실이 위로 감겨 올라갔다. 돌 심장 결투장 쪽이다.' },
  d3: { map: 'boarden',  type: 'hildisvini',  say: '프레이야', line: '발굽으로 버틴 자국이 실을 따라 길게… 구름 결투장 쪽으로 끌려갔다.' },
  e3: { map: 'skolden',  type: 'skoll',       say: '신마라', line: '바위에 물어뜯긴 실 조각만 남았다. 실은 수르트의 옥좌 쪽으로 이어진다.' },
  // v0.63 종막: 흐림 · 요르문간드가 떠난 자리 (스크립트 9장 n_g3 「빈 선착장」 · n_g5 「마른 해자」)
  g3: { map: 'naglfar', type: 'hrym', kind: 'pier', goal: '빈 배를 묶은 실 매듭 3개 끊기',
    line: '마지막 매듭이 끊어지자 망자의 손톱으로 지은 배가 천천히 칼날 강 아래로 가라앉는다. 소리도 없이. 마치 오래 기다렸다는 듯이.' },
  g5: { map: 'moat', type: 'jormungandr', kind: 'cross', pt: 'in_castle', goal: '마른 해자를 건너 옥좌 문 앞에 서기',
    line: '독이 빠진 해자 바닥은 뱀 비늘 자국으로 가득하다. 옥좌 문 너머에서 사슬이 끌리는 소리가 난다. 그리고 그 위로 — 검을 바닥에 끄는 소리, 한 손으로.' },
};
for (const id in NM_TRACE) if (QUESTS[id]) QUESTS[id].nmTrace = NM_TRACE[id];
for (const k in NM_PAIRS) { const P2 = NM_PAIRS[k]; if (QUESTS[P2.q]) QUESTS[P2.q].nmPair = P2; }
// v0.63 종막: 스크립트 9장의 새 ID(n_g2 ~ n_g5)가 나중 파일에서 QUESTS 에 생기면 처음 쓸 때 그쪽으로 옮김 (없으면 g2 ~ g5 그대로)
const NM_ALT_Q = { g2: 'n_g2', g3: 'n_g3', g4: 'n_g4', g5: 'n_g5' };
function nmBind() {
  if (nmBind.done) return; nmBind.done = true;
  for (const k in NM_PAIRS) { const P2 = NM_PAIRS[k], alt = NM_ALT_Q[P2.q]; if (alt && QUESTS[alt]) { delete QUESTS[P2.q].nmPair; P2.q = alt; QUESTS[alt].nmPair = P2; } }
  for (const id of Object.keys(NM_TRACE)) { const alt = NM_ALT_Q[id]; if (!alt || !QUESTS[alt]) continue; NM_TRACE[alt] = NM_TRACE[id]; QUESTS[alt].nmTrace = NM_TRACE[id]; delete NM_TRACE[id]; delete QUESTS[id].nmTrace; }
}

Object.assign(MONSTERS, {
  hb_nmknot: { act: 0, id: 'hb_nmknot', name: '오딘의 실 매듭', lv: 1, hp: 100, atk: 0, def: 0, spd: 0, still: true, size: 0.9, shape: 'slime', color: '#ffd166', loot: [], xp: 0, noXp: true, noSpawn: true },
});

function nmStory() { return !!(P && isLoopAtLeast('nightmare') && G.map && !G.map.inf && !G.map.asgard && !G.map.showroom); }
// v0.66 헬 H5-1 (헬_기획안 1-5): nmStory() 는 「나이트메어 이상」이라 헬에서도 참 — 오딘의 실 매듭 · 협공 · 실 자국은 나이트메어에서만.
//   새 패턴 7(nm_pat.js nmP) · 변이 · 인챈트 · 사망 HP 기억 · 계약 게이지는 nmStory() 그대로 (헬에서도 켬)
function nmOnlyNm() { return nmStory() && P.mode === 'nightmare'; }
// v0.63 N-4 무한 모드 나이트메어 (기획 1-1 「무한 모드」 · 향후계획서 6장): 나이트메어 이상 회차의 무한 런 — 섬 · 기억의 보스방 (쉼터 · 갈림길 제외)
//   켜지는 것: 엘리트 변이(nightmare.js nmOn 을 아래에서 넓힘) · 균열 보스 「오딘의 실」 매듭 3개 · 새 패턴 7(nm_pat.js nmP). 협공 · 실 자국 · 계약 게이지는 스토리 전용 그대로.
function nmInf() { return !!(P && isLoopAtLeast('nightmare') && G.inf && G.map && G.map.inf && !G.map.rest && !G.map.cross); }
{ const story = nmOn; nmOn = function () { return story() || nmInf(); }; }   // 변이 · 수호 · 실 묶인 · 인챈트 · 매듭 피해 배수가 무한 나이트메어에서도 (노말 · 하드 무한은 그대로 꺼짐)
function nmPairOn() { return nmOnlyNm() && !!NM_PAIRS[G.map.id]; }
// 맵을 불러올 때 그 유니크를 건너뛸지 (나이트메어: 협공 네임드는 자기 맵에 없음)
function nmNoUnique(m, u) {
  if (!P || P.mode !== 'nightmare' || m.inf || m.asgard) return false;   // v0.66: 헬에서는 네임드가 자기 맵에 그대로
  for (const id in NM_TRACE) { const T = NM_TRACE[id]; if (T.map === m.id && T.type === u.type) return true; }
  return false;
}
function nmBossy(o) { return o && !o.dead && (o.d.boss || o.d.named) && !o.d.clone && !o.d.mistclone && !o.d.still && !o.d.core && !o.d.noHit && !o.summoned && (o.unique || o.infBoss); }   // v0.63 무한: 균열 보스도
function nmRoomCenter(m) { const a = m.art && m.art.pts; if (a && a.center) return a.center; const u = (m.uniques || [])[0]; return u ? [u.x, u.y] : [m.start.x, m.start.y]; }

// ---------- 보스방에 들어갈 때 (loadMap → nmMapEnter 맨 앞) ----------
function nmRoomSetup(m) {
  nmBind(); G.nmKnots = null; G.nmPair = null; G.nmTraceFx = null;
  nmFinalPts(m);
  if (nmInf() && m.infRoom && G.mobs.some(nmBossy)) { nmInfKnots(nmRoomCenter(m), Math.atan2(m.start.y - nmRoomCenter(m)[1], m.start.x - nmRoomCenter(m)[0])); return; }   // v0.63 무한 기억의 보스방 (지형형)
  if (!nmOnlyNm()) return;   // v0.66: 매듭 · 협공 · 빈 선착장은 나이트메어만
  const pr = NM_PAIRS[m.id];
  if (pr) nmPairSetup(m, pr);
  if (m.bossRoom && G.mobs.some(nmBossy)) G.nmKnots = { list: nmKnotSpawn(m), back: 0, vuln: 0, cuts: [] };
  else nmPierSetup(m);
}
function nmPairSetup(m, pr) {
  const a = G.mobs.find(o => o.type === pr.boss && o.unique && !o.dead); if (!a) return;
  const bd = loopMon(pr.boss), hp = Math.round(bd.hp * NM_PAIR_HP * j3MobHp(bd));   // v0.82: 3차 HP 배율이 협공 보스에 빠져 있던 것 고침
  const c = nmRoomCenter(m), st = [m.start.x, m.start.y];
  let tx = a.x + (st[0] - a.x) * 0.38, ty = a.y + (st[1] - a.y) * 0.38;
  if (Math.hypot(tx - a.x, ty - a.y) < 4) { tx = c[0] + (st[0] - c[0]) * 0.3; ty = c[1] + (st[1] - c[1]) * 0.3; }
  let [x, y] = randomFloor(m, tx, ty, 1.2);
  const F = NM_FINAL[m.id]; if (F) [x, y] = F.at(m, c);   // 4천왕: 기획 6장 자리
  const b = spawnMob(pr.named, x, y, null, false); b.unique = true; b.nmPairMob = true; a.nmPairMob = true;
  a.maxHp = a.hp = hp; b.maxHp = b.hp = hp;
  if (pr.named === 'hildisvini' && m.id === 'valkyrie') nmValkPillars(m, c);
  G.nmPair = { a, b, pr, warn: 0, cd: 6, broke: null, saves: 0, heals: 0 };
  if (F) { const L = F.lines, t0 = P.mapSeq; setTimeout(() => { if (P.mapSeq === t0 && G.nmPair && !b.dead) toast(faceTag(b.d.face) + `${b.d.name}: "${L.enter}"`, 'boss', 3600); }, 4600); }
}

// ---------- v0.63 종막 4천왕 2 + 2 (기획 6-1 · 6-2) ----------
// 가름의 굴: 흐림은 굴 입구 반대편, 손톱 더미 3개를 두 사슬 고리 밖 세 곳에 새로 둠(흐림의 pile0~2), 매듭은 더미 사이사이.
// 그림자 회랑: 요르문간드는 회랑 바닥 아래 — 솟는 자리 6곳(head0~5)을 빛줄기가 도는 길 위에, 매듭은 회랑 끝(빛줄기 반지름 밖).
// 분노 순서(먼저 쓰러진 쪽에 따라 남은 쪽이 세짐)는 nm_pat.js 의 가름 · 흐림 · 헬의 그림자 · 요르문간드 덧붙임이 맡음.
const NM_D2R = Math.PI / 180;
const NM_FINAL = {
  gnipa: {
    pts(m, c) { const o = {}; [15, 285, 195].forEach((d, i) => { o['pile' + i] = hbaSpot(c[0], c[1], d * NM_D2R, 11.5, 0.9); }); return o; },
    at(m, c) { const st = [m.start.x, m.start.y], a = Math.atan2(c[1] - st[1], c[0] - st[0]); return hbaSpot(c[0], c[1], a, 7, 0.8); },
    knots: [330, 60, 165], knotR: 12,
    lines: { enter: '배를 두고 왔다. 손톱 하나 모자람 없이 쌓아 둔 배를. 실이 나를 여기로 끌었다.',
      rage: { garm: '선장이 쓰러졌다. 이제 굴엔 나 혼자다. 늘 그랬듯이!', hrym: '사냥개가 쓰러졌다. 배는 어차피 뜨지 못한다. 그렇다면 여기서 침몰하겠다!' },
      die: { garm: '…사슬이 풀렸다. 짖지 않아도 되는구나.', hrym: '배는 이제 영영 뜨지 않겠지. 좋다. 손톱 더미는 그냥 무덤으로 두어라.' } },
  },
  shadowhall: {
    pts(m, c) { const L = AP(m.id, 'light0'), r = L ? Math.hypot(L[0] - c[0], L[1] - c[1]) : 10, o = {}; for (let i = 0; i < 6; i++) o['head' + i] = hbaSpot(c[0], c[1], (30 + i * 60) * NM_D2R, r, 1.2); return o; },
    at(m, c) { const st = [m.start.x, m.start.y], hs = []; for (let i = 0; i < 6; i++) hs.push(AP(m.id, 'head' + i)); hs.sort((p, q) => Math.hypot(q[0] - st[0], q[1] - st[1]) - Math.hypot(p[0] - st[0], p[1] - st[1])); return hs[0].slice(); },
    knots: [61, 181, 335], knotR: 14,
    lines: { enter: '꼬리를 물었다. 또다시 처음이다. …아니. 이번엔 꼬리가 실에 꿰여 있구나.',
      rage: { helshadow: '뱀이 쓰러졌다. 이제 너를 따라 할 자는 나 하나다!', jormungandr: '그림자가 흩어졌다. 그럼 이 회랑을 통째로 감아 주마!' },
      die: { helshadow: '…주인님. 사슬 소리가… 멎으면 좋겠습니다.', jormungandr: '꼬리를 놓았다. 처음으로. 세계가 조금 느슨해지는구나.' } },
  },
};
// 협공에 쓸 지점(손톱 더미 · 머리 자리)을 그 방 지점표에 넣음 — 나이트메어에서만, 다른 회차로 들어오면 다시 뺌
function nmFinalPts(m) {
  const F = NM_FINAL[m.id], pts = m.art && m.art.pts; if (!F || !pts) return;
  const on = nmOnlyNm() && !!NM_PAIRS[m.id];
  if (!pts.nm_final && on) Object.defineProperty(pts, 'nm_final', { value: F.pts(m, nmRoomCenter(m)), enumerable: false });   // 지점표는 회차끼리 같이 쓰므로 거기에 (숨김 키)
  const S = pts.nm_final; if (!S) return;
  for (const k in S) { if (on) pts[k] = S[k]; else if (pts[k] === S[k]) delete pts[k]; }
}
// 짝이 먼저 쓰러져 혼자 남은 4천왕 (nm_pat.js 의 분노 순서 규칙이 씀)
function nmPairAlone(m) { const R = G.nmPair; return !!(R && R.pr.final && R.broke && R.broke !== m.type && (m === R.a || m === R.b) && nmPairOn()); }
// 구름 결투장에 힐디스빈 기둥 4개 (가운데를 둘러) — 힐디스빈 init 이 AP(pillar0~3) 로 읽음
function nmValkPillars(m, c) {
  const pts = m.art && m.art.pts; if (!pts) return;
  for (let i = 0; i < 4; i++) { const k = 'pillar' + i; if (!pts['nm_' + k]) pts['nm_' + k] = hbaSpot(c[0], c[1], Math.PI / 4 + i * Math.PI / 2, 6.5, 0.7); pts[k] = pts['nm_' + k]; }
}
function nmKnotSpawn(m) {
  const big = Math.max(...G.mobs.filter(nmBossy).map(o => o.maxHp)), c = nmRoomCenter(m), out = [];
  const a0 = Math.atan2(m.start.y - c[1], m.start.x - c[0]) + Math.PI / 3;   // 입구 쪽은 비워 둠
  const F = nmOnlyNm() && NM_PAIRS[m.id] && NM_FINAL[m.id];
  for (let i = 0; i < NM_KNOT_N; i++) {
    const [x, y] = F ? hbaSpot(c[0], c[1], F.knots[i] * NM_D2R, F.knotR, 0.6) : hbaSpot(c[0], c[1], a0 + i * Math.PI * 2 / 3, 10, 0.6);
    const k = hbaProp('hb_nmknot', x, y); k.maxHp = k.hp = Math.max(50, Math.round(big * NM_KNOT_HP)); k.nmKnot = true; out.push(k);
  }
  sfx('summon'); return out;
}
// ---------- v0.63 무한 나이트메어: 균열 보스의 「오딘의 실」 ----------
// 섬(소품형 보스)은 보스가 나타난 자리(infinite.js infSummon), 기억의 보스방(지형형)은 방 가운데를 둘러 3개.
// 자리: 120° 간격 · 가운데에서 곧게 걸어갈 수 있는 바닥(벽 너머에 박히지 않게) · 하드 소품과 3칸 · 매듭끼리 4칸 떨어지게
const NM_INF_KNOT_R = 9, NM_INF_KNOT_MIN = 4;
function nmInfKnots(c, aIn) {
  if (!nmInf()) return null;
  const K = G.nmKnots = { list: [], back: 0, vuln: 0, cuts: [], inf: { c: c.slice(), a0: (aIn == null ? Math.random() * 6.283 : aIn) + Math.PI / 3 } };
  K.list = nmInfKnotSpawn(K); return K;
}
function nmInfKnotSpawn(K) {
  const B = G.mobs.filter(nmBossy); if (!B.length) return [];
  const big = Math.max(...B.map(o => o.maxHp)), c = K.inf.c, out = [], m = G.map;
  const R = B.some(o => o.d.gimmick === 'serpent') && typeof SERPENT_SAFE !== 'undefined' ? SERPENT_SAFE - 1.5 : NM_INF_KNOT_R;   // 요르문간드 해자: 독 고리 안쪽
  const clr = (x, y) => { const r = 0.6; return !m.isBlocked(x, y) && !m.isBlocked(x + r, y) && !m.isBlocked(x - r, y) && !m.isBlocked(x, y + r) && !m.isBlocked(x, y - r) && !(typeof hbBlocked === 'function' && hbBlocked(x, y)); };
  const props = G.mobs.filter(o => !o.dead && (o.hbProp || o.d.still) && !o.nmKnot);
  const ok = (x, y) => clr(x, y) && clearLine(c[0], c[1], x, y, PLAYER_R) && props.every(o => Math.hypot(o.x - x, o.y - y) >= 3) && out.every(o => Math.hypot(o.x - x, o.y - y) >= NM_INF_KNOT_MIN);
  for (let i = 0; i < NM_KNOT_N; i++) {
    let q = null; const a = K.inf.a0 + i * Math.PI * 2 / 3;
    for (const da of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) { for (let d = R; d >= 3.5 && !q; d -= 0.5) { const x = c[0] + Math.cos(a + da) * d, y = c[1] + Math.sin(a + da) * d; if (ok(x, y)) q = [x, y]; } if (q) break; }
    if (!q) q = hbaSpot(c[0], c[1], a, R, 0.6);
    const k = hbaProp('hb_nmknot', q[0], q[1]); k.maxHp = k.hp = Math.max(50, Math.round(big * NM_KNOT_HP)); k.nmKnot = true; k.aggro = false; out.push(k);
  }
  sfx('summon'); return out;
}
function nmKnotsAlive() { const K = G.nmKnots; return K ? K.list.filter(k => !k.dead).length : 0; }
// 그림 · 소리 (팀원 A 의 파일이 아직 없으면 원래 코드 도형 · 대체음으로)
const NM_KNOT_IMG = 'media/props/nm_knot.webp', NM_KNOT_CUT_IMG = 'media/props/nm_knot_cut.webp', NM_CUT_KEEP = 6;
function nmImgOk(src) { const im = artImg(src); return im.complete && im.naturalWidth ? im : null; }
function nmSfx(n, fb) { sfx(typeof SFXBUF !== 'undefined' && SFXBUF['sfx_' + n] ? n : fb); }
HB.hb_nmknot = {
  draw(m) {
    const [sx, sy] = W2S(m.x, m.y), t = G.time * 2 + m.id, r = 15 + Math.sin(t) * 1.5;
    shadow(sx, sy, 16);
    const g = ctx.createRadialGradient(sx, sy - 26, 0, sx, sy - 26, 34); g.addColorStop(0, 'rgba(255,226,122,.85)'); g.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - 26, 34, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,122,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy - 40); ctx.lineTo(sx, sy - 220); ctx.stroke();   // 하늘에서 내려온 실
    const im = nmImgOk(NM_KNOT_IMG);
    if (im) { const px = 64, bob = Math.sin(t * 0.8) * 2; ctx.save(); if (m.flash > 0) ctx.filter = 'brightness(1.8)'; ctx.drawImage(im, sx - px / 2, sy - px * 0.92 + bob, px, px); ctx.restore(); m._sprH = 60; }
    else {
      ctx.strokeStyle = m.flash > 0 ? '#fff' : '#ffd166'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(sx, sy - 26, r, r * 0.45, t * 0.6 + i * 1.05, 0, 7); ctx.stroke(); }
      m._sprH = 46;
    }
    drawMobUI(m, sx, sy, 1); return true;
  },
  kill(m) {
    addPx('slash_gold', m.x, m.y, { h: 26 }); addText(m.x, m.y - 1, '실이 끊어졌다', '#ffd166', true);
    const K = G.nmKnots; if (K) (K.cuts = K.cuts || []).push({ x: m.x, y: m.y, t: G.time });
    const n = nmKnotsAlive(); if (n > 0 || !K) { nmSfx('thread_cut', 'enh_ok'); return; }
    if (K.pier) { nmPierDone(K); return; }
    K.back = NM_KNOT_BACK; K.vuln = NM_KNOT_STUN + NM_KNOT_VULN; K.saves = (K.saves || 0) + 1;
    G.shake = Math.max(G.shake, 10); nmSfx('thread_break_all', 'boom'); if (typeof nmcGimmick === 'function') nmcGimmick();   // v0.63 기믹 성공 → 계약 게이지
    for (const o of G.mobs) if (nmBossy(o)) { o.stun = Math.max(o.stun || 0, NM_KNOT_STUN); addFx({ k: 'ring', x: o.x, y: o.y, r: 2.6, col: '#ffd166', max: 0.7 }); }
    toast('🧵 오딘의 실이 모두 끊어졌다!', 'good', 2600);
  },
};
// 끊긴 매듭 자리: 잠깐(6초) 끊긴 매듭 그림이 남았다가 옅어짐 (빈 선착장은 끝까지)
function nmDrawCuts() {
  const K = G.nmKnots; if (!K || !K.cuts || !K.cuts.length) return;
  const im = nmImgOk(NM_KNOT_CUT_IMG);
  for (const c of K.cuts) {
    const age = G.time - c.t, keep = K.pier ? 1e9 : NM_CUT_KEEP; if (age > keep) continue;
    const a = Math.min(1, age * 4) * Math.min(1, (keep - age) / 1.5), [sx, sy] = W2S(c.x, c.y);
    ctx.globalAlpha = a * 0.9;
    if (im) { const px = 56; ctx.drawImage(im, sx - px / 2, sy - px * 0.85, px, px); }
    else { ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { const q = i * 1.6 + 0.3; ctx.beginPath(); ctx.moveTo(sx, sy - 6); ctx.quadraticCurveTo(sx + Math.cos(q) * 10, sy - 14, sx + Math.cos(q) * 18, sy + Math.sin(q) * 6); ctx.stroke(); } }
  }
  K.cuts = K.cuts.filter(c => K.pier || G.time - c.t <= NM_CUT_KEEP);
  ctx.globalAlpha = 1;
}

// ---------- v0.63 빈 선착장: 흐림이 떠난 나글파르 선착장, 빈 배를 묶은 실 매듭 3개 ----------
function nmPierQ() { for (const id in NM_TRACE) if (NM_TRACE[id].kind === 'pier') return id; return null; }
function nmPierSetup(m) {
  const id = nmPierQ(); if (!id || NM_TRACE[id].map !== m.id || !isNightmare() || !questActive(id) || P.flags['nmtr_' + id]) return;
  const c = nmRoomCenter(m), hp = Math.max(50, Math.round(loopMon(NM_TRACE[id].type).hp * NM_KNOT_HP)), list = [];
  for (let i = 0; i < NM_KNOT_N; i++) {   // 배를 둘러 — 손톱 더미 자리 쪽(부두 기둥)
    const q = AP(m.id, 'pile' + i), a = q ? Math.atan2(q[1] - c[1], q[0] - c[0]) : i * 2.094, d = q ? Math.hypot(q[0] - c[0], q[1] - c[1]) : 8;
    const [x, y] = hbaSpot(c[0], c[1], a, d, 0.6); const k = hbaProp('hb_nmknot', x, y); k.maxHp = k.hp = hp; k.nmKnot = true; k.aggro = false; list.push(k);
  }
  G.nmKnots = { list, back: 0, vuln: 0, cuts: [], pier: id };
}
function nmPierDone(K) {
  const id = K.pier; P.flags['nmtr_' + id] = true; G.shake = Math.max(G.shake, 8); nmSfx('thread_break_all', 'boom'); sfx('ship_creak');
  toast('🧵 ' + NM_TRACE[id].line, 'good', 5200); questCheck(); UI.questTracker(); saveGame();
}

// ---------- 매 프레임 (update → hardTick 다음) ----------
function nmTick(dt) {
  const inf = nmInf();
  if (!nmStory() && !inf) return;
  const K = G.nmKnots;
  if (K) {
    if (K.vuln > 0) K.vuln -= dt;
    if (K.back > 0) {
      K.back -= dt;
      if (K.back <= 2 && !K.warned) { K.warned = true; sfx('summon'); }
      if (K.back <= 0) { K.warned = false; if (G.mobs.some(nmBossy)) { K.list = K.inf ? nmInfKnotSpawn(K) : nmKnotSpawn(G.map); toast('🧵 금빛 실이 다시 내려왔다', 'warn', 2200); } }
    }
    const n = nmKnotsAlive();
    if (n) for (const o of G.mobs) if (nmBossy(o) && o.patCd != null) o.patCd -= dt * NM_KNOT_SPD * n / NM_KNOT_N / (1 - NM_KNOT_SPD * n / NM_KNOT_N);
  }
  if (inf) return;   // 협공 · 실 자국은 스토리만
  nmPairTick(dt);
  nmTraceTick();
}
function nmPairTick(dt) {
  const R = G.nmPair; if (!R || R.broke) return;
  const { a, b } = R;
  if (a.dead || b.dead || !G.mobs.includes(a) || !G.mobs.includes(b)) { nmPairBreak(a.dead || !G.mobs.includes(a) ? a : b); return; }
  if (!a.aggro && !b.aggro) return;
  const ra = a.hp / a.maxHp, rb = b.hp / b.maxHp, gap = Math.abs(ra - rb);
  if (R.cd > 0) R.cd -= dt;
  if (R.warn > 0) {
    R.warn -= dt;
    if (gap <= NM_PAIR_GAP) { R.warn = 0; R.cd = NM_PAIR_CD; R.saves++; addText((a.x + b.x) / 2, (a.y + b.y) / 2 - 1, '실이 느슨해졌다', '#ffe27a', true); sfx('enh_ok'); return; }
    if (R.warn <= 0) {
      const lo = ra < rb ? a : b; lo.hp = Math.min(lo.maxHp, lo.hp + Math.round(lo.maxHp * NM_PAIR_HEAL)); R.cd = NM_PAIR_CD; R.heals++;
      addPx('heal', lo.x, lo.y, { h: 30 }); addText(lo.x, lo.y - 1.2, '+' + Math.round(NM_PAIR_HEAL * 100) + '% (이어진 실)', '#7dff8a', true); sfx('heal');
    }
  } else if (R.cd <= 0 && gap > NM_PAIR_GAP) { R.warn = NM_PAIR_WARN; sfx('zap'); }
}
function nmPairBreak(dead) {
  const R = G.nmPair; if (!R || R.broke) return;
  R.broke = dead.type; R.warn = 0;
  const o = dead === R.a ? R.b : R.a; if (o.dead) return;
  o.enraged = true; o.atk = Math.round(o.atk * NM_PAIR_ATK);
  addFx({ k: 'ring', x: o.x, y: o.y, r: 3.2, col: '#ff4d4d', max: 0.8 }); sfx('boom'); G.shake = Math.max(G.shake, 8);
  const F = R.pr.final && NM_FINAL[G.map.id];   // 4천왕: 스크립트 9장 분노 대사
  if (F) { nmSfx('thread_cut', 'enh_ok'); const t0 = P.mapSeq; setTimeout(() => { if (P.mapSeq === t0 && !o.dead) toast(faceTag(o.d.face) + `${o.d.name}: "${F.lines.rage[o.type]}"`, 'boss', 3400); }, 1600); }
  else { const rl = typeof nmbPairRage === 'function' && nmbPairRage(o); toast(faceTag(o.d.face) + (rl || `⚠ 실이 끊어지며 ${o.d.name}이(가) 분노했다!`), 'boss', 3000); }   // v0.63 짝별 분노 대사 (nm_boss.js)
}
// 협공 처치 → 퀘스트: 둘 다 쓰러졌을 때 막 보스 처치로 셈. true 면 killMob 이 questKill 을 하지 않음
function nmQuestKill(mob) {
  const R = G.nmPair; if (!R || !mob.nmPairMob || !nmPairOn()) return false;
  if (mob === R.a || mob === R.b) {
    const F = R.pr.final && NM_FINAL[G.map.id];
    if (F) toast(faceTag(mob.d.face) + `${mob.d.name}: "${F.lines.die[mob.type]}"`, 'boss', 3000);   // 4천왕: 패배 대사
    if (!R.broke) nmPairBreak(mob);
    const o = mob === R.a ? R.b : R.a;
    if (o.dead) { questKill(R.pr.named); questKill(R.pr.boss); }
    return true;
  }
  return false;
}
// 쓰러진 쪽은 쓰러진 채로 (보스방 HP 기억)
function nmPairDeadKeep(keep) { const R = G.nmPair; if (!R) return; for (const o of [R.a, R.b]) if (o.dead && !(R.a.dead && R.b.dead)) keep[o.type] = 0; }
function nmPairRestoreDead(mob) {
  mob.dead = true; mob.hp = 0;
  const R = G.nmPair; if (R && (mob === R.a || mob === R.b)) { R.broke = mob.type; const o = mob === R.a ? R.b : R.a; o.enraged = true; o.atk = Math.round(o.atk * NM_PAIR_ATK); }
}
// 보스가 받는 피해: 묶인 매듭 −10%씩 · 셋 다 끊은 뒤 10초 +30%
function nmKnotMul(mob) {
  const K = G.nmKnots; if (!K || !nmBossy(mob)) return 1;
  const n = nmKnotsAlive(); if (n) return 1 - NM_KNOT_CUT * n;
  return K.vuln > 0 && K.vuln <= NM_KNOT_VULN ? NM_KNOT_VULN_MUL : 1;
}

// ---------- 실 자국 조사 ----------
function nmTraceOf(id) { nmBind(); return isNightmare() && QUESTS[id] && QUESTS[id].nmTrace; }
function nmTraceProg(id) { const T = nmTraceOf(id); return T ? (P.flags['nmtr_' + id] ? 1 : 0) : null; }
function nmTraceSpot(T) { if (T.kind === 'pier') return null; if (T.kind === 'cross') return AP(T.map, T.pt); const m = getMap(T.map), u = m.uniques.find(q => q.type === T.type); return u ? [u.x, u.y] : null; }
function nmTraceTick() {
  if (!isNightmare() || PS.dead) return;
  for (const id in NM_TRACE) {
    const T = NM_TRACE[id]; if (T.map !== G.map.id || !questActive(id) || P.flags['nmtr_' + id]) continue;
    const s = nmTraceSpot(T); if (!s || Math.hypot(PS.x - s[0], PS.y - s[1]) > (T.kind === 'cross' ? 3.5 : 3)) continue;
    P.flags['nmtr_' + id] = true; sfx('quest'); addPx('buff', s[0], s[1], { h: 20 }); if (T.kind === 'cross') sfx('chain_heavy');
    toast((T.kind === 'cross' ? '🐍 ' : '🧵 ') + T.line, 'good', T.kind ? 5200 : 4200); questCheck(); UI.questTracker(); saveGame();
  }
}
function nmGoalText(q) {
  if (!isNightmare()) return null; nmBind();
  if (q.nmTrace) return q.nmTrace.goal || '빈 자리의 실 자국 조사';
  if (q.nmPair) return `${MONSTERS[q.nmPair.boss].name} + ${MONSTERS[q.nmPair.named].name} 함께 처치`;
  return null;
}

// ---------- 그림 ----------
function nmCoopFloor() {
  if (!nmStory() && !nmInf()) return;
  ctx.save(); screenTransform();
  const K = G.nmKnots, n = nmKnotsAlive();
  nmDrawCuts();
  if (K && n && K.pier) { const c = nmRoomCenter(G.map), [ox, oy] = W2S(c[0], c[1]);   // 빈 배를 부두에 묶은 실
    for (const k of K.list) { if (k.dead) continue; const [kx, ky] = W2S(k.x, k.y); ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(kx, ky - 26); ctx.quadraticCurveTo((kx + ox) / 2, (ky + oy) / 2 - 30, ox, oy - 20); ctx.stroke(); } }
  else if (K && n) for (const k of K.list) {   // 매듭 → 보스 몸으로 금빛 실
    if (k.dead) continue; const [kx, ky] = W2S(k.x, k.y);
    for (const o of G.mobs) { if (!nmBossy(o) || o.hidden) continue; const [ox, oy] = W2S(o.x, o.y);
      ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(kx, ky - 26); ctx.quadraticCurveTo((kx + ox) / 2, Math.min(ky, oy) - 90, ox, oy - 30); ctx.stroke(); }
  }
  const R = G.nmPair;
  if (R && !R.broke && !R.a.dead && !R.b.dead && !R.a.hidden && !R.b.hidden) {   // 두 보스 사이 굵은 실 (경고 중이면 붉게 떨림)
    const [ax, ay] = W2S(R.a.x, R.a.y), [bx, by] = W2S(R.b.x, R.b.y), w = R.warn > 0;
    const jit = w ? Math.sin(G.time * 40) * 6 : 0;
    ctx.globalAlpha = w ? 0.95 : 0.7; ctx.strokeStyle = w ? '#ff6a4a' : '#ffe27a'; ctx.lineWidth = w ? 4.5 : 3.5;
    ctx.beginPath(); ctx.moveTo(ax, ay - 40); ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 80 + jit, bx, by - 40); ctx.stroke();
  }
  if (G.map.id === 'valkyrie' && G.hb && G.hb.boarPil && G.mobs.some(o => o.type === 'hildisvini' && !o.dead)) {   // 구름 결투장에 옮겨 둔 기둥
    ctx.globalAlpha = 1; for (const q of G.hb.boarPil.slice().sort((p, r) => p.x + p.y - r.x - r.y)) if (q.hp > 0) infDrawPost(q.x, q.y, 'wood');
  }
  if (isNightmare()) for (const id in NM_TRACE) {   // 실 자국: 그 자리에 끊긴 금빛 실 몇 가닥
    const T = NM_TRACE[id]; if (T.map !== G.map.id) continue; const s = nmTraceSpot(T); if (!s) continue;
    const [sx, sy] = W2S(s[0], s[1]), done = P.flags['nmtr_' + id];
    if (T.kind === 'cross') { if (!done && questActive(id)) { ctx.globalAlpha = 0.55 + 0.3 * Math.sin(G.time * 3); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, 60, 30, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; ctx.font = '800 14px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('⛓ 옥좌 문', sx, sy - 30, '#ffe27a', 3); } continue; }
    ctx.globalAlpha = done ? 0.35 : 0.6 + 0.3 * Math.sin(G.time * 3); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 8, sy + Math.sin(a) * 4); ctx.quadraticCurveTo(sx + Math.cos(a) * 30, sy + Math.sin(a) * 6 - 18, sx + Math.cos(a) * 52, sy + Math.sin(a) * 20); ctx.stroke(); }
    if (!done && questActive(id)) { ctx.globalAlpha = 1; ctx.font = '800 14px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('🧵 실 자국', sx, sy - 30, '#ffe27a', 3); }
  }
  ctx.restore(); screenTransform();
}
// 보스 체력 막대 아래 짝의 체력 (협공)
function nmPairHud(bt) {
  const el = document.getElementById('pairBar'); if (!el) return;
  const R = G.nmPair;
  if (!R || !bt || !nmPairOn() || (bt !== R.a && bt !== R.b)) { el.style.display = 'none'; return; }
  const o = bt === R.a ? R.b : R.a; el.style.display = 'block';
  const r = o.dead ? 0 : o.hp / o.maxHp;
  { const t = `🧵 ${o.d.name}${o.dead ? ' (쓰러짐)' : o.enraged ? ' (분노)' : ''}  ${Math.ceil(r * 100)}%`, e = el.querySelector('span'); if (e.dataset.t !== t) { e.dataset.t = t; e.textContent = t; } }
  const f = el.querySelector('i'); f.style.width = (r * 100) + '%'; f.style.background = R.warn > 0 ? '#ff6a4a' : '#d9a43a';
}

// ---------- v0.63 그림자 회랑의 요르문간드: 꼬리 독 장판 ----------
// 하드 기믹(hb_c.js)의 꼬리 독 장판은 해자(moat)에서만 돌기 때문에, 협공으로 회랑에 왔을 때는 여기서 똑같이 돌림
function nmJpHere() { return nmOnlyNm() && G.map.id === 'shadowhall' && !!NM_PAIRS.shadowhall; }
HB_GLOBAL.tick.push(dt => {
  const L = G.hb && G.hb.jp; if (!L || !L.length || !nmJpHere()) return;
  for (const p of L) { p.t -= dt; p.tick -= dt; if (p.tick > 0) continue; p.tick = 0.5;
    if (!PS.dead && Math.hypot(PS.x - p.x, PS.y - p.y) < HBC_POOL_R) { trueHurt(P.d.maxHp * HBC_POOL_DMG * 0.5, '#8be04a'); if (!ccImmune('status')) PS.status = { k: 'poison', t: 3, max: 3, v: 0.02, name: '중독' }; addText(PS.x, PS.y - 0.9, '꼬리의 독!', '#8be04a'); } }
  G.hb.jp = L.filter(p => p.t > 0);
});
HB_GLOBAL.floor.push(() => {
  const L = G.hb && G.hb.jp; if (!L || !L.length || !nmJpHere()) return;
  for (const p of L) { const k = Math.min(1, p.t / 1.2); const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, HBC_POOL_R); g.addColorStop(0, `rgba(120,220,60,${0.55 * k})`); g.addColorStop(1, `rgba(60,140,30,${0.15 * k})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, HBC_POOL_R, 0, 7); ctx.fill(); ctx.globalAlpha = k; hbcRing(p.x, p.y, HBC_POOL_R, '#8be04a', 0.1); ctx.globalAlpha = 1; }
});
