// ===== v1.19 캐시상점: 겉모습 상품 2종 (서포터 팩 · 스킬 이펙트 색상 팩) =====
// 원칙: 능력치 · 피해 · 범위 · 드롭에는 아무 영향이 없다. 여기서는 그리는 색과 글자만 바꾼다.
// 구매 여부는 스토브 DLC 로 정한다: exe 가 산 상품의 id 를 window.STOVE_OWNED 배열(['sup', 'fx'])로 넘기면 열린다 (stove.js · desktop/stove_sdk.go).
// 개발용 판의 제작자 모드(9406M)는 모두 가진 것으로 친다. 출시용 판(RELEASE)에는 그 길이 없다.
const COS_PACKS = {   // url: 스토브 상품 페이지 주소가 정해지면 넣음
  sup: { n: '서포터 팩', ico: '🏅', won: 5500, url: '', d: '전용 칭호 3종 · 이름표 장식 3종 · 캐릭터 선택 화면 배경 2종 · 엔딩과 크레딧의 감사 글' },
  fx: { n: '스킬 이펙트 색상 팩', ico: '🎨', won: 3300, url: '', d: '내 스킬과 기본 공격의 빛깔 6종. 캐릭터마다 따로 고를 수 있습니다' },
};
const COS_FX = {   // 어두운 곳 → 밝은 곳
  frost: ['서리', ['#0a1c3c', '#1b5c9c', '#4fb4e8', '#b4ecff', '#ffffff']],
  gold: ['황금', ['#2e1603', '#9a5410', '#e8a01e', '#ffe27a', '#fffbe6']],
  abyss: ['심연', ['#12062a', '#4a1a94', '#8f3ff0', '#d29bff', '#fbf0ff']],
  jade: ['비취', ['#03241a', '#0d7a4e', '#2fd08a', '#a8ffd0', '#f4fff8']],
  rose: ['장미', ['#2c0618', '#9c1f5c', '#f0569c', '#ffb4d4', '#fff4f9']],
  moon: ['달빛', ['#141a26', '#56647c', '#a2b2cc', '#dfe8f6', '#ffffff']],
};
const COS_TITLES = { weave: '운명을 함께 짠 자', dawn: '첫 여명의 벗', saga: '연대기의 수호자' };
const COS_PLATES = { rune: ['금빛 룬', '#3a260a', '#ffd86a', '#fff1c0', 'ᛟ'], frost: ['서리 은', '#10243a', '#9fd8ff', '#f0faff', 'ᛁ'], tree: ['세계수', '#0f2a16', '#8fe08a', '#efffe8', 'ᛉ'] };
const COS_BG = { aurora: '오로라의 밤', dusk: '황혼의 숲' };

function cosOwned(id) {
  if (Array.isArray(window.STOVE_OWNED) && window.STOVE_OWNED.includes(id)) return true;
  if (RELEASE) return false;
  return P ? !!P.cheat : slotList().some(s => s && s.name === CHEAT_NAME);
}
function cosGet(k) { return (P && P.cos && P.cos[k]) || ''; }
function cosSet(k, v) { const pk = k === 'fx' ? 'fx' : 'sup'; if (!cosOwned(pk)) return; if (k === 'bg') { SET.selBg = v; saveSettings(); } else { P.cos = P.cos || {}; P.cos[k] = v; saveSoon(); } sfx('click'); UI.renderPanel(); }
function cosTitle() { const t = cosGet('title'); return t && COS_TITLES[t] && cosOwned('sup') ? COS_TITLES[t] : ''; }
function cosPlate() { const t = cosGet('plate'); return t && COS_PLATES[t] && cosOwned('sup') ? COS_PLATES[t] : null; }
function cosBuy(id) {
  const k = COS_PACKS[id]; sfx('click'); if (!k || cosOwned(id)) return;
  if (stShops.includes(id)) { saveGame(); window.stoveShop(id); toast('스토브 상품 페이지를 엽니다. 구매한 뒤 게임으로 돌아오면 바로 열립니다', '', 4000); }
  else if (k.url) { saveGame(); window.open(k.url, '_blank'); } else toast('스토브 상품 페이지가 열리면 여기에서 바로 갈 수 있습니다', 'warn', 2800);
}

