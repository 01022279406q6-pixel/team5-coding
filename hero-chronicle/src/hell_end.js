// v0.70 헬 회차 H5-3 이야기 ② — 시스템 (팀원 D) · 헬_기획안 5-3 · 6-3 · 3-2, 스크립트_헬 7-3 · 10-3 · 10-4
//   ① 대장장이 수르트 「무스펠의 담금질」 — 헬 · 무스펠헤임 거점 mshub · NPC id 'surtr_smith'(스크립트_헬 11-1 — 옥좌의 'surtr' 와 다른 id)
//      깃발 P.flags.hl_surtr_forge(팀원 C 가 l_e6 완료 때 켬)일 때 서 있음. l_e6 이 진행 중이어도 QUESTS.l_e6 의 의뢰 · 보고 NPC 가 surtr_smith 이면 서 있음
//      (= C 가 「대장간에서 첫 망치질 보기」 목표를 수르트에게 둔 경우). 담금질 창을 처음 열면 P.flags.hl_surtr_forge_seen + questCheck() (C 의 l_e6 목표용).
//      담금질: 고대 장비만 · 실패해도 단계가 내려가지 않음 · 비용 = 보통 강화 비용(골드 · 강화석) × 1.5 + 용암 핵 magmacore 3 · 성공률 그대로 · 신화 · 유물 이하는 수르트 대사로 거절.
//      창은 지금 강화 창(ui.js smithHtml)을 그대로 쓰고 UI.smithForge 일 때 제목 · 설명 · 비용 줄 · 버튼만 바꿈.
//   ② 「풀린 룬」 효과 (헬 회차만) — 깃발 knot_0 ~ knot_7 (C 가 켬) 수 n
//      오딘 1 · 2페이즈 시작 때 「운명의 실」 게이지 = −3 × n (시간 몫 3초 × n 유예 · 화면엔 0 — hb_odin.js odInit · odTop)
//      8개면 오딘 2페이즈 정산 때 스쿨드가 발판 8칸을 되살림 (hb_od2.js od2ForbStart 가 hlTileN() 을 읽음) + 엔딩에서 스쿨드가 직접 나옴
//   ③ 헬 엔딩 — asEnding() 을 감싸 헬 회차면: l_g8 완료(→ QUEST_DONE.l_g8 loopClear: hellClear 깃발 · 엠블럼 「베틀을 부순 자」) →
//      스크립트 10-3 ① ~ ⑤ 이야기 상자 → 헬 클리어 화면(STORY_CLEAR.final.hell · 징글 hellclear) → 「🌅 새 세계로」 → 새싹 마을 (되감기지 않음 · 회차는 헬 그대로)
//   준비의 문 잠금 · 「풀린 룬 n/8」 은 asgard.js (asGateOpen · asOpenGate)

// ---------- 풀린 룬 ----------
const HLE = { KNOTS: 8, GRACE: 3 };
function hlKnotN() { if (!P || !P.flags) return 0; let n = 0; for (let i = 0; i < HLE.KNOTS; i++) if (P.flags['knot_' + i]) n++; return n; }
function hlKnotGrace() { return isHell() ? HLE.GRACE * hlKnotN() : 0; }   // 초 (오딘 게이지 RATE 1/초 → 게이지 값과 같음)
function hlTileN() { return isHell() && hlKnotN() >= HLE.KNOTS ? OD2.REGROW_KNOT : 0; }   // v0.99 오딘 2페이즈 정산 때 스쿨드가 되살리는 발판 수 (hb_od2.js)

