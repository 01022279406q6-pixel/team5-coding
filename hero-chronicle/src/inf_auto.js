// ===== 영웅 연대기 — 무한 모드 자동전투 (v0.56 · 기획 ②-3) =====
// 기획: docs/무한모드_기획안.md 2-1 ~ 2-3 · 3-2(자동 열) · 3-3(풀린 실타래).
// 켜기: 런 중(G.inf)에만 · 「🤖 자동」 버튼 / Z. 이동 · 스킬 키나 클릭을 하면 3초 동안 수동.
// 매 프레임 infAutoTick(dt) (ui.js frame 이 부름): ① 경고 장판 피하기 ② 기믹 해설서(②-4 자리) ③ 표적 ④ 스킬 ⑤ 물약 · 줍기 ⑥ 섬 고르기 ⑦ 위험하면 후퇴.
// 움직임은 기존 클릭 이동(PS.target → 길찾기), 스킬은 castSkill · basicAttack · playerDash 를 그대로 부름 (새 전투 규칙 없음).
// 저장: P.auto = { sk[8], hp, mp, danger, pick, full, isl[3], rest, thr, thrT, potOn, potOrd, potElix, fate } — 켜짐 상태는 저장하지 않음(런이 저장되지 않으므로).
// v0.57 무한 2차: ②-4 기믹 해설서(AUTO_GIMMICK · iaHazard) · 🧪 자동 물약(런 중이면 자동전투를 꺼도 — hp · mp · potOn · potOrd · potElix 를 같이 씀) · 운명의 실 자동 고르기(fate)
// v0.63 N-4 무한 나이트메어: 「오딘의 실」 매듭 끊기(iaKnot) · 새 패턴 7 해설(iaHazard 의 nm 줄 · iaGreed · 요르문간드 · 레바테인) — 아래 「나이트메어 해설서」
const INF_AUTO_DEF = { sk: Array(16).fill(true), hp: 45, mp: 25, danger: 'retreat', pick: 2, full: 'dis', isl: ['boss', 'gold', 'spring'], rest: 'stop', thr: 180, thrT: 0, potOn: true, potOrd: 'small', potElix: true, fate: 'rand' };
const INF_AUTO_THR_MAX = 180;          // 실타래 최대 (분)
const INF_AUTO_THR_REGEN = 120000;     // 실제 시간 2분(ms)마다 +1
const INF_AUTO_MANUAL = 3;             // 손을 댄 뒤 수동 시간(초)
const INF_AUTO_REACT = 0.35;           // 경고 장판을 늦게 알아채는 시간(초)
const INF_AUTO_PULL_WAIT = 3;          // 끌려가는 균열 앞에서 기다리는 시간(초)
const INF_AUTO_ISL = { boss: '👁 보스 확률 높음', gold: '💰 골드 2배', spring: '💧 회복의 샘', plain: '🌫 조용한 섬', random: '🎲 무작위' };
// 3-2 자동 보상 (수동 = 1). 실타래가 0이면 한 번 더 ×0.5
const INF_AUTO_REW = { equip: 0.6, xpgold: 0.7, mat: 0.9, frag: 0.5, boxEquip: 2, boxWeapon: 0, firstBonus: false, band: 0.6 };
// 자동 등급 표 (단위 %: 일반 · 고급 · 희귀 · 영웅 · 전설) — infinite.js INF_RAR 와 같은 구간
const INF_AUTO_RAR = [[1, [60, 28, 10, 2, 0]], [10, [52, 30, 13, 4.6, 0.4]], [25, [45, 30, 17, 7.2, 0.8]], [50, [38, 30, 20, 10.5, 1.5]]];

const IA = { on: false, manualT: 0, goal: null, goalT: 0, teleSeen: new Map(), dodging: false, pullT: 0, restT: 0, restDone: null, avail: null, why: '', lastPortalPick: 0, stat: { dodge: 0, dash: 0, hit: 0, pot: 0 } };

function infAutoCfg() {
  if (!P) return Object.assign({}, INF_AUTO_DEF);
  const A = P.auto = Object.assign({}, INF_AUTO_DEF, P.auto || {});
  A.sk = (Array.isArray(A.sk) && A.sk.length === 16 ? A.sk : Array.isArray(A.sk) && A.sk.length === 8 ? A.sk.concat(INF_AUTO_DEF.sk.slice(8)) : INF_AUTO_DEF.sk).slice();   // 기본값 배열을 같이 쓰지 않게 늘 복사
  A.isl = (Array.isArray(A.isl) && A.isl.length === 3 ? A.isl : INF_AUTO_DEF.isl).slice();
  if (!A.thrT) A.thrT = Date.now();
  return A;
}
function infAutoAvail() { return !!(P && G.inf && G.map && !PS.dead); }   // 런 중(섬 · 쉼터 · 보스방 · 틈의 갈림길)
function infAutoOn() { return !!(IA.on && infAutoAvail()); }                // 3-2 자동 보상이 붙는지 (보스를 잡는 순간에 물어볼 것)
function infAutoThr() { infAutoThrSync(); return infAutoCfg().thr; }
function infAutoMul(kind) {   // 'equip' · 'xpgold' · 'mat' · 'frag' → 배수 (수동이면 1)
  if (!infAutoOn()) return 1; const v = INF_AUTO_REW[kind]; if (typeof v !== 'number') return 1;
  return v * (infAutoThr() <= 0 ? 0.5 : 1);
}
function infAutoRar() {   // 자동 등급 표 행 (수동이면 null)
  if (!infAutoOn() || !G.inf) return null; const st = G.inf.stage + 1; let row = INF_AUTO_RAR[0][1];
  for (const [s, r] of INF_AUTO_RAR) if (st >= s) row = r; return row;
}
function infAutoBox() { return infAutoOn() ? { equip: INF_AUTO_REW.boxEquip, weapon: INF_AUTO_REW.boxWeapon, first: INF_AUTO_REW.firstBonus } : null; }   // 보스 상자 · 첫 보스 보너스
function infAutoBand() { return INF_AUTO_REW.band * (infAutoThr() <= 0 ? 0.5 : 1); }
function infAutoBossKill(manual) {   // 균열 보스를 잡았을 때 (팀장 연결): 수동이면 실타래 +5
  if (!P || !manual) return; const A = infAutoCfg(); infAutoThrSync(); A.thr = Math.min(INF_AUTO_THR_MAX, A.thr + 5);
}
// 실타래: 실제 시간 2분마다 +1 (게임을 꺼 둔 동안도) — 자동이 켜져 있는 동안은 차오르지 않음(180분 = 자동 3시간)
function infAutoThrSync() {
  if (!P) return; const A = P.auto || infAutoCfg(), now = Date.now();
  if (!A.thrT) A.thrT = now;
  const el = now - A.thrT; if (el < 0) { A.thrT = now; return; } if (el < 1000) return;   // 시계를 되감았으면 기준만 다시
  if (!IA.on) A.thr = Math.min(INF_AUTO_THR_MAX, A.thr + el / INF_AUTO_THR_REGEN);
  A.thrT = now;
}

// ---------- 켜고 끄기 ----------
function infAutoToggle(force) {
  if (!P) return;
  const want = force != null ? !!force : !IA.on;
  if (want && !infAutoAvail()) { toast('🤖 자동전투는 무한 모드(긴눙가가프) 안에서만 쓸 수 있습니다', 'warn', 2200); sfx('nope'); return; }
  infAutoThrSync(); IA.on = want; IA.manualT = 0; IA.goal = null; IA.restDone = want && G.map.rest ? G.map : null; IA.restT = 0; IA.force = null; IA.stuckRest = 0; IA.pullT = 0;
  // v1.11 쉼터에서 (다시) 켜면 멈추지 않고 다음 섬으로 (restDone)
  if (want) { infAutoCfg(); toast(`🤖 자동전투 켬 — 보상 ×${infAutoBand().toFixed(1)} · 이동 · 스킬 키를 누르면 3초 동안 수동`, 'good', 2600); }
  else { if (PS.target && PS.target.auto) PS.target = null; }
  sfx('click'); if (UI.hud) UI.hud();
}
function infAutoStop(msg, kind) { if (!IA.on) return; IA.on = false; IA.goal = null; if (PS.target && PS.target.auto) PS.target = null; if (msg) toast(msg, kind || 'warn', 3000); if (UI.hud) UI.hud(); }
function infAutoManual() { if (IA.on) { IA.manualT = INF_AUTO_MANUAL; if (PS.target && PS.target.auto) PS.target = null; IA.goal = null; } }   // ui.js 입력이 부름

// 창이 떠 있어도 (죽음 창 등) 부름: 런이 끝났거나 쓰러지면 끔
function infAutoGuard() { if (IA.on && P && !infAutoAvail()) infAutoStop(PS.dead ? '🤖 쓰러져 자동전투를 껐습니다' : '🤖 런이 끝나 자동전투를 껐습니다', 'warn'); }
// ---------- 매 프레임 ----------
function infAutoTick(dt) {
  if (!P) return;
  const av = infAutoAvail();
  if (av !== IA.avail) { IA.avail = av; if (UI.hud) UI.hud(); }
  if (av) infAutoPot(infAutoCfg());   // v0.57 🧪 자동 물약: 런 중이면 자동전투를 꺼도 (수동 · 3초 수동 중에도)
  if (!IA.on) { if (Math.random() < 0.01) infAutoThrSync(); return; }
  if (!av) { infAutoStop(G.inf ? null : '🤖 런이 끝나 자동전투를 껐습니다', 'good'); return; }
  const A = infAutoCfg();
  A.thr = Math.max(0, A.thr - dt / 60); A.thrT = Date.now();   // 자동 1분마다 -1
  for (const [t, s] of IA.teleSeen) if (!G.tele.includes(t)) IA.teleSeen.delete(t); else IA.teleSeen.set(t, s + dt);
  for (const t of G.tele) if (!IA.teleSeen.has(t)) IA.teleSeen.set(t, 0);
  if (IA.manualT > 0) { IA.manualT -= dt; const K = Input.keys; if (K.ArrowUp || K.ArrowDown || K.ArrowLeft || K.ArrowRight || Input.down || Input.rdown) IA.manualT = INF_AUTO_MANUAL; return; }
  if (UI.blocking && UI.blocking()) return;
  if (ccLocked()) return;
  for (const t of G.tele) if (t.dmg && t.t > 0 && t.t <= dt * 1.5 && iaInTele(t, PS.x, PS.y)) IA.stat.hit++;   // 시험용 통계: 맞은 장판
  // ⑤ 물약은 피하는 중에도 씀 (위 infAutoPot) · 운명의 실 고르기
  iaThread(A);
  // ① 경고 장판 · 장판이 아닌 기믹 위험(iaHazard)
  if (iaDodge()) return;
  if (iaEscape()) return;
  // ⑦ 위험할 때
  if (P.hp <= P.d.maxHp * 0.2 && !iaPotPick('hp', A) && A.danger === 'retreat' && !G.map.safe && !G.map.bossRoom) { iaRetreat(); return; }   // 보스방은 잠금이라 후퇴 못 함
  // ② 기믹 해설서 (②-4)
  const boss = G.mobs.find(m => !m.dead && m.infBoss);
  iaStuck();
  if (boss && iaGimOk(boss)) {
    const busy = iaBusy(boss);   // v0.63 나이트메어: 보스가 기믹 중이 아니면 매듭부터
    if (!busy && iaKnot(boss, A)) { IA.why = 'knot'; IA.gimT = G.time; return; }
    const g = infAutoGimmick(boss.type); if (g && g.fn && g.fn(boss, A)) { IA.why = 'gimmick:' + boss.type; return; }
    if (busy && iaKnot(boss, A, true)) { IA.why = 'knot'; IA.gimT = G.time; return; }   // 기믹 중이라도 해설서가 할 일이 없고 보스가 멀면
  }
  // ③ 표적 · ④ 스킬
  const pull = typeof infPullPortal === 'function' && infPullPortal();
  const exitOpen = !boss && (pull || (typeof infReturnPortal === 'function' && infReturnPortal()) || (!G.inf.boss && iaRiftList().length > 0));   // 나가는 포탈이 열렸으면 붙은 몹만 상대
  if (!boss && iaRest(A)) { IA.why = 'rest'; return; }   // v0.64.1 막혀서 쉬는 중
  const tgt = iaPickTarget(exitOpen ? 3 : 0);
  if (tgt) { IA.why = 'fight:' + tgt.type; iaFight(tgt, A); return; }
  // ⑤ 줍기 (끌려가는 균열은 어차피 다 주워 줌)
  if (!pull && iaPickup(A)) { IA.why = 'pickup'; return; }
  IA.why = 'portal';
  // ⑥ 지형형 보스 균열 · 귀환 포탈 · 섬 고르기 · 쉼터
  if (iaPortals(A, dt)) return;
  // 할 일이 없으면: 화면 밖 몹을 찾아 섬을 돌아다님
  IA.why = 'wander'; iaWander();
}

