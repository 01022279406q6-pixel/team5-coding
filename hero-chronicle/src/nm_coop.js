// ---------- v0.61 나이트메어 N-2: 「오딘의 실」 · 2인 협공 「이어진 실」 · 실 자국 퀘스트 ----------
// 기획: docs/나이트메어_보스기획안.md 1-1 · 1-2 · 2장. 나이트메어 이상 회차 · 스토리 맵에서만 (무한 · 아스가르드 제외).
// - 오딘의 실: 보스 · 네임드가 있는 보스방 가장자리에 실 매듭 3개. 묶인 만큼 보스가 받는 피해 −10%씩 · 패턴 간격 짧아짐.
//   셋 다 끊으면 보스 5초 기절 → 10초 받는 피해 +30%, 40초 뒤 다시 3개.
// - 협공: 막 보스방에 그 막의 네임드가 함께 (네임드는 자기 맵에 나오지 않음 — 그 자리는 「실 자국」 조사 퀘스트).
//   둘 다 「보스 하나 HP × 0.8」. HP 차이 20% 넘으면 3초 경고 → 뒤처진 쪽 최대 HP 10% 회복 (줄이면 취소). 15초에 한 번.
//   한쪽이 먼저 쓰러지면 남은 쪽은 바로 분노 + 공격력 +15%. 퀘스트는 둘 다 쓰러뜨려야.
const NM_KNOT_N = 3, NM_KNOT_HP = 0.015, NM_KNOT_CUT = 0.1, NM_KNOT_SPD = 0.1, NM_KNOT_BACK = 40, NM_KNOT_STUN = 5, NM_KNOT_VULN = 10, NM_KNOT_VULN_MUL = 1.3;
const NM_PAIR_HP = 0.8, NM_PAIR_GAP = 0.2, NM_PAIR_WARN = 3, NM_PAIR_HEAL = 0.1, NM_PAIR_CD = 15, NM_PAIR_ATK = 1.15;
// 막 보스방 → { 막 보스, 함께 나오는 네임드, 그 막의 메인 퀘스트 }
const NM_PAIRS = {
  arena:      { boss: 'grom',       named: 'kingSlime',   q: 'm5' },
  alfarena:   { boss: 'elfCaptain', named: 'mothQueen',   q: 'a4' },
  hoard:      { boss: 'fafnir',     named: 'brokk',       q: 'b5' },
  hrungnir:   { boss: 'hrungnir',   named: 'illusionist', q: 'c5' },
  valkyrie:   { boss: 'brynhild',   named: 'hildisvini',  q: 'd5' },
  surtthrone: { boss: 'laevateinn', named: 'skoll',       q: 'e5' },
};
// 네임드가 원래 있던 자리 → 「빈 자리의 실 자국 조사」 (퀘스트 ID 그대로, 목표만 바뀜)
const NM_TRACE = {
  m3: { map: 'cave',     type: 'kingSlime',   say: '도리',   line: '왕 말랑이가 있던 자리에 금빛 실 자국만 남아 있다. 실은 그롬의 진영 쪽으로 끌려갔다.' },
  a2: { map: 'alffield', type: 'mothQueen',   say: '엘라라', line: '날개 가루 위로 금빛 실이 끌려간 자국 — 빛의 전당 쪽이다.' },
  b4: { map: 'smithy',   type: 'brokk',       say: '에이트리', line: '식은 화로. 망치는 없고, 실 자국이 황금 둥지 쪽으로 길게 끌려가 있다.' },
  c4: { map: 'utgard',   type: 'illusionist', say: '스카디', line: '깨진 거울마다 금빛 실이 위로 감겨 올라갔다. 돌 심장 결투장 쪽이다.' },
  d3: { map: 'boarden',  type: 'hildisvini',  say: '프레이야', line: '발굽으로 버틴 자국이 실을 따라 길게… 구름 결투장 쪽으로 끌려갔다.' },
  e3: { map: 'skolden',  type: 'skoll',       say: '신마라', line: '바위에 물어뜯긴 실 조각만 남았다. 실은 수르트의 옥좌 쪽으로 이어진다.' },
};
for (const id in NM_TRACE) if (QUESTS[id]) QUESTS[id].nmTrace = NM_TRACE[id];
for (const k in NM_PAIRS) { const P2 = NM_PAIRS[k]; if (QUESTS[P2.q]) QUESTS[P2.q].nmPair = P2; }

