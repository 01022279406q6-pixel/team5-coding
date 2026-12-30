// ========== v0.63 나이트메어 N-3 「계약 · 이야기」 — 보스 (룬 족쇄 · 티르) · 이야기 (스크립트_나이트메어.md) ==========
// 4장 오딘의 금빛 룬 족쇄 runeFetter (6막 nidroot — 니드호그 대신 · 묶인 니드호그는 아군)
// 5장 전쟁의 신 티르 tyr (종막 eljudnir — 헬 대신 · 옥좌 뒤 사슬 묶인 헬)
// 퀘스트 ID: 바뀌는 막 보스 퀘스트는 같은 ID 그대로 (f5 = 금빛 룬 족쇄 · g2~g5 = 4천왕 협공 · 빈 선착장 · 마른 해자(nm_coop) · g6 = 맹세에 묶인 옥좌)
//   새 퀘스트: n_m0 · n_c6 · n_d6 · n_e6 · n_f6 · n_g7 (이야기 · 계약 장면) · nx_0~nx_7 (「실 끊기」 서브 8)
// 보스 대사 · 외침은 패턴을 알려 주지 않음 (스크립트 머리말 규칙)
const NMB_D2R = Math.PI / 180;
function nmbOn() { return !!(P && isNightmare() && G.map && !G.map.inf && !G.map.asgard && !G.map.showroom); }
// v0.68 헬 H5-2 ②: 룬 족쇄 헬 판 (헬_기획안 3-1) — 헬 회차 스토리에서도 6막 nidroot 는 니드호그 대신 족쇄 (티르는 나이트메어만)
function nmbRfHell() { return !!(P && typeof isHell === 'function' && isHell() && G.map && !G.map.inf && !G.map.asgard && !G.map.showroom); }
function nmbName(t) { return String(t).split('{이름}').join(esc(P.name)); }
function nmbThreads() { let n = 0; for (const k in (P && P.flags) || {}) if (k.startsWith('thr_')) n++; return n; }
function nmbDone(id) { return !!(P.quests[id] && P.quests[id].state === 'done'); }
function nmbImg(src) { const im = artImg(src); return im.complete && im.naturalWidth ? im : null; }
function nmbSay(face, txt, ms) { toast(faceTag(face) + nmbName(txt), 'boss', ms || 3200); }
function nmbFace(f) { UI.face = f && NPC_FACES.includes(f) ? f : null; }
// 이야기 상자 여러 장 [이름, 초상화, 글] → 끝나면 done()
function nmbPages(pages, done) {
  const show = i => {
    if (UI.modal && i === 0) { setTimeout(() => show(0), 700); return; }   // v0.91: Esc = 끝까지 건너뛰기 (done 은 꼭 부름)
    const [n, f, t] = pages[i]; nmbFace(f);
    UI.dialog(n, nmbName(t), [{ label: i < pages.length - 1 ? '▶' : '확인', fn: () => { if (i < pages.length - 1) show(i + 1); else { UI.closeModal(); if (done) done(); } } }], done);
  };
  show(0);
}

// ---------- 몬스터 · 소품 ----------
Object.assign(MONSTERS, {
  runeFetter: { act: 6, id: 'runeFetter', name: '오딘의 금빛 룬 족쇄', lv: 92, hp: Math.round(MONSTERS.nidhogg.hp * 1.3), bars: 360, atk: 342, def: 122, spd: 0, shape: 'slime', color: '#ffd84d', glow: '#ffe27a', size: 3.4,
    boss: true, art: 'runeFetter', face: null, loot: ['mistrune', 'mistrune', 'rune6'], aoe: 1.2, xp: Math.round(MONSTERS.nidhogg.xp * 1.1), noSpawn: true, nmN3: true },
  tyr: { act: 7, id: 'tyr', name: '전쟁의 신 티르', lv: 100, hp: MONSTERS.hel.hp, bars: 400, atk: 430, def: 150, spd: 2.5, shape: 'human', color: '#c9b37a', glow: '#ffd84d', size: 2.7,
    boss: true, art: MOB_ART && MOB_ART.tyr_base ? 'tyr' : 'hermod', artFilter: MOB_ART && MOB_ART.tyr_base ? null : 'hue-rotate(-28deg) saturate(1.5) brightness(0.92)',
    face: 'tyr', enrageFace: 'tyr_wrath', loot: ['rune7', 'soulorb', 'soulorb'], aoe: 1.2, xp: Math.round(MONSTERS.hel.xp * 1.1), noSpawn: true, nmN3: true },
  hb_nmrune: { act: 0, id: 'hb_nmrune', name: '금빛 룬', lv: 1, hp: 100, atk: 0, def: 0, spd: 0, still: true, size: 1, shape: 'slime', color: '#ffd84d', loot: [], xp: 0, noXp: true, noSpawn: true },
  hb_hlthread: { act: 0, id: 'hb_hlthread', name: '금빛 실', lv: 1, hp: 100, atk: 0, def: 0, spd: 0, still: true, size: 0.8, shape: 'slime', color: '#ffe27a', loot: [], xp: 0, noXp: true, noSpawn: true },   // v0.68 헬 룬 족쇄 25%
  hb_nmxknot: { act: 0, id: 'hb_nmxknot', name: '오딘의 실 매듭', lv: 1, hp: 100, atk: 0, def: 0, spd: 0, still: true, size: 0.9, shape: 'slime', color: '#ffd166', loot: [], xp: 0, noXp: true, noSpawn: true },
  nm_wolf: { act: 7, id: 'nm_wolf', name: '펜리르의 이빨', lv: 100, hp: 100, atk: 300, def: 60, spd: 4.2, shape: 'dog', color: '#2a2a38', glow: '#ff4d4d', size: 1.5, art: 'helhound', named: false, loot: [], xp: 0, noXp: true, noSpawn: true },
  nm_spirit: { act: 1, id: 'nm_spirit', name: '빛꽃 정령', lv: 20, hp: 100, atk: 0, def: 0, spd: 0, still: true, size: 1.1, shape: 'slime', color: '#ffe9a8', glow: '#ffe27a', art: 'pollenfae', loot: [], xp: 0, noXp: true, noSpawn: true },
});
Object.assign(LOOT, {
  nm_threadpiece: { name: '실 조각', icon: '🧵', price: 0, quest: true, desc: '누군가를 묶고 있던 금빛 실을 끊었을 때 남은 조각. 색이 빠진 실은 더 이상 베틀의 것이 아니다.' },
  nm_loompiece: { name: '실 베틀 조각', icon: '🪡', price: 0, quest: true, desc: '갈대 늪에 떨어져 있던 나무 조각. 금빛 실이 감겨 있다. 아주 작게 글씨가 새겨져 있다.' },
});
Object.assign(NPCS, {
  hrungnir_rest: { name: '서리 거인 흐룽니르', title: '돌 심장의 계약자', color: '#8fa6b8', hair: '#dfe8ef', beard: true, big: true },
  hel_rest: { name: '마왕 헬', title: '사슬이 풀린 망자의 여왕', color: '#2a2230', hair: '#e8e0d0', big: true },
  tyr_rest: { name: '전쟁의 신 티르', title: '맹세에서 풀려난 한 손의 신', color: '#c9b37a', hair: '#d9c08a', beard: true, big: true },
  ranya: { name: '라냐', title: '토르발의 딸', color: '#b0806a', hair: '#c0502e', small: true },
  bor: { name: '거인 뵈르', title: '흐룽니르의 부하', color: '#9ab0c2', hair: '#e6eef3', beard: true, big: true },
});
// NPC 를 몬스터 원화로 그림 (render.js drawNpc)
const NMB_NPC_ART = { hrungnir_rest: { art: 'hrungnir', size: 2.6, face: 'hrungnir_2' }, hel_rest: { art: 'hel', size: 2.6, face: 'hel_2' }, tyr_rest: { art: 'tyr', fb: 'hermod', size: 2.5, face: 'tyr', kneel: true },
  ranya: { art: 'npc_mina', size: 0.8 }, bor: { art: 'frostgiant', size: 1.6 } };

