// ===== 영웅 연대기 — 진 종막 「아스가르드」 몬스터 · 보스 기믹 (v0.59, 팀원 B) =====
// 기획: docs/아스가르드_기획안.md 4 · 5 · 6장. asgard.js 의 asDefine · asPt · asProp · G.as 위에, hard_boss.js 의 HB 훅으로.
// 팀 규칙(v0.58): 패턴을 설명하는 글자는 쓰지 않음 — 경고는 장판 · 빛 · 흔들림 · 소리 · 짧은 대사로만. 보스 이름 배너만 허용.
//
// 에인헤랴르 창병(2초마다 5칸 돌진 찌르기) · 궁병(6초마다 부채꼴 3발) · 검병(앞쪽 피해 −70% · 방패 밀치기)
// 시그룬(as_drill) · 다시 일어난 시그룬(as_stairs, 「어제의 창」) · 이름 없는 수리(「바람의 눈」) · 헤임달(「모든 것을 듣는 자」)
// 모디 · 마그니(쌍뢰 · 「형제의 맹세」 · 13.5초 부활) · 토르(「뇌운」 · 묠니르 → 룬 기둥 · 「풍요」)

// ---------- 공용 도우미 ----------
function hasS() { return G.as.b || (G.as.b = {}); }   // 맵마다 새로 (G.as 는 asMapEnter 에서 {})
function hasFreeze(m, t) { m.wind = Math.max(m.wind || 0, t); m.onWind = () => {}; }
function hasAng(a, b) { return Math.atan2(b.y - a.y, b.x - a.x); }
function hasToP(m) { return Math.atan2(PS.y - m.y, PS.x - m.x); }
function hasDistP(x, y) { return Math.hypot(PS.x - x, PS.y - y); }
function hasClear(x, y, c) { const M = G.map; c = c == null ? 0.45 : c; return !M.isBlocked(x, y) && !M.isBlocked(x + c, y) && !M.isBlocked(x - c, y) && !M.isBlocked(x, y + c) && !M.isBlocked(x, y - c); }
// (x, y) 에서 (tx, ty) 쪽으로 걸어가며 처음 나오는 빈 바닥
function hasFloor(x, y, tx, ty) {
  const d = Math.hypot(tx - x, ty - y) || 1;
  for (let k = 0; k <= d; k += 0.25) { const px = x + (tx - x) * k / d, py = y + (ty - y) * k / d; if (hasClear(px, py)) return [px, py]; }
  return [tx, ty];
}
function hasInLine(x, y, a, len, w, px, py) { const rx = px - x, ry = py - y, al = rx * Math.cos(a) + ry * Math.sin(a), pp = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); return al > -0.5 && al < len && pp < w / 2 + 0.2; }
// 몬스터 돌진 (벽에서 멈춤). 기절 · 쓰러짐이면 그 자리에서 멈춤
function hasDash(m, a, len, dur) {
  const n = Math.max(10, Math.round(dur / 0.012));
  for (let i = 0; i < n; i++) G.delayed.push({ t: i * dur / n, fn: () => { if (m.dead || m.asDown || (m.stun > 0 && !m.ghost)) return; if (m.ghost) { m.x += Math.cos(a) * len / n; m.y += Math.sin(a) * len / n; } else tryMove(m, Math.cos(a) * len / n, Math.sin(a) * len / n, mobRadius(m) * 0.6); } });
}
// 주인공 밀기 (벽에서 멈춤)
function hasPush(a, dist, dur) {
  const n = 10; dur = dur || 0.2;
  for (let i = 0; i < n; i++) G.delayed.push({ t: i * dur / n, fn: () => { if (!PS.dead) tryMove(PS, Math.cos(a) * dist / n, Math.sin(a) * dist / n, PLAYER_R); } });
}
function hasBoom(t) { addFx({ k: 'quake', x: t.x, y: t.y, r: t.r, max: 0.45 }); addPx('quake', t.x, t.y, { sc: Math.min(1.8, 0.6 + t.r * 0.35) }); G.shake = Math.max(G.shake, 6); sfx('boom'); }
// 소품 그림 (화면 좌표, 발밑 기준). 그림이 없으면 fb() 로 대신 그림
function hasImg(key, x, y, w, fb, o) {
  const [sx, sy] = W2S(x, y), im = asProp(key); o = o || {};
  ctx.save(); if (o.a != null) ctx.globalAlpha = o.a; ctx.translate(sx + (o.dx || 0), sy);
  if (im) ctx.drawImage(im, -w / 2, -w * (o.ay == null ? 0.9 : o.ay), w, w); else if (fb) fb(w);
  ctx.restore();
}
// world(floor) 훅 안에서 화면 좌표로 그리기
function hasScr(fn) { ctx.save(); screenTransform(); fn(); ctx.restore(); }
function hasHi(m, txt) { if (!m.asHi && m.aggro) { m.asHi = true; if (txt && m.d.face) hbSay(m, txt); } }
function hasDim(a) { ctx.save(); ctx.fillStyle = `rgba(10,14,30,${a})`; ctx.fillRect(0, 0, CW, CH); ctx.restore(); }

// ======================================================================
// 4. 에인헤랴르 3종 (asgard.js 기본 수치 + 행동)
// ======================================================================
const EIN_LUNGE_CD = 2.0, EIN_LUNGE_WARN = 0.55, EIN_LUNGE_LEN = 5, EIN_LUNGE_MUL = 1.3;
const EIN_VOLLEY_CD = 6, EIN_VOLLEY_SPREAD = 0.26;
const EIN_SHIELD_CUT = 0.3, EIN_SHIELD_ARC = 1.05, EIN_SHIELD_TURN = 2.0, EIN_BASH_CD = 5, EIN_BASH_PUSH = 2.2, EIN_WALL_SPD = 1.5, EIN_WALL_T = 8;
HB.einherjar_spear = {
  init(m) { m.asLc = rand(1, 2.5); },
  tick(m, dt) {
    const L = m.asLunge;
    if (L) {
      L.t -= dt;
      if (L.t <= 0 && !L.go) {
        L.go = true; sfx('dash'); hasDash(m, L.a, EIN_LUNGE_LEN, 0.22);
        if (!PS.dead && hasInLine(L.x, L.y, L.a, EIN_LUNGE_LEN + 0.6, 1.1, PS.x, PS.y)) G.delayed.push({ t: 0.1, fn: () => { if (!m.dead) hurtPlayer(m.atk * EIN_LUNGE_MUL, false, m); } });
        addFx({ k: 'trail', x1: L.x, y1: L.y, x2: L.x + Math.cos(L.a) * EIN_LUNGE_LEN, y2: L.y + Math.sin(L.a) * EIN_LUNGE_LEN, col: '#ffe27a', max: 0.3 });
      }
      if (L.t < -0.3) m.asLunge = null;
      return false;
    }
    if (!m.aggro || m.stun > 0 || PS.dead) return false;
    m.asLc -= dt;
    if (m.asLc <= 0 && m.wind <= 0 && hasDistP(m.x, m.y) < EIN_LUNGE_LEN + 1.5) {
      m.asLc = EIN_LUNGE_CD + rand(0, 0.6); const a = hasToP(m); m.face = a;
      m.asLunge = { a, t: EIN_LUNGE_WARN, x: m.x, y: m.y }; hasFreeze(m, EIN_LUNGE_WARN + 0.25);
    }
    return false;
  },
  floor(m) {   // 돌진 앞 바닥에 금빛 줄이 짧게
    const L = m.asLunge; if (!L || L.go) return;
    const k = 1 - L.t / EIN_LUNGE_WARN; ctx.save(); ctx.lineCap = 'round';
    ctx.globalAlpha = 0.35 + 0.5 * k; ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 0.22;
    ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(L.x + Math.cos(L.a) * EIN_LUNGE_LEN * Math.min(1, k * 1.6), L.y + Math.sin(L.a) * EIN_LUNGE_LEN * Math.min(1, k * 1.6)); ctx.stroke(); ctx.restore();
  },
};
HB.einherjar_bow = {
  init(m) { m.asVc = rand(2, EIN_VOLLEY_CD); },
  tick(m, dt) {
    if (!m.aggro || m.stun > 0 || PS.dead) return false;
    m.asVc -= dt;
    if (m.asVc <= 0 && m.wind <= 0 && hasDistP(m.x, m.y) < 8) {
      m.asVc = EIN_VOLLEY_CD; m.asDraw = 0.6; m.wind = 0.6;
      m.onWind = () => { const a = hasToP(m); for (const k of [-1, 0, 1]) mobShoot(m, a + k * EIN_VOLLEY_SPREAD, 8.5, '#ffe27a', 1.0); sfx('bow'); };
    }
    if (m.asDraw > 0) m.asDraw -= dt;
    return false;
  },
  floor(m) {
    if (!(m.asDraw > 0)) return; const a = hasToP(m); ctx.save(); ctx.globalAlpha = 0.18 + 0.25 * (1 - m.asDraw / 0.6); ctx.fillStyle = '#ffd84d';
    ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.arc(m.x, m.y, 3.2, a - EIN_VOLLEY_SPREAD * 1.4, a + EIN_VOLLEY_SPREAD * 1.4); ctx.closePath(); ctx.fill(); ctx.restore();
  },
};
HB.einherjar_sword = {
  init(m) { m.asSh = hasToP(m); m.asBc = rand(2, EIN_BASH_CD); },
  tick(m, dt) {
    if (m.asShF > 0) m.asShF -= dt;
    const W = m.asWall;
    if (W) {   // 시그룬의 방패벽: 정해진 방향으로 천천히 밀고 옴
      W.t -= dt; m.asSh = W.a; m.face = W.a; m.aggro = true;
      if (W.t <= 0) { m.dead = true; m.hp = 1; addPx('poof', m.x, m.y, { sc: 1.1 }); return true; }
      if (m.stun > 0) { m.stun -= dt; return true; }
      tryMove(m, Math.cos(W.a) * EIN_WALL_SPD * dt, Math.sin(W.a) * EIN_WALL_SPD * dt, mobRadius(m) * 0.6);
      if (!PS.dead && hasDistP(m.x, m.y) < mobRadius(m) + 0.55) {
        tryMove(PS, Math.cos(W.a) * EIN_WALL_SPD * dt * 1.3, Math.sin(W.a) * EIN_WALL_SPD * dt * 1.3, PLAYER_R);
        if (!(W.hitT > G.time)) { W.hitT = G.time + 0.8; hurtPlayer(m.atk * 0.8, false, m); }
      }
      return true;
    }
    // 방패는 천천히 돌아감 — 옆 · 뒤로 돌아가면 그대로 맞음
    const want = hasToP(m); let da = want - m.asSh; da = Math.atan2(Math.sin(da), Math.cos(da));
    m.asSh += clamp(da, -EIN_SHIELD_TURN * dt, EIN_SHIELD_TURN * dt);
    if (!m.aggro || m.stun > 0 || PS.dead) return false;
    m.asBc -= dt;
    if (m.asBc <= 0 && m.wind <= 0 && hasDistP(m.x, m.y) < 1.9) {
      m.asBc = EIN_BASH_CD + rand(0, 1); m.wind = 0.5; m.asBashT = 0.5; sfx('guard');
      m.onWind = () => { const a = m.asSh; if (!PS.dead && hasDistP(m.x, m.y) < 2.1 && angDiff(hasToP(m), a) < 1.2) { hurtPlayer(m.atk * 1.2, false, m); hasPush(a, EIN_BASH_PUSH, 0.18); } addPx('slash_mob', m.x, m.y, { a, h: 6, sc: 1.1 }); };
    }
    if (m.asBashT > 0) m.asBashT -= dt;
    return false;
  },
  dmgIn(m, dmg) {
    if (angDiff(m.asSh == null ? m.face : m.asSh, hasToP(m)) < EIN_SHIELD_ARC) { m.asShF = 0.18; sfx('guard'); return dmg * EIN_SHIELD_CUT; }
    return dmg;
  },
  floor(m) {   // 방패 앞면 — 금빛 호
    const a = m.asSh == null ? m.face : m.asSh, r = mobRadius(m) + 0.35;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = m.asShF > 0 ? '#fff6c0' : '#ffd84d'; ctx.globalAlpha = m.asShF > 0 ? 0.95 : (m.asWall ? 0.75 : 0.45); ctx.lineWidth = m.asBashT > 0 ? 0.24 : 0.14;
    ctx.beginPath(); ctx.arc(m.x, m.y, r, a - EIN_SHIELD_ARC, a + EIN_SHIELD_ARC); ctx.stroke(); ctx.restore();
  },
};

