// ===== 영웅 연대기 — 무한 모드 자동전투 (v0.56 · 기획 ②-3) =====
// 기획: docs/무한모드_기획안.md 2-1 ~ 2-3 · 3-2(자동 열) · 3-3(풀린 실타래).
// 켜기: 런 중(G.inf)에만 · 「🤖 자동」 버튼 / Z. 이동 · 스킬 키나 클릭을 하면 3초 동안 수동.
// 매 프레임 infAutoTick(dt) (ui.js frame 이 부름): ① 경고 장판 피하기 ② 기믹 해설서(②-4 자리) ③ 표적 ④ 스킬 ⑤ 물약 · 줍기 ⑥ 섬 고르기 ⑦ 위험하면 후퇴.
// 움직임은 기존 클릭 이동(PS.target → 길찾기), 스킬은 castSkill · basicAttack · playerDash 를 그대로 부름 (새 전투 규칙 없음).
// 저장: P.auto = { sk[8], hp, mp, danger, pick, full, isl[3], rest, thr, thrT } — 켜짐 상태는 저장하지 않음(런이 저장되지 않으므로).
const INF_AUTO_DEF = { sk: [true, true, true, true, true, true, true, true], hp: 45, mp: 25, danger: 'retreat', pick: 2, full: 'dis', isl: ['boss', 'gold', 'spring'], rest: 'stop', thr: 180, thrT: 0 };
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
// ②-4 기믹 해설서 자리: AUTO_GIMMICK[보스 type] = { fn(boss, A) → true 면 이번 프레임은 해설서가 움직임 } — 다음 차례에 표로 채움
const AUTO_GIMMICK = {};
function infAutoGimmick(type) { return AUTO_GIMMICK[type] || null; }

const IA = { on: false, manualT: 0, goal: null, goalT: 0, teleSeen: new Map(), dodging: false, pullT: 0, restT: 0, restDone: null, avail: null, why: '', lastPortalPick: 0, stat: { dodge: 0, dash: 0, hit: 0, pot: 0 } };

