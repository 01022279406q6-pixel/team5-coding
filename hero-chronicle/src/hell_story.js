// v0.69 헬 이야기 ① (팀원 C) — 헬_기획안 7장 · 5-1 · 6장, 스크립트_헬 1 ~ 6장
//   메인 l_m0 · l_a5 · l_b6 · l_c6 · l_d6 / 로키 거점 NPC / 화해 대사 · 헬 막 클리어 창 / 금이 간 룬 · 스쿨드의 목소리 / 「스쿨드의 매듭」 lx_0 ~ lx_4
//   다른 사람 파일은 고치지 않고 전역 함수를 감싸서 붙임 (이 파일은 hell_media.js 앞, 거의 마지막에 읽힘).
//   깃발: knot_crack_<m|a|b|c|d> 막 보스의 금 간 룬 · knot_<n> 풀린 룬 · hlok_<퀘스트> 목표 달성 · hlm0_loki · hlc6_1 · hl_loki_<막> 로키 첫 대화
//   팀원 D 와 잇는 깃발: l_d6 완료 → P.flags.nmc_seidr (보상 'nmc_seidr' — nm_contract.js NMC.seidr) · l_c6 완료 → P.flags.hl_hrungnir_shop
//   l_c6 의 「상점 살펴보기」는 D 가 켜는 P.flags.hl_hrungnir_shop_seen 을 읽음.

function hsOn() { return !!(P && P.mode === 'hell'); }
function hsDone(id) { return !!(P.quests[id] && P.quests[id].state === 'done'); }
function hsAct() { return !!(P && hsOn() && G.map && !G.map.inf && !G.map.asgard && !G.map.showroom); }
function hsFree(m, x, y) { if (!m.isBlocked(x, y)) return [x, y]; for (let r = 0.5; r < 6; r += 0.5) for (let a = 0; a < 6.28; a += 0.5) { const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (!m.isBlocked(px, py)) return [px, py]; } return [x, y]; }
function hsSkuldPages(pages, done) { G.hsSkuld = true; nmbPages(pages, () => { G.hsSkuld = false; if (done) done(); }); }

// ---------- 퀘스트 (헬_기획안 7장 · 6-2 표 — minLv 는 노말 기준) ----------
const HS_KNOT_XP = { 0: 'm5', 1: 'a4', 2: 'b5', 3: 'c5', 4: 'd5' };
Object.assign(QUESTS, {
  l_m0: { main: true, loop: 'hell', name: '[헬] 네 번째 아침', giver: 'mina', desc: '잿빛 하늘 아래 네 번째 아침. 미나는 석판 앞에 낯선 사람이 서 있다고 한다. 가 보자.', goal: { hl: true }, goalTxt: '연대기 석판 앞의 낯선 사람과 대화', reward: { gold: 4000, xp: 3000, items: ['hp_l', 'hp_l', 'mp_m'] }, minLv: 11 },
  l_a5: { main: true, auto: true, loop: 'hell', name: '[헬] 빛의 길', giver: 'eirin_rest', desc: '시험을 마친 에이린이 요정 기사단의 이야기를 들려주겠다고 한다. (빛의 전당 수련장)', goal: { hl: true }, goalTxt: '수련장의 에이린과 대화', reward: { gold: 10000, xp: 5000, items: [] }, minLv: 21 },
  l_b6: { main: true, auto: true, loop: 'hell', name: '[헬] 베틀 북의 모양', giver: 'eitri', turnin: 'brokk_rest', desc: '에이트리와 브로크 형제가 무언가를 기억해 냈다고 한다. (니다벨리르 대장간)', goal: { hl: true }, goalTxt: '에이트리 · 브로크와 대화', reward: { gold: 16000, xp: 7000, items: [] }, minLv: 41 },
  l_c6: { main: true, auto: true, loop: 'hell', name: '[헬] 스림헤임의 새 상인', giver: 'hrungnir_rest', turnin: 'hrungnir_shop', desc: '결투를 마친 흐룽니르가 스림헤임에서 장사를 하겠다고 한다.', goal: { hl: true, n: 2 }, goalTxt: '결투장의 흐룽니르와 대화 → 스림헤임의 흐룽니르 상점 살펴보기', reward: { gold: 26000, xp: 11000, items: ['hl_shop'] }, minLv: 56 },
  l_d6: { main: true, auto: true, loop: 'hell', name: '[헬] 세이드의 모래시계', giver: 'freyja', desc: '프레이야가 정원에서 기다리고 있다. 너에게 줄 것이 있다고 한다.', goal: { hl: true }, goalTxt: '프레이야의 정원에서 프레이야와 대화', reward: { gold: 36000, xp: 12000, items: ['nmc_seidr'] }, minLv: 69 },
  lx_0: { loop: 'hell', name: '[스쿨드의 매듭 1] 종이 울리기 전에', giver: 'mina', desc: '그롬이 남긴 금 간 룬을 석판에 올리자 룬 조각 넷이 마을 밖으로 흩어졌다. 아침 종이 울리기 전에(150초) 조각 넷을 모두 모아 오자.', goal: { hl: true }, goalTxt: '룬 조각 4개를 석판에 올리기', after: 'm5', needFlag: 'knot_crack_m', minLv: 11 },
  lx_1: { loop: 'hell', name: '[스쿨드의 매듭 2] 노래 한 곡이 끝나기 전에', giver: 'bard', desc: '리엘은 노래로 금 간 룬을 붙일 수 있다고 한다. 노래 한 곡이 끝나기 전에(180초) 빛꽃 들판의 빛나는 꽃잎 다섯 장을 모아 오자.', goal: { hl: true }, goalTxt: '빛나는 꽃잎 5장을 리엘 곁의 룬에 올리기', after: 'a4', needFlag: 'knot_crack_a', minLv: 21 },
  lx_2: { loop: 'hell', name: '[스쿨드의 매듭 3] 화로가 식기 전에', giver: 'nar', desc: '금 간 룬을 다시 붙이려면 화로가 뜨거워야 한다. 화로가 식기 전에(150초) 용암 강 기슭에서 꺼지지 않는 숯 세 자루를 날라 오자.', goal: { hl: true }, goalTxt: '꺼지지 않는 숯 3자루를 에이트리의 화로에 넣기', after: 'b5', needFlag: 'knot_crack_b', minLv: 41 },
  lx_3: { loop: 'hell', name: '[스쿨드의 매듭 4] 눈보라가 덮기 전에', giver: 'mokk', desc: '금 간 룬에서 풀린 실이 산 위 거인의 발자국으로 이어진다. 잿눈보라가 덮기 전에(150초) 발자국 다섯 개를 차례로 밟아 끝까지 따라가자. (거인의 뼈 빙하)', goal: { hl: true }, goalTxt: '거인의 발자국 5개를 차례로 밟기', after: 'c5', needFlag: 'knot_crack_c', minLv: 56 },
  lx_4: { loop: 'hell', name: '[스쿨드의 매듭 5] 밀물이 들기 전에', giver: 'solbi', turnin: 'freyja', desc: '프레이야의 세이드로 금 간 룬의 그림자가 갈대 늪에 비쳤다. 밀물이 들기 전에(150초) 늪에 흩어진 룬의 그림자 넷을 찾아 밟자.', goal: { hl: true }, goalTxt: '갈대 늪의 룬 그림자 4개 밟기', after: 'd5', needFlag: 'knot_crack_d', minLv: 69 },
});
for (const n in HS_KNOT_XP) { const q = QUESTS['lx_' + n], src = QUESTS[HS_KNOT_XP[n]]; q.reward = { gold: 0, xp: Math.round(src.reward.xp * 0.5), items: ['hl_knot_' + n, 'hl_ancbox_' + n] }; q.minLv = src.minLv || q.minLv; }

// ---------- NPC ----------
Object.assign(NPCS, {
  eirin_rest: { name: '요정 기사 단장 에이린', title: '검을 내려놓은 자', color: '#e8f0ff', hair: '#f4f0d0' },
  brokk_rest: { name: '브로크의 망령', title: '화로 곁의 형', color: '#8a9a9a', hair: '#c9d0d0', beard: true },
});
TALK.eirin_rest = ['검을 꽂아 두니 손이 허전하다. 이상하게, 나쁘지 않다.', '빛의 길 끝의 금빛 지붕. 그 아래에서 누군가 울고 있는 꿈을 꿨다.'];
TALK.brokk_rest = ['망치를 안 드니 손이 심심하군. 망령이 심심한 것도 처음이다.', '에이트리가 마지막 칼을 벼린다더라. 내가 보는 앞에서. 그거면 됐다.'];
NMB_NPC_ART.eirin_rest = { art: 'elfCaptain', size: 1.7, face: 'elfCaptain_2' };
NMB_NPC_ART.brokk_rest = { art: 'brokk', size: 1.8, face: 'brokk_2' };
for (const f of ['loki', 'skuld', 'elfCaptain_2', 'brokk_2', 'hrungnir_2', 'elfCaptain_1', 'brokk_1', 'brynhild_1', 'brynhild_2']) if (!NPC_FACES.includes(f)) NPC_FACES.push(f);
const HS_FACE = { eirin_rest: 'elfCaptain_2', brokk_rest: 'brokk_2', hrungnir_rest: 'hrungnir_2' };
{ const orig = UI.dialog; UI.dialog = function (name, text, opts) { if (hsOn() && this.face && HS_FACE[this.face]) this.face = HS_FACE[this.face]; return orig.call(this, name, text, opts); }; }
// 브로크의 망령은 반투명
{ const orig = nmbDrawNpcArt; nmbDrawNpcArt = function (n, sx, sy) { if (n.id !== 'brokk_rest') return orig(n, sx, sy); ctx.save(); ctx.globalAlpha = 0.55; const r = orig(n, sx, sy); ctx.restore(); return r; }; }

