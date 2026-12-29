// ===== 영웅 연대기 — 하드 보스 기믹 등록부 (v0.54) =====
// 기획: docs/하드_보스기믹_기획안.md. build.py 에서 hard.js 다음에 합쳐지고, 보스별 기믹은 hb_*.js 파일들이 HB 에 등록함.
// 하드(P.mode === 'hard')에서만 돎. 노말에서는 아무것도 하지 않음.
//
// HB[몬스터 type] = {            (전부 선택)
//   init(m)                       하드에서 그 몬스터가 처음 움직일 때 1번
//   tick(m, dt) → true            매 프레임 (기본 AI 앞). true 를 돌려주면 이번 프레임 기본 AI · 패턴을 건너뜀
//   pattern(m, p, ang) → true     보스 패턴을 쓸 때. true 면 기본 패턴 대신 이것으로
//   dmgIn(m, dmg, opts) → dmg     플레이어가 준 피해를 바꿈 (감소 · 약점 · 무적이면 0)
//   hit(m, dmg, opts)             피해가 들어간 뒤
//   kill(m)                       쓰러질 때
//   floor(m)                      바닥 그림 (worldTransform 상태: 1 = 월드 1칸) — 살아 있는 동안 매 프레임
//   top(m)                        화면 위 글자 · 덮개 (screenTransform 상태)
//   draw(m) → true                몸 그리기를 대신함 (소품형 몬스터: 깃발 · 모루 · 뿌리 · 구슬 …)
// }
// HB_GLOBAL.tick / floor / top: 몬스터와 상관없이 맵에 남는 것 (fn 목록). HB_BLOCK: (x, y) → true 면 지나갈 수 없음 (금화 벽 · 울타리)
// G.hb: 맵마다 새로 시작하는 보관함 (맵을 옮기면 {} 로)
// 소품형 몬스터는 MONSTERS 에 { still: true, noXp: true … } 로 넣으면 움직이지도 공격하지도 않음
const HB = {}, HB_GLOBAL = { tick: [], floor: [], top: [] }, HB_BLOCK = [];
function hbOn() { return (hardRules() || (G.map && G.map.asgard)) && G.map; }   // v0.59: 아스가르드에서도 돎
function hbOf(m) { return hardRules() || m.d.as ? HB[m.type] : null; }   // v0.59: 아스가르드 몬스터(d.as)는 노말에서도
// 하드 공통 규칙 (기획안 0장): 분노 문턱 55% · 패턴 간격 −12%
function hbLoopMon(o) {
  if (!hardRules() || !(o.boss || o.named)) return;   // v0.60: 나이트메어 이상도
  if (o.cd) o.cd = o.cd.map(v => +(v * 0.88).toFixed(2));
  if (o.ai === 'pattern') o.enrageAt = Math.max(o.enrageAt || 0, 0.55);
}
function hbMobTick(m, dt) {
  const h = hbOf(m);
  if ((hardRules() || m.d.as) && !m.hbInit) { m.hbInit = true; if (!m.d.as) hbEscort(m); if (h && h.init) h.init(m); }
  if (m.d.still) return true;
  return !!(h && h.tick && h.tick(m, dt));
}
// 네임드는 엘리트 호위 2마리와 함께 (맵의 일반 몬스터 중 첫 종류)
function hbEscort(m) {
  if (!m.d.named || m.d.boss || m.hx || m.d.clone || m.d.mistclone || m.d.still || G.hb.esc) return;
  const s = (G.map.spawns || []).find(x => MONSTERS[x.type] && !MONSTERS[x.type].named); if (!s) return;
  G.hb.esc = true;
  for (let i = 0; i < 2; i++) { const [x, y] = randomFloor(G.map, m.x + (i ? 2 : -2), m.y + 1.5, 1.5); const e = spawnMob(s.type, x, y, null, true); e.escort = true; }
}
function hbPattern(m, p, ang) { const h = hbOf(m); return !!(h && h.pattern && h.pattern(m, p, ang)); }
function hbDmgIn(m, dmg, opts) { const h = hbOf(m); return h && h.dmgIn ? Math.max(0, Math.round(h.dmgIn(m, dmg, opts || {}))) : dmg; }
function hbHit(m, dmg, opts) { const h = hbOf(m); if (h && h.hit) h.hit(m, dmg, opts || {}); }
function hbKill(m) { const h = hbOf(m); if (h && h.kill) h.kill(m); }
function hbTick(dt) { if (!hbOn()) return; for (const f of HB_GLOBAL.tick) f(dt); }
function hbBlocked(x, y) { if (!HB_BLOCK.length || !hbOn()) return false; for (const f of HB_BLOCK) if (f(x, y)) return true; return false; }
function hbDrawMob(m) { const h = hbOf(m); return !!(h && h.draw && h.draw(m)); }
function hbDrawFloor() {
  if (typeof infBossFloor === 'function') infBossFloor();   // v0.55 무한: 섬에서 보스방 기둥 · 말뚝 · 종막 바닥 그림 (노말 · 하드)
  if (!hbOn()) return; worldTransform();
  for (const f of HB_GLOBAL.floor) f();
  for (const m of G.mobs) { if (m.dead) continue; const h = HB[m.type]; if (h && h.floor) h.floor(m); }
  screenTransform();
}
function hbDrawTop() {
  if (!hbOn()) return; ctx.save(); screenTransform();
  for (const f of HB_GLOBAL.top) f();
  for (const m of G.mobs) { if (m.dead) continue; const h = HB[m.type]; if (h && h.top) h.top(m); }
  ctx.restore();
}
// 도우미: 화면 위 안내 글자 한 줄 (y 는 120 아래 칸부터, 다른 안내와 겹치지 않게 150)
function hbBanner(txt, col, y) { ctx.font = '800 20px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(txt, CW / 2, bbY(y || 150), col || '#ffe27a', 4); }
// 도우미: 보스 대사 알림 (초상화 붙음)
function hbSay(m, txt) { toast(faceTag(m.d.face) + txt, 'boss', 2600); }
