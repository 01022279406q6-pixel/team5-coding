// 하드 보스 기믹 — 팀원 C 파일 (hard_boss.js 의 HB 에 등록) · v0.54
// 6막: 흐베라 「얼어붙는 샘」 · 무르크 「발자국」 · 니드호그 「가짜 등불」 / 종막 4천왕: 가름 「사슬 둘」 · 흐림 「되살아나는 더미」 · 헬의 그림자 「움직이는 빛줄기」 · 요르문간드 「머리 둘」
// 노말 기믹 코드(boss.js)는 그대로 두고, 상태 객체(m.spring · G.fog · m.obl · m.piles · G.tele …)를 훅에서 바꿔 하드 규칙을 얹는다.

// ---------- 공용 도우미 ----------
// v0.54 하드: 단축키 스킬 n 개를 t 초 봉인 (헤르모드 「오딘의 명령」과 같은 방식 — PS.cds)
function hbcSeal(n, t) {
  const ids = (P.hot || []).filter(Boolean).sort(() => Math.random() - 0.5).slice(0, n); const names = [];
  for (const id of ids) { PS.cds[id] = Math.max(PS.cds[id] || 0, t); const s = SKILLS[id]; if (s) names.push(s.icon + ' ' + s.name); }
  return names;
}
function hbcPts(id, key, n) { const out = []; for (let i = 0; i < n; i++) { const q = id === G.map.id ? infPt(key + i) : MAP_ART[id] && MAP_ART[id].pts[key + i]; if (q) out.push(q); } return out; }   // v0.55 무한: 섬에서는 보스방 지점 + 이동량
// 새로 생긴 경고 장판 중 조건에 맞는 것에 한 번만 fn (boss.js 패턴이 만든 장판을 하드에서 고치기)
function hbcTele(test, fn) { for (const t of G.tele) if (!t.hbc && test(t)) { t.hbc = true; fn(t); } }
function hbcRing(x, y, r, col, w, dash) { ctx.strokeStyle = col; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); if (dash) ctx.setLineDash([]); }

