// 하드 보스 기믹 — 팀원 파일 (hard_boss.js 의 HB 에 등록)
// v0.54 하드: 팀원 B — 파프니르 · 베르그리시 · 환술사 · 흐룽니르 · 힐디스빈 · 쌍둥이 마녀 · 브륀힐드 · 스바르트오름 · 레바테인
// (boss.js 쪽 하드 분기: 흐룽니르 포효 24줄 · 브륀힐드 심판 경고 · 두 번째 심판 · 레바테인 불꽃 줄기 4개 · 역류)

// v0.54 하드: 소품형 몬스터 — 흐룽니르의 돌 심장 파편 (core: 경험치 · 전리품 없음, 레벨 비율로만 커짐 — 체력은 소환할 때 줄 수로 다시 정함)
Object.assign(MONSTERS, {
  hb_heartshard: { act: 3, id: 'hb_heartshard', name: '돌 심장 파편', lv: 55, hp: 5000, xp: 0, atk: 0, def: 40, spd: 0, still: true, core: true, noXp: true, size: 1.0, shape: 'golem', color: '#8fb6d8', glow: '#8fd0ff', loot: [] },
});

// ---------- 공용 도우미 ----------
function hbbImg(m, key, w, lift) {   // 소품 원화 한 장 (발밑 = 몬스터 자리)
  const im = artImg('media/props/' + key + '.webp'); if (!im.complete || !im.naturalWidth) return;
  const [sx, sy] = W2S(m.x, m.y); const s = (G.map.mobScale || 1); const W = w * s, H = W * im.naturalHeight / im.naturalWidth;
  ctx.drawImage(im, sx - W / 2, sy - H * (lift || 0.8), W, H);
}
function hbbBar(sx, sy, w, f, col) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(sx - w / 2 - 1, sy - 1, w + 2, 6); ctx.fillStyle = col; ctx.fillRect(sx - w / 2, sy, w * Math.max(0, f), 4); }
function hbbNear(x, y, r) { return !PS.dead && Math.hypot(PS.x - x, PS.y - y) < r; }
function hbbAlive(type) { return G.mobs.find(o => o.type === type && !o.dead); }
function hbbCone(c, x, y) { const rx = x - c.x, ry = y - c.y, d = Math.hypot(rx, ry); if (d > c.len) return false; if (d < 0.6) return true; let da = Math.atan2(ry, rx) - c.a; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) <= c.arc / 2; }
function hbbConePath(c, len) { ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.arc(c.x, c.y, len, c.a - c.arc / 2, c.a + c.arc / 2); ctx.closePath(); }
// 바깥에서 고른 자리들이 서로 sep 이상 떨어지게
function hbbSpots(cx, cy, r, n, sep) { const out = []; for (let i = 0; i < n; i++) { let q = null; for (let k = 0; k < 16; k++) { q = randomFloor(G.map, cx, cy, r); if (out.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) >= sep)) break; } out.push(q); } return out; }