// ---------- 풀린 룬 · 금이 간 룬 (1-8 · 1-9) ----------
LOOT.skuldknot = { name: '풀린 룬', icon: '🪢', price: 0, special: true, desc: '오딘의 룬인 척 아래 세계로 떨어진 실 매듭. 베틀 앞에 묶인 노른이 너에게 닿으라고 하나씩 내려보낸 것.' };
ICON_ART.add('icon_skuldknot');
{ const orig = itemIconKey; itemIconKey = function (e) { return e && e.id === 'skuldknot' ? 'icon_skuldknot' : orig(e); }; }
{ const d0 = LOOT.crackrune.desc; Object.defineProperty(LOOT.crackrune, 'desc', { get() { return hsOn() ? '지난 루프들에서 얻은 룬과 같은 문양. 금이 간 자리가 이번엔 매듭처럼 꼬여 있다. 귀에 대면 아주 작은 목소리가 들린다.' : d0; }, configurable: true }); }
function hsKnots() { return Object.keys(P.flags).filter(k => /^knot_\d$/.test(k) && P.flags[k]).length; }
// 막 보스 → [막 글자, 땅 이름, 스쿨드의 목소리]
const HS_CRACK = {
  grom: ['m', '미드가르드', '…여기야. 아니, 아직 거기겠구나. 괜찮아. 시간은 내가 좀 알아.'],
  elfCaptain: ['a', '알프헤임', '노래가 자랐다며. 들었어. 베틀 위까지 들렸어.'],
  fafnir: ['b', '스바르트알프헤임', '북은 내가 던졌어. 손이 떨려서 늪에 떨어졌지만. 반쪽은 아직 여기 있어.'],
  hrungnir: ['c', '요툰헤임', '언니들은 날 막내라고 불러. 미래를 맡은 막내. 근데 나는 한 번도 미래를 짜 본 적이 없어.'],
  brynhild: ['d', '바나헤임', '모래시계는 거꾸로 세워도 모래가 떨어져. 오딘은 그걸 몰라. 떨어지는 걸 멈추려고만 해.'],
};
function hsGiveCrack(type, quiet) {
  const C = HS_CRACK[type]; if (!C || P.flags['knot_crack_' + C[0]]) return false;
  P.flags['knot_crack_' + C[0]] = true;
  if (!addStack('loot', 'crackrune', 1)) dropAt(PS.x, PS.y, { kind: 'loot', id: 'crackrune', n: 1 });
  toast(`💠 금이 간 오딘의 룬 (${C[1]}) — 금 사이로 가는 목소리가 새어 나온다`, 'good', 4200);
  if (!quiet) setTimeout(() => { if (!hsOn()) return; if (UI.modal) { nmbSay('skuld', '스쿨드 (목소리): ' + C[2], 4200); return; } hsSkuldPages([['스쿨드 (목소리)', 'skuld', C[2]]]); }, 1800);
  return true;
}
// 스쿨드 장면 동안 이야기 BGM (bgm_story_skuld)
{ const orig = bgmWant; bgmWant = function () { if (G.hsSkuld && UI.modal && G.running && G.map) return 'story_skuld'; if (!UI.modal) G.hsSkuld = false; return orig(); }; }

// ---------- 화해 대사 (5-1 · 스크립트 각 막 「화해 (처치)」 · 「네임드 화해 한 줄」) ----------
const HS_RECON = {
  grom: [null, '그롬: "…끊어졌다. 이번엔 네가 먼저 왔구나. 네 번 만에 처음으로 인사를 받는다. 이 룬, 가져가라. 금 간 데서 꼬마 목소리가 나더라. 날 부른 게 아니라 널 부르는 거였다."'],
  elfCaptain: ['elfCaptain_2', '에이린: "…검이 가볍다. 이번엔 쓰러진 게 아니라 내려놓은 것이다. 실을 끊는 자여, 수련장에서 기다리겠다. 들려줄 이야기가 있다."'],
  brokk: ['brokk_2', '브로크: "고맙다, 꼬마. …아니, 이건 나르에게 할 말이군. 에이트리에게 가라. 할 얘기가 있다."'],
  fafnir: [null, '파프니르: "…다 셌다. 처음으로 끝까지 셌다. 늘 같은 개수더군. 누가 정해 놓은 개수. 탐욕도 실이었다. 가져가라, 실 끊는 자. 금 말고 이 룬을. 금은— 이제 됐다."'],
  hrungnir: ['hrungnir_2', '흐룽니르: "…끊어졌다. 심장이 내 박자로 돌아왔다. 작은 자여, 결투는 여기까지다. 이제 장사 얘기를 하자."'],
  brynhild: ['brynhild_2', '브륀힐드: "…창을 내려놓는다. 에인헤랴르는 매일 죽고 매일 살아난다. 발할라에선 그것을 영광이라 부르지. 내 자매 시그룬이 그들을 이끈다. 위에서 그 아이를 만나거든… 오늘은 다른 날이라고 말해 다오. 너는 나를 골라 주었다. 이번엔 내가 골라진 쪽이다."'],
  mothQueen: [null, '🦋 나방 여왕이 날개를 접는다. 빛을 다 먹지 않고 남겨 둔다…'],
  thornGuard: [null, '가시덩굴 숲의 수호자: "서둘러라, 작은 자여. 다리가 너를 기다린다."'],
  forgeGolem: [null, '용광로 골렘: "열한 번째는… 없다. 쉬어도 된다."'],
  bergrisi: [null, '베르그리시: "이번엔… 산이 먼저 쉰다."'],
  illusionist: [null, '환술사: "진짜는 늦지 않는 것이다. 가라, 진짜."'],
  hildisvini: [null, '🐗 힐디스빈이 코를 킁킁거리며 금가루를 털어 낸다'],
  witchfire: [null, '쌍둥이 마녀: "먼저 가. …아니, 같이 가자. 이번엔."'],
};
HS_RECON.witchfrost = HS_RECON.witchfire;
function hsKill(mob) {
  if (!hsAct() || !mob || mob.lxScout == null && !mob.d) return;
  if (mob.lxScout != null) { lxScoutDown(mob); return; }
  const R = HS_RECON[mob.type];
  if (R && mob.unique) {
    const twin = (mob.type === 'witchfire' || mob.type === 'witchfrost');
    if (!twin || !G.mobs.some(o => o !== mob && (o.type === 'witchfire' || o.type === 'witchfrost') && !o.dead)) {
      sfx('reconcile_bell'); setTimeout(() => toast(faceTag(R[0]) + R[1], 'boss', 6500), 300);
    }
  }
  if (HS_CRACK[mob.type] && mob.unique) setTimeout(() => hsGiveCrack(mob.type), 1400);
}
{ const orig = hardKill; hardKill = function (mob) { orig(mob); try { if (hsOn()) hsKill(mob); } catch (e) { console.error(e); } }; }
// 「기억으로 건너뛰기」로 막을 넘겨도 금 간 룬은 받음 (lx 가 열리도록) · 1막을 건너뛰면 l_a5 도 받아 둠
{ const orig = skipAct; skipAct = function (a) { const was = hsOn() && canSkipAct(a); orig(a); if (!was) return; hsGiveCrack(a === 0 ? 'grom' : 'elfCaptain', true); if (a === 1 && !P.quests.l_a5) hardAccept('l_a5'); }; }

// ---------- 보스방 입장 대사 (2-5 · 3-5 · 4-5 · 5-5 · 6-5) ----------
const HS_ENTER = {
  grom: [null, '⚔️ 그롬: "…왔냐. 이번엔 내가 기다렸다. 몸이 또 끌려 나왔지만, 머리는 맑다. 들리냐, 모래 소리. 저게 다 떨어지기 전에 끝내 줘."'],
  elfCaptain: ['elfCaptain_1', '⚔️ 에이린: "기다렸다, 실을 끊는 자여. 검이 먼저 나간다. 내 뜻이 아니니 용서해라. 오래 끌지 말아 다오."'],
  brokk: ['brokk_1', '⚔️ 브로크: "…꼬마의 친구로구나. 해가 졌다. 몸이 망치를 든다. 미안하다. 빨리 끝내라."'],
  fafnir: [null, '⚔️ 파프니르: "내 황금… 하나, 둘, 셋… 왔구나, 실 끊는 자. 세던 걸 멈출 수가 없다. 금이 아니라 실을 세고 있는 것 같다."'],
  hrungnir: ['hrungnir_1', '⚔️ 흐룽니르: "왔구나, 내 계약자여. 몸이 또 끌려 나왔다. 우습지 않으냐, 내 심장을 네게 주고도 너와 싸운다. 빨리 쳐라. 빚은 결투가 끝난 뒤에 갚겠다."'],
  brynhild: ['brynhild_1', '⚔️ 브륀힐드: "심판받을 자여. …아니. 오늘은 내가 묻겠다. 너는 매일 같은 날을 산 적이 있느냐. 나는 매일 같은 병사를 데려간다. 같은 들판에서, 같은 상처로 죽은."'],
};
const HS_QUIET_MSG = { alfarena: '🗡️ 수련장 바닥에 검 한 자루가 꽂혀 있다. 그 위로 금가루가 쌓인다.', hrungnir: '🪨 결투장 한가운데, 흐룽니르가 앉아 가슴의 돌 심장을 두드린다. 쿵.', witchmarsh: '🌊 갈대 늪 — 바람에서 밀물 냄새가 난다.' };
{ const orig = nmBossMsg; nmBossMsg = function (m) {
  if (hsOn() && m && !m.inf && !m.asgard) {
    if (hsQuiet(m.id)) return HS_QUIET_MSG[m.id] ? [null, HS_QUIET_MSG[m.id]] : null;
    if (m.bossRoom && m.uniques) for (const u of m.uniques) if (HS_ENTER[u.type]) return HS_ENTER[u.type];
  }
  return orig(m);
}; }
// 이야기 장면 동안 보스방을 비워 둠 (l_a5 수련장 · l_c6 결투장 · lx_4 갈대 늪)
function hsQuiet(id) {
  if (!hsOn()) return false;
  if (id === 'alfarena') return questActive('l_a5') && !P.flags.hlok_l_a5;
  if (id === 'hrungnir') return questActive('l_c6') && !P.flags.hlc6_1;
  if (id === 'witchmarsh') return !!(G.lx && G.lx.id === 'lx_4');
  return false;
}
{ const orig = nmbSkipUnique; nmbSkipUnique = function (m, u) { if (hsQuiet(m.id)) return true; return orig(m, u); }; }
{ const orig = actBossOf; actBossOf = function (id) { if (hsQuiet(id)) return null; return orig(id); }; }

// ---------- 막 클리어 창 (STORY_CLEAR.hlAct — story.js) ----------
function hsClearHtml(d) { const img = d.face ? `<img class="cface" src="media/faces/${d.face}.webp" alt="">` : ''; return `<div class="dbox center clear">${img}<p class="cquote">${d.who}: "${d.line}"</p><h1>${d.title}</h1><p>${d.body}</p><p class="sd">${d.sd}</p><button class="btn big" onclick="UI.closeModal()">${d.btn}</button></div>`; }
function hsShowClear(n) {
  const d = STORY_CLEAR.hlAct[n]; jingle(d.jingle); if ('bgm' in d) G.storyBgm = d.bgm;
  const el = UI.openClear(); if (d.sfx) sfx(d.sfx); el.innerHTML = hsClearHtml(d);
}
{ const o1 = UI.showActClear, o0 = UI.showPrologueClear;
  UI.showActClear = function (n) { if (hsOn() && STORY_CLEAR.hlAct && STORY_CLEAR.hlAct[n]) return hsShowClear(n); return o1.call(this, n); };
  UI.showPrologueClear = function () { if (hsOn() && STORY_CLEAR.hlAct && STORY_CLEAR.hlAct[0]) return hsShowClear(0); return o0.call(this); }; }