// ======================================================================
// 5. 시그룬 (4번 맵) · 다시 일어난 시그룬 (8번 맵, 「어제의 창」)
// ======================================================================
const SG_DASH_LEN = 10, SG_STAB_LEN = 3.2, SG_FALL_R = 2.6, SG_CHOICE_T = 2.0, SG_WALL_N = 3, SG_WALL_CAP = 6, SG_ECHO_WAIT = 2.0, SG_ECHO_GAP = 1.8;
const SG_PATS = ['sgDash', 'sgWall', 'sgFall', 'sgChoice'];
// src: 시그룬 자신, 또는 「어제의 창」 잔상 ({ ghost: true, x, y })
function hasSigrun(src, m, p) {
  const A = m.atk, S = m.d.aoe || 1, a = Math.atan2(PS.y - src.y, PS.x - src.x), real = src === m;
  if (p === 'sgDash') {
    const x0 = src.x, y0 = src.y;
    tele({ tk: 'red', shape: 'line', x: x0, y: y0, a, len: SG_DASH_LEN * S, w: 1.5 * S, delay: 0.8, dmg: A * 1.9 });
    G.delayed.push({ t: 0.8, fn: () => { if (m.dead) return; sfx('dash'); hasDash(src, a, SG_DASH_LEN * S - 0.6, 0.28); } });
    G.delayed.push({ t: 1.1, fn: () => { if (m.dead) return; tele({ tk: 'red', shape: 'line', x: src.x, y: src.y, a, len: SG_STAB_LEN * S, w: 1.4 * S, delay: 0.35, dmg: A * 1.5, onHit: () => { addPx('slash_gold', src.x, src.y, { a, h: 4, sc: 1.2 }); sfx('swing'); } }); } });
    if (real) hasFreeze(m, 1.55);
  } else if (p === 'sgWall') {
    const alive = G.mobs.filter(o => !o.dead && o.asWall).length;
    const n = Math.min(SG_WALL_N, SG_WALL_CAP - alive);
    const nx = -Math.sin(a), ny = Math.cos(a), cx = src.x + Math.cos(a) * 1.6, cy = src.y + Math.sin(a) * 1.6;
    for (let i = 0; i < n; i++) {
      const k = (i - (n - 1) / 2) * 1.5, [x, y] = hasFloor(cx + nx * k, cy + ny * k, src.x, src.y);
      const e = spawnMob('einherjar_sword', x, y, null, false); e.asWall = { a, t: EIN_WALL_T }; e.asSh = a; e.face = a; e.aggro = true; e.summoned = true; e.hbInit = true; e.asBc = 99;
      addPx('poof', x, y, { sc: 1.2 });
    }
    sfx('guard'); sfx('summon');
    if (real) { hasFreeze(m, 0.9); if (m.d.face && Math.random() < 0.5) hbSay(m, '방패를 세워라.'); }
  } else if (p === 'sgFall') {
    const [tx, ty] = hasFloor(PS.x, PS.y, src.x, src.y);
    tele({ tk: 'yellow', shape: 'circle', x: tx, y: ty, r: SG_FALL_R * S, delay: 1.1, dmg: A * 1.8, onHit: hasBoom });
    if (real) { m.wind = 1.1; m.jump = { sx: m.x, sy: m.y, tx, ty, t: 0 }; m.onWind = () => { if (!m.dead && !G.map.isBlocked(tx, ty)) { m.x = tx; m.y = ty; } m.jump = null; }; }
    else G.delayed.push({ t: 1.05, fn: () => { src.x = tx; src.y = ty; } });
    sfx('wings');
  } else if (p === 'sgChoice') {
    const x = PS.x, y = PS.y; (hasS().spears = hasS().spears || []).push({ x, y, t: SG_CHOICE_T, max: SG_CHOICE_T });
    const fall = (t) => { addFx({ k: 'arrowfall', x: t.x, y: t.y, max: 0.35 }); sfx('spear_fall'); };
    tele({ tk: 'red', shape: 'circle', x, y, r: 1.6 * S, delay: SG_CHOICE_T, dmg: A * 1.7, onHit: fall });
    for (let i = 0; i < 6; i++) { const aa = i / 6 * Math.PI * 2 + rand(-0.2, 0.2), rr = rand(2.2, 3.4) * S; tele({ tk: 'red', shape: 'circle', x: x + Math.cos(aa) * rr, y: y + Math.sin(aa) * rr, r: 1.2 * S, delay: SG_CHOICE_T + 0.1 + i * 0.07, dmg: A * 1.4, onHit: fall }); }
    sfx('warn'); if (real) hasFreeze(m, 0.8);
  }
}
function hasSigrunPattern(m, p) {
  if (p === 'sgEcho') {   // 「어제의 창」: 잔상이 2초 뒤 직전 패턴 2개를 그대로
    const H = m.asHist || [];
    if (H.length < 2) { p = 'sgDash'; }
    else {
      const two = H.slice(-2), g = { ghost: true, x: m.x - Math.cos(m.face) * 1.2, y: m.y - Math.sin(m.face) * 1.2, face: m.face, t: SG_ECHO_WAIT + SG_ECHO_GAP + 2.2, born: G.time };
      hasS().ghost = g; sfx('rewind'); sfx('sword_ring');
      G.delayed.push({ t: SG_ECHO_WAIT, fn: () => { if (!m.dead && hasS().ghost === g) hasSigrun(g, m, two[0]); } });
      G.delayed.push({ t: SG_ECHO_WAIT + SG_ECHO_GAP, fn: () => { if (!m.dead && hasS().ghost === g) hasSigrun(g, m, two[1]); } });
      hasFreeze(m, 0.7); m.asEchoN = (m.asEchoN || 0) + 1; return true;
    }
  }
  if (!SG_PATS.includes(p)) return false;
  hasSigrun(m, m, p); (m.asHist = m.asHist || []).push(p); if (m.asHist.length > 4) m.asHist.shift();
  return true;
}
const SIGRUN = {
  tick(m, dt) {
    hasHi(m, m.type === 'sigrun2' ? '…또 오늘이다. 너는 어제 나를 쓰러뜨렸지. 그러니 오늘도.' : '오늘도 너는 여기까지 왔다. 어제도, 그제도.');
    const S = hasS(); if (S.spears) { for (const s of S.spears) s.t -= dt; S.spears = S.spears.filter(s => s.t > 0); }
    if (S.ghost) { S.ghost.t -= dt; if (S.ghost.t <= 0) { addPx('poof', S.ghost.x, S.ghost.y, { sc: 1.2 }); S.ghost = null; } }
    return false;
  },
  pattern(m, p) { return hasSigrunPattern(m, p); },
  floor(m) {
    for (const s of hasS().spears || []) {   // 머리 위 금빛 창 그림자
      const k = 1 - s.t / s.max; ctx.save(); ctx.globalAlpha = 0.25 + 0.45 * k; ctx.fillStyle = 'rgba(20,16,4,.8)';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 0.35 + 0.5 * k, 0.12 + 0.2 * k, Math.PI / 4, 0, 7); ctx.fill(); ctx.restore();
    }
  },
  top(m) {
    for (const s of hasS().spears || []) {
      const k = 1 - s.t / s.max, [sx, sy] = W2S(s.x, s.y), h = 260 - 200 * k; ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * k; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(sx, sy - h); ctx.lineTo(sx, sy - h - 70); ctx.stroke(); ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.moveTo(sx, sy - h + 8); ctx.lineTo(sx - 6, sy - h - 6); ctx.lineTo(sx + 6, sy - h - 6); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    const g = hasS().ghost;
    if (g) {   // 금빛 잔상 (공격받지 않음)
      const [sx, sy] = W2S(g.x, g.y), fake = Object.assign({}, m, { x: g.x, y: g.y, face: g.face, flash: 0, wind: 0, jump: null, elite: false });
      ctx.save(); ctx.globalAlpha = 0.38 + 0.12 * Math.sin(G.time * 8); ctx.filter = 'sepia(1) saturate(4) brightness(1.4)';
      try { drawMobBody(fake, sx, sy, m.size * (G.map.mobScale || 1), m.d); } catch (e) { }
      ctx.restore();
    }
  },
  kill(m) { if (m.type === 'sigrun2') hbSay(m, '내일이… 오지 않으면 좋겠다고, 처음으로 생각하지 않았다.'); hasS().ghost = null; hasS().spears = null; },
};
HB.sigrun = SIGRUN; HB.sigrun2 = SIGRUN;

