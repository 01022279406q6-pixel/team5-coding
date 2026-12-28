// ---------- v0.79 J-3 3차 전직 궁수 계열: 샤프아이 · 데드아이 · 웨폰마스터 · 스핏파이어 · 메카닉 · 런처 (공통 틀은 job3.js) ----------
function j3Ar() { return j3On() && jobRoot() === 'archer'; }
function isGun() { const L = classLine(P.cls); return L.includes('gunner') || L.includes('heavygunner'); }   // 기본 공격이 총알인 직업
function arAuto() { return typeof IA !== 'undefined' && IA.on && G.map && G.map.inf; }
function arOk(m) { return m && !m.dead && m.hp > 0 && !m.hidden && !m.gim && !m.d.noHit; }
function arT(range) {   // 겨눌 적: 커서에 가장 가까운 적 (자동전투면 노리는 적)
  if (!arAuto()) return autoAimTarget(range);
  const q = m => Math.hypot(m.x - PS.x, m.y - PS.y) - mobHurt(m); if (arOk(IA.tgt) && q(IA.tgt) < range) return IA.tgt; return arNear(PS.x, PS.y, range);
}
function arNear(x, y, range, skip) { let b = null, bs = range; for (const m of G.mobs) { if (!arOk(m) || m === skip || (typeof hbAimSkip === 'function' && hbAimSkip(m))) continue; const q = Math.hypot(m.x - x, m.y - y) - mobRadius(m); if (q < bs) { bs = q; b = m; } } return b; }
function arAng(T) { return T ? Math.atan2(T.y - PS.y, T.x - PS.x) : j3Aim(); }
function arShoot(id, a, s, mult, o) { shoot(a, s.speed, mult, Object.assign({ type: 'phys', sk: id, color: s.color, size: s.size, pierce: s.pierce || 0, wide: s.wide || 0, boom: s.boom, px: SKFX_PROJ[id] }, o || {}, s.shard ? { o: Object.assign({ shm: mult }, o && o.o) } : {})); }
function arOnly(T) { return T ? { hit: new Set(G.mobs.filter(m => m !== T)) } : {}; }   // 한 적만 맞는 화살
function arMuzzle(a, sc) { skPx('gn_muzzle', PS.x, PS.y, { a, rot: true, sc: sc || 1 }); }
function arLine(x, y, a, L, sc) { const n = Math.ceil(L / 3); for (let i = 0; i < n; i++) skLater(i * 0.018, () => skPx('wm_line', x + Math.cos(a) * L * i / n, y + Math.sin(a) * L * i / n, { a, rot: 'p', dy: 21, h: 34, sc: Math.max(sc, fxScL('wm_line', a, L / n * 1.25)), spd: 1.2 })); }   // 긴 일직선: 도막을 이어 그림
function arRoll(ang, dist) { PS.j3inv = Math.max(PS.j3inv || 0, 0.3); PS.target = null; const x = PS.x, y = PS.y; j3Step(ang, dist); addFx({ k: 'trail', x1: x, y1: y, x2: PS.x, y2: PS.y, col: CLASSES[P.cls].color, max: 0.3 }); skPx('poof', x, y, { sc: 0.6 }); sfx('dash'); }

// ---- 이동 · 사거리 · 투사체 (game.js 가 부름) ----
function j3MoveMul() {   // 공격하는 동안의 이동 속도
  if (P.buffs.ln_stand && j3Is('launcher')) return 0;
  return PS.swing > 0 && !(j3Is('sharpeye') && (P.buffs.se_tail || PS.j3run > 0)) ? 0.6 : j3fMove();
}
function j3Reach() { return (j3Is('spitfire') && P.buffs.sf_scope) || (j3Is('launcher') && P.buffs.ln_stand) ? 1.3 : 1; }
function j3Shot(p) {   // 내가 쏜 투사체마다
  if (!j3Ar()) return; if (P.buffs.se_tail && !p.boom) p.pierce += 2; if (P.buffs.de_breath) { p.vx *= 1.2; p.vy *= 1.2; } p.ttl *= j3Reach();
}
function projOpts(p) { const o = { type: p.type, ally: p.ally, sk: p.sk, proj: p, hitN: p.hitN || 0 }; p.hitN = o.hitN + 1; return p.o ? Object.assign(o, p.o) : o; }
function mcSure(mob, opts) { return j3Is('mechanic') && !!opts.ally && opts.ally.turret && opts.ally.kind !== 'titan' && !!mob.d.boss && G.allies.some(a => a.kind === 'titan' && !a.dead); }   // v0.83 거신이 있는 동안 터렛 → 보스 치명타
function j3Crit(mob, opts) { if (opts.ally && !opts.dot) return ncGate() ? 0.1 : mcSure(mob, opts) ? 1 : 0; if (j3Sh()) return j3sCrit(mob, opts); if (!j3Ar() || opts.dot || opts.ally) return 0; if (P.buffs.de_open) return 1; const S = PS.j3; return S && S.hawk && S.hawk.m === mob ? 0.1 : 0; }
function j3CritDmg(mob, opts) { if (opts.ally && !opts.dot && ncGate()) return 0.1; return j3Sh() ? j3sCritDmg(mob, opts) : j3Is('deadeye') && !opts.dot && PS.j3 && PS.j3.mark === mob ? 0.06 * Math.floor(PS.j3.g) : 0; }

// ---- 피해 ----
const SF_EL = ['f', 'i', 'z', 'r'], SF_NAME = { f: '화염', i: '서리', z: '번개', r: '룬' }, SF_ICON = { f: '🔥', i: '❄️', z: '⚡', r: '🔮' }, SF_COL = { f: '#ff8a3c', i: '#9fe8ff', z: '#ffe066', r: '#f8a4f0' };
function sfOpts(e) { return Object.assign({ sfe: e }, e === 'f' ? { burn: true, el: 'fire' } : e === 'i' ? { slow: 1.6, el: 'frost' } : e === 'z' ? { el: 'bolt', zap: true } : { noDef: true }); }
function j3aDmg(mob, opts) {
  const S = j3S(), c = P.cls; let k = 1; if (opts.dot) return 1;
  if (c === 'sharpeye') { if (PS.moving) k += pv('se_p_run'); if (opts.proj && opts.proj.path) k *= 1.15; }
  else if (c === 'deadeye') { if (S.mark === mob && S.g >= 1) k += pv('de_p_eye'); if (P.buffs.de_open) k *= 1.25; if (P.buffs.de_breath) k *= 1.2; }
  else if (c === 'weaponmaster') { if (G.time - S.sw < 6) k += pv('wm_p_master'); }
  else if (c === 'spitfire') {
    if (P.buffs.sf_scope && opts.hitN) k *= 1 + 0.1 * Math.min(3, opts.hitN);
    if (opts.sfe) { const q = mob.sfe; if (q && q.t > G.time && q.el !== opts.sfe) { k *= 1.2 * (1 + pv('sf_p_study')); if (!(mob.sfx > G.time)) { mob.sfx = G.time + 0.25; skPx('sf_react', mob.x, mob.y, { h: 20 * Math.min(2, mob.size), sc: 0.8 }); } } mob.sfe = { el: opts.sfe, t: G.time + 5 }; }
  } else if (c === 'launcher') { if (S.g >= 60) k *= 1.25; if (LN_CANNON[opts.sk] && S.zones.some(z => z.k === 'burn' && Math.hypot(mob.x - z.x, mob.y - z.y) <= z.r + mobHurt(mob))) k *= 1.1; }
  return k;
}
const LN_CANNON = { ln_gren: 1, ln_barrage: 1, ln_end: 1, hg_rocket: 1, gn_grenade: 1 };
function arShard(mob, opts) {   // v0.92 파편: 맞은 적 둘레의 다른 적에게 일부 피해 (게이지 · 재사용 감소는 건드리지 않음)
  opts.proj.shd = true; const s = SKILLS[opts.sk], L = mobsAround(mob.x, mob.y, AR_SHARD_R).filter(o => o !== mob && arOk(o)); if (!L.length) return;
  for (const o of L) { addFx({ k: 'trail', x1: mob.x, y1: mob.y, x2: o.x, y2: o.y, col: s.color, max: 0.16 }); damageMob(o, opts.shm * s.shard, { type: 'phys', sk: opts.sk, splash: true, noKnock: true }); }
}
const AR_SHARD_R = 2.2;
function j3aOnHit(mob, dmg, opts) {
  if (opts.dot || opts.ally || opts.clone || opts.splash) return; const S = j3S(), c = P.cls;
  if (opts.shm && opts.proj && !opts.proj.shd) arShard(mob, opts);
  if (c === 'sharpeye') { if (opts.sk === 'se_hawk') return; S.idle = 0; if (PS.moving && !(G.time - S.hitT < 0.1)) { S.hitT = G.time; j3Add(1); } }
  else if (c === 'deadeye') {
    const q = SKILLS[opts.sk]; if (opts.cr && q && q.critCd && opts.proj && !opts.proj.cc) { opts.proj.cc = true; const f = (S.fcd || {})[opts.sk] || q.cd, r = Math.min(1, q.critCd + q.critCdPer * ((P.skills[opts.sk] || 1) - 1)); PS.cds[opts.sk] = Math.max(0, (PS.cds[opts.sk] || 0) - f * r); }   // v0.83 급소 화살 · 뒤로 뛰며 한 발
    if (S.mark === mob) { S.markT = G.time; if (!(G.time - S.wT < 0.2)) { S.wT = G.time; if (!P.buffs.de_open || S.g < 5) j3Add(1); } }
    else if (!arOk(S.mark) || G.time - S.markT > 0.6) { S.mark = mob; S.markT = S.wT = G.time; S.g = 0; j3Add(1); }
  } else if (c === 'spitfire' && opts.sfe === 'z') {
    for (const o of mobsAround(mob.x, mob.y, 1.8)) if (o !== mob && o.hp > 0) { addFx({ k: 'bolt', x1: mob.x, y1: mob.y, x2: o.x, y2: o.y, max: 0.2, c0: '#c48412', c1: '#ffe066' }); damageMob(o, (opts.sfm || 1) * 0.3, { type: 'phys', sk: 'sf_shot', splash: true, noKnock: true, zap: true }); }
  }
}
function j3aKill() { if (j3Is('mechanic')) j3Add(1); }
function j3aTaken(dmg) { if (j3Is('mechanic') && j3S().zones.some(z => z.k === 'dome' && Math.hypot(PS.x - z.x, PS.y - z.y) <= z.r)) return Math.max(1, Math.round(dmg * 0.75)); return dmg; }
function j3aRecalc(d) {
  if (!P || !PS.j3 || PS.j3.cls !== P.cls || !j3Is('sharpeye')) return; const n = Math.floor(PS.j3.g); d.aspd += 0.01 * n; d.mspd += 0.005 * n + (PS.j3.onPath ? 0.25 : 0);
}

