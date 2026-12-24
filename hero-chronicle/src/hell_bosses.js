// ========== v0.68 헬 (4번째 루프) H5-2 보스 ② — 보스마다 「헬 강화」 한 줄 (팀원 A) ==========
// 기획: docs/헬_기획안.md 2-1 ~ 2-3 「헬 강화」 · 「되감기와 맞물리는 점」, 2-4 는 nm_pat.js (발할라의 문 · 세계를 두른 뱀 헬 판).
// 하드 기믹(hb_a.js · hb_b.js · hb_c.js)의 숫자는 그 파일에서 `let` 으로 두고, 헬 회차(isHell())일 때만 여기서 헬 숫자로 바꿔 끼움
//   (회차가 바뀌면 hlbSync 가 하드 숫자로 되돌림 — 노말 · 하드 · 나이트메어는 원래 숫자 그대로). 무한 헬도 같음 (8-1 「하드 기믹(헬 강화 숫자)」).
// 숫자로 안 되는 것(횟수 · 차례 · 속도)은 HB[type] 의 tick · init 을 감싸거나, 그 기믹 함수를 감싸서 덧붙임.
// 되감기와 맞물리는 것은 hell_boss.js(팀원 B)의 훅으로: hlbHold · hlbTimeMul · hlbAfterRewind (아래 「훅」).
// 패턴을 알려 주는 글(알림창)은 넣지 않음 — 경고는 그림 · 소리 · 짧은 대사만 (v0.58).
// 룬 족쇄(runeFetter)는 팀원 B 몫, 니드호그 · 마왕 헬 · 헤르모드는 헬에서 싸우지 않음.