// ======================================================================
// 6-1. 이름 없는 수리 — 「바람의 눈」 · 세계수 가지 4개
// ======================================================================
const EG_WIND_EVERY = 25, EG_WIND_WARN = 2, EG_WIND_T = 6, EG_WIND_SPD = 3.0, EG_EDGE_T = 0.35, EG_FALL = 0.3;
const EG_LEE_R = 2.0, EG_BRANCH_USES = 3, EG_LAND_T = 2, EG_LAND_MUL = 1.3, EG_TORN_T = 6, EG_TORN_SPD = 1.6, EG_TORN_R = 0.8;
function hasBranches() {
  const S = hasS();
  if (!S.br) { const pts = asPts('branch', 4); S.br = pts.map(q => ({ x: q[0], y: q[1], uses: 0, broken: false })); }
  return S.br;
}
function hasEagleShelter(W) {   // 바람 반대편(가지 뒤)에 서 있는 가지
  for (const b of hasBranches()) { if (b.broken) continue; const rx = PS.x - b.x, ry = PS.y - b.y; if (Math.hypot(rx, ry) < EG_LEE_R && rx * W.dx + ry * W.dy > -0.25) return b; }
  return null;
}
HB.eagle = {
  init(m) { const S = hasS(); S.wcd = EG_WIND_EVERY; S.torn = []; hasBranches(); },
  tick(m, dt) {
    const S = hasS(); hasBranches();
    if (G.as.rewound && !S.rw) { S.rw = true; for (const b of S.br) { b.uses = 0; b.broken = false; } }   // 되감기 때 가지가 되살아남
    if (m.asLand > 0) m.asLand -= dt;
    // 회오리 기둥
    for (const t of S.torn) {
      t.t -= dt; const a = Math.atan2(PS.y - t.y, PS.x - t.x); t.x += Math.cos(a) * EG_TORN_SPD * dt; t.y += Math.sin(a) * EG_TORN_SPD * dt;
      if (!PS.dead && hasDistP(t.x, t.y) < EG_TORN_R && !(t.hitT > G.time)) { t.hitT = G.time + 0.7; hurtPlayer(m.atk * 0.55, true, m); }
    }
    S.torn = S.torn.filter(t => t.t > 0);
    // 「바람의 눈」
    const W = S.wind;
    if (!W) { if (m.aggro && !PS.dead) { S.wcd -= dt; if (S.wcd <= 0) { const a = Math.floor(Math.random() * 8) * Math.PI / 4; S.wind = { ph: 'warn', t: EG_WIND_WARN, a, dx: Math.cos(a), dy: Math.sin(a), edge: 0 }; sfx('wings'); sfx('breath'); } } }
    else {
      W.t -= dt;
      if (W.ph === 'warn' && W.t <= 0) { W.ph = 'blow'; W.t = EG_WIND_T; for (const b of S.br) b.used = false; sfx('frost_breath'); G.shake = Math.max(G.shake, 4); }
      else if (W.ph === 'blow') {
        const b = PS.dead ? null : hasEagleShelter(W);
        if (b) { b.used = true; W.edge = 0; }
        else if (!PS.dead && PS.dashT <= 0) {
          tryMove(PS, W.dx * EG_WIND_SPD * dt, W.dy * EG_WIND_SPD * dt, PLAYER_R);
          const ahead = G.map.isBlocked(PS.x + W.dx * 0.5, PS.y + W.dy * 0.5);
          W.edge = ahead ? W.edge + dt : Math.max(0, W.edge - dt);
          if (W.edge > EG_EDGE_T) {   // 둥지 가장자리 — 떨어질 뻔: 큰 피해 + 가운데로
            W.edge = 0; trueHurt(P.d.maxHp * EG_FALL, '#bfe4ff'); const c = asPt('center') || [m.x, m.y];
            const [x, y] = hasFloor(c[0], c[1], m.x, m.y); addPx('poof', PS.x, PS.y, { sc: 1.4 }); PS.x = x; PS.y = y; PS.target = null; addPx('poof', x, y, { sc: 1.4 }); G.shake = Math.max(G.shake, 10); sfx('hurt');
            S.falls = (S.falls || 0) + 1;
          }
        }
        if (W.t <= 0) {
          for (const br of S.br) if (br.used && !br.broken) { br.uses++; br.used = false; if (br.uses >= EG_BRANCH_USES) { br.broken = true; addPx('poof', br.x, br.y, { sc: 1.8 }); sfx('obsidian'); G.shake = Math.max(G.shake, 5); } else sfx('ship_creak'); }
          S.wind = null; S.wcd = EG_WIND_EVERY - EG_WIND_WARN - EG_WIND_T; S.winds = (S.winds || 0) + 1;
        }
      }
    }
    return false;
  },
  pattern(m, p, ang) {
    const A = m.atk, Sc = m.d.aoe || 1;
    if (p === 'egGust') {   // 날갯짓 돌풍: 앞쪽 넓은 부채꼴, 크게 밀려남
      tele({ tk: 'red', shape: 'cone', x: m.x, y: m.y, a: ang, len: 8 * Sc, arc: 1.75, delay: 0.95, dmg: A * 1.6, onHit: (t) => { if (!PS.dead && coneHit(t, PS.x, PS.y)) hasPush(t.a, 4, 0.3); sfx('wings'); addFx({ k: 'slash', x: t.x, y: t.y, a: t.a, r: t.len, arc: 100, col: '#dff3ff', max: 0.3, wide: true }); } });
      hasFreeze(m, 0.95); sfx('wings');
    } else if (p === 'egFeathers') {   // 깃털 비
      const spots = [[PS.x, PS.y]]; for (let i = 0; i < 7; i++) spots.push(randomFloor(G.map, PS.x, PS.y, 5));
      spots.forEach((q, i) => tele({ tk: 'red', shape: 'circle', x: q[0], y: q[1], r: 1.25 * Sc, delay: 1.1 + i * 0.08, dmg: A * 1.3, onHit: (t) => { addFx({ k: 'arrowfall', x: t.x, y: t.y, max: 0.3 }); if (i % 3 === 0) sfx('spear_fall'); } }));
      hasFreeze(m, 0.7);
    } else if (p === 'egDive') {   // 급강하: 사라졌다가 화면 밖에서 직선으로, 내리꽂은 뒤 2초 앉아 있음
      m.hidden = true; addPx('poof', m.x, m.y, { sc: 1.8 }); sfx('wings'); hasFreeze(m, 2.4); const dive = m.asDiveN = (m.asDiveN || 0) + 1;
      G.delayed.push({ t: 0.9, fn: () => {
        if (m.dead) return; const a = Math.random() * Math.PI * 2, sx = PS.x - Math.cos(a) * 9, sy = PS.y - Math.sin(a) * 9, len = 15;
        tele({ tk: 'red', shape: 'line', x: sx, y: sy, a, len, w: 1.9 * Sc, delay: 1.0, dmg: A * 2.0, onHit: () => {
          if (m.dead) return; const ex = sx + Math.cos(a) * len, ey = sy + Math.sin(a) * len, [x, y] = hasFloor(ex, ey, PS.x, PS.y);
          addFx({ k: 'trail', x1: sx, y1: sy, x2: x, y2: y, col: '#e8f4ff', max: 0.35 }); m.x = x; m.y = y; m.hidden = false; m.wind = 0; m.onWind = null;
          m.stun = EG_LAND_T; m.asLand = EG_LAND_T; addPx('quake', x, y, { sc: 1.6 }); G.shake = Math.max(G.shake, 8); sfx('boom');
        } });
      } });
      G.delayed.push({ t: 2.6, fn: () => { if (m.hidden && !m.dead && m.asDiveN === dive) m.hidden = false; } });   // 장판이 지워져도 반드시 나타남
    } else if (p === 'egTornado') {   // 회오리 기둥 3개가 천천히 따라옴
      const S = hasS(); for (let i = 0; i < 3; i++) { const aa = ang + (i - 1) * 1.3, [x, y] = hasFloor(m.x + Math.cos(aa) * 2, m.y + Math.sin(aa) * 2, m.x, m.y); S.torn.push({ x, y, t: EG_TORN_T, seed: Math.random() * 6 }); }
      sfx('breath'); hasFreeze(m, 0.8);
    } else return false;
    return true;
  },
  dmgIn(m, dmg) { return m.asLand > 0 ? dmg * EG_LAND_MUL : dmg; },
  floor(m) {
    const S = hasS(), W = S.wind;
    if (W) {   // 가지 뒤 고요한 자리 (바람 반대편)
      for (const b of hasBranches()) { if (b.broken) continue; const lx = b.x + W.dx * 0.9, ly = b.y + W.dy * 0.9; ctx.save(); ctx.globalAlpha = (W.ph === 'blow' ? 0.32 : 0.18) + 0.06 * Math.sin(G.time * 4); ctx.fillStyle = '#eafff2'; ctx.beginPath(); ctx.arc(lx, ly, EG_LEE_R * 0.75, 0, 7); ctx.fill(); ctx.globalAlpha = 0.7; ctx.strokeStyle = '#f4fff8'; ctx.lineWidth = 0.07; ctx.setLineDash([0.3, 0.2]); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
    }
    for (const t of S.torn || []) {
      ctx.save(); for (let i = 0; i < 3; i++) { const r = 0.4 + i * 0.25 + 0.08 * Math.sin(G.time * 9 + t.seed + i); ctx.globalAlpha = 0.45 - i * 0.1; ctx.strokeStyle = '#e6f4ff'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(t.x, t.y, r, G.time * 7 + i, G.time * 7 + i + 4.5); ctx.stroke(); } ctx.restore();
    }
    if (m.asLand > 0) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(G.time * 10); ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = 0.12; ctx.beginPath(); ctx.arc(m.x, m.y, mobRadius(m) + 0.5, 0, 7); ctx.stroke(); ctx.restore(); }
    hasScr(() => {
      for (const b of hasBranches()) {
        // 가지 그림은 맵 원화에 있음 — 금 · 흔들림 · 부러짐만 덧그림
        const [sx, sy] = W2S(b.x, b.y);
        if (b.broken) { hasImg('ag_branch_crack', b.x, b.y, 96, w => { ctx.fillStyle = '#3a2814'; ctx.fillRect(-w * 0.3, -10, w * 0.6, 10); }, { ay: 0.55 }); ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#1a1208'; ctx.beginPath(); ctx.ellipse(sx, sy, 50, 20, 0, 0, 7); ctx.fill(); ctx.restore(); continue; }
        if (!b.uses && !(W && W.ph === 'blow' && b.used)) continue;
        const shake = W && W.ph === 'blow' && b.used ? Math.sin(G.time * 50) * (1.5 + b.uses * 1.5) : (b.uses >= 2 ? Math.sin(G.time * 20) * 0.8 : 0);
        ctx.save(); ctx.translate(sx + shake, sy - 40); ctx.strokeStyle = '#140c04'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const cracks = [[[-26, -18], [-14, -6], [-18, 6], [-6, 16]], [[22, -22], [12, -8], [18, 4]], [[-4, -30], [4, -18], [-2, -6], [6, 6]], [[30, 2], [18, 10], [24, 22]]];
        for (let i = 0; i < Math.min(cracks.length, b.uses * 2); i++) { ctx.lineWidth = 3; ctx.globalAlpha = 0.85; ctx.beginPath(); cracks[i].forEach((q, j) => j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = '#ffe9b0'; ctx.globalAlpha = 0.35; ctx.stroke(); ctx.strokeStyle = '#140c04'; }
        if (W && W.ph === 'blow' && b.used && Math.random() < 0.3) addPx('poof', b.x + rand(-0.4, 0.4), b.y + rand(-0.4, 0.4), { sc: 0.5 });
        ctx.restore();
      }
      for (const t of S.torn || []) { const [sx, sy] = W2S(t.x, t.y); ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#f2f8ff'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { const y = sy - i * 13, rx = 6 + i * 4; ctx.beginPath(); ctx.ellipse(sx + Math.sin(G.time * 6 + i + t.seed) * 3, y, rx, rx * 0.35, 0, G.time * 8 + i, G.time * 8 + i + 4.6); ctx.stroke(); } ctx.restore(); }
    });
  },
  top(m) {
    const W = hasS().wind; if (!W) return;
    const k = W.ph === 'warn' ? 1 - W.t / EG_WIND_WARN : 1; hasDim(0.28 * k);
    // 나뭇잎이 한쪽으로 흐름 (화면 방향 = 월드 방향의 아이소 변환)
    let vx = (W.dx - W.dy) * HW, vy = (W.dx + W.dy) * HH; const l = Math.hypot(vx, vy) || 1; vx /= l; vy /= l;
    const n = W.ph === 'warn' ? 18 : 46, sp = W.ph === 'warn' ? 260 : 760;
    ctx.save(); for (let i = 0; i < n; i++) {
      const ph = ((G.time * sp / 1400) + i * 0.618) % 1, off = (i * 97.13) % 1;
      const px = CW / 2 + (ph - 0.5) * vx * 1600 + (off - 0.5) * -vy * 1400, py = CH / 2 + (ph - 0.5) * vy * 1600 + (off - 0.5) * vx * 1400;
      ctx.globalAlpha = 0.5; ctx.strokeStyle = i % 3 ? '#e8f4ff' : '#9ccf6a'; ctx.lineWidth = i % 3 ? 1.5 : 3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - vx * (W.ph === 'warn' ? 14 : 34), py - vy * (W.ph === 'warn' ? 14 : 34)); ctx.stroke();
    } ctx.restore();
  },
  kill(m) { m.hidden = false; const S = hasS(); S.wind = null; S.torn = []; },
};

// ======================================================================
// 6-2. 헤임달 — 「모든 것을 듣는 자」 (HP 80 · 50 · 20%)
// ======================================================================
const HM_LISTEN = [0.8, 0.5, 0.2], HM_LISTEN_T = 3, HM_JUDGE = 0.6, HM_GROGGY = 4;
const HM_BEAM_WARN = 1.2, HM_BEAM_T = 4.5, HM_BEAM_SWEEP = 0.65, HM_BEAM_W = 1.6, HM_BEAM_LEN = 46, HM_RING_SPD = 6, HM_RING_MAX = 24, HM_RING_W = 0.7;
function hasHeimJudge(m) {   // 「심판의 뿔」 — 주인공 자리로 순간 이동 베기
  const a = hasToP(m), [x, y] = hasFloor(PS.x - Math.cos(a) * 0.9, PS.y - Math.sin(a) * 0.9, PS.x, PS.y);
  addFx({ k: 'trail', x1: m.x, y1: m.y, x2: x, y2: y, col: '#ffffff', max: 0.4 }); addFx({ k: 'trail', x1: m.x + 0.3, y1: m.y - 0.3, x2: x + 0.3, y2: y - 0.3, col: '#ff8af0', max: 0.4 });
  m.x = x; m.y = y; m.face = a; addPx('slash_gold', PS.x, PS.y, { a, h: 4, sc: 1.6 }); trueHurt(P.d.maxHp * HM_JUDGE, '#ffffff'); G.shake = Math.max(G.shake, 12); sfx('hermod_horn'); sfx('crit');
  hbSay(m, '들렸다.'); hasS().judged = (hasS().judged || 0) + 1;
}
HB.heimdall = {
  init(m) { m.asLi = 0; },
  tick(m, dt) {
    hasHi(m, '실 없는 자의 발소리는 처음 듣는군.');
    const S = hasS(), A = m.atk;
    // 비프로스트 광선
    const B = S.beam;
    if (B) {
      B.t -= dt; const k = clamp(1 - B.t / HM_BEAM_T, 0, 1); B.a = B.a0 + (B.a1 - B.a0) * (B.ph === 'warn' ? 0 : k);
      if (B.ph === 'warn' && B.t <= 0) { B.ph = 'sweep'; B.t = HM_BEAM_T; sfx('light_blades'); }
      else if (B.ph === 'sweep') { if (!PS.dead && hasInLine(B.x, B.y, B.a, HM_BEAM_LEN, HM_BEAM_W, PS.x, PS.y) && !(B.hitT > G.time)) { B.hitT = G.time + 0.6; hurtPlayer(A * 1.25, true, m); } if (B.t <= 0) S.beam = null; }
    }
    // 걀라르호른 충격 고리 2겹
    if (S.rings) {
      for (const r of S.rings) { r.d -= dt; if (r.d > 0) continue; r.r += HM_RING_SPD * dt; if (!r.hit && !PS.dead && Math.abs(hasDistP(r.x, r.y) - r.r) < HM_RING_W / 2 + 0.2) { r.hit = true; if (PS.dashT <= 0) hurtPlayer(A * 1.8, true, m); } }
      S.rings = S.rings.filter(r => r.r < HM_RING_MAX); if (!S.rings.length) S.rings = null;
    }
    // 「모든 것을 듣는 자」
    const L = m.asListen;
    if (L) {
      L.t -= dt; m.wind = 0; m.onWind = null; m.face = hasToP(m);
      if (PS.lastCastT > L.t0) { m.asListen = null; hasHeimJudge(m); return true; }   // v0.59: castSkill 훅 (반격처럼 재사용 0초 스킬도)
      if (PS.guardT > 0 && !L.guard) { m.asListen = null; hasHeimJudge(m); return true; }   // 방패 막기(재사용 0초 스킬)도 스킬
      L.guard = PS.guardT > 0;
      for (const id in PS.cds) { const v = PS.cds[id] || 0; if (v > (L.cds[id] || 0) + 0.3 && SKILLS[id]) { m.asListen = null; hasHeimJudge(m); return true; } L.cds[id] = v; }
      if (L.t <= 0) { m.asListen = null; m.stun = HM_GROGGY; m.vuln = HM_GROGGY; S.groggy = (S.groggy || 0) + 1; addPx('quake', m.x, m.y, { sc: 1.2 }); sfx('boar_stun'); }
      return true;
    }
    if (m.asLi < HM_LISTEN.length && m.hp / m.maxHp < HM_LISTEN[m.asLi] && !PS.dead) {
      m.asLi++; m.stun = 0; m.wind = 0; m.onWind = null; m.jump = null;
      const cds = {}; for (const id in PS.cds) cds[id] = PS.cds[id] || 0;
      m.asListen = { t: HM_LISTEN_T, cds, guard: PS.guardT > 0, t0: G.time }; S.listens = (S.listens || 0) + 1; sfx('sound_ring'); return true;
    }
    return false;
  },
  pattern(m, p, ang) {
    const A = m.atk, Sc = m.d.aoe || 1, S = hasS();
    if (p === 'hmSlash') {   // 호푸드 베기 3번, 3번째는 무지개빛 검기
      for (let i = 0; i < 3; i++) G.delayed.push({ t: i * 0.6, fn: () => {
        if (m.dead || m.asListen) return; const a = hasToP(m); m.face = a;
        tele({ tk: 'red', shape: 'cone', x: m.x, y: m.y, a, len: 3.4 * Sc, arc: Math.PI, delay: 0.55, dmg: A * 1.4, follow: m, onHit: (t) => {
          addPx('slash_gold', m.x, m.y, { a: t.a, h: 4, sc: 1.4 }); sfx('swing');
          if (i === 2 && !m.dead) { orbShot(m, hasToP(m), 9, '#ff9af2', 1.5, 1.8); sfx('light_blades'); }
        } });
      } });
      hasFreeze(m, 1.9);
    } else if (p === 'hmEye') {   // 파수꾼의 눈 3번 연속 (표식은 그때그때 주인공 자리)
      for (let i = 0; i < 3; i++) G.delayed.push({ t: i * 0.8, fn: () => {
        if (m.dead) return; sfx('lantern_light');
        tele({ tk: 'red', shape: 'circle', x: PS.x, y: PS.y, r: 1.3 * Sc, delay: 1.5, dmg: A * 1.5, asEye: true, onHit: (t) => { addFx({ k: 'ring', x: t.x, y: t.y, r: t.r, col: '#fffbe0', max: 0.4, fill: true }); sfx('judgment_bell'); } });
      } });
      hasFreeze(m, 0.9);
    } else if (p === 'hmBeam') {   // 비프로스트 광선: 망루 가장자리에서 가로로 천천히
      const o = asPt('rainbow') || [m.x - 12, m.y + 8], c = asPt('center') || [m.x, m.y], ac = Math.atan2(c[1] - o[1], c[0] - o[0]), sg = Math.random() < 0.5 ? 1 : -1;
      S.beam = { ph: 'warn', t: HM_BEAM_WARN, x: o[0], y: o[1], a0: ac - sg * HM_BEAM_SWEEP, a1: ac + sg * HM_BEAM_SWEEP, a: ac - sg * HM_BEAM_SWEEP };
      sfx('warn'); hasFreeze(m, 0.8);
    } else if (p === 'hmHorn') {   // 걀라르호른: 망루 가운데서 충격 고리 2겹
      const c = asPt('center') || [m.x, m.y];
      S.rings = [{ x: c[0], y: c[1], r: 0, d: 1.0 }, { x: c[0], y: c[1], r: 0, d: 1.9 }]; S.hornT = 1.0;
      sfx('hermod_horn'); hasFreeze(m, 2.4);
    } else return false;
    return true;
  },
  floor(m) {
    const S = hasS(), B = S.beam;
    for (const t of G.tele) if (t.asEye) {   // 작은 눈 표식
      const k = 1 - t.t / t.max; ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * k; ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 0.08;
      ctx.beginPath(); ctx.ellipse(t.x, t.y, 0.55, 0.28, Math.PI / 4, 0, 7); ctx.stroke(); ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(t.x, t.y, 0.13, 0, 7); ctx.fill(); ctx.restore();
    }
    if (B) {
      const cols = ['#ff5a5a', '#ffb14a', '#ffe95a', '#6aff7a', '#5ac8ff', '#9a7aff'];
      ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.a);
      if (B.ph === 'warn') { ctx.globalAlpha = 0.25 + 0.2 * Math.sin(G.time * 18); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, -0.12, HM_BEAM_LEN, 0.24); }
      else { cols.forEach((c, i) => { ctx.globalAlpha = 0.55; ctx.fillStyle = c; ctx.fillRect(0, -HM_BEAM_W / 2 + i * HM_BEAM_W / 6, HM_BEAM_LEN, HM_BEAM_W / 6); }); ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, -0.1, HM_BEAM_LEN, 0.2); }
      ctx.restore();
    }
    for (const r of S.rings || []) {
      if (r.d > 0) { ctx.save(); ctx.globalAlpha = 0.3 + 0.3 * Math.sin(G.time * 20); ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(r.x, r.y, 0.2 + 1.2 * Math.max(0, 1 - r.d), 0, 7); ctx.stroke(); ctx.restore(); continue; }
      ctx.save(); ctx.globalAlpha = 0.75; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = HM_RING_W; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke(); ctx.restore();
    }
  },
  top(m) {
    if (!m.asListen) return;
    hbBanner('「모든 것을 듣는 자」', '#f4f7ff');
    const [sx, sy] = W2S(m.x, m.y), hy = sy - (m._sprH || 110) * 0.85;   // 귀 · 뿔에 하얀 소리 물결
    ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) { const ph = (G.time * 0.9 + i / 4) % 1; ctx.globalAlpha = (1 - ph) * 0.85; ctx.beginPath(); ctx.ellipse(sx, hy, 14 + ph * 70, (14 + ph * 70) * 0.55, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
  },
  kill(m) { const S = hasS(); S.beam = null; S.rings = null; m.asListen = null; },
};