// ---------- 퀘스트 대사 ----------
Object.assign(QUEST_TEXT, {
  l_m0: { offer: '{이름}! 네 번째야. 인사는 생략! 그 대신 이상한 거 하나. 석판 앞에 초록 옷 입은 아저씨가 있어. 아침부터. 너 기다린대. 이름 물어봤더니 \'맞혀 봐\' 이러더라. …가 볼래?',
    done: '어땠어? 거짓말쟁이 같지? 근데 그 아저씨가 나한테 \'네가 제일 먼저 기억했지\'라고 했어. 그건 맞는 말이잖아. …그럼 반은 믿어 줄게.', rewardText: '경험치 · 골드 · 큰 HP 물약 2 · 중간 MP 물약 1' },
  l_a5: { offer: '', done: '맹세하마. 네가 저 위로 갈 때, 알프헤임의 빛이 등 뒤를 비추겠다. 이번엔 내 뜻으로 하는 맹세다.', rewardText: '경험치 · 골드' },
  l_b6: { offer: '', done: '<i>브로크가 숯 그림 위에 반투명한 손을 얹는다. 숯 가루가 금빛으로 변해 {이름}의 손등에 작은 북 모양으로 남는다.</i>', rewardText: '경험치 · 골드' },
  l_c6: { offer: '', done: '어떠냐. 그뤼드가 노려보더군. 거인끼리 경쟁이다. 좋다. 결투보다는 낫다.', rewardText: '경험치 · 골드 · 스림헤임에 상인 흐룽니르' },
  l_d6: { offer: '', done: '울지 않을게. 이번엔 웃으면서 보내 줄 거야. 스쿨드를 데려와 줘. 노른들이 다시 실을 짜면… 우리 모두 내일을 볼 수 있어.', rewardText: '경험치 · 골드 · 계약 Ctrl+4 「세이드의 모래시계」' },
  lx_0: { offer: '그 룬, 금이 간 데서 목소리 났지? 나도 들었어! 석판에 올려 보자. 석판이 고쳐 줄지도 몰라. …어? 조각이 튀어 나갔어! 넷! 종 울리기 전에 다 찾아와야 해. 종 울리면 아침이 다시 시작되는 것 같아서 싫어!',
    done: '<i>네 조각을 석판에 올리자 금이 스르르 붙는다. 그리고 다 붙는 순간, 룬이 룬이기를 그만둔다. 손바닥 위에 남은 것은 작은 실 매듭 하나.</i><br><br>실이었어…! 룬인 척한 실! 그 목소리 주인이 만든 거지? 우리한테 닿으라고. …{이름}, 이거 네가 갖고 있어. 나는 내 몫으로 이 얘기를 기억할게.', rewardText: '풀린 룬 1 · 고대 장비 상자 1 · 경험치' },
  lx_1: { offer: '그 룬, 금 사이에서 노래가 새어요. 아주 작게. 제 노래랑 박자가 같아요. 제가 한 곡 부를게요. 그동안 들판에서 빛나는 꽃잎을 모아 주세요. 꽃잎이 노래를 붙잡아 줄 거예요. …노래는 한 번만 불러요. 같은 노래를 두 번 부르는 건 이제 싫거든요.',
    done: '<i>마지막 꽃잎이 내려앉고 마지막 음이 끝나는 순간, 룬이 풀려 매듭이 된다. 매듭이 리엘의 노래를 한 번 더 따라 부른다 — 리엘보다 높은, 어린 목소리로.</i><br><br>들으셨어요? 매듭이 노래했어요. 제 노래의 새 소절을 불러 준 게 이 목소리였어요. …이분을 찾으러 가는 거죠? 그럼 이 노래, 끝까지 다 불러 드려야겠네요.', rewardText: '풀린 룬 1 · 고대 장비 상자 1 · 경험치' },
  lx_2: { offer: '아버지 대장간 화로는 이제 내가 지켜. 큰아버지가 그러는데, 그 룬은 불로 붙이는 거래. 근데 화로가 금방 식어. 숯이 모자라. 용암 강 기슭에 \'꺼지지 않는 숯\'이 있어. 세 자루! 화로 식기 전에! 나는 풀무 밟고 있을게!',
    done: '<i>세 번째 숯이 들어가자 화로가 하얗게 탄다. 에이트리가 집게로 룬을 꺼내 모루에 올리고, 브로크의 반투명한 손이 그 위에 겹친다. 두 형제가 한 번 두드리자 — 룬이 풀린다. 쇠가 아니라 실이었다.<br>매듭 가운데 작은 구멍이 나 있다. 베틀 북과 같은 모양의 구멍.</i><br><br>봤어? 아버지랑 큰아버지랑 같이 두드렸어! 아니, 에이트리 아저씨랑 큰아버지! …아무튼! 이거 네 거. 화로에서 나왔으니까 뜨거우니 조심해. 안 뜨겁다고? 이상하네.', rewardText: '풀린 룬 1 · 고대 장비 상자 1 · 경험치' },
  lx_3: { offer: '형아, 이 룬에서 실이 나와서 산 쪽으로 가! 거인 발자국 위로! 근데 재가 막 내려서 발자국이 금방 없어져. 내가 길 아니까 같이 가자! 아, 나는 느리니까 형아가 먼저 뛰어. 나는 뒤에서 소리칠게!',
    done: '<i>다섯 번째 발자국 끝, 산꼭대기 바위 위에 룬 조각이 얹혀 있다. 누군가 아주 큰 손으로 조심스럽게 올려 둔 것처럼. 조각을 룬에 맞추자 룬이 풀린다. 매듭 하나 — 거인의 손가락에 걸렸던 듯 한쪽이 납작하게 눌려 있다.</i><br><br>이거 흐룽니르 아저씨가 올려 둔 거래! 아저씨가 몸이 끌려가기 전에, 실을 따라 올라가서 놓고 왔대. 기억 안 났는데 지금 났대. 형아 주라고! 아저씨네 가게에서 공짜로 바꿔 준대. 아니, 안 바꿔도 된대.', rewardText: '풀린 룬 1 · 고대 장비 상자 1 · 경험치' },
  lx_4: { offer: '고양이가 룬 냄새를 맡았어! 늪에 똑같은 냄새가 네 군데 있대. 근데 밀물이 오면 늪이 다 잠겨. 뇨르드 아저씨가 오늘은 밀물이 일찍 온대!<br><br><b>프레이야</b>: "세이드로 읽어 보니, 이 룬은 반쯤 늪에 빠져 있어. 그림자가 네 군데. 밀물이 오면 그림자도 잠겨. 고양이를 따라가. 그 아이 코는 세이드보다 정확해."',
    done: '<i>네 그림자가 조각이 되어 프레이야의 손바닥 위로 모인다. 프레이야가 숨을 한 번 불자 룬이 풀린다. 매듭 — 그리고 매듭 안쪽에 아주 작은 모래알 하나가 갇혀 있다. 움직이지 않는 모래.</i><br><br>모래가 멈춰 있어. 스쿨드가 매듭 속에 시간을 한 알 넣어 보냈어. …이건 세이드가 아니야. 노른의 일이야. 그 아이는 베틀 앞에서도 할 수 있는 걸 다 하고 있었어.', rewardText: '풀린 룬 1 · 고대 장비 상자 1 · 경험치' },
});
// 노말 메인 퀘스트의 헬 대사 (스크립트 2-3 · 3-3 · 4-3 · 5-3 · 6-3 — offer · done 은 바꿔 쓰기, add 는 완료 끝에 한 줄)
const HL_QTEXT = {
  m1: { offer: '또… 아니, 이번엔 \'또\'라고 하지 않겠네. 말랑이 열 마리. 오늘은 빨리 끝내고 쉬게나. 자네 얼굴이 바빠 보여.', done: '벌써? 허허, 서두르는구먼. 좋네. 그 서두름이 어디로 가는지 이 늙은이도 보고 싶군.' },
  m2: { add: '깃발에 금가루가 묻어 있었다고? 고블린 녀석들도 잿빛 하늘이 싫은 모양이야.' },
  m3: { add: '(상인 도리) 왕 말랑이가 이번엔 동굴에 있었다고요? 그리고 쓰러지면서 \'고마워\'…? 말랑이가요?' },
  m4: { done: '네 번째로 이 자리에 오셨네요. 이제는 제가 당신의 첫 제자였다고 말하고 다니려고요.' },
  m5: { desc: '고블린 진지의 트롤 대장 그롬. 진지 입구의 붉은 포탈로 들어가 그롬을 쓰러뜨리자.', offer: '그롬이네. 그런데 정찰 나간 녀석들 말이, 그롬이 진지 입구에 나와서 북쪽 길만 보고 있다더군. 누가 오길 기다리는 것처럼. …자네겠지?', done: '해치웠… 아니, 화해했다고? 그롬하고? 허허! 그 녀석이 마지막에 \'이번엔 네가 먼저 왔구나\' 했다고? 네 번을 싸우고서야 인사를 했구먼.' },
  a0: { done: '네 번째 오시는 거죠. 이번엔 마중을 나왔어요. …다리 끝에 초록 망토 입은 분이 서 계시던데, 일행이세요? 저를 보고 윙크를 하던데요.' },
  a1: { add: '꽃 말랑이들 위로 금가루가 내려앉았어요. 꽃가루랑 섞여서 숲 전체가 반짝여요.' },
  a2: { add: '나방 여왕이 쓰러지며 \'이번엔 빛을 조금만 먹을게\'라고 했대요. …약속일까요?' },
  a3: { add: '수호자가 \'서둘러라, 다리가 기다린다\'고 했대요. 숲도 뭔가를 알고 있어요.' },
  a4: { desc: '빛의 전당 수련장의 요정 기사 단장 에이린. 전당에 들어가 에이린을 쓰러뜨리자.', offer: '단장님이 전당에서 기다려요. 이번엔 기사단 전체가 전당 밖에 줄지어 서 있어요. 단장님이 \'시험이 끝나면 들려줄 이야기가 있다\'고 전하래요.', done: '단장님이 검을 바닥에 꽂고, 당신한테 고개를 숙였대요. 기사단이 다 같이요. 전당으로 가 보세요. 이야기를 들려주신대요.' },
  b0: { done: '왔군. 화로는 네 번째로 데웠다. 이번엔 형도 옆에서 불을 봐 줬지. 망령이 불을 보는 건 우스운 일이지만.' },
  b1: { add: '숯불 위로 금가루가 떨어지니 불꽃이 금빛이 되더군. 쇠가 아니라 실을 녹이는 기분이야.' },
  b2: { add: '톱니에 감긴 실이 이번엔 닳아 있었다고? 저 위의 손도 지쳐 가는 게다.' },
  b3: { add: '골렘이 쓰러지며 \'열한 번째는 없다\'고 했다고? 형이 하던 말을… 이번엔 끝을 바꿔서 했군.' },
  b4: { desc: '옛 대장간에 브로크의 망령이 묶여 있다. 망령을 쓰러뜨려 실을 끊자.', offer: '형이 대장간 문 앞에서 나를 보고 웃었다. 그런데 해가 지면 몸이 일어나 망치를 든다. 실이 몸만 끌고 가는 거다. 마음은 이미 풀렸는데. …빨리 끝내 줘라. 형이 오래 괴롭지 않게.', done: '형이 망치를 내려놓고 \'고맙다, 꼬마\'라고 했다고? 그건 나르한테 하던 말인데. …형이 지금 대장간에 앉아 있다. 파프니르를 끝내고 오면 우리 형제가 할 얘기가 있다.' },
  b5: { desc: '파프니르의 황금 둥지. 둥지에 들어가 파프니르를 쓰러뜨리자.', offer: '파프니르는 드베르그였다. 우리 형제와 같은 망치를 든 적도 있지. 금에 눈이 멀어 용이 됐다고 다들 말하지만… 형은 다르게 말하더군. \'그 금도 실이었다\'고.', done: '파프니르가 금을 세다가 웃었다고? 다 세 보니 늘 같은 개수였다고? …탐욕도 짜인 거였구나. 같은 개수의 금을, 같은 날 매번. 대장간으로 와라. 형이 기다린다.' },
  c0: { done: '네 번째 발자국. 이번엔 재가 금방 덮어 버리는군. 서두르는 사냥감은 발자국을 덜 남기지. 너는 사냥감이 아니지만.' },
  c1: { add: '말랑이들이 재를 뒤집어쓰고 회색이 됐더군. 그래도 말랑하긴 하다.' },
  c2: { add: '산양 뿔에 새겨진 그림이 바뀌었다. 실이 아니라 끊어진 실 끝이 새겨져 있어.' },
  c3: { add: '베르그리시가 쓰러지며 \'이번엔 산이 먼저 쉰다\'고 했다지. 산도 지쳤던 거다.' },
  c4: { add: '환술사가 \'진짜는 위에 있다\'는 말 대신 \'진짜는 늦지 않는 것\'이라고 했다고? …환술사가 철학을 하는군.' },
  c5: { desc: '흐룽니르의 돌 심장 결투장. 결투장에 들어가 흐룽니르를 쓰러뜨리자.', offer: '흐룽니르가 또 결투장에 끌려갔다. 너와 계약을 맺은 그 거인이. 몸이 끌려가는 걸 본인도 웃으면서 투덜대더군. \'빨리 오라고 전해라\'라나.', done: '결투장에서 거인이 웃는 소리가 들렸다. 쓰러지고 나서 웃는 짐승은 처음 본다. 가 봐라. 할 말이 있다더라. 장사 얘기라던데.' },
  d0: { done: '스카디의 편지로군. 첫 줄이 \'흐룽니르가 가게를 냈다\'? …거인이? 둘째 줄은 \'사러 가지 마라, 거인 물건은 비싸다\'. 하하.' },
  d1: { add: '보리밭에 재가 앉아 금빛이 흐려졌어. 그래도 보리는 자라. 보리는 시간을 안 세거든.' },
  d2: { add: '꿀 방울 속에 이번엔 금가루가 떠 있어. 꿀벌들도 닳은 실을 날라 왔나 봐.' },
  d3: { add: '힐디스빈이 굴에서 혼자 버티고 있었다고? 이번엔 끌려가지 않았어. 장하다, 우리 아이.' },
  d4: { add: '쌍둥이 마녀가 이번엔 서로 \'먼저 가\'라고 했대. 싸움이 아니라 양보로.' },
  d5: { desc: '발키리의 구름 결투장. 결투장에 올라가 브륀힐드를 쓰러뜨리자.', offer: '브륀힐드. 발키리들의 맏이야. 매일 발할라에 병사를 데려가는 일을 해. 이번엔… 그녀가 너한테 묻고 싶은 게 있대. 결투가 끝나면. 그리고 끝나면 나한테도 와 줘. 이번엔 이야기 말고 줄 게 있어.', done: '브륀힐드가 \'같은 날\'이라고 했다고? 에인헤랴르는 매일 죽고 매일 살아난다고… 그래, 저 위에선 루프가 일상이야. 아무도 이상하다고 안 해. …정원으로 와. 너한테 줄 게 있어.' },
};
// hard.js qText 가 부름 (헬이 아니면 null)
function hlQText(id, k) {
  if (!hsOn()) return null;
  const H = HL_QTEXT[id], base = (QUEST_TEXT[id] || {})[k] || '';
  if (H && H[k]) return nmbName(H[k]);
  if (H && k === 'done' && H.add) return nmbName(base) + `<br><br><span class="hardline">⏳ ${nmbName(H.add)}</span>`;
  if (/^lx?_/.test(id)) return nmbName(base);
  return null;
}
{ const orig = nmbDesc; nmbDesc = function (id) { if (hsOn() && HL_QTEXT[id] && HL_QTEXT[id].desc) return HL_QTEXT[id].desc; return orig(id); }; }
// 목표 진행 (goal.hl)
{ const orig = nmbProg; nmbProg = function (id) {
  const q = QUESTS[id]; if (!q || !q.goal || !q.goal.hl) return orig(id);
  if (id === 'l_c6') return (P.flags.hlc6_1 ? 1 : 0) + (P.flags.hlc6_1 && (P.flags.hl_hrungnir_shop_seen || P.flags.talk_hrungnir_shop) ? 1 : 0);
  if (id === 'l_m0') return P.flags.hlm0_loki ? 1 : 0;
  return P.flags['hlok_' + id] ? 1 : 0;
}; }
{ const orig = nmbGoalText; nmbGoalText = function (q) {
  if (hsOn() && q && q.goal && q.goal.hl) {
    if (q === QUESTS.l_c6) return P.flags.hlc6_1 ? '스림헤임의 흐룽니르 상점 살펴보기' : '결투장의 흐룽니르와 대화';
    if (G.lx && QUESTS[G.lx.id] === q) return q.goalTxt + ' — ' + lxProgTxt();
    return q.goalTxt;
  }
  return orig(q);
}; }

