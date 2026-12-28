// ---------- v0.77 J-1 3차 전직 「세 번째 길」 (docs/3차전직_기획안.md) ----------
// 직업 · 스킬 · 패시브 표는 data.js (JOB3 · J3_CLASSES · J3_ID · SKILLS 의 j3: true). 여기는 고유 장치(V) · 3차 스킬 동작 · 길의 시험 · 창.
// 상태: PS.j3 = { cls, g: 게이지, … } — 직업이 바뀌거나 쓰러지면 처음부터. 저장하지 않음
function j3On() { return !!(P && CLASSES[P.cls] && CLASSES[P.cls].tier === 3); }
function j3S() { if (!PS.j3 || PS.j3.cls !== P.cls) PS.j3 = { cls: P.cls, g: 0, idle: 0, zones: [], heal: 0 }, j3Init(PS.j3); return PS.j3; }
function j3Reset() { PS.j3 = null; PS.j3inv = 0; PS.j3full = 0; PS.j3aegis = 0; PS.j3cd = 0; }
function j3Is(c) { return !!P && P.cls === c; }
function j3Add(n) { const S = j3S(), D = J3_ID[P.cls], o = S.g; S.g = Math.max(0, Math.min(D.max, S.g + n)); if (S.g >= D.need && o < D.need && !(PS.j3cd > 0)) { addText(PS.x, PS.y - 1, D.name + '!', CLASSES[P.cls].color, true); sfx('buff'); } if (P.cls === 'vanguard' && Math.floor(o) !== Math.floor(S.g)) recalc(); return S.g; }
// ---- 스킬 레벨 상한 · MP (1 · 2차는 예전 그대로) ----
function skillCap(id) { const s = SKILLS[id]; if (!s.j3) return s.max; return P.lv < s.lv3 ? 0 : Math.min(s.max, 10 + Math.max(0, Math.floor((P.lv - JOB3_LV) / 5))); }
function skillMp(s, lv) { return s.mp + Math.floor((lv - 1) * s.mp * (s.j3 ? 0.03 : 0.08)); }
function j3VMul() { return 1 + 0.9 * Math.max(0, Math.min(1, (P.lv - 100) / 100)); }   // 고유 장치 피해: 3차 스킬이 자라는 만큼 레벨로 자람
// 3차 전직한 캐릭터에게만 하드 이상 몬스터 HP 를 올림 (기획안 7-2). 무한 모드는 단계로 조절되므로 뺌
function j3MobHp(d) {
  if (!j3On() || d.pastme || (G.map && G.map.inf) || !loopIdx()) return 1;
  if (d.as || loopIdx() >= 2) return 1.7;   // v0.82: 1.9 · 1.95 → 1.7 (3차 26개 가운데 가장 덜 크는 직업의 성장폭 — 전직 뒤 2차 때보다 느려지지 않게)
  return 1.15 + 0.4 * Math.min(7, d.act || 0) / 7;
}

// ---- 능력치 · 피해에 끼어드는 곳 ----
function j3BuffMul(id) {   // 팔라딘: 오라 효과 배수
  if (!P || P.cls !== 'paladin' || !SKILLS[id] || SKILLS[id].kind !== 'aura') return 1;
  const S = PS.j3; return (1 + pv('pl_p_faith')) * (S && S.boost && S.boost.id === id ? 2 : 1);
}
function j3Recalc(d) { if (j3Is('vanguard') && PS.j3 && PS.j3.cls === 'vanguard') { const n = Math.floor(PS.j3.g); d.mspd += 0.03 * n; d.pen = Math.min(0.65, d.pen + 0.03 * n); } j3aRecalc(d); j3fRecalc(d); j3sRecalc(d); if (cvHas('wolf')) { d.mspd += 0.25; d.aspd += 0.25; } }
const J3_COUNTER = { kn_counter: 1, lc_riposte: 1, lc_v: 1 };
function j3DmgMul(mob, opts) {
  let k = mob.j3vuln > 0 ? 1.08 : 1; if (!j3On() || opts.ally) return k; if (jobRoot() === 'mage') return k * j3mDmg(mob, opts); if (jobRoot() === 'archer') return k * j3aDmg(mob, opts); if (jobRoot() === 'fighter') return k * j3fDmg(mob, opts); if (jobRoot() === 'assassin') return k * j3sDmg(mob, opts);
  const S = j3S(), c = P.cls;
  if (c === 'berserk') k *= 1 + 0.002 * S.g;
  else if (c === 'demonkn') { if (S.g >= 100) k *= 1.2; if (opts.sk && SKILLS[opts.sk] && SKILLS[opts.sk].hpc) k *= 1 + pv('dk_p_hunger'); }
  else if (c === 'lancer' && J3_COUNTER[opts.sk]) k *= (1 + 0.1 * (opts.j3n == null ? S.g : opts.j3n)) * (1 + pv('lc_p_repay'));
  return k;
}
function j3Heal(v) { if (PS.dead || PS.noHeal || v <= 0) return; P.hp = Math.min(P.d.maxHp, P.hp + v); }
function j3OnHit(mob, dmg, opts) {   // 때린 뒤: 게이지 · 흡혈. 한 번 쓴 공격(G.atkSeq)마다 한 번씩만 셈
  if (j3On() && jobRoot() === 'mage') { j3mOnHit(mob, dmg, opts); return; } if (j3Ar()) { j3aOnHit(mob, dmg, opts); return; } if (j3Fi()) { j3fOnHit(mob, dmg, opts); return; } if (j3Sh()) { j3sOnHit(mob, dmg, opts); if (opts.proj) j3sProjHit(mob, opts); return; }
  if (!j3On() || opts.dot || opts.ally || opts.clone) return;
  const S = j3S(), c = P.cls, first = S.hitSeq !== G.atkSeq; S.hitSeq = G.atkSeq; S.idle = 0;
  if (c === 'berserk') {
    if (first && opts.sk) j3Add(4);
    if (P.buffs.bz_sadism) { const v = Math.min(S.heal, dmg * 0.05); S.heal -= v; j3Heal(v); }
    if (first && opts.sk && SKILLS[opts.sk] && SKILLS[opts.sk].heavy && (mob.d.boss || mob.d.named)) j3Heal(P.d.maxHp * pv('bz_p_thirst'));
  } else if (c === 'demonkn') {
    if (opts.sk === 'dk_heart' && first) { const v = P.d.maxHp * 0.06; j3Heal(v); addText(PS.x, PS.y, '+' + Math.round(v), '#ff8fb0', true); }
    if (first && P.buffs.dk_demon) j3Heal(P.d.maxHp * 0.01);
  } else if (c === 'vanguard') { if (opts.sk === 'vg_charge' && first) j3Add(1); }
  else if (c === 'paladin') { if (first && opts.sk !== 'pl_judge') j3Add(1); }
}
function j3Kill(mob) { j3aKill(mob); j3fKill(mob); j3sKill(mob); if (j3Is('necromancer')) { ncDie(mob); return; } if (j3Is('berserk') && plv('bz_p_thirst')) j3Heal(P.d.maxHp * pv('bz_p_thirst')); }
function j3Taken(dmg, src) { if (j3Fi()) return j3fTaken(dmg, src); if (j3Sh()) return j3sTaken(dmg, src); if (j3On() && jobRoot() === 'mage') return j3mTaken(dmg); if (j3Ar()) return j3aTaken(dmg); if (j3Is('paladin')) return plImmTake(dmg, src); return P.buffs.bz_sadism ? Math.max(1, Math.round(dmg * 1.15)) : dmg; }
function j3Hurt(dmg, src) {   // 맞은 뒤
  if (!j3On() || PS.dead) return; const S = j3S(); if (j3Fi()) { j3fHurt(); return; }
  if (P.cls === 'berserk') { S.idle = 0; j3Add(dmg / P.d.maxHp * 200); }
  else if (P.cls === 'paladin' && !(S.refT > 0)) {
    const k = buffSum('reflect'); if (!k) return;
    let m = src && src.d && src.hp > 0 && !src.dead ? src : G.bossTarget && !G.bossTarget.dead ? G.bossTarget : null;
    if (!m) { let bs = 9; for (const o of G.mobs) { const q = Math.hypot(o.x - PS.x, o.y - PS.y); if (!o.dead && o.hp > 0 && q < bs) { bs = q; m = o; } } }
    if (!m) return; S.refT = 0.5; skPx('kn_pillar', m.x, m.y, { sc: 0.7 }); damageMob(m, k, { type: 'phys', sk: 'pl_judge', noKnock: true });
  }
}
function j3GuardK() { return P && P.cls === 'lancer' ? 1 - pv('lc_shield') : 1; }   // 대형 방패
function j3Guarded() {   // 방패 막기 성공 (연달아 맞는 피해는 0.15초에 한 번)
  if (!j3On()) return; const S = j3S();
  if (P.cls === 'paladin') { if (!(G.time - (S.blk == null ? -9 : S.blk) < 1)) { S.blk = G.time; j3Add(8); } }
  else if (P.cls === 'lancer') lcGain();
  if (P.cls === 'lancer' && PS.guardHold) { const perf = G.time - (PS.guardHold.up == null ? -9 : PS.guardHold.up) <= 0.2; j3Add(perf ? 2 : 1); if (perf) addText(PS.x, PS.y - 1.2, '완벽한 막기!', '#ffe27a', true); }
}
// ---- 랜서 (v0.83): 랜스 마스터리 · 차징 랜스 ----
const LC_NEED = [10, 20, 25], LC_PEN = [0, 0.2, 0.4, 0.55], LC_MUL = [0, 1, 2, 2.5], LC_COL = ['#9fd0ff', '#6fb4ff', '#c9a0ff', '#ffd84d'];
function lcCount() { return j3Is('lancer') ? j3S().chg || 0 : 0; }
function lcStage() { const n = lcCount(); return LC_NEED.filter(q => n >= q).length; }
function lcGain() {   // 막기 · 기본 공격 · 응수 · 방패 밀치기 한 번마다 1
  if (!j3Is('lancer') || !P.skills.lc_charge) return; const S = j3S(), o = lcStage(); S.chg = Math.min(LC_NEED[2], (S.chg || 0) + 1); const n = lcStage();
  if (n > o) { addText(PS.x, PS.y - 1.2, `차징 ${n}단계`, LC_COL[n], true); skRing('f_ring', PS.x, PS.y, 1 + 0.4 * n); sfx('buff'); }
}
function lcBasic(ang) {   // 기본 공격
  const lv = j3Is('lancer') ? P.skills.lc_master || 0 : 0; if (!lv) return false;
  const S = j3S(), s = SKILLS.lc_master, n = S.bas = (S.bas || 0) % 3 + 1, L = mobsInCone(s.r, s.arc, ang), big = n === 3;
  skPx(big ? 'lc_gold' : 'lc_thrust', PS.x, PS.y, { a: ang + [0, -0.22, 0.22, 0][n], rot: true, sc: fxScL('w_charge', ang, s.r + 0.3), h: 6 + n * 3, follow: true, spd: 1.4 }); addPx(big ? 'slash_gold' : 'slash', PS.x, PS.y, { a: ang, h: 2, sc: 1.25, follow: true }); sfx('swing');
  for (const m of L) damageMob(m, skillMult(s, lv), { crit: big }); if (L.length) lcGain(); return true;
}
// ---- 팔라딘 (v0.83): 불멸의 오라 실드 ----
const PL_LOCK = 5;   // 실드가 깨진 뒤 · 다시 채운 뒤 기다리는 시간
function plImmMax() { return P.d.maxHp * (0.5 + 0.02 * ((P.skills.pl_immortal || 1) - 1)) * (1 + pv('pl_p_faith')); }
function plImmTick(S, dt) {   // S.im = 실드(없으면 null: 처음이거나 깨짐)
  const on = !!P.buffs.pl_immortal, mx = plImmMax();
  if (on && S.im == null && !(G.time < S.imLock)) { S.im = mx; addText(PS.x, PS.y - 1, '불멸의 실드', '#fff2b0', true); }
  else if (on && !S.imOn && S.im != null && !(G.time < S.imRef)) { S.im += P.d.maxHp * (0.25 + 0.02 * ((P.skills.pl_immortal || 1) - 1)) * (1 + pv('pl_p_faith')); S.imRef = G.time + PL_LOCK; addText(PS.x, PS.y - 1, '실드 보충', '#fff2b0', true); }
  if (S.im != null) S.im = Math.min(mx, S.im + P.d.maxHp * 0.025 * j3BuffMul('pl_immortal') * dt); S.imOn = on;
}
function plImmTake(dmg, src) {   // 남은 피해. 0 = 다 막음
  const S = j3S(), b = P.buffs.pl_immortal; if (!b || !(S.im > 0)) return dmg; const v = Math.min(S.im, dmg); S.im -= v; dmg = Math.round(dmg - v); addText(PS.x, PS.y - 0.4, '실드 -' + Math.round(v), '#fff2b0');
  if (S.im < 1) { S.im = null; S.imLock = G.time + PL_LOCK; if (b.aura) { delete P.buffs.pl_immortal; S.imOn = false; const s = SKILLS.pl_immortal; PS.cds.pl_immortal = s.cd * 5; } recalc(); skPx('poof', PS.x, PS.y, { sc: 1 }); sfx('guard'); toast('♾️ 불멸의 실드가 깨졌다', 'warn', 1500); }
  if (dmg <= 0) j3Hurt(0, src); return dmg;
}
function j3Shield() { if (!P || !PS.j3) return 0; return j3Is('paladin') && P.buffs.pl_immortal ? PS.j3.im || 0 : 0; }   // HP 바에 겹쳐 그릴 실드
function j3Miracle() {   // 쓰러지는 순간: 「기적」이 켜져 있으면 한 번 버팀 (계약의 「죽음 유예」보다 먼저)
  if (!P.buffs.pl_miracle || !j3Is('paladin')) return false;
  delete P.buffs.pl_miracle; P.hp = Math.round(P.d.maxHp * 0.3); PS.j3inv = 2; PS.cc = null; PS.status = null; recalc();
  skPx('pl_revive', PS.x, PS.y, { follow: true, sc: 1.1 }); addText(PS.x, PS.y - 1, '기적!', '#fff2b0', true); sfx('revive'); toast('🕊️ 「기적」 — 빛이 쓰러지는 몸을 붙들었다', 'good', 2600); return true;
}