// ======================================================================
// 6-3. 모디 · 마그니 — 쌍뢰 · 「형제의 맹세」 · 「복수」 · 13.5초 부활
// ======================================================================
const TW_GAP = 0.15, TW_CUT = 0.5, TW_REVIVE_T = 13.5, TW_REVIVE_HP = 0.4, TW_DOWN_HP = 0.02, TW_REVENGE = 1.4, TW_COURAGE_T = 5, TW_COURAGE = 0.3;
const TW_CHAIN_FIRST = 18, TW_CHAIN_EVERY = 30, TW_CHAIN_RUN = 1.2, TW_CHAIN_ARM = 1.0, TW_CHAIN_T = 6, TW_CHAIN_HALF = 0.07, TW_SLAB_T = 6;
const TW_LINES = { modi: '아버지께… 오늘은 다른 말을 전해야겠군.', magni: '내일 다시 싸우자. 진짜 내일에.' };
function hasTwinOf(m) { const t = m.type === 'modi' ? 'magni' : 'modi'; return G.mobs.find(o => o.type === t && !o.dead) || null; }
function hasTwinUp(o) { return o && !o.dead && !o.asDown; }
function hasTwinCut(m) { const o = hasTwinOf(m); return hasTwinUp(o) && !m.asDown && o.hp / o.maxHp - m.hp / m.maxHp > TW_GAP; }
// 쌍뢰: 양 끝을 이은 번개 사슬이 활처럼 휘며 맵을 가로질러 쓸어 옴. u 는 사슬 위 자리(0~1)
function hasChainPt(C, u) {
  const mx = (C.ax + C.bx) / 2 + C.nx * C.k, my = (C.ay + C.by) / 2 + C.ny * C.k, v = 1 - u;
  return [v * v * C.ax + 2 * v * u * mx + u * u * C.bx, v * v * C.ay + 2 * v * u * my + u * u * C.by];
}
function hasChainStart(mo, ma) {
  const S = hasS(), pl = asPt('pillarL') || [mo.x - 8, mo.y + 8], pr = asPt('pillarR') || [ma.x + 8, ma.y - 8], c = [(pl[0] + pr[0]) / 2, (pl[1] + pr[1]) / 2];
  const A = hasFloor(pl[0], pl[1], c[0], c[1]), B = hasFloor(pr[0], pr[1], c[0], c[1]);
  const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const side = Math.sign((PS.x - c[0]) * nx + (PS.y - c[1]) * ny) || 1, R = 2 * 19;
  S.chain = { ph: 'run', t: TW_CHAIN_RUN, ax: A[0], ay: A[1], bx: B[0], by: B[1], nx, ny, k0: -side * R, k1: side * R, k: -side * R, gap: rand(0.3, 0.7), hit: false, from: [[mo.x, mo.y], [ma.x, ma.y]] };
  for (const o of [mo, ma]) { o.asChain = true; o.wind = 0; o.onWind = null; o.jump = null; }
  sfx('chain_heavy'); S.chains = (S.chains || 0) + 1;
}
function hasChainTick(dt) {
  const S = hasS(), C = S.chain; if (!C) return;
  const mo = G.mobs.find(o => o.type === 'modi' && !o.dead), ma = G.mobs.find(o => o.type === 'magni' && !o.dead);
  if (!hasTwinUp(mo) || !hasTwinUp(ma)) { for (const o of [mo, ma]) if (o) o.asChain = false; S.chain = null; return; }
  C.t -= dt;
  if (C.ph === 'run') { const k = 1 - Math.max(0, C.t) / TW_CHAIN_RUN; mo.x = C.from[0][0] + (C.ax - C.from[0][0]) * k; mo.y = C.from[0][1] + (C.ay - C.from[0][1]) * k; ma.x = C.from[1][0] + (C.bx - C.from[1][0]) * k; ma.y = C.from[1][1] + (C.by - C.from[1][1]) * k;
    if (C.t <= 0) { C.ph = 'arm'; C.t = TW_CHAIN_ARM; sfx('chain'); sfx('zap'); } }
  else if (C.ph === 'arm') { if (C.t <= 0) { C.ph = 'sweep'; C.t = TW_CHAIN_T; } }
  else if (C.ph === 'sweep') {
    C.k = C.k0 + (C.k1 - C.k0) * (1 - Math.max(0, C.t) / TW_CHAIN_T);
    if (!C.hit && !PS.dead) {
      let best = 9, bu = 0; for (let i = 0; i <= 40; i++) { const u = i / 40, [x, y] = hasChainPt(C, u), d = Math.hypot(PS.x - x, PS.y - y); if (d < best) { best = d; bu = u; } }
      if (best < 0.55 && Math.abs(bu - C.gap) > TW_CHAIN_HALF) { C.hit = true; hurtPlayer((mo.atk + ma.atk) / 2 * 2.1, true, mo); addFx({ k: 'bolt', x1: PS.x - 1, y1: PS.y - 1, x2: PS.x, y2: PS.y, max: 0.3 }); sfx('zap'); S.chainHits = (S.chainHits || 0) + 1; }
    }
    if (C.t <= 0) { mo.asChain = ma.asChain = false; S.chain = null; S.chainCd = TW_CHAIN_EVERY; }
  }
}
function hasTwinDown(m, o) {   // 먼저 쓰러진 쪽: 누워서 13.5초 — 남은 쪽을 그 안에 쓰러뜨리지 못하면 HP 40% 로 일어남
  m.asDown = { t: TW_REVIVE_T }; m.hidden = true; m.aggro = false; m.wind = 0; m.onWind = null; m.jump = null; m.asChain = false; m.poison = null; m.burn = null; m.asCourage = 0;
  hasS().chain = null; if (o) { o.asChain = false; o.asRevenge = true; G.bossTarget = o; hbSay(o, o.type === 'modi' ? '마그니! …일어나, 형!' : '모디…! 일어나라!'); }
  addPx('quake', m.x, m.y, { sc: 1.4 }); sfx('giant_wake'); G.shake = Math.max(G.shake, 8); hasS().downs = (hasS().downs || 0) + 1;
}
function hasTwinRevive(m, hp) {
  const o = hasTwinOf(m); m.asDown = null; m.hidden = false; m.hp = Math.max(m.hp, Math.round(hp)); m.aggro = true; m.stun = 0; m.patCd = 1.5;
  if (o) { o.asRevenge = false; o.spd = o.d.spd; }
  addPx('heal', m.x, m.y, { sc: 1.6 }); addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#ffe27a', max: 0.8 }); sfx('revive'); hbSay(m, m.type === 'modi' ? '아직이다.' : '하하, 아직 안 끝났다!'); hasS().revives = (hasS().revives || 0) + 1;
}
const TWIN = {
  init(m) { const S = hasS(); if (S.chainCd == null) S.chainCd = TW_CHAIN_FIRST; },
  tick(m, dt) {
    const S = hasS(), o = hasTwinOf(m);
    if (m.asDown) {
      const D = m.asDown; m.aggro = false; m.poison = null; m.burn = null; m.wind = 0; m.stun = 0;
      if (!o) { m.asDown = null; m.hidden = false; killMob(m); return true; }   // 남은 쪽도 쓰러짐 → 함께 끝 (이때 맵 정리)
      if (m.hp > m.maxHp * TW_DOWN_HP * 1.5) { hasTwinRevive(m, m.hp); return true; }   // 되감기로 HP 가 돌아옴
      m.hp = Math.max(1, Math.round(m.maxHp * TW_DOWN_HP));
      D.t -= dt; if (D.t <= 0) hasTwinRevive(m, m.maxHp * TW_REVIVE_HP);
      return true;
    }
    if (hasTwinUp(o) && m.hp < m.maxHp * 0.05) { m.poison = null; m.burn = null; }   // 지속 피해로 바로 쓰러져 「맹세」를 건너뛰지 않게
    if (m.type === 'modi' || !hasTwinUp(G.mobs.find(q => q.type === 'modi' && !q.dead))) hasChainTick(dt);   // 한 번만
    if (m.asChain) return true;
    // 넘김(쌍둥이 둘 다 서 있고 싸우는 중) — 모디가 시간을 셈
    if (m.type === 'modi' && hasTwinUp(o) && m.aggro && !S.chain && !PS.dead) { S.chainCd -= dt; if (S.chainCd <= 0 && m.wind <= 0 && o.wind <= 0 && !(m.stun > 0) && !(o.stun > 0)) hasChainStart(m, o); }
    if (m.aggro && o && !o.aggro && !o.asDown) o.aggro = true;
    if (m.asRevenge) { m.spd = m.d.spd * TW_REVENGE; m.patCd -= dt * (TW_REVENGE - 1); m.atkCd -= dt * (TW_REVENGE - 1); }
    if (m.asCourage > 0) { m.asCourage -= dt; m.patCd -= dt * TW_COURAGE; m.atkCd -= dt * TW_COURAGE; }
    hasHi(m, m.type === 'modi' ? '아버지의 앞뜰이다. 물러나라.' : '하하! 드디어 손님이군!');
    if (S.slabs) { for (const s of S.slabs) s.t -= dt; S.slabs = S.slabs.filter(s => s.t > 0); if (!S.slabs.length) S.slabs = null; }
    return false;
  },
  dmgIn(m, dmg) {
    if (m.asDown) return 0;
    const o = hasTwinOf(m);
    if (hasTwinCut(m)) dmg *= TW_CUT;
    if (dmg >= m.hp && hasTwinUp(o)) { const keep = Math.max(1, Math.round(m.maxHp * TW_DOWN_HP)); const d = Math.max(1, m.hp - keep); hasTwinDown(m, o); return d; }
    return dmg;
  },
  pattern(m, p, ang) {
    const A = m.atk, Sc = m.d.aoe || 1;
    if (p === 'mdDash') {   // 돌진 베기 두 번
      for (let i = 0; i < 2; i++) G.delayed.push({ t: i * 0.9, fn: () => {
        if (m.dead || m.asDown || m.asChain) return; const a = hasToP(m), len = 8 * Sc; m.face = a;
        tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a, len, w: 1.4 * Sc, delay: 0.6, dmg: A * 1.7 });
        G.delayed.push({ t: 0.6, fn: () => { if (!m.dead && !m.asDown) { sfx('dash'); hasDash(m, a, len - 0.5, 0.22); } } });
      } });
      hasFreeze(m, 1.9);
    } else if (p === 'mdBash') {   // 방패 밀치기: 가까이서 넉백 + 1초 기절(경직)
      tele({ tk: 'red', shape: 'cone', x: m.x, y: m.y, a: ang, len: 2.8 * Sc, arc: 2.1, delay: 0.5, dmg: A * 1.3, follow: m, onHit: (t) => { if (!PS.dead && coneHit(t, PS.x, PS.y)) hasPush(t.a, 2.4, 0.2); sfx('guard'); } });
      hasFreeze(m, 0.6);
    } else if (p === 'mdCourage') {   // 용기의 함성: 마그니 5초 공속 +30%
      const o = hasTwinOf(m);
      if (!hasTwinUp(o)) return this.pattern(m, 'mdDash', ang);
      o.asCourage = TW_COURAGE_T; addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#ff8a5a', max: 0.6 }); addFx({ k: 'ring', x: o.x, y: o.y, r: 2, col: '#ff8a5a', max: 0.6 }); sfx('roar'); hasFreeze(m, 0.7);
    } else if (p === 'mgSplit') {   // 땅 내려치기: 앞쪽 직선으로 갈라지는 충격
      const len = 11 * Sc; tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a: ang, len, w: 1.5 * Sc, delay: 1.0, dmg: A * 1.9, onHit: (t) => { for (let k = 1; k < 5; k++) addPx('quake', t.x + Math.cos(t.a) * len * k / 5, t.y + Math.sin(t.a) * len * k / 5, { sc: 1.0 }); G.shake = Math.max(G.shake, 7); sfx('boom'); } });
      hasFreeze(m, 1.05);
    } else if (p === 'mgRock') {   // 바위 던지기: 떨어진 자리에 잠깐 장애물
      const tx = PS.x, ty = PS.y;
      tele({ tk: 'red', shape: 'circle', x: tx, y: ty, r: 1.6 * Sc, delay: 1.2, dmg: A * 1.7, onHit: (t) => { hasBoom(t); if (hasDistP(t.x, t.y) > 1.0) { const S = hasS(); (S.slabs = S.slabs || []).push({ x: t.x, y: t.y, t: TW_SLAB_T }); } } });
      hasFreeze(m, 1.0); sfx('anchor_slam');
    } else if (p === 'mgSpin') {   // 망치 회전 3바퀴
      for (let i = 0; i < 3; i++) tele({ tk: 'red', shape: 'circle', x: m.x, y: m.y, r: 3.2 * Sc, delay: 0.8 + i * 0.65, dmg: A * 1.4, follow: m, onHit: (t) => { addFx({ k: 'ring', x: t.x, y: t.y, r: t.r, col: '#ffcf8a', max: 0.35 }); sfx('whoosh'); } });
      hasFreeze(m, 2.2);
    } else return false;
    return true;
  },
  draw(m) {
    if (!m.asDown) return false;   // 쓰러져 누운 모습 + 금빛 시간 고리
    const [sx, sy] = W2S(m.x, m.y), s = m.size * (G.map.mobScale || 1), k = m.asDown.t / TW_REVIVE_T;
    shadow(sx, sy, 22 * s);
    ctx.save(); ctx.translate(sx, sy - 6); ctx.rotate(-1.35); ctx.globalAlpha = 0.85;
    try { drawMobBody(Object.assign({}, m, { flash: 0, wind: 0, jump: null }), 0, 0, s, m.d); } catch (e) { }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.globalAlpha = 0.5 + 0.4 * (1 - k) * (0.5 + 0.5 * Math.sin(G.time * (6 + 10 * (1 - k))));
    ctx.beginPath(); ctx.ellipse(sx, sy, 34, 15, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke(); ctx.restore();
    return true;
  },
  floor(m) {
    if (m.asDown) return;
    if (hasTwinCut(m)) { ctx.save(); ctx.globalAlpha = 0.6 + 0.2 * Math.sin(G.time * 5); ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 0.14; ctx.beginPath(); ctx.arc(m.x, m.y, mobRadius(m) + 0.35, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(m.x, m.y, mobRadius(m) + 0.6, 0, 7); ctx.stroke(); ctx.restore(); }
    if (m.asRevenge) { ctx.save(); ctx.globalAlpha = 0.3 + 0.15 * Math.sin(G.time * 12); ctx.fillStyle = '#ff3b2b'; ctx.beginPath(); ctx.arc(m.x, m.y, mobRadius(m) + 0.5, 0, 7); ctx.fill(); ctx.restore(); }
    if (m.asCourage > 0) { ctx.save(); ctx.globalAlpha = 0.4; ctx.strokeStyle = '#ff8a5a'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(m.x, m.y, mobRadius(m) + 0.45 + 0.1 * Math.sin(G.time * 14), 0, 7); ctx.stroke(); ctx.restore(); }
    const S = hasS();
    if (m.type === 'modi' || !hasTwinUp(G.mobs.find(q => q.type === 'modi' && !q.dead))) {   // 사슬 · 돌판은 한 번만
      const C = S.chain;
      if (C && C.ph !== 'run') {
        ctx.save(); ctx.lineCap = 'round';
        for (let i = 0; i < 40; i++) {
          const u0 = i / 40, u1 = (i + 1) / 40, weak = Math.abs((u0 + u1) / 2 - C.gap) <= TW_CHAIN_HALF, [x0, y0] = hasChainPt(C, u0), [x1, y1] = hasChainPt(C, u1), j = C.ph === 'arm' ? 0.06 : 0.12;
          ctx.globalAlpha = weak ? 0.22 : (C.ph === 'arm' ? 0.4 + 0.3 * Math.sin(G.time * 30 + i) : 0.9); ctx.strokeStyle = weak ? '#7fa8c8' : '#bfe8ff'; ctx.lineWidth = weak ? 0.12 : 0.32;
          ctx.beginPath(); ctx.moveTo(x0 + rand(-j, j), y0 + rand(-j, j)); ctx.lineTo(x1 + rand(-j, j), y1 + rand(-j, j)); ctx.stroke();
          if (!weak) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.25; ctx.lineWidth = 0.9; ctx.stroke(); ctx.globalAlpha = a0; ctx.lineWidth = 0.32; }
          if (!weak && C.ph === 'sweep') { ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.08; ctx.stroke(); }
        }
        ctx.restore();
      }
      if (S.slabs) hasScr(() => { for (const s of S.slabs) hasImg('ag_slab', s.x, s.y, 70, w => { ctx.fillStyle = '#6a6a72'; ctx.fillRect(-w * 0.35, -w * 0.35, w * 0.7, w * 0.35); }, { a: Math.min(1, s.t), ay: 0.75 }); });
    }
  },
  kill(m) {
    const o = hasTwinOf(m);
    if (o && !o.asDown) { o.asRevenge = true; }   // (지속 피해 등으로 바로 쓰러졌을 때) — 부활은 없음
    hbSay(m, TW_LINES[m.type]);
    if (hasS().chain) { hasS().chain = null; if (o) o.asChain = false; }
  },
};
HB.modi = TWIN; HB.magni = TWIN;
HB_BLOCK.push((x, y) => { if (!G.map || !G.map.asgard || !G.as || !G.as.b || !G.as.b.slabs) return false; for (const s of G.as.b.slabs) if (Math.abs(x - s.x) < 0.65 && Math.abs(y - s.y) < 0.65) return true; return false; });