// ---------- 1. 숫자 바꿔 끼우기 ----------
// [이름, 헬 값, 넣기, 읽기] — 하드 값은 이 파일이 불릴 때(아직 바꾸기 전) 읽어 둠
const HLB_NUM = [
  // 2-1 서막 ~ 2막
  ['KS_SPLIT', [0.75, 0.5, 0.25], v => { KS_SPLIT = v; }, () => KS_SPLIT],            // 왕 말랑이: 갈라짐 66 · 33% → 75 · 50 · 25%
  ['KS_MERGE_HEAL', 0.225, v => { KS_MERGE_HEAL = v; }, () => KS_MERGE_HEAL],         //   합쳐질 때 되찾는 HP +50% (0.15 → 0.225)
  ['BAT_DARK_EVERY', 11, v => { BAT_DARK_EVERY = v; }, () => BAT_DARK_EVERY],         // 박쥐 우두머리: 어둠 주기 15 → 11초
  ['BAT_SEE_R', 3, v => { BAT_SEE_R = v; }, () => BAT_SEE_R],                         //   보이는 반지름 4 → 3
  ['GROM_FLAG_BACK', 40, v => { GROM_FLAG_BACK = v; }, () => GROM_FLAG_BACK],         // 그롬: 깃발 다시 서기 60 → 40초 (몽둥이 돌아오기 ×1.3 은 아래 2)
  ['MOTH_EAT_EVERY', 14, v => { MOTH_EAT_EVERY = v; }, () => MOTH_EAT_EVERY],         // 나방 여왕: 삼키는 주기 20 → 14초
  ['MOTH_HEAL', 0.12, v => { MOTH_HEAL = v; }, () => MOTH_HEAL],                      //   삼킬 때 회복 10 → 12%
  ['THORN_CLOSE_T', 24 / 1.4, v => { THORN_CLOSE_T = v; }, () => THORN_CLOSE_T],      // 가시덩굴 수호자: 좁혀지는 속도 ×1.4 (다 좁혀지는 시간 24 → 17.1초)
  ['THORN_ROOT_N', 5, v => { THORN_ROOT_N = v; }, () => THORN_ROOT_N],                //   뿌리 4 → 5개
  ['ELF_SWORD_GAP', 0.32, v => { ELF_SWORD_GAP = v; }, () => ELF_SWORD_GAP],          // 에이린: 검 간격 0.4 → 0.32초 (새 패턴 「맹세의 검무」 도 같은 간격)
  ['ELF_OATH_T', 10, v => { ELF_OATH_T = v; }, () => ELF_OATH_T],                     //   기사의 맹세 8 → 10초 (되감기 뒤에 시작 — 아래 2)
  ['FG_HEAT_PER', 15 * 1.3, v => { FG_HEAT_PER = v; }, () => FG_HEAT_PER],            // 용광로 골렘: 과열 차는 속도 ×1.3 (패턴마다 15 → 19.5%)
  ['FG_STUN', 2, v => { FG_STUN = v; }, () => FG_STUN],                               //   냉각 기절 3 → 2초
  ['BROKK_GAP', 0.6, v => { BROKK_GAP = v; }, () => BROKK_GAP],                       // 브로크: 망치질 사이 간격 −25% (0.8 → 0.6초)
  ['BROKK_ANVIL_CD', 0.45, v => { BROKK_ANVIL_CD = v; }, () => BROKK_ANVIL_CD],       //   모루 HP +50% → 모루는 무적 소품이라 「한 번 깎은 뒤 다시 깎이기까지」 0.3 → 0.45초로 (보고서 참고)
  ['FAF_WALL_T', 14, v => { FAF_WALL_T = v; }, () => FAF_WALL_T],                     // 파프니르: 금화 벽 유지 20 → 14초 (독 브레스 2 → 3회는 아래 2)
  // 2-2 3막 ~ 5막
  ['BERG_STUN', 3, v => { BERG_STUN = v; }, () => BERG_STUN],                         // 베르그리시: 기둥 기절 4 → 3초 (바위 3 → 5개는 아래 2)
  ['ILL_SWAP', 3, v => { ILL_SWAP = v; }, () => ILL_SWAP],                            // 환술사: 진짜 자리 바꾸기 4 → 3초
  ['HR_SHARD_LINES', 1.2 * 1.4, v => { HR_SHARD_LINES = v; }, () => HR_SHARD_LINES],  // 흐룽니르: 심장 파편 HP +40% (포효 게이지 +4줄은 아래 2)
  ['MANE_T', 7, v => { MANE_T = v; }, () => MANE_T],                                  // 힐디스빈: 금빛 갈기 약화 10 → 7초 (기둥 4 → 3개는 아래 2)
  ['TWIN_SWAP', 14, v => { TWIN_SWAP = v; }, () => TWIN_SWAP],                        // 쌍둥이 마녀: 속성 교대 20 → 14초
  ['TWIN_GAP', 0.25, v => { TWIN_GAP = v; }, () => TWIN_GAP],                         //   HP 나눠 받는 차이 30 → 25%
  ['SKOLL_SPIN', 0.11 * 1.4, v => { SKOLL_SPIN = v; }, () => SKOLL_SPIN],             // 스콜: 해 그림자 이동 ×1.4
  ['SKOLL_SUN_SPD', 0.55, v => { SKOLL_SUN_SPD = v; }, () => SKOLL_SUN_SPD],          //   해 그림자 안 공속 +40 → +55%
  ['SV_RINGS', [[3.0, 4.2, 0.55], [5.0, 6.2, 1.05], [7.0, 8.2, 1.55]], v => { SV_RINGS = v; }, () => SV_RINGS],   // 스바르트오름: 용암 고리 2 → 3겹
  ['LAE_FLASH', 0.7, v => { LAE_FLASH = v; }, () => LAE_FLASH],                       // 레바테인: 하얀 번쩍(예고) 1 → 0.7초 (역류 2번은 아래 2)
  // 2-3 6막 · 종막
  ['HBC_ICE_CYCLE', 12 * 0.7, v => { HBC_ICE_CYCLE = v; }, () => HBC_ICE_CYCLE],      // 흐베라: 샘 얼어붙는 주기 −30% (12 → 8.4초)
  ['HBC_FREEZE_HITS', 4, v => { HBC_FREEZE_HITS = v; }, () => HBC_FREEZE_HITS],       //   회복 끊는 샘 공격 3 → 4회
  ['HBC_FOG_MAX', 4, v => { HBC_FOG_MAX = v; }, () => HBC_FOG_MAX],                   // 무르크: 시야 −1 최대 3 → 4번 (분신 4 → 6체는 아래 2)
  ['HBC_CHAIN_R', 8, v => { HBC_CHAIN_R = v; }, () => HBC_CHAIN_R],                   // 가름: 사슬 고리 반지름 9 → 8
  ['HBC_HOWL_N', 8, v => { HBC_HOWL_N = v; }, () => HBC_HOWL_N],                      //   피의 울부짖음 장판 +2 (6 → 8)
  ['HBC_PILE_RE', 18, v => { HBC_PILE_RE = v; }, () => HBC_PILE_RE],                  // 흐림: 더미 다시 생김 25 → 18초
  ['HBC_PILE_WIN', 8, v => { HBC_PILE_WIN = v; }, () => HBC_PILE_WIN],                //   "10초 안에 셋" → 8초
  ['HBC_LIGHT_LAP', 30, v => { HBC_LIGHT_LAP = v; }, () => HBC_LIGHT_LAP],            // 헬의 그림자: 빛줄기 한 바퀴 40 → 30초
  ['HBC_ECHO_T', 2, v => { HBC_ECHO_T = v; }, () => HBC_ECHO_T],                      //   따라 쓰기 3 → 2초
  ['HBC_WAVE_ADD', 30 * Math.PI / 180, v => { HBC_WAVE_ADD = v; }, () => HBC_WAVE_ADD],   // 요르문간드: 독 해일 각도 하드 +15° 위에 +15° 더 (머리 솟는 간격 −25% 는 아래 2)
];
const HLB = { on: null, hard: {} };
for (const n of HLB_NUM) HLB.hard[n[0]] = n[3]();
function hlbOn() { return isHell(); }
function hlbSync() {
  const on = hlbOn(); if (on === HLB.on) return; HLB.on = on;
  for (const n of HLB_NUM) n[2](on ? n[1] : HLB.hard[n[0]]);
}
// 회차가 바뀌는 곳 · 하드 기믹이 도는 곳마다 맞춤 (값 비교 하나라 가벼움)
{ const orig = switchLoop; switchLoop = function (mode) { const r = orig(mode); hlbSync(); return r; }; }
{ const orig = hbMobTick; hbMobTick = function (m, dt) { hlbSync(); return orig(m, dt); }; }
{ const orig = hbTick; hbTick = function (dt) { hlbSync(); return orig(dt); }; }
{ const orig = hbPattern; hbPattern = function (m, p, ang) { hlbSync(); return orig(m, p, ang); }; }
{ const orig = hbDrawFloor; hbDrawFloor = function () { hlbSync(); return orig(); }; }