// ---------- 색 바꾸기: 그림의 밝기를 고른 빛깔의 어두운 곳 → 밝은 곳으로 옮김 ----------
const COS_LUT = {};
function cosRgb(h) { h = h.slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function cosLut(t) {
  if (COS_LUT[t]) return COS_LUT[t]; const R = COS_FX[t][1].map(cosRgb), L = new Uint8Array(768);
  for (let i = 0; i < 256; i++) { const u = i / 255 * (R.length - 1), a = Math.min(R.length - 2, Math.floor(u)), k = u - a; for (let c = 0; c < 3; c++) L[i * 3 + c] = Math.round(R[a][c] + (R[a + 1][c] - R[a][c]) * k); }
  return COS_LUT[t] = L;
}
function cosLum(r, g, b) { return (Math.max(r, g, b) + r * 0.3 + g * 0.59 + b * 0.11) >> 1; }
function cosHex(col, t) { if (typeof col !== 'string' || !/^#([\da-f]{3}|[\da-f]{6})$/i.test(col)) return col; const [r, g, b] = cosRgb(col), L = cosLut(t), i = cosLum(r, g, b) * 3; return '#' + [0, 1, 2].map(c => L[i + c].toString(16).padStart(2, '0')).join(''); }
function cosTheme() { const t = cosGet('fx'); return t && COS_FX[t] && cosOwned('fx') ? t : ''; }
// 시트는 크므로 화면에 나온 칸만 그때그때 바꿔 둔다
let cosCells = {}, cosFor = '';
function cosSheet(key, im, fr, t) {   // 색을 바꾼 시트 (그 칸이 준비됨). 안 되면 원래 그림
  const M = FX_ART[key]; if (cosFor !== t + P.cls) { cosCells = {}; cosFor = t + P.cls; }
  let C = cosCells[t + key]; if (C && C.bad) return im;
  if (!C) { const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; C = cosCells[t + key] = { cv, c: cv.getContext('2d', { willReadFrequently: true }), ok: new Set() }; }
  if (!C.ok.has(fr)) {
    const x = (fr % M.cols) * M.w, y = Math.floor(fr / M.cols) * M.h; C.ok.add(fr);
    try {
      C.c.drawImage(im, x, y, M.w, M.h, x, y, M.w, M.h); const d = C.c.getImageData(x, y, M.w, M.h), a = d.data, L = cosLut(t);
      for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { const q = cosLum(a[i], a[i + 1], a[i + 2]) * 3; a[i] = L[q]; a[i + 1] = L[q + 1]; a[i + 2] = L[q + 2]; }
      C.c.putImageData(d, x, y);
    } catch (e) { C.bad = true; return im; }
  }
  return C.cv;
}
// ---------- 내 것만 물들이기: 내 공격을 처리하는 동안 생긴 그림에 own 표시. 적의 공격과 경고 장판은 원래 색 그대로 ----------
let cosOn = 0;
function cosRun(fn, self, args) { cosOn++; try { return fn.apply(self, args); } finally { cosOn--; } }
function cosTint(o, ks) { const t = cosTheme(); if (t) for (const k of ks) if (o[k]) o[k] = cosHex(o[k], t); }
const COS_PUSH = {
  fx: o => { if (cosOn && o.k !== 'text' && o.k !== 'levelup') { o.own = true; if (o.k === 'bolt' && cosTheme()) { o.c0 = o.c0 || '#2550d0'; o.c1 = o.c1 || '#3f8cff'; } cosTint(o, ['col', 'c0', 'c1']); } },
  delayed: o => { if (cosOn && o.fn) { const f = o.fn; o.fn = () => cosRun(f); } },
  projs: o => { if (o.from !== 'm') { o.own = true; cosTint(o, ['color']); } },
};
for (const k in COS_PUSH) {
  const hook = a => (Object.defineProperty(a, 'push', { value(...v) { v.forEach(COS_PUSH[k]); return Array.prototype.push.apply(this, v); } }), a); let arr = hook(G[k]);
  Object.defineProperty(G, k, { enumerable: true, configurable: true, get: () => arr, set: v => { arr = v === arr ? v : hook(v); } });
}
{ const w = f => function () { return cosRun(f, this, arguments); };
  castSkill = w(castSkill); basicAttack = w(basicAttack); updateAllies = w(updateAllies); updateGuard = w(updateGuard); j3Update = w(j3Update); skHitPx = w(skHitPx); drawSkFloor = w(drawSkFloor); drawSkBody = w(drawSkBody);
  const b = boom; boom = function (p) { return p.from === 'm' ? b(p) : cosRun(b, this, arguments); }; }
function cosImg(key, im, fr, own) { if (!own && !cosOn) return im; const t = cosTheme(); return t ? cosSheet(key, im, fr, t) : im; }

// ---------- 이름표 (render.js 가 이름을 그리기 전에 부름) ----------
function cosNameplate(sx, sy) {
  const p = cosPlate(); if (!p) return '#fff'; const w = Math.max(44, ctx.measureText(P.name).width + 34), y = sy + 12, h = 17;
  ctx.save(); ctx.textBaseline = 'middle'; ctx.beginPath(); ctx.moveTo(sx - w / 2 - 6, y); ctx.lineTo(sx - w / 2, y - h / 2); ctx.lineTo(sx + w / 2, y - h / 2); ctx.lineTo(sx + w / 2 + 6, y); ctx.lineTo(sx + w / 2, y + h / 2); ctx.lineTo(sx - w / 2, y + h / 2); ctx.closePath();
  ctx.globalAlpha = 0.88; ctx.fillStyle = p[1]; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = p[2]; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = '700 11px serif'; ctx.fillStyle = p[2]; ctx.fillText(p[4], sx - w / 2 + 6, y + 1); ctx.fillText(p[4], sx + w / 2 - 6, y + 1); ctx.restore(); return p[3];
}
// ---------- 캐릭터 선택 화면 배경 ----------
{ const orig = slotOpen; slotOpen = function () { const r = orig.apply(this, arguments); $('#slBg').dataset.cos = COS_BG[SET.selBg] && cosOwned('sup') ? SET.selBg : ''; return r; }; }

// ---------- 창 ----------
Object.assign(UI, {
  cashTab: 'gold', cosPv: '',
  cosHtml() {
    const pill = (k, v, n, on, st) => `<button class="cosb${on ? ' on' : ''}" ${st || ''} onclick="cosSet('${k}','${v}')">${n}</button>`;
    const card = (id, body) => { const p = COS_PACKS[id], own = cosOwned(id);
      return `<div class="cosc"><div class="cosh"><span class="ci">${p.ico}</span><div><b>${p.n}</b><small>${p.d}</small></div>${own ? '<em>보유 중</em>' : `<button class="btn" onclick="cosBuy('${id}')">${p.won.toLocaleString()}원</button>`}</div>${body(own)}</div>`; };
    const row = (t, h) => `<div class="cosr"><span>${t}</span><div>${h}</div></div>`;
    const pv = this.cosPv && COS_FX[this.cosPv] ? this.cosPv : cosGet('fx') || 'frost'; this.cosPv = pv;
    return `<div class="qbox">겉모습만 바꾸는 상품입니다. <b>능력치 · 피해 · 드롭에는 영향이 없습니다.</b></div>`
      + card('fx', own => `<canvas id="cosPv" width="560" height="150"></canvas>` + row('미리보기', Object.keys(COS_FX).map(k => `<button class="cosb sw${pv === k ? ' on' : ''}" style="--a:${COS_FX[k][1][1]};--b:${COS_FX[k][1][3]}" onclick="UI.cosPv='${k}';sfx('click');UI.renderPanel()"><i></i>${COS_FX[k][0]}</button>`).join(''))
        + (own ? `<div class="cosa"><span>지금: <b>${cosTheme() ? COS_FX[cosTheme()][0] : '원래 색'}</b></span><button class="btn sm" ${cosTheme() === pv ? 'disabled' : ''} onclick="cosSet('fx','${pv}')">「${COS_FX[pv][0]}」 적용</button><button class="btn sm alt" ${cosTheme() ? '' : 'disabled'} onclick="cosSet('fx','')">원래 색으로</button></div>` : ''))
      + card('sup', own => own ? row('칭호', pill('title', '', '없음', !cosTitle()) + Object.keys(COS_TITLES).map(k => pill('title', k, COS_TITLES[k], cosGet('title') === k)).join(''))
          + row('이름표', pill('plate', '', '없음', !cosPlate()) + Object.keys(COS_PLATES).map(k => pill('plate', k, COS_PLATES[k][0], cosGet('plate') === k, `style="border-color:${COS_PLATES[k][2]}"`)).join(''))
          + row('선택 배경', pill('bg', '', '기본', !COS_BG[SET.selBg]) + Object.keys(COS_BG).map(k => pill('bg', k, COS_BG[k], SET.selBg === k)).join(''))
        : row('칭호', Object.values(COS_TITLES).map(t => `「${t}」`).join(' ')) + row('이름표', Object.values(COS_PLATES).map(t => t[0]).join(' · ')) + row('선택 배경', Object.values(COS_BG).join(' · ')));
  },
});
function cosPvKeys() { const ok = id => FX_ART[id] && SKILLS[id] && !['buff', 'aura', 'heal'].includes(SKILLS[id].kind), L = P.cls === 'beginner' ? [] : usableSkills(P.cls).filter(id => !id.startsWith('b_') && ok(id)).slice(0, 4); return L.length ? L : ['slash', 'spin', 'b_power']; }
let cosPvT = 0;
function cosPvDraw(now) {   // 지금 직업의 스킬 그림을 원래 색(왼쪽) · 고른 색(오른쪽)으로 나란히
  requestAnimationFrame(cosPvDraw); const cv = P && document.getElementById('cosPv'); if (!cv || now - cosPvT < 33) return; cosPvT = now;
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, L = cosPvKeys(), key = L[Math.floor(now / 1600) % L.length], M = FX_ART[key], im = fxImg(key); c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false;
  c.strokeStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.moveTo(W / 2, 14); c.lineTo(W / 2, H - 14); c.stroke(); c.font = '700 12px Pretendard, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#cdb48a';
  c.fillText('원래 색', W / 4, H - 7); c.fillText(COS_FX[UI.cosPv][0], W * 3 / 4, H - 7); if (!im.complete || !im.naturalWidth) return;
  const fr = Math.min(M.n - 1, Math.floor((now % 1600) / 1600 * M.n * 1.15)), k = Math.min((W / 2 - 24) / M.w, (H - 28) / M.h, 2.2), sx = (fr % M.cols) * M.w, sy = Math.floor(fr / M.cols) * M.h;
  [im, cosPvSheet(key, im, fr)].forEach((s, i) => c.drawImage(s, sx, sy, M.w, M.h, W * (i ? 0.75 : 0.25) - M.w * k / 2, (H - 20) / 2 - M.h * k / 2, M.w * k, M.h * k));
}
function cosPvSheet(key, im, fr) { return cosSheetFor(key, im, fr, UI.cosPv); }
// 미리보기는 게임에서 쓰는 칸 저장소와 섞이지 않게 따로 둠
let cosPvCells = {};
function cosSheetFor(key, im, fr, t) { const a = cosCells, b = cosFor; cosCells = cosPvCells; cosFor = t + P.cls; if (cosPvCells._k !== cosFor) cosCells = cosPvCells = { _k: cosFor }; const r = cosSheet(key, im, fr, t); cosCells = a; cosFor = b; return r; }
requestAnimationFrame(cosPvDraw);
