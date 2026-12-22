// 하드 보스 기믹 — 팀원 파일 (hard_boss.js 의 HB 에 등록)
// v0.54 하드: 팀원 A 담당 — 왕 말랑이 · 박쥐 우두머리 · 그롬 · 나방 여왕 · 가시덩굴 수호자 · 에이린 · 용광로 골렘 · 브로크 · 스콜 (기획안 1-1 ~ 3-2, 6-1)

// ---------- 공용 도우미 ----------
const HBA_XP = lv => Math.round(8 * Math.pow(lv, 1.45) + 4);
// v0.54 하드: 소품형 몬스터 · 작은 왕 말랑이 (noSpawn: 회차 평균 계산에서 빠짐)
Object.assign(MONSTERS, {
  hb_kslime: { act: 0, id: 'hb_kslime', name: '작은 왕 말랑이', lv: 9, hp: 1200, atk: 20, def: 8, spd: 1.9, shape: 'slime', color: '#5fd35a', size: 1.44, crown: true, art: 'kingSlime', loot: [], xp: HBA_XP(9), noSpawn: true },
  hb_flag: { act: 0, id: 'hb_flag', name: '고블린 진지 깃발', lv: 12, hp: 300, atk: 0, def: 4, spd: 0, still: true, size: 1, shape: 'golem', color: '#a8402c', loot: [], xp: 0, noXp: true, noSpawn: true },
  hb_lightorb: { act: 1, id: 'hb_lightorb', name: '빛 구슬', lv: 16, hp: 3, atk: 0, def: 0, spd: 0, still: true, size: 0.8, shape: 'slime', color: '#fff3a0', loot: [], xp: 0, noXp: true, noSpawn: true },
  hb_thornroot: { act: 1, id: 'hb_thornroot', name: '가시 뿌리', lv: 19, hp: 500, atk: 0, def: 10, spd: 0, still: true, size: 1, shape: 'golem', color: '#5f8f45', loot: [], xp: 0, noXp: true, noSpawn: true },
  hb_anvil: { act: 2, id: 'hb_anvil', name: '브로크의 모루', lv: 35, hp: 99999, atk: 0, def: 0, spd: 0, still: true, size: 1.2, shape: 'golem', color: '#6a6a78', loot: [], xp: 0, noXp: true, noSpawn: true },
});
const HBA_IMG = k => artImg('media/props/hard_' + k + '.webp');
// 바닥 (cx, cy) 에서 각도 a 로 d 만큼 — 벽이면 조금씩 안쪽으로
function hbaSpot(cx, cy, a, d, clr) {
  const m = G.map, c = clr == null ? 0.6 : clr;
  for (let k = d; k > 0.5; k -= 0.25) { const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k; if (!m.isBlocked(x, y) && !m.isBlocked(x + c, y) && !m.isBlocked(x - c, y) && !m.isBlocked(x, y + c) && !m.isBlocked(x, y - c)) return [x, y]; }
  return [cx, cy];
}
// 소품 몬스터 만들기 (공격 · 이동 안 함)
function hbaProp(type, x, y) { const p = spawnMob(type, x, y, null, false); p.face = 0; p.hbProp = true; p.hbAt = [x, y]; return p; }
// 소품은 다른 몬스터에 밀리지 않게 제자리로
HB_GLOBAL.tick.push(() => { for (const o of G.mobs) if (o.hbAt && !o.dead) { o.x = o.hbAt[0]; o.y = o.hbAt[1]; } });
// 소품을 조용히 치움 (전리품 · 경험치 없이)
function hbaGone(p, fx) { if (!p || p.dead) return; p.dead = true; p.hp = 1; if (fx !== false) addPx('poof', p.x, p.y, { sc: 1.1 }); }
// 소품 그림 (화면 좌표) + 체력 막대
function hbaDrawProp(m, key, px, o) {
  o = o || {}; const [sx, sy] = W2S(m.x, m.y); const im = HBA_IMG(key); const bob = o.hover ? Math.sin(G.time * 2.4 + m.id) * 4 + o.hover : 0;
  shadow(sx, sy, px * 0.32);
  if (o.glow) { const g = ctx.createRadialGradient(sx, sy - px * 0.45 - bob, 0, sx, sy - px * 0.45 - bob, px * 0.8); g.addColorStop(0, o.glow); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - px * 0.45 - bob, px * 0.8, 0, 7); ctx.fill(); }
  ctx.save(); if (m.flash > 0) ctx.filter = 'brightness(1.8)';
  if (im.complete && im.naturalWidth) ctx.drawImage(im, sx - px / 2, sy - px * 0.92 - bob, px, px);
  else { ctx.fillStyle = m.d.color; ctx.beginPath(); ctx.arc(sx, sy - px * 0.4 - bob, px * 0.3, 0, 7); ctx.fill(); }
  ctx.restore();
  m._sprH = px * 0.92 + bob; if (!o.noBar) drawMobUI(m, sx, sy, 1);
  return [sx, sy - px * 0.92 - bob];
}
function hbaOnce(k) { if (G.hb[k]) return false; G.hb[k] = true; return true; }
const hbaAlive = t => G.mobs.filter(o => o.type === t && !o.dead);

