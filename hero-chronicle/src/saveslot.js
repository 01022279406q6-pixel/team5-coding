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
function slotRender() {
  const L = slotList(), load = slotMode === 'load';
  $('#tSlotH').textContent = load ? '이어할 캐릭터를 고르세요' : '저장 칸이 모두 찼습니다 — 덮어쓸 칸을 고르세요';
  $('#tSlotL').innerHTML = L.map((s, k) => { const i = k + 1, dis = load && (!s || s.broken), lp = s && !s.broken && RUN_LOOPS.find(q => q.id === (s.mode || 'normal'));
    const t = !s ? '비어 있음' : s.broken ? '읽을 수 없는 저장' : `${esc(slotWho(s))} <small>${lp ? lp.name : ''}${s.savedAt ? ' · ' + slotWhen(s.savedAt) : ''}</small>`;
    return `<div class="tsr"><button class="tm ts" ${dis ? 'disabled' : ''} data-slot="${i}" onclick="slotPick(${i})"><i>${i}</i><span>${t}</span></button>${s ? `<button class="tsx" title="이 저장 지우기" onclick="slotDelete(${i})">✕</button>` : ''}</div>`; }).join('');
  document.querySelectorAll('#tSlotL .tm').forEach(titleHover);
}
function slotOpen(mode) { slotMode = mode; slotRender(); $('#title').classList.remove('newOpen'); $('#title').classList.add('slotOpen'); const L = tmItems(), i = L.findIndex(b => +b.dataset.slot === slotCur); tmIdx = 0; tmSel(Math.max(0, i)); }
function slotClose() { $('#title').classList.remove('slotOpen'); slotInit(); showTitleInfo(); tmIdx = 0; tmSel(0); }
function slotPick(i) {
  sfx('click'); slotSet(i);
  if (slotMode === 'load') { const s = loadSave(); if (s) leaveTitle(s); return; }
  $('#title').classList.remove('slotOpen'); titleOpenNew(true);
}
function slotDelete(i) {
  const s = slotPeek(i); if (!s) return;
  if (!confirm(`저장 칸 ${i} — ${s.broken ? '읽을 수 없는 저장' : slotWho(s)}\n\n정말 지울까요?`)) return;
  try { localStorage.setItem(slotKey(i) + '.bak', slotRaw(i)); } catch (e) { }
  try { localStorage.removeItem(slotKey(i)); } catch (e) { } sfx('click');
  if (slotFirst(q => q && !q.broken) && slotMode === 'load') { slotInit(); slotRender(); showTitleInfo(); tmSel(0); } else slotClose();
}
function slotNewGame() { const e = slotEmpty(); if (e) { slotSet(e); titleOpenNew(true); } else slotOpen('new'); }
function slotContinue() {   // 저장이 하나면 바로 이어하기, 여럿이면 고르기
  const n = slotList().filter(s => s && !s.broken).length; if (!n) return;
  if (n > 1) { sfx('click'); slotOpen('load'); return; }
  slotSet(slotFirst(s => s && !s.broken)); const s = loadSave(); if (s) leaveTitle(s);
}
function goTitle() { saveGame(); saveLock = true; location.reload(); }   // 메뉴 「타이틀로」 — 다른 캐릭터 고르기
