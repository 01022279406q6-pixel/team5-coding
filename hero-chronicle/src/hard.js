// ===== 영웅 연대기 — 하드 회차(2번째 루프 「기억하는 자들」) (v0.52) =====
// 대본: docs/스크립트_하드.md. build.py 에서 boss.js 다음, render.js 앞에 합쳐짐.
// 여기 있는 것: 하드 대사(NPC 평상시 · 메인 퀘스트 바뀜) · 하드 퀘스트 · 기억 조각 · 금이 간 룬 · 헬의 시험 · 헤르모드전 · 하드 엔딩
// 게임 코드가 부르는 곳: switchLoop → hardOnSwitch · loadMap → hardMapEnter · hardBossMsg · killMob → hardKill
//   doPattern → hardPattern · 매 프레임 hardTick · ui.js talk → hardLines / qText · loopMon → HARD_ENRAGE
function isHard() { return !!(P && P.mode === 'hard'); }
function memCount() { return P ? Object.keys(P.flags || {}).filter(k => k.startsWith('mem_')).length : 0; }   // 기억 조각 (「오늘은 다르게」 퀘스트마다 하나)
function hName(t) { return String(t).split('{이름}').join(esc(P.name)); }

// ---------- 하드 퀘스트 (loop: 그 회차에서만 · auto: NPC가 주지 않고 이야기 흐름에서 자동 수락) ----------
Object.assign(QUESTS, {
  h_m0: { main: true, loop: 'hard', auto: true, name: '[하드] 같은 아침', giver: 'mina', desc: '미나는 이 아침을 기억한다고 한다. 새싹 마을의 연대기 석판을 살펴보고 미나에게 돌아가자.', goal: { talk: 'stone' }, reward: { gold: 5, xp: 15, items: ['hp_l', 'hp_l'] }, minLv: 1 },
  h_g6: { loop: 'hard', auto: true, name: '[하드 종막] 헬의 시험', giver: 'hermod', desc: '헬의 「삶」 · 「죽음」 저울 위에서 피해 없이 연속으로 살아남자. (3번 연속 · 기억 조각 8개면 2번 연속. 한 번이라도 다치면 처음부터)', goal: { trial: true }, reward: { gold: 120000, xp: 20000, items: ['stone', 'stone', 'stone', 'dust', 'dust'] }, minLv: 98 },
  h_g7: { loop: 'hard', auto: true, name: '[하드 종막] 뿔나팔을 부는 자', giver: 'hermod', desc: '헬의 시험을 끝낸 순간 뿔나팔을 불며 나타난 오딘의 전령 헤르모드를 쓰러뜨리자.', goal: { kill: 'hermod', n: 1 }, reward: { gold: 150000, xp: 25000, items: ['ap_e', 'sp_e', 'stone', 'stone', 'stone', 'dust', 'dust', 'dust'] }, minLv: 98 },
});
const HARD_QUEST_TEXT = {
  h_m0: { offer: '{이름}! 너도 기억하지? 이 아침. 그롬, 무지개 다리, 엄청 큰 용, 그리고… 하늘이 실처럼 풀리는 거. 아무도 내 말을 안 믿어. 석판한테 가 봐. 석판은 거짓말 안 하니까.',
    done: '석판에 실이 두 줄 빛나지? 그게 우리 기억이래. 있잖아, 이번엔 다르게 하자. 매번 다치는 사람들, 매번 잃어버리는 것들. 우리가 기억하니까, 이번엔 지킬 수 있잖아.' },
  h_g6: { offer: '왔구나. 이번엔 기억을 들고 왔군.', done: '됐다.' },
  h_g7: { offer: '거기까지다, 헬.', done: '…훌륭하다.' },
};