// ②-4 기믹 해설서 (v0.57): AUTO_GIMMICK[보스 type] = { fn(boss, A) → true 면 이번 프레임은 해설서가 움직임 · 공격을 정함 }
// 노말 기믹 + 하드 기믹(isHard). 보스 코드(boss.js · hb_*.js)의 상태 변수만 읽고, 움직임은 클릭 이동 · 공격은 iaFight 그대로.
// 「일부러 넣는 빈틈」: ★★★ 기믹(하드 기획안 표기)은 기믹 한 번마다 IA_SLIP 확률로 해설서를 놓침 (그때는 장판 피하기만).
const IA_SLIP = 0.12;
const IA_STAR3 = { hrungnir: 1, witchfire: 1, witchfrost: 1, brynhild: 1, laevateinn: 1, murkr: 1, nidhogg: 1, garm: 1, hrym: 1, helshadow: 1, jormungandr: 1 };
const AUTO_GIMMICK = {
  // ── 서막 ──
  kingSlime: { fn(m, A) {   // 하드 「분열」: 작은 왕 말랑이부터 (닿으면 합쳐짐 — 체력이 적은 쪽부터 끝냄)
    if (!hardRules()) return false; const s = iaAlive('hb_kslime').sort((a, b) => a.hp - b.hp)[0];
    return s ? iaHit(s, A) : false; } },
  batChief: { fn() { return false; } },   // 하드 「어둠의 날갯짓」: 초음파 고리(G.hb.dives)는 iaHazard 가 피함
  grom: { fn(m, A) {   // 하드: 몽둥이 길(iaHazard) · 몽둥이가 없는 맨주먹(받는 피해 +20%)이면 보스, 가까운 깃발은 부숨
    if (!hardRules() || m.hbFist > 0) return false;
    const f = (G.hb.flags || []).map(q => q.mob).filter(o => o && !o.dead).sort((a, b) => iaD(a) - iaD(b))[0];
    return f && iaD(f) < 4.5 ? iaHit(f, A) : false; } },
  // ── 1막 ──
  mothQueen: { fn(m, A) {   // 하드 「빛 삼키기」: 여왕이 날아가는 구슬을 먼저 건드림
    const o = hardRules() && m.hbEat; if (!o || o.dead) return false;
    if (iaD(o) > Math.hypot(o.x - m.x, o.y - m.y) + 6) return false;   // 너무 멀면 포기
    iaGo(o.x, o.y); if (iaD(o) < 2.5) iaFight(o, A, true); return true; } },
  thornGuard: { fn(m, A) {   // 하드 「가시 울타리」: 좁혀 오는 동안 뿌리 4개부터 (울타리 밖은 iaHazard)
    const F = hardRules() && G.hb.fence; if (!F || F.ph !== 'close') return false;
    const r = F.roots.filter(o => !o.dead).sort((a, b) => iaD(a) - iaD(b))[0]; return r ? iaHit(r, A) : false; } },
  elfCaptain: { fn(m, A) {   // 하드: 빛의 검진(iaHazard) · 기사의 맹세 = 등 뒤로 돌아가 때림
    const O = hardRules() && m.hbOath; if (!O || O.t <= 0) return false;
    const melee = iaBasicRange() < 3, r = mobRadius(m) + (melee ? 1.0 : 3.5);
    let best = null; for (const k of [0, 0.5, -0.5, 0.9, -0.9]) { const a = m.face + Math.PI + k, x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r; if (!G.map.isBlocked(x, y) && !iaHazard(x, y)) { best = [x, y]; break; } }
    if (!best) return false;
    const back = iaAngDiff(Math.atan2(PS.y - m.y, PS.x - m.x), m.face) > Math.PI * 0.6;
    if (Math.hypot(best[0] - PS.x, best[1] - PS.y) > 0.5) iaGo(best[0], best[1]); else iaStop();
    if (back) iaFight(m, A, true); return true; } },
  // ── 2막 ──
  forgeGolem: { fn(m, A) {   // 하드 「과열」: 과열(또는 50%↑)이면 냉각수 홈 건너편에 서서 골렘을 홈 위로 끌어들임
    if (!hardRules() || !(m.hbHot > 0 || m.hbHeat >= 50) || m.hbGrooveCd > 0 || m.stun > 0) return false;
    const g = (G.hb.grooves || []).slice().sort((a, b) => Math.hypot(a[0] - m.x, a[1] - m.y) - Math.hypot(b[0] - m.x, b[1] - m.y))[0]; if (!g) return false;
    return iaBehind(g, m, 1.6, A); } },
  brokk: { fn(m, A) {   // 하드 「아홉 번의 망치질」: 망치질하는 동안 모루를 때림
    const an = G.hb.anvil; if (!hardRules() || !m.hbHam || !an || an.dead) return false; return iaHit(an, A); } },
  fafnir: { fn(m, A) { return iaFafnir(m, A) || iaGreed(m, A); } },   // v0.63 나이트메어 「황금 탐욕」: iaGreed
  // ── 3막 ──
  bergrisi: { fn(m, A) {   // 하드 「바위 사태」: 얼음 바위 기둥 뒤에 서서 구르기를 기둥으로
    if (!hardRules() || m.stun > 0 || !G.hb.bpil) return false; return iaPillar(G.hb.bpil, m, A, 1.7); } },
  illusionist: { fn(m, A) {   // 하드 「바뀌는 진짜」: 금빛 실이 이은 쪽(진짜)을 계속 쫓음 / 노말: 분신은 한 대에 사라짐
    if (!hardRules() || !iaAlive('illusionClone').length) return false; return iaHit(m, A); } },
  hrungnir: { fn(m, A) {   // 포효 게이지는 보스를 계속 때려 깎음 · 하드: 돌 심장 파편부터
    if (!m.roar) return false;
    if (hardRules()) { if (iaSlip(m.roar)) return false; const s = (m.hbShards || []).filter(o => !o.dead).sort((a, b) => iaD(a) - iaD(b))[0]; if (s) return iaHit(s, A); }
    return m.roar.ph === 'gauge' ? iaHit(m, A) : false; } },
  // ── 4막 ──
  hildisvini: { fn(m, A) {   // 기둥과 보스 사이 일직선 위(기둥 뒤)에 서서 돌진을 기둥으로 · 하드: 남은 기둥만
    if (m.stun > 0) return false;
    const pil = hardRules() ? (G.hb.boarPil || []).filter(q => q.hp > 0).map(q => [q.x, q.y]) : [0, 1, 2, 3].map(i => AP(G.map.id, 'pillar' + i)).filter(Boolean);
    return iaPillar(pil, m, A, 2.0); } },
  witchfire: { fn(m, A) { return iaWitch(A); } },
  witchfrost: { fn(m, A) { return iaWitch(A); } },
  brynhild: { fn(m, A) { return iaBryn(m, A); } },
  // ── 5막 ──
  skoll: { fn(m, A) {   // 하드 「해를 쫓는 자」: 달 그림자 안에 서서 스콜을 끌어들임 (불길 자국은 iaHazard)
    const S = hardRules() && G.hb.sun; if (!S) return false; const mo = hbaSun(Math.PI);
    if (Math.hypot(PS.x - mo[0], PS.y - mo[1]) > 1.2) { if (G.map.isBlocked(mo[0], mo[1]) || iaHazard(mo[0], mo[1])) return false; iaGo(mo[0], mo[1]); } else iaStop();
    iaFight(m, A, true); return true; } },
  svartormr: { fn(m, A) { return iaSvart(m, A); } },
  laevateinn: { fn(m, A) { return iaLaev(m, A); } },
  // ── 6막 ──
  hvera: { fn(m, A) {   // 보스가 숨은 샘 먼저: 그 위에 2초 서 있기 (하드: 샘 소품을 3번 때려도 얼음)
    const S = m.spring; if (!S || S.t <= 0) return false;
    if (Math.hypot(PS.x - S.x, PS.y - S.y) > 0.8) iaGo(S.x, S.y); else iaStop();
    const H = G.hb.hv; if (H && H.prop && !H.prop.dead && iaD(H.prop) < 3) iaFight(H.prop, A, true);
    return true; } },
  murkr: { fn(m, A) { return iaMurkr(m, A); } },
  nidhogg: { fn(m, A) { return iaNid(m, A); } },
  // ── 종막 ──
  garm: { fn(m, A) { return iaGarm(m, A); } },
  hrym: { fn(m, A) {   // 가까운 보라 손톱 더미부터 (하드: 10초 안에 셋 — 가까운 순서로 이어서)
    const p = (m.piles || []).filter(o => !o.dead).sort((a, b) => iaD(a) - iaD(b))[0]; if (!p || iaSlip('hrym', 6)) return false; return iaHit(p, A); } },
  helshadow: { fn(m, A) { return iaShadow(m, A); } },
  jormungandr: { fn(m, A) {   // 머리가 솟는 보라 표시는 장판 피하기 · 바깥 독 고리는 iaHazard · 하드: 꼬리(피해 1/4)보다 머리
    if (m.hidden) { let c = AP(G.map.id, 'center'); const C = G.hb && G.hb.nmCoil; if (c && C) c = [c[0] - Math.cos(C.a) * 2.5, c[1] - Math.sin(C.a) * 2.5];   // v0.63 나이트메어 「세계를 두른 뱀」: 가운데에서 독 반대쪽으로 비켜
      if (c && G.hl && Math.hypot(PS.x - c[0], PS.y - c[1]) > G.hl.r - 2) { iaGo(c[0], c[1]); return true; } return false; }
    return iaHit(m, A); } },
};
function infAutoGimmick(type) { return AUTO_GIMMICK[type] || null; }

// ---------- 해설서 도우미 ----------
function iaD(o) { return Math.hypot(o.x - PS.x, o.y - PS.y); }
function iaAlive(type) { return G.mobs.filter(o => o.type === type && !o.dead && o.hp > 0); }
function iaAngDiff(a, b) { let d = a - b; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d); }
function iaHit(o, A) { iaFight(o, A); return true; }   // 그 적을 표적으로 (다가가서 때림)
// 빈틈: ★★★ 기믹이면 그 기믹 한 번(상태 객체 하나)마다 한 번 주사위 — 객체 대신 이름이면 per 초마다
function iaSlip(o, per) {
  const b = G.mobs.find(q => q.infBoss && !q.dead); if (!b || !IA_STAR3[b.type]) return false;
  if (typeof o === 'object' && o) { if (o._iaSlip == null) o._iaSlip = Math.random() < IA_SLIP; return o._iaSlip; }
  const k = Math.floor(G.time / (per || 6)); if (IA.slipK !== o + k) { IA.slipK = o + k; IA.slipV = Math.random() < IA_SLIP; } return IA.slipV;
}
// (x0, y0) 에서 가장 가까운 「ok 이면서 걸을 수 있고 장판 · 위험 밖」 지점
function iaBlk(x, y) { return G.map.isBlocked(x, y) || (typeof hbBlocked === 'function' && hbBlocked(x, y)); }   // 하드 금화 벽 · 기둥도 막힘
function iaSpot(x0, y0, ok, maxR) {
  if (ok(x0, y0) && !iaBlk(x0, y0) && !iaDanger(x0, y0, 0.3) && !iaHazard(x0, y0, 0.15)) return [x0, y0];
  for (let r = 0.5; r <= (maxR || 12); r += 0.5) { const n = Math.max(12, Math.round(r * 6));
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r;
      if (iaBlk(x, y) || !ok(x, y) || iaDanger(x, y, 0.3) || iaHazard(x, y, 0.15)) continue; return [x, y]; } }
  return null;
}
// 끌어들이기: 목표 지점 q 건너편(보스 → q 방향으로 d 칸 더)에 서서 보스가 q 를 밟게 함. 서 있는 동안 닿으면 때림
function iaBehind(q, m, d, A) {
  const dx = q[0] - m.x, dy = q[1] - m.y, l = Math.hypot(dx, dy) || 1; let x = q[0] + dx / l * d, y = q[1] + dy / l * d;
  if (G.map.isBlocked(x, y) || iaHazard(x, y)) { const s = iaSpot(x, y, () => true, 3); if (!s) return false; [x, y] = s; }
  if (Math.hypot(x - PS.x, y - PS.y) > 0.6) iaGo(x, y); else iaStop();
  iaFight(m, A, true); return true;
}
// 기둥 유도 (힐디스빈 · 베르그리시): 가장 가까운 기둥 뒤(보스 → 기둥 일직선 위)에 섬. 보스가 기둥보다 가까이 붙으면 그냥 싸움
function iaPillar(pil, m, A, d) {
  if (!pil || !pil.length) return false;
  const q = pil.slice().sort((a, b) => Math.hypot(a[0] - PS.x, a[1] - PS.y) - Math.hypot(b[0] - PS.x, b[1] - PS.y))[0];
  if (Math.hypot(q[0] - PS.x, q[1] - PS.y) > 14) return false;
  const bm = Math.hypot(m.x - PS.x, m.y - PS.y), bq = Math.hypot(m.x - q[0], m.y - q[1]);
  if (bm < 2.2 && bq > 3) return false;   // 이미 붙어 있으면 싸움 (돌진은 장판 피하기)
  return iaBehind(q, m, d, A);
}

