// ===== 저장 칸 3개 (v1.02) =====
// 1번 칸은 예전 저장과 같은 이름이라 지금까지의 캐릭터가 그대로 1번에 보인다. 지금 쓰는 칸 = SAVE_KEY (game.js) · 마지막에 쓴 칸은 SLOT_LAST 에 기억.
const SLOT_N = 3, SLOT_BASE = 'heroChronicle.save.v1', SLOT_LAST = 'heroChronicle.slot';
let slotCur = 1, slotMode = 'load';
function slotKey(i) { return i > 1 ? `${SLOT_BASE}.s${i}` : SLOT_BASE; }
function slotSet(i) { slotCur = i; SAVE_KEY = slotKey(i); }
function slotRemember() { try { localStorage.setItem(SLOT_LAST, String(slotCur)); } catch (e) { } }
function slotRaw(i) { try { return localStorage.getItem(slotKey(i)); } catch (e) { return null; } }
function slotPeek(i) { const raw = slotRaw(i); if (!raw) return null; try { const o = JSON.parse(raw); if (saveOk(o)) return o; } catch (e) { } return { broken: true }; }
function slotList() { return Array.from({ length: SLOT_N }, (_, k) => slotPeek(k + 1)); }
function slotFirst(fn) { const i = slotList().findIndex(fn); return i < 0 ? 0 : i + 1; }
function slotEmpty() { return slotFirst(s => !s); }
function slotInit() {   // 타이틀: 마지막에 쓴 칸, 비었으면 저장이 있는 첫 칸
  let i = 1; try { i = +localStorage.getItem(SLOT_LAST) || 1; } catch (e) { } if (!(i >= 1 && i <= SLOT_N)) i = 1;
  const s = slotPeek(i); if (!s || s.broken) i = slotFirst(q => q && !q.broken) || slotFirst(q => q) || i; slotSet(i);
}
function slotWho(s) { return `Lv ${s.lv} ${s.name} · ${(CLASSES[s.cls] || CLASSES.greatsword).name}`; }
function slotWhen(t) { if (!t) return ''; const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}.${z(d.getMonth() + 1)}.${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; }
// v1.05 캐릭터 선택 화면: LOAD GAME 은 늘 이 화면으로. 칸마다 그 캐릭터가 직업 · 성별 모습 그대로 서 있음 (빈 칸은 새로 만들기)
let slotSelI = 1, slotFrom = false, slotSaves = [], slotDrawing = false, slotFlash = 0;
const SLOT_X = [0.2345, 0.5, 0.7635], SLOT_Y = 0.655;
function slotPlay(t) { const m = Math.floor((+t || 0) / 60), h = Math.floor(m / 60); return h ? `${h}시간 ${m % 60}분` : `${m}분`; }
function slotRender() {
  slotSaves = slotList(); const load = slotMode === 'load';
  $('#tSlotH').innerHTML = '캐릭터 선택<small>' + (load ? '이어할 캐릭터를 고르세요 · 최대 3명' : '저장 칸이 모두 찼습니다 — 덮어쓸 칸을 고르세요') + '</small>';
  $('#tSlotL').innerHTML = slotSaves.map((s, k) => {
    const i = k + 1, lp = s && !s.broken && RUN_LOOPS.find(q => q.id === (s.mode || 'normal')), c = s && !s.broken && (CLASSES[s.cls] || CLASSES.greatsword), mp = s && !s.broken && (lgName(s.mapName) || RECALL_HUBS[s.mapId]);
    const t = !s ? '<em>+</em><b>빈 칸</b><span>새 캐릭터를 만들 수 있습니다</span>' : s.broken ? '<em>!</em><b>읽을 수 없는 저장</b><span>지우면 빈 칸이 됩니다</span>'
      : `<b>${esc(s.name)}</b><span class="lj"><i>Lv ${s.lv | 0}</i> ${esc(c.name)}</span><span>${lp ? esc(lp.name) : ''}${mp ? ' · ' + esc(mp) : ''}</span><span class="wh">플레이 ${slotPlay(s.playTime)}${s.savedAt ? ' · ' + slotWhen(s.savedAt) : ''}</span>`;
    return `<button class="tm tsc ${s ? '' : 'emp'}" data-slot="${i}"><u>${i}</u><div class="tsi">${t}</div></button>`; }).join('');
  slotSel(slotSelI);
}
function slotSel(i) {   // 고른 칸 표시 + 아래 단추
  if (i !== slotSelI) slotFlash = 1; slotSelI = i; const s = slotSaves[i - 1], load = slotMode === 'load', go = $('#tSlotGo');
  document.querySelectorAll('#tSlotL .tsc').forEach(b => b.classList.toggle('on', +b.dataset.slot === i));
  go.textContent = !s ? '새 캐릭터 만들기' : load ? '이어하기' : '이 칸에 새로 만들기'; go.disabled = !!(load && s && s.broken); $('#tSlotDel').disabled = !s;
}
function slotOpen(mode) {
  slotMode = mode; slotFrom = false; slotSelI = slotCur; slotRender(); $('#title').classList.remove('newOpen'); $('#title').classList.add('slotOpen'); tmIdx = 0; tmSel(slotSelI - 1);
  const bg = $('#slBg'); if (!bg.style.backgroundImage) bg.style.backgroundImage = 'url(media/select_bg.webp)';
  if (!slotDrawing) { slotDrawing = true; requestAnimationFrame(slotDraw); }
}
function slotClose() { $('#title').classList.remove('slotOpen'); slotInit(); showTitleInfo(); tmIdx = 0; tmSel(0); }
function slotPick(i) {   // 고른 칸으로: 이어하기 · 빈 칸(또는 덮어쓰기)이면 캐릭터 생성 창
  const s = slotPeek(i); if (slotMode === 'load' && s && s.broken) return; sfx('click'); slotSet(i);
  if (slotMode === 'load' && s) { const p = loadSave(); if (p) leaveTitle(p); return; }
  $('#title').classList.remove('slotOpen'); slotFrom = true; titleOpenNew(true);
}
function slotDelete(i) {
  const s = slotPeek(i); if (!s) return;
  if (!confirm(`저장 칸 ${i} — ${s.broken ? '읽을 수 없는 저장' : slotWho(s)}\n\n정말 지울까요?`)) return;
  try { localStorage.setItem(slotKey(i) + '.bak', slotRaw(i)); } catch (e) { }
  try { localStorage.removeItem(slotKey(i)); } catch (e) { } sfx('click');
  slotMode = 'load'; slotInit(); showTitleInfo(); slotRender(); tmSel(i - 1);
}
function slotArt(s) {   // 게임 안과 같은 규칙: 지금 직업 그림 → 없으면 앞 단계 직업 그림
  const g = s.gender === 'f' ? 'f' : 'm', c = CLASSES[s.cls] ? s.cls : 'greatsword', L = [];
  if (c === 'beginner') L.push([CREATE_ART[g + '_front'], 'create_' + g + '_front', CREATE_ART[g + '_front'].s]);
  for (const q of classLine(c).filter(q => q !== 'beginner' || c === 'beginner').concat(jobRoot(c), 'beginner')) L.push([HERO_ART[q + '_' + g + '_idle_front'], q + '_' + g + '_idle_front', 1]);
  for (const [M, n, k] of L) { if (!M) continue; const im = heroImg(n); if (im.complete && im.naturalWidth) return [M, im, k]; }
  return null;
}
function slotDraw(now) {
  const el = $('#title'); if (!el.classList.contains('slotOpen') || el.style.display === 'none') { slotDrawing = false; return; } requestAnimationFrame(slotDraw);
  const cv = $('#slCv'), W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (!W) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'), u = H / 720, T = now / 1000; slotFlash = Math.max(0, slotFlash - 0.04); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.imageSmoothingQuality = 'high';
  slotSaves.forEach((s, k) => {
    const x = W * SLOT_X[k], y = H * SLOT_Y, on = k + 1 === slotSelI, a = on ? 0.85 + 0.15 * Math.sin(T * 2) : 0.3; let gr;
    if (on) {   // 고른 칸: 그림 속 룬 원이 밝게 빛남
      gr = c.createRadialGradient(x, y - 130 * u, 10, x, y - 130 * u, 230 * u); gr.addColorStop(0, `rgba(255,214,140,${0.2 + slotFlash * 0.3})`); gr.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = gr; c.fillRect(x - 240 * u, 0, 480 * u, H);
      c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, H * 0.642); c.scale(1, 0.345); gr = c.createRadialGradient(0, 0, W * 0.04, 0, 0, W * 0.105); gr.addColorStop(0, `rgba(255,190,90,${0.12 * a})`); gr.addColorStop(0.75, `rgba(255,205,110,${0.42 * a})`); gr.addColorStop(1, 'rgba(255,190,90,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(0, 0, W * 0.105, 0, 7); c.fill(); c.strokeStyle = `rgba(255,232,170,${a})`; c.lineWidth = 2.4 * u; for (const r of [0.0895, 0.0735]) { c.beginPath(); c.arc(0, 0, W * r, 0, 7); c.stroke(); } c.restore();
    }
    const A = s && !s.broken && slotArt(s); if (!A) return; const [M, im, sc] = A, q = 1.28 * u * sc, fi = M.n > 1 ? stripFrame(M, T * (M.fps || 10)) : 0;
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(x, y, 50 * u, 13 * u, 0, 0, 7); c.fill();
    c.drawImage(im, fi * M.w, 0, M.w, M.h, x - M.ax * q, y - M.ay * q, M.w * q, M.h * q);
  });
}
function slotNewGame() { const e = slotEmpty(); slotFrom = false; if (e) { slotSet(e); titleOpenNew(true); } else slotOpen('new'); }
function slotContinue() { if (slotFirst(s => s)) { sfx('click'); slotOpen('load'); } }
function goTitle() { saveGame(); saveLock = true; location.reload(); }   // 메뉴 「타이틀로」 — 다른 캐릭터 고르기