// ---------- 평상시 대사 (스크립트 2-1 · 3-1 · 4-1 · 5-1 · 6-1 — 헬에서만 노말 목록에 더함) ----------
const HL_TALK = {
  chief: ['하늘이 잿빛인데도 마을 사람들이 별로 안 놀라더군. 네 번째쯤 되면 다들 무뎌지는 게지.', '머리에 금가루가 자꾸 내려앉아. 늙은이 흰머리가 금빛이 되니 이것도 나쁘진 않구먼.'],
  merchant: ['물약 많이 사 가세요. 이번엔 다들 서두르더라고요. 왜 서두르는지는 아무도 모르면서.', '우리 애가 그러는데, 하늘에서 내려오는 금가루를 모으면 시간을 살 수 있대요. …애들 말이죠, 뭐.'],
  smith: ['망치질 박자가 빨라졌어. 내 손이 먼저 알아. 이번엔 늦으면 안 된다는 걸.'],
  trainer: ['네 번을 걸은 사람에게 가르칠 건 하나뿐이네요. 서두르되, 흔들리지 마세요.'],
  mina: ['{이름}! 네 번째야. 이번엔 달도 없어. 하늘이 다 재야. …근데 무섭진 않아. 그 목소리가 \'찾아 줘\'라고 했잖아. 우리가 찾으러 가는 거잖아.', '금가루 봤어? 손에 받으면 금방 녹아. 실이 닳아서 떨어지는 거래. 누가 그랬냐고? 석판 앞에 있는 초록 옷 아저씨가.', '그 초록 옷 아저씨, 말을 반만 믿으래. 근데 반은 다 맞더라.'],
  torvald: ['세 번을 기억하고 네 번째 아침이라. 이제 장작 패는 것도 순서가 정해져 있네. 그래도 오늘은 하나 일찍 끝냈어.', '라냐가 꿈 얘기를 했네. 다리 끝에서 손 흔들던 사람, 이번엔 여자애였대. 자네보다 작은.'],
  elara: ['리오스의 빛이 잿빛 하늘 아래서 더 하얘졌어요. 숲이 마지막 힘을 다해 빛나는 것 같아요.', '이번엔 처음부터 기억해요. 네 겹으로 겹친 당신의 모습이. 이제 헷갈리지 않아요.'],
  fio: ['진열대를 반으로 줄였어요. 당신은 이번에 고르는 시간도 아끼니까요.'],
  bard: ['노래가 이번엔 안 막혀요. 대신 빨라졌어요. 제가 빨리 부르는 게 아니라, 노래가 서둘러요.', '새 소절이 또 생겼어요. "다리 끝에 선 자여, 늦지 마라. 손은 오래 뻗어 있지 못하니." …누가 이걸 저한테 불러 주는 걸까요.'],
  eitri: ['형 브로크가 이번엔 망령이 아니라… 아니, 망령이긴 한데 대장간 문 앞에 앉아 있었다. 나를 보고 웃더구나.', '금 간 룬을 가져오면 이번엔 금 자리를 잘 봐 둬라. 망치로 낸 금이 아니다. 실로 꼰 금이야.'],
  dvalin: ['파프니르 둥지에서 금 굴러가는 소리가 안 나. 용이 금을 세다가 멈췄대. 처음 있는 일이야.'],
  nar: ['큰아버지가 이번엔 나를 처음부터 알아봤어! 근데 아직 망령이야. 몸이 실에 묶여 있대. 마음만 풀렸대.', '아버지 투구 아직 내 방에 있어. 네 번째 아침에도. 이건 이제 안 사라지나 봐.'],
  skadi: ['이번 겨울엔 눈 대신 재가 내린다. 재 위의 발자국은 금방 지워지지. 사냥꾼한텐 나쁜 날씨다. 너한텐 서두르기 좋은 날씨고.', '흐룽니르가 결투장에서 울부짖지 않아. 대신 가끔 크게 웃는다. 산이 흔들릴 만큼.'],
  grid: ['장사 경쟁자가 생겼어! 돌 심장 거인이 가게를 낸대. 거인이 장사를? …손님이 무서워서 안 올걸. 아마.'],
  mokk: ['형아! 뵈르 아저씨네 거인들 이번엔 처음부터 산 위에 있어. 안 내려왔어! 대신 흐룽니르 아저씨가 혼자 결투장에 끌려갔대.', '흐룽니르 아저씨가 나한테 돌 심장 소리 들려줬어. 쿵, 쿵. 형아 가슴에서도 같은 소리 난대.'],
  freyja: ['재가 꽃잎 위에 내려앉아. 털어 내도 다시 앉아. 시간이 그렇게 쌓이는 거야, 털어 낼 수가 없어.', '세이드는 실을 읽는 마법이야. 끊진 못해. 대신 아주 잠깐 멈추게 할 수는 있지.'],
  njord: ['바다가 조용해. 너무 조용해. 밀물이 오는 시간이 매일 조금씩 앞당겨져. 바다도 서두르나 봐.'],
  solbi: ['큰 고양이가 이번엔 모래시계를 물어 왔어! 언니 거래. 언니가 고양이를 엄청 칭찬했어.', '언니가 그러는데 발키리 언니가 매일 같은 병사를 데리러 간대. 매일 같은 병사를. 그 병사도 지겹겠다.'],
};
// 퀘스트를 끝낸 뒤 그 NPC 가 더하는 말
const HL_TALK_AFTER = {
  freyja: ['l_d6', ['모래시계 소리 들려? 네 맥박이랑 같이 가. 너무 빨리 뛰면 모래도 빨리 떨어져. 숨 쉬어.', '브륀힐드가 고마워했어. 처음으로 누가 그녀를 골라 줬다고.']],
  solbi: ['lx_4', ['고양이가 칭찬받았어! 두 번째야! 이거 너 줘. 언니가 그러는데 그 매듭, 시간이 안 간대. 그럼 이거 들고 있으면 나 안 늙어?']],
};
{ const orig = nmbLines; nmbLines = function (npc) {
  if (!hsOn() || npc === 'stone') return orig(npc);
  const A = HL_TALK_AFTER[npc]; if (A && hsDone(A[0]) && Math.random() < 0.6) return A[1].map(nmbName);
  const add = HL_TALK[npc]; if (!add) return orig(npc);
  return (TALK[npc] || []).concat(add).map(nmbName);
}; }