// ---- 웨폰마스터: 무기 · 단축키 3칸 ----
const WM = [{ k: 'r', line: 'wm_rifle', name: '저격소총', icon: '🔭' }, { k: 'p', line: 'wm_pistol', name: '권총', icon: '🔫' }, { k: 'g', line: 'wm_shotgun', name: '산탄총', icon: '💥' }, { k: 'm', line: 'wm_melee', name: '근접', icon: '🔪' }];
function wmW() { return j3Is('weaponmaster') ? j3S().w || 0 : 0; }
function skHot(id) { const s = SKILLS[id]; return s && s.slot ? 'wm_' + WM[wmW()].k + s.slot : id; }   // 단축키 칸 → 지금 쓸 스킬
function skLv(id) { const s = SKILLS[id]; return !s ? 0 : s.slot ? skLv(skHot(id)) : P.skills[s.line || id] || 0; }
function wmOwn() { return [0, 1, 2, 3].filter(i => P.skills[WM[i].line] > 0); }
function wmSwap(to) {
  const S = j3S(), L = wmOwn(); if (PS.j3cd > 0) return false;
  if (L.length < 2) { toast('🔀 바꿀 무기가 없습니다 — 스킬창에서 다른 무기 숙련을 배우세요', 'warn', 1600); sfx('nope'); return false; }
  if (to == null) to = L[(L.indexOf(S.w || 0) + 1) % L.length]; if (to === S.w) return false;
  if (!L.includes(to)) { toast(`🔒 ${WM[to].name} 숙련을 아직 배우지 않았습니다`, 'warn', 1400); sfx('nope'); return false; }
  S.w = to; S.sw = G.time; S.first = true; PS.j3cd = J3_ID.weaponmaster.cd; if (!S.seen.includes(to)) S.seen.push(to);
  addText(PS.x, PS.y - 1, WM[to].name, '#fff0bc', true); j3Sfx('wm_swap', 'click');
  if (S.seen.length >= 4) { S.seen = [to]; P.buffs.wm_haste = { t: 6, max: 6 }; skPx('wm_swap', PS.x, PS.y, { follow: true }); sfx('buff'); } else skPx('gn_muzzle', PS.x, PS.y, { a: PS.face, rot: true, sc: 0.7 });
  S.g = S.seen.length; if (UI.hud) UI.hud(); return true;
}
function wmReady(w) { return [1, 2, 3].some(i => !((PS.cds['wm_' + WM[w].k + i] || 0) > 0.3)); }
function wmPick() {   // V 를 누른 채: 커서가 있는 쪽의 무기 (위 · 오른쪽 · 아래 · 왼쪽)
  const [sx, sy] = W2S(PS.x, PS.y), dx = Input.mx - sx, dy = Input.my - (sy - 30); if (Math.hypot(dx, dy) < 26) return null;
  return Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 0 : 2) : dx > 0 ? 1 : 3;
}
function j3VKey(down) {   // V 를 눌렀다 뗌
  if (!P) return; if (!j3Is('weaponmaster')) { if (down) j3Identity(); return; }
  const S = j3S(); if (down) { if (!G.running || PS.dead || UI.blocking()) return; S.vDown = performance.now(); return; }
  if (S.vDown == null) return; const held = performance.now() - S.vDown; S.vDown = null; if (PS.dead || ccLocked() || UI.blocking()) return;
  if (held < 220) wmSwap(); else { const w = wmPick(); if (w != null) wmSwap(w); }
}

// ---- 스핏파이어: 탄창 ----
function sfUse(S) { const k = S.g <= 1 ? 1.5 : 1; S.g--; if (S.g <= 0) { S.g = 0; S.rel = 1.2; addText(PS.x, PS.y - 1, '장전…', '#c9b8d8'); j3Sfx('sf_reload'); } if (k > 1) addText(PS.x, PS.y - 1.4, '여섯째 탄!', '#f8a4f0', true); return k; }
function sfNext(e) { return SF_EL[(SF_EL.indexOf(e) + 1) % 4]; }