// ---------- 퀘스트 (새) ----------
const NX_RT = '🧵 실 조각 1 · 유물 장비 상자 1 · 경험치';
const NX_RW = (gold, xp, id) => ({ gold, xp, items: ['nxthr_' + id, 'nm_relicbox'] });
Object.assign(QUESTS, {
  n_m0: { loop: 'nightmare', main: true, auto: true, name: '[나이트메어] 세 번째 아침', giver: 'mina', turnin: 'torvald', desc: '미나와 토르발은 이 아침을 처음부터 기억한다. 연대기 석판을 살펴보고 토르발을 찾아가자.', goal: { talk: 'torvald' }, goalTxt: '석판을 살펴보고 토르발과 대화', reward: { gold: 3000, xp: 2500, items: ['hp_m', 'hp_m', 'mp_m'] } },
  n_c6: { loop: 'nightmare', main: true, auto: true, name: '[나이트메어] 돌 심장의 계약', giver: 'hrungnir_rest', desc: '쓰러진 흐룽니르가 결투장에서 기다리고 있다. 이야기를 들어 보자.', goal: { talk: 'hrungnir_rest' }, goalTxt: '돌 심장 결투장의 흐룽니르와 대화', reward: { gold: 20000, xp: 9000, items: ['nmc_stone'] } },
  n_d6: { loop: 'nightmare', main: true, auto: true, name: '[나이트메어] 베틀의 이야기', giver: 'freyja', desc: '프레이야가 오딘에 대해 아는 것을 들려주겠다고 한다.', goal: { talk: 'freyja' }, goalTxt: '여신 프레이야와 대화', reward: { gold: 30000, xp: 10000, items: [] } },
  n_e6: { loop: 'nightmare', main: true, auto: true, name: '[나이트메어] 내려놓지 못한 검', giver: 'surtr', desc: '검이 잠든 옥좌 뒤에서 수르트가 기다리고 있다.', goal: { talk: 'surtr' }, goalTxt: '옥좌 뒤의 수르트와 대화', reward: { gold: 50000, xp: 12000, items: [] } },
  n_f6: { loop: 'nightmare', main: true, auto: true, name: '[나이트메어] 망각의 계약', giver: 'nidhogg_rest', desc: '족쇄에서 풀려난 니드호그가 기다리고 있다.', goal: { talk: 'nidhogg_rest' }, goalTxt: '세 번째 뿌리의 니드호그와 대화', reward: { gold: 80000, xp: 15000, items: ['nmc_oblivion'] } },
  n_g7: { loop: 'nightmare', main: true, auto: true, name: '[나이트메어 종막] 사슬을 푸는 손', giver: 'hel_rest', desc: '티르가 쓰러지자 옥좌 뒤 헬의 사슬이 풀리고 있다.', goal: { talk: 'hel_rest' }, goalTxt: '옥좌 뒤의 마왕 헬과 대화', reward: { gold: 150000, xp: 25000, items: ['nmc_dead'] } },
  nx_0: { loop: 'nightmare', name: '[실 끊기 1] 꿈을 꾸지 않는 아이', giver: 'mina', after: 'n_m0', minLv: 3, goalTxt: '밤 · 토르발의 집 실 매듭 3 (120초)', desc: '토르발의 딸 라냐는 매일 밤 같은 꿈만 꾼다. 미나 말로는 아이 머리맡에 실이 묶여 있다고 한다. 밤에 찾아가 실 매듭 3개를 끊자. (마을 뒷길 토르발의 집 · 매듭에 다가가면 밤이 됨)', goal: { nx: true }, reward: NX_RW(6000, 3000, 'nx_0') },
  nx_1: { loop: 'nightmare', name: '[실 끊기 2] 멈춘 노래', giver: 'bard', after: 'a2', minLv: 18, goalTxt: '빛꽃 정령 3의 실 매듭 (정령은 해치지 않기)', desc: '리엘의 노래가 다시 멈췄다. 노래를 머금은 빛꽃 정령 셋이 빛꽃 들판에서 실에 묶여 있다고 한다. 정령은 해치지 말고, 묶인 실만 끊자.', goal: { nx: true }, reward: NX_RW(12000, 5000, 'nx_1') },
  nx_2: { loop: 'nightmare', name: '[실 끊기 3] 아홉 번째 망치', giver: 'nar', after: 'b4', before: 'b5', minLv: 37, goalTxt: '대장간 → 용암 강 기슭 → 둥지 문 앞 실 매듭 3', desc: '나르의 큰아버지 브로크는 실에 묶여 둥지로 끌려갔다. 그가 끌려간 길(옛 대장간 · 용암 강 기슭 · 황금 둥지 문 앞)에 실 매듭이 남아 있다고 한다. 둥지에 들어가기 전에 매듭 3개를 끊자.', goal: { nx: true }, reward: NX_RW(20000, 7000, 'nx_2') },
  nx_3: { loop: 'nightmare', name: '[실 끊기 4] 거인의 맹세', giver: 'mokk', after: 'c2', minLv: 53, goalTxt: '거인 3의 등 뒤 실 매듭 (거인을 쓰러뜨리지 않기)', desc: '흐룽니르의 부하 거인 셋이 꼭두각시처럼 산길(서리 거인의 비탈)로 내려오고 있다. 거인을 죽이지 말고, 무릎을 꿇었을 때 등에 묶인 실 매듭만 끊자.', goal: { nx: true }, reward: NX_RW(30000, 9000, 'nx_3') },
  nx_4: { loop: 'nightmare', name: '[실 끊기 5] 베틀의 소문', giver: 'freyja', after: 'n_d6', needFlag: 'nx4_solbi', minLv: 69, desc: '갈대 늪(쌍둥이 마녀의 늪)에 베틀 조각이 떨어져 있다고 한다. 조각 곁의 실 매듭을 끊고 조각 세 개를 모아 프레이야에게 가져가자.', goal: { item: 'nm_loompiece', n: 3 }, reward: NX_RW(42000, 11000, 'nx_4') },
  nx_5: { loop: 'nightmare', name: '[실 끊기 6] 내려놓은 검', giver: 'iska', after: 'e4', minLv: 82, goalTxt: '레바테인 · 스콜 협공 중 옥좌 뒤 실 매듭 2 끊고 이기기', desc: '이스카는 수르트가 검을 내려놓기를 바란다. 수르트의 옥좌에서 레바테인과 싸우는 동안 옥좌 뒤 사슬 쪽의 실 두 가닥을 끊고 이기자.', goal: { nx: true }, reward: NX_RW(56000, 13000, 'nx_5') },
  nx_6: { loop: 'nightmare', name: '[실 끊기 7] 뿌리의 족쇄', giver: 'signy', after: 'f4', before: 'f5', minLv: 90, goalTxt: '서리 안개 숲 · 얼어붙은 샘 · 안개 거인의 골짜기 족쇄 매듭', desc: '시그니는 세계수 뿌리에서 용이 우는 소리를 들었다. 뿌리 세 곳(서리 안개 숲 · 얼어붙은 샘 옆 · 안개 거인의 골짜기 끝)에 박힌 작은 족쇄를 풀자.', goal: { nx: true }, reward: NX_RW(70000, 15000, 'nx_6') },
  nx_7: { loop: 'nightmare', name: '[실 끊기 8] 한 손의 맹세', giver: 'baldr', after: 'g0', before: 'g6', minLv: 96, goalTxt: '회색 망자의 들 · 칼날 강 · 그림자 회랑 입구의 늑대 뼈 매듭', desc: '옥좌의 주인이 손을 잃은 날의 흔적이 헬헤임에 남아 있다고 한다. 회색 망자의 들 · 칼날 강 기슭 · 그림자 회랑 입구의 늑대 뼈 세 개에 감긴 맹세의 실을 끊자.', goal: { nx: true }, reward: NX_RW(90000, 17000, 'nx_7') },
});
// 대사 (수락 · 완료 · 보상 글)
// ui.js 의 QUEST_TEXT · TALK 는 이 파일보다 뒤에 정의됨 → ui.js 끝에서 nmbLateInit() 을 부름
function nmbLateInit() {
for (const k of ['hrungnir_rest', 'hel_rest', 'tyr_rest', 'ranya', 'bor']) if (!TALK[k]) TALK[k] = ['…'];
Object.assign(QUEST_TEXT, {
  n_m0: { offer: '{이름}! 또 세 번째구나. 이번엔 인사 안 해도 돼. 다 알잖아. …근데 이번엔 하나가 달라. 하늘 봐. 달이 빨개. 그리고 실이 보여. 석판한테 가 봐. 석판도 빨개졌을 거야.',
    done: '왔구먼. 미나가 자네 올 거라고 아침부터 문 앞에 서 있었네. …난 두 번을 기억하네. 한 번은 쓰러지고, 한 번은 살았지. 이번엔 내가 뭘 해 줄 차례인 것 같은데, 그게 뭔지는 모르겠군. 일단 이거라도 받게. 장작 패다 나온 건데, 자네 손의 실이랑 빛이 똑같아.', rewardText: '경험치 · 「실 끊기」 퀘스트가 열림' },
  n_c6: { offer: '', rewardText: '🤝 계약 스킬 Ctrl+1 해금 · 경험치', done: [
    '<i>결투장 한가운데, 거인이 무릎을 꿇은 채 앉아 있다. 가슴의 돌 심장에 금 하나가 가 있고, 거기서 끊어진 금빛 실 끝이 바람에 흔들린다.</i>',
    '"실을 끊어 주어 고맙다, 작은 자여."', '"나는 이 결투장에서 몇 번이나 쓰러졌는지 모른다. 쓰러지면 아침이고, 아침이면 다시 결투다. 내가 원한 결투가 한 번도 없었다."',
    '"오늘 처음으로 내 심장이 내 뜻대로 뛴다. 그 뜻을 너에게 걸겠다."', '"네가 실 끝의 손을 찾으러 간다면, 내 돌 심장을 가져가라. 네 앞을 막아 주겠다. 무너지기 전까지."',
    '<i>흐룽니르가 가슴의 돌 조각 하나를 떼어 {이름}의 손에 쥐여 준다. 차가운 돌이 손바닥 위에서 한 번, 쿵 하고 뛴다.</i>',
    '<div class="qbox">🤝 계약 — <b>흐룽니르 「돌 심장의 계약」</b> (Ctrl+1) · 나이트메어 · 헬 회차의 보스전에서 쓸 수 있다.</div>', '"필요할 때 불러라. 이번엔, 내가 원해서 싸운다."'].join('<br>') },
  n_d6: { offer: '', rewardText: '경험치', done: [
    '<i>프레이야가 황금 눈물 한 방울을 손바닥에 떨어뜨린다. 눈물이 퍼지며 장면 하나가 비친다 — 하늘 끝, 거대한 베틀. 베틀 앞에 앉은 외눈의 노인. 그 손가락마다 금빛 실이 감겨 있다.</i>',
    '"아스가르드 꼭대기, 흘리드스캴프. 오딘의 높은 자리 옆에 베틀이 있어. 원래는 노른들의 것이었지. 운명을 짜는 세 자매, 우르드 · 베르단디 · 스쿨드의 베틀."',
    '"오딘은 라그나로크를 보았어. 자기가 늑대에게 삼켜지는 끝을. 그래서 그 끝이 오기 전에 실을 되감는 거야. 세상을 통째로. 아침으로."',
    '"우리 모두가 그 실이야. 흐룽니르도, 브륀힐드도, 나도. 매번 같은 날을 살도록 짜인."',
    '"…그런데 너는 달라. 너에게는 처음부터 실이 없었어. 베틀이 짜지 못한 실. 그래서 오딘은 너를 되감아도 되감아도, 끝까지 붙잡지 못하는 거야."',
    '"베틀을 보려면 아스가르드로 가야 해. 하지만 비프로스트는 매번 무너지지. 그 길을 아는 자가 있을 거야. 헬헤임 어딘가에… 오딘이 묶어 둔 누군가가."'].join('<br>') },
  n_e6: { offer: '', rewardText: '경험치', done: '' },
  n_f6: { offer: '', rewardText: '🤝 계약 스킬 Ctrl+2 해금 · 경험치', done: [
    '<i>부서진 룬 족쇄의 조각이 얼음 위에 흩어져 금빛을 잃어 간다. 사슬 자국이 남은 목을 늘어뜨린 채, 니드호그가 처음으로 뿌리에서 입을 뗀다.</i>',
    '"또 너냐, 실 없는 자. …아니. 이번엔 \'또\'가 아니군. 처음이다. 내가 묶이지 않은 채로 너를 보는 것은."',
    '"뿌리를 갉은 건 내 굶주림이 아니었다. 저 족쇄가 내 이빨을 뿌리에 박아 넣었다. 세계수가 마르면 라그나로크가 온다고, 그러니 갉으라고. 그리고 그 날이 오기 직전에, 오딘은 모든 걸 되감았다."',
    '"지난번에 말했지. 다음번엔 말해 줄지도 모른다고. 이것이 그 말이다 — 내가 갉은 것은 뿌리가 아니라, 시간이었다."',
    '"나는 망각의 안개를 뿜는 용이다. 너에게 그 안개를 빌려주겠다. 저 위의 손이 네게 무언가를 내리칠 때, 그 손이 무엇을 하려 했는지 잊게 만들어 주지."',
    '<i>니드호그가 숨을 내쉬자 보랏빛 안개가 {이름}의 손목을 감싸고, 작은 비늘 하나가 되어 남는다.</i>',
    '<div class="qbox">🤝 계약 — <b>니드호그 「망각의 계약」</b> (Ctrl+2) · 나이트메어 · 헬 회차의 보스전에서 쓸 수 있다.</div>', '"헬헤임에 가거든, 옥좌를 보아라. 그 자리에 앉아 있는 자는 헬이 아닐 것이다."'].join('<br>') },
  n_g7: { offer: '', rewardText: '🤝 계약 스킬 Ctrl+3 해금 · 경험치 · 나이트메어 클리어', done: [
    '<i>마지막 사슬이 바닥에 떨어진다. 마왕 헬이 일어선다. 반은 산 자, 반은 망자의 얼굴. 그 얼굴이 처음으로 웃는다.</i>',
    '"네가 세 번째로 이 홀에 들어왔을 때, 나는 처음으로 적이 아니었다. 기분이 이상하군."',
    '"나는 라그나로크 날 망자의 군대를 이끌어야 하는 자다. 그렇게 짜였지. 그래서 오딘은 매번 나를 적으로 세웠고, 너는 매번 나를 쓰러뜨렸다. 이번엔 사슬로 묶어 뒤에 세워 두었군. 내가 말을 너무 많이 하니까."',
    '"망자의 여왕이 산 자에게 줄 수 있는 것은 하나뿐이다. 죽음을 조금 미뤄 주는 것."',
    '<i>헬이 {이름}의 가슴에 손을 얹는다. 한쪽 손은 따뜻하고, 한쪽 손은 차갑다.</i>',
    '<div class="qbox">🤝 계약 — <b>마왕 헬 「망자의 계약」</b> (Ctrl+3) · 나이트메어 · 헬 회차의 보스전에서 쓸 수 있다.</div>', '"한 번은 내가 너를 돌려보내 주마. 망자의 문 앞에서."'].join('<br>') },
  nx_0: { offer: '토르발 아저씨 딸 라냐 알지? 걔는 매일 밤 같은 꿈을 꿔. 고블린이 아빠를 데려가는 꿈. 근데 그건 꿈이 아니라 지난 루프야. 머리맡에 실이 묶여 있어서 그래. 매일 밤 같은 날을 다시 보게 하는 실. …끊어 줄래? 밤에 가야 보여.',
    done: '…어? 꿈이 안 와. 아무 꿈도 안 와. 그냥 깜깜해. 이거… 좋은 거지?<br><br><span class="sd">— 라냐</span>', rewardText: NX_RT },
  nx_1: { offer: '노래가 멈춘 건 제 목 탓이 아니에요. 들판의 빛꽃 정령들이 제 노래를 나눠 품고 있는데, 걔들이 실에 묶여 있어요. 노래가 나가지 못하게. 정령을 다치게 하면 노래도 다쳐요. 실만… 실만 끊어 주세요.',
    done: '<i>리엘이 숨을 고르고 노래한다.</i><br><br>"…빛이 지면 실을 따라가라, 실 끝의 손을 보아라. 손을 보았거든 놓지 마라, 다음 손을 잡아라." …새 소절이에요. 지난번엔 없던. 노래가 자라났어요.', rewardText: NX_RT },
  nx_2: { offer: '큰아버지 망령, 매번 대장간에서 둥지까지 끌려가. 길에 실 자국이 남아 있어. 매듭 세 개. 그걸 미리 끊으면… 큰아버지가 파프니르 옆에서 끝까지 망치질 안 해도 될지 몰라. 아홉 번 두드리기 전에 그만둘 수 있을지도.',
    done: '들었어? 큰아버지가 내 이름 불렀어. 이번 루프에서 처음으로. …이거 받아. 매듭 끊을 때 떨어진 거야. 큰아버지 망치 손잡이에 감겨 있던 실이랑 똑같아.', rewardText: NX_RT },
  nx_3: { offer: '형아, 그 거인 아저씨들 나 알아. 산양 몰 때 나 업어 줬어. 근데 지금은 눈이 텅 비었어. 등에 실이 붙어 있어. 아저씨들 다치게 하지 마. 실만 끊어 줘. 약속해!',
    done: '봤지? 아저씨들 돌아왔어! 이거, 뵈르 아저씨가 형아 주래. \'맹세의 값\'이래. 거인은 받은 건 꼭 갚는대.', rewardText: NX_RT },
  nx_4: { offer: '베틀 조각…! 하늘에서 떨어졌을 리 없어. 누군가 몰래 떼어 낸 거야. 늪에 남은 것들도 찾아 줘. 오딘의 베틀이 어떻게 생겼는지 알아야 해.',
    done: '<i>프레이야가 조각 셋을 맞춰 본다.</i><br><br>…북이야. 실을 꿰는 북. 그런데 이 북에 새겨진 글씨는 오딘의 룬이 아니야. 노른의 글씨야. 아주 작게. \'스쿨드\'. …누군가 베틀에서 이걸 빼내서 아래 세계로 던졌어. 도와 달라고.', rewardText: NX_RT },
  nx_5: { offer: '수르트 아저씨 손목에 실이 두 가닥 있어. 검이랑 이어져 있어. 검이 깨어나면 실이 팽팽해져서 아저씨가 검을 못 놔. 싸울 때 그 실을 끊어 줄래? 아저씨가 검 놓는 거, 한 번만 보고 싶어.',
    done: '봤어? 아저씨가 검을 놨어! 바닥에 내려놨어!<br><br><i>등잔 불꽃 속에서 투명한 실 조각이 떨어진다.</i><br><br>이거 아저씨 손목에서 떨어진 거야. 불에도 안 탔어.', rewardText: NX_RT },
  nx_6: { offer: '나 집에 갈 때 뿌리 옆을 지나가. 거기 작은 금빛 고리가 박혀 있어. 세 개. 고리가 조일 때마다 땅 밑에서 용이 울어. 아파서 우는 소리야. 나도 아파 본 적 있어서 알아. …풀어 줄래?',
    done: '용이 안 울어. 대신 노래 같은 소리를 내. 낮게.<br><br><i>시그니가 투명한 실 조각을 내민다.</i><br><br>마지막 고리에 걸려 있었어. 너 줄게. 나는 이제 집에 가는 길 알아.', rewardText: NX_RT },
  nx_7: { offer: '옥좌에 선 자의 오른손은 펜리르의 입 속에 있다. 늑대를 묶을 때, 속임수가 아니라는 증표로 손을 걸었지. 늑대는 속았고, 그는 손을 잃었다. 그날의 맹세가 실이 되어 헬헤임에 흩어졌다. 늑대 뼈 셋에 감겨. 그 실을 끊으면, 그가 든 방패가 조금은 가벼워질 것이다.',
    done: '늑대 뼈의 실이 끊겼다. 그는 손을 잃고도 맹세를 지켰다. 그 맹세의 무게가 조금 덜어졌을 게다. …이 조각을 가져가라. 맹세의 실이 끊긴 자리에서 떨어진 것이다. 아마 마지막 조각일 것이다.', rewardText: NX_RT },
});
}
// 수르트 장면은 「내려놓은 검」을 깼는지에 따라 끝이 다름 (qText 가 부를 때 채움)
const NMB_SURTR = ['<i>수르트가 잠든 레바테인 앞에 서 있다. 거인의 손이 검자루 위에서 멈춰 있다. 손목에 감긴 금빛 실이 팽팽하게 하늘로 당겨진다.</i>',
  '"나는 이 검을 내려놓으려 했다. 세 번째 루프에서야 그런 생각을 할 수 있게 되었지."',
  '"그런데 손을 펴면, 실이 당긴다. 검이 다시 내 손에 붙는다. 라그나로크의 날, 나는 이 검으로 세상을 태워야 한다고 — 그렇게 짜여 있다."',
  '"하지만 들어라. 오딘이 두려워하는 건 내 불이 아니다. 그 날 자기가 끝나는 것이다. 그래서 그 날이 오기 직전마다 모든 걸 되감는다. 나는 그 날을 한 번도 보지 못했다. 매번 직전까지만."'];
function nmbSurtrScene() {
  return NMB_SURTR.concat(nmbDone('nx_5') ? ['"…이미 두 가닥을 끊어 주었구나. 손이 가볍다. 봐라, 검을 놓을 수 있다." <br><br><i>수르트가 검을 바닥에 내려놓는다.</i><br><br>"처음이다. 이 손이 빈 것은."']
    : ['"이번엔 내 손의 실까지 끊어 주지 않겠나. 그러면 다음 루프에서는… 이 검을 너에게 맡기겠다."']).join('<br>');
}