// ---------- 하드 대사 ----------
// NPC 평상시: 노말 목록에 더해 무작위 (스크립트 2-1 · 3-1 …)
const HARD_TALK = {
  stone: ['석판의 룬 두 줄이 빛난다. 한 줄은 금빛, 한 줄은 저녁노을 빛. "두 번째 실이 감긴다—"', '석판 아래쪽, 거꾸로 새겨졌던 룬이 바로 서 있다. 누군가 이번에는 제대로 읽으라는 듯이.', '(석판에 손을 대자 낯익은 목소리가 아주 멀리서 들린다) "…오딘의 전령을 믿지 마."'],
  chief: ['이상하구먼. 오늘 아침 분수 물소리가… 어제랑 똑같은 박자였어.', '자네 얼굴을 보니 왠지 미안한 마음이 드네. 왜인지는 모르겠지만.'],
  merchant: ['물약 사러 왔죠? …아, 또 같은 말을 할 뻔했네요. 이번엔 큰 물약도 들여놨어요!', '미나가 요즘 이상한 소리를 해요. 오늘 일어날 일을 다 안대요.'],
  smith: ['이 망치질 소리, 몇 번째 듣는 것 같지 않나? …나만 그런가.'],
  trainer: ['당신 몸에 남은 기술의 흔적… 이건 처음 배우는 사람의 몸이 아니에요.', '세 번째 길이 열릴 때가 됐어요. Lv 100이 되면 다시 찾아오세요.'],
  mina: ['{이름}! 또 만났네. …"또"라는 말, 이상하지? 근데 진짜 또야.', '오늘 저녁에 고블린들이 마을 뒷길로 와. 토르발 아저씨가 장작 패러 갔다가 다쳐. 매번.', '꿈에서 하늘이 금빛 실로 풀리는 걸 봤어. 그다음엔 늘 오늘 아침이야.'],
  torvald: ['장작은 저녁 전에 패 둬야지. 밤엔 들판이 시끄럽거든.', '미나 녀석이 오늘은 뒷길에 가지 말래. 꿈을 꿨다나. 애들이란, 참.'],
  elara: ['당신이 무지개 다리를 건너올 줄 알았어요. 꿈에서… 아니, 기억에서.', '리오스의 노래가 한 소절 모자라요. 매번 같은 곳에서 끊겨요. 당신은 그 소절을 들은 적 있나요?', '오딘의 룬이 금이 가 있다고요? …룬은 금이 가지 않아요. 누군가 억지로 당기지 않는 한.'],
  fio: ['어서 와요! …당신, 이 진열대 순서를 이미 외우고 있죠? 눈이 바로 그쪽으로 가던데.'],
  bard: ['나는 노래의 마지막 소절을 늘 잊어버려요. 기억이 안 나는 게 아니라… 매번 누가 가져가는 것 같아요.', '나방 여왕은 빛을 먹어요. 노래도 빛이에요. 아마 거기 있을 거예요.'],
  eitri: ['궁니르의 톱니가 또 사라졌다. 또? 내가 왜 또라고 했지. 처음 잃어버린 건데.', '그 금 간 룬 좀 보여 줘 봐. …이건 망치로 낸 금이 아니야. 위에서 당겨서 생긴 금이다.'],
  dvalin: ['저주받은 금화는 오늘도 굴러다니지. 매번 같은 자리에서 같은 쪽 면으로.'],
  nar: ['아버지 투구… 용광로 기사가 녹여 버리는 거 봤어. 몇 번이나. 근데 아무도 안 믿어.', '형들은 내가 악몽을 꾼대. 악몽이 매일 똑같을 수도 있나?'],
  skadi: ['사냥꾼은 발자국을 읽지. 그런데 네 발자국은… 이미 이 눈밭에 찍혀 있던 것과 똑같아.', '흐룽니르의 포효를 버티는 법을 알려 주려 했는데, 넌 벌써 아는 눈치구나.'],
  grid: ['눈보라가 매일 같은 시간에 분다. 거인 날씨가 원래 그렇다지만… 너무 정확해.'],
  mokk: ['나 서리 늑대한테 물렸었어. 다리를. 근데 오늘 아침에 일어나니까 멀쩡해. 이상하지?', '이번엔 첫 사냥 꼭 성공하고 싶어. 형아가 지켜봐 줄래?'],
  freyja: ['나는 황금 눈물을 흘리지. 슬플 때마다. 요즘은… 아침마다 울어. 이유도 모른 채.', '오딘은 내 남편을 찾아 준다고 했어. 몇 번이나 약속했지. 몇 번이나.'],
  njord: ['바다는 같은 파도를 두 번 치지 않아. 그런데 요즘 이 선착장 파도는 매일 같아. 바다가 병든 걸까.'],
  solbi: ['큰 고양이가 또 길을 잃었어. 또. 내가 "또"라고 하면 다들 웃어.', '프레이야 님이 우는 날엔 늪의 마녀들이 웃어. 매번 그래.'],
  sinmara: ['불은 같은 모양으로 두 번 타지 않아. 그런데 이 성채의 불은 매일 같은 춤을 춰.', '수르트가 깨어나는 날을 나는 알아. 늘 같은 날이니까.'],
  logi: ['불꽃 상점 영업 중! …손님, 내가 할 농담을 먼저 하지 마요. 재미없잖아요.'],
  iska: ['내 등잔은 오늘 꺼져. 레바테인이 불타오르는 순간에. 꺼지면… 나도 사라져.', '매번 꺼지는 걸 봤어. 그래도 아침이면 다시 켜져 있어. 그래서 무서워.'],
  surtr: ['실 없는 자여. 나는 매번 같은 검으로 같은 세계를 태운다. 그게 정해진 운명이라 들었다. 누가 정했는지는… 너도 이제 짐작하겠지.'],
  modgudr: ['굘 다리를 건너는 산 자는 드물다. 그런데 네 발소리는… 이 다리가 기억하는 소리구나.', '다리지기는 건넌 자의 이름을 적는다. 네 이름이 장부에 여러 번 적혀 있어. 같은 글씨로.'],
  frosti: ['서리는 같은 무늬로 두 번 앉지 않아. 그런데 이 창문 서리는 매일 아침 같은 무늬야.'],
  signy: ['나 다리 건너는 꿈을 꿔. 다리 끝에 가면 사라져. 매번.', '등불 따라 집에 가는 길, 이번엔 끝까지 갈 수 있을까?'],
  nidhogg_rest: ['또 너냐, 실 없는 자. 이번엔 네 눈이 다르군. 뿌리를 갉는 건 내 굶주림이 아니라 누군가의 명령이었다는 걸… 다음번엔 말해 줄지도 모르지.'],
  hermod: ['오딘의 전령 헤르모드다. …"또" 만났다고? 무슨 소리지. 우린 처음이다. 처음이어야 한다.', '4천왕을 쓰러뜨리면 옥좌가 열린다. 그다음 일은 걱정하지 마라. 뿔나팔은 내가 분다.', '발드르의 말은 듣지 마라. 특히 이번에는.'],
  grima: ['숨 쉬는 손님, 또 왔구먼. 망자는 손님 얼굴을 잊지 않아. 산 자들만 잊지.'],
  baldr: ['이번엔 네가 나를 먼저 알아봤구나. 좋은 징조다.', '겨우살이 화살은 누가 쐈을까. 늘 같은 각도로. 그 각도를 따라가면 높은 곳에 닿는다. 아주 높은 곳.', '헤르모드는 오딘의 전령이다. 전령은 말을 전할 뿐이지. 그런데 그가 전하는 말이, 매번 한 글자도 다르지 않다는 걸 아느냐?'],
};
// 하드 클리어 뒤 새싹 마을 (스크립트 10-3) — 이 대사만 나옴
const HARD_CLEAR_TALK = {
  mina: ['{이름}! 봤어? 하늘에서 커다란 베틀이 거꾸로 돌았어! …나 이번엔 하나도 안 잊어버렸어. 너도지?'],
  chief: ['자네, 오늘따라 어깨가 가벼워 보이는구먼. 무거운 걸 하나 내려놓은 사람처럼.'],
  stone: ['룬이 세 줄 빛난다. 세 번째 줄은 핏빛이다 — 「손잡은 적들」. (다음 업데이트)'],
};
function hardLines(npc) {
  const base = TALK[npc] || [];
  if (!isHard()) return base;
  if (P.flags.hardClear && HARD_CLEAR_TALK[npc]) return HARD_CLEAR_TALK[npc].map(hName);
  let add = (HARD_TALK[npc] || []).slice();
  if (npc === 'hermod' && memCount() >= 4) add.push('네 손에 감긴 그 실, 어디서 났지? …아니다. 묻지 않겠다.');
  return base.concat(add).map(hName);
}
// 메인 퀘스트 대사 (offer · done 은 바꿔 쓰기, add 는 노말 완료 대사 끝에 한 줄 덧붙이기)
const HARD_QTEXT = {
  m1: { offer: '오, 자네가 그 견습 모험가… 아니, 견습이라기엔 눈빛이 너무 단단하구먼. 들판의 말랑이 10마리만 혼내 주게나.', done: '벌써? 허허, 마치 말랑이들이 어디서 튀어나올지 다 아는 사람 같았네.' },
  m2: { add: '…그런데 자네, 이 문장을 보고도 놀라지 않는군. 본 적이 있나?' },
  m3: { add: '참, 미나가 그러는데 왕 말랑이가 오늘 왼쪽으로 먼저 뛴대요. 맞았어요?' },
  m4: { done: '이미 길을 걷고 있군요. 그것도 아주 멀리까지. …그렇다면 제가 줄 건 다음 길이에요. 세 번째 길은 Lv 100부터예요.' },
  m5: { offer: '큰일이네! 헬의 선봉장 그롬이… 왜 그런 얼굴인가? 마치 이 말을 수십 번 들은 사람처럼. 아무튼 북쪽 진지의 붉은 포탈이네. 이번에도… 아니, 부탁하네.', done: '해냈구먼! 그런데 이 룬… 지난번… 아니, 내가 본 적 없는 금이 가 있군. 방금 아스가르드의 전령이 다녀갔네. 금발에 흰 망토, 허리에 뿔나팔. "용사는 아홉 세계를 돌며 라그나로크를 막으라." 똑같은 말을 또… 아니, 처음 듣는 말이지. 왜 또라고 했을까.' },
  a0: { done: '…역시 왔군요. 당신을 처음 보는데, 당신이 올 줄 알았어요. 이상하죠? 이곳 알프헤임의 빛이 시들고 있어요. 이번에는 조금 더 빨리.' },
  a1: { add: '들판 꽃이 지난번보다 하루 일찍 시들었어요. 루프도 지치는 걸까요.' },
  a2: { add: '나방 여왕이 삼킨 빛 속에서 노랫소리가 들렸다고요? …리엘에게 말해 줘요.' },
  a3: { add: '수호자가 쓰러지며 \'또 너구나\'라고 했다고요. 숲도 기억하나 봐요.' },
  a4: { offer: '빛의 전당의 단장 에이린. 오딘의 룬을 지키는 기사예요. 지난번… 그녀는 마지막에 검을 거뒀다고 기억해요. 이번엔 어떨지 모르겠어요.', done: '금이 간 룬… 실이 하늘로 이어져 있네요. 이 실, 저는 보이지 않아요. 당신에게만 보이는 거예요. 그 실을 따라가면 무엇이 있을까요?' },
  b0: { done: '엘라라가 보낸 용사라고? 흠, 이상하군. 나는 네가 내려올 줄 알고 화로를 미리 데워 놨다. 왜 그랬는지는 나도 모르겠어.' },
  b1: { add: '숯불이 오늘은 한 번도 안 꺼졌어. 네가 일하는 순서가 너무 정확해서 무서울 정도야.' },
  b2: { add: '톱니에 금빛 실이 감겨 있었다고? 내 눈엔 안 보인다만… 조심해라.' },
  b3: { add: '골렘이 쓰러지면서 같은 말을 세 번 반복했다고? 녀석의 심장 룬이 고장 났나 보군.' },
  b4: { add: '브로크의 망령이 \'아홉 번째도 똑같은 망치질\'이라고 했다고? …아홉 번째라니.' },
  b5: { offer: '파프니르. 황금에 눈이 먼 용이지. 놈의 독 브레스는 알지? …안다는 얼굴이구먼. 그럼 하나만 더. 이번엔 금화 비가 굳는다는 소문이 있다.', done: '또 금이 간 룬이로군. 실이 아까보다 더 팽팽해. 마치 누군가 저 위에서 실패를 감는 것처럼.' },
  c0: { done: '에이트리가 보냈다고? 흥. 근데 너, 이 승강기 손잡이를 돌리는 방향을 어떻게 알았지? 여기 사는 거인들도 자주 헷갈리는데.' },
  c1: { add: '말랑이까지 얼어붙는 눈보라야. 그런데 넌 춥지도 않은 얼굴이군.' },
  c2: { add: '산양 기수들이 \'그 녀석이 또 왔다\'고 도망쳤대. 너, 여기 와 본 적 있어?' },
  c3: { add: '베르그리시가 굴러올 길을 미리 피했다며? 사냥꾼 자질이 있군.' },
  c4: { add: '환술사의 분신이 \'진짜는 늘 왼쪽\'이라고 했다고? …그 말이 맞았나 보군.' },
  c5: { offer: '흐룽니르. 돌 심장의 서리 거인. 포효로 땅을 얼리지. 이번엔 놈의 심장에서 파편이 떨어진다는 소문이 있어. 파편부터 깨라. 사냥은 약한 곳부터야.', done: '쓰러뜨렸군. 그 금 간 룬, 실이 하늘로 이어져 있다고? 사냥꾼은 덫의 줄을 보면 덫 놓은 놈을 찾지. …그 실 끝에 있는 놈이 누군지, 나도 궁금해지는군.' },
  d0: { done: '스카디의 편지로군. …읽기도 전에 네가 내용을 아는 얼굴이야. 그 아이 글씨가 그렇게 읽기 쉬웠나?' },
  d1: { add: '황금 들판 말랑이까지 금빛이 됐어. 프레이야의 눈물이 들판까지 번졌나 봐.' },
  d2: { add: '꿀 방울이 아침 이슬보다 먼저 맺혔어. 시간이 조금씩 앞당겨지고 있어.' },
  d3: { add: '힐디스빈이 \'또 같은 기둥에 부딪혔다\'고 투덜댔다고? …그 아이 고집은 루프보다 세구나.' },
  d4: { add: '쌍둥이 마녀가 서로 \'이번엔 네가 먼저 쓰러져\'라고 싸웠다고? 그들도 기억하는 거야.' },
  d5: { offer: '브륀힐드. 오딘의 발키리였던 아이야. 심판의 창을 두 번 내리꽂는다는 소문이 있어. 두 번째는 첫 번째와 반대쪽이 안전해.', done: '금 간 룬의 실… 나도 그 실을 본 적이 있어. 오딘의 손가락에 감겨 있던 실과 같은 빛이야. …아니, 내가 잘못 봤겠지.' },
  e0: { done: '프레이야가 보낸 자로군. 이 열기를 견디는 걸 보니… 마치 여러 번 이 문을 지나온 것 같구나.' },
  e1: { add: '협곡이 넘친 자리가 어제와 한 뼘도 다르지 않아.' },
  e2: { add: '불씨를 모았구나. 그중 하나가 이스카의 등잔에서 떨어진 거라면… 조심히 다뤄.' },
  e3: { add: '스콜이 해를 쫓다 말고 \'또 너냐\'고 짖었다지. 늑대도 기억하는구나.' },
  e4: { add: '스바르트오름이 같은 굴로 세 번 들어갔다가 나왔다고? 용암도 길을 잃는구나.' },
  e5: { offer: '레바테인. 수르트의 검이 스스로 깨어나 불꽃 줄기를 휘두르지. 이번엔 줄기가 도는 방향이 중간에 바뀐다는구나. 그리고… 이스카를 부탁해.', done: '검이 잠들었구나. 금 간 룬의 실이 불에도 타지 않는다고? 그건 이 세계의 실이 아니라는 뜻이야.' },
  f0: { done: '또… 아니, 처음 오는 손님이지. 장부에 네 이름이 벌써 적혀 있구나. 내가 적은 기억은 없는데.' },
  f1: { add: '안개 숲 말랑이가 너를 보고 먼저 도망쳤다고? 녀석들도 기억하는 모양이다.' },
  f2: { add: '녹지 않는 얼음 속에 금빛 실이 얼어 있었다고? 그 실은 이 세계 것이 아니야.' },
  f3: { add: '흐베라가 샘물이 \'같은 날만 흐른다\'고 울었다지.' },
  f4: { add: '무르크의 분신이 네 이름을 불렀다고? 안개는 오래된 기억을 머금는다.' },
  f5: { offer: '니드호그. 세계수의 세 번째 뿌리를 갉는 용. 망각의 안개를 뿜지. 이번엔 얼음 등불 중 하나가 가짜라더군. 꺼지면 터진다. 진짜 등불을 믿어.', done: '용이 쓰러졌구나. 금 간 룬이 여섯 개… 실이 모두 같은 곳으로 모여. 저 위, 아스가르드의 어딘가로.' },
  g0: { offer: '굘 다리를 건너왔군, 실 없는 자. 나는 오딘의 전령 헤르모드… 그 눈빛은 뭐지? 마치 내가 다음에 할 말을 아는 것처럼. 발드르를 만나 봐라. 오래 이야기하지는 말고.', done: '발드르가 너를 "다시" 만났다고 했다고? 죽은 자의 헛소리다. 할 일이나 하자.' },
  g1: { add: '창병들 투구의 숫자를 봤나? …봤겠지. 넌 매번 본다. (말하고 나서 입을 다문다)' },
  g2: { add: '가름이 \'이번엔 사슬이 둘\'이라고 했다고? 사냥개의 헛소리다.' },
  g3: { add: '흐림의 손톱 더미가 다시 생겼다고? 배가 떠나기를 바라는 자가 있는 모양이군.' },
  g4: { add: '그림자가 네 기술을 쓰며 \'전령을 보라\'고 했다고? …회랑은 거울이다. 거울은 거짓말을 한다.' },
  g5: { add: '세계뱀이 쓰러졌다. 옥좌가 열린다. …이번엔 조금 빠르군. 오딘께서 계산하신 것보다.' },
  g6: { offer: '헬의 옥좌. 마왕 헬이 기다린다. 쓰러뜨려라. 이번에도… 아니, 늘 그래 왔듯이.<br><span class="sd">(하드에서는 헬이 싸우지 않고 「헬의 시험」을 냅니다)</span>' },
};
function qText(id, k) {
  const base = (QUEST_TEXT[id] || {})[k] || '';
  const H = isHard() && HARD_QTEXT[id];
  if (H && H[k]) return hName(H[k]);
  if (H && k === 'done' && H.add) return hName(base) + `<br><br><span class="hardline">🌗 ${hName(H.add)}</span>`;
  return hName(base);
}
// 보스방 입장 · 분노 대사 (스크립트 2-4 · 3-4 …)
const HARD_BOSS_MSG = {
  grom: ['grom', '⚔️ 그롬: "헬 님의 선봉에… 어? 너 그 녀석이지? 지난번에 날 때려눕힌! …무슨 소리냐, 처음 보는 놈인데."'],
  elfCaptain: ['elfCaptain', '⚔️ 에이린: "멈춰라, 침입자. …그 눈빛. 너는 이 전당의 바닥 무늬를 이미 알고 있구나."'],
  mothQueen: [null, '🦋 빛을 먹는 나방 여왕이 노랫소리를 머금고 있다…'],
  fafnir: ['fafnir', '⚔️ 파프니르: "내 황금을 노리는 또 하나의… 아니, 같은 손이로구나. 그 손, 지난번에도 내 비늘을 벗겼지."'],
  brokk: ['brokk', '⚔️ 브로크: "아홉 번을 두드려도 같은 칼이 나온다… 열 번째는 다를까?"'],
  hrungnir: ['hrungnir', '⚔️ 흐룽니르: "돌 심장이 울린다… 네 발소리를 기억한다. 몇 번이나 이 심장을 깨뜨린 발소리다!"'],
  illusionist: [null, '⚔️ 환술사: "진짜는 늘 왼쪽… 그건 지난번 얘기지. 이번엔 다르다!"'],
  brynhild: ['brynhild', '⚔️ 브륀힐드: "심판받을 자여. …너는 이미 한 번 심판받았다. 그런데 왜 다시 이 자리에 서 있지?"'],
  witchfire: [null, '⚔️ 글로드: "이번엔 네가 먼저 쓰러져, 프로스타!" / 프로스타: "싫어. 지난번에도 내가 먼저였잖아!"'],
  laevateinn: [null, '🔥 수르트의 검이 너를 알아본다… 불꽃이 반대로 휘감긴다'],
  skoll: [null, '⚔️ 스콜: "해를 쫓다가 너를 쫓는다. 매번 똑같이!"'],
  nidhogg: ['nidhogg', '⚔️ 니드호그: "세 번째 뿌리는 달다… 그리고 너도. 몇 번째 맛보는 실 없는 자냐."'],
  hvera: [null, '⚔️ 흐베라: "샘은 같은 날만 흐른다. 너도 그 물에 발을 담갔지!"'],
  hermod: ['hermod_wrath', '⚔️ 오딘의 전령 헤르모드: "뿔나팔은 라그나로크를 알리는 소리가 아니다. 되감기의 신호다." (📯 뿔나팔 = 울리는 순간 대시로 넘기기 · 「오딘의 명령」 = 스킬 하나 5초 봉인)'],
};
const HARD_ENRAGE = {
  grom: '그롬: "크아악! 왜 네 녀석 주먹이 어디로 올지 내가 아는 거냐!"',
  elfCaptain: '에이린: "나는 이 검을 거둔 적이 있다… 아니, 그런 기억은 없다! 덤벼라!"',
  fafnir: '파프니르: "황금은 다시 쌓인다. 매번. 너도 다시 오겠지!"',
  hrungnir: '흐룽니르: "깨져도 다시 붙는다. 이 심장도, 이 날도!"',
  brynhild: '브륀힐드: "오딘께서는 같은 명령을 매번 내리신다. 나는 매번 따른다… 이것이 정말 내 뜻인가!"',
};
function hardBossMsg(m) {
  if (!isHard() || !m.uniques) return null;
  for (const u of m.uniques) { const h = HARD_BOSS_MSG[u.type]; if (h) return h; }
  return null;
}