// ---- 흐르는 시간 ----
function j3Update(dt) {
  for (const k of ['j3inv', 'j3full', 'j3aegis', 'j3cd']) if (PS[k] > 0) PS[k] -= dt;
  for (const m of G.mobs) if (m.j3vuln > 0) m.j3vuln -= dt;
  if (!j3On()) { if (PS.j3) PS.j3 = null; return; }
  const S = j3S(), c = P.cls; S.idle += dt; if (S.refT > 0) S.refT -= dt;
  let rc = false;
  if (c === 'berserk') {
    if (P.buffs.bz_sadism) { S.g = 100; S.heal = Math.min(P.d.maxHp * 0.03, S.heal + P.d.maxHp * 0.03 * dt); S.v = true; }
    else if (S.v) { S.v = false; S.g = 0; }
    else if (S.mass > 0) S.mass -= dt; else if (S.idle > 5) S.g = Math.max(0, S.g - 4 * dt);
  } else if (c === 'destroyer') { if (S.g > 0) { S.dec = (S.dec || 0) + dt; if (S.dec >= 8) { S.dec = 0; S.g--; } } }
  else if (c === 'demonkn') {
    if (P.buffs.dk_demon) S.v = true;
    else if (S.v) { S.v = false; S.g = 0; const v = Math.min(P.d.maxHp * 0.15, Math.max(0, P.hp - P.d.maxHp * 0.1)); P.hp -= v; if (v >= 1) addText(PS.x, PS.y, '-' + Math.round(v), '#c23a7a'); }
  } else if (c === 'paladin') {
    if (Object.keys(P.buffs).some(k => P.buffs[k].aura)) j3Add(dt);
    if (S.boost) { S.boost.t -= dt; if (S.boost.t <= 0) { S.boost = null; rc = true; } }
  }
  for (const z of S.zones) {   // 축성 · 성역
    z.t -= dt; if (z.map !== G.map.id) z.t = 0; const inz = z.t > 0 && Math.hypot(PS.x - z.x, PS.y - z.y) <= z.r;
    if (z.k === 'conse') { if (inz) j3Heal(P.d.maxHp * 0.01 * dt); }
    else if (z.k === 'sanct') for (const a of J3_AURAS) { const b = P.buffs[a]; if (b && b.aura) continue; if (inz) { if (!b) rc = true; P.buffs[a] = { t: z.t + 0.1, max: z.max, zone: true }; } else if (b && b.zone) { delete P.buffs[a]; rc = true; } }
  }
  if (c === 'paladin') plImmTick(S, dt);
  S.zones = S.zones.filter(z => z.t > 0);
  if (jobRoot() === 'mage') j3mUpdate(dt); else if (jobRoot() === 'archer') j3aUpdate(dt); else if (jobRoot() === 'fighter') j3fUpdate(dt); else if (jobRoot() === 'assassin') j3sUpdate(dt);
  if (rc) recalc();
}
const J3_AURAS = ['kn_aura_war', 'kn_aura_iron', 'kn_aura_life', 'pl_judge', 'pl_immortal'];
function j3AuraOn(id) { if (!j3Is('paladin')) return; const S = j3S(); if (id === 'pl_immortal') plImmTick(S, 0); if (S.g >= 10) { S.g -= 10; S.boost = { id, t: 3 }; addText(PS.x, PS.y - 1, '오라 2배!', '#ffe27a', true); recalc(); } }

// ---- 스킬 ----
// v0.86 전사 계열 · v0.88 마법사 계열 · v0.90 궁수 계열 · v0.96 투사 계열 궁극기 · V 소리 (사운드 요청서 J3-1 ~ J3-4). 아직 못 불러왔으면 예전 소리
const J3_SFX = ['bz_ult', 'bz_v', 'ds_ult', 'ds_v', 'dk_ult', 'dk_v', 'vg_ult', 'vg_v', 'lc_ult', 'lc_v', 'pl_ult', 'pl_v',
  'sc_ult', 'sc_v', 'bm_ult', 'bm_v', 'nc_ult', 'nc_v', 'nc_raise', 'cv_ult', 'cv_v',
  'se_ult', 'se_v', 'se_hawk', 'de_ult', 'de_v', 'wm_ult', 'wm_swap', 'sf_ult', 'sf_reload', 'mc_ult', 'mc_v', 'mc_build', 'ln_ult', 'ln_v', 'ln_over',
  'sr_ult', 'sr_v', 'sr_claw', 'df_ult', 'df_nova', 'df_v', 'if_ult', 'if_v', 'if_bell', 'vj_ult', 'vj_v', 'vj_repel', 'kg_ult', 'kg_v', 'kg_stand', 'ip_ult', 'ip_v', 'ip_seal',
  'ph_ult', 'ph_v', 'ph_steal', 'gb_ult', 'gb_v', 'gb_jackpot', 'gb_coin', 'rp_ult', 'rp_v', 'rp_hook', 'rp_omen', 'vn_ult', 'vn_v', 'vn_mist'].map(n => 'j3_' + n);
