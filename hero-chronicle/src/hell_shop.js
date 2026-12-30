// v0.69 헬 상점 · 계약 4 (팀원 D) — 헬_기획안 4장 · 5-2
// 흐룽니르 상인 「돌 심장의 좌판」 (헬_기획안 5-2 · 스크립트_헬 5장 「상인 흐룽니르」)
//   헬 회차 · 스림헤임(jthub) · P.flags.hl_hrungnir_shop(팀원 C 가 l_c6 완료 때 켬 — l_c6 이 진행 중일 때도 서 있음: 목표가 「상점 살펴보기」라서)
//   NPC id 'hrungnir_shop' — 흐룽니르 원화(GIF)를 NPC 로 (나이트메어 NMB_NPC_ART.hrungnir_rest 와 같은 방식)
//   상점: 상급 HP 물약 3,000G · 상급 MP 물약 3,000G · 엘릭서 12,000G · 「거인의 맞바꿈」(고대 세트 무기 재료 — 다른 막 파편 2 → 원하는 막 파편 1). 장비는 팔지 않음.
//   상점 창을 처음 열면 P.flags.hl_hrungnir_shop_seen (팀원 C 의 l_c6 목표용) + questCheck()
// 맵(maps.js · 팀원 C)은 건드리지 않고, 맵에 들어설 때(hlMapEnter 감싸기) NPC 를 더하거나 뺌 — 맵은 캐시되므로 회차 · 깃발이 바뀌면 다시 뺌.
const HLS = {
  id: 'hrungnir_shop', map: 'jthub', flag: 'hl_hrungnir_shop', quest: 'l_c6',
  goods: [['hp_x', 3000], ['mp_x', 3000], ['elixir', 12000]],
  swapIn: 2, swapOut: 1,
  spots: [[52.5, 39.5], [51.5, 41.5], [53.5, 37.5], [50.5, 39.0], [54.5, 41.0], [49.5, 42.0]],   // 그뤼드 가게(47.2, 35.9) 맞은편 — 막히지 않은 첫 자리
};
Object.assign(NPCS, { hrungnir_shop: { name: '상인 흐룽니르', title: '돌 심장의 좌판', color: '#8fa6b8', hair: '#dfe8ef', beard: true, big: true } });
TALK.hrungnir_shop = [
  '어서 와라. 거인 가게다. 문이 높으니 고개 숙일 필요 없다.',
  '이 돌은 산의 심장에서 캤다. 내 심장 다음으로 단단하다.',
  '값을 깎자고? …거인은 깎는 법을 모른다. 대신 덤을 주지. 돌 하나 더.',
  '그뤼드가 손님을 다 뺏어 간다. 거인이 장사를 하면 손님이 무서워한다나. 나는 웃고 있는데.',
  '계약은 그대로다. 저 위에 가거든 불러라. 장사는 문 닫고 달려가겠다.',
  '뫼크가 매일 온다. 사지도 않고 내 심장 소리만 듣고 간다. 그것도 손님이다.',
];
if (typeof NMB_NPC_ART !== 'undefined') NMB_NPC_ART.hrungnir_shop = { art: 'hrungnir', size: 2.8, face: 'hrungnir_2' };
if (typeof NPC_FACES !== 'undefined' && !NPC_FACES.includes('hrungnir_2')) NPC_FACES.push('hrungnir_2');

function hlsOn() { return !!(P && P.mode === 'hell' && (P.flags[HLS.flag] || (P.quests[HLS.quest] && P.quests[HLS.quest].state === 'active'))); }
function hlsFace(npc) { return npc === HLS.id ? 'hrungnir_2' : null; }   // ui.js talk 가 대화창 얼굴로 씀
function hlsPlace(m) {
  if (!m || m.id !== HLS.map || !m.npcs) return;
  const i = m.npcs.findIndex(n => n.id === HLS.id);
  if (!hlsOn()) { if (i >= 0) m.npcs.splice(i, 1); return; }
  if (i >= 0) return;
  const sp = HLS.spots.find(([x, y]) => !m.isBlocked(x, y)) || HLS.spots[0];
  m.npcs.push({ id: HLS.id, x: sp[0], y: sp[1] });
}
{ const orig = hlMapEnter; hlMapEnter = function (m) { const r = orig(m); try { hlsPlace(m); } catch (e) { console.error(e); } return r; }; }
// 깃발이 맵 안에서 켜졌을 때(퀘스트 완료 직후)도 바로 서도록 — 매 프레임 가볍게 확인
{ const orig = hlTimerTick; hlTimerTick = function (dt) { if (G.map && G.map.id === HLS.map && P && P.mode === 'hell') { const has = G.map.npcs.some(n => n.id === HLS.id); if (has !== hlsOn()) hlsPlace(G.map); } return orig(dt); }; }