// ---------- 2. 숫자 하나로 안 되는 헬 강화 ----------
// HB[type][key] 를 감쌈: pre = 원래 것보다 먼저 (헬에서만), 아니면 원래 것 뒤에 (헬에서만 · 원래 반환값 유지)
function hlbWrap(type, key, fn, pre) {
  const H = HB[type] = HB[type] || {}, orig = H[key];
  H[key] = function (m, a, b) {
    if (pre && hlbOn()) fn(m, a, b);
    const r = orig ? orig.call(this, m, a, b) : undefined;
    if (!pre && hlbOn()) fn(m, a, b, r);
    return r;
  };
}
function hlbGrp(m) { const H = G.hlt; return H && m && m.hlGrp ? H.groups[m.hlGrp] || null : null; }
const HLB_X = { gromBack: 1.3, roarAdd: 4, judgWarn: 0.8, judgSecond: 0.9, boarPil: 3, fafBreaths: 3, bergAdd: 2, murkClones: 6, laeRev: 2 };

// 그롬: 몽둥이 돌아오는 속도 ×1.3 (돌아오는 다리의 남은 시간을 더 빨리 깎음)
hlbWrap('grom', 'tick', (m, dt) => { const C = m.hbClub; if (C && C.ph === 'back') C.t -= dt * (HLB_X.gromBack - 1); }, true);

// 에이린: 기사의 맹세(50%)를 되감기 경고 뒤에 — 경고 3초 → 되감기 → 맹세 (같은 문턱이라 차례를 정함)
//   되감기를 아직 안 썼거나 경고 중이면 맹세 자리에 「멈춰 둔 표시」만 둠(원래 tick 은 m.hbOath 가 있으면 새로 시작하지 않음) → 되감기가 끝나면 바로 맹세
hlbWrap('elfCaptain', 'tick', (m) => {
  const g = hlbGrp(m); if (!g) return;
  const waiting = !g.rewound || !!g.warn;
  if (!m.hbOath && waiting && m.hp / m.maxHp < ELF_OATH_AT) m.hbOath = { t: 0, hlbHold: true };
  else if (m.hbOath && m.hbOath.hlbHold && !waiting) { m.hbOath = null; hlbOathStart(m); }
}, true);
function hlbOathStart(m) {   // hb_a.js HB.elfCaptain.tick 의 맹세 시작과 같음
  m.hbOath = { t: ELF_OATH_T }; m.wind = 0; m.onWind = null; m.curPat = null; sfx('guard'); addFx({ k: 'ring', x: m.x, y: m.y, r: 2.4, col: '#ffe9a8', max: 0.8 });
  toast(faceTag(m.d.face) + '에이린: "기사의 맹세 — 이 방패는 물러서지 않는다!"', 'boss', 3400);
}

