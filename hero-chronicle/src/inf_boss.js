// ===== 영웅 연대기 — 무한 모드 소품형 보스 섬 보정 (v0.55) =====
// 무한 모드(infinite.js)가 보스를 기억의 섬에 부를 때, 보스방에서만 돌던 기믹이 섬에서도 돌게 하는 도우미 모음.
// build.py 에서 infinite.js 바로 다음에 합쳐짐. 부르는 곳: boss.js msTick → infBossTick · twinTick → infBossAdd
//   hard_boss.js hbDrawFloor → infBossFloor (노말 · 하드 둘 다) · hb_a/hb_b/hb_c 의 보스방 판정 → infRoomIs · infPt
// 노말 · 하드의 원래 보스방 싸움에서는 아무것도 바꾸지 않음 (섬이 아니면 원래 값 그대로).

// 섬에서 부른 보스만 (infinite.js 가 이 목록이 있으면 이것만 부름) — v0.55 1차 18종 전부 섬에서 돎
const INF_PROP_OK = ['kingSlime', 'batChief', 'grom', 'mothQueen', 'thornGuard', 'elfCaptain', 'forgeGolem', 'brokk', 'fafnir', 'bergrisi', 'illusionist',
  'hrungnir', 'hildisvini', 'witchfire', 'skoll', 'garm', 'hrym', 'helshadow'];

// 지금 맵이 그 보스방이거나, 그 보스방의 보스를 부른 섬이면 true
function infRoomIs(id) { return !!(G.map && (G.map.id === id || (G.map.inf && G.inf && G.inf.room === id))); }
// 보스방 지점: 섬이면 보스방 지점 + 이동량 (없는 지점은 null — 섬 자신의 pts 로 새지 않게), 아니면 그 맵의 지점
function infPt(k) {
  if (!G.map) return null;
  if (G.map.inf && !G.map.infRoom) return (G.inf && G.inf.room && infAP(G.map.id, k)) || null;   // v0.56 무한 보스방(지형형)은 자기 지점 그대로
  const A = MAP_ART[G.map.id]; return (A && A.pts[k]) || null;
}
// 섬에서 벽 속이면 가까운 빈 바닥으로 (원래 보스방이면 그대로)
function infFreePt(x, y) { return G.map && G.map.inf && !G.map.infRoom ? infFloorNear(x, y, 6) : [x, y]; }
function infFloorNear(x, y, R) {
  const m = G.map; if (!m.isBlocked(x, y)) return [x, y];
  for (let r = 0.5; r <= (R || 6); r += 0.5) { const n = Math.max(8, Math.round(r * 8));
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r; if (!m.isBlocked(qx, qy) && !m.isBlocked(qx + 0.4, qy) && !m.isBlocked(qx - 0.4, qy) && !m.isBlocked(qx, qy + 0.4) && !m.isBlocked(qx, qy - 0.4)) return [qx, qy]; } }
  return [x, y];
}
const INF_BERG_PIL = [[63.5, 44], [67.5, 49.6], [72.5, 40.6]];   // hb_b.js BERG_PIL 과 같은 자리 (그 파일보다 먼저 쓰지 않음)
// 보스방 기믹 지점들이 섬의 벽에 덜 박히도록 이동량을 조금(최대 4칸) 옮김. 보스가 나타나기(1.1초) 전에 한 번
function infFixOff(I) {
  const R = I.room, A = MAP_ART[R]; if (!A) return; const room = getMap(R), m = G.map;
  const skip = k => k === 'start' || k.startsWith('in_') || !!MAP_ART[k];   // 입구 · 포탈 지점은 빼고
  const pts = [];
  for (const k in A.pts) if (!skip(k)) pts.push([A.pts[k][0], A.pts[k][1], room.isBlocked(A.pts[k][0], A.pts[k][1])]);
  if (R === 'mtcave') for (const q of INF_BERG_PIL) pts.push([q[0], q[1], false]);
  const us = (A.uniques || []).filter(u => u.type === I.last || (MONSTERS[u.type] && MONSTERS[u.type].twin && MONSTERS[I.last] && MONSTERS[I.last].twin));
  const near = (x, y) => { for (const r of [0.8, 1.4]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (!m.isBlocked(x + Math.cos(a) * r, y + Math.sin(a) * r)) return true; } return false; };
  const score = (ox, oy) => {
    for (const u of us) if (m.isBlocked(u.x + ox, u.y + oy)) return 1e9;
    let s = Math.hypot(ox - I.off[0], oy - I.off[1]) * 0.4;
    for (const [x, y, ob] of pts) { const bx = x + ox, by = y + oy; if (!ob) { if (m.isBlocked(bx, by)) s += 10; } else if (!near(bx, by)) s += 4; }
    for (const u of us) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; if (m.isBlocked(u.x + ox + Math.cos(a) * 3, u.y + oy + Math.sin(a) * 3)) s += 0.5; }
    return s;
  };
  let best = [I.off[0], I.off[1]], bs = score(best[0], best[1]);
  if (bs < 0.5) return;
  for (let dy = -4; dy <= 4; dy += 0.5) for (let dx = -4; dx <= 4; dx += 0.5) { const ox = I.off[0] + dx, oy = I.off[1] + dy, s = score(ox, oy); if (s < bs) { bs = s; best = [ox, oy]; } }
  I.off = best;
}
// 매 프레임 (boss.js msTick 이 부름): 이동량 보정 · 보스가 쓰러지면 섬에 남은 소품 · 장판 · 전역 상태 치우기
const INF_BT = { was: null, map: null };
function infBossTick() {
  if (typeof infTick === 'function' && infTick()) { INF_BT.was = null; return; }   // v0.56 끌려가기 · 귀환 카운트다운 (맵이 바뀌면 이번 프레임은 끝)
  const I = G.inf; if (!I || !G.map || !G.map.inf) { INF_BT.was = null; return; }
  if (I.room && !I.boss && I.offFix !== I.room && !G.map.infRoom) { I.offFix = I.room; infFixOff(I); }
  if (!I.room) I.offFix = null;
  if (I.boss && I.boss.length) { INF_BT.was = I.boss; INF_BT.map = G.map; }
  else if (INF_BT.was) { const same = INF_BT.map === G.map; INF_BT.was = null; if (same) infBossClean(); }
}
function infBossClean() {
  for (const o of G.mobs) {
    if (o.dead) continue; const d = o.d;
    if (o.summoned || o.hbProp || d.still || d.core || d.pile || d.clone || d.mistclone || d.phantom || o.type === 'hb_kslime' || (o.revived && d.twin)) { o.dead = true; o.hp = 0; addPx('poof', o.x, o.y, { sc: 1.1 }); }
  }
  G.lava = null; G.fog = null; G.flameLines = null; G.fireTrail = []; G.hl = null; G.scale = null; G.twinT = null; G.tele = [];
  G.hb = {}; G.nmKnots = null; PS.noHeal = false;   // v0.63 무한 나이트메어: 실 매듭 상태도
  if (G.bossTarget && G.bossTarget.dead) G.bossTarget = null;   // v1.11 주석 속에 묻혀 있던 줄을 살림
}
// 쌍둥이 마녀가 섬에서 되살아나면 균열 보스 목록에 넣음 (둘 다 쓰러져야 단계가 오름)
function infBossAdd(m) { if (!infOn() || !G.inf.boss) return; m.infBoss = true; G.inf.boss.push(m); }