// ---------- 대화 선택지 (ui.js talk 가 부름) ----------
function hlsTalkOpts(npc, opts) {
  if (npc === 'hel_rest' && helShopOn()) opts.unshift({ label: '🧪 망자의 물약 단지', fn: () => helShopOpen() });
  if (npc !== HLS.id || !hlsOn()) return;
  opts.unshift({ label: '🪨 돌 심장의 좌판', fn: () => hlsOpen() });
}

// ---------- 상점 창 ----------
let hlsSrc = null;   // 맞바꿈에 내놓을 막 (null = 가장 많은 막)
function hlsShards() { const r = []; for (let a = 0; a < ACT_SET.length; a++) { const id = 'ashard_' + a; if (LOOT[id]) r.push({ a, id, name: LOOT[id].name, n: bagCount(id) }); } return r; }
function hlsSrcAct() {
  const S = hlsShards(); if (hlsSrc != null && S.some(s => s.a === hlsSrc && s.n >= HLS.swapIn)) return hlsSrc;
  let best = null; for (const s of S) if (s.n >= HLS.swapIn && (!best || s.n > best.n)) best = s; return best ? best.a : null;
}
function hlsOpen() {
  if (!P || !hlsOn()) { UI.closeModal(); return; }
  if (!P.flags.hl_hrungnir_shop_seen) { P.flags.hl_hrungnir_shop_seen = true; if (typeof questCheck === 'function') setTimeout(questCheck, 50); }
  let h = `<div style="max-height:54vh;overflow:auto">`;
  h += `<div style="margin:2px 0 6px;color:#6b4a1e;font-weight:800">💰 ${P.gold.toLocaleString()} G</div>`;
  for (const [id, pr] of HLS.goods) {
    const c = CONSUMABLES[id]; if (!c) continue;
    h += `<div class="shopi"><span class="ic">${icoImg(itemIconKey({ id }), c.icon)}</span><span class="nm">${c.name} <small>(가진 것 ${bagCount(id)})</small><small>${c.desc}</small></span><span class="pr" style="color:#8a5a10;font-weight:800">${pr.toLocaleString()} G</span>`
      + `<button class="btn sm" onclick="hlsBuy('${id}',1)">1개</button><button class="btn sm" onclick="hlsBuy('${id}',10)">10개</button></div>`;
  }
  const S = hlsShards(), src = hlsSrcAct();
  h += `<div style="margin:10px 0 4px;font-weight:800;color:#7a4a10">⚖️ 거인의 맞바꿈 <small style="font-weight:400;color:#6b5a40">— 고대 파편 ${HLS.swapIn}개 → 다른 막 고대 파편 ${HLS.swapOut}개</small></div>`;
  h += `<div style="font-size:.9em;color:#5a4a30;margin-bottom:4px">내놓을 파편: ${src == null ? '<b style="color:#b0301a">2개 이상 가진 파편이 없다</b>' : `<b>${esc(LOOT['ashard_' + src].name)}</b> (${bagCount('ashard_' + src)})`}</div>`;
  for (const s of S) {
    const canGive = s.n >= HLS.swapIn, isSrc = s.a === src, canGet = src != null && !isSrc;
    h += `<div class="shopi"><span class="ic">${icoImg(itemIconKey({ id: s.id }), LOOT[s.id].icon)}</span><span class="nm">${esc(s.name)} <small>(가진 것 ${s.n})</small></span>`
      + `<button class="btn sm"${canGive && !isSrc ? '' : ' disabled'} onclick="hlsPickSrc(${s.a})">${isSrc ? '내놓는 중' : '내놓기'}</button>`
      + `<button class="btn sm"${canGet ? '' : ' disabled'} onclick="hlsSwap(${s.a})">받기</button></div>`;
  }
  h += `</div>`;
  UI.face = 'hrungnir_2';
  UI.dialog(NPCS.hrungnir_shop.name + ' — 돌 심장의 좌판', h, [{ label: '닫기', fn: () => UI.closeModal() }]);
}
function hlsPickSrc(a) { hlsSrc = a; sfx('click'); hlsOpen(); }
function hlsBuy(id, n) {
  if (!hlsOn()) return; const g = HLS.goods.find(x => x[0] === id); if (!g) return;
  const cost = g[1] * n; if (P.gold < cost) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return; }
  if (!addStack('cons', id, n)) return;
  P.gold -= cost; sfx('coin'); toast(`🪨 ${CONSUMABLES[id].name} ${n}개 (−${cost.toLocaleString()} G)`, 'good', 1800); UI.hud(); hlsOpen();
}
function hlsSwap(to) {
  if (!hlsOn()) return; const from = hlsSrcAct(); const fid = 'ashard_' + from, tid = 'ashard_' + to;
  if (from == null || from === to || !LOOT[tid]) { sfx('nope'); return; }
  if (bagCount(fid) < HLS.swapIn) { toast(`${LOOT[fid].name}이(가) ${HLS.swapIn}개 필요하다`, 'warn'); sfx('nope'); return; }
  if (!addStack('loot', tid, HLS.swapOut)) return;
  removeStack(fid, HLS.swapIn); sfx('coin');
  toast(`⚖️ 거인의 맞바꿈: ${LOOT[fid].name} ×${HLS.swapIn} → ${LOOT[tid].name} ×${HLS.swapOut}`, 'good', 2600);
  if (bagCount(fid) < HLS.swapIn) hlsSrc = null;
  saveGame(); hlsOpen();
}