// 파프니르: 독 브레스 2 → 3회 (세 번째는 처음 방향으로 한 번 더)
{ const orig = fafBreath; fafBreath = function (m, ang) {
  orig(m, ang); if (!hlbOn()) return;
  const B = G.hb.breaths || (G.hb.breaths = []);
  for (let n = 3; n <= HLB_X.fafBreaths; n++) { const t = FAF_BR_WARN + FAF_BR_GAP * (n - 1); B.push({ x: m.x, y: m.y, a: ang + (n % 2 ? 0 : Math.PI), len: FAF_BR_LEN, arc: FAF_BR_ARC, t, max: t, atk: m.atk, lv: m.lv, n }); }
}; }

// 베르그리시: 벽에 부딪힐 때 바위 3 → 5개
{ const orig = bergRockfall; bergRockfall = function (m) {
  orig(m); if (!hlbOn()) return;
  for (const [x, y] of hbbSpots(PS.x, PS.y, 5, HLB_X.bergAdd, 2.4)) tele({ tk: 'red', shape: 'circle', x, y, r: 1.8, delay: 1.4, dmg: m.atk * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.4 }); G.shake = Math.max(G.shake, 8); sfx('boom'); } });
}; }

// 흐룽니르: 포효 게이지 +4줄 (하드 20 → 24줄 — 문서의 24 → 28 과 같은 폭)
hlbWrap('hrungnir', 'tick', (m) => {
  const r = m.roar; if (!r || r.ph !== 'gauge' || r.hlb) return;
  r.hlb = true; const add = bossLines(m).lineHp * HLB_X.roarAdd; r.gauge += add; r.gaugeMax += add;
}, true);

// 힐디스빈: 기둥 4 → 3개 (두 번 부딪히면 무너짐은 그대로)
hlbWrap('hildisvini', 'init', () => { const Q = G.hb.boarPil; while (Q && Q.length > HLB_X.boarPil) Q.splice(Math.floor(Math.random() * Q.length), 1); });

// 브륀힐드: 심판 경고 ×0.8 (하드 1.5 → 1.2초 — 문서의 2.5 → 2.0 과 같은 비율), 두 번째 심판 1.2 → 0.9초 뒤
hlbWrap('brynhild', 'tick', (m) => {
  const J = m.judg; if (!J || J.ph !== 'warn') return;
  const k = J.second ? 's' : 'w' + J.wave; if (J.hlbK === k) return; J.hlbK = k;
  J.t *= J.second ? HLB_X.judgSecond / JUDG_SECOND : HLB_X.judgWarn;
}, true);

// 레바테인: 역류 한 바퀴 최대 1 → 2번 (첫 역류를 조금 당기고, 「역류!」가 끝나면 남은 시간 안에 한 번 더)
hlbWrap('laevateinn', 'tick', () => {
  const F = G.flameLines; if (!F || !F.hb) return;
  if (!F.hlb) { F.hlb = { n: 1 }; if (F.revIn != null) F.revIn = 1.8 + Math.random() * 1.6; }
  if (F.warn > 0 || F.revIn != null || F.revDone > 0 || F.hlb.n >= HLB_X.laeRev) return;
  F.hlb.n++; if (F.t > 1.4) F.revIn = 0.8 + Math.random() * Math.max(0, F.t - 1.6);
});

// 무르크: 분신 4 → 6체 (하드가 하나 더 부르는 것에 둘 더)
hlbWrap('murkr', 'tick', (m) => {
  if (!m.mistOn || m.hlbWave === m.mistWave) return; m.hlbWave = m.mistWave;
  const have = () => G.mobs.filter(o => o.d.mistclone && !o.dead).length;
  for (let i = have(); i < HLB_X.murkClones; i++) {
    const all = G.mobs.filter(o => (o.d.mistclone || o === m) && !o.dead); let q, k = 0;
    do { q = randomFloor(G.map, PS.x, PS.y, 6.5); k++; } while (k < 16 && all.some(o => Math.hypot(o.x - q[0], o.y - q[1]) < 2.4));
    const c = spawnMob('murkrClone', q[0], q[1], null, false); c.aggro = true; c.summoned = true; c.face = m.face; addPx('poof', c.x, c.y, { sc: 1.6 });
  }
});