// ---------- 섬에서 보스방 그림 대신 그리기 (노말 · 하드) ----------
// 보스방 원화에만 있던 기둥 · 쇠말뚝을 그리고, 종막 테마가 아닌 섬에서도 종막 바닥 기믹(사슬 고리 · 손톱 더미 · 빛줄기)을 그림
function infBossFloor() {
  if (!G.map || !G.map.inf || G.map.infRoom || !G.inf || !G.inf.room) return;   // v0.56 지형형 보스방은 원래 그림 그대로
  if (G.map.theme !== 'hl') { const th = G.map.theme; G.map.theme = 'hl'; try { drawHlFloor(); } finally { G.map.theme = th; } }
  const alive = t => G.mobs.some(o => o.type === t && !o.dead && o.infBoss), posts = [];
  if (alive('hildisvini')) {
    if (hardRules() && G.hb.boarPil) { for (const q of G.hb.boarPil) if (q.hp > 0) posts.push([q.x, q.y, 'wood']); }
    else for (let i = 0; i < 4; i++) { const q = infPt('pillar' + i); if (q) posts.push([q[0], q[1], 'wood']); }
  }
  if (alive('garm')) { const s = infPt('stake'); if (s) posts.push([s[0], s[1], 'iron']); }
  if (!posts.length) return;
  screenTransform();
  for (const [x, y, k] of posts.sort((a, b) => a[0] + a[1] - b[0] - b[1])) infDrawPost(x, y, k);
}
function infDrawPost(x, y, k) {
  const [sx, sy] = W2S(x, y), wood = k === 'wood', w = wood ? 24 : 9, h = wood ? 70 : 58;
  shadow(sx, sy, w * 1.4);
  const g = ctx.createLinearGradient(sx - w, 0, sx + w, 0);
  if (wood) { g.addColorStop(0, '#4a3018'); g.addColorStop(0.45, '#8a6234'); g.addColorStop(1, '#3a2410'); } else { g.addColorStop(0, '#2a2030'); g.addColorStop(0.45, '#6a5a78'); g.addColorStop(1, '#1e1824'); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx - w, sy); ctx.lineTo(sx - w * 0.85, sy - h); ctx.lineTo(sx + w * 0.85, sy - h); ctx.lineTo(sx + w, sy); ctx.ellipse(sx, sy, w, w * 0.45, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
  ctx.fillStyle = wood ? '#b08a52' : '#8a7a96'; ctx.beginPath(); ctx.ellipse(sx, sy - h, w * 0.85, w * 0.38, 0, 0, 7); ctx.fill();
  if (wood) { ctx.strokeStyle = '#5a3c1c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(sx, sy - h, w * 0.5, w * 0.22, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx - 6, sy - 10); ctx.lineTo(sx - 3, sy - 40); ctx.moveTo(sx + 8, sy - 6); ctx.lineTo(sx + 6, sy - 30); ctx.stroke(); }
  else { ctx.fillStyle = '#b26bff'; ctx.fillRect(sx - w - 2, sy - h * 0.55, w * 2 + 4, 4); ctx.fillRect(sx - w - 2, sy - h * 0.25, w * 2 + 4, 3); }
}