for (const n of J3_SFX) if (!SFX_FILES.includes(n)) SFX_FILES.push(n);
function j3Sfx(n, ...fb) { if (SFXBUF['sfx_j3_' + n]) sfx('j3_' + n); else fb.forEach(f => sfx(f)); }
function j3Pre(id, s) { if (s.kind === 'always') { toast(`${s.icon} ${s.name}은(는) 늘 적용되는 스킬입니다`, 'warn', 1500); return false; } if (id === 'lc_charge' && lcStage() < 1) { if (!(typeof IA !== 'undefined' && IA.on)) { toast(`🔱 차징 랜스 — 기운 10회부터 쓸 수 있습니다 (지금 ${lcCount()})`, 'warn', 1300); sfx('nope'); } return false; } return j3Sh() ? j3sPre(id, s) : j3Ar() ? j3aPre(id, s) : j3mPre(id, s); }
function j3PayHp(pct) { const v = Math.min(P.d.maxHp * pct, Math.max(0, P.hp - P.d.maxHp * 0.1)); if (v >= 1) { P.hp -= v; addText(PS.x, PS.y, '-' + Math.round(v), '#c23a7a'); } return v / P.d.maxHp; }
function j3LineHits(x0, y0, ang, L, w) {
  const out = []; for (const m of G.mobs) { if (m.dead) continue; const rx = m.x - x0, ry = m.y - y0, al = rx * Math.cos(ang) + ry * Math.sin(ang); if (al < -0.4 || al > L + mobHurt(m) || Math.abs(-rx * Math.sin(ang) + ry * Math.cos(ang)) >= w / 2 + mobHurt(m)) continue; out.push({ m, al }); } return out;
}
function j3Aim() {   // 따라가며 베는 스킬: 커서 쪽 (무한 모드 자동전투면 가장 가까운 적)
  if (typeof IA !== 'undefined' && IA.on && G.map && G.map.inf) { let b = null, bs = 9; for (const m of G.mobs) { const q = Math.hypot(m.x - PS.x, m.y - PS.y); if (!m.dead && m.hp > 0 && q < bs) { bs = q; b = m; } } if (b) return Math.atan2(b.y - PS.y, b.x - PS.x); }
  return aimAngle();
}
function j3Spot(range) { const w = aimPoint(); let dx = w.x - PS.x, dy = w.y - PS.y; const d = Math.hypot(dx, dy); if (d > range) { dx *= range / d; dy *= range / d; } return [PS.x + dx, PS.y + dy]; }
function j3Step(ang, dist, fn) { for (let i = 0; i < Math.round(dist / 0.15); i++) { const ox = PS.x, oy = PS.y; tryMove(PS, Math.cos(ang) * 0.15, Math.sin(ang) * 0.15, PLAYER_R); if (ox === PS.x && oy === PS.y) break; if (fn) fn(); } }
function j3Later(t, fn) { G.delayed.push({ t, fn: () => { if (!PS.dead) fn(); } }); }
// 디스트로이어 망치: 균열이 3이면 충격파를 한 번 더 붙이고, 아니면 하나 쌓음
function j3Crack(x, y, r, total, t) {
  const S = j3S(); S.dec = 0;
  if (S.g >= 3) { S.g = 1; j3Later(t, () => { j3Shock(x == null ? PS.x : x, y == null ? PS.y : y, r * 1.25, total * 0.5 * (1 + pv('ds_p_ground'))); }); }
  else j3Later(t, () => j3Add(1));
}
function j3Shock(x, y, r, mult) { skRing('ds_ring', x, y, r); skRing('ds_slam', x, y, r * 0.8); G.shake = Math.max(G.shake, 6); sfx('boom'); for (const m of mobsAround(x, y, r)) damageMob(m, mult, { type: 'phys', sk: 'ds_shock' }); }
// castSkill 이 부름: null = 여기서 다 함 · { s, mult } = 값만 바꾸고 원래 처리로
function j3Cast(id, s, lv, ang, mult) {
  const S = j3S(), c = P.cls, type = 'phys', mul = v => mult * (v || 1);
  if (s.armor) PS.armorT = Math.max(PS.armorT || 0, s.armor);
  if (c === 'demonkn') {
    if (s.hpc) j3Add(j3PayHp(s.hpc) * 300);
    if (P.buffs.dk_demon && s.kind !== 'buff') { s = Object.assign({}, s); for (const k of ['r', 'len', 'dist', 'size', 'w']) if (s[k]) s[k] *= 1.3; if (s.speed) s.speed *= 1.2; }
  }
  if (jobRoot() === 'mage') return j3mCast(id, s, lv, ang, mult); if (jobRoot() === 'archer') return j3aCast(id, s, lv, ang, mult); if (jobRoot() === 'fighter') return j3fCast(id, s, lv, ang, mult); if (jobRoot() === 'assassin') return j3sCast(id, s, lv, ang, mult);
  switch (id) {
    // ---- 광전사 ----
    case 'bz_rage': j3Add(30); return { s, mult };
    case 'bz_price': { const miss = 1 - P.hp / P.d.maxHp; j3Add(j3PayHp(0.08) * 200); return { s, mult: mul(1 + Math.min(1, miss / 0.8)) }; }
    case 'bz_massacre':
      S.mass = 4.2; PS.swing = Math.max(PS.swing, 0.4); j3Sfx('bz_ult');
      for (let i = 0; i < s.hits; i++) j3Later(i * s.gap, () => { const a = j3Aim(); PS.face = a; PS.swing = 0.3; j3Fx(id, s, a, { i }); for (const m of mobsInCone(s.r, s.arc, a)) damageMob(m, mult, { type, sk: id, noKnock: true }); sfx('swing'); }); return null;
    // ---- 디스트로이어 ----
    case 'ds_hammer': { const k = P.buffs.ds_weight ? 1.2 : 1, [x, y] = j3Spot(s.range), r = s.r * k; PS.swing = 0.4; PS.atkT = Math.max(PS.atkT, 0.45); addFx({ k: 'mark', x, y, r, col: '#ffb35c', max: 0.28 });
      j3Later(0.26, () => { j3Fx(id, s, ang, { x, y, r }); G.shake = Math.max(G.shake, 4); sfx('boom'); for (const m of mobsAround(x, y, r)) damageMob(m, mult, { type, sk: id, stun: 0.3 }); }); j3Crack(x, y, r, mult, 0.5); return null; }
    case 'ds_fissure': { const k = P.buffs.ds_weight ? 1.2 : 1, x0 = PS.x, y0 = PS.y, L = s.len * k, w = s.w * k;
      for (let i = 0; i < s.hits; i++) j3Later(0.1 + i * s.gap, () => { j3Fx(id, s, ang, { x: x0, y: y0, L, i }); G.shake = Math.max(G.shake, 3); if (i % 2 === 0) sfx('boom'); for (const { m } of j3LineHits(x0, y0, ang, L, w)) damageMob(m, mult, { type, sk: id, noKnock: true }); });
      j3Crack(x0 + Math.cos(ang) * L * 0.6, y0 + Math.sin(ang) * L * 0.6, 3 * k, mult * s.hits, 0.1 + s.hits * s.gap + 0.1); return null; }
    case 'ds_whirl': { const r = s.r * (P.buffs.ds_weight ? 1.2 : 1); PS.swing = s.hits * s.gap;
      for (let i = 0; i < s.hits; i++) j3Later(i * s.gap, () => { j3Fx(id, s, ang, { r, i }); sfx('whoosh'); for (const m of mobsAround(PS.x, PS.y, r)) { damageMob(m, mult, { type, sk: id, noKnock: true }); if (!m.dead && !m.d.boss && !m.d.named) { const a = Math.atan2(PS.y - m.y, PS.x - m.x), q = Math.min(0.9, Math.max(0, Math.hypot(PS.x - m.x, PS.y - m.y) - 1)); tryMove(m, Math.cos(a) * q, Math.sin(a) * q, mobRadius(m) * 0.6); } } });
      j3Crack(null, null, r, mult * s.hits, s.hits * s.gap + 0.1); return null; }
    case 'ds_mjolnir': { const k = P.buffs.ds_weight ? 1.2 : 1, [x, y] = j3Spot(s.range); addFx({ k: 'mark', x, y, r: s.r * 0.8 * k, col: '#ffe066', max: 0.4 });
      for (let i = 0; i < s.ticks; i++) { const r = s.r * [0.8, 0.88, 1.15][i] * k; j3Later(Math.max(0, 0.35 + i * s.gap - 0.12), () => j3Fx(id, s, ang, { x, y, r, i })); j3Later(0.35 + i * s.gap, () => { G.shake = Math.max(G.shake, 6 + i * 3); j3Sfx('ds_ult', 'boom', 'zap'); for (const m of mobsAround(x, y, r)) damageMob(m, mult, { type, sk: id, stun: i === 2 ? 1 : 0, noKnock: true }); }); }
      j3Crack(x, y, s.r * k, mult * s.ticks, 0.5 + s.ticks * s.gap); return null; }
    // ---- 데몬나이트 ----
    case 'dk_wave': return S.g >= 50 ? { s: Object.assign({}, s, { count: 4, spread: 34 }), mult } : { s, mult };
    case 'dk_pact': { const v = P.hp * 0.2; P.hp -= v; j3Add(v / P.d.maxHp * 100); addText(PS.x, PS.y, '-' + Math.round(v), '#c23a7a'); return { s, mult }; }
    case 'dk_shadow': j3Sfx('dk_ult'); return { s, mult };
    case 'dk_burst': { const k = 1 + 0.5 * S.g / 100; S.g *= 0.5; return { s, mult: mul(k) }; }
    // ---- 뱅가드 ----
    case 'vg_combo': { const L = s.len * (P.buffs.vg_one ? 1.25 : 1); let tip = false;
      for (let i = 0; i < s.hits; i++) j3Later(i * s.gap, () => { const a = PS.face; j3Fx(id, s, a, { L, i }); sfx('whoosh'); for (const { m, al } of j3LineHits(PS.x, PS.y, a, L, s.w)) { const t = al >= L - 1; if (t && !tip) { tip = true; j3Add(1); } damageMob(m, mul(t ? 1 + s.tip + pv('vg_p_long') : 1), { type, sk: id, noKnock: i < s.hits - 1 }); } }); return null; }
    case 'vg_rain': j3Sfx('vg_ult'); return { s, mult };
    case 'vg_one': delete P.buffs.sb_awaken; return { s, mult };
    case 'sb_awaken': delete P.buffs.vg_one; return { s, mult };
    // ---- 랜서 ----
    case 'lc_charge': { const n = lcStage(), L = j3LineHits(PS.x, PS.y, ang, s.len, s.w); S.chg = 0; PS.armorT = Math.max(PS.armorT || 0, 0.4); j3Fx(id, s, ang, { n }); G.shake = Math.max(G.shake, 3 + n * 2); sfx('whoosh'); sfx(n > 1 ? 'boom' : 'counter'); addText(PS.x, PS.y - 1.2, `차징 랜스 ${n}단계`, LC_COL[n], true);
      for (const { m } of L) damageMob(m, mult * LC_MUL[n], { type, sk: id, penMul: LC_PEN[n], crit: n === 3 }); return null; }
    case 'lc_riposte': { const L = j3LineHits(PS.x, PS.y, ang, s.r, s.w); if (L.length) lcGain(); j3Fx(id, s, ang); G.shake = Math.max(G.shake, 3); sfx('counter'); for (const { m } of L) damageMob(m, mult, { type, sk: id }); return null; }   // 반격 시간(counterT)을 쓰지 않음 → 이어서 「반격」
    case 'lc_push': { j3Fx(id, s, ang); sfx('guard'); const L = mobsInCone(s.r, s.arc, ang); if (L.length) lcGain(); for (const m of L) { damageMob(m, mult, { type, sk: id, stun: 0.8 }); if (m.dead) continue; if (m.d.boss || m.d.named) m.j3vuln = 3; else { const a = Math.atan2(m.y - PS.y, m.x - PS.x); for (let i = 0; i < 8; i++) tryMove(m, Math.cos(a) * 0.2, Math.sin(a) * 0.2, mobRadius(m) * 0.6); } } return null; }
    case 'lc_aegis': { const sx = PS.x, sy = PS.y, hit = new Set(); PS.j3full = 0.9; PS.airArmorT = 0.9; const ap = aimPoint(), run = Math.max(3, Math.min(s.dist, Math.hypot(ap.x - PS.x, ap.y - PS.y))); j3Step(ang, run, () => { for (const m of mobsAround(PS.x, PS.y, 1.2)) if (!hit.has(m)) { hit.add(m); damageMob(m, mult, { type, sk: id }); } }); j3Fx(id, s, ang, { sx, sy }); j3Sfx('lc_ult', 'dash');
      j3Later(0.22, () => { G.shake = Math.max(G.shake, 8); sfx('boom'); for (const m of mobsAround(PS.x, PS.y, s.blast)) damageMob(m, mult, { type, sk: id, stun: 1 }); }); PS.j3aegis = 5.9; return null; }
    // ---- 팔라딘 ----
    case 'pl_strike': { const full = PS.cds[id]; PS.swing = Math.max(PS.swing, s.hits * s.gap); j3Fx(id, s, ang);
      for (let i = 0; i < s.hits; i++) j3Later(i * s.gap, () => { const a = j3Aim(); PS.face = a; PS.swing = Math.max(PS.swing, 0.2); let cr = false; for (const m of mobsInCone(s.r, s.arc, a)) { const o = { type, sk: id, noKnock: i < s.hits - 1 }; damageMob(m, mult, o); if (o.cr) cr = true; } sfx('swing'); if (cr) PS.cds[id] = Math.max(0, (PS.cds[id] || 0) - full * 0.08); }); return null; }   // v0.83 치명타가 난 타수마다 재사용 −8%
    case 'pl_conse': { const [x, y] = j3Spot(s.range), T = s.ticks * s.gap; S.zones.push({ k: 'conse', x, y, r: s.r, t: T, max: T, map: G.map.id }); j3Fx(id, s, ang, { x, y });
      for (let i = 0; i < s.ticks; i++) j3Later(0.15 + i * s.gap, () => { for (const m of mobsAround(x, y, s.r)) damageMob(m, mult, { type, sk: id, noKnock: true }); }); sfx('magic'); return null; }
    case 'pl_miracle': P.buffs[id] = { t: s.dur, max: s.dur }; G.shake = Math.max(G.shake, 5); toast('🕊️ 「기적」 — 12초', 'good'); j3Sfx('pl_ult', 'heal'); return { s, mult };
  }
  return { s, mult };
}