// ---------- ① 대장장이 수르트 「무스펠의 담금질」 ----------
const HLF = {
  id: 'surtr_smith', map: 'mshub', flag: 'hl_surtr_forge', quest: 'l_e6', mul: 1.5, core: 'magmacore', coreN: 3,
  spots: [[55.5, 46.0], [54.0, 47.5], [57.0, 44.5], [52.5, 43.0], [51.0, 44.5], [50.0, 46.0]],   // 로기 가게(47.9, 39.2) 오른쪽 아래 · 이름표가 로기와 겹치지 않게 — 막히지 않은 첫 자리
};
if (!NPCS.surtr_smith) NPCS.surtr_smith = { name: '대장장이 수르트', title: '무스펠 대장간', color: '#5a2218', hair: '#ff7a2a', beard: true, big: true };
if (!TALK.surtr_smith) TALK.surtr_smith = [   // 스크립트_헬 7-3 「대장장이 수르트 평상시 대사」
  '왔구나. 쇠를 올려라. 불은 충분하다. 세상을 태울 만큼.',
  '망치가 작다. 내 손에 맞는 망치를 에이트리에게 부탁했다. 드베르그가 거인 망치를 만든다니, 웃기는 일이다.',
  '레바테인은 저기 벽에 걸어 두었다. 가끔 혼자 운다. 내가 대답해 준다. "쉬어라"라고.',
  '로기가 손님을 뺏는다고 투덜댄다. 그래서 그 녀석에게 불 다루는 법을 하나 가르쳐 줬다. 이제 둘 다 바쁘다.',
  '저 위로 가거든 오딘에게 전해라. 수르트는 오지 않는다고. 대장간이 바쁘다고.',
];
// 그림: 옥좌의 수르트 NPC 원화(npc_surtr_*)를 그대로 — MOB_ART 키를 빌리고 그림 경로만 돌려줌
if (typeof MOB_ART !== 'undefined') for (const k of Object.keys(MOB_ART)) if (k.startsWith('npc_surtr_') && !k.startsWith('npc_surtr_smith')) MOB_ART['npc_surtr_smith_' + k.slice(10)] = MOB_ART[k];
if (typeof NPC_SPR !== 'undefined' && NPC_SPR.surtr && !NPC_SPR.surtr_smith) NPC_SPR.surtr_smith = NPC_SPR.surtr;
{ const orig = mobImg; mobImg = function (name) { return orig(name.startsWith('npc_surtr_smith_') ? 'npc_surtr_' + name.slice(16) : name); }; }

function hlfOn() {
  if (!P || P.mode !== 'hell') return false;
  if (P.flags[HLF.flag]) return true;
  const q = QUESTS[HLF.quest]; return !!(q && P.quests[HLF.quest] && P.quests[HLF.quest].state === 'active' && (q.giver === HLF.id || q.turnin === HLF.id));
}
function hlfPlace(m) {
  if (!m || m.id !== HLF.map || !m.npcs) return;
  const i = m.npcs.findIndex(n => n.id === HLF.id);
  if (!hlfOn()) { if (i >= 0 && m.npcs[i].hlf) m.npcs.splice(i, 1); return; }   // 팀원 C 가 직접 세운 수르트는 건드리지 않음
  if (i >= 0) return;
  const sp = HLF.spots.find(([x, y]) => !m.isBlocked(x, y)) || HLF.spots[0];
  m.npcs.push({ id: HLF.id, x: sp[0], y: sp[1], hlf: true });
}
{ const orig = hlMapEnter; hlMapEnter = function (m) { const r = orig(m); try { hlfPlace(m); } catch (e) { console.error(e); } return r; }; }
{ const orig = hlTimerTick; hlTimerTick = function (dt) { if (G.map && G.map.id === HLF.map && P) { const has = G.map.npcs.some(n => n.id === HLF.id); if (has !== hlfOn()) hlfPlace(G.map); } return orig(dt); }; }