// ---------- 회차 전환 · 맵 입장 ----------
function hardAccept(id) { P.quests[id] = { state: 'active', prog: 0 }; questReadyNotified[id] = true; toast(`📜 퀘스트 수락: ${QUESTS[id].name}`, 'good'); sfx('quest'); UI.questTracker(); saveGame(); }
function hardOnSwitch(first) {
  if (!isHard() || P.quests.h_m0) return;
  setTimeout(() => {
    UI.face = null;
    UI.dialog('📖 같은 아침', `눈을 뜨니 새싹 마을의 그 아침이다. 같은 햇살, 같은 분수 소리, 같은 말랑이 울음.<br>그런데 이번에는 하늘 가장자리가 저녁처럼 물들어 있다. 그리고 <b>${esc(P.name)}</b>의 손끝에는 <b>금빛 실</b> 한 가닥이 감겨 있다 — 지난 루프에서 풀려 나온 기억의 실이다.<br><br>🌗 <b>하드 회차</b> — 몇몇 사람이 이 아침을 기억하기 시작했다.`, [{ label: '▶', fn: () => {
      UI.face = 'mina'; UI.dialog(NPCS.mina.name, hName(HARD_QUEST_TEXT.h_m0.offer) + `<div class="qbox"><b>목표</b> ${esc(QUESTS.h_m0.desc)}</div>`, [{ label: '석판을 보러 간다', fn: () => { UI.closeModal(); hardAccept('h_m0'); } }]); } }]);
  }, first ? 5200 : 600);
}
function hardMapEnter(m) {
  G.trial = null; G.horn = null; if (G.storyBgm === 'heltrial') G.storyBgm = null;
  if (!isHard() || m.id !== 'eljudnir') return;
  if (!P.quests.h_g6 && P.quests.g6) setTimeout(() => trialIntro(), 700);
  else if (P.quests.h_g6 && P.quests.h_g6.state === 'done' && !P.quests.h_g7) hardAccept('h_g7');
}
function trialIntro() {
  if (UI.modal) { setTimeout(trialIntro, 800); return; }
  UI.face = null;
  UI.dialog('📖 헬의 옥좌', '옥좌 홀은 노말 때와 같다. 금빛과 검은 반쪽 바닥, 꺼진 화로 넷.<br>그런데 헬은 옥좌에서 일어나지 않는다. 무기도 들지 않았다.', [{ label: '▶', fn: () => {
    const eight = memCount() >= 8;
    UI.face = 'hel_1'; UI.dialog('마왕 헬', '왔구나. 이번엔 기억을 들고 왔군. 네 손의 실이 지난번보다 굵어. …싸우지 않겠다. 대신 시험하겠다. 「삶」과 「죽음」, 내 저울 위에서 세 번 연속 살아남아라. 한 번이라도 다치면 처음부터다. 그걸 해내면, 이 루프의 진실 한 조각을 주지.' + (eight ? '<br><br>…조각을 다 모았구나. 그렇다면 두 번이면 충분하다. 너는 이미 충분히 증명했어.' : '') + `<div class="qbox"><b>헬의 시험</b> 「삶!」이면 <b>금빛 쪽</b>, 「죽음!」이면 <b>검은 쪽</b>으로. 망자의 손(빨강 장판)도 피해야 한다.<br><b>${eight ? 2 : 3}번 연속</b> 피해 없이 버티면 통과 · 한 번이라도 다치면 처음부터.</div>`,
      [{ label: '시험을 받는다', fn: () => { UI.closeModal(); hardAccept('h_g6'); G.storyBgm = 'heltrial'; } }]); } }]);
}