// ---------- 장판이 아닌 위험 (경고 장판 G.tele 밖에 있는 기믹 판정) ----------
function iaHazard(x, y, pad) {
  pad = pad || 0; const H = G.hb || {};
  if (G.fireTrail && G.fireTrail.length) for (const f of G.fireTrail) if (f.t > 0.3 && Math.hypot(f.x - x, f.y - y) < FIRE_TRAIL_R + 0.25 + pad) return 'trail';
  const L = G.lava; if (L && (L.ph === 'flood' || L.t < 1.6) && Math.hypot(x - L.cx, y - L.cy) < LAVA_AREA && !L.safe.some(s => Math.hypot(x - s[0], y - s[1]) < LAVA_R - 0.45)) return 'lava';
  const F = G.flameLines; if (F && F.warn < 1.0) { const rx = x - F.cx, ry = y - F.cy, r = Math.hypot(rx, ry);
    if (r < FLAME_LEN + 0.6 && r > 0.5) for (const dt of [0, 0.35]) for (let a of flameAngs(F)) { a += (F.warn > 0 ? 0 : F.spd * dt); const al = rx * Math.cos(a) + ry * Math.sin(a), pe = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); if (al > -0.3 && pe < FLAME_W / 2 + 0.45 + pad) return 'flame'; } }
  if (H.breaths) for (const b of H.breaths) if (!b.done && hbbCone({ x: b.x, y: b.y, a: b.a, len: b.len + 0.6, arc: b.arc + 0.2 }, x, y) && !fafSheltered(b.x, b.y, x, y)) return 'breath';
  if (H.pools) for (const p of H.pools) if (p.t > 0.4 && hbbCone(p, x, y) && Math.hypot(x - p.x, y - p.y) > 1.2 && !fafSheltered(p.x, p.y, x, y)) return 'pool';
  if (H.svRingWarn) for (const w of H.svRingWarn) { const d = Math.hypot(x - w.x, y - w.y); if (d > w.r0 - 0.45 - pad && d < w.r1 + 0.45 + pad) return 'ring'; }
  if (H.svPools) for (const p of H.svPools) if (p.t > 0.4 && Math.hypot(x - p.x, y - p.y) < SV_POOL_R + 0.3 + pad) return 'lavapool';
  if (H.dives) for (const v of H.dives) if (!v.done && v.t < BAT_DIVE_WARN - INF_AUTO_REACT) { const rx = x - v.x, ry = y - v.y, al = rx * Math.cos(v.a) + ry * Math.sin(v.a), pp = Math.abs(-rx * Math.sin(v.a) + ry * Math.cos(v.a)); if (al > -0.8 && al < BAT_DIVE_LEN + 0.5 && pp < BAT_DIVE_W / 2 + 0.5 + pad) return 'dive'; }
  if (H.swords && !(H.swordsRev && iaSlipNm(H.swords))) for (const s of H.swords) if (!s.done && s.t < s.max - INF_AUTO_REACT && Math.hypot(x - s.x, y - s.y) <= ELF_SWORD_HIT + 0.45 + pad) return 'sword';   // v0.63 「맹세의 검무」(거꾸로)도 떨어지는 시간 그대로 읽음 — 빈틈이면 거꾸로 판을 못 읽음
  if (H.jp && G.map && infRoomIs('moat')) for (const p of H.jp) if (p.t > 0.4 && Math.hypot(x - p.x, y - p.y) < HBC_POOL_R + 0.3 + pad) return 'tailpool';
  const Fe = H.fence; if (Fe && Fe.ph === 'close' && Math.hypot(x - Fe.cx, y - Fe.cy) > Fe.r - 1.0 - pad) return 'fence';
  if (H.od && H.od.tl) { const q = od2Hazard(x, y); if (q) return q; }   // v0.99 오딘 2페이즈: 발판 · 낙인 · 원
  const nm = iaHazardNm(x, y, pad, H); if (nm) return nm;   // v0.63 나이트메어 새 패턴
  for (const m of G.mobs) {
    if (m.dead) continue; const C = m.hbClub;
    if (C && (C.ph !== 'warn' || C.t < GROM_CLUB_WARN - INF_AUTO_REACT)) { const rx = x - C.x, ry = y - C.y, al = rx * Math.cos(C.a) + ry * Math.sin(C.a), pp = Math.abs(-rx * Math.sin(C.a) + ry * Math.cos(C.a)); if (al > -0.8 && al < GROM_CLUB_LEN + 1 && pp < 1.35 + pad) return 'club'; }
    const g = m.gim; if (g && (g.ph === 'fly' || g.ph === 'show' || g.ph === 'fire')) { const [sx, sy] = gimNorm(g, x, y); if (sx * sx + sy * sy > 0.82) return 'gimout'; }
    if (m.type === 'hrungnir' && m.roar && m.nmPulse != null && m.nmPulse < 0.6 - INF_AUTO_REACT && !iaSlipNm(m.roar))   // v0.63 「돌 심장의 맥박」: 파편이 부풀면(맥박 0.6초 전 · 늦게 알아챔) 파편 둘레 1.2칸 밖으로
      for (const q of m.hbShards || []) if (!q.dead && Math.hypot(x - q.x, y - q.y) < NMP_PULSE_R + mobRadius(q) + 0.35 + pad) return 'pulse';
  }
  return null;
}
// ---------- v0.63 나이트메어 해설서 (무한 나이트메어 — 기획 나이트메어_보스기획안 1-1 · 3장, 무한모드_기획안 2-4) ----------
// 새 패턴 7 은 모두 ★★★ 이상 → 기믹 한 번(상태 객체 하나)마다 IA_SLIP_NM 확률로 해설서를 놓침 (★★★★ 는 조금 더 자주)
//   그롬 「거인의 함성」      깃발에서 5칸 넘게 (고리 반지름 5 + 0.6) — 가까운 깃발은 하드 해설서대로 부숨
//   에이린 「맹세의 검무」    검이 떨어지는 시간을 그대로 읽어 거꾸로 판도 자리를 피함 (빈틈: 거꾸로 판을 못 읽음)
//   파프니르 「황금 탐욕」    금화 하나는 주움(굳어 벽이 되지 않게) · 3개째는 나 ― 둥지 바위 ― 파프니르 가 일직선일 때만, 아니면 안 주움 · 돌진 줄 밖으로
//   흐룽니르 「돌 심장의 맥박」 파편이 부풀면 파편 둘레 1.2칸 밖으로 반 걸음
//   브륀힐드 「발할라의 문」  매듭을 지키는 에인헤랴르를 먼저 (iaKnot) — 매듭이 없으면 보스
//   레바테인 「라그나로크의 불씨」 남은 불길(8초)을 장판처럼 피하고, 줄기 사이 자리를 고를 때도 뺌
//   요르문간드 「세계를 두른 뱀」 비늘 그림자가 보이면 독이 덮일 반쪽 반대편으로 (숨었을 때 가운데도 반대쪽으로 비켜)
//   오딘의 실 (모든 균열 보스) 보스가 기믹 중이 아니면 매듭부터 끊음, 셋 다 끊긴 기절 · 약점 시간에는 보스만
const IA_NM_STAR = { grom: 3, elfCaptain: 3, fafnir: 3, hrungnir: 4, brynhild: 4, laevateinn: 4, jormungandr: 4 };
const IA_SLIP_NM = { 3: 0.12, 4: 0.16 };
function iaSlipNm(o) {
  if (!o || typeof o !== 'object') return false;
  if (o._iaSlip == null) { const b = G.mobs.find(q => q.infBoss && !q.dead), st = b && IA_NM_STAR[b.type]; o._iaSlip = !!st && Math.random() < IA_SLIP_NM[st]; }
  return o._iaSlip;
}
function iaEmber(x, y, pad) {   // 레바테인 남은 불길 (nm_pat.js 3-6 과 같은 판정 + 여유)
  const E = G.hb && G.hb.nmFire; if (!E || !E.length || (G.flameLines && iaSlipNm(G.flameLines))) return false; pad = pad || 0;
  const r0 = FLAME_LEN * NMP_EMBER_IN - 0.4 - pad, r1 = FLAME_LEN + 0.4 + pad, w = NMP_EMBER_W / 2 + 0.4 + pad;
  for (const f of E) { if (f.t < 0.3) continue; const rx = x - f.cx, ry = y - f.cy, r = Math.hypot(rx, ry); if (r < r0 || r > r1) continue;
    if (rx * Math.cos(f.a) + ry * Math.sin(f.a) > 0 && Math.abs(-rx * Math.sin(f.a) + ry * Math.cos(f.a)) < w) return true; }
  return false;
}
function iaHazardNm(x, y, pad, H) {
  if (typeof nmP !== 'function' || !nmP()) return null;
  const S = H.nmShout; if (S && S.t < NMP_SHOUT_WARN - INF_AUTO_REACT && !iaSlipNm(S)) for (const f of H.flags || []) if (f.mob && !f.mob.dead && Math.hypot(x - f.x, y - f.y) < NMP_SHOUT_R + 0.6 + pad) return 'shout';
  const C = H.nmCoil; if (C && (C.on || C.t < NMP_COIL_T + NMP_COIL_WARN - INF_AUTO_REACT) && C.t > 0.3 && !iaSlipNm(C)) { const rx = x - C.cx, ry = y - C.cy; if (Math.hypot(rx, ry) < NMP_COIL_R + 1 && rx * Math.cos(C.a) + ry * Math.sin(C.a) > -0.7 - pad) return 'coil'; }
  const Gd = H.nmGold;
  if (Gd && Gd.dash && Gd.dash.t < NMP_DASH_WARN - INF_AUTO_REACT && !iaSlipNm(Gd)) { const D = Gd.dash, rx = x - D.x, ry = y - D.y, al = rx * Math.cos(D.a) + ry * Math.sin(D.a), pp = Math.abs(-rx * Math.sin(D.a) + ry * Math.cos(D.a)); if (al > -0.8 && al < D.len + 1.2 && pp < 1.8 + pad) return 'fdash'; }
  if (Gd && !Gd.dash && Gd.got >= 1 && !iaSlipNm(Gd)) for (const p of Gd.piles) if (!p.got && p !== IA.coin && Math.hypot(x - p.x, y - p.y) < 1.3 + pad) return 'coin';
  if (iaEmber(x, y, pad)) return 'ember';
  return null;
}
// 보스가 기믹을 쓰는 중 (해설서가 먼저 움직여야 하는 때) — 이때는 매듭을 미룸
function iaBusy(b) {
  const H = G.hb || {};
  if (b.judg || b.gim || b.obl || (b.spring && b.spring.t > 0) || b.mistOn || (b.roar && b.roar.ph !== 'gauge') || b.hbOath || b.hbHam || (b.ember && b.ember.cores)) return true;
  if (G.lava || G.flameLines || G.scale) return true;
  if (H.nmShout || (H.nmGold && (H.nmGold.dash || H.nmGold.got >= 2)) || H.nmGate || (H.swords && H.swords.some(s => !s.done)) || (H.fence && H.fence.ph === 'close') || H.svDive || (H.breaths && H.breaths.some(q => !q.done))) return true;
  return false;
}
// 오딘의 실 (1-1): 매듭이 살아 있으면 보스가 멀거나 근처에 경고 장판이 없을 때 매듭부터 — 지키는 에인헤랴르가 있으면 그 전사부터
// late: 보스가 기믹 중이지만 해설서가 할 일이 없었을 때 — 보스가 멀 때만
function iaKnot(b, A, late) {
  const K = G.nmKnots; if (!K || !K.list || !K.list.length || !G.map.inf) return false;
  if (b.stun > 0 || K.vuln > 0) { IA.knot = null; return false; }   // 다 끊긴 기절 · 약점 시간: 보스만
  const bd = Math.hypot(b.x - PS.x, b.y - PS.y), far = bd > 6;
  if (late && !far) return false;
  const warn = G.tele.some(t => t.dmg && t.t > 0 && (IA.teleSeen.get(t) || 0) >= INF_AUTO_REACT && Math.hypot((t.x || 0) - PS.x, (t.y || 0) - PS.y) < 7);
  if (!far && warn) return false;
  const hl = G.hl, L = K.list.filter(k => !k.dead && k.hp > 0 && !(k._iaSkipT > G.time) && !iaHazard(k.x, k.y, 0.3) && !iaDanger(k.x, k.y, 0.5) && !(hl && hl.k === 'ring' && Math.hypot(k.x - hl.cx, k.y - hl.cy) > hl.r - 0.8));
  if (!L.length) { IA.knot = null; return false; }
  let k = IA.knot && L.includes(IA.knot) ? IA.knot : null;
  if (!k) k = L.slice().sort((p, q) => (iaD(p) - 0.4 * Math.hypot(p.x - b.x, p.y - b.y)) - (iaD(q) - 0.4 * Math.hypot(q.x - b.x, q.y - b.y)))[0];   // 가깝고 보스에게서 먼 매듭
  IA.knot = k;
  const g = typeof nmEinGuarding === 'function' && nmEinGuarding(k) ? G.mobs.filter(o => o.type === 'nm_einherjar' && !o.dead && o.hp > 0 && Math.hypot(o.x - k.x, o.y - k.y) < NMP_EIN_GUARD + 1).sort((p, q) => iaD(p) - iaD(q))[0] : null;
  const t = g || k; IA.tgt = t; iaFight(t, A); return true;
}
// 파프니르 「황금 탐욕」: 금화 하나는 줍고(벽 방지), 3개째는 바위가 파프니르와 금화 사이에 있을 때만
function iaGreed(m, A) {
  const H = G.hb || {}, Gd = H.nmGold; if (!Gd || Gd.dash || !nmP()) { IA.coin = null; return false; }
  const L = Gd.piles.filter(p => !p.got); if (!L.length) { IA.coin = null; return false; }
  const near = arr => arr.slice().sort((p, q) => Math.hypot(p.x - PS.x, p.y - PS.y) - Math.hypot(q.x - PS.x, q.y - PS.y))[0];
  const good = p => (H.nmRocks || []).some(r => { const dx = p.x - m.x, dy = p.y - m.y, l = Math.hypot(dx, dy) || 1, rx = r[0] - m.x, ry = r[1] - m.y, al = (rx * dx + ry * dy) / l, pp = Math.abs(-rx * dy + ry * dx) / l;
    return al > 1.2 && al < l - 1.0 && pp < NMP_ROCK_R + mobRadius(m) * 0.5 - 0.15; });
  let p = null;
  if (iaSlipNm(Gd)) p = Gd.got < NMP_GOLD_GET ? near(L) : null;   // 빈틈: 바위를 보지 않고 그냥 주움
  else if (Gd.got === 0) p = near(L.filter(q => !good(q))) || near(L);
  else if (Gd.got === 1) { const gp = L.find(good); if (gp) { const o = near(L.filter(q => q !== gp)); if (o && Math.hypot(o.x - PS.x, o.y - PS.y) < 5) p = o; } }
  else if (Gd.got === 2) p = near(L.filter(good));
  if (!p) { IA.coin = null; return false; }
  IA.coin = p; iaGo(p.x, p.y);
  if (Math.hypot(m.x - PS.x, m.y - PS.y) < iaBasicRange() + mobRadius(m)) iaFight(m, A, true);
  return true;
}
// 지금 서 있는 자리가 위험하면 가장 가까운 안전한 곳으로 (장판 피하기 다음 순서)
function iaEscape() {
  const h = iaHazard(PS.x, PS.y, 0); if (!h) { IA.hz = null; return false; }
  if (h === 'gimout') return false;   // 파프니르 원 밖은 해설서가 안쪽으로
  const s = iaSpot(PS.x, PS.y, () => true, 14); if (!s) return false;
  IA.hz = h; iaGo(s[0], s[1], !IA.goal || Math.hypot(IA.goal.x - s[0], IA.goal.y - s[1]) > 0.8);
  const d = Math.hypot(s[0] - PS.x, s[1] - PS.y);
  if (d > 2.5 && (h === 'lava' || h === 'breath' || h === 'dive' || h === 'coil' || h === 'fdash' || h === 'shout') && PS.dashCd <= 0 && PS.dashT <= 0) iaAimAt(s[0], s[1], () => playerDash());
  return true;
}