// ---- 메카닉: 설치물 ----
function mcTur() { return G.allies.filter(a => a.turret && a.kind !== 'titan' && !a.dead); }
function mcAdd(kind, sk, x, y, life) {
  if (G.map.isBlocked(x, y)) { x = PS.x; y = PS.y; } const big = kind === 'titan', hp = Math.round(P.d.hpFull * (big ? 1.5 : 0.35) * (1 + pv('mc_p_fix')));
  if (!big) { const L = mcTur(); if (L.length >= 3) { L[0].dead = true; skPx('poof', L[0].x, L[0].y, { sc: 0.7 }); G.allies = G.allies.filter(a => !a.dead); } }
  const name = { gun: '개틀링 터렛', rkt: '로켓 터렛', titan: '드베르그 거신' }[kind];
  const a = { kind, turret: true, sk, D: { name, taunt: big ? 4 : 0, spd: 3.4 }, d: { art: big ? 'automaton' : '', size: big ? 2.1 : 1, shape: 'ally', name, glow: '#f2cc70', tint: 'rgba(230,170,50,.28)' }, type: kind, x, y, face: PS.face, anim: 0, seed: Math.random(), size: big ? 2.1 : 1, atkT: 0, wind: 0, cd: 0.4, life, max: life, hp, maxHp: hp };
  G.allies.push(a); if (big) { skRing('mc_slam', x, y, 3); G.shake = Math.max(G.shake, 8); j3Sfx('mc_ult', 'boom', 'summon'); } else { skPx('poof', x, y, { sc: 0.8 }); j3Sfx('mc_build', 'summon'); } return a;
}
function mcMult(a) { const s = SKILLS[a.sk]; return skillMult(s, P.skills[a.sk] || 1) * (1 + pv('mc_p_fix')) * (1 + buffSum('allyAtk')); }
function mcExplode(a) { a.dead = true; skRing('hg_boom', a.x, a.y, 2.5); G.shake = Math.max(G.shake, 6); sfx('boom'); for (const m of mobsAround(a.x, a.y, 2.5)) damageMob(m, 6 * j3VMul() * (1 + pv('mc_p_fix')), { type: 'phys', sk: 'mc_rocket', ally: a, noKnock: true }); }
function j3aAllies(dt) {   // 설치물의 한 박자 (updateAllies 가 먼저 부름)
  if (!G.allies.some(a => a.turret)) return; const rate = P.buffs.mc_over ? 2 : 1;
  for (const a of G.allies.slice()) {
    if (!a.turret || a.dead) continue; a.anim += dt; if (a.flash > 0) a.flash -= dt; if (a.atkT > 0) a.atkT -= dt; a.cd -= dt * rate; a.life -= dt;
    if (a.life <= 0 || !j3Is('mechanic')) { a.dead = true; skPx('poof', a.x, a.y, { sc: a.kind === 'titan' ? 1.6 : 0.8 }); continue; }
    if (a.kind === 'titan') {
      if (Math.hypot(a.x - PS.x, a.y - PS.y) > 14) { a.x = PS.x; a.y = PS.y; } const m = arNear(a.x, a.y, 10); if (a.wind > 0) a.wind -= dt;
      if (m) { a.face = Math.atan2(m.y - a.y, m.x - a.x); if (Math.hypot(m.x - a.x, m.y - a.y) > 1.4 + mobRadius(m)) tryMove(a, Math.cos(a.face) * a.D.spd * dt, Math.sin(a.face) * a.D.spd * dt, 0.3); }
      if (a.cd <= 0.35 && !(a.wind > 0) && !a.hitting) { a.wind = a.windMax = 0.35; a.hitting = true; }
      if (a.cd <= 0) { a.cd += 1; a.hitting = false; a.atkT = 0.3; skRing('mc_slam', a.x, a.y, 3); G.shake = Math.max(G.shake, 5); sfx('boom'); for (const o of mobsAround(a.x, a.y, SKILLS.mc_titan.r)) damageMob(o, mcMult(a), { type: 'phys', sk: 'mc_titan', ally: a, noKnock: true }); }
      continue;
    }
    if (a.cd > 0) continue; const m = arNear(a.x, a.y, 9); if (!m) { a.cd = 0; continue; }
    const an = Math.atan2(m.y - a.y, m.x - a.x), gun = a.kind === 'gun'; a.face = an; a.atkT = 0.1; a.cd += gun ? 0.25 : 2; if (a.cd < 0) a.cd = 0;
    const v = gun ? 18 : 11, of = Math.min(0.4, Math.hypot(m.x - a.x, m.y - a.y) * 0.5), q = { x: a.x + Math.cos(an) * of, y: a.y + Math.sin(an) * of, vx: Math.cos(an) * v, vy: Math.sin(an) * v, a: an, mult: mcMult(a) * (gun ? 0.125 : 2), from: 'a', ally: a, ttl: 0.9, hit: new Set(), pierce: gun ? 4 : 0, wide: gun ? 0.5 : 0, size: gun ? 0.24 : 0.3, color: '#ffe066', type: 'phys', sk: a.sk, px: gun ? ['p_bullet', 0.7] : ['hg_rocket', 0.6] }; if (!gun) q.boom = 2.6;
    G.projs.push(q); a.nf = (a.nf || 0) + 1; if (!gun) sfx('rocket'); else if (a.nf % 6 === 1) sfx('gatling');
  }
  if (G.allies.some(a => a.dead)) G.allies = G.allies.filter(a => !a.dead);
}
function drawTurret(a) {   // render.js drawAlly 가 부름
  const [sx, sy] = W2S(a.x, a.y), k = fxCs(), left = Math.cos(a.face) - Math.sin(a.face) < 0; shadow(sx, sy, 16 * k); const kick = a.atkT > 0 && a.atkT < 0.1 ? 1 : 0;
  drawPx({ key: a.kind === 'gun' ? 'mc_gun' : 'mc_rkt', x: a.x - Math.cos(a.face) * 0.05 * kick, y: a.y - Math.sin(a.face) * 0.05 * kick, t: G.time + a.seed, max: 1e9, loop: true, sc: 0.78, a: left ? Math.PI * 0.75 : null, al: a.life < 2 ? 0.55 + 0.45 * Math.sin(G.time * 14) : 1 });
  if (kick) { const M = FX_ART.gn_muzzle; if (M) drawPx({ key: 'gn_muzzle', x: a.x + Math.cos(a.face) * 0.35, y: a.y + Math.sin(a.face) * 0.35, t: 0.04, max: 1e9, sc: 0.5, h: 26, a: a.face, rot: 'p' }); }
  if (P.buffs.mc_over) drawPx({ key: 'bm_elec', x: a.x, y: a.y, t: G.time + a.seed, max: 1e9, loop: true, sc: 0.8, al: 0.7 });
  const h = 62 * k, w = 34; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(sx - w / 2, sy - h, w, 7); ctx.fillStyle = '#5fe08a'; ctx.fillRect(sx - w / 2 + 1, sy - h + 1, (w - 2) * Math.max(0, a.hp / a.maxHp), 3); ctx.fillStyle = '#f2cc70'; ctx.fillRect(sx - w / 2 + 1, sy - h + 4, (w - 2) * Math.max(0, a.life / a.max), 2);
}

// ---- 런처: 열기 ----
function lnCap() { return 100 + (j3Is('launcher') ? plv('ln_p_sink') : 0); }
function lnHeat(n) {
  const S = j3S(), o = S.g; if (P.buffs.ln_stand) n *= 0.6; S.g = Math.min(lnCap(), S.g + n); S.idle = 0; if (o < 60 && S.g >= 60) { addText(PS.x, PS.y - 1, '달아올랐다!', '#ffa840', true); sfx('buff'); }
  if (S.g >= lnCap()) { S.over = 2; addText(PS.x, PS.y - 1.2, '과열!', '#ff5a3c', true); skPx('poof_dark', PS.x, PS.y, { follow: true }); j3Sfx('ln_over', 'nope'); }
}

// ---- 흐르는 시간 ----
function j3aUpdate(dt) {
  const S = j3S(), c = P.cls; if (PS.j3run > 0) PS.j3run -= dt; if (S.aim && (S.aim.t -= dt) <= 0) S.aim = null;
  if (c === 'sharpeye') {
    if (S.idle >= 3) { S.idle = 0; if (S.g > 0) S.g = Math.max(0, S.g - 5); }
    const on = S.zones.some(z => z.k === 'path' && arIn(z, PS.x, PS.y, 0.3)); const n = Math.floor(S.g); if (on !== !!S.onPath || n !== S.rn) { S.onPath = on; S.rn = n; recalc(); }
    for (const z of S.zones) if (z.k === 'path') for (const p of G.projs) if (p.from === 'p' && !p.path && arIn(z, p.x, p.y, 0.2)) p.path = true;
    if (S.hawk) hawkTick(S, dt);
  } else if (c === 'deadeye') {
    if (P.buffs.de_breath && P.buffs.de_breath.max - P.buffs.de_breath.t > 0.25 && PS.moving) { delete P.buffs.de_breath; toast('🤫 숨이 흐트러졌다', '', 900); }
    if (S.mark && !arOk(S.mark)) { S.mark = null; S.g = 0; }
  } else if (c === 'spitfire') { if (S.rel > 0 && (S.rel -= dt) <= 0) { S.g = 6; if (!SFXBUF.sfx_j3_sf_reload) sfx('click'); addText(PS.x, PS.y - 1, '장전 완료', '#f8a4f0'); } }
  else if (c === 'mechanic') {
    j3Add(dt / 3); if (S.ov && !P.buffs.mc_over) { S.ov = false; for (const a of mcTur()) mcExplode(a); G.allies = G.allies.filter(a => !a.dead); }
    for (const z of S.zones) if (z.k === 'dome') for (const p of G.projs) if (p.from === 'm' && !p.weak && p.dmg && Math.hypot(p.x - z.x, p.y - z.y) < z.r) { p.weak = true; p.dmg *= 0.7; }
    for (const p of G.projs) if (p.sk === 'mc_span' && p.from === 'p') for (const a of mcTur()) if (!(p.fix || (p.fix = new Set())).has(a) && Math.hypot(p.x - a.x, p.y - a.y) < 0.8) { p.fix.add(a); const v = Math.min(a.maxHp - a.hp, a.maxHp * 0.12); if (v >= 1) { a.hp += v; addText(a.x, a.y, '+' + Math.round(v), '#7dff8a'); } }
  } else if (c === 'launcher') {
    if (S.over > 0) { if ((S.over -= dt) <= 0) S.g = Math.min(S.g, 50); } else if (S.idle > 1 && S.g > 0) S.g = Math.max(0, S.g - 8 * dt);
    for (const z of S.zones) if (z.k === 'burn' && (z.n -= dt) <= 0 && z.left > 0) { z.n += 1; z.left--; for (const m of mobsAround(z.x, z.y, z.r)) damageMob(m, z.mult, { type: 'phys', sk: 'ln_burn', burn: true, el: 'fire', noKnock: true }); if (z.left % 2) sfx('fire'); }
  }
}
function arIn(z, x, y, pad) { const rx = x - z.x, ry = y - z.y, al = rx * Math.cos(z.a) + ry * Math.sin(z.a); return al > -pad && al < z.len + pad && Math.abs(-rx * Math.sin(z.a) + ry * Math.cos(z.a)) < z.w / 2 + pad; }
function hawkTick(S, dt) {
  const H = S.hawk; H.t -= dt; H.cd -= dt; if (!arOk(H.m) || Math.hypot(H.m.x - PS.x, H.m.y - PS.y) > 13) H.m = arT(12) || arNear(PS.x, PS.y, 12);
  const tx = H.m && H.cd < 0.35 ? H.m.x : PS.x + Math.cos(G.time * 1.6) * 1.5, ty = H.m && H.cd < 0.35 ? H.m.y : PS.y + Math.sin(G.time * 1.6) * 1.5, q = Math.min(1, dt * (H.m && H.cd < 0.35 ? 11 : 5)); const ox = H.x, oy = H.y; H.x += (tx - H.x) * q; H.y += (ty - H.y) * q; if (Math.hypot(H.x - ox, H.y - oy) > 0.01) H.left = (H.x - ox) - (H.y - oy) < 0; H.h += ((H.m && H.cd < 0.2 ? 24 : 78) - H.h) * Math.min(1, dt * 9);
  if (H.cd <= 0) { H.cd = 1; if (H.m && H.n > 0) { H.n--; const m = H.m; skPx('se_claw', m.x, m.y, { a: Math.atan2(m.y - PS.y, m.x - PS.x), sc: 1.3, h: 8 }); sfx('swing'); for (const o of new Set([m, ...mobsAround(m.x, m.y, 1.8)])) damageMob(o, H.mult, { type: 'phys', sk: 'se_hawk', noKnock: true }); } }
  if (H.t <= 0) { S.hawk = null; skPx('poof', H.x, H.y, { sc: 0.5, h: H.h }); }
}