function hlfTalkOpts(npc, opts) {   // ui.js talk 가 부름
  if (npc !== HLF.id || !hlfOn()) return;
  opts.unshift({ label: '🔥 무스펠의 담금질', fn: () => hlfOpen() });
}
function hlfOpen() {
  UI.closeModal(); if (!hlfOn()) return;
  if (!P.flags.hl_surtr_forge_seen) { P.flags.hl_surtr_forge_seen = true; if (typeof questCheck === 'function') setTimeout(questCheck, 50); }
  UI.smithForge = true; if (UI.opens.includes('smith')) UI.renderPanel('smith'); else UI.toggle('smith', true);
}
// 거절 (신화 · 유물 이하) — 수르트 대사. null 이면 받음
function hlfRefuse(it) {
  if (!it) return null;
  if (isMythic(it) || it.rarity >= RAR_MYTHIC) return '수르트: "이 쇠는 이미 끝까지 벼려졌다. 마지막 망치질은 신들이 했지. 내 불로는 더 오르지 않는다. 그대로 써라."';
  if (it.rarity !== RAR_ANCIENT) return '수르트: "이 쇠는 내 불에 녹아 버린다. 브론이나 에이트리에게 가져가라. 내 모루는 고대의 쇠만 받는다."';
  return null;
}
function hlfCost(it) { const c = enhCost(it); return { gold: Math.ceil(c.gold * HLF.mul), stone: Math.ceil(c.stone * HLF.mul), core: HLF.coreN }; }
function hlfCostHtml(it) { const c = hlfCost(it), have = bagCount(HLF.core); return `${c.gold.toLocaleString()} G + 💎 ${c.stone} + ${icoImg(HLF.core, LOOT[HLF.core].icon)} ${LOOT[HLF.core].name} ${c.core} <small>(가진 것 ${have})</small>`; }
function hlfSubHtml() {
  return `<div class="sub">🔥 <b>무스펠의 담금질</b> — <b>${rarName(RAR_ANCIENT, '고대')}</b> 장비만 맡길 수 있습니다. 성공률은 보통 강화와 같고, <b>실패해도 단계가 떨어지지 않습니다</b>(축복의 가루 없이). +15부터는 이곳에서도 <b>스쿨드의 보은</b>이 쌓입니다.<br>`
    + `비용: 보통 강화 비용 × ${HLF.mul} + ${icoImg(HLF.core, LOOT[HLF.core].icon)} ${LOOT[HLF.core].name} ${HLF.coreN}개 · 가진 것: 💎 ${bagCount('stone')} · ${LOOT[HLF.core].name} ${bagCount(HLF.core)} · 💰 ${P.gold.toLocaleString()} G</div><div class="smithlist">`;
}
function hlfEnhance(uid) {
  if (!hlfOn()) { UI.close('smith'); return; }
  const it = Object.values(P.equip).find(x => x && x.uid === uid) || P.bag.find(x => x.uid === uid); if (!it) return;
  const no = hlfRefuse(it); if (no) { toast(faceTag('surtr') + no, 'warn', 3200); sfx('nope'); return; }
  if (it.enh >= maxEnh(it)) return; if (it.noEnh && !P.cheat) { toast('강화할 수 없는 장비입니다', 'warn'); return; }
  if (skbFirst(it)) return;   // v0.95 스쿨드의 보은: 첫 도전 전에 설명
  const c = hlfCost(it);
  if (P.gold < c.gold) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return; }
  if (bagCount('stone') < c.stone) { toast('강화석이 부족합니다', 'warn'); sfx('nope'); return; }
  if (bagCount(HLF.core) < c.core) { toast(`${LOOT[HLF.core].name}이(가) ${c.core}개 필요하다`, 'warn'); sfx('nope'); return; }
  P.gold -= c.gold; removeStack('stone', c.stone); removeStack(HLF.core, c.core);
  const R = enhRoll(it);
  if (R.ok) { toast(R.full ? skbOkMsg(it) : `🔥 담금질 성공! ${itemLabel(it)}`, 'good', 2600); sfx('enh_ok'); skbReach(it); }
  else { toast(`🔥 담금질 실패… 수르트의 불이 쇠를 붙잡았다 (+${it.enh} 그대로)${skbFailMsg(R)}`, 'warn', 2600); sfx('enh_fail'); }
  recalc(); UI.refresh(); saveGame();
}