// ======================================================================
// 3-3 파프니르 「황금 비」 — 노란 장판 4~6개 → 2초 뒤 굳어 금화 벽(20초, 지나갈 수 없음). 벽 뒤에 숨으면 독 브레스를 막음
//      강화: 「독 브레스」(부채꼴, 지나간 자리에 독 장판 8초) 2번 — 두 번째는 반대 방향
// ======================================================================
const FAF_RAIN_CD = 16, FAF_RAIN_WARN = 2, FAF_WALL_T = 20, FAF_WALL_HX = 0.45, FAF_WALL_HY = 1.25, FAF_POOL_T = 8;
const FAF_BR_WARN = 1.3, FAF_BR_GAP = 1.2, FAF_BR_LEN = 11, FAF_BR_ARC = 0.95, FAF_BR_DMG = 2.0, FAF_POOL_DMG = 0.025;
// 금화 벽: 화면에서 왼쪽 아래 → 오른쪽 위로 누운 그림 = 월드 y 방향으로 긴 직사각형
function fafInWall(w, x, y, pad) { return Math.abs(x - w.x) < FAF_WALL_HX + pad && Math.abs(y - w.y) < FAF_WALL_HY + pad; }
// 보스 → 플레이어 사이에 벽이 있으면 true (선분을 0.2칸씩 훑음)
function fafSheltered(x0, y0, x1, y1) {
  const W = G.hb.walls; if (!W || !W.length) return false;
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.ceil(d / 0.2));
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (const w of W) if (fafInWall(w, x, y, 0.05)) return true; }
  return false;
}
HB_BLOCK.push((x, y) => { const W = G.hb && G.hb.walls; if (!W || !W.length) return false; for (const w of W) if (fafInWall(w, x, y, 0.3)) return true; return false; });
function fafRain(m) {
  const n = 4 + Math.floor(Math.random() * 3), A = m.atk;
  const spots = hbbSpots(PS.x, PS.y, 6.5, n, 3.2);
  for (const [x, y] of spots) tele({ tk: 'yellow', shape: 'circle', x, y, r: 1.3, delay: FAF_RAIN_WARN, dmg: A * 1.2, onHit: (t) => {
    (G.hb.walls = G.hb.walls || []).push({ x: t.x, y: t.y, t: FAF_WALL_T });
    addFx({ k: 'ring', x: t.x, y: t.y, r: 1.6, col: '#ffd84d', max: 0.5 }); G.shake = Math.max(G.shake, 4); sfx('coin');
  } });
  toast(faceTag(m.d.face) + '💰 「황금 비」! 떨어진 금화가 굳어 벽이 된다 — 벽 뒤에 숨으면 독 브레스를 막을 수 있다', 'boss', 2600); sfx('coin');
}
function fafBreath(m, ang) {
  const x = m.x, y = m.y;
  (G.hb.breaths = G.hb.breaths || []).push({ x, y, a: ang, len: FAF_BR_LEN, arc: FAF_BR_ARC, t: FAF_BR_WARN, max: FAF_BR_WARN, atk: m.atk, lv: m.lv, n: 1 });
  G.hb.breaths.push({ x, y, a: ang + Math.PI, len: FAF_BR_LEN, arc: FAF_BR_ARC, t: FAF_BR_WARN + FAF_BR_GAP, max: FAF_BR_WARN + FAF_BR_GAP, atk: m.atk, lv: m.lv, n: 2 });
  m.wind = FAF_BR_WARN; m.onWind = () => {}; sfx('breath');
  toast(faceTag(m.d.face) + '⚠ 파프니르가 독 브레스를 두 번 토한다 — 앞, 그리고 뒤! (금화 벽 뒤로)', 'boss', 2000);
}
HB.fafnir = {
  init(m) { G.hb.walls = G.hb.walls || []; m.hbRain = 7; },
  kill() { G.hb.walls = []; G.hb.breaths = []; G.hb.pools = []; },
  tick(m, dt) {
    if (m.gim || !m.aggro) return false;
    m.hbRain -= dt; if (m.hbRain <= 0) { m.hbRain = FAF_RAIN_CD; fafRain(m); }
    return false;
  },
  pattern(m, p, ang) { if (p !== 'fan') return false; fafBreath(m, ang); return true; },   // 녹색 구슬 부채(fan) 자리에 독 브레스
};
HB_GLOBAL.tick.push(dt => {
  const H = G.hb;
  if (H.walls && H.walls.length) { for (const w of H.walls) w.t -= dt; H.walls = H.walls.filter(w => w.t > 0); }
  if (H.breaths && H.breaths.length) {
    for (const b of H.breaths) {
      b.t -= dt; if (b.t > 0 || b.done) continue; b.done = true;
      G.shake = Math.max(G.shake, 6); sfx('poison_wave'); addFx({ k: 'ring', x: b.x, y: b.y, r: 2, col: '#b8ff6a', max: 0.5 });
      (H.pools = H.pools || []).push({ x: b.x, y: b.y, a: b.a, len: b.len, arc: b.arc, t: FAF_POOL_T, max: FAF_POOL_T, tick: 0.5 });
      if (PS.dead || !hbbCone(b, PS.x, PS.y)) continue;
      if (fafSheltered(b.x, b.y, PS.x, PS.y)) { addText(PS.x, PS.y - 0.9, '금화 벽이 막았다!', '#ffe27a', true); continue; }
      hurtPlayer(b.atk * FAF_BR_DMG, true, b); if (!ccImmune('status')) PS.status = { k: 'poison', t: 4, max: 4, v: 0.02, name: '맹독' };
      addText(PS.x, PS.y - 0.9, '독 브레스!', '#8be04a', true);
    }
    H.breaths = H.breaths.filter(b => !b.done);
  }
  if (H.pools && H.pools.length) {
    for (const p of H.pools) {
      p.t -= dt; p.tick -= dt; if (p.tick > 0) continue; p.tick = 0.5;
      if (!PS.dead && PS.dashT <= 0 && hbbCone(p, PS.x, PS.y) && Math.hypot(PS.x - p.x, PS.y - p.y) > 1.2 && !fafSheltered(p.x, p.y, PS.x, PS.y)) { trueHurt(P.d.maxHp * FAF_POOL_DMG, '#8be04a'); addText(PS.x, PS.y - 0.9, '독 장판', '#8be04a'); }
    }
    H.pools = H.pools.filter(p => p.t > 0);
  }
});
HB_GLOBAL.floor.push(() => {
  const H = G.hb;
  if (H.pools) for (const p of H.pools) { ctx.globalAlpha = 0.28 * Math.min(1, p.t / 0.8) * (0.85 + 0.15 * Math.sin(G.time * 5)); ctx.fillStyle = '#5fbf1a'; hbbConePath(p, p.len); ctx.fill(); }
  if (H.breaths) for (const b of H.breaths) {
    const k = 1 - Math.max(0, b.t) / b.max; ctx.globalAlpha = 0.3; ctx.fillStyle = 'rgb(90,200,30)'; hbbConePath(b, b.len); ctx.fill();
    ctx.globalAlpha = 0.9; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 0.16; ctx.stroke(); ctx.strokeStyle = '#b8ff6a'; ctx.lineWidth = 0.08; ctx.stroke();
    ctx.globalAlpha = 0.55; ctx.fillStyle = 'rgb(140,240,60)'; hbbConePath(b, b.len * k); ctx.fill();
    // 벽 그림자(안전한 곳): 벽 뒤쪽으로 길게 어두운 띠
    if (H.walls) for (const w of H.walls) { if (!hbbCone(b, w.x, w.y)) continue; const a = Math.atan2(w.y - b.y, w.x - b.x), L = b.len - Math.hypot(w.x - b.x, w.y - b.y); if (L <= 0) continue;
      ctx.globalAlpha = 0.45; ctx.strokeStyle = '#2a2208'; ctx.lineWidth = FAF_WALL_HY * 1.6; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x + Math.cos(a) * L, w.y + Math.sin(a) * L); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  if (H.walls && H.walls.length) {   // 금화 벽 그림 (바닥 위에 낮게)
    screenTransform();
    for (const w of H.walls) {
      const im = artImg('media/props/hard_goldwall.webp'); const [sx, sy] = W2S(w.x, w.y); const W = 2 * FAF_WALL_HY * HW * 1.25 * Math.SQRT2;
      ctx.globalAlpha = Math.min(1, w.t / 1.2); if (im.complete && im.naturalWidth) ctx.drawImage(im, sx - W / 2, sy - W * 0.62, W, W);
      else { ctx.fillStyle = '#d9a83a'; ctx.fillRect(sx - 30, sy - 20, 60, 24); }
    }
    ctx.globalAlpha = 1; worldTransform();
  }
});

// ======================================================================
// 4-1 베르그리시 「바위 사태」 — 구르기(roll) 때 거인이 가운데 줄을 따라 굴러감.
//      벽에 부딪히면 천장에서 바위(그림자 원 3개), 얼음 바위 기둥에 부딪히면 4초 기절 · 바위 없음
// ======================================================================
const BERG_PIL = [[63.5, 44], [67.5, 49.6], [72.5, 40.6]], BERG_PIL_R = 0.75, BERG_STUN = 4, BERG_ROLL = 12;
HB_BLOCK.push((x, y) => { const Q = G.hb && G.hb.bpil; if (!Q) return false; for (const q of Q) if (Math.hypot(x - q[0], y - q[1]) < BERG_PIL_R + 0.3) return true; return false; });
function bergRockfall(m) {
  const A = m.atk, spots = [[PS.x, PS.y]].concat(hbbSpots(PS.x, PS.y, 3.5, 2, 2.4));
  for (const [x, y] of spots) tele({ tk: 'red', shape: 'circle', x, y, r: 1.8, delay: 1.4, dmg: A * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.4 }); G.shake = Math.max(G.shake, 8); sfx('boom'); } });
  G.shake = Math.max(G.shake, 10); sfx('boom'); addText(m.x, m.y - 1.6, '쿵!', '#ffd27a', true);
  toast('🪨 베르그리시가 벽에 부딪혔다! 천장에서 바위가 떨어진다 — 그림자를 피하라 (얼음 바위 기둥에 부딪히게 하면 기절)', 'warn', 2600);
}
HB.bergrisi = {
  init(m) {   // v0.55 무한: 섬에서는 이동량만큼 옮기고, 벽 속이면 가까운 빈 바닥으로
    const o = G.map.inf && infRoomIs('mtcave') ? G.inf.off : null;
    G.hb.bpil = o ? BERG_PIL.map(q => infFreePt(q[0] + o[0], q[1] + o[1])) : BERG_PIL.filter(q => !G.map.isBlocked(q[0], q[1]));
  },
  kill() { G.hb.bpil = null; },   // 쓰러지면 기둥도 사라짐 (그림 · 막힘)
  pattern(m, p, ang) {
    if (p !== 'roll') return false;
    const A = m.atk, len = BERG_ROLL, nx = -Math.sin(ang), ny = Math.cos(ang);
    for (const k of [-2.2, 0, 2.2]) tele({ tk: 'red', shape: 'line', x: m.x + nx * k, y: m.y + ny * k, a: ang, len, w: 1.5, delay: 1.1 + Math.abs(k) * 0.1, dmg: A * 1.9, onHit: (t) => { addPx('quake', t.x + Math.cos(t.a) * len * 0.5, t.y + Math.sin(t.a) * len * 0.5, { sc: 1.2 }); G.shake = 6; sfx('boom'); } });
    m.wind = 1.1; m.cStop = false;
    m.onWind = () => {   // 가운데 줄을 따라 굴러감 (0.5초)
      sfx('whoosh'); const N = 40;
      for (let i = 0; i < N; i++) G.delayed.push({ t: i * 0.012, fn: () => {
        if (m.cStop || m.dead) return;
        for (const q of G.hb.bpil || []) if (Math.hypot(q[0] - m.x, q[1] - m.y) < BERG_PIL_R + mobRadius(m) * 0.5 + 0.25) {
          m.cStop = true; m.stun = BERG_STUN; m.wind = 0; m.onWind = null; G.shake = Math.max(G.shake, 10); sfx('boar_stun');
          addPx('quake', (q[0] + m.x) / 2, (q[1] + m.y) / 2, { sc: 1.6 }); addText(m.x, m.y - 1.6, '기절!', '#ffe27a', true);
          toast(`💥 베르그리시가 얼음 바위 기둥에 머리를 박았다! (${BERG_STUN}초 기절 · 바위가 떨어지지 않는다)`, 'good', 2600); return;
        }
        const ox = m.x, oy = m.y; tryMove(m, Math.cos(ang) * len / N, Math.sin(ang) * len / N, mobRadius(m) * 0.6);
        if (Math.hypot(m.x - ox, m.y - oy) < len / N * 0.3) { m.cStop = true; bergRockfall(m); }   // 벽에 막힘
      } });
    };
    return true;
  },
};
HB_GLOBAL.floor.push(() => {   // 얼음 바위 기둥 (바닥 그림자 + 기둥 몸통은 화면 좌표로)
  const Q = G.hb.bpil; if (!Q || !hbbAlive('bergrisi')) return;
  for (const q of Q) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(q[0] + 0.15, q[1] + 0.15, BERG_PIL_R + 0.15, 0, 7); ctx.fill(); }
  screenTransform();
  for (const q of Q) {
    const [sx, sy] = W2S(q[0], q[1]), w = 30, h = 86;
    const g = ctx.createLinearGradient(sx - w, 0, sx + w, 0); g.addColorStop(0, '#5d6b78'); g.addColorStop(0.45, '#a9b8c6'); g.addColorStop(1, '#4a5662');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx - w, sy); ctx.lineTo(sx - w * 0.8, sy - h); ctx.lineTo(sx + w * 0.8, sy - h); ctx.lineTo(sx + w, sy); ctx.ellipse(sx, sy, w, w * 0.45, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#dff3ff'; ctx.beginPath(); ctx.ellipse(sx, sy - h, w * 0.8, w * 0.36, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(30,40,50,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx - 8, sy - 20); ctx.lineTo(sx - 2, sy - 44); ctx.lineTo(sx - 10, sy - 66); ctx.moveTo(sx + 10, sy - 12); ctx.lineTo(sx + 6, sy - 36); ctx.stroke();
    ctx.fillStyle = '#bfe8ff'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(sx + i * 9 - 4, sy - h + 4); ctx.lineTo(sx + i * 9 + 4, sy - h + 4); ctx.lineTo(sx + i * 9, sy - h + 16 + (i & 1) * 6); ctx.fill(); }
  }
  worldTransform();
});

