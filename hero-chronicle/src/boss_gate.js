// ===== v0.93 보스 버티기 — 체력이 정해진 구간(75 · 50 · 25 · 10%)에 닿으면 그 구간의 최소 시간이 지날 때까지 더 깎이지 않음 =====
// 느린 화력이면 구간 시간이 먼저 지나 아무 일도 없고, 장비가 앞선 화력만 구간에서 멈춘다 (기믹이 나올 틈).
// 시간으로만 열리므로 막히는 일은 없음. 오딘은 정산(반 · 풀)이 한 번 지나가면 열리고, 멈춘 동안 게이지가 빨리 참.
const BG = {
  boss: { at: [0.75, 0.5, 0.25, 0.1], t: 12 }, named: { at: [0.5, 0.25], t: 7 }, odin: { at: [0.5, 0.1], cap: 60, gauge: 5 },
  LV_OVER: 30,   // 이만큼 레벨이 앞서면 구간 없음 (지난 회차를 다시 돌 때)
  BIG: { garm: 1, hrym: 1, helshadow: 1, jormungandr: 1 },   // 이름은 네임드지만 막 보스 대접 (4천왕)
};
function bgCfg(m) {
  const d = m.d; if (!(d.boss || d.named) || m.j3 || m.summoned || m.type === 'runeFetter' || d.still || d.core || d.pile || d.clone || d.mistclone || d.phantom || d.pastme || d.noHit) return null;
  if (G.inf || !G.map || G.map.id === 'showroom') return null;
  if (m.type === 'odin1' || m.type === 'odin2') return BG.odin;
  if (P.lv >= d.lv + BG.LV_OVER) return null;
  return d.boss || BG.BIG[m.type] ? BG.boss : BG.named;
}
// 이번 피해에서 실제로 깎일 몫을 돌려줌
function bgCut(m, dmg) {
  if (odIsOdin(m) && odNew(odS())) return odCut(m, dmg);   // v0.98 오딘전: 구간 멈춤 대신 초당 5줄
  const C = bgCfg(m); if (!C || !(dmg > 0)) return dmg;
  const O = C === BG.odin ? odS() : null; if (C === BG.odin && (!O || O.set || O.fall)) return dmg;   // 정산 중에는 정산이 피해를 맡음
  let S = m.bg; if (!S || (S.i > 0 && m.hp >= m.maxHp)) S = m.bg = { i: 0, t0: G.time, held: null, last: -9 };
  while (S.i < C.at.length) {
    const lim = Math.max(1, Math.ceil(m.maxHp * C.at[S.i]) - 1); if (m.hp - dmg >= lim) return dmg;   // 문턱 바로 아래까지는 내려감 → 기존 기믹 문턱이 그대로 걸림
    const open = O ? O.bgN > S.i || (S.held != null && G.time - S.held > C.cap) : G.time - S.t0 >= C.t;
    if (open) { S.i++; S.t0 = G.time; S.held = null; continue; }
    if (S.held == null) { S.held = G.time; addFx({ k: 'ring', x: m.x, y: m.y, r: 2.2 * Math.max(1, m.size / 2), col: '#ffe9a8', max: 0.5 }); }
    S.last = G.time; const v = Math.max(0, m.hp - lim); if (O) O.dmgSum += dmg - v; return v;
  }
  return dmg;
}
function bgHeld(m) { return !!(m && m.bg && G.time - m.bg.last < 0.4); }
function bgOdGauge(m) { return m.bg && m.bg.held != null ? BG.odin.gauge : 1; }
function bgOdDone(k) { const O = odS(); if (O) O.bgN = Math.max(O.bgN || 0, k); }   // 1 = 반정산 지남 · 2 = 풀정산 지남
// 한 방에 쓰러질 때 상태를 바꾸는 보스(모디 · 마그니 · 오딘)는 그 판정보다 먼저 자름
function bgPre(m, dmg) { if (odIsOdin(m) && odNew(odS())) return dmg; return m.type === 'modi' || m.type === 'magni' || m.type === 'odin1' || m.type === 'odin2' ? bgCut(m, dmg) : dmg; }