Object.assign(MONSTERS, {
  hb_nmknot: { act: 0, id: 'hb_nmknot', name: '오딘의 실 매듭', lv: 1, hp: 100, atk: 0, def: 0, spd: 0, still: true, size: 0.9, shape: 'slime', color: '#ffd166', loot: [], xp: 0, noXp: true, noSpawn: true },
});

function nmStory() { return !!(P && isLoopAtLeast('nightmare') && G.map && !G.map.inf && !G.map.asgard && !G.map.showroom); }
function nmPairOn() { return nmStory() && !!NM_PAIRS[G.map.id]; }
// 맵을 불러올 때 그 유니크를 건너뛸지 (나이트메어: 협공 네임드는 자기 맵에 없음)
function nmNoUnique(m, u) {
  if (!P || !isLoopAtLeast('nightmare') || m.inf || m.asgard) return false;
  for (const id in NM_TRACE) { const T = NM_TRACE[id]; if (T.map === m.id && T.type === u.type) return true; }
  return false;
}
function nmBossy(o) { return o && !o.dead && (o.d.boss || o.d.named) && !o.d.clone && !o.d.mistclone && !o.d.still && !o.d.core && !o.d.noHit && !o.summoned && o.unique; }
function nmRoomCenter(m) { const a = m.art && m.art.pts; if (a && a.center) return a.center; const u = (m.uniques || [])[0]; return u ? [u.x, u.y] : [m.start.x, m.start.y]; }

// ---------- 보스방에 들어갈 때 (loadMap → nmMapEnter 맨 앞) ----------
function nmRoomSetup(m) {
  G.nmKnots = null; G.nmPair = null; G.nmTraceFx = null;
  if (!nmStory()) return;
  const pr = NM_PAIRS[m.id];
  if (pr) nmPairSetup(m, pr);
  if (m.bossRoom && G.mobs.some(nmBossy)) G.nmKnots = { list: nmKnotSpawn(m), back: 0, vuln: 0 };
}
function nmPairSetup(m, pr) {
  const a = G.mobs.find(o => o.type === pr.boss && o.unique && !o.dead); if (!a) return;
  const bd = loopMon(pr.boss), hp = Math.round(bd.hp * NM_PAIR_HP);
  const c = nmRoomCenter(m), st = [m.start.x, m.start.y];
  let tx = a.x + (st[0] - a.x) * 0.38, ty = a.y + (st[1] - a.y) * 0.38;
  if (Math.hypot(tx - a.x, ty - a.y) < 4) { tx = c[0] + (st[0] - c[0]) * 0.3; ty = c[1] + (st[1] - c[1]) * 0.3; }
  const [x, y] = randomFloor(m, tx, ty, 1.2);
  const b = spawnMob(pr.named, x, y, null, false); b.unique = true; b.nmPairMob = true; a.nmPairMob = true;
  a.maxHp = a.hp = hp; b.maxHp = b.hp = hp;
  if (pr.named === 'hildisvini' && m.id === 'valkyrie') nmValkPillars(m, c);
  G.nmPair = { a, b, pr, warn: 0, cd: 6, broke: null, saves: 0, heals: 0 };
}
// 구름 결투장에 힐디스빈 기둥 4개 (가운데를 둘러) — 힐디스빈 init 이 AP(pillar0~3) 로 읽음
function nmValkPillars(m, c) {
  const pts = m.art && m.art.pts; if (!pts) return;
  for (let i = 0; i < 4; i++) { const k = 'pillar' + i; if (!pts['nm_' + k]) pts['nm_' + k] = hbaSpot(c[0], c[1], Math.PI / 4 + i * Math.PI / 2, 6.5, 0.7); pts[k] = pts['nm_' + k]; }
}
function nmKnotSpawn(m) {
  const big = Math.max(...G.mobs.filter(nmBossy).map(o => o.maxHp)), c = nmRoomCenter(m), out = [];
  const a0 = Math.atan2(m.start.y - c[1], m.start.x - c[0]) + Math.PI / 3;   // 입구 쪽은 비워 둠
  for (let i = 0; i < NM_KNOT_N; i++) {
    const [x, y] = hbaSpot(c[0], c[1], a0 + i * Math.PI * 2 / 3, 10, 0.6);
    const k = hbaProp('hb_nmknot', x, y); k.maxHp = k.hp = Math.max(50, Math.round(big * NM_KNOT_HP)); k.nmKnot = true; out.push(k);
  }
  sfx('summon'); return out;
}
function nmKnotsAlive() { const K = G.nmKnots; return K ? K.list.filter(k => !k.dead).length : 0; }
HB.hb_nmknot = {
  draw(m) {
    const [sx, sy] = W2S(m.x, m.y), t = G.time * 2 + m.id, r = 15 + Math.sin(t) * 1.5;
    shadow(sx, sy, 16);
    const g = ctx.createRadialGradient(sx, sy - 26, 0, sx, sy - 26, 34); g.addColorStop(0, 'rgba(255,226,122,.85)'); g.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - 26, 34, 0, 7); ctx.fill();
    ctx.strokeStyle = m.flash > 0 ? '#fff' : '#ffd166'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(sx, sy - 26, r, r * 0.45, t * 0.6 + i * 1.05, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,226,122,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy - 40); ctx.lineTo(sx, sy - 220); ctx.stroke();   // 하늘에서 내려온 실
    m._sprH = 46; drawMobUI(m, sx, sy, 1); return true;
  },
  kill(m) {
    sfx('enh_ok'); addPx('slash_gold', m.x, m.y, { h: 26 }); addText(m.x, m.y - 1, '실이 끊어졌다', '#ffd166', true);
    const n = nmKnotsAlive(); if (n > 0) return;
    const K = G.nmKnots; if (!K) return; K.back = NM_KNOT_BACK; K.vuln = NM_KNOT_STUN + NM_KNOT_VULN; K.saves = (K.saves || 0) + 1;
    G.shake = Math.max(G.shake, 10); sfx('boom');
    for (const o of G.mobs) if (nmBossy(o)) { o.stun = Math.max(o.stun || 0, NM_KNOT_STUN); addFx({ k: 'ring', x: o.x, y: o.y, r: 2.6, col: '#ffd166', max: 0.7 }); }
    toast('🧵 오딘의 실이 모두 끊어졌다!', 'good', 2600);
  },
};