// ======================================================================
// 4-2 환술사 「바뀌는 진짜」 — 분신이 있는 동안 4초마다 진짜가 분신 하나와 자리를 바꿈 (그 순간 금빛 실이 둘을 이음)
//      가짜를 때리면 1.5초 조작 반전 (움직인 만큼 반대로 밀어 되돌림)
// ======================================================================
const ILL_SWAP = 4, ILL_THREAD = 0.45, ILL_CONFUSE = 1.5;
HB.illusionist = {
  tick(m, dt) {
    const cl = G.mobs.filter(o => o.type === 'illusionClone' && !o.dead);
    if (m.hbThread) { m.hbThread.t -= dt; if (m.hbThread.t <= 0) m.hbThread = null; }
    if (!cl.length) { m.hbSwap = ILL_SWAP; return false; }
    m.hbSwap = (m.hbSwap == null ? ILL_SWAP : m.hbSwap) - dt;
    if (m.hbSwap <= 0 && !(m.wind > 0)) {
      m.hbSwap = ILL_SWAP; const c = cl[Math.floor(Math.random() * cl.length)];
      m.hbThread = { x1: m.x, y1: m.y, x2: c.x, y2: c.y, t: ILL_THREAD };
      const x = m.x, y = m.y; m.x = c.x; m.y = c.y; c.x = x; c.y = y; const f = m.face; m.face = c.face; c.face = f;
      sfx('mist_shift');
    }
    return false;
  },
  top(m) {
    const T = m.hbThread; if (!T) return;
    const [x1, y1] = W2S(T.x1, T.y1), [x2, y2] = W2S(T.x2, T.y2), k = T.t / ILL_THREAD, lift = 46 * (G.map.mobScale || 1);
    ctx.globalAlpha = k; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(120,80,0,.7)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x1, y1 - lift); ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - lift - 40, x2, y2 - lift); ctx.stroke();
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.globalAlpha = 1;
  },
};
HB.illusionClone = {
  hit() {   // 가짜를 때림 → 조작 반전
    if (ccImmune('status')) return;
    if (!(G.hb.confuse > 0)) { toast('🌀 가짜였다! 1.5초 동안 조작이 뒤집힌다', 'warn', 1500); addText(PS.x, PS.y - 1, '혼란!', '#d9a8ff', true); }
    G.hb.confuse = ILL_CONFUSE; G.hb.cpos = [PS.x, PS.y];
  },
};
HB_GLOBAL.tick.push(dt => {
  const H = G.hb; if (!(H.confuse > 0)) return;
  H.confuse -= dt;
  if (!PS.dead && H.cpos && PS.dashT <= 0) { const dx = PS.x - H.cpos[0], dy = PS.y - H.cpos[1]; if (Math.hypot(dx, dy) > 0.001 && Math.hypot(dx, dy) < 1) tryMove(PS, -2 * dx, -2 * dy, PLAYER_R, true); }
  H.cpos = [PS.x, PS.y];
});
HB_GLOBAL.top.push(() => { if (G.hb.confuse > 0 && !PS.dead) { const [sx, sy] = W2S(PS.x, PS.y); ctx.font = '800 15px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('🌀 조작 반전 ' + G.hb.confuse.toFixed(1), sx, sy - 96, '#d9a8ff', 3); } });

// ======================================================================
// 4-3 흐룽니르 「돌 심장 파편」 — 포효를 시작할 때 심장 파편 3개 소환. 파편이 살아 있으면 받는 피해 −60% (게이지도)
//      강화: 포효 게이지 18 → 24줄 (boss.js updateRoar) · 포효 중 얼음 장판(동상) 범위 +20%
// ======================================================================
const HR_SHARD_N = 3, HR_SHARD_LINES = 1.2, HR_SHARD_CUT = 0.4, HR_ICE_CD = 3, HR_ICE_R = 1.5 * 1.2;
function hrShards(m) { return (m.hbShards || []).filter(s => !s.dead); }
HB.hrungnir = {
  tick(m, dt) {
    if (m.roar && !m.hbShardOn) {   // 포효 시작 → 파편 3개
      m.hbShardOn = true; m.hbIce = 1.5; const L = bossLines(m); m.hbShards = [];
      for (let i = 0; i < HR_SHARD_N; i++) {
        const a = Math.PI * 2 * i / HR_SHARD_N + Math.random() * 0.5; let x = m.x + Math.cos(a) * 3.6, y = m.y + Math.sin(a) * 3.6;
        if (G.map.isBlocked(x, y)) [x, y] = randomFloor(G.map, m.x, m.y, 4);
        const s = spawnMob('hb_heartshard', x, y, null, false); s.summoned = true; s.maxHp = s.hp = Math.round(L.lineHp * HR_SHARD_LINES); m.hbShards.push(s); addPx('quake', x, y, { sc: 1.2 });
      }
      sfx('heart_shard'); toast(faceTag(m.d.face) + `💎 돌 심장 파편 ${HR_SHARD_N}개가 솟았다! 파편이 있는 동안 흐룽니르는 받는 피해 −60% — 파편부터 깨라`, 'boss', 3000);
    }
    if (m.roar && m.roar.ph === 'gauge') {   // 포효 중 얼음 장판
      m.hbIce -= dt;
      if (m.hbIce <= 0) { m.hbIce = HR_ICE_CD; const st = { k: 'slow', t: 2.5, v: 0.45, name: '동상' };
        for (const [x, y] of [[PS.x, PS.y]].concat(hbbSpots(PS.x, PS.y, 4.5, 3, 2.2))) tele({ tk: 'blue', status: st, shape: 'circle', x, y, r: HR_ICE_R, delay: 1.3, dmg: m.atk * 1.3, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1 }); sfx('ice_shatter'); } }); }
    }
    if (!m.roar && m.hbShards && m.hbShards.length) {   // 포효가 끝나면 남은 파편은 부서짐
      for (const s of hrShards(m)) { s.dead = true; addPx('poof', s.x, s.y, { sc: 1.3 }); }
      m.hbShards = [];
    }
    return false;
  },
  dmgIn(m, dmg) { return hrShards(m).length ? dmg * HR_SHARD_CUT : dmg; },
  floor(m) {   // 파편 → 흐룽니르로 잇는 푸른 줄
    const S = hrShards(m); if (!S.length) return;
    ctx.globalAlpha = 0.6 + 0.25 * Math.sin(G.time * 8); ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 0.12; ctx.setLineDash([0.4, 0.25]);
    for (const s of S) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(m.x, m.y); ctx.stroke(); }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  },
  top(m) { const n = hrShards(m).length; if (n) hbBanner(`💎 돌 심장 파편 ${n}개 — 흐룽니르가 받는 피해 −60%`, '#8fd0ff', 150); },
};
HB.hb_heartshard = {
  draw(m) {
    const [sx, sy] = W2S(m.x, m.y); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sx, sy, 26, 10, 0, 0, 7); ctx.fill();
    if (m.flash > 0) { ctx.save(); ctx.filter = 'brightness(1.8)'; hbbImg(m, 'hard_heartshard', 78, 0.85); ctx.restore(); } else hbbImg(m, 'hard_heartshard', 78, 0.85);
    hbbBar(sx, sy - 80, 40, m.hp / m.maxHp, '#8fd0ff');
    return true;
  },
};