// ---------- 헬의 시험 (h_g6) ----------
const TRIAL_GAP = 2.6, TRIAL_ROUND = SCALE_WARN + 0.7;
function trialTick(dt) {
  const H = G.mobs.find(o => o.type === 'heltrial' && !o.dead);
  if (!H || !questActive('h_g6') || PS.dead) { if (!H || PS.dead) G.trial = null; return; }
  if (UI.modal) return;
  const T = G.trial || (G.trial = { streak: 0, cd: 3, ph: null });
  T.need = memCount() >= 8 ? 2 : 3; G.storyBgm = 'heltrial'; G.bossTarget = H;
  if (!T.ph) {
    T.cd -= dt; if (T.cd > 0) return;
    const c = AP(G.map.id, 'center') || [H.x, H.y]; const life = Math.random() < 0.5;
    T.ph = 'round'; T.t = TRIAL_ROUND; T.hurt0 = G.hurtN || 0;
    G.scale = { life, t: SCALE_WARN, max: SCALE_WARN, cx: c[0], cy: c[1] }; sfx('judgment_bell');
    toast(faceTag('hel_1') + (life ? '⚖ 헬: 「삶!」 — <b>검은 쪽</b>이 무너진다! 금빛 쪽으로' : '⚖ 헬: 「죽음!」 — <b>금빛 쪽</b>이 무너진다! 검은 쪽으로'), 'boss', 2400);
    const n = 3 + T.streak * 2;
    G.delayed.push({ t: 0.5, fn: () => { if (!G.trial) return; sfx('bone_hand'); for (let i = 0; i < n; i++) { const q = i ? randomFloor(G.map, PS.x, PS.y, 4.5) : [PS.x, PS.y]; tele({ tk: 'red', shape: 'circle', x: q[0], y: q[1], r: 1.6, delay: 1.3 + i * 0.08, dmg: H.atk * 1.4, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1 }); sfx('bone_hand'); } }); } } });
    return;
  }
  T.t -= dt; if (T.t > 0) return;
  T.ph = null; T.cd = TRIAL_GAP;
  if ((G.hurtN || 0) > T.hurt0) { const had = T.streak; T.streak = 0; sfx('trial_fail'); toast(faceTag('hel_1') + `헬: 「다시.」 ${had ? `(연속 ${had}번에서 처음부터)` : ''}`, 'warn', 2000); return; }
  T.streak++; sfx('trial_pass'); addText(PS.x, PS.y - 1, ['하나.', '둘.', '셋.'][T.streak - 1] || '…', '#ffe27a', true);
  toast(faceTag('hel_1') + `헬: 「${['하나.', '둘.', '셋.'][T.streak - 1]}」 (${T.streak} / ${T.need})`, 'good', 1800);
  if (T.streak >= T.need) trialDone(H);
}
function trialDone(H) {
  G.trial = null; G.scale = null; G.tele = []; H.dead = true; H.hp = 0; G.mobs = G.mobs.filter(o => o !== H); G.bossTarget = null;
  addPx('poof', H.x, H.y, { sc: 2 });
  P.quests.h_g6.state = 'active'; completeQuest('h_g6');
  const hx = H.x, hy = H.y; G.storyBgm = null;
  const pages = [
    ['마왕 헬', 'hel_1', '됐다. 이제 들어라. 이 루프를 감는 것은 나도, 라그나로크도 아니다. 베틀은 아스가르드에 있고, 그 베틀을 돌리는 자는—'],
    ['📯', null, '(뿔나팔 소리가 홀을 가른다)'],
    ['헤르모드', 'hermod', '거기까지다, 헬.'],
    ['헤르모드', 'hermod', '실 없는 자여, 수고했다. 늘 그랬듯 여기까지는 정해진 길이다. 그런데 이번엔 조금 너무 멀리 왔군.'],
    ['헤르모드', 'hermod', '헬, 그대는 말이 많아졌다. 오딘께서 실을 다시 고르실 것이다.'],
    ['마왕 헬', 'hel_1', '{이름}. 내가 말했지. 오딘의 전령을 믿지 말라고.'],
    ['헤르모드', 'hermod_wrath', '믿든 말든 상관없다. 나는 전할 뿐이다. 오딘의 명령을 — 이 루프를 처음으로 되돌려라.'],
  ];
  const show = i => { const [n, f, t] = pages[i]; UI.face = f; if (i === 1) { sfx('hermod_horn'); G.shake = 12; }
    UI.dialog(n, hName(t), [{ label: i < pages.length - 1 ? '▶' : '⚔️ 싸운다', fn: () => { if (i < pages.length - 1) show(i + 1); else { UI.closeModal(); hermodAppear(hx, hy); } } }]); };
  setTimeout(() => show(0), 900);
}
function hermodAppear(x, y) {
  if (!P.quests.h_g7) hardAccept('h_g7');
  if (G.mobs.some(o => o.type === 'hermod' && !o.dead)) return;
  const b = spawnMob('hermod', x, y, null, false); b.unique = true; b.aggro = true; G.bossTarget = b;
  addPx('quake', x, y, { sc: 2.2 }); G.shake = 12; sfx('hermod_horn');
  const h = HARD_BOSS_MSG.hermod; toast(faceTag(h[0]) + h[1], 'boss', 5000);
}

