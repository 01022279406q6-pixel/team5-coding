// ===== 영웅 연대기 — 데이터 =====
const GAME_VERSION = 'v1.15';
const RELEASE = false;   // 출시용 판에서만 true (build.py --release 가 바꿈): 제작자 모드 · 제작자 퀘스트 없음
const LEVEL_CAP = 100; // 노말 회차 상한 (v0.50부터 실제 상한은 lvCap() — 연 회차 중 가장 높은 회차 기준)
// ===== v0.50 회차(루프) =====
// lv: 노말 레벨 → 그 회차 레벨 (기획서 1-1 막별 권장 레벨 구간을 선형으로 잇는다)
// v0.51: 회차마다 다른 것은 여기 필드로 (코드에 'hard' 를 직접 쓰지 않는다)
//   clearFlag: 종막을 깨면 세우는 깃발 · tag: 맵 이름 뒤 표시 · tint: 화면 필터(render.js) · firstToast: 처음 들어올 때 안내 · emblem: 종막 첫 클리어 엠블럼
const RUN_LOOPS = [
  { id: 'normal', name: '노말', n: 1, cap: 100, elite: 0.07, rarB: 0, color: '#e8e8e8', clearFlag: 'normalClear', tag: '', tint: null, switchToast: '🌕 첫 번째 루프 — 모든 것이 처음인 아침' },
  { id: 'hard', name: '하드', n: 2, cap: 180, elite: 0.105, rarB: 1, color: '#ffb35c', clearFlag: 'hardClear', tag: '🌗 하드', tint: 'dusk',
    firstToast: '🌗 하드 — 2번째 루프. 서막의 그 아침… 그런데 이번에는 무언가 기억난다.', switchToast: '🌗 두 번째 루프 — 누군가 이 아침을 기억한다',
    emblem: { flag: 'emb_loop_hard', name: '되감기를 거스른 자', lv: 180 },
    lv: [[1, 100], [10, 110], [25, 120], [40, 130], [55, 140], [68, 150], [80, 160], [90, 170], [100, 180]] },
  // v0.60 나이트메어 (향후계획서 4-7): 서막 180 → 종막 250 · 엘리트 14% + 변이(nightmare.js) · 피의 달 필터
  { id: 'nightmare', name: '나이트메어', n: 3, cap: 250, elite: 0.14, rarB: 2, color: '#ff5a6e', clearFlag: 'nightmareClear', tag: '🌑 나이트메어', tint: 'blood',
    firstToast: '🌑 나이트메어 — 3번째 루프. 하늘에 피의 달이 떴다. 보스들의 몸에 금빛 실이 감겨 있다.', switchToast: '🌑 세 번째 루프 — 피의 달 아래, 실이 보인다',
    emblem: { flag: 'emb_loop_nightmare', name: '실을 끊은 자', lv: 250 },
    lv: [[1, 180], [10, 188], [25, 196], [40, 205], [55, 214], [68, 223], [80, 232], [90, 241], [100, 250]] },
  // v0.66 헬 H5-1 (docs/헬_기획안.md 1-8 · 1-9): 서막 250 → 종막 294 · 상한 300 · 엘리트 17.5% + 변이 2개(hell.js) · 잿빛 하늘 필터
  //   경험치 · 골드 ×9(계획서 값)는 따로 곱하지 않음 — 회차 몬스터는 레벨 곡선(MCURVE)이 정함 (기획안 1-9, 8장 측정에서 확인)
  //   pick: 석판 회차 선택 창 문구 · lock: 잠겼을 때 문구 (스크립트_헬.md 1-1). 엠블럼 · 클리어 문구는 H5-3
  { id: 'hell', name: '헬', n: 4, cap: 300, elite: 0.175, rarB: 3, color: '#e0c48a', clearFlag: 'hellClear', tag: '⌛ 헬', tint: 'ash',
    firstToast: '⏳ 헬 — 4번째 루프. 달이 재가 되어 흩어졌다. 공기 속에 금빛 실 가루가 떠다닌다.', switchToast: '⏳ 네 번째 루프 — 잿빛 하늘 아래, 실이 닳는다',
    pick: '⏳ 헬 — 「실을 끊는 자」 · Lv 250 ~ 300 · 나이트메어 클리어 후', lock: '🔒 나이트메어 종막을 깨면 열립니다',
    emblem: { flag: 'emb_loop_hell', name: '베틀을 부순 자', lv: 300 },   // v0.70 H5-3 (헬_기획안 3-2 · 스크립트_헬 10-4) — 오딘 처치(asEnding → loopClear)로 받음
    lv: [[1, 250], [10, 252], [25, 258], [40, 264], [55, 270], [68, 276], [80, 282], [90, 288], [100, 294]] },
];
// v0.63 N-4 밸런스 (docs/나이트메어_밸런스.md): 나이트메어 막 보스 HP 배수 — 회차 곡선(monStats) 뒤에 곱함. 협공 짝(네임드)은 nm_coop 이 이 보스 HP 에서 정함
//   기준: 같은 직업 · 같은 강화의 하드 막 보스 처치 시간의 1.3~1.6배 · 룬 족쇄 4~6분. 표에 없는 보스는 1
const NM_BOSS_HP = { elfCaptain: 1.25, fafnir: 1.5, hrungnir: 1.6, brynhild: 1.45, laevateinn: 1.65, garm: 1.15, runeFetter: 3 };
const BOSS_ATK = { hard: 1.5, nightmare: 1.75, hell: 2, asgard: 1.75 };   // v0.93: 막 보스 · 네임드 공격력 배수 (노말 · 무한 모드는 그대로)
const RUN_LOOPS_LOCKED = [];   // 아직 열리지 않은 회차 (다음 업데이트) — 석판에 잠김으로 표시 (v0.66: 헬 줄은 지움 — RUN_LOOPS 로 옮김)
// v0.51: 퀘스트를 끝냈을 때 일어나는 일 (prologue: 서막 클리어 창 · act: 막 클리어 창 · npc: [맵, NPC] 를 그 맵에 세움 · loopClear: 회차 클리어)
const QUEST_DONE = { m5: { prologue: true }, a4: { act: 1 }, b5: { act: 2 }, c5: { act: 3 }, d5: { act: 4 },
  e5: { act: 5, npc: ['surtthrone', 'surtr'] }, f5: { act: 6, npc: ['nidroot', 'nidhogg_rest'] }, g6: { loopClear: true },
  l_g8: { loopClear: true } };   // v0.70 헬 진 종막 「멈춘 하루의 끝」 — 오딘 처치(asEnding, hell_end.js)로 끝남
// v0.51: 퀘스트 전리품(LOOT 의 quest: true) 드롭 규칙 — 표에 없는 퀘스트 전리품은 몬스터가 떨어뜨리지 않음
const QUEST_DROPS = {
  flag: { q: 'm2', p: 0.4 }, gear: { q: 's1', p: 0.35 }, ribbon: { q: 's2', p: 1, max: 1 }, crown: { p: 1 }, rune: { p: 1 },
  song: { q: 'a_s1', p: 0.35, max: 6 }, bronzegear: { q: 'b2', p: 0.4 }, cursedcoin: { q: 'b_s2', p: 0.35 }, goathorn: { q: 'c2', p: 0.4 },
  rune2: { p: 1 }, rune3: { p: 1 }, rune4: { p: 1 }, rune5: { p: 1 }, rune6: { p: 1 }, lampglass: { q: 'f_s1', p: 0.35, max: 6 },
  namepiece: { q: 'g_s1', p: 0.35, max: 6 }, rune7: { p: 1 } };   // v1.11: 표에서 빠져 있어 나오지 않던 종막 서브 「이름 없는 무덤」 조각 · 헬의 룬
// <특전 이벤트>: v0.42부터 노말 모드에만, 계속 존재 (다른 모드가 생기면 그 모드에는 나오지 않음)
function evOn() { return typeof P === 'undefined' || !P || !P.mode || P.mode === 'normal'; }

// v0.58 등급 개편: 5 유물(빨강) · 6 고대(짙은 베이지 · 세트) · 7 신화(짙은 하늘 · 고유 효과 · 강화 불가)
// enh = 강화 상한 · bold = 글자 굵기(1 굵게 · 2 아주 굵게 + 검은 테두리) · mark = 이름 옆 표시
const RARITY = [
  { id: 0, name: '일반', color: '#e8e8e8', opts: 0, mult: 1.0, enh: 14 },
  { id: 1, name: '고급', color: '#5fe06a', opts: 1, mult: 1.12, enh: 14 },
  { id: 2, name: '희귀', color: '#4fa8ff', opts: 2, mult: 1.25, enh: 14 },
  { id: 3, name: '영웅', color: '#c27bff', opts: 3, mult: 1.4, enh: 14 },
  { id: 4, name: '전설', color: '#ff9d2e', opts: 4, mult: 1.6, enh: 14 },
  { id: 5, name: '유물', color: '#ff4747', opts: 4, mult: 1.8, enh: 16, bold: 1 },
  { id: 6, name: '고대', color: '#c4974f', opts: 4, mult: 2.0, enh: 20, bold: 2 },
  { id: 7, name: '신화', color: '#2fa4e7', opts: 4, mult: 5.2, enh: 0, bold: 2, mark: '✦' },
];
const RAR_RELIC = 5, RAR_ANCIENT = 6, RAR_MYTHIC = 7;
// 회차별 드랍 (향후계획서 3-5). main = 주력 등급, top = 그 위 등급. p = [주력 %, 위 %] — [일반 몬스터, 엘리트 · 네임드, 막 보스]
// first = 각 막 최종 보스(ACT_EMBLEMS) 그 회차 첫 처치 때 추가 장비 1개가 top 등급일 확률 % (odin 은 오딘 전용)
const LOOP_DROP = {
  normal:    { main: 3, top: 4, p: [[2, 0.1], [12, 0.8], [40, 3]], first: 0 },
  hard:      { main: 4, top: 5, p: [[2, 0.01], [12, 0.1], [40, 1]], first: 15 },
  nightmare: { main: 5, top: 6, p: [[1.5, 0.005], [10, 0.05], [35, 0.7]], first: 10 },
  hell:      { main: 6, top: 7, p: [[1.2, 0.0005], [8, 0.005], [30, 0.05]], first: 0.5, odin: 0.8 },
};
const INF_TOP_MUL = 1.5;        // 무한 모드: 위 등급 확률 = 스토리 × 1.5 (단계와 상관없이 고정)
const INF_MAIN_MUL_MAX = 1.5;   // 무한 모드: 주력 등급 확률은 단계 50+ 에서 최대 × 1.5
// 고대 세트 (막마다 1세트). fx 값은 pfx 키와 같은 단위(비율, 0.1 = 10%). 2 · 4 · 6 개 착용 시 누적
const ANCIENT_SETS = {
  midgard:   { act: 0, name: '미드가르드', fx: { 2: { hpP: 0.08 }, 4: { dmgCut: 0.06 }, 6: { atkP: 0.12, regen: 0.004 } } },
  alfheim:   { act: 1, name: '알프헤임', fx: { 2: { mspd: 0.08 }, 4: { crit: 0.06 }, 6: { critDmg: 0.25 } } },
  svartalf:  { act: 2, name: '스바르트알프헤임', fx: { 2: { defP: 0.12 }, 4: { stun: 0.15 }, 6: { atkP: 0.15, bossDmg: 0.08 } } },
  jotunheim: { act: 3, name: '요툰헤임', fx: { 2: { hpP: 0.1 }, 4: { close: 0.1 }, 6: { dmgAll: 0.12, dmgCut: 0.05 } } },
  vanaheim:  { act: 4, name: '바나헤임', fx: { 2: { goldP: 0.15 }, 4: { potion: 0.3 }, 6: { regen: 0.006, killHp: 0.02 } } },
  muspel:    { act: 5, name: '무스펠헤임', fx: { 2: { atkP: 0.06 }, 4: { aspd: 0.08 }, 6: { dmgAll: 0.15, critDmg: 0.15 } } },
  niflheim:  { act: 6, name: '니플헤임', fx: { 2: { mpP: 0.12 }, 4: { cdr: 0.08 }, 6: { matkP: 0.15, far: 0.1 } } },
  helheim:   { act: 7, name: '헬헤임', fx: { 2: { lowHp: 0.1 }, 4: { exec: 0.12 }, 6: { bossDmg: 0.15, killMp: 0.03 } } },
};
// 등급 글자 꾸밈 (HTML): bold 1 = 굵게 · 2 = 아주 굵게 + 검은 테두리(4방향 text-shadow) · 신화는 이름 앞 ✦
function rarStyle(r) { const R = RARITY[r] || RARITY[0]; return `color:${R.color}` + (R.bold === 2 ? ';font-weight:800;text-shadow:-1px 0 #000,1px 0 #000,0 -1px #000,0 1px #000' : R.bold ? ';font-weight:700' : ''); }
function rarName(r, text) { const R = RARITY[r] || RARITY[0]; return `<span style="${rarStyle(r)}">${R.mark ? R.mark + ' ' : ''}${text}</span>`; }
const ACT_SET = ['midgard', 'alfheim', 'svartalf', 'jotunheim', 'vanaheim', 'muspel', 'niflheim', 'helheim'];   // 막 번호 → 세트
const ANCIENT_SHARD_NEED = 120;   // 세트 무기 제작: 그 막 「고대 파편」 개수 (+ 골드)
// 신화 12종 (부위마다 1). kind: 'auto' = ⚡ 자동 발동(조건 → 버프, cd 초) / 'passive' = ◆ 패시브. fx = pfx 키 (버프면 dur 초 동안)
const MYTHICS = {
  weapon:   { id: 'tyrfing', name: '티르빙', kind: 'auto', on: 'kill', cd: 20, dur: 8, fx: { atkP: 0.25 }, desc: '적을 처치하면 8초 동안 공격력 +25%' },
  helm:     { id: 'aegis', name: '에기스햘름', kind: 'auto', on: 'bossWarn', cd: 30, dur: 2, fx: { dmgCut: 0.4 }, desc: '보스가 큰 공격을 준비하면 2초 동안 받는 피해 −40%' },
  shoulder: { id: 'skidbladnir', name: '스키드블라드니르', kind: 'passive', fx: { dashCdr: 0.2, dashIframe: 0.3 }, desc: '대시 재사용 −20% · 대시 뒤 무적 +0.3초' },
  top:      { id: 'valthrone', name: '발할라 왕좌의 흉갑', kind: 'passive', fx: { hpP: 0.12, dmgCut: 0.07 }, desc: '최대 HP +12% · 받는 피해 −7%' },
  bottom:   { id: 'hrimfaxi', name: '흐림팍시의 각반', kind: 'passive', fx: { mspd: 0.12, slowCut: 0.4 }, desc: '이동 속도 +12% · 둔화 시간 −40%' },
  glove:    { id: 'jarngreipr', name: '야른그레이프르', kind: 'auto', on: 'hit5', cd: 8, dur: 0, desc: '공격 5번째마다 번개가 떨어져 주변에 피해' },
  shoes:    { id: 'vidar', name: '비다르의 장화', kind: 'auto', on: 'bigHit', cd: 45, dur: 3, fx: { dmgCut: 0.3 }, desc: '최대 HP 20% 넘는 공격을 맞으면 3초 동안 경직 무시 · 받는 피해 −30%' },
  neck:     { id: 'brisingamen', name: '브리싱가멘', kind: 'passive', fx: { lowHpCut: 0.15 }, desc: 'HP 50% 아래에서 받는 피해 −15%' },
  ring:     { id: 'draupnir', name: '드라우프니르', kind: 'passive', desc: '9번째 처치마다 골드 · 장비 드랍 굴림 한 번 더' },
  earring:  { id: 'gjallarhorn', name: '걀라르호른', kind: 'auto', on: 'bossRoom', cd: 60, dur: 6, fx: { mspd: 0.3 }, desc: '보스방에 들어갈 때 · 60초마다 6초 동안 주변 적 둔화 · 이동 속도 +30%' },
  bracelet: { id: 'megingjord', name: '메깅요르드', kind: 'auto', on: 'skill3', cd: 90, dur: 10, fx: { atkP: 0.3 }, desc: '스킬을 3번 쓰면 10초 동안 공격력 +30%' },
  emblem:   { id: 'valknut', name: '발크누트', kind: 'passive', fx: { bossDmg: 0.08 }, desc: '보스 공격 시 피해 +8% (계약 스킬이 생기면: 계약 게이지 +25% · 효과 시간 +2초)' },
};

// 직업
const CLASSES = {
  beginner: { name: '초보자', hp: 100, mp: 30, hpG: 12, mpG: 4, type: 'phys', atk: 'melee', color: '#8fb8ff', auto: [2, 1, 0, 1, 1, 0], skills: ['b_power', 'b_heal'] },
  warrior:  { parent: 'beginner', name: '전사', hp: 160, mp: 30, hpG: 22, mpG: 4, type: 'phys', atk: 'melee', color: '#e05a4f', auto: [3, 1, 0, 0, 1, 0], skills: ['w_smash', 'w_whirl', 'w_charge', 'w_cry'], desc: '튼튼한 몸과 넓은 베기. 앞에서 버티며 싸운다.' },
  mage:     { parent: 'beginner', name: '마법사', hp: 80, mp: 90, hpG: 10, mpG: 12, type: 'mag', atk: 'bolt', color: '#7b6cff', auto: [0, 1, 3, 0, 0, 1], skills: ['m_fire', 'm_nova', 'm_chain', 'm_shield'], desc: '원소 마법으로 멀리서 여러 적을 쓸어 버린다.' },
  assassin: { parent: 'beginner', name: '암살자', hp: 110, mp: 45, hpG: 15, mpG: 6, type: 'phys', atk: 'melee', color: '#4b4f63', auto: [2, 1, 0, 2, 0, 0], skills: ['a_stab', 'a_fan', 'a_blink', 'a_poison'], desc: '빠른 연타와 순간 이동, 치명타의 달인.' },
  archer:   { parent: 'beginner', name: '궁수', hp: 100, mp: 50, hpG: 14, mpG: 7, type: 'phys', atk: 'arrow', color: '#3fae6a', auto: [2, 2, 0, 1, 0, 0], skills: ['r_pierce', 'r_multi', 'r_rain', 'r_hawk'], desc: '활로 거리를 벌리며 화살비를 쏟아붓는다.' },
  fighter:  { parent: 'beginner', name: '투사', hp: 140, mp: 40, hpG: 19, mpG: 5, type: 'phys', atk: 'melee', color: '#f0a63a', auto: [2, 1, 0, 1, 1, 0], skills: ['f_combo', 'f_wave', 'f_kick', 'f_qi'], desc: '맨주먹과 기공. 기절시키고 몰아친다.' },
};
const JOB_LIST = ['warrior', 'mage', 'assassin', 'archer', 'fighter'];
// v0.33 2차 전직 (Lv 40, 전직 교관 레아): 1차 직업마다 두 갈래. 2차 스킬 3종 + 2차 직업 패시브 1종. 1차 · 초보자 스킬은 계속 씀
const JOB2 = { warrior: ['greatsword', 'spellblade', 'knight'], mage: ['elemental', 'summoner'], assassin: ['thief', 'shade'], archer: ['ranger', 'gunner', 'heavygunner'], fighter: ['brawler', 'monk', 'ninja'] };   // v0.38 개편 (광전사는 3차로 옮김)
const JOB2_LV = 40;   // v0.40 밸런스: 레인저 일제 사격 11→9발 · 계수 낮춤, 격투가 백열권 8→7타 · 재사용 1.6초, 투혼 공격력 낮춤, 마검사 흑염 검기 계수 -10%
Object.assign(CLASSES, {
  greatsword: { parent: 'warrior', tier: 2, name: '대검전사', hp: 180, mp: 35, hpG: 25, mpG: 4, type: 'phys', atk: 'melee', color: '#c0392b', auto: [3, 1, 0, 0, 1, 0], skills: ['gs_cleave', 'gs_quake', 'gs_guard'], desc: '몸만 한 대검으로 땅째 갈라 버린다. 느리지만 한 방이 무겁고, 거인 · 보스를 잘 잡는다.' },
  spellblade: { parent: 'warrior', tier: 2, name: '마검사', hp: 165, mp: 45, hpG: 23, mpG: 6, type: 'phys', atk: 'melee', color: '#6b1f3a', auto: [3, 1, 1, 0, 1, 0], skills: ['sb_thrust', 'sb_wave', 'sb_awaken'], desc: '보랏빛 룬의 세검형 마검. 길게 찌르고 마력을 실은 검기를 날린다.' },
  knight:     { parent: 'warrior', tier: 2, name: '나이트', hp: 190, mp: 40, hpG: 26, mpG: 5, type: 'phys', atk: 'melee', color: '#4a78c2', auto: [3, 0, 0, 0, 2, 0], skills: ['kn_smite', 'kn_bash', 'kn_guard', 'kn_counter', 'kn_aura_war', 'kn_aura_iron', 'kn_aura_life'], desc: '한손검과 방패. 오라로 대비하고, 공격을 완전히 막은 뒤 반격으로 되갚는다.' },
  elemental:  { parent: 'mage', tier: 2, name: '엘레멘탈', hp: 85, mp: 110, hpG: 11, mpG: 14, type: 'mag', atk: 'bolt', color: '#5b4cff', auto: [0, 1, 3, 0, 0, 1], skills: ['el_meteor', 'el_flame', 'el_blizzard', 'el_icelance', 'el_storm', 'el_bolt'], desc: '불 · 얼음 · 번개 광역 마법을 쏟아붓는다. 적을 묶는 마법은 없다 — 하이 리스크 하이 리턴.' },
  summoner:   { parent: 'mage', tier: 2, name: '서먼', hp: 95, mp: 100, hpG: 12, mpG: 13, type: 'mag', atk: 'bolt', color: '#3fa98f', auto: [0, 1, 3, 0, 1, 0], skills: ['su_wolf', 'su_golem', 'su_salamander', 'su_wisp', 'su_pact', 'su_tele'], desc: '정령 셋을 불러 함께 싸운다. 정령은 내 HP 일부를 나눠 쓰고, 그 몫이 다 닳으면 돌아간다.' },
  thief:      { parent: 'assassin', tier: 2, name: '시프', hp: 120, mp: 50, hpG: 16, mpG: 6, type: 'phys', atk: 'melee', color: '#5a6b3a', auto: [1, 2, 0, 2, 0, 0], skills: ['th_flurry', 'th_smoke', 'th_luck'], desc: '날랜 손놀림과 연막. 금화를 훔치듯 적의 틈을 턴다.' },
  shade:      { parent: 'assassin', tier: 2, name: '어쌔신', hp: 115, mp: 50, hpG: 16, mpG: 6, type: 'phys', atk: 'melee', color: '#2b2e3d', auto: [2, 1, 0, 2, 0, 0], skills: ['as_mark', 'as_shadow', 'as_veil'], desc: '그림자에서 한 번에 숨통을 끊는다. 약해진 적의 처형자.' },
  ranger:     { parent: 'archer', tier: 2, name: '레인저', hp: 110, mp: 60, hpG: 15, mpG: 8, type: 'phys', atk: 'arrow', color: '#2f8f4e', auto: [2, 2, 0, 1, 0, 0], skills: ['rg_volley', 'rg_storm', 'rg_trap'], desc: '바람처럼 달리며 화살 폭풍을 쏟아내는 숲의 사냥꾼.' },
  gunner:     { parent: 'archer', tier: 2, name: '거너', hp: 105, mp: 55, hpG: 15, mpG: 7, type: 'phys', atk: 'arrow', color: '#7a6a4f', auto: [3, 1, 0, 1, 0, 0], skills: ['gn_snipe', 'gn_shotgun', 'gn_grenade'], desc: '드베르그 화약 소총. 저격 · 산탄 · 유탄의 화력.' },
  heavygunner:{ parent: 'archer', tier: 2, name: '해비거너', hp: 130, mp: 50, hpG: 18, mpG: 6, type: 'phys', atk: 'arrow', color: '#555b63', auto: [3, 1, 0, 0, 1, 0], skills: ['hg_gatling', 'hg_rocket', 'hg_flame'], desc: '개틀링 · 로켓 · 화염 방사기. 무겁고 단단한 중화기 사수.' },
  brawler:    { parent: 'fighter', tier: 2, name: '격투가', hp: 155, mp: 40, hpG: 21, mpG: 5, type: 'phys', atk: 'melee', color: '#e0902a', auto: [3, 1, 0, 1, 0, 0], skills: ['br_rush', 'br_barrage', 'br_spirit'], desc: '쉴 틈 없는 주먹 러시. 기절한 적을 끝까지 몰아친다.' },
  monk:       { parent: 'fighter', tier: 2, name: '무승', hp: 150, mp: 55, hpG: 21, mpG: 7, type: 'phys', atk: 'melee', color: '#d6b25e', auto: [2, 1, 0, 1, 1, 0], skills: ['mk_palm', 'mk_bell', 'mk_zen'], desc: '내공으로 몸을 지키고 장풍을 날린다. 오래 버티는 수행자.' },
  ninja:      { parent: 'fighter', tier: 2, name: '인술사', hp: 135, mp: 55, hpG: 18, mpG: 7, type: 'phys', atk: 'melee', color: '#2c3e66', auto: [2, 2, 0, 1, 0, 0], skills: ['nj_shuriken', 'nj_clone', 'nj_fire'], desc: '닌자도와 거대한 수리검, 그림자 분신과 업화의 술법.' },
});
// v0.77 J-1 3차 전직 (docs/3차전직_기획안.md) — Lv 100 · 하드가 열린 뒤. 2차마다 두 갈래. 표에 없는 2차 직업은 아직 만들지 않은 길
//   tone: 성향(단단 · 보통 · 화력) — 기본 능력치 = 2차 값 + J3_TONE. star: 사냥 · 보스 · 생존 · 난도
const JOB3 = { greatsword: ['berserk', 'destroyer'], spellblade: ['demonkn', 'vanguard'], knight: ['lancer', 'paladin'],
  elemental: ['sorceress', 'battlemage'], summoner: ['necromancer', 'converge'],   // v0.78 J-2 마법사 계열
  ranger: ['sharpeye', 'deadeye'], gunner: ['weaponmaster', 'spitfire'], heavygunner: ['mechanic', 'launcher'],   // v0.79 J-3 궁수 계열
  brawler: ['asura', 'dualfist'], monk: ['infighter', 'vajra'], ninja: ['kagemusha', 'sealmaster'],   // v0.80 J-4 투사 계열 (화면 이름 브롤러 · 몽크는 2차의 내부 이름과 겹쳐 dualfist · vajra 로 씀)
  thief: ['phantom', 'gambler'], shade: ['reaper', 'venom'] };   // v0.81 J-5 암살자 계열