function infAutoCfg() {
  if (!P) return Object.assign({}, INF_AUTO_DEF);
  const A = P.auto = Object.assign({}, INF_AUTO_DEF, P.auto || {});
  A.sk = (Array.isArray(A.sk) && A.sk.length === 8 ? A.sk : INF_AUTO_DEF.sk).slice();   // 기본값 배열을 같이 쓰지 않게 늘 복사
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
  infAutoThrSync(); IA.on = want; IA.manualT = 0; IA.goal = null; IA.restDone = null; IA.pullT = 0;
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
  // ⑤ 물약은 피하는 중에도 씀
  iaPotions(A);
  // ① 경고 장판
  if (iaDodge()) return;
  // ⑦ 위험할 때
  if (P.hp <= P.d.maxHp * 0.2 && !iaHasPot('hp') && A.danger === 'retreat' && !G.map.safe && !G.map.bossRoom) { iaRetreat(); return; }   // 보스방은 잠금이라 후퇴 못 함
  // ② 기믹 해설서 (②-4 에서 채움)
  const boss = G.mobs.find(m => !m.dead && m.infBoss);
  if (boss) { const g = infAutoGimmick(boss.type); if (g && g.fn && g.fn(boss, A)) return; }
  // ③ 표적 · ④ 스킬
  const pull = typeof infPullPortal === 'function' && infPullPortal();
  const exitOpen = !boss && (pull || (typeof infReturnPortal === 'function' && infReturnPortal()) || (!G.inf.boss && iaRiftList().length > 0));   // 나가는 포탈이 열렸으면 붙은 몹만 상대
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
  pad = pad || 0;
  if (t.shape === 'circle') return Math.hypot(x - t.x, y - t.y) <= t.r + 0.25 + pad;
  if (t.shape === 'cone') { const rx = x - t.x, ry = y - t.y, d = Math.hypot(rx, ry); if (d > t.len + pad) return false; if (d < 0.6 + pad) return true; let da = Math.atan2(ry, rx) - t.a; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) <= t.arc / 2 + pad / Math.max(1, d); }
  if (t.shape === 'line') { const rx = x - t.x, ry = y - t.y, al = rx * Math.cos(t.a) + ry * Math.sin(t.a), pe = Math.abs(-rx * Math.sin(t.a) + ry * Math.cos(t.a)); return al > -0.5 - pad && al < t.len + pad && pe < t.w / 2 + 0.25 + pad; }
  return false;
}
function iaDanger(x, y, pad, seenOnly) { for (const t of G.tele) { if (!t.dmg || t.t <= 0) continue; if (seenOnly && (IA.teleSeen.get(t) || 0) < INF_AUTO_REACT) continue; if (iaInTele(t, x, y, pad)) return t; } return null; }
function iaDodge() {
  const t = iaDanger(PS.x, PS.y, 0, true);
  if (!t) { if (IA.dodging) { IA.dodging = false; iaStop(); } return false; }
  // 가장 가까운 「모든 장판 밖」 지점
  let best = null, bd = 1e9;
  for (let r = 0.6; r <= 9 && !best; r += 0.6) for (let k = 0; k < 20; k++) {
    const a = k / 20 * Math.PI * 2, x = PS.x + Math.cos(a) * r, y = PS.y + Math.sin(a) * r;
    if (G.map.isBlocked(x, y) || iaDanger(x, y, 0.35, false) || !clearLine(PS.x, PS.y, x, y, PLAYER_R)) continue;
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
  let best = null, bs = -1e9;
  for (const m of G.mobs) {
    if (m.dead || m.hp <= 0 || m.d.noHit) continue;
    if (maxD && Math.hypot(m.x - PS.x, m.y - PS.y) > maxD) continue;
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
  switch (s.kind) {
    case 'cone': case 'around': case 'chain': return s.r || 2;
    case 'proj': case 'burst': return Math.min(11, (s.speed || 12) * 0.85);
    case 'dash': return s.dist || 4; case 'blink': return (s.dist || 4) + (s.r || 1);
    case 'rain': return (s.range || 6) + (s.r || 1) * 0.5; case 'line': return s.len || 5;
    case 'counter': return s.r || 2;
    default: return 0;
  }
}
function iaBasicRange() { const c = CLASSES[P.cls]; return c.atk === 'melee' ? 1.7 : c.atk === 'bolt' ? 9.5 : 12; }
function iaFight(m, A) {
  const d = Math.hypot(m.x - PS.x, m.y - PS.y), rad = mobRadius(m), canHit = iaHittable(m);
  const near = G.mobs.filter(o => !o.dead && o.hp > 0 && Math.hypot(o.x - m.x, o.y - m.y) < 3).length;
  const isBoss = !!(m.infBoss || m.d.boss || m.d.named);
  // 스킬 고르기
  let pick = null, pickSc = -1;
  if (canHit) {
    const hot = hotbar();
    for (let i = 0; i < 8; i++) {
      const id = hot[i]; if (!id || !A.sk[i]) continue; const s = SKILLS[id], lv = P.skills[id] || 0; if (!s || !lv) continue;
      if ((PS.cds[id] || 0) > 0) continue;
      const mp = Math.round((s.mp + Math.floor((lv - 1) * s.mp * 0.08)) * (1 - Math.min(0.6, pv('su_p_bond') + pfx('mpCost'))));
      if (P.mp < mp) continue;
      let sc = 0;
      if (s.kind === 'buff') { if (!isBoss || P.buffs[id]) continue; sc = 50; }
      else if (s.kind === 'aura') { if (P.buffs[id] || Object.keys(P.buffs).some(k => SKILLS[k] && SKILLS[k].kind === 'aura')) continue; sc = 60; }
      else if (s.kind === 'heal') { if (P.hp > P.d.maxHp * 0.6) continue; sc = 90; }
      else if (s.kind === 'summon') { if (G.allies.some(a => a.sk === id)) continue; sc = 40; }
      else if (s.kind === 'guard') continue;
      else if (s.kind === 'counter') { if (!(PS.counterT > 0)) continue; sc = 80; }
      else if (s.kind === 'blink' && s.noHit) continue;   // 이동기 (서먼 텔레포트)
      else {
        const R = iaSkillRange(s); if (!R || d > R + rad) continue;
        sc = 20 + s.mult * 10 + (s.hits || 1) * 2;
        if (IA_AOE[s.kind] || (s.kind === 'cone' && s.arc >= 120) || s.boom || (s.count || 1) > 2) sc += near >= 3 ? 40 : -10;   // 광역기는 3마리 이상일 때 먼저
      }
      if (sc > pickSc) { pickSc = sc; pick = i; }
    }
  }
  const brange = iaBasicRange();
  const want = pick != null ? Math.max(1.0, Math.min(iaSkillRange(SKILLS[hotbar()[pick]]) || brange, brange) - 0.3) : brange - 0.3;
  // 다가가기 (근접은 붙고, 원거리는 사거리 안에서 멈춤)
  if (d > want + rad || !clearLine(PS.x, PS.y, m.x, m.y, 0.1)) iaGo(m.x, m.y);
  else iaStop();
  if (!canHit) return;
  if (pick != null) { const s = SKILLS[hotbar()[pick]], R = iaSkillRange(s); if (!R || d <= R + rad) { iaAimAt(m.x, m.y, () => castSkill(pick)); return; } }
  if (PS.atkT <= 0 && d <= brange + rad) iaAimAt(m.x, m.y, () => basicAttack());
}

// ---------- ⑤ 물약 · 줍기 ----------
const IA_POT = { hp: ['hp_l', 'hp_m', 'hp_s', 'elixir'], mp: ['mp_m', 'mp_s', 'elixir'] };
function iaHasPot(k) { return IA_POT[k].some(id => bagCount(id) > 0); }
function iaPotions(A) {
  if (PS.potCd > 0 || PS.noHeal) return;
  if (P.hp < P.d.maxHp * A.hp / 100 && iaHasPot('hp')) { IA.stat.pot++; quickPotion('hp'); return; }
  if (P.mp < P.d.maxMp * A.mp / 100 && iaHasPot('mp')) quickPotion('mp');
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
      if (canDis(best.item) && autoDismantle(best.item)) { best.got = true; return true; }
    }
    best._iaN = (best._iaN || 0) + 1; if (best._iaN > 40) best._iaN = 0, best._iaSkip = true;
  }
  iaGo(best.x, best.y); return true;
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
  const b = G.mobs.find(m => !m.dead && m.infBoss);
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
  ctx.font = '700 12px Pretendard, sans-serif'; strokeText(`🧶 실타래 ${thr}/${INF_AUTO_THR_MAX}${thr <= 0 ? ' · 풀림 (자동 보상 ×0.5)' : ''}`, x, y, thr <= 0 ? '#ff9a9a' : '#e8d4ff', 3);
  ctx.fillStyle = 'rgba(10,5,20,.8)'; ctx.fillRect(x, y + 5, w, 5); ctx.fillStyle = thr <= 0 ? '#ff6b6b' : '#e0b4ff'; ctx.fillRect(x, y + 5, w * A.thr / INF_AUTO_THR_MAX, 5);
  // 자동전투 띠
  if (IA.on) {
    const man = IA.manualT > 0, txt = man ? `✋ 수동 ${IA.manualT.toFixed(1)}초 — 손을 떼면 다시 자동` : `🤖 자동전투 중 — 보상 ×${infAutoBand().toFixed(1)}`;
    ctx.textAlign = 'center'; ctx.font = '800 15px Pretendard, sans-serif';
    const tw = ctx.measureText(txt).width + 36, bx = CW / 2 - tw / 2, by = G.bossTarget ? 122 : 96;   // 맵 이름 · 보스 체력 줄 아래
    ctx.fillStyle = man ? 'rgba(60,40,10,.78)' : 'rgba(30,14,60,.78)'; ctx.fillRect(bx, by - 18, tw, 28);
    ctx.strokeStyle = man ? 'rgba(255,210,120,.8)' : 'rgba(200,160,255,.8)'; ctx.strokeRect(bx, by - 18, tw, 28);
    strokeText(txt, CW / 2, by + 1, man ? '#ffe27a' : '#e8d4ff', 3);
  }
  ctx.restore();
}
function infAutoSlotHtml() {   // ui.js 스킬 바에 붙는 「🤖 자동」 칸
  const av = infAutoAvail(), on = IA.on && av;
  const st = `position:absolute;right:0;top:-58px;width:48px;height:48px;${av ? '' : 'filter:grayscale(1);opacity:.45;'}${on ? 'box-shadow:0 0 0 2px #c79bff,0 0 12px #a070ff;background:rgba(90,50,150,.75);' : ''}`;
  return `<div class="slot iaslot" style="${st}" title="${av ? (on ? '자동전투 끄기 (Z)' : '자동전투 켜기 (Z) — 보상 ×0.6') : '자동전투 — 무한 모드 안에서만'}" onclick="infAutoToggle()"><span class="ic" style="font-size:22px">🤖</span><span class="k">Z</span><span class="lvl" style="font-size:10px">${on ? 'ON' : '자동'}</span></div>`;
}