// ---- 고유 장치 (V) ----
function j3Identity() {
  if (!P || !G.running || PS.dead || ccLocked() || UI.blocking()) return;
  if (!j3On()) return; const S = j3S(), D = J3_ID[P.cls];
  if (P.cls === 'converge') { if (!(PS.j3cd > 0)) cvFuse(); return; }
  if (j3Ar() && j3aTap() || j3Fi() && j3fTap() || j3Sh() && j3sTap()) return;
  if (PS.j3cd > 0) { toast(`${D.icon} ${D.v} 재사용 대기 ${PS.j3cd.toFixed(1)}초`, 'warn', 900); return; }
  if (S.g < D.need || S.v) { if (!S.v) { toast(`${D.icon} ${D.v} — ${D.name} ${D.need} 필요 (지금 ${Math.floor(S.g)})`, 'warn', 1200); sfx('nope'); } return; }
  G.atkSeq = (G.atkSeq || 0) + 1; PS.j3cd = D.cd; const ang = aimAngle(), k = j3VMul(), x = PS.x, y = PS.y; PS.face = ang; PS.swing = 0.3;
  if (jobRoot() === 'mage') { j3mIdentity(S, k, ang, x, y); return; } if (jobRoot() === 'archer') { j3aIdentity(S, k, ang, x, y); return; } if (jobRoot() === 'fighter') { j3fIdentity(S, k, ang, x, y); return; } if (jobRoot() === 'assassin') { j3sIdentity(S, k, ang, x, y); return; }
  switch (P.cls) {
    case 'berserk': P.buffs.bz_sadism = { t: 8, max: 8 }; S.heal = 0; S.v = true; recalc(); skPx('bz_burst', x, y, { sc: 1.1 }); skPx('bz_rage', x, y, { follow: true }); j3Sfx('bz_v', 'enrage'); G.shake = Math.max(G.shake, 5); break;
    case 'demonkn': P.buffs.dk_demon = { t: 10, max: 10 }; S.v = true; recalc(); skPx('dk_burst', x, y, { sc: 0.9, spd: 2 }); j3Sfx('dk_v', 'enrage'); G.shake = Math.max(G.shake, 6); break;
    case 'destroyer': S.g = 0; j3Fx('ds_v', null, ang, { r: 5 }); G.shake = 8; j3Sfx('ds_v', 'eruption'); for (const m of mobsAround(x, y, 5)) damageMob(m, 10 * k * (1 + pv('ds_p_ground')), { type: 'phys', sk: 'ds_v', stun: 1.2 }); break;
    case 'vanguard': { S.g = 0; PS.j3inv = 0.5; const hit = new Set(); j3Step(ang, 10, () => { for (const m of mobsAround(PS.x, PS.y, 1.2)) if (!hit.has(m)) { hit.add(m); damageMob(m, 12 * k, { type: 'phys', sk: 'vg_v' }); } }); recalc(); j3Fx('vg_v', null, ang, { sx: x, sy: y }); j3Sfx('vg_v', 'dash'); G.shake = Math.max(G.shake, 5); break; }
    case 'lancer': { const n = Math.floor(S.g); S.g = 0; PS.j3full = 0.7; PS.armorT = Math.max(PS.armorT || 0, 0.7); PS.guardT = Math.max(PS.guardT || 0, 0.7); const hit = new Set(); j3Step(ang, 8, () => { for (const m of mobsAround(PS.x, PS.y, 1.2)) if (!hit.has(m)) { hit.add(m); damageMob(m, 4 * n * k, { type: 'phys', sk: 'lc_v', j3n: n }); } }); j3Fx('lc_v', null, ang, { sx: x, sy: y }); j3Sfx('lc_v', 'dash', 'guard'); G.shake = Math.max(G.shake, 5); break; }
    case 'paladin': S.g = 0; S.zones.push({ k: 'sanct', x, y, r: 4, t: 8, max: 8, map: G.map.id }); skRing('pl_ring', x, y, 4); skPx('kn_pillar', x, y, { sc: 1.1 }); j3Sfx('pl_v', 'revive'); toast('☀️ 성역 — 다섯 오라가 모두 켜졌다', 'good', 2000); break;
  }
}
function j3AutoGuard(A) {   // 자동전투: 방패 3차 직업은 맞기 직전에 방패를 듦 (게이지 모으기)
  if (!j3On() || CLASSES[P.cls].parent !== 'knight' || PS.guardT > 0 || PS.guardHold) return false;
  const hot = hotAll(), i = hot.findIndex((id, k) => id && A.sk[k] && SKILLS[id].kind === 'guard' && !((PS.cds[id] || 0) > 0)); if (i < 0) return false;
  if (!G.mobs.some(m => !m.dead && m.wind > 0.03 && m.wind < 0.2 && Math.hypot(m.x - PS.x, m.y - PS.y) < 3 + mobRadius(m))) return false;
  castSkill(hotSlot(i)); return true;
}
function j3Auto(m, isBoss, d) {   // 무한 모드 자동전투: 써도 될 때 V 를 씀
  if (!j3On() || PS.j3cd > 0) return false; const S = j3S(), D = J3_ID[P.cls]; if (S.g < D.need || S.v) return false;
  const ok = { berserk: isBoss, demonkn: isBoss && P.hp > P.d.maxHp * 0.5, destroyer: d < 4.5, vanguard: d < 8, lancer: S.g >= 3 && d < 7, paladin: d < 4, sorceress: true, battlemage: d < 2.8, necromancer: S.g >= (isBoss ? 8 : 11) && d < 7, converge: !S.fuse && S.g >= 60 && !P.buffs.cv_one && cvSpirits().length > 0 }[P.cls] || (j3Ar() && j3aAuto(m, isBoss, d)) || (j3Fi() && j3fAuto(m, isBoss, d)) || (j3Sh() && j3sAuto(m, isBoss, d)); if (!ok) return false;
  iaAimAt(m.x, m.y, () => j3Identity()); return true;
}