// ======================================================================
// 6-4. 토르 — 「뇌운」 · 룬 기둥 4개 · 묠니르 · 「풍요」 (HP 60 · 30%)
// ======================================================================
const TH_CLOUD_EVERY = 20, TH_CLOUD_WARN = 1.6, TH_CLOUD_T = 4, TH_CLOUD_GAP = 0.45, TH_PIL_R = 2.4, TH_PIL_HIT = 1.15, TH_PIL_OFF = 15, TH_GROGGY = 5;
const TH_HAM_WARN = 0.75, TH_HAM_LEN = 12, TH_HAM_FLY = 0.55, TH_HAM_R = 0.9, TH_MEG_T = 10, TH_MEG_AOE = 1.3;
const TH_WHEAT_AT = [0.6, 0.3], TH_WHEAT_N = 6, TH_WHEAT_T = 12, TH_WHEAT_HEAL = 0.005, TH_WHEAT_STEP = 1, TH_WHEAT_R = 0.9;
function hasPillars() { const S = hasS(); if (!S.pil) S.pil = asPts('pillar', 4).map(q => ({ x: q[0], y: q[1], off: 0 })); return S.pil; }
function hasThorS(m) { return (m.d.aoe || 1) * (m.asMeg > 0 ? TH_MEG_AOE : 1); }
function hasThorGroggy(m, p) {
  p.off = TH_PIL_OFF; m.stun = TH_GROGGY; m.vuln = TH_GROGGY; m.wind = 0; m.onWind = null; m.asMeg = 0; m.asGrog = TH_GROGGY;
  for (let i = 0; i < 3; i++) addFx({ k: 'bolt', x1: p.x + rand(-0.3, 0.3), y1: p.y + rand(-0.3, 0.3), x2: m.x, y2: m.y, max: 0.45 });
  addPx('zap', m.x, m.y, { h: 30, sc: 1.6 }); G.shake = Math.max(G.shake, 10); sfx('zap'); sfx('boar_stun'); hasS().grog = (hasS().grog || 0) + 1;
}
HB.thor = {
  init(m) { const S = hasS(); S.ccd = TH_CLOUD_EVERY; m.asFe = 0; hasPillars(); },
  tick(m, dt) {
    hasHi(m, '아버지의 하루를 어지럽히는 게 너냐.');
    const S = hasS(), A = m.atk, pil = hasPillars();
    for (const p of pil) if (p.off > 0) p.off -= dt;
    if (m.asGrog > 0) m.asGrog -= dt;
    if (m.asMeg > 0) { m.asMeg -= dt; if (!(m.asGrog > 0)) m.stun = 0; }   // 메깅요르드: 경직 무시
    // 묠니르 (왕복)
    const H = S.ham;
    if (H) {
      H.t -= dt;
      if (H.ph === 'warn') { if (H.t <= 0) { H.ph = 'out'; H.t = TH_HAM_FLY; sfx('club_throw'); } }
      else {
        let k; if (H.ph === 'out') { k = 1 - Math.max(0, H.t) / TH_HAM_FLY; } else { k = Math.max(0, H.t) / TH_HAM_FLY * H.kb; }
        H.x = H.x0 + Math.cos(H.a) * TH_HAM_LEN * k; H.y = H.y0 + Math.sin(H.a) * TH_HAM_LEN * k;
        const leg = H.ph === 'out' ? 'hitO' : 'hitB';
        if (!H[leg] && !PS.dead && hasDistP(H.x, H.y) < TH_HAM_R) { H[leg] = true; hurtPlayer(A * 1.7, false, m); G.shake = Math.max(G.shake, 6); }
        if (H.ph === 'out' && !H.refl) for (const p of pil) if (p.off <= 0 && Math.hypot(p.x - H.x, p.y - H.y) < TH_PIL_HIT) { H.refl = true; hasThorGroggy(m, p); H.ph = 'back'; H.kb = k; H.t = TH_HAM_FLY * 0.8; sfx('obsidian'); break; }
        if (H.ph === 'out' && H.t <= 0) { H.ph = 'back'; H.kb = 1; H.t = TH_HAM_FLY; sfx('club_throw'); }
        else if (H.ph === 'back' && H.t <= 0) S.ham = null;
      }
    }
    // 「뇌운」
    const C = S.cloud;
    if (!C) { if (m.aggro && !PS.dead) { S.ccd -= dt; if (S.ccd <= 0) { S.cloud = { ph: 'warn', t: TH_CLOUD_WARN, nx: 0 }; sfx('darkness'); } } }
    else {
      C.t -= dt;
      if (C.ph === 'warn' && C.t <= 0) { C.ph = 'storm'; C.t = TH_CLOUD_T; }
      else if (C.ph === 'storm') {
        C.nx -= dt;
        if (C.nx <= 0) {
          C.nx = TH_CLOUD_GAP; sfx('zap');
          for (let i = 0; i < 2; i++) { const [x, y] = randomFloor(G.map, PS.x, PS.y, 9); addFx({ k: 'bolt', x1: x - 2.5, y1: y - 2.5, x2: x, y2: y, max: 0.25 }); }
          if (!PS.dead) {
            const p = pil.find(q => q.off <= 0 && hasDistP(q.x, q.y) < TH_PIL_R);
            if (p) { addFx({ k: 'bolt', x1: p.x - 2.5, y1: p.y - 2.5, x2: p.x, y2: p.y, max: 0.3 }); p.flash = 0.3; }
            else { addFx({ k: 'bolt', x1: PS.x - 2.5, y1: PS.y - 2.5, x2: PS.x, y2: PS.y, max: 0.3 }); hurtPlayer(A * 0.75, true, m); S.cloudHits = (S.cloudHits || 0) + 1; }
          }
        }
        if (C.t <= 0) { S.cloud = null; S.ccd = TH_CLOUD_EVERY - TH_CLOUD_WARN - TH_CLOUD_T; S.clouds = (S.clouds || 0) + 1; }
      }
    }
    for (const p of pil) if (p.flash > 0) p.flash -= dt;
    // 「풍요」
    if (m.asFe < TH_WHEAT_AT.length && m.hp / m.maxHp < TH_WHEAT_AT[m.asFe] && !S.wheat && !PS.dead) {
      m.asFe++; const c = asPt('center') || [m.x, m.y], out = [];
      for (let i = 0; i < TH_WHEAT_N; i++) { let q = null; for (let k = 0; k < 20; k++) { q = randomFloor(G.map, c[0], c[1], 8); if (hasDistP(q[0], q[1]) > 2 && out.every(o => Math.hypot(o.x - q[0], o.y - q[1]) > 2.4)) break; } out.push({ x: q[0], y: q[1], step: 0 }); }
      S.wheat = { t: TH_WHEAT_T, p: out }; S.wheats = (S.wheats || 0) + 1;
      m.stun = 0; m.wind = 1.4; m.onWind = () => {}; addPx('quake', m.x, m.y, { sc: 1.6 }); sfx('spring_surge'); G.shake = Math.max(G.shake, 6);
    }
    const Wh = S.wheat;
    if (Wh) {
      Wh.t -= dt;
      for (const w of Wh.p) { if (w.gone) continue; if (!PS.dead && hasDistP(w.x, w.y) < TH_WHEAT_R) { w.step += dt; if (w.step >= TH_WHEAT_STEP) { w.gone = true; addPx('poof', w.x, w.y, { sc: 1.2 }); sfx('pick'); S.trampled = (S.trampled || 0) + 1; } } }
      const n = Wh.p.filter(w => !w.gone).length; if (n) { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * TH_WHEAT_HEAL * n * dt); S.healed = (S.healed || 0) + m.maxHp * TH_WHEAT_HEAL * n * dt; }
      if (Wh.t <= 0 || !n) { if (n) for (const w of Wh.p) if (!w.gone) addPx('poof_dark', w.x, w.y, { sc: 1 }); S.wheat = null; }
    }
    return false;
  },
  pattern(m, p, ang) {
    const A = m.atk, Sc = hasThorS(m), S = hasS();
    if (p === 'thHammer') {   // 묠니르 투척: 직선으로 갔다가 같은 길로 돌아옴
      if (S.ham) return false;
      S.ham = { ph: 'warn', t: TH_HAM_WARN, x0: m.x, y0: m.y, a: ang, x: m.x, y: m.y, hitO: false, hitB: false, refl: false, kb: 1 };
      m.face = ang; hasFreeze(m, TH_HAM_WARN + TH_HAM_FLY * 2 + 0.1); sfx('warn');
    } else if (p === 'thStrike') {   // 천둥 내려치기: 주인공을 따라 번개 원 3개
      for (let i = 0; i < 3; i++) G.delayed.push({ t: i * 0.55, fn: () => { if (m.dead) return; tele({ tk: 'red', shape: 'circle', x: PS.x, y: PS.y, r: 1.6 * Sc, delay: 0.9, dmg: A * 1.5, onHit: (t) => { addFx({ k: 'bolt', x1: t.x - 2.5, y1: t.y - 2.5, x2: t.x, y2: t.y, max: 0.3 }); addPx('zap', t.x, t.y, { sc: 1.3 }); sfx('zap'); } }); } });
      hasFreeze(m, 0.9);
    } else if (p === 'thBelt') {   // 메깅요르드: 10초 강화 (범위 +30% · 경직 무시)
      m.asMeg = TH_MEG_T; addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#ffb02e', max: 0.7 }); addPx('buff', m.x, m.y, { sc: 1.5 }); sfx('roar'); hasFreeze(m, 0.8); S.belts = (S.belts || 0) + 1;
    } else if (p === 'thCart') {   // 염소 수레 돌진 — 2번 왕복
      const legs = 4, leg = 1.15;
      for (let i = 0; i < legs; i++) G.delayed.push({ t: i * leg, fn: () => {
        if (m.dead || m.stun > 0) return; const a = hasToP(m), len = 15; m.face = a;
        tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a, len, w: 2.2 * hasThorS(m), delay: 0.72, dmg: A * 1.9 });
        G.delayed.push({ t: 0.72, fn: () => { if (m.dead || m.stun > 0) return; sfx('boar_charge'); hasDash(m, a, len, 0.38); for (let k = 0; k < 4; k++) G.delayed.push({ t: k * 0.09, fn: () => { if (!m.dead) addPx('poof', m.x, m.y, { sc: 0.9 }); } }); } });
      } });
      hasFreeze(m, legs * leg + 0.2); sfx('boar_snort');
    } else return false;
    return true;
  },
  floor(m) {
    const S = hasS(), H = S.ham, C = S.cloud, pil = hasPillars();
    if (H && H.ph === 'warn') { const k = 1 - H.t / TH_HAM_WARN; ctx.save(); ctx.globalAlpha = 0.3 + 0.4 * k; ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 0.18; ctx.setLineDash([0.5, 0.3]); ctx.beginPath(); ctx.moveTo(H.x0, H.y0); ctx.lineTo(H.x0 + Math.cos(H.a) * TH_HAM_LEN, H.y0 + Math.sin(H.a) * TH_HAM_LEN); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
    if (C) for (const p of pil) if (p.off <= 0) { ctx.save(); ctx.globalAlpha = (C.ph === 'storm' ? 0.28 : 0.16) + 0.08 * Math.sin(G.time * 8); ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.arc(p.x, p.y, TH_PIL_R, 0, 7); ctx.fill(); ctx.restore(); }
    if (S.wheat) for (const w of S.wheat.p) { if (w.gone || !(w.step > 0)) continue; ctx.save(); ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = 0.12; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(w.x, w.y, TH_WHEAT_R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, w.step / TH_WHEAT_STEP)); ctx.stroke(); ctx.restore(); }
    if (m.asMeg > 0) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(G.time * 10); ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 0.16; ctx.beginPath(); ctx.arc(m.x, m.y, mobRadius(m) + 0.5, 0, 7); ctx.stroke(); ctx.restore(); }
    hasScr(() => {
      for (const p of pil) { const on = p.off <= 0, [sx, sy] = W2S(p.x, p.y);   // 기둥 그림은 맵 원화에 있음 — 켜짐 · 꺼짐만 덧그림
        if (!on) { ctx.save(); const g = ctx.createLinearGradient(0, sy, 0, sy - 240); g.addColorStop(0, 'rgba(10,10,16,.55)'); g.addColorStop(1, 'rgba(10,10,16,.15)'); ctx.fillStyle = g; ctx.fillRect(sx - 36, sy - 240, 72, 240); ctx.restore();
          if (Math.random() < 0.05) addPx('poof_dark', p.x, p.y, { h: 80, sc: 0.5 }); }
        if (p.flash > 0 || (on && C)) { ctx.save(); ctx.globalAlpha = p.flash > 0 ? 0.95 : 0.4 + 0.15 * Math.sin(G.time * 9 + p.x); const g = ctx.createRadialGradient(sx, sy - 120, 4, sx, sy - 120, 80); g.addColorStop(0, '#eef8ff'); g.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - 120, 80, 0, 7); ctx.fill(); ctx.restore(); }
      }
      if (S.wheat) for (const w of S.wheat.p) { if (w.gone) continue; const fade = Math.min(1, S.wheat.t / 1.5);
        hasImg('ag_wheat_patch', w.x, w.y, 76, ww => { ctx.fillStyle = '#e8c24a'; for (let i = 0; i < 9; i++) ctx.fillRect(-ww * 0.3 + i * ww * 0.07, -20 - (i % 3) * 5, 3, 20 + (i % 3) * 5); }, { a: fade, ay: 0.6 });
        const [sx, sy] = W2S(w.x, w.y); ctx.save(); ctx.globalAlpha = 0.5 * fade * (0.6 + 0.4 * Math.sin(G.time * 4 + w.x)); ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(sx, sy - 30 - ((G.time * 30 + w.y * 10) % 30), 3, 0, 7); ctx.fill(); ctx.restore(); }
      if (H && H.ph !== 'warn') { const [sx, sy] = W2S(H.x, H.y), im = asProp('ag_mjolnir'); ctx.save(); ctx.translate(sx, sy - 34); ctx.rotate(G.time * 16); if (im) ctx.drawImage(im, -26, -26, 52, 52); else { ctx.fillStyle = '#8a8a96'; ctx.fillRect(-14, -9, 28, 18); ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-3, 9, 6, 16); } ctx.restore(); }
    });
  },
  top(m) {
    const C = hasS().cloud; if (!C) return;
    const k = C.ph === 'warn' ? 1 - C.t / TH_CLOUD_WARN : 1; hasDim(0.32 * k);
    ctx.save(); ctx.globalAlpha = 0.55 * k; for (let i = 0; i < 7; i++) { const x = ((i * 211 + G.time * 18) % (CW + 300)) - 150; ctx.fillStyle = '#1a2030'; ctx.beginPath(); ctx.ellipse(x, 30 + (i % 3) * 22, 160, 46, 0, 0, 7); ctx.fill(); } ctx.restore();
    if (C.ph === 'storm' && Math.random() < 0.08) { ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#e8f6ff'; ctx.fillRect(0, 0, CW, CH); ctx.restore(); }
  },
  kill(m) { hbSay(m, '…아버지는 예언을 두려워했지. 나는 그 두려움을 몰랐다. 가라, 실 없는 자. 흘리드스캴프로.'); const S = hasS(); S.cloud = null; S.ham = null; S.wheat = null; },
};