// ---------- 7-1 흐베라 「얼어붙는 샘」 ----------
// 샘이 12초마다 하나씩 차례로 얼어붙음(얼음 위는 미끄러짐). 흐베라는 녹은 샘에만 숨어 회복. 숨은 샘을 3번 때리면 얼어(15초) 회복이 끊김
const HBC_ICE_CYCLE = 12, HBC_ICE_R = 2.6, HBC_FREEZE_HITS = 3, HBC_FREEZE_T = 15, HBC_SLIDE = 0.8;
Object.assign(MONSTERS, { hb_spring: { name: '흐베라의 샘', lv: 84, hp: 3, atk: 0, def: 0, spd: 0, still: true, noXp: true, size: 1.2, shape: 'slime', color: '#7fd0ff', loot: [] } });
function hbcHv() { return G.hb.hv || (G.hb.hv = { t0: G.time, ice: {}, rot: -1, vx: 0, vy: 0, lx: PS.x, ly: PS.y }); }
function hbcFrozen(i) {
  const H = hbcHv(), n = hbcPts(G.map.id, 'spring', 4).length; if (!n) return false;
  return i === Math.floor((G.time - H.t0) / HBC_ICE_CYCLE) % n || (H.ice[i] || 0) > G.time;
}
HB.hvera = {
  kill() { const H = G.hb.hv; if (H && H.prop) { H.prop.dead = true; H.prop = null; } },   // v0.54 검토: 숨은 채 쓰러지면 샘 소품도 치움
  tick(m, dt) {
    const H = hbcHv(), sp = hbcPts(G.map.id, 'spring', 4); if (!sp.length) return false;
    const rot = Math.floor((G.time - H.t0) / HBC_ICE_CYCLE) % sp.length;
    if (rot !== H.rot) { if (H.rot < 0) toast('❄ 하드: 샘이 차례로 얼어붙는다! 얼음 위는 미끄럽다 · 흐베라는 녹은 샘에서만 회복', 'warn', 2600); H.rot = rot; sfx('ice'); addFx({ k: 'ring', x: sp[rot][0], y: sp[rot][1], r: HBC_ICE_R, col: '#dff6ff', max: 0.6 }); }
    // 숨은 샘: 언 샘이면 녹은 샘으로 옮김, 다 얼었으면 바로 나옴 / 숨는 동안 그 샘이 얼면 회복이 끊김
    const S = m.spring;
    if (S && !S.hbc) {
      S.hbc = true;
      if (hbcFrozen(S.i)) { const ok = sp.map((q, i) => i).filter(i => !hbcFrozen(i)); if (ok.length) { const j = ok[Math.floor(Math.random() * ok.length)]; S.i = j; S.x = m.x = sp[j][0]; S.y = m.y = sp[j][1]; } else S.t = 0; }
      if (S.t > 0) { const c = spawnMob('hb_spring', S.x, S.y, null, false); c.maxHp = c.hp = 1e12; c.hbBoss = m; c.hbN = 0; c.hbI = S.i; H.prop = c; }
    } else if (S && S.t > 0 && hbcFrozen(S.i)) { S.t = 0; addText(S.x, S.y - 1.2, '샘이 얼었다!', '#dff6ff', true); toast('❄ 샘이 얼어붙어 흐베라의 회복이 끊겼다!', 'good', 2000); sfx('ice_shatter'); }
    if (H.prop && (!m.spring || m.spring.t <= 0 || H.prop.dead)) { H.prop.dead = true; H.prop = null; }
    // 얼음 위 미끄러짐: 내 움직임을 느리게 따라가는 관성 속도만큼 더 밀림
    const ux = (PS.x - H.lx) / Math.max(dt, 1e-3), uy = (PS.y - H.ly) / Math.max(dt, 1e-3);
    const onIce = !PS.dead && sp.some((q, i) => hbcFrozen(i) && Math.hypot(PS.x - q[0], PS.y - q[1]) < HBC_ICE_R);
    if (onIce && Math.hypot(ux, uy) < 30) { const k = Math.min(1, dt * 2); H.vx += (ux - H.vx) * k; H.vy += (uy - H.vy) * k; const l = Math.hypot(H.vx, H.vy); if (l > 6) { H.vx *= 6 / l; H.vy *= 6 / l; } }
    else { const k = Math.max(0, 1 - dt * 8); H.vx *= k; H.vy *= k; }
    if ((Math.abs(H.vx) + Math.abs(H.vy)) > 0.05 && !PS.dead && !(PS.dashT > 0)) tryMove(PS, H.vx * dt * HBC_SLIDE, H.vy * dt * HBC_SLIDE, PLAYER_R);
    H.onIce = onIce; H.lx = PS.x; H.ly = PS.y;
    return false;
  },
  floor(m) {
    const sp = hbcPts(G.map.id, 'spring', 4);
    sp.forEach((q, i) => {
      if (!hbcFrozen(i)) return;
      const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], HBC_ICE_R); g.addColorStop(0, 'rgba(235,250,255,.75)'); g.addColorStop(0.8, 'rgba(170,220,255,.5)'); g.addColorStop(1, 'rgba(150,210,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], HBC_ICE_R, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.06;
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; ctx.beginPath(); ctx.moveTo(q[0] + Math.cos(a) * 0.3, q[1] + Math.sin(a) * 0.3); ctx.lineTo(q[0] + Math.cos(a + 0.2) * 1.4, q[1] + Math.sin(a + 0.2) * 1.4); ctx.lineTo(q[0] + Math.cos(a - 0.1) * 2.2, q[1] + Math.sin(a - 0.1) * 2.2); ctx.stroke(); }
      hbcRing(q[0], q[1], HBC_ICE_R, '#dff6ff', 0.1);
    });
  },
  top(m) {
    const H = G.hb.hv; if (!H) return;
    if (m.spring && H.prop) hbBanner(`💧 흐베라가 숨은 샘을 때려 얼려라! (${H.prop.hbN} / ${HBC_FREEZE_HITS}) · 또는 그 위에 서 있기`, '#bff3ff');
    else if (H.onIce) hbBanner('❄ 얼음 위 — 미끄러진다!', '#dff6ff');
  },
};
HB.hb_spring = {
  dmgIn(m, dmg, o) { return 1; },
  hit(m) {
    m.hp = m.maxHp; if (G.time - (m.hbLast || -9) < 0.25) return; m.hbLast = G.time; m.hbN++;
    addText(m.x, m.y - 0.8, `얼리기 ${m.hbN} / ${HBC_FREEZE_HITS}`, '#dff6ff'); sfx('ice');
    if (m.hbN < HBC_FREEZE_HITS) return;
    const b = m.hbBoss, H = hbcHv(); H.ice[m.hbI] = G.time + HBC_FREEZE_T; m.dead = true; H.prop = null;
    if (b && b.spring && b.spring.t > 0) b.spring.t = 0;
    addPx('poof', m.x, m.y, { sc: 1.6 }); addFx({ k: 'ring', x: m.x, y: m.y, r: HBC_ICE_R, col: '#dff6ff', max: 0.7 }); sfx('ice_shatter');
    toast(`❄ 샘을 얼렸다! 흐베라의 회복이 끊긴다 (그 샘은 ${HBC_FREEZE_T}초 동안 얼음)`, 'good', 2400);
  },
  draw(m) {
    const [sx, sy] = W2S(m.x, m.y); ctx.save(); ctx.globalAlpha = 0.8;
    for (let k = 0; k < HBC_FREEZE_HITS; k++) { ctx.fillStyle = k < m.hbN ? '#dff6ff' : 'rgba(40,60,90,.7)'; ctx.beginPath(); ctx.arc(sx + (k - 1) * 14, sy - 34, 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#0a2030'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.restore(); return true;
  },
};

// ---------- 7-2 무르크 「발자국」 ----------
// 분신 4체(노말 3 + 1). 분신도 그림자를 흉내 내 겉모습으로는 구별 불가 → 진짜만 서리 발자국을 남김. 가짜에게 맞으면 시야 −1(최대 3번)
const HBC_FOG_R0 = 7, HBC_FOG_MAX = 3, HBC_STEP_LIFE = 6;
function hbcMk() { return G.hb.mk || (G.hb.mk = { fog: 0, steps: [], lx: null, ly: null, side: 0, wave: 0 }); }
function hbcFogUp() {
  const M = hbcMk(); if (M.fog >= HBC_FOG_MAX) return; M.fog++;
  toast(`🌫 가짜 분신에게 맞았다! 안개가 더 짙어진다 (시야 −1 · ${M.fog} / ${HBC_FOG_MAX})`, 'warn', 2000); sfx('mist_shift');
}
HB.murkr = {
  tick(m, dt) {
    const M = hbcMk();
    if (M.lx == null) { M.lx = m.x; M.ly = m.y; }
    const d = Math.hypot(m.x - M.lx, m.y - M.ly);
    if (!m.hidden && d > 0.85) { M.side ^= 1; M.steps.push({ x: m.x, y: m.y, a: d < 4 ? Math.atan2(m.y - M.ly, m.x - M.lx) : m.face, s: M.side, t: G.time }); M.lx = m.x; M.ly = m.y; if (M.steps.length > 60) M.steps.shift(); }
    M.steps = M.steps.filter(s => G.time - s.t < HBC_STEP_LIFE);
    if (m.mistOn && m.mistWave !== M.wave) {   // 분신 하나 더
      M.wave = m.mistWave; const all = G.mobs.filter(o => (o.d.mistclone || o === m) && !o.dead); let q, k = 0;
      do { q = randomFloor(G.map, PS.x, PS.y, 6); k++; } while (k < 16 && all.some(o => Math.hypot(o.x - q[0], o.y - q[1]) < 2.6));
      const c = spawnMob('murkrClone', q[0], q[1], null, false); c.aggro = true; c.summoned = true; c.face = m.face; addPx('poof', c.x, c.y, { sc: 1.6 });
      toast('🌫 하드: 분신도 그림자를 흉내 낸다! <b>서리 발자국</b>을 남기는 것이 진짜', 'boss', 2600);
    }
    hbcTele(t => t.tk === 'red' && t.shape === 'circle' && t.r === 1.7 && Math.abs(t.max - 0.55) < 0.01, t => {   // 가짜를 때려 나온 안개 주먹
      const f = t.onHit; t.onHit = (q) => { if (!PS.dead && Math.hypot(PS.x - q.x, PS.y - q.y) <= q.r + 0.2) hbcFogUp(); if (f) f(q); };
    });
    return false;
  },
  floor(m) {
    const M = G.hb.mk; if (!M) return;
    for (const s of M.steps) {
      const k = 1 - (G.time - s.t) / HBC_STEP_LIFE, ox = Math.cos(s.a + Math.PI / 2) * (s.s ? 0.28 : -0.28), oy = Math.sin(s.a + Math.PI / 2) * (s.s ? 0.28 : -0.28);
      ctx.save(); ctx.translate(s.x + ox, s.y + oy); ctx.rotate(s.a); ctx.globalAlpha = 0.85 * k;
      ctx.fillStyle = '#e6f7ff'; ctx.beginPath(); ctx.ellipse(0, 0, 0.32, 0.17, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 0.05; ctx.stroke(); ctx.restore();
    }
  },
  top(m) {
    const M = hbcMk(), [sx, sy] = W2S(PS.x, PS.y), R = (m.mistOn ? HBC_FOG_R0 : HBC_FOG_R0 + 4) - M.fog, px = R * 46;
    if (!m.aggro && !M.fog) return;
    const g = ctx.createRadialGradient(sx, sy - 20, px * 0.45, sx, sy - 20, px); g.addColorStop(0, 'rgba(200,215,235,0)'); g.addColorStop(1, `rgba(178,190,214,${m.mistOn ? 0.9 : 0.55})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
    if (m.mistOn) hbBanner(`🌫 서리 발자국을 따라가라 — 발자국이 있는 것이 진짜!${M.fog ? ` (짙은 안개 ${M.fog} / ${HBC_FOG_MAX})` : ''}`, '#cfe6f2');
  },
};
HB.murkrClone = {
  tick(m) {   // 분신의 주먹에 맞으면 안개가 짙어짐
    if (m.wind > 0 && m.onWind && !m.onWind.hbc) { const f = m.onWind; const g = () => { const hp = P.hp; f(); if (P.hp < hp && !PS.dead) hbcFogUp(); }; g.hbc = true; m.onWind = g; }
    return false;
  },
  draw(m) {   // 진짜와 똑같이 그림 (그림자 · 발밑 어둠 포함, 이름표 없음)
    const [sx, sy] = W2S(m.x, m.y), s = m.size * (G.map.mobScale || 1);
    shadow(sx, sy, 14 * s);
    if (G.mobs.some(o => o.type === 'murkr' && o.mistOn && !o.dead)) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sx, sy, 22 * s, 9 * s, 0, 0, 7); ctx.fill(); }
    drawMobBody(m, sx, sy, s, m.d); return true;
  },
};

// ---------- 7-3 니드호그 「가짜 등불」 ----------
// 등불 4개 중 하나가 가짜(보랏빛이 섞인 불꽃 · 불규칙한 깜빡임). 켜면 터지며 최대 HP 35% + 스킬 2개 3초 봉인. 진짜 3개만 켜면 성공
// 강화: 안개 지속 +3초, 등불 켜는 시간 ×1.5 (boss.js LAMP_T 2초 → 3초)
const HBC_OBL_PLUS = 3, HBC_LAMP_SLOW = 1.5, HBC_FAKE_DMG = 0.35, HBC_SEAL_N = 2, HBC_SEAL_T = 3;
HB.nidhogg = {
  tick(m, dt) {
    const O = m.obl; if (!O || O.ph !== 'fog' || !O.lamps || !O.lamps.length) return false;
    if (!O.hbc) {
      O.hbc = true; O.t += HBC_OBL_PLUS; O.lamps[Math.floor(Math.random() * O.lamps.length)].fake = true;
      toast(faceTag(m.d.face) + '⚠ 하드: 등불 하나는 <b>가짜</b>다! 불꽃이 보랏빛으로 흔들리는 등불은 켜지 마라', 'boss', 3200);
    }
    for (const L of O.lamps) {
      if (L.lit) continue;
      if (!PS.dead && Math.hypot(PS.x - L.x, PS.y - L.y) < LAMP_R) L.p = Math.max(0, L.p - dt * (1 - 1 / HBC_LAMP_SLOW));   // 켜는 시간 ×1.5
      if (L.fake && L.p >= LAMP_T - 0.1) {   // 가짜를 켬 → 폭발 + 망각
        L.p = 0; G.shake = Math.max(G.shake, 12); sfx('ice_shatter'); sfx('boom'); addPx('quake', L.x, L.y, { sc: 1.8 }); addFx({ k: 'ring', x: L.x, y: L.y, r: 3.4, col: '#c86bff', max: 0.7 });
        if (!PS.dead) { trueHurt(P.d.maxHp * HBC_FAKE_DMG, '#c86bff'); addText(PS.x, PS.y - 0.9, '가짜 등불! 망각!', '#c86bff', true); }
        const nm = hbcSeal(HBC_SEAL_N, HBC_SEAL_T);
        toast(faceTag(m.d.face) + `💥 가짜 등불이 터졌다! 망각 — ${nm.length ? nm.join(', ') : '스킬'} ${HBC_SEAL_T}초 봉인`, 'warn', 2600);
      }
    }
    if (O.lamps.every(L => L.lit || L.fake)) for (const L of O.lamps) if (L.fake) L.lit = true;   // 진짜를 모두 켜면 성공
    return false;
  },
  top(m) {   // 등불 불꽃 (진짜: 고른 푸른 불꽃 / 가짜: 보랏빛이 섞여 불규칙하게 깜빡임) — 안개 아래에 그려져 가까이 가야 보임
    const O = m.obl; if (!O || O.ph !== 'fog' || !O.lamps) return;
    for (const L of O.lamps) {
      if (L.lit) continue; const [lx, ly] = W2S(L.x, L.y);
      const f = L.fake ? 0.55 + 0.45 * Math.abs(Math.sin(G.time * 11.3) * Math.sin(G.time * 2.7 + 1)) : 0.75 + 0.25 * Math.sin(G.time * 4);
      const h = 18 * f + 8; ctx.save(); ctx.globalAlpha = 0.9;
      const g = ctx.createRadialGradient(lx, ly - 46, 1, lx, ly - 46, h); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, L.fake ? '#a88cff' : '#8fdcff'); g.addColorStop(1, L.fake ? 'rgba(150,90,255,0)' : 'rgba(80,180,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(lx, ly - 46, h * 0.5, h, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  },
};

// ---------- 8-1 가름 「사슬 둘」 ----------
// 쇠말뚝 2개 · 고리 2개(반지름 9). 두 고리가 겹친 곳에서만 자유 — 어느 고리 밖으로 끌어내도 사슬에 걸림. 피의 울부짖음 때 겹친 곳에 장판 6개 더
const HBC_CHAIN_R = 9;
function hbcStakes() {
  const s = AP(G.map.id, 'stake'), c = AP(G.map.id, 'center'); if (!s || !c) return null;
  return [s, [c[0] + (c[0] - s[0]) * 0.5, c[1] + (c[1] - s[1]) * 0.5]];
}
function hbcInLens(x, y, ss, r) { return ss.every(s => Math.hypot(x - s[0], y - s[1]) <= r); }
function hbcIntoLens(x, y, ss) {   // 두 고리 안쪽(조금 여유)으로 끌어당긴 자리
  const R = HBC_CHAIN_R - 0.8;
  for (let k = 0; k < 6; k++) for (const s of ss) { const d = Math.hypot(x - s[0], y - s[1]); if (d > R) { x = s[0] + (x - s[0]) * R / d; y = s[1] + (y - s[1]) * R / d; } }
  return [x, y];
}
HB_BLOCK.push((x, y) => { if (!infRoomIs('gnipa') || !G.mobs.some(o => o.type === 'garm' && !o.dead)) return false; const ss = hbcStakes(); return !!ss && Math.hypot(x - ss[1][0], y - ss[1][1]) < 0.55; });
HB.garm = {
  tick(m, dt) {
    const ss = hbcStakes(); if (!ss) return false;
    const out = ss.find(s => Math.hypot(m.x - s[0], m.y - s[1]) > HBC_CHAIN_R);
    if (out) {
      if (G.time >= (m.chainCd || 0) && !(m.stun > 0)) {
        m.chainCd = G.time + CHAIN_STUN + CHAIN_CD; m.stun = CHAIN_STUN; m.vuln = CHAIN_STUN; m.wind = 0; m.onWind = null; m.curPat = null; m.cStop = true;
        G.shake = Math.max(G.shake, 9); sfx('chain_heavy'); addText(m.x, m.y - 1.4, '사슬에 걸렸다!', '#d9a8ff', true);
        toast(`⛓ 가름이 ${ss.indexOf(out) ? '두 번째' : '첫 번째'} 사슬 끝에 걸려 넘어졌다! (${CHAIN_STUN}초 경직 · 받는 피해 +50%)`, 'good', 2400);
        G.delayed.push({ t: CHAIN_STUN, fn: () => { if (m.dead) return; const q = hbcIntoLens(m.x, m.y, ss); m.x = q[0]; m.y = q[1]; addPx('poof', m.x, m.y, { sc: 1.4 }); sfx('chain_heavy'); } });
        return true;
      }
      if (!(m.stun > 0)) { const q = hbcIntoLens(m.x, m.y, ss); m.x = q[0]; m.y = q[1]; }   // 경직 뒤 잠깐은 사슬이 팽팽해 못 나옴
    }
    if (m.howlCd && m.howlCd !== m.hbHowl) {   // 피의 울부짖음: 겹친 곳은 두 배
      m.hbHowl = m.howlCd; const mid = [(ss[0][0] + ss[1][0]) / 2, (ss[0][1] + ss[1][1]) / 2];
      for (let i = 0; i < 6; i++) { let q = mid; for (let k = 0; k < 20; k++) { q = randomFloor(G.map, mid[0], mid[1], 7); if (hbcInLens(q[0], q[1], ss, HBC_CHAIN_R)) break; }
        tele({ tk: 'red', shape: 'circle', x: q[0], y: q[1], r: 1.8, delay: 1.3 + i * 0.12, dmg: m.atk * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.1 }); G.shake = Math.max(G.shake, 5); sfx('boom'); } }); }
      toast('🐺 하드: 고리가 겹친 곳은 울부짖음이 두 배!', 'warn', 1600);
    }
    return false;
  },
  floor(m) {
    const ss = hbcStakes(); if (!ss) return;
    ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#b26bff'; ctx.beginPath(); ctx.arc(ss[0][0], ss[0][1], HBC_CHAIN_R, 0, 7); ctx.clip(); ctx.beginPath(); ctx.arc(ss[1][0], ss[1][1], HBC_CHAIN_R, 0, 7); ctx.fill(); ctx.restore();
    ctx.globalAlpha = 0.85;
    for (const s of ss) { hbcRing(s[0], s[1], HBC_CHAIN_R, '#1a0a2a', 0.3, [0.6, 0.4]); hbcRing(s[0], s[1], HBC_CHAIN_R, '#d9a8ff', 0.14, [0.6, 0.4]); }
    for (const s of ss) { ctx.strokeStyle = 'rgba(30,20,40,.8)'; ctx.lineWidth = 0.12; ctx.setLineDash([0.25, 0.15]); ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(m.x, m.y); ctx.stroke(); ctx.setLineDash([]); }
    const s2 = ss[1]; ctx.globalAlpha = 1; ctx.fillStyle = '#2a2030'; ctx.beginPath(); ctx.arc(s2[0], s2[1], 0.5, 0, 7); ctx.fill(); hbcRing(s2[0], s2[1], 0.5, '#b26bff', 0.1);
  },
  top(m) {   // 두 번째 쇠말뚝 기둥
    const ss = hbcStakes(); if (!ss) return; const [x, y] = W2S(ss[1][0], ss[1][1]);
    ctx.fillStyle = '#3a3040'; ctx.fillRect(x - 6, y - 46, 12, 46); ctx.fillStyle = '#5a4a66'; ctx.fillRect(x - 6, y - 46, 4, 46); ctx.fillStyle = '#b26bff'; ctx.fillRect(x - 8, y - 30, 16, 4);
  },
};

// ---------- 8-2 흐림 「되살아나는 더미」 ----------
// 부순 손톱 더미는 25초 뒤 다시 생김(3초 전 보랏빛이 모임). 셋을 10초 안에 모두 부수면 60초 동안 안 생김. 강화: 닻 내리찍기 범위 +15%
const HBC_PILE_RE = 25, HBC_PILE_LONG = 60, HBC_PILE_WIN = 10, HBC_PILE_WARN = 3, HBC_ANCHOR_K = 1.15;
HB.hrym = {
  tick(m, dt) {
    hbcTele(t => t.tk === 'yellow' && t.shape === 'circle' && t.r === 3 && Math.abs(t.max - 1.2) < 0.01, t => { t.r = 3 * HBC_ANCHOR_K; });
    if (!m.piles) return false;
    const H = G.hb.hr || (G.hb.hr = { dead: [], re: [], warn: [] });
    m.piles.forEach((p, i) => {
      if (p.dead && H.dead[i] == null) {
        H.dead[i] = G.time; const ds = m.piles.map((q, j) => q.dead ? H.dead[j] : null);
        if (ds.every(v => v != null) && Math.max(...ds) - Math.min(...ds) <= HBC_PILE_WIN) { m.piles.forEach((q, j) => { H.re[j] = G.time + HBC_PILE_LONG; H.warn[j] = false; }); toast(`⚓ ${HBC_PILE_WIN}초 안에 더미를 모두 부쉈다! ${HBC_PILE_LONG}초 동안 다시 생기지 않는다`, 'good', 2600); }
        else { H.re[i] = G.time + HBC_PILE_RE; toast(`⚓ 하드: 부순 더미는 ${HBC_PILE_RE}초 뒤 다시 생긴다 (셋을 ${HBC_PILE_WIN}초 안에 부수면 ${HBC_PILE_LONG}초)`, 'warn', 2400); }
      }
      if (!p.dead || H.re[i] == null) return;
      if (!H.warn[i] && G.time >= H.re[i] - HBC_PILE_WARN) { H.warn[i] = true; sfx('ship_creak'); addText(p.x, p.y - 1, '손톱이 다시 모인다…', '#d9a8ff'); }
      if (G.time >= H.re[i]) {
        const c = spawnMob('nailpile', p.x, p.y, null, false); c.summoned = true; c.pileT = PILE_SUMMON; m.piles[i] = c;
        H.dead[i] = null; H.re[i] = null; H.warn[i] = false; addPx('poof', c.x, c.y, { sc: 1.6 }); sfx('ship_creak'); toast('⚓ 손톱 더미가 다시 생겨났다!', 'warn', 1600);
      }
    });
    return false;
  },
  floor(m) {   // 다시 생기기 3초 전: 보랏빛이 모여듦
    const H = G.hb.hr; if (!H || !m.piles) return;
    m.piles.forEach((p, i) => {
      if (!p.dead || H.re[i] == null) return; const left = H.re[i] - G.time; if (left > HBC_PILE_WARN) { ctx.globalAlpha = 0.25; ctx.fillStyle = '#3a2a4a'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1; return; }
      const k = 1 - left / HBC_PILE_WARN;
      for (let j = 0; j < 10; j++) { const a = j * 0.628 + G.time * 2, r = 3.2 * (1 - k) + 0.3; ctx.globalAlpha = 0.4 + 0.5 * k; ctx.fillStyle = '#b26bff'; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 0.18, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 0.25 + 0.35 * k; ctx.fillStyle = '#6a2aa8'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * k, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    });
  },
};

// ---------- 8-3 헬의 그림자 「움직이는 빛줄기」 ----------
// 빛줄기 4곳이 회랑 가운데를 축으로 40초에 한 바퀴. 방금 쓴 공격 스킬을 3초 뒤 그림자가 따라 씀
const HBC_LIGHT_LAP = 40, HBC_ECHO_T = 3, HBC_ECHO_GAP = 4;
// 하드에서 쓸 빛줄기 자리 (노말 · 다른 맵은 AP 그대로). boss.js inLight · render.js 빛줄기 그리기가 이것을 쓰도록 바꿔 끼울 수 있음
function hbcLightPos(i) {
  const id = G.map && G.map.id, q = infPt('light' + i); if (!q) return null;   // v0.55 무한: 섬에서는 보스방 지점 + 이동량
  if (!isHard() || !infRoomIs('shadowhall')) return q;
  const c = AP(id, 'center'), H = G.hb.ls || (G.hb.ls = { t0: G.time }), a = (G.time - H.t0) / HBC_LIGHT_LAP * Math.PI * 2;
  const dx = q[0] - c[0], dy = q[1] - c[1]; let x = c[0] + dx * Math.cos(a) - dy * Math.sin(a), y = c[1] + dx * Math.sin(a) + dy * Math.cos(a);
  for (let k = 0; k < 30 && G.map.isBlocked(x, y); k++) { x += (c[0] - x) * 0.06; y += (c[1] - y) * 0.06; }   // 벽에 걸리면 안쪽으로
  return [x, y];
}
function hbcInLight(x, y) { for (let i = 0; i < 4; i++) { const q = hbcLightPos(i); if (q && Math.hypot(q[0] - x, q[1] - y) < LIGHT_R) return true; } return false; }
const HBC_ECHO_KINDS = ['cone', 'around', 'burst', 'proj', 'chain', 'rain', 'line', 'dash'];
function hbcEcho(m, id) {
  const s = SKILLS[id], A = m.atk, ang = Math.atan2(PS.y - m.y, PS.x - m.x), boomFx = (t) => { addPx('quake', t.x, t.y, { sc: Math.min(1.8, 0.6 + t.r * 0.35) }); G.shake = Math.max(G.shake, 6); sfx('boom'); };
  sfx('shadow_mimic'); toast(`🌑 헬의 그림자가 방금 네가 쓴 「${s.icon} ${s.name}」을(를) 따라 쓴다!`, 'boss', 1800); m.curPat = 'mimic';
  if (s.kind === 'cone') { tele({ tk: 'red', shape: 'cone', x: m.x, y: m.y, a: ang, len: Math.max(3.5, (s.r || 2) * 2), arc: (s.arc || 100) * Math.PI / 180, delay: 0.9, dmg: A * 1.8 }); m.wind = 0.9; m.onWind = () => {}; }
  else if (s.kind === 'around' || s.kind === 'burst') { tele({ tk: 'red', shape: 'circle', x: m.x, y: m.y, r: Math.max(3, (s.r || 3) * 1.3), follow: m, delay: 1.0, dmg: A * 1.8, onHit: boomFx }); m.wind = 1.0; m.onWind = () => {}; }
  else if (s.kind === 'rain') { const r = Math.max(2.2, (s.r || 2.6) * 1.2); tele({ tk: 'red', shape: 'circle', x: PS.x, y: PS.y, r, delay: 1.1, dmg: A * 1.9, onHit: boomFx }); m.wind = 1.1; m.onWind = () => {}; }
  else if (s.kind === 'proj' || s.kind === 'chain') { const n = Math.max(3, s.count || 3), sp = (s.spread || 30) * Math.PI / 180; m.wind = 0.7; m.onWind = () => { const a0 = Math.atan2(PS.y - m.y, PS.x - m.x); for (let i = 0; i < n; i++) orbShot(m, a0 + (i - (n - 1) / 2) * sp / Math.max(1, n - 1), 9, '#ffd84d', 1.3); sfx('whoosh'); }; }
  else { const len = Math.max(8, (s.dist || 6) * 1.6); tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a: ang, len, w: 1.8, delay: 0.85, dmg: A * 1.9 }); m.wind = 0.85;
    m.onWind = () => { if (s.kind === 'dash') { for (let i = 0; i < 40; i++) G.delayed.push({ t: i * 0.008, fn: () => tryMove(m, Math.cos(ang) * len / 40, Math.sin(ang) * len / 40, mobRadius(m) * 0.6) }); sfx('dash'); } else sfx('whoosh'); }; }
}
HB.helshadow = {
  init(m) { G.hb.ls = { t0: G.time }; },
  tick(m, dt) {
    const E = G.hb.echo || (G.hb.echo = { cd: {}, q: null, gap: 0 });
    for (const id in PS.cds) {   // 방금 쓴 스킬 (재사용 대기가 새로 생김)
      const v = PS.cds[id] || 0, s = SKILLS[id];
      if (v > (E.cd[id] || 0) + 0.3 && s && HBC_ECHO_KINDS.includes(s.kind) && G.time >= E.gap && m.aggro) E.q = { id, at: G.time + HBC_ECHO_T };
      E.cd[id] = v;
    }
    if (E.q && G.time >= E.q.at && !m.hidden && !(m.stun > 0) && !(m.wind > 0) && !PS.dead) { const id = E.q.id; E.q = null; E.gap = G.time + HBC_ECHO_GAP; hbcEcho(m, id); }
    return false;
  },
  dmgIn(m, dmg) {   // 피해 감소를 움직이는 빛줄기 기준으로 (boss.js inLight 는 고정 자리)
    const a = inLight(m.x, m.y), b = hbcInLight(m.x, m.y);
    if (a === b) return dmg; return a ? Math.max(1, dmg * SHADOW_CUT) : dmg / SHADOW_CUT;
  },
  floor(m) {
    for (let i = 0; i < 4; i++) {
      const q = hbcLightPos(i); if (!q) continue; const on = Math.hypot(m.x - q[0], m.y - q[1]) < LIGHT_R;
      const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], LIGHT_R); g.addColorStop(0, `rgba(255,240,170,${on ? 0.8 : 0.55})`); g.addColorStop(1, 'rgba(255,210,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], LIGHT_R, 0, 7); ctx.fill(); hbcRing(q[0], q[1], LIGHT_R, on ? '#fff7c0' : '#ffe27a', 0.14);
      const c = AP(G.map.id, 'center'), a = Math.atan2(q[1] - c[1], q[0] - c[0]) + Math.PI / 2;   // 도는 방향 화살표
      ctx.strokeStyle = 'rgba(255,240,170,.8)'; ctx.lineWidth = 0.12; ctx.beginPath(); ctx.arc(q[0], q[1], LIGHT_R + 0.35, a - Math.PI / 2 - 0.5, a - Math.PI / 2 + 0.5); ctx.stroke();
    }
  },
  top(m) { if (!hbcInLight(m.x, m.y)) hbBanner('☀ 하드: 빛줄기가 돌아간다 — 그림자를 움직이는 금빛 안으로!', '#ffe27a'); },
};

// ---------- 8-4 요르문간드 「머리 둘」 ----------
// 솟을 때 보라 표시 2개 — 하나는 머리, 하나는 꼬리. 꼬리는 피해 1/4(본체에 들어감) · 솟을 때 둥근 독 장판. 강화: 독 해일 부채꼴 +15°
const HBC_TAIL_CUT = 0.25, HBC_TAIL_T = 9, HBC_POOL_R = 2.2, HBC_POOL_T = 7, HBC_POOL_DMG = 0.03, HBC_WAVE_ADD = 15 * Math.PI / 180;
Object.assign(MONSTERS, { hb_jtail: { name: '요르문간드의 꼬리', lv: 98, hp: 3, atk: 0, def: 138, spd: 0, still: true, noXp: true, size: 2.2, shape: 'bat', art: 'jormungandr', color: '#1a3a2a', glow: '#8be04a', loot: [] } });
function hbcTailDown() { const t = G.hb.jt; if (t && !t.dead) { t.dead = true; addPx('poof', t.x, t.y, { sc: 1.8 }); sfx('serpent_hiss'); } G.hb.jt = null; }
HB.jormungandr = {
  tick(m, dt) {
    hbcTele(t => t.tk === 'blue' && t.shape === 'cone' && Math.abs(t.arc - 1.4) < 0.01, t => { t.arc += HBC_WAVE_ADD; });
    hbcTele(t => t.tk === 'gimmick' && t.shape === 'circle' && t.r === 3, t => {   // 머리가 솟을 자리 → 꼬리 자리도 하나 더
      hbcTailDown();
      const hs = hbcPts(G.map.id, 'head', 6).filter(h => Math.hypot(h[0] - t.x, h[1] - t.y) > 5); if (!hs.length) return;
      const h = hs[Math.floor(Math.random() * hs.length)];
      tele({ tk: 'gimmick', shape: 'circle', x: h[0], y: h[1], r: 3, delay: Math.max(0.2, t.t), dmg: m.atk * 2.1, hbc: true, onHit: (q) => {
        if (m.dead) return; const c = spawnMob('hb_jtail', q.x, q.y, null, false); c.maxHp = c.hp = 1e12; c.hbBoss = m; c.face = m.face; G.hb.jt = c; G.hb.jtEnd = G.time + HBC_TAIL_T;
        (G.hb.jp = G.hb.jp || []).push({ x: q.x, y: q.y, t: HBC_POOL_T, tick: 0.5 });
        addPx('quake', q.x, q.y, { sc: 1.8 }); G.shake = Math.max(G.shake, 8); sfx('serpent_hiss'); sfx('poison_wave');
      } });
      if (!G.hb.jtSaid) { G.hb.jtSaid = true; toast('🐍 하드: 보라 표시가 둘 — 하나는 머리, 하나는 꼬리! 꼬리는 피해가 1/4이고 독을 남긴다', 'boss', 3000); }
    });
    if (G.hb.jt && (G.time > G.hb.jtEnd || G.hb.jt.dead)) hbcTailDown();
    return false;
  },
  kill(m) { hbcTailDown(); G.hb.jp = []; },
};
HB.hb_jtail = {
  dmgIn(t, dmg) { return Math.max(1, dmg * HBC_TAIL_CUT); },
  hit(t, dmg) {
    t.hp = t.maxHp; const b = t.hbBoss; if (!b || b.dead || b.hp <= 0) return;
    b.hp -= dmg; b.flash = 0.12; b.aggro = true; G.bossTarget = b; if (b.hp <= 0) killMob(b);
  },
  draw(t) {
    const [sx, sy] = W2S(t.x, t.y), s = t.size * (G.map.mobScale || 1); shadow(sx, sy, 12 * s);
    ctx.save(); ctx.globalAlpha = 0.9; drawMobBody(t, sx, sy, s, t.d); ctx.restore();
    ctx.font = '700 13px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('꼬리 (피해 1/4)', sx, sy - 70 * s * 0.6, '#b8f08a');
    return true;
  },
};
HB_GLOBAL.tick.push(dt => {   // 꼬리 독 장판
  const L = G.hb.jp; if (!L || !L.length || !infRoomIs('moat')) return;   // v0.56 무한 보스방(inf_moat)에서도
  for (const p of L) { p.t -= dt; p.tick -= dt; if (p.tick > 0) continue; p.tick = 0.5;
    if (!PS.dead && Math.hypot(PS.x - p.x, PS.y - p.y) < HBC_POOL_R) { trueHurt(P.d.maxHp * HBC_POOL_DMG * 0.5, '#8be04a'); if (!ccImmune('status')) PS.status = { k: 'poison', t: 3, max: 3, v: 0.02, name: '중독' }; addText(PS.x, PS.y - 0.9, '꼬리의 독!', '#8be04a'); } }
  G.hb.jp = L.filter(p => p.t > 0);
});
HB_GLOBAL.floor.push(() => {
  const L = G.hb.jp; if (!L || !infRoomIs('moat')) return;   // v0.56 무한 보스방(inf_moat)에서도
  for (const p of L) { const k = Math.min(1, p.t / 1.2); const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, HBC_POOL_R); g.addColorStop(0, `rgba(120,220,60,${0.55 * k})`); g.addColorStop(1, `rgba(60,140,30,${0.15 * k})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, HBC_POOL_R, 0, 7); ctx.fill(); ctx.globalAlpha = k; hbcRing(p.x, p.y, HBC_POOL_R, '#8be04a', 0.1); ctx.globalAlpha = 1; }
});