// 요르문간드: 머리 솟는 간격 −25% — 패턴 차례(6칸에 머리 2번 = 3칸마다)를 9칸에 4번(평균 2.25칸마다)으로
const HLB_JORM_PATS = ['emerge', 'poisonwave', 'fan', 'emerge', 'ring', 'emerge', 'poisonwave', 'emerge', 'ring'];
{ const orig = doPattern; doPattern = function (m, p, ang) {
  if (m.type === 'jormungandr' && m.d.ai === 'pattern' && hlbOn() && MONSTERS.jormungandr.pats.includes(p)) { p = HLB_JORM_PATS[(m.hlbPat || 0) % HLB_JORM_PATS.length]; m.hlbPat = (m.hlbPat || 0) + 1; }
  return orig(m, p, ang);
}; }

// ---------- 3. 되감기와 맞물리는 점 (hell_boss.js 훅 — 팀원 B 가 부름) ----------
// (a) hlbHold(b, g, B) → true 면 되감기 경고를 미룸 (HP 문턱을 넘은 채로 매 프레임 다시 물음)
const HL_HOLD = {
  brynhild: o => !!o.judg,                                                     // 심판 도중이면 심판을 먼저 끝낸 뒤 경고
  svartormr: o => !!o.hidden || !!(G.hb && G.hb.svDive && G.hb.svDive.m === o),   // 굴 속이면 다음 출현까지
  jormungandr: o => !!o.hidden,                                                // 땅(독) 속이면 다음에 솟을 때까지
};
function hlbHold(b, g, B) {
  if (!hlbOn()) return false;
  for (const o of B || [b]) { if (!o || o.dead) continue; const f = HL_HOLD[o.type]; if (f && f(o)) return true; }
  return false;
}
// (b) hlbTimeMul(b, g, B) → 모래시계 흐름 배율: 브륀힐드 「발할라의 문」 전사가 창을 꽂고 서 있는 동안 1 + 0.125 × 살아 있는 전사 수 (4명 = 1.5배)
const HLB_GATE_PER = 0.125;
function hlbSpears() { let n = 0; for (const o of G.mobs) if (o.hlbSpear && !o.dead && o.type === 'nm_einherjar') n++; return n; }
function hlbTimeMul(b, g, B) { return hlbOn() && b && b.type === 'brynhild' ? 1 + HLB_GATE_PER * Math.min(NMP_EIN_N, hlbSpears()) : 1; }   // 4명 넘게 겹쳐도 1.5배까지
// (c) hlbAfterRewind(b, g) — 되감기가 끝난 직후
function hlbAfterRewind(b, g) {
  if (!hlbOn()) return;
  if (G.hb && G.hb.nmFire && G.hb.nmFire.length) G.hb.nmFire = [];   // 레바테인 「라그나로크의 불씨」 남은 불길(장판)은 지움 — 되감기 직후가 잠깐 넓음
  for (const o of G.mobs) if (o.type === 'illusionClone' && !o.dead) hbaGone(o);   // 환술사: 분신은 모두 사라지고 진짜만 10초 전 자리로
}
// (d) hlbHpFrac — 쌍둥이 · 분열은 hell_boss.js 의 묶음 HP 합 그대로라 만들지 않음

// 「발할라의 문」 헬: 전사가 서 있는 동안 모래시계 아이콘이 빠르게 깜빡임 (hlHud 가 만든 #hlTime 의 그림 · 글자를 깜빡이기만 함)
{ const orig = UI.hudTick; UI.hudTick = function () {
  const r = orig.apply(this, arguments);
  try { const el = document.getElementById('hlTime'); if (el) { const fast = hlbOn() && G.hlt && hlbSpears() > 0; const t = el.querySelector('img') || el; t.style.opacity = fast ? (Math.sin(G.time * 18) > 0 ? '1' : '0.25') : ''; } } catch (e) { }
  return r;
}; }
// 전사가 창을 꽂은 자리 (금빛 원 — 바닥)
HB_GLOBAL.floor.push(() => {
  if (!hlbOn()) return;
  for (const o of G.mobs) { if (!o.hlbSpear || o.dead || !o.nmGuard) continue; const [x, y] = o.nmGuard, k = 0.5 + 0.5 * Math.sin(G.time * 6 + o.id);
    ctx.globalAlpha = 0.35 + 0.3 * k; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(x, y, 0.9, 0, 7); ctx.stroke();
    ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(x - 0.35, y - 0.35); ctx.lineTo(x + 0.35, y + 0.35); ctx.stroke(); ctx.globalAlpha = 1; }
});