const JOB3_LV = 100, J3_SKILL_LV = [100, 100, 115, 130, 150], J3_SWITCH_GOLD = 1000;   // 길 바꾸기 비용 = 레벨 × 이 값 (첫 번째는 무료)
const J3_TONE = { solid: [30, 4, 1], mid: [20, 3, 1], fire: [10, 2, 1] };
const J3_CLASSES = {
  berserk:   { parent: 'greatsword', tone: 'fire',  name: '광전사', color: '#d02a2a', star: [4, 4, 2, 3], look: '피에 젖은 대검', skills: ['bz_flurry', 'bz_leap', 'bz_rage', 'bz_price', 'bz_massacre'], desc: '맞을수록, 때릴수록 쌓이는 분노로 강해진다.' },
  destroyer: { parent: 'greatsword', tone: 'mid',   name: '디스트로이어', color: '#b8742e', star: [5, 4, 3, 2], look: '거인의 양손 망치', skills: ['ds_hammer', 'ds_fissure', 'ds_whirl', 'ds_weight', 'ds_mjolnir'], desc: '느리지만 한 방에 땅이 부서진다. 부서진 땅 위에서 충격이 한 번 더 온다.' },
  demonkn:   { parent: 'spellblade', tone: 'fire',  name: '데몬나이트', color: '#8a1f5c', star: [4, 5, 2, 4], look: '마검에 잠식된 팔과 검', skills: ['dk_wave', 'dk_heart', 'dk_pact', 'dk_burst', 'dk_shadow'], desc: '힘을 갈망해 마검에 먹혀 간다. HP를 깎아 더 큰 힘을 얻는다.' },
  vanguard:  { parent: 'spellblade', tone: 'mid',   name: '뱅가드', color: '#7a5cff', star: [4, 4, 3, 3], look: '마검이 변한 긴 마창', skills: ['vg_combo', 'vg_charge', 'vg_throw', 'vg_one', 'vg_rain'], desc: '마검을 자신의 일부로 받아들였다. 긴 창으로 가장 먼저 뚫고 들어간다.' },
  lancer:    { parent: 'knight',     tone: 'solid', name: '랜서', color: '#3f86d8', star: [3, 4, 5, 4], look: '랜스와 대형 방패', skills: ['lc_master', 'lc_riposte', 'lc_charge', 'lc_push', 'lc_aegis'], desc: '큰 방패로 받아 내고 랜스로 되갚는다. 막기와 반격의 전문가.' },
  paladin:   { parent: 'knight',     tone: 'solid', name: '팔라딘', color: '#e0b040', star: [3, 3, 5, 3], look: '빛나는 검과 문장 방패', skills: ['pl_strike', 'pl_judge', 'pl_immortal', 'pl_conse', 'pl_miracle'], desc: '다섯 오라로 상황을 지배한다. 쓰러질 순간을 한 번 넘기고, 큰 실드로 버틴다.' },
  // v0.78 J-2 마법사 계열. near: 마법사지만 붙어서 싸움 (자동전투 거리)
  sorceress:   { parent: 'elemental', tone: 'mid',  name: '소서리스', color: '#a05cff', star: [5, 3, 1, 3], look: '세 원소가 도는 큰 지팡이', skills: ['sc_rain', 'sc_army', 'sc_iceage', 'sc_net', 'sc_end'], desc: '화면을 뒤덮는 광역 마법. 불 · 얼음 · 번개를 돌려 쓸수록 강해진다.' },
  battlemage:  { parent: 'elemental', tone: 'fire', name: '배틀메이지', color: '#3f9cff', star: [2, 5, 2, 4], near: true, look: '짧은 전투 지팡이와 손의 마력 칼날', skills: ['bm_flurry', 'bm_flash', 'bm_saw', 'bm_armor', 'bm_sing'], desc: '마법사인데 붙어서 싸운다. 짧은 간격으로 수없이 때리는 보스전 특화.' },
  necromancer: { parent: 'summoner',  tone: 'mid',  name: '네크로맨서', color: '#3fae8a', star: [5, 3, 3, 3], look: '해골 지팡이와 등불', skills: ['nc_arrow', 'nc_raise', 'nc_corpse', 'nc_wall', 'nc_gate'], desc: '방금 쓰러뜨린 몬스터를 되살려 동료로 쓴다. 싸울수록 군대가 커진다.' },
  converge:    { parent: 'summoner',  tone: 'mid',  name: '컨버전시', color: '#4fd6a8', star: [3, 4, 4, 4], look: '정령의 문양이 새겨진 몸', skills: ['cv_fist', 'cv_rush', 'cv_heart', 'cv_trio', 'cv_one'], desc: '소환수와 스스로 하나가 된다. 어떤 정령과 합치느냐로 싸우는 법이 바뀐다.' },
  // v0.79 J-3 궁수 계열. slots: 무기에 따라 바뀌는 스킬 칸 (웨폰마스터)
  sharpeye:     { parent: 'ranger', tone: 'mid', name: '샤프아이', color: '#7cc23a', star: [5, 4, 3, 2], look: '키보다 큰 대궁', skills: ['se_wind', 'se_gale', 'se_path', 'se_hawk', 'se_far'], desc: '빠르게 움직이며 끊임없이 쏜다. 멈추지 않을수록 빨라진다.' },
  deadeye:      { parent: 'ranger', tone: 'fire', name: '데드아이', color: '#c8365a', star: [2, 5, 2, 4], look: '손에 꼭 맞는 단궁', skills: ['de_rapid', 'de_vital', 'de_back', 'de_breath', 'de_last'], desc: '한 적만 본다. 약점을 찾아 짧은 순간에 모두 쏟아붓는다.' },
  weaponmaster: { parent: 'gunner', tone: 'mid', name: '웨폰마스터', color: '#b88a3a', star: [4, 4, 3, 5], look: '저격소총 · 권총 · 산탄총 · 총검', skills: ['wm_rifle', 'wm_pistol', 'wm_shotgun', 'wm_melee', 'wm_open'], slots: ['wm_k1', 'wm_k2', 'wm_k3'], desc: '네 가지 무기를 바꿔 가며 쓴다. 무기마다 스킬 셋, 모두 열두 가지.' },
  spitfire:     { parent: 'gunner', tone: 'fire', name: '스핏파이어', color: '#c04ad8', star: [3, 5, 2, 3], look: '룬이 새겨진 저격소총 하나', skills: ['sf_shot', 'sf_twin', 'sf_burst', 'sf_scope', 'sf_dragon'], desc: '저격소총 하나로 네 속성의 마탄을 쏜다. 한 발 한 발이 무겁다.' },
  mechanic:     { parent: 'heavygunner', tone: 'mid', name: '메카닉', color: '#d08a2e', star: [4, 3, 4, 4], look: '공구 가방과 드베르그 터렛', skills: ['mc_gat', 'mc_span', 'mc_rocket', 'mc_wall', 'mc_titan'], desc: '터렛을 세워 진지를 만든다. 자리를 잡으면 무너지지 않는다.' },
  launcher:     { parent: 'heavygunner', tone: 'fire', name: '런처', color: '#e0481e', star: [5, 4, 3, 2], look: '어깨에 메는 초대형 포', skills: ['ln_gren', 'ln_barrage', 'ln_burn', 'ln_stand', 'ln_end'], desc: '더 큰 화력. 뜨거워질수록 강하지만, 넘치면 멈춘다.' },
  // v0.80 J-4 투사 계열
  asura:        { parent: 'brawler', tone: 'fire', name: '수라', color: '#e8662e', star: [5, 4, 2, 3], look: '맨발과 짐승 발톱, 갈기', skills: ['sr_claw', 'sr_pounce', 'sr_roar', 'sr_scent', 'sr_asura'], desc: '짐승이 되어 쉴 틈 없이 몰아친다. 때릴수록 야성이 깨어난다.' },
  dualfist:     { parent: 'brawler', tone: 'mid', name: '브롤러', color: '#4aa0f0', star: [3, 5, 3, 4], look: '왼손의 불 너클, 오른손의 번개 너클', skills: ['df_fire', 'df_volt', 'df_nova', 'df_guts', 'df_dragon'], desc: '적의 뒤로 돌아가 불과 번개의 무거운 두 주먹을 번갈아 꽂는다.' },
  infighter:    { parent: 'monk', tone: 'fire', name: '인파이터', color: '#e04848', star: [3, 5, 3, 4], look: '붕대를 감은 두 주먹', skills: ['if_jab', 'if_body', 'if_cross', 'if_bell', 'if_last'], desc: '파고들어 주먹만으로 끝낸다. 연타가 이어질수록 빨라진다.' },
  vajra:        { parent: 'monk', tone: 'solid', name: '몽크', color: '#d8c040', star: [3, 3, 5, 2], look: '굵은 염주와 황금빛 기운', skills: ['vj_fist', 'vj_arhat', 'vj_repel', 'vj_calm', 'vj_hands'], desc: '흔들리지 않는다. 더 단단하고 안정적으로 오래 싸운다.' },
  kagemusha:    { parent: 'ninja', tone: 'mid', name: '카게무샤', color: '#6a7cc8', star: [4, 4, 3, 4], look: '닌자도와 검은 갑주 조각', skills: ['kg_tri', 'kg_stand', 'kg_cross', 'kg_mirage', 'kg_night'], desc: '그림자 분신이 늘 곁에 있다. 누가 진짜인지 적은 모른다.' },
  sealmaster:   { parent: 'ninja', tone: 'mid', name: '인법사', color: '#30b8c4', star: [5, 4, 2, 5], look: '두루마리와 빛나는 인장', skills: ['ip_fire', 'ip_water', 'ip_volt', 'ip_quick', 'ip_genesis'], desc: '인장을 새겨 술법을 만든다. 인의 조합을 아는 만큼 강하다.' },
  // v0.81 J-5 암살자 계열
  phantom:      { parent: 'thief', tone: 'mid', name: '팬텀', color: '#a898e0', star: [4, 4, 3, 4], look: '쌍단검 · 짧은 망토 · 가면', skills: ['ph_dance', 'ph_steal', 'ph_bait', 'ph_vanish', 'ph_night'], desc: '적의 힘까지 훔치는 괴도. 훔친 것으로 싸움의 흐름을 바꾼다.' },
  gambler:      { parent: 'thief', tone: 'fire', name: '갬블러', color: '#ffb428', star: [4, 4, 2, 3], look: '단검과 금화 · 주사위', skills: ['gb_coin', 'gb_double', 'gb_swap', 'gb_luck', 'gb_allin'], desc: '금화를 뿌리고 운에 건다. 기댓값은 같고 폭이 크다.' },
  reaper:       { parent: 'shade', tone: 'fire', name: '리퍼', color: '#c23a50', star: [3, 5, 2, 3], look: '손잡이가 짧은 낫 한 쌍', skills: ['rp_reap', 'rp_exec', 'rp_hook', 'rp_omen', 'rp_bell'], desc: '목숨이 옅어진 적을 거둔다. 싸움의 끝에서 가장 강하다.' },
  venom:        { parent: 'shade', tone: 'mid', name: '베놈', color: '#8ccc28', star: [4, 5, 3, 3], look: '독이 흐르는 단검과 독병', skills: ['vn_fang', 'vn_mist', 'vn_rot', 'vn_blood', 'vn_breath'], desc: '독을 겹겹이 쌓아 두고, 때가 되면 한 번에 터뜨린다.' },
};
for (const k in J3_CLASSES) { const c = J3_CLASSES[k], p = CLASSES[c.parent], t = J3_TONE[c.tone]; CLASSES[k] = Object.assign({ tier: 3, type: p.type, atk: p.atk, auto: p.auto, hp: p.hp + t[0], mp: p.mp, hpG: p.hpG + t[1], mpG: p.mpG + t[2] }, c); }
// 고유 장치 (V 키): max 게이지 · need V 에 필요한 양 · cd V 재사용. 동작은 job3.js
const J3_ID = {
  berserk:   { name: '분노', v: '가학심', icon: '🩸', max: 100, need: 100, cd: 0, gain: '스킬이 맞으면 +4 · 잃은 HP 1%마다 +2. 5초 동안 싸움이 없으면 초당 −4', eff: '1점마다 주는 피해 +0.2% (100이면 +20%)', vd: '분노 100에서 8초 동안 공격 속도 +25% · 준 피해로 HP 회복(초당 최대 HP 3%까지) · 대신 받는 피해 +15%. 끝나면 분노 0' },
  destroyer: { name: '균열', v: '지각 붕괴', icon: '🔨', max: 3, need: 3, cd: 12, gain: '망치 스킬을 쓸 때마다 +1. 8초 동안 안 치면 −1', eff: '3이면 다음 망치 스킬에 충격파가 한 번 더 (그 스킬 피해의 50%)', vd: '균열 3을 한 번에 써서 주변(반경 5)에 큰 충격파. 일반 몬스터는 공중에 뜬다' },
  demonkn:   { name: '침식', v: '마검 개방', icon: '😈', max: 100, need: 50, cd: 0, gain: '3차 스킬이 MP 대신 HP를 쓰고(최대 HP 2 ~ 4%), 쓴 만큼 침식이 오름', eff: '침식 50부터 검기가 하나 더 · 100이면 주는 피해 +20%', vd: '침식 50 이상에서 10초 동안 악마의 힘. 스킬 범위 +30% · 적중마다 HP 회복. 끝나면 침식 0 · 최대 HP 15%를 잃음' },
  vanguard:  { name: '돌파', v: '선봉의 길', icon: '🔱', max: 5, need: 5, cd: 10, gain: '꿰뚫는 돌격으로 적을 지나가거나 창끝(사거리 끝 1칸)으로 맞히면 +1', eff: '1칸마다 이동 속도 +3% · 방어 무시 +3%', vd: '돌파 5칸을 모두 써서 커서 쪽 10칸을 꿰뚫음. 도중 무적' },
  lancer:    { name: '반격', v: '철벽 돌격', icon: '🛡️', max: 5, need: 1, cd: 8, gain: '방패 막기 성공 +1 · 맞기 직전(0.2초 안)에 막으면 +2', eff: '1칸마다 「반격」 · 「응수」 · 「철벽 돌격」 피해 +10%', vd: '모인 칸을 모두 써서 방패를 든 채 8칸 돌진. 칸이 많을수록 강하고, 잠깐 모든 공격을 완전히 막음' },
  paladin:   { name: '신앙', v: '성역', icon: '☀️', max: 100, need: 100, cd: 20, gain: '오라를 켜 두면 초당 +1 · 공격 적중 +1 · 막기 성공 +8(1초에 한 번)', eff: '오라를 켜는 순간 신앙 10을 써서 그 오라의 효과가 3초 동안 2배', vd: '신앙 100에서 8초 동안 발밑에 빛의 땅. 그 위에서는 다섯 오라가 모두 켜짐' },
  sorceress:   { name: '원소 순환', v: '대순환', icon: '🔮', max: 3, need: 3, cd: 25, gain: '불 · 얼음 · 번개 마법을 쓰면 그 색 구슬이 켜짐 (1차 · 2차 마법도). 「원소 폭우」는 꺼진 구슬부터 하나 켬', eff: '구슬 3개가 켜지면 다음 원소 마법의 범위 +30% · 피해 +30% (구슬을 씀)', vd: '구슬 3개를 써서 5초 동안 모든 스킬의 재사용 시간이 2배 빨리 줄어듦' },
  battlemage:  { name: '과부하', v: '영점 폭발', icon: '💠', max: 10, need: 10, cd: 10, gain: '3칸 안의 적을 마법으로 맞히면 +1 (0.4초에 한 번). 3칸 안에 적이 없으면 2초마다 −1', eff: '1칸마다 마법 피해 +2% · 받는 피해 −1.5%', vd: '10칸을 모두 써서 코앞에 큰 폭발 + 최대 MP 20% 회복' },
  necromancer: { name: '영혼', v: '망자의 행진', icon: '💀', max: 12, need: 4, cd: 15, gain: '적을 쓰러뜨리면 +1 · 보스와 네임드는 HP 4%를 깎을 때마다 +1', eff: '「되살리기」에 하나당 영혼 2를 씀 (동료 최대 5마리, 40초). 동료가 하나도 없을 때 첫 하나는 공짜', vd: '영혼을 모두 써서 군대가 커서 쪽으로 한꺼번에 돌진. 영혼이 많을수록 강함' },
  converge:    { name: '융합', v: '융합 · 해제', icon: '☯️', max: 100, need: 30, cd: 1, gain: '정령이 필드에 있으면 초당 +2 · 정령이 때리면 +1 (융합 중에는 안 오름)', eff: '융합하지 않을 때 정령 공격력 +15%', vd: '커서에 가장 가까운 정령과 합침 (초당 −3, 다시 누르면 해제). 늑대: 이동 · 공격 속도 +25% · 「정령권」 재사용 −20% / 대지: 받는 피해 −25% / 살라만더: 주는 피해 +20%' },
  sharpeye:     { name: '바람결', v: '순풍', icon: '🍃', max: 20, need: 10, cd: 15, gain: '움직이면서 맞히면 +1. 3초 동안 못 맞히면 −5', eff: '1마다 공격 속도 +1% · 이동 속도 +0.5%', vd: '바람결 10을 써서 6초 동안 모든 사격이 달리면서도 느려지지 않고, 적을 둘 더 꿰뚫음' },
  deadeye:      { name: '약점', v: '급소 개방', icon: '🎯', max: 5, need: 5, cd: 20, gain: '같은 적을 이어서 맞히면 +1. 다른 적을 맞히면 0부터', eff: '1칸마다 그 적에게 주는 치명타 피해 +6%', vd: '약점 5칸을 써서 5초 동안 모든 사격이 반드시 치명타 · 피해 +25%' },
  weaponmaster: { name: '무기 교체', v: '교체', icon: '🔀', max: 4, need: 0, cd: 0.6, gain: 'V로 무기를 바꿈: 저격 → 권총 → 산탄 → 근접. V를 누르고 있으면 커서 방향으로 바로 고름', eff: '바꾼 뒤 첫 스킬 피해 +25% · 네 무기를 모두 거치면 6초 동안 쓰는 스킬의 재사용 −20%', vd: '「무기 기술 1 · 2 · 3」 칸이 지금 든 무기의 기술로 바뀜. 재사용 시간은 기술마다 따로 흐름' },
  spitfire:     { name: '탄창', v: '탄 바꾸기', icon: '🔶', max: 6, need: 0, cd: 0.25, gain: '3차 공격 스킬마다 1발 사용. 다 쓰면 1.2초 동안 저절로 장전', eff: '마지막 여섯째 탄은 피해 +50%', vd: '화염(화상) → 서리(둔화) → 번개(주변으로 튐) → 룬(방어 무시). 이미 걸린 다른 속성과 만나면 피해 +20%' },
  mechanic:     { name: '부품', v: '과부하', icon: '⚙️', max: 10, need: 0, cd: 25, gain: '3초마다 +1 · 적을 쓰러뜨리면 +1', eff: '터렛(2 · 3개)과 방벽(3개)을 세울 때 씀. 터렛은 한 번에 3기까지', vd: '모든 터렛이 6초 동안 두 배로 빨리 쏘고, 끝나면 터짐' },
  launcher:     { name: '열기', v: '열 방출', icon: '♨️', max: 100, need: 10, cd: 6, gain: '포 스킬마다 +12 ~ 25. 한동안 안 쏘면 초당 −8', eff: '열기 60부터 주는 피해 +25%. 100이 되면 과열: 2초 동안 포 스킬을 못 씀', vd: '열기를 모두 비우며 주변에 불길. 열기가 많을수록 강함' },
  asura:        { name: '야성', v: '야수화', icon: '🐾', max: 100, need: 60, cd: 1, gain: '적중마다 +1.5 (야수화 중에는 +0.5). 2초 동안 못 때리면 초당 −10', eff: '야성이 높을수록 공격 속도가 오름 (100이면 +20%)', vd: '야성 60 이상에서 짐승이 됨. 초당 −6. 그동안 기본 공격이 넓은 할퀴기 · 주는 피해 +15% · 이동 속도 +20%. 0이 되면 풀림' },
  dualfist:     { name: '교차', v: '뒤잡기', icon: '🥊', max: 3, need: 0, cd: 5, gain: '불 주먹과 번개 주먹을 번갈아 맞히면 +1. 8초 동안 못 때리면 0', eff: '1마다 주먹 피해 +12%. 적의 등 뒤에서 치면 +15% (등이 없는 거대한 적에게는 늘 적용)', vd: '커서에 가까운 적의 등 뒤로 바로 이동. 다음 강권은 반드시 뒤에서 친 것으로 침' },
  infighter:    { name: '연타', v: '더킹', icon: '🥋', max: 30, need: 0, cd: 3, gain: '주먹이 맞을 때마다 +1. 2.5초 동안 못 맞히면 0', eff: '10마다 주먹 피해 +6% · 주먹 스킬 재사용 −3%', vd: '짧게(2칸) 피함. 날아오던 공격을 피해 내면 연타가 이어지고 다음 주먹 스킬 피해 +40%' },
  vajra:        { name: '기 구슬', v: '기 터뜨리기', icon: '📿', max: 5, need: 1, cd: 10, gain: '4초마다 +1 · 맞으면 +1 (1초에 한 번)', eff: '1개마다 받는 피해 −2% · 초당 HP 회복 +0.1%', vd: '구슬을 모두 써서 하나마다 HP 4%를 회복하고 주변을 침' },
  kagemusha:    { name: '분신', v: '자리 바꾸기', icon: '👥', max: 3, need: 0, cd: 4, gain: '「그림자 세우기」로 하나씩. 저절로 사라지지 않지만, 큰 공격(최대 HP 15% 이상)을 맞으면 하나가 사라지며 그 피해를 절반 받아 줌 (8초에 한 번)', eff: '분신이 내 스킬을 따라 함. 하나마다 스킬 피해 +7%', vd: '커서에 가까운 분신과 자리를 바꿈. 그 순간 0.3초 무적' },
  sealmaster:   { name: '인', v: '인 풀기', icon: '🈴', max: 2, need: 2, cd: 4, gain: '화 · 수 · 뇌 스킬을 쓰면 그 인이 한 칸에 새겨짐 (가득 차면 먼저 새긴 인부터 밀려남)', eff: '새긴 두 인의 짝에 따라 V가 여섯 가지 술법으로 바뀜', vd: '화화 큰 불 · 수수 회복의 물 · 뇌뇌 한 점 벼락 · 화수 폭발하는 김 · 수뇌 감전 늪 · 화뇌 불벼락' },
  phantom:      { name: '훔친 힘', v: '되팔기', icon: '🎭', max: 2, need: 1, cd: 8, gain: '「손버릇」으로 적에게서 하나씩 훔침 (이미 가진 힘이면 다른 힘을 훔침)', eff: '30초 동안 — 근접형: 공격력 +12% · 원거리형: 스킬 재사용 −12% · 단단한 적: 받는 피해 −12% · 보스와 네임드: 보스 피해 +15%', vd: '훔친 힘을 모두 버리고 하나마다 주변에 큰 피해 + HP · MP 8% 회복' },
  gambler:      { name: '판돈', v: '주사위 굴리기', icon: '🎲', max: 7, need: 0, cd: 15, gain: '치명타가 나면 +1 (스킬 한 번에 둘까지)', eff: '1마다 치명타 피해 +3%. 7이 모이면 다음 공격 스킬이 「잭팟」 — 피해 2배 (판돈을 씀)', vd: '1: 재사용의 절반을 돌려받음 · 2 ~ 5: 10초 동안 주는 피해 +6 · 12 · 18 · 24% · 6: 판돈이 가득 참' },
  reaper:       { name: '수확', v: '사신의 걸음', icon: '⚰️', max: 10, need: 5, cd: 6, gain: '적을 쓰러뜨리면 +1 (HP 30% 이하에서 거두면 +2) · 보스 HP를 5% 깎을 때마다 +1 · HP 50% 이하인 보스를 때리면 1초마다 +1', eff: '1칸마다 HP 50% 이하인 적에게 주는 피해 +2%', vd: '5칸을 써서 커서에 가까운 적의 뒤로 이동하며 벰. HP 30% 이하면 1.5배' },
  venom:        { name: '독 중첩', v: '독 폭발', icon: '☣️', max: 20, need: 1, cd: 8, gain: '3차 스킬이 맞을 때마다 그 적에게 +1 (적마다 따로, 6초 동안 이어짐)', eff: '1중첩마다 계속 피해. 20중첩까지 쌓임', vd: '둘레(반경 8) 적의 중첩을 모두 터뜨림. 중첩이 많을수록 강함' },
};
const STAT_KEYS = ['str', 'dex', 'int', 'luk', 'hp', 'mp'];
const STAT_NAMES = { str: 'STR', dex: 'DEX', int: 'INT', luk: 'LUK', hp: 'HP', mp: 'MP' };
const STAT_DESC = {
  str: '물리 공격력 +2, 방어력 +1', dex: '치명타 확률 +0.15%, 회피 +0.1%', int: '마법 공격력 +2, 마법 방어력 +1',
  luk: '치명타 피해 +0.6%, 방어·마방 무시 +0.1%', hp: '최대 HP +12', mp: '최대 MP +8',
};

