// ===== 단축키 바꾸기 (v1.02) =====
// 게임 코드는 늘 「기본 키」(KeyQ · Tab · Digit1 …)만 안다. 여기서 실제로 누른 키를 기본 키로 바꿔 넘긴다 — 새 단축키는 KB_ACTS 에 한 줄 넣으면 된다.
// SET.keys = { 기본 키: 실제 키 } (바꾼 것만). 이 파일의 창(window) 듣기가 다른 듣기보다 먼저 등록되어야 하므로 build.py 의 FILES 에서 앞쪽에 둔다.
const KB_ACTS = [
  ['스킬', [['KeyQ', '스킬 1'], ['KeyW', '스킬 2'], ['KeyE', '스킬 3'], ['KeyR', '스킬 4'], ['KeyA', '스킬 5'], ['KeyS', '스킬 6'], ['KeyD', '스킬 7'], ['KeyF', '스킬 8'], ['Tab', '스킬 묶음 바꾸기'], ['KeyV', '고유 장치 (3차)']]],
  ['행동', [['Space', '대쉬'], ['KeyG', '대화'], ['KeyZ', '자동전투 (무한)'], ['Digit1', 'HP 물약'], ['Digit2', 'MP 물약'], ['Digit3', '귀환 주문서'], ['Digit4', '특산품']]],
  ['창', [['KeyI', '가방'], ['KeyC', '능력치'], ['KeyK', '스킬'], ['KeyJ', '퀘스트'], ['KeyN', '제작'], ['KeyP', '캐시상점'], ['KeyM', '미니맵']]],
];
const KB_ALL = KB_ACTS.flatMap(g => g[1].map(a => a[0]));
const KB_FIXED = /^(Escape|Enter|NumpadEnter|Arrow\w+|Shift\w+|Control\w+|Alt\w+|Meta\w+|F\d+|ContextMenu|CapsLock|Lang\d|Convert|NonConvert|KanaMode|PrintScreen|Unidentified|)$/;   // 바꿀 수 없는 키
const KB_NAME = { Space: 'Space', Tab: 'Tab', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backspace: 'Back', Delete: 'Del', Insert: 'Ins', PageUp: 'PgUp', PageDown: 'PgDn', NumpadAdd: 'N+', NumpadSubtract: 'N-', NumpadMultiply: 'N*', NumpadDivide: 'N/', NumpadDecimal: 'N.' };
let kbWait = null, kbInv = {}; const kbDown = {};
function kbPhys(l) { return (SET.keys && SET.keys[l]) || l; }
function kbCodeName(c) { return KB_NAME[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'N'); }
function kbLabel(l) { return kbCodeName(kbPhys(l)); }
function kbRow(from, to) { return HOT_CODES.slice(from, to).map(kbLabel).join(' '); }   // 스킬 칸 글자 묶음
function kbApply() {   // 바뀐 키를 표와 화면 글자에 반영
  const K = SET.keys = SET.keys && typeof SET.keys === 'object' ? SET.keys : {};
  for (const l in K) if (!KB_ALL.includes(l) || typeof K[l] !== 'string' || KB_FIXED.test(K[l]) || K[l] === l) delete K[l];
  const seen = new Set(); let dup = false; for (const l of KB_ALL) { const p = kbPhys(l); if (seen.has(p)) dup = true; seen.add(p); } if (dup) SET.keys = {};   // 손상된 설정
  kbInv = {}; for (const l of KB_ALL) kbInv[kbPhys(l)] = l;
  for (const l of KB_ALL) if (!kbInv[l]) kbInv[l] = 'None';   // 다른 키로 옮겨 비게 된 자리
  HOT_CODES.forEach((c, i) => { HOT_KEYS[i] = kbLabel(c); });
  document.querySelectorAll('[data-kb]').forEach(el => { el.textContent = el.dataset.kb === 'skills' ? kbRow(0, 4).replace(/ /g, '') + ' / ' + kbRow(4, 8).replace(/ /g, '') : el.dataset.kb.split(' ').map(kbLabel).join(' '); });
  document.querySelectorAll('[data-kbt]').forEach(el => { const [l, t] = el.dataset.kbt.split('|'); el.title = `${t} (${kbLabel(l)})`; });
}
function kbSet(l, phys) {   // 이미 쓰는 키면 두 기능의 키를 맞바꿈
  if (KB_FIXED.test(phys)) return false; const old = kbPhys(l), other = KB_ALL.find(k => k !== l && kbPhys(k) === phys);
  SET.keys[l] = phys; if (other) SET.keys[other] = old; kbApply(); saveSettings(); return other || true;
}
function kbReset() { SET.keys = {}; kbWait = null; kbApply(); saveSettings(); kbRefresh(); }
function kbRefresh() { syncKeySettings(); if (P) { UI.refresh(); for (const n of UI.opens) UI.renderPanel(n); } }
let kbSub = 0;   // 설정 창에서 보고 있는 묶음 (스킬 · 행동 · 창)
function syncKeySettings(i) {
  const el = $('#sKeyList'); if (!el) return; if (i >= 0) kbSub = i;
  el.innerHTML = KB_ACTS.slice(kbSub, kbSub + 1).map(([g, L]) => `<h4 class="ssec">${g} 키</h4><div class="kbl">` + L.map(([l, n]) => `<button class="kbr${kbWait === l ? ' wait' : ''}${SET.keys[l] ? ' chg' : ''}" data-k="${l}" onclick="kbPick('${l}')"><span>${n}</span><b>${kbWait === l ? '키를 누르세요' : esc(kbLabel(l))}</b></button>`).join('') + '</div>').join('');
}
function kbPick(l) { kbWait = kbWait === l ? null : l; if (document.activeElement) document.activeElement.blur(); sfx('click'); $('#sKeyMsg').textContent = kbWait ? '바꿀 키를 누르세요. Esc 를 누르면 그만둡니다.' : ''; syncKeySettings(); }
function kbCatch(e) {   // 설정 창에서 새 키를 기다리는 중
  e.preventDefault(); e.stopImmediatePropagation(); const l = kbWait, name = k => KB_ACTS.flatMap(g => g[1]).find(a => a[0] === k)[1];
  if (e.repeat) return; const code = e.code;
  if (code === 'Escape') { kbWait = null; $('#sKeyMsg').textContent = ''; syncKeySettings(); return; }
  if (KB_FIXED.test(code)) { $('#sKeyMsg').textContent = '이 키는 쓸 수 없습니다. 다른 키를 누르세요.'; sfx('nope'); return; }
  const r = kbSet(l, code); kbWait = null; sfx('click');
  $('#sKeyMsg').textContent = r === true ? `「${name(l)}」 → ${kbLabel(l)}` : `「${name(l)}」 → ${kbLabel(l)} · 「${name(r)}」 → ${kbLabel(r)} (서로 바뀜)`;
  kbRefresh();
}
window.addEventListener('keydown', e => {
  if (kbWait) { if ($('#settings').classList.contains('show')) { kbCatch(e); return; } kbWait = null; }
  const raw = e.code, tg = e.target && e.target.tagName; e.kbRaw = raw; delete kbDown[raw];
  if (!G.running || UI.modal || $('#settings').classList.contains('show') || tg === 'TEXTAREA' || tg === 'SELECT' || (tg === 'INPUT' && e.target.type !== 'checkbox')) return;
  if ((e.ctrlKey || e.metaKey) && /^Digit[1-4]$/.test(raw)) return;   // 계약 스킬(Ctrl+1~4)은 고정
  const l = kbInv[raw]; if (!l || l === raw) return;
  if (raw === 'Space' || raw === 'Tab') e.preventDefault();
  kbDown[raw] = l; Object.defineProperty(e, 'code', { value: l, configurable: true });
}, true);
window.addEventListener('keyup', e => { const raw = e.code, l = kbDown[raw]; if (l) { delete kbDown[raw]; Object.defineProperty(e, 'code', { value: l, configurable: true }); } }, true);   // 누를 때와 같은 기능으로 뗌