// ---- 쓸 수 있는가 ----
function j3aPre(id, s) {
  const S = j3S(), no = t => { if (!arAuto()) { toast(t, 'warn', 1300); sfx('nope'); } return false; };
  if (P.cls === 'spitfire' && S.rel > 0 && id !== 'sf_scope' && s.cls === 'spitfire') return no('🔶 장전하는 중입니다');
  if (s.cost && S.g < s.cost) return no(`⚙️ 부품 ${s.cost}개가 필요합니다 (지금 ${Math.floor(S.g)})`);
  if (s.heat || id === 'ln_end') { if (S.over > 0) return no('♨️ 과열 — 포가 식는 중입니다'); }
  if (id === 'ln_stand' && P.buffs.ln_stand) { delete P.buffs.ln_stand; PS.cds[id] = 1; sfx('click'); toast('🏗️ 받침대를 접었다', '', 900); return false; }
  return true;
}
function j3aAutoOk(id, m, isBoss, d) {
  const S = j3S(), s = SKILLS[id];
  if (id === 'ln_stand') return false; if (id === 'se_path') return !S.zones.length && (isBoss || G.mobs.length > 3); if (id === 'se_hawk') return !S.hawk;
  if (P.cls === 'spitfire' && s.cls === 'spitfire' && id !== 'sf_scope') return !(S.rel > 0) && (id !== 'sf_burst' || S.g <= 2);
  if (id === 'mc_gat' || id === 'mc_rocket') { const L = mcTur().filter(a => Math.hypot(a.x - PS.x, a.y - PS.y) < 10 && a.life > 2); return S.g >= s.cost && L.length < 3 && (id === 'mc_gat' ? L.filter(a => a.kind === 'gun').length < 2 : !L.some(a => a.kind === 'rkt')); }
  if (id === 'mc_wall') return isBoss && S.g >= 6; if (id === 'mc_titan') return !G.allies.some(a => a.kind === 'titan');
  if (s.heat) return !(S.over > 0) && S.g + s.heat < lnCap(); if (id === 'ln_end') return !(S.over > 0) && S.g >= 60;
  return true;
}
function j3aAuto(m, isBoss, d) {
  const S = j3S();
  switch (P.cls) {
    case 'sharpeye': return d < 11; case 'deadeye': return S.mark === m;
    case 'weaponmaster': return (!wmReady(wmW()) || G.time - S.sw > 2) && wmOwn().some(w => w !== wmW() && wmReady(w));
    case 'spitfire': return !(S.rel > 0) && m.sfe && m.sfe.t > G.time && m.sfe.el === S.el;
    case 'mechanic': { const L = mcTur(); return L.length >= 2 && (isBoss || G.mobs.length > 4) && (S.g >= 6 || Math.min(...L.map(a => a.life)) < 8); }
    case 'launcher': return S.g >= 82 || S.over > 0.6;
  } return false;
}
function j3Strafe(m, d) {   // 자동전투 샤프아이: 멈추지 않고 옆으로 돎
  if (!j3Is('sharpeye')) return false; const S = j3S(), a = Math.atan2(PS.y - m.y, PS.x - m.x), R = Math.max(4, Math.min(7, d));
  if (!S.side || G.time - S.sideT > 1.6) { S.side = -(S.side || 1); S.sideT = G.time; }
  for (let i = 0; i < 2; i++) { const b = a + S.side * 0.45, x = m.x + Math.cos(b) * R, y = m.y + Math.sin(b) * R; if (!G.map.isBlocked(x, y) && clearLine(PS.x, PS.y, x, y, 0.35) && !iaHazard(x, y)) { iaGo(x, y, true); return true; } S.side = -S.side; S.sideT = G.time; }
  return false;
}
function j3aBasicR() { return j3Is('weaponmaster') ? [9, 8, 3, 2.6][wmW()] : null; }