// ---------- 매 프레임 (update → hardTick 다음) ----------
function nmTick(dt) {
  if (!nmStory()) return;
  const K = G.nmKnots;
  if (K) {
    if (K.vuln > 0) K.vuln -= dt;
    if (K.back > 0) {
      K.back -= dt;
      if (K.back <= 2 && !K.warned) { K.warned = true; sfx('summon'); }
      if (K.back <= 0) { K.warned = false; if (G.mobs.some(nmBossy)) { K.list = nmKnotSpawn(G.map); toast('🧵 금빛 실이 다시 내려왔다', 'warn', 2200); } }
    }
    const n = nmKnotsAlive();
    if (n) for (const o of G.mobs) if (nmBossy(o) && o.patCd != null) o.patCd -= dt * NM_KNOT_SPD * n / NM_KNOT_N / (1 - NM_KNOT_SPD * n / NM_KNOT_N);
  }
  nmPairTick(dt);
  nmTraceTick();
}
function nmPairTick(dt) {
  const R = G.nmPair; if (!R || R.broke) return;
  const { a, b } = R;
  if (a.dead || b.dead || !G.mobs.includes(a) || !G.mobs.includes(b)) { nmPairBreak(a.dead || !G.mobs.includes(a) ? a : b); return; }
  if (!a.aggro && !b.aggro) return;
  const ra = a.hp / a.maxHp, rb = b.hp / b.maxHp, gap = Math.abs(ra - rb);
  if (R.cd > 0) R.cd -= dt;
  if (R.warn > 0) {
    R.warn -= dt;
    if (gap <= NM_PAIR_GAP) { R.warn = 0; R.cd = NM_PAIR_CD; R.saves++; addText((a.x + b.x) / 2, (a.y + b.y) / 2 - 1, '실이 느슨해졌다', '#ffe27a', true); sfx('enh_ok'); return; }
    if (R.warn <= 0) {
      const lo = ra < rb ? a : b; lo.hp = Math.min(lo.maxHp, lo.hp + Math.round(lo.maxHp * NM_PAIR_HEAL)); R.cd = NM_PAIR_CD; R.heals++;
      addPx('heal', lo.x, lo.y, { h: 30 }); addText(lo.x, lo.y - 1.2, '+' + Math.round(NM_PAIR_HEAL * 100) + '% (이어진 실)', '#7dff8a', true); sfx('heal');
    }
  } else if (R.cd <= 0 && gap > NM_PAIR_GAP) { R.warn = NM_PAIR_WARN; sfx('zap'); }
}
function nmPairBreak(dead) {
  const R = G.nmPair; if (!R || R.broke) return;
  R.broke = dead.type; R.warn = 0;
  const o = dead === R.a ? R.b : R.a; if (o.dead) return;
  o.enraged = true; o.atk = Math.round(o.atk * NM_PAIR_ATK);
  addFx({ k: 'ring', x: o.x, y: o.y, r: 3.2, col: '#ff4d4d', max: 0.8 }); sfx('boom'); G.shake = Math.max(G.shake, 8);
  toast(faceTag(o.d.face) + `⚠ 실이 끊어지며 ${o.d.name}이(가) 분노했다!`, 'boss', 3000);
}
// 협공 처치 → 퀘스트: 둘 다 쓰러졌을 때 막 보스 처치로 셈. true 면 killMob 이 questKill 을 하지 않음
function nmQuestKill(mob) {
  const R = G.nmPair; if (!R || !mob.nmPairMob || !nmPairOn()) return false;
  if (mob === R.a || mob === R.b) {
    if (!R.broke) nmPairBreak(mob);
    const o = mob === R.a ? R.b : R.a;
    if (o.dead) { questKill(R.pr.named); questKill(R.pr.boss); }
    return true;
  }
  return false;
}
// 쓰러진 쪽은 쓰러진 채로 (보스방 HP 기억)
function nmPairDeadKeep(keep) { const R = G.nmPair; if (!R) return; for (const o of [R.a, R.b]) if (o.dead && !(R.a.dead && R.b.dead)) keep[o.type] = 0; }
function nmPairRestoreDead(mob) {
  mob.dead = true; mob.hp = 0;
  const R = G.nmPair; if (R && (mob === R.a || mob === R.b)) { R.broke = mob.type; const o = mob === R.a ? R.b : R.a; o.enraged = true; o.atk = Math.round(o.atk * NM_PAIR_ATK); }
}
// 보스가 받는 피해: 묶인 매듭 −10%씩 · 셋 다 끊은 뒤 10초 +30%
function nmKnotMul(mob) {
  const K = G.nmKnots; if (!K || !nmBossy(mob)) return 1;
  const n = nmKnotsAlive(); if (n) return 1 - NM_KNOT_CUT * n;
  return K.vuln > 0 && K.vuln <= NM_KNOT_VULN ? NM_KNOT_VULN_MUL : 1;
}