// ---------- 헤르모드 패턴 ----------
const HORN_WARN = 2.2, HORN_DODGE = 0.4, HORN_DMG = 0.45, CMD_SEAL = 5;
function hardPattern(m, p, ang) {
  const A = m.atk;
  if (p === 'horn') {   // 「뿔나팔」: 화면 전체 경고 → 울리는 순간 대시로 넘기기
    sfx('hermod_horn'); G.horn = { t: HORN_WARN, max: HORN_WARN };
    toast(faceTag('hermod') + '📯 헤르모드: 「들어라, 되감기의 소리를!」 — 소리가 퍼지는 순간 <b>대시(Space)</b>로 넘겨라!', 'boss', 2400);
    m.wind = HORN_WARN + 0.2; m.onWind = () => {}; return true;
  }
  if (p === 'herald') {   // 「전령의 질주」: 세 번 연달아 돌진
    toast(faceTag('hermod') + '헤르모드: 「전령은 멈추지 않는다!」', 'boss', 1600); let k = 0;
    const go = () => { if (m.dead) return; const a = Math.atan2(PS.y - m.y, PS.x - m.x), len = 9;
      tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a, len, w: 1.6, delay: 0.6, dmg: A * 1.6 });
      G.delayed.push({ t: 0.6, fn: () => { if (m.dead) return; for (let i = 0; i < 30; i++) G.delayed.push({ t: i * 0.006, fn: () => tryMove(m, Math.cos(a) * len / 30, Math.sin(a) * len / 30, mobRadius(m) * 0.6) }); sfx('herald_dash'); if (++k < 3) G.delayed.push({ t: 0.2, fn: go }); } }); };
    go(); m.wind = 2.7; m.onWind = () => {}; return true;
  }
  if (p === 'command') {   // 「오딘의 명령」: 단축키 스킬 하나를 5초 봉인
    const ids = (P.hot || []).filter(Boolean); m.wind = 0.8; m.onWind = () => {};
    sfx('odin_command'); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.6, col: '#ffe27a', max: 0.6 });
    if (!ids.length) return true;
    const id = ids[Math.floor(Math.random() * ids.length)]; PS.cds[id] = Math.max(PS.cds[id] || 0, CMD_SEAL);
    const s = SKILLS[id]; toast(faceTag('hermod') + `헤르모드: 「그 기술은 이번 루프에 허락되지 않았다.」 — ${s ? s.icon + ' ' + s.name : '스킬'} ${CMD_SEAL}초 봉인`, 'warn', 2400);
    addText(PS.x, PS.y - 1, '봉인!', '#ffe27a', true); return true;
  }
  return false;
}
function hornTick(dt) {
  const H = G.horn; if (!H) return;
  if (!G.mobs.some(o => o.type === 'hermod' && !o.dead)) { G.horn = null; return; }
  H.t -= dt; if (H.t > 0) return; G.horn = null; G.shake = Math.max(G.shake, 12); sfx('boom');
  if (PS.dead) return;
  if (G.time - (PS.lastDashT || -9) < HORN_DODGE || PS.dashT > 0) addText(PS.x, PS.y - 0.9, '되감기를 넘겼다!', '#b0ffb0', true);
  else { trueHurt(P.d.maxHp * HORN_DMG, '#ffe27a'); addText(PS.x, PS.y - 0.9, '되감기의 소리!', '#ffe27a', true); }
}
function hermodTick() {
  const m = G.mobs.find(o => o.type === 'hermod' && !o.dead); if (!m || m.halfSaid || m.hp / m.maxHp > 0.5) return;
  m.halfSaid = true; toast(faceTag('hermod_wrath') + '헤르모드: "몇 번이나 너를 이 옥좌까지 데려왔는지 아느냐. 그 길을 닦은 것이 누구였는지!"', 'boss', 4000);
}
function hardTick(dt) { if (!isHard()) { G.horn = null; return; } trialTick(dt); hornTick(dt); hermodTick(); }

