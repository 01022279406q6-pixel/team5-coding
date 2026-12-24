// v0.68 단축키 1 · 2 · 3 칸 바꾸기 — 칸에 오른클릭하면 같은 종류(HP 물약 · MP 물약 · 스크롤)의 하위 · 상위 아이템 목록이 뜨고, 고르면 그 칸이 그 아이템을 씀.
// P.qslot = { hp, mp, sc } — null 이면 예전처럼 자동(부족한 양에 맞는 물약 · 귀환 스크롤).
const QS_KEYS = ['hp', 'mp', 'sc'];
const QS_LIST = {
  hp: ['hp_s', 'hp_m', 'hp_l', 'hp_x', 'elixir'],
  mp: ['mp_s', 'mp_m', 'mp_x', 'elixir'],
  sc: () => ['recall'].concat(Object.keys(RECALL_HUBS).map(h => 'rc_' + h)),
};
const QS_AUTO = { hp: '자동 (부족한 HP에 맞춰)', mp: '자동 (부족한 MP에 맞춰)', sc: null };
function qsList(k) { const l = QS_LIST[k]; return (typeof l === 'function' ? l() : l).filter(id => CONSUMABLES[id]); }
function qsPick(k) { return (P.qslot && P.qslot[k]) || null; }
function qsShown(k) { const p = qsPick(k); return p || (k === 'hp' ? 'hp_s' : k === 'mp' ? 'mp_s' : 'recall'); }
function qsCount(k) { const p = qsPick(k); if (p) return bagCount(p); return k === 'sc' ? bagCount('recall') : qsList(k).filter(id => id !== 'elixir').reduce((s, id) => s + bagCount(id), 0); }
function qsUse(k) {
  const p = qsPick(k);
  if (!p) { if (k === 'sc') { const i = P.bag.findIndex(x => x.id === 'recall'); if (i >= 0) useItem(i); else toast('귀환 스크롤이 없습니다', 'warn'); } else quickPotion(k); return; }
  const i = P.bag.findIndex(x => x.id === p);
  if (i >= 0) useItem(i); else toast(`${CONSUMABLES[p].name}이(가) 없습니다 — 칸에 오른클릭해 바꿀 수 있어요`, 'warn');
}
function qsSet(k, id) { if (!P.qslot) P.qslot = { hp: null, mp: null, sc: null }; P.qslot[k] = id || null; qsClose(); UI.hud(); saveGame(); }
function qsClose() { const m = document.getElementById('qsMenu'); if (m) m.remove(); document.removeEventListener('mousedown', qsOutside, true); }
function qsOutside(e) { const m = document.getElementById('qsMenu'); if (m && !m.contains(e.target)) qsClose(); }
function qsIco(id) { const c = CONSUMABLES[id]; return icoImg(itemIconKey({ id }), c.icon); }
function qsMenu(k, ev) {
  ev.preventDefault(); ev.stopPropagation(); qsClose();
  const cur = qsPick(k), list = qsList(k);
  let h = `<div class="qsT">${k === 'hp' ? 'HP 물약' : k === 'mp' ? 'MP 물약' : '스크롤'} 칸 바꾸기</div>`;
  if (QS_AUTO[k] || k === 'sc') h += `<div class="qsI${!cur ? ' on' : ''}" data-id=""><span class="qsIc">✨</span><span class="qsN">${QS_AUTO[k] || '자동 (귀환 스크롤)'}</span></div>`;
  for (const id of list) {
    const n = bagCount(id), c = CONSUMABLES[id];
    h += `<div class="qsI${cur === id ? ' on' : ''}${n ? '' : ' no'}" data-id="${id}" title="${esc(c.desc || '')}"><span class="qsIc">${qsIco(id)}</span><span class="qsN">${esc(c.name)}</span><span class="qsC">${n}</span></div>`;
  }
  const m = document.createElement('div'); m.id = 'qsMenu'; m.innerHTML = h; document.body.appendChild(m);
  const r = ev.currentTarget.getBoundingClientRect();
  m.style.left = Math.max(4, Math.min(innerWidth - m.offsetWidth - 4, r.left + r.width / 2 - m.offsetWidth / 2)) + 'px';
  m.style.top = Math.max(4, r.top - m.offsetHeight - 6) + 'px';
  m.querySelectorAll('.qsI').forEach(el => el.addEventListener('click', () => {
    const id = el.dataset.id; if (id && !bagCount(id)) { toast('가지고 있지 않은 아이템입니다', 'warn'); return; }
    qsSet(k, id); if (id) toast(`단축키 ${QS_KEYS.indexOf(k) + 1} → ${CONSUMABLES[id].name}`, 'good'); else toast(`단축키 ${QS_KEYS.indexOf(k) + 1} → 자동`, 'good');
  }));
  setTimeout(() => document.addEventListener('mousedown', qsOutside, true), 0);
}
// 칸 HTML (ui.js 의 refreshHud 가 씀)
function qsSlotHtml(k, n) {
  const id = qsShown(k), c = CONSUMABLES[id], p = qsPick(k);
  return `<div class="slot pot${p ? ' qsSet' : ''}" title="${esc(p ? c.name : (QS_AUTO[k] || '귀환 스크롤'))} — 오른클릭: 다른 아이템으로 바꾸기" onclick="qsUse('${k}')" oncontextmenu="qsMenu('${k}', event);return false"><span class="ic">${qsIco(id)}</span><span class="k">${n}</span><span class="lvl">${qsCount(k)}</span></div>`;
}