// ---------- 바뀐 메인 퀘스트 대사 (hard.js qText 가 나이트메어면 이쪽을 씀) — offer · done 은 바꿔 쓰기, add 는 완료 끝에 한 줄 ----------
const NM_QTEXT = {
  m1: { offer: '또… 아니, 자네 눈이 그렇게 말하는군. 말랑이 열 마리. 자네한텐 일도 아니겠지만, 이 늙은이 체면 좀 세워 주게.', done: '그래, 그래. 이 마을은 자네가 지켜 왔지. 몇 번이고.' },
  m2: { add: '깃발에 금빛 실이 감겨 있었다고? 고블린들이 그런 걸 쓸 줄은 몰랐는데.' },
  m3: { add: '왕 말랑이가 없었다고요? 자리엔 금빛 실 자국만…? 그게 그롬 아저씨 투기장 쪽으로 이어져 있었다니, 이상하네요.' },
  m4: { done: '가르칠 게 없네요. 오히려 제가 배워야 할 것 같아요. 세 번을 걸은 사람에게서.' },
  m5: { offer: '그롬이네. 그런데 정찰 나간 녀석들 말이, 동굴의 왕 말랑이가 진지 쪽으로 질질 끌려가더라는군. 뭔가에 묶인 것처럼. …자네 눈엔 그게 보이나?', done: '둘 다 해치웠구먼! 그런데 그롬 녀석, 쓰러지면서 뭐라고 했다고? \'이제 좀 쉬겠다\'? …그 녀석도 지쳤던 게로군. 매번 같은 진지에서, 같은 싸움을.',
    desc: '고블린 진지의 트롤 대장 그롬. 이번에는 이끼 동굴의 왕 말랑이가 진지까지 끌려 나왔다고 한다. 둘을 모두 쓰러뜨리자. (진지 입구의 붉은 포탈)' },
  a0: { done: '세 번째 오시는 거죠? …이번엔 저도 기억이 나요. 흐릿하게. 당신이 이 다리를 건너오는 모습이 세 겹으로 겹쳐 보여요.' },
  a1: { add: '꽃 말랑이들 사이로 붉은 실 먼지가 흩날렸어요. 꽃이 그걸 먹고 사나워진 걸까요.' },
  a2: { add: '나방 여왕이 없었다고요? 날개 가루 위로 금빛 실이 끌려간 자국이… 숲 수호자의 방 쪽이에요. 묶여서, 끌려간 거예요.' },
  a3: { add: '수호자가 쓰러지며 \'드디어\'라고 했다고요. 숲도 지쳐 있었어요.' },
  a4: { offer: '에이린 단장님이 기다리고 있어요. 그리고… 나방 여왕이 전당 하늘을 떠나지 않아요. 둘이 같은 실에 매달린 것처럼.', done: '단장님이 검을 내려놓고 하늘을 올려다봤어요. 처음 보는 얼굴로요. \'보인다\'고 했대요. 당신 말이 맞았어요. 실은 위에서 내려와요.',
    desc: '빛의 전당 수련장의 요정 기사 단장 에이린. 이번에는 빛을 먹는 나방 여왕이 전당 위를 맴돌고 있다고 한다. 둘을 모두 쓰러뜨리자.' },
  b0: { done: '왔군. 화로는 데워 놨다. 세 번째로 데우면서 처음으로 왜 데우는지 알았지. 너를 기다리느라.' },
  b1: { add: '숯불이 붉은 달빛을 먹고 더 뜨거워졌어. 쇠가 이렇게 잘 녹는 날은 처음이다.' },
  b2: { add: '톱니에 감긴 실 말이다. 이번엔 나도 보이는구나. 아주 가늘게. 망치로는 안 끊어지더군.' },
  b3: { add: '골렘이 쓰러지며 \'열 번째는 다를까\'라고 했다고? …그건 형이 하던 말이다.' },
  b4: { done: '화로가 비어 있고 실 자국이 둥지 쪽으로 끌려갔다고? …형은 아직 끝나지 않은 거다. 그 실이 형을 파프니르 곁으로 데려간 거야. 매번 그랬던 거다. 우리가 몰랐을 뿐.' },
  b5: { offer: '형 브로크의 망령은 처음부터 망령이 아니었을지도 몰라. 실에 묶여 끌려 다니는 거다. 대장간에서, 둥지로, 또 대장간으로. 파프니르를 쓰러뜨리고… 형도 풀어 줘라. 부탁이다.', done: '형이… 마지막에 망치를 내려놨다고? 그리고 웃었다고? …고맙다. 정말로. 그 금 간 룬, 실이 하늘로 이어지는 걸 이제 나도 똑똑히 본다. 형을 끌고 다닌 게 저 실이다.',
    desc: '파프니르의 황금 둥지. 실에 끌려간 브로크의 망령이 둥지에서 망치를 두드리고 있다. 둘을 모두 쓰러뜨리자.' },
  c0: { done: '세 번째 발자국이군. 이번엔 발자국마다 실 자국이 겹쳐 있어. 너를 따라오는 건지, 네가 따라가는 건지.' },
  c1: { add: '말랑이들도 붉은 달 아래선 사나워지는군.' }, c2: { add: '산양 뿔에 새겨진 거인의 기억… 이번엔 실이 감긴 그림이 새겨져 있었다.' },
  c3: { add: '베르그리시가 쓰러지면서 산이 조용해졌어. 산이 숨을 쉬는 소리가 들려.' },
  c4: { add: '환술사가 없었다고? 깨진 거울마다 실이 위로 감겨 올라갔다… 진짜는 늘 위에 있다더니.' },
  c5: { offer: '흐룽니르. 매번 같은 결투를 하는 거인이지. 이번엔 환술사까지 결투장에 서 있다더군. 둘이 원해서 같이 있는 건 아닐 거다. 같은 줄에 걸린 사냥감이 서로 원해서 붙어 있진 않으니까.', done: '…흐룽니르가 고맙다고 했다고? 그 거인이? 사냥꾼으로 오래 살았지만, 덫에서 풀려난 짐승이 고맙다고 하는 건 처음 듣는군. 가 봐. 결투장에서 너를 기다린다더라.',
    desc: '흐룽니르의 돌 심장 결투장. 우트가르드의 환술사가 결투장까지 끌려 와 있다고 한다. 둘을 모두 쓰러뜨리자.' },
  d0: { done: '스카디의 편지로군. 이번엔 첫 줄이 다르다. \'흐룽니르가 웃었다.\' …그 거인이?' },
  d1: { add: '들판이 금빛이 아니라 붉은 빛이야. 달빛이 보리를 물들였어.' }, d2: { add: '꿀 방울 속에 가는 실이 들어 있네. 꿀벌들도 묶여 있었던 걸까.' },
  d3: { add: '힐디스빈이 굴에 없었다고? 바닥에 발굽으로 버틴 자국이 실 따라 길게… 그 아이, 끌려가는 걸 끝까지 버텼던 거야.' },
  d4: { add: '쌍둥이가 처음으로 서로 \'먼저 쓰러져\'라고 싸우지 않았대. 둘 다 지쳤던 거야.' },
  d5: { offer: '브륀힐드. 그리고… 내 힐디스빈이 구름 결투장에 있어. 그 아이가 거기 올라갈 리 없는데. 둘 다 같은 실에 매달려 있어. 힐디스빈은 다치게 하고 싶지 않지만… 실을 끊으려면 어쩔 수 없겠지.', done: '힐디스빈이 돌아왔어. 내 손에 코를 비비면서. …{이름}, 이제 말해야겠어. 오딘의 손가락에 감긴 실, 내가 본 적이 있다고 했지? 잘못 본 게 아니었어. 따라와. 보여 줄 게 있어.',
    desc: '발키리의 구름 결투장. 황금 멧돼지 힐디스빈이 결투장까지 끌려 올라왔다고 한다. 둘을 모두 쓰러뜨리자.' },
  e0: { done: '프레이야가 보낸 자. 아니, 이제는 여러 자가 보낸 자로군. 네 뒤에 실이 여러 가닥 늘어져 있어. 끊긴 실들이.' },
  e1: { add: '협곡의 용암이 실 모양으로 흘러. 처음 보는 흐름이야.' }, e2: { add: '불씨를 모았구나. 이스카의 등잔에서 떨어진 건 없지? …다행이다.' },
  e3: { add: '스콜이 없었다고? 바위에 물어뜯긴 실 조각만 남았구나. 늑대가 먼저 알고 버텼던 거야.' },
  e4: { add: '스바르트오름이 굴로 들어가며 \'이제 나오지 않겠다\'고 했다고? 그 뱀도 쉬고 싶었던 거야.' },
  e5: { offer: '수르트가 검을 내려놓으려 하고 있어. 하지만 검은 스스로 깨어나고, 스콜까지 옥좌로 끌려왔어. 검을 잠재우면… 이번엔 수르트가 검을 놓을 수 있을지도 몰라. 이스카도 그렇게 믿고 있어.', done: '검이 잠들었구나. 수르트가… 수르트가 옥좌에서 내려왔어. 가 봐. 너에게 할 말이 있대.',
    desc: '수르트의 옥좌. 불꽃 늑대 스콜이 옥좌까지 끌려와 검 곁을 맴돌고 있다고 한다. 둘을 모두 쓰러뜨리자.' },
  f0: { done: '세 번째 손님. 이번엔 장부 말고 다른 걸 적겠다. \'실을 끊는 자, 건너감.\'' },
  f1: { add: '서리 말랑이들이 붉게 얼었다. 망자들도 그 빛을 무서워해.' }, f2: { add: '얼음 속 금빛 실이 이번엔 움직였다고? 살아 있는 것처럼. …얼음 속에서도 당겨지는 실이라니.' },
  f3: { add: '흐베라가 쓰러지며 \'같은 물이 아니게 되었다\'고 했다지. 샘이 처음으로 흐른 게다.' },
  f4: { add: '무르크의 분신 중 하나가 너에게 \'용을 풀어 줘\'라고 했다고? 안개는 오래된 기억을 머금는다. 그리고 가끔은 부탁도.' },
  f5: { name: '[나이트메어] 금빛 룬 족쇄', goal: '세 번째 뿌리의 「오딘의 금빛 룬 족쇄」 부수기', desc: '세 번째 뿌리의 용 니드호그는 금빛 룬 족쇄에 묶여 있다고 한다. 족쇄를 부수자.',
    offer: '세 번째 뿌리에 가거라. 이번엔 용과 싸우러 가는 게 아니다. 사슬 소리를 들었으니 알겠지. 용을 묶은 것이 있다. 금빛 룬이 일곱 개, 고리처럼 떠 있다더군. …네가 노말 루프에서 모았던 그 룬들과 같은 모양으로.',
    done: '족쇄가 부서지는 소리가 나루까지 들렸다. 그리고 용의 울음이… 처음으로 웃음처럼 들렸어. 가 봐라. 용이 너를 부른다.' },
  g0: { offer: '굘 다리를 건너왔구나. 이번엔 너를 맞이할 전령이 없다. 대신 내가 맞이하지. 헬의 성은 열려 있지만, 옥좌까지 가는 길에 넷이 서 있다. 이번엔… 둘씩.', done: '나와 이야기를 오래 해도 아무도 말리지 않는구나. 좋은 루프다.' },
  g1: { add: '창병들 투구에 실이 감겨 있었다지. 망자까지 묶어 두다니, 꼼꼼한 손이다.' },
  g2: { name: '[나이트메어 종막] 사슬과 손톱', desc: '가름의 굴에 나글파르의 선장 흐림이 끌려와 있다고 한다. 둘을 모두 쓰러뜨리자.',
    offer: '가름의 굴에 손톱 더미가 쌓였다더군. 나글파르의 선장이 배를 두고 굴까지 끌려왔다. 사냥개와 선장, 둘 다 묶인 자들이다.', done: '둘이 쓰러지며 같은 말을 했다고? \'이제 가도 되느냐\'고. …가도 된다. 그렇게 말해 줄 자가 없었을 뿐이다.' },
  g3: { name: '[나이트메어 종막] 빈 선착장', desc: '선장이 떠난 나글파르 선착장. 빈 배가 금빛 실로 부두에 묶여 있다고 한다. 실을 끊자.',
    offer: '선장이 없는 배가 아직 부두에 묶여 있다. 라그나로크의 날 떠나도록 짜인 배다. 실을 끊어 두어라. 그 배가 다시는 같은 날에 뜨지 않도록.', done: '배가 가라앉았다. 이번 라그나로크에는 나글파르가 없다. …베틀이 계산에 없던 실 하나를 잃었구나.' },
  g4: { name: '[나이트메어 종막] 그림자와 뱀', desc: '그림자 회랑 바닥 아래로 세계뱀 요르문간드가 들어왔다고 한다. 헬의 그림자와 요르문간드를 모두 쓰러뜨리자.',
    offer: '회랑의 그림자는 헬의 그림자다. 그런데 헬은 옥좌 뒤에 묶여 있지. 주인 없는 그림자가 회랑에 남아, 이번엔 세계뱀까지 불러들였다. 해자가 비었다더군.', done: '그림자가 쓰러지며 옥좌 쪽을 돌아봤다고? 주인에게 돌아가고 싶었던 게다. 이제 해자를 건너라.' },
  g5: { name: '[나이트메어 종막] 마른 해자', desc: '세계뱀이 떠난 해자가 말라 있다. 해자를 건너 옥좌 문 앞으로 가자.',
    offer: '해자가 말랐다. 독이 빠진 바닥을 건너 옥좌 문 앞에 서 보아라. 문 너머에서 무엇이 기다리는지 귀를 기울이고.',
    done: '문 너머의 자는 펜리르를 묶을 때 손을 걸었던 신이다. 맹세를 지키느라 손을 잃은 자. 오딘이 그 맹세로 그를 묶었다. …칼로 끊을 수 있는 실이 아닐지도 모른다. 그래도 가라.' },
  g6: { name: '[나이트메어 종막] 맹세에 묶인 옥좌', goal: '헬의 옥좌에서 전쟁의 신 티르 쓰러뜨리기', desc: '헬의 옥좌에 오딘의 실에 묶인 전쟁의 신 티르가 서 있다. 티르를 쓰러뜨리자.',
    offer: '옥좌 문이 열려 있다. 그 안의 자는 헬이 아니다. 맹세에 묶인 신이다. …가라. 이번엔 쓰러뜨리는 것이 풀어 주는 길이다.' },
};
// 나이트메어 퀘스트 이름 · 목표 · 설명 (퀘스트 창 · 대화 창)
function nmbQName(id) { const N = isNightmare() && NM_QTEXT[id]; return N && N.name ? N.name : QUESTS[id].name; }
function nmbDesc(id) { const N = isNightmare() && NM_QTEXT[id]; return N && N.desc ? N.desc : null; }
function nmbGoalText(q) {
  if (!isNightmare()) return null;
  const id = Object.keys(QUESTS).find(k => QUESTS[k] === q); const N = id && NM_QTEXT[id];
  if (N && N.goal) return N.goal;
  return null;
}

// ---------- NPC 평상시 대사 (나이트메어: 노말 목록 + 이쪽) ----------
const NM_TALK = {
  stone: ['세 줄의 룬 아래에 처음 보는 글귀가 떠오른다. "적이었던 자의 손을 잡아라. 실은 혼자서 끊을 수 없다."', '석판 표면에 붉은 달이 비친다. 하늘을 올려다보면, 달은 없다.', '<i>석판에 손을 대자 두 목소리가 겹쳐 들린다.</i><br><br>"오딘께서는 이미 다음 실을—"<br>"…나를 적으로 만나지 마라."'],
  chief: ['저 붉은 달… 낮에 뜨는 달이라니. 우리 할아버지의 할아버지도 이런 건 못 보셨을 걸세.', '자네가 오기 전에 이미 자네가 올 줄 알았네. 미나가 그러더군. 세 번째라고.'],
  merchant: ['미나가 이번엔 물약 값을 미리 깎아 주래요. "세 번째 손님한테는 그래야 한다"나요. …뭐, 깎아 드릴게요.', '밤마다 우리 애가 같은 꿈 얘기를 해요. 실이 하늘에서 내려온대요.'],
  smith: ['이번엔 몇 번째 망치질인지 세는 걸 그만뒀어. 세면 셀수록 같은 숫자가 나오거든.'],
  trainer: ['당신 몸의 기술이 또 깊어졌네요. 세 번을 살면 이렇게 되는 건가요?'],
  mina: ['{이름}! 또 세 번째구나. 이번엔 나도 하나도 안 잊어버렸어. 토르발 아저씨도!', '하늘에 붉은 달 보여? 그거 달 아니야. 실 뭉치야. 누가 엄청 크게 감아 놨어.', '그롬 아저씨 몸에 금빛 실이 감겨 있는 거 봤어? …나만 보이는 줄 알았는데.'],
  torvald: ['이번엔 장작을 미리 다 패 놨네. 저녁에 뒷길에 안 나가려고. 두 번 살아 보니 알겠더군.', '자네가 지난번에 날 살렸지. 그 전엔 내가 쓰러졌고. …둘 다 기억나는 게 이상하지 않나?', '우리 딸아이가 요즘 잠을 못 자. 같은 꿈만 꾼다고. 미나한테 물어봐 주게.'],
  elara: ['리오스의 빛이 붉게 물들었어요. 달빛 때문이에요. 이 숲이 이렇게 아파 보인 적은 없어요.', '에이린 단장님 어깨에 실이 감겨 있대요. 저는 안 보여요. 당신은요?'],
  fio: ['오늘 진열대는 당신 손이 가는 순서대로 놨어요. 세 번이나 보니까 외워지더라고요.'],
  bard: ['「빛이 지는 날」의 마지막 소절, 지난번엔 끝까지 불렀어요. 그런데 오늘 아침… 다시 목이 막혀요.', '"실을 따라가라, 실 끝의 손을 보아라." 그 소절이 목에 걸려 나오지 않아요. 누가 붙잡고 있는 것처럼.'],
  eitri: ['형 브로크가 또 대장간에 나타났다더군. 망령이 된 줄로만 알았는데… 이번엔 형 목에 실이 감겨 있었다지.', '그 금 간 룬, 이번엔 금이 더 벌어졌어. 위에서 당기는 힘이 세졌다는 뜻이다.'],
  dvalin: ['파프니르의 둥지에 망치 소리가 나. 용이 망치질을 할 리는 없고… 뭐가 끌려가 있는 게야.'],
  nar: ['아버지 투구 봐! 아직 안 녹았어. 이번 아침에도 내 방에 있었어. 기억이 이긴 거야.', '근데 브로크 큰아버지 망령이 또 나왔대. 이번엔 쇠사슬 대신 실이래. 망치가 실에 묶여 있대.'],
  skadi: ['사냥꾼은 덫을 보면 덫 놓은 놈을 찾지. 이번 겨울엔 덫이 하늘에 있어.', '흐룽니르가 결투장에서 매일 같은 시간에 울부짖어. 사냥감이 아니라 덫에 걸린 짐승의 소리야.'],
  grid: ['눈보라가 붉어. 피의 달 때문이래. 거인 날씨도 이런 건 처음이야.'],
  mokk: ['형아! 나 첫 사냥 했던 거 기억나! 이번엔 늑대가 나 보고 도망갔어.', '산 위에서 거인 아저씨 셋이 이상하게 걸어 내려왔어. 꼭두각시처럼. 무서워.'],
  freyja: ['이번 아침엔 울지 않았어. 대신 아주 오래 하늘을 봤지. 저 붉은 달… 베틀에서 떨어진 실 뭉치 같아.', '오딘은 약속을 지키지 않아. 세 번을 살고 나서야 그걸 말할 수 있게 됐어.'],
  njord: ['파도가 다시 달라졌어. 붉은 파도야. 바다가 화가 났나 봐.'],
  solbi: ['프레이야 언니 이번엔 안 울어. 근데 밤마다 늪 쪽을 봐. 거기 뭐가 있대.', '늪에 베틀 조각이 떠 있대. 큰 고양이가 그걸 물어 왔어!'],
  sinmara: ['수르트가 깨어 있어. 이번엔 옥좌 뒤에서 검을 노려보고만 있지. 내려놓고 싶은데 손이 말을 안 듣는대.', '불은 같은 춤을 추지 않아. 그런데 이 성채의 불은 붉은 달 아래서 실처럼 꼬여 타.'],
  logi: ['불꽃 상점! 오늘은 농담 없어요. 세 번째 손님 앞에서 같은 농담 하면 창피하잖아요.'],
  iska: ['내 등잔 안 꺼졌어. 이번 아침에도 타고 있어! 근데 수르트 아저씨 손에 실이 감겨 있어.', '아저씨가 검을 놓으려고 하면 실이 확 당겨져. 내가 봤어. 무서웠어.'],
  modgudr: ['장부에 네 이름이 세 번 적혀 있다. 세 번째 글씨는… 붉구나.', '세 번째 뿌리에서 들리는 소리가 달라졌다. 갉는 소리가 아니라 사슬 소리야.'],
  frosti: ['창문 서리가 실 무늬로 앉았어. 금빛 실. 서리가 금빛일 수가 있나?'],
  signy: ['나 이번에도 집에 갔어. 엄마 냄새 기억나. 다리 건너는 거 안 무서워!', '세계수 뿌리에 작은 사슬이 세 개 있어. 용이 울어. 아파서 우는 소리야.'],
  baldr: ['이번엔 전령이 오지 않았다. 헬그린드가 조용하구나. 나팔 소리 없는 아침은 처음이다.', '옥좌의 주인이 바뀌었다. 헬은 옥좌 뒤에 있다. 앉아 있는 자는… 한 손밖에 없더군.', '겨우살이 화살이 날아온 각도를 따라가면 높은 곳에 닿는다. 이번엔 그곳까지 가는 길이 보일 것이다.'],
  grima: ['숨 쉬는 손님, 세 번째구먼. 망자들이 수군거려. 옥좌에 맹세의 신이 앉았다고.'],
  hrungnir_rest: ['심장이 내 박자로 뛴다. 처음 듣는 소리다.', '실 끝의 손을 보거든 내 몫도 한 번 쳐 다오.'],
  nidhogg_rest: ['뿌리가 달지 않다. 처음 알았다. 원래는 쓴 맛이었구나.', '옥좌의 주인을 조심해라. 그는 맹세에 묶인 자다.'],
  hel_rest: ['비프로스트 끝으로 가자. 니드호그도 오겠다더군.', '나는 기억하겠다. 이번엔 약속할 수 있다.'],
  tyr_rest: ['나는 너와 함께 가지 않는다. 하지만 길은 알려 주었다.', '이 손으로 지킬 수 있는 맹세가 하나는 남았다.'],
  ranya: ['또 그 꿈이야… 아빠…'], bor: ['…뫼크? 여기가 어디냐. 꿈을 꾼 것 같다. 아주 긴, 같은 꿈을.'],
};
// 나이트메어 클리어 뒤 새싹 마을 (스크립트 10-4)
const NM_CLEAR_TALK = {
  mina: ['{이름}! 하늘에서 누가 불렀지? 나도 들었어. 여자애 목소리. \'찾아 줘\'래. …우리가 찾으러 가는 거지?'],
  chief: ['자네 손에 그거, 밧줄인가? 아무 색도 없는 밧줄이라니. 그래도 단단해 보이는구먼.'],
  torvald: ['라냐가 오늘 아침 처음으로 꿈 얘기를 했네. 무지개 다리 끝에서 누가 손을 흔들더래. 자네였다더군.'],
  stone: ['룬이 네 줄 빛난다. 네 번째 줄은 아무 색도 없다 — 「실을 끊는 자」.'],
};
// 「실 끊기」를 끝낸 뒤 먼저 하는 말
const NM_AFTER = { torvald: ['nx_0', '라냐가 처음으로 푹 잤네. 아무 꿈도 안 꾸고. 아비가 돼서 이걸 처음 보는군. …자네 손에 그거, 매듭에서 떨어진 건가? 투명하구먼. 아무 색도 없는 실이라니.'],
  mokk: ['nx_3', '봤지? 아저씨들 돌아왔어! 이거, 뵈르 아저씨가 형아 주래. \'맹세의 값\'이래. 거인은 받은 건 꼭 갚는대.'],
  solbi: ['nx_4', '언니가 웃었어! 고양이도 칭찬받았어. 이거, 북에 감겨 있던 실이래. 너 주래.'] };