// ---------- 처치 ----------
const CRACK_LAND = { grom: '미드가르드', elfCaptain: '알프헤임', fafnir: '스바르트알프헤임', hrungnir: '요툰헤임', brynhild: '바나헤임', laevateinn: '무스펠헤임', nidhogg: '니플헤임' };
function hardKill(mob) {
  if (!isHard()) return;
  const t = mob.type;
  if (CRACK_LAND[t] && !P.flags['crack_' + t]) {   // 막 보스: 금이 간 오딘의 룬 (막마다 한 번)
    P.flags['crack_' + t] = true;
    if (!addStack('loot', 'crackrune', 1)) dropAt(mob.x, mob.y, { kind: 'loot', id: 'crackrune', n: 1 });
    toast(`💠 금이 간 오딘의 룬 (${CRACK_LAND[t]}) — 룬에서 금빛 실이 풀려 하늘로 이어진다`, 'good', 4200);
    if (Object.keys(P.flags).filter(k => k.startsWith('crack_')).length === 1) setTimeout(() => { if (UI.modal) return; UI.face = null; UI.dialog('💠 금이 간 룬', `${esc(mob.d.name)}이(가) 쥐고 있던 룬 — 지난번에도 본 그 룬이다. 그런데 이번엔 금이 가 있고, 금 사이에서 실 한 가닥이 풀려 나와 하늘 위로 팽팽하게 당겨져 있다.<br>마치 누군가 저 위에서 이 룬을 꼭 쥐고 있는 것처럼.`, [{ label: '확인', fn: () => UI.closeModal() }]); }, 3200);
  }
  if (t === 'hermod' && questActive('h_g7')) setTimeout(hardEnding, 2600);
}
// 기억 조각 받기 (「오늘은 다르게」 퀘스트에서 부름)
function giveMemShard(qid) {
  if (P.flags['mem_' + qid]) return; P.flags['mem_' + qid] = true;
  if (!addStack('loot', 'memshard', 1)) P.bag.push({ kind: 'loot', id: 'memshard', n: 1 });
  const n = memCount(); sfx('memory_shard'); jingle('memory');
  if (n === 1) { UI.face = null; UI.dialog('🧵 기억 조각', `손바닥 위에서 금빛 조각이 따뜻하게 빛난다. 지난번에는 지키지 못했던 무언가를 이번에는 지켜 냈다는 증표다.<br><br>🧵 <b>기억 조각 (1/8)</b> — 8개를 모으면 마지막에 무언가가 달라진다.`, [{ label: '확인', fn: () => UI.closeModal() }]); }
  else if (n >= 8) toast('🧵 기억 조각 8/8 — 실이 단단해졌다. 헬의 옥좌에서 무언가가 달라질 것이다.', 'good', 5000);
  else toast(`🧵 기억 조각 (${n}/8)`, 'good', 3000);
}