// ---------- 실 자국 조사 ----------
function nmTraceOf(id) { return isNightmare() && QUESTS[id] && QUESTS[id].nmTrace; }
function nmTraceProg(id) { const T = nmTraceOf(id); return T ? (P.flags['nmtr_' + id] ? 1 : 0) : null; }
function nmTraceSpot(T) { const m = getMap(T.map), u = m.uniques.find(q => q.type === T.type); return u ? [u.x, u.y] : null; }
function nmTraceTick() {
  if (!isNightmare() || PS.dead) return;
  for (const id in NM_TRACE) {
    const T = NM_TRACE[id]; if (T.map !== G.map.id || !questActive(id) || P.flags['nmtr_' + id]) continue;
    const s = nmTraceSpot(T); if (!s || Math.hypot(PS.x - s[0], PS.y - s[1]) > 3) continue;
    P.flags['nmtr_' + id] = true; sfx('quest'); addPx('buff', s[0], s[1], { h: 20 });
    toast('🧵 ' + T.line, 'good', 4200); questCheck(); UI.questTracker(); saveGame();
  }
}
function nmGoalText(q) {
  if (!isNightmare()) return null;
  if (q.nmTrace) return '빈 자리의 실 자국 조사';
  if (q.nmPair) return `${MONSTERS[q.nmPair.boss].name} + ${MONSTERS[q.nmPair.named].name} 함께 처치`;
  return null;
}

