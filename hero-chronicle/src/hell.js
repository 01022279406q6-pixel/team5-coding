// ========== v0.66 헬 (4번째 루프) H5-1 바탕 ==========
// 기획: docs/헬_기획안.md 1-5 ~ 1-9 · 9장 「H5-1 바탕」, 문구: docs/스크립트_헬.md 1-1 ~ 1-3.
// - 회차 등록 · 레벨 표: data.js RUN_LOOPS.hell (석판은 나이트메어 클리어 뒤 열림 — boss.js loopClear · game.js 저장 옮기기 v4)
// - 엘리트 변이 2개 · 악몽의 정수 60% · 네임드/보스 3~4개: nightmare.js (nmSpawn · nmKill)
// - 오딘의 실 매듭 · 협공 · 실 자국은 나이트메어만: nm_coop.js nmOnlyNm()
// - 여기: 잿빛 하늘 필터 · 「잿빛 아침」 첫 진입 · 석판 대사 · 회차 선택 창 줄 · 사망 기억(모래시계 자리) · 보스방 포탈 위 기억 표시
// 나머지(제한 시간 · 되감기 · 광폭화 · 이야기)는 H5-2 · H5-3.
function isHell() { return !!(P && P.mode === 'hell'); }
// 헬_기획안 1-5: 켜는 조건 (스토리 · 아스가르드 · 무한 모두 — 쇼룸 제외)
function hellOn() { return isHell() && !!G.map && !G.map.showroom; }

// ---------- 잿빛 하늘 (헬_기획안 1-8 drawAshTint) ----------
// 화면 채도 −35% · 위에서 아래로 옅은 잿빛(위 30% 불투명도 0.22 → 0) · 금빛 실 가루(초당 6개 · 1~2px · 좌우로 흔들리며 내려옴 · 4초에 걸쳐 사라짐)
// 무한 모드 · 아스가르드에서는 끔 (피의 달과 같은 규칙 — render.js 가 고름). 회차 전환 그림 cut_ashsky 는 아직 없음 → 필터만
const HL_ASH_SAT = 0.5, HL_ASH_TOP = 0.45, HL_ASH_A = 0.4, HL_DUST_RATE = 14, HL_DUST_LIFE = 5;   // v0.66 팀장: 첫 값이 너무 옅어 진하게
const HL_DUST = { list: [], acc: 0, last: null };
function drawAshTint() {
  ctx.save();
  ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = HL_ASH_SAT; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, CW, CH);   // 채도를 35% 쯤 뺌
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const g = ctx.createLinearGradient(0, 0, 0, CH * HL_ASH_TOP); g.addColorStop(0, `rgba(120,116,110,${HL_ASH_A})`); g.addColorStop(1, 'rgba(120,116,110,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH * HL_ASH_TOP);
  // 금빛 실 가루 — 화면 좌표 입자 (G.time 으로 시간 차이를 잼: 멈춤 · 창이 열려 있으면 G.time 도 멈춤)
  const D = HL_DUST, now = G.time, dt = D.last == null ? 0 : Math.max(0, Math.min(0.1, now - D.last)); D.last = now;
  D.acc += dt * HL_DUST_RATE;
  while (D.acc >= 1) { D.acc -= 1; D.list.push({ x: Math.random() * CW, y: -4 - Math.random() * 20, vy: 14 + Math.random() * 14, sw: 6 + Math.random() * 10, ph: Math.random() * 6.28, f: 0.6 + Math.random() * 0.8, r: 0.5 + Math.random() * 0.5, t: 0 }); }
  for (const p of D.list) { p.t += dt; p.y += p.vy * dt; }
  D.list = D.list.filter(p => p.t < HL_DUST_LIFE && p.y < CH + 10);
  if (D.list.length > 60) D.list.splice(0, D.list.length - 60);
  for (const p of D.list) {
    const x = p.x + Math.sin(p.ph + p.t * p.f * 2) * p.sw, a = Math.min(1, p.t * 3) * (1 - p.t / HL_DUST_LIFE);
    ctx.globalAlpha = 0.9 * a; ctx.shadowColor = '#ffcf5a'; ctx.shadowBlur = 6; ctx.fillStyle = '#ffe3a0'; ctx.beginPath(); ctx.arc(x, p.y, p.r * 3.2, 0, 7); ctx.fill(); ctx.shadowBlur = 0;   // 지름 3~5px · 빛 번짐
  }
  ctx.restore();
}

// ---------- 회차 전환 · 「잿빛 아침」 첫 진입 (스크립트_헬 1-2) ----------
// l_m0(헬 서막 첫 퀘스트)은 H5-3 — 지금은 이야기 상자만 한 번 (P.flags.hl_morning, 회차 공용 깃발)
const HL_MORNING = '베틀이 다시 한 바퀴 거꾸로 돌았다. 그런데 이번 소리는 달랐다. 무언가 걸린 듯 덜컥, 하고 한 번 멈췄다가 돌았다.<br>눈을 뜨니 새싹 마을의 그 아침이다. 같은 분수 소리. 그런데 햇살이 없다.<br>하늘은 재를 뿌린 듯 잿빛이다. 붉은 달은 어디에도 없다 — 재가 되어 하늘 전체에 흩어진 것이다. 그 재 사이로 금빛 가루가 눈처럼 천천히 내려온다. 닳아서 떨어져 나온 실의 가루다.<br>{이름}의 손에는 아무 색도 없는 밧줄이 그대로 감겨 있다. 되감기도 이 밧줄은 풀지 못했다.<br><br>⏳ <b>헬 회차</b> — 네 번째 루프. 실이 닳고 있다. 이번엔, 시간이 모자라다.';
function hlOnSwitch(first) {
  if (!isHell() || P.flags.hl_morning) return;
  P.flags.hl_morning = true; saveGame();
  setTimeout(() => { if (isHell()) nmbPages([['📖 잿빛 아침', null, HL_MORNING]]); }, first ? 5200 : 600);
}
{ const orig = switchLoop; switchLoop = function (mode) { orig(mode); if (P && P.mode === 'hell' && mode === 'hell') { HL_DUST.list.length = 0; hlOnSwitch(true); } }; }