// ---------- 로키 (1-11 · 2-2 · 3-2 · 4-2 · 5-2 · 6-2) ----------
// 거점: [맵, 기준 x, y]
const HS_LOKI_AT = { town: null, alfhub: [60.6, 61.2], svhub: [58.6, 58.8], jthub: [61.6, 30.0], vnhub: [65.0, 57.0] };
const HS_LOKI_ACT = { town: 0, alfhub: 1, svhub: 2, jthub: 3, vnhub: 4 };
const HS_LOKI = [
  { first: null, lines: ['(뒷길) 아스가르드로 가는 정문은 비프로스트야. 문지기가 귀가 아주 밝지. 뒷길? 있어. 근데 지금 말하면 재미없잖아.', '(약점) 그롬? 그 녀석은 먼저 인사받는 걸 못 견뎌. 매번 지가 먼저 소리 질렀거든. 이번엔 네가 먼저 가 봐.', '(두려움) 영감은 미래를 봤어. 그리고 그걸 싫어했지. 싫은 걸 봤을 때 사람들은 보통 눈을 감는데, 영감은 하루를 감았어.'] },
  { first: '요정들 동네는 공기가 달아. 거짓말하기 좋지. 아무도 의심을 안 하거든. …아, 에이린은 빼고.', lines: ['(뒷길) 아스가르드엔 빛으로 놓인 길이 있다는 소문 들었어? 요정 기사들이 그걸 지키는 꿈을 꾼대. 꿈이 아니야. 기억이지.', '(약점) 에이린은 맹세에 약해. 지킬 게 없으면 서 있지를 못하는 애야. 이번엔 너한테 맹세하게 해 봐. 칼 대신.', '(두려움) 영감은 미미르의 샘에 눈 하나를 주고 미래를 샀어. 비싸게 샀으니까 무를 수도 없지. 본 걸 못 본 척할 수도 없고. 그래서 안 오게 막는 거야.'] },
  { first: '드베르그들! 내가 제일 좋아하는 사람들이야. 내기에 진 적이 있거든. 입을 꿰맨 적도. …그건 나중에 얘기하자.', lines: ['(뒷길) 오딘의 창 궁니르, 드베르그가 만들었어. 창 자루에 룬이 새겨져 있지. 영감은 그 룬으로 맹세를 받아. 창에 손을 얹고 하는 맹세는 깨지지 않아. 위에 가면 그 창 조심해. …싸우는 법 말고, 맹세 말이야.', '(약점) 파프니르는 원래 드베르그였어. 금을 너무 오래 쳐다보다 용이 된 거지. 금을 놓으라고 하면 안 놔. 대신 금을 세게 해 봐. 세다 보면 지겨워지거든.', '(두려움) 예언? 아, 그거. 늑대가 하늘의 해를 삼키고, 영감도 삼킨대. 펜리르. 내 아들이야. 그래서 영감이 날 싫어하지. 나도 영감 싫어하고. 공평하지?'] },
  { first: '거인 동네. 우리 엄마 쪽 고향이야. 난 반은 거인이거든. 그래서 아스가르드에서 늘 손님 취급이었지. 아니, 손님보다 못했나.', lines: ['(뒷길) 아스가르드 성벽, 누가 쌓았는지 알아? 거인 하나가 말 한 마리랑 쌓았어. 내가 그 말을 꼬셔서 공사를 망쳤지. 그래서 성벽 어딘가는 아직 덜 쌓였어. 기억해 둬.', '(약점) 흐룽니르는 계약 얘기만 하면 약해져. 거인은 받은 건 갚아야 직성이 풀리거든. 그 녀석한테 \'빚 갚으러 왔다\'고 해 봐. 칼 휘두르기 전에.', '(두려움) 영감이 노른들 베틀을 뺏은 게 언제냐고? 예언을 본 다음 날. 미래를 짜는 막내 손을 잡아서, 내일을 못 짜게 했지. 그래서 매일이 오늘이야.'] },
  { first: '바니르 동네! 프레이야는 나를 싫어해. 목걸이 하나 훔친 걸로 몇 번을 되감기도록 기억하더라. …지금은 반납했어. 아마.', lines: ['(뒷길) 발할라 알아? 매일 싸우고 매일 죽고, 저녁엔 다시 살아나서 고기 먹는 곳. 비프로스트를 건너면 바로 그 들판이야. 거기 병사들은 너를 어제도 봤다고 할 거야. 신경 쓰지 마. 그게 걔들 일이야.', '(약점) 브륀힐드는 고르는 걸 좋아해. 누가 살고 누가 죽을지. 그런데 자기가 골라진 적은 없지. 이번엔 네가 그녀를 골라 줘. 쓰러뜨리는 걸로가 아니라.', '(두려움) 발할라에 왜 병사를 모으냐고? 라그나로크 날 쓰려고. 근데 영감은 그날을 안 오게 막지. 그러니까 병사들은 영원히 연습만 해. 오지 않는 날을 위해서. …웃기지? 난 안 웃겨.'] },
];
const HS_LOKI_RW = '봤지? 저 위의 노인이 또 실을 감았어. 근데 손이 떨리더라. 닳은 실은 잘 안 감기거든.';
{ const orig = asLines; asLines = function (npc) {
  if (npc !== 'loki' || !hsOn() || !G.map || G.map.asgard) return orig(npc);
  const a = HS_LOKI_ACT[G.map.id]; if (a == null) return orig(npc);
  if (P.flags.hl_seen_rw && !P.flags.hl_loki_rw) { P.flags.hl_loki_rw = true; return [HS_LOKI_RW]; }
  const L = HS_LOKI[a];
  if (L.first && !P.flags['hl_loki_' + a]) { P.flags['hl_loki_' + a] = true; return [L.first]; }
  return L.lines.slice();
}; }

// ---------- 이야기 장면 (대화로 시작) ----------
const HS_SCENE = {
  l_m0: [['연대기 석판', null, '네 줄의 룬 아래에 글귀가 떠오른다. 노른의 작은 글씨다. "늦지 마. 실은 닳고, 시간은 모자라."'],
    ['', null, '석판 앞, 아까는 없던 사람이 석판에 기대어 서 있다. 초록 망토, 검은 머리, 입꼬리 한쪽만 올라간 웃음. 금가루가 그 사람 어깨에는 내려앉지 않는다.'],
    ['로키', 'loki', '안녕, 실 없는 친구. 아, 이제 실 끊는 친구라고 불러야 하나? 네 번째 아침 축하해. 축하할 일인지는 모르겠지만.'],
    ['로키', 'loki', '나? 로키. 거짓의 신. 그러니까 내 말은 반만 믿어. 어느 반인지는 네가 골라.'],
    ['로키', 'loki', '오딘 영감은 날 아스가르드 밖으로 내쫓았어. 정확히는, 아스가르드에 내 자리를 안 짰지. 그래서 난 실이 없어. 너처럼. 그래서 너한테 붙어 다니려고.'],
    ['로키', 'loki', '하늘 봐. 저 잿빛. 달이 아니라 실이 타서 생긴 재야. 영감이 너무 많이 감았어. 실이 닳으면 어떻게 되는지 알아? …끊어지기 전에 아주 꽉 조여. 그러니까 이번엔 빨리빨리 해.'],
    ['로키', 'loki', '막마다 들를게. 길도 알려 주고, 수다도 떨고. 공짜야. 내가 공짜라고 하면 보통 비싼 거지만.']],
  l_a5: [['', null, '수련장 바닥에 꽂힌 검 위로 금가루가 쌓인다. 에이린 뒤로 요정 기사들이 한 줄로 서 있다. 모두 같은 쪽 — 하늘 위를 바라본다.'],
    ['요정 기사 단장 에이린', 'elfCaptain_2', '실을 끊는 자여. 이번엔 시험이 아니라 인사였다. 받아 주어 고맙다.'],
    ['요정 기사 단장 에이린', 'elfCaptain_2', '요정 기사단은 매일 밤 같은 꿈을 꾼다. 하늘 위, 빛으로 놓인 길을 지키는 꿈. 그 길은 무지개 다리보다 높고, 끝에는 금빛 지붕들이 있다.'],
    ['요정 기사 단장 에이린', 'elfCaptain_2', '우리는 그것이 꿈인 줄 알았다. 그런데 네 번째 아침에, 기사단 전원이 같은 길의 같은 돌을 기억한다. 꿈은 그렇게 정확하지 않다.'],
    ['요정 기사 단장 에이린', 'elfCaptain_2', '빛의 길은 아스가르드로 이어진다. 우리가 지키던 것이 아니라, 지키도록 짜인 것이겠지. …그 길에 서게 되거든, 길 위의 병사들을 너무 미워하지 마라. 그들도 매일 같은 자리에 선다.']],
  l_b6: [['', null, '화로 앞에 두 드베르그가 앉아 있다. 하나는 살아 있고, 하나는 반쯤 비쳐 보인다. 둘 사이 모루 위에, 숯으로 그린 그림이 하나 있다. 길쭉한 배 모양 — 양 끝이 뾰족하고, 가운데 구멍이 난.'],
    ['브로크의 망령', 'brokk_2', '꼬마가 왔군. 아니, 실 끊는 자. 앉아라. 형제가 같은 꿈을 꿨다.'],
    ['명장 에이트리', 'eitri', '우리 둘 다, 같은 걸 벼리는 꿈을 꿨다. 망치로 두드려 본 적도 없는 물건을. 그런데 손이 모양을 안다.'],
    ['브로크의 망령', 'brokk_2', '북이다. 베틀 북. 실을 꿰어 날실 사이로 던지는 것. 이걸 처음 만든 건 드베르그였다. 아주 오래전, 노른들을 위해. 오딘을 위해서가 아니라.'],
    ['명장 에이트리', 'eitri', '모양을 기억하면 부술 데도 안다. 여기, 가운데 구멍 옆. 북은 여기가 가장 얇다. 우리가 그렇게 만들었으니까. 실이 잘 빠지라고.'],
    ['브로크의 망령', 'brokk_2', '프레이야가 늪에서 북 조각을 주웠다지. 그건 이것의 반쪽이다. 남은 반쪽은 베틀에 꽂혀 있겠지. 가거든— 그 북을 꺼내 노른에게 돌려줘라. 드베르그가 만든 물건은 주인에게 가야 한다.']],
  l_c6: [['', null, '결투장 한가운데, 흐룽니르가 앉아 가슴의 돌 심장을 두드린다. 쿵. {이름}의 가슴에 박힌 계약의 돌 조각이 같은 박자로 울린다.'],
    ['서리 거인 흐룽니르', 'hrungnir_2', '또 쓰러졌다. 그런데 이번엔 일어나는 것도 내 뜻이다.'],
    ['서리 거인 흐룽니르', 'hrungnir_2', '계약은 그대로다, 작은 자여. 네가 부르면 내가 막는다. 그런데 결투장에만 앉아 있으니 심심하다. 몸이 끌려 나오는 날 말고는 할 일이 없다.'],
    ['서리 거인 흐룽니르', 'hrungnir_2', '거인은 받은 것을 갚는다. 나는 너에게 실을 받았다 — 끊어진 실을. 그러니 갚겠다. 장사로.'],
    ['서리 거인 흐룽니르', 'hrungnir_2', '스림헤임에 내 자리를 냈다. 산에서 캔 돌, 얼음 속의 쇠, 거인의 물건. 값은 받는다. 장사니까. 대신 너한테는 정직하게 받겠다. 환술사처럼 속이지 않는다.']],
  l_d6: [['', null, '정원 한가운데, 프레이야가 손바닥만 한 모래시계를 들고 서 있다. 유리 안의 모래는 금빛 — 아니, 황금 눈물이다. 눈물이 말라 모래가 된 것.'],
    ['여신 프레이야', 'freyja', '나이트메어에서 너한테 베틀 얘기를 했지. 오딘이 실을 되감는다고. 이번엔 그걸 어떻게 버틸지 얘기할게.'],
    ['여신 프레이야', 'freyja', '세이드. 바니르의 마법이야. 실을 읽어. 누가 어디로 이어져 있는지, 언제 끊길지. 오딘도 이걸 나한테서 배웠어. 그 사람은 늘 그렇게 남의 걸 가져가.'],
    ['여신 프레이야', 'freyja', '세이드는 실을 끊지 못해. 하지만 실이 흐르는 걸 아주 잠깐 멈출 수는 있어. 모래시계를 옆으로 눕히듯이.'],
    ['여신 프레이야', 'freyja', '이건 내가 아스가르드에 볼모로 있을 때 흘린 눈물로 만든 거야. 그곳의 시간이 담겨 있지. 그러니까 그곳의 시간에도 통해.'],
    ['여신 프레이야', 'freyja', '보스를 묶은 실이 조여 올 때, 이걸 뒤집어. 그동안 모래는 떨어지지 않아. 잠깐뿐이야. 그 잠깐에 끝내.'],
    ['', null, '프레이야가 모래시계를 {이름}의 손에 쥐여 준다. 유리가 손바닥 안으로 스며들고, 손목 안쪽에 작은 모래시계 무늬가 남는다. 사르르, 모래 흐르는 소리가 맥박과 겹친다.<div class="qbox">🤝 계약 — <b>프레이야 「세이드의 모래시계」</b> (Ctrl+4) · 헬 회차의 보스전에서 쓸 수 있다.</div>']],
};
// 장면을 볼 NPC → [퀘스트, 장면이 끝났다는 깃발]
function hsSceneFor(npc) {
  if (questActive('l_m0') && !P.flags.hlm0_loki && (npc === 'stone' || npc === 'loki')) return ['l_m0', 'hlm0_loki'];
  if (questActive('l_a5') && !P.flags.hlok_l_a5 && npc === 'eirin_rest') return ['l_a5', 'hlok_l_a5'];
  if (questActive('l_b6') && !P.flags.hlok_l_b6 && (npc === 'brokk_rest' || npc === 'eitri')) return ['l_b6', 'hlok_l_b6'];
  if (questActive('l_c6') && !P.flags.hlc6_1 && npc === 'hrungnir_rest') return ['l_c6', 'hlc6_1'];
  if (questActive('l_d6') && !P.flags.hlok_l_d6 && npc === 'freyja') return ['l_d6', 'hlok_l_d6'];
  return null;
}
{ const orig = talk; talk = function (npc) {
  const S = hsOn() && hsSceneFor(npc);
  if (!S) return orig(npc);
  if (S[0] === 'l_d6') sfx('contract_seidr');
  nmbPages(HS_SCENE[S[0]], () => { P.flags[S[1]] = true; questCheck(); saveGame(); if (S[0] === 'l_c6') toast(faceTag('hrungnir_2') + '흐룽니르: "스림헤임에 와 봐라. 그뤼드 가게 맞은편이다."', 'boss', 3600); else if (S[0] !== 'l_m0') setTimeout(() => { if (!UI.modal) orig(npc); }, 120); });
}; }