// ---------- 그림 ----------
function nmCoopFloor() {
  if (!nmStory()) return;
  ctx.save(); screenTransform();
  const K = G.nmKnots, n = nmKnotsAlive();
  if (K && n) for (const k of K.list) {   // 매듭 → 보스 몸으로 금빛 실
    if (k.dead) continue; const [kx, ky] = W2S(k.x, k.y);
    for (const o of G.mobs) { if (!nmBossy(o) || o.hidden) continue; const [ox, oy] = W2S(o.x, o.y);
      ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(kx, ky - 26); ctx.quadraticCurveTo((kx + ox) / 2, Math.min(ky, oy) - 90, ox, oy - 30); ctx.stroke(); }
  }
  const R = G.nmPair;
  if (R && !R.broke && !R.a.dead && !R.b.dead && !R.a.hidden && !R.b.hidden) {   // 두 보스 사이 굵은 실 (경고 중이면 붉게 떨림)
    const [ax, ay] = W2S(R.a.x, R.a.y), [bx, by] = W2S(R.b.x, R.b.y), w = R.warn > 0;
    const jit = w ? Math.sin(G.time * 40) * 6 : 0;
    ctx.globalAlpha = w ? 0.95 : 0.7; ctx.strokeStyle = w ? '#ff6a4a' : '#ffe27a'; ctx.lineWidth = w ? 4.5 : 3.5;
    ctx.beginPath(); ctx.moveTo(ax, ay - 40); ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 80 + jit, bx, by - 40); ctx.stroke();
  }
  if (G.map.id === 'valkyrie' && G.hb && G.hb.boarPil && G.mobs.some(o => o.type === 'hildisvini' && !o.dead)) {   // 구름 결투장에 옮겨 둔 기둥
    ctx.globalAlpha = 1; for (const q of G.hb.boarPil.slice().sort((p, r) => p.x + p.y - r.x - r.y)) if (q.hp > 0) infDrawPost(q.x, q.y, 'wood');
  }
  if (isNightmare()) for (const id in NM_TRACE) {   // 실 자국: 그 자리에 끊긴 금빛 실 몇 가닥
    const T = NM_TRACE[id]; if (T.map !== G.map.id) continue; const s = nmTraceSpot(T); if (!s) continue;
    const [sx, sy] = W2S(s[0], s[1]), done = P.flags['nmtr_' + id];
    ctx.globalAlpha = done ? 0.35 : 0.6 + 0.3 * Math.sin(G.time * 3); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 8, sy + Math.sin(a) * 4); ctx.quadraticCurveTo(sx + Math.cos(a) * 30, sy + Math.sin(a) * 6 - 18, sx + Math.cos(a) * 52, sy + Math.sin(a) * 20); ctx.stroke(); }
    if (!done && questActive(id)) { ctx.globalAlpha = 1; ctx.font = '800 14px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('🧵 실 자국', sx, sy - 30, '#ffe27a', 3); }
  }
  ctx.restore(); screenTransform();
}
// 보스 체력 막대 아래 짝의 체력 (협공)
function nmPairHud(bt) {
  const el = document.getElementById('pairBar'); if (!el) return;
  const R = G.nmPair;
  if (!R || !bt || !nmPairOn() || (bt !== R.a && bt !== R.b)) { el.style.display = 'none'; return; }
  const o = bt === R.a ? R.b : R.a; el.style.display = 'block';
  const r = o.dead ? 0 : o.hp / o.maxHp;
  el.querySelector('span').textContent = `🧵 ${o.d.name}${o.dead ? ' (쓰러짐)' : o.enraged ? ' (분노)' : ''}  ${Math.ceil(r * 100)}%`;
  const f = el.querySelector('i'); f.style.width = (r * 100) + '%'; f.style.background = R.warn > 0 ? '#ff6a4a' : '#d9a43a';
}