// ---------- 연대기 석판 대사 (스크립트_헬 1-1) ----------
// 나이트메어 클리어 뒤(헬이 열렸을 때) — 나이트메어 회차에서 석판에 말을 걸면 (nm_boss.js NM_CLEAR_TALK 를 이 문구로)
const HL_STONE_OPEN = ['룬이 네 줄 빛난다. 네 번째 줄은 아무 색도 없다. 빛이 아니라 빛이 빠져나간 자리처럼 보인다. "네 번째 실— 「실을 끊는 자」."', '석판 가장자리에 감겨 있던 금빛 실이 이번엔 닳아서 보푸라기가 일어 있다. 손을 대자 실 가루가 손끝에 묻어난다.'];
// 헬을 고른 뒤 말을 걸 때
const HL_STONE = ['네 줄의 룬 아래에 글귀가 떠오른다. 노른의 작은 글씨다. "늦지 마. 실은 닳고, 시간은 모자라."', '석판 표면에 모래가 흐르는 소리가 난다. 들여다보면 석판 안쪽으로 아주 고운 금빛 모래가 거꾸로 올라가고 있다.', '<i>석판에 손을 대자 어린 목소리가 아주 가까이서 들린다.</i><br><br>"…찾으러 오는구나."'];
NM_CLEAR_TALK.stone = HL_STONE_OPEN;
{ const orig = nmbLines; nmbLines = function (npc) { if (isHell() && npc === 'stone') return HL_STONE.slice(); return orig(npc); }; }

// ---------- 사망 규칙 (헬_기획안 1-6) ----------
// 나이트메어 규칙(보스방에서 쓰러지면 귀환 · 10분 안에 다시 들어오면 보스 HP 유지 — nightmare.js nmDied · nmMapEnter)을 그대로 쓰고,
// 헬에서는 모래시계 남은 시간 · 되감기를 썼는지 · 페이즈를 함께 기억 → P.nmKeep[맵].hl
// 제한 시간은 H5-2(hell_boss.js hlRoomGrp — G.hlt)에서 읽음 (없으면 left = null).
// 아스가르드는 해당 없음 (nmDied 가 아스가르드를 이미 뺌 — 체크포인트 규칙 그대로)
const HL_KEEP_MIN_LEFT = 45;   // 다시 들어오면 남은 시간이 45초보다 적으면 45초로 · 초과 상태는 풀고 45초로 (H5-2 가 G.hlKeep 을 읽어 씀)
function hlKeepSnap(K) {
  if (!isHell() || !K || G.map.asgard) return;
  const H = hlRoomGrp(), ph = {};   // v0.67: 모래시계는 G.hlt.groups.room (hell_boss.js — G.hl 은 요르문간드 고리가 씀)
  for (const m of G.mobs) if (!m.dead && (m.d.boss || m.d.named) && !m.d.clone && K.hp[m.type] != null) ph[m.type] = m.phase || 0;
  K.hl = { left: H && H.limit != null ? Math.max(0, H.limit - (H.t || 0)) : null, over: !!(H && H.over), rewound: !!(H && H.rewound), phase: ph };
}
function hlKeepRestore(K) {
  G.hlKeep = null;
  if (!isHell() || !K || !K.hl || G.map.asgard) return;
  const h = K.hl, left = h.left == null ? null : h.over ? HL_KEEP_MIN_LEFT : Math.max(HL_KEEP_MIN_LEFT, h.left);
  G.hlKeep = { left, rewound: !!h.rewound, phase: Object.assign({}, h.phase) };   // 초과 상태 · 쌓인 공격력 · 계약 게이지 · 졸개 · 장판은 기억하지 않음
}
// 보스방 입구 포탈 위 「⌛ 남은 HP 63% · 0:52 · 7:42」 (보스 HP · 모래시계 · 기억 남은 실제 시간 — 모래시계는 H5-2 부터)
function hlFmt(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function hlKeepLabel(mapId) {
  if (!isHell() || !P.nmKeep) return null; const K = P.nmKeep[mapId]; if (!K || !K.hp) return null;
  const rest = NM_KEEP_MS - (Date.now() - K.at); if (rest <= 0) return null;
  const rs = Object.values(K.hp).filter(r => r > 0); if (!rs.length) return null;
  const left = K.hl && K.hl.left != null ? ' · ' + hlFmt(K.hl.over ? HL_KEEP_MIN_LEFT : Math.max(HL_KEEP_MIN_LEFT, K.hl.left)) : '';
  return `⌛ 남은 HP ${Math.ceil(Math.max(...rs) * 100)}%${left} · ${hlFmt(rest / 1000)}`;
}
{ const orig = drawPortal; drawPortal = function (p) {
  orig(p);
  const t = p.to && hlKeepLabel(p.to); if (!t) return;
  const A = W2S(p.ax, p.ay), B = W2S(p.bx, p.by), [mx, my] = W2S(p.x, p.y);
  ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(t, mx, Math.min(A[1], B[1], my) - 64 - 22, '#e0c48a', 3);
}; }