// ---------- 보스별 해설 (길어서 따로) ----------
// 파프니르: 노말 「독 브레스」 — 다음에 터질 줄무늬의 안전한 띠로 · 빗금은 앞머리가 지나가는 순간 대쉬 / 하드 「황금 비」 — 브레스 부채꼴 밖 · 금화 벽 뒤(iaHazard)
function iaFafnir(m, A) {
  const g = m.gim; if (!g) return false;
  const nrm = (x, y) => { const [sx, sy] = gimNorm(g, x, y); return Math.hypot(sx, sy); };
  const ok = (key, x, y) => { const tile = GIM_TILES[key]; if (!tile) return true; if (tile.k === 'hatch') return true; const [sx, sy] = gimNorm(g, x, y), t = sx * tile.n[0] + sy * tile.n[1]; return tile.safe.some(([a, b]) => t >= a + 0.06 && t <= b - 0.06); };
  if (g.ph === 'wing' || g.ph === 'fly') { const s = iaSpot(PS.x, PS.y, (x, y) => nrm(x, y) < 0.5, 18); if (s) iaGo(s[0], s[1]); return true; }
  if (g.ph !== 'show' && g.ph !== 'fire') return nrm(PS.x, PS.y) > 0.9 ? (iaGo(g.cx, g.cy), true) : false;
  const i = g.ph === 'show' ? 0 : g.i, key = g.tiles[i], nxt = g.tiles[i + 1], tile = GIM_TILES[key]; if (!tile) return true;
  const sp = 4.2 * (1 + P.d.mspd), canDash = PS.dashCd <= 0 && PS.dashT <= 0;
  // 지금 줄무늬에 안전 + (되도록) 다음 줄무늬에도 안전한 가장 가까운 자리 — 빗금이면 다음 줄무늬 자리에서 기다림 (빗금은 자리를 가리지 않음)
  const want = tile.k === 'hatch' ? (nxt ? [nxt] : []) : [key].concat(nxt && GIM_TILES[nxt].k !== 'hatch' ? [nxt] : []);
  let s = null;
  for (let k = want.length; k >= 1 && !s; k--) { const W = want.slice(0, k), s1 = iaSpot(PS.x, PS.y, (x, y) => nrm(x, y) < 0.82 && W.every(q => ok(q, x, y)), 18);
    if (s1 && (k === 1 || Math.hypot(s1[0] - PS.x, s1[1] - PS.y) / sp < (g.ph === 'show' ? 9 : g.t) - 0.15)) s = s1; }
  if (!s && tile.k === 'hatch') s = nrm(PS.x, PS.y) < 0.7 ? [PS.x, PS.y] : [g.cx, g.cy];
  if (s) { const d = Math.hypot(s[0] - PS.x, s[1] - PS.y);
    if (d > 0.3) { iaGo(s[0], s[1]); if (tile.k !== 'hatch' && g.ph === 'fire' && d / sp > g.t - 0.1 && canDash) iaAimAt(s[0], s[1], () => playerDash()); } else iaStop(); }
  if (tile.k === 'hatch' && g.ph === 'fire') {   // 빗금: 앞머리가 오기 직전에 대쉬 — 대쉬 끝 자리도 다음 줄무늬에 안전한 쪽으로
    const [sx, sy] = gimNorm(g, PS.x, PS.y), p = (sx - sy) * Math.SQRT1_2, tau = (p + 1.15) / 2.3 * GIM_SWEEP;
    const left = g.sweep && !g.sweep.done ? tau - g.sweep.t : g.t + tau;
    if (left < 0.17 && left > -0.05 && canDash) {
      let aim = [g.cx, g.cy], bs = -1;
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = PS.x + Math.cos(a) * DASH_DIST, y = PS.y + Math.sin(a) * DASH_DIST; if (iaBlk(x, y) || nrm(x, y) > 0.85) continue; const sc = (nxt && ok(nxt, x, y) ? 2 : 0) + (1 - nrm(x, y)); if (sc > bs) { bs = sc; aim = [x, y]; } }
      iaAimAt(aim[0], aim[1], () => playerDash());
    }
  }
  return true;
}
// 쌍둥이 마녀: HP 가 더 많은 쪽 · 하드: HP 가 비슷하면(20% 안) 내 스킬 속성이 약점인 쪽
function iaWitch(A) {
  const W = iaAlive('witchfire').concat(iaAlive('witchfrost')); if (!W.length) return false;
  if (W.length === 1) return iaHit(W[0], A);
  const [a, b] = W, fa = a.hp / a.maxHp, fb = b.hp / b.maxHp;
  let t = fa >= fb ? a : b;
  if (hardRules() && Math.abs(fa - fb) < 0.2 && !iaSlip('witch', 20)) { const el = iaMyElem(); const w = el && W.find(o => witchEl(o) === el); if (w) t = w; }
  return iaHit(t, A);
}
function iaMyElem() {   // 단축키 공격 스킬 중 가장 많은 속성 (불 · 서리만 — 번개 · 무속성은 약점이 없음)
  const n = { fire: 0, frost: 0 }; for (const id of new Set(hotAll())) { if (!id || !P.skills[id]) continue; const e = hbSkillElem(id); if (n[e] != null) n[e]++; }
  return n.fire > n.frost ? 'fire' : n.frost > n.fire ? 'frost' : null;
}
// 브륀힐드 「발키리의 심판」: 빛나지 않는 조각(안전 칸)으로 · 하드 「두 번째 심판」: 바뀐 조각을 다시 읽음 (미리 가지 않음)
function iaBryn(m, A) {
  const J = m.judg; if (!J || J.ph === 'rise' || J.ph === 'land' || iaSlip(J)) return false;
  if (J.ph === 'gap') { iaStop(); return true; }
  const segs = J.segs, safe = (x, y) => !segs.includes(judgSeg(J.cx, J.cy, x, y)) && Math.hypot(x - J.cx, y - J.cy) > 1.2;
  if (safe(PS.x, PS.y) && Math.hypot(PS.x - J.cx, PS.y - J.cy) < 9) { iaStop(); return true; }
  let best = null, bd = 1e9;
  for (let s = 0; s < 8; s++) { if (segs.includes(s)) continue; for (const r of [0.18, 0.3, 0.45]) { const [x, y] = judgWorld(J, s, r); if (G.map.isBlocked(x, y) || !safe(x, y)) continue; const d = Math.hypot(x - PS.x, y - PS.y); if (d < bd) { bd = d; best = [x, y]; } } }
  if (!best) return false; iaGo(best[0], best[1]);
  const sp = 4.2 * (1 + P.d.mspd); if (J.ph === 'warn' && bd / sp > J.t + 0.3 && PS.dashCd <= 0 && PS.dashT <= 0) iaAimAt(best[0], best[1], () => playerDash());
  return true;
}
// 스바르트오름: 노말 「용암」은 검은 섬(iaHazard 가 그쪽으로) / 하드 「굴 막기」: 보라색 굴 위에 서서 막음 (가까우면)
function iaSvart(m, A) {
  const L = G.lava; if (L) { const s = L.safe.slice().sort((a, b) => Math.hypot(a[0] - PS.x, a[1] - PS.y) - Math.hypot(b[0] - PS.x, b[1] - PS.y))[0];
    if (s && Math.hypot(s[0] - PS.x, s[1] - PS.y) > LAVA_R - 0.7) { iaGo(s[0], s[1]); if (L.ph === 'flood' && PS.dashCd <= 0 && PS.dashT <= 0) iaAimAt(s[0], s[1], () => playerDash()); return true; }
    if (s) { iaStop(); iaFight(m, A, true); return true; } }
  const D = hardRules() && G.hb.svDive; if (!D || D.t <= 0) return false;
  const d = Math.hypot(D.h[0] - PS.x, D.h[1] - PS.y), sp = 4.2 * (1 + P.d.mspd);
  if (d > SV_BLOCK_R - 0.6 && (d - SV_BLOCK_R) / sp > D.t + 0.4) return false;   // 못 닿으면 포기
  if (d > 0.6) iaGo(D.h[0], D.h[1]); else iaStop(); return true;
}
// 레바테인: 불씨 핵(네 화로)부터 · 불꽃 줄기 = 줄기 사이 틈 가운데를 따라 같은 방향으로 돎 (하드 역류: 매 프레임 지금 각도로 다시 계산)
function iaLaev(m, A) {
  const E = m.ember;
  if (E && E.cores) { const c = E.cores.filter(o => !o.dead).sort((a, b) => iaD(a) - iaD(b))[0]; if (c) return iaHit(c, A); }
  const F = G.flameLines; if (!F || iaSlip(F)) return false;
  const angs = flameAngs(F), n = angs.length, ahead = F.warn > 0 ? 0 : F.spd * 0.45, r0 = Math.min(3.2, Math.max(2.2, Math.hypot(PS.x - F.cx, PS.y - F.cy)));
  let best = null, bd = 1e9;
  for (let i = 0; i < n; i++) for (const r of [r0, 2.4, 3.4, 4.5]) { const a = angs[i] + Math.PI / n + ahead, x = F.cx + Math.cos(a) * r, y = F.cy + Math.sin(a) * r;
    if (G.map.isBlocked(x, y) || iaDanger(x, y, 0.2) || iaEmber(x, y, 0.2)) continue; const d = Math.hypot(x - PS.x, y - PS.y); if (d < bd) { bd = d; best = [x, y]; } }   // v0.63 나이트메어 불길도 피함
  if (!best) return false;
  iaGo(best[0], best[1], true); if (!m.hidden && Math.hypot(m.x - PS.x, m.y - PS.y) < iaBasicRange() + mobRadius(m) + 0.5) iaFight(m, A, true);
  return true;
}
// 무르크 「안개 분신」: 분신을 가까운 것부터 돌아가며 때려 진짜 찾기 (분신은 한 대에 사라짐) · 하드 「발자국」: 서리 발자국 끝에 있는 쪽
function iaMurkr(m, A) {
  if (!m.mistOn) return false;
  const C = [m].concat(G.mobs.filter(o => o.d.mistclone && !o.dead && o.hp > 0)); if (C.length < 2) return false;
  let t = null;
  if (hardRules() && G.hb.mk && !iaSlip('murkr' + m.mistWave, 999)) { const st = G.hb.mk.steps.filter(s => G.time - s.t < 2.5); t = C.find(c => st.some(s => Math.hypot(s.x - c.x, s.y - c.y) < 1.6)) || null; }
  if (!t) t = C.slice().sort((a, b) => iaD(a) - iaD(b))[0];
  return iaHit(t, A);
}
// 니드호그 「망각의 안개」: 꺼진 얼음 등불을 가까운 순서로 켬 · 하드 「가짜 등불」: 가까이서 보면 깜빡임이 다른 등불은 건너뜀
function iaNid(m, A) {
  const O = m.obl; if (!O || O.ph !== 'fog' || !O.lamps) return false;
  const slip = iaSlip(O); if (slip && !hardRules() && O.t > OBL_T - 5) return false;   // 빈틈: 노말은 늦게 알아챔 · 하드는 가짜를 못 알아봄
  const seen = q => { if (!q.fake) return false; if (q.p > 1.5) q._iaHi = true; if (q._iaHi && q.p < 0.5) q._iaTried = true; if (!slip && (Math.hypot(q.x - PS.x, q.y - PS.y) < 7 || q.p > 0)) q._iaKnown = true; return slip ? q._iaTried : q._iaKnown; };   // 가까이서 한 번 보면 기억 · 빈틈이면 한 번 터진 뒤에야 앎
  const L = O.lamps.filter(q => !q.lit && !seen(q))
    .sort((a, b) => (b.p - a.p) * 3 + Math.hypot(a.x - PS.x, a.y - PS.y) - Math.hypot(b.x - PS.x, b.y - PS.y))[0];
  if (!L) return false;
  const d = Math.hypot(L.x - PS.x, L.y - PS.y);
  if (d > 1.0) { iaGo(L.x, L.y); if (d > 7 && PS.dashCd <= 0 && PS.dashT <= 0) iaAimAt(L.x, L.y, () => playerDash()); } else iaStop();
  return true;
}
// 가름 「사슬」: 쇠말뚝 반대쪽 고리 밖에 서서 가름을 끌어냄 · 하드 「사슬 둘」: 어느 고리든 밖이면 걸림
function iaGarm(m, A) {
  if (m.stun > 0 || G.time < (m.chainCd || 0) - 0.5 || iaSlip('garm', 15)) return false;
  const ss = hardRules() ? hbcStakes() : [AP(G.map.id, 'stake')].filter(Boolean), R = hardRules() ? HBC_CHAIN_R : CHAIN_R; if (!ss || !ss.length) return false;
  let best = null, bd = 1e9;
  for (const s of ss) { const dx = m.x - s[0], dy = m.y - s[1], l = Math.hypot(dx, dy) || 1;
    for (const k of [0, 0.35, -0.35, 0.7, -0.7]) { const a = Math.atan2(dy, dx) + k, x = s[0] + Math.cos(a) * (R + 2.6), y = s[1] + Math.sin(a) * (R + 2.6);
      if (G.map.isBlocked(x, y) || iaHazard(x, y)) continue; const d = Math.hypot(x - PS.x, y - PS.y) + Math.hypot(x - m.x, y - m.y) * 0.5; if (d < bd) { bd = d; best = [x, y]; } } }
  if (!best) return false;
  if (Math.hypot(best[0] - PS.x, best[1] - PS.y) > 0.7) iaGo(best[0], best[1]); else iaStop();
  iaFight(m, A, true); return true;
}
// 헬의 그림자: 가장 가까운 금빛 빛줄기 안에 서서 싸움 (그림자가 빛 안이어야 제대로 들어감) · 하드: 빛줄기가 돌아도 따라감
function iaShadow(m, A) {
  if (iaSlip('helshadow', 12)) return false;
  // 그림자가 8초 넘게 빛 밖이면 (빛줄기가 벽 · 물가에 걸린 섬) 6초 동안 그냥 싸움
  const inL = (typeof hbcInLight === 'function' ? hbcInLight : inLight)(m.x, m.y);
  if (inL) IA.shOut = G.time; else if (IA.shOut == null || G.time - IA.shOut > 14) IA.shOut = G.time;
  if (!inL && G.time - IA.shOut > 8) return false;
  const L = [0, 1, 2, 3].map(i => hbcLightPos(i)).filter(q => q && !G.map.isBlocked(q[0], q[1])); if (!L.length) return false;
  const q = L.sort((a, b) => Math.hypot(a[0] - PS.x, a[1] - PS.y) + Math.hypot(a[0] - m.x, a[1] - m.y) * 0.5 - Math.hypot(b[0] - PS.x, b[1] - PS.y) - Math.hypot(b[0] - m.x, b[1] - m.y) * 0.5)[0];
  const melee = iaBasicRange() < 3;
  // 근접: 빛 가운데에 서서 그림자를 끌어들임 / 원거리: 빛 가장자리에서 그림자가 빛 안에 들어왔을 때 쏨
  let x = q[0], y = q[1];
  if (!melee) { const dx = q[0] - m.x, dy = q[1] - m.y, l = Math.hypot(dx, dy) || 1; x = q[0] + dx / l * 1.6; y = q[1] + dy / l * 1.6; }
  if (G.map.isBlocked(x, y)) [x, y] = q;
  if (Math.hypot(x - PS.x, y - PS.y) > 0.7) iaGo(x, y); else iaStop();
  if (inL || Math.hypot(m.x - PS.x, m.y - PS.y) < 2.2) iaFight(m, A, true);
  return true;
}