function nmbLines(npc) {
  if (!P || !isNightmare()) return null;
  if (P.flags.nightmareClear && NM_CLEAR_TALK[npc]) return NM_CLEAR_TALK[npc].map(nmbName);
  const a = NM_AFTER[npc]; if (a && nmbDone(a[0]) && Math.random() < 0.6) return [nmbName(a[1])];
  const add = NM_TALK[npc]; if (!add) return null;
  return (npc === 'stone' ? [] : (TALK[npc] || [])).concat(add).map(nmbName);
}

// ---------- 보스방 입장 · 분노 · 패배 대사 (나이트메어) ----------
// enter: 입장 (얼굴 · 글) · partner: 협공 짝 등장 · rage: 짝이 먼저 쓰러져 분노 · self: 스스로 분노 · die: 패배
const NM_BOSS = {
  grom: { enter: [null, '그롬: "헬 님의 선봉… 크윽, 또 그 말이 먼저 나오는군. 너, 세 번째지? …이 실, 네 눈에도 보이냐."'], self: '그롬: "몸이 멋대로 움직인다. 이 실이… 멈추질 않는다!"', rage: '그롬: "말랑이를… 그 녀석은 그냥 끌려온 거다! 크아아!"', die: '그롬: "…끊어졌다. 몸이 가벼워. 이제 좀… 쉬겠다. 다음 아침엔, 진지에서 낮잠이나 자고 있겠지."' },
  kingSlime: { partner: '동굴의 왕 말랑이가 금빛 실에 끌려 진지 안으로 굴러 들어왔다…', rage: '왕 말랑이가 부르르 떨며 붉게 물든다…' },
  elfCaptain: { enter: ['elfCaptain_1', '에이린: "멈춰라, 침입자. …아니. 너도 실이 보이느냐? 내 어깨에서 하늘로 이어진, 이 금빛 실이."'], self: '에이린: "세 번째다. 세 번째로 이 검을 든다. 내 뜻이 아니다!"', rage: '에이린: "여왕은 굶주렸을 뿐이다. 묶여서! …그런데 왜 내 검은 멈추지 않지!"', die: '에이린: "…검이 가볍다. 실이 끊어졌구나. 실 없는 자여, 아니, 실을 끊는 자여. 이 실 끝에 누가 있는지 알게 되면, 나에게도 알려 다오."' },
  mothQueen: { partner: '빛을 먹는 나방 여왕이 금빛 실에 매달려 전당 위로 내려온다…', rage: '나방 여왕의 날개가 붉게 타오른다… 빛을, 더 많은 빛을…' },
  fafnir: { enter: [null, '파프니르: "내 황금… 내 것이다. 이 둥지도, 이 망치 소리도. …망치 소리? 누가 내 둥지에서 망치를 두드리지?"'], self: '파프니르: "탐욕이 아니다. 이건 실이 시키는 굶주림이다. 그래도… 내 것이다!"', rage: '파프니르: "망치 소리가 멎었다. 조용하군. …내 황금도 조용하다. 다 가져가 보아라!"', die: '파프니르: "황금이… 식는다. 나를 이 둥지에 붙박은 실도. 실 끊는 자여, 저 위에 가거든 물어봐라. 누가 처음 내 눈에 황금을 넣었는지."' },
  brokk: { partner: '브로크: "…아홉 번… 두드려라, 실이 말한다… 두드려라…"', rage: '브로크: "용이 쓰러졌다… 그래도 망치가 멈추지 않는다… 에이트리…"', die: '브로크: "망치가… 손에서 떨어진다. 이렇게 가벼운 거였나. 에이트리에게 전해 다오. 마지막 칼은 네가 벼리라고."', leave: '브로크: "…나르의 목소리가 들렸다. 열 번째는 두드리지 않겠다."' },
  hrungnir: { enter: ['hrungnir_1', '흐룽니르: "또 결투인가. …네 눈. 내 몸의 실을 보고 있군. 그렇다면 알겠지. 이건 내 결투가 아니다."'], self: '흐룽니르: "실이 내 심장을 쥐어짠다… 멈춰라, 멈춰 다오!"', rage: '흐룽니르: "환술사도 끌려온 자였다. 이 실이 우리를 한 줄에 꿰었구나!"', die: '흐룽니르: "…끊어졌다. 심장이 조용하다. 실을 끊어 주어… 고맙다."' },
  illusionist: { partner: '환술사: "진짜는 어디에 있을까? …나도 모른다. 이번엔 정말로."', rage: '환술사: "거인이 쓰러졌다. 그럼 나는 무엇을 보여 줘야 하지? 아무도 시키지 않는데."', die: '환술사: "보이는 것을 믿지 마라… 그 말은 이제 거두겠다. 네가 본 실은 진짜다."' },
  brynhild: { enter: ['brynhild_1', '브륀힐드: "심판받을 자여. …세 번째로 너를 심판하는구나. 이번엔 알겠다. 심판받는 건 너가 아니라 나다."'], self: '브륀힐드: "맹세가 나를 놓아주지 않는다… 아니, 맹세를 쥔 손이 놓아주지 않는 거다!"', rage: '브륀힐드: "여신의 짐승까지 끌어와 나와 묶다니. 오딘이시여, 이것도 맹세입니까!"', die: '브륀힐드: "…창이 가볍다. 발키리는 원래 전사를 고르는 자다. 오늘은 내가 너를 고르겠다. 실 끝까지 가라."' },
  hildisvini: { partner: '황금 멧돼지 힐디스빈이 금빛 실에 끌려 구름 계단을 뛰어오른다…', rage: '힐디스빈이 거칠게 콧김을 뿜는다. 금빛 갈기가 곤두선다' },
  laevateinn: { enter: ['surtr', '옥좌 뒤에서 수르트가 손을 뻗는다. 그러나 검은 그 손을 거부하고 스스로 불타오른다…'], self: '수르트 (옥좌 뒤에서): "멈춰라, 검이여! …내 뜻이 아니다, 이건 내 뜻이 아니야!"', rage: '레바테인이 비명처럼 울린다… 수르트의 사슬이 덜컹거린다!', die: '검의 불꽃이 잦아든다. 옥좌 뒤에서 거인의 긴 한숨이 들린다' },
  skoll: { partner: '스콜: "해를 쫓으라는데… 해는 저 위에 없다. 실만 있다!"', rage: '스콜: "검이 잠들었다. 그런데 왜 나는 아직도 달리는 거냐!"', die: '스콜: "…멈췄다. 해를 쫓지 않아도 되는구나. 하티에게 전해라. 형은 쉬었다고."' },
  garm: { enter: [null, '가름: "사슬이… 둘이 아니라 셋이구나. 하나는 금빛이다. 몇 번째 너냐."'] },
  helshadow: { enter: [null, '헬의 그림자: "나는 네가 지난번에 했던 그대로 한다. …그런데 내 주인은 어디 있지? 옥좌 뒤에서 사슬 소리가 난다."'] },
  runeFetter: { enter: ['nidhogg', '세 번째 뿌리. 사슬에 묶인 니드호그 앞에서 금빛 룬 일곱 개가 천천히 돌고 있다'] },
  tyr: { enter: ['tyr', '⚔️ 전쟁의 신 티르: "맹세의 신 티르가 맹세를 지킨다. 칼을 들어라."'] },
};
function nmBossMsg(m) {
  if (!m.inf && nmbQuiet(m.id)) return [null, NMB_QUIET[m.id][1]];
  if (nmbRfHell() && m.id === 'nidroot' && m.bossRoom) return [null, RF_HELL_TXT.enter];   // v0.68 헬 (스크립트_헬 8-5)
  if (!nmbOn() || !m.uniques || !m.bossRoom) return null;
  for (const u of m.uniques) { const B = NM_BOSS[nmbSwap(m, u.type)]; if (B && B.enter) return [B.enter[0], (/["“「]/.test(B.enter[1]) && !B.enter[1].startsWith('⚔️') ? '⚔️ ' : '') + B.enter[1]]; }
  return null;
}
// 스스로 분노 대사 (game.js loopMon 이 부름)
function nmbEnrageMsg(type) { const B = NM_BOSS[type]; return B && B.self ? B.self : null; }
// 협공 짝이 먼저 쓰러져 남은 쪽이 분노할 때의 대사 (nm_coop.js nmPairBreak 가 부르면 씀 — 없으면 기존 문구)
function nmbPairRage(o) { const B = isNightmare() && NM_BOSS[o.type]; return B && B.rage ? B.rage : null; }

// ---------- 6막 니드호그 · 종막 헬 대신 (loadMap 유니크 줄) ----------
function nmbSwap(m, type) { if (m.id === 'nidroot' && type === 'nidhogg' && (nmbOn() || nmbRfHell())) return 'runeFetter'; if (!nmbOn()) return type; if (m.id === 'eljudnir' && type === 'hel') return 'tyr'; return type; }
// v1.11 이야기 퀘스트(n_c6 · n_e6 · n_f6)로 쓰러뜨린 상대와 이야기하러 온 동안에는 보스방을 비워 둠 (헬의 hsQuiet 와 같은 방식 — 다시 싸워야 나갈 수 있던 문제)
const NMB_QUIET = { hrungnir: ['n_c6', '🪨 결투장 한가운데, 흐룽니르가 앉아 가슴의 돌 심장을 두드린다. 쿵.'], surtthrone: ['n_e6', '🔥 검이 잠든 옥좌 뒤에서 거인의 긴 한숨이 들린다.'], nidroot: ['n_f6', '🌿 땅 밑에서 긴 숨소리가 올라온다.'] };
function nmbQuiet(id) { const Q = NMB_QUIET[id]; return !!(Q && isNightmare() && questActive(Q[0])); }
{ const orig = actBossOf; actBossOf = function (id) { return nmbQuiet(id) ? null : orig(id); }; }
function nmbSkipUnique(m, u) {
  if (nmbQuiet(m.id)) return true;
  const t = nmbSwap(m, u.type); if (t === u.type) return false;
  const mob = spawnMob(t, u.x, u.y, null, false); mob.unique = true; mob.nmcBoss = true; return true;
}
function nmbKillType(mob) { if (mob.type === 'runeFetter' && P && P.mode === 'hell') return 'nidhogg';   // v0.68 헬: 족쇄 = 6막 처치 (l_f5 는 H5-3)
  if (!isNightmare()) return mob.type; return mob.type === 'runeFetter' ? 'nidhogg' : mob.type === 'tyr' ? 'hel' : mob.type; }
// 주는 피해 배율 (damageMob)
function nmbDmgMul(mob, opts) {
  if (mob.type === 'runeFetter' && mob.nmF) return 1 + 0.15 * mob.nmF.chains;
  if (mob.type === 'tyr' && mob.nmT) {
    const T = mob.nmT; let k = 1;
    if (T.ph === 1) { let da = Math.atan2(PS.y - mob.y, PS.x - mob.x) - mob.face; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 60 * NMB_D2R) { k *= nmbDone('nx_7') ? 0.75 : 0.5; if (!(T.blockTxt > 0)) { T.blockTxt = 0.6; addText(mob.x, mob.y - 1.4, '방패', '#ffe27a'); } } }
    if (T.broke > 0) k *= 1.5;
    return k;
  }
  return 1;
}

// ========== 4장 오딘의 금빛 룬 족쇄 ==========
const RF = { R: 5.2, ROT: 0.16, RING_CD: 20, RING_GAP: 0.5, RING_WARN: 1.2, RING_R: 2.4, RING_DMG: 0.2, WHIP: [4, 6], WHIP_WARN: 0.8, WHIP_DMG: 0.15, WHIP_LEN: 15, WHIP_W: 1.5,
  SQ_CD: 60, SQ_CD2: 45, SQ_T: 8, SQ_R0: 14, SQ_R1: 6, SQ_DMG: 0.1, RUNE_HP: 0.03, BREATH: 20, BREATH_DMG: 0.02, MELT_T: 8, MELT_LEN: 15, MELT_ARC: 50, REBIND_T: 3 };
// v0.68 헬 판 (헬_기획안 3-1): 일곱 룬 0.42초 · 죄어듦 50초(50% 아래 38초) · 오딘의 실(매듭) 없음 · 50% 다시 묶기 없음(공통 되감기가 대신 — 되감길 때 깬 룬 하나가 돌아옴)
//   25% 한 번만 「금빛 실」 3초 (HP = 족쇄 최대 HP 1%) — 끊으면 실패(하드 기믹 성공 +15% 계약 게이지), 못 끊으면 깬 룬 하나가 되살아남 · 니드호그 브레스 그대로 · 제한 시간 3분(HELL_TIME)
//   「사슬 하나 미리 끊김」(nx_6 보상)은 헬에 없음. HP 배율은 hell_boss.js HELL_BOSS_HP.runeFetter
const RF_HELL = { RING_GAP: 0.42, SQ_CD: 50, SQ_CD2: 38, TH_AT: 0.25, TH_T: 3, TH_HP: 0.01 };
const RF_HELL_TXT = {
  enter: '세 번째 뿌리. 다시 묶인 니드호그 앞에서 금빛 룬 일곱 개가 돌고 있다. 그중 하나에 처음부터 금이 가 있다',
  nid: '니드호그 (묶인 채): "왔군. 빨리도. 저 영감의 고집을 또 깨 다오. 이번엔 서둘러라. 족쇄도 닳아서 더 세게 조인다."',
  thread: '🧵 하늘에서 금빛 실 한 가닥이 천천히 내려온다…',
  rwRune: '깨진 룬 하나가 금 가루를 거꾸로 빨아들이며 제자리로 돌아간다',
  die: '일곱 룬이 금 가루가 되어 흩어진다. 금 간 룬 하나만 바닥에 떨어져 남는다',
  dieNid: '니드호그: "…가볍다. 이번엔 \'또\'라고 하지 않겠다."',
};
function rfDefy(v) { return v / nmcDefMul(); }
function rfHurt(frac) { trueHurt(rfDefy(P.d.maxHp * frac), '#ffd84d'); }
HB.runeFetter = {
  init(m) {
    m.face = 0; m.aggro = true;
    const hell = P.mode === 'hell';
    const F = m.nmF = { a: 0, runes: [], broken: 0, chains: !hell && nmbDone('nx_6') ? 1 : 0, ringT: 6, whipT: 3, sqT: (hell ? RF_HELL.SQ_CD : RF.SQ_CD) * 0.6, breathT: 8, rebind: hell ? [] : [0.5, 0.25], rb: null, sq: null, ring: null, melt: [], enr: false,
      hell, th: null, thDone: false };
    for (let i = 0; i < 7; i++) { const r = hbaProp('hb_nmrune', m.x, m.y); r.maxHp = r.hp = Math.max(50, Math.round(m.maxHp * RF.RUNE_HP)); r.nmRune = i; r.nmOwner = m; F.runes.push(r); }
    rfPlace(m);
    if (F.chains) setTimeout(() => { if (!m.dead) nmbSay('nidhogg', '니드호그: "하나는… 이미 끊겨 있구나. 누가 뿌리를 다녀갔지."'); }, 5200);
    setTimeout(() => { if (!m.dead && G.mobs.includes(m)) nmbSay('nidhogg', hell ? RF_HELL_TXT.nid : '니드호그 (묶인 채): "왔구나. 이번엔 나를 보지 마라. 저것을 보아라."'); }, 2200);
  },
  tick(m, dt) {
    const F = m.nmF; if (!F) return true;
    if (PS.dead) return true;
    G.bossTarget = G.bossTarget || m;
    const stun = m.stun > 0; if (stun) m.stun -= dt;
    let mul = F.enr ? 0.8 : 1; const hpR = m.hp / m.maxHp;
    if (F.hell && m.hlEnr) mul = Math.max(mul * HL_ENR.cd, m.hlFast ? HL_FLOOR.cd / HL_OVER.cd : HL_FLOOR.cd);   // v0.68 헬 광폭화: 패턴 간격 −30% (시간 초과는 hbMobTick 이 이미 빠르게 돌림 · 하한 0.5배)
    if (!stun) F.a += RF.ROT * dt;
    rfPlace(m);
    if (!F.enr && hpR < 0.25) { F.enr = true; m.enraged = true; addFx({ k: 'ring', x: m.x, y: m.y, r: 4, col: '#ff4d4d', max: 0.8 }); nmbSay(null, '족쇄: 「…묶어라. 묶어라. 묶어라.」'); nmSfx('chain_heavy', 'boom'); }
    // 다시 묶기 (50% · 25%)
    if (F.rebind.length && hpR < F.rebind[0] && !F.rb) { F.rebind.shift(); F.rb = { t: RF.REBIND_T }; toast('🧵 하늘에서 금빛 실 한 가닥이 천천히 내려온다…', 'warn', 2600); sfx('summon'); }
    if (F.rb) { F.rb.t -= dt; if (F.rb.t <= 0) { F.rb = null; rfRebind(m); } }
    if (F.hell) rfThreadTick(m, F, hpR, dt);   // v0.68 헬: 25% 금빛 실 (한 번)
    // 니드호그의 숨 (족쇄를 태우고 녹은 자리를 남김)
    F.breathT -= dt; if (F.breathT <= 0) { F.breathT = Math.max(8, RF.BREATH - 4 * F.chains); rfBreath(m); }
    F.melt = F.melt.filter(z => (z.t -= dt) > 0);
    // 죄어듦
    if (F.sq) {
      const S = F.sq; S.t += dt; S.r = RF.SQ_R0 + (RF.SQ_R1 - RF.SQ_R0) * Math.min(1, S.t / RF.SQ_T);
      S.tick -= dt; if (S.tick <= 0) { S.tick = 0.5; if (Math.hypot(PS.x - m.x, PS.y - m.y) > S.r && !rfInMelt(m, PS.x, PS.y)) { rfHurt(RF.SQ_DMG * 0.5); addText(PS.x, PS.y - 0.9, '죄어든다', '#ffd84d'); } }
      if (S.t >= RF.SQ_T + 1.5) F.sq = null;
    } else if (!stun) {
      F.sqT -= dt * (1 / mul); if (F.sqT <= 0) { F.sqT = F.hell ? (hpR < 0.5 ? RF_HELL.SQ_CD2 : RF_HELL.SQ_CD) : hpR < 0.5 ? RF.SQ_CD2 : RF.SQ_CD;
        if (!nmcForget('죄어듦')) { F.sq = { t: 0, r: RF.SQ_R0, tick: 1 }; nmbSay(null, '족쇄: 「…죄어라.」'); setTimeout(() => { if (!m.dead && F.sq) nmbSay('nidhogg', '니드호그: 「크르르… 숨을 쉬어라, 작은 자여!」'); }, 1600); nmSfx('chain_heavy', 'boom'); }
        else { F.sq = { t: 0, r: RF.SQ_R0, tick: 9 }; setTimeout(() => { if (F.sq) F.sq = null; }, 1000); } }
    }
    if (stun) return true;
    // 일곱 룬의 고리
    if (F.ring) { F.ring.t -= dt; if (F.ring.t <= 0) { const r = F.ring.list.shift(); if (r && !r.dead) rfRuneBlast(m, r); F.ring.t = F.enr ? (F.hell ? Math.min(0.4, RF_HELL.RING_GAP) : 0.4) : F.hell ? RF_HELL.RING_GAP : RF.RING_GAP; if (!F.ring.list.length) F.ring = null; } }
    else { F.ringT -= dt / mul; if (F.ringT <= 0) { F.ringT = RF.RING_CD; const list = F.runes.filter(r => !r.dead); if (list.length) { if (nmcForget('일곱 룬의 고리')) F.ringT = RF.RING_CD * 0.5; else { F.ring = { list, t: 0 }; nmSfx('bell', 'zap'); } } } }
    // 금빛 사슬 채찍
    F.whipT -= dt / mul; if (F.whipT <= 0) { F.whipT = rand(RF.WHIP[0], RF.WHIP[1]) * mul; rfWhip(m); }
    return true;
  },
  kill(m) { },
  draw(m) { return rfDraw(m); },
  // v0.68 헬: 공통 되감기 직후 (hell_boss.js hlRewind) — 50% 「다시 묶기」 자리: 깬 룬 하나가 돌아옴
  hlRewind(m) { const F = m.nmF; if (!F || !F.hell || !F.runes.some(r => r.dead)) return; rfRebind(m); setTimeout(() => toast(RF_HELL_TXT.rwRune, 'boss', 2600), 1600); },
};
// v0.68 헬 25% 「금빛 실」: 하늘에서 내려온 실(소품 hb_hlthread)을 3초 안에 끊으면 실패, 못 끊으면 깬 룬 하나가 되살아남 (깬 룬이 없으면 그냥 사라짐)
function rfThreadTick(m, F, hpR, dt) {
  if (!F.thDone && hpR < RF_HELL.TH_AT) {
    F.thDone = true;
    const a = Math.atan2(m.y - PS.y, m.x - PS.x), [x, y] = hbaSpot(PS.x, PS.y, a, 1.8, 0.4);
    const o = hbaProp('hb_hlthread', x, y); o.maxHp = o.hp = Math.max(50, Math.round(m.maxHp * RF_HELL.TH_HP)); o.nmOwner = m; o.thT = RF_HELL.TH_T;
    F.th = o; toast(RF_HELL_TXT.thread, 'warn', 2600); sfx('summon');
  }
  const o = F.th; if (!o) return;
  if (o.dead) { F.th = null; return; }   // 끊음 → HB.hb_hlthread.kill
  o.thT -= dt;
  if (o.thT <= 0) { F.th = null; hbaGone(o, false); addFx({ k: 'ring', x: o.x, y: o.y, r: 1.2, col: '#ffd84d', max: 0.5 }); rfRebind(m); }
}
HB.hb_hlthread = {
  draw(m) {
    const [sx, sy] = W2S(m.x, m.y), k = Math.max(0, Math.min(1, 1 - (m.thT || 0) / RF_HELL.TH_T));
    ctx.save(); ctx.strokeStyle = m.flash > 0 ? '#ffffff' : '#ffe27a'; ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 14; ctx.lineWidth = 3 + 2 * Math.sin(G.time * 12);
    ctx.beginPath(); ctx.moveTo(sx, sy - 600); for (let i = 1; i <= 20; i++) { const yy = sy - 600 + i * (600 - 10) / 20; ctx.lineTo(sx + Math.sin(G.time * 5 + i * 0.7) * 3, yy); } ctx.stroke();
    ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(sx, sy - 10, 6 + 4 * k, 0, 7); ctx.fill();
    ctx.restore(); shadow(sx, sy, 10); m._sprH = 60; drawMobUI(m, sx, sy, 1); return true;
  },
  kill(m) {
    addPx('slash_gold', m.x, m.y, { h: 26 }); addText(m.x, m.y - 1, '실이 끊어졌다', '#ffd166', true); nmSfx('thread_cut', 'enh_ok');
    if (typeof nmcGimmick === 'function') nmcGimmick();   // 헬_기획안 1-10: 하드 기믹 성공 +15%
    setTimeout(() => toast(faceTag('nidhogg') + '니드호그: 「…좋다. 그 실이면 충분하다.」', 'boss', 2400), 500);
  },
};
function rfPlace(m) { const F = m.nmF; for (const r of F.runes) { if (r.dead) continue; const a = F.a + r.nmRune * Math.PI * 2 / 7; const x = m.x + Math.cos(a) * RF.R, y = m.y + Math.sin(a) * RF.R; r.hbAt = [x, y]; r.x = x; r.y = y; } }
function rfRuneBlast(m, r) {
  const x = r.x, y = r.y; nmSfx('bell', 'zap');
  tele({ tk: 'gimmick', shape: 'circle', x, y, r: RF.RING_R, delay: RF.RING_WARN, dmg: 0, nmBolt: true, col: '#ffd84d', onHit: t => { addFx({ k: 'ring', x: t.x, y: t.y, r: t.r, col: '#ffd84d', max: 0.4, fill: true }); if (Math.hypot(PS.x - t.x, PS.y - t.y) <= t.r + 0.2 && !PS.dead) rfHurt(RF.RING_DMG); } });
}
function rfWhip(m) {
  const a0 = Math.atan2(PS.y - m.y, PS.x - m.x), W = { hit: false };   // v0.63 N-4 밸런스: 세 갈래가 겹치는 족쇄 곁에서 45%를 한꺼번에 맞던 문제 → 한 번 휘두를 때 한 갈래만 맞음
  for (const d of [-22, 0, 22]) {
    const a = a0 + d * NMB_D2R;
    tele({ tk: 'yellow', shape: 'line', x: m.x, y: m.y, a, len: RF.WHIP_LEN, w: RF.WHIP_W, delay: RF.WHIP_WARN, dmg: 0, nmBolt: true, onHit: t => {
      const rx = PS.x - t.x, ry = PS.y - t.y, al = rx * Math.cos(t.a) + ry * Math.sin(t.a), pe = Math.abs(-rx * Math.sin(t.a) + ry * Math.cos(t.a));
      if (!PS.dead && !W.hit && al > -0.5 && al < t.len && pe < t.w / 2 + 0.2) { W.hit = true; rfHurt(RF.WHIP_DMG); applyTeleCC({ tk: 'yellow' }); } } });
  }
  sfx('chain_heavy');
}
function rfBreath(m) {
  const a = Math.atan2(PS.y - m.y, PS.x - m.x) + rand(-0.35, 0.35);
  const z = { a, t: RF.MELT_T, arc: RF.MELT_ARC * NMB_D2R, len: RF.MELT_LEN };
  m.nmF.melt.push(z); m.nmF.breathFx = 0.8;
  const v = Math.round(m.maxHp * RF.BREATH_DMG); m.hp -= v; m.flash = 0.2; addText(m.x, m.y - 1.2, '' + v, '#b48cff', true);
  sfx('breath'); G.shake = Math.max(G.shake, 4);
  if (m.hp <= 0 && !m.dead) killMob(m);
}
function rfInMelt(m, x, y) {
  for (const z of m.nmF.melt) { const d = Math.hypot(x - m.x, y - m.y); if (d > z.len) continue; let da = Math.atan2(y - m.y, x - m.x) - z.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) <= z.arc / 2) return true; }
  return false;
}
function rfRebind(m) {
  const K = G.nmKnots;
  if (K && K.list.length && K.list.every(k => k.dead)) { toast(faceTag('nidhogg_rest') + '니드호그: "…실이 없다. 놈의 룬이 허공만 긁는구나."', 'boss', 2400); nmSfx('thread_cut', 'enh_ok'); return; }
  const F = m.nmF, r = F.runes.find(q => q.dead); if (!r) return;
  const i = F.runes.indexOf(r), nr = hbaProp('hb_nmrune', r.x, r.y); nr.maxHp = nr.hp = r.maxHp; nr.nmRune = r.nmRune; nr.nmOwner = m; F.runes[i] = nr; rfPlace(m);
  addFx({ k: 'ring', x: nr.x, y: nr.y, r: 1.6, col: '#ffd84d', max: 0.6 }); sfx('summon');
}
// 룬에 들어간 피해만큼 족쇄 HP 도 깎임 (damageMob → nmbHit)
function nmbHit(mob, dmg) {
  if (mob.type === 'hb_nmrune' && mob.nmOwner && !mob.nmOwner.dead) { const o = mob.nmOwner; dmg = Math.min(dmg, mob.maxHp); o.hp -= dmg; o.flash = 0.12; G.bossTarget = o; nmcDmg(o, dmg); if (o.hp <= 0 && !o.dead) killMob(o); return; }
  if (mob.type === 'nm_spirit') nxSpiritHit(mob);
  if (mob.nxGiant) nxGiantHit(mob);
}
HB.hb_nmrune = {
  draw(m) {
    const [sx, sy] = W2S(m.x, m.y), t = G.time * 3 + m.nmRune, F = m.nmOwner && m.nmOwner.nmF;
    const lit = F && F.ring && F.ring.list[0] === m; const hov = 34 + Math.sin(t) * 4;
    ctx.save(); ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = lit ? 26 : 12;
    ctx.fillStyle = m.flash > 0 ? '#ffffff' : lit ? '#fff1a8' : '#ffd84d'; ctx.strokeStyle = '#7a5a10'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx, sy - hov - 16); ctx.lineTo(sx + 10, sy - hov); ctx.lineTo(sx, sy - hov + 16); ctx.lineTo(sx - 10, sy - hov); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.fillStyle = '#7a5a10'; ctx.font = '900 14px serif'; ctx.textAlign = 'center'; ctx.fillText('ᚠᚢᚦᚨᚱᚲᚷ'[m.nmRune] || 'ᚠ', sx, sy - hov + 5);
    ctx.restore(); shadow(sx, sy, 8); m._sprH = hov + 12; drawMobUI(m, sx, sy, 1); return true;
  },
  kill(m) {
    const o = m.nmOwner; if (!o || o.dead || !o.nmF) return; const F = o.nmF; F.broken++;
    addPx('poof', m.x, m.y, { sc: 1 }); addText(m.x, m.y - 1, '룬이 깨졌다', '#ffd84d', true); nmSfx('thread_cut', 'enh_ok');
    if (F.broken % 3 === 0 && F.chains < 2) { F.chains++; G.shake = Math.max(G.shake, 8); nmSfx('chain_heavy', 'boom'); nmbSay('nidhogg', '니드호그: 「' + (F.chains === 1 ? '하나.' : '둘.') + '」'); addFx({ k: 'ring', x: o.x, y: o.y, r: 3, col: '#b48cff', max: 0.8 }); }
  },
};
function rfFloor(m) {
  const F = m.nmF; if (!F) return;
  for (const z of F.melt) {   // 녹은 자리 (보랏빛 부채꼴)
    ctx.save(); ctx.globalAlpha = 0.22 * Math.min(1, z.t); ctx.fillStyle = '#b48cff';
    ctx.beginPath(); const [cx, cy] = W2S(m.x, m.y); ctx.moveTo(cx, cy);
    for (let k = 0; k <= 12; k++) { const a = z.a - z.arc / 2 + z.arc * k / 12; const [px, py] = W2S(m.x + Math.cos(a) * z.len, m.y + Math.sin(a) * z.len); ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  if (F.sq) {   // 죄어드는 고리
    ctx.save(); ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 4; ctx.globalAlpha = 0.85; ctx.setLineDash([14, 8]); ctx.lineDashOffset = -G.time * 30;
    ctx.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * 6.283; const [px, py] = W2S(m.x + Math.cos(a) * F.sq.r, m.y + Math.sin(a) * F.sq.r); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore();
  }
  // 룬 사이 금빛 고리 선
  ctx.save(); ctx.strokeStyle = 'rgba(255,216,77,.35)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let k = 0; k <= 36; k++) { const a = k / 36 * 6.283; const [px, py] = W2S(m.x + Math.cos(a) * RF.R, m.y + Math.sin(a) * RF.R); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore();
}
function rfDraw(m) {
  const F = m.nmF, [sx, sy] = W2S(m.x, m.y);
  // 가운데: 사슬에 묶인 니드호그 (아군 · 맞지 않음)
  const dn = { d: { art: 'nidhogg', spPats: [] }, type: 'nidhogg', face: Math.atan2(PS.y - m.y, PS.x - m.x), anim: G.time, wind: F && F.breathFx > 0 ? 0.5 : 0, curPat: F && F.breathFx > 0 ? 'breath' : null, atkT: 0, x: m.x, y: m.y, size: 4.2, _lx: m.x, _ly: m.y, seed: 3 };
  if (F && F.breathFx > 0) F.breathFx -= 1 / 60;
  shadow(sx, sy, 50);
  let ok = false; try { ok = drawMobSprite(dn, sx, sy, 4.2 * (G.map.mobScale || 1), dn.d); } catch (e) { ok = false; }
  if (!ok) { ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.ellipse(sx, sy - 60, 70, 50, 0, 0, 7); ctx.fill(); }
  // 금빛 사슬 (끊긴 만큼 줄어듦)
  ctx.save(); ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 4; ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 10;
  const ch = 3 - (F ? F.chains : 0);
  for (let i = 0; i < 3; i++) { if (i >= ch) continue; const a = (i * 120 + 30) * NMB_D2R; const [ex, ey] = W2S(m.x + Math.cos(a) * 4.5, m.y + Math.sin(a) * 4.5); ctx.beginPath(); ctx.moveTo(sx, sy - 70); ctx.quadraticCurveTo((sx + ex) / 2, (sy + ey) / 2 - 30, ex, ey); ctx.stroke(); }
  // 원화(룬 족쇄)가 있으면 니드호그 위에 덮어 그림
  const ak = 'runeFetter'; if (typeof MOB_ART !== 'undefined' && MOB_ART[ak + '_base']) { ctx.shadowBlur = 0; ctx.globalAlpha = 0.9; try { drawMobSprite(m, sx, sy, m.size * (G.map.mobScale || 1), m.d); } catch (e) { } }
  ctx.restore();
  if (F && F.rb) { const k = 1 - F.rb.t / RF.REBIND_T; ctx.save(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(sx, sy - 400); ctx.lineTo(sx, sy - 400 + 300 * k); ctx.stroke(); ctx.restore(); }
  m._sprH = 120; drawMobUI(m, sx, sy, m.size); return true;
}

// ========== 5장 전쟁의 신 티르 ==========
// v0.63 N-4 밸런스: 한 손의 검 한 대 18% → 15% (3연격을 다 맞으면 54% → 45%, 2페이즈 4연격 60%)
const TY = { SW_R: 4.5, SW_ARC: 100, SW_WARN: 0.8, SW_GAP: 0.5, SW_DMG: 0.15, AR_R: 7, AR_T: 15, AR_DMG: 0.08, AR_CD1: 40, AR_CD2: 50,
  CH_LEN: 12, CH_W: 2.5, CH_WARN: 1, CH_DMG: 0.3, CH_DMG2: 0.25, CH_KNOCK: 3, JD_CD: 30, JD_CD2: 20, JD_WARN: 3, JD_DMG: 0.7, WOLF_AFTER: 10, WOLF_HP: 0.015, WOLF_BITE: 4, WOLF_DMG: 0.12,
  KNEEL: 3, BREAK: 3, BREAK8: 5 };
function tyHurt(frac, col) { trueHurt(P.d.maxHp * frac / nmcDefMul(), col || '#ffd84d'); }
function tyIn(t) { return teleCovers(t, PS.x, PS.y, 0.2); }
HB.tyr = {
  init(m) {
    m.aggro = true; m.nmPhase = 1;
    m.nmT = { ph: 1, cd: 2.5, arenaT: 12, judgT: 9, wolfT: -1, kneel: 0, broke: 0, broken: false, arena: null, judg: null, act: null, jn: 0, said10: false, blockTxt: 0 };
  },
  dmgIn(m, dmg) { const T = m.nmT; return T && T.kneel > 0 ? 0 : dmg; },
  tick(m, dt) {
    const T = m.nmT; if (!T || PS.dead) return true;
    G.bossTarget = G.bossTarget || m; if (T.blockTxt > 0) T.blockTxt -= dt;
    const hpR = m.hp / m.maxHp, th8 = nmbThreads() >= 8;
    tyArenaTick(m, T, dt); tyJudgTick(m, T, dt);
    if (T.wolfT > 0) { T.wolfT -= dt; if (T.wolfT <= 0) tyWolves(m, th8 ? 1 : 2); }
    if (T.kneel > 0) { T.kneel -= dt; if (T.kneel <= 0) tyPhase2(m, th8); return true; }
    if (T.broke > 0) { T.broke -= dt; if (T.broke <= 0) tyRebound(m); return true; }
    // 문턱 (기절 중에도)
    if (T.ph === 1 && hpR < 0.5) { T.ph = 0; T.kneel = TY.KNEEL; T.act = null; G.tele = G.tele.filter(t => !t.nmTyr); m.flash = 0.3;
      nmbSay('tyr', '티르: "방패가… 실에 감긴다. 내 방패가 아니었구나. 이것도."'); nmSfx('whiteshield_break', 'boom'); G.shake = Math.max(G.shake, 10); return true; }
    if (T.ph === 2 && hpR < 0.25 && !T.broken) { T.broken = true; T.broke = th8 ? TY.BREAK8 : TY.BREAK; T.act = null; G.tele = G.tele.filter(t => !t.nmTyr);
      nmbSay('tyr_wrath', '티르: "나는… 무엇을 지키고 있지? 이 옥좌는 헬의 것이다. 나는 헬을 지키겠다고 맹세한 적이 없다. 이건— 누구의 맹세냐!"', 4200); nmSfx('thread_break_all', 'boom'); G.shake = Math.max(G.shake, 10); return true; }
    if (T.ph === 2 && hpR < 0.1 && !T.said10) { T.said10 = true; nmbSay('tyr_wrath', '티르: "끊어라. 내가 끊지 못하는 것을."'); }
    if (m.stun > 0) { m.stun -= dt; T.act = null; return true; }
    if (T.act) { tyAct(m, T, dt); return true; }
    // 걷기
    const d = Math.hypot(PS.x - m.x, PS.y - m.y), ang = Math.atan2(PS.y - m.y, PS.x - m.x);
    m.face = ang; if (d > 2.4) tryMove(m, Math.cos(ang) * m.spd * dt, Math.sin(ang) * m.spd * dt, mobRadius(m));
    const inA = T.arena && Math.hypot(PS.x - T.arena.x, PS.y - T.arena.y) <= T.arena.r;
    const spd = (inA ? 1 / 0.85 : 1) * (m.enraged ? 1.25 : 1);
    T.cd -= dt * spd; T.arenaT -= dt; if (T.ph === 2) T.judgT -= dt;
    if (T.cd > 0) return true;
    if (T.ph === 2 && T.judgT <= 0 && !T.judg) { T.judgT = m.enraged ? TY.JD_CD2 : TY.JD_CD; tyJudg(m, T); T.cd = 3.5; return true; }
    if (T.arenaT <= 0 && !T.arena) { T.arenaT = T.ph === 2 ? TY.AR_CD2 : TY.AR_CD1; tyArena(m, T); T.cd = 1.2; return true; }
    if (d < 6 ? Math.random() < 0.7 : Math.random() < 0.3) { T.act = { k: 'sword', n: T.ph === 2 ? 4 : 3, i: 0, t: 0 }; }
    else T.act = { k: 'charge', n: T.ph === 2 ? 2 : 1, i: 0, t: 0 };
    T.cd = rand(2.2, 3) * (m.enraged ? 0.8 : 1);
    return true;
  },
  kill(m) { },
};
function tyAct(m, T, dt) {
  const A = T.act; A.t -= dt; if (A.t > 0) return;
  if (A.k === 'sword') {
    if (A.i >= A.n) { T.act = null; return; }
    const a = Math.atan2(PS.y - m.y, PS.x - m.x); m.face = a; m.wind = 0.4; m.windMax = 0.8; m.curPat = 'slam';
    tele({ tk: 'red', shape: 'cone', x: m.x, y: m.y, a, arc: TY.SW_ARC * NMB_D2R, len: TY.SW_R, delay: TY.SW_WARN, dmg: 0, nmBolt: true, nmTyr: true, onHit: t => { if (!PS.dead && tyIn(t)) { tyHurt(TY.SW_DMG); applyTeleCC(t); } addPx('slash_mob', m.x, m.y, { a: t.a, h: 6, sc: 1.4 }); sfx('swing'); } });
    A.i++; A.t = TY.SW_GAP; return;
  }
  if (A.k === 'charge') {
    if (A.run) {   // 돌진 중
      const R = A.run, st = 0.6; let moved = 0;
      for (let k = 0; k < 6 && R.left > 0; k++) { const ox = m.x, oy = m.y; tryMove(m, Math.cos(R.a) * st, Math.sin(R.a) * st, mobRadius(m)); const mv = Math.hypot(m.x - ox, m.y - oy); R.left -= st; moved += mv; if (mv < st * 0.3) { R.left = 0; break; } }
      if (R.left <= 0) { A.run = null; A.i++; A.t = 0.15; if (A.i >= A.n) T.act = null; }
      return;
    }
    const a = Math.atan2(PS.y - m.y, PS.x - m.x); m.face = a; m.wind = 0.6; m.windMax = 1; m.curPat = 'charge';
    const warn = A.i ? 0.7 : TY.CH_WARN, dmg = T.ph === 2 ? TY.CH_DMG2 : TY.CH_DMG;
    if (A.i === 0 && Math.random() < 0.5) nmbSay('tyr', '티르: 「물러나라!」', 1600);
    tele({ tk: 'yellow', shape: 'line', x: m.x, y: m.y, a, len: TY.CH_LEN, w: TY.CH_W, delay: warn, dmg: 0, nmBolt: true, nmTyr: true, onHit: t => {
      if (!PS.dead && tyIn(t)) { tyHurt(dmg); for (let k = 0; k < 6; k++) { const nx = PS.x + Math.cos(t.a) * TY.CH_KNOCK / 6, ny = PS.y + Math.sin(t.a) * TY.CH_KNOCK / 6; if (G.map.isBlocked(nx, ny)) break; PS.x = nx; PS.y = ny; } applyTeleCC(t); }
      A.run = { a: t.a, left: TY.CH_LEN }; A.t = 0; G.shake = Math.max(G.shake, 5); sfx('dash'); } });
    A.t = warn + 5;   // 돌진이 끝나면 onHit 이 이어 감
  }
}
// 맹세의 결투장
function tyArena(m, T) { T.arena = { x: PS.x, y: PS.y, r: TY.AR_R, t: TY.AR_T, tick: 1 }; nmbSay('tyr', '티르: 「맹세하라.」', 1800); nmSfx('chain_heavy', 'boom'); }
function tyArenaTick(m, T, dt) {
  const A = T.arena; if (!A) return; A.t -= dt; if (A.t <= 0) { T.arena = null; return; }
  A.tick -= dt; if (A.tick <= 0) { A.tick = 0.5; if (Math.hypot(PS.x - A.x, PS.y - A.y) > A.r && !PS.dead) { tyHurt(TY.AR_DMG * 0.5, '#ff9a4d'); addText(PS.x, PS.y - 0.9, '맹세를 어겼다', '#ffd84d'); } }
}
// 전쟁의 판결 (방을 금빛 선으로 가르고 한쪽을 심판)
function tyJudg(m, T) {
  if (nmcForget('전쟁의 판결')) { T.judg = { a: 0, side: 1, t: 1, forgot: true }; return; }
  const c = nmRoomCenter(G.map), a = T.jn === 0 ? Math.PI / 4 : T.jn === 1 ? Math.PI / 2 : Math.random() * Math.PI; T.jn++;
  T.judg = { c: [c[0], c[1]], a, side: Math.random() < 0.5 ? 1 : -1, t: TY.JD_WARN };
  nmbSay('tyr', '티르: 「판결.」', 1800); nmSfx('chain_heavy', 'boom');
}
function tyJudgTick(m, T, dt) {
  const J = T.judg; if (!J) return; J.t -= dt; if (J.t > 0) return; T.judg = null; if (J.forgot) return;
  const n = [-Math.sin(J.a), Math.cos(J.a)], s = Math.sign((PS.x - J.c[0]) * n[0] + (PS.y - J.c[1]) * n[1]) || 1;
  G.shake = Math.max(G.shake, 12); addFx({ k: 'ring', x: J.c[0], y: J.c[1], r: 8, col: '#ffd84d', max: 0.6 }); sfx('boom');
  if (s === J.side && !PS.dead) tyHurt(TY.JD_DMG, '#ffd84d');
  T.wolfT = TY.WOLF_AFTER;
}
// 펜리르의 이빨: 늑대 그림자가 끊긴 매듭을 다시 묶으러 감
function tyWolves(m, n) {
  setTimeout(() => { if (!m.dead && G.mobs.includes(m)) nmbSay('tyr', '티르: 「…그 이빨을 기억한다.」', 2000); }, 200);
  const c = nmRoomCenter(G.map);
  for (let i = 0; i < n; i++) { const [x, y] = hbaSpot(c[0], c[1], Math.random() * 6.283, 11, 0.6); const w = spawnMob('nm_wolf', x, y, null, false); w.maxHp = w.hp = Math.max(100, Math.round(m.maxHp * TY.WOLF_HP)); w.aggro = true; w.nmW = { t: 0, tgt: null, bite: 0, cd: 0 }; addPx('poof', x, y, { sc: 1.2 }); }
  nmSfx('wolf_howl', 'roar');
}
HB.nm_wolf = {
  tick(w, dt) {
    const W = w.nmW; if (!W) return false; if (w.stun > 0) { w.stun -= dt; return true; }
    const K = G.nmKnots;
    if (W.tgt && (!K || !K.list.includes(W.tgt) || !W.tgt.dead)) { W.tgt = null; W.bite = 0; }
    if (!W.tgt && K) { const taken = new Set(G.mobs.filter(o => o.nmW && o !== w && o.nmW.tgt).map(o => o.nmW.tgt)); W.tgt = K.list.find(k => k.dead && !taken.has(k)) || null; }
    if (W.tgt) {
      const k = W.tgt, d = Math.hypot(k.x - w.x, k.y - w.y), a = Math.atan2(k.y - w.y, k.x - w.x); w.face = a;
      if (d > 1.1) { tryMove(w, Math.cos(a) * w.spd * dt, Math.sin(a) * w.spd * dt, mobRadius(w)); W.bite = 0; return true; }
      W.bite += dt; w.wind = 0.2; if (W.bite >= TY.WOLF_BITE) { const i = K.list.indexOf(k), nk = hbaProp('hb_nmknot', k.x, k.y); nk.maxHp = nk.hp = k.maxHp; nk.nmKnot = true; K.list[i] = nk; W.tgt = null; W.bite = 0; addText(k.x, k.y - 1, '실이 다시 묶였다', '#ff6b6b', true); sfx('summon'); }
      return true;
    }
    const d = Math.hypot(PS.x - w.x, PS.y - w.y), a = Math.atan2(PS.y - w.y, PS.x - w.x); w.face = a; if (W.cd > 0) W.cd -= dt;
    if (d > 1.2) tryMove(w, Math.cos(a) * w.spd * dt, Math.sin(a) * w.spd * dt, mobRadius(w));
    else if (W.cd <= 0 && !PS.dead) { W.cd = 3; tyHurt(TY.WOLF_DMG, '#ff6b6b'); applyTeleCC({ tk: 'blue', status: { k: 'root', t: 1, v: 0, name: '속박' } }); addPx('slash_mob', w.x, w.y, { a, h: 6, sc: 1 }); }
    return true;
  },
};
function tyPhase2(m, th8) {
  const T = m.nmT; T.ph = 2; m.nmPhase = 2; T.cd = 2; T.judgT = 6; T.arenaT = 20;
  if (th8 && m.hp > m.maxHp * 0.4) { m.hp = Math.round(m.maxHp * 0.4); setTimeout(() => { if (!m.dead) nmbSay('tyr', '티르: "…이 투명한 실은 무엇이냐. 내 실이 아니다. 그런데 내 실을 끊고 있다."'); }, 2600); }
  addFx({ k: 'ring', x: m.x, y: m.y, r: 5, col: '#ff4d4d', max: 0.9 }); G.shake = Math.max(G.shake, 12); G.nmbFlash = 0.8; nmSfx('whiteshield_break', 'boom');
}
function tyRebound(m) {
  const T = m.nmT; m.enraged = true; T.judgT = Math.min(T.judgT, TY.JD_CD2);
  toast('🧵 천장 너머에서 실이 거칠게 당겨진다', 'warn', 2400);
  setTimeout(() => { if (!m.dead) nmbSay('tyr_wrath', '티르: "…손이, 다시 묶인다!"'); }, 900);
  const K = G.nmKnots; if (K && G.mobs.some(nmBossy)) { for (const k of K.list) if (!k.dead) hbaGone(k, false); K.list = nmKnotSpawn(G.map); for (const k of K.list) { k.maxHp = k.hp = Math.round(k.maxHp * 1.5); k.nmRed = true; } K.back = 0; }
  addFx({ k: 'ring', x: m.x, y: m.y, r: 4, col: '#ff4d4d', max: 0.8 });
}
// 바닥 그림 (화면 좌표)
function nmbPoly(pts, fill) { ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = W2S(p[0], p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
function nmbCircle(x0, y0, r, col, lw, dash) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw || 3; if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = -G.time * 30; } ctx.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * 6.283; const [px, py] = W2S(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore(); }
function nmbDrawFloor() {
  if (!G.map || !P || !isLoopAtLeast('nightmare')) return;
  for (const m of G.mobs) {
    if (m.dead) continue;
    if (m.type === 'runeFetter' && m.nmF) rfFloor(m);
    if (m.type === 'tyr' && m.nmT) {
      const T = m.nmT;
      if (T.arena) { const A = T.arena; ctx.save(); ctx.globalAlpha = 0.12; nmbPoly(Array.from({ length: 40 }, (_, k) => [A.x + Math.cos(k / 40 * 6.283) * A.r, A.y + Math.sin(k / 40 * 6.283) * A.r]), '#ffd84d'); ctx.restore(); nmbCircle(A.x, A.y, A.r, '#ffd84d', 4, [16, 8]); }
      if (T.judg && !T.judg.forgot) {
        const J = T.judg, d = [Math.cos(J.a), Math.sin(J.a)], n = [-d[1] * J.side, d[0] * J.side], L = 60, c = J.c, k = 1 - J.t / TY.JD_WARN;
        ctx.save(); ctx.globalAlpha = 0.18 + 0.3 * k;
        nmbPoly([[c[0] - d[0] * L, c[1] - d[1] * L], [c[0] + d[0] * L, c[1] + d[1] * L], [c[0] + d[0] * L + n[0] * L, c[1] + d[1] * L + n[1] * L], [c[0] - d[0] * L + n[0] * L, c[1] - d[1] * L + n[1] * L]], '#ff3b3b');
        ctx.globalAlpha = 1; ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 5; ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 14; const [ax, ay] = W2S(c[0] - d[0] * L, c[1] - d[1] * L), [bx, by] = W2S(c[0] + d[0] * L, c[1] + d[1] * L); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.restore();
      }
    }
  }
  if (G.map.id === 'eljudnir' && isNightmare()) nmbDrawHel();
  if (G.nmbFlash > 0) { G.nmbFlash -= 1 / 60; ctx.save(); ctx.globalAlpha = Math.max(0, G.nmbFlash) * 0.5; ctx.fillStyle = '#ffd84d'; ctx.fillRect(0, 0, CW, CH); ctx.restore(); }
}
// 옥좌 뒤 사슬에 묶인 헬 (티르를 쓰러뜨리기 전)
function nmbHelSpot() { const c = nmRoomCenter(G.map); return hbaSpot(c[0], c[1], -135 * NMB_D2R, 12, 0.6); }
function nmbDrawHel() {
  if (!G.mobs.some(o => o.type === 'tyr' && !o.dead)) return;
  const [x, y] = nmbHelSpot(), [sx, sy] = W2S(x, y);
  const im = nmbImg('media/mobs/hel_chained.webp');
  if (im) { const h = 150, w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, sx - w / 2, sy - h, w, h); }
  else { const dm = { d: { art: 'hel', spPats: [] }, type: 'hel', face: 0.8, anim: 0, wind: 0, atkT: 0, x, y, size: 2.6, _lx: x, _ly: y, seed: 1 }; shadow(sx, sy, 24); ctx.save(); ctx.globalAlpha = 0.85; ctx.filter = 'saturate(0.5) brightness(0.8)'; try { drawMobSprite(dm, sx, sy, 2.6, dm.d); } catch (e) { } ctx.restore(); }
  ctx.save(); ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 4; ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 10;
  for (const a of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx + a * 70, sy - 140); ctx.quadraticCurveTo(sx + a * 30, sy - 110, sx + a * 8, sy - 80); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx + a * 60, sy + 6); ctx.lineTo(sx + a * 10, sy - 20); ctx.stroke(); }
  ctx.restore();
}

// ========== 「실 끊기」 서브 8 (스크립트 2-3 · 3-3 · 4-3 · 5-3 · 6-3 · 7-3 · 8-3 · 11-1) ==========
// 맵에 들어가면 그 맵의 매듭(오딘의 실 매듭 · 작은 판)이 놓이고, 다가가면 지키는 무리가 몰려옴. 매듭을 다 끊으면 완료 → 의뢰인에게 보고
// 진행: P.flags['nxk_<id>_<i>'] (끊은 매듭) · P.flags['nxok_<id>'] (완료) · 실패하면 그 퀘스트의 매듭이 처음으로
const NX = {
  nx_0: { spots: [['town', 21.4, 30.2], ['town', 25.0, 29.6], ['town', 22.0, 33.8]], guard: ['gob', 'gobA', 'gobW'], timer: 120, waves: 3, night: true,
    start: [['ranya', '라냐: 「또 그 꿈이야… 아빠…」'], ['torvald', '토르발: 「이 녀석들, 내 딸 방엔 한 발짝도 못 들인다!」']], cut: ['실 하나가 풀렸다', '실 하나가 풀렸다', '실 하나가 풀렸다'],
    fail: ['mina', '미나: "…아침이 와 버렸어. 괜찮아, 오늘 밤에 또 하면 돼. 이번 루프는 길어."'] },
  nx_1: { spots: [['alffield', 55, 36], ['alffield', 40, 46], ['alffield', 62, 55]], guard: ['lightbat', 'shade'], spirit: true,
    start: [[null, '빛꽃 정령이 금빛 실에 감겨 떨고 있다']], cut: ['정령을 묶은 실이 풀렸다', '정령을 묶은 실이 풀렸다', '노래 한 소절이 들판에 퍼진다'],
    fail: ['bard', '리엘: "…정령이 흩어졌어요. 노래 한 소절도 같이. 괜찮아요. 내일 아침이면 다시 피어 있을 거예요. 그게 이 루프의 유일한 좋은 점이죠."'] },
  nx_2: { spots: [['smithy', 60, 48], ['svfield2', 45, 45], ['svfield2', 57, 54]], guard: ['forgeknight', 'greedghost'],
    cut: ['망치 소리가 한 번 멎는다', '멀리서 브로크의 목소리: "…나르?"', '실이 둥지 안쪽으로 힘없이 늘어진다'] },
  nx_3: { spots: [['jtfield1', 40, 50], ['jtfield1', 46, 46], ['jtfield1', 44, 55]], giant: 'frostgiant',
    start: [[null, '거인: 「…가야… 한다… 마을로…」']], cut: ['거인의 눈에 빛이 돌아온다', '거인의 눈에 빛이 돌아온다', '거인 뵈르: "…뫼크? 여기가 어디냐. 산 위에 있었는데. 꿈을 꾼 것 같다. 아주 긴, 같은 꿈을."'],
    fail: ['mokk', '뫼크: "…아저씨가 안 일어나. 형아, 약속했잖아. <i>울음을 참는다.</i> …내일 아침에 다시 해. 이번엔 꼭이야."'] },
  nx_4: { spots: [['witchmarsh', 35, 46], ['witchmarsh', 44.5, 36], ['witchmarsh', 41.5, 59.5]], guard: ['vanirmage', 'mistraven'], piece: 'nm_loompiece',
    start: [[null, '베틀 조각에서 실이 풀려 나와 마녀들의 손목에 감겨 있다']], cut: ['실 베틀 조각을 주웠다', '실 베틀 조각을 주웠다', '실 베틀 조각을 주웠다'] },
  nx_5: { spots: [['surtthrone', 31.5, 42], ['surtthrone', 36.5, 36.5]], small: true, fight: true,
    cut: ['옥좌 뒤에서 거인의 숨소리가 한 번 크게 들린다', '수르트: 「…손이, 내 손이 된다.」'], fail: ['iska', '이스카: "괜찮아. 등잔은 아직 타. 다음에 또 하자."'] },
  nx_6: { spots: [['nffield1', 46, 48], ['hvergelmir', 36, 44], ['mistvale', 45, 36]], guard: ['draugr', 'iciclewisp'],
    cut: ['땅 밑에서 긴 숨소리가 올라온다', '시그니: 「들었어? 덜 아프대!」', '땅 밑에서 낮은 노래 같은 소리가 올라온다'] },
  nx_7: { spots: [['hlfield1', 45, 55], ['hlfield2', 25, 45], ['hlfield2', 40, 31]], guard: ['helhound', 'wraith'],
    cut: ['늑대 뼈에서 낮은 울음이 새어 나온다', '늑대 뼈에서 낮은 울음이 새어 나온다', '멀리 옥좌 홀에서 방패가 한 번 덜컹거린다'] },
};
function nxCut(id, i) { return !!P.flags['nxk_' + id + '_' + i]; }
function nxDone(id) { return !!P.flags['nxok_' + id]; }
function nxShout(s) { if (s) toast((s[0] ? faceTag(NPC_FACES.includes(s[0]) ? s[0] : null) : '🧵 ') + nmbName(s[1]), s[0] ? 'boss' : 'good', 3000); }
function nxSpot(id, i) {
  const [mid, x, y] = NX[id].spots[i], m = getMap(mid);
  if (!m.isBlocked(x, y)) return [x, y];
  return randomFloor(m, x, y, 3);
}
function nxEnter(m) {
  G.nx = null; if (!nmbOn()) return;
  for (const id in NX) {
    const D = NX[id]; if (!questActive(id) || nxDone(id)) continue;
    const idx = D.spots.map((s, i) => i).filter(i => D.spots[i][0] === m.id && (D.fight || !nxCut(id, i)));
    if (!idx.length) continue;
    if (D.fight && !G.mobs.some(nmBossy)) continue;
    const S = G.nx = { id, D, knots: [], waves: 0, t: D.timer || 0, run: false, cut: 0, extra: [] };
    for (const i of idx) {
      const [x, y] = nxSpot(id, i);
      if (D.giant) { const g = hxMob(D.giant, x, y, false); g.nxGiant = true; g.nxI = i; g.aggro = false; S.extra.push(g); continue; }
      const k = nxKnot(x, y, D.small ? 0.5 : 1); k.nxI = i; S.knots.push(k);
      if (D.spirit) { const [sx, sy] = randomFloor(m, x + 1.2, y + 0.6, 0.8); const sp = hbaProp('nm_spirit', sx, sy); sp.maxHp = sp.hp = k.maxHp * 6; sp.nxSpirit = true; S.extra.push(sp); }
    }
    return;
  }
}
function nxKnot(x, y, mul) { const k = hbaProp('hb_nmxknot', x, y); const L = Math.max(1, P.lv); k.maxHp = k.hp = Math.round(Math.max(800, L * L * 6) * (mul || 1)); k.aggro = false; return k; }
function nxTick(dt) {
  const S = G.nx; if (!S || PS.dead) return;
  const D = S.D, id = S.id;
  if (!questActive(id)) { G.nx = null; return; }
  const near = S.knots.concat(S.extra).some(k => !k.dead && Math.hypot(k.x - PS.x, k.y - PS.y) < 9);
  if (!S.run && near) {
    S.run = true; for (const s of D.start || []) nxShout(s);
    if (D.guard && !D.timer) for (const k of S.knots) if (!k.dead) hxRing(D.guard[Math.floor(Math.random() * D.guard.length)], k.x, k.y, 3, 3, Math.random() < 0.3);
    if (D.giant) for (const g of S.extra) g.aggro = true;
  }
  if (S.run && D.timer) {
    S.t -= dt; S.wt = (S.wt || 0) - dt;
    if (S.wt <= 0 && S.waves < D.waves) { S.waves++; S.wt = D.timer / D.waves * 0.75; const k = S.knots.find(q => !q.dead) || S.knots[0]; for (let j = 0; j < 5; j++) hxMob(D.guard[j % D.guard.length], k.x + rand(-6, 6), k.y + rand(-6, 6), j === 0); toast(`🌙 밤 고블린이 몰려온다 (${S.waves}/${D.waves})`, 'warn', 2000); }
    if (S.t <= 0) { nxFail(id); return; }
  }
}
function nxFail(id) {
  const D = NX[id], S = G.nx; if (D.fail) nxShout(D.fail); sfx('nope');
  for (const k in P.flags) if (k.startsWith('nxk_' + id + '_')) delete P.flags[k];
  if (S && S.id === id) { for (const o of S.knots.concat(S.extra)) if (!o.dead) hbaGone(o); hxClearMobs(); G.nx = null; }
  if (D.piece) removeStack(D.piece, bagCount(D.piece));
  saveGame(); UI.questTracker();
  if (!D.fight) setTimeout(() => { if (G.map && !G.nx) nxEnter(G.map); }, 4000);
}
function nxOk(id) {
  P.flags['nxok_' + id] = true; sfx('quest'); nmSfx('thread_break_all', 'boom'); G.shake = Math.max(G.shake, 6);
  const giver = NPCS[qTurnin(id)]; toast(`🧵 실이 모두 끊어졌다 — ${giver ? giver.name + '에게 알리자' : ''}`, 'good', 3600);
  if (G.nx && G.nx.D.timer) hxClearMobs();
  questCheck(); UI.questTracker(); saveGame();
}
HB.hb_nmxknot = {
  draw(m) { return HB.hb_nmknot.draw(m); },
  kill(m) {
    const S = G.nx; addPx('slash_gold', m.x, m.y, { h: 26 }); addText(m.x, m.y - 1, '실이 끊어졌다', '#ffd166', true); nmSfx('thread_cut', 'enh_ok');
    if (!S || m.nxI == null) return; const id = S.id, D = S.D; S.cut++;
    if (!D.fight) P.flags['nxk_' + id + '_' + m.nxI] = true;
    if (D.piece && !addStack('loot', D.piece, 1)) P.bag.push({ kind: 'loot', id: D.piece, n: 1 });   // v1.11 가방이 가득 차도 잃지 않음 (매듭은 다시 안 생겨 진행이 막히던 문제)
   
    const line = D.cut && D.cut[m.nxI]; if (line) { const sp = line.indexOf(':'); nxShout(sp > 0 && sp < 8 ? [{ '수르트': 'surtr', '시그니': 'signy', '거인 뵈르': null }[line.slice(0, sp)] || null, line] : [null, line]); }
    if (D.giant) { const g = S.extra.find(o => o.nxI === m.nxI); if (g && !g.dead) { hbaGone(g); addText(g.x, g.y - 1.6, '정신을 차렸다', '#bfe6ff', true); } }
    if (D.fight) { if (S.cut >= D.spots.length) toast('🧵 두 가닥을 모두 끊었다 — 이제 이기기만 하면 된다', 'good', 2600); nxFightCheck(); return; }
    if (D.spots.every((s, i) => nxCut(id, i))) nxOk(id);
    else { UI.questTracker(); saveGame(); }
  },
};
function nxFightCheck() {
  const S = G.nx; if (!S || !S.D.fight || nxDone(S.id)) return;
  if (G.mobs.some(o => !o.dead && (o.d.boss || o.d.named) && o.unique)) return;
  if (S.cut >= S.D.spots.length) nxOk(S.id); else { nxShout(S.D.fail); G.nx = null; }
}
function nxSpiritHit(sp) {
  if (sp.hp < sp.maxHp * 0.5 && !sp.nxWarn) { sp.nxWarn = true; nxShout(['bard', '리엘: 「아, 안 돼요. 노래가 갈라져요…」']); }
}
function nxGiantHit(g) {
  if (g.nxKneel) { if (g.hp < g.maxHp * 0.1 && !g.nxWarn) { g.nxWarn = true; nxShout(['mokk', '뫼크: 「형아! 너무 세게 하지 마!」']); } return; }
  if (g.hp < g.maxHp * 0.3) {
    g.nxKneel = true; g.stun = 9999; g.aggro = false; nxShout([null, '거인이 무릎을 꿇었다. 등의 실이 드러난다']);
    const a = g.face + Math.PI, [x, y] = randomFloor(G.map, g.x + Math.cos(a) * 1.6, g.y + Math.sin(a) * 1.6, 0.6); const k = nxKnot(x, y, 0.6); k.nxI = g.nxI; if (G.nx) G.nx.knots.push(k);
  }
}
// 실 끊기 그림: 밤 (꿈을 꾸지 않는 아이)
function nmbDrawTop() {
  const S = G.nx; if (!S || !S.D.night || !S.run) return;
  ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#0a1030'; ctx.fillRect(0, 0, CW, CH); ctx.restore();
  ctx.font = '800 20px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(`🌙 밤이 끝나기까지 ${Math.max(0, Math.ceil(S.t))}초`, CW / 2, bbY(120), '#bfe6ff', 4);
}

// ========== 이야기 흐름 · 게임 고리 (game.js · ui.js 가 부름) ==========
// 의뢰인 · 보고처: 나이트메어에는 헤르모드가 없음 → 발드르. 종막 g6 보고처는 사슬이 풀린 헬 (엔딩이 끝내 줌)
function nmbGiver(id, g, turnin) {
  if (!P || !isNightmare()) return g;
  if (turnin && id === 'g6') return 'hel_rest';
  return g === 'hermod' ? 'baldr' : g;
}
function nmbHideQuest(id) { return false; }
function nmbNoReport(id) { return !!(P && isNightmare() && id === 'g6'); }   // 엔딩이 끝냄
function nmbProg(id) { const q = QUESTS[id]; if (!q || !q.goal || !q.goal.nx) return null; return P.flags['nxok_' + id] ? 1 : 0; }
function nmbReward(id) {
  if (id.startsWith('nxthr_')) { nmbThread(id.slice(6)); return true; }
  if (id === 'nm_relicbox') { const it = makeEquip(randomSlot(), P.lv, 5); if (addEquip(it)) toast(`🎁 유물 장비 상자: <span style="color:#ff4747">[${esc(itemLabel(it))}]</span>`, 'good', 3400); else dropAt(PS.x, PS.y, { kind: 'item', item: it }); return true; }
  for (const k of NMC_IDS) if (id === 'nmc_' + k) { P.flags[NMC[k].flag] = true; nmSfx('contract_' + k, 'levelup'); toast(`🤝 계약 「${NMC[k].name}」 — Ctrl+${NMC[k].key}`, 'good', 4200); UI.hud(); return true; }
  return false;
}
function nmbThread(qid) {
  if (P.flags['thr_' + qid]) return; P.flags['thr_' + qid] = true; if (!addStack('loot', 'nm_threadpiece', 1)) P.bag.push({ kind: 'loot', id: 'nm_threadpiece', n: 1 });
  const n = nmbThreads();
  if (n === 1) nmbPages([['🧵 실 조각', null, '끊어진 실 끝이 손바닥 위에서 굳어 조각이 된다. 금빛이 아니라 아무 색도 없는 투명한 실이다 — 누구의 것도 아닌 실.<div class="qbox">🧵 실 조각 (1/8) — 모을수록 오딘의 실이 너를 붙잡기 어려워진다.</div>']]);
  else if (n >= 8) toast('🧵 실 조각 8/8 — 헬의 옥좌에 묶인 자의 실이 느슨해졌다.', 'good', 5000);
  else toast(`🧵 실 조각 (${n}/8)`, 'good', 3000);
}
// 나이트메어 첫 진입 「피의 달」 → 「세 번째 아침」 (스크립트 1-2 · 2-2)
function nmbOnSwitch(first) {
  if (!isNightmare() || P.quests.n_m0) return;
  setTimeout(() => {
    if (!isNightmare() || P.quests.n_m0) return;
    nmbPages([['📖 피의 달', null, '베틀이 한 바퀴 거꾸로 돌고, 금빛 실이 모든 것을 감아 들였다.<br>그리고 눈을 뜨니, 새싹 마을의 그 아침이다. 같은 햇살, 같은 분수 소리.<br>그런데 하늘 한가운데에 낮인데도 붉은 달이 떠 있다. 달빛을 받은 공기 속에 가는 실 같은 붉은 먼지가 흩날린다.<br>{이름}은 손을 들어 본다. 손끝의 금빛 실은 그대로다. 그리고 이번에는 — 그 실이 어디로 이어지는지 보인다. 마을 밖, 들판 너머, 북쪽 진지 쪽으로. 무언가를 묶으러 가는 실이.<br><br>🌑 <b>나이트메어 회차</b> — 세 번째 루프. 적이었던 자들의 몸에 실이 보이기 시작한다.'],
      [NPCS.mina.name, 'mina', QUEST_TEXT.n_m0.offer + `<div class="qbox"><b>목표</b> ${esc(QUESTS.n_m0.desc)}</div>`]], () => hardAccept('n_m0'));
  }, first ? 5200 : 600);
}
// 퀘스트를 끝냈을 때 (completeQuest)
function nmbQuestDone(id) {
  if (P && isHell() && (id === 'f5' || id === 'l_f5')) delete MAP_CACHE.nidroot;   // v0.68 헬: 족쇄를 깬 뒤 뿌리 맵을 다시 만듦 (니드호그 NPC)
  if (!P || !isNightmare()) return;
  const auto = NMB_AUTO[id];
  if (auto && !P.quests[auto]) setTimeout(() => { if (isNightmare() && !P.quests[auto]) hardAccept(auto); }, 1400);
  if (id === 'f5') delete MAP_CACHE.nidroot;
  if (id === 'n_g7') setTimeout(nmbEnding, 900);
}
// 처치 (killMob)
function nmbKill(mob) {
  if (!P || !isLoopAtLeast('nightmare')) return;
  if (mob.nxSpirit) { nxFail('nx_1'); return; }
  if (mob.nxGiant) { nxFail('nx_3'); return; }
  if (mob.type === 'nm_wolf') { nmcAdd(10); return; }
  if (isHell() && mob.type === 'runeFetter') {   // v0.68 헬 (스크립트_헬 8-5 족쇄 파괴) — 뒤 흐름(l_f5 → l_f6 · 금이 간 룬 · lx_6)은 H5-3
    for (const r of (mob.nmF && mob.nmF.runes) || []) hbaGone(r, false);
    if (mob.nmF && mob.nmF.th) hbaGone(mob.nmF.th, false);
    G.shake = Math.max(G.shake, 12); nmSfx('thread_break_all', 'boom');
    toast('🔗 ' + RF_HELL_TXT.die, 'good', 4200);
    setTimeout(() => nmbSay('nidhogg', RF_HELL_TXT.dieNid), 2200);
    return;
  }
  if (!isNightmare()) return;
  if (mob.type === 'runeFetter') {
    for (const r of (mob.nmF && mob.nmF.runes) || []) hbaGone(r, false);
    G.shake = Math.max(G.shake, 12); nmSfx('thread_break_all', 'boom');
    toast('🔗 일곱 룬이 금 가루가 되어 흩어진다. 마지막 사슬이 끊어지는 소리가 뿌리 전체에 울린다', 'good', 4200);
    setTimeout(() => nmbSay('nidhogg', '니드호그: "…가볍다."'), 2200);
    return;
  }
  if (mob.type === 'tyr') {
    for (const o of G.mobs) if (o.type === 'nm_wolf' && !o.dead) hbaGone(o);
    G.shake = Math.max(G.shake, 12); nmSfx('thread_break_all', 'boom');
    const x = mob.x, y = mob.y;
    setTimeout(() => {
      if (G.map.id !== 'eljudnir') return; nmbPlaceEnd(G.map, x, y);
      nmbPages([['📖 맹세에 묶인 옥좌', null, '마지막 실이 끊어지는 소리가 홀 전체에 울린다. 티르의 검이 바닥에 떨어진다. 천장 너머로 이어지던 금빛 실들이 힘없이 내려앉아 재처럼 흩어진다.<br>동시에, 옥좌 뒤의 사슬이 한 마디씩 풀려 나간다.'],
        [NPCS.tyr_rest.name, 'tyr_wrath', '"…맹세가 끝났다. 처음으로, 내가 끝낸 것이 아닌 맹세가."']], () => { if (!P.quests.n_g7) hardAccept('n_g7'); });
    }, 2400);
    return;
  }
  const B = NM_BOSS[mob.type];
  if (B && B.die && !mob.nmLeft && !(NM_FINAL && NM_FINAL[G.map.id])) setTimeout(() => toast(faceTag(mob.d.face) + B.die, 'boss', 3400), 600);
  if (G.nx && G.nx.D.fight) setTimeout(nxFightCheck, 100);
}
// 티르를 쓰러뜨린 뒤 옥좌 홀: 풀린 헬 · 티르 (조력자)
function nmbPlaceEnd(m, x, y) {
  const has = id => m.npcs.some(n => n.id === id);
  const [hx, hy] = nmbHelSpot(); if (!has('hel_rest')) m.npcs.push({ id: 'hel_rest', x: hx, y: hy });
  if (!has('tyr_rest')) { const c = nmRoomCenter(m), [tx, ty] = x != null ? [x, y] : hbaSpot(c[0], c[1], -100 * NMB_D2R, 5, 0.6); m.npcs.push({ id: 'tyr_rest', x: tx, y: ty }); }
}
// v0.91: 끊긴 진행 잇기 — 막 보스 뒤 자동 퀘스트가 빠진 저장 · 엔딩이 끊겨 회차 클리어가 빠진 저장
const NMB_AUTO = { c5: 'n_c6', d5: 'n_d6', e5: 'n_e6', f5: 'n_f6' };
function nmbCatchUp() {
  for (const q in NMB_AUTO) if (nmbDone(q) && !P.quests[NMB_AUTO[q]]) hardAccept(NMB_AUTO[q]);
  if (nmbDone('n_g7') && !P.flags.nightmareClear && !G.nmEnd) setTimeout(nmbEnding, 1500);
}
// 맵에 들어갈 때 (loadMap → nmMapEnter 다음)
function nmbMapEnter(m) {
  G.nx = null; G.nmbFlash = 0;
  if (!nmbOn()) return;
  if (isNightmare() && !m.inf) nmbCatchUp();
  const add = (id, x, y) => { if (!m.npcs.some(n => n.id === id)) m.npcs.push({ id, x, y }); };
  if (m.id === 'hrungnir' && nmbDone('c5')) { const c = nmRoomCenter(m); add('hrungnir_rest', c[0], c[1]); }
  if (m.id === 'eljudnir' && P.quests.n_g7) { G.mobs.filter(o => o.type === 'tyr').forEach(o => { o.dead = true; }); G.mobs = G.mobs.filter(o => !o.dead); nmbPlaceEnd(m); }
  if (m.id === 'town' && typeof TORVALD_AT !== 'undefined') add('ranya', TORVALD_AT[0] - 1.4, TORVALD_AT[1] + 1.0);
  // 협공 짝 등장 외침 (4천왕 방은 nm_coop 이 함)
  const R = G.nmPair; if (R && !R.pr.final) { const B = NM_BOSS[R.pr.named], t0 = P.mapSeq; if (B && B.partner) setTimeout(() => { if (P.mapSeq === t0) toast(faceTag(R.b.d.face) + B.partner, 'boss', 3600); }, 4600); }
  // 「오딘의 실」 처음 볼 때 (1-4)
  if (G.nmKnots && G.nmKnots.list && G.nmKnots.list.length && !P.flags.nm_threadIntro) { P.flags.nm_threadIntro = true;
    setTimeout(() => nmbPages([['🧵 오딘의 실', null, '보스방 가장자리, 하늘에서 늘어진 금빛 실 세 가닥이 바닥에 매듭으로 박혀 있다. 실은 팽팽하게 당겨져 보스의 몸으로 이어진다.<br>누군가 이 싸움을 위에서 붙잡고 있다.']]), 900); }
  if (m.id === 'eljudnir' && G.mobs.some(o => o.type === 'tyr') && !P.flags.talk_nmtyrIntro) { P.flags.talk_nmtyrIntro = true;
    setTimeout(() => nmbPages([['📖 맹세에 묶인 옥좌', null, '옥좌 홀. 금빛과 검은 반쪽 바닥, 꺼진 화로 넷. 옥좌에는 아무도 앉아 있지 않다.<br>옥좌 앞에 한 신이 서 있다. 오른팔은 손목에서 끝나고, 왼손에 검을 쥐었다. 등에 둥근 방패. 몸 곳곳에 금빛 실이 감겨, 실은 천장 너머로 사라진다.<br>옥좌 뒤, 금빛 사슬에 묶인 마왕 헬이 고개를 들었다.'],
      ['마왕 헬', 'hel_2', '"…왔구나, {이름}. 내 말을 들었군. 이번엔 나를 적으로 만나지 않았어."'],
      ['마왕 헬', 'hel_2', '"그 자는 티르다. 전쟁과 맹세의 신. 오딘이 \'옥좌를 지키겠다\'는 맹세 하나로 그를 여기 세웠다. 맹세의 신은 맹세를 어길 수 없지."'],
      ['전쟁의 신 티르', 'tyr', '"물러나라. 나는 이 옥좌를 지키겠다고 맹세했다. 누구의 옥좌인지도 모른 채."'],
      ['전쟁의 신 티르', 'tyr', '"맹세는 깨지지 않는다. 내 손을 잃은 날에도 깨지 않았다."']]), 1200); }
  nxEnter(m);
}
function nmbTick(dt) {
  if (!P || !isLoopAtLeast('nightmare') || !G.map) return;
  nxTick(dt);
  // 아홉 번째 망치를 끝냈으면: 황금 둥지 협공에서 브로크가 HP 50%에서 스스로 사라짐
  if (isNightmare() && G.map.id === 'hoard' && nmbDone('nx_2')) { const b = G.mobs.find(o => o.type === 'brokk' && !o.dead && o.unique); if (b && b.hp < b.maxHp * 0.5 && !b.nmLeft) { b.nmLeft = true; toast(faceTag(b.d.face) + NM_BOSS.brokk.leave, 'boss', 3600); addPx('poof', b.x, b.y, { sc: 1.6 }); killMob(b); } }
}
// 대화 창 (talk) — 솔비 → 베틀의 소문 시작
function nmbTalkOpts(npc, opts) {
  if (!P || !isNightmare()) return;
  if (npc === 'solbi' && nmbDone('n_d6') && !P.flags.nx4_solbi) opts.unshift({ label: '💬 나무 조각 이야기', fn: () => { P.flags.nx4_solbi = true; saveGame();
    nmbFace('solbi'); UI.dialog(NPCS.solbi.name, '큰 고양이가 이거 물어 왔어. 나무 조각인데 실이 감겨 있어. 늪에 두 개 더 있대. 마녀들이 둘러싸고 있어. 언니한테 갖다줘야 해.<div class="qbox">❗ 여신 프레이야에게서 <b>[실 끊기 5] 베틀의 소문</b>을 받을 수 있다</div>', [{ label: '확인', fn: () => UI.closeModal() }]); } });
}
// 수락 · 완료 대사 (hard.js qText 가 부름)
function nmbQText(id, k) {
  if (!P || !isNightmare()) return null;
  if (id === 'n_e6' && k === 'done') return nmbSurtrScene();
  if (id === 'n_g7' && k === 'done') return QUEST_TEXT.n_g7.done;
  const N = NM_QTEXT[id]; if (!N) return null;
  if (N[k]) return nmbName(N[k]);
  if (k === 'done' && N.add) return nmbName((QUEST_TEXT[id] || {}).done || '') + `<br><br><span class="hardline">🌑 ${nmbName(N.add)}</span>`;
  return null;
}

// ========== 나이트메어 엔딩 (스크립트 9 n_g7 티르 이야기 · 10) ==========
function nmbEnding() {
  if (G.nmEnd) return;
  if (!isNightmare()) return;
  if (!G.running || PS.dead || UI.modal) { setTimeout(nmbEnding, 1500); return; }
  G.nmEnd = true; nmbSettle(); G.storyBgm = 'ending';
  const good = nmbThreads() >= 8;
  const pages = [
    ['📖 사슬을 푸는 손', null, '티르는 떨어진 검을 줍지 않는다. 대신 남은 한 손을 펴서 바라본다.'],
    ['전쟁의 신 티르', 'tyr_wrath', '"나는 오딘의 맹세로 묶여 있었다. 맹세를 받은 자는 맹세한 자를 마음대로 쓴다. 그것이 맹세의 무게다."'],
    ['전쟁의 신 티르', 'tyr_wrath', '"들어라, 실을 끊는 자여. 오딘의 베틀은 흘리드스캴프에 있다. 아스가르드의 꼭대기, 그의 높은 자리 곁에. 베틀 앞에는 노른 하나가 묶여 있다. 막내, 스쿨드."'],
    ['전쟁의 신 티르', 'tyr_wrath', '"아스가르드로 가는 길은 비프로스트다. 그 다리는 라그나로크 날마다 무너지도록 짜였다. 하지만 다리가 무너지기 전 한순간, 끝이 하늘에 닿는다. 그 순간에 다리 끝에 서 있는 자만이 건널 수 있다."'],
    ['전쟁의 신 티르', 'tyr_wrath', '"나는 너와 함께 가지 않는다. 이 손으로는 너를 지킬 수 없다. 하지만 길은 알려 주었다. 그것이 내가 지킬 수 있는, 내 첫 번째 맹세다."'],
    ['마왕 헬', 'hel_2', '"그럼 가자. 비프로스트 끝으로. 니드호그도 오겠다더군. 용이 다리 위에서 기다린다."'],
    ['📖 비프로스트 끝', null, '헬헤임의 하늘을 가로질러, 무지개 다리의 끝. 붉은 달이 다리 위에 낮게 걸려 있다.<br>{이름}의 곁에 마왕 헬이 서고, 다리 난간 위에 니드호그가 날개를 접고 앉는다. 적이었던 자들이 같은 쪽을 바라본다.<br>다리 끝이 흔들린다. 무지개가 실처럼 한 올씩 풀려 나가기 시작한다. 늘 그랬듯이.<br>그런데 이번에는 — 무너지는 다리 끝에서, 하늘 위로 아주 가는 길 하나가 잠깐 이어진다. 금빛이 아닌, 투명한 길.<br><br>' +
      (good ? '손에 쥔 여덟 조각이 한꺼번에 빛난다. 투명한 실이 서로 엮여 한 가닥의 밧줄이 되어, 하늘 위의 길 끝에 걸린다.<br>미나의 꿈, 리엘의 노래, 브로크의 망치, 거인의 맹세, 프레이야의 북, 수르트의 빈손, 니드호그의 뿌리, 티르의 맹세 — 모두 끊어 낸 실이다. 끊긴 실은 베틀로 돌아가지 않았다. {이름}에게 남았다.<br>이번 되감기는, 이 밧줄을 끊지 못할 것이다.'
        : `손에 쥔 실 조각이 빛나지만, 하늘 위 길에 닿기에는 조금 짧다. 끊지 못한 실들이 아직 어딘가에서 누군가를 묶고 있다. <span class="sd">(실 조각 ${nmbThreads()}/8)</span>`)],
    ['📖 스쿨드의 목소리', null, '다리가 무너지기 직전, 하늘 위에서 목소리가 내려온다. 어린 목소리. 하지만 아주 오래된 목소리.'],
    ['스쿨드 (목소리)', null, '"…들려? 실 없는 사람."'],
    ['스쿨드 (목소리)', null, '"베틀은 아스가르드에 있어. 나는 그 앞에 묶여 있어. 오딘이 내 손으로 실을 짜게 해. 미래를 짜는 손으로, 같은 날만."'],
    ['스쿨드 (목소리)', null, '"늪에 북을 던진 건 나야. 거인의 심장에 금을 낸 것도, 용의 족쇄에 틈을 낸 것도. 너한테 닿으라고."'],
    ['스쿨드 (목소리)', null, '"다음엔… 나를 찾아 줘. 길은 이제 너한테 있어."'],
    ['마왕 헬', 'hel_2', '"{이름}. 다음 루프에서도 나는 기억하겠다. 이번엔 약속할 수 있다."'],
    ['니드호그', 'nidhogg_rest', '"다리 끝에서 기다리지. 몇 번째든."'],
    ['📖 되감김', null, '하늘 꼭대기에서 거대한 베틀이 다시 한 바퀴 거꾸로 돈다. 붉은 달이 실처럼 풀려 나가고, 모든 것이 서막의 그 아침으로 감겨 들어간다.<br>하지만 이번에는, 감기는 실 사이로 {이름}의 손이 무언가를 꽉 쥐고 있다.'],
  ];
  nmbPages(pages, nmbFinish);
  setTimeout(() => nmSfx('thread_unravel', 'magic'), 400);
}
function nmbSettle() { if (questActive('g6')) completeQuest('g6'); else loopClear(); }   // v0.91: 회차 클리어는 이야기 앞에서 — 이야기 도중에 꺼도 헬이 열림
function nmbFinish() {
  delete MAP_CACHE.town; delete MAP_CACHE.eljudnir;
  G.storyBgm = 'ending'; saveGame(); setTimeout(() => { UI.showFinalClear(); G.nmEnd = false; }, 600);
}