// ---------- 자동 수락 · 이어 받기 ----------
const HS_AUTO = { a4: 'l_a5', b5: 'l_b6', c5: 'l_c6', d5: 'l_d6' };
{ const orig = nmbQuestDone; nmbQuestDone = function (id) {
  orig(id); if (!hsOn()) return;
  const a = HS_AUTO[id]; if (a && !P.quests[a]) setTimeout(() => { if (hsOn() && !P.quests[a]) hardAccept(a); }, 1400);
  if (id === 'l_c6') P.flags.hl_hrungnir_shop = true;
  if (id === 'l_d6') P.flags.nmc_seidr = true;
  if (/^lx_\d$/.test(id)) { const n = +id.slice(3); P.flags['knot_' + n] = true; }
}; }
// 헬 첫 진입: 「잿빛 아침」 → 미나의 l_m0 (헬_기획안 7장 — 자동 수락)
function hsOfferM0() {
  if (!hsOn() || P.quests.l_m0) return;
  nmbFace('mina'); UI.dialog(NPCS.mina.name, nmbName(QUEST_TEXT.l_m0.offer) + `<div class="qbox"><b>목표</b> ${esc(QUESTS.l_m0.desc)}</div>`, [{ label: '석판으로 가 본다', fn: () => { UI.closeModal(); if (!P.quests.l_m0) hardAccept('l_m0'); } }]);
}
hlOnSwitch = function (first) {
  if (!isHell() || P.flags.hl_morning) return;
  P.flags.hl_morning = true; saveGame();
  setTimeout(() => { if (isHell()) nmbPages([['📖 잿빛 아침', null, HL_MORNING]], hsOfferM0); }, first ? 5200 : 600);
};

// 이미 지난 막(이 버전 전에 깬 저장)도 이어지게: 금 간 룬 · 자동 퀘스트
function hsCatchUp() {
  if (!hsOn()) return;
  const boss = { m5: 'grom', a4: 'elfCaptain', b5: 'fafnir', c5: 'hrungnir', d5: 'brynhild' };
  for (const q in boss) if (hsDone(q) && !P.flags['knot_crack_' + HS_CRACK[boss[q]][0]]) hsGiveCrack(boss[q], true);
  for (const q in HS_AUTO) if (hsDone(q) && !P.quests[HS_AUTO[q]]) hardAccept(HS_AUTO[q]);
  if (hsDone('l_c6')) P.flags.hl_hrungnir_shop = true;
  if (hsDone('l_d6')) P.flags.nmc_seidr = true;
}

// ---------- NPC 배치 (로키 · 에이린 · 브로크 · 흐룽니르) — 맵은 캐시되므로 들어갈 때마다 더하거나 뺌 ----------
function hsWantNpcs(m) {
  const out = []; if (!hsOn() || m.inf || m.asgard) return out;
  if (m.id in HS_LOKI_AT) { let p = HS_LOKI_AT[m.id]; if (!p) p = typeof TOWN_ART !== 'undefined' ? [TOWN_ART.stone[0] + 1.8, TOWN_ART.stone[1] + 0.9] : [m.start.x, m.start.y]; out.push(['loki', p]); }
  const alive = t => G.map === m && G.mobs.some(o => o.type === t && o.unique && !o.dead);
  if (m.id === 'alfarena' && hsDone('a4') && !alive('elfCaptain')) out.push(['eirin_rest', nmRoomCenter(m)]);
  if (m.id === 'svhub' && hsDone('b4')) { const e = AP('svhub', 'eitri'); out.push(['brokk_rest', [e[0] + 2.2, e[1] + 1.4]]); }
  if (m.id === 'hrungnir' && hsDone('c5') && !alive('hrungnir')) out.push(['hrungnir_rest', nmRoomCenter(m)]);
  return out;
}
const HS_NPC_IDS = ['loki', 'eirin_rest', 'brokk_rest', 'hrungnir_rest'];
function hsSyncNpcs(m) {
  if (!m || !m.npcs || m.asgard) return;
  const want = hsWantNpcs(m);
  for (const id of HS_NPC_IDS) {
    const w = want.find(x => x[0] === id), i = m.npcs.findIndex(n => n.id === id && n.hs);
    if (!w && i >= 0) m.npcs.splice(i, 1);
    if (w && i < 0 && !m.npcs.some(n => n.id === id)) { const [x, y] = hsFree(m, w[1][0], w[1][1]); m.npcs.push({ id, x, y, hs: true }); }
  }
}
{ const orig = nmbMapEnter; nmbMapEnter = function (m) {
  orig(m);
  try { hsCatchUp(); hsSyncNpcs(m); lxMapEnter(m); } catch (e) { console.error(e); }
}; }
// 대화 선택지: 매듭 다시 하기
{ const orig = hardTalkOpts; hardTalkOpts = function (npc, opts) {
  orig(npc, opts); if (!hsOn()) return;
  for (const id in LX) { const X = LX[id]; if (!questActive(id) || P.flags['hlok_' + id] || (G.lx && G.lx.id === id)) continue;
    if (npc === X.giver || npc === QUESTS[id].turnin) opts.unshift({ label: `🪢 ${P.flags['lxfail_' + id] ? '다시 해 보기' : '매듭 풀기 시작'} — ${QUESTS[id].name.replace(/^\[[^\]]*\] /, '')}`, fn: () => { UI.closeModal(); lxStart(id); } }); }
}; }
// 보상 (hard.js hardReward 가 먼저 부름 — 여기서 감쌈)
{ const orig = hardReward; hardReward = function (id) {
  if (id === 'hl_shop') { P.flags.hl_hrungnir_shop = true; toast('🪨 스림헤임에 상인 흐룽니르가 자리를 냈다', 'good', 3600); return true; }
  if (id.startsWith('hl_knot_')) { hsGiveKnot(+id.slice(8)); return true; }
  if (id.startsWith('hl_ancbox_')) { const a = +id.slice(10); const it = makeEquip(randomSlot(), P.lv, RAR_ANCIENT, null, a); if (addEquip(it)) toast(`🎁 고대 장비 상자: <span style="color:${RARITY[RAR_ANCIENT].color}">[${esc(itemLabel(it))}]</span>`, 'good', 3400); else dropAt(PS.x, PS.y, { kind: 'item', item: it }); return true; }
  return orig(id);
}; }
function hsGiveKnot(n) {
  P.flags['knot_' + n] = true; addStack('loot', 'skuldknot', 1);
  if (bagCount('crackrune') > 0) removeStack('crackrune', 1);
  const c = hsKnots(); sfx('skuldknot');
  if (!P.flags.hl_knot_seen) { P.flags.hl_knot_seen = true; setTimeout(() => hsSkuldPages([['🪢 풀린 룬', 'skuld', `금을 따라 맞춘 룬이 손바닥 위에서 스르르 풀린다. 룬이 아니었다. 아주 작은 실 매듭이다 — 금빛도 아니고 색 없는 것도 아닌, 새벽빛 같은 실.<br>매듭 안쪽에 노른의 글씨가 작게 새겨져 있다. "스쿨드."<div class="qbox">🪢 <b>풀린 룬 (${c}/8)</b> — 스쿨드가 베틀에서 몰래 빼낸 매듭. 모을수록 베틀 앞의 손이 느슨해진다.</div>`]]), 900); }
  else if (c >= 8) toast('🪢 풀린 룬 8/8 — 베틀 앞의 매듭이 모두 풀렸다. 누군가 손을 뻗을 수 있게 되었다.', 'good', 5000);
  else toast(`🪢 풀린 룬 (${c}/8)`, 'good', 3000);
}

