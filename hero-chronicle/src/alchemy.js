// v0.73 연금 — 전리품(잡템) 분해 → 연금 가루 하나로 통일 → 물약 · 귀환 · 강화석 · 막 특산 버프 제작. 규칙 표는 data.js (POW_*, BUFF_ITEMS, RECIPES)
let alcJunkSet = null;
function alcJunk(id) {   // 분해할 수 있는 전리품: 몬스터가 떨어뜨리는 것 중 퀘스트 · 특수 · 룬 재료 · 각인이 아닌 것
  if (!alcJunkSet) { alcJunkSet = new Set(); for (const k in MONSTERS) for (const l of MONSTERS[k].loot || []) { const L = LOOT[l]; if (L && !L.quest && !L.special && !L.mat && L.price > 0) alcJunkSet.add(l); } }
  return alcJunkSet.has(id);
}
function alcYield(id) { return clamp(Math.round(LOOT[id].price / POW_PER_GOLD), 1, POW_MAX); }
function alcKeep(id) {   // 자동 · 모두 분해에서 남길 개수: 진행 중인 퀘스트 재료 · 수르트의 담금질 용암 핵
  let k = 0; for (const q in P.quests) if (P.quests[q].state === 'active' && QUESTS[q] && QUESTS[q].goal.item === id) k = Math.max(k, QUESTS[q].goal.n || 1);
  if (id === 'magmacore' && P.flags.hl_surtr_forge) k = Math.max(k, 30);
  return k;
}
function alcPlan() { const r = { n: 0, pow: 0, list: [] }; for (const e of P.bag) { if (e.kind !== 'loot' || e.locked || !alcJunk(e.id)) continue; const n = e.n - alcKeep(e.id); if (n <= 0) continue; r.n += n; r.pow += n * alcYield(e.id); r.list.push([e.id, n]); } return r; }
function alcDo(list) {
  let n = 0, pow = 0; for (const [id, c] of list) { const k = Math.min(c, bagCount(id)); if (k <= 0) continue; removeStack(id, k); n += k; pow += k * alcYield(id); }
  if (!pow) return 0;
  const ex = P.bag.find(e => e.id === 'alpow'); if (ex) ex.n += pow; else P.bag.push({ kind: 'loot', id: 'alpow', n: pow });   // 방금 비운 칸이 있어도 · 없어도 잃지 않음
  toast(`⚗️ 전리품 ${n}개 분해 → ${LOOT.alpow.name} ${pow}개`, 'good', 2800); sfx('enh_ok'); UI.refresh(); saveGame(); return pow;
}
function alcAll() {
  const p = alcPlan(); if (!p.n) { toast('분해할 전리품이 없습니다 (잠근 것 · 퀘스트에 쓰는 것은 남깁니다)', 'warn'); return; }
  UI.dialog('⚗️ 전리품 분해', `가방의 전리품 <b>${p.n}개</b>를 모두 분해해 <b>${LOOT.alpow.name} ${p.pow}개</b>로 바꿉니다.<div class="tklist">${p.list.map(([id, n]) => `<span class="cm ok">${icoImg(id, LOOT[id].icon)}${LOOT[id].name} <b>x${n}</b> → ${n * alcYield(id)}</span>`).join(' ')}</div><div class="sd">되돌릴 수 없습니다. 잠근 전리품 · 진행 중인 퀘스트 재료 · 룬 조각 · 장비 파편은 남깁니다.</div>`,
    [{ label: '⚗️ 모두 분해', fn: () => { UI.closeModal(); alcDo(alcPlan().list); } }, { label: '취소', fn: () => UI.closeModal() }]);
}
function alcOne(i) {   // 분해 모드에서 전리품 하나(묶음)를 고름
  const e = P.bag[i]; if (!e || e.kind !== 'loot' || !alcJunk(e.id)) return false;
  if (e.locked) { toast('🔒 잠근 아이템은 분해할 수 없습니다', 'warn'); sfx('nope'); return true; }
  const id = e.id, n = e.n, k = alcKeep(id);
  UI.dialog('⚗️ 전리품 분해', `<b>${LOOT[id].name} x${n}</b> → <b>${LOOT.alpow.name} ${n * alcYield(id)}개</b>${k ? '<br><span class="sd">⚠ 지금 퀘스트 · 담금질에 쓰이는 재료입니다.</span>' : ''}`, [{ label: '⚗️ 분해하기', fn: () => { UI.closeModal(); alcDo([[id, n]]); } }, { label: '취소', fn: () => UI.closeModal() }]);
  return true;
}
// 줍기: 「주운 전리품 자동 분해」가 켜져 있으면 바로 가루로. 처리했으면 true
let alcLog = 0;
function alcPick(o) {
  if (!P.autoPow || o.kind !== 'loot' || !alcJunk(o.id) || bagCount(o.id) + o.n <= alcKeep(o.id)) return false;
  const pow = o.n * alcYield(o.id); if (!bagCount('alpow') && bagFree('etc') <= 0) return false;
  addStack('loot', 'alpow', pow);
  if (!alcLog) setTimeout(() => { const n = alcLog; alcLog = 0; toast(`⚗️ ${LOOT.alpow.name} +${n}`, 'item', 1600); }, 900);
  alcLog += pow; return true;
}
function alcAutoToggle() { P.autoPow = !P.autoPow; toast(P.autoPow ? '⚗️ 주운 전리품을 바로 연금 가루로 바꿉니다' : '⚗️ 전리품 자동 분해를 껐습니다', P.autoPow ? 'good' : 'warn'); sfx('click'); UI.refresh(); saveGame(); }
function alcBarHtml() {
  const p = alcPlan();
  return `<div class="invtools"><button class="btn sm" onclick="alcAll()" ${p.n ? '' : 'disabled'} title="퀘스트 재료 · 잠근 것은 남기고 전리품을 모두 가루로 바꿉니다">⚗️ 전리품 모두 분해${p.n ? ` (+${p.pow})` : ''}</button><button class="btn sm autodis ${P.autoPow ? 'on' : 'off'}" onclick="alcAutoToggle()" title="주운 전리품을 바로 연금 가루로 바꿉니다">⚗️ 자동 ${P.autoPow ? 'ON' : 'OFF'}</button></div>`;
}