// 걸어가는데 2.5초 동안 제자리면 (벽 너머 적 · 막힌 길) 그 표적을 6초 건너뛰고 옆으로 비킴
function iaStuck() {
  const g = PS.target && PS.target.auto ? PS.target : null;
  if (!g || Math.hypot(g.x - PS.x, g.y - PS.y) < 0.8) { IA.stk = null; return; }
  if (!IA.stk || Math.hypot(PS.x - IA.stk.x, PS.y - IA.stk.y) > 0.4) { IA.stk = { x: PS.x, y: PS.y, t: G.time }; return; }
  if (G.time - IA.stk.t < 2.5) return;
  IA.stk = null; const was = IA.tgt; if (was) { const n = was._iaStuckN = (was._iaStuckN || 0) + 1; was._iaSkipT = G.time + 6 * Math.min(n, 5); } IA.gimOff = G.time + 4;   // v0.63: 같은 적에 거듭 막히면 더 오래 건너뜀 (동굴 섬 벽 틈의 몹)
  // v0.64.1: 막히면 실제로 걸어갈 길이 있는 가장 가까운 적으로 표적을 바꿈. 그런 적이 없으면 제자리에서 잠깐 쉬며 물약
  const near = iaReachNearest(was); IA.stat.retgt = (IA.stat.retgt || 0) + 1;
  if (near) { IA.force = { m: near, t: G.time + 8 }; IA.tgt = near; iaGo(near.x, near.y, true); return; }
  IA.force = null; IA.stuckRest = G.time + IA_REST_T; iaStop(); IA.stat.rest = (IA.stat.rest || 0) + 1;
}
const IA_REST_T = 3;
// 화면 안 · 건너뛰는 중이 아닌 적 가운데, 가까운 순으로 몇 마리만 실제 길을 찾아봄 (길찾기는 비싸서)
function iaReachNearest(not) {
  const L = G.mobs.filter(m => m !== not && !m.dead && m.hp > 0 && !m.d.noHit && !(m._iaSkipT > G.time) && iaOnScreen(m.x, m.y, -10))
    .map(m => [m, Math.hypot(m.x - PS.x, m.y - PS.y)]).sort((a, b) => a[1] - b[1]).slice(0, 5);
  for (const [m, d] of L) {
    if (d < 1.5 || clearLine(PS.x, PS.y, m.x, m.y, PLAYER_R)) return m;
    const p = findPath(PS.x, PS.y, m.x, m.y); if (p && p.length) return m;
    m._iaSkipT = G.time + 6;   // 길이 없는 적도 잠깐 건너뜀
  }
  return null;
}
// 쉬는 중: 제자리에서 HP · MP 를 채움 (자동 물약 설정과 따로, 넉넉히 비었을 때만). 적이 붙거나 장판이 오면 바로 끝
function iaRest(A) {
  if (!(IA.stuckRest > G.time)) return false;
  if (G.mobs.some(m => !m.dead && m.hp > 0 && !m.d.still && !m.d.noHit && Math.hypot(m.x - PS.x, m.y - PS.y) < 3.5)) { IA.stuckRest = 0; return false; }
  iaStop();
  if (PS.potCd <= 0 && !ccLocked()) {
    if (!PS.noHeal && P.hp < P.d.maxHp * 0.85) { const id = iaPotPick('hp', A); if (id) iaUsePot(id); }
    else if (P.mp < P.d.maxMp * 0.6) { const id = iaPotPick('mp', A, PS.noHeal); if (id) iaUsePot(id); }
  }
  return true;
}
// 해설서가 15초 넘게 보스 체력을 못 깎으면 (섬 지형에 걸린 기둥 등) 8초 동안 해설서를 쉬고 그냥 싸움 — 보스가 숨은 동안(안개 · 하늘)은 세지 않음
function iaGimOk(b) {
  if (b.hidden || b.judg || b.gim || b.obl || b.ember || b.spring) { IA.gimHp = null; return true; }
  if (IA.gimB !== b || IA.gimHp == null || b.hp < IA.gimHp - 1) { IA.gimB = b; IA.gimHp = b.hp; IA.gimT = G.time; }
  if (G.time - IA.gimT > 15) { IA.gimOff = G.time + 8; IA.gimT = G.time; IA.gimHp = b.hp; }
  return G.time >= (IA.gimOff || 0);
}
// ---------- 이동 도우미 (클릭 이동과 같은 길) ----------
function iaGo(x, y, force) {
  const g = IA.goal;
  if (!force && g && PS.target === g && Math.hypot(g.x - x, g.y - y) < 1.2 && G.time - IA.goalT < 1.5) return;
  IA.goal = { x, y, auto: true }; IA.goalT = G.time; PS.target = IA.goal; PS.stuckT = 0;
}
function iaStop() { if (PS.target && PS.target.auto) PS.target = null; IA.goal = null; }
function iaOnScreen(x, y, pad) { const [sx, sy] = W2S(x, y); pad = pad == null ? 0 : pad; return sx > -pad && sx < CW + pad && sy > -pad && sy < CH + pad; }
function iaAimAt(x, y, fn) {   // 커서를 잠깐 그 지점으로 옮겨 스킬을 씀 (aimAngle · 자동 조준이 커서를 읽음)
  const [sx, sy] = W2S(x, y), mx = Input.mx, my = Input.my; Input.mx = sx; Input.my = sy;
  try { fn(); } finally { Input.mx = mx; Input.my = my; }
}