// ---- 스킬 ----
function j3aCast(id, s, lv, ang, mult) {
  const S = j3S(), type = 'phys', hit = (m, k, o) => damageMob(m, k, Object.assign({ type, sk: id, noKnock: true }, o || {})), line = (L, w, k, o) => { for (const { m } of j3LineHits(PS.x, PS.y, ang, L, w)) hit(m, k, o); };
  if (P.cls === 'weaponmaster' && s.cls === 'weaponmaster') { if (P.buffs.wm_haste) PS.cds[id] *= 0.8; if (S.first) { S.first = false; mult *= 1.25; } }
  if (s.cost) S.g -= s.cost; if (s.heat) lnHeat(s.heat);
  const aimed = (sec, col, fire) => { const T = arT(16); S.aim = { t: sec, max: sec, T, a: ang, col }; PS.swing = Math.max(PS.swing, sec); skPx('de_charge', PS.x, PS.y, { follow: true, sc: 0.8, spd: 1.5 / sec, h: 10, max: sec + 0.05 }); sfx('buff'); j3Later(sec, () => { const U = arOk(T) ? T : arT(16), a = arAng(U); PS.face = a; PS.swing = 0.25; G.shake = Math.max(G.shake, 7); skPx('gn_muzzle', PS.x, PS.y, { a, rot: true, sc: 1.8 }); fire(a, U); }); };
  switch (id) {
    // ---- 샤프아이 ----
    case 'se_wind': PS.j3run = 0.7; for (let i = 0; i < s.count; i++) j3Later(i * s.gap, () => { const a = j3Aim(); PS.face = a; PS.swing = 0.2; arShoot(id, a, s, mult); if (!i) skPx('h_wind', PS.x + Math.cos(a) * 0.6, PS.y + Math.sin(a) * 0.6, { a, h: 20, sc: 0.9 }); sfx('bow'); }); return null;
    case 'se_gale': PS.j3run = s.shots * s.gap + 0.3; skRing('f_ring', PS.x, PS.y, 1.6); for (let i = 0; i < s.shots; i++) j3Later(i * s.gap, () => { const T = arNear(PS.x, PS.y, 11), a = T ? arAng(T) + rand(-0.03, 0.03) : j3Aim(); PS.face = a; PS.swing = 0.2; arShoot(id, a, s, mult); if (i % 2 === 0) sfx('bow'); }); return null;
    case 'se_path': S.zones = S.zones.filter(z => z.k !== 'path'); S.zones.push({ k: 'path', x: PS.x, y: PS.y, a: ang, len: 6, w: 2, r: 3, t: s.dur, max: s.dur, map: G.map.id }); for (let i = 0; i < 4; i++) skLater(i * 0.06, () => skPx('se_leaf', PS.x + Math.cos(ang) * (0.8 + i * 1.5), PS.y + Math.sin(ang) * (0.8 + i * 1.5), { sc: 0.9, max: 1.2 })); sfx('whoosh'); return null;
    case 'se_hawk': S.hawk = { t: s.dur + 0.6, n: s.hits, cd: 0.8, mult, x: PS.x, y: PS.y, h: 120, m: arT(12) || arNear(PS.x, PS.y, 12) }; j3Sfx('se_hawk', 'summon'); addText(PS.x, PS.y - 1, '매 부르기', '#ecd08c', true); return null;
    case 'se_far': { const [x, y] = j3Spot(s.range); PS.j3run = 1; addFx({ k: 'mark', x, y, r: s.r, col: s.col, max: s.ticks * s.gap + 0.4 }); for (let i = 0; i < 6; i++) skLater(i * 0.05, () => skPx('se_arrow', PS.x, PS.y, { a: -Math.PI * 0.75 + (i - 2.5) * 0.12, rot: 'p', h: 40 + i * 26, max: 0.25 })); j3Sfx('se_ult', 'bow'); for (let i = 0; i < 5; i++) skPx('se_leaf', x, y, { loop: true, max: s.ticks * s.gap + 0.3, al: 0.75, t0: i * 0.5, orb: { x, y, r: s.r * 0.65, a: i * 1.257, w: 1.4 } });
      for (let i = 0; i < s.ticks; i++) { const at = 0.35 + i * s.gap; if (i % 2 === 0) skLater(at - 0.2, () => { const a = i * 2.4, q = i ? s.r * 0.42 : 0; skRing('se_rain', x + Math.cos(a) * q, y + Math.sin(a) * q, s.r * 0.72, { a: i % 4 ? Math.PI * 0.75 : null }); }); j3Later(at, () => { for (const m of mobsAround(x, y, s.r)) hit(m, mult); if (i % 2 === 0 && !SFXBUF.sfx_j3_se_ult) sfx('bow'); }); } return null; }
    // ---- 데드아이 ----
    case 'de_rapid': { let T = arT(13); PS.swing = 0.35; for (let i = 0; i < s.count; i++) j3Later(i * s.gap, () => { if (!arOk(T)) T = arT(13); const a = arAng(T); PS.face = a; arShoot(id, a + (i % 2 ? 0.02 : -0.02), s, mult, arOnly(T)); sfx('bow'); }); return null; }
    case 'de_vital': { const T = arT(13), a = arAng(T); PS.face = a; if (S.g >= 5) PS.cds[id] *= 0.5; (S.fcd = S.fcd || {})[id] = PS.cds[id]; skPx('de_open', PS.x + Math.cos(a) * 0.7, PS.y + Math.sin(a) * 0.7, { a, h: 20, sc: 0.6 }); arShoot(id, a, s, mult, arOnly(T)); sfx('bow'); return null; }
    case 'de_back': { const T = arT(13), a = arAng(T); (S.fcd = S.fcd || {})[id] = PS.cds[id]; arRoll(a + Math.PI, s.back); PS.face = a; j3Later(0.12, () => { const b = arAng(arOk(T) ? T : arT(15)); PS.face = b; PS.swing = 0.2; arShoot(id, b, s, mult, arOnly(T)); sfx('bow'); }); return null; }
    case 'de_last': aimed(s.aim, '#ff5a78', (a, T) => { arShoot(id, a, s, mult * (1 + 0.04 * Math.floor(S.g)), arOnly(T)); skPx('de_open', PS.x + Math.cos(a), PS.y + Math.sin(a), { a, h: 20 }); j3Sfx('de_ult', 'gun', 'crit'); }); return null;
    // ---- 웨폰마스터 ----
    case 'wm_r1': { const a = j3Aim(); arMuzzle(a, 1.3); arShoot(id, a, s, mult, { o: { noDef: true } }); sfx('gun'); return null; }
    case 'wm_r2': arMuzzle(ang, 1.5); arLine(PS.x, PS.y, ang, s.len, 1); G.shake = Math.max(G.shake, 4); line(s.len, s.w, mult); sfx('gun'); return null;
    case 'wm_r3': aimed(s.aim, '#cfe0ff', a => { arShoot(id, a, s, mult); sfx('gun'); }); PS.atkT = 0; return null;
    case 'wm_p1': PS.swing = s.shots * s.gap; for (let i = 0; i < s.shots; i++) j3Later(i * s.gap, () => { const a = j3Aim(); PS.face = a; arMuzzle(a + (i % 2 ? 0.12 : -0.12), 0.8); arShoot(id, a + rand(-0.06, 0.06), s, mult); if (i % 2 === 0) sfx('gun'); }); return null;
    case 'wm_p2': { const T = arT(12), a = arAng(T), mv = PS.moving && !arAuto() ? PS.face : null; const K = Input.keys; let ix = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), iy = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0); arRoll(ix || iy ? Math.atan2(iy - ix, ix + iy) : a + Math.PI * 0.6 * (Math.floor(G.time) % 2 ? 1 : -1), s.back); for (let i = 0; i < s.count; i++) j3Later(0.1 + i * s.gap, () => { const b = arAng(arOk(T) ? T : arT(12)); PS.face = b; PS.swing = 0.2; arMuzzle(b, 0.9); arShoot(id, b, s, mult); sfx('gun'); }); return null; }
    case 'wm_p3': { let t = arT(s.r), from = { x: PS.x, y: PS.y }; arMuzzle(arAng(t), 1); sfx('gun'); const seen = new Map(); for (let j = 0; j <= s.jumps && t; j++) { seen.set(t, (seen.get(t) || 0) + 1); const m = t, f = from; j3Later(j * 0.07, () => { addFx({ k: 'trail', x1: f.x, y1: f.y, x2: m.x, y2: m.y, col: '#ffe066', max: 0.16 }); skPx('wm_ric', m.x, m.y, { h: 18, sc: 0.8, a: Math.atan2(m.y - f.y, m.x - f.x) }); hit(m, mult); }); from = { x: t.x, y: t.y }; const L = G.mobs.filter(o => arOk(o) && (seen.get(o) || 0) < 3 && Math.hypot(o.x - from.x, o.y - from.y) < 5 + mobRadius(o)).sort((p, q) => (seen.get(p) || 0) - (seen.get(q) || 0) || Math.hypot(p.x - from.x, p.y - from.y) - Math.hypot(q.x - from.x, q.y - from.y)); t = L.find(o => o !== m) && (seen.get(L.find(o => o !== m)) || 0) <= (seen.get(m) || 0) ? L.find(o => o !== m) : L[0]; } return null; }
    case 'wm_g1': case 'wm_g3': { const f = id === 'wm_g3'; skPx('gn_shotgun', PS.x, PS.y, { a: ang, rot: true, sc: fxScL('gn_shotgun', ang, s.r + 0.6) * 1.1 }); if (f) for (const q of [-0.28, 0.28, 0]) skPx('wm_breath', PS.x, PS.y, { a: ang + q, rot: 'p', loop: true, t0: q + 0.5, max: 0.55, h: 36, dy: 12, sc: fxScL('hg_flame', ang, s.r) * (q ? 0.8 : 1) }); G.shake = Math.max(G.shake, 4); for (const m of mobsInCone(s.r, s.arc, ang)) { const d = Math.max(0, Math.hypot(m.x - PS.x, m.y - PS.y) - mobHurt(m)); hit(m, mult * (f ? 1 : 1.4 - 0.6 * Math.min(1, d / s.r)), f ? { burn: true, el: 'fire' } : {}); } sfx(f ? 'flamethrower' : 'gun'); sfx('boom'); return null; }
    case 'wm_g2': skPx('gn_shotgun', PS.x, PS.y, { a: ang, rot: true, sc: fxScL('gn_shotgun', ang, s.r + 0.4) }); skPx('lc_push', PS.x + Math.cos(ang) * 0.6, PS.y + Math.sin(ang) * 0.6, { a: ang, sc: 1.2 }); G.shake = Math.max(G.shake, 5); for (const m of mobsInCone(s.r, s.arc, ang)) { hit(m, mult); if (!m.dead && !m.d.boss && !m.d.named && !m.d.still) { const a = Math.atan2(m.y - PS.y, m.x - PS.x); for (let i = 0; i < 12; i++) tryMove(m, Math.cos(a) * 0.2, Math.sin(a) * 0.2, mobRadius(m) * 0.6); } } sfx('gun'); sfx('whoosh'); return null;
    case 'wm_m1': { const x = PS.x, y = PS.y, T = arT(s.dist + 1), D = T ? Math.min(s.dist, Math.max(0.3, Math.hypot(T.x - x, T.y - y) - mobRadius(T) - 0.6)) : s.dist, set = new Set(); j3Step(ang, D, () => { for (const m of mobsAround(PS.x, PS.y, 1.5)) set.add(m); }); for (const { m } of j3LineHits(PS.x, PS.y, ang, 2.4, 2.4)) set.add(m); skPx('wm_line', x, y, { a: ang, rot: 'p', dy: 21, sc: fxScL('wm_line', ang, D + 1.8), h: 22 }); for (const m of set) hit(m, mult); sfx('dash'); return null; }
    case 'wm_m2': skPx('w_smash', PS.x, PS.y, { a: ang, sc: fxScL('w_smash', ang, s.r + 0.3) }); skRing('wm_ring', PS.x + Math.cos(ang) * 1.1, PS.y + Math.sin(ang) * 1.1, 1.8); G.shake = Math.max(G.shake, 4); for (const m of mobsInCone(s.r, s.arc, ang)) hit(m, mult, { stun: s.stun }); sfx('boom'); return null;
    case 'wm_m3': { const a = arAng(arT(11)); PS.face = a; arShoot(id, a, s, mult); sfx('shuriken'); return null; }
    case 'wm_open': { skPx('wm_swap', PS.x, PS.y, { follow: true, sc: 1.2 }); j3Sfx('wm_ult', 'enrage'); const at = i => 0.35 + i * s.gap, say = i => addText(PS.x, PS.y - 1.2, WM[i].name, '#fff0bc', true);
      j3Later(at(0), () => { say(0); const a = arAng(arT(13)); PS.face = a; PS.swing = 0.4; for (let i = 0; i < 3; i++) skLater(i * 0.05, () => arLine(PS.x, PS.y, a + (i - 1) * 0.05, 15, 1.35)); arMuzzle(a, 2); G.shake = 6; sfx('gun'); for (const { m } of j3LineHits(PS.x, PS.y, a, 15, 3.4)) hit(m, mult); });
      j3Later(at(1), () => { say(1); PS.swing = 0.6; for (let i = 0; i < 16; i++) skLater(i * 0.03, () => { const a = i / 16 * 6.283 * 2; arMuzzle(a, 1.1); if (i % 3 === 0) sfx('gun'); skPx('p_bullet', PS.x + Math.cos(a) * 2.4, PS.y + Math.sin(a) * 2.4, { a, rot: 'p', h: 22, max: 0.12 }); }); for (let i = 0; i < 4; i++) j3Later(i * 0.12, () => { for (const m of mobsAround(PS.x, PS.y, s.r)) { if (i % 2) skPx('wm_ric', m.x, m.y, { h: 18, sc: 0.8 }); hit(m, mult / 4); } }); });
      j3Later(at(2), () => { say(2); const a = arAng(arT(s.r)); PS.face = a; PS.swing = 0.4; for (const q of [-0.5, 0, 0.5]) { skPx('gn_shotgun', PS.x, PS.y, { a: a + q, rot: true, sc: fxScL('gn_shotgun', a + q, s.r) }); skPx('wm_breath', PS.x, PS.y, { a: a + q, rot: 'p', loop: true, t0: q + 0.6, max: 0.5, h: 36, dy: 12, sc: fxScL('hg_flame', a + q, s.r * 0.9) }); } G.shake = 8; sfx('gun'); sfx('boom'); for (const m of mobsInCone(s.r, 150, a)) hit(m, mult, { burn: true }); });
      j3Later(at(3), () => { say(3); PS.swing = 0.5; const T = arT(s.r + 2); if (T) { const D = Math.hypot(T.x - PS.x, T.y - PS.y) - mobRadius(T) - 0.8; if (D > 0) j3Step(arAng(T), D); } skRing('wm_spin', PS.x, PS.y, 3.4, { h: 8 }); skLater(0.08, () => skRing('wm_spin', PS.x, PS.y, 3.8, { h: 18, a: Math.PI * 0.75 })); skRing('wm_ring', PS.x, PS.y, 3.6); G.shake = 9; sfx('swing'); sfx('boom'); for (const m of mobsAround(PS.x, PS.y, 4)) hit(m, mult); for (const w of WM) for (let i = 1; i < 4; i++) PS.cds['wm_' + w.k + i] = 0; addText(PS.x, PS.y - 1.6, '무기 기술 초기화!', '#fff0bc', true); }); return null; }
    // ---- 스핏파이어 ----
    case 'sf_shot': case 'sf_twin': { mult *= sfUse(S); const a0 = j3Aim(), L = id === 'sf_twin' ? [S.el, sfNext(S.el)] : [S.el]; PS.face = a0; arMuzzle(a0, 1.4); L.forEach((e, i) => j3Later(i * 0.09, () => { const a = j3Aim(); arShoot(id, a, s, mult, { px: ['sf_' + e, L.length > 1 ? 1.05 : 1.2], o: Object.assign({ sfm: mult }, sfOpts(e)) }); sfx('gun'); sfx(e === 'f' ? 'fire' : e === 'i' ? 'ice' : e === 'z' ? 'zap' : 'magic'); })); return null; }
    case 'sf_burst': mult *= S.g === 1 ? 1.5 : 1; S.g = 6; S.rel = 0; skRing('sf_shell', PS.x, PS.y, s.r); skRing('sf_floor', PS.x, PS.y, s.r, { loop: true, max: 0.6 }); G.shake = Math.max(G.shake, 5); sfx('boom'); for (const m of mobsAround(PS.x, PS.y, s.r)) hit(m, mult, Object.assign({ sfm: mult }, sfOpts(S.el))); addText(PS.x, PS.y - 1, '장전 완료', '#f8a4f0'); return null;
    case 'sf_dragon': { mult *= sfUse(S); const x = PS.x, y = PS.y, L = s.len * j3Reach(); PS.swing = 1; arMuzzle(ang, 2); skPx('sf_beam', x, y, { a: ang, rot: 'p', h: 38, dy: 25, loop: true, max: s.hits * s.gap + 0.35, sc: fxScL('sf_beam', ang, L) }); let e = S.el; j3Sfx('sf_ult', 'enrage');
      for (let i = 0; i < s.hits; i++) { const q = e; e = sfNext(e); j3Later(0.08 + i * s.gap, () => { G.shake = Math.max(G.shake, 7); sfx(q === 'f' ? 'fire' : q === 'i' ? 'ice' : q === 'z' ? 'zap' : 'boom'); for (let j = 1; j < 6; j++) skLater(j * 0.02, () => skPx({ f: 'h_fire', i: 'h_ice', z: 'h_zap', r: 'h_rune' }[q], x + Math.cos(ang) * L * j / 6, y + Math.sin(ang) * L * j / 6, { h: 20, sc: 1.3, a: ang })); for (const { m } of j3LineHits(x, y, ang, L, s.w)) hit(m, mult, Object.assign({ sfm: mult * 0.4 }, sfOpts(q))); }); } return null; }
    // ---- 메카닉 ----
    case 'mc_gat': case 'mc_rocket': { const [x, y] = j3Spot(5); mcAdd(id === 'mc_gat' ? 'gun' : 'rkt', id, x, y, s.dur); return null; }
    case 'mc_titan': { const [x, y] = j3Spot(6); G.allies = G.allies.filter(a => a.kind !== 'titan'); mcAdd('titan', id, x, y, s.dur + 0.2); toast('🤖 드베르그 거신이 내려왔다', 'good', 1800); return null; }
    case 'mc_wall': { const [x, y] = arAuto() ? [PS.x, PS.y] : j3Spot(s.range); S.zones = S.zones.filter(z => z.k !== 'dome'); S.zones.push({ k: 'dome', x, y, r: s.r, t: s.dur, max: s.dur, map: G.map.id }); skRing('f_ring', x, y, s.r); sfx('guard'); return null; }
    case 'mc_span': { const a = j3Aim(); PS.face = a; arShoot(id, a, s, mult); arMuzzle(a, 0.7); sfx('gun'); return null; }
    // ---- 런처 ----
    case 'ln_gren': PS.swing = 0.35; for (let i = 0; i < s.count; i++) j3Later(i * s.gap, () => { const a = j3Aim() + (i - 1) * 0.05; PS.face = a; arMuzzle(a, 1.2); arShoot(id, a, s, mult); sfx('rocket'); }); return null;
    case 'ln_barrage': { const [x, y] = j3Spot(s.range * j3Reach()); addFx({ k: 'mark', x, y, r: s.r, col: s.col, max: s.ticks * s.gap + 0.6 }); arMuzzle(ang, 1.8); sfx('rocket');
      for (let i = 0; i < s.ticks; i++) { const a = i * 2.51 + ang, q = i ? s.r * 0.48 : 0, px = x + Math.cos(a) * q, py = y + Math.sin(a) * q, at = 0.45 + i * s.gap; skLater(at - 0.42, () => skRing('ln_drop', px, py, s.r * 0.62, { a: i % 2 ? Math.PI * 0.75 : null })); j3Later(at, () => { skRing('hg_boom', px, py, s.r * 0.6); G.shake = Math.max(G.shake, 6); sfx('boom'); for (const m of mobsAround(x, y, s.r)) hit(m, mult); }); } return null; }
    case 'ln_burn': { const [x, y] = j3Spot(s.range * j3Reach()); arMuzzle(ang, 1.2); sfx('rocket'); S.zones.push({ k: 'burn', x, y, r: s.r, t: s.dur + 0.3, max: s.dur + 0.3, n: 0.3, left: s.ticks, mult, map: G.map.id }); skRing('ln_ring', x, y, s.r); sfx('fire'); return null; }
    case 'ln_stand': P.buffs.ln_stand = { t: 9999, max: 9999 }; PS.target = null; skPx('ln_stand', PS.x, PS.y, { follow: true }); toast('🏗️ 받침대를 폈다 (다시 쓰거나 대쉬하면 접음)', 'good', 1600); sfx('guard'); return null;
    case 'ln_end': { const L = s.len * j3Reach(), T = s.hits * s.gap; PS.swing = T + 0.8; PS.armorT = Math.max(PS.armorT || 0, T + 0.7); skPx('ln_charge', PS.x, PS.y, { follow: true, h: 10, max: 0.6, spd: 2 }); j3Sfx('ln_ult', 'enrage');
      j3Later(0.55, () => { const a = arAng(arT(L)); PS.face = a; const x = PS.x, y = PS.y; skPx('ln_beam', x, y, { a, rot: 'p', h: 38, dy: 25, loop: true, max: T + 0.25, sc: fxScL('ln_beam', a, L) }); arMuzzle(a, 2.2);
        for (let i = 0; i < s.hits; i++) j3Later(0.03 + i * s.gap, () => { G.shake = Math.max(G.shake, 9); sfx('boom'); for (const q of [0.3, 0.6, 0.9]) skRing('boom', x + Math.cos(a) * L * q * (0.85 + 0.1 * (i % 2)), y + Math.sin(a) * L * q * (0.85 + 0.1 * (i % 2)), 1.5); let big = false; for (const { m } of j3LineHits(x, y, a, L, s.w)) { if (m.d.boss && arOk(m)) big = true; hit(m, mult); } if (big) { PS.cds[id] = Math.max(0, (PS.cds[id] || 0) - 3); j3Heal((P.d.maxHp - P.hp) * 0.01); } }); j3Later(T + 0.05, () => { S.g = 0; S.idle = 0; }); }); return null; }
  }
  return { s, mult };
}