// ---- 그림 (시트는 art/fx/make_fx.py) ----
function j3Fx(id, s, ang, o) {
  o = o || {}; const x = PS.x, y = PS.y, dx = Math.cos(ang), dy = Math.sin(ang), flip = i => i % 2 ? Math.PI * 0.75 : null;
  const L1 = (k, sx, sy, a, len, q) => skPx(k, sx, sy, Object.assign({ a, rot: true, sc: fxScL('w_charge', a, len), h: 6 }, q || {}));
  switch (id) {
    case 'bz_flurry': for (let i = 0; i < s.hits; i++) skLater(i * s.gap, () => skPx(id, PS.x, PS.y, { a: PS.face + (i % 2 ? 0.35 : -0.35), sc: 1.25 + 0.08 * i, follow: true, h: 2 + i * 4 })); break;
    case 'bz_leap': skPx('poof_dark', o.sx, o.sy, { sc: 0.8 }); skRing('ds_slam', x, y, s.r, { al: 0.9 }); skRing('bz_ring', x, y, s.r); G.shake = Math.max(G.shake, 5); break;
    case 'bz_price': skPx('bz_price', x, y, { a: ang, sc: Math.max(1.5, fxScL('gs_cleave', ang, s.r)) }); skPx('bz_burst', x, y, { sc: 0.6 }); break;
    case 'bz_massacre': skPx(o.i % 3 === 2 ? 'bz_price' : 'bz_flurry', x, y, { a: ang + (o.i % 2 ? 0.4 : -0.4), sc: o.i % 3 === 2 ? 1.35 : 1.55, spd: 1.3, follow: true, h: 2 + (o.i % 3) * 6 }); if (o.i % 3 === 0) skRing('bz_ring', x, y, s.r, { follow: true }); break;
    case 'ds_hammer': skRing('ds_slam', o.x, o.y, o.r); skRing('ds_ring', o.x, o.y, o.r); skPx('ds_hammer', o.x - dx * 0.8, o.y - dy * 0.8, { a: ang, sc: 1.15 }); break;
    case 'ds_fissure': { const n = 4; for (let j = 0; j < n; j++) { const r = o.L * (j + 0.7) / n; if (j > o.i + 1) continue; skPx('ds_spike', o.x + dx * r + dy * 0.3 * (o.i % 2 ? 1 : -1), o.y + dy * r - dx * 0.3 * (o.i % 2 ? 1 : -1), { sc: 0.55 + 0.1 * ((o.i + j) % 3), a: flip(o.i + j), max: 0.9 }); } break; }
    case 'ds_whirl': skRing('ds_whirl', x, y, o.r, { h: 4 + (o.i % 2) * 8, follow: true, a: flip(o.i) }); if (o.i % 2 === 0) skRing('ds_ring', x, y, o.r); break;
    case 'ds_mjolnir': skPx('ds_bolt', o.x, o.y, { sc: 1.2 + 0.35 * o.i, a: flip(o.i) }); skRing('ds_slam', o.x, o.y, o.r); if (o.i === 2) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; skPx('ds_bolt', o.x + Math.cos(a) * o.r * 0.6, o.y + Math.sin(a) * o.r * 0.6, { sc: 0.7, a: flip(i) }); } break;
    case 'ds_v': skRing('ds_slam', x, y, o.r); skRing('ds_ring', x, y, o.r); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = o.r * (i % 2 ? 0.85 : 0.55); skLater((i % 3) * 0.05, () => skPx('ds_spike', x + Math.cos(a) * r, y + Math.sin(a) * r, { sc: i % 2 ? 0.7 : 0.9, a: flip(i) })); } break;
    case 'dk_wave': skPx('dk_cut', x, y, { a: ang, sc: 1.1, follow: true }); break;
    case 'dk_heart': L1('dk_heart', x, y, ang, s.len); skLater(0.06, () => L1('dk_heart', x, y, ang, s.len * 0.75, { h: 15, al: 0.7 })); skPx('dk_cut', x + dx * 1.2, y + dy * 1.2, { a: ang, sc: 0.9 }); break;
    case 'dk_burst': skRing('dk_burst', x, y, s.r, { spd: 2 }); break;
    case 'dk_shadow': skPx('dk_eclipse', x - dx * 0.6, y - dy * 0.6, { loop: true, max: s.hits * s.gap + 0.4, sc: 1.5, h: 46, al: 0.8, follow: true }); for (let i = 0; i < s.hits; i++) skLater(i * s.gap, () => { skPx('dk_reap', PS.x, PS.y, { a: PS.face + (i % 2 ? 0.3 : -0.3), sc: Math.max(2.1, fxScL('gs_cleave', PS.face, s.r)) * (0.9 + 0.05 * i), h: 4 + (i % 2) * 14, follow: true }); G.shake = Math.max(G.shake, 4); }); break;
    case 'vg_combo': L1('vg_thrust', x, y, ang + (o.i - 1) * 0.08, o.L + 0.3, { h: [4, 16, 9][o.i], spd: 1.2 }); break;
    case 'vg_charge': case 'vg_v': case 'lc_v': case 'lc_aegis': { const L = Math.max(1.5, Math.hypot(x - o.sx, y - o.sy)), k = id[0] === 'v' ? 'vg_thrust' : 'lc_thrust'; L1(k, o.sx, o.sy, ang, L + 0.8); L1(k, o.sx, o.sy, ang, L * 0.85, { h: 16, al: 0.75 });
      if (id === 'vg_v') { skPx('vg_star', x, y, { sc: 1.3 }); for (let i = 1; i < 4; i++) skLater(i * 0.04, () => skPx('vg_star', o.sx + dx * L * i / 4, o.sy + dy * L * i / 4, { sc: 0.8 })); }
      if (id[0] === 'l') skPx('kn_block', x, y, { a: ang, sc: 1.3, follow: true });
      if (id === 'lc_aegis') skLater(0.18, () => { skPx('lc_pillar', PS.x, PS.y, { sc: 1.35 }); skRing('pl_ring', PS.x, PS.y, s.blast); }); else skRing('f_ring', x, y, 1.8); break; }
    case 'lc_charge': { const k = o.n > 1 ? 'lc_gold' : 'lc_thrust', px = -dy * s.w * 0.27, py = dx * s.w * 0.27; for (const q of [0, 1, -1]) skLater(Math.abs(q) * 0.05, () => L1(k, x + px * q, y + py * q, ang, s.len + 0.3, { h: 8, al: q ? 0.75 : 1 })); if (o.n > 1) skLater(0.05, () => L1(k, x, y, ang, s.len, { h: 20, al: 0.7 })); if (o.n > 2) skLater(0.08, () => skPx('lc_pillar', x + dx * s.len * 0.6, y + dy * s.len * 0.6, { sc: 1.2 })); skRing('f_ring', x + dx, y + dy, 1.4 + 0.4 * o.n); break; }
    case 'lc_riposte': L1('lc_gold', x, y, ang, s.r + 0.3, { h: 8 }); skLater(0.05, () => L1('lc_gold', x, y, ang, s.r * 0.8, { h: 18, al: 0.7 })); skPx('kn_counter', x + dx * 0.9, y + dy * 0.9, { sc: 1.1 }); break;
    case 'lc_push': skPx('kn_block', x, y, { a: ang, sc: 1.7, follow: true }); skPx('lc_push', x + dx * 0.4, y + dy * 0.4, { a: ang, sc: 1.2 }); skRing('f_ring', x + dx, y + dy, 2.2); break;
    case 'pl_strike': for (let i = 0; i < s.hits; i++) skLater(i * s.gap, () => skPx('pl_strike', PS.x, PS.y, { a: PS.face + (i % 2 ? 0.3 : -0.3) * (1 - 0.12 * i), sc: 1.4 + 0.05 * i, follow: true, spd: 1.3, h: 2 + (i % 3) * 8 })); skLater(s.hits * s.gap, () => skPx('kn_pillar', PS.x + Math.cos(PS.face) * s.r * 0.6, PS.y + Math.sin(PS.face) * s.r * 0.6, { sc: 0.65 })); break;
    case 'pl_conse': skRing('pl_ring', o.x, o.y, s.r); skPx('kn_pillar', o.x, o.y, { sc: 0.9 }); break;
    case 'pl_miracle': skRing('pl_ring', x, y, s.r); skPx('pl_feather', x, y, { sc: 1.4, follow: true }); skPx('lc_pillar', x, y, { sc: 1.1 }); break;
    default: if (s && (s.kind === 'buff' || s.kind === 'aura')) skPx(j3fFx(id) || j3sFx(id) || (FX_ART[id] ? id : 'buff'), x, y, { follow: true });
  }
}
function j3RainFx(id, s, tx, ty, i) {   // 천 갈래 창: 한 자루씩 흩어져 꽂힘
  if (id !== 'vg_rain') return; const a = i * 2.4, r = i === s.ticks - 1 ? 0 : s.r * (0.3 + 0.55 * ((i * 7) % 5) / 4); skPx('vg_fall', tx + Math.cos(a) * r, ty + Math.sin(a) * r, { sc: 1.15, a: i % 2 ? Math.PI * 0.75 : null }); if (i % 4 === 0) skRing('f_ring', tx, ty, s.r * 0.8);
}
// 직업마다 쓰는 시트 (skFxKeys 가 읽어 미리 불러옴)
const J3_FX = {
  berserk: ['bz_flurry', 'bz_price', 'bz_ring', 'bz_burst', 'bz_flame', 'bz_rage', 'ds_slam', 'poof_dark', 'h_fire', 'h_blunt'],
  destroyer: ['ds_hammer', 'ds_slam', 'ds_ring', 'ds_spike', 'ds_whirl', 'ds_bolt', 'ds_weight', 'h_blunt', 'h_zap'],
  demonkn: ['dk_cut', 'dk_wave', 'dk_heart', 'dk_burst', 'dk_reap', 'dk_eclipse', 'dk_flame', 'dk_pact', 'h_cursed', 'h_dark'],
  vanguard: ['vg_thrust', 'vg_star', 'vg_throw', 'vg_fall', 'vg_one', 'h_dark'],
  lancer: ['lc_thrust', 'lc_gold', 'lc_push', 'lc_pillar', 'pl_ring', 'kn_block', 'kn_counter', 'h_holy', 'h_blunt'],
  paladin: ['pl_strike', 'pl_ring', 'pl_floor', 'pl_feather', 'pl_revive', 'pl_judge', 'pl_immortal', 'kn_pillar', 'lc_pillar', 'h_holy', 'h_gold', 'kn_floor_war', 'kn_floor_iron', 'kn_floor_life'],
};
function j3HasArt() { return !!HERO_ART[P.cls + '_' + (P.gender === 'f' ? 'f' : 'm') + '_idle_front']; }
function j3DrawFloor() {
  if (!j3On() || PS.dead) return; const S = j3S();
  if (jobRoot() === 'mage') j3mFloor(); else if (jobRoot() === 'archer') j3aFloor(); else if (jobRoot() === 'fighter') j3fFloor(); else if (jobRoot() === 'assassin') j3sFloor(); else for (const z of S.zones) drawPx({ key: 'pl_floor', x: z.x, y: z.y, t: G.time, max: 1e9, loop: true, sc: fxScR('kn_floor_war', z.r), al: Math.min(1, z.t) * (z.k === 'sanct' ? 0.95 : 0.8) });
  if (P.buffs.pl_judge && P.buffs.pl_judge.aura || P.buffs.pl_immortal && P.buffs.pl_immortal.aura) drawPx({ key: 'pl_floor', x: PS.x, y: PS.y, t: G.time, max: 1e9, loop: true, sc: 0.95, al: 0.45 });
  // 3차 원화가 오기 전: 2차 모습 뒤에 직업 색 빛
  const [sx, sy] = W2S(PS.x, PS.y), k = fxCs(), hot = j3Hot(S) || S.v || !!S.fuse, col = CLASSES[P.cls].color;
  if (j3HasArt() && !hot && !S.v) return;
  ctx.save(); screenTransform(); const R = (hot ? 52 : 40) * k * (1 + 0.05 * Math.sin(G.time * 3)), g = ctx.createRadialGradient(sx, sy - 24 * k, 4, sx, sy - 24 * k, R); g.addColorStop(0, col + (S.v ? 'cc' : hot ? 'aa' : '77')); g.addColorStop(0.55, col + '40'); g.addColorStop(1, col + '00'); ctx.fillStyle = g; ctx.fillRect(sx - R, sy - 24 * k - R, R * 2, R * 2); ctx.restore();
}
function j3DrawBody() {
  if (!j3On() || PS.dead) return; const S = j3S(); if (jobRoot() === 'mage') { j3mBody(); return; } if (jobRoot() === 'archer') { j3aBody(); return; } if (jobRoot() === 'fighter') { j3fBody(); return; } if (jobRoot() === 'assassin') { j3sBody(); return; }
  if (P.cls === 'lancer' && P.skills.lc_charge) {   // 차징 랜스: 발밑 세 칸 게이지
    const [sx, sy] = W2S(PS.x, PS.y), k = fxCs(), n = lcCount(), st = lcStage(), w = 46 * k, x0 = sx - w / 2, y0 = sy + 13 * k, h = 4 * k; ctx.save(); screenTransform(); ctx.fillStyle = 'rgba(8,12,24,.65)'; ctx.fillRect(x0 - 1, y0 - 1, w + 2, h + 2); ctx.fillStyle = LC_COL[st]; ctx.fillRect(x0, y0, w * n / LC_NEED[2], h); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (const q of [0.4, 0.8]) ctx.fillRect(x0 + w * q - 0.5, y0, 1, h); ctx.restore();
    if (st) drawPx({ key: 'kn_guard', x: PS.x, y: PS.y, t: G.time, max: 1e9, loop: true, sc: 0.75 + 0.08 * st, al: 0.14 * st });
  }
  if (P.buffs.dk_demon) drawPx({ key: 'dk_flame', x: PS.x, y: PS.y, t: G.time, max: 1e9, loop: true, sc: 1.05, al: 0.6 });
  if (P.buffs.bz_sadism) drawPx({ key: 'bz_flame', x: PS.x, y: PS.y, t: G.time, max: 1e9, loop: true, sc: 0.95, al: 0.55 });
}