// ---------- v1.18 마왕 헬 「망자의 물약 단지」 ----------
// 헬 회차 · 「빈 옥좌」(l_g6)를 끝낸 뒤 비프로스트 끝(준비의 문 앞) · 옥좌 홀의 헬이 물약만 판다. 값 = 원래 파는 상점(잡화점 · 흐룽니르)의 1.25배
const HELS_MUL = 1.25;
const HELS_GOODS = HLS.goods.concat(['hp_l', 'hp_m', 'hp_s', 'mp_m', 'mp_s'].map(id => [id, CONSUMABLES[id].price])).map(([id, pr]) => [id, Math.ceil(pr * HELS_MUL)]);
function helShopOn() { return !!(P && P.mode === 'hell' && P.quests.l_g6 && P.quests.l_g6.state === 'done'); }
function helShopOpen() {
  if (!helShopOn()) { UI.closeModal(); return; }
  const old = $('#dialog .helshop'), top = old ? old.scrollTop : 0;
  const h = `<div style="margin-bottom:6px">망자에게는 쓸모없는 것들이다. 산 자에게는 값을 조금 더 받지.</div>
<div style="margin:2px 0 6px;color:#6b4a1e;font-weight:800">💰 ${P.gold.toLocaleString()} G</div><div class="helshop" style="max-height:48vh;overflow:auto">${HELS_GOODS.map(([id, pr]) => { const c = CONSUMABLES[id];
    return `<div class="shopi"><span class="ic">${icoImg(itemIconKey({ id }), c.icon)}</span><span class="nm">${c.name}<small>${(id === 'hp_x' || id === 'mp_x' ? c.desc.replace(/ ?[(（][^()（）]*[)）]$/, '') : c.desc)} · 가진 것 ${bagCount(id)}</small></span><span class="pr" style="color:#8a5a10;font-weight:800">${pr.toLocaleString()} G</span>${[1, 10].map(n => `<button class="btn sm" onclick="helShopBuy('${id}',${n})">${n}개</button>`).join('')}</div>`; }).join('')}</div>`;
  UI.face = 'hel_2'; UI.dialog(NPCS.hel_rest.name + ' — 망자의 물약 단지', h, [{ label: '닫기', fn: () => UI.closeModal() }]);
  $('#dialog .helshop').scrollTop = top;
}
function helShopBuy(id, n) {
  const g = helShopOn() && HELS_GOODS.find(x => x[0] === id); if (!g) return;
  const cost = g[1] * n; if (P.gold < cost) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return; }
  if (!addStack('cons', id, n)) return;
  P.gold -= cost; sfx('coin'); toast(`🧪 ${CONSUMABLES[id].name} ${n}개 (−${cost.toLocaleString()} G)`, 'good', 1800); UI.hud(); saveSoon(); helShopOpen();
}