// ---- V ----
function j3aIdentity(S, k, ang, x, y) {
  switch (P.cls) {
    case 'sharpeye': S.g -= 10; P.buffs.se_tail = { t: 6, max: 6 }; skPx('se_tail', x, y, { follow: true }); skPx('se_leaf', x, y, { follow: true, max: 1 }); j3Sfx('se_v', 'buff'); break;
    case 'deadeye': S.g = 0; P.buffs.de_open = { t: 5, max: 5 }; skPx('de_breath', x, y, { follow: true }); skPx('de_open', x, y, { h: 30, sc: 0.8 }); if (S.mark) skPx('de_open', S.mark.x, S.mark.y, { h: 24 }); j3Sfx('de_v', 'crit', 'enrage'); break;
    case 'launcher': { const h = S.g; S.g = 0; S.over = 0; S.idle = 0; skRing('ln_ring', x, y, 3.4); skRing('boom', x, y, 2.4); G.shake = Math.max(G.shake, 4 + h / 20); j3Sfx('ln_v', 'flamethrower', 'boom'); for (const m of mobsAround(x, y, 3.4)) damageMob(m, 1.2 * h / 10 * k, { type: 'phys', sk: 'ln_v', burn: true, el: 'fire' }); break; }
  }
}
function j3aTap() {   // 게이지 · 재사용 규칙이 따로인 V. true = 여기서 다 함
  const S = j3S();
  if (P.cls === 'weaponmaster') { wmSwap(); return true; }
  if (P.cls === 'spitfire') { if (PS.j3cd > 0) return true; S.el = sfNext(S.el); PS.j3cd = J3_ID.spitfire.cd; addText(PS.x, PS.y - 1, SF_NAME[S.el] + ' 탄', SF_COL[S.el], true); sfx('click'); return true; }
  if (P.cls === 'mechanic') {
    if (PS.j3cd > 0) return false; const L = mcTur(); if (!L.length) { toast('⚙️ 과부하할 터렛이 없습니다', 'warn', 1200); sfx('nope'); return true; }
    PS.j3cd = J3_ID.mechanic.cd; P.buffs.mc_over = { t: 6, max: 6 }; S.ov = true; for (const a of L) { a.life = Math.max(a.life, 6.5); skPx('mc_over', a.x, a.y, { sc: 0.7 }); } j3Sfx('mc_v', 'enrage'); return true;
  } return false;
}
function j3Init(S) { const c = S.cls; j3fInit(S); j3sInit(S); if (c === 'spitfire') { S.g = 6; S.el = 'f'; } else if (c === 'mechanic') S.g = 4; else if (c === 'weaponmaster') { S.w = 0; S.seen = [0]; S.sw = -9; S.g = 1; } else if (c === 'deadeye') S.markT = S.wT = -9; return S; }
function j3Hot(S) { const D = J3_ID[P.cls], c = P.cls; if (j3Fi()) return j3fHot(S); if (j3Sh()) return j3sHot(S); if (c === 'weaponmaster' || c === 'spitfire') return false; if (c === 'mechanic') return !(PS.j3cd > 0) && mcTur().length > 0; if (c === 'launcher') return S.g >= 60; return S.g >= D.need; }
function j3HudTxt(S) { return j3Fi() ? j3fHudTxt(S) : j3Sh() ? j3sHudTxt(S) : P.cls === 'weaponmaster' ? WM[S.w].icon : P.cls === 'spitfire' ? (S.rel > 0 ? '…' : SF_ICON[S.el] + S.g) : '' + Math.floor(S.g); }
function j3aRowInfo(id, lv) {   // 스킬창: 무기 숙련 한 줄에 세 기술의 배율
  const s = SKILLS[id]; if (s.slot) return WM.map(w => { const q = SKILLS['wm_' + w.k + s.slot]; return `${w.icon} ${q.name}`; }).join(' · ');
  if (!s.line3) return null; const k = WM.find(w => w.line === id).k; return [1, 2, 3].map(i => { const q = SKILLS['wm_' + k + i], n = q.shots || q.count || (q.jumps ? q.jumps + 1 : 1); return `${q.name} ${Math.round(skillMult(q, Math.max(1, lv)) * 100)}%${n > 1 ? `×${n}` : ''}`; }).join(' · ') + ` · 재사용 ${s.cd}초`;
}