// ======================================================================
// 5-1 힐디스빈 「금빛 갈기」 — 기둥에 부딪혀 기절할 때마다 갈기 하나가 금빛. 3번이면 10초 동안 받는 피해 +50%
//      대신 기둥은 두 번 부딪히면 무너짐 (4개 × 2번)
// ======================================================================
const BOAR_PIL_HP = 2, MANE_N = 3, MANE_T = 10, MANE_MUL = 1.5;
HB.hildisvini = {
  init(m) { G.hb.boarPil = [0, 1, 2, 3].map(i => AP(G.map.id, 'pillar' + i)).filter(Boolean).map(q => ({ x: q[0], y: q[1], hp: BOAR_PIL_HP })); m.hbMane = 0; m.hbManeT = 0; },
  tick(m, dt) { if (m.hbManeT > 0) { m.hbManeT -= dt; if (m.hbManeT <= 0) toast('힐디스빈의 갈기가 다시 빛을 잃었다', 'boss', 1600); } return false; },
  pattern(m, p, ang) {
    if (p !== 'boarcharge') return false;
    const len = 13; tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a: ang, len, w: 1.8, delay: 1.1, dmg: m.atk * 2.0 });
    sfx('boar_snort'); m.cStop = false;
    m.wind = 1.1; m.onWind = () => {
      sfx('boar_charge'); const pil = (G.hb.boarPil || []).filter(q => q.hp > 0);
      for (let i = 0; i < 50; i++) G.delayed.push({ t: i * 0.01, fn: () => {
        if (m.cStop || m.dead) return; tryMove(m, Math.cos(ang) * len / 50, Math.sin(ang) * len / 50, mobRadius(m) * 0.6);
        for (const q of pil) if (q.hp > 0 && Math.hypot(q.x - m.x, q.y - m.y) < BOAR_HIT + mobRadius(m) * 0.5) { boarStun(m, [q.x, q.y]); boarPilHit(m, q); return; }
      } });
    };
    return true;
  },
  dmgIn(m, dmg) { return m.hbManeT > 0 ? dmg * MANE_MUL : dmg; },
  floor(m) { if (m.hbManeT > 0) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(G.time * 10); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 0.16; ctx.beginPath(); ctx.arc(m.x, m.y, mobRadius(m) + 0.8, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; } },
  top(m) {
    const [sx, sy] = W2S(m.x, m.y); ctx.font = '800 15px Pretendard, sans-serif'; ctx.textAlign = 'center';
    if (m.hbManeT > 0) strokeText(`✨ 금빛 갈기! 받는 피해 +50% ${m.hbManeT.toFixed(1)}초`, sx, sy - 130, '#ffe27a', 3);
    else strokeText('금빛 갈기 ' + '●'.repeat(m.hbMane) + '○'.repeat(MANE_N - m.hbMane), sx, sy - 130, '#ffd27a', 3);
  },
};
function boarPilHit(m, q) {
  q.hp--;
  if (q.hp <= 0) { addPx('quake', q.x, q.y, { sc: 2 }); sfx('boom'); G.shake = Math.max(G.shake, 12); const left = G.hb.boarPil.filter(o => o.hp > 0).length; toast(`🪵 기둥이 무너졌다! (남은 기둥 ${left}개)`, 'warn', 2400); }
  m.hbMane = (m.hbMane || 0) + 1;
  if (m.hbMane >= MANE_N) { m.hbMane = 0; m.hbManeT = MANE_T; sfx('crit'); addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#ffe27a', max: 0.8 }); toast(`✨ 갈기가 모두 금빛으로 물들었다! 힐디스빈이 크게 약해진다 (${MANE_T}초 · 받는 피해 +50%)`, 'good', 3200); }
}
HB_GLOBAL.floor.push(() => {
  const Q = G.hb.boarPil; if (!Q || !hbbAlive('hildisvini')) return;
  for (const q of Q) {
    if (q.hp <= 0) { ctx.globalAlpha = 0.7; ctx.fillStyle = '#2a1e12'; ctx.beginPath(); ctx.arc(q.x, q.y, 1.3, 0, 7); ctx.fill(); ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 0.12; ctx.beginPath(); ctx.moveTo(q.x - 0.8, q.y - 0.8); ctx.lineTo(q.x + 0.8, q.y + 0.8); ctx.moveTo(q.x + 0.8, q.y - 0.8); ctx.lineTo(q.x - 0.8, q.y + 0.8); ctx.stroke(); ctx.globalAlpha = 1; continue; }
    ctx.globalAlpha = 0.6; ctx.strokeStyle = q.hp === 1 ? '#ff9a3c' : '#ffe27a'; ctx.lineWidth = 0.12; ctx.setLineDash(q.hp === 1 ? [0.3, 0.25] : []); ctx.beginPath(); ctx.arc(q.x, q.y, 1.5, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
});
HB_GLOBAL.top.push(() => {
  const Q = G.hb.boarPil; if (!Q || !hbbAlive('hildisvini')) return;
  ctx.font = '800 14px Pretendard, sans-serif'; ctx.textAlign = 'center';
  for (const q of Q) { const [sx, sy] = W2S(q.x, q.y); strokeText(q.hp <= 0 ? '무너짐' : '🪵' + '■'.repeat(q.hp) + '□'.repeat(BOAR_PIL_HP - q.hp), sx, sy - 70, q.hp <= 0 ? '#aa8866' : q.hp === 1 ? '#ff9a3c' : '#ffe27a', 3); }
});

// ======================================================================
// 5-2 쌍둥이 마녀 「속성 교대」 — 20초마다 둘이 속성을 맞바꿈. 지금 불 마녀는 불 공격에, 서리 마녀는 서리 공격에 약점(+50%)
//      번개 · 무속성은 둘 다 보통 피해. HP 차이가 30% 넘으면 약한 쪽이 강한 쪽에게서 HP를 나눠 받음(둘이 같아짐)
// 속성: opts.burn → 불, opts.zap → 번개, 아니면 방금 쓴 스킬(재사용 대기가 새로 걸린 스킬)의 속성 — 그 스킬이 끝날 때까지
// ======================================================================
const TWIN_SWAP = 20, TWIN_GAP = 0.3, TWIN_WEAK = 1.5;
const HB_ELEM = {};
function hbSkillElem(id) {
  if (HB_ELEM[id] !== undefined) return HB_ELEM[id]; const s = SKILLS[id]; let e = null;
  if (s) { if (s.fire || s.burn || s.fall === 'fire' || id === 'm_fire' || id === 'el_meteor') e = 'fire'; else if (s.ice || s.fall === 'ice') e = 'frost'; else if (s.bolt || s.kind === 'chain') e = 'bolt'; }
  return HB_ELEM[id] = e;
}
function hbHitElem(opts) {
  if (opts.burn) return 'fire'; if (opts.zap) return 'bolt'; if (opts.dot || opts.ally) return null;
  const c = G.hb.cast; return c && G.time <= c.until ? c.el : null;
}
function witchEl(m) { return (m.type === 'witchfire') !== !!G.hb.twinFlip ? 'fire' : 'frost'; }
const WITCH = {
  dmgIn(m, dmg, opts) {
    const el = hbHitElem(opts); if (!el || el !== witchEl(m)) return dmg;
    if (!(m.hbWeakT > G.time)) { m.hbWeakT = G.time + 0.6; addText(m.x, m.y - 1.4, '약점!', el === 'fire' ? '#ff9a3c' : '#9fe3ff', true); }
    return dmg * TWIN_WEAK;
  },
  floor(m) {
    const fire = witchEl(m) === 'fire', fl = G.hb.twinFlash > 0 ? 1 : 0;
    const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 2); g.addColorStop(0, fire ? 'rgba(255,120,40,.55)' : 'rgba(110,200,255,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, 2, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.8; ctx.strokeStyle = fl ? '#ffffff' : fire ? '#ff7a2a' : '#9fe3ff'; ctx.lineWidth = fl ? 0.2 : 0.1; ctx.beginPath(); ctx.arc(m.x, m.y, 1.6 + 0.1 * Math.sin(G.time * 6), 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  },
  top(m) { const [sx, sy] = W2S(m.x, m.y); const fire = witchEl(m) === 'fire'; ctx.font = '800 15px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(fire ? '🔥 약점: 불' : '❄️ 약점: 서리', sx, sy - 112, fire ? '#ff9a3c' : '#9fe3ff', 3); },
};
HB.witchfire = WITCH; HB.witchfrost = WITCH;
HB_GLOBAL.tick.push(dt => {
  const H = G.hb, a = hbbAlive('witchfire'), b = hbbAlive('witchfrost'); if (!a && !b) return;
  // 방금 쓴 스킬의 속성 (재사용 대기가 새로 걸리면 시전으로 봄)
  const pv0 = H.cdPrev || (H.cdPrev = {});
  for (const id in PS.cds) { const v = PS.cds[id] || 0; if (v > (pv0[id] || 0) + 0.05) { const el = hbSkillElem(id); const s = SKILLS[id]; if (s) H.cast = el ? { el, until: G.time + (s.hits || s.ticks || 1) * (s.gap || 0.3) + 1.2 } : null; } pv0[id] = v; }
  if (H.twinFlash > 0) H.twinFlash -= dt;
  if (!(a && a.aggro) && !(b && b.aggro)) return;
  H.twinSwap = (H.twinSwap == null ? TWIN_SWAP : H.twinSwap) - dt;
  if (H.twinSwap <= 0) {
    H.twinSwap = TWIN_SWAP; H.twinFlip = !H.twinFlip; H.twinFlash = 0.6; sfx('witch_laugh'); sfx('magic');
    for (const m of [a, b]) if (m) { addFx({ k: 'ring', x: m.x, y: m.y, r: 2.5, col: witchEl(m) === 'fire' ? '#ff7a2a' : '#9fe3ff', max: 0.7 }); addPx('poof', m.x, m.y, { sc: 1.3 }); }
    const nm = el => { const w = [a, b].find(o => o && witchEl(o) === el); return w ? w.d.name.split(' ').pop() : '-'; };
    toast(`🔄 두 마녀가 속성을 맞바꿨다! 🔥 불 약점: ${nm('fire')} · ❄️ 서리 약점: ${nm('frost')}`, 'boss', 2600);
  }
  H.shareCd = (H.shareCd || 0) - dt;
  if (a && b && H.shareCd <= 0) {
    const fa = a.hp / a.maxHp, fb = b.hp / b.maxHp;
    if (Math.abs(fa - fb) > TWIN_GAP) {
      H.shareCd = 1; const f = (fa + fb) / 2, weak = fa < fb ? a : b, strong = weak === a ? b : a;
      a.hp = Math.max(1, Math.round(a.maxHp * f)); b.hp = Math.max(1, Math.round(b.maxHp * f));
      addFx({ k: 'trail', x1: strong.x, y1: strong.y, x2: weak.x, y2: weak.y, col: '#8bff9a', max: 0.6 }); addText(weak.x, weak.y - 1.4, 'HP 나눔!', '#8bff9a', true); sfx('heal');
      toast(`⚠ ${weak.d.name}이(가) ${strong.d.name}에게서 HP를 나눠 받았다! 둘을 고르게 깎아라`, 'warn', 2200);
    }
  }
});
HB_GLOBAL.top.push(() => { const H = G.hb; if (H.twinSwap == null || (!hbbAlive('witchfire') && !hbbAlive('witchfrost'))) return; if (H.twinSwap < 3) hbBanner(`🔄 속성 교대까지 ${Math.max(0, H.twinSwap).toFixed(1)}초`, '#ffe27a', 150); });

// ======================================================================
// 5-3 브륀힐드 — 「두 번째 심판」(boss.js updateJudg) · 강화: HP 30%에서 하늘로 → 깃털 비 (무작위 장판 12개, 6초)
// ======================================================================
const FEATHER_AT = 0.3, FEATHER_T = 6, FEATHER_N = 12;
HB.brynhild = {
  tick(m, dt) {
    if (!m.hbFeatherDone && !m.judg && m.hp / m.maxHp < FEATHER_AT) {
      m.hbFeatherDone = true; m.hbFeather = { t: FEATHER_T, n: 0, next: 0.3 }; m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 0;
      addPx('poof', m.x, m.y, { sc: 2 }); m.hidden = true; G.bossTarget = m; sfx('wings');
      toast(faceTag(m.d.face) + '⚠ 브륀힐드가 날개를 펴고 공중으로! 「깃털 비」 — 떨어지는 깃털 장판을 피하라', 'boss', 2600);
    }
    const F = m.hbFeather; if (!F) return false;
    F.t -= dt; F.next -= dt;
    if (F.next <= 0 && F.n < FEATHER_N) {
      F.next = FEATHER_T / FEATHER_N; const q = F.n % 3 === 0 ? [PS.x, PS.y] : randomFloor(G.map, PS.x, PS.y, 5.5); F.n++;
      tele({ tk: 'red', shape: 'circle', x: q[0], y: q[1], r: 1.7, delay: 1.0, dmg: m.atk * 1.6, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1 }); sfx('spear_fall'); G.shake = Math.max(G.shake, 4); } });
    }
    if (F.t <= 0) { m.hbFeather = null; m.hidden = false; m.patCd = 2; addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#ffe9a8', max: 0.6 }); addPx('quake', m.x, m.y, { sc: 1.6 }); G.shake = Math.max(G.shake, 6); }
    return true;
  },
  top(m) { if (m.hbFeather) hbBanner(`🪶 깃털 비 ${Math.max(0, m.hbFeather.t).toFixed(1)}초`, '#ffe9a8', 150); else if (m.judg && m.judg.second) hbBanner('⚠ 두 번째 심판 — 첫 번째의 반대쪽이 안전!', '#ffe27a', 150); },
};

// ======================================================================
// 6-2 스바르트오름 「굴 막기」 — 잠수하면 다음에 나올 굴이 보라색으로 표시됨. 그 굴 위에 서 있으면 뱀은 용암 장판이 가장 적은 굴로.
//      나온 굴에는 용암 장판(12초)이 남음 · 강화: 나올 때 용암 고리 2겹
// ======================================================================
const SV_MARK = 1.1, SV_WARN = 1.2, SV_BLOCK_R = 1.8, SV_POOL_T = 12, SV_POOL_R = 2.1, SV_POOL_DMG = 0.04;
const SV_RINGS = [[3.0, 4.2, 0.55], [5.0, 6.2, 1.05]];   // [안 반지름, 바깥 반지름, 나온 뒤 터지는 시각]
function svPoolsAt(h) { return (G.hb.svPools || []).filter(p => Math.hypot(p.x - h[0], p.y - h[1]) < 2.5).length; }
HB.svartormr = {
  pattern(m, p) {
    if (p !== 'dive') return false;
    const holes = [0, 1, 2, 3, 4].map(i => AP(G.map.id, 'hole' + i)).filter(Boolean); if (!holes.length) return false;
    holes.sort((a, b) => Math.hypot(a[0] - PS.x, a[1] - PS.y) - Math.hypot(b[0] - PS.x, b[1] - PS.y));
    const h = Math.random() < 0.7 ? holes[0] : holes[1 + Math.floor(Math.random() * (holes.length - 1))] || holes[0];
    addPx('poof', m.x, m.y, { sc: 1.8 }); sfx('lava_burst'); m.hidden = true; m.wind = SV_MARK + SV_WARN + 0.1; m.onWind = () => {};
    G.hb.svDive = { m, h, holes, t: SV_MARK };
    G.delayed.push({ t: SV_MARK + SV_WARN + 0.5, fn: () => { if (m.hidden && !m.dead) { m.hidden = false; const d = G.hb.svDive; if (d && d.m === m) { m.x = d.h[0]; m.y = d.h[1]; } } } });   // 반드시 다시 나타남
    if (!G.hb.svTip) { G.hb.svTip = true; toast('🐍 스바르트오름이 굴로 숨었다! <b>보라색 굴</b> 위에 서 있으면 그 굴을 막아 다른 굴로 나오게 할 수 있다', 'boss', 3200); }
    else toast('🐍 스바르트오름이 용암 속으로… 보라색 굴을 막아라!', 'warn', 1500);
    return true;
  },
};
HB_GLOBAL.tick.push(dt => {
  const H = G.hb, D = H.svDive;
  if (D && D.t > 0) {
    D.t -= dt;
    if (D.t <= 0) {
      let h = D.h;
      if (hbbNear(h[0], h[1], SV_BLOCK_R)) {   // 굴을 막음 → 용암 장판이 가장 적은 굴 (같으면 플레이어에게서 먼 굴)
        const c = D.holes.filter(q => q !== h).sort((a, b) => svPoolsAt(a) - svPoolsAt(b) || Math.hypot(b[0] - PS.x, b[1] - PS.y) - Math.hypot(a[0] - PS.x, a[1] - PS.y));
        if (c.length) { h = c[0]; addText(PS.x, PS.y - 1, '굴을 막았다!', '#d9a8ff', true); sfx('obsidian'); }
      }
      D.h = h; const m = D.m, A = m.atk;
      tele({ tk: 'red', shape: 'circle', x: h[0], y: h[1], r: 2.6, delay: SV_WARN, dmg: A * 2.1, onHit: (q) => {
        m.hidden = false; m.x = q.x; m.y = q.y; addPx('quake', q.x, q.y, { sc: 1.8 }); G.shake = Math.max(G.shake, 9); sfx('lava_burst'); sfx('boom');
        (H.svPools = H.svPools || []).push({ x: q.x, y: q.y, t: SV_POOL_T, max: SV_POOL_T, tick: 0.5 });
        for (const [r0, r1, t] of SV_RINGS) (H.svRings = H.svRings || []).push({ x: q.x, y: q.y, r0, r1, t, max: t + SV_WARN, atk: A, lv: m.lv });
      } });
      for (const [r0, r1, t] of SV_RINGS) (H.svRingWarn = H.svRingWarn || []).push({ x: h[0], y: h[1], r0, r1, t: SV_WARN + t, max: SV_WARN + t });
    }
  }
  if (H.svRingWarn) { for (const w of H.svRingWarn) w.t -= dt; H.svRingWarn = H.svRingWarn.filter(w => w.t > 0); }
  if (H.svRings && H.svRings.length) {
    for (const R of H.svRings) {
      R.t -= dt; if (R.t > 0 || R.done) continue; R.done = true; sfx('eruption'); addFx({ k: 'ring', x: R.x, y: R.y, r: (R.r0 + R.r1) / 2, col: '#ff6a2a', max: 0.45 });
      const d = Math.hypot(PS.x - R.x, PS.y - R.y); if (!PS.dead && d > R.r0 - 0.2 && d < R.r1 + 0.2) { hurtPlayer(R.atk * 1.6, false, R); burnPlayer(0.04); addText(PS.x, PS.y - 0.9, '용암 고리!', '#ff6a2a', true); }
    }
    H.svRings = H.svRings.filter(R => !R.done);
  }
  if (H.svPools && H.svPools.length) {
    for (const p of H.svPools) { p.t -= dt; p.tick -= dt; if (p.tick > 0) continue; p.tick = 0.5; if (!PS.dead && PS.dashT <= 0 && hbbNear(p.x, p.y, SV_POOL_R)) { trueHurt(P.d.maxHp * SV_POOL_DMG, '#ff6a2a'); burnPlayer(0.03); addText(PS.x, PS.y - 0.9, '용암 장판', '#ff8a3c'); } }
    H.svPools = H.svPools.filter(p => p.t > 0);
  }
  if (D && D.t <= 0 && !D.m.hidden) H.svDive = null;
});
HB_GLOBAL.floor.push(() => {
  const H = G.hb, D = H.svDive;
  if (H.svPools) for (const p of H.svPools) { const a = Math.min(1, p.t / 1.5); const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, SV_POOL_R); g.addColorStop(0, `rgba(255,170,60,${0.7 * a})`); g.addColorStop(0.7, `rgba(230,70,10,${0.55 * a})`); g.addColorStop(1, 'rgba(150,20,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, SV_POOL_R, 0, 7); ctx.fill(); }
  if (D && D.t > 0) {   // 다음에 나올 굴 (보라) — 위에 서면 막힘
    const on = hbbNear(D.h[0], D.h[1], SV_BLOCK_R); ctx.globalAlpha = 0.45 + 0.25 * Math.sin(G.time * 14); ctx.fillStyle = on ? 'rgb(200,120,255)' : 'rgb(150,40,235)'; ctx.beginPath(); ctx.arc(D.h[0], D.h[1], SV_BLOCK_R, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 0.16; ctx.stroke(); ctx.strokeStyle = '#e0b8ff'; ctx.lineWidth = 0.08; ctx.stroke();
  }
  if (H.svRingWarn) for (const w of H.svRingWarn) {   // 용암 고리 경고 (빨강 고리)
    const k = 1 - w.t / w.max; ctx.fillStyle = 'rgba(235,30,30,.3)'; ctx.beginPath(); ctx.arc(w.x, w.y, w.r1, 0, 7); ctx.arc(w.x, w.y, w.r0, 0, 7, true); ctx.fill('evenodd');
    ctx.strokeStyle = 'rgba(235,30,30,.9)'; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.arc(w.x, w.y, w.r1, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(w.x, w.y, w.r0, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(235,30,30,.45)'; ctx.beginPath(); ctx.arc(w.x, w.y, w.r0 + (w.r1 - w.r0) * k, 0, 7); ctx.arc(w.x, w.y, w.r0, 0, 7, true); ctx.fill('evenodd');
  }
});
HB_GLOBAL.top.push(() => { const D = G.hb.svDive; if (D && D.t > 0) hbBanner(hbbNear(D.h[0], D.h[1], SV_BLOCK_R) ? '🟣 굴을 막고 있다! 그대로 서 있어라' : '🟣 보라색 굴 위에 서면 뱀이 그 굴로 나오지 못한다', '#e0b8ff', 150); });

// ======================================================================
// 6-3 레바테인 「역류」 — 회전하는 불꽃 줄기가 한 번 방향을 바꿈 (1초 전 검이 하얗게 번쩍) · 강화: 줄기 3 → 4개
// 판정 · 회전은 boss.js msTick (G.flameLines.hb). 그리기만 여기서 — render.js 의 3줄 그림은 F.a 가 없어 그려지지 않음
// ======================================================================
HB_GLOBAL.floor.push(() => {
  const F = G.flameLines; if (!F || !F.hb) return;
  const warn = F.warn > 0, flash = F.revIn != null && F.revIn <= 1 && !warn;
  ctx.lineCap = 'round';
  for (const a of flameAngs(F)) {
    const x2 = F.cx + Math.cos(a) * FLAME_LEN, y2 = F.cy + Math.sin(a) * FLAME_LEN;
    if (warn) { ctx.globalAlpha = 0.6 + 0.25 * Math.sin(G.time * 18); ctx.strokeStyle = '#8a1ee0'; ctx.lineWidth = FLAME_W; ctx.setLineDash([0.5, 0.35]); ctx.beginPath(); ctx.moveTo(F.cx, F.cy); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); }
    else { const w = flash && Math.sin(G.time * 30) > 0; ctx.globalAlpha = 0.85; ctx.strokeStyle = w ? '#ffffff' : '#ff7a1a'; ctx.lineWidth = FLAME_W; ctx.beginPath(); ctx.moveTo(F.cx, F.cy); ctx.lineTo(x2, y2); ctx.stroke(); ctx.globalAlpha = 0.9; ctx.strokeStyle = w ? '#fff6d0' : '#ffe08a'; ctx.lineWidth = FLAME_W * 0.4; ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
});
HB.laevateinn = {
  top(m) {
    const F = G.flameLines; if (!F || !F.hb) return;
    const flash = F.revIn != null && F.revIn <= 1 && F.warn <= 0;
    if (flash && !m.hidden) {   // 검이 하얗게 번쩍
      const [sx, sy] = W2S(m.x, m.y), h = 90 * (G.map.mobScale || 1); const k = 0.55 + 0.45 * Math.sin(G.time * 30);
      const g = ctx.createRadialGradient(sx, sy - h * 0.6, 0, sx, sy - h * 0.6, h * 0.9); g.addColorStop(0, `rgba(255,255,255,${0.9 * k})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - h * 0.6, h * 0.9, 0, 7); ctx.fill();
      hbBanner('⚠ 검이 하얗게 번쩍인다 — 불꽃 줄기가 거꾸로 돈다!', '#ffffff', 150);
    } else if (F.warn <= 0 && F.revIn == null && F.revDone > 0) hbBanner('🔁 역류! 불꽃 줄기가 반대로 돈다', '#ffb15a', 150);
  },
};
