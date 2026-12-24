// ---------- v0.63 나이트메어 N1 원화 · 소리 연결 (ui.js 바로 뒤에 붙음 — ui.js 의 const 표에 덧붙이고, 함수는 감싸서 바꿈) ----------
// 파일은 art/cut_nm.py 가 만듦. 아트요청서_N1 #706~#719 · 사운드요청서_N1 B54~B56 · J14 · J15 · S101~S111.
//   효과음 sfx('<이름>'):  thread_cut · thread_break_all · mut_spawn · mut_guard · mut_dead · mut_thread
//                          contract_stone · contract_oblivion · contract_dead · contract_ready · whiteshield_break
//   징글 jingle('<이름>'): nightmare (회차 전환) · nightmareclear (클리어 창)
//   배경음악: BGM_BOSS runeFetter → boss_runeshackle, tyr → boss_tyr_1 (2페이즈 · HP 50% 아래 → boss_tyr_2)
//   몬스터 그림 키: runeFetter · tyr (idle/atk/sp) · hel_chained (idle, NPC 로는 npc_hel_chained)
//   초상화 faceTag('tyr') · faceTag('tyr_wrath'), 아이콘 icoImg('mut_*' · 'nm_essence' · 'nm_threadpiece' · 'sk_contract_*')
//   소품 nmProp('nm_knot' …) → 불러진 Image 또는 null,  전환 화면 nmBloodmoonCut()
const NM_SFX = ['thread_cut', 'thread_break_all', 'mut_spawn', 'mut_guard', 'mut_dead', 'mut_thread', 'contract_stone', 'contract_oblivion', 'contract_dead', 'contract_ready', 'whiteshield_break'];
const NM_JINGLES = ['nightmare', 'nightmareclear'];
for (const n of NM_SFX) if (!SFX_FILES.includes(n)) SFX_FILES.push(n);
for (const n of NM_JINGLES) if (!JINGLE_FILES.includes(n)) JINGLE_FILES.push(n);
Object.assign(SFX_GAP, { mut_spawn: 0.8, mut_guard: 0.45, mut_thread: 0.6, mut_dead: 0.3, thread_cut: 0.08, contract_ready: 0.3, whiteshield_break: 0.3 });
// sfxPreload 는 첫 클릭 · 키 입력 때 한 번 돈다 — 이 파일은 그보다 먼저 실행되므로 위 push 로 충분. 혹시 이미 돌았으면 새 것만 따로 불러옴
if (sfxLoading && AC) for (const k of NM_SFX.map(n => 'sfx_' + n).concat(NM_JINGLES.map(n => 'jingle_' + n))) if (!SFXBUF[k])
  fetch('media/sfx/' + k + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no))).then(buf => { SFXBUF[k] = buf; }).catch(() => { });

// 보스 곡
Object.assign(BGM_BOSS, { runeFetter: 'boss_runeshackle', tyr: 'boss_tyr_1' });
function nmTyrP2(o) { return o.nmPhase === 2 || (o.maxHp > 0 && o.hp < o.maxHp * 0.5); }
{ const orig = bgmFightKey; bgmFightKey = function (o) { const k = orig(o); return k === 'boss_tyr_1' && nmTyrP2(o) ? 'boss_tyr_2' : k; }; }
// 붙잡은 곡(BGM_STICK)은 보스가 멀리 있으면 키를 다시 계산하지 않으므로, 티르 곡일 때는 붙잡은 몬스터로 다시 봄
{ const orig = bgmFight; bgmFight = function () { const k = orig(); const S = BGM_STICK;
  if (k && /^boss_tyr_/.test(k) && S.mob && G.mobs.includes(S.mob)) { S.key = bgmFightKey(S.mob); return S.key; } return k; }; }

// 몬스터 · NPC 그림 크기 (다른 팀원이 먼저 정했으면 그대로)
if (typeof MOB_SPR !== 'undefined') { if (!MOB_SPR.runeFetter) MOB_SPR.runeFetter = { h: 60, hover: 8 }; if (!MOB_SPR.tyr) MOB_SPR.tyr = { h: 66 }; if (!MOB_SPR.hel_chained) MOB_SPR.hel_chained = { h: 60 }; }
if (typeof NPC_SPR !== 'undefined' && !NPC_SPR.hel_chained) NPC_SPR.hel_chained = 124;
for (const f of ['tyr', 'tyr_wrath']) if (!NPC_FACES.includes(f)) NPC_FACES.push(f);

// 변이 엘리트 머리 위 문장 (#706) — render.js drawMobUI 뒤에 그림
{ const orig = drawMobUI; drawMobUI = function (m, sx, sy, s) { orig(m, sx, sy, s); if (m.nmMut && typeof nmMutIcon === 'function') nmMutIcon(m, sx, sy, s); }; }

// 소품 그림 (#707 prop_n_1): nm_knot · nm_knot_cut · nm_fetter · nm_fetter_open · nm_loom · nm_oath · nm_chains · nm_stone
function nmProp(key) { const im = artImg('media/props/' + key + '.webp'); return im.complete && im.naturalWidth ? im : null; }

// 회차 전환: 나이트메어로 바꿀 때 J14 징글 + 피의 달 2초 화면 (그림이 없으면 붉은 페이드만). 되감기 징글(rewind)은 이때만 빼고 J14 로
function nmBloodmoonCut(ms = 2000) {
  const el = document.createElement('div');
  el.style.cssText = `position:fixed;inset:0;z-index:9999;pointer-events:none;opacity:0;transition:opacity .45s;background:#3a0508 url(media/ui/cut_bloodmoon.webp) center/cover no-repeat`;
  document.body.appendChild(el); requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 500); }, ms - 450);
}
artImg('media/ui/cut_bloodmoon.webp');   // 미리 불러 둠
{ const orig = switchLoop; switchLoop = function (mode) {
  const before = P && (P.mode || 'normal');
  if (mode !== 'nightmare' || before === 'nightmare') return orig(mode);
  const j = jingle; jingle = n => { if (n !== 'rewind') j(n); };
  try { orig(mode); } finally { jingle = j; }
  if (P && P.mode === 'nightmare') { jingle('nightmare'); nmBloodmoonCut(); }
}; }
// 나이트메어 클리어 창 (J15): story.js 의 STORY_CLEAR.final.nightmare 에 jingle 이 없으면 채움
{ const orig = UI.showFinalClear; UI.showFinalClear = function () { const d = STORY_CLEAR.final.nightmare; if (P && P.mode === 'nightmare' && d && !d.jingle) d.jingle = 'nightmareclear'; return orig.apply(this, arguments); }; }