// ---------- 하드 엔딩 (스크립트 10) ----------
function hardEnding() {
  if (G.hardEnd) return;
  if (!G.running || PS.dead || UI.modal) { setTimeout(hardEnding, 1500); return; }
  G.hardEnd = true; G.storyBgm = 'ending';
  const good = memCount() >= 8;
  const pages = [
    ['헤르모드', 'hermod_wrath', '…훌륭하다. 그래도 소용없다. 오딘께서는 이미 다음 실을 짜고 계신다.'],
    ['헤르모드', 'hermod_wrath', '나는 몇 번째 헤르모드일까. 너는 몇 번째 너일까. 베틀 앞에서는… 모두 같은 실이다.'],
    ['마왕 헬', 'hel_2', '베틀은 아스가르드에 있다. 운명을 짜는 노른 중 막내, 스쿨드가 거기 묶여 있지. 다음번엔— (홀 전체가 금빛 실로 풀리기 시작한다)'],
    ['마왕 헬', 'hel_2', '다음번엔, 나를 적으로 만나지 마라.'],
    ['📖 되감기를 거스른 자', null, '헤르모드가 쓰러지자 옥좌 홀의 바닥이 금빛 실로 풀려 나간다. 이번에는 비프로스트가 무너지지 않았다. 대신 하늘 꼭대기에서 거대한 베틀이 한 바퀴 거꾸로 돈다.<br>헬은 풀려 나가는 실 사이로 손을 뻗었다 — 처음으로 적이 아닌 얼굴로.<br>그리고 모든 것이 다시, 서막의 그 아침으로 되감긴다.<br><br>' +
      (good ? '되감기는 순간, {이름}의 손에 감긴 실이 끊어지지 않았다. <b>여덟 개의 기억 조각</b>이 실을 붙잡고 있다.<br>이번 아침에는 토르발도, 뫼크도, 이스카도, 시그니도 — 모두 무언가를 기억할 것이다.'
        : `되감기는 순간, 손에 감긴 실이 몇 가닥 끊어져 나간다. 지키지 못한 기억들이 아침 햇살 속으로 흩어진다. <span class="sd">(기억 조각 ${memCount()}/8)</span>`)],
  ];
  const show = i => { const [n, f, t] = pages[i]; UI.face = f; if (i === 2) sfx('thread_unravel');
    UI.dialog(n, hName(t), [{ label: i < pages.length - 1 ? '▶' : '🌅 계속', fn: () => { if (i < pages.length - 1) show(i + 1); else { UI.closeModal(); hardFinish(); } } }]); };
  show(0);
}
function hardFinish() {
  if (questActive('h_g7')) completeQuest('h_g7');
  if (questActive('g6')) completeQuest('g6'); else loopClear();
  delete MAP_CACHE.hlhub; delete MAP_CACHE.town;   // 헤르모드가 헬그린드에서 사라지고, 새싹 마을 대사가 바뀜
  G.storyBgm = 'ending'; saveGame(); setTimeout(() => { UI.showFinalClear(); G.hardEnd = false; }, 600);
}