// ---- 화면: V 칸 (스킬 바 맨 왼쪽) ----
function j3SlotHtml() { if (!j3On()) return ''; const D = J3_ID[P.cls]; return `<div class="slot j3v" id="j3v" style="--jc:${CLASSES[P.cls].color}" title="${D.v} (V) — ${D.vd}" onclick="j3Identity()"><i id="j3arc"></i><span class="ic">${icoImg('id_' + P.cls, D.icon, 'sk')}</span><span class="k">V</span><b id="j3n"></b><div class="cd" id="cdV"></div></div>`; }
function j3HudTick() {
  const el = document.getElementById('j3v'); if (!el || !j3On()) return; const S = j3S(), D = J3_ID[P.cls], q = S.g / D.max;
  const n = j3HudTxt(S), t = document.getElementById('j3n'); if (t.textContent !== n) t.textContent = n;
  const w = (q * 100).toFixed(0) + '%', arc = document.getElementById('j3arc'); if (arc._w !== w) { arc._w = w; arc.style.setProperty('--g', w); }
  el.classList.toggle('full', (j3Hot(S) && !(PS.j3cd > 0)) || !!S.v || !!S.fuse); document.getElementById('cdV').style.height = D.cd && PS.j3cd > 0 ? 100 * PS.j3cd / D.cd + '%' : '0';
}
function j3SkillHead() { const D = J3_ID[P.cls], c = CLASSES[P.cls]; return `<div class="sub sksec" style="color:${c.color}">🌠 3차 · ${c.name} <small>(스킬 레벨 상한 ${Math.min(30, 10 + Math.max(0, Math.floor((P.lv - 100) / 5)))} — 캐릭터 5레벨마다 +1, Lv 200에 30)</small></div><div class="qbox j3id"><b>${D.icon} 고유 장치 「${D.name}」</b> (0 ~ ${D.max})<br>· 모으기: ${D.gain}<br>· 효과: ${D.eff}<br>· <b>V 「${D.v}」</b> ${D.vd}${D.cd ? ` · 재사용 ${D.cd}초` : ''}</div>`; }
function j3RowInfo(id, lv) {   // 스킬창 한 줄의 수치
  const s = SKILLS[id], cap = skillCap(id), m = skillMult(s, Math.max(1, lv)), n = s.hits || s.ticks || s.count || (id === 'lc_aegis' ? 2 : 1);
  if (s.slot) return j3aRowInfo(id, lv);
  if (!cap) return `🔒 캐릭터 Lv ${s.lv3}에 열림`;
  const cost = s.hpc ? `HP ${s.hpc * 100}%` : id === 'dk_pact' ? '현재 HP 20%' : `MP ${skillMp(s, Math.max(1, lv))}`, cd = s.cd * (1 + (s.cdPer || 0) * (Math.max(1, lv) - 1));
  return s.line3 ? j3aRowInfo(id, lv) : s.basic ? `늘 적용 · 기본 공격 배율 ${Math.round(m * 100)}%` : id === 'lc_charge' ? `배율 1단계 ${Math.round(m * 100).toLocaleString()}% / 2단계 ${Math.round(m * 200).toLocaleString()}% / 3단계 ${Math.round(m * 250).toLocaleString()}% · ${cost} · 재사용 ${+cd.toFixed(1)}초` : s.kind === 'always' ? '늘 적용' : `${s.mult ? `배율 ${Math.round(m * 100).toLocaleString()}%${n > 1 ? ` × ${n}` : ''} · ` : ''}${cost} · 재사용 ${+cd.toFixed(1)}초`;
}