// =====================================================================
// 「스쿨드의 매듭」 lx_0 ~ lx_4 (헬_기획안 6장 · 스크립트 2-4 · 3-4 · 4-4 · 5-4 · 6-4)
//   G.lx = { id, ph: 'wait'|'run', t: 지난 시간, lim, ... } — 맵을 오가도 이어짐 (저장되지 않음: 끊기면 의뢰인에게 다시 시작)
//   남은 시간은 화면 위 가운데 막대 + 과제 그림(🔔 🎵 🔥 🌫 🌊) · 숫자는 퀘스트 창 설명에만 · 마지막 15초 붉게 깜빡임 · 째깍 소리 없음
// =====================================================================
const LX = {
  lx_0: { giver: 'mina', face: 'mina', lim: 150, ico: '🔔', need: 4,
    start: [null, '고블린 정찰병이 반짝이는 조각을 물고 달아난다!'], got: [null, '룬 조각이 손에 닿자 따뜻해진다'], half: ['mina', '미나 (멀리서): 빨리, 빨리! 종지기 할아버지 벌써 올라갔어!'],
    fail: '…종 울렸다. 조각이 다시 석판으로 돌아갔어. 괜찮아, 종은 매일 울리니까. 내일 또 울리기 전에 하면 돼.' },
  lx_1: { giver: 'bard', face: 'bard', lim: 180, ico: '🎵', need: 5,
    start: ['bard', '리엘 (노래): ♪ 빛이 지면 실을 따라가라…'], got: [null, '꽃잎이 룬 위에 내려앉아 금 하나를 메운다'], half: ['bard', '리엘: ♪ …다리 끝에 선 자여, 늦지 마라'],
    fail: '…노래가 끝났어요. 마지막 음이 혼자 남았네요. 괜찮아요. 다음엔 조금 다르게 부를게요. 이번 루프에선 그래도 돼요.' },
  lx_2: { giver: 'nar', face: 'nar', lim: 150, ico: '🔥', need: 3,
    start: ['nar', '나르: 풀무 밟는 중! 다리 아파!'], got: [null, '화로가 확 살아난다'], late: ['brokk_2', '브로크: …불이 기운다. 서둘러라, 꼬마의 친구여.'],
    fail: '…식었어. 룬이 다시 차가워졌어. 큰아버지가 그러는데 불은 또 붙이면 된대. 아홉 번이든 열 번이든. …이번엔 열 번까진 안 갈 거야.' },
  lx_3: { giver: 'mokk', face: 'mokk', lim: 150, ico: '🌫', need: 5, where: 'jtfield2',
    start: ['mokk', '뫼크: 거기! 그 발자국!'], got: [null, '발자국이 쿵 하고 울린다'], late: ['mokk', '뫼크: 형아, 재가 덮어! 빨리!'],
    fail: '…다 덮였어. 실도 안 보여. (코를 훌쩍인다) 괜찮아! 거인 발자국은 또 생겨. 거인은 매일 걸으니까.' },
  lx_4: { giver: 'solbi', face: 'solbi', lim: 150, ico: '🌊', need: 4, where: 'witchmarsh',
    start: [null, '큰 고양이가 갈대 사이로 뛰어든다'], got: [null, '그림자가 발밑에서 룬 조각이 되어 떠오른다'], tide: ['njord', '뇨르드 (멀리서): 밀물이다! 물이 들어온다!'],
    fail: '…다 잠겼어. 고양이가 젖어서 삐졌어. 내일 또 하자. 밀물은 매일 오니까. 고양이도 매일 삐지고.' },
};
// 과제 자리 (맵 · 좌표)
const LX0_SPOTS = [['town', () => [TORVALD_AT[0] + 2.0, TORVALD_AT[1] + 1.2]], ['field', () => [46, 42]], ['field', () => [AP('field', 'in_arena')[0] + 2.5, AP('field', 'in_arena')[1] + 3.5]], ['cave', () => [AP('cave', 'in_field')[0] + 4, AP('cave', 'in_field')[1]]]];
const LX2_COALS = [[46, 44], [54, 38], [40, 50]];
const LX3_STEPS = [[42.5, 66], [47.5, 57.5], [53, 49], [59, 41], [65.5, 34.5]];
const LX4_SHADOWS = [[31, 39], [34, 58], [50, 35], [54, 57]];
function lxSay(s) { if (s) toast(faceTag(s[0]) + nmbName(s[1]), s[0] ? 'boss' : 'good', 3200); }
function lxProgTxt() { const L = G.lx; if (!L) return ''; if (L.ph === 'wait') return '시작 전'; return `${L.done}/${LX[L.id].need}` + (L.id === 'lx_0' || L.id === 'lx_1' ? ` (들고 있음 ${L.carry})` : L.id === 'lx_2' && L.carry ? ' (숯을 들고 있음)' : ''); }
function lxStart(id) {
  const X = LX[id]; lxClearMobs();
  G.lx = { id, ph: X.where && (!G.map || G.map.id !== X.where) ? 'wait' : 'run', t: 0, lim: X.lim, done: 0, carry: 0, items: [], half: false, late: false, tide: false };
  const L = G.lx;
  if (id === 'lx_0') L.pieces = LX0_SPOTS.map(([map, f]) => ({ map, st: 0, x: 0, y: 0, f }));
  if (id === 'lx_2') { L.coals = LX2_COALS.map(p => ({ x: p[0], y: p[1], st: 0 })); L.carry = 0; L.hurt = G.hurtN || 0; }
  if (id === 'lx_3') L.steps = LX3_STEPS.map(() => ({ ph: 'show', t: 20 }));
  if (id === 'lx_4') { L.shadows = LX4_SHADOWS.map(p => ({ x: p[0], y: p[1], got: false })); L.cat = null; }
  if (L.ph === 'wait') { toast(`🪢 ${QUESTS[id].name} — ${getMap(X.where).name}에서 시작된다`, 'good', 3200); }
  else lxBegin();
  UI.questTracker();
}
function lxBegin() { const L = G.lx, X = LX[L.id]; L.ph = 'run'; L.t = 0; if (L.id === 'lx_4' && G.map.id === 'witchmarsh') { G.mobs.filter(o => o.unique && (o.type === 'witchfire' || o.type === 'witchfrost')).forEach(o => { o.dead = true; }); G.mobs = G.mobs.filter(o => !o.dead); G.bossTarget = null; } lxSay(X.start); lxSpawn(G.map); UI.questTracker(); }
function lxClearMobs() { if (!G.mobs) return; for (const o of G.mobs) if (o.lxMob && !o.dead) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1 }); } G.mobs = G.mobs.filter(o => !o.dead); }
function lxMob(type, x, y, tag) { const [px, py] = hsFree(G.map, x, y); const o = spawnMob(type, px, py, null, false); o.lxMob = true; if (tag) Object.assign(o, tag); return o; }
// 맵에 들어설 때: 기다리던 과제 시작 · 과제 몹 다시 세움
function lxMapEnter(m) {
  const L = G.lx; if (!L) return;
  if (!hsOn()) { G.lx = null; return; }
  if (L.ph === 'wait') { if (m.id === LX[L.id].where) lxBegin(); return; }
  lxSpawn(m);
  if (L.id === 'lx_1') L.petals = null;
}
function lxSpawn(m) {
  const L = G.lx; if (!L || L.ph !== 'run') return;
  if (L.id === 'lx_0') for (let i = 0; i < 4; i++) { const p = L.pieces[i]; if (p.map !== m.id || p.st !== 0) continue; const [x, y] = p.f(); const o = lxMob('gob', x, y, { lxScout: i, lxFlee: true }); o.spd *= 1.2; o.hp = o.maxHp = Math.max(1, Math.round(o.maxHp * 0.3)); }
  if (L.id === 'lx_1' && m.id === 'alffield') for (let i = 0; i < 3; i++) { const [x, y] = randomFloor(m, 46, 46, 18); lxMob('lightbat', x, y, { lxBat: true }); }
  if (L.id === 'lx_2') { if (m.id === 'svfield2') for (const p of [[44, 40], [52, 46], [38, 46]]) lxMob('greedghost', p[0], p[1]); if (m.id === 'svfield1') for (const p of [[46, 42], [50, 36]]) lxMob('greedghost', p[0], p[1]); }
  if (L.id === 'lx_3' && m.id === 'jtfield2') for (const i of [1, 3]) for (let k = 0; k < 3; k++) lxMob('frostwolf', LX3_STEPS[i][0] + k - 1, LX3_STEPS[i][1] + 2);
  if (L.id === 'lx_4' && m.id === 'witchmarsh') for (const p of [[40, 46], [30, 50], [50, 44], [44, 56]]) lxMob('vanirmage', p[0], p[1]);
}
function lxScoutDown(mob) {
  const L = G.lx; if (!L || L.id !== 'lx_0') return; const p = L.pieces[mob.lxScout]; if (!p || p.st !== 0) return;
  p.st = 1; p.x = mob.x; p.y = mob.y; p.map = G.map.id;
}
function lxNear(x, y, r) { return Math.hypot(PS.x - x, PS.y - y) < r; }
function lxNpcAt(id) { const n = G.map && G.map.npcs.find(o => o.id === id); return n || null; }
function lxGot() { const L = G.lx; L.done++; lxSay(LX[L.id].got); sfx('quest'); if (L.done >= LX[L.id].need) lxOk(); UI.questTracker(); }
function lxOk() {
  const L = G.lx, id = L.id; G.lx = null; lxClearMobs(); recalc();
  P.flags['hlok_' + id] = true; delete P.flags['lxfail_' + id]; sfx('skuldknot');
  questCheck(); saveGame();
}
function lxFail() {
  const L = G.lx, id = L.id, X = LX[id]; G.lx = null; lxClearMobs(); recalc();
  P.flags['lxfail_' + id] = true; sfx('nope');
  toast(faceTag(X.face) + nmbName(X.fail), 'boss', 6000); UI.questTracker(); saveGame();
}
function lxTick(dt) {
  const L = G.lx; if (!L) return;
  if (!hsOn() || !questActive(L.id)) { G.lx = null; lxClearMobs(); recalc(); return; }
  if (L.ph !== 'run' || PS.dead) return;
  L.t += dt; const X = LX[L.id], left = L.lim - L.t;
  if (!L.half && L.t >= L.lim / 2) { L.half = true; lxSay(X.half); }
  if (!L.late && left <= 30) { L.late = true; lxSay(X.late); }
  if (left <= 0) { lxFail(); return; }
  const m = G.map;
  if (L.id === 'lx_0') {
    for (const p of L.pieces) if (p.st === 1 && p.map === m.id && lxNear(p.x, p.y, 1.0)) { p.st = 2; L.carry++; sfx('pick'); toast('💠 룬 조각 (' + (L.carry + L.done) + '/4)', 'good', 1600); }
    if (L.carry && m.id === 'town') { const s = lxNpcAt('stone'); if (s && lxNear(s.x, s.y, 3.2)) { const n = L.carry; L.carry = 0; for (const p of L.pieces) if (p.st === 2) p.st = 3; for (let i = 0; i < n; i++) lxGot(); } }
  }
  if (L.id === 'lx_1') {
    if (m.id === 'alffield') {
      if (!L.petals) L.petals = [];
      for (const p of L.petals) { p.t -= dt; const bat = G.mobs.some(o => o.lxBat && !o.dead && Math.hypot(o.x - p.x, o.y - p.y) < 1.1); p.touch = bat ? (p.touch || 0) + dt : 0; if (p.touch >= 3) p.t = 0; if (lxNear(p.x, p.y, 0.9)) { p.t = 0; p.got = true; L.carry++; sfx('pick'); toast('🌸 빛나는 꽃잎 (' + (L.carry + L.done) + '/5)', 'good', 1600); } }
      L.petals = L.petals.filter(p => p.t > 0);
      while (L.petals.length < 3) { const [x, y] = randomFloor(m, 46, 46, 22); L.petals.push({ x, y, t: 15, touch: 0 }); }
    }
    if (L.carry && m.id === 'alfhub') { const b = lxNpcAt('bard'); if (b && lxNear(b.x, b.y, 3.2)) { const n = Math.min(L.carry, 5 - L.done); L.carry = 0; for (let i = 0; i < n && G.lx; i++) lxGot(); } }
  }
  if (L.id === 'lx_2') {
    if (L.carry && (G.hurtN || 0) > L.hurt) { L.carry = 0; { const a = Math.random() * 6.28, [dx, dy] = hsFree(m, PS.x + Math.cos(a) * 1.8, PS.y + Math.sin(a) * 1.8); L.drop = { map: m.id, x: dx, y: dy }; } toast('🔥 숯 자루를 떨어뜨렸다!', 'warn', 1800); recalc(); }
    L.hurt = G.hurtN || 0;
    if (!L.carry) {
      if (L.drop && L.drop.map === m.id && lxNear(L.drop.x, L.drop.y, 0.8)) { L.drop = null; L.carry = 1; sfx('pick'); recalc(); }
      else if (m.id === 'svfield2' && !L.drop) for (const c of L.coals) if (c.st === 0 && lxNear(c.x, c.y, 1.1)) { c.st = 1; L.carry = 1; sfx('pick'); toast('🔥 꺼지지 않는 숯 — 화로로!', 'good', 1600); recalc(); break; }
    }
    if (L.carry && m.id === 'svhub') { const e = lxNpcAt('eitri'); if (e && lxNear(e.x, e.y, 3.4)) { L.carry = 0; recalc(); lxGot(); } }
  }
  if (L.id === 'lx_3' && m.id === 'jtfield2') {
    const s = L.steps[L.done], p = LX3_STEPS[L.done]; if (s) {
      s.t -= dt;
      if (s.ph === 'show' && lxNear(p[0], p[1], 1.1)) { lxGot(); }
      else if (s.t <= 0) { if (s.ph === 'show') { s.ph = 'cover'; s.t = 5; } else { s.ph = 'show'; s.t = 20; } }
    }
  }
  if (L.id === 'lx_4' && m.id === 'witchmarsh') {
    for (const s of L.shadows) if (!s.got && lxNear(s.x, s.y, 1.1)) { s.got = true; lxGot(); if (!G.lx) return; }
    const tgt = L.shadows.filter(s => !s.got).sort((a, b) => Math.hypot(a.x - PS.x, a.y - PS.y) - Math.hypot(b.x - PS.x, b.y - PS.y))[0];
    if (!L.cat) L.cat = { x: PS.x + 1, y: PS.y + 1 };
    if (tgt) { const dx = tgt.x - L.cat.x, dy = tgt.y - L.cat.y, d = Math.hypot(dx, dy); if (d > 1.2) { const sp = Math.min(d, (Math.hypot(PS.x - L.cat.x, PS.y - L.cat.y) > 7 ? 1.5 : 4.2) * dt); L.cat.x += dx / d * sp; L.cat.y += dy / d * sp; } }
    if (L.t >= 90 && !L.tide) { L.tide = true; lxSay(X.tide); }
    const wet = lxWet(); if (wet !== !!L.wet) { L.wet = wet; recalc(); }
  }
}
function lxTideR() { const L = G.lx; return L && L.tide ? Math.max(0, 40 * (1 - (L.t - 90) / 60)) : 99; }
function lxWet() { const L = G.lx; return !!(L && L.id === 'lx_4' && L.tide && G.map && G.map.id === 'witchmarsh' && Math.hypot(PS.x - 42, PS.y - 47) > lxTideR()); }
{ const orig = hardTick; hardTick = function (dt) { orig(dt); if (!P) return; try { if (G.lx) lxTick(dt); if (hsOn() && G.map) { G.hsSync = (G.hsSync || 0) - dt; if (G.hsSync <= 0) { G.hsSync = 0.5; hsSyncNpcs(G.map); } } } catch (e) { console.error(e); } }; }
// 숯을 든 동안: 공격 · 스킬 불가 · 이동 +10% / 밀물 위: 이동 −20%
{ const oa = basicAttack, oc = castSkill;
  basicAttack = function () { if (G.lx && G.lx.id === 'lx_2' && G.lx.carry) return; return oa(); };
  castSkill = function (slot, key) { if (G.lx && G.lx.id === 'lx_2' && G.lx.carry) return; return oc(slot, key); }; }
{ const orig = recalc; recalc = function () { orig(); if (P && P.d && G.lx) { if (G.lx.id === 'lx_2' && G.lx.carry) P.d.mspd += 0.1; if (lxWet()) P.d.mspd -= 0.2; } }; }
// 고블린 정찰병: 5칸 안에 오면 반대로 달림 · 빛나비: 플레이어가 멀면 꽃잎 쪽으로
{ const orig = updateMob; updateMob = function (m, dt) {
  if (m.lxFlee && !m.dead && G.lx) { const d = Math.hypot(m.x - PS.x, m.y - PS.y); if (d < 5) { m.anim += dt; if (m.flash > 0) m.flash -= dt; m.aggro = false; const sp = (m.spd || 2) * dt, ux = (m.x - PS.x) / (d || 1), uy = (m.y - PS.y) / (d || 1); tryMove(m, ux * sp, uy * sp, 0.4, true); m.face = Math.atan2(uy, ux); m.moving = true; return; } }
  if (m.lxBat && !m.dead && G.lx && G.lx.petals && G.lx.petals.length && Math.hypot(m.x - PS.x, m.y - PS.y) > 6) { const p = G.lx.petals.reduce((a, b) => Math.hypot(a.x - m.x, a.y - m.y) < Math.hypot(b.x - m.x, b.y - m.y) ? a : b); const d = Math.hypot(p.x - m.x, p.y - m.y); m.anim += dt; if (d > 0.5) { const sp = (m.spd || 2) * 0.6 * dt; tryMove(m, (p.x - m.x) / d * sp, (p.y - m.y) / d * sp, 0.4, true); m.face = Math.atan2(p.y - m.y, p.x - m.x); } return; }
  return orig(m, dt);
}; }