// ======================================================================
// 정의 (Lv 300)
// ======================================================================
asDefine({
  sigrun: { name: '에인헤랴르의 수장, 시그룬', kind: 'named', hpX: 1.3, atkX: 1.15, spd: 2.7, size: 1.35, shape: 'human', color: '#e8e4d8', hair: '#f2d68a', cape: '#f4f4ff', weapon: 'sword', hatK: 'helm', glow: '#ffe27a', face: 'sigrun',
    ai: 'pattern', pats: ['sgDash', 'sgChoice', 'sgWall', 'sgFall', 'sgDash', 'sgChoice'], spPats: ['sgWall', 'sgChoice'], cd: [3.0, 4.0], enrageMsg: '시그룬: "어제의 나도 여기서 창을 고쳐 잡았다."', loot: [] },
  sigrun2: { name: '다시 일어난 시그룬', kind: 'named', hpX: 1.56, atkX: 1.25, spd: 2.8, size: 1.4, shape: 'human', color: '#f2ecd8', hair: '#f2d68a', cape: '#fff6d8', weapon: 'sword', hatK: 'helm', glow: '#ffd84d', face: 'sigrun',
    ai: 'pattern', pats: ['sgDash', 'sgWall', 'sgEcho', 'sgFall', 'sgChoice', 'sgEcho'], spPats: ['sgWall', 'sgChoice', 'sgEcho'], cd: [2.8, 3.8], enrageMsg: '시그룬: "어제의 나와 오늘의 나. 둘 다 너를 기억한다."', loot: [] },
  eagle: { name: '이름 없는 수리', kind: 'boss', hpX: 0.62, atkX: 1.15, spd: 2.6, size: 2.2, shape: 'bat', color: '#c9b48a', glow: '#e8f4ff',
    ai: 'pattern', pats: ['egGust', 'egFeathers', 'egDive', 'egTornado', 'egFeathers', 'egGust'], spPats: ['egGust', 'egTornado'], cd: [3.0, 4.0], enrageMsg: '🦅 이름 없는 수리의 울음이 세계수를 흔든다', loot: [] },
  heimdall: { name: '아스가르드의 파수꾼, 헤임달', kind: 'boss', hpX: 0.62, atkX: 1.15, spd: 2.5, size: 1.5, shape: 'human', color: '#f4f6ff', hair: '#e8d8a8', cape: '#bfe8ff', weapon: 'sword', hatK: 'helm', glow: '#ffffff', face: 'heimdall',
    ai: 'pattern', pats: ['hmSlash', 'hmEye', 'hmBeam', 'hmSlash', 'hmHorn'], spPats: ['hmHorn', 'hmBeam'], cd: [3.0, 4.0], enrageMsg: '헤임달: "실이 없는 발소리… 이제 똑똑히 들린다."', loot: [] },
  modi: { name: '용기의 신, 모디', kind: 'boss', hpX: 0.40, atkX: 1.1, spd: 3.0, size: 1.4, shape: 'human', color: '#c8503a', hair: '#c8402a', cape: '#7a2a1a', weapon: 'sword', glow: '#ffb08a', face: 'modi',
    ai: 'pattern', pats: ['mdDash', 'mdBash', 'mdCourage', 'mdDash', 'mdBash'], spPats: ['mdCourage'], cd: [2.8, 3.8], enrageMsg: '모디: "물러서지 않는다. 그게 내 이름이다."', loot: [] },
  magni: { name: '힘의 신, 마그니', kind: 'boss', hpX: 0.40, atkX: 1.1, spd: 2.2, size: 1.75, shape: 'human', color: '#a88a4a', hair: '#e8c24a', cape: '#5a4a2a', weapon: 'axe', glow: '#ffe27a', face: 'magni',
    ai: 'pattern', pats: ['mgSplit', 'mgRock', 'mgSpin', 'mgSplit', 'mgRock'], spPats: ['mgSpin'], cd: [3.2, 4.2], enrageMsg: '마그니: "하하하! 이제 좀 몸이 풀리는군!"', loot: [] },
  thor: { name: '천둥과 풍요의 신, 토르', kind: 'boss', hpX: 0.79, atkX: 1.2, spd: 2.5, size: 1.7, shape: 'human', color: '#b84a2a', hair: '#c8402a', cape: '#5a1a1a', weapon: 'axe', glow: '#9fd8ff', face: 'thor',
    ai: 'pattern', pats: ['thHammer', 'thStrike', 'thCart', 'thHammer', 'thBelt', 'thStrike'], spPats: ['thBelt', 'thCart'], cd: [3.0, 4.0], enrageMsg: '토르: "묠니르가 이렇게 무거웠던 적은 없었다."', loot: [] },
});

// v0.59 팀장: 시그룬2 · 오딘 소환 에인헤랴르는 같은 원화를 씀
if (MONSTERS.sigrun2 && !MONSTERS.sigrun2.art) MONSTERS.sigrun2.art = 'sigrun';