// ---- 전직 ----
function j3Ready() { return !!P && (P.cheat || (P.lv >= JOB3_LV && (P.loopMax || 0) >= 1)); }
function j3Marker() { if (!P || !CLASSES[P.cls] || CLASSES[P.cls].tier !== 2 || !j3Ready()) return false; return P.flags.j3pass ? !!JOB3[P.cls] : !P.quests.h_job3; }
function j3Talk() {   // 레아 「세 번째 길」
  const who = NPCS.trainer.name, c = CLASSES[P.cls], bye = [{ label: '확인', fn: () => UI.closeModal() }];
  if (c.tier === 3) {
    const sib = JOB3[c.parent].find(k => k !== P.cls), cost = P.cheat || !P.flags.j3moved ? 0 : P.lv * J3_SWITCH_GOLD;
    UI.dialog(who, `${c.name}의 길, 잘 걷고 있군요.<div class="qbox">같은 뿌리의 다른 길 <b>${CLASSES[sib].name}</b>(으)로 옮길 수 있습니다. 3차 스킬에 쓴 SP는 모두 돌려받습니다.<br>비용: <b>${cost ? cost.toLocaleString() + ' G' : '무료'}</b>${cost ? '' : P.cheat ? '' : ' (첫 번째만)'}</div>`, [{ label: `🔀 ${CLASSES[sib].name}의 길 살펴보기`, fn: () => { UI.closeModal(); UI.openJob3(c.parent); } }, { label: '지금 길이 좋아요', fn: () => UI.closeModal() }]); return;
  }
  if (!j3Ready()) { UI.dialog(who, `${c.name}의 길, 잘 걷고 있군요. 세 번째 길은 Lv ${JOB3_LV}이 되고, 이 하루가 한 번 되감긴 뒤에 열려요.<br><span class="sd">(3차 전직: Lv ${JOB3_LV} 이상 · 노말 종막 클리어 — 지금 Lv ${P.lv})</span>`, bye); return; }
  if (P.cheat || P.flags.j3pass) {
    if (JOB3[P.cls]) { UI.closeModal(); UI.openJob3(P.cls); if (P.quests.h_job3 && P.quests.h_job3.state === 'active' && !P.cheat) j3QuestDone(); }
    else UI.dialog(who, '당신의 길은 아직 실이 다 이어지지 않았어요. …조금만 기다려 줄래요?<br><span class="sd">(이 직업의 3차 전직은 준비 중입니다. 시험은 다시 보지 않아도 됩니다)</span>', bye); return;
  }
  const go = { label: '🌠 시험장으로 간다', fn: () => { UI.closeModal(); if (!P.quests.h_job3) hardAccept('h_job3'); loadMap('trial3'); } };
  UI.dialog(who, P.quests.h_job3 ? '석판 옆 시험장은 열려 있어요. 준비되면 말해 주세요.' : QUEST_TEXT.h_job3.offer + `<div class="qbox"><b>목표</b> ${esc(QUESTS.h_job3.desc)}<br><b>보상</b> 3차 전직 · SP 10 · 「기억의 무기」${JOB3[P.cls] ? '' : '<br><span class="sd">이 직업의 3차는 아직 준비 중이라, 시험만 먼저 볼 수 있습니다.</span>'}</div>`, [go, { label: '나중에', fn: () => UI.closeModal() }]);
}
function j3QuestDone() { if (P.quests.h_job3) P.quests.h_job3.state = 'done'; if (!P.flags.j3sp) { P.flags.j3sp = true; P.sp += 10; toast('🏆 퀘스트 완료: 세 번째 길 (SP +10)', 'good', 3200); jingle('quest'); } UI.questTracker(); saveGame(); }
function chooseJob3(j) {
  const c = CLASSES[j]; if (!c || c.tier !== 3) return; const old = P.cls, sw = CLASSES[old].tier === 3;
  if (sw ? CLASSES[old].parent !== c.parent || old === j : c.parent !== old) return;
  if (!P.cheat && !(P.flags.j3pass && P.lv >= JOB3_LV)) return;
  if (sw) {
    const cost = P.cheat || !P.flags.j3moved ? 0 : P.lv * J3_SWITCH_GOLD; if (cost && P.gold < cost) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return; }
    P.gold -= cost; P.flags.j3moved = true; let back = 0;
    CLASSES[old].skills.forEach((id, i) => { back += Math.max(0, (P.skills[id] || 0) - (i ? 0 : 1)); delete P.skills[id]; });
    for (const id of CLASSES[old].passives || []) { back += P.skills[id] || 0; delete P.skills[id]; }
    P.sp += back;
  }
  P.cls = j; j3Reset(); P.buffs = {}; G.allies = G.allies.filter(a => a.ward); if (!P.skills[c.skills[0]]) P.skills[c.skills[0]] = 1;
  ensureHot(); for (const id of (c.slots || []).concat(c.skills)) { if (SKILLS[id].kind === 'always' || P.hot.includes(id) || P.hot2.includes(id)) continue; const a = P.hot.includes(null) ? P.hot : P.hot2, i = a.indexOf(null); if (i < 0) break; a[i] = id; }   // 빈 칸부터만 — 놓아둔 스킬은 밀어내지 않음
  if (!P.flags.j3gift) { P.flags.j3gift = true; const r = Math.min(RAR_RELIC, 3 + loopIdx()), w = makeEquip('weapon', Math.min(P.lv, lvCap()), Math.max(3, r), CLASS_WEAPON[j]); w.name = '기억의 ' + w.name; if (!addEquip(w)) dropAt(PS.x + 0.8, PS.y + 0.8, { kind: 'item', item: w }); }
  recalc(); P.hp = P.d.maxHp; P.mp = P.d.maxMp; SKFX_CLS = null; UI.closeModal(); addFx({ k: 'levelup', x: PS.x, y: PS.y, max: 1.4 }); jingle('jobchange');
  toast(`🌠 ${c.name}(으)로 ${sw ? '길을 바꿨습니다' : '3차 전직했습니다'}! 고유 장치는 V 키 · 새 스킬은 K 스킬창`, 'good', 5200); { const has = a => a.some(id => id && SKILLS[id].cls === j); if (!has(P.hot)) setTimeout(() => toast(has(P.hot2) ? '⌨️ 새 스킬은 단축키 묶음 2 에 들어갔습니다 — Tab 을 눌러 묶음을 바꾸세요' : '⌨️ 스킬 칸이 가득 차 있습니다 — K 스킬창에서 새 스킬 옆의 글자 버튼을 눌러 바꿔 넣으세요', 'warn', 5200), 900); } UI.refresh(); saveGame();
  if (!sw) setTimeout(() => { if (UI.modal || PS.dead) return; UI.face = 'trainer'; UI.dialog(NPCS.trainer.name, '저도 이 앞은 가르쳐 본 적이 없어요. 다음에 오면, 당신이 저에게 가르쳐 줄래요?', [{ label: '확인', fn: () => UI.closeModal() }]); }, 1600);
}
UI.openJob3 = function (root) {
  this.modal = 'job'; const el = $('#jobModal'); el.style.display = 'flex'; const star = n => '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i>';
  el.innerHTML = `<div class="jbox j3box"><h2>🌠 세 번째 길 — ${CLASSES[root].name}의 두 갈래</h2><p>1 · 2차 스킬과 SP · AP · 장비는 그대로 이어지고, 직업마다 하나뿐인 고유 장치(V 키)와 3차 스킬이 열립니다.</p><div class="jobs j3jobs">${JOB3[root].map(j => { const c = CLASSES[j], D = J3_ID[j], me = P.cls === j;
    return `<div class="job${me ? ' me' : ''}" ${me ? '' : `onclick="chooseJob3('${j}')"`} style="--jc:${c.color}"><div class="jc" style="background:radial-gradient(circle,${c.color},${c.color}44 70%,transparent)">${icoImg('id_' + j, D.icon, 'sk')}</div><b>${c.name}${me ? ' <small>(지금 길)</small>' : ''}</b><small>${c.desc}<br>모습: ${c.look}</small>
    <div class="j3star"><span>사냥 ${star(c.star[0])}</span><span>보스 ${star(c.star[1])}</span><span>생존 ${star(c.star[2])}</span><span>난도 ${star(c.star[3])}</span></div>
    <div class="jsk"><b>${D.icon} 「${D.name}」</b> ${D.eff}<br><b>V 「${D.v}」</b> ${D.vd}</div><div class="jsk">${c.skills.map(s => `<div>${skillIco(s)} <b>${SKILLS[s].name}</b> <small>Lv ${SKILLS[s].lv3}${SKILLS[s].ult ? ' · 궁극기' : ''}</small></div>`).join('')}${(c.passives || []).map(p => `<div>${icoImg('sk_' + p, '🧠', 'sk')} ${PASSIVES[p].name} <small>패시브 스킬북</small></div>`).join('')}</div></div>`; }).join('')}</div><button class="btn" onclick="UI.closeModal()">조금 더 고민할게요</button></div>`;
};