// ---------- 그림: 과제 소품 (바닥) · 남은 시간 막대 (화면 위) ----------
function lxGlyph(x, y, ch, size, glow, a) { const [sx, sy] = W2S(x, y); ctx.save(); ctx.globalAlpha = a == null ? 1 : a; if (glow) { const g = ctx.createRadialGradient(sx, sy - 10, 0, sx, sy - 10, 26); g.addColorStop(0, glow); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy - 10, 26, 0, 7); ctx.fill(); } ctx.font = `${size || 22}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(ch, sx, sy - 4 + Math.sin(G.time * 3 + x) * 2); ctx.restore(); }
{ const orig = hardDrawList; hardDrawList = function (list) {
  orig(list); const L = G.lx; if (!L || L.ph !== 'run' || !G.map) return; const m = G.map.id;
  if (L.id === 'lx_0') for (const p of L.pieces) if (p.st === 1 && p.map === m) list.push({ s: p.x + p.y, f: () => lxGlyph(p.x, p.y, '💠', 22, 'rgba(140,220,255,.7)') });
  if (L.id === 'lx_0' && L.carry && m === 'town') { const s = lxNpcAt('stone'); if (s) list.push({ s: s.x + s.y + 0.1, f: () => lxGlyph(s.x, s.y - 0.2, '✨', 18, 'rgba(255,230,150,.6)') }); }
  if (L.id === 'lx_1' && m === 'alffield' && L.petals) for (const p of L.petals) list.push({ s: p.x + p.y, f: () => lxGlyph(p.x, p.y, '🌸', 20, 'rgba(255,240,160,.8)', Math.min(1, p.t / 3)) });
  if (L.id === 'lx_2') { if (m === 'svfield2') for (const c of L.coals) if (c.st === 0) list.push({ s: c.x + c.y, f: () => lxGlyph(c.x, c.y, '🪨', 20, 'rgba(255,120,40,.85)') }); if (L.drop && L.drop.map === m) list.push({ s: L.drop.x + L.drop.y, f: () => lxGlyph(L.drop.x, L.drop.y, '🪨', 20, 'rgba(255,120,40,.85)') }); if (L.carry) list.push({ s: PS.x + PS.y + 0.01, f: () => lxGlyph(PS.x, PS.y, '🔥', 16, 'rgba(255,140,40,.6)', 0.9) }); }
  if (L.id === 'lx_3' && m === 'jtfield2') { const s = L.steps[L.done], p = LX3_STEPS[L.done]; if (s && s.ph === 'show') list.push({ s: p[0] + p[1], f: () => lxGlyph(p[0], p[1], '👣', 24, `rgba(200,230,255,${0.35 + 0.5 * Math.min(1, s.t / 20)})`, 0.4 + 0.6 * Math.min(1, s.t / 20)) }); }
  if (L.id === 'lx_4' && m === 'witchmarsh') {
    if (L.tide) list.push({ s: -1e9, f: () => { const R = lxTideR(); ctx.save(); worldTransform(); ctx.beginPath(); ctx.rect(-20, -20, 140, 140); ctx.arc(42, 47, R, 0, 7, true); ctx.fillStyle = 'rgba(70,130,200,.30)'; ctx.fill('evenodd'); ctx.restore(); } });
    for (const s of L.shadows) if (!s.got) list.push({ s: s.x + s.y, f: () => { const d = Math.hypot(PS.x - s.x, PS.y - s.y); lxGlyph(s.x, s.y, '💠', 20, 'rgba(20,30,40,.6)', d <= 4 ? 0.95 : 0.12); } });
    if (L.cat) list.push({ s: L.cat.x + L.cat.y, f: () => lxGlyph(L.cat.x, L.cat.y, '🐈', 22, null) });
  }
}; }
function lxDrawBar() {
  const L = G.lx; if (!L || L.ph !== 'run') return; const X = LX[L.id];
  const left = Math.max(0, L.lim - L.t), k = left / L.lim, w = 360, x0 = CW / 2 - w / 2, y = 94;
  const blink = left <= 15 && Math.sin(G.time * 10) > 0;
  ctx.save(); screenTransform();
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x0 - 3, y - 3, w + 6, 14);
  ctx.fillStyle = blink ? '#ff4a3a' : left <= 15 ? '#c84030' : '#e9d9a8'; ctx.fillRect(x0, y, w * k, 8);
  ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(X.ico, x0 + w * k, y + 6);
  ctx.restore();
}
{ const orig = asDrawTop; asDrawTop = function () { orig(); if (G.lx) lxDrawBar(); }; }
// 퀘스트 시작 = 수락할 때
{ const orig = acceptQuest; acceptQuest = function (id) { orig(id); if (hsOn() && LX[id]) setTimeout(() => { if (questActive(id) && !G.lx) lxStart(id); }, 300); }; }