// ---- 그림 ----
Object.assign(SKFX_PROJ, { se_wind: ['se_arrow', 0.95], se_gale: ['se_gale', 1], de_rapid: ['de_arrow', 1], de_vital: ['de_vital', 1.25], de_back: ['de_vital', 1], de_last: ['de_last', 2], wm_r1: ['wm_ap', 1.2], wm_r3: ['wm_ap', 2], wm_p1: ['p_bullet', 0.8], wm_p2: ['p_bullet', 0.9], wm_m3: ['wm_dagger', 1], mc_span: ['p_bullet', 0.9], ln_gren: ['ln_gren', 1.15] });
Object.assign(SKFX_HIT, { se_wind: 'h_wind', se_gale: 'h_wind', se_far: 'h_wind', de_rapid: 'h_crim', de_vital: 'h_crim', de_back: 'h_crim', de_last: 'h_crim', wm_r1: 'h_bullet', wm_r2: 'h_bullet', wm_r3: 'h_bullet', wm_p1: 'h_bullet', wm_p2: 'h_bullet', wm_g1: 'h_bullet', wm_g2: 'h_blunt', wm_g3: 'h_fire', wm_m2: 'h_blunt', wm_open: 'h_bullet', sf_shot: 'h_rune', sf_twin: 'h_rune', sf_burst: 'h_rune', sf_dragon: 'h_rune', mc_gat: 'h_bullet', mc_span: 'h_bullet', mc_rocket: 'h_fire', mc_titan: 'h_blunt', ln_gren: 'h_fire', ln_barrage: 'h_fire', ln_burn: 'h_fire', ln_end: 'h_fire', ln_v: 'h_fire' });
Object.assign(SKFX_R0, { se_rain: 84, sf_shell: 84, sf_floor: 50, mc_dome: 45, mc_slam: 100, ln_drop: 62, ln_ring: 92, wm_ring: 62, wm_spin: 60 });
Object.assign(SKFX_LAYER, { wm_ring: 1, sf_floor: 1, mc_slam: 1, ln_ring: 1 });
Object.assign(SKFX_L0, { ln_beam: 190, sf_beam: 190, wm_line: 108 });
Object.assign(J3_FX, {
  sharpeye: ['se_arrow', 'se_gale', 'se_rain', 'se_leaf', 'se_hawk', 'se_claw', 'se_tail', 'h_wind'],
  deadeye: ['de_arrow', 'de_vital', 'de_last', 'de_open', 'de_charge', 'de_breath', 'h_crim', 'gn_muzzle'],
  weaponmaster: ['wm_ap', 'wm_line', 'wm_ric', 'wm_breath', 'wm_dagger', 'wm_ring', 'wm_spin', 'wm_swap', 'de_charge', 'gn_muzzle', 'gn_shotgun', 'lc_push', 'w_smash', 'h_bullet', 'h_blunt', 'h_fire'],
  spitfire: ['sf_f', 'sf_i', 'sf_z', 'sf_r', 'sf_beam', 'sf_shell', 'sf_react', 'sf_floor', 'sf_scope', 'h_rune', 'h_fire', 'h_ice', 'h_zap', 'gn_muzzle'],
  mechanic: ['mc_gun', 'mc_rkt', 'mc_gen', 'mc_dome', 'mc_over', 'mc_slam', 'bm_elec', 'hg_rocket', 'hg_boom', 'gn_muzzle', 'h_bullet', 'h_fire', 'h_blunt'],
  launcher: ['ln_gren', 'ln_drop', 'ln_ring', 'ln_beam', 'ln_charge', 'ln_stand', 'cv_flame_s', 'hg_boom', 'gn_muzzle', 'h_fire'],
});
function arEll(x, y, r, fill, stroke, w) { const [sx, sy] = W2S(x, y); ctx.beginPath(); ctx.ellipse(sx, sy, r * SKFX_TILE, r * SKFX_TILE * HH / HW, 0, 0, 7); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w || 2; ctx.stroke(); } }
function j3aFloor() {
  const S = j3S();
  for (const z of S.zones) { const al = Math.min(1, z.t * 2, (z.max - z.t) * 4 + 0.2);
    if (z.k === 'path') {
      const cx = Math.cos(z.a), cy = Math.sin(z.a), P4 = [[0, -1], [z.len, -1], [z.len, 1], [0, 1]].map(([l, q]) => W2S(z.x + cx * l - cy * q * z.w / 2, z.y + cy * l + cx * q * z.w / 2)); ctx.save(); ctx.globalAlpha = al; ctx.beginPath(); P4.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = 'rgba(152,216,80,.2)'; ctx.fill(); ctx.strokeStyle = 'rgba(204,245,138,.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(240,255,208,.8)'; ctx.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const l = ((G.time * 5 + i * 0.77) % z.len), q = ((i * 0.37) % 1 - 0.5) * z.w * 0.8, a = W2S(z.x + cx * l - cy * q, z.y + cy * l + cx * q), l2 = Math.min(z.len, l + 0.7), b = W2S(z.x + cx * l2 - cy * q, z.y + cy * l2 + cx * q); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } ctx.restore();
    } else if (z.k === 'burn') { ctx.save(); ctx.globalAlpha = al; arEll(z.x, z.y, z.r, 'rgba(216,58,26,.28)', 'rgba(255,168,64,.6)', 2); ctx.restore(); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = z.r * Math.sqrt((i + 0.3) / 9) * 0.92; j3mPx('cv_flame_s', z.x + Math.cos(a) * q, z.y + Math.sin(a) * q, { sc: 0.5 + 0.12 * (i % 3), t: G.time + i * 0.37, al: al * 0.85 }); } }
    else if (z.k === 'dome') { ctx.save(); ctx.globalAlpha = al; arEll(z.x, z.y, z.r, 'rgba(92,224,255,.12)', 'rgba(150,235,255,.5)', 2); ctx.restore(); j3mPx('mc_gen', z.x, z.y, { sc: 0.8, al }); } }
  if (P.buffs.ln_stand && j3Is('launcher')) arEll(PS.x, PS.y, 0.9, 'rgba(120,70,30,.45)', 'rgba(255,168,64,.85)', 3);
}
function j3aBody() {   // 몬스터보다 위
  const S = j3S(), c = P.cls, k = fxCs();
  for (const z of S.zones) if (z.k === 'dome') j3mPx('mc_dome', z.x, z.y, { sc: fxScR('mc_dome', z.r), al: 0.5 * Math.min(1, z.t * 2) });
  if (c === 'sharpeye') { if (S.hawk) { const H = S.hawk; j3mPx('se_hawk', H.x, H.y, { sc: 1.25, h: H.h, a: H.left ? Math.PI * 0.75 : null }); } if (P.buffs.se_tail) j3mPx('se_leaf', PS.x, PS.y, { sc: 0.85, al: 0.55 }); }
  if (S.mark && arOk(S.mark) && c === 'deadeye') {   // 한 적 고정 표식
    const m = S.mark, [sx, sy] = W2S(m.x, m.y), y = sy - (m._sprH || 60) * 0.5, R = Math.min(46, 20 + 8 * mobRadius(m)) * (1 + 0.04 * Math.sin(G.time * 6)), n = Math.floor(S.g), open = !!P.buffs.de_open; ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = open ? '#ffdcd8' : '#f0607a'; ctx.lineWidth = open ? 3 : 2;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + G.time * (open ? 2 : 0.6); ctx.beginPath(); ctx.arc(sx, y, R, a + 0.25, a + 1.32); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * (R - 6), y + Math.sin(a) * (R - 6)); ctx.lineTo(sx + Math.cos(a) * (R + 7), y + Math.sin(a) * (R + 7)); ctx.stroke(); }
    for (let i = 0; i < 5; i++) { const px = sx + (i - 2) * 11, py = y + R + 13; ctx.beginPath(); ctx.moveTo(px, py - 5); ctx.lineTo(px + 4.5, py); ctx.lineTo(px, py + 5); ctx.lineTo(px - 4.5, py); ctx.closePath(); ctx.fillStyle = i < n ? '#ff6a80' : 'rgba(30,8,16,.7)'; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1; ctx.stroke(); } ctx.restore();
  }
  if (S.aim) {   // 조준선
    const q = 1 - S.aim.t / S.aim.max, T = arOk(S.aim.T) ? S.aim.T : null, [ax, ay] = W2S(PS.x, PS.y), a = arAng(T), [bx, by] = T ? W2S(T.x, T.y) : W2S(PS.x + Math.cos(a) * 13, PS.y + Math.sin(a) * 13), up = 26 * k; ctx.save(); ctx.strokeStyle = S.aim.col; for (const [w, al] of [[7, 0.18], [2, 0.5 + 0.5 * q]]) { ctx.globalAlpha = al; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(ax, ay - up); ctx.lineTo(bx, by - up); ctx.stroke(); } ctx.globalAlpha = 0.9; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by - up, 12 + 40 * (1 - q), 0, 7); ctx.stroke(); ctx.restore();
  }
  if (c === 'launcher' && S.g >= 60) j3mPx('cv_flame_s', PS.x, PS.y, { sc: 0.7, al: S.over > 0 ? 0.75 : 0.2 + 0.4 * (S.g - 60) / 40 });
  if (c === 'mechanic' && P.buffs.mc_over) j3mPx('bm_elec', PS.x, PS.y, { sc: 0.9, al: 0.35 });
  if (c === 'weaponmaster' && S.vDown != null && performance.now() - S.vDown > 220) {   // 무기 고르기
    const [sx, sy0] = W2S(PS.x, PS.y), sy = sy0 - 30, pick = wmPick(), own = wmOwn(); ctx.save(); ctx.textAlign = 'center'; ctx.font = '800 14px Pretendard, sans-serif'; [[0, -78], [104, 0], [0, 78], [-104, 0]].forEach(([dx, dy], i) => { const on = i === pick, has = own.includes(i); ctx.globalAlpha = has ? 1 : 0.4; ctx.beginPath(); ctx.arc(sx + dx, sy + dy, on ? 37 : 32, 0, 7); ctx.fillStyle = on ? 'rgba(168,116,40,.95)' : 'rgba(28,18,8,.82)'; ctx.fill(); ctx.strokeStyle = i === S.w ? '#fff0bc' : '#a87428'; ctx.lineWidth = i === S.w ? 3 : 2; ctx.stroke(); strokeText(WM[i].name, sx + dx, sy + dy + 5, has ? '#fff0bc' : '#998', 3); }); ctx.restore();
  }
}