// ========== 1-1 왕 말랑이 「분열」 ==========
// HP 66% · 33% 에서 작은 왕 말랑이 2마리 (각자 남은 HP 의 40%). 작은 둘이 닿으면 합쳐져 HP 일부 회복. 셋 다 잡아야 끝.
const KS_SPLIT = [0.66, 0.33], KS_PART = 0.4, KS_MERGE_GRACE = 2.5, KS_MERGE_HEAL = 0.15;
HB.kingSlime = {
  init(m) { m.hbSplit = 0; },
  tick(m) {
    if (m.hbSplit < KS_SPLIT.length && m.hp / m.maxHp < KS_SPLIT[m.hbSplit]) { m.hbSplit++; hbaKsSplit(m); }
    return false;
  },
  dmgIn(m, dmg) {   // 작은 왕 말랑이가 남아 있으면 마지막 1 은 남김
    if (m.hp - dmg >= 1 || !hbaAlive('hb_kslime').length) return dmg;
    if (!(m.hbWarnT > G.time)) { m.hbWarnT = G.time + 1.6; addText(m.x, m.y - 1.4, '작은 왕 말랑이가 남아 있다!', '#b6ff9a', true); }
    return Math.max(0, m.hp - 1);
  },
  hit(m) { if (m.hp <= 1 && !hbaAlive('hb_kslime').length) { /* 작은 것들이 다 죽으면 다음 한 대로 끝 */ } },
  kill() { G.hb.ksDone = true; },
};
function hbaKsSplit(m) {
  const hp = Math.max(1, Math.round(m.hp * KS_PART)), a = Math.atan2(PS.y - m.y, PS.x - m.x) + Math.PI / 2;
  for (const s of [-1, 1]) {
    const [x, y] = hbaSpot(m.x, m.y, a + (s < 0 ? Math.PI : 0), 2.2, 0.4);
    const c = spawnMob('hb_kslime', x, y, null, false); c.maxHp = c.hp = hp; c.atk = Math.round(m.atk * 0.55); c.def = Math.round(m.def * 0.8); c.mdef = Math.round(c.def * 0.7);
    c.aggro = true; c.summoned = true; c.hbBorn = G.time; c.hbKing = m.id; addFx({ k: 'poof', x, y, col: '#c8ffb0', s: 1.2, max: 0.5 });
  }
  addFx({ k: 'ring', x: m.x, y: m.y, r: 2.4, col: '#9dff7a', max: 0.6 }); sfx('summon'); G.shake = Math.max(G.shake, 5);
  toast('🟢 왕 말랑이가 <b>분열</b>했다! 작은 왕 말랑이 둘이 서로 닿으면 다시 합쳐진다 — 떨어뜨려 잡아라!', 'boss', 3200);
}
HB.hb_kslime = {
  tick(m) {   // 다른 작은 왕 말랑이와 닿으면 합체
    if (G.time - (m.hbBorn || 0) < KS_MERGE_GRACE) return false;
    for (const o of G.mobs) {
      if (o === m || o.dead || o.type !== 'hb_kslime' || G.time - (o.hbBorn || 0) < KS_MERGE_GRACE) continue;
      if (Math.hypot(o.x - m.x, o.y - m.y) > mobRadius(m) + mobRadius(o) + 0.15) continue;
      const mx = m.maxHp + o.maxHp; m.maxHp = mx; m.hp = Math.min(mx, m.hp + o.hp + Math.round(mx * KS_MERGE_HEAL));
      m.size = Math.min(2.2, m.size * 1.22); m.x = (m.x + o.x) / 2; m.y = (m.y + o.y) / 2; m.hbBorn = G.time;
      hbaGone(o, false); addPx('poof', m.x, m.y, { sc: 1.6 }); addText(m.x, m.y - 1.2, '합체! HP 회복', '#7dff8a', true); sfx('summon');
      if (hbaOnce('ksMergeTip')) toast('🟢 작은 왕 말랑이들이 다시 합쳐졌다! (둘을 떨어뜨려 잡자)', 'warn', 2400);
      break;
    }
    return false;
  },
};