// ---------- ③ 헬 엔딩 · 헬 클리어 ----------
for (const f of ['loki', 'skuld', 'skuld_free', 'surtr']) if (!NPC_FACES.includes(f)) NPC_FACES.push(f);
if (!STORY_CLEAR.final.hell) STORY_CLEAR.final.hell = {   // 스크립트_헬 10-4 (story.js 는 팀원 C — C 가 거기 정의하면 그쪽을 씀)
  jingle: 'hellclear', emblem: { flag: 'emb_loop_hell', name: '베틀을 부순 자의 엠블럼' },
  face: 'loki', who: '로키', line: '내일이 와. 처음으로.',
  free: { face: 'skuld_free', who: '스쿨드', line: '네 연대기, 첫 줄은 내가 썼어.' },   // 풀린 룬 8개
  title: '🏆 헬 4회차 클리어!',
  body: '시간과 싸우며 묶인 이들과 화해하고, 무지개 다리 끝을 넘어 아스가르드에 올랐다. 운명의 베틀을 부수고 <b>오딘</b>을 쓰러뜨렸다.{emb}<br>노른들에게 실이 돌아갔다. 이번엔 되감기지 않는다 — <b>내일</b>이 온다.',
  sd: '캐릭터 · 장비 · 레벨은 그대로 남습니다. 엠블럼 <b>「베틀을 부순 자」</b>를 얻었습니다. <b>신격</b>이 열렸습니다. 연대기 석판에서 언제든 회차를 오갈 수 있습니다.',
  btn: '🌅 새 세계로',
};
const HLE_PAGES = {   // 스크립트_헬 10-3 — [이름, 초상화, 글]
  loom: [['🌅 베틀의 잔해', null, '긴눙가가프의 밑바닥, 흩어진 발판 위. 수천 년을 돌던 바퀴가 멈춘다. 날실이 하나씩 느슨해지고, 금빛 실이 오딘의 손가락에서 풀려 나간다.<br><br>실들은 바닥으로 떨어지지 않는다. 바람을 타고 위로, 위로 — 세 갈래로 나뉘어 날아간다. 하나는 이끼 낀 우물가로, 하나는 지금 이 순간으로, 하나는 아직 아무도 가 보지 않은 쪽으로.<br><br>노른 셋에게 실이 돌아간다. 우르드는 지나간 날의 실을, 베르단디는 오늘의 실을, 그리고 — 스쿨드는 내일의 실을.']],
  free: [
    ['🪢 여덟 매듭', null, '{이름}의 손에서 여덟 매듭이 한꺼번에 풀린다. 미나의 종, 리엘의 노래, 드베르그 형제의 화로, 거인의 발자국, 프레이야의 모래, 이스카의 등잔, 시그니의 등불, 발드르의 화살 — 모두 스쿨드가 내려보낸 매듭이다. 매듭은 새벽빛 실이 되어 하늘로 이어지고, 그 실을 타고 누군가 내려온다.<br><br>작은 소녀. 맨발. 손목에 오래 묶였던 자국이 붉게 남아 있다. 그 손이 — 비어 있다.'],
    ['스쿨드', 'skuld_free', '찾았다. …아니, 네가 찾은 거지. 나는 기다리기만 했어. 매듭 던지면서.'],
    ['스쿨드', 'skuld_free', '실 없는 사람. 처음부터 네 실은 없었어. 베틀이 너를 못 짰거든. 그래서 나도 너를 못 짰어. 미래를 짜는 손인데.'],
    ['스쿨드', 'skuld_free', '그러니까 — 이번엔 짜는 거 말고, 이렇게 할래.<br><br><i>스쿨드가 {이름}의 손을 잡는다. 작고 차가운 손이 천천히 따뜻해진다.</i>'],
    ['스쿨드', 'skuld_free', '내일, 같이 보자.'],
  ],
  voice: [
    ['🪢 풀린 매듭', null, '{이름}의 손에서 매듭 몇 개가 풀려 하늘로 올라간다. 하늘 저 위에서, 아주 작은 손이 그것을 받는다. 그러나 그 손은 아직 내려오지 못한다. 손목에 남은 매듭 몇 개가 아직 베틀의 잔해에 걸려 있다.'],
    ['스쿨드 (목소리)', 'skuld', '…고마워. 여기까지 와 줘서. 아직 다 안 풀렸어. 그래도 실은 내 손에 돌아왔어.'],
    ['스쿨드 (목소리)', 'skuld', '다음에 만나. 이번엔 \'다음\'이 진짜로 와. 약속해.'],
  ],
  loki: [
    ['로키', 'loki', '…끊겼네. 정말로 끊겼어.'],
    ['로키', 'loki', '들려? 바람 소리가 달라. 어제와 다른 바람이야.'],
    ['로키', 'loki', '내일이 와. 처음으로.'],
    ['로키', 'loki', '심부름 끝. 보수는… 내일 줄게. 진짜 내일에.'],
  ],
  norn: [['📜 노른의 첫 줄', null, '이끼 낀 우물가, 세계수의 첫 번째 뿌리. 세 자매가 다시 베틀이 아닌 돌판 앞에 앉는다. 우르드가 지나간 날들을 새기고, 베르단디가 오늘을 새긴다.<br><br>그리고 스쿨드가 처음으로, 내일을 새긴다. 아직 아무도 살지 않은 날의 첫 글자를.<br><br>돌판 맨 위에 제목이 적힌다 — 「영웅 연대기」.<br>실 없는 자의 이야기. 실을 끊은 자의 이야기. 그리고 이제, 내일을 사는 자의 이야기.']],
  god: [['✨ 신격', null, '새싹 마을로 돌아오는 길, {이름}의 손등에 작은 빛 하나가 켜진다. 레벨이 아니라 다른 무엇이 쌓이기 시작한다.<br><br>✨ <b>신격</b>이 열렸다.']],
};
function hlEndingPages(free) { const E = HLE_PAGES; return [].concat(E.loom, free ? E.free : E.voice, E.loki, E.norn, E.god); }
function hlEnding() {
  const S = asg(); S.clear = (S.clear || 0) + 1; S.done.as_loom = S.done.as_root = true;
  if (!S.out) P.flags.emb_as_newworld = true;
  P.flags.asClear = true; G.hlEndOut = S.out; S.cp = 'as_nest'; S.out = false;
  const free = hlKnotN() >= HLE.KNOTS; P.flags.hl_end_free = free; P.flags.hl_divinity = true;   // 신격: 다음 단계 — 지금은 「열렸다」는 깃발만
  if (questActive('l_g8')) completeQuest('l_g8');   // QUEST_DONE.l_g8 → loopClear (hellClear · 엠블럼)
  if (!P.flags.hellClear) loopClear();               // l_g8 이 없거나(제작자 모드) C 가 다른 길로 끝냈을 때
  saveGame();
  setTimeout(() => { G.storyBgm = 'ending_newworld'; nmbPages(hlEndingPages(free), () => hlShowHellClear()); }, 2600);
}
function hlShowHellClear() {
  const d0 = STORY_CLEAR.final.hell, free = hlKnotN() >= HLE.KNOTS;
  const d = Object.assign({}, d0, free && d0.free ? d0.free : {});
  const L = curLoop(), E = d.emblem || (L.emblem && { flag: L.emblem.flag, name: L.emblem.name + '의 엠블럼' });
  const emb = E && (P.flags || {})[E.flag] ? `<br>전설 엠블럼 <b>「${E.name}」</b>을 받았다.` : '';
  G.storyBgm = 'ending_newworld'; jingle(d.jingle || 'hellclear');
  UI.openClear(hlNewWorld).innerHTML = UI.clearHtml(d, d.body.replace('{emb}', emb), 'UI.closeModal();hlNewWorld()');
}
function hlNewWorld() {   // 되감기지 않음 — 회차는 헬 그대로, 새싹 마을에서
  G.ending = null; G.storyBgm = null; UI.face = null;
  toast(G.hlEndOut ? '🌅 새 세계 — 오딘을 쓰러뜨렸다' : '🌅 새 세계의 첫 장 — 한 번도 물러서지 않고 오딘을 쓰러뜨렸다', 'boss', 6000);
  loadMap('town'); saveGame();
}
{ const orig = asEnding; asEnding = function () { if (!isHell()) return orig.apply(this, arguments); return hlEnding(); }; }
{ const orig = UI.showFinalClear; UI.showFinalClear = function () { if (isHell()) return hlShowHellClear(); return orig.apply(this, arguments); }; }
