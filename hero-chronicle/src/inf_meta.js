// ===== 영웅 연대기 — 무한 모드 2차 (v0.57): 운명의 실 · 틈의 비석(기록) · 주간 틈 =====
// 기획: docs/향후계획서.md 5-4 · 5-5, docs/무한모드_기획안.md 3-2 (실 선택지 수동 3개 중 1 · 자동 2개 중 1) · ②-4.
// build.py 에서 inf_boss.js 다음 · inf_auto.js 앞. infinite.js 가 부름: infBossDown → infThreadMake · infRecStage · infWeekBonus,
//   infTick → infThreadTick, infDrawTop → infThreadHud, infSummon → infWeekRnd, infRifts / infStart → infWeekStep. render.js → infMetaDrawList (쉼터 비석).
// 다른 곳이 부르는 것: infThreadOffer() · infThreadPick(i) · infThreadHas(id) · infThreadVal(key) — 자동전투(inf_auto.js) · game.js 수치 연결점.
// 상태: G.inf.threads = { id: 겹친 수 } (이번 런만), G.inf.offer = { opts, n, t, shown, ui } · P.inf.rec = { cls, emb, wk }

// ---------- 운명의 실 ----------
// eff 의 키 → infThreadVal(key) 합계. max = 최대 겹침
const INF_THREADS = [
  { id: 'edge', cat: 'atk', ico: '🗡', name: '날 선 실', desc: '주는 피해 +15%', max: 3, eff: { dmg: 0.15 } },
  { id: 'keen', cat: 'atk', ico: '🎯', name: '꿰뚫는 실', desc: '치명타 확률 +8%', max: 3, eff: { crit: 0.08 } },
  { id: 'haste', cat: 'atk', ico: '⚡', name: '팽팽한 실', desc: '공격 속도 +12%', max: 3, eff: { aspd: 0.12 } },
  { id: 'glass', cat: 'atk', ico: '💥', name: '유리 대포', desc: '주는 피해 +35% · 받는 피해 +20%', max: 1, eff: { dmg: 0.35, taken: 0.2 } },
  { id: 'ward', cat: 'def', ico: '🛡', name: '질긴 실', desc: '받는 피해 −12%', max: 3, eff: { taken: -0.12 } },
  { id: 'vigor', cat: 'def', ico: '❤️', name: '굵은 실', desc: '최대 HP +15%', max: 3, eff: { hpP: 0.15 } },
  { id: 'blink', cat: 'def', ico: '💨', name: '미끄러지는 실', desc: '대쉬 뒤 1초 동안 무적', max: 1, eff: { dashInv: 1 } },
  { id: 'brew', cat: 'heal', ico: '🧪', name: '스며드는 실', desc: '물약 회복량 +40%', max: 3, eff: { potion: 0.4 } },
  { id: 'leech', cat: 'heal', ico: '🩸', name: '빨아들이는 실', desc: '적을 처치할 때 최대 HP 2% 회복', max: 3, eff: { killHp: 0.02 } },
  { id: 'dew', cat: 'heal', ico: '💧', name: '이슬 맺힌 실', desc: '새 섬에 들어설 때 최대 HP 30% 회복', max: 2, eff: { isleHeal: 0.3 } },
  { id: 'rift', cat: 'util', ico: '🌀', name: '찢는 실', desc: '엘리트 처치 시 균열 +10%', max: 3, eff: { eliteGauge: 10 } },
  { id: 'coin', cat: 'util', ico: '💰', name: '금실', desc: '골드 +30%', max: 3, eff: { gold: 0.3 } },
  { id: 'swift', cat: 'util', ico: '👟', name: '가벼운 실', desc: '이동 속도 +10%', max: 3, eff: { mspd: 0.1 } },
];
const INF_THR_CAT = { atk: ['공격', '#ff8a7a'], def: ['방어', '#8ac4ff'], heal: ['회복', '#8aff9a'], util: ['유틸', '#ffd86b'] };
function infThrDef(id) { return INF_THREADS.find(t => t.id === id); }
function infThreadHas(id) { return !!(G.inf && G.inf.threads && G.inf.threads[id]); }
function infThreadVal(key) {   // 무한 런이 아니면 늘 0 (스토리에는 아무 영향 없음)
  const T = G && G.inf && G.inf.threads; if (!T) return 0; let v = 0;
  for (const id in T) { const d = infThrDef(id); if (d && d.eff[key]) v += d.eff[key] * T[id]; }
  return v;
}
// 보스를 잡은 순간 (infBossDown) — 선택지를 만들어 둠. 창은 1.2초 뒤 (infThreadTick)
function infThreadMake() {
  const I = G.inf; if (!I) return; I.threads = I.threads || {};
  const auto = typeof infAutoOn === 'function' && infAutoOn(), n = auto ? 2 : 3;
  const pool = INF_THREADS.filter(t => (I.threads[t.id] || 0) < t.max).sort(() => Math.random() - 0.5);
  const opts = [];   // 서로 다른 묶음부터
  for (const t of pool) if (opts.length < n && !opts.some(o => o.cat === t.cat)) opts.push(t);
  for (const t of pool) if (opts.length < n && !opts.includes(t)) opts.push(t);
  if (!opts.length) return;
  I.offer = { opts, n, auto, t: G.time + 1.2, shown: false, ui: null, autoT: 0 };
}
function infThreadOffer() {
  const O = G.inf && G.inf.offer; if (!O) return null;
  return O.opts.map(t => ({ id: t.id, name: t.name, cat: t.cat, desc: t.desc, ico: t.ico, n: (G.inf.threads[t.id] || 0) + 1 }));
}
function infThreadPick(i) {
  const I = G.inf, O = I && I.offer; if (!O) return false; const t = O.opts[i]; if (!t) return false;
  const wasOurs = UI.modal === 'dialog' && O.ui && UI._opts === O.ui;
  I.offer = null; I.threads[t.id] = (I.threads[t.id] || 0) + 1;
  if (wasOurs) UI.closeModal();
  const hp0 = P.d.maxHp; recalc(); if (P.d.maxHp > hp0) P.hp += P.d.maxHp - hp0;   // 최대 HP 가 오르면 그만큼 채움
  sfx('levelup'); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 2.5, col: INF_THR_CAT[t.cat][1], max: 0.8 });
  toast(`🧵 운명의 실 — ${infThrImg(t, 22)} <b>${t.name}</b>${t.max > 1 ? ` (${I.threads[t.id]}/${t.max})` : ''} · ${t.desc}`, 'good', 3000);
  return true;
}
// 매 프레임 (infTick): 창 띄우기 · 자동전투면 고르기
function infThreadTick() {
  const I = G.inf, O = I.offer; if (!O || G.time < O.t) return;
  if (O.auto || (typeof infAutoOn === 'function' && infAutoOn())) {   // 자동: 창 없이 — inf_auto.js 가 먼저 고르게 1초 기다렸다가, 아니면 여기서 우선순위대로
    if (!O.autoT) O.autoT = G.time + 1; if (G.time < O.autoT) return;
    const A = P.auto || {}, pr = [A.fate, A.thread, A.threadPick].find(v => typeof v === 'string') || 'rand',   // P.auto.thr 은 실타래 게이지(숫자)라 다른 키
    L = O.opts.map((t, i) => i), hit = L.filter(i => O.opts[i].cat === pr);
    infThreadPick(hit.length ? hit[0] : L[Math.floor(Math.random() * L.length)]); return;
  }
  if (UI.modal) return;   // 다른 창이 열려 있으면 기다림 · 닫히면 다시 띄움
  infThreadShow();
}
// v0.57 I2 #644 · #645 원화 아이콘 (media/icons/th_<id>.webp) — 없으면 이모지
const infThrImg = (t, px) => `<img src="media/icons/th_${t.id}.webp" alt="${t.ico}" draggable="false" style="width:${px}px;height:${px}px;object-fit:contain;vertical-align:middle">`;
function infThreadShow() {
  const O = G.inf && G.inf.offer; if (!O) return;
  const card = (t, i) => { const c = INF_THR_CAT[t.cat], k = (G.inf.threads[t.id] || 0);
    return `<div onclick="infThreadPick(${i})" style="flex:1;min-width:150px;cursor:pointer;border:2px solid ${c[1]};border-radius:10px;padding:10px 8px;background:rgba(30,16,54,.9);color:#efe4ff;text-align:center">
      <div style="font-size:12px;opacity:.75">[${i + 1}] ${c[0]}</div><div style="line-height:1.1;margin:2px 0">${infThrImg(t, 64)}</div><b style="color:${c[1]}">${t.name}</b>
      <div style="font-size:12px;margin-top:4px">${t.desc}</div>${t.max > 1 ? `<div style="font-size:11px;opacity:.7;margin-top:3px">겹침 ${k} → ${k + 1} / ${t.max}</div>` : ''}</div>`; };
  const html = `보스가 남긴 실 가닥이 손끝에 감긴다. <b>${O.opts.length}개 중 하나</b>를 골라 이번 런 동안만 강해진다. <span style="opacity:.7">(키 1 · 2 · 3)</span>
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">${O.opts.map(card).join('')}</div>`;
  O.ui = O.opts.map((t, i) => ({ label: `${i + 1} · ${t.ico} ${t.name}`, fn: () => infThreadPick(i) }));
  UI.face = null; UI.dialog('🧵 운명의 실', html, O.ui); O.shown = true; sfx('portal');
}
// 키 1 · 2 · 3 으로 고르기 · Esc 로 닫히지 않게 (ui.js 키 처리보다 먼저)
window.addEventListener('keydown', e => {
  const O = typeof G !== 'undefined' && G.inf && G.inf.offer; if (!O || !O.ui || UI.modal !== 'dialog' || UI._opts !== O.ui) return;
  const k = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code);
  if (k >= 0) { e.preventDefault(); e.stopImmediatePropagation(); infThreadPick(k % 3); }
  else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
// HUD: 무한 모드 칸 아래 작은 아이콘 줄 (원화 · 불러오기 전엔 이모지)
function infThreadHud(x, y) {
  const T = G.inf && G.inf.threads; if (!T) return; const ids = Object.keys(T).filter(id => T[id] > 0); if (!ids.length) return;
  const n = G.bossTarget && G.bossTarget.hp > 0 ? Math.max(2, Math.min(6, Math.floor((CW / 2 - Math.min(310, CW * 0.36) - 4 - x) / 28))) : 6;   // v1.11 보스 체력바 틀에 가리지 않게 한 줄 개수를 줄임
  ctx.save(); ctx.textAlign = 'center';
  ids.forEach((id, i) => { const d = infThrDef(id); if (!d) return; const cx = x + 13 + (i % n) * 28, y2 = y + Math.floor(i / n) * 28, c = INF_THR_CAT[d.cat][1];
    ctx.fillStyle = 'rgba(24,12,44,.78)'; ctx.fillRect(cx - 12, y2, 24, 24); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(cx - 12, y2, 24, 24);
    { const im = artImg('media/icons/th_' + d.id + '.webp'); if (im.complete && im.naturalWidth) ctx.drawImage(im, cx - 11, y2 + 1, 22, 22); else { ctx.font = '15px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(d.ico, cx, y2 + 18); } }
    if (T[id] > 1) { ctx.font = '800 10px Pretendard, sans-serif'; strokeText('×' + T[id], cx + 8, y2 + 24, '#fff', 2); } });
  ctx.restore();
}

// ---------- 틈의 비석 (기록) ----------
const INF_EMB = [[10, '🥉', '틈을 건넌 자'], [25, '🥈', '실을 붙잡은 자'], [50, '🥇', '루프를 거스른 자'], [100, '🏆', '긴눙가가프의 주인']];
function infRec() {
  const S = infSave(); const R = S.rec = S.rec || {}; R.cls = R.cls || {}; R.emb = R.emb || {};
  if (!R.wk || R.wk.w !== infWeek()) R.wk = { w: infWeek(), best: 0, cls: null, mode: null, time: 0, bonus: {} };
  return R;
}
function infWeekEnd() { const d = new Date((infWeek() + 1) * 604800000 - INF_RESET + 9 * 3600000); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 목요일 오전 6시`; }   // v1.11 「2973번째 주」 대신 바뀌는 때
function infDate() { const d = new Date(); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; }
// 단계를 올릴 때마다 (infBossDown · infEnd): 직업별 · 회차별 최고 · 주간 최고 · 엠블럼
function infRecStage(I) {   // v1.11: 이번 런에서 직접 올린 단계만 (쉼터부터 시작하고 바로 나가면 기록이 「10단계 2초」로 덮이던 문제) · 같은 단계면 처음부터 한 기록을 쉼터 기록이 덮지 않음
  if (!I || !I.stage || I.stage <= (I.s0 || 0)) return; const R = infRec(), L = infLoopId(), t = Math.max(0, Math.round(G.time - I.t0));
  if (I.week) { if (I.week === R.wk.w && (I.stage > R.wk.best || (I.stage === R.wk.best && t < R.wk.time))) Object.assign(R.wk, { best: I.stage, cls: P.cls, mode: L, time: t, date: infDate() }); }
  else { const C = R.cls[P.cls] = R.cls[P.cls] || {}, o = C[L];
    if (!o || I.stage > o.stage || (I.stage === o.stage && t < o.time && (!I.fromCp || o.cp))) C[L] = { stage: I.stage, time: t, date: infDate(), cp: I.fromCp ? 1 : 0 }; }
  for (const [s, ico, name] of INF_EMB) if (I.stage >= s && !R.emb[s]) {
    R.emb[s] = infDate(); sfx('levelup');
    setTimeout(() => toast(`${ico} 엠블럼 「${name}」 — 틈에서 <b>${s}단계</b>에 처음 닿았다! (틈의 비석에 새겨짐)`, 'boss', 4200), 1600);
  }
}
function infTime(t) { t = Math.round(t || 0); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return h ? `${h}시간 ${m}분` : `${m}분 ${s}초`; }
// 회차 이름표 (v0.63: 나이트메어가 「노말」로 적히던 것 고침)
const INF_LOOP_TAG = { normal: '노말', hard: '<span style="color:#ffb35c">하드</span>', nightmare: '<span style="color:#d77bff">나이트메어</span>', hell: '<span style="color:#e0c48a">헬</span>' };
function infLoopTag(L) { return INF_LOOP_TAG[L] || INF_LOOP_TAG.normal; }
function infSteleHtml() {
  const R = infRec(), S = infSave(), rows = [];
  for (const c in R.cls) { const C = R.cls[c], nm = CLASSES[c] ? CLASSES[c].name : c;
    for (const L of ['normal', 'hard', 'nightmare', 'hell']) if (C[L]) rows.push(`<tr><td>${nm}</td><td>${infLoopTag(L)}</td><td><b>${C[L].stage}</b>단계</td><td>${infTime(C[L].time)}${C[L].cp ? ' <span style="opacity:.6">(쉼터부터)</span>' : ''}</td><td>${C[L].date}</td></tr>`); }
  const td = 'style="padding:2px 8px"', tb = rows.length ? `<table style="border-collapse:collapse;font-size:13px;margin:4px 0">${'<tr style="opacity:.7"><td>직업</td><td>회차</td><td>최고</td><td>걸린 시간</td><td>날짜</td></tr>' + rows.join('')}</table>`.replace(/<td>/g, `<td ${td}>`) : '<div style="opacity:.7">아직 새겨진 기록이 없다. 균열 보스를 쓰러뜨려 단계를 올리자.</div>';
  const emb = INF_EMB.map(([s, ico, name]) => R.emb[s] ? `<span title="${R.emb[s]}" style="margin-right:10px">${ico} <b>${name}</b> <small>(${s}단계 · ${R.emb[s]})</small></span>` : `<span style="margin-right:10px;opacity:.35">🔒 ${s}단계</span>`).join('');
  const W = R.wk, wk = W.best ? `이번 주 최고 <b>${W.best}단계</b> · ${CLASSES[W.cls] ? CLASSES[W.cls].name : ''} · ${infLoopTag(W.mode)} · ${infTime(W.time)}` : '이번 주에는 아직 도전하지 않았다';
  return `<div style="margin-bottom:6px">전체 최고 <b>${S.best}단계</b>${S.bestCls && CLASSES[S.bestCls] ? ` (${CLASSES[S.bestCls].name})` : ''}</div>${tb}
    <div style="margin-top:8px"><b>엠블럼</b><br>${emb}</div>
    <div style="margin-top:8px"><b>🗓 이번 주의 틈</b> (${infWeekEnd()}까지) — ${wk}<br><small style="opacity:.75">주간 보너스: ${INF_WEEK_BONUS.map(([s, f]) => `${W.bonus[s] ? '✅' : '▫'} ${s}단계 🧩${f}`).join(' · ')}</small></div>`;
}
function infStele(back) {
  UI.face = null;
  UI.dialog('📜 틈의 비석', `<div style="font-size:12px;opacity:.75;margin-bottom:6px">풀려 나간 실들이 돌에 이름을 새긴다. 직업마다 가장 멀리 간 기록이 남는다.</div>` + infSteleHtml(),
    [{ label: back ? '돌아가기' : '닫기', fn: () => back ? back() : UI.closeModal() }]);
}
// 쉼터 오른쪽 위 비석 자리 (아트 요청 #637 — 그림이 오기 전까지 코드로 그림). G 키 · 가까이 가면 안내
function infStelePos(m) {
  if (!m || !m.rest) return null; if (m.stele) return m.stele;
  const q = MAP_ART[m.id] && MAP_ART[m.id].pts.stele; if (q) return m.stele = q;   // v0.57 쉼터 그림(#637)에 그려진 비석 앞
  return m.stele = infFree(m, m.start.x + 2.8, m.start.y - 4.6);
}
function infMetaDrawList(list) {
  const m = G.map; if (!m || !m.inf || !G.inf) return;
  if (G.inf.circ) list.push({ s: -1e9, f: infCircleDraw });   // v0.57 소환진은 바닥 (맨 먼저)
  if (!m.rest) return; const q = infStelePos(m); if (!q) return;
  list.push({ s: q[0] + q[1], f: () => infDrawStele(q[0], q[1]) });
}
function infDrawStele(x, y) {
  const [sx, sy] = W2S(x, y), near = Math.hypot(PS.x - x, PS.y - y) < 2, A = MAP_ART[G.map.id];
  if (A && A.pts.stele) {   // 그림에 이미 그려진 비석: 발밑 빛 · 이름만
    ctx.save(); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(G.time * 2.2); ctx.fillStyle = '#c9a0ff'; ctx.beginPath(); ctx.ellipse(sx, sy, 34, 13, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.font = '800 12px Pretendard, sans-serif'; strokeText(near ? '📜 틈의 비석 — G' : '📜 틈의 비석', sx, sy - 30, near ? '#ffe9a0' : '#e8d4ff', 3); ctx.restore(); return; }
  const im = artImg('media/props/inf_stele.webp');
  if (im.naturalWidth) { const h = 120, w = h * im.naturalWidth / im.naturalHeight; shadow(sx, sy, 26); ctx.drawImage(im, sx - w / 2, sy - h * 0.92, w, h);
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '800 12px Pretendard, sans-serif'; strokeText(near ? '📜 틈의 비석 — G' : '📜 틈의 비석', sx, sy - h - 4, near ? '#ffe9a0' : '#e8d4ff', 3); ctx.restore(); return; }
  shadow(sx, sy, 26);
  const g = ctx.createLinearGradient(sx - 20, 0, sx + 20, 0); g.addColorStop(0, '#3a3450'); g.addColorStop(0.5, '#7a7096'); g.addColorStop(1, '#2c2640');
  ctx.fillStyle = '#4a4262'; ctx.fillRect(sx - 26, sy - 10, 52, 12);   // 받침
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx - 18, sy - 8); ctx.lineTo(sx - 16, sy - 70); ctx.quadraticCurveTo(sx, sy - 86, sx + 16, sy - 70); ctx.lineTo(sx + 18, sy - 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(200,160,255,.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  const a = 0.55 + 0.35 * Math.sin(G.time * 2.2); ctx.fillStyle = `rgba(210,170,255,${a})`;   // 새겨진 실 무늬
  for (let i = 0; i < 4; i++) ctx.fillRect(sx - 10, sy - 60 + i * 11, 20 - (i % 2) * 6, 2);
  ctx.save(); ctx.textAlign = 'center'; ctx.font = '800 12px Pretendard, sans-serif'; strokeText(near ? '📜 틈의 비석 — G' : '📜 틈의 비석', sx, sy - 92, near ? '#ffe9a0' : '#e8d4ff', 3); ctx.restore();
}
window.addEventListener('keydown', e => {   // 비석 가까이에서 G
  if (e.code !== 'KeyG' || typeof G === 'undefined' || !G.running || UI.modal || !G.map || !G.map.rest || !G.inf) return;
  const q = infStelePos(G.map); if (!q || Math.hypot(PS.x - q[0], PS.y - q[1]) >= 2) return;
  if (G.map.npcs.some(n => Math.hypot(PS.x - n.x, PS.y - n.y) < Math.hypot(PS.x - q[0], PS.y - q[1]))) return;   // NPC 가 더 가까우면 대화
  e.preventDefault(); e.stopImmediatePropagation(); infStele();
}, true);

// ---------- 주간 틈 ----------
const INF_WEEK_BONUS = [[10, 20], [20, 40], [30, 80]];   // 주에 처음 닿을 때 조각 보너스
function infHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function infSeedRnd(str) { let a = infHash(str); a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
// 주간 틈이면 (주 · 단계 · 용도) 로 정해진 수, 아니면 Math.random — 섬 · 변이 · 보스 고르기에만
function infWeekRnd(salt) { const I = G.inf; return I && I.week ? infSeedRnd(`${I.week}:${I.stage}:${salt}`) : Math.random(); }
function infWeekStep() {   // 다음 섬 (지금 단계 다음) — 직전 섬은 빼고
  const I = G.inf, isl = infPickIsland(I.cur ? [I.cur] : [], infWeekRnd('isl')), r = infWeekRnd('mod');
  return { island: isl, mod: r < 0.3 ? 'boss' : r < 0.55 ? 'gold' : r < 0.7 ? 'spring' : 'plain' };
}
function infWeekBonus(I) {
  if (!I.week) return; const R = infRec(); if (I.week !== R.wk.w) return; const S = infSave();
  for (const [s, f0] of INF_WEEK_BONUS) if (I.stage >= s && !R.wk.bonus[s]) {
    R.wk.bonus[s] = 1; S.frag += f0; I.frags += f0;
    setTimeout(() => toast(`🗓 이번 주의 틈 — ${s}단계 첫 도달 보너스 🧩 +${f0}`, 'good', 3600), 2000);
  }
}
function infWeekMenu() {
  const R = infRec(), W = R.wk, w = infWeek(), seq = [];
  { const I0 = G.inf; G.inf = { week: w, stage: 0, cur: null }; for (let i = 0; i < 3; i++) { const s = infWeekStep(); seq.push(s); G.inf.cur = s.island; G.inf.stage++; } G.inf = I0; }   // 앞 세 섬 미리 보기
  const pv = seq.map((s, i) => { const A = infIsland(s.island); return `${i + 1}. ${INF_ACT_NAME[A[1]]}의 기억 ${INF_MODS[s.mod].ico}`; }).join(' → ');
  UI.face = null;
  UI.dialog('🗓 이번 주의 틈', `이번 주(${infWeekEnd()}까지) 동안 모두에게 같은 길 — <b>섬 순서 · 섬 변이 · 보스 순서</b>가 정해져 있다.<br>
    · 포탈 3개 대신 <b>정해진 균열 하나</b> · 쉼터 기록으로 이어 하기 없음 · 쓰러지면 끝<br>· 보상은 보통 런과 같고, 이번 주에 처음 ${INF_WEEK_BONUS.map(([s, f]) => `${s}단계 🧩${f}`).join(' · ')} 보너스
    <div style="margin-top:6px;font-size:12px;opacity:.85">첫 길: ${pv} …</div>
    <div style="margin-top:6px">이번 주 최고: <b>${W.best}단계</b>${W.cls && CLASSES[W.cls] ? ` (${CLASSES[W.cls].name} · ${infLoopTag(W.mode)})` : ''}</div>`,
    [{ label: '🗓 도전 시작', fn: () => infStart(false, true) }, { label: '돌아가기', fn: () => talk('stone') }]);
}