// ========== 1-2 동굴 박쥐 우두머리 「어둠의 날갯짓」 ==========
// 15초마다 6초 어둠 (내 주변 반지름 4만 보임). 어둠 동안 박쥐가 보이지 않는 곳에서 돌진 — 바닥 초음파 고리만 보임.
const BAT_DARK_EVERY = 15, BAT_DARK_T = 6, BAT_SEE_R = 4, BAT_DIVE_WARN = 1.15, BAT_DIVE_GAP = 1.0, BAT_DIVE_LEN = 14, BAT_DIVE_W = 1.3;
HB.batChief = {
  init(m) { m.hbDarkCd = 6; },
  tick(m, dt) {
    const H = G.hb;
    if (!H.dark) { if (m.aggro) { m.hbDarkCd -= dt; if (m.hbDarkCd <= 0) { H.dark = { t: BAT_DARK_T, nx: 0.5 }; sfx('darkness'); toast('🦇 날갯짓에 동굴이 어두워진다… 바닥의 <b>초음파 고리</b>를 보고 피하라!', 'warn', 2400); } } }
    else {
      const D = H.dark; D.t -= dt; D.nx -= dt;
      if (D.nx <= 0 && D.t > BAT_DIVE_WARN + 0.2) { D.nx = BAT_DIVE_GAP; hbaBatDive(m); }
      if (D.t <= 0) { H.dark = null; m.hbDarkCd = BAT_DARK_EVERY - BAT_DARK_T; }
    }
    if (H.dives) {
      for (const v of H.dives) { v.t -= dt; if (v.t <= 0 && !v.done) { v.done = true; hbaBatHit(m, v); } }
      H.dives = H.dives.filter(v => v.t > -0.35);
    }
    return false;
  },
  top(m) {
    const D = G.hb.dark;
    if (D) {   // 어둠 덮개: 화면 가장자리부터 검게, 내 주변만 보임
      const k = Math.min(1, (BAT_DARK_T - D.t) / 0.7, D.t / 0.5), [px, py] = W2S(PS.x, PS.y), R = BAT_SEE_R * HW * Math.SQRT2;
      ctx.save(); ctx.translate(px, py - 10); ctx.scale(1, HH / HW);
      const g = ctx.createRadialGradient(0, 0, R * 0.55, 0, 0, R * 1.15); g.addColorStop(0, 'rgba(4,2,10,0)'); g.addColorStop(1, `rgba(4,2,10,${0.97 * k})`);
      ctx.fillStyle = g; ctx.fillRect(-CW * 2, -CH * 4, CW * 4, CH * 8); ctx.restore();
    }
    for (const v of G.hb.dives || []) {   // 초음파 고리 (덮개 위에)
      if (v.done) continue; const p = 1 - v.t / BAT_DIVE_WARN;
      for (let i = 0; i < 5; i++) {
        const d = i * 1.6, x = v.x + Math.cos(v.a) * d, y = v.y + Math.sin(v.a) * d, [sx, sy] = W2S(x, y);
        const ph = (G.time * 1.6 - i * 0.18) % 1, rr = 6 + ph * 16;
        ctx.globalAlpha = (0.25 + 0.55 * p) * (1 - ph) * (i ? 0.75 : 1); ctx.strokeStyle = '#f2f4ff'; ctx.lineWidth = i ? 1.5 : 2.2;
        ctx.beginPath(); ctx.ellipse(sx, sy, rr, rr * 0.5, 0, 0, 7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  },
  kill() { G.hb.dark = null; G.hb.dives = null; },
};
function hbaBatDive(m) {
  const a = Math.random() * 6.283, sx = PS.x + Math.cos(a) * BAT_DIVE_LEN / 2, sy = PS.y + Math.sin(a) * BAT_DIVE_LEN / 2;
  (G.hb.dives = G.hb.dives || []).push({ x: sx, y: sy, a: a + Math.PI, t: BAT_DIVE_WARN }); sfx('sound_ring');
}
function hbaBatHit(m, v) {
  const x2 = v.x + Math.cos(v.a) * BAT_DIVE_LEN, y2 = v.y + Math.sin(v.a) * BAT_DIVE_LEN;
  addFx({ k: 'trail', x1: v.x, y1: v.y, x2, y2, col: '#6a4fc1', max: 0.35 }); sfx('wings');
  const rx = PS.x - v.x, ry = PS.y - v.y, al = rx * Math.cos(v.a) + ry * Math.sin(v.a), pp = Math.abs(-rx * Math.sin(v.a) + ry * Math.cos(v.a));
  if (al > -0.5 && al < BAT_DIVE_LEN && pp < BAT_DIVE_W / 2 + 0.2) { hurtPlayer(m.atk * 1.3, false, m); addText(PS.x, PS.y - 0.9, '박쥐 돌진!', '#c9b6ff', true); G.hb.batHits = (G.hb.batHits || 0) + 1; }
}

// ========== 1-3 트롤 대장 그롬 「몽둥이 던지기」 + 「진지 깃발」 ==========
const GROM_CLUB_EVERY = 9, GROM_CLUB_WARN = 0.85, GROM_CLUB_LEN = 9, GROM_CLUB_FLY = 0.45, GROM_CLUB_HANG = 0.2, GROM_FIST_T = 4, GROM_FIST_MUL = 1.2;
const GROM_FLAG_BACK = 60, GROM_CALL_EVERY = 30;
HB.grom = {
  init(m) {
    m.hbClubCd = 5; m.hbCallCd = GROM_CALL_EVERY; m.hbFist = 0;
    // 보스방 네 모서리: 그롬 자리와 입구 사이를 방 가운데로 보고 네 방향 (아이소 화면에서 위 · 아래 · 왼쪽 · 오른쪽 끝)
    const s0 = G.map.inf && infPt('start'), st = s0 ? { x: s0[0], y: s0[1] } : G.map.start, cx = (m.x + st.x) / 2 - 2, cy = (m.y + st.y) / 2 - 2;   // v0.55 무한: 섬에서는 보스방 입구 자리(이동량 반영)
    G.hb.flags = [0, 1, 2, 3].map(i => { const [x, y] = hbaSpot(cx, cy, i * Math.PI / 2 + Math.PI / 4, 11, 0.8); return { x, y, mob: hbaProp('hb_flag', x, y), t: 0 }; });
  },
  tick(m, dt) {
    const H = G.hb, hpR = m.hp / m.maxHp;
    for (const f of H.flags || []) if (!f.mob || f.mob.dead) { if (f.t <= 0) f.t = GROM_FLAG_BACK; f.t -= dt; if (f.t <= 0.01) { f.mob = hbaProp('hb_flag', f.x, f.y); f.t = 0; addPx('poof', f.x, f.y, { sc: 1.2 }); addText(f.x, f.y - 1.4, '깃발이 다시 섰다', '#ffb07a'); } }
    // 졸개 부르기: 기존 70% · 40% 를 먼저 가로채서 「서 있는 깃발 수」만큼
    if (hpR < 0.7 && m.phase === 0) { m.phase = 1; hbaGromCall(m, ['gob', 'gob', 'gobA', 'gob'], '그롬: "졸개들아, 나와라! 헬 님께 바칠 공이다!"'); }
    if (hpR < 0.4 && m.phase === 1) { m.phase = 2; hbaGromCall(m, ['gobW', 'gobW', 'gobS', 'gobW'], '그롬: "크아악! 진짜 화났다!"'); }
    if (m.aggro) { m.hbCallCd -= dt; if (m.hbCallCd <= 0) { m.hbCallCd = GROM_CALL_EVERY; hbaGromCall(m, ['gob', 'gobA', 'gob', 'gobA'], '그롬: "졸개들아!"'); } }
    if (m.hbFist > 0) m.hbFist -= dt;
    const C = m.hbClub;
    if (!C) { if (m.aggro && m.stun <= 0) { m.hbClubCd -= dt; if (m.hbClubCd <= 0 && m.wind <= 0) hbaGromThrow(m); } }
    else hbaGromClub(m, C, dt);
    return false;
  },
  dmgIn(m, dmg) { return m.hbFist > 0 ? dmg * GROM_FIST_MUL : dmg; },
  floor(m) {
    const C = m.hbClub; if (!C) return;
    const x2 = C.x + Math.cos(C.a) * GROM_CLUB_LEN, y2 = C.y + Math.sin(C.a) * GROM_CLUB_LEN; ctx.lineCap = 'round';
    if (C.ph === 'warn') { const k = 1 - C.t / GROM_CLUB_WARN; ctx.globalAlpha = 0.25 + 0.35 * k; ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 1.5; }
    else { ctx.globalAlpha = C.ph === 'back' || C.ph === 'hang' ? 0.32 + 0.12 * Math.sin(G.time * 16) : 0.18; ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 1.2; ctx.setLineDash([0.45, 0.3]); }
    ctx.beginPath(); ctx.moveTo(C.x, C.y); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  },
  top(m) {
    const C = m.hbClub; if (!C || C.ph === 'warn') return;
    const [sx, sy] = W2S(C.cx, C.cy), im = HBA_IMG('club'), s = 64;
    ctx.save(); ctx.translate(sx, sy - 34); ctx.rotate(G.time * 18); if (im.complete && im.naturalWidth) ctx.drawImage(im, -s / 2, -s / 2, s, s); ctx.restore();
    if (m.hbFist > 0) { const [bx, by] = W2S(m.x, m.y); ctx.font = '800 13px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('맨주먹 — 받는 피해 +20%', bx, by - 120, '#ffd27a', 3); }
  },
  kill() { for (const f of G.hb.flags || []) hbaGone(f.mob); G.hb.flags = null; },
};
function hbaGromCall(m, types, msg) {
  const n = (G.hb.flags || []).filter(f => f.mob && !f.mob.dead).length;
  if (n > 0) summon(m, types.slice(0, n));
  toast(msg + (n ? ` — 서 있는 깃발 ${n}개, 고블린 ${n}마리가 달려온다!` : ' …어? 깃발이 다 쓰러져서 아무도 안 온다!'), 'boss', 3000);
  G.hb.gromCalls = (G.hb.gromCalls || []).concat(n);
}
function hbaGromThrow(m) {
  const a = Math.atan2(PS.y - m.y, PS.x - m.x);
  m.hbClub = { ph: 'warn', t: GROM_CLUB_WARN, x: m.x, y: m.y, a, cx: m.x, cy: m.y, hitOut: false, hitBack: false };
  m.face = a; m.wind = GROM_CLUB_WARN + 0.1; m.onWind = () => {}; sfx('warn');
}
function hbaGromClub(m, C, dt) {
  C.t -= dt;
  if (C.ph === 'warn') { if (C.t <= 0) { C.ph = 'out'; C.t = GROM_CLUB_FLY; m.hbFist = GROM_FIST_T; sfx('club_throw'); addText(m.x, m.y - 1.4, '맨주먹!', '#ffd27a', true); } return; }
  let k = 0;
  if (C.ph === 'out') { k = 1 - Math.max(0, C.t) / GROM_CLUB_FLY; if (C.t <= 0) { C.ph = 'hang'; C.t = GROM_CLUB_HANG; } }
  else if (C.ph === 'hang') { k = 1; if (C.t <= 0) { C.ph = 'back'; C.t = GROM_CLUB_FLY; sfx('club_throw'); } }
  else if (C.ph === 'back') { k = Math.max(0, C.t) / GROM_CLUB_FLY; if (C.t <= 0) { m.hbClub = null; m.hbClubCd = GROM_CLUB_EVERY; return; } }
  C.cx = C.x + Math.cos(C.a) * GROM_CLUB_LEN * k; C.cy = C.y + Math.sin(C.a) * GROM_CLUB_LEN * k;
  const leg = C.ph === 'back' ? 'hitBack' : 'hitOut';
  if (C.ph !== 'hang' && !C[leg] && !PS.dead && Math.hypot(PS.x - C.cx, PS.y - C.cy) < 1.0) { C[leg] = true; hurtPlayer(m.atk * 1.6, false, m); addText(PS.x, PS.y - 0.9, C.ph === 'back' ? '돌아온 몽둥이!' : '몽둥이!', '#ffb07a', true); G.shake = Math.max(G.shake, 5); G.hb.clubHits = (G.hb.clubHits || 0) + 1; }
}
HB.hb_flag = {
  draw(m) { hbaDrawProp(m, 'flag', 92); return true; },
  hit(m) { if (m.hp <= 0) { hbaGone(m); sfx('hit'); addText(m.x, m.y - 1.2, '깃발이 쓰러졌다!', '#ffd27a', true); } },
};

// ========== 2-1 나방 여왕 「빛 삼키기」 ==========
// 빛 구슬 3개. 여왕이 20초마다 하나로 날아가 삼키면 HP +10% · 공격력 +15% (중첩). 플레이어가 먼저 건드리면 터지며 여왕 2초 기절.
// (하드 서브 hx_1 「노래의 빛」은 hard.js 가 여왕 처치 때 떨어뜨림 — 구슬에서는 주지 않음)
const MOTH_EAT_EVERY = 20, MOTH_FLY_SPD = 5.5, MOTH_HEAL = 0.10, MOTH_ATK = 0.15, MOTH_STUN = 2, MOTH_ORB_BACK = 25, MOTH_TOUCH = 0.95;
HB.mothQueen = {
  init(m) {
    m.hbEatCd = 10; m.hbStack = 0; m.hbAtk0 = m.atk;
    G.hb.orbs = [0, 1, 2].map(i => { const [x, y] = hbaSpot(m.x, m.y, Math.PI / 2 + i * Math.PI * 2 / 3, 5.5, 0.6); return { x, y, mob: hbaProp('hb_lightorb', x, y), t: 0 }; });
  },
  tick(m, dt) {
    const O = G.hb.orbs || [];
    for (const o of O) {
      if (!o.mob || o.mob.dead) { if (!o.gone) { o.gone = true; if (o.t <= 0) o.t = MOTH_ORB_BACK; } o.t -= dt; if (o.t <= 0) { o.gone = false; o.mob = hbaProp('hb_lightorb', o.x, o.y); addPx('buff', o.x, o.y, { h: 30 }); } continue; }
      if (!PS.dead && Math.hypot(PS.x - o.x, PS.y - o.y) < MOTH_TOUCH) hbaOrbBurst(o.mob);   // 걸어서 건드려도 터짐
    }
    if (m.hbEat) {
      const o = m.hbEat; if (o.dead) { m.hbEat = null; m.hbEatCd = MOTH_EAT_EVERY; return false; }
      const dx = o.x - m.x, dy = o.y - m.y, d = Math.hypot(dx, dy), st = MOTH_FLY_SPD * dt; m.face = Math.atan2(dy, dx);
      if (d > mobRadius(m) + mobRadius(o) + 0.4) { const k = Math.min(1, st / d); m.x += dx * k; m.y += dy * k; return true; }
      hbaGone(o, false); for (const q of O) if (q.mob === o) q.t = MOTH_ORB_BACK;
      m.hbStack++; m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * MOTH_HEAL)); m.atk = Math.round(m.hbAtk0 * Math.pow(1 + MOTH_ATK, m.hbStack));
      addPx('heal', m.x, m.y, { h: 30 }); addFx({ k: 'ring', x: m.x, y: m.y, r: 2.6, col: '#fff3a0', max: 0.7 }); sfx('lantern_light');
      addText(m.x, m.y - 1.6, `빛을 삼켰다! HP +10% · 공격력 +15% (×${m.hbStack})`, '#fff3a0', true);
      toast(`🦋 나방 여왕이 빛 구슬을 삼켰다! 공격력 +15% 중첩 ${m.hbStack}`, 'warn', 2200);
      m.hbEat = null; m.hbEatCd = MOTH_EAT_EVERY; return false;
    }
    if (m.aggro && m.stun <= 0) { m.hbEatCd -= dt; if (m.hbEatCd <= 0 && m.wind <= 0) {
      const live = O.filter(q => q.mob && !q.mob.dead).map(q => q.mob).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y));
      if (live.length) { m.hbEat = live[0]; sfx('wings'); toast('🦋 나방 여왕이 빛 구슬로 날아간다! 먼저 <b>구슬을 건드리면</b> 터지며 여왕이 기절한다', 'boss', 2600); } else m.hbEatCd = 3;
    } }
    return false;
  },
  floor(m) {   // 여왕이 노리는 구슬까지 빛줄기
    const o = m.hbEat; if (!o || o.dead) return;
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(G.time * 12); ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = 0.35; ctx.setLineDash([0.4, 0.3]);
    ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(o.x, o.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  },
  kill() { for (const o of G.hb.orbs || []) hbaGone(o.mob); G.hb.orbs = null; },
};
function hbaOrbBurst(p) {
  if (p.dead) return; hbaGone(p, false); addPx('crit', p.x, p.y, { h: 30 }); addFx({ k: 'ring', x: p.x, y: p.y, r: 1.8, col: '#fff3a0', max: 0.5 }); sfx('lantern_light');
  for (const o of G.hb.orbs || []) if (o.mob === p) o.t = MOTH_ORB_BACK;
  const q = hbaAlive('mothQueen')[0];
  if (q) { q.stun = Math.max(q.stun, MOTH_STUN); q.wind = 0; q.onWind = null; if (q.hbEat === p) { q.hbEat = null; q.hbEatCd = MOTH_EAT_EVERY; } addText(q.x, q.y - 1.6, '빛이 터졌다! 기절', '#ffe27a', true); G.hb.mothStuns = (G.hb.mothStuns || 0) + 1; }
}
HB.hb_lightorb = {
  draw(m) { hbaDrawProp(m, 'lightorb', 58, { hover: 18, glow: 'rgba(255,243,160,.55)', noBar: true }); return true; },
  hit(m) { hbaOrbBurst(m); },
};

// ========== 2-2 가시덩굴 수호자 「가시 울타리」 ==========
// HP 70% · 40% 에서 둘레 가시 울타리가 좁혀 옴 (닿으면 피해 + 둔화). 발밑 뿌리 4개를 부수면 울타리가 물러남.
const THORN_AT = [0.7, 0.4], THORN_R0 = 12, THORN_RMIN = 3.4, THORN_CLOSE_T = 24, THORN_DMG = 0.05, THORN_TICK = 0.5;
HB.thornGuard = {
  init(m) { m.hbHome = [m.x, m.y]; m.hbFenceN = 0; },
  tick(m, dt) {
    if (m.hbFenceN < THORN_AT.length && m.hp / m.maxHp < THORN_AT[m.hbFenceN]) { m.hbFenceN++; hbaFenceStart(m); }
    const F = G.hb.fence; if (!F) return false;
    const roots = F.roots.filter(r => !r.dead).length;
    if (F.ph === 'close') { F.r = Math.max(THORN_RMIN, F.r - (THORN_R0 - THORN_RMIN) / THORN_CLOSE_T * dt); if (!roots) { F.ph = 'open'; sfx('ice_shatter'); toast('🌿 뿌리가 모두 부서졌다 — 가시 울타리가 물러난다!', 'good', 2400); } }
    else { F.r += 7 * dt; if (F.r > THORN_R0 + 1) { G.hb.fence = null; return false; } }
    F.cd -= dt;
    if (F.ph === 'close' && !PS.dead && F.cd <= 0 && Math.hypot(PS.x - F.cx, PS.y - F.cy) > F.r - 0.25) {
      F.cd = THORN_TICK; trueHurt(P.d.maxHp * THORN_DMG, '#7dd35a'); G.hb.thornHits = (G.hb.thornHits || 0) + 1;
      if (!ccImmune('status')) PS.status = { k: 'slow', v: 0.45, t: 1.2, max: 1.2, name: '가시 둔화' };
      addText(PS.x, PS.y - 0.9, '가시!', '#9be36b', true);
    }
    return false;
  },
  floor(m) {
    const F = G.hb.fence; if (!F) return;
    for (const r of F.roots) if (!r.dead) { ctx.globalAlpha = 0.45 + 0.2 * Math.sin(G.time * 6); ctx.strokeStyle = '#7dff5a'; ctx.lineWidth = 0.14; ctx.beginPath(); ctx.arc(r.x, r.y, 0.75, 0, 7); ctx.stroke(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#7dff5a'; ctx.fill(); }
    ctx.globalAlpha = 0.4; ctx.fillStyle = '#26401a'; ctx.beginPath(); ctx.arc(F.cx, F.cy, F.r + 30, 0, 7); ctx.arc(F.cx, F.cy, F.r, 0, 7, true); ctx.fill('evenodd');   // 울타리 밖 = 가시밭
    ctx.globalAlpha = 0.9; ctx.strokeStyle = '#3f6b25'; ctx.lineWidth = 0.42; ctx.beginPath(); ctx.arc(F.cx, F.cy, F.r, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#a9e07a'; ctx.lineWidth = 0.07; const n = Math.max(16, Math.round(F.r * 6));
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = Math.cos(a), s = Math.sin(a); ctx.beginPath(); ctx.moveTo(F.cx + c * (F.r - 0.2), F.cy + s * (F.r - 0.2)); ctx.lineTo(F.cx + c * (F.r - 0.65) - s * 0.15, F.cy + s * (F.r - 0.65) + c * 0.15); ctx.stroke(); }
    ctx.globalAlpha = 1;
  },
  top(m) { const F = G.hb.fence; if (F && F.ph === 'close') hbBanner(`🌿 가시 울타리가 좁혀 온다 — 뿌리 ${F.roots.filter(r => !r.dead).length} / 4`, '#b6ff9a', 150); },
  kill() { const F = G.hb.fence; if (F) for (const r of F.roots) hbaGone(r); G.hb.fence = null; },
};
function hbaFenceStart(m) {
  const H = m.hbHome || [m.x, m.y], old = G.hb.fence; if (old) for (const r of old.roots) hbaGone(r, false);
  const roots = [0, 1, 2, 3].map(i => { const [x, y] = hbaSpot(m.x, m.y, i * Math.PI / 2 + Math.PI / 4, 2.4, 0.3); return hbaProp('hb_thornroot', x, y); });
  G.hb.fence = { cx: H[0], cy: H[1], r: THORN_R0, ph: 'close', cd: 0, roots }; sfx('roar');
  toast('🌿 수호자: "숲이… 너를 가둔다…" — 가시 울타리가 좁혀 온다! 발밑의 <b>뿌리 4개</b>를 부숴라', 'boss', 3200);
}
HB.hb_thornroot = {
  draw(m) { hbaDrawProp(m, 'thornroot', 76); return true; },
  hit(m) { if (m.hp <= 0) { hbaGone(m); sfx('hit'); addText(m.x, m.y - 1.1, '뿌리를 끊었다!', '#9be36b', true); } },
};

// ========== 2-3 에이린 「빛의 검진」 + 「기사의 맹세」 ==========
const ELF_SWORD_N = 6, ELF_SWORD_R = 1.5, ELF_SWORD_HIT = 1.35, ELF_SWORD_WARN = 1.4, ELF_SWORD_GAP = 0.4, ELF_OATH_AT = 0.5, ELF_OATH_T = 8, ELF_OATH_CUT = 0.9, ELF_TURN = 1.1;
HB.elfCaptain = {
  pattern(m, p) { if (p !== 'multi') return false; hbaElfSwords(m); return true; },   // 「연속 장판」 자리를 빛의 검진으로
  tick(m, dt) {
    const S = G.hb.swords;
    if (S) { for (const s of S) { s.t -= dt; if (s.t <= 0 && !s.done) { s.done = true; hbaSwordHit(m, s); } } if (S.every(s => s.t < -0.4)) G.hb.swords = null; }
    if (!m.hbOath && m.hp / m.maxHp < ELF_OATH_AT) {
      m.hbOath = { t: ELF_OATH_T }; m.wind = 0; m.onWind = null; m.curPat = null; sfx('guard'); addFx({ k: 'ring', x: m.x, y: m.y, r: 2.4, col: '#ffe9a8', max: 0.8 });
      toast(faceTag(m.d.face) + '에이린: "기사의 맹세 — 이 방패는 물러서지 않는다!" (8초 · <b>정면 피해 90% 감소</b> — 등 뒤를 노려라!)', 'boss', 3400);
    }
    const O = m.hbOath;
    if (O && O.t > 0) {
      O.t -= dt; const want = Math.atan2(PS.y - m.y, PS.x - m.x); let d = want - m.face; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
      m.face += Math.max(-ELF_TURN * dt, Math.min(ELF_TURN * dt, d));
      if (O.t <= 0) { toast(faceTag(m.d.face) + '에이린이 방패를 내렸다!', 'good', 1800); }
      return true;   // 방패를 세운 동안은 제자리에서 천천히 돌기만
    }
    return false;
  },
  dmgIn(m, dmg, opts) {
    const O = m.hbOath; if (!O || O.t <= 0) return dmg;
    const src = opts.ally || PS, a = Math.atan2(src.y - m.y, src.x - m.x);
    if (angDiff(a, m.face) < Math.PI * 0.55) { if (!(m.hbBlockT > G.time)) { m.hbBlockT = G.time + 0.7; addText(m.x, m.y - 1.5, '정면 방어!', '#ffe9a8', true); } G.hb.oathFront = (G.hb.oathFront || 0) + 1; return dmg * (1 - ELF_OATH_CUT); }
    G.hb.oathBack = (G.hb.oathBack || 0) + 1; return dmg;
  },
  floor(m) {
    const S = G.hb.swords;
    if (S) for (const s of S) {
      if (s.t <= -0.05) continue; const k = 1 - Math.max(0, s.t) / s.max;
      ctx.globalAlpha = 0.18 + 0.3 * k; ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(s.x, s.y, ELF_SWORD_HIT, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.85; ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 0.08; ctx.stroke();
      ctx.beginPath(); ctx.arc(s.x, s.y, ELF_SWORD_HIT * k, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    }
    const O = m.hbOath;
    if (O && O.t > 0) {   // 방패가 막는 정면 (금빛 부채꼴)
      ctx.globalAlpha = 0.42 + 0.1 * Math.sin(G.time * 8); ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.arc(m.x, m.y, 3.0, m.face - Math.PI * 0.55, m.face + Math.PI * 0.55); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.95; ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 0.18; ctx.beginPath(); ctx.arc(m.x, m.y, 3.0, m.face - Math.PI * 0.55, m.face + Math.PI * 0.55); ctx.stroke(); ctx.globalAlpha = 1;
    }
  },
  top(m) {
    const S = G.hb.swords;
    if (S) for (const s of S) {
      const [sx, sy] = W2S(s.x, s.y);
      if (s.t > 0) { ctx.font = '900 22px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('' + s.n, sx, sy + 7, '#fff3a0', 4); }
      if (s.t < 0.3 && s.t > -0.35) { const k = Math.max(0, s.t) / 0.3, im = HBA_IMG('lightsword'); ctx.globalAlpha = s.t < 0 ? Math.max(0, 1 + s.t / 0.35) : 1; if (im.complete && im.naturalWidth) ctx.drawImage(im, sx - 36, sy - 78 - k * 260, 72, 72); ctx.globalAlpha = 1; }
    }
    const O = m.hbOath; if (O && O.t > 0) hbBanner(`🛡 기사의 맹세 ${Math.ceil(O.t)}초 — 등 뒤에서만 제대로 들어간다`, '#ffe9a8', 150);
  },
  kill() { G.hb.swords = null; },
};
function hbaElfSwords(m) {
  const a0 = Math.random() * 6.283, dir = Math.random() < 0.5 ? 1 : -1, cx = PS.x, cy = PS.y;
  G.hb.swords = []; for (let i = 0; i < ELF_SWORD_N; i++) { const a = a0 + dir * i * Math.PI * 2 / ELF_SWORD_N, t = ELF_SWORD_WARN + i * ELF_SWORD_GAP; G.hb.swords.push({ n: i + 1, x: cx + Math.cos(a) * ELF_SWORD_R, y: cy + Math.sin(a) * ELF_SWORD_R, t, max: t }); }
  m.wind = 1.0; m.onWind = () => {}; sfx('light_blades'); G.hb.swordCasts = (G.hb.swordCasts || 0) + 1;
  toast(faceTag(m.d.face) + '에이린: "빛의 검진 — 순서를 읽어 보아라!" (1 → 6 차례로 떨어진다)', 'boss', 2200);
}
function hbaSwordHit(m, s) {
  addFx({ k: 'ring', x: s.x, y: s.y, r: ELF_SWORD_HIT, col: '#fff3a0', max: 0.35 }); addPx('zap', s.x, s.y, { h: 10 }); sfx('sword_ring');
  if (!PS.dead && Math.hypot(PS.x - s.x, PS.y - s.y) <= ELF_SWORD_HIT + 0.2) { hurtPlayer(m.atk * 1.7, false, m); addText(PS.x, PS.y - 0.9, '빛의 검!', '#fff3a0', true); G.hb.swordHits = (G.hb.swordHits || 0) + 1; }
}

// ========== 3-1 용광로 골렘 「과열」 ==========
// 패턴을 쓸 때마다 과열 +15% (hx_2 60초 처치를 위해 20→15). 100% 면 주변 화염 장판 + 받는 피해 −50%. 양옆 냉각수 홈 위로 끌어들이면 게이지 0 + 3초 기절.
const FG_HEAT_PER = 15, FG_HOT_T = 14, FG_HOT_CUT = 0.5, FG_AURA_R = 2.8, FG_AURA_DMG = 0.04, FG_GROOVE_R = 1.7, FG_GROOVE_OFF = 5.5, FG_STUN = 3, FG_GROOVE_CD = 5;
HB.forgeGolem = {
  init(m) {
    m.hbHeat = 0; m.hbHot = 0; m.hbAura = 0; m.hbGrooveCd = 0;
    G.hb.grooves = [1, -1].map(s => hbaSpot(m.x, m.y, Math.atan2(-1, 1) + (s < 0 ? Math.PI : 0), FG_GROOVE_OFF, FG_GROOVE_R * 0.8));
  },
  pattern(m) {
    if (m.hbHot > 0) return false; m.hbHeat = Math.min(100, m.hbHeat + FG_HEAT_PER);
    if (m.hbHeat >= 100) { m.hbHot = FG_HOT_T; sfx('fire'); addFx({ k: 'ring', x: m.x, y: m.y, r: FG_AURA_R, col: '#ff5a1a', max: 0.8 }); G.hb.fgHotN = (G.hb.fgHotN || 0) + 1;
      toast('🔥 용광로 골렘이 <b>과열</b>됐다! (받는 피해 −50% · 주변 화염) — 양옆 <b>냉각수 홈</b>으로 끌어들여라!', 'boss', 3200); }
    return false;
  },
  tick(m, dt) {
    if (m.hbGrooveCd > 0) m.hbGrooveCd -= dt;
    if (m.hbHot > 0) {
      m.hbHot -= dt; if (m.hbHot <= 0) { m.hbHeat = 0; addText(m.x, m.y - 1.4, '스스로 식었다', '#ffd27a'); }
      m.hbAura -= dt; if (m.hbAura <= 0 && !PS.dead && Math.hypot(PS.x - m.x, PS.y - m.y) < FG_AURA_R) { m.hbAura = 0.6; trueHurt(P.d.maxHp * FG_AURA_DMG, '#ff7a2a'); }
    }
    for (const g of G.hb.grooves || []) {
      if (Math.hypot(g[0] - m.x, g[1] - m.y) > FG_GROOVE_R + 0.3) continue;
      if (m.hbHeat >= 50 && m.hbGrooveCd <= 0) {
        m.hbHeat = 0; m.hbHot = 0; m.hbGrooveCd = FG_GROOVE_CD; m.stun = FG_STUN; m.wind = 0; m.onWind = null; m.curPat = null; G.hb.fgCool = (G.hb.fgCool || 0) + 1;
        sfx('cool_steam'); for (let i = 0; i < 5; i++) addPx('poof', m.x + rand(-0.8, 0.8), m.y + rand(-0.8, 0.8), { sc: 1.6 }); addFx({ k: 'ring', x: g[0], y: g[1], r: 2.4, col: '#9fe0ff', max: 0.8 });
        addText(m.x, m.y - 1.6, '치이익— 식었다! (3초 기절)', '#9fe0ff', true);
      } else if (m.hbHot <= 0) m.hbHeat = Math.max(0, m.hbHeat - 15 * dt);
    }
    return false;
  },
  dmgIn(m, dmg) { return m.hbHot > 0 ? dmg * (1 - FG_HOT_CUT) : dmg; },
  floor(m) {
    for (const g of G.hb.grooves || []) {   // 냉각수 홈 (파란 바닥)
      const gr = ctx.createRadialGradient(g[0], g[1], 0, g[0], g[1], FG_GROOVE_R); gr.addColorStop(0, 'rgba(120,210,255,.75)'); gr.addColorStop(0.75, 'rgba(40,120,220,.55)'); gr.addColorStop(1, 'rgba(20,60,140,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(g[0], g[1], FG_GROOVE_R, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(200,240,255,.8)'; ctx.lineWidth = 0.07; ctx.beginPath(); ctx.arc(g[0], g[1], FG_GROOVE_R * (0.5 + 0.3 * ((G.time * 0.6) % 1)), 0, 7); ctx.stroke();
    }
    if (m.hbHot > 0) { ctx.globalAlpha = 0.32 + 0.12 * Math.sin(G.time * 10); const gr = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, FG_AURA_R); gr.addColorStop(0, '#ffcf5a'); gr.addColorStop(0.6, '#ff5a1a'); gr.addColorStop(1, 'rgba(180,30,0,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(m.x, m.y, FG_AURA_R, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  },
  top(m) {   // 과열 게이지
    const [sx, sy] = W2S(m.x, m.y), w = 70, y = sy - 132, k = m.hbHeat / 100;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(sx - w / 2 - 2, y - 2, w + 4, 9); ctx.fillStyle = m.hbHot > 0 ? (Math.sin(G.time * 14) > 0 ? '#ff3a1a' : '#ffb03a') : k >= 0.5 ? '#ff8a3c' : '#ffcf5a'; ctx.fillRect(sx - w / 2, y, w * k, 5);
    ctx.font = '700 11px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(m.hbHot > 0 ? '과열! 냉각수 홈으로' : `과열 ${Math.round(m.hbHeat)}%`, sx, y - 4, m.hbHot > 0 ? '#ffb07a' : '#ffe0b0', 3);
  },
  kill() { G.hb.grooves = null; },
};

// ========== 3-2 브로크의 망령 「아홉 번의 망치질」 ==========
// 모루를 두드려 9번이 되면 보스방 전체 충격파. 두드리는 사이 모루를 때리면 횟수 −1. 끝까지 막으면 5초 무방비.
const BROKK_EVERY = 22, BROKK_GAP = 0.8, BROKK_N = 9, BROKK_SWINGS = 13, BROKK_STUN = 5, BROKK_ANVIL_CD = 0.3;
HB.brokk = {
  init(m) {
    m.hbHamCd = 9; const [x, y] = hbaSpot(m.x, m.y, Math.PI * 0.75, 2.6, 0.6);
    G.hb.anvil = hbaProp('hb_anvil', x, y);
  },
  tick(m, dt) {
    const A = G.hb.anvil; if (!A || A.dead) return false;
    const H = m.hbHam;
    if (!H) {
      if (m.aggro && m.stun <= 0) { m.hbHamCd -= dt; if (m.hbHamCd <= 0 && m.wind <= 0) {
        const [x, y] = hbaSpot(A.x, A.y, Math.atan2(m.y - A.y, m.x - A.x), 1.5, 0.4); addPx('poof', m.x, m.y, { sc: 1.3 }); m.x = x; m.y = y; m.face = Math.atan2(A.y - y, A.x - x);
        m.hbHam = { n: 0, sw: 0, t: 1.0 }; G.hb.anvilCd = 0; sfx('anchor_slam');
        toast(faceTag(m.d.face) + '브로크가 모루 앞에 섰다 — <b>모루를 때려</b> 망치질 횟수를 줄여라! (9번째에 충격파)', 'boss', 3000);
      } }
      return false;
    }
    if (m.stun > 0) { m.hbHam = null; m.hbHamCd = BROKK_EVERY; return false; }
    if (G.hb.anvilCd > 0) G.hb.anvilCd -= dt;
    H.t -= dt; m.face = Math.atan2(A.y - m.y, A.x - m.x);
    if (H.t <= 0) {
      H.sw++; H.n++; H.t = BROKK_GAP; m.atkT = 0.3; addPx('hit', A.x, A.y, { h: 20, sc: 1.3 }); sfx('sword_ring'); G.shake = Math.max(G.shake, 2 + H.n * 0.5); addText(A.x, A.y - 1.3, H.n + '!', H.n >= 7 ? '#ff6b6b' : '#ffd27a', true);
      if (H.n >= BROKK_N) {   // 아홉 번째: 보스방 전체 충격파
        G.shake = 14; sfx('boom'); addFx({ k: 'ring', x: A.x, y: A.y, r: 14, col: '#8fd0ff', max: 0.9 }); addPx('quake', A.x, A.y, { sc: 2.2 });
        if (!PS.dead) { hurtPlayer(m.atk * 2.8, false, m); addText(PS.x, PS.y - 0.9, '아홉 번째 망치질!', '#8fd0ff', true); }
        G.hb.brokkWave = (G.hb.brokkWave || 0) + 1; m.hbHam = null; m.hbHamCd = BROKK_EVERY; return false;
      }
      if (H.sw >= BROKK_SWINGS) {   // 끝까지 막았다
        m.hbHam = null; m.hbHamCd = BROKK_EVERY; m.stun = BROKK_STUN; m.vuln = BROKK_STUN; G.hb.brokkBlock = (G.hb.brokkBlock || 0) + 1;
        hbSay(m, '브로크: "열 번째는… 다르구나…" (5초 무방비)'); addText(m.x, m.y - 1.6, '무방비!', '#7dff8a', true); return false;
      }
    }
    return true;   // 망치질하는 동안 제자리
  },
  top(m) {
    const H = m.hbHam; if (!H) return;
    hbBanner(`🔨 망치질 ${H.n} / ${BROKK_N}  (남은 휘두름 ${BROKK_SWINGS - H.sw}) — 모루를 때려라!`, H.n >= 7 ? '#ff8a8a' : '#cfe6ff', 150);
  },
  kill() { hbaGone(G.hb.anvil); G.hb.anvil = null; },
};
HB.hb_anvil = {
  draw(m) {
    const [x, y] = hbaDrawProp(m, 'anvil', 96, { noBar: true }); const b = hbaAlive('brokk')[0], H = b && b.hbHam;
    if (H) { ctx.font = '900 20px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(`${H.n} / ${BROKK_N}`, x, y - 4, H.n >= 7 ? '#ff6b6b' : '#ffe27a', 4); }
    return true;
  },
  hit(m) {
    m.hp = m.maxHp; const b = hbaAlive('brokk')[0], H = b && b.hbHam; if (!H) return;
    if (G.hb.anvilCd > 0) return; G.hb.anvilCd = BROKK_ANVIL_CD;
    if (H.n > 0) { H.n--; G.hb.anvilHits = (G.hb.anvilHits || 0) + 1; addText(m.x, m.y - 1.6, '망치질 −1', '#7dff8a', true); }
  },
};

// ========== 6-1 불꽃 늑대 스콜 「해를 쫓는 자」 ==========
// 해 그림자(밝은 장판)가 천천히 돎. 스콜이 그 안이면 공격 속도 +40%. 반대편 달 그림자(푸른 장판)로 끌어내면 둔해지고 받는 피해 +25%.
const SKOLL_ORBIT = 6, SKOLL_SPOT_R = 3.2, SKOLL_SPIN = 0.11, SKOLL_SUN_SPD = 0.4, SKOLL_MOON_MUL = 1.25;
HB.skoll = {
  init(m) { const c = infPt('center') || [m.x, m.y];   // v0.55 무한: 섬에서도 보스방 가운데(이동량 반영)
    G.hb.sun = { cx: c[0], cy: c[1], a: Math.random() * 6.283 }; },
  tick(m, dt) {
    const S = G.hb.sun; if (!S) return false; S.a += SKOLL_SPIN * dt;
    const sun = hbaSun(0), moon = hbaSun(Math.PI);
    m.hbSun = Math.hypot(m.x - sun[0], m.y - sun[1]) < SKOLL_SPOT_R; m.hbMoon = Math.hypot(m.x - moon[0], m.y - moon[1]) < SKOLL_SPOT_R;
    if (m.hbSun) { m.patCd -= dt * SKOLL_SUN_SPD * (m.enraged ? 1.4 : 1); m.atkCd -= dt * SKOLL_SUN_SPD; S.sunT = (S.sunT || 0) + dt; }
    if (m.hbMoon) { m.slow = Math.max(m.slow, 0.2); S.moonT = (S.moonT || 0) + dt; if (hbaOnce('skollMoonTip')) toast('🌙 스콜이 달 그림자에 들어섰다 — 둔해지고 받는 피해 +25%!', 'good', 2400); }
    if (m.aggro && hbaOnce('skollTip')) toast('🌞 해 그림자 안의 스콜은 공격 속도 +40%! 반대편 <b>달 그림자</b>로 끌어내라', 'boss', 3200);
    return false;
  },
  dmgIn(m, dmg) { return m.hbMoon ? dmg * SKOLL_MOON_MUL : dmg; },
  floor(m) {
    if (!G.hb.sun) return; const sun = hbaSun(0), moon = hbaSun(Math.PI), p = 0.06 * Math.sin(G.time * 3);
    let g = ctx.createRadialGradient(sun[0], sun[1], 0, sun[0], sun[1], SKOLL_SPOT_R); g.addColorStop(0, `rgba(255,250,210,${0.55 + p})`); g.addColorStop(0.8, `rgba(255,214,110,${0.38 + p})`); g.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sun[0], sun[1], SKOLL_SPOT_R, 0, 7); ctx.fill();
    g = ctx.createRadialGradient(moon[0], moon[1], 0, moon[0], moon[1], SKOLL_SPOT_R); g.addColorStop(0, `rgba(170,210,255,${0.5 - p})`); g.addColorStop(0.8, `rgba(80,120,230,${0.36 - p})`); g.addColorStop(1, 'rgba(40,60,160,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(moon[0], moon[1], SKOLL_SPOT_R, 0, 7); ctx.fill();
    ctx.lineWidth = 0.08; ctx.strokeStyle = 'rgba(255,240,180,.7)'; ctx.beginPath(); ctx.arc(sun[0], sun[1], SKOLL_SPOT_R, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(180,210,255,.7)'; ctx.beginPath(); ctx.arc(moon[0], moon[1], SKOLL_SPOT_R, 0, 7); ctx.stroke();
  },
  top(m) {
    if (!G.hb.sun) return; ctx.font = '800 15px Pretendard, sans-serif'; ctx.textAlign = 'center';
    let [x, y] = W2S(...hbaSun(0)); strokeText('🌞 해 그림자', x, y, '#fff1b0', 3); [x, y] = W2S(...hbaSun(Math.PI)); strokeText('🌙 달 그림자', x, y, '#cfe0ff', 3);
    if (m.hbSun || m.hbMoon) { const [bx, by] = W2S(m.x, m.y); strokeText(m.hbSun ? '🌞 공격 속도 +40%' : '🌙 둔화 · 받는 피해 +25%', bx, by - 130, m.hbSun ? '#ffd27a' : '#9fd0ff', 3); }
  },
  kill() { G.hb.sun = null; },
};
function hbaSun(off) { const S = G.hb.sun; return [S.cx + Math.cos(S.a + off) * SKOLL_ORBIT, S.cy + Math.sin(S.a + off) * SKOLL_ORBIT]; }