// ---------- ① 경고 장판 ----------
function iaInTele(t, x, y, pad) {
  pad = pad || 0; if (t.od) return odCovers(t, x, y, 0.25 + pad);
  if (t.shape === 'circle') return Math.hypot(x - t.x, y - t.y) <= t.r + 0.25 + pad;
  if (t.shape === 'cone') { const rx = x - t.x, ry = y - t.y, d = Math.hypot(rx, ry); if (d > t.len + pad) return false; if (d < 0.6 + pad) return true; let da = Math.atan2(ry, rx) - t.a; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) <= t.arc / 2 + pad / Math.max(1, d); }
  if (t.shape === 'line') { const rx = x - t.x, ry = y - t.y, al = rx * Math.cos(t.a) + ry * Math.sin(t.a), pe = Math.abs(-rx * Math.sin(t.a) + ry * Math.cos(t.a)); return al > -0.5 - pad && al < t.len + pad && pe < t.w / 2 + 0.25 + pad; }
  return false;
}
function iaDanger(x, y, pad, seenOnly) { for (const t of G.tele) { if (!(t.dmg || (t.od && t.od.hit)) || t.t <= 0) continue; if (seenOnly && (IA.teleSeen.get(t) || 0) < INF_AUTO_REACT) continue; if (iaInTele(t, x, y, pad)) return t; } return null; }
function iaDodge() {
  const t = iaDanger(PS.x, PS.y, 0, true);
  if (!t) { if (IA.dodging) { IA.dodging = false; iaStop(); } return false; }
  // 가장 가까운 「모든 장판 밖」 지점
  let best = null, bd = 1e9;
  for (let r = 0.6; r <= 9 && !best; r += 0.6) for (let k = 0; k < 20; k++) {
    const a = k / 20 * Math.PI * 2, x = PS.x + Math.cos(a) * r, y = PS.y + Math.sin(a) * r;
    if (iaBlk(x, y) || iaDanger(x, y, 0.35, false) || iaHazard(x, y, 0.15) || !clearLine(PS.x, PS.y, x, y, PLAYER_R)) continue;
    if (r < bd) { bd = r; best = [x, y]; }
  }
  if (!best) return false;
  if (!IA.dodging) IA.stat.dodge++; IA.dodging = true;
  const sp = 4.2 * (1 + P.d.mspd);
  if (bd / sp > t.t - 0.05 && PS.dashCd <= 0 && PS.dashT <= 0) { IA.stat.dash++; iaAimAt(best[0], best[1], () => playerDash()); }
  iaGo(best[0], best[1], !IA.goal || Math.hypot(IA.goal.x - best[0], IA.goal.y - best[1]) > 0.8);
  return true;
}

// ---------- ③ 표적 ----------
function iaHittable(m) { return !(m.d.noHit || m.hp <= 0 || m.gim || m.judg || m.hidden || (m.ember && m.ember.ph !== 'down')); }
function iaPickTarget(maxD) {
  const F = IA.force; if (F && (F.t < G.time || F.m.dead || F.m.hp <= 0 || (maxD && Math.hypot(F.m.x - PS.x, F.m.y - PS.y) > maxD))) IA.force = null;
  if (IA.force) return IA.tgt = IA.force.m;   // v0.64.1 막힌 뒤 고른 「길이 있는 가장 가까운 적」을 잠깐 붙잡음
  let best = null, bs = -1e9;
  for (const m of G.mobs) {
    if (m.dead || m.hp <= 0 || m.d.noHit) continue;
    if (maxD && Math.hypot(m.x - PS.x, m.y - PS.y) > maxD) continue;
    if (m._iaSkipT > G.time && (Math.hypot(m.x - PS.x, m.y - PS.y) > 2.5 || !clearLine(PS.x, PS.y, m.x, m.y, 0.1))) continue;   // 길이 막혀 못 가던 적은 잠깐 건너뜀 (가까워도 벽 너머면)
    const keep = m === IA.tgt;   // 쫓던 표적은 화면 가장자리에서 조금 벗어나도 계속 (가장자리에서 오락가락하지 않게)
    if (!iaOnScreen(m.x, m.y, keep ? 120 : -10)) continue;   // 화면 밖은 모름
    const d = Math.hypot(m.x - PS.x, m.y - PS.y);
    let pr = m.infBoss ? 4000 : (m.summoned || m.escort) ? 3000 : m.elite ? 2000 : (m.d.boss || m.d.named) ? 1500 : 1000;
    if (m.d.still) pr -= 900;   // 움직이지 않는 소품은 나중에
    if (!iaHittable(m)) pr -= 1500;   // 지금 무적이면 다른 적부터
    const sc = pr - d * 10 + (keep ? 300 : 0); if (sc > bs) { bs = sc; best = m; }
  }
  return IA.tgt = best;
}

// ---------- ④ 스킬 ----------
const IA_AOE = { around: 1, rain: 1, chain: 1 };
function iaSkillRange(s) {
  const jr = j3Range(s); if (jr) return jr;   // v0.78 융합한 정령에 따라 닿는 거리가 바뀜
  switch (s.kind) {
    case 'cone': case 'around': case 'chain': return s.r || 2;
    case 'proj': case 'burst': return Math.min(11, (s.speed || 12) * 0.85);
    case 'dash': return s.dist || 4; case 'blink': return (s.dist || 4) + (s.r || 1);
    case 'rain': return (s.range || 6) + (s.r || 1) * 0.5; case 'line': return s.len || 5;
    case 'counter': return s.r || 2;
    default: return 0;
  }
}
function iaBasicRange() { const c = CLASSES[P.cls], jr = j3aBasicR(); if (jr) return jr; if (P.cls === 'lancer' && P.skills.lc_master) return SKILLS.lc_master.r; if (c.near || cvHas('wolf') || cvHas('golem')) return 2.2; return c.atk === 'melee' ? 1.7 : c.atk === 'bolt' ? 9.5 : 12; }
// v0.92 MP 아끼기: 최대치의 40% 아래면 MP 1당 피해가 큰 공격 스킬만 씀 — 모자랄수록 더 엄격하게 (버프 · 소환 · 회복은 그대로)
const IA_SAVE = 0.4, IA_SAVE_K = 0.85;
function iaEff(id, near) {   // MP 1당 기대 배율
  const s = SKILLS[id], lv = skLv(id), n = s.hits || s.ticks || s.count || s.shots || (s.kind === 'chain' ? 2 : 1), wide = IA_AOE[s.kind] || s.kind === 'cone' || s.kind === 'line' || s.boom || (s.pierce || 0) > 2;
  return skillMult(s, lv) * n * (wide ? Math.max(1, Math.min(4, near)) : 1) / Math.max(1, castMp(s, lv));
}
function iaAtk(s) { return !!s && s.mult > 0 && !['buff', 'aura', 'heal', 'summon', 'guard', 'counter', 'slot'].includes(s.kind); }
function iaSaveMin(hot, A, near) {   // 지금 아껴야 하면 쓸 수 있는 가장 낮은 효율
  if (P.mp >= P.d.maxMp * IA_SAVE) return 0; let b = 0;
  for (let i = 0; i < 16; i++) { const id = hot[i] && skHot(hot[i]); if (id && A.sk[i] && !SKILLS[hot[i]].slot && iaAtk(SKILLS[id]) && skLv(id)) b = Math.max(b, iaEff(id, near)); }
  return b * IA_SAVE_K * (1 - P.mp / (P.d.maxMp * IA_SAVE));
}
function iaFight(m, A, noMove) {   // noMove: 해설서가 자리를 정했을 때 — 움직이지 않고 닿으면 때리기만
  const d = Math.hypot(m.x - PS.x, m.y - PS.y), rad = mobRadius(m), canHit = iaHittable(m);
  const near = G.mobs.filter(o => !o.dead && o.hp > 0 && Math.hypot(o.x - m.x, o.y - m.y) < 3).length;
  const isBoss = !!(m.infBoss || m.d.boss || m.d.named);
  // 스킬 고르기
  let pick = null, pickId = null, pickSc = -1;
  if (canHit) {
    const hot = hotAll(), save = iaSaveMin(hot, A, near);   // v0.90 두 묶음 모두
    for (let i = 0; i < 16; i++) {
      const id = hot[i] && skHot(hot[i]); if (!id || !A.sk[i]) continue; const s = SKILLS[id], lv = skLv(id); if (!s || !lv) continue;
      if ((PS.cds[id] || 0) > 0 || !j3AutoOk(id, m, isBoss, d)) continue;
      const mp = Math.round(skillMp(s, lv) * (1 - Math.min(0.6, pv('su_p_bond') + pfx('mpCost'))));
      if (P.mp < mp || (save && iaAtk(s) && iaEff(id, near) < save)) continue;
      let sc = 0;
      if (s.kind === 'buff') { if (!isBoss || P.buffs[id]) continue; sc = 50; }
      else if (s.kind === 'aura') { if (P.buffs[id] || Object.keys(P.buffs).some(k => SKILLS[k] && SKILLS[k].kind === 'aura')) continue; sc = 60; }
      else if (s.kind === 'heal') { if (P.hp > P.d.maxHp * 0.6) continue; sc = 90; }
      else if (s.kind === 'summon') { if (id !== 'nc_raise' && !s.cost && G.allies.some(a => a.sk === id)) continue; sc = 40; }
      else if (s.kind === 'guard') continue;
      else if (s.kind === 'counter') { if (!(PS.counterT > 0)) continue; sc = 80; }
      else if (s.kind === 'blink' && s.noHit) continue;   // 이동기 (서먼 텔레포트)
      else {
        const R = iaSkillRange(s); if (!R || d > R + rad) continue;
        sc = 20 + s.mult * 10 + (s.hits || 1) * 2;
        if (IA_AOE[s.kind] || (s.kind === 'cone' && s.arc >= 120) || s.boom || (s.count || 1) > 2) sc += near >= 3 ? 40 : -10;   // 광역기는 3마리 이상일 때 먼저
      }
      if (sc > pickSc) { pickSc = sc; pick = hotSlot(i); pickId = id; }
    }
  }
  const brange = iaBasicRange();
  const want = pick != null ? Math.max(1.0, Math.min(iaSkillRange(SKILLS[pickId]) || brange, brange) - 0.3) : brange - 0.3;
  // 다가가기 (근접은 붙고, 원거리는 사거리 안에서 멈춤)
  if (noMove) { /* 자리는 해설서가 */ }
  else if (d > want + rad || !clearLine(PS.x, PS.y, m.x, m.y, 0.1)) { if (iaHazard(m.x, m.y) && !iaHazard(PS.x, PS.y)) iaStop(); else iaGo(m.x, m.y); }   // 위험한 곳에 선 적은 쫓아 들어가지 않음
  else if (!j3Strafe(m, d)) iaStop();
  if (j3AutoGuard(A)) return;   // v0.77
  if (!canHit) return;
  if (j3Auto(m, isBoss, d)) return;   // v0.77 3차 고유 장치
  if (pick != null) { const s = SKILLS[pickId], R = iaSkillRange(s); if (!R || d <= R + rad) { iaAimAt(m.x, m.y, () => castSkill(pick)); return; } }
  if (PS.atkT <= 0 && d <= brange + rad) iaAimAt(m.x, m.y, () => basicAttack());
}