// 스킬: mult 는 레벨 1 배율, per 는 레벨당 증가
const SKILLS = {
  b_power: { name: '힘껏 치기', cls: 'beginner', max: 10, mp: 4, cd: 1.5, kind: 'cone', r: 1.9, arc: 100, mult: 1.8, per: 0.2, icon: '💥', desc: '앞을 힘껏 내려친다.' },
  b_heal:  { name: '응급 처치', cls: 'beginner', max: 10, mp: 8, cd: 10, kind: 'heal', mult: 0.15, per: 0.03, icon: '🩹', desc: '최대 HP의 일부를 회복한다.' },
  w_smash: { name: '강타', cls: 'warrior', max: 10, mp: 6, cd: 1.2, kind: 'cone', r: 2.3, arc: 120, mult: 3.15, per: 0.36, icon: '🗡️', desc: '넓은 부채꼴로 강하게 벤다.' },
  w_whirl: { name: '회전 베기', cls: 'warrior', max: 10, mp: 12, cd: 3, kind: 'around', r: 2.7, mult: 1.75, per: 0.2, hits: 2, icon: '🌀', desc: '제자리에서 회전하며 주변을 2번 벤다.' },
  w_charge:{ name: '돌진', cls: 'warrior', max: 10, mp: 10, cd: 6, kind: 'dash', dist: 5, mult: 2.0, per: 0.2, stun: 0.8, icon: '🐗', desc: '커서 방향으로 돌진해 부딪힌 적을 기절시킨다.' },
  w_cry:   { name: '함성', cls: 'warrior', max: 10, mp: 20, cd: 30, kind: 'buff', dur: 20, buff: { atkP: 0.2, atkPer: 0.03, defP: 0.2 }, icon: '📣', desc: '20초간 공격력·방어력 증가.' },
  m_fire:  { name: '파이어 볼트', cls: 'mage', max: 10, mp: 7, cd: 0.6, kind: 'proj', speed: 11, mult: 2.3, per: 0.28, boom: 1.2, color: '#ff7a2e', icon: '🔥', desc: '폭발하는 불덩이를 날린다.' },
  m_nova:  { name: '아이스 노바', cls: 'mage', max: 10, mp: 14, cd: 4, kind: 'around', r: 3.3, mult: 1.8, per: 0.2, slow: 2, icon: '❄️', desc: '주변을 얼려 피해를 주고 느리게 만든다.' },
  m_chain: { name: '체인 라이트닝', cls: 'mage', max: 10, mp: 12, cd: 2, kind: 'chain', r: 7, mult: 2.0, per: 0.22, jumps: 3, icon: '⚡', desc: '가까운 적부터 번개가 튕겨 다닌다.' },
  m_shield:{ name: '마나 실드', cls: 'mage', max: 10, mp: 15, cd: 40, kind: 'buff', dur: 30, buff: { manaShield: 0.5 }, icon: '🔮', desc: '30초간 받는 피해 50%를 MP가 대신 받는다.' },
  a_stab:  { name: '연속 찌르기', cls: 'assassin', max: 10, mp: 5, cd: 0.8, kind: 'cone', r: 1.8, arc: 70, mult: 1.0, per: 0.11, hits: 3, icon: '🔪', desc: '앞을 빠르게 3번 찌른다.' },
  a_fan:   { name: '표창 부채', cls: 'assassin', max: 10, mp: 10, cd: 2.5, kind: 'proj', speed: 13, mult: 1.4, per: 0.15, count: 5, spread: 50, color: '#cfd8e8', icon: '✴️', desc: '표창 5개를 부채꼴로 던진다.' },
  a_blink: { name: '그림자 이동', cls: 'assassin', max: 10, mp: 10, cd: 5, kind: 'blink', dist: 6, r: 1.6, mult: 1.5, per: 0.15, icon: '👤', desc: '커서 위치로 순간 이동해 주변을 벤다. 다음 공격 치명타.' },
  a_poison:{ name: '독칼날', cls: 'assassin', max: 10, mp: 18, cd: 30, kind: 'buff', dur: 20, buff: { poison: 0.4, critAdd: 0.1 }, icon: '🧪', desc: '20초간 공격에 독을 묻히고 치명타 확률 증가.' },
  r_pierce:{ name: '관통 사격', cls: 'archer', max: 10, mp: 6, cd: 1.0, kind: 'proj', speed: 16, mult: 2.6, per: 0.28, pierce: 99, color: '#ffe066', icon: '➶', desc: '적을 모두 꿰뚫는 화살.' },
  r_multi: { name: '멀티샷', cls: 'archer', max: 10, mp: 10, cd: 2, kind: 'proj', speed: 14, mult: 1.25, per: 0.13, count: 7, spread: 60, color: '#d9f2a6', icon: '🎯', desc: '화살 7발을 부채꼴로 쏜다.' },
  r_rain:  { name: '화살비', cls: 'archer', max: 10, mp: 16, cd: 6, kind: 'rain', r: 2.6, range: 9, ticks: 5, mult: 0.9, per: 0.09, icon: '🌧️', desc: '커서 위치에 화살비를 5번 쏟아낸다.' },
  r_hawk:  { name: '매의 눈', cls: 'archer', max: 10, mp: 18, cd: 30, kind: 'buff', dur: 20, buff: { aspd: 0.3, critAdd: 0.15 }, icon: '🦅', desc: '20초간 공격 속도·치명타 확률 증가.' },
  f_combo: { name: '정권 연타', cls: 'fighter', max: 10, mp: 5, cd: 0.9, kind: 'cone', r: 1.7, arc: 80, mult: 0.8, per: 0.09, hits: 4, icon: '👊', desc: '앞을 4번 빠르게 친다.' },
  f_wave:  { name: '충격파', cls: 'fighter', max: 10, mp: 10, cd: 2.5, kind: 'proj', speed: 10, mult: 2.4, per: 0.27, pierce: 99, size: 0.7, color: '#ffd27a', icon: '〰️', desc: '땅을 따라 나아가는 관통 충격파.' },
  f_kick:  { name: '올려차기', cls: 'fighter', max: 10, mp: 12, cd: 5, kind: 'around', r: 2.1, mult: 2.7, per: 0.28, stun: 1.5, icon: '🦵', desc: '주변 적을 차올려 기절시킨다.' },
  f_qi:    { name: '기공 순환', cls: 'fighter', max: 10, mp: 20, cd: 30, kind: 'buff', dur: 15, buff: { regen: 0.02, defP: 0.3 }, icon: '☯️', desc: '15초간 HP 재생, 방어력 증가.' },
  // v0.33 2차 스킬 (Lv 40 · 직업마다 3종)
  gs_cleave:  { name: '대지 가르기', cls: 'greatsword', max: 10, mp: 14, cd: 1.7, kind: 'cone', r: 4.1, arc: 173, mult: 9.14, per: 0.86, icon: '⚔️', desc: '대검을 크게 휘둘러 앞의 넓은 부채꼴을 가른다.' },
  gs_quake:   { name: '지진 내려찍기', cls: 'greatsword', max: 10, mp: 22, cd: 5, kind: 'around', r: 4.7, mult: 12.8, per: 1.28, stun: 1.2, icon: '🌋', desc: '대검을 땅에 내리꽂아 주변을 흔들고 기절시킨다.' },
  gs_guard:   { name: '철벽 태세', cls: 'greatsword', max: 10, mp: 30, cd: 40, kind: 'buff', dur: 20, buff: { defP: 0.5, atkP: 0.1, atkPer: 0.02, regen: 0.01 }, icon: '🛡️', desc: '20초간 방어력 50% · 공격력 증가, 초당 HP 1% 재생.' },
  el_meteor:  { name: '메테오', cls: 'elemental', max: 10, mp: 30, cd: 7, kind: 'rain', r: 3.8, range: 9, ticks: 3, mult: 2.5, per: 0.25, icon: '☄️', desc: '커서 위치에 불타는 운석을 3번 떨어뜨린다.' },
  el_blizzard:{ name: '블리자드', cls: 'elemental', max: 10, mp: 24, cd: 4.3, kind: 'around', r: 5, mult: 1.51, per: 0.15, hits: 3, ice: true, icon: '🌨️', desc: '주변에 눈보라를 3번 몰아친다.' },
  el_flame:   { name: '화염 폭풍', cls: 'elemental', max: 10, mp: 26, cd: 5.1, kind: 'around', r: 4, mult: 0.83, per: 0.08, hits: 8, gap: 0.3, fire: true, icon: '🌪️', desc: '내 주변에 불길 소용돌이를 일으켜 8번 태운다(따라다님).' },
  el_icelance:{ name: '빙창 낙하', cls: 'elemental', max: 10, mp: 22, cd: 3.9, kind: 'rain', r: 3.1, range: 9, ticks: 5, gap: 0.18, mult: 1.46, per: 0.15, col: '#9fe8ff', fall: 'ice', icon: '🧊', desc: '커서 위치에 얼음창 5개를 내리꽂는다.' },
  el_bolt:    { name: '뇌격', cls: 'elemental', max: 10, mp: 18, cd: 2.2, kind: 'line', len: 12, w: 1.8, mult: 7.04, per: 0.71, col: '#ffe066', bolt: true, icon: '⚡', desc: '커서 방향 일직선으로 낙뢰를 떨어뜨린다.' },
  el_storm:   { name: '썬더 스톰', cls: 'elemental', max: 10, mp: 20, cd: 2.4, kind: 'chain', r: 9.6, mult: 5.38, per: 0.56, jumps: 6, icon: '🌩️', desc: '번개가 적 6마리 사이를 튕겨 다닌다.' },
  su_wolf:    { name: '정령 늑대', cls: 'summoner', max: 10, mp: 20, cd: 3, kind: 'summon', ally: 'wolf', mult: 1.82, per: 0.18, icon: '🐺', desc: '빠른 정령 늑대를 불러 함께 싸운다. 다시 쓰면 체력을 채워 다시 부른다.' },
  su_golem:   { name: '대지 정령', cls: 'summoner', max: 10, mp: 26, cd: 3, kind: 'summon', ally: 'golem', mult: 2.38, per: 0.24, icon: '🗿', desc: '느리고 단단한 대지 정령을 부른다. 주변 적의 공격을 끌어당기고 땅을 내려쳐 기절시킨다.' },
  su_salamander: { name: '불꽃 정령 살라만더', cls: 'summoner', max: 10, mp: 24, cd: 3, kind: 'summon', ally: 'salamander', mult: 2.1, per: 0.21, icon: '🦎', desc: '멀리서 불덩이를 뱉는 살라만더를 부른다.' },
  su_wisp:    { name: '빛 정령의 가호', cls: 'summoner', max: 10, mp: 30, cd: 40, kind: 'buff', dur: 30, buff: { manaShield: 0.3, regen: 0.015, atkP: 0.1, atkPer: 0.02 }, icon: '🧚', desc: '30초간 빛 정령이 피해 30%를 MP로 막고 HP를 되살린다.' },
  su_pact:    { name: '계약 증폭', cls: 'summoner', max: 10, mp: 25, cd: 40, kind: 'buff', dur: 25, buff: { allyAtk: 0.3, allyAtkPer: 0.03, allyAspd: 0.3 }, icon: '⛓️', desc: '25초간 정령의 공격력 · 공격 속도가 크게 오른다.' },
  su_tele:    { name: '텔레포트', cls: 'summoner', max: 10, mp: 10, cd: 3, cdPer: -0.1, kind: 'blink', dist: 6, noHit: true, icon: '✨', desc: '커서 방향으로 순간이동한다. 레벨이 오를수록 재사용 대기 시간이 줄어든다.' },
  th_flurry:  { name: '단검 난무', cls: 'thief', max: 10, mp: 12, cd: 1.2, kind: 'around', r: 3, mult: 1.65, per: 0.16, hits: 4, icon: '🌪️', desc: '제자리에서 단검을 휘둘러 주변을 4번 벤다.' },
  th_smoke:   { name: '연막탄', cls: 'thief', max: 10, mp: 18, cd: 6.8, kind: 'around', r: 4, mult: 4.9, per: 0.49, slow: 4, stun: 0.6, icon: '💨', desc: '연막을 터뜨려 주변 적을 잠깐 기절시키고 느리게 만든다.' },
  th_luck:    { name: '도둑의 행운', cls: 'thief', max: 10, mp: 25, cd: 40, kind: 'buff', dur: 20, buff: { critAdd: 0.2, aspd: 0.15 }, icon: '🍀', desc: '20초간 치명타 확률 · 공격 속도 증가.' },
  as_mark:    { name: '죽음의 표식', cls: 'shade', max: 10, mp: 16, cd: 1.8, kind: 'proj', speed: 20, mult: 11.1, per: 1.11, pierce: 2, size: 0.3, color: '#c9a0ff', icon: '☠️', desc: '표식을 새긴 비수를 던져 적 3마리까지 꿰뚫는다.' },
  as_shadow:  { name: '그림자 분신 베기', cls: 'shade', max: 10, mp: 16, cd: 3.4, kind: 'blink', dist: 7, r: 2.6, mult: 10.5, per: 1.06, icon: '🌘', desc: '그림자로 스며들어 커서 위치를 벤다. 다음 공격 치명타.' },
  as_veil:    { name: '암영', cls: 'shade', max: 10, mp: 28, cd: 40, kind: 'buff', dur: 20, buff: { critAdd: 0.25, poison: 0.6 }, icon: '🕸️', desc: '20초간 치명타 확률 증가, 공격에 맹독.' },
  rg_volley:  { name: '일제 사격', cls: 'ranger', max: 10, mp: 16, cd: 1.5, kind: 'proj', speed: 15, mult: 1.96, per: 0.18, count: 9, spread: 103, color: '#c8f2a0', icon: '🏹', desc: '화살 9발을 넓은 부채꼴로 쏜다.' },
  rg_storm:   { name: '폭풍 화살비', cls: 'ranger', max: 10, mp: 26, cd: 5.1, kind: 'rain', r: 4.1, range: 10, ticks: 8, mult: 1.27, per: 0.12, icon: '⛈️', desc: '커서 위치에 화살비를 8번 쏟아낸다.' },
  rg_trap:    { name: '덩굴 덫', cls: 'ranger', max: 10, mp: 18, cd: 6.8, kind: 'around', r: 3.4, mult: 6.3, per: 0.63, slow: 5, stun: 1.0, icon: '🌿', desc: '발밑에서 덩굴을 터뜨려 주변 적을 묶는다.' },
  gn_snipe:   { name: '저격', cls: 'gunner', max: 10, mp: 18, cd: 1.8, kind: 'proj', speed: 26, mult: 6.79, per: 0.68, pierce: 99, size: 0.25, color: '#ffe08a', icon: '🎯', desc: '모든 적을 꿰뚫는 아주 빠르고 강한 한 발.' },
  gn_shotgun: { name: '산탄 사격', cls: 'gunner', max: 10, mp: 14, cd: 1.2, kind: 'cone', r: 3.6, arc: 86, mult: 4.53, per: 0.45, icon: '💥', desc: '가까운 앞쪽을 산탄으로 날려 버린다.' },
  gn_grenade: { name: '유탄 발사', cls: 'gunner', max: 10, mp: 20, cd: 3.4, kind: 'proj', speed: 10, mult: 9.9, per: 0.99, boom: 2.9, color: '#ff9a3c', icon: '🧨', desc: '맞으면 크게 터지는 유탄을 쏜다.' },
  br_rush:    { name: '어퍼컷 러시', cls: 'brawler', max: 10, mp: 16, cd: 4.3, kind: 'dash', dist: 4.5, mult: 8.6, per: 0.86, stun: 1.2, icon: '🥊', desc: '앞으로 파고들며 어퍼컷으로 쳐올려 기절시킨다.' },
  br_barrage: { name: '백열권', cls: 'brawler', max: 10, mp: 14, cd: 1.2, kind: 'cone', r: 2.4, arc: 103, mult: 1.1, per: 0.11, hits: 7, icon: '✊', desc: '앞을 7번 쉬지 않고 두들긴다.' },
  br_spirit:  { name: '투혼', cls: 'brawler', max: 10, mp: 25, cd: 40, kind: 'buff', dur: 20, buff: { atkP: 0.2, atkPer: 0.025, defP: 0.15 }, icon: '🔥', desc: '20초간 공격력 · 방어력 증가.' },
  mk_palm:    { name: '장풍', cls: 'monk', max: 10, mp: 14, cd: 1.4, kind: 'proj', speed: 9, mult: 8.1, per: 0.81, pierce: 99, size: 1.0, color: '#ffe9a8', icon: '🖐️', desc: '거대한 손바닥 기운을 밀어내 일직선의 적을 꿰뚫는다.' },
  mk_bell:    { name: '금강 종', cls: 'monk', max: 10, mp: 22, cd: 6, kind: 'around', r: 4.2, mult: 9, per: 0.9, stun: 1.0, icon: '🔔', desc: '몸 둘레에 금빛 종을 울려 주변을 밀쳐내고 기절시킨다.' },
  // v0.38 새 2차 직업
  sb_thrust:  { name: '마검 일섬', cls: 'spellblade', max: 10, mp: 16, cd: 1.8, kind: 'line', len: 7.8, w: 1.6, lunge: 1.8, mult: 6.76, per: 0.68, col: '#b36bff', icon: '🗡️', desc: '앞으로 짧게 파고들며 길게 찔러 일직선의 적을 모두 꿰뚫는다.' },
  sb_wave:    { name: '흑염 검기', cls: 'spellblade', max: 10, mp: 14, cd: 1.4, kind: 'proj', speed: 13, mult: 2.34, per: 0.23, count: 3, spread: 35, pierce: 99, size: 0.5, color: '#b36bff', crescent: true, icon: '🌙', desc: '마력을 실은 검기 세 갈래를 날려 적을 꿰뚫는다.' },
  sb_awaken:  { name: '마검 해방', cls: 'spellblade', max: 10, mp: 25, cd: 40, kind: 'buff', dur: 20, buff: { atkP: 0.15, atkPer: 0.015, aspd: 0.2, magAdd: 0.3, hpDrain: 0.01 }, icon: '🩸', desc: '20초간 공격에 마법 피해 30% 추가 · 공격 속도 증가. 대신 초당 최대 HP 1%를 잃는다.' },
  kn_guard:   { name: '방패 막기', cls: 'knight', max: 10, mp: 8, cd: 0, kind: 'guard', guard: 0.6, guardPer: 0.03, icon: '🛡️', desc: '키를 누르고 있는 동안 방패를 들어 공격 · 장판 피해를 막는다. 처음엔 100% 막지만 오래 들수록 · 많이 막을수록 약해져 최저 30%까지 줄어든다(스킬 레벨이 높을수록 천천히 약해짐). 막으면 3초 동안 반격이 열린다. 재사용 대기 없음(떼었다 다시 들어도 약해진 정도는 조금씩만 회복).' },
  kn_counter: { name: '반격', cls: 'knight', max: 10, mp: 10, cd: 0, kind: 'counter', r: 3.5, arc: 95, mult: 7.0, per: 0.6, stun: 2, icon: '⚔️', desc: '방패 막기에 성공한 뒤 3초 안에만 쓸 수 있는 강한 찌르기. 기절시키고, 보스에게는 피해가 50% 더 들어간다.' },
  kn_smite:   { name: '성광 참격', cls: 'knight', max: 10, mp: 12, cd: 1.1, kind: 'cone', r: 3.2, arc: 140, mult: 2, per: 0.2, hits: 2, icon: '✨', desc: '한손검에 빛을 실어 앞의 넓은 부채꼴을 두 번 벤다.' },
  kn_bash:    { name: '방패 돌격', cls: 'knight', max: 10, mp: 18, cd: 4.5, kind: 'dash', dist: 5, mult: 5.5, per: 0.55, stun: 1.5, openCounter: true, icon: '💥', desc: '방패를 앞세워 커서 방향으로 돌진해 부딪힌 적을 크게 치고 기절시킨다. 부딪히면 반격이 열린다.' },
  kn_aura_war:  { name: '전장의 오라', cls: 'knight', max: 10, mp: 10, cd: 1, kind: 'aura', buff: { atkP: 0.12, atkPer: 0.012, critAdd: 0.06 }, icon: '🔥', desc: '켜 두는 동안 공격력 · 치명타 확률 증가(오라는 하나만, 초당 MP 소모). 다시 쓰면 끔.' },
  kn_aura_iron: { name: '강철의 오라', cls: 'knight', max: 10, mp: 10, cd: 1, kind: 'aura', buff: { defP: 0.3, dmgCut: 0.08, dmgCutPer: 0.006 }, icon: '🔩', desc: '켜 두는 동안 방어력 증가 · 받는 피해 감소(오라는 하나만, 초당 MP 소모). 다시 쓰면 끔.' },
  kn_aura_life: { name: '생명의 오라', cls: 'knight', max: 10, mp: 10, cd: 1, kind: 'aura', buff: { regen: 0.008, regenPer: 0.0008, ccCut: 0.4 }, icon: '🌿', desc: '켜 두는 동안 초당 HP 회복 · 상태 이상 시간 40% 감소(오라는 하나만, 초당 MP 소모). 다시 쓰면 끔.' },
  hg_gatling: { name: '개틀링 난사', cls: 'heavygunner', max: 10, mp: 18, cd: 1.9, kind: 'burst', shots: 14, gap: 0.07, spread: 18, speed: 18, mult: 0.65, per: 0.07, size: 0.18, color: '#ffd27a', icon: '🔫', desc: '1초 동안 앞으로 총알 14발을 쏟아붓는다.' },
  hg_rocket:  { name: '로켓 포', cls: 'heavygunner', max: 10, mp: 26, cd: 4.3, kind: 'proj', speed: 11, mult: 9.9, per: 0.99, boom: 3.8, size: 0.35, color: '#ff7a2e', rocket: true, icon: '🚀', desc: '맞으면 크게 터지는 로켓을 쏜다.' },
  hg_flame:   { name: '화염 방사기', cls: 'heavygunner', max: 10, mp: 20, cd: 2.6, kind: 'cone', r: 4.3, arc: 81, mult: 1.35, per: 0.135, hits: 6, gap: 0.17, burn: true, icon: '🔥', desc: '가까운 부채꼴에 불길을 6번 뿜고 화상을 입힌다.' },
  nj_shuriken:{ name: '풍마 수리검', cls: 'ninja', max: 10, mp: 14, cd: 1.5, kind: 'proj', speed: 12, mult: 5.63, per: 0.56, pierce: 99, size: 0.6, color: '#bfe6ff', star: true, boomerang: true, icon: '✴️', desc: '커다란 수리검이 일직선으로 날아갔다가 돌아오며 두 번 벤다.' },
  nj_clone:   { name: '그림자 분신술', cls: 'ninja', max: 10, mp: 28, cd: 40, kind: 'buff', dur: 20, buff: { clone: 0.2, clonePer: 0.01 }, icon: '👥', desc: '20초간 분신 2체가 함께 공격한다(공격할 때마다 분신이 따라 벰).' },
  nj_fire:    { name: '업화 낙하', cls: 'ninja', max: 10, mp: 24, cd: 4.3, kind: 'rain', r: 3.6, range: 8, ticks: 1, mult: 7.46, per: 0.75, col: '#ff7a2e', fall: 'fire', icon: '☄️', desc: '커서 위치에 거대한 불덩이를 터뜨린다.' },
  mk_zen:     { name: '선정', cls: 'monk', max: 10, mp: 30, cd: 40, kind: 'buff', dur: 20, buff: { regen: 0.03, defP: 0.4 }, icon: '🪷', desc: '20초간 초당 HP 3% 재생, 방어력 40% 증가.' },
  // ---------- v0.77 3차 직업 전사 계열 (job3.js). mult 는 Lv 1 한 타 배율, Lv 30 에서 1.9배 ----------
  bz_flurry: { name: '피의 난도질', cls: 'berserk', j3: true, max: 30, lv3: 100, mp: 16, cd: 1.4, kind: 'cone', r: 2.6, arc: 120, hits: 5, gap: 0.09, mult: 2.22, per: 0.069, icon: '🩸', desc: '앞을 다섯 번 마구 베어 가른다.' },
  bz_leap: { name: '도약 강타', cls: 'berserk', j3: true, max: 30, lv3: 100, mp: 24, cd: 6, kind: 'blink', dist: 6.5, r: 2.8, heavy: true, armor: 0.5, mult: 16.1, per: 0.5, icon: '🦘', desc: '커서 자리로 뛰어올라 내리찍는다. 다음 공격은 치명타.' },
  bz_rage: { name: '광폭화', cls: 'berserk', j3: true, max: 30, lv3: 115, mp: 30, cd: 40, kind: 'buff', dur: 15, buff: { atkP: 0.2, atkPer: 0.005, aspd: 0.15, aspdPer: 0 }, mult: 0, per: 0, icon: '😤', desc: '15초 동안 공격력 +20%(레벨마다 +0.5%) · 공격 속도 +15%. 켜는 순간 분노 +30.' },
  bz_price: { name: '피의 대가', cls: 'berserk', j3: true, max: 30, lv3: 130, mp: 20, cd: 10, kind: 'cone', r: 3.2, arc: 90, heavy: true, mult: 8.4, per: 0.26, icon: '🗡️', desc: '최대 HP의 8%를 바쳐 크게 벤다. 잃은 HP가 많을수록 피해가 커져 최대 2배. HP 10% 아래로는 깎이지 않는다.' },
  bz_massacre: { name: '끝없는 학살', cls: 'berserk', j3: true, max: 30, lv3: 150, mp: 60, cd: 60, kind: 'cone', r: 3, arc: 150, hits: 12, gap: 0.33, armor: 4.2, ult: true, mult: 8.1, per: 0.251, icon: '💢', desc: '4초 동안 커서 쪽을 따라가며 열두 번 벤다. 쓰는 동안 경직에 걸리지 않고 분노가 줄지 않는다.' },
  ds_hammer: { name: '거인의 망치질', cls: 'destroyer', j3: true, max: 30, lv3: 100, mp: 18, cd: 1.8, kind: 'rain', range: 2.6, r: 2.8, ticks: 1, armor: 0.7, hammer: true, mult: 14.4, per: 0.447, icon: '🔨', desc: '망치를 머리 위로 들어 커서 쪽 땅을 내리친다. 휘두르기 시작하면 경직에 걸리지 않는다.' },
  ds_fissure: { name: '대지 파쇄', cls: 'destroyer', j3: true, max: 30, lv3: 100, mp: 24, cd: 8, kind: 'line', len: 8, w: 2, hits: 4, gap: 0.16, hammer: true, mult: 5.8, per: 0.18, icon: '🌋', desc: '땅이 앞으로 갈라지며 네 번 터진다.' },
  ds_whirl: { name: '분쇄 회전', cls: 'destroyer', j3: true, max: 30, lv3: 115, mp: 24, cd: 10, kind: 'around', r: 3.2, hits: 5, gap: 0.4, armor: 2, hammer: true, mult: 1.72, per: 0.054, icon: '🌪️', desc: '2초 동안 망치를 돌리며 천천히 움직인다. 일반 몬스터를 가운데로 끌어모은다.' },
  ds_weight: { name: '산의 무게', cls: 'destroyer', j3: true, max: 30, lv3: 130, mp: 30, cd: 40, cdPer: -0.012, kind: 'buff', dur: 15, buff: { defP: 0.4 }, mult: 0, per: 0, icon: '⛰️', desc: '15초 동안 방어력 +40% · 경직 · 에어본 면역 · 망치 스킬 범위 +20%. 스킬 레벨마다 재사용이 짧아진다.' },
  ds_mjolnir: { name: '묠니르의 메아리', cls: 'destroyer', j3: true, max: 30, lv3: 150, mp: 60, cd: 60, kind: 'rain', range: 7, r: 5, ticks: 3, gap: 0.75, hammer: true, ult: true, mult: 35.5, per: 1.102, icon: '⚡', desc: '거대한 망치의 벼락이 커서 자리에 세 번 떨어진다. 마지막 한 방이 가장 넓다.' },
  dk_wave: { name: '갈망의 검기', cls: 'demonkn', j3: true, max: 30, lv3: 100, mp: 0, cd: 1.5, kind: 'proj', speed: 13, count: 3, spread: 26, pierce: 99, size: 0.5, color: '#ff3d7a', crescent: true, hpc: 0.02, mult: 3.5, per: 0.109, icon: '🌙', desc: '검은 검기 세 갈래. 가까울수록 한 적에게 많이 맞는다.' },
  dk_heart: { name: '심장 꿰기', cls: 'demonkn', j3: true, max: 30, lv3: 100, mp: 0, cd: 7, kind: 'line', len: 7, w: 1.8, lunge: 2, hpc: 0.03, mult: 17.7, per: 0.55, icon: '💘', desc: '마검으로 꿰뚫고 상처에서 HP를 되찾는다(최대 HP 6%).' },
  dk_pact: { name: '피의 계약서', cls: 'demonkn', j3: true, max: 30, lv3: 115, mp: 0, cd: 40, kind: 'buff', dur: 20, buff: { atkP: 0.25, atkPer: 0.005 }, mult: 0, per: 0, icon: '📜', desc: '현재 HP의 20%를 바쳐 20초 동안 공격력 +25%(레벨마다 +0.5%).' },
  dk_burst: { name: '잠식 폭발', cls: 'demonkn', j3: true, max: 30, lv3: 130, mp: 0, cd: 12, kind: 'around', r: 3.6, hpc: 0.04, mult: 12.9, per: 0.401, icon: '💥', desc: '쌓인 침식을 반만 써서 터뜨린다. 침식이 높을수록 최대 1.5배.' },
  dk_shadow: { name: '마왕의 그림자', cls: 'demonkn', j3: true, max: 30, lv3: 150, mp: 0, cd: 60, kind: 'cone', r: 6, arc: 160, hits: 6, gap: 0.3, hpc: 0.04, armor: 1.8, ult: true, mult: 14.4, per: 0.447, icon: '👿', desc: '등 뒤에 거대한 마검의 그림자가 일어나 여섯 번 휘두른다.' },
  vg_combo: { name: '마창 연격', cls: 'vanguard', j3: true, max: 30, lv3: 100, mp: 16, cd: 1.4, kind: 'line', len: 5, w: 1.3, hits: 3, gap: 0.12, tip: 0.3, mult: 4.8, per: 0.149, icon: '🔱', desc: '긴 창으로 세 번 찌른다. 창끝(사거리 끝 1칸)에 맞으면 피해 +30%.' },
  vg_charge: { name: '꿰뚫는 돌격', cls: 'vanguard', j3: true, max: 30, lv3: 100, mp: 24, cd: 6, kind: 'dash', dist: 7, armor: 0.6, mult: 16, per: 0.497, icon: '🏇', desc: '창을 앞세워 달려 지나간 적을 모두 꿰뚫는다.' },
  vg_throw: { name: '마창 투척', cls: 'vanguard', j3: true, max: 30, lv3: 115, mp: 20, cd: 9, kind: 'proj', speed: 13, pierce: 99, size: 0.5, boomerang: true, color: '#a98bff', mult: 7, per: 0.217, icon: '🎯', desc: '창을 던졌다가 손으로 불러들인다. 갈 때와 올 때 모두 맞는다.' },
  vg_one: { name: '하나 된 마음', cls: 'vanguard', j3: true, max: 30, lv3: 130, mp: 30, cd: 40, cdPer: -0.012, kind: 'buff', dur: 20, buff: { atkP: 0.15, aspd: 0.2, aspdPer: 0, magAdd: 0.3 }, mult: 0, per: 0, icon: '🤝', desc: '20초 동안 공격력 +15% · 공격 속도 +20% · 공격에 마법 피해 30% 추가 · 창 길이 +25%. HP를 잃지 않는 「마검 해방」(함께 켤 수 없음). 스킬 레벨마다 재사용이 짧아진다.' },
  vg_rain: { name: '천 갈래 창', cls: 'vanguard', j3: true, max: 30, lv3: 150, mp: 60, cd: 60, kind: 'rain', range: 7.5, r: 4.5, ticks: 12, gap: 0.18, ult: true, mult: 8, per: 0.248, icon: '🌠', desc: '하늘에서 마창 열두 자루가 떨어져 꽂힌다.' },
  lc_master: { name: '랜스 마스터리', cls: 'lancer', j3: true, max: 30, lv3: 100, mp: 0, cd: 0, kind: 'always', basic: true, r: 3, arc: 130, mult: 6.4, per: 0.198, icon: '🔰', desc: '랜스의 기본 공격을 강화한다. 방패 막기를 든 채로도 쓸 수 있다. 공격 범위가 넓어지고(1.7 → 3칸), 매 3번째 기본 공격은 반드시 치명타.' },
  lc_riposte: { name: '응수', cls: 'lancer', j3: true, max: 30, lv3: 100, mp: 12, cd: 4, kind: 'counter', r: 7, w: 1.8, mult: 16.7, per: 0.518, icon: '⚔️', desc: '방패 막기에 성공한 뒤 3초 안에만 쓰는 반격 창(길이 7). 이어서 「반격」도 쓸 수 있다.' },
  lc_charge: { name: '차징 랜스', cls: 'lancer', j3: true, max: 30, lv3: 115, mp: 20, cd: 3, kind: 'line', len: 8, w: 2.8, mult: 18, per: 0.558, icon: '🔱', desc: '방패 막기 성공 · 기본 공격 · 응수 · 방패 밀치기가 맞을 때마다 기운을 모아, 앞쪽 직사각형(길이 8)을 강하게 찌른다. 10회 1단계: 방어력 20% 무시 / 20회 2단계: 피해 2배 · 방어력 40% 무시 / 25회 3단계: 피해 2.5배 · 방어력 55% 무시 · 반드시 치명타. 방어력 무시는 원래 있던 방어 무시와 곱으로 계산.' },
  lc_push: { name: '방패 밀치기', cls: 'lancer', j3: true, max: 30, lv3: 130, mp: 20, cd: 9, kind: 'cone', r: 3, arc: 100, mult: 31, per: 0.961, icon: '🚧', desc: '방패로 밀어낸다. 보스에게는 3초 동안 받는 피해 +8%.' },
  lc_aegis: { name: '아이기스의 창', cls: 'lancer', j3: true, max: 30, lv3: 150, mp: 60, cd: 60, kind: 'dash', dist: 10, blast: 4, armor: 0.9, ult: true, mult: 103.5, per: 3.211, icon: '☄️', desc: '커서 자리까지(최대 10칸) 무엇에도 막히지 않고 달려가 터진다. 끝난 뒤 5초 동안 막기가 약해지지 않는다.' },
  pl_strike: { name: '신성한 일격', cls: 'paladin', j3: true, max: 30, lv3: 100, mp: 14, cd: 1.2, kind: 'cone', r: 2.9, arc: 110, hits: 6, gap: 0.08, mult: 3.4, per: 0.105, icon: '✨', desc: '빛을 두른 검으로 여섯 번 벤다. 치명타가 난 타수마다 이 스킬의 재사용 시간이 8% 줄어든다.' },
  pl_judge: { name: '심판의 오라', cls: 'paladin', j3: true, max: 30, lv3: 100, mp: 10, cd: 1, kind: 'aura', buff: { reflect: 2, reflectPer: 0.1 }, mult: 0, per: 0, icon: '⚖️', desc: '켜 두는 동안 나를 때린 적에게 피해를 돌려준다(0.5초에 한 번 · 오라는 하나만, 초당 MP 소모). 다시 쓰면 끔.' },
  pl_immortal: { name: '불멸의 오라', cls: 'paladin', j3: true, max: 30, lv3: 115, mp: 10, cd: 1, kind: 'aura', mpx: 2, mult: 0, per: 0, icon: '♾️', desc: '켜 두는 동안 피격 이상(경직 · 에어본) 면역 · 최대 HP 50%(레벨마다 +2%)의 실드. 실드는 초당 최대 HP 2.5%씩 회복. 실드가 다 깨지면 오라가 꺼지고 재사용 시간이 5배. 깨지기 전에 껐다가 다시 켜면 실드 25%(레벨마다 +2%)가 채워진다(5초에 한 번). MP를 다른 오라의 2배로 쓴다.' },
  pl_conse: { name: '축성', cls: 'paladin', j3: true, max: 30, lv3: 130, mp: 24, cd: 10, kind: 'rain', range: 6, r: 3, ticks: 12, gap: 0.5, mult: 6.6, per: 0.205, icon: '🌟', desc: '커서 자리에 6초 동안 빛의 땅을 깐다. 적은 타고, 나는 초당 최대 HP 1%를 회복한다.' },
  pl_miracle: { name: '기적', cls: 'paladin', j3: true, max: 30, lv3: 150, mp: 60, cd: 75, kind: 'around', r: 5, dur: 12, ult: true, mult: 169, per: 5.246, icon: '🕊️', desc: '주변에 빛이 터진다. 12초 안에 쓰러질 피해를 받으면 한 번 HP 30%로 버티고 2초 동안 무적.' },
  // 고유 장치(V)로 켜지는 상태 — 스킬창에는 나오지 않고 버프 줄에만 보임
  // ---------- v0.78 3차 직업 마법사 계열 ----------
  sc_rain: { name: '원소 폭우', cls: 'sorceress', j3: true, max: 30, lv3: 100, mp: 30, cd: 1.8, kind: 'rain', range: 9, r: 3.8, ticks: 6, gap: 0.2, col: '#c9a0ff', mult: 1.71, per: 0.053, icon: '🌈', desc: '불 · 얼음 · 번개가 커서 자리에 번갈아 여섯 번 떨어진다. 꺼진 구슬의 원소가 먼저 나와 그 구슬을 켠다.' },
  sc_army: { name: '운석 군단', cls: 'sorceress', j3: true, max: 30, lv3: 100, mp: 46, cd: 9, kind: 'rain', range: 9, r: 5, ticks: 5, gap: 0.28, fire: true, col: '#ff8a3c', mult: 3.5, per: 0.109, icon: '☄️', desc: '작은 운석 다섯이 넓게 떨어진다. (불)' },
  sc_iceage: { name: '빙하기', cls: 'sorceress', j3: true, max: 30, lv3: 115, mp: 46, cd: 11, kind: 'around', r: 6, hits: 3, gap: 0.45, ice: true, mult: 2.66, per: 0.083, icon: '🧊', desc: '내 주변 땅이 얼어붙으며 세 번 깨진다. (얼음)' },
  sc_net: { name: '천둥 그물', cls: 'sorceress', j3: true, max: 30, lv3: 130, mp: 38, cd: 6, kind: 'chain', r: 9.6, jumps: 11, mult: 5.7, per: 0.177, icon: '🕸️', desc: '번개가 적 사이를 열두 번 뛴다. (번개)' },
  sc_end: { name: '세계의 마지막 날씨', cls: 'sorceress', j3: true, max: 30, lv3: 150, mp: 95, cd: 60, kind: 'around', r: 9, hits: 12, gap: 0.5, ult: true, mult: 6.1, per: 0.189, icon: '🌌', desc: '6초 동안 하늘이 무너지듯 세 원소가 함께 쏟아진다. 쓰는 동안 움직일 수 있다. 구슬 셋이 모두 켜진다.' },
  bm_flurry: { name: '마력 난타', cls: 'battlemage', j3: true, max: 30, lv3: 100, mp: 24, cd: 1.3, kind: 'cone', r: 2.4, arc: 90, hits: 8, gap: 0.08, mult: 1.27, per: 0.039, icon: '👊', desc: '손에 두른 마력으로 앞을 여덟 번 때린다.' },
  bm_flash: { name: '섬광 접근', cls: 'battlemage', j3: true, max: 30, lv3: 100, mp: 28, cd: 5, kind: 'blink', dist: 6, r: 2.2, hits: 3, gap: 0.12, mult: 1.44, per: 0.045, icon: '💫', back: 2, desc: '커서 쪽 적 바로 앞으로 순간 이동해 세 번 터뜨린다. 2초 안에 다시 쓰면 원래 있던 자리로 돌아가고, 재사용 시간이 50% 늘어난다.' },
  bm_saw: { name: '원소 톱니', cls: 'battlemage', j3: true, max: 30, lv3: 115, mp: 40, cd: 12, kind: 'around', r: 2.2, hits: 18, gap: 0.333, mult: 1.1, per: 0.034, icon: '⚙️', desc: '불 · 얼음 · 번개 칼날이 6초 동안 내 주위를 돌며 계속 벤다.' },
  bm_armor: { name: '마력 갑옷', cls: 'battlemage', j3: true, max: 30, lv3: 130, mp: 40, cd: 35, cdPer: -0.012, kind: 'buff', dur: 15, buff: {}, mult: 0, per: 0, icon: '🦾', desc: '15초 동안 받는 피해 −20% (줄인 만큼 MP를 씀) · 과부하가 줄지 않음. 스킬 레벨마다 재사용이 짧아진다.' },
  bm_sing: { name: '특이점', cls: 'battlemage', j3: true, max: 30, lv3: 150, mp: 95, cd: 60, kind: 'rain', range: 6, r: 2.5, ticks: 24, gap: 0.165, ult: true, col: '#5cb8ff', mult: 3.3, per: 0.103, icon: '🕳️', desc: '한 점에 마력을 몰아 4초 동안 스물네 번 터뜨린다. 좁은 대신 한 적에게 모두 맞는다.' },
  nc_arrow: { name: '영혼 화살', cls: 'necromancer', j3: true, max: 30, lv3: 100, mp: 24, cd: 1.4, kind: 'proj', speed: 13, count: 2, spread: 5, pierce: 99, size: 0.45, color: '#46bd98', mult: 12.3, per: 0.382, icon: '👻', desc: '적을 꿰뚫는 영혼 둘을 쏜다. 되살린 동료는 이 화살에 맞은 적을 먼저 노린다.' },
  nc_raise: { name: '되살리기', cls: 'necromancer', j3: true, max: 30, lv3: 100, mp: 30, cd: 3, kind: 'summon', ally: 'undead', mult: 2.6, per: 0.081, icon: '🧟', desc: '영혼 2마다 가까운 시체 하나를 40초 동안 동료로 일으킨다(최대 5마리). 시체가 없으면 해골 병사가 나온다. 배율은 다섯 마리가 1초에 주는 피해의 합.' },
  nc_corpse: { name: '시체 폭발', cls: 'necromancer', j3: true, max: 30, lv3: 115, mp: 36, cd: 6, kind: 'rain', range: 8, r: 3, ticks: 1, mult: 38, per: 1.178, icon: '💥', desc: '커서에 가까운 시체를 터뜨린다. 시체가 없으면 되살린 동료 하나를 터뜨린다.' },
  nc_wall: { name: '뼈의 벽', cls: 'necromancer', j3: true, max: 30, lv3: 130, mp: 36, cd: 14, cdPer: -0.012, kind: 'rain', range: 6, r: 2.5, ticks: 1, dur: 5, mult: 0, per: 0, icon: '🦴', desc: '커서 자리에 5초 동안 뼈의 벽을 세운다. 투사체와 일반 몬스터를 막고, 벽 뒤에 있으면 받는 피해 −15%. 스킬 레벨마다 재사용이 짧아진다.' },
  nc_gate: { name: '헬헤임의 문', cls: 'necromancer', j3: true, max: 30, lv3: 150, mp: 95, cd: 50, kind: 'rain', range: 6, r: 5, ticks: 12, gap: 1, ult: true, mult: 21, per: 0.651, icon: '🚪', desc: '커서 자리에 12초 동안 문이 열려 망자의 손이 1초마다 주변을 할퀸다. 열려 있는 동안 동료의 공격 속도 +30% · 치명타 확률 +10% · 치명타 피해 +10%.' },
  cv_fist: { name: '정령권', cls: 'converge', j3: true, max: 30, lv3: 100, mp: 24, cd: 1.4, kind: 'proj', speed: 13, r: 2.9, hits: 3, gap: 0.12, mult: 7.9, per: 0.246, icon: '🐾', desc: '융합한 정령에 따라 달라진다. 융합 전: 정령탄 세 발 / 늑대: 앞을 할퀴기 / 대지: 주변 내려찍기 / 살라만더: 멀리 터지는 화염탄.' },
  cv_rush: { name: '공명 돌진', cls: 'converge', j3: true, max: 30, lv3: 100, mp: 34, cd: 7, kind: 'dash', dist: 6, blast: 2.8, armor: 0.4, mult: 33, per: 1.025, icon: '🌀', desc: '정령의 모습으로 커서 자리까지 달려들어 터진다.' },
  cv_heart: { name: '나눠 가진 심장', cls: 'converge', j3: true, max: 30, lv3: 115, mp: 40, cd: 40, kind: 'buff', dur: 12, buff: {}, mult: 0, per: 0, icon: '💞', desc: '정령들의 남은 HP 절반을 가져와 12초 동안 내 보호막으로 바꾼다(스킬 레벨마다 보호막 +2%).' },
  cv_trio: { name: '삼중창', cls: 'converge', j3: true, max: 30, lv3: 130, mp: 40, cd: 10, kind: 'rain', range: 8, r: 2.4, ticks: 4, gap: 0.18, mult: 8.4, per: 0.261, icon: '🎶', desc: '융합하지 않은 정령들이 커서 자리로 달려들어 네 번 함께 공격한다.' },
  cv_one: { name: '완전한 하나', cls: 'converge', j3: true, max: 30, lv3: 150, mp: 95, cd: 70, kind: 'around', r: 3.6, hits: 10, gap: 1, dur: 10, ult: true, mult: 18.1, per: 0.562, icon: '☯️', desc: '10초 동안 세 정령과 모두 합친다. 세 효과를 함께 얻고 1초마다 주변에 폭발이 인다. 융합 게이지가 줄지 않는다.' },
  cv_f_wolf: { name: '융합 — 늑대', cls: 'converge', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 33, buff: {}, mult: 0, per: 0, icon: '🐺', desc: '이동 · 공격 속도 +25% · 「정령권」 재사용 −20%' },
  cv_f_golem: { name: '융합 — 대지', cls: 'converge', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 33, buff: {}, mult: 0, per: 0, icon: '🗿', desc: '받는 피해 −25%' },
  cv_f_salamander: { name: '융합 — 살라만더', cls: 'converge', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 33, buff: {}, mult: 0, per: 0, icon: '🦎', desc: '주는 피해 +20%' },
  // ---------- v0.79 J-3 3차 궁수 계열 ----------
  se_wind: { name: '바람 화살', cls: 'sharpeye', j3: true, max: 30, lv3: 100, mp: 24, cd: 1.3, kind: 'proj', speed: 17, count: 3, gap: 0.09, pierce: 99, size: 0.3, color: '#ccf58a', mult: 9.5, per: 0.296, wide: 0.6, shard: 0.3, icon: '🍃', desc: '달리면서 쏠 수 있다. 적을 꿰뚫는 화살 셋이 한 줄로 이어 나간다. 바람을 둘러 스치는 적도 맞고, 처음 맞은 적 둘레에는 바람 칼날이 30% 피해를 준다.' },
  se_gale: { name: '질풍 사격', cls: 'sharpeye', j3: true, max: 30, lv3: 100, mp: 34, cd: 7, kind: 'burst', shots: 12, gap: 0.165, speed: 18, size: 0.26, pierce: 99, color: '#ccf58a', mult: 3.5, per: 0.109, wide: 0.6, shard: 0.3, icon: '🌪️', desc: '2초 동안 달리며 적을 꿰뚫는 화살 열두 발. 가장 가까운 적을 저절로 노린다. 바람을 둘러 스치는 적도 맞고, 처음 맞은 적 둘레에는 바람 칼날이 30% 피해를 준다.' },
  se_path: { name: '화살 길', cls: 'sharpeye', j3: true, max: 30, lv3: 115, mp: 30, cd: 14, cdPer: -0.012, kind: 'rain', range: 5, r: 3, ticks: 1, dur: 8, mult: 0, per: 0, icon: '🛤️', desc: '커서 쪽으로 8초 동안 바람길을 낸다(길이 6). 길 위에서 내 이동 속도 +25%, 길을 지나간 화살은 피해 +15%. 스킬 레벨마다 재사용이 짧아진다.' },
  se_hawk: { name: '매 부르기', cls: 'sharpeye', j3: true, max: 30, lv3: 130, mp: 36, cd: 15, kind: 'summon', ally: 'hawk', hits: 10, dur: 10, mult: 3.2, per: 0.099, icon: '🦅', desc: '10초 동안 매가 1초마다 적과 그 둘레를 할퀸다. 매가 노리는 적은 내 치명타 확률 +10%.' },
  se_far: { name: '천 리 화살', cls: 'sharpeye', j3: true, max: 30, lv3: 150, mp: 95, cd: 60, kind: 'rain', range: 9, r: 5, ticks: 20, gap: 0.25, ult: true, col: '#ccf58a', mult: 13.3, per: 0.413, icon: '🌠', desc: '5초 동안 하늘을 덮는 화살비. 쏟아지는 동안 마음껏 움직인다.' },
  de_rapid: { name: '속사', cls: 'deadeye', j3: true, max: 30, lv3: 100, mp: 24, cd: 1.1, kind: 'proj', speed: 22, count: 4, gap: 0.07, size: 0.26, color: '#ff9aa0', mult: 4.1, per: 0.128, shard: 0.25, icon: '🏹', desc: '한 적에게 화살 네 발을 빠르게 꽂는다. 맞은 적 둘레의 적은 화살 파편에 25% 피해.' },
  de_vital: { name: '급소 화살', cls: 'deadeye', j3: true, max: 30, lv3: 100, mp: 34, cd: 7, kind: 'proj', speed: 24, size: 0.32, color: '#ff9aa0', mult: 33.5, per: 1.04, shard: 0.25, icon: '💘', desc: '급소를 노린 무거운 한 발. 맞은 적 둘레의 적은 화살 파편에 25% 피해. 약점이 5칸이면 재사용이 절반. 치명타가 나면 재사용 시간이 30%(레벨마다 +2%) 바로 줄어든다.', critCd: 0.3, critCdPer: 0.02 },
  de_back: { name: '뒤로 뛰며 한 발', cls: 'deadeye', j3: true, max: 30, lv3: 115, mp: 28, cd: 6, kind: 'proj', speed: 22, back: 4, size: 0.3, color: '#ff9aa0', mult: 9.5, per: 0.295, shard: 0.25, icon: '↩️', desc: '커서 반대쪽으로 4칸 물러나며 쏜다. 맞은 적 둘레의 적은 화살 파편에 25% 피해. 뛰는 동안 0.3초 무적. 치명타가 나면 재사용 시간이 30%(레벨마다 +2%) 바로 줄어든다.', critCd: 0.3, critCdPer: 0.02 },
  de_breath: { name: '숨 멈추기', cls: 'deadeye', j3: true, max: 30, lv3: 130, mp: 40, cd: 30, cdPer: -0.012, kind: 'buff', dur: 6, buff: {}, mult: 0, per: 0, icon: '🤫', desc: '6초 동안 화살 속도 · 피해 +20%. 움직이면 풀린다. 스킬 레벨마다 재사용이 짧아진다.' },
  de_last: { name: '마지막 한 발', cls: 'deadeye', j3: true, max: 30, lv3: 150, mp: 95, cd: 60, kind: 'proj', speed: 36, aim: 1.5, size: 0.5, ult: true, color: '#ffffff', mult: 169.5, per: 5.26, shard: 0.25, icon: '☠️', desc: '1.5초 동안 숨을 고르고 단 한 발. 맞은 적 둘레의 적은 화살 파편에 25% 피해. 약점 칸마다 피해 +4%.' },
  wm_rifle: { name: '저격소총 숙련', cls: 'weaponmaster', j3: true, max: 30, lv3: 100, mp: 0, cd: 5, kind: 'always', line3: true, mult: 4.6, per: 0.143, icon: '🔭', desc: '「무기 기술」 칸에서 쓰는 철갑탄(방어 무시) · 관통 저격(일직선 끝까지) · 엎드려쏴(2초 조준, 큰 한 발).' },
  wm_pistol: { name: '권총 숙련', cls: 'weaponmaster', j3: true, max: 30, lv3: 100, mp: 0, cd: 4, kind: 'always', line3: true, mult: 1.1, per: 0.034, icon: '🔫', desc: '「무기 기술」 칸에서 쓰는 쌍권총 난사(8발) · 구르며 쏘기(0.3초 무적, 3발) · 도탄(적 사이로 튐).' },
  wm_shotgun: { name: '산탄총 숙련', cls: 'weaponmaster', j3: true, max: 30, lv3: 115, mp: 0, cd: 5, kind: 'always', line3: true, mult: 4.6, per: 0.143, icon: '💥', desc: '「무기 기술」 칸에서 쓰는 근거리 산탄(가까울수록 강함) · 밀쳐내기 · 용의 숨결탄(화상).' },
  wm_melee: { name: '근접 숙련', cls: 'weaponmaster', j3: true, max: 30, lv3: 130, mp: 0, cd: 5, kind: 'always', line3: true, mult: 4.1, per: 0.127, icon: '🔪', desc: '「무기 기술」 칸에서 쓰는 총검 찌르기(돌진) · 개머리판(기절) · 단검 던지기.' },
  wm_open: { name: '무기고 개방', cls: 'weaponmaster', j3: true, max: 30, lv3: 150, mp: 95, cd: 60, kind: 'around', r: 6, hits: 4, gap: 1.2, ult: true, mult: 21, per: 0.652, icon: '🧰', desc: '5초 동안 네 무기를 차례로 꺼내 쏟아붓는다. 끝나면 모든 무기 기술의 재사용이 초기화된다.' },
  sf_shot: { name: '마탄 사격', cls: 'spitfire', j3: true, max: 30, lv3: 100, mp: 24, cd: 1.5, kind: 'proj', speed: 20, pierce: 99, size: 0.32, color: '#f8a4f0', mult: 10.6, per: 0.329, icon: '🔮', desc: '고른 속성의 마탄 한 발. 적을 모두 꿰뚫는다.' },
  sf_twin: { name: '쌍발 마탄', cls: 'spitfire', j3: true, max: 30, lv3: 100, mp: 34, cd: 7, kind: 'proj', speed: 20, count: 2, pierce: 99, size: 0.32, color: '#f8a4f0', mult: 11, per: 0.341, icon: '♊', desc: '고른 속성과 그다음 속성을 함께 쏜다. 반드시 속성 반응이 일어난다.' },
  sf_burst: { name: '탄피 폭발', cls: 'spitfire', j3: true, max: 30, lv3: 115, mp: 30, cd: 9, kind: 'around', r: 2.8, mult: 6.5, per: 0.202, icon: '💢', desc: '남은 탄을 한꺼번에 터뜨려 주변을 날리고 바로 장전한다.' },
  sf_scope: { name: '룬 조준경', cls: 'spitfire', j3: true, max: 30, lv3: 130, mp: 40, cd: 40, cdPer: -0.012, kind: 'buff', dur: 15, buff: {}, mult: 0, per: 0, icon: '🔍', desc: '15초 동안 사거리 +30% · 꿰뚫은 적마다 피해 +10%(최대 셋). 스킬 레벨마다 재사용이 짧아진다.' },
  sf_dragon: { name: '용 사냥꾼의 탄', cls: 'spitfire', j3: true, max: 30, lv3: 150, mp: 95, cd: 60, kind: 'line', len: 15, w: 2, hits: 4, gap: 0.22, ult: true, mult: 20.5, per: 0.636, icon: '🐉', desc: '네 속성을 한 발에 담아 화면 끝까지 꿰뚫는다. 네 번 이어서 터진다.' },
  mc_gat: { name: '개틀링 터렛', cls: 'mechanic', j3: true, max: 30, lv3: 100, mp: 24, cd: 4, kind: 'summon', ally: 'turret', cost: 2, dur: 25, mult: 13.2, per: 0.41, icon: '🗼', desc: '부품 2개로 25초 동안 개틀링 터렛을 커서 자리에 세운다. 총알은 스치기만 해도 맞고 적을 다섯까지 꿰뚫는다. 배율은 두 기를 세웠을 때 초당 값.' },
  mc_span: { name: '스패너 사격', cls: 'mechanic', j3: true, max: 30, lv3: 100, mp: 18, cd: 1.1, kind: 'proj', speed: 18, size: 0.26, color: '#f2cc70', mult: 15.9, per: 0.494, shard: 0.5, icon: '🔧', desc: '못총을 쏜다. 맞은 적 둘레의 적은 못 파편에 50% 피해. 터렛을 지나가면 그 터렛의 HP를 고친다.' },
  mc_rocket: { name: '로켓 터렛', cls: 'mechanic', j3: true, max: 30, lv3: 115, mp: 36, cd: 8, kind: 'summon', ally: 'turret', cost: 3, dur: 20, mult: 8.3, per: 0.256, icon: '🚀', desc: '부품 3개로 20초 동안 로켓 터렛을 세운다. 2초마다 크게 터지는 로켓을 쏜다. 배율은 초당 값.' },
  mc_wall: { name: '방벽 발생기', cls: 'mechanic', j3: true, max: 30, lv3: 130, mp: 36, cd: 25, cdPer: -0.012, kind: 'rain', range: 5, r: 2.5, ticks: 1, cost: 3, dur: 10, mult: 0, per: 0, icon: '🛡️', desc: '부품 3개로 10초 동안 방벽을 세운다. 안에 있으면 받는 피해 −25%, 들어온 투사체는 약해진다. 스킬 레벨마다 재사용이 짧아진다.' },
  mc_titan: { name: '드베르그 거신', cls: 'mechanic', j3: true, max: 30, lv3: 150, mp: 95, cd: 70, kind: 'summon', ally: 'turret', r: 3, hits: 15, dur: 15, ult: true, mult: 27.5, per: 0.853, icon: '🤖', desc: '15초 동안 커다란 전투 기계가 내려와 적을 쫓으며 1초마다 땅을 내려친다. 그동안 설치한 터렛이 보스를 때리면 반드시 치명타(전투 기계의 내려치기는 해당 없음).' },
  ln_gren: { name: '연발 유탄', cls: 'launcher', j3: true, max: 30, lv3: 100, mp: 26, cd: 1.5, kind: 'proj', speed: 13, count: 3, gap: 0.12, boom: 2.4, heat: 12, size: 0.3, color: '#ffa840', mult: 12.2, per: 0.379, icon: '💣', desc: '크게 터지는 유탄 셋을 이어 쏜다. (열기 +12)' },
  ln_barrage: { name: '초토화 포격', cls: 'launcher', j3: true, max: 30, lv3: 100, mp: 38, cd: 9, kind: 'rain', range: 9, r: 4, ticks: 5, gap: 0.3, heat: 25, col: '#ffa840', mult: 10.8, per: 0.336, icon: '☄️', desc: '커서 자리에 포탄 다섯 발이 넓게 떨어진다. (열기 +25)' },
  ln_burn: { name: '소이 지대', cls: 'launcher', j3: true, max: 30, lv3: 115, mp: 32, cd: 12, kind: 'rain', range: 8, r: 3, ticks: 8, gap: 1, dur: 8, heat: 15, col: '#ff6a24', mult: 2.68, per: 0.083, icon: '🔥', desc: '8초 동안 땅을 불태운다. 그 위의 적은 포 피해를 10% 더 받는다. (열기 +15)' },
  ln_stand: { name: '받침대', cls: 'launcher', j3: true, max: 30, lv3: 130, mp: 10, cd: 2, cdPer: -0.012, kind: 'buff', dur: 9999, buff: {}, mult: 0, per: 0, icon: '🏗️', desc: '켜 두면 움직일 수 없는 대신 사거리 +30% · 열기가 40% 천천히 오른다. 다시 쓰거나 대쉬하면 접는다. 스킬 레벨마다 재사용이 짧아진다.' },
  ln_end: { name: '종말의 포', cls: 'launcher', j3: true, max: 30, lv3: 150, mp: 95, cd: 60, kind: 'line', len: 15, w: 3, hits: 5, gap: 0.28, ult: true, mult: 49.5, per: 1.537, icon: '🌋', desc: '화면 끝까지 닿는 빛줄기를 다섯 번 쏜다. 보스에게 맞을 때마다 이 스킬의 재사용 시간 −3초 · 잃은 HP의 1% 회복. 끝나면 열기 0.' },
  wm_k1: { name: '무기 기술 1', cls: 'weaponmaster', j3: true, hidden: true, slot: 1, max: 1, lv3: 100, mp: 0, cd: 0, kind: 'slot', mult: 0, per: 0, icon: '①', desc: '지금 든 무기의 1번째 기술.' },
  wm_k2: { name: '무기 기술 2', cls: 'weaponmaster', j3: true, hidden: true, slot: 2, max: 1, lv3: 100, mp: 0, cd: 0, kind: 'slot', mult: 0, per: 0, icon: '②', desc: '지금 든 무기의 2번째 기술.' },
  wm_k3: { name: '무기 기술 3', cls: 'weaponmaster', j3: true, hidden: true, slot: 3, max: 1, lv3: 100, mp: 0, cd: 0, kind: 'slot', mult: 0, per: 0, icon: '③', desc: '지금 든 무기의 3번째 기술.' },
  wm_r1: { name: '철갑탄', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_rifle', max: 30, lv3: 100, mp: 7, cd: 5, kind: 'proj', speed: 28, pierce: 99, size: 0.3, color: '#e4ecf8', mult: 3.2, per: 0.099, wide: 0.6, shard: 0.5, icon: '🔩', desc: '적의 방어를 무시하고 꿰뚫는 한 발. 맞은 적 둘레의 적은 쇳조각에 50% 피해.' },
  wm_r2: { name: '관통 저격', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_rifle', max: 30, lv3: 100, mp: 7, cd: 5, kind: 'line', len: 15, w: 2.4, mult: 3.6, per: 0.112, icon: '➖', desc: '폭 2.4칸의 일직선을 끝까지 한순간에 꿰뚫는다.' },
  wm_r3: { name: '엎드려쏴', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_rifle', max: 30, lv3: 100, mp: 8, cd: 5, kind: 'proj', speed: 34, aim: 2, pierce: 99, size: 0.45, color: '#ffffff', mult: 7.7, per: 0.239, wide: 0.6, shard: 0.5, icon: '🎯', desc: '2초 동안 조준한 뒤 큰 한 발. 맞은 적 둘레의 적은 쇳조각에 50% 피해. 조준하는 동안 다른 기술도 쓸 수 있다.' },
  wm_p1: { name: '쌍권총 난사', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_pistol', max: 30, lv3: 100, mp: 5, cd: 4, kind: 'burst', shots: 8, gap: 0.06, spread: 8, speed: 20, size: 0.2, color: '#ffe066', mult: 0.76, per: 0.023, shard: 0.5, icon: '🔫', desc: '여덟 발을 빠르게 쏜다. 맞은 적 둘레의 적은 튄 총알에 50% 피해.' },
  wm_p2: { name: '구르며 쏘기', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_pistol', max: 30, lv3: 100, mp: 5, cd: 4, kind: 'proj', speed: 20, count: 3, gap: 0.07, back: 3, size: 0.24, color: '#ffe066', mult: 1.29, per: 0.04, shard: 0.5, icon: '🤸', desc: '3칸 구르며 세 발. 0.3초 무적. 맞은 적 둘레의 적은 튄 총알에 50% 피해.' },
  wm_p3: { name: '도탄', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_pistol', max: 30, lv3: 100, mp: 5, cd: 4, kind: 'chain', r: 9, jumps: 9, mult: 1.52, per: 0.047, icon: '🪃', desc: '적 사이로 열 번 튄다. 적이 하나면 같은 적에게 세 번.' },
  wm_g1: { name: '근거리 산탄', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_shotgun', max: 30, lv3: 100, mp: 7, cd: 5, kind: 'cone', r: 4.4, arc: 110, mult: 4.6, per: 0.144, icon: '💥', desc: '가까울수록 강한 산탄.' },
  wm_g2: { name: '밀쳐내기', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_shotgun', max: 30, lv3: 100, mp: 7, cd: 5, kind: 'cone', r: 4, arc: 140, mult: 4.1, per: 0.128, icon: '🫸', desc: '일반 몬스터를 멀리 밀쳐낸다.' },
  wm_g3: { name: '용의 숨결탄', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_shotgun', max: 30, lv3: 100, mp: 7, cd: 5, kind: 'cone', r: 5, arc: 90, mult: 4.8, per: 0.147, icon: '🐲', desc: '불을 뿜는 산탄. 화상을 입힌다.' },
  wm_m1: { name: '총검 찌르기', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_melee', max: 30, lv3: 100, mp: 6, cd: 5, kind: 'dash', dist: 4, mult: 3.6, per: 0.112, icon: '🗡️', desc: '앞으로 달려들며 찌른다.' },
  wm_m2: { name: '개머리판', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_melee', max: 30, lv3: 100, mp: 6, cd: 5, kind: 'cone', r: 3, arc: 150, stun: 0.9, mult: 4.5, per: 0.14, icon: '🔨', desc: '앞을 후려쳐 기절시킨다.' },
  wm_m3: { name: '단검 던지기', cls: 'weaponmaster', j3: true, hidden: true, line: 'wm_melee', max: 30, lv3: 100, mp: 5, cd: 5, kind: 'proj', speed: 20, size: 0.28, color: '#e4ecf8', mult: 3.3, per: 0.102, shard: 0.5, icon: '🔪', desc: '단검 한 자루를 빠르게 던진다. 맞은 적 둘레의 적은 칼날 파편에 50% 피해.' },
  se_tail: { name: '순풍', cls: 'sharpeye', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 6, buff: {}, mult: 0, per: 0, icon: '🍃', desc: '달리며 쏴도 느려지지 않음 · 관통 +2' },
  de_open: { name: '급소 개방', cls: 'deadeye', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 5, buff: {}, mult: 0, per: 0, icon: '🎯', desc: '반드시 치명타 · 피해 +25%' },
  wm_haste: { name: '무기 순환', cls: 'weaponmaster', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 6, buff: {}, mult: 0, per: 0, icon: '🔀', desc: '쓰는 스킬의 재사용 −20%' },
  mc_over: { name: '과부하', cls: 'mechanic', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 6, buff: {}, mult: 0, per: 0, icon: '⚙️', desc: '터렛이 두 배로 빨리 쏨. 끝나면 터짐' },
  // ---------- v0.80 J-4 3차 투사 계열 ----------
  sr_claw: { name: '광란의 발톱', cls: 'asura', j3: true, max: 30, lv3: 100, mp: 18, cd: 1.3, kind: 'cone', r: 2.4, arc: 120, hits: 7, gap: 0.08, mult: 1.32, per: 0.041, icon: '🐾', desc: '앞을 일곱 번 할퀸다. 야수화 중에는 아홉 번.' },
  sr_pounce: { name: '먹잇감 덮치기', cls: 'asura', j3: true, max: 30, lv3: 100, mp: 26, cd: 6, kind: 'dash', dist: 7, hits: 3, gap: 0.13, armor: 0.5, mult: 4.4, per: 0.137, icon: '🐺', desc: '커서 쪽 적을 덮쳐 세 번 물어뜯는다. 이 스킬로 적을 쓰러뜨리면 바로 다시 쓸 수 있다.' },
  sr_roar: { name: '포효', cls: 'asura', j3: true, max: 30, lv3: 115, mp: 26, cd: 14, kind: 'around', r: 4, stun: 1, mult: 3.2, per: 0.099, icon: '🦁', desc: '주변을 뒤흔드는 포효. 일반 몬스터를 1초 기절시키고 야성 +25.' },
  sr_scent: { name: '피 냄새', cls: 'asura', j3: true, max: 30, lv3: 130, mp: 34, cd: 35, cdPer: -0.012, kind: 'buff', dur: 12, buff: { aspd: 0.15, aspdPer: 0 }, mult: 0, per: 0, icon: '🩸', desc: '12초 동안 공격 속도 +15%. HP가 절반 아래인 적에게 다가갈 때 이동 속도 +20%. 스킬 레벨마다 재사용이 짧아진다.' },
  sr_asura: { name: '아수라 난무', cls: 'asura', j3: true, max: 30, lv3: 150, mp: 70, cd: 60, kind: 'rain', range: 6, r: 2.6, ticks: 20, gap: 0.15, armor: 3, ult: true, col: '#ff7a3c', mult: 4.4, per: 0.137, icon: '👹', desc: '여섯 팔의 그림자가 3초 동안 한 적과 그 주변을 스무 번 내리친다.' },
  df_fire: { name: '화염 강권', cls: 'dualfist', j3: true, max: 30, lv3: 100, mp: 20, cd: 2.6, kind: 'cone', r: 2.2, arc: 70, heavy: true, mult: 21, per: 0.652, icon: '🔥', desc: '왼손의 불. 한 방이 무겁고 화상을 남긴다.' },
  df_volt: { name: '뇌전 강권', cls: 'dualfist', j3: true, max: 30, lv3: 100, mp: 20, cd: 2.6, kind: 'cone', r: 2.2, arc: 70, heavy: true, mult: 10.9, per: 0.339, icon: '⚡', desc: '오른손의 번개. 맞은 적 주변 둘에게 40%로 번진다.' },
  df_nova: { name: '교차 폭발', cls: 'dualfist', j3: true, max: 30, lv3: 115, mp: 30, cd: 8, kind: 'around', r: 3, heavy: true, mult: 14.3, per: 0.444, icon: '💥', desc: '두 주먹을 부딪쳐 터뜨린다. 교차를 모두 써서 하나마다 피해 +15%.' },
  df_guts: { name: '버티고 서기', cls: 'dualfist', j3: true, max: 30, lv3: 130, mp: 30, cd: 18, cdPer: -0.012, kind: 'buff', dur: 5, buff: {}, mult: 0, per: 0, icon: '🧱', desc: '5초 동안 밀려나거나 경직에 걸리지 않고 받는 피해 −25%. 맞은 만큼 다음 강권이 강해진다(최대 +40%). 스킬 레벨마다 재사용이 짧아진다.' },
  df_dragon: { name: '쌍룡 승천', cls: 'dualfist', j3: true, max: 30, lv3: 150, mp: 70, cd: 60, kind: 'rain', range: 5, r: 4, ticks: 2, gap: 0.45, heavy: true, armor: 1, ult: true, col: '#ffae35', mult: 53, per: 1.645, icon: '🐉', desc: '불의 용과 번개의 용이 차례로 솟아 한 자리를 꿰뚫는다.' },
  if_jab: { name: '원투', cls: 'infighter', j3: true, max: 30, lv3: 100, mp: 16, cd: 1.1, kind: 'cone', r: 2, arc: 80, hits: 5, gap: 0.07, mult: 1.7, per: 0.053, icon: '🥊', desc: '빠른 다섯 주먹. 바디 블로 · 라이트 크로스를 쓰면 바로 다시 쓸 수 있다.' },
  if_body: { name: '바디 블로', cls: 'infighter', j3: true, max: 30, lv3: 100, mp: 24, cd: 5, kind: 'cone', r: 2, arc: 80, heavy: true, mult: 22, per: 0.683, icon: '💢', desc: '몸통 깊숙이 꽂는다. 맞은 적이 주는 피해가 6초 동안 5% 줄어든다.' },
  if_cross: { name: '라이트 크로스', cls: 'infighter', j3: true, max: 30, lv3: 115, mp: 26, cd: 8, kind: 'dash', dist: 3, r: 2.2, arc: 80, heavy: true, armor: 0.4, mult: 14.6, per: 0.453, icon: '👊', desc: '파고들며 큰 오른손. 연타 20 이상이면 피해 1.4배.' },
  if_bell: { name: '투지의 종', cls: 'infighter', j3: true, max: 30, lv3: 130, mp: 34, cd: 40, kind: 'buff', dur: 15, buff: { atkP: 0.15, atkPer: 0.004 }, mult: 0, per: 0, icon: '🔔', desc: '15초 동안 공격력 +15%(레벨마다 +0.4%) · 연타가 끊기는 시간 +1.5초.' },
  if_last: { name: '마지막 라운드', cls: 'infighter', j3: true, max: 30, lv3: 150, mp: 70, cd: 60, kind: 'cone', r: 2.6, arc: 100, hits: 24, gap: 0.125, armor: 3.2, ult: true, mult: 4.5, per: 0.139, icon: '🏆', desc: '3초 동안 스물네 번의 주먹. 연타가 높을수록 최대 +20%.' },
  vj_fist: { name: '금강권', cls: 'vajra', j3: true, max: 30, lv3: 100, mp: 18, cd: 1.2, kind: 'cone', r: 2.6, arc: 110, hits: 3, gap: 0.12, mult: 8.7, per: 0.271, icon: '👊', desc: '기운을 실은 세 번의 주먹.' },
  vj_arhat: { name: '나한진', cls: 'vajra', j3: true, max: 30, lv3: 100, mp: 28, cd: 10, kind: 'around', r: 3.2, hits: 10, gap: 0.5, mult: 6, per: 0.185, icon: '🔆', desc: '5초 동안 황금 고리가 내 둘레를 돌며 때린다. 그동안 경직에 걸리지 않는다.' },
  vj_repel: { name: '반탄', cls: 'vajra', j3: true, max: 30, lv3: 115, mp: 26, cd: 9, kind: 'cone', r: 3.4, arc: 110, stance: 2, mult: 26.5, per: 0.82, icon: '🪞', desc: '2초 동안 받는 피해를 절반으로 줄이고, 끝날 때 앞으로 되돌려 준다. 많이 맞을수록 강하다(최대 2배).' },
  vj_calm: { name: '부동심', cls: 'vajra', j3: true, max: 30, lv3: 130, mp: 34, cd: 40, cdPer: -0.012, kind: 'buff', dur: 20, buff: { defP: 0.4, ccCut: 0.5 }, mult: 0, per: 0, icon: '🧘', desc: '20초 동안 방어력 +40% · 상태 이상 시간 −50% · 구슬이 두 배로 빨리 찬다. 스킬 레벨마다 재사용이 짧아진다.' },
  vj_hands: { name: '천 개의 손', cls: 'vajra', j3: true, max: 30, lv3: 150, mp: 70, cd: 60, kind: 'cone', r: 6, arc: 110, hits: 10, gap: 0.25, armor: 2.8, ult: true, mult: 25.9, per: 0.8, icon: '🖐️', desc: '빛의 손이 커서 쪽을 연달아 내리누른다. 쓰는 동안 받는 피해 −50%.' },
  kg_tri: { name: '그림자 삼연참', cls: 'kagemusha', j3: true, max: 30, lv3: 100, mp: 18, cd: 1.4, kind: 'cone', r: 2.5, arc: 120, hits: 3, gap: 0.12, mult: 6.6, per: 0.205, icon: '🗡️', desc: '세 번 벤다. 분신도 제자리에서 다른 각도로 벤다.' },
  kg_stand: { name: '그림자 세우기', cls: 'kagemusha', j3: true, max: 30, lv3: 100, mp: 22, cd: 6, kind: 'rain', range: 6, r: 2.2, ticks: 1, mult: 8.3, per: 0.257, icon: '👤', desc: '커서 자리에 분신 하나를 세운다. 이미 셋이면 가장 오래된 분신이 터지며 새로 선다.' },
  kg_cross: { name: '십자 교차', cls: 'kagemusha', j3: true, max: 30, lv3: 115, mp: 30, cd: 8, kind: 'rain', range: 7, r: 2.6, ticks: 4, gap: 0.11, armor: 0.7, mult: 8.7, per: 0.269, icon: '✖️', desc: '나와 분신이 커서 자리로 달려들어 교차하며 벤다. 분신은 그 둘레에 다시 선다.' },
  kg_mirage: { name: '허깨비', cls: 'kagemusha', j3: true, max: 30, lv3: 130, mp: 34, cd: 35, cdPer: -0.012, kind: 'buff', dur: 10, buff: {}, mult: 0, per: 0, icon: '🎭', desc: '10초 동안 회피 +15%. 맞을 공격 한 번을 분신이 대신 받는다. 스킬 레벨마다 재사용이 짧아진다.' },
  kg_night: { name: '백귀야행', cls: 'kagemusha', j3: true, max: 30, lv3: 150, mp: 70, cd: 60, kind: 'around', r: 6, hits: 20, gap: 0.25, ult: true, mult: 7.8, per: 0.242, icon: '👺', desc: '5초 동안 그림자 무사들이 줄지어 지나가며 주변을 벤다.' },
  ip_fire: { name: '불의 인 · 홍염탄', cls: 'sealmaster', j3: true, max: 30, lv3: 100, mp: 24, cd: 2.4, kind: 'proj', speed: 14, boom: 2.4, size: 0.4, color: '#ff8a3c', mult: 21.5, per: 0.668, icon: '🔥', desc: '붉은 불덩이를 던져 닿는 자리에서 터뜨린다. 화상을 남기고 불의 인을 새긴다.' },
  ip_water: { name: '물의 인 · 물결 베기', cls: 'sealmaster', j3: true, max: 30, lv3: 100, mp: 26, cd: 3.5, kind: 'cone', r: 4, arc: 100, mult: 20, per: 0.62, icon: '🌊', desc: '앞을 휩쓰는 물결. 일반 몬스터를 밀어내고 물의 인을 새긴다.' },
  ip_volt: { name: '번개의 인 · 벼락 표창', cls: 'sealmaster', j3: true, max: 30, lv3: 115, mp: 26, cd: 2.8, kind: 'chain', r: 9, jumps: 4, mult: 21.5, per: 0.668, icon: '⚡', desc: '적 사이로 네 번 튀는 벼락 표창. 번개의 인을 새긴다.' },
  ip_quick: { name: '빠른 손', cls: 'sealmaster', j3: true, max: 30, lv3: 130, mp: 34, cd: 40, cdPer: -0.012, kind: 'buff', dur: 15, buff: {}, mult: 0, per: 0, icon: '📜', desc: '15초 동안 인을 새기는 스킬의 재사용 −25% · 인 풀기를 써도 나중에 새긴 인 하나가 남는다. 스킬 레벨마다 재사용이 짧아진다.' },
  ip_genesis: { name: '오의 · 천지개벽', cls: 'sealmaster', j3: true, max: 30, lv3: 150, mp: 80, cd: 60, kind: 'rain', range: 8, r: 5, ticks: 9, gap: 0.3, ult: true, col: '#ff8a3c', mult: 22.5, per: 0.699, icon: '🌋', desc: '땅에 거대한 인을 열어 불기둥 · 물기둥 · 벼락을 번갈아 아홉 번 일으킨다. 세 인이 모두 새겨져, 다음 인 풀기는 세 술법이 한꺼번에 나온다.' },
  // ---------- v0.81 J-5 3차 암살자 계열 ----------
  ph_dance: { name: '그림자 칼춤', cls: 'phantom', j3: true, max: 30, lv3: 100, mp: 18, cd: 1.4, kind: 'cone', r: 2.6, arc: 140, hits: 8, gap: 0.08, mult: 2.63, per: 0.082, icon: '💃', desc: '적 사이를 누비며 여덟 번 벤다.' },
  ph_steal: { name: '손버릇', cls: 'phantom', j3: true, max: 30, lv3: 100, mp: 22, cd: 6, kind: 'dash', dist: 5, mult: 10.3, per: 0.319, icon: '🤏', desc: '적을 스쳐 지나가며 힘 하나를 훔친다. 적마다 한 번씩 금화도 조금 나온다.' },
  ph_bait: { name: '가짜 보물', cls: 'phantom', j3: true, max: 30, lv3: 115, mp: 30, cd: 8, kind: 'rain', range: 7, r: 3, ticks: 1, fuse: 3, mult: 28.5, per: 0.885, icon: '🧰', desc: '보물 상자를 놓는다. 일반 몬스터는 보물에 몰려들고, 3초 뒤 터진다.' },
  ph_vanish: { name: '사라지는 묘기', cls: 'phantom', j3: true, max: 30, lv3: 130, mp: 30, cd: 18, cdPer: -0.012, kind: 'buff', dur: 2.5, buff: {}, mult: 0, per: 0, icon: '🌫️', desc: '2.5초 동안 일반 몬스터가 나를 놓친다. 다음 스킬은 반드시 치명타. 보스는 놓치지 않지만 그동안 받는 피해 −40%. 스킬 레벨마다 재사용이 짧아진다.' },
  ph_night: { name: '한밤의 대도둑', cls: 'phantom', j3: true, max: 30, lv3: 150, mp: 70, cd: 60, kind: 'around', r: 7, hits: 8, gap: 0.3, armor: 2.6, ult: true, mult: 15.3, per: 0.474, icon: '🌃', desc: '어둠 속에서 주변의 모든 적을 번갈아 벤다. 끝나면 훔친 힘 두 칸이 가득 찬다.' },
  gb_coin: { name: '금화 세례', cls: 'gambler', j3: true, max: 30, lv3: 100, mp: 18, cd: 1.4, kind: 'proj', speed: 15, count: 7, spread: 44, size: 0.26, color: '#ffc83c', mult: 1.46, per: 0.045, icon: '🪙', desc: '금화 일곱 닢을 뿌린다. 가까울수록 여러 닢이 맞는다. 실제 골드는 쓰지 않는다.' },
  gb_double: { name: '두 배 아니면 반', cls: 'gambler', j3: true, max: 30, lv3: 100, mp: 26, cd: 7, kind: 'proj', speed: 20, size: 0.4, color: '#ffe88a', mult: 23, per: 0.714, icon: '🌓', desc: '절반은 1.5배, 절반은 0.5배 피해. 두 번 이어서 0.5배가 나오면 다음은 반드시 1.5배.' },
  gb_swap: { name: '카드 바꿔치기', cls: 'gambler', j3: true, max: 30, lv3: 115, mp: 24, cd: 6, kind: 'blink', dist: 6, r: 2.4, mult: 10.2, per: 0.316, icon: '🃏', desc: '카드를 남기고 자리를 옮긴다. 남은 카드가 곧 터진다.' },
  gb_luck: { name: '행운의 여신', cls: 'gambler', j3: true, max: 30, lv3: 130, mp: 34, cd: 40, cdPer: -0.012, kind: 'buff', dur: 20, buff: { critAdd: 0.15 }, mult: 0, per: 0, icon: '🍀', desc: '20초 동안 치명타 확률 +15% · 주사위에서 1이 나오지 않는다. 스킬 레벨마다 재사용이 짧아진다.' },
  gb_allin: { name: '올인', cls: 'gambler', j3: true, max: 30, lv3: 150, mp: 70, cd: 60, kind: 'rain', range: 8, r: 4, ticks: 10, gap: 0.25, ult: true, col: '#ffc83c', mult: 30, per: 0.93, icon: '💰', desc: '하늘에서 금화가 쏟아진다. 판돈을 모두 걸어 하나마다 피해 +5% (7이면 잭팟 2배).' },
  rp_reap: { name: '낫 그림자', cls: 'reaper', j3: true, max: 30, lv3: 100, mp: 18, cd: 1.3, kind: 'cone', r: 2.8, arc: 150, hits: 2, gap: 0.2, mult: 5.7, per: 0.177, icon: '🌙', desc: '쌍낫으로 크게 두 번 거둔다.' },
  rp_exec: { name: '처형식', cls: 'reaper', j3: true, max: 30, lv3: 100, mp: 26, cd: 7, kind: 'line', len: 5, w: 1.6, mult: 18, per: 0.559, icon: '🪓', desc: '일직선을 가른다. 남은 HP가 적을수록 강해져 최대 1.8배. 이걸로 쓰러뜨리면 바로 다시 쓸 수 있다.' },
  rp_hook: { name: '영혼 낚기', cls: 'reaper', j3: true, max: 30, lv3: 115, mp: 24, cd: 9, kind: 'proj', speed: 18, size: 0.4, color: '#e05060', mult: 8, per: 0.248, icon: '🪝', desc: '사슬을 던진다. 일반 몬스터는 끌려오고, 보스에게는 내가 끌려간다.' },
  rp_omen: { name: '죽음의 예고', cls: 'reaper', j3: true, max: 30, lv3: 130, mp: 34, cd: 30, cdPer: -0.012, kind: 'buff', dur: 10, buff: {}, mult: 0, per: 0, icon: '🕯️', desc: '커서에 가까운 적에게 10초짜리 표식. 그동안 준 피해의 12%가 끝날 때 한 번 더 터진다. 스킬 레벨마다 재사용이 짧아진다.' },
  rp_bell: { name: '마지막 종소리', cls: 'reaper', j3: true, max: 30, lv3: 150, mp: 70, cd: 60, kind: 'rain', range: 7, r: 3, ticks: 1, armor: 1.2, ult: true, col: '#e05060', mult: 116, per: 3.6, icon: '🔔', desc: '종이 울리고 거대한 낫이 떨어진다. HP 30% 이하인 적에게는 1.3배.' },
  vn_fang: { name: '독니', cls: 'venom', j3: true, max: 30, lv3: 100, mp: 18, cd: 1.3, kind: 'cone', r: 2.3, arc: 100, hits: 6, gap: 0.08, mult: 1.91, per: 0.059, icon: '🐍', desc: '짧고 빠르게 여섯 번 찌른다. 중첩이 빨리 쌓인다.' },
  vn_mist: { name: '독 안개', cls: 'venom', j3: true, max: 30, lv3: 100, mp: 28, cd: 9, kind: 'rain', range: 7, r: 3.4, ticks: 12, gap: 0.5, mult: 1.8, per: 0.056, icon: '🟢', desc: '6초 동안 독 안개를 깐다. 안의 적에게 0.5초마다 피해와 중첩.' },
  vn_rot: { name: '부식', cls: 'venom', j3: true, max: 30, lv3: 115, mp: 24, cd: 8, kind: 'proj', speed: 16, size: 0.4, color: '#8ccc28', mult: 8, per: 0.248, icon: '🧫', desc: '8초 동안 적의 방어력 −15%. 중첩이 10 이상이면 −25%.' },
  vn_blood: { name: '해독의 피', cls: 'venom', j3: true, max: 30, lv3: 130, mp: 34, cd: 35, cdPer: -0.012, kind: 'buff', dur: 12, buff: {}, mult: 0, per: 0, icon: '🧪', desc: '상태 이상을 풀고, 12초 동안 독 피해의 5%만큼 HP 회복 (초당 최대 HP 2%까지). 스킬 레벨마다 재사용이 짧아진다.' },
  vn_breath: { name: '니드호그의 숨결', cls: 'venom', j3: true, max: 30, lv3: 150, mp: 70, cd: 60, kind: 'cone', r: 7, arc: 100, hits: 10, gap: 0.25, armor: 2.6, ult: true, mult: 9, per: 0.279, icon: '🐲', desc: '독룡의 숨을 내뿜는다. 맞은 적은 바로 20중첩.' },
  gb_dice: { name: '주사위', cls: 'gambler', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 10, buff: {}, mult: 0, per: 0, icon: '🎲', desc: '주는 피해 증가' },
  sr_form: { name: '야수화', cls: 'asura', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 9999, buff: {}, mult: 0, per: 0, icon: '🐾', desc: '기본 공격이 넓은 할퀴기 · 주는 피해 +15% · 이동 속도 +20%' },
  sc_flow: { name: '대순환', cls: 'sorceress', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 5, buff: {}, mult: 0, per: 0, icon: '🔮', desc: '재사용 시간이 2배 빨리 줄어듦' },
  bz_sadism: { name: '가학심', cls: 'berserk', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 8, buff: { aspd: 0.25, aspdPer: 0 }, mult: 0, per: 0, icon: '🩸', desc: '공격 속도 +25% · 준 피해로 HP 회복 · 받는 피해 +15%' },
  dk_demon:  { name: '마검 개방', cls: 'demonkn', j3: true, hidden: true, max: 1, mp: 0, cd: 0, kind: 'buff', dur: 10, buff: {}, mult: 0, per: 0, icon: '😈', desc: '스킬 범위 +30% · 적중마다 HP 회복. 끝나면 침식 0 · 최대 HP 15%를 잃음' },
};

// v0.31 패시브 스킬: SP를 투자하지만 단축키에 등록하지 않는다. 투자 상한은 읽은 스킬북 등급(고급 3 · 희귀 5 · 영웅 10 · 전설 15)
const PASSIVES = {
  calm:       { name: '평정심', cls: 'all', max: 3, per: 2, icon: '🧘', desc: '나보다 레벨이 높은 적을 공격할 때 피해 +{v}%' },
  w_p_iron:   { name: '강철 피부', cls: 'warrior', max: 15, per: 2, icon: '🛡️', desc: '방어력 +{v}%' },
  w_p_fury:   { name: '투지', cls: 'warrior', max: 15, per: 2, icon: '🔥', desc: 'HP가 50% 이하일 때 주는 피해 +{v}%' },
  m_p_flow:   { name: '마나 순환', cls: 'mage', max: 15, per: 2, icon: '💧', desc: '최대 MP +{v}%' },
  m_p_focus:  { name: '원소 집중', cls: 'mage', max: 15, per: 1.2, icon: '✨', desc: '마법 공격력 +{v}%' },
  a_p_vital:  { name: '급소 포착', cls: 'assassin', max: 15, per: 2, icon: '🎯', desc: '치명타 피해 +{v}%' },
  a_p_shadow: { name: '그림자 걸음', cls: 'assassin', max: 15, per: 0.4, icon: '🌑', desc: '회피 +{v}%' },
  r_p_eagle:  { name: '매의 시야', cls: 'archer', max: 15, per: 0.5, icon: '👁️', desc: '치명타 확률 +{v}%' },
  r_p_range:  { name: '원거리 숙련', cls: 'archer', max: 15, per: 1.5, icon: '🏹', desc: '4칸 이상 떨어진 적에게 주는 피해 +{v}%' },
  f_p_body:   { name: '단련된 몸', cls: 'fighter', max: 15, per: 2, icon: '💪', desc: '최대 HP +{v}%' },
  f_p_flow:   { name: '연격', cls: 'fighter', max: 15, per: 1, icon: '🌀', desc: '공격 속도 +{v}%' },
  // v0.33 2차 직업 패시브
  gs_p_giant: { name: '거인 베기', cls: 'greatsword', max: 15, per: 2, icon: '🗡️', desc: '보스 · 네임드에게 주는 피해 +{v}%' },
  sb_p_hunger:{ name: '마검의 갈망', cls: 'spellblade', max: 15, per: 0.3, icon: '🌑', desc: '적을 쓰러뜨릴 때마다 최대 MP의 {v}% 회복' },
  kn_p_vow:   { name: '기사의 맹세', cls: 'knight', max: 15, per: 0.5, icon: '🎖️', desc: '방패 막기에 성공할 때마다 최대 MP의 {v}% 회복 · 3초간 방어력 20% 증가' },
  el_p_amp:   { name: '원소 가속', cls: 'elemental', max: 15, per: 1, icon: '⏳', desc: '스킬 재사용 대기 시간 -{v}%' },
  su_p_bond:  { name: '정령 교감', cls: 'summoner', max: 15, per: 1.5, icon: '🔗', desc: '스킬 MP 소모 -{v}%' },
  th_p_greed: { name: '탐욕', cls: 'thief', max: 15, per: 3, icon: '💰', desc: '주운 골드 +{v}%' },
  as_p_exec:  { name: '처형', cls: 'shade', max: 15, per: 2.5, icon: '⚰️', desc: 'HP가 30% 이하인 적에게 주는 피해 +{v}%' },
  rg_p_wind:  { name: '바람의 걸음', cls: 'ranger', max: 15, per: 0.8, icon: '🍃', desc: '이동 속도 +{v}%' },
  gn_p_powder:{ name: '화약 숙련', cls: 'gunner', max: 15, per: 1.2, icon: '🧨', desc: '물리 공격력 +{v}%' },
  hg_p_plate: { name: '중장갑', cls: 'heavygunner', max: 15, per: 0.8, icon: '🦺', desc: '받는 피해 -{v}% · 경직(밀려남)에 걸리지 않음' },
  br_p_iron:  { name: '강철 주먹', cls: 'brawler', max: 15, per: 2.5, icon: '👊', desc: '기절한 적에게 주는 피해 +{v}%' },
  mk_p_inner: { name: '내공', cls: 'monk', max: 15, per: 1, icon: '☯️', desc: '받는 피해 -{v}%' },
  nj_p_shadow:{ name: '그림자 걸음', cls: 'ninja', max: 15, per: 2, icon: '👣', desc: '대쉬(Space) 재사용 대기 시간 -{v}%' },
  // v0.33 모든 직업 공용 패시브 (몬스터 드랍). grades = 나오는 스킬북 등급(2 희귀 · 3 영웅 · 4 전설), 최대 레벨은 가장 높은 등급의 상한
  c_vigor:    { name: '강인함', cls: 'all', grades: [2, 3, 4], per: 1, icon: '❤️', desc: '최대 HP +{v}%' },
  c_wisdom:   { name: '지혜', cls: 'all', grades: [2, 3, 4], per: 1.5, icon: '🔷', desc: '최대 MP +{v}%' },
  c_regen:    { name: '재생', cls: 'all', grades: [2, 3, 4], per: 0.04, dec: 2, icon: '🌱', desc: '초당 최대 HP의 {v}% 회복(전투 중에도)' },
  c_hunter:   { name: '사냥꾼의 감', cls: 'all', grades: [2, 3, 4], per: 1, icon: '🐾', desc: '일반 몬스터에게 주는 피해 +{v}%' },
  c_swift:    { name: '날렵함', cls: 'all', grades: [2, 3], per: 0.6, icon: '👟', desc: '이동 속도 +{v}%' },
  c_slayer:   { name: '거인 사냥', cls: 'all', grades: [3, 4], per: 1, icon: '🗻', desc: '보스 · 네임드에게 주는 피해 +{v}%' },
  c_learn:    { name: '배움', cls: 'all', grades: [3, 4], per: 1, icon: '📖', desc: '얻는 경험치 +{v}%' },
  c_keen:     { name: '날카로운 감각', cls: 'all', grades: [4], per: 0.3, icon: '💎', desc: '치명타 확률 +{v}%' },
  // v0.42 공용 패시브 10종 + 직업 패시브 5종씩(1차 · 2차 18직업). 효과는 fx 키로 공통 처리(game.js pfx)
  c_might: { name: '완력', cls: 'all', grades: [2,3,4], per: 0.5, icon: '💪', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  c_arcana: { name: '비전', cls: 'all', grades: [2,3,4], per: 0.5, icon: '🔮', fx: 'matkP', desc: '마법 공격력 +{v}%' },
  c_guard: { name: '수호', cls: 'all', grades: [2,3,4], per: 1, icon: '🛡️', fx: 'defP', desc: '방어력 +{v}%' },
  c_focus: { name: '집중', cls: 'all', grades: [2,3,4], per: 1, icon: '🎯', fx: 'critDmg', desc: '치명타 피해 +{v}%' },
  c_haste: { name: '민첩', cls: 'all', grades: [3,4], per: 0.4, icon: '⚡', fx: 'aspd', desc: '공격 속도 +{v}%' },
  c_vamp: { name: '피의 맛', cls: 'all', grades: [3,4], per: 0.1, icon: '🩸', fx: 'killHp', desc: '적을 쓰러뜨릴 때마다 최대 HP의 {v}% 회복' },
  c_mind: { name: '명상', cls: 'all', grades: [2,3,4], per: 0.02, dec: 2, icon: '🧘', fx: 'mpRegen', desc: '초당 최대 MP의 {v}% 회복' },
  c_herb: { name: '약초학', cls: 'all', grades: [2,3], per: 2, icon: '🌿', fx: 'potion', desc: '물약 · 엘릭서 회복량 +{v}%' },
  c_tough: { name: '버팀', cls: 'all', grades: [3,4], per: 0.3, icon: '🪨', fx: 'dmgCut', desc: '받는 피해 -{v}%' },
  c_fortune: { name: '행운', cls: 'all', grades: [2,3], per: 2, icon: '🍀', fx: 'goldP', desc: '주운 골드 +{v}%' },
  w_p_might: { name: '전장의 힘', cls: 'warrior', per: 0.8, icon: '⚔️', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  w_p_wall: { name: '굳건함', cls: 'warrior', per: 1.2, icon: '🧱', fx: 'hpP', desc: '최대 HP +{v}%' },
  w_p_rage: { name: '거인 상대', cls: 'warrior', per: 1.2, icon: '🗻', fx: 'bossDmg', desc: '보스 · 네임드에게 주는 피해 +{v}%' },
  w_p_heavy: { name: '묵직한 일격', cls: 'warrior', per: 2, icon: '🔨', fx: 'stun', desc: '기절한 적에게 주는 피해 +{v}%' },
  w_p_veteran: { name: '노련함', cls: 'warrior', per: 0.6, icon: '🎖️', fx: 'cdr', desc: '스킬 재사용 대기 시간 -{v}%' },
  m_p_arcane: { name: '비전 지식', cls: 'mage', per: 0.8, icon: '📘', fx: 'matkP', desc: '마법 공격력 +{v}%' },
  m_p_mind: { name: '맑은 정신', cls: 'mage', per: 0.0334, dec: 2, icon: '💭', fx: 'mpRegen', desc: '초당 최대 MP의 {v}% 회복' },
  m_p_thrift: { name: '마력 절약', cls: 'mage', per: 1.2, icon: '💧', fx: 'mpCost', desc: '스킬 MP 소모 -{v}%' },
  m_p_ward: { name: '마력 보호막', cls: 'mage', per: 0.4, icon: '🔰', fx: 'dmgCut', desc: '받는 피해 -{v}%' },
  m_p_crit: { name: '원소 폭주', cls: 'mage', per: 1.5, icon: '💥', fx: 'critDmg', desc: '치명타 피해 +{v}%' },
  a_p_blade: { name: '칼날 연마', cls: 'assassin', per: 0.8, icon: '🗡️', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  a_p_ambush: { name: '기습', cls: 'assassin', per: 2, icon: '🌘', fx: 'fresh', desc: 'HP가 80% 이상인 적에게 주는 피해 +{v}%' },
  a_p_swift: { name: '경쾌함', cls: 'assassin', per: 0.6, icon: '💨', fx: 'mspd', desc: '이동 속도 +{v}%' },
  a_p_finish: { name: '마무리', cls: 'assassin', per: 1.5, icon: '⚰️', fx: 'exec', desc: 'HP가 30% 이하인 적에게 주는 피해 +{v}%' },
  a_p_dodge: { name: '잔상', cls: 'assassin', per: 0.3, icon: '👥', fx: 'eva', desc: '회피 +{v}%' },
  r_p_draw: { name: '강궁', cls: 'archer', per: 0.8, icon: '🏹', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  r_p_quick: { name: '속사', cls: 'archer', per: 0.6, icon: '⏩', fx: 'aspd', desc: '공격 속도 +{v}%' },
  r_p_hunt: { name: '사냥 본능', cls: 'archer', per: 1.5, icon: '🐺', fx: 'normDmg', desc: '일반 몬스터에게 주는 피해 +{v}%' },
  r_p_keen: { name: '정밀 사격', cls: 'archer', per: 1.5, icon: '🎯', fx: 'critDmg', desc: '치명타 피해 +{v}%' },
  r_p_light: { name: '가벼운 발', cls: 'archer', per: 0.6, icon: '🪶', fx: 'mspd', desc: '이동 속도 +{v}%' },
  f_p_iron: { name: '강철 주먹뼈', cls: 'fighter', per: 0.8, icon: '🥊', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  f_p_breath: { name: '호흡법', cls: 'fighter', per: 0.0334, dec: 2, icon: '🌬️', fx: 'regen', desc: '초당 최대 HP의 {v}% 회복' },
  f_p_close: { name: '근접 압박', cls: 'fighter', per: 1.5, icon: '👊', fx: 'close', desc: '2칸 안의 적에게 주는 피해 +{v}%' },
  f_p_guard: { name: '맷집', cls: 'fighter', per: 0.4, icon: '🛡️', fx: 'dmgCut', desc: '받는 피해 -{v}%' },
  f_p_spirit: { name: '투지 회복', cls: 'fighter', per: 0.3, icon: '🔥', fx: 'killMp', desc: '적을 쓰러뜨릴 때마다 최대 MP의 {v}% 회복' },
  gs_p_cleave: { name: '넓은 베기', cls: 'greatsword', per: 1.5, icon: '🌊', fx: 'normDmg', desc: '일반 몬스터에게 주는 피해 +{v}%' },
  gs_p_weight: { name: '대검의 무게', cls: 'greatsword', per: 1, icon: '⚔️', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  gs_p_steady: { name: '굳건한 자세', cls: 'greatsword', per: 0.5, icon: '🦶', fx: 'dmgCut', desc: '받는 피해 -{v}%' },
  gs_p_break: { name: '갑옷 부수기', cls: 'greatsword', per: 2, icon: '💢', fx: 'critDmg', desc: '치명타 피해 +{v}%' },
  gs_p_titan: { name: '거인의 체력', cls: 'greatsword', per: 1.5, icon: '❤️', fx: 'hpP', desc: '최대 HP +{v}%' },
  sb_p_rune: { name: '룬 각인', cls: 'spellblade', per: 1, icon: 'ᚱ', fx: 'matkP', desc: '마법 공격력 +{v}%' },
  sb_p_edge: { name: '마력 칼날', cls: 'spellblade', per: 1, icon: '🗡️', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  sb_p_drain: { name: '생명 흡수', cls: 'spellblade', per: 0.15, icon: '🩸', fx: 'killHp', desc: '적을 쓰러뜨릴 때마다 최대 HP의 {v}% 회복' },
  sb_p_flow: { name: '마검 순환', cls: 'spellblade', per: 0.8, icon: '🌀', fx: 'cdr', desc: '스킬 재사용 대기 시간 -{v}%' },
  sb_p_dark: { name: '어둠의 일격', cls: 'spellblade', per: 1.5, icon: '🌑', fx: 'bossDmg', desc: '보스 · 네임드에게 주는 피해 +{v}%' },
  kn_p_shield: { name: '방패 숙련', cls: 'knight', per: 1.5, icon: '🛡️', fx: 'defP', desc: '방어력 +{v}%' },
  kn_p_honor: { name: '명예', cls: 'knight', per: 1.5, icon: '🎖️', fx: 'hpP', desc: '최대 HP +{v}%' },
  kn_p_bulwark: { name: '보루', cls: 'knight', per: 0.5, icon: '🏰', fx: 'dmgCut', desc: '받는 피해 -{v}%' },
  kn_p_rally: { name: '재정비', cls: 'knight', per: 0.04, dec: 2, icon: '➕', fx: 'regen', desc: '초당 최대 HP의 {v}% 회복' },
  kn_p_lance: { name: '기사의 창', cls: 'knight', per: 1.5, icon: '🔱', fx: 'close', desc: '2칸 안의 적에게 주는 피해 +{v}%' },
  el_p_fire: { name: '화염 친화', cls: 'elemental', per: 1.2, icon: '🔥', fx: 'matkP', desc: '마법 공격력 +{v}%' },
  el_p_ice: { name: '서리 결정', cls: 'elemental', per: 2, icon: '❄️', fx: 'critDmg', desc: '치명타 피해 +{v}%' },
  el_p_storm: { name: '폭풍의 눈', cls: 'elemental', per: 0.4, icon: '🌩️', fx: 'crit', desc: '치명타 확률 +{v}%' },
  el_p_surge: { name: '마력 쇄도', cls: 'elemental', per: 1.5, icon: '💧', fx: 'mpCost', desc: '스킬 MP 소모 -{v}%' },
  el_p_core: { name: '원소 핵', cls: 'elemental', per: 1.5, icon: '🔆', fx: 'bossDmg', desc: '보스 · 네임드에게 주는 피해 +{v}%' },
  su_p_pact: { name: '계약 강화', cls: 'summoner', per: 1, icon: '📜', fx: 'dmgAll', desc: '주는 피해 +{v}%' },
  su_p_soul: { name: '영혼 공명', cls: 'summoner', per: 2, icon: '🔷', fx: 'mpP', desc: '최대 MP +{v}%' },
  su_p_guard: { name: '수호 정령', cls: 'summoner', per: 0.5, icon: '👼', fx: 'dmgCut', desc: '받는 피해 -{v}%' },
  su_p_call: { name: '빠른 소환', cls: 'summoner', per: 0.8, icon: '⏳', fx: 'cdr', desc: '스킬 재사용 대기 시간 -{v}%' },
  su_p_harmony: { name: '조화', cls: 'summoner', per: 0.04, dec: 2, icon: '☯️', fx: 'mpRegen', desc: '초당 최대 MP의 {v}% 회복' },
  th_p_quick: { name: '손놀림', cls: 'thief', per: 0.8, icon: '🤲', fx: 'aspd', desc: '공격 속도 +{v}%' },
  th_p_lucky: { name: '행운의 동전', cls: 'thief', per: 0.4, icon: '🪙', fx: 'crit', desc: '치명타 확률 +{v}%' },
  th_p_pick: { name: '소매치기', cls: 'thief', per: 3, icon: '💰', fx: 'goldP', desc: '주운 골드 +{v}%' },
  th_p_slip: { name: '미끄러지기', cls: 'thief', per: 0.4, icon: '💨', fx: 'eva', desc: '회피 +{v}%' },
  th_p_dirty: { name: '비열한 수', cls: 'thief', per: 2.5, icon: '🪤', fx: 'stun', desc: '기절한 적에게 주는 피해 +{v}%' },
  as_p_dark: { name: '그늘 속', cls: 'shade', per: 2.5, icon: '🌘', fx: 'fresh', desc: 'HP가 80% 이상인 적에게 주는 피해 +{v}%' },
  as_p_poison: { name: '독 바른 칼날', cls: 'shade', per: 1, icon: '🧪', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  as_p_veil: { name: '그림자 장막', cls: 'shade', per: 0.5, icon: '🌫️', fx: 'dmgCut', desc: '받는 피해 -{v}%' },
  as_p_bleed: { name: '깊은 상처', cls: 'shade', per: 2, icon: '🩸', fx: 'critDmg', desc: '치명타 피해 +{v}%' },
  as_p_hunt: { name: '표적 사냥', cls: 'shade', per: 1.5, icon: '🎯', fx: 'bossDmg', desc: '보스 · 네임드에게 주는 피해 +{v}%' },
  rg_p_far: { name: '먼 시야', cls: 'ranger', per: 2, icon: '🔭', fx: 'far', desc: '4칸 이상 떨어진 적에게 주는 피해 +{v}%' },
  rg_p_nature: { name: '숲의 숨결', cls: 'ranger', per: 0.04, dec: 2, icon: '🌳', fx: 'regen', desc: '초당 최대 HP의 {v}% 회복' },
  rg_p_volley: { name: '연발', cls: 'ranger', per: 0.8, icon: '🏹', fx: 'aspd', desc: '공격 속도 +{v}%' },
  rg_p_track: { name: '추적자', cls: 'ranger', per: 2, icon: '🐾', fx: 'normDmg', desc: '일반 몬스터에게 주는 피해 +{v}%' },
  rg_p_eagle: { name: '매의 눈', cls: 'ranger', per: 0.4, icon: '🦅', fx: 'crit', desc: '치명타 확률 +{v}%' },
  gn_p_aim: { name: '조준', cls: 'gunner', per: 2, icon: '🎯', fx: 'critDmg', desc: '치명타 피해 +{v}%' },
  gn_p_reload: { name: '빠른 장전', cls: 'gunner', per: 0.8, icon: '🔄', fx: 'cdr', desc: '스킬 재사용 대기 시간 -{v}%' },
  gn_p_bullet: { name: '강화 탄환', cls: 'gunner', per: 1, icon: '🔩', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  gn_p_roll: { name: '구르기', cls: 'gunner', per: 2, icon: '🤸', fx: 'dashCdr', desc: '대쉬(Space) 재사용 대기 시간 -{v}%' },
  gn_p_far: { name: '저격', cls: 'gunner', per: 2, icon: '🔭', fx: 'far', desc: '4칸 이상 떨어진 적에게 주는 피해 +{v}%' },
  hg_p_barrel: { name: '대구경', cls: 'heavygunner', per: 1, icon: '💣', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  hg_p_armor: { name: '강철판', cls: 'heavygunner', per: 1.5, icon: '🦺', fx: 'defP', desc: '방어력 +{v}%' },
  hg_p_ammo: { name: '탄약 보급', cls: 'heavygunner', per: 1.5, icon: '📦', fx: 'mpCost', desc: '스킬 MP 소모 -{v}%' },
  hg_p_siege: { name: '공성', cls: 'heavygunner', per: 1.5, icon: '🏰', fx: 'bossDmg', desc: '보스 · 네임드에게 주는 피해 +{v}%' },
  hg_p_bulk: { name: '육중함', cls: 'heavygunner', per: 1.5, icon: '❤️', fx: 'hpP', desc: '최대 HP +{v}%' },
  br_p_combo: { name: '연타', cls: 'brawler', per: 0.8, icon: '👊', fx: 'aspd', desc: '공격 속도 +{v}%' },
  br_p_knuckle: { name: '단단한 너클', cls: 'brawler', per: 1, icon: '🥊', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  br_p_spirit: { name: '투혼', cls: 'brawler', per: 2, icon: '🔥', fx: 'lowHp', desc: 'HP가 50% 이하일 때 주는 피해 +{v}%' },
  br_p_chin: { name: '턱 강타', cls: 'brawler', per: 2, icon: '💫', fx: 'critDmg', desc: '치명타 피해 +{v}%' },
  br_p_heal: { name: '맷집 회복', cls: 'brawler', per: 0.15, icon: '🩹', fx: 'killHp', desc: '적을 쓰러뜨릴 때마다 최대 HP의 {v}% 회복' },
  mk_p_calm: { name: '고요함', cls: 'monk', per: 0.04, dec: 2, icon: '🕯️', fx: 'mpRegen', desc: '초당 최대 MP의 {v}% 회복' },
  mk_p_palm: { name: '장력', cls: 'monk', per: 2, icon: '🖐️', fx: 'close', desc: '2칸 안의 적에게 주는 피해 +{v}%' },
  mk_p_body: { name: '금강불괴', cls: 'monk', per: 0.5, icon: '🪨', fx: 'dmgCut', desc: '받는 피해 -{v}%' },
  mk_p_qi: { name: '기 순환', cls: 'monk', per: 0.8, icon: '🌀', fx: 'cdr', desc: '스킬 재사용 대기 시간 -{v}%' },
  mk_p_light: { name: '깨달음', cls: 'monk', per: 1, icon: '📿', fx: 'xpP', desc: '얻는 경험치 +{v}%' },
  nj_p_blade: { name: '칼날 회전', cls: 'ninja', per: 1, icon: '🌀', fx: 'atkP', desc: '물리 공격력 +{v}%' },
  nj_p_mist: { name: '안개', cls: 'ninja', per: 0.4, icon: '🌫️', fx: 'eva', desc: '회피 +{v}%' },
  nj_p_step: { name: '축지', cls: 'ninja', per: 1, icon: '👣', fx: 'mspd', desc: '이동 속도 +{v}%' },
  nj_p_fire: { name: '타오르는 급소', cls: 'ninja', per: 0.4, icon: '🔥', fx: 'crit', desc: '치명타 확률 +{v}%' },
  nj_p_kill: { name: '일격 필살', cls: 'ninja', per: 2, icon: '⚰️', fx: 'exec', desc: 'HP가 30% 이하인 적에게 주는 피해 +{v}%' },
  // v0.77 3차 직업 패시브 (스킬북은 하드 이상에서만 떨어짐)
  bz_p_thirst: { name: '피의 갈증', cls: 'berserk', per: 0.2, icon: '🩸', desc: '적을 쓰러뜨릴 때 최대 HP의 {v}% 회복. 보스 · 네임드에게는 강한 스킬(도약 강타 · 피의 대가)이 맞을 때마다 같은 양' },
  ds_p_ground: { name: '부서진 땅', cls: 'destroyer', per: 2, icon: '🪨', desc: '균열 충격파 · 지각 붕괴 피해 +{v}%' },
  dk_p_hunger: { name: '마검의 허기', cls: 'demonkn', per: 1.5, icon: '🗡️', desc: 'HP를 쓰는 스킬의 피해 +{v}%' },
  vg_p_long:   { name: '긴 손', cls: 'vanguard', per: 1.5, icon: '📏', desc: '창끝에 맞은 적에게 주는 피해 +{v}%' },
  lc_shield:   { name: '대형 방패', cls: 'lancer', base: 28, per: 2, max: 15, grades: [], free: true, icon: '🛡️', desc: '방패 막기가 약해지는 정도 −{v}% · 아무리 약해져도 40%는 막는다' },   // v0.83 스킬 → 패시브. 스킬북 없이 바로 배움
  lc_p_repay:  { name: '기사의 되갚음', cls: 'lancer', per: 2, icon: '🎖️', desc: '「반격」 · 「응수」 · 「철벽 돌격」 피해 +{v}%' },
  pl_p_faith:  { name: '굳은 믿음', cls: 'paladin', per: 1.5, icon: '🙏', desc: '오라의 효과 +{v}%' },
  sc_p_sky:    { name: '넓은 하늘', cls: 'sorceress', per: 1, icon: '🌤️', desc: '광역 마법의 범위 +{v}%' },
  bm_p_near:   { name: '초근접 이론', cls: 'battlemage', per: 1.2, icon: '📐', desc: '3칸 안의 적에게 주는 마법 피해 +{v}%' },
  nc_p_friend: { name: '죽음의 친구', cls: 'necromancer', per: 1.5, icon: '⚰️', desc: '되살린 동료의 피해 · HP +{v}%' },
  cv_p_bond:   { name: '깊은 유대', cls: 'converge', per: 1.2, icon: '🔗', desc: '융합 중 주는 피해 +{v}%' },
  se_p_run:    { name: '쉬지 않는 활', cls: 'sharpeye', per: 1, icon: '🏃', desc: '움직이는 동안 주는 피해 +{v}%' },
  de_p_eye:    { name: '외눈', cls: 'deadeye', per: 1, icon: '👁️', desc: '약점이 쌓인 적에게 주는 피해 +{v}%' },
  wm_p_master: { name: '무기 달인', cls: 'weaponmaster', per: 1, icon: '🎖️', desc: '무기를 바꾼 뒤 6초 동안 주는 피해 +{v}%' },
  sf_p_study:  { name: '마탄 연구', cls: 'spitfire', per: 1.2, icon: '📖', desc: '속성 반응이 일어난 공격의 피해 +{v}%' },
  mc_p_fix:    { name: '정비사', cls: 'mechanic', per: 1.5, icon: '🧰', desc: '터렛 피해 · HP +{v}%' },
  ln_p_sink:   { name: '방열판', cls: 'launcher', per: 1, icon: '🧊', desc: '과열까지 남은 여유 +{v}' },
  sr_p_hunger: { name: '굶주림', cls: 'asura', per: 2, icon: '🍖', desc: '적중마다 얻는 야성 +{v}%' },
  df_p_heavy:  { name: '묵직한 주먹', cls: 'dualfist', per: 1.2, icon: '⚓', desc: '한 방 배율이 1000% 이상인 스킬의 피해 +{v}%' },
  if_p_heart:  { name: '링 위의 심장', cls: 'infighter', per: 1, icon: '❤️‍🔥', desc: '연타 20 이상일 때 주는 피해 +{v}%' },
  vj_p_breath: { name: '깊은 호흡', cls: 'vajra', base: 0.018, per: 0.0322, dec: 2, icon: '🌬️', desc: '초당 최대 HP의 {v}% 회복' },
  kg_p_self:   { name: '또 하나의 나', cls: 'kagemusha', per: 2, icon: '🪞', desc: '분신이 더해 주는 피해 +{v}%' },
  ip_p_memory: { name: '인의 기억', cls: 'sealmaster', per: 2, icon: '🧠', desc: '인 풀기 술법의 피해 +{v}%' },
  ph_p_hand:  { name: '훔치는 손', cls: 'phantom', per: 2, icon: '🧤', desc: '훔친 힘이 이어지는 시간 +{v}%' },
  gb_p_eye:   { name: '노름꾼의 눈', cls: 'gambler', per: 1.5, icon: '👀', desc: '치명타 피해 +{v}%' },
  rp_p_hand:  { name: '거두는 손', cls: 'reaper', per: 1.5, icon: '🌾', desc: 'HP가 50% 이하인 적에게 주는 피해 +{v}%' },
  vn_p_master:{ name: '독의 대가', cls: 'venom', per: 2, icon: '⚗️', desc: '독 피해(중첩 · 독 폭발) +{v}%' },
};
const PBOOK_CAP = { 1: 3, 2: 5, 3: 10, 4: 15 };   // 스킬북 등급(희귀도 번호) → SP 투자 상한
for (const id in PASSIVES) { const p = PASSIVES[id]; p.id = id; p.passive = true; if (!p.grades) p.grades = id === 'calm' ? [1] : [2, 3, 4]; if (!p.max) p.max = PBOOK_CAP[Math.max(...p.grades)]; if (p.cls !== 'all' && CLASSES[p.cls]) (CLASSES[p.cls].passives = CLASSES[p.cls].passives || []).push(id); }
const PFX = {}; for (const id in PASSIVES) { const f = PASSIVES[id].fx; if (f) (PFX[f] = PFX[f] || []).push(id); }   // v0.42 효과 키 → 패시브 목록
function passiveVal(id, lv) { const p = PASSIVES[id], k = 10 ** (p.dec || 1); return lv > 0 ? Math.round(((p.base || 0) + p.per * lv) * k) / k : 0; }   // dec: 소수 자리 (기본 1)
function passiveCap(id) { return PASSIVES[id].free ? PASSIVES[id].max : (P.pcap || {})[id] || 0; }   // SP 투자 상한 (free: 스킬북 없이 배움)
function passiveDesc(id, lv) { return PASSIVES[id].desc.replace('{v}', passiveVal(id, Math.max(1, lv))); }

// 장비 부위
const SLOTS = ['weapon', 'helm', 'shoulder', 'top', 'bottom', 'glove', 'shoes', 'neck', 'ring', 'earring', 'bracelet', 'emblem'];   // v0.31: 신발 추가
const SLOT_NAMES = { weapon: '무기', helm: '투구', shoulder: '견갑', top: '상의', bottom: '하의', glove: '장갑', shoes: '신발', neck: '목걸이', ring: '반지', earring: '귀걸이', bracelet: '팔찌', emblem: '엠블럼' };
// v0.32 룬 부여 (2막 클리어 후 명장 에이트리): 장신구 4부위에 룬 1개씩. 같은 룬을 여러 부위에 새기면 효과가 겹친다
const RUNES = {
  frost: { name: '서리의 룬', icon: '❄️', color: '#9fe4ff', desc: '공격 시 15% 확률로 1.5초 빙결 (보스·네임드는 2초 둔화)' },
  burn: { name: '화염의 룬', icon: '🔥', color: '#ff9a3c', desc: '공격 시 20% 확률로 3초 화상 (매초 공격력의 15%)' },
  shock: { name: '번개의 룬', icon: '⚡', color: '#ffe066', desc: '공격 시 15% 확률로 주변 적 3마리에게 그 피해의 40% 연쇄' },
  fixed: { name: '고정의 룬', icon: '🗿', color: '#d8c3a5', desc: '공격마다 (캐릭터 Lv × 6) 고정 피해 추가' },
};
const runeIco = k => `<img class="ico" src="media/icons/rune_${k}.webp" alt="">`;   // v0.32: icons_rune 원화
const RUNE_SLOTS = ['neck', 'ring', 'earring', 'bracelet'], RUNE_COST = { redrune: 3, gold: 2000 };
const SLOT_ICON = { weapon: '⚔️', helm: '⛑️', shoulder: '🛡️', top: '👕', bottom: '👖', glove: '🧤', shoes: '👢', neck: '📿', ring: '💍', earring: '✨', bracelet: '⭕', emblem: '🏅' };
const WEAPON_TYPES = {
  sword: { name: '검', cls: ['beginner', 'warrior'], icon: '🗡️' },
  staff: { name: '지팡이', cls: ['beginner', 'mage'], icon: '🪄' },
  dagger: { name: '단검', cls: ['beginner', 'assassin'], icon: '🔪' },
  bow: { name: '활', cls: ['beginner', 'archer'], icon: '🏹' },
  knuckle: { name: '너클', cls: ['beginner', 'fighter'], icon: '🥊' },
};
const CLASS_WEAPON = { beginner: 'sword', warrior: 'sword', mage: 'staff', assassin: 'dagger', archer: 'bow', fighter: 'knuckle' };
for (const c in CLASSES) { const P0 = CLASSES[c].parent; if (CLASSES[c].tier >= 2) { CLASS_WEAPON[c] = CLASS_WEAPON[P0]; WEAPON_TYPES[CLASS_WEAPON[c]].cls.push(c); } }   // v0.33: 2차 직업은 1차 직업 무기를 그대로
const TIERS = [[1, '나무'], [5, '청동'], [10, '철'], [20, '강철'], [35, '은빛'], [50, '미스릴'], [70, '룬'], [90, '용린']];
const OPT_POOL = [
  { k: 'str', name: 'STR', base: 1, per: 0.25 }, { k: 'dex', name: 'DEX', base: 1, per: 0.25 },
  { k: 'int', name: 'INT', base: 1, per: 0.25 }, { k: 'luk', name: 'LUK', base: 1, per: 0.25 },
  { k: 'hpMax', name: '최대 HP', base: 10, per: 3 }, { k: 'mpMax', name: '최대 MP', base: 5, per: 1.5 },
  { k: 'atkP', name: '공격력 %', base: 2, per: 0.06, pct: true },
  { k: 'mspd', name: '이동 속도 %', base: 2, per: 0.04, pct: true },   // v0.30.1: 「경험치 %」 옵션 삭제 — 경험치는 몬스터 처치 · 퀘스트 보상 · 보스 클리어 보상으로만
  { k: 'goldP', name: '골드 획득 %', base: 3, per: 0.08, pct: true }, { k: 'pen', name: '방어 무시 %', base: 1, per: 0.04, pct: true },
];

// v0.31 옵션 등급: 하급(하늘) · 중급(보라) · 상급(주황) · 고정(빨강 — 특전 · 신화 전용). 일반 옵션은 등급만큼 수치 배율
const OPT_GRADES = [
  { name: '하급', color: '#6fd0ff', mul: 0.9 }, { name: '중급', color: '#c27bff', mul: 1.2 },
  { name: '상급', color: '#ff9d2e', mul: 1.5 }, { name: '고정', color: '#ff4d4d', mul: 1.7 },
];
// 희귀도별 등급 확률 [하급, 중급, 상급] (신화는 모두 고정)
const OPT_GRADE_ODDS = [[1, 0, 0], [1, 0, 0], [0.7, 0.3, 0], [0.3, 0.5, 0.2], [0, 0.5, 0.5], [0, 0.6, 0.4], [0, 0.2, 0.8]];   // v0.58: 유물 중급 이상 · 고대 상급 위주 (신화는 모두 고정)
// 부위 전용 특수 옵션: 등급별 고정 수치. 한 장비에 하나만 붙는다
const SPECIAL_OPTS = [
  { k: 'bossDmg', name: '보스 공격 시 피해', slot: 'weapon', v: [2, 4, 8, 12] },
  { k: 'bossDef', name: '보스 공격 시 적 방어력 감소', slot: 'weapon', v: [2, 4, 6, 10] },
  { k: 'normDmg', name: '네임드 이하 공격 시 피해', slot: 'neck', v: [5, 7, 10, 15] },
  { k: 'mpBack', name: '네임드 이하 공격 시 사용한 MP 회복', slot: 'ring', v: [3, 5, 7.5, 10] },
  { k: 'critDmg', name: '치명타 피해', slot: 'glove', v: [5, 10, 15, 18] },
  { k: 'crit', name: '치명타 확률', slot: 'glove', v: [3, 5, 7, 10] },
  { k: 'aspd', name: '공격 속도', slot: 'shoes', v: [4, 8, 12, 16] },
];
const SPECIAL_CHANCE = 0.35;   // 옵션이 있는 장비가 부위 전용 옵션을 하나 가질 확률 (신화는 반드시)

// 소비/기타 아이템
const CONSUMABLES = {
  hp_s: { name: '작은 HP 물약', icon: '🧃', color: '#ff6b6b', price: 20, use: { hp: 150 }, desc: 'HP 150 회복' },
  hp_m: { name: '중간 HP 물약', icon: '🍷', color: '#ff3b5c', price: 55, use: { hp: 450 }, desc: 'HP 450 회복' },
  hp_l: { name: '큰 HP 물약', icon: '❤️‍🔥', color: '#ff2050', price: 160, use: { hp: 300, hpPct: 0.15 }, desc: 'HP 300 + 최대 HP의 15% 회복' },   // v0.51.1: 후반용 (고정 회복량은 후반에 너무 작음)
  mp_s: { name: '작은 MP 물약', icon: '🫐', color: '#5c9dff', price: 25, use: { mp: 80 }, desc: 'MP 80 회복' },
  mp_m: { name: '중간 MP 물약', icon: '🧪', color: '#3b6dff', price: 70, use: { mp: 240 }, desc: 'MP 240 회복' },
  // v0.57: 상급 물약 — 제작 · v0.72: Lv 100 이상 몬스터도 떨어뜨림 (일반 상점에는 없음)
  hp_x: { name: '상급 HP 물약', icon: '💖', color: '#ff2f7a', price: 300, use: { hp: 600, hpPct: 0.25 }, desc: 'HP 600 + 최대 HP의 25% 회복 (제작 · Lv 100 이상 몬스터)' },
  mp_x: { name: '상급 MP 물약', icon: '💠', color: '#2f8bff', price: 300, use: { mp: 300, mpPct: 0.25 }, desc: 'MP 300 + 최대 MP의 25% 회복 (제작 · Lv 100 이상 몬스터)' },
  ap_e: { name: '능력의 비약', icon: '🌟', color: '#ffd84d', price: 0, use: { ap: 1 }, desc: 'AP(능력치 포인트) +1' },
  sp_e: { name: '기술의 비약', icon: '💠', color: '#6df0ff', price: 0, use: { sp: 1 }, desc: 'SP(스킬 포인트) +1' },
  recall: { name: '귀환 스크롤', icon: '📜', color: '#f5e6b8', price: 50, use: { recall: 1 }, desc: '지금 있는 막의 마을로 돌아간다' },
  jobscroll: { name: '전직 스크롤', icon: '📘', color: '#9ad0ff', price: 0, use: { job: 1 }, desc: '1차 직업을 자유롭게 다시 고른다. AP·SP 초기화 (Lv10 이상). 2차 직업이었다면 1차로 돌아가며, 전직 교관 레아에게서 2차 전직을 다시 받을 수 있다' },
  stone: { name: '강화석', icon: '💎', color: '#9ff', price: 150, mat: true, desc: '장비 강화 재료' },
  elixir: { name: '엘릭서', icon: '⚗️', color: '#ffb347', price: 0, use: { hpP: 0.5, mpP: 0.5 }, desc: 'HP · MP 를 각각 최대치의 50% 만큼 동시에 회복' },
  dust: { name: '축복의 가루', icon: '✨', color: '#fff3a0', price: 0, mat: true, desc: '+11 이상 강화 실패 시 단계 하락을 막는다' },
  // v0.47 캐시상점 상품 (정식 출시 전까지는 골드로 판매)
  apsp_reset: { name: 'AP / SP 초기화권', icon: '♻️', color: '#7dffb0', price: 0, cash: true, use: { apsp: 1 }, desc: '직업은 그대로 두고 AP · SP 를 모두 되돌려 받는다(패시브 스킬북으로 익힌 상한은 그대로).' },
  opt_rand: { name: '장비 옵션 변경권 (랜덤)', icon: '🎲', color: '#9ad0ff', price: 0, cash: true, use: { optRand: 1 }, desc: '장비 하나의 옵션을 모두 새로 굴린다(옵션 개수 · 등급도 새로).' },
  opt_pick: { name: '장비 옵션 변경권 (선택)', icon: '🎯', color: '#ffb36b', price: 0, cash: true, use: { optPick: 1 }, desc: '장비 하나의 옵션 한 줄을 원하는 옵션으로 바꾼다(그 줄의 등급은 그대로).' },
  enh5: { name: '+5 강화 주문서', icon: '⚒️', color: '#ffd84d', price: 0, cash: true, use: { enh5: 1 }, desc: '0강 장비 하나를 바로 +5 로 만든다. 0강인 장비에만 쓸 수 있다.' },
  wconv: { name: '무기 변환권', icon: '🔁', color: '#ffd84d', price: 0, use: { wconv: 1 }, desc: '영웅 등급 이상 무기 하나를 지금 직업이 쓰는 무기로 바꾼다. 레벨 · 등급 · 강화 단계는 그대로, 옵션 중 2종은 무조건 지금 직업의 주스탯 · 부스탯 옵션(중급 등급)으로 바뀐다 (전직 스크롤로 직업을 바꾸면 받음)' },
};
// v0.47 캐시상점 (정식 출시 전까지는 골드로 대체) · 임시 쿠폰
const CASH_SHOP = [{ id: 'apsp_reset', gold: 100000 }, { id: 'opt_rand', gold: 30000 }, { id: 'opt_pick', gold: 150000 }, { id: 'enh5', gold: 200000 }];
const COUPONS = {
  HCWELCOME: { name: '환영 쿠폰', gold: 50000, items: [['elixir', 100]] },
  HCTESTER: { name: '테스터 쿠폰', gold: 50000, items: [['elixir', 100], ['jobscroll', 16]] },
};
// v0.42 지역 귀환서: 각 막 마을 상점에서만 판다. 어느 막에서 써도 그 막의 마을로 바로 이동
// v0.73 막 특산품(버프 아이템): 그 막 마을 상점에서 팔고, 연금 가루로 어디서든 제작. fx 는 pfx 키(비율)
const BUFF_ITEM_MAX = 2;   // 동시에 걸 수 있는 가짓수
const BUFF_ITEMS = {
  bf_mid: { hub: 'town', lv: 1, pow: 15, name: '새싹 마을 꿀빵', icon: '🍞', color: '#ffd98a', price: 300, dur: 120, fx: { hpP: 0.1 }, txt: '최대 HP +10%' },
  bf_alf: { hub: 'alfhub', lv: 11, pow: 20, name: '빛꽃 이슬', icon: '🌼', color: '#c8ffb0', price: 600, dur: 90, fx: { regen: 0.008, mpRegen: 0.008 }, txt: 'HP · MP 를 매초 최대치의 0.8%씩 더 회복' },
  bf_sva: { hub: 'svhub', lv: 25, pow: 30, name: '드베르그 쇳가루 연고', icon: '🛡️', color: '#c9b08a', price: 1200, dur: 90, fx: { physCut: 0.2 }, txt: '받는 물리 피해 -20%' },
  bf_jot: { hub: 'jthub', lv: 40, pow: 40, name: '거인의 고깃국', icon: '🍲', color: '#ffb48a', price: 2000, dur: 90, fx: { atkP: 0.1, matkP: 0.1 }, txt: '물리 · 마법 공격력 +10%' },
  bf_van: { hub: 'vnhub', lv: 55, pow: 50, name: '황금 보리빵', icon: '🥖', color: '#ffe27a', price: 3000, dur: 120, fx: { goldP: 0.25 }, txt: '골드 획득 +25%' },
  bf_mus: { hub: 'mshub', lv: 68, pow: 60, name: '불씨막이 물약', icon: '🔥', color: '#ff9a5a', price: 4000, dur: 90, fx: { magCut: 0.2 }, txt: '받는 마법 피해 -20%' },
  bf_nif: { hub: 'nfhub', lv: 80, pow: 70, name: '서리 바람 병', icon: '🌬️', color: '#a8e6ff', price: 5000, dur: 60, fx: { mspd: 0.25 }, txt: '이동 속도 +25%' },
  bf_hel: { hub: 'hlhub', lv: 90, pow: 80, name: '망자의 등불 기름', icon: '🪔', color: '#b9a8ff', price: 6000, dur: 90, fx: { bossDmg: 0.12 }, txt: '보스 · 네임드에게 주는 피해 +12%' },
};
const RECALL_HUBS = { town: '새싹 마을', alfhub: '요정 마을 리오스', svhub: '니다벨리르', jthub: '스림헤임', vnhub: '노아툰', mshub: '엘드보르', nfhub: '엘리바가르 나루', hlhub: '헬그린드' };
const RECALL_ACT = { town: '서막', alfhub: '1막', svhub: '2막', jthub: '3막', vnhub: '4막', mshub: '5막', nfhub: '6막', hlhub: '종막' };
for (const id in BUFF_ITEMS) { const b = BUFF_ITEMS[id]; CONSUMABLES[id] = { name: b.name, icon: b.icon, color: b.color, price: b.price, sell: 20, use: { buff: id }, desc: `${b.dur}초 동안 ${b.txt} (${BUFF_ITEM_MAX}가지까지 함께)` }; }
for (const h in RECALL_HUBS) CONSUMABLES['rc_' + h] = { name: `${RECALL_HUBS[h]} 귀환서`, icon: '🗺️', color: '#ffe9a8', price: 120, use: { recallTo: h }, desc: `[${RECALL_ACT[h]}] 어디서든 ${RECALL_HUBS[h]}(으)로 바로 돌아간다 (${RECALL_HUBS[h]} 상점에서만 판매)` };
// 직업별 주스탯 · 부스탯 (AP 자동 분배 비율이 가장 큰 두 능력치, 같으면 공격 능력치 STR/INT 우선)
function clsStats(cls) {
  const c = CLASSES[cls] || CLASSES.beginner, keys = ['str', 'dex', 'int', 'luk'], a = c.auto.slice(0, 4);
  const pri = c.type === 'mag' ? 'int' : 'str';
  const order = keys.map((k, i) => ({ k, w: a[i], p: k === pri ? 1 : 0, i })).sort((x, y) => y.w - x.w || y.p - x.p || x.i - y.i);
  return [order[0].k, order[1].k];
}
// v0.31 패시브 스킬북: pb_<스킬>_<등급>. 고급(1)은 퀘스트 보상(평정심) 전용, 몬스터는 희귀(2) · 영웅(3) · 전설(4)
const PBOOK_PRICE = { 1: 100, 2: 400, 3: 1500, 4: 5000 };
for (const id in PASSIVES) for (const g of PASSIVES[id].grades) {
  const P_ = PASSIVES[id];
  CONSUMABLES[`pb_${id}_${g}`] = { grade: g, name: `[${RARITY[g].name}] 패시브 스킬북: ${P_.name}`, icon: '📕', color: RARITY[g].color, price: PBOOK_PRICE[g], book: true, use: { pbook: { skill: id, cap: PBOOK_CAP[g] } }, desc: `${P_.cls === 'all' ? '모든 직업' : CLASSES[P_.cls].name} 패시브 「${P_.name}」을(를) 익힌다. SP 투자 상한 ${PBOOK_CAP[g]} — ${P_.desc.replace('{v}', '…')}` };
}
const LOOT = {
  jelly: { name: '말랑이 젤리', icon: '🟢', price: 3 },
  pjelly: { name: '분홍 젤리', icon: '🩷', price: 5 },
  fang: { name: '들개 이빨', icon: '🦷', price: 8 },
  spore: { name: '버섯 포자', icon: '🍄', price: 9 },
  earring: { name: '고블린 귀고리', icon: '🔸', price: 14 },
  gear: { name: '녹슨 톱니', icon: '⚙️', price: 6, quest: true },
  wing: { name: '박쥐 날개', icon: '🦇', price: 16 },
  moss: { name: '반짝 이끼', icon: '🌿', price: 18 },
  pebble: { name: '골렘 조약돌', icon: '🪨', price: 20 },
  flag: { name: '고블린 깃발', icon: '🚩', price: 0, quest: true, special: true },
  ribbon: { name: '미나의 리본', icon: '🎀', price: 0, quest: true, special: true },
  crown: { name: '오딘의 룬 조각', icon: '🔷', price: 0, quest: true, special: true },
  // 1막 알프헤임
  petal: { name: '빛꽃 꽃잎', icon: '🌸', price: 26 },
  wingdust: { name: '빛나비 인분', icon: '✨', price: 28 },
  horn: { name: '수정 뿔 조각', icon: '💎', price: 34 },
  thorn: { name: '단단한 가시', icon: '🌵', price: 36 },
  shadowdust: { name: '그림자 가루', icon: '🌑', price: 40 },
  song: { name: '요정의 노래 조각', icon: '🎵', price: 0, quest: true, special: true },
  // v0.23 분해 재료
  alpow: { name: '연금 가루', icon: '⚱️', price: 2, mat: true, desc: '몬스터 전리품을 분해해 얻는 가루. 제작 창(N)에서 물약 · 귀환 스크롤 · 강화석 · 막 특산품을 만든다. 하드 회차부터는 몬스터가 직접 떨어뜨리기도 한다.' },
  shard: { name: '장비 파편', icon: '🔩', price: 6, mat: true, desc: '장비를 분해해서 얻는 재료. 대장간에서 강화석 1개로 바꿀 수 있다 (노말 10개 · 하드 20개 · 나이트메어 35개 · 헬 50개)' },
  rune: { name: '오딘의 룬 조각 (알프헤임)', icon: '🔶', price: 0, quest: true, special: true },
  // v0.32 2막 스바르트알프헤임
  charcoal: { name: '숯 젤리 조각', icon: '⚫', price: 44 },
  emberwing: { name: '불티 박쥐 날개', icon: '🦇', price: 46 },
  bronzegear: { name: '청동 톱니', icon: '⚙️', price: 0, quest: true, special: true },
  shell: { name: '쇠빛 갑충 등껍질', icon: '🪲', price: 54 },
  lavascale: { name: '용암 비늘', icon: '🔥', price: 58 },
  cursedcoin: { name: '저주받은 금화', icon: '🪙', price: 0, quest: true, special: true },
  helmshard: { name: '불꽃 투구 조각', icon: '⛑️', price: 62 },
  redrune: { name: '붉은 룬 조각', icon: '🟥', price: 30, mat: true, desc: '드베르그의 룬이 새겨진 돌 조각. 2막을 끝낸 뒤 명장 에이트리에게 가져가면 장신구에 룬을 새길 수 있다' },
  rune2: { name: '오딘의 룬 조각 (스바르트알프헤임)', icon: '🔶', price: 0, quest: true, special: true },
  // v0.35 3막 요툰헤임
  snowjelly: { name: '눈 젤리', icon: '⚪', price: 70 },
  wolffang: { name: '서리 늑대 송곳니', icon: '🦷', price: 74 },
  wispcrystal: { name: '얼음 정령 결정', icon: '💠', price: 78 },
  goathorn: { name: '산양 뿔', icon: '🐐', price: 0, quest: true, special: true },
  trollhide: { name: '이끼 낀 트롤 가죽', icon: '🟫', price: 84 },
  giantbone: { name: '거인의 뼛조각', icon: '🦴', price: 90 },
  wyvernscale: { name: '와이번 얼음 비늘', icon: '❄️', price: 96 },
  frostrune: { name: '푸른 서리 룬 조각', icon: '🟦', price: 40, mat: true, desc: '서리 거인의 룬이 새겨진 얼음 조각. 거인들이 「매번 같은 날」을 기억하는 데 썼다고 한다 (3막 룬 부여 재료 — 다음 업데이트)' },
  rune3: { name: '오딘의 룬 조각 (요툰헤임)', icon: '🔶', price: 0, quest: true, special: true },
  // v0.40 4막 바나헤임
  barleyear: { name: '황금 보리 이삭', icon: '🌾', price: 104 },
  boarbristle: { name: '황금 멧돼지 털', icon: '🐗', price: 110 },
  honeydrop: { name: '꽃가루 요정의 꿀 방울', icon: '🍯', price: 116 },
  vanirscroll: { name: '바니르 룬 두루마리', icon: '📜', price: 122 },
  selkiehide: { name: '셀키 가죽', icon: '🦭', price: 128 },
  ravenfeather: { name: '까마귀 깃털', icon: '🪶', price: 128 },
  spearshard: { name: '발키리 창날 조각', icon: '🗡️', price: 136 },
  greenrune: { name: '초록 바니르 룬 조각', icon: '🟩', price: 50, mat: true, desc: '바니르의 풍요 룬이 새겨진 초록 돌 조각. 프레이야의 정원에서 자란다고 한다 (4막 룬 부여 재료 — 다음 업데이트)' },
  rune4: { name: '오딘의 룬 조각 (바나헤임)', icon: '🔶', price: 0, quest: true, special: true },
  // v0.41 5막 무스펠헤임
  magmacore: { name: '용암 젤리 핵', icon: '🟠', price: 142 },
  flamefang: { name: '불꽃 송곳니', icon: '🦷', price: 148 },
  obsidianshard: { name: '흑요석 조각', icon: '⬛', price: 154 },
  spiritember: { name: '화염 정령의 불씨', icon: '🔥', price: 160 },
  firefeather: { name: '불새 깃털', icon: '🪶', price: 166 },
  muspelhelm: { name: '무스펠 전사 투구 조각', icon: '⛑️', price: 172 },
  serpentscale: { name: '용암 뱀 비늘', icon: '🐍', price: 178 },
  orangerune: { name: '주황 불꽃 룬 조각', icon: '🟧', price: 60, mat: true, desc: '무스펠의 불꽃 룬이 새겨진 주황 돌 조각. 수르트의 검이 흘린 불티가 식어 생겼다고 한다 (5막 룬 부여 재료 — 다음 업데이트)' },
  rune5: { name: '오딘의 룬 조각 (무스펠헤임)', icon: '🔶', price: 0, quest: true, special: true },
  // v0.43 6막 니플헤임
  frostcore: { name: '서리 젤리 핵', icon: '🔵', price: 184 },
  frostscale: { name: '서리 뱀 비늘', icon: '🐍', price: 190 },
  iciclecrystal: { name: '얼음 송곳 결정', icon: '💎', price: 196 },
  bonearrow: { name: '안개 사냥꾼의 뼈 화살촉', icon: '🦴', price: 202 },
  icehorn: { name: '안개 거인의 얼음 뿔', icon: '🦣', price: 214 },
  rustyhelm: { name: '망령 전사의 녹슨 투구', icon: '⛑️', price: 208 },
  crowfeather: { name: '얼음 까마귀 깃털', icon: '🪶', price: 220 },
  lampglass: { name: '등불 유리 조각', icon: '🏮', price: 0, quest: true, desc: '얼음 까마귀가 반짝이는 것을 좋아해 물어 간 등불 유리 조각. 시그니의 등불에서 떨어져 나왔다.' },
  mistrune: { name: '은빛 안개 룬 조각', icon: '⬜', price: 70, mat: true, desc: '니플헤임의 안개 룬이 새겨진 은빛 얼음 조각. 니드호그가 갉아 낸 실 부스러기가 얼어 생겼다고 한다 (6막 룬 부여 재료 — 다음 업데이트)' },
  rune6: { name: '오딘의 룬 조각 (니플헤임)', icon: '🔶', price: 0, quest: true, special: true },
  // v0.49 종막 헬헤임
  hlhelm: { name: '해골 창병의 녹슨 투구 조각', icon: '⛑️', price: 226 },
  hlchain: { name: '끊어진 쇠사슬 고리', icon: '🔗', price: 232 },
  halffeather: { name: '반쪽 깃털', icon: '🪶', price: 238, desc: '검은 망령이 품고 다니는 까마귀 깃털 반쪽. 찢긴 자리가 매번 똑같다.' },
  deadnail: { name: '망자의 손톱', icon: '🦴', price: 244, desc: '나글파르의 선원들이 지닌 망자의 손톱. 배는 이 손톱으로 지어진다.' },
  bladescale: { name: '칼날 비늘', icon: '🗡️', price: 250 },
  helplate: { name: '헬의 기사 갑옷 조각', icon: '🛡️', price: 262 },
  h_namemark: { name: '네임드의 각인', icon: '🔱', price: 50, desc: '하드 회차 스토리의 네임드가 쓰러지며 남긴 운명의 흔적. 60개를 모으면 영웅 등급 공용 패시브 스킬북을 제작할 수 있다. (하드 스토리 네임드에게서만 · 5막부터 2개씩)' },
  soulorb: { name: '영혼불 구슬', icon: '🔮', price: 256, desc: '망각의 영혼불이 남긴 푸른 구슬. 들여다보면 누군가의 얼굴이 떠올랐다가 지워진다.' },
  namepiece: { name: '이름 조각', icon: '📜', price: 0, quest: true, desc: '망각의 영혼불이 삼킨 이름의 한 조각. 발드르의 「이름 없는 무덤」 비석에 되돌려 줄 수 있다.' },
  memshard: { name: '기억 조각', icon: '🧵', price: 0, special: true, desc: '지난 루프와 다른 선택을 한 순간이 굳어 생긴 금빛 조각. 모을수록 베틀이 너를 쉽게 되감지 못한다.' },   // v0.52 하드
  crackrune: { name: '금이 간 오딘의 룬', icon: '💠', price: 0, special: true, desc: '노말 루프에서 얻은 룬과 같은 문양이지만 한가운데 금이 갔다. 금 사이로 아주 가는 금빛 실이 아스가르드 쪽으로 뻗어 있다.' },
  rune7: { name: '오딘의 룬 조각 (헬헤임)', icon: '🔶', price: 0, quest: true, special: true, desc: '금빛과 검은빛이 반씩 섞인 일곱 번째 룬. 손에 쥐면 바람 소리 대신 베틀 소리가 들린다.' },
};
// v0.36: 소비 · 기타 아이템 등급 (RARITY 번호 · 0 일반 ~ 4 전설). 게임 진행에 중요할수록 높게. 표기 없는 전리품은 일반
const ITEM_GRADE = {
  hp_x: 3, mp_x: 3, h_namemark: 3, hp_s: 0, mp_s: 0, recall: 0, rc_town: 1, rc_alfhub: 1, rc_svhub: 1, rc_jthub: 1, rc_vnhub: 1, rc_mshub: 1, wconv: 3, hp_m: 1, hp_l: 2, mp_m: 1, shard: 1,
  stone: 2, jobscroll: 3, elixir: 3, redrune: 3, frostrune: 3, greenrune: 3, orangerune: 3, mistrune: 3, rc_nfhub: 1, rc_hlhub: 1,
  dust: 4, ap_e: 4, sp_e: 4, crown: 4, rune: 4, rune2: 4, rune3: 4, rune4: 4, rune5: 4, rune6: 4, rune7: 4, namepiece: 2,
};
for (const k in ITEM_GRADE) { const o = CONSUMABLES[k] || LOOT[k]; if (o) o.grade = ITEM_GRADE[k]; }
function itemGrade(e) { if (e.kind === 'equip' || e.slot) return e.rarity || 0; const o = CONSUMABLES[e.id] || LOOT[e.id]; return o && o.grade != null ? o.grade : 0; }
function hasGrade(e) { if (e.kind === 'equip' || e.slot) return true; const o = CONSUMABLES[e.id] || LOOT[e.id]; return !!(o && o.grade != null); }
// v0.25: 원화 아이콘 (media/icons/<키>.webp — art/cut_icons.py · art/cut_skills.py). 목록에 없으면 이모지로 대신함
const ICON_ART = new Set(["bf_mid", "bf_alf", "bf_sva", "bf_jot", "bf_van", "bf_mus", "bf_nif", "bf_hel", "alpow", "nm_loompiece", "my_weapon", "my_helm", "my_shoulder", "my_top", "my_bottom", "my_glove", "my_shoes", "my_neck", "my_ring", "my_earring", "my_bracelet", "my_emblem", "as_midgard", "as_alfheim", "as_svartalf", "as_jotunheim", "as_vanaheim", "as_muspel", "as_niflheim", "as_helheim", "ag_feather", "ag_shield", "ag_bifrost", "ag_gjallar", "ag_runestone", "ag_wheat", "ag_thread", "ag_rune8", "hp_x", "mp_x", "h_namemark", "memshard", "crackrune", "loopseal", "hermodfeather", "songlight", "ivaldihelm", "alphafang", "goldtear", "rune2", "rune3", "rune4", "rune5", "rune6", "hp_l", "wconv", "lampglass", "namepiece", "hlhelm", "hlchain", "soulorb", "deadnail", "bladescale", "helplate", "halffeather", "rune7", "apsp_reset", "opt_rand", "opt_pick", "enh5", "sk_kn_smite", "sk_kn_bash", "sk_c_tough", "sk_c_fortune", "sk_w_p_might", "sk_w_p_wall", "sk_w_p_rage", "sk_w_p_heavy", "sk_w_p_veteran", "sk_m_p_arcane", "sk_m_p_mind", "sk_m_p_thrift", "sk_m_p_ward", "sk_m_p_crit", "sk_a_p_blade", "sk_a_p_ambush", "sk_a_p_swift", "sk_a_p_finish", "sk_a_p_dodge", "sk_r_p_draw", "sk_r_p_quick", "sk_r_p_hunt", "sk_r_p_keen", "sk_r_p_light", "sk_f_p_iron", "sk_f_p_breath", "sk_f_p_close", "sk_f_p_guard", "sk_f_p_spirit", "sk_gs_p_cleave", "sk_gs_p_weight", "sk_gs_p_steady", "sk_gs_p_break", "sk_gs_p_titan", "sk_sb_p_rune", "sk_sb_p_edge", "sk_sb_p_drain", "sk_sb_p_flow", "sk_sb_p_dark", "sk_kn_p_shield", "sk_kn_p_honor", "sk_kn_p_bulwark", "sk_kn_p_rally", "sk_kn_p_lance", "sk_el_p_fire", "sk_el_p_ice", "sk_el_p_storm", "sk_el_p_surge", "sk_el_p_core", "sk_su_p_pact", "sk_su_p_soul", "sk_su_p_guard", "sk_su_p_call", "sk_su_p_harmony", "sk_th_p_quick", "sk_th_p_lucky", "sk_th_p_pick", "sk_th_p_slip", "sk_th_p_dirty", "sk_as_p_dark", "sk_as_p_poison", "sk_as_p_veil", "sk_as_p_bleed", "sk_as_p_hunt", "sk_rg_p_far", "sk_rg_p_nature", "sk_rg_p_volley", "sk_rg_p_track", "sk_rg_p_eagle", "sk_gn_p_aim", "sk_gn_p_reload", "sk_gn_p_bullet", "sk_gn_p_roll", "sk_gn_p_far", "sk_hg_p_barrel", "sk_hg_p_armor", "sk_hg_p_ammo", "sk_hg_p_siege", "sk_hg_p_bulk", "sk_br_p_combo", "sk_br_p_knuckle", "sk_br_p_spirit", "sk_nj_p_mist", "sk_nj_p_step", "sk_nj_p_fire", "sk_nj_p_kill", "frostcore", "frostscale", "iciclecrystal", "bonearrow", "icehorn", "rustyhelm", "crowfeather", "mistrune", "sk_c_might", "sk_c_arcana", "sk_c_guard", "sk_c_focus", "sk_c_haste", "sk_c_vamp", "sk_c_mind", "sk_c_herb", "sk_br_p_chin", "sk_br_p_heal", "sk_mk_p_calm", "sk_mk_p_palm", "sk_mk_p_body", "sk_mk_p_qi", "sk_mk_p_light", "sk_nj_p_blade", "magmacore", "flamefang", "obsidianshard", "spiritember", "firefeather", "muspelhelm", "serpentscale", "orangerune", "barleyear", "boarbristle", "honeydrop", "vanirscroll", "selkiehide", "ravenfeather", "spearshard", "greenrune", "sk_sb_thrust", "sk_sb_wave", "sk_sb_awaken", "sk_kn_guard", "sk_kn_counter", "sk_kn_aura_war", "sk_kn_aura_iron", "sk_kn_aura_life", "sk_kn_p_vow", "sk_sb_p_hunger", "sk_hg_p_plate", "sk_nj_p_shadow", "sk_el_flame", "sk_el_icelance", "sk_el_bolt", "sk_su_salamander", "sk_su_pact", "sk_su_tele", "sk_hg_gatling", "sk_hg_rocket", "sk_hg_flame", "sk_nj_shuriken", "sk_nj_clone", "sk_nj_fire", "snowjelly", "wolffang", "wispcrystal", "goathorn", "trollhide", "giantbone", "wyvernscale", "frostrune", "ap_e", "bronzegear", "charcoal", "crown", "cursedcoin", "dust", "earring", "elixir", "emberwing", "fang", "flag", "gear", "gold", "helmshard", "horn", "hp_m", "hp_s", "jelly", "jobscroll", "lavascale", "moss", "mp_m", "mp_s", "pbook", "pebble", "pendant", "petal", "pjelly", "recall", "redrune", "ribbon", "rune", "s_bottom", "s_bracelet", "s_earring", "s_emblem", "s_glove", "s_helm", "s_neck", "s_ring", "s_shoes", "s_shoulder", "s_top", "shadowdust", "shard", "shell", "sk_a_blink", "sk_a_fan", "sk_a_p_shadow", "sk_a_p_vital", "sk_a_poison", "sk_a_stab", "sk_as_mark", "sk_as_p_exec", "sk_as_shadow", "sk_as_veil", "sk_b_heal", "sk_b_power", "sk_bk_leap", "sk_bk_p_blood", "sk_bk_rage", "sk_bk_rend", "sk_br_barrage", "sk_br_p_iron", "sk_br_rush", "sk_br_spirit", "sk_c_hunter", "sk_c_keen", "sk_c_learn", "sk_c_regen", "sk_c_slayer", "sk_c_swift", "sk_c_vigor", "sk_c_wisdom", "sk_calm", "sk_dash", "sk_el_blizzard", "sk_el_meteor", "sk_el_p_amp", "sk_el_storm", "sk_f_combo", "sk_f_kick", "sk_f_p_body", "sk_f_p_flow", "sk_f_qi", "sk_f_wave", "sk_gn_grenade", "sk_gn_p_powder", "sk_gn_shotgun", "sk_gn_snipe", "sk_gs_cleave", "sk_gs_guard", "sk_gs_p_giant", "sk_gs_quake", "sk_m_chain", "sk_m_fire", "sk_m_nova", "sk_m_p_flow", "sk_m_p_focus", "sk_m_shield", "sk_mk_bell", "sk_mk_p_inner", "sk_mk_palm", "sk_mk_zen", "sk_r_hawk", "sk_r_multi", "sk_r_p_eagle", "sk_r_p_range", "sk_r_pierce", "sk_r_rain", "sk_rg_p_wind", "sk_rg_storm", "sk_rg_trap", "sk_rg_volley", "sk_su_golem", "sk_su_p_bond", "sk_su_wisp", "sk_su_wolf", "sk_th_flurry", "sk_th_luck", "sk_th_p_greed", "sk_th_smoke", "sk_w_charge", "sk_w_cry", "sk_w_p_fury", "sk_w_p_iron", "sk_w_smash", "sk_w_whirl", "song", "sp_e", "spore", "stone", "thorn", "w_bow", "w_dagger", "w_knuckle", "w_staff", "w_sword", "wing", "wingdust", "sk_bz_flurry", "sk_bz_leap", "sk_bz_rage", "sk_bz_price", "sk_bz_massacre", "id_berserk", "sk_bz_p_thirst", "sk_ds_hammer", "sk_ds_fissure", "sk_ds_whirl", "sk_ds_weight", "sk_ds_mjolnir", "id_destroyer", "sk_ds_p_ground", "sk_dk_wave", "sk_dk_heart", "sk_dk_pact", "sk_dk_burst", "sk_dk_shadow", "id_demonkn", "sk_dk_p_hunger", "sk_vg_combo", "sk_vg_charge", "sk_vg_throw", "sk_vg_one", "sk_vg_rain", "id_vanguard", "sk_vg_p_long", "sk_lc_master", "sk_lc_riposte", "sk_lc_shield", "sk_lc_push", "sk_lc_aegis", "id_lancer", "sk_lc_p_repay", "sk_pl_strike", "sk_pl_judge", "sk_pl_immortal", "sk_pl_conse", "sk_pl_miracle", "id_paladin", "sk_pl_p_faith", "sk_lc_charge", "sk_sc_rain", "sk_sc_army", "sk_sc_iceage", "sk_sc_net", "sk_sc_end", "id_sorceress", "sk_sc_p_sky", "sk_bm_flurry", "sk_bm_flash", "sk_bm_saw", "sk_bm_armor", "sk_bm_sing", "id_battlemage", "sk_bm_p_near", "sk_nc_arrow", "sk_nc_raise", "sk_nc_corpse", "sk_nc_wall", "sk_nc_gate", "id_necromancer", "sk_nc_p_friend", "sk_cv_fist", "sk_cv_rush", "sk_cv_heart", "sk_cv_trio", "sk_cv_one", "id_converge", "sk_cv_p_bond", "sk_se_wind", "sk_se_gale", "sk_se_path", "sk_se_hawk", "sk_se_far", "id_sharpeye", "sk_se_p_run", "sk_de_rapid", "sk_de_vital", "sk_de_back", "sk_de_breath", "sk_de_last", "id_deadeye", "sk_de_p_eye", "sk_wm_rifle", "sk_wm_pistol", "sk_wm_shotgun", "sk_wm_melee", "sk_wm_open", "id_weaponmaster", "sk_wm_p_master", "sk_sf_shot", "sk_sf_twin", "sk_sf_burst", "sk_sf_scope", "sk_sf_dragon", "id_spitfire", "sk_sf_p_study", "sk_mc_gat", "sk_mc_span", "sk_mc_rocket", "sk_mc_wall", "sk_mc_titan", "id_mechanic", "sk_mc_p_fix", "sk_ln_gren", "sk_ln_barrage", "sk_ln_burn", "sk_ln_stand", "sk_ln_end", "id_launcher", "sk_ln_p_sink", "sk_sr_claw", "sk_sr_pounce", "sk_sr_roar", "sk_sr_scent", "sk_sr_asura", "id_asura", "sk_sr_p_hunger", "sk_df_fire", "sk_df_volt", "sk_df_nova", "sk_df_guts", "sk_df_dragon", "id_dualfist", "sk_df_p_heavy", "sk_if_jab", "sk_if_body", "sk_if_cross", "sk_if_bell", "sk_if_last", "id_infighter", "sk_if_p_heart", "sk_vj_fist", "sk_vj_arhat", "sk_vj_repel", "sk_vj_calm", "sk_vj_hands", "id_vajra", "sk_vj_p_breath", "sk_kg_tri", "sk_kg_stand", "sk_kg_cross", "sk_kg_mirage", "sk_kg_night", "id_kagemusha", "sk_kg_p_self", "sk_ip_fire", "sk_ip_water", "sk_ip_volt", "sk_ip_quick", "sk_ip_genesis", "id_sealmaster", "sk_ip_p_memory", "sk_ph_dance", "sk_ph_steal", "sk_ph_bait", "sk_ph_vanish", "sk_ph_night", "id_phantom", "sk_ph_p_hand", "sk_gb_coin", "sk_gb_double", "sk_gb_swap", "sk_gb_luck", "sk_gb_allin", "id_gambler", "sk_gb_p_eye", "sk_rp_reap", "sk_rp_exec", "sk_rp_hook", "sk_rp_omen", "sk_rp_bell", "id_reaper", "sk_rp_p_hand", "sk_vn_fang", "sk_vn_mist", "sk_vn_rot", "sk_vn_blood", "sk_vn_breath", "id_venom", "sk_vn_p_master", "od_majesty", "od_majesty2", "od_bleed", "od_blind", "od_bent", "od_silver", "od_lance", "od_eye"]);
function itemIconKey(e) { if (e.myth && e.slot) return 'my_' + e.slot;   /* v0.58.1 신화 아이콘 (icon-M1) */ if (e.id && /^a(shard|recipe)_\d$/.test(e.id) && typeof ACT_SET !== 'undefined') return 'as_' + ACT_SET[+e.id.slice(-1)];   /* 고대 파편 · 제작서 = 세트 문장 */ if (e.id && /^pb_/.test(e.id)) return 'pbook'; if (e.id && /^rc_/.test(e.id)) return 'recall'; if (e.kind === 'equip' || e.slot) return e.slot === 'neck' && e.name === PENDANT_NAME ? 'pendant' : e.slot === 'weapon' ? 'w_' + e.wtype : 's_' + e.slot; return e.id; }
function itemEmoji(e) { if (e.kind === 'equip' || e.slot) return e.slot === 'weapon' ? WEAPON_TYPES[e.wtype].icon : SLOT_ICON[e.slot]; const d = CONSUMABLES[e.id] || LOOT[e.id]; return d ? d.icon : '❔'; }
function icoImg(key, emoji, cls) { return ICON_ART.has(key) ? `<img class="ico${cls ? ' ' + cls : ''}" src="media/icons/${key}.webp" alt="" draggable="false">` : emoji; }
function itemIco(e) { return icoImg(itemIconKey(e), itemEmoji(e)); }
function skillIco(id) { const s = SKILLS[id]; return s ? icoImg('sk_' + id, s.icon, 'sk') : ''; }

// v0.29 제작: 재료(v0.73부터 연금 가루) + 골드 → 결과물. cat: potion(물약) · scroll(주문서) · book(스킬북 — 나중에 희귀 스킬은 제작으로만 얻음)
const CRAFT_CATS = [['potion', '🧪 물약'], ['buff', '🍲 특산품'], ['scroll', '📜 주문서'], ['mat', '💎 재료'], ['book', '📕 스킬북']];
// v0.73 간소화: 재료는 연금 가루(alpow) 하나. 전리품 분해 = 판매가 15 G 당 1개(최소 1 · 최대 30) → 제작 비용(가루 × 15 G + 골드) ≈ 상점가의 60~70%
const POW_PER_GOLD = 15, POW_MAX = 30;
const POW_DROP = [[250, 15], [180, 10], [100, 5]];   // Lv 100 이상 몬스터: 전리품을 떨어뜨릴 때 가루도 함께 (회차 서막에서도 후반 막만큼 모이게)
const REWARD_POTION = { hp: ['hp_l', 'hp_x', 'hp_x'], mp: ['mp_x', 'mp_x', 'mp_x'] };   // 퀘스트 보상 물약의 최소 등급 [하드, 나이트메어, 헬]
// 엘릭서는 특전 아이템이라 제작 목록에서 뺐다
const RECIPES = [
  { id: 'c_hp_s', cat: 'potion', out: 'hp_s', n: 3, need: { alpow: 2 }, gold: 10 },
  { id: 'c_hp_m', cat: 'potion', out: 'hp_m', n: 3, need: { alpow: 5 }, gold: 25, lv: 8 },
  { id: 'c_hp_l', cat: 'potion', out: 'hp_l', n: 3, need: { alpow: 15 }, gold: 80, lv: 50 },
  { id: 'c_hp_x', cat: 'potion', out: 'hp_x', n: 3, need: { alpow: 22 }, gold: 300, lv: 85 },
  { id: 'c_mp_s', cat: 'potion', out: 'mp_s', n: 3, need: { alpow: 2 }, gold: 15 },
  { id: 'c_mp_m', cat: 'potion', out: 'mp_m', n: 3, need: { alpow: 7 }, gold: 30, lv: 8 },
  { id: 'c_mp_x', cat: 'potion', out: 'mp_x', n: 3, need: { alpow: 22 }, gold: 300, lv: 85 },
  { id: 'c_recall', cat: 'scroll', out: 'recall', n: 3, need: { alpow: 5 }, gold: 20 },
  { id: 'c_stone', cat: 'mat', out: 'stone', n: 2, need: { alpow: 12, shard: 3 }, gold: 0, lv: 50 },
];
for (const id in BUFF_ITEMS) RECIPES.push({ id: 'c_' + id, cat: 'buff', out: id, n: 2, need: { alpow: BUFF_ITEMS[id].pow }, gold: Math.round(BUFF_ITEMS[id].price / 10), lv: BUFF_ITEMS[id].lv });
// v0.57: 영웅 등급 공용 패시브 스킬북 — 하드 스토리 네임드의 각인 60개 + 골드
for (const id in PASSIVES) if (PASSIVES[id].cls === 'all' && PASSIVES[id].grades.includes(3) && CONSUMABLES[`pb_${id}_3`]) RECIPES.push({ id: 'c_pb_' + id, cat: 'book', out: `pb_${id}_3`, n: 1, need: { h_namemark: 60 }, gold: 30000, lv: 100 });
// v0.36: 전리품 → 쓰이는 제작법 (아이템 정보창 힌트)
const CRAFT_USE = {}; for (const r of RECIPES) for (const id in r.need) (CRAFT_USE[id] = CRAFT_USE[id] || []).push(r);
// 몬스터: lv, hp, atk, def, spd, shape, color, xp(자동), drops
const MONSTERS = {
  slime:   { name: '말랑이', lv: 1, hp: 32, atk: 7, def: 0, spd: 1.3, shape: 'slime', color: '#7ad66a', loot: ['jelly'] },
  pslime:  { name: '분홍 말랑이', lv: 2, hp: 48, atk: 9, def: 1, spd: 1.4, shape: 'slime', color: '#ff8fc4', loot: ['pjelly'] },
  dog:     { name: '들개', lv: 3, hp: 72, atk: 13, def: 3, spd: 2.7, shape: 'dog', color: '#b98a5a', loot: ['fang'] },
  mush:    { name: '뽀글 버섯', lv: 4, hp: 110, atk: 15, def: 5, spd: 1.1, shape: 'mush', color: '#ff6f61', loot: ['spore'] },
  gob:     { name: '고블린 정찰병', lv: 5, hp: 150, atk: 19, def: 6, spd: 2.1, shape: 'goblin', color: '#6fbf4a', loot: ['earring', 'gear', 'flag'] },
  gobA:    { name: '고블린 투창병', lv: 6, hp: 130, atk: 21, def: 5, spd: 2.0, shape: 'goblin', color: '#8bc34a', ranged: 5, proj: '#c9a26b', loot: ['earring', 'gear', 'flag'] },
  bat:     { name: '동굴 박쥐', lv: 7, hp: 160, atk: 23, def: 5, spd: 3.1, shape: 'bat', color: '#8a6fd1', loot: ['wing'] },
  mslime:  { name: '이끼 말랑이', lv: 7, hp: 230, atk: 24, def: 9, spd: 1.4, shape: 'slime', color: '#4caf7a', loot: ['moss'] },
  golem:   { name: '조약돌 골렘', lv: 8, hp: 360, atk: 30, def: 16, spd: 1.2, shape: 'golem', color: '#9ea7b3', loot: ['pebble'] },
  gobW:    { name: '고블린 전사', lv: 9, hp: 340, atk: 34, def: 13, spd: 2.2, shape: 'goblin', color: '#4e9a3a', weapon: 'axe', loot: ['earring', 'gear'] },
  gobS:    { name: '고블린 주술사', lv: 10, hp: 260, atk: 36, def: 9, spd: 1.8, shape: 'goblin', color: '#5aa58c', ranged: 6, proj: '#b86bff', magic: true, hat: true, loot: ['earring'] },
  // 네임드·보스
  kingSlime: { name: '왕 말랑이', lv: 9, hp: 3000, bars: 30, atk: 32, def: 10, spd: 1.5, shape: 'slime', color: '#5fd35a', size: 2.4, named: true, crown: true, ai: 'kingSlime', loot: ['jelly'] },
  batChief:  { name: '동굴 박쥐 우두머리', lv: 10, hp: 2600, bars: 26, atk: 36, def: 9, spd: 3.4, shape: 'bat', color: '#6a4fc1', size: 2.0, named: true, ai: 'batChief', loot: ['wing', 'ribbon'] },
  grom:      { name: '트롤 대장 그롬', lv: 12, hp: 5600, bars: 56, atk: 46, def: 20, spd: 2.3, shape: 'goblin', color: '#7a8fa6', size: 2.3, boss: true, crown: true, tusks: true, weapon: 'axe', ai: 'grom', loot: ['crown'] },
  // ── 1막 알프헤임 ──
  fslime:  { name: '꽃 말랑이', lv: 11, hp: 380, atk: 38, def: 12, spd: 1.4, shape: 'slime', color: '#ffb3d9', flower: true, loot: ['petal'] },
  lightbat:{ name: '빛나비', lv: 12, hp: 360, atk: 41, def: 10, spd: 3.2, shape: 'bat', color: '#ffe680', glow: '#fff3a0', loot: ['wingdust', 'song'] },
  deer:    { name: '수정뿔 사슴', lv: 14, hp: 560, atk: 46, def: 16, spd: 2.8, shape: 'dog', color: '#cfe8ff', horn: true, loot: ['horn', 'song'] },
  vine:    { name: '가시 덩굴', lv: 15, hp: 640, atk: 50, def: 18, spd: 0.9, shape: 'mush', color: '#4f9a5a', ranged: 5, proj: '#8bc34a', loot: ['thorn'] },
  shade:   { name: '그림자 요정', lv: 16, hp: 520, atk: 54, def: 12, spd: 2.0, shape: 'goblin', color: '#8a7fc0', ranged: 6, proj: '#6b4bd1', magic: true, hat: true, loot: ['shadowdust'] },
  thornGolem: { name: '가시 골렘', lv: 18, hp: 1100, atk: 60, def: 28, spd: 1.2, shape: 'golem', color: '#6a8f4e', loot: ['thorn'] },
  elfguard:{ name: '요정 기사', lv: 20, hp: 1300, atk: 66, def: 26, spd: 2.4, shape: 'human', color: '#dfe8ff', hair: '#f5e6a8', weapon: 'sword', hatK: 'helm', loot: ['shadowdust'] },
  mothQueen: { name: '빛을 먹는 나방 여왕', lv: 16, hp: 9000, bars: 90, atk: 56, def: 16, spd: 2.6, shape: 'bat', color: '#c9a2ff', glow: '#e8d4ff', size: 2.4, named: true, ai: 'pattern', pats: ['ring', 'slam', 'charge', 'ring', 'roots'], cd: [3.0, 4.0], summons: [{ at: 0.6, types: ['lightbat', 'lightbat', 'lightbat'], msg: '나방 여왕이 빛나비 떼를 불러냈다!' }, { at: 0.3, types: ['lightbat', 'lightbat', 'shade'], msg: '나방 여왕: "빛을… 더 많은 빛을…!"' }], enrageAt: 0.25, status: { k: 'slow', t: 3, v: 0.45, name: '현혹' }, loot: ['wingdust'] },
  thornGuard: { name: '가시덩굴 수호자', lv: 19, hp: 12000, bars: 120, atk: 64, def: 30, spd: 1.6, shape: 'golem', color: '#5f8f45', size: 2.3, named: true, crown: true, ai: 'pattern', pats: ['roots', 'spin', 'slam', 'roots', 'fan'], cd: [3.2, 4.2], summons: [{ at: 0.65, types: ['vine', 'vine'], msg: '바닥에서 가시 덩굴이 솟아났다!' }, { at: 0.35, types: ['thornGolem', 'vine', 'vine'], msg: '수호자: "이 숲은… 지나갈 수 없다…"' }], enrageAt: 0.3, status: { k: 'root', t: 2, name: '속박' }, loot: ['thorn'] },
  elfCaptain: { name: '요정 기사 단장 에이린', lv: 22, hp: 15000, bars: 150, atk: 72, def: 30, spd: 2.6, shape: 'human', color: '#f4f7ff', hair: '#ffe9a8', cape: '#5fd3c4', weapon: 'sword', hatK: 'helm', size: 1.7, boss: true, ai: 'pattern', pats: ['charge', 'multi', 'spin', 'fan', 'charge', 'ring'], spPats: ['charge', 'ring'], face: 'elfCaptain_1', enrageFace: 'elfCaptain_2', cd: [2.8, 3.8], summons: [{ at: 0.5, types: ['elfguard', 'elfguard'], msg: '에이린: "기사단, 진형을 갖춰라!"' }], enrageAt: 0.3, enrageMsg: '에이린: "…이 검술, 나는 분명 본 적이 있어. 어디서였지?"', loot: ['rune'] },
  // ── 2막 스바르트알프헤임 (v0.32) ──
  cinder:   { act: 2, name: '숯 말랑이', lv: 25, hp: 1150, atk: 76, def: 22, spd: 1.4, shape: 'slime', color: '#3a3330', glow: '#ff9a3c', loot: ['charcoal', 'redrune'] },
  emberbat: { act: 2, name: '불티 박쥐', lv: 26, hp: 980, atk: 80, def: 18, spd: 3.2, shape: 'bat', color: '#a0402a', glow: '#ff8a3c', loot: ['emberwing', 'redrune'] },
  automaton:{ act: 2, name: '녹슨 자동인형', lv: 28, hp: 1750, atk: 86, def: 36, spd: 1.5, shape: 'golem', color: '#b07a3a', loot: ['bronzegear', 'redrune'] },
  beetle:   { act: 2, name: '철갑 갑충', lv: 30, hp: 2100, atk: 90, def: 46, spd: 1.8, shape: 'dog', color: '#3c4452', loot: ['shell', 'redrune'] },
  lavalizard:{ act: 2, name: '용암 도마뱀', lv: 33, hp: 2050, atk: 100, def: 32, spd: 2.4, shape: 'dog', color: '#8a3a24', ranged: 5, proj: '#ff7a2a', loot: ['lavascale', 'redrune'] },
  greedghost:{ act: 2, name: '탐욕의 드베르그 망령', lv: 35, hp: 1850, atk: 108, def: 28, spd: 1.9, shape: 'goblin', color: '#5fd3a0', ranged: 6, proj: '#4dff9a', magic: true, loot: ['cursedcoin', 'redrune'] },
  forgeknight:{ act: 2, name: '용광로 기사', lv: 38, hp: 3200, atk: 118, def: 48, spd: 2.1, shape: 'human', color: '#2c2a2a', weapon: 'axe', hatK: 'helm', loot: ['helmshard', 'redrune'] },
  forgeGolem: { act: 2, name: '용광로 골렘', lv: 30, hp: 24000, bars: 160, atk: 95, def: 40, spd: 1.5, shape: 'golem', color: '#5a4a3a', glow: '#ff8a3c', size: 2.3, named: true, crown: true, ai: 'pattern', pats: ['slam', 'spin', 'roots', 'multi', 'charge'], spPats: ['slam', 'roots'], cd: [3.0, 4.0], summons: [{ at: 0.6, types: ['automaton', 'cinder', 'cinder'], msg: '용광로 골렘이 녹은 쇳물로 하수인을 빚어냈다!' }], enrageAt: 0.3, status: { k: 'burn', t: 3, v: 0.03, name: '화상' }, loot: ['bronzegear'] },
  brokk: { act: 2, name: '대장장이 브로크의 망령', lv: 35, hp: 32000, bars: 180, atk: 110, def: 44, spd: 2.0, shape: 'human', color: '#6fa8ff', glow: '#8fd0ff', weapon: 'axe', size: 1.9, named: true, ai: 'pattern', pats: ['slam', 'charge', 'roots', 'spin', 'multi', 'roots'], spPats: ['roots', 'spin'], cd: [2.8, 3.8], face: 'brokk_1', enrageFace: 'brokk_1', summons: [{ at: 0.55, types: ['forgeknight', 'greedghost'], msg: '브로크: "…룬이… 명령한다… 막아라…"' }], enrageAt: 0.3, enrageMsg: '브로크: "에이트리…? 아니야, 오딘의 룬이… 내 망치를…!"', status: { k: 'root', t: 1.6, name: '룬 속박' }, loot: ['helmshard'] },
  fafnir: { act: 2, name: '금 탐하는 용 파프니르', lv: 40, hp: 50000, bars: 200, atk: 125, def: 50, spd: 2.2, shape: 'bat', color: '#8a8a3a', glow: '#b8ff6a', size: 2.6, boss: true, ai: 'pattern', pats: ['fan', 'slam', 'charge', 'roots', 'multi', 'ring'], spPats: ['roots', 'ring'], cd: [2.8, 3.6], gimmick: 'breath', enrageAt: 0.2, enrageMsg: '파프니르: "내 황금! 내 황금은 아무도 가질 수 없다!"', status: { k: 'poison', t: 4, v: 0.02, name: '맹독' }, loot: ['rune2'] },
  // ── 3막 요툰헤임 (v0.35) ──
  snowjelly: { act: 3, name: '눈 말랑이', lv: 40, hp: 3400, atk: 124, def: 46, spd: 1.4, shape: 'slime', color: '#dfefff', loot: ['snowjelly', 'frostrune'] },
  frostwolf: { act: 3, name: '서리 늑대', lv: 42, hp: 3300, atk: 132, def: 42, spd: 3.0, shape: 'dog', color: '#c9d8ea', loot: ['wolffang', 'frostrune'] },
  icewisp:   { act: 3, name: '얼음 정령', lv: 44, hp: 3000, atk: 138, def: 36, spd: 2.0, shape: 'bat', color: '#9fe3ff', glow: '#bff3ff', ranged: 6, proj: '#9fe3ff', magic: true, loot: ['wispcrystal', 'frostrune'] },
  goatrider: { act: 3, name: '산양 기수', lv: 46, hp: 4600, atk: 146, def: 54, spd: 2.6, shape: 'human', color: '#8a6a4a', weapon: 'axe', loot: ['goathorn', 'frostrune'] },
  icetroll:  { act: 3, name: '얼음 트롤', lv: 48, hp: 6200, atk: 154, def: 62, spd: 1.5, shape: 'golem', color: '#7fa6b8', loot: ['trollhide', 'frostrune'] },
  frostgiant:{ act: 3, name: '서리 거인 전사', lv: 51, hp: 7000, atk: 164, def: 66, spd: 1.9, shape: 'human', color: '#a8c4dc', weapon: 'axe', loot: ['giantbone', 'frostrune'] },
  icewyvern: { act: 3, name: '빙결 와이번', lv: 54, hp: 6400, atk: 176, def: 56, spd: 2.8, shape: 'bat', color: '#8fc4e8', glow: '#cfefff', ranged: 6, proj: '#bfe8ff', loot: ['wyvernscale', 'frostrune'] },
  bergrisi: { act: 3, name: '산의 거인 베르그리시', lv: 48, hp: 70000, bars: 220, atk: 160, def: 64, spd: 1.7, shape: 'golem', color: '#7a7f86', size: 2.5, named: true, crown: true, ai: 'pattern', pats: ['roll', 'slam', 'charge', 'roll', 'roots', 'multi'], spPats: ['roll'], cd: [2.8, 3.8], summons: [{ at: 0.55, types: ['icetroll', 'snowjelly', 'snowjelly'], msg: '베르그리시: "작은 것… 산에서… 나가라…!"' }], enrageAt: 0.3, status: { k: 'slow', t: 3, v: 0.45, name: '동상' }, loot: ['giantbone', 'frostrune'] },
  illusionist: { act: 3, name: '우트가르드의 환술사', lv: 52, hp: 84000, bars: 230, atk: 170, def: 60, spd: 2.2, shape: 'human', color: '#6a5acd', glow: '#b9a8ff', size: 1.8, named: true, ai: 'pattern', pats: ['clone', 'fan', 'ring', 'roots', 'clone', 'multi'], spPats: ['clone', 'ring'], cd: [2.6, 3.6], enrageAt: 0.3, enrageMsg: '환술사: "보이는 것을 믿지 마라. 이 성도, 이 겨울도, 너 자신도!"', status: { k: 'slow', t: 3, v: 0.45, name: '환각' }, loot: ['wispcrystal', 'frostrune'] },
  illusionClone: { act: 3, name: '환술사의 분신', lv: 52, hp: 1, atk: 120, def: 0, spd: 2.2, shape: 'human', color: '#6a5acd', glow: '#b9a8ff', size: 1.8, art: 'illusionist', ranged: 6, proj: '#b9a8ff', magic: true, clone: true, noXp: true, loot: [] },
  hrungnir: { act: 3, name: '서리 거인 흐룽니르', lv: 55, hp: 150000, bars: 250, atk: 190, def: 72, spd: 2.0, shape: 'golem', color: '#8f99a6', glow: '#8fd0ff', size: 2.8, boss: true, ai: 'pattern', pats: ['slam', 'charge', 'roots', 'spin', 'multi', 'ring'], spPats: ['roots', 'ring'], cd: [2.6, 3.4], gimmick: 'roar', aoe: 1.35, face: 'hrungnir_1', enrageFace: 'hrungnir_1', enrageAt: 0.2, enrageMsg: '흐룽니르: "룬이… 멈추지 말라 한다… 이 결투를… 영원히…!"', status: { k: 'slow', t: 3, v: 0.45, name: '동상' }, loot: ['giantbone', 'frostrune', 'rune3'] },
  // ── 4막 바나헤임 (v0.40) ──
  barleyjelly: { act: 4, name: '보리 말랑이', lv: 55, hp: 7400, atk: 182, def: 64, spd: 1.5, shape: 'slime', color: '#e8c45a', loot: ['barleyear', 'greenrune'] },
  goldboar:    { act: 4, name: '황금털 멧돼지', lv: 57, hp: 8600, atk: 190, def: 70, spd: 3.0, shape: 'dog', color: '#c9a04a', loot: ['boarbristle', 'greenrune'] },
  pollenfae:   { act: 4, name: '꽃가루 요정', lv: 59, hp: 7600, atk: 198, def: 56, spd: 2.4, shape: 'bat', color: '#ffd76a', glow: '#fff3a0', ranged: 6, proj: '#ffe27a', magic: true, loot: ['honeydrop', 'greenrune'] },
  vanirmage:   { act: 4, name: '바니르 마도사', lv: 61, hp: 8800, atk: 206, def: 60, spd: 1.9, shape: 'human', color: '#4f9a6a', ranged: 6, proj: '#7dffb0', magic: true, loot: ['vanirscroll', 'greenrune'] },
  mistraven:   { act: 4, name: '안개 까마귀', lv: 63, hp: 8400, atk: 214, def: 58, spd: 3.3, shape: 'bat', color: '#3a3f4a', loot: ['ravenfeather', 'greenrune'] },
  valkyriesquire: { act: 4, name: '견습 발키리', lv: 66, hp: 11500, atk: 226, def: 78, spd: 2.5, shape: 'human', color: '#dfe6f0', weapon: 'sword', hatK: 'helm', loot: ['spearshard', 'greenrune'] },
  hildisvini: { act: 4, name: '황금 멧돼지 힐디스빈', lv: 60, hp: 180000, bars: 240, atk: 200, def: 74, spd: 2.2, shape: 'dog', color: '#d9a43a', glow: '#ffe27a', size: 2.4, named: true, ai: 'pattern', pats: ['boarcharge', 'slam', 'boarcharge', 'multi', 'boarcharge', 'roots'], spPats: ['boarcharge'], cd: [2.6, 3.4], summons: [{ at: 0.5, types: ['goldboar', 'goldboar'], msg: '힐디스빈이 콧김을 뿜자 황금털 멧돼지들이 달려왔다!' }], enrageAt: 0.25, status: { k: 'slow', t: 3, v: 0.4, name: '짓밟힘' }, loot: ['boarbristle', 'greenrune'] },
  witchfire:  { act: 4, name: '불의 마녀 글로드', lv: 64, hp: 120000, bars: 160, atk: 212, def: 66, spd: 2.0, shape: 'human', color: '#a8382a', glow: '#ff7a2a', size: 1.6, named: true, twin: 'witchfrost', ai: 'pattern', pats: ['fan', 'roots', 'ring', 'fan', 'roots'], spPats: ['roots', 'ring'], cd: [2.6, 3.6], enrageAt: 0.25, status: { k: 'burn', t: 3, v: 0.03, name: '화상' }, loot: ['vanirscroll', 'greenrune'] },
  witchfrost: { act: 4, name: '서리 마녀 프로스타', lv: 64, hp: 120000, bars: 160, atk: 212, def: 66, spd: 2.0, shape: 'human', color: '#3a6aa8', glow: '#9fe3ff', size: 1.6, named: true, twin: 'witchfire', ai: 'pattern', pats: ['roots', 'fan', 'multi', 'roots', 'ring'], spPats: ['roots', 'ring'], cd: [2.6, 3.6], enrageAt: 0.25, status: { k: 'slow', t: 3, v: 0.45, name: '동상' }, loot: ['ravenfeather', 'greenrune'] },
  brynhild: { act: 4, name: '발키리 브륀힐드', lv: 68, hp: 320000, bars: 280, atk: 236, def: 84, spd: 2.5, shape: 'human', color: '#eef2f8', hair: '#f2d27a', glow: '#ffe9a8', weapon: 'sword', size: 1.9, boss: true, ai: 'pattern', pats: ['charge', 'fan', 'slam', 'multi', 'spin', 'ring'], spPats: ['ring', 'spin'], cd: [2.5, 3.3], gimmick: 'judgment', summons: [{ at: 0.25, types: ['valkPhantom', 'valkPhantom'], msg: '브륀힐드: "자매들이여, 실 없는 자를 붙잡아라!"' }], face: 'brynhild_1', enrageFace: 'brynhild_1', enrageAt: 0.15, enrageMsg: '브륀힐드: "맹세가… 나를 놓아주지 않는다…! 오딘이시여, 왜…!"', loot: ['spearshard', 'greenrune', 'rune4'] },
  valkPhantom: { act: 4, name: '발키리의 환영', lv: 68, hp: 26000, atk: 190, def: 60, spd: 2.8, shape: 'human', color: '#cfe0ff', glow: '#bfe0ff', weapon: 'sword', size: 1.3, art: 'valkyriesquire', phantom: true, noXp: true, loot: [] },
  // ── 5막 무스펠헤임 (v0.41) ──
  magmajelly:    { act: 5, name: '용암 젤리', lv: 68, hp: 12400, atk: 242, def: 82, spd: 1.5, shape: 'slime', color: '#ff7a2a', glow: '#ffb15a', loot: ['magmacore', 'orangerune'] },
  magmalizard:   { act: 5, name: '마그마 도마뱀', lv: 70, hp: 13600, atk: 250, def: 86, spd: 2.6, shape: 'dog', color: '#7a3a22', glow: '#ff7a2a', loot: ['serpentscale', 'orangerune'] },
  firewolf:      { act: 5, name: '불꽃 늑대', lv: 72, hp: 13400, atk: 260, def: 84, spd: 3.3, shape: 'dog', color: '#a8382a', loot: ['flamefang', 'orangerune'] },
  flamesprite:   { act: 5, name: '화염 정령', lv: 73, hp: 12200, atk: 264, def: 74, spd: 2.2, shape: 'bat', color: '#ff9a3c', glow: '#ffd27a', ranged: 6, proj: '#ffb15a', magic: true, loot: ['spiritember', 'orangerune'] },
  obsidiangolem: { act: 5, name: '흑요석 골렘', lv: 75, hp: 19500, atk: 272, def: 106, spd: 1.4, shape: 'golem', color: '#2a2630', glow: '#ff7a2a', loot: ['obsidianshard', 'orangerune'] },
  muspelwarrior: { act: 5, name: '무스펠 전사', lv: 77, hp: 17500, atk: 284, def: 98, spd: 2.5, shape: 'human', color: '#5a2a22', weapon: 'sword', loot: ['muspelhelm', 'orangerune'] },
  cinderbird:    { act: 5, name: '잿불새', lv: 79, hp: 15500, atk: 294, def: 86, spd: 3.3, shape: 'bat', color: '#ff6a2a', glow: '#ffd27a', ranged: 6, proj: '#ff8a3c', loot: ['firefeather', 'orangerune'] },
  skoll: { act: 5, name: '불꽃 늑대 스콜', lv: 72, hp: 380000, bars: 240, atk: 262, def: 90, spd: 3.0, shape: 'dog', color: '#e8a83a', glow: '#ffd27a', size: 2.3, named: true, ai: 'pattern', pats: ['firedash', 'fan', 'firedash', 'slam', 'firedash', 'roots'], spPats: ['firedash'], cd: [2.4, 3.2], summons: [{ at: 0.5, types: ['firewolf', 'firewolf'], msg: '스콜: "해를 삼키는 날이 또 왔군. …몇 번째지?"' }], enrageAt: 0.25, status: { k: 'burn', t: 3, v: 0.03, name: '화상' }, loot: ['flamefang', 'orangerune'] },
  svartormr: { act: 5, name: '용암 뱀 스바르트오름', lv: 77, hp: 440000, bars: 260, atk: 280, def: 96, spd: 2.0, shape: 'bat', color: '#3a1a14', glow: '#ff6a2a', size: 2.6, named: true, ai: 'pattern', pats: ['dive', 'fan', 'multi', 'dive', 'ring', 'roots'], spPats: ['dive', 'ring'], cd: [2.6, 3.4], gimmick: 'lava', enrageAt: 0.2, enrageMsg: '스바르트오름: "식은 섬도… 곧 녹는다…"', status: { k: 'burn', t: 3, v: 0.03, name: '화상' }, loot: ['serpentscale', 'orangerune'] },
  laevateinn: { act: 5, name: '수르트의 검 레바테인', lv: 80, hp: 960000, bars: 300, atk: 300, def: 106, spd: 2.2, shape: 'golem', color: '#3a1a14', glow: '#ff8a2a', size: 2.4, boss: true, ai: 'pattern', pats: ['slam', 'charge', 'fan', 'spin', 'multi', 'ring'], spPats: ['ring', 'spin'], cd: [2.4, 3.2], gimmick: 'ember', face: 'surtr', enrageFace: 'surtr', enrageAt: 0.12, enrageMsg: '레바테인이 비명처럼 울린다… 수르트의 사슬이 덜컹거린다!', status: { k: 'burn', t: 3, v: 0.03, name: '화상' }, loot: ['orangerune', 'orangerune', 'rune5'] },
  embercore: { act: 5, name: '불씨 핵', lv: 80, hp: 9000, atk: 0, def: 40, spd: 0, shape: 'slime', color: '#ff8a2a', glow: '#ffd27a', size: 0.9, art: 'magmajelly', core: true, noXp: true, loot: [] },
  // ── 6막 니플헤임 (v0.43) ──
  frostjelly:    { act: 6, name: '서리 말랑이', lv: 80, hp: 16800, atk: 302, def: 100, spd: 1.5, shape: 'slime', color: '#7fd0ff', glow: '#c8f0ff', loot: ['frostcore', 'mistrune'] },
  frostserpent:  { act: 6, name: '서리 뱀', lv: 82, hp: 18200, atk: 310, def: 104, spd: 2.6, shape: 'dog', color: '#cfe6f2', glow: '#7fd0ff', status: { k: 'slow', t: 2, v: 0.35, name: '동상' }, loot: ['frostscale', 'mistrune'] },
  iciclewisp:    { act: 6, name: '얼음 송곳 정령', lv: 83, hp: 16400, atk: 314, def: 92, spd: 2.1, shape: 'bat', color: '#bfe8ff', glow: '#7fd0ff', ranged: 6, proj: '#bff3ff', magic: true, loot: ['iciclecrystal', 'mistrune'] },
  misthunter:    { act: 6, name: '안개 사냥꾼', lv: 84, hp: 19400, atk: 320, def: 106, spd: 2.8, shape: 'human', color: '#3a4656', weapon: 'sword', loot: ['bonearrow', 'mistrune'] },
  mistgiant:     { act: 6, name: '안개 거인', lv: 86, hp: 27000, atk: 332, def: 126, spd: 1.5, shape: 'golem', color: '#8aa0b8', glow: '#cfe6f2', loot: ['icehorn', 'mistrune'] },
  draugr:        { act: 6, name: '서리 망령 전사', lv: 87, hp: 24000, atk: 338, def: 120, spd: 2.4, shape: 'human', color: '#4a5666', glow: '#6fb6ff', weapon: 'sword', loot: ['rustyhelm', 'mistrune'] },
  icecrow:       { act: 6, name: '얼음 까마귀', lv: 89, hp: 20500, atk: 348, def: 104, spd: 3.3, shape: 'bat', color: '#2a4a6a', glow: '#9fe3ff', ranged: 6, proj: '#9fe3ff', loot: ['crowfeather', 'mistrune', 'lampglass'] },
  hvera: { act: 6, name: '샘의 정령 흐베라', lv: 84, hp: 520000, bars: 260, atk: 318, def: 104, spd: 2.2, shape: 'human', color: '#7fd0ff', glow: '#bff3ff', size: 2.0, named: true, ai: 'pattern', pats: ['fan', 'ring', 'multi', 'roots', 'fan', 'spin'], spPats: ['ring', 'roots'], cd: [2.5, 3.3], gimmick: 'spring', enrageAt: 0.2, enrageMsg: '흐베라: "샘이… 마르지 않아… 매번 같은 물이 솟아…"', status: { k: 'slow', t: 2, v: 0.45, name: '동상' }, loot: ['iciclecrystal', 'mistrune'] },
  murkr: { act: 6, name: '안개 거인 무르크', lv: 88, hp: 600000, bars: 270, atk: 334, def: 114, spd: 2.2, shape: 'golem', color: '#8aa0b8', glow: '#cfe6f2', size: 2.4, named: true, ai: 'pattern', pats: ['mistclone', 'slam', 'charge', 'fan', 'mistclone', 'ring'], spPats: ['mistclone', 'slam'], cd: [2.5, 3.3], enrageAt: 0.2, enrageMsg: '무르크: "안개가 걷힌다… 나는 몇 번째 무르크였지?"', loot: ['icehorn', 'mistrune'] },
  murkrClone: { act: 6, name: '무르크의 안개 분신', lv: 88, hp: 1, atk: 280, def: 0, spd: 2.2, shape: 'golem', color: '#8aa0b8', glow: '#cfe6f2', size: 2.4, art: 'murkr', clone: true, mistclone: true, noXp: true, loot: [] },
  // ── 종막 헬헤임 (v0.49) ──
  helspear:   { act: 7, name: '해골 창병', lv: 90, hp: 25000, atk: 356, def: 122, spd: 2.5, shape: 'human', color: '#8a8070', glow: '#c9b8ff', weapon: 'sword', loot: ['hlhelm'] },
  helhound:   { act: 7, name: '망자의 개', lv: 91, hp: 23500, atk: 364, def: 114, spd: 3.4, shape: 'dog', color: '#3a2a2a', glow: '#ff4d4d', loot: ['hlchain'] },
  wraith:     { act: 7, name: '검은 망령', lv: 92, hp: 21500, atk: 368, def: 108, spd: 2.2, shape: 'bat', color: '#2a2438', glow: '#9a6aff', ranged: 6, proj: '#b28aff', magic: true, loot: ['halffeather'] },
  nailcrew:   { act: 7, name: '손톱 배 선원', lv: 94, hp: 27500, atk: 376, def: 128, spd: 2.6, shape: 'human', color: '#5a5060', glow: '#c9b8ff', weapon: 'sword', loot: ['deadnail'] },
  bladeeel:   { act: 7, name: '칼날 강 뱀장어', lv: 95, hp: 24000, atk: 382, def: 116, spd: 2.8, shape: 'dog', color: '#4a5a6a', glow: '#c8d8e8', ranged: 6, proj: '#d8e8f8', loot: ['bladescale'] },
  helknight:  { act: 7, name: '헬의 기사', lv: 96, hp: 33000, atk: 390, def: 140, spd: 2.3, shape: 'human', color: '#2a2a34', glow: '#7fe0ff', weapon: 'sword', loot: ['helplate'] },
  soulwisp:   { act: 7, name: '망각의 영혼불', lv: 97, hp: 23000, atk: 396, def: 112, spd: 2.4, shape: 'bat', color: '#3a6a8a', glow: '#7fe0ff', ranged: 6, proj: '#9ff0ff', magic: true, loot: ['soulorb', 'namepiece'] },
  garm: { act: 7, name: '지옥의 사냥개 가름', lv: 93, hp: 760000, bars: 280, atk: 370, def: 124, spd: 2.8, shape: 'dog', color: '#2a1a1a', glow: '#ff4d4d', size: 2.4, named: true, ai: 'pattern', pats: ['charge', 'slam', 'fan', 'spin', 'charge', 'multi'], spPats: ['spin', 'fan'], cd: [2.4, 3.2], gimmick: 'chain', enrageAt: 0.15, enrageMsg: '가름: "사슬이… 또 같은 길이로구나. 몇 번째 너냐."', loot: ['hlchain', 'hlchain'] },
  hrym: { act: 7, name: '나글파르 선장 흐림', lv: 95, hp: 820000, bars: 290, atk: 380, def: 130, spd: 2.2, shape: 'human', color: '#3a3a4a', glow: '#c9b8ff', size: 2.3, named: true, ai: 'pattern', pats: ['anchor', 'charge', 'slam', 'fan', 'anchor', 'spin'], spPats: ['anchor', 'spin'], cd: [2.4, 3.2], gimmick: 'piles', enrageAt: 0.15, enrageMsg: '흐림: "배는 매번 같은 날 뜬다. 손톱 하나 모자람 없이."', loot: ['deadnail', 'deadnail'] },
  nailpile: { act: 7, name: '손톱 더미', lv: 95, hp: 32000, atk: 0, def: 60, spd: 0, shape: 'slime', color: '#6a5a50', glow: '#b26bff', size: 1.3, core: true, pile: true, noXp: true, loot: [] },
  helshadow: { act: 7, name: '헬의 그림자', lv: 97, hp: 880000, bars: 300, atk: 390, def: 132, spd: 2.6, shape: 'human', color: '#14121a', glow: '#ffd84d', size: 2.0, named: true, ai: 'pattern', pats: ['mimic', 'charge', 'fan', 'mimic', 'spin', 'ring'], spPats: ['mimic', 'ring'], cd: [2.3, 3.1], gimmick: 'mirror', enrageAt: 0.15, enrageMsg: '헬의 그림자: "나는 네가 지난번에 했던 그대로 한다."', loot: ['soulorb', 'soulorb'] },
  jormungandr: { act: 7, name: '세계뱀 요르문간드', lv: 98, hp: 1300000, bars: 340, atk: 400, def: 138, spd: 2.2, shape: 'bat', color: '#1a3a2a', glow: '#8be04a', size: 3.0, named: true, ai: 'pattern', pats: ['emerge', 'poisonwave', 'fan', 'emerge', 'ring', 'poisonwave'], spPats: ['poisonwave', 'ring'], cd: [2.4, 3.2], gimmick: 'serpent', enrageAt: 0.12, enrageMsg: '요르문간드: "꼬리를 물었다… 또다시 처음이다."', status: { k: 'poison', t: 4, v: 0.03, name: '중독' }, loot: ['bladescale', 'bladescale'] },
  hel: { act: 7, name: '마왕 헬', lv: 100, hp: 2400000, bars: 400, atk: 420, def: 146, spd: 2.2, shape: 'human', color: '#2a2230', glow: '#ffd84d', size: 2.4, boss: true, ai: 'pattern', pats: ['fan', 'slam', 'ring', 'multi', 'charge', 'spin'], spPats: ['ring', 'fan'], cd: [2.3, 3.1], gimmick: 'scale', face: 'hel_1', loot: ['rune7', 'soulorb', 'soulorb'] },
  helwrath: { act: 7, name: '헬(분노)', lv: 100, hp: 1320000, bars: 220, atk: 420, def: 146, spd: 2.5, shape: 'human', color: '#2a1a20', glow: '#ff4d4d', size: 2.6, boss: true, art: 'helwrath', ai: 'pattern', pats: ['hands', 'charge', 'ring', 'hands', 'fan', 'slam'], spPats: ['hands', 'ring'], cd: [2.0, 2.8], gimmick: 'scale', face: 'hel_2', enrageFace: 'hel_2', enrageAt: 0.06, enrageMsg: '헬: "다음엔… 오딘의 전령을 믿지 마."', noSpawn: true, loot: ['rune7', 'soulorb', 'soulorb'] },
  // v0.52 하드 종막: 헬의 시험(싸우지 않는 헬 — 무적, 저울만) · 오딘의 전령 헤르모드(하드 최종 보스)
  pastme: { name: '지난 루프의 나', lv: 100, hp: 1000, bars: 60, atk: 100, def: 40, spd: 3.6, shape: 'human', color: '#2a2230', glow: '#ffd84d', size: 1, boss: true, pastme: true, noXp: true, noSpawn: true, loot: [] },   // v0.77 3차 전직 「길의 시험」 (job3.js)
  heltrial: { act: 7, name: '마왕 헬 (시험)', lv: 100, hp: 2400000, bars: 1, atk: 420, def: 146, spd: 0, shape: 'human', color: '#2a2230', glow: '#ffd84d', size: 2.4, boss: true, art: 'hel', ai: 'trial', gimmick: 'scale', noHit: true, face: 'hel_1', noSpawn: true, loot: [] },
  hermod: { act: 7, name: '오딘의 전령 헤르모드', lv: 100, hp: 2600000, bars: 400, atk: 430, def: 148, spd: 2.6, shape: 'human', color: '#e8d8a8', glow: '#ffe27a', size: 2.0, boss: true, ai: 'pattern', pats: ['horn', 'fan', 'herald', 'multi', 'command', 'ring', 'herald', 'slam'], spPats: ['horn', 'command'], cd: [2.2, 3.0], face: 'hermod', enrageFace: 'hermod_wrath', enrageAt: 0.25, enrageMsg: '헤르모드: "나도 기억한다. 매번 같은 말을 전하고, 매번 같은 나팔을 불었다. 그게 내 실이다!"', noSpawn: true, loot: ['soulorb', 'soulorb', 'soulorb'] },
  nidhogg: { act: 6, name: '니드호그', lv: 90, hp: 1400000, bars: 320, atk: 342, def: 122, spd: 2.0, shape: 'bat', color: '#1e2a3a', glow: '#b26bff', size: 2.8, boss: true, ai: 'pattern', pats: ['slam', 'charge', 'fan', 'multi', 'spin', 'ring'], spPats: ['ring', 'spin'], cd: [2.4, 3.2], gimmick: 'oblivion', face: 'nidhogg', enrageFace: 'nidhogg', enrageAt: 0.12, enrageMsg: '니드호그: "사슬이… 조여 온다… 오딘, 또 너냐…!"', status: { k: 'root', t: 2, v: 0, name: '빙결' }, loot: ['mistrune', 'mistrune', 'rune6'] },
};
const ACT1_MOBS = ['fslime', 'lightbat', 'deer', 'vine', 'shade', 'thornGolem', 'elfguard', 'mothQueen', 'thornGuard', 'elfCaptain'];   // v0.31: 막 번호(act) — 서막 0, 알프헤임 1 (2막부터는 데이터에 act 직접 표기)
const MOB_XP_ACT = { 0: 0.6, 6: 0.85 };   // v0.51.1: 서막 · 6막은 몹만 잡아도 권장 레벨보다 5~6 높게 올라서 줄임 (하드 회차 경험치에는 영향 없음 — 막 평균 대비 비율로 계산)
// v0.51.4: 보스를 더 크게 — 맵 전체를 쓰도록. 크기가 커진 만큼 공격 범위(aoe)도 넓힘. 용(파프니르 · 니드호그)은 훨씬 크게
const BOSS_SCALE = { fafnir: [1.8, 1.4], nidhogg: [1.75, 1.4], jormungandr: [1.35, 1.25], hrungnir: [1.25, 1.1] };   // [크기 배수, 공격 범위 배수]
for (const k in MONSTERS) { const m = MONSTERS[k]; if (!m.boss && !m.named) continue; const [ks, ka] = BOSS_SCALE[k] || (m.boss ? [1.3, 1.2] : [1.2, 1.1]);   /* 막 보스 ×1.3 · 네임드 ×1.2 */ m.size = +((m.size || 1) * ks).toFixed(2); m.aoe = +((m.aoe || 1) * ka).toFixed(2); }
for (const k in MONSTERS) { const m = MONSTERS[k]; if (m.act == null) m.act = ACT1_MOBS.includes(k) ? 1 : 0; m.id = k; m.xp = Math.round((8 * Math.pow(m.lv, 1.45) + 4) * (m.boss ? 12 : m.named ? 6 : 1) * (MOB_XP_ACT[m.act] || 1)); if (m.noXp) m.xp = 0; }

function xpToNext(lv) { return Math.floor(40 * Math.pow(lv, 1.7)); }

// 퀘스트
const QUESTS = {
  m1: { main: true, name: '[서막] 말랑말랑한 소동', giver: 'chief', desc: '들판의 말랑이들이 밭을 망치고 있다. 말랑이 10마리를 처치하자.', goal: { kill: 'slime', n: 10 }, reward: { gold: 100, xp: 30, items: ['hp_s', 'hp_s', 'hp_s'] }, next: 'm2' },
  m2: { main: true, name: '[서막] 수상한 발자국', giver: 'chief', desc: '들판 북동쪽에 고블린이 나타났다. 고블린을 물리치고 고블린 깃발 3개를 가져오자.', goal: { item: 'flag', n: 3 }, reward: { gold: 250, xp: 40, items: ['recall', 'stone'] }, next: 'm3' },
  m3: { main: true, name: '[서막] 이끼 동굴의 왕', giver: 'merchant', desc: '고블린들이 이끼 동굴을 지나 들어왔다고 한다. 동굴 깊은 곳의 왕 말랑이를 쓰러뜨리자.', goal: { kill: 'kingSlime', n: 1 }, reward: { gold: 500, xp: 670, items: ['ap_e', 'sp_e'] }, next: 'm4' },
  m4: { main: true, name: '[서막] 첫 번째 전직', giver: 'trainer', desc: 'Lv 10을 달성하고 전직 교관 레아에게 말을 걸어 1차 전직을 하자.', goal: { job: 1 }, reward: { gold: 300, xp: 0, items: ['hp_m', 'hp_m', 'mp_m'] }, next: 'm5' },
  m5: { main: true, name: '[서막] 트롤 대장 그롬', giver: 'chief', desc: '고블린 진지를 이끄는 헬의 선봉장, 트롤 대장 그롬을 토벌하자. (진지 입구의 붉은 포탈)', goal: { kill: 'grom', n: 1 }, reward: { gold: 1500, xp: 2200, items: ['ap_e', 'sp_e', 'stone', 'stone'] }, next: 'a0' },
  // ── 1막 알프헤임 ──
  a0: { main: true, name: '[1막] 무지개 다리 너머', giver: 'chief', turnin: 'elara', desc: '마을 북쪽에 열린 비프로스트 조각을 지나 빛의 요정 나라 알프헤임의 「요정 마을 리오스」로 가자.', goal: { visit: 'alfhub' }, reward: { gold: 600, xp: 300, items: ['hp_m', 'hp_m', 'mp_m'] }, next: 'a1' },
  a1: { main: true, name: '[1막] 시들지 않는 들판', giver: 'elara', desc: '빛꽃 들판의 꽃 말랑이가 이상하게 사나워졌다. 꽃 말랑이 15마리를 진정시키자(처치).', goal: { kill: 'fslime', n: 15 }, reward: { gold: 700, xp: 685, items: ['stone', 'hp_m', 'hp_m'] }, next: 'a2', minLv: 12 },
  a2: { main: true, name: '[1막] 빛을 먹는 나방', giver: 'elara', desc: '들판 북동쪽 빛의 공터에서 빛을 갉아먹는 나방 여왕을 쓰러뜨리자.', goal: { kill: 'mothQueen', n: 1 }, reward: { gold: 1200, xp: 1400, items: ['ap_e', 'stone', 'stone'] }, next: 'a3', minLv: 14 },
  a3: { main: true, name: '[1막] 가시덩굴 숲의 수호자', giver: 'elara', desc: '들판 남동쪽 가시덩굴 숲 깊은 곳, 길을 막은 가시덩굴 수호자를 물리치자.', goal: { kill: 'thornGuard', n: 1 }, reward: { gold: 1600, xp: 1800, items: ['sp_e', 'stone', 'stone', 'dust'] }, next: 'a4', minLv: 16 },
  a4: { main: true, name: '[1막] 빛의 전당의 시험', giver: 'elara', desc: '요정 기사 단장 에이린이 "운명의 실이 없는 자"를 시험하겠다고 한다. 들판 북쪽 빛의 전당 수련장에서 에이린을 이기자.', goal: { kill: 'elfCaptain', n: 1 }, reward: { gold: 3000, xp: 4350, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'dust'] }, next: 'b0', minLv: 18 },
  // ── 2막 스바르트알프헤임 (v0.32) ──
  b0: { main: true, name: '[2막] 룬 승강기 아래로', giver: 'elara', turnin: 'eitri', desc: '리오스 남동쪽의 룬 승강기를 타고 어둠 요정과 드베르그의 땅 스바르트알프헤임, 지하 도시 「니다벨리르」로 내려가자.', goal: { visit: 'svhub' }, reward: { gold: 3500, xp: 1150, items: ['hp_m', 'hp_m', 'mp_m', 'mp_m'] }, next: 'b1', minLv: 22 },
  b1: { main: true, name: '[2막] 꺼지지 않는 숯불', giver: 'eitri', desc: '잿빛 광산 협곡의 숯 말랑이들이 갱도를 막고 있다. 숯 말랑이 20마리를 치우자.', goal: { kill: 'cinder', n: 20 }, reward: { gold: 3800, xp: 2200, items: ['stone', 'stone', 'hp_m', 'hp_m'] }, next: 'b2', minLv: 24 },
  b2: { main: true, name: '[2막] 궁니르의 톱니', giver: 'eitri', desc: '녹슨 자동인형 몸속에 궁니르를 만들 때 쓴 청동 톱니가 남아 있다고 한다. 청동 톱니 6개를 모아 오자.', goal: { item: 'bronzegear', n: 6 }, reward: { gold: 4200, xp: 2550, items: ['ap_e', 'stone', 'stone'] }, next: 'b3', minLv: 26 },
  b3: { main: true, name: '[2막] 용광로 갱도의 골렘', giver: 'eitri', desc: '협곡 위쪽 용광로 갱도 깊은 곳에서 용광로 골렘이 깨어났다. 갱도 끝방의 용광로 골렘을 멈추자.', goal: { kill: 'forgeGolem', n: 1 }, reward: { gold: 6000, xp: 4600, items: ['sp_e', 'stone', 'stone', 'stone', 'dust', 'dust'] }, next: 'b4', minLv: 28 },
  b4: { main: true, name: '[2막] 옛 대장간의 망령', giver: 'eitri', desc: '용암 강 기슭 위쪽, 형 브로크의 옛 대장간에서 망치 소리가 난다. 오딘의 룬에 묶인 브로크의 망령을 쓰러뜨려 풀어 주자.', goal: { kill: 'brokk', n: 1 }, reward: { gold: 8000, xp: 6100, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'dust', 'dust'] }, next: 'b5', minLv: 33 },
  b5: { main: true, name: '[2막] 황금 둥지의 용', giver: 'eitri', desc: '풀려난 브로크가 알려 준 길: 용암 강 기슭 아래쪽 문 너머 파프니르의 황금 둥지. 궁니르의 비밀이 담긴 금을 삼킨 용, 파프니르를 쓰러뜨리자.', goal: { kill: 'fafnir', n: 1 }, reward: { gold: 15000, xp: 15000, items: ['ap_e', 'ap_e', 'sp_e', 'sp_e', 'stone', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'redrune', 'redrune', 'redrune'] }, next: 'c0', minLv: 37 },
  b_s1: { name: '[서브] 드베르그 형제의 의뢰', giver: 'nar', desc: '궁니르를 처음 만든 이발디 형제의 막내 나르. 용광로 기사들이 아버지의 투구를 녹여 쓰고 있다고 한다. 불꽃 투구 조각 5개를 모아 나르에게 가져가자.', goal: { item: 'helmshard', n: 5 }, reward: { gold: 6000, xp: 3200, items: ['ap_e', 'stone', 'stone', 'redrune', 'redrune'] }, minLv: 34 },
  c0: { main: true, name: '[3막] 얼어붙은 갱도 승강기', giver: 'eitri', turnin: 'skadi', desc: '니다벨리르 서쪽 테라스 위 아치의 얼어붙은 갱도 승강기를 타고 거인의 땅 요툰헤임, 스카디의 산장 마을 「스림헤임」으로 올라가자.', goal: { visit: 'jthub' }, reward: { gold: 9000, xp: 2900, items: ['hp_m', 'hp_m', 'hp_m', 'mp_m', 'mp_m', 'mp_m'] }, next: 'c1', minLv: 38 },
  c1: { main: true, name: '[3막] 눈보라 속의 말랑이', giver: 'skadi', desc: '눈보라가 그친 오로라 설원에 눈 말랑이들이 들끓는다. 설원으로 가는 길을 열기 위해 눈 말랑이 25마리를 치우자.', goal: { kill: 'snowjelly', n: 25 }, reward: { gold: 10000, xp: 5300, items: ['stone', 'stone', 'hp_m', 'hp_m'] }, next: 'c2', minLv: 40 },
  c2: { main: true, name: '[3막] 산양 기수의 뿔', giver: 'skadi', desc: '산양 기수들이 몰고 다니는 산양의 뿔에는 거인들의 기억이 새겨져 있다고 한다. 산양 뿔 8개를 모아 스카디에게 가져가자.', goal: { item: 'goathorn', n: 8 }, reward: { gold: 11000, xp: 6000, items: ['ap_e', 'stone', 'stone'] }, next: 'c3', minLv: 43 },
  c3: { main: true, name: '[3막] 산의 거인의 동굴', giver: 'skadi', desc: '오로라 설원 북동쪽 「산의 거인의 동굴」. 동굴 끝방의 산의 거인 베르그리시가 산을 무너뜨리는 꿈을 되풀이하고 있다. 베르그리시를 쓰러뜨리자.', goal: { kill: 'bergrisi', n: 1 }, reward: { gold: 14000, xp: 10500, items: ['sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust'] }, next: 'c4', minLv: 45 },
  c4: { main: true, name: '[3막] 우트가르드 환술 성', giver: 'skadi', desc: '거인의 뼈 빙하 북쪽의 우트가르드 성. 성의 환술사가 거인들에게 「같은 날」의 환상을 보여 주고 있다. 환술사를 쓰러뜨리자.', goal: { kill: 'illusionist', n: 1 }, reward: { gold: 17000, xp: 12000, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust'] }, next: 'c5', minLv: 49 },
  c5: { main: true, name: '[3막] 돌 심장의 결투', giver: 'skadi', desc: '거인의 뼈 빙하 동쪽 끝, 흐룽니르의 돌 심장 결투장. 오딘의 룬에 묶여 매번 같은 결투를 되풀이하는 서리 거인 흐룽니르를 쓰러뜨려 풀어 주자.', goal: { kill: 'hrungnir', n: 1 }, reward: { gold: 25000, xp: 26500, items: ['ap_e', 'ap_e', 'sp_e', 'sp_e', 'stone', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust'] }, next: 'd0', minLv: 52 },
  d0: { main: true, name: '[4막] 스카디의 편지', giver: 'skadi', turnin: 'njord', desc: '스카디가 옛 남편 뇨르드에게 전할 편지를 맡겼다. 스림헤임 북서쪽 나루터에서 뇨르드의 배를 타고 바나헤임의 꽃항구 「노아툰」으로 가자.', goal: { visit: 'vnhub' }, reward: { gold: 28000, xp: 5300, items: ['hp_m', 'hp_m', 'hp_m', 'mp_m', 'mp_m', 'mp_m'] }, next: 'd1', minLv: 54 },
  d1: { main: true, name: '[4막] 황금 들판의 말랑이', giver: 'njord', desc: '황금빛 보리 평원에 보리 말랑이가 들끓어 수확을 못 하고 있다. 보리 말랑이 25마리를 치우자.', goal: { kill: 'barleyjelly', n: 25 }, reward: { gold: 30000, xp: 9100, items: ['stone', 'stone', 'hp_m', 'hp_m', 'greenrune'] }, next: 'd2', minLv: 55 },
  d2: { main: true, name: '[4막] 여신의 꿀 방울', giver: 'freyja', desc: '프레이야가 손님을 맞을 꿀술을 빚고 싶어 한다. 보리 평원의 꽃가루 요정이 지닌 꿀 방울 8개를 모아 오자.', goal: { item: 'honeydrop', n: 8 }, reward: { gold: 32000, xp: 9650, items: ['ap_e', 'stone', 'stone', 'greenrune'] }, next: 'd3', minLv: 57 },
  d3: { main: true, name: '[4막] 황금 숲 굴의 멧돼지', giver: 'freyja', desc: '보리 평원 북쪽 굴에 프레이야의 황금 멧돼지 힐디스빈이 날뛰고 있다. 힐디스빈을 진정시키자(처치).', goal: { kill: 'hildisvini', n: 1 }, reward: { gold: 38000, xp: 16500, items: ['sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust'] }, next: 'd4', minLv: 59 },
  d4: { main: true, name: '[4막] 갈대 늪의 쌍둥이 마녀', giver: 'freyja', desc: '안개 해안 절벽 위쪽 갈대 늪. 불의 마녀 글로드와 서리 마녀 프로스타는 서로를 되살린다. 두 마녀를 쓰러뜨리자.', goal: { kill: 'twinwitch', n: 1 }, reward: { gold: 44000, xp: 18500, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust'] }, next: 'd5', minLv: 63 },
  d5: { main: true, name: '[4막] 발키리의 심판', giver: 'freyja', desc: '안개 해안 절벽 동쪽 큰 계단 위, 발키리의 구름 결투장. 오딘의 맹세 룬에 묶여 "실 없는 자"를 찾는 발키리 브륀힐드를 쓰러뜨려 풀어 주자.', goal: { kill: 'brynhild', n: 1 }, reward: { gold: 62000, xp: 39500, items: ['ap_e', 'ap_e', 'sp_e', 'sp_e', 'stone', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust', 'greenrune', 'greenrune', 'greenrune'] }, next: 'e0', minLv: 66 },
  // ── 5막 무스펠헤임 (v0.41) ──
  e0: { main: true, name: '[5막] 불꽃 너머의 무지개', giver: 'freyja', turnin: 'sinmara', desc: '브륀힐드가 풀려나며 연 비프로스트 조각(구름 결투장 동쪽)을 지나 불의 땅 무스펠헤임, 신마라의 「불꽃 성채 엘드보르」로 가자.', goal: { visit: 'mshub' }, reward: { gold: 66000, xp: 7800, items: ['hp_m', 'hp_m', 'hp_m', 'mp_m', 'mp_m', 'mp_m'] }, next: 'e1', minLv: 68 },
  e1: { main: true, name: '[5막] 끓어 넘치는 협곡', giver: 'sinmara', desc: '성채 동쪽 용암 강 협곡에 용암 젤리가 끓어 넘쳐 다리를 녹이고 있다. 용암 젤리 25마리를 치우자.', goal: { kill: 'magmajelly', n: 25 }, reward: { gold: 70000, xp: 13000, items: ['stone', 'stone', 'hp_m', 'hp_m', 'orangerune'] }, next: 'e2', minLv: 68 },
  e2: { main: true, name: '[5막] 꺼지지 않는 불씨', giver: 'sinmara', desc: '화염 정령이 지닌 불씨는 수르트가 잠든 뒤에도 같은 모양으로 타오른다고 한다. 화염 정령의 불씨 8개를 모아 신마라에게 가져가자.', goal: { item: 'spiritember', n: 8 }, reward: { gold: 74000, xp: 13500, items: ['ap_e', 'stone', 'stone', 'orangerune'] }, next: 'e3', minLv: 70 },
  e3: { main: true, name: '[5막] 해를 쫓는 늑대', giver: 'sinmara', desc: '협곡 북동쪽 「스콜의 불타는 굴」. 해를 쫓는 늑대 스콜이 매일 같은 날 해를 삼키려 달린다. 스콜을 쓰러뜨리자.', goal: { kill: 'skoll', n: 1 }, reward: { gold: 82000, xp: 23000, items: ['sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust'] }, next: 'e4', minLv: 72 },
  e4: { main: true, name: '[5막] 마그마 굴의 뱀', giver: 'sinmara', desc: '재의 흑요석 사막 북쪽 마그마 굴. 용암 뱀 스바르트오름이 용암 구멍을 오가며 숨는다. 스바르트오름을 쓰러뜨리자.', goal: { kill: 'svartormr', n: 1 }, reward: { gold: 90000, xp: 25000, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'orangerune', 'orangerune'] }, next: 'e5', minLv: 76 },
  e5: { main: true, name: '[5막] 수르트의 옥좌', giver: 'sinmara', desc: '재의 흑요석 사막 남쪽 끝, 수르트의 옥좌. 사슬에 묶인 불의 거인 대신 그의 검 레바테인이 홀로 깨어 있다.', goal: { kill: 'laevateinn', n: 1 }, reward: { gold: 120000, xp: 54000, items: ['ap_e', 'ap_e', 'sp_e', 'sp_e', 'stone', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust', 'orangerune', 'orangerune', 'orangerune'] }, next: 'f0', minLv: 79 },
  e_s1: { name: '[서브] 꺼져 가는 불씨', giver: 'iska', after: 'e0', desc: '불씨 지키는 아이 이스카의 등잔불이 꺼져 간다. 재의 흑요석 사막의 잿불새가 떨어뜨리는 불새 깃털 6개를 모아 이스카에게 가져가자.', goal: { item: 'firefeather', n: 6 }, reward: { gold: 60000, xp: 12000, items: ['ap_e', 'stone', 'stone', 'orangerune', 'orangerune'] }, minLv: 74 },
  // ── 6막 니플헤임 (v0.43) ──
  f0: { main: true, name: '[6막] 얼음 강 나루', giver: 'modgudr', desc: '수르트가 열어 준 옥좌 뒤 동굴 길 끝, 엘리바가르 나루. 다리지기 모드구드가 낯선 이를 경계한다. 나루의 서리 드베르그 상인 프로스티에게 보증을 받아 오자(대화).', goal: { talk: 'frosti' }, reward: { gold: 130000, xp: 10500, items: ['hp_m', 'hp_m', 'hp_m', 'mp_m', 'mp_m', 'mp_m'] }, next: 'f1', minLv: 80 },
  f1: { main: true, name: '[6막] 서리 안개 숲의 말랑이', giver: 'modgudr', desc: '나루 북쪽 서리 안개 숲에 서리 말랑이가 불어나 망자들이 쉬어 가는 길을 얼려 버렸다. 서리 말랑이 30마리를 치우자.', goal: { kill: 'frostjelly', n: 30 }, reward: { gold: 135000, xp: 17000, items: ['stone', 'stone', 'hp_m', 'hp_m', 'mistrune'] }, next: 'f2', minLv: 80 },
  f2: { main: true, name: '[6막] 녹지 않는 얼음', giver: 'modgudr', desc: '얼음 송곳 정령의 결정은 매번 같은 모양으로 얼어붙는다고 한다. 얼음 송곳 결정 8개를 모아 모드구드에게 가져가자.', goal: { item: 'iciclecrystal', n: 8 }, reward: { gold: 140000, xp: 18000, items: ['ap_e', 'stone', 'stone', 'mistrune'] }, next: 'f3', minLv: 82 },
  f3: { main: true, name: '[6막] 얼어붙은 샘', giver: 'modgudr', desc: '서리 안개 숲 북쪽의 얼어붙은 샘 흐베르겔미르. 모든 강이 시작되는 샘의 정령 흐베라가 샘을 얼려 버렸다. 흐베라를 쓰러뜨리자.', goal: { kill: 'hvera', n: 1 }, reward: { gold: 150000, xp: 29500, items: ['sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust'] }, next: 'f4', minLv: 83 },
  f4: { main: true, name: '[6막] 안개 거인의 골짜기', giver: 'modgudr', desc: '엘리바가르 얼음 강 북쪽 안개 거인의 골짜기. 안개 거인 무르크가 분신 셋과 함께 나타난다. 무르크를 쓰러뜨리자.', goal: { kill: 'murkr', n: 1 }, reward: { gold: 160000, xp: 31000, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'mistrune', 'mistrune'] }, next: 'f5', minLv: 86 },
  f5: { main: true, name: '[6막] 세 번째 뿌리', giver: 'modgudr', desc: '얼음 강 동쪽 끝, 세계수의 세 번째 뿌리. 뿌리를 갉는 용 니드호그를 쓰러뜨리자.', goal: { kill: 'nidhogg', n: 1 }, reward: { gold: 200000, xp: 66000, items: ['ap_e', 'ap_e', 'sp_e', 'sp_e', 'stone', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust', 'mistrune', 'mistrune', 'mistrune'] }, next: 'g0', minLv: 89 },
  f_s1: { name: '[서브] 등불 따라 집으로', giver: 'signy', after: 'f0', desc: '길 잃은 망자 아이 시그니의 등불이 깨졌다. 엘리바가르 얼음 강의 얼음 까마귀가 물어 간 등불 유리 조각 6개를 모아 시그니에게 가져가자.', goal: { item: 'lampglass', n: 6 }, reward: { gold: 100000, xp: 15500, items: ['ap_e', 'stone', 'stone', 'mistrune', 'mistrune'] }, minLv: 86 },
  // ── 종막 헬헤임 (v0.49) ──
  g0: { main: true, name: '[종막] 헬의 성문', giver: 'hermod', desc: '굘 다리 너머 헬의 성문 마을 헬그린드. 먼저 와 있던 오딘의 전령 헤르모드가 마을 끝 돌 정자의 죽은 빛의 신 발드르를 만나 보라고 한다(대화).', goal: { talk: 'baldr' }, reward: { gold: 210000, xp: 12500, items: ['hp_m', 'hp_m', 'hp_m', 'mp_m', 'mp_m', 'mp_m'] }, next: 'g1', minLv: 90 },
  g1: { main: true, name: '[종막] 회색 망자의 들', giver: 'hermod', desc: '성문 동쪽 회색 망자의 들. 해골 창병들이 성으로 가는 길을 막고 있다. 해골 창병 30마리를 쓰러뜨리자.', goal: { kill: 'helspear', n: 30 }, reward: { gold: 215000, xp: 21000, items: ['stone', 'stone', 'hp_m', 'hp_m', 'ap_e'] }, next: 'g2', minLv: 90 },
  g2: { main: true, name: '[종막] 가름의 굴', giver: 'hermod', desc: '회색 망자의 들 북쪽 그니파헬리르. 헬의 문을 지키는 사냥개 가름은 쇠말뚝에 사슬로 묶여 있다. 가름을 쓰러뜨리자.', goal: { kill: 'garm', n: 1 }, reward: { gold: 230000, xp: 34000, items: ['sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust'] }, next: 'g3', minLv: 91 },
  g3: { main: true, name: '[종막] 나글파르 선착장', giver: 'hermod', desc: '칼날 강 슬리드 남쪽 나글파르 선착장. 망자의 손톱으로 짓는 배의 선장 흐림이 손톱 더미 3곳에서 선원을 불러낸다. 흐림을 쓰러뜨리자.', goal: { kill: 'hrym', n: 1 }, reward: { gold: 240000, xp: 36000, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust'] }, next: 'g4', minLv: 94 },
  g4: { main: true, name: '[종막] 그림자 회랑', giver: 'hermod', desc: '칼날 강 북쪽 그림자 회랑. 헬의 그림자는 너의 기술을 흉내 낸다. 그림자를 쓰러뜨리자.', goal: { kill: 'helshadow', n: 1 }, reward: { gold: 250000, xp: 37500, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust'] }, next: 'g5', minLv: 96 },
  g5: { main: true, name: '[종막] 엘류드니르 성 해자', giver: 'hermod', desc: '칼날 강 동쪽 끝, 헬의 성을 두른 독의 해자. 세계뱀 요르문간드가 잠든 채 해자를 지키고 있다. 요르문간드를 쓰러뜨리자.', goal: { kill: 'jormungandr', n: 1 }, reward: { gold: 270000, xp: 38000, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust'] }, next: 'g6', minLv: 97 },
  g6: { main: true, name: '[종막] 헬의 옥좌', giver: 'hermod', desc: '해자 위 성문 너머 헬의 옥좌 엘류드니르. 반은 산 자, 반은 망자의 얼굴을 한 마왕 헬을 쓰러뜨리자.', goal: { kill: 'hel', n: 1 }, reward: { gold: 400000, xp: 77500, items: ['ap_e', 'ap_e', 'sp_e', 'sp_e', 'stone', 'stone', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust', 'dust', 'dust'] }, next: null, minLv: 98 },
  g_s1: { name: '[서브] 이름 없는 무덤', giver: 'baldr', after: 'g0', desc: '발드르의 돌 정자 곁에 이름이 지워진 무덤이 있다. 칼날 강 슬리드의 망각의 영혼불이 삼킨 이름 조각 6개를 모아 발드르에게 가져가자.', goal: { item: 'namepiece', n: 6 }, reward: { gold: 150000, xp: 18500, items: ['ap_e', 'stone', 'stone', 'soulorb', 'soulorb'] }, minLv: 95 },
  d_s1: { name: '[서브] 프레이야의 큰 고양이', giver: 'solbi', after: 'd0', desc: '프레이야의 수레를 끄는 큰 고양이 한 마리가 황금빛 보리 평원에서 길을 잃었다. 평원 북동쪽 풍차 근처에서 고양이를 찾아 말을 걸자.', goal: { talk: 'freyjacat' }, reward: { gold: 24000, xp: 4350, items: ['ap_e', 'stone', 'stone', 'greenrune', 'greenrune'] }, minLv: 55 },
  c_s1: { name: '[서브] 아이 거인의 첫 사냥', giver: 'mokk', after: 'c0', desc: '아이 거인 뫼크가 첫 사냥에 나가고 싶어 한다. 대신 오로라 설원의 서리 늑대 15마리를 사냥해 뫼크에게 사냥 이야기를 들려주자.', goal: { kill: 'frostwolf', n: 15 }, reward: { gold: 9000, xp: 4250, items: ['ap_e', 'stone', 'stone', 'frostrune', 'frostrune'] }, minLv: 40 },
  b_s2: { name: '[서브] 저주받은 금화', giver: 'dvalin', desc: '탐욕의 드베르그 망령이 지닌 금화에는 파프니르의 저주가 묻어 있다. 저주받은 금화 8개를 모아 상인 드발린에게 가져가자.', goal: { item: 'cursedcoin', n: 8 }, reward: { gold: 7000, xp: 2900, items: ['sp_e', 'stone', 'stone', 'redrune'] }, minLv: 32 },
  a_s1: { name: '[서브] 흩어진 노래', giver: 'bard', desc: '빛나비와 수정뿔 사슴이 요정의 노래 조각을 삼켜 버렸다. 노래 조각 6개를 모아 음유시인 리엘에게 가져가자.', goal: { item: 'song', n: 6 }, reward: { gold: 900, xp: 545, items: ['ap_e', 'stone', 'stone'] }, minLv: 12 },
  ev_start: { global: true, name: '<특전 이벤트> 준비를 함께하는 자', giver: 'chief', devEvent: true, desc: '노말 모드 특전! 받으면 바로 완료된다. 촌장 호빈에게 다시 말을 걸어 보상을 받자.', goal: { event: true }, reward: { gold: 30000, xp: 0, items: ['ev_start_gear', 'elixir:300'] } },
  p_guide: { global: true, name: '[안내] 몸에 새기는 기술', giver: 'elara', after: 'a0', desc: '알프헤임부터 몬스터가 지금 직업에 맞는 패시브 스킬북을 떨어뜨린다고 한다. 요정 수호자 엘라라에게 패시브 스킬 이야기를 듣자.', goal: { guide: true }, reward: { gold: 0, xp: 0, items: ['pb_calm_1'] } },
  s1: { name: '[서브] 대장간의 톱니바퀴', giver: 'smith', desc: '고블린들이 지닌 녹슨 톱니 5개를 모아 대장장이 브론에게 가져가자.', goal: { item: 'gear', n: 5 }, reward: { gold: 150, xp: 85, items: ['stone', 'stone'] }, minLv: 4 },
  s2: { name: '[서브] 잃어버린 리본', giver: 'mina', desc: '미나의 리본을 동굴 박쥐 우두머리가 물어 갔다. 이끼 동굴에서 되찾아 오자.', goal: { item: 'ribbon', n: 1 }, reward: { gold: 200, xp: 170, items: ['deco_ribbon'] }, minLv: 6 },
  h_job3: { auto: true, global: true, name: '세 번째 길', giver: 'trainer', desc: '전직 교관 레아가 연 시험장에서 「지난 루프의 나」를 넘어서자.', goal: { kill: 'pastme', n: 1 }, reward: { gold: 0, xp: 0, items: [] } },   // v0.77 3차 전직
};

// NPC
const NPCS = {
  chief: { name: '촌장 호빈', color: '#8b6b4a', hair: '#e8e8e8', beard: true, title: '새싹 마을 촌장' },
  infkeeper: { name: '틈지기', color: '#5a3d8a', hair: '#d9c8ff', beard: true, title: '틈의 쉼터' },   // v0.55 무한 모드
  infmerchant: { name: '떠도는 상인', color: '#4a3a6a', hair: '#8a7ab0', title: '틈의 잡화', shop: true },
  merchant: { name: '상인 도리', color: '#3f7fbf', hair: '#5b3a1e', title: '잡화 상점', shop: true },
  smith: { name: '대장장이 브론', color: '#6b4a3a', hair: '#c0502e', beard: true, title: '강화 · 대장간', smithy: true },
  trainer: { name: '전직 교관 레아', color: '#c94f7c', hair: '#2b2b44', title: '전직 교관', trainer: true },
  mina: { name: '미나', color: '#ffb2d0', hair: '#f2c94c', small: true, title: '상인의 딸' },
  elara: { name: '요정 수호자 엘라라', color: '#5fd3c4', hair: '#fff2b3', elf: true, title: '리오스의 수호자' },
  fio: { name: '요정 상인 피오', color: '#ffb3d9', hair: '#a7f0d0', elf: true, small: true, title: '상점 · 강화', shop: true, smithy: true },
  bard: { name: '음유시인 리엘', color: '#b48cff', hair: '#ffd6a5', elf: true, title: '떠도는 음유시인' },
  eitri: { name: '명장 에이트리', color: '#7a4a2a', hair: '#c0502e', beard: true, title: '대장간 · 강화 · 룬 부여', smithy: true, runes: true },
  dvalin: { name: '상인 드발린', color: '#4f6a3a', hair: '#e8e8e8', beard: true, title: '드베르그 상점', shop: true },
  nar: { name: '나르', color: '#8a6a3a', hair: '#6b3a1e', beard: true, title: '이발디의 막내' },
  skadi: { name: '사냥꾼 스카디', color: '#c9d6e3', hair: '#e6edf5', big: true, title: '스림헤임의 주인' },
  grid: { name: '그뤼드', color: '#8a5a44', hair: '#d9d4cc', big: true, title: '잡화점', shop: true },
  mokk: { name: '뫼크', color: '#b5834f', hair: '#6b4a2a', title: '아이 거인' },
  freyja: { name: '여신 프레이야', color: '#f2c6d8', hair: '#f5d27a', big: true, title: '바니르의 여신' },
  njord: { name: '뇨르드', color: '#3f6a8a', hair: '#d9d4cc', beard: true, big: true, title: '바다의 신 · 선착장 상점', shop: true, smithy: true },
  solbi: { name: '솔비', color: '#e8a05a', hair: '#7a4a2a', small: true, title: '고양이 돌보는 아이' },
  freyjacat: { name: '프레이야의 큰 고양이', color: '#c9a06a', hair: '#c9a06a', title: '길 잃은 수레 고양이' },
  sinmara: { name: '신마라', color: '#a8282a', hair: '#1a1214', big: true, title: '불꽃 성채의 안주인' },
  logi: { name: '로기', color: '#5a3a22', hair: '#ff8a2a', title: '불꽃 상점 · 대장간', shop: true, smithy: true },
  iska: { name: '이스카', color: '#c97a3a', hair: '#c0502e', small: true, title: '불씨 지키는 아이' },
  surtr: { name: '불의 거인 수르트', color: '#5a2218', hair: '#ff7a2a', beard: true, big: true, title: '깨어난 무스펠의 왕' },
  modgudr: { name: '모드구드', color: '#3a4a5e', hair: '#dfe8f0', big: true, title: '굘 다리의 다리지기' },
  frosti: { name: '프로스티', color: '#7a5a3a', hair: '#e8eef2', beard: true, small: true, title: '서리 드베르그 상점 · 대장간', shop: true, smithy: true },
  signy: { name: '시그니', color: '#8ab0c8', hair: '#c8d8e4', small: true, title: '길 잃은 망자 아이' },
  nidhogg_rest: { name: '니드호그', color: '#1e2a3a', hair: '#b26bff', big: true, title: '사슬이 풀린 뿌리의 용' },
  hermod: { name: '헤르모드', color: '#c9a050', hair: '#e8d8a8', title: '오딘의 전령' },
  grima: { name: '그리마', color: '#4a4258', hair: '#d8d0e0', title: '망자 상점 · 대장간', shop: true, smithy: true },
  baldr: { name: '발드르', color: '#e8e0c8', hair: '#fff2b3', big: true, title: '죽은 빛의 신' },
  torvald: { name: '나무꾼 토르발', color: '#6b4a2a', hair: '#c0502e', beard: true, title: '마을 뒷길의 나무꾼', hardOnly: true },   // v0.52 하드 전용 NPC
  stone: { name: '연대기 석판', statue: true, title: '회차 선택' },
};

// v0.72 물약 드랍: 몬스터 레벨 → 등급별 비중(%). 사이 레벨은 이어서 계산. d.lv 는 회차 · 무한 모드 · 아스가르드에서 이미 올라간 레벨
const POTION_DROP = {
  hp: { ids: ['hp_s', 'hp_m', 'hp_l', 'hp_x'], tbl: [[1, [100, 0, 0, 0]], [8, [60, 40, 0, 0]], [20, [15, 85, 0, 0]], [30, [0, 100, 0, 0]], [50, [0, 60, 40, 0]], [80, [0, 10, 90, 0]], [99, [0, 0, 100, 0]], [100, [0, 0, 85, 15]], [180, [0, 0, 60, 40]], [250, [0, 0, 30, 70]]] },
  mp: { ids: ['mp_s', 'mp_m', 'mp_x'], tbl: [[1, [100, 0, 0]], [8, [80, 20, 0]], [20, [30, 70, 0]], [30, [0, 100, 0]], [99, [0, 100, 0]], [100, [0, 75, 25]], [180, [0, 40, 60]], [250, [0, 10, 90]]] },
};
function potionWeights(k, lv) {
  const t = POTION_DROP[k].tbl; if (lv <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (lv <= t[i][0]) { const [a, A] = t[i - 1], [b, B] = t[i], f = (lv - a) / (b - a); return A.map((v, j) => v + (B[j] - v) * f); }
  return t[t.length - 1][1];
}
function rollPotion(k, lv) { const w = potionWeights(k, lv), ids = POTION_DROP[k].ids; let r = Math.random() * 100; for (let i = 0; i < ids.length; i++) { if (r < w[i]) return ids[i]; r -= w[i]; } return ids[w.reduce((m, v, i) => v > 0 ? i : m, 0)]; }

const SHOP_LIST = ['hp_s', 'hp_m', 'hp_l', 'mp_s', 'mp_m', 'recall', 'stone'];

// 강화 성공률
function enhRate(lv) { // lv: 현재 강화 단계 → lv+1 시도
  lv = Math.min(lv, 19);   // v0.40: 제작자 모드의 +20 이후 시도는 +20 시도(19→20)와 같은 확률
  if (lv < 5) return 1 - lv * 0.05;
  if (lv < 10) return 0.7 - (lv - 5) * 0.075;
  if (lv < 15) return 0.35 - (lv - 10) * 0.05;
  return Math.max(0.03, 0.1 - (lv - 15) * 0.0175);
}
function itemLoopN(lv) { return lv > 250 ? 4 : lv > 180 ? 3 : lv > 100 ? 2 : 1; }   // v0.51.3: 장비 레벨로 본 회차 (하드 101~180 · 나이트메어 181~250 · 헬 251~)
const ENH_FLOOR = 10, ENH_FLOOR2 = 15;   // v0.94 · v0.95: 이 두 단계에서는 실패해도 안 내려감 (그 위에서만 한 단계 하락 · 가루도 그때만 씀)
function enhDrops(lv) { return lv > ENH_FLOOR && lv !== ENH_FLOOR2; }
// v0.95 「스쿨드의 보은」: +15 ~ +19 에서 실패할 때마다 그 장비 · 그 단계에 금실 한 가닥. 다 모이면 다음 강화는 반드시 성공
const SKB_MAX = { 15: 10, 16: 12, 17: 15, 18: 20, 19: 25 };
function skbMax(it) { return it ? SKB_MAX[it.enh || 0] || 0 : 0; }   // 0 = 이 단계에는 없음
function skbN(it) { return Math.min(skbMax(it), (it.skb && it.skb[it.enh]) || 0); }
function skbFull(it) { return skbMax(it) > 0 && skbN(it) >= skbMax(it); }
function enhRateOf(it) { return skbFull(it) ? 1 : enhRate(it.enh); }
// 강화 한 번 (대장간 · 담금질 공용): 성공이면 그 단계의 금실을 비우고 +1, 실패면 금실 +1. 하락 · 비용은 부르는 쪽에서
function enhRoll(it) {
  const mx = skbMax(it), full = skbFull(it), lv = it.enh;
  if (full || Math.random() < enhRate(lv)) { if (it.skb) { delete it.skb[lv]; if (!Object.keys(it.skb).length) delete it.skb; } it.enh++; return { ok: true, full }; }
  if (mx) (it.skb || (it.skb = {}))[lv] = skbN(it) + 1;
  return { ok: false, n: mx ? it.skb[lv] : 0, mx, lv };
}
function enhCost(item) { return { gold: Math.round(50 + item.lv * 15 * (1 + item.enh * 0.35)), stone: (1 + Math.floor(item.enh / 5)) * itemLoopN(item.lv) }; }