// ---------- 길의 시험 — 「지난 루프의 나」 ----------
const J3_LINE = { in: '…늦었군. 나는 여기까지밖에 못 왔다.', half: '그 버릇, 아직도 안 고쳤구나. …나도 그랬지.', last: '이 다음은 나도 몰라. 가 본 적이 없으니까.', end: '그래. 거기부터는 네 길이야.' };
MAP_BUILDERS.trial3 = function () {
  const m = artMap('trial3', '끊어진 시간의 뜰', { ambient: '#cfd0ff', bg: '#14101e', home: 'town', trial3: true }), [x, y] = AP('trial3', 'start'), [cx, cy] = AP('trial3', 'center');
  m.portals.push({ x, y, to: 'town', tx: TOWN_ART.eastIn[0], ty: TOWN_ART.eastIn[1], label: '새싹 마을 (시험장 나가기)' });
  m.start = { x: x + (cx - x) * 0.45, y: y + (cy - y) * 0.45 }; m.uniques = [{ type: 'pastme', x: cx - 2, y: cy - 2 }]; return m;
};
BGM_MAP.trial3 = 'trial_past';
function j3Expect() {   // 내 장비 · 스킬로 1초에 대략 얼마나 주는지 (길의 시험 HP 를 정하는 데만 씀)
  const d = P.d, sum = L => { let k = 1 / 0.55 * (1 + d.aspd) * 0.35;
  for (const id0 of L) { const id = id0 && skHot(id0), s = id && SKILLS[id], lv = id ? skLv(id) : 0; if (!s || !lv || !s.mult || s.kind === 'heal') continue; k += skillMult(s, lv) * (s.hits || s.count || s.ticks || s.shots || 1) * (s.count > 1 ? 0.5 : 1) / Math.max(1.6, s.cd + 0.4); }
  return k; }, k = Math.max(sum(P.hot || ensureHot()), sum(P.hot2 || []));   // v0.90 두 묶음 중 센 쪽
  const def = 40 * (1 - d.pen) * (1 - d.bossDef);
  return d.power * Math.min(16, k) * (1 + Math.min(1, d.crit) * (d.critDmg - 1)) * (1 + d.bossDmg + pv('c_slayer') + pv('gs_p_giant')) * 60 / (60 + def);
}
function j3TrialSpawn(m) {   // loadMap 이 세운 뒤 값 맞추기
  m.d = Object.assign({}, m.d, { name: `지난 루프의 ${P.name}`, lv: P.lv }); m.maxHp = m.hp = Math.max(3000, Math.round(j3Expect() * 0.6 * 80)); m.atk = 1; m.aggro = true;
  const K = Math.max(80, 14 * P.lv), cut = Math.min(0.6, buffSum('dmgCut') + pv('hg_p_plate') + pfx('dmgCut') + pfx('physCut')); m.j3 = { ph: 1, next: 2.4, dash: 3, hit: P.d.maxHp * 0.11 * (K + P.d.def) / K / (1 - cut), step: 1, n: 0, cls: P.cls };
  const atk = c => (CLASSES[c].skills || []).filter(id => SKILLS[id].mult && !['heal', 'buff', 'aura', 'summon', 'guard', 'always'].includes(SKILLS[id].kind) && !SKILLS[id].noHit);
  const L = classLine(P.cls).filter(c => c !== 'beginner'); m.j3.a = atk(L[0]); m.j3.b = atk(L[1] || L[0]); if (m.j3.a.length < 2) m.j3.a = m.j3.a.concat(m.j3.b);
}
function j3TrialEnter(map) {
  if (!map.trial3) return; const m = G.mobs.find(o => o.d.pastme); if (!m) return; j3TrialSpawn(m); G.bossTarget = m;
  if (P.quests.h_job3 && P.quests.h_job3.state === 'done') { G.mobs = []; G.bossTarget = null; return; }
  setTimeout(() => { if (G.map === map && !PS.dead) j3Say(J3_LINE.in); }, 900);
}
function j3Say(t) { toast(`💬 지난 루프의 ${esc(P.name)}: "${t}"`, 'boss', 4200); }
function j3TrialIn(m, dmg) {   // 피해: 15% 에서 멈춤 → 말이 끝난 뒤엔 어떤 공격이든 마지막
  const J = m.j3; if (!J) return dmg; if (J.ph === 3) return J.t > 0 ? 0 : m.hp; const lim = m.maxHp * 0.15;
  if (m.hp - dmg <= lim) { J.ph = 3; J.t = 2.2; G.tele = G.tele.filter(t => !t.j3); m.jx = null; j3Say(J3_LINE.last); return Math.max(1, Math.round(m.hp - lim)); }
  return dmg;
}
function j3TrialTick(m, dt) {
  const J = m.j3; if (!J || PS.dead) return; const d = Math.hypot(PS.x - m.x, PS.y - m.y), a = Math.atan2(PS.y - m.y, PS.x - m.x);
  m.moving = false; if (m.swing > 0) m.swing -= dt; if (m.stun > 0) m.stun -= dt; if (m.slow > 0) m.slow -= dt;
  if (J.ph === 3) { if (J.t > 0) J.t -= dt; m.face = a; return; }
  if (J.ph === 1 && m.hp <= m.maxHp * 0.5) { J.ph = 2; j3Say(J3_LINE.half); J.dash = 0.4; }
  if (m.stun > 0) return;
  if (m.jx) { const k = Math.min(1, dt * 14 / Math.max(0.01, Math.hypot(m.jx[0] - m.x, m.jx[1] - m.y))); m.x += (m.jx[0] - m.x) * k; m.y += (m.jx[1] - m.y) * k; if (k >= 1) m.jx = null; return; }
  if (J.wind > 0) { J.wind -= dt; return; }
  m.face = a; J.next -= dt; J.dash -= dt;
  const far = CLASSES[J.cls].atk === 'melee' || CLASSES[J.cls].near ? 1.9 : 5.5;
  if (d > far) { const sp = m.d.spd * (m.slow > 0 ? 0.6 : 1) * dt; tryMove(m, Math.cos(a) * sp, Math.sin(a) * sp, 0.3, true); m.moving = true; }
  if (J.ph === 2 && J.dash <= 0) { J.dash = 3.2; const s = Math.random() < 0.5 ? 1 : -1, b = a + s * 1.3; let r = 3; while (r > 0 && G.map.isBlocked(m.x + Math.cos(b) * r, m.y + Math.sin(b) * r)) r -= 0.5; if (r > 0) { addPx('poof', m.x, m.y, { sc: 0.6 }); m.jx = [m.x + Math.cos(b) * r, m.y + Math.sin(b) * r]; sfx('dash'); } return; }
  if (J.next > 0) return;
  const pool = J.ph === 2 && J.n % 2 ? J.b : J.a, basic = d < 2.4 && J.n % 3 === 2; J.n++;
  if (basic || !pool.length) { j3Tele(m, { shape: 'cone', len: 2.2, arc: 1.9, a }, 0.5, 0.6, () => addPx('slash', m.x, m.y, { a, sc: 0.9 })); J.next = 0.9; return; }
  const id = pool[J.step++ % pool.length]; j3TrialSkill(m, id, a, d); J.next = J.ph === 2 ? 1.2 : 1.6;
}
function j3Tele(m, o, delay, k, fx) { m.j3.wind = Math.max(m.j3.wind || 0, delay + 0.15); const t = Object.assign({ tk: 'red', x: m.x, y: m.y, delay, dmg: m.j3.hit * k, j3: true, onHit: () => { m.swing = 0.25; if (fx) fx(); } }, o); tele(t); return t; }
function j3TrialSkill(m, id, a, d) {   // 내 스킬 모양 그대로 바닥 경고 → 같은 그림
  const s = SKILLS[id], Q = m.j3.ph === 2 ? 0.8 : 1, W = 0.95 * Q, fx = (k, x, y, o) => skPx(FX_ART[k] ? k : 'slash', x, y, o); addText(m.x, m.y - 1.2, s.name, '#ffe27a', true);
  switch (s.kind) {
    case 'cone': case 'counter': j3Tele(m, { shape: 'cone', a, len: s.r, arc: s.arc * Math.PI / 180 }, W, 1, () => { fx(id, m.x, m.y, { a, sc: Math.max(1, fxScL('gs_cleave', a, s.r)) }); sfx('swing'); }); break;
    case 'around': j3Tele(m, { shape: 'circle', r: s.r }, W, 1, () => { skRing(FX_ART[id] && SKFX_R0[id] ? id : 'quake', m.x, m.y, s.r); sfx('boom'); }); break;
    case 'line': j3Tele(m, { shape: 'line', a, len: s.len, w: s.w }, W, 1.1, () => { fx(id, m.x, m.y, { a, rot: true, sc: fxScL('w_charge', a, s.len), h: 6 }); sfx('whoosh'); }); break;
    case 'dash': j3Tele(m, { shape: 'line', a, len: s.dist, w: 1.8 }, W, 1.1, () => { let r = s.dist; while (r > 0 && G.map.isBlocked(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r)) r -= 0.4; fx('w_charge', m.x, m.y, { a, rot: true, sc: fxScL('w_charge', a, s.dist), h: 4 }); m.jx = [m.x + Math.cos(a) * r, m.y + Math.sin(a) * r]; sfx('dash'); }); break;
    case 'blink': case 'rain': case 'chain': { const r = Math.min(3.4, s.r && s.kind !== 'chain' ? s.r : 1.7), n = s.kind === 'chain' ? 3 : 1;
      for (let i = 0; i < n; i++) G.delayed.push({ t: i * 0.45, fn: () => { if (m.dead || m.j3.ph === 3 || G.map.id !== 'trial3') return; const x = PS.x, y = PS.y; j3Tele(m, { shape: 'circle', x, y, r }, W, 0.9, () => { if (s.kind === 'blink' && !G.map.isBlocked(x, y)) { m.x = x; m.y = y; } skRing(SKFX_R0[id] ? id : 'boom', x, y, r); sfx('boom'); }); } }); break; }
    default: { const n = Math.min(5, Math.max(1, s.count || (s.kind === 'burst' ? 5 : 1))), sp = Math.max(s.spread || 40, 24) * Math.PI / 180;   // 투사체: 줄 경고로
      for (let i = 0; i < n; i++) { const b = n > 1 ? a - sp / 2 + sp * i / (n - 1) : a; j3Tele(m, { shape: 'line', a: b, len: 10, w: 1 }, W * 0.9, 0.9, () => { const q = SKFX_PROJ[id]; G.projs.push({ x: m.x, y: m.y, vx: Math.cos(b) * 22, vy: Math.sin(b) * 22, a: b, from: 'm', dmg: 0, ttl: 0.45, size: -1, hit: new Set(), px: q && FX_ART[q[0]] ? q : null, color: '#ffd84d' }); if (!i) sfx('whoosh'); }); } }
  }
}
function j3TrialWin(m) {   // killMob 이 부름
  G.tele = []; G.projs = []; G.delayed = []; P.flags.j3pass = true; PS.j3inv = 3; addPx('poof', m.x, m.y, { sc: 1.4 }); sfx('thread_unravel'); jingle('unchain'); questKill('pastme'); saveGame();
  setTimeout(() => { if (UI.modal) UI.closeModal(); UI.face = null; UI.dialog(`지난 루프의 ${esc(P.name)}`, `"${J3_LINE.end}"<br><br><span class="sd">그림자가 금빛 실로 풀려, 당신의 손끝으로 천천히 감겨 온다.</span>`, [{ label: '레아에게 돌아간다', fn: () => { UI.closeModal(); loadMap('town'); const n = G.map.npcs.find(q => q.id === 'trainer'); if (n) { const [x, y] = randomFloor(G.map, n.x + 1, n.y + 1, 1.2); PS.x = x; PS.y = y; } setTimeout(j3TrialReport, 700); } }]); }, 1500);
}
function j3TrialReport() { if (UI.modal || PS.dead) return; UI.face = 'trainer'; UI.dialog(NPCS.trainer.name, QUEST_TEXT.h_job3.done, [{ label: '🌠 세 번째 길을 고른다', fn: () => { UI.closeModal(); j3QuestDone(); j3Talk(); } }]); }
function j3TrialGate() { if (!G.map || !G.map.trial3) return null; return { id: 'trial3', x: null, y: null, name: G.map.name, j3: true }; }
// 내 모습 그대로 어둡게 + 금빛 실
const J3_CV = document.createElement('canvas');
function j3DrawPast(m) {
  const [sx, sy] = W2S(m.x, m.y), g = P.gender === 'f' ? 'f' : 'm', cs = fxCs(), J = m.j3 || {}, A = classLine(P.cls).find(c => HERO_ART[c + '_' + g + '_idle_front']) || 'beginner', dir = heroDir(m.face), k = 0.33 * cs * 1.05;
  const pick = p => { const n = A + '_' + g + '_' + p + '_' + dir, M = HERO_ART[n]; if (!M) return null; const im = heroImg(n); return im.complete && im.naturalWidth ? [M, im] : null; };
  const atk = m.swing > 0 || J.wind > 0, R = (atk && pick('atk')) || ((m.moving || m.jx) && (pick('run') || pick('walk') || pick('run1'))) || pick('idle'); if (!R) return false;
  const [M, im] = R, n = M.n || 1, fi = atk && n > 1 ? (m.swing > 0 ? Math.floor((1 - m.swing / 0.25) * (n - 1)) : 0) : n > 1 ? stripFrame(M, m.anim * (M.fps || 10)) : 0;
  J3_CV.width = M.w; J3_CV.height = M.h; const q = J3_CV.getContext('2d'); q.drawImage(im, Math.max(0, Math.min(n - 1, fi)) * M.w, 0, M.w, M.h, 0, 0, M.w, M.h); q.globalCompositeOperation = 'source-atop'; q.fillStyle = m.flash > 0 ? 'rgba(255,240,200,.75)' : 'rgba(18,10,38,.7)'; q.fillRect(0, 0, M.w, M.h);
  shadow(sx, sy, 20 * cs); ctx.drawImage(J3_CV, sx - M.ax * k, sy - M.ay * k, M.w * k, M.h * k); m._sprH = M.ay * k;
  ctx.save(); ctx.lineWidth = 1.4; ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 6; const H = M.ay * k * 0.8, B = 15 * cs, loose = J.ph === 3 ? 1.6 : 1;   // 몸을 감은 실
  for (let i = 0; i < 4; i++) { const y0 = sy - H * (0.2 + i * 0.2), w = Math.sin(G.time * 1.6 + i * 1.7) * 3 * loose; ctx.strokeStyle = `rgba(255,${206 + i * 10},90,${0.6 + 0.3 * Math.sin(G.time * 2 + i)})`; ctx.beginPath(); ctx.moveTo(sx - B * loose, y0 + 4); ctx.quadraticCurveTo(sx, y0 + 10 + w, sx + B * loose, y0 - 4); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,216,120,.35)'; ctx.beginPath(); ctx.moveTo(sx + 6, sy - H); ctx.bezierCurveTo(sx + 14, sy - H - 60, sx - 10, sy - H - 120, sx + 4 + Math.sin(G.time) * 8, sy - H - 220); ctx.stroke(); ctx.restore(); return true;
}