// ---------- ⑤ 물약 · 줍기 ----------
// v0.57 🧪 자동 물약 (무한 모드 런 중에만 — 스토리에서는 G.inf 가 없어 돌지 않음). 기존 useItem 그대로 (물약 쿨 · 중독 · 경직 존중)
const IA_POTS = { hp: ['hp_s', 'hp_m', 'hp_l', 'hp_x'], mp: ['mp_s', 'mp_m', 'mp_x'] };
const IA_POT_ORD = { small: '작은 것부터 (아껴 쓰기)', big: '큰 것부터 (상급부터)' };
function iaPotAmt(id, k) {   // 그 물약이 지금 채우는 양 (game.js useItem 과 같은 식)
  const u = CONSUMABLES[id].use, mx = k === 'hp' ? P.d.maxHp : P.d.maxMp, mul = 1 + pfx('potion') + (typeof infThreadVal === 'function' ? infThreadVal('potion') : 0);
  if (u.hpP) return mx * (k === 'hp' ? u.hpP : u.mpP) * mul;
  return ((u[k] || 0) + (u[k + 'Pct'] || 0) * mx) * mul;
}
function iaPotPick(k, A, noElix) {
  const have = IA_POTS[k].filter(id => CONSUMABLES[id] && bagCount(id) > 0).sort((a, b) => iaPotAmt(a, k) - iaPotAmt(b, k));
  if (have.length) {
    if (A.potOrd === 'big') return have[have.length - 1];
    const miss = k === 'hp' ? P.d.maxHp - P.hp : P.d.maxMp - P.mp;
    return have.find(id => iaPotAmt(id, k) >= miss) || have[have.length - 1];
  }
  return A.potElix && !noElix && bagCount('elixir') > 0 ? 'elixir' : null;   // 엘릭서는 다른 물약이 없을 때만
}
function iaUsePot(id) { const i = P.bag.findIndex(e => e.kind === 'cons' && e.id === id), n = bagCount(id); if (i < 0) return false; useItem(i); return bagCount(id) < n; }
function infAutoPot(A) {
  if (!A.potOn || !P || !G.inf || PS.dead || PS.potCd > 0 || ccLocked()) return false;
  if (!PS.noHeal && P.hp < P.d.maxHp * A.hp / 100) { const id = iaPotPick('hp', A); if (id && iaUsePot(id)) { IA.stat.pot++; IA.potLast = id; return true; } }
  if (P.mp < P.d.maxMp * A.mp / 100) { const id = iaPotPick('mp', A, PS.noHeal); if (id && iaUsePot(id)) { IA.potLast = id; return true; } }   // 중독 중엔 엘릭서(HP 도 채움)를 MP 용으로 쓰지 않음
  return false;
}
function infAutoPotToggle() { if (!P) return; const A = infAutoCfg(); A.potOn = !A.potOn; toast(`🧪 자동 물약 ${A.potOn ? `켬 — HP ${A.hp}% · MP ${A.mp}% 아래에서` : '끔'}`, A.potOn ? 'good' : 'warn', 1800); sfx('click'); saveGame(); if (UI.hud) UI.hud(); }
// 운명의 실 (inf_meta.js): 자동전투 중 선택지가 뜨면 설정한 묶음 우선으로 고름 (inf_meta.js 는 1초 기다렸다가 대신 고름)
const IA_FATE = { atk: ['atk', 'def', 'heal', 'util'], def: ['def', 'heal', 'atk', 'util'], heal: ['heal', 'def', 'atk', 'util'] };
const IA_FATE_NAME = { atk: '⚔️ 공격', def: '🛡 방어', heal: '💚 회복', rand: '🎲 무작위' };
function iaThread(A) {
  if (typeof infThreadOffer !== 'function' || typeof infThreadPick !== 'function') return;
  const L = infThreadOffer(); if (!L || !L.length) { IA.fateT = 0; return; }
  if (!IA.fateT) { IA.fateT = G.time + 0.5; return; } if (G.time < IA.fateT) return;   // 잠깐 보여 줌
  IA.fateT = 0; let i = -1;
  if (IA_FATE[A.fate]) for (const c of IA_FATE[A.fate]) { i = L.findIndex(t => t.cat === c); if (i >= 0) break; }
  if (i < 0) i = Math.floor(Math.random() * L.length);
  infThreadPick(i);
}
function iaWantDrop(o, A) {
  if (o.got || o._iaSkip || o.t < 0.4) return false;
  if (o.kind === 'gold') return true;
  if (o.kind === 'item') return o.item.rarity >= A.pick;
  return o.kind === 'cons' || o.kind === 'loot';   // 재료 · 조각 · 물약은 늘 주움
}
function iaPickup(A) {
  let best = null, bd = 1e9;
  for (const o of G.drops) { if (!iaWantDrop(o, A)) continue; const d = Math.hypot(o.x - PS.x, o.y - PS.y); if (d > 14 || !iaOnScreen(o.x, o.y, 40)) continue; if (d < bd) { bd = d; best = o; } }
  if (!best) return false;
  if (bd < 1.0) {   // 다 와서도 못 주움 → 가방이 참
    if (best.kind === 'item' && bagFree('equip') <= 0) {
      if (A.full === 'stop') { infAutoStop('🤖 가방이 가득 차 자동전투를 멈췄습니다', 'warn'); return true; }
      if (best.item.rarity >= RAR_MYTHIC) { infAutoStop('🤖 가방이 가득 찼는데 신화 장비가 떨어져 자동전투를 멈췄습니다', 'warn'); return true; }   // v1.11 신화는 자동으로 분해하지 않음
      if (canDis(best.item) && autoDismantle(best.item)) { best.got = true; return true; }
    }
    best._iaN = (best._iaN || 0) + 1; if (best._iaN > 40) best._iaN = 0, best._iaSkip = true;
  }
  if (iaPickStuck(best, bd)) return false;
  iaGo(best.x, best.y); return true;
}
// v1.11 벽 너머라 걸어서 못 줍는 전리품은 건너뜀 (그 앞에 수십 초 서 있던 문제): 처음 노릴 때 길이 있는지 보고, 길이 있어도 4초 동안 가까워지지 않으면 포기
function iaPickStuck(o, d) {
  if (o._iaR == null) { const ok = infReach(G.map); o._iaR = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].some(([a, b]) => ok(o.x + a, o.y + b)); }
  if (!o._iaR) return o._iaSkip = true;
  const K = IA.pk; if (!K || K.o !== o || G.time - K.seen > 0.6 || d < K.d - 0.4) { IA.pk = { o, d, t: G.time, seen: G.time }; return false; }
  K.seen = G.time; if (G.time - K.t > 4) { IA.pk = null; return o._iaSkip = true; } return false;
}