// ---------- 막 특산 버프 ----------
function itemBuffSum(k) { let v = 0; for (const id in P.buffs) { const b = BUFF_ITEMS[id]; if (b && b.fx[k]) v += b.fx[k]; } return v; }
for (const id in BUFF_ITEMS) BUFF_DEFS[id] = { icon: BUFF_ITEMS[id].icon, name: BUFF_ITEMS[id].name, desc: BUFF_ITEMS[id].txt };
function useBuffItem(id) {   // 같은 것은 시간만 다시 채움 · 서로 다른 것은 BUFF_ITEM_MAX 가지까지 (넘으면 가장 적게 남은 것과 바뀜)
  const b = BUFF_ITEMS[id]; if (!b || PS.dead) return false;
  const on = Object.keys(P.buffs).filter(k => BUFF_ITEMS[k] && k !== id).sort((x, y) => P.buffs[x].t - P.buffs[y].t);
  while (on.length >= BUFF_ITEM_MAX) { const o = on.shift(); delete P.buffs[o]; toast(`${BUFF_ITEMS[o].icon} ${BUFF_ITEMS[o].name} 효과가 끝났습니다 (특산품은 ${BUFF_ITEM_MAX}가지까지)`, 'warn', 2200); }
  P.buffs[id] = { t: b.dur, max: b.dur }; recalc(); addPx('buff', PS.x, PS.y, { h: 40, follow: true });
  toast(`${b.icon} ${b.name} — ${b.txt} (${b.dur}초)`, 'good', 2400); return true;
}
function actBuffId() { const h = (G.map && G.map.home) || 'town'; return Object.keys(BUFF_ITEMS).find(id => BUFF_ITEMS[id].hub === h) || null; }   // 지금 막의 특산품
// 퀘스트 보상 물약: 회차에 맞는 등급으로 올림 (내리지 않음). 'id' 또는 'id:개수'
function loopReward(r) {
  const L = loopIdx(); if (!L) return r; const [id, n] = r.split(':');
  for (const k in REWARD_POTION) { const ids = POTION_DROP[k].ids, i = ids.indexOf(id); if (i < 0) continue; const t = ids.indexOf(REWARD_POTION[k][Math.min(L, 3) - 1]); return ids[Math.max(i, t)] + (n ? ':' + n : ''); }
  return r;
}
// 퀘스트 수락 창: 실제로 받을 아이템 이름 (같은 것은 합침, 이름을 모르는 특수 보상은 개수만)
function rewardItemsTxt(items) {
  const m = new Map(); let etc = 0;
  for (const r of items.map(loopReward)) { const [id, n] = r.split(':'), d = CONSUMABLES[id] || LOOT[id]; if (d) m.set(d.name, (m.get(d.name) || 0) + (+n || 1)); else etc++; }
  const L = [...m].map(([k, n]) => k + (n > 1 ? ' x' + n : '')); if (etc) L.push('특별 보상 ' + etc + '종'); return L.length ? ', ' + L.join(' · ') : '';
}