// ---------- 설정 창 「🤖 자동전투」 탭 (ui.js setTab 이 부름) ----------
function infAutoSettingsHtml() {
  if (!P) return '<div class="snote big">게임을 시작한 뒤(캐릭터를 불러온 뒤)에 설정할 수 있습니다.</div>';
  const A = infAutoCfg(), hot = hotbar();
  const sel = (id, cur, opts) => `<select id="${id}" onchange="infAutoSetFromUi()">${opts.map(([v, n]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const isl = Object.keys(INF_AUTO_ISL).map(k => [k, INF_AUTO_ISL[k]]);
  let sk = ''; for (let i = 0; i < 8; i++) { const id = hot[i], s = id && SKILLS[id]; sk += `<label class="chk" style="display:inline-flex;min-width:46%;margin:2px 0"><input type="checkbox" id="iaSk${i}" ${A.sk[i] ? 'checked' : ''} onchange="infAutoSetFromUi()"> <b style="width:18px">${HOT_KEYS[i]}</b> ${s ? `${s.icon || ''} ${s.name}${s.kind === 'buff' ? ' <small>(보스에게만)</small>' : s.kind === 'guard' ? ' <small>(자동 안 씀)</small>' : ''}` : '<span style="opacity:.5">(비어 있음)</span>'}</label>`; }
  const thr = Math.floor(infAutoThr());
  return `<div class="snote big">무한 모드(긴눙가가프) 안에서 <b>🤖 자동</b> 버튼이나 <b>Z</b> 로 켭니다. 켜 두면 보상이 <b>×0.6</b> (실타래가 0이면 ×0.3). 이동 · 스킬 키나 클릭을 하면 3초 동안 수동으로 바뀝니다.</div>
<div class="snote">🧶 실타래 <b>${thr}/${INF_AUTO_THR_MAX}</b> — 자동전투 1분마다 1칸 줄고, 실제 시간 2분마다 1칸 (게임을 꺼 둔 동안도) · 수동으로 균열 보스를 잡으면 5칸 찹니다.</div>
<div class="srow" style="display:block"><span>⚔️ 스킬 자동 사용 (칸마다)</span><div>${sk}</div></div>
<label class="srow"><span>🧃 HP 물약</span><input type="range" id="iaHp" min="0" max="90" step="5" value="${A.hp}" oninput="infAutoSetFromUi()"><b id="iaHpV">${A.hp}% 이하</b></label>
<label class="srow"><span>🫐 MP 물약</span><input type="range" id="iaMp" min="0" max="90" step="5" value="${A.mp}" oninput="infAutoSetFromUi()"><b id="iaMpV">${A.mp}% 이하</b></label>
<div class="srow"><span>⚠️ 위험할 때 (HP 20%↓ · 물약 0)</span>${sel('iaDanger', A.danger, [['retreat', '쉼터로 후퇴 (런 끝 · 마을로)'], ['fight', '계속 싸움']])}</div>
<div class="srow"><span>💎 줍는 장비 등급</span>${sel('iaPick', A.pick, RARITY.slice(0, 5).map((r, i) => [i, r.name + ' 이상']))}</div><div class="snote">재료 · 연대기 조각 · 물약 · 골드는 언제나 주웁니다.</div>
<div class="srow"><span>🎒 가방이 차면</span>${sel('iaFull', A.full, [['dis', '주운 장비를 바로 분해'], ['stop', '자동전투 멈춤']])}</div>
<div class="srow" style="display:block"><span>🌀 다음 섬 고르기 (1 › 2 › 3순위)</span><div style="display:flex;gap:4px;margin-top:4px">${[0, 1, 2].map(i => sel('iaIsl' + i, A.isl[i], isl).replace('<select', '<select style="flex:1;min-width:0"')).join('')}</div></div>
<div class="snote">HP 50% 아래면 언제나 💧 회복의 샘을 먼저 고릅니다.</div>
<div class="srow"><span>🏕 쉼터에 닿으면</span>${sel('iaRest', A.rest, [['stop', '멈춤'], ['go', '계속 (다음 섬으로)']])}</div>`;
}
function infAutoSetFromUi() {
  if (!P) return; const A = infAutoCfg(), v = id => document.getElementById(id);
  for (let i = 0; i < 8; i++) if (v('iaSk' + i)) A.sk[i] = v('iaSk' + i).checked;
  if (v('iaHp')) { A.hp = +v('iaHp').value; v('iaHpV').textContent = A.hp + '% 이하'; }
  if (v('iaMp')) { A.mp = +v('iaMp').value; v('iaMpV').textContent = A.mp + '% 이하'; }
  if (v('iaDanger')) A.danger = v('iaDanger').value; if (v('iaPick')) A.pick = +v('iaPick').value; if (v('iaFull')) A.full = v('iaFull').value;
  if (v('iaIsl0')) A.isl = [v('iaIsl0').value, v('iaIsl1').value, v('iaIsl2').value]; if (v('iaRest')) A.rest = v('iaRest').value;
  IA.choice = null; saveGame();
}