// ---------- ⑥ 포탈 · 쉼터 ----------
function iaRiftList() {
  if (typeof infRiftPortals === 'function') { const L = infRiftPortals(); if (L && L.length) return L; }
  return (G.map.portals || []).filter(p => p.inf);
}
function iaEnter(p, others) {   // 포탈 앞까지 걸어가고, 닿으면 들어감 (infEnterPortal)
  const d = Math.hypot(p.x - PS.x, p.y - PS.y);
  if (others && others.length > 1 && d > 1.3) {   // 다른 포탈을 밟지 않게 바깥쪽에서 다가감
    let cx = 0, cy = 0; for (const q of others) { cx += q.x / others.length; cy += q.y / others.length; }
    let ox = p.x - cx, oy = p.y - cy; const l = Math.hypot(ox, oy) || 1; ox /= l; oy /= l;
    const ax = p.x + ox * 1.8, ay = p.y + oy * 1.8;
    if (!G.map.isBlocked(ax, ay) && Math.hypot(ax - PS.x, ay - PS.y) > 0.5 && !iaNearOther(p, others)) { iaGo(ax, ay); return; }
  }
  if (d < 0.9) { iaStop(); if (typeof infEnterPortal === 'function') infEnterPortal(p); else if (p.inf) infPortal(p); return; }
  iaGo(p.x, p.y);
}
function iaPortals(A, dt) {
  const I = G.inf; if (!I) return false;
  // 지형형 보스: 끌려가는 균열 (3초 기다린 뒤 걸어 들어감)
  const pull = typeof infPullPortal === 'function' ? infPullPortal() : null;
  if (pull) { IA.pullT += dt; if (IA.pullT >= INF_AUTO_PULL_WAIT) iaEnter(pull); else iaStop(); return true; }
  IA.pullT = 0;
  // 보스방 귀환 포탈 (줍기가 끝난 뒤 — 줍기는 이미 앞에서 함)
  const ret = typeof infReturnPortal === 'function' ? infReturnPortal() : null;
  if (ret) { iaEnter(ret); return true; }
  if (I.boss || I.pend) return false;
  // 쉼터
  if (G.map.rest) {
    if (IA.restDone !== G.map) { IA.restDone = G.map; IA.restT = 0; if (A.rest === 'stop') { infAutoStop(`🏕 쉼터(${I.stage}단계)에 닿아 자동전투를 멈췄습니다 — 다시 켜면 계속 갑니다`, 'good'); return true; } }
    const L = iaRiftList();
    if (!L.length) { IA.restT += dt; if (IA.restT > 1.5) { IA.restT = -99; infRifts([PS.x, PS.y - 2]); } return true; }   // 틈지기 「다음 섬으로」를 대신 누름
  }
  const L = iaRiftList(); if (!L.length) return false;
  const p = iaChoosePortal(L, A); if (p) { iaEnter(p, L); return true; }
  return false;
}
function iaNearOther(p, L) { return Math.hypot(p.x - PS.x, p.y - PS.y) < 2.3; }   // 고른 포탈 가까이 오면 바로 들어감
function iaChoosePortal(L, A) {
  if (L.length === 1) return L[0];
  if (IA.choice && L.includes(IA.choice)) return IA.choice;
  const mod = p => p.inf ? p.inf.mod : p.mod;
  let order = A.isl.slice(); if (P.hp < P.d.maxHp * 0.5) order = ['spring'].concat(order.filter(k => k !== 'spring'));
  let pick = null;
  for (const k of order) { if (k === 'random') { pick = L[Math.floor(Math.random() * L.length)]; break; } pick = L.find(p => mod(p) === k); if (pick) break; }
  return IA.choice = pick || L[0];
}
function iaRetreat() {
  iaStop(); IA.on = false;
  toast('🤖 위험! HP 가 낮고 물약이 없어 쉼터로 후퇴합니다 — 런을 끝내고 마을로', 'warn', 3500);
  if (typeof infRetreat === 'function') infRetreat(); else loadMap('town');   // loadMap → infLoadMap → infEnd('leave')
  if (UI.hud) UI.hud();
}
function iaWander() {
  // 균열 보스가 화면 밖에 있으면 그쪽으로 (보스방 · 소환된 보스는 안다고 봄)
  const b = G.mobs.find(m => !m.dead && m.infBoss && !m.hidden);
  if (b) { iaGo(b.x, b.y); return; }
  if (PS.target && PS.target.auto && Math.hypot(PS.target.x - PS.x, PS.target.y - PS.y) > 0.6 && G.time - IA.goalT < 12) return;
  const sp = G.map.spawns || []; let best = null, bd = -1;
  for (let k = 0; k < 6 && sp.length; k++) { const s = sp[Math.floor(Math.random() * sp.length)]; const d = Math.hypot(s.x - PS.x, s.y - PS.y); if (d > bd && d < 40) { bd = d; best = s; } }
  if (best) { iaGo(best.x, best.y, true); return; }   // 자동은 화면 밖 몹을 모르므로 스폰 지점을 돌아다님
  const [x, y] = randomFloor(G.map, PS.x, PS.y, 8); iaGo(x, y, true);
}
// ---------- 화면 (render.js 가 부름) ----------
function infAutoDraw() {
  if (!P || !G.inf || !G.map) return;
  const A = infAutoCfg(), thr = Math.floor(A.thr);
  ctx.save(); ctx.textAlign = 'left';
  // 실타래 게이지 — infDrawTop 상자 아래
  const x = 18, y = G.map.rest ? 120 : 142, w = 230;
  ctx.fillStyle = 'rgba(24,12,44,.72)'; ctx.fillRect(x - 6, y - 16, w + 12, 30); ctx.strokeStyle = 'rgba(200,160,255,.5)'; ctx.lineWidth = 1; ctx.strokeRect(x - 6, y - 16, w + 12, 30);
  const spool = artImg('media/icons/infspool.webp'); if (spool.naturalWidth) ctx.drawImage(spool, x - 4, y - 15, 18, 18);   // v0.57 #639
  ctx.font = '700 12px Pretendard, sans-serif'; strokeText(`${spool.naturalWidth ? '    ' : '🧶 '}실타래 ${thr}/${INF_AUTO_THR_MAX}${thr <= 0 ? ' · 풀림 (자동 보상 ×0.5)' : ''}`, x, y, thr <= 0 ? '#ff9a9a' : '#e8d4ff', 3);
  ctx.fillStyle = 'rgba(10,5,20,.8)'; ctx.fillRect(x, y + 5, w, 5); ctx.fillStyle = thr <= 0 ? '#ff6b6b' : '#e0b4ff'; ctx.fillRect(x, y + 5, w * A.thr / INF_AUTO_THR_MAX, 5);
  // 자동전투 띠
  if (IA.on) {
    const man = IA.manualT > 0, txt = man ? `✋ 수동 ${IA.manualT.toFixed(1)}초 — 손을 떼면 다시 자동` : `🤖 자동전투 중 — 보상 ×${infAutoBand().toFixed(1)}`;
    ctx.textAlign = 'center'; ctx.font = '800 15px Pretendard, sans-serif';
    const tw = ctx.measureText(txt).width + 36, bx = CW / 2 - tw / 2, by = bbY(96);   // 맵 이름 · 보스 체력 줄 아래
    ctx.fillStyle = man ? 'rgba(60,40,10,.78)' : 'rgba(30,14,60,.78)'; ctx.fillRect(bx, by - 18, tw, 28);
    ctx.strokeStyle = man ? 'rgba(255,210,120,.8)' : 'rgba(200,160,255,.8)'; ctx.strokeRect(bx, by - 18, tw, 28);
    strokeText(txt, CW / 2, by + 1, man ? '#ffe27a' : '#e8d4ff', 3);
  }
  ctx.restore();
}
function infAutoSlotHtml() {   // ui.js 스킬 바에 붙는 「🤖 자동」 칸
  const av = infAutoAvail(), on = IA.on && av;
  const st = `position:absolute;right:0;top:-58px;width:48px;height:48px;${av ? '' : 'filter:grayscale(1);opacity:.45;'}${on ? 'box-shadow:0 0 0 2px #c79bff,0 0 12px #a070ff;background:rgba(90,50,150,.75);' : ''}`;
  let pot = '';   // v0.57 🧪 자동 물약 표시 (런 중에만) — 누르면 켜고 끔
  if (av) { const A = infAutoCfg(); pot = `<div class="iapot" style="position:absolute;right:52px;top:-30px;padding:1px 7px;border-radius:9px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;${A.potOn ? 'background:rgba(40,110,70,.85);color:#c8ffd8;box-shadow:0 0 0 1px #7dff9a' : 'background:rgba(40,40,40,.75);color:#999;box-shadow:0 0 0 1px #666'}" title="자동 물약 ${A.potOn ? `켬 — HP ${A.hp}% · MP ${A.mp}% 아래에서 마심 (누르면 끔)` : '꺼짐 (누르면 켬)'}" onclick="infAutoPotToggle()">🧪 자동${A.potOn ? '' : ' 끔'}</div>`; }
  return pot + `<div class="slot iaslot" style="${st}" title="${av ? (on ? `자동전투 끄기 (${kbLabel('KeyZ')})` : `자동전투 켜기 (${kbLabel('KeyZ')}) — 보상 ×0.6`) : '자동전투 — 무한 모드 안에서만'}" onclick="infAutoToggle()"><span class="ic" style="font-size:22px"><img src="media/icons/infauto.webp" alt="🤖" style="width:42px;height:42px;object-fit:contain"></span><span class="k">${kbLabel('KeyZ')}</span><span class="lvl" style="font-size:10px">${on ? 'ON' : '자동'}</span></div>`;
}

// ---------- 설정 창 「🤖 자동전투」 탭 (ui.js setTab 이 부름) ----------
function infAutoSettingsHtml() {
  if (!P) return '<div class="snote big">게임을 시작한 뒤(캐릭터를 불러온 뒤)에 설정할 수 있습니다.</div>';
  const A = infAutoCfg(), hot = hotAll();
  const sel = (id, cur, opts) => `<select id="${id}" onchange="infAutoSetFromUi()">${opts.map(([v, n]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const isl = Object.keys(INF_AUTO_ISL).map(k => [k, INF_AUTO_ISL[k]]);
  let sk = ''; for (let i = 0; i < 16; i++) { if (i % 8 === 0) sk += `<div class="snote" style="margin:4px 0 0">단축키 묶음 ${i / 8 + 1}</div>`; const id = hot[i], s = id && SKILLS[id]; sk += `<label class="chk" style="display:inline-flex;min-width:46%;margin:2px 0"><input type="checkbox" id="iaSk${i}" ${A.sk[i] ? 'checked' : ''} onchange="infAutoSetFromUi()"> <b style="width:18px">${HOT_KEYS[i % 8]}</b> ${s ? `${s.icon || ''} ${s.name}${s.kind === 'buff' ? ' <small>(보스에게만)</small>' : s.kind === 'guard' ? ' <small>(자동 안 씀)</small>' : ''}` : '<span style="opacity:.5">(비어 있음)</span>'}</label>`; }
  const thr = Math.floor(infAutoThr());
  return `<div class="snote big">무한 모드(긴눙가가프) 안에서 <b>🤖 자동</b> 버튼이나 <b>${kbLabel('KeyZ')}</b> 키로 켭니다. 켜 두면 보상이 <b>×0.6</b> (실타래가 0이면 ×0.3). 이동 · 스킬 키나 클릭을 하면 3초 동안 수동으로 바뀝니다.</div>
<div class="snote">🧶 실타래 <b>${thr}/${INF_AUTO_THR_MAX}</b> — 자동전투 1분마다 1칸 줄고, 실제 시간 2분마다 1칸 (게임을 꺼 둔 동안도) · 수동으로 균열 보스를 잡으면 5칸 찹니다.</div>
<div class="srow" style="display:block"><span>⚔️ 스킬 자동 사용 (칸마다)</span><div>${sk}</div></div>
<div class="srow" style="display:block;margin-top:8px"><b>🧪 자동 물약</b> <small style="opacity:.75">— 무한 모드 런 중이면 자동전투를 꺼도 (수동으로 싸울 때도) 마십니다. 스토리에서는 쓰지 않습니다.</small></div>
<label class="chk srow"><span>🧪 자동 물약 쓰기</span><input type="checkbox" id="iaPotOn" ${A.potOn ? 'checked' : ''} onchange="infAutoSetFromUi()"></label>
<label class="srow"><span>🧃 HP 물약</span><input type="range" id="iaHp" min="0" max="90" step="5" value="${A.hp}" oninput="infAutoSetFromUi()"><b id="iaHpV">${A.hp}% 이하</b></label>
<label class="srow"><span>🫐 MP 물약</span><input type="range" id="iaMp" min="0" max="90" step="5" value="${A.mp}" oninput="infAutoSetFromUi()"><b id="iaMpV">${A.mp}% 이하</b></label>
<div class="srow"><span>🧴 고르는 순서</span>${sel('iaPotOrd', A.potOrd, Object.keys(IA_POT_ORD).map(k => [k, IA_POT_ORD[k]]))}</div>
<label class="chk srow"><span>⚗️ 엘릭서도 쓰기 (다른 물약이 없을 때만)</span><input type="checkbox" id="iaPotElix" ${A.potElix ? 'checked' : ''} onchange="infAutoSetFromUi()"></label>
<div class="snote">작은 것부터 = 모자란 HP · MP 를 채우는 가장 작은 물약 (모자라면 가장 큰 것). 물약 재사용 대기 · 파프니르 중독(물약이 듣지 않음) · 경직 중에는 마시지 않습니다. 상급 물약(💖 · 💠)도 순서에 들어갑니다. 스킬 바 옆 <b>🧪 자동</b> 표시를 눌러도 켜고 끕니다.</div>
<div class="srow" style="display:block;margin-top:8px"><b>🤖 자동전투</b></div>
<div class="srow"><span>⚠️ 위험할 때 (HP 20%↓ · 물약 0)</span>${sel('iaDanger', A.danger, [['retreat', '쉼터로 후퇴 (런 끝 · 마을로)'], ['fight', '계속 싸움']])}</div>
<div class="srow"><span>💎 줍는 장비 등급</span>${sel('iaPick', A.pick, RARITY.slice(0, 7).map((r, i) => [i, r.name + ' 이상']))}</div><div class="snote">재료 · 연대기 조각 · 물약 · 골드는 언제나 주웁니다.</div>
<div class="srow"><span>🎒 가방이 차면</span>${sel('iaFull', A.full, [['dis', '주운 장비를 바로 분해'], ['stop', '자동전투 멈춤']])}</div>
<div class="srow" style="display:block"><span>🌀 다음 섬 고르기 (1 › 2 › 3순위)</span><div style="display:flex;gap:4px;margin-top:4px">${[0, 1, 2].map(i => sel('iaIsl' + i, A.isl[i], isl).replace('<select', '<select style="flex:1;min-width:0"')).join('')}</div></div>
<div class="snote">HP 50% 아래면 언제나 💧 회복의 샘을 먼저 고릅니다.</div>
<div class="srow"><span>🏕 쉼터에 닿으면</span>${sel('iaRest', A.rest, [['stop', '멈춤'], ['go', '계속 (다음 섬으로)']])}</div>
<div class="srow"><span>🧵 운명의 실 고르기 우선</span>${sel('iaFate', A.fate, Object.keys(IA_FATE_NAME).map(k => [k, IA_FATE_NAME[k]]))}</div><div class="snote">자동전투 중 보스를 잡으면 실 선택지 2개 중 이 묶음을 먼저 고릅니다 (없으면 방어 › 회복 › 공격 순, 무작위는 아무거나).</div>`;
}
function infAutoSetFromUi() {
  if (!P) return; const A = infAutoCfg(), v = id => document.getElementById(id);
  for (let i = 0; i < 16; i++) if (v('iaSk' + i)) A.sk[i] = v('iaSk' + i).checked;
  if (v('iaHp')) { A.hp = +v('iaHp').value; v('iaHpV').textContent = A.hp + '% 이하'; }
  if (v('iaMp')) { A.mp = +v('iaMp').value; v('iaMpV').textContent = A.mp + '% 이하'; }
  if (v('iaDanger')) A.danger = v('iaDanger').value; if (v('iaPick')) A.pick = +v('iaPick').value; if (v('iaFull')) A.full = v('iaFull').value;
  if (v('iaIsl0')) A.isl = [v('iaIsl0').value, v('iaIsl1').value, v('iaIsl2').value]; if (v('iaRest')) A.rest = v('iaRest').value;
  if (v('iaPotOn')) A.potOn = v('iaPotOn').checked; if (v('iaPotOrd')) A.potOrd = v('iaPotOrd').value; if (v('iaPotElix')) A.potElix = v('iaPotElix').checked; if (v('iaFate')) A.fate = v('iaFate').value;
  IA.choice = null; saveGame(); if (UI.hud) UI.hud();
}
