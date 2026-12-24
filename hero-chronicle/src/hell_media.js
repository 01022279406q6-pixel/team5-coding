// v0.67 헬 그림 · 소리 (아트요청서_E1 · 사운드요청서_E1 — art/cut_e1.py 로 다듬어 넣음)
// 여기서 하는 것: 징글 J16 jingle_hell(석판에서 헬로 바꿀 때 · 잿빛 하늘 2초 화면 cut_ashsky) · J17 jingle_hellclear(헬 클리어 창 — H5-3 에서 씀)
//   효과음 S117 contract_seidr · S118 skuldknot · S119 reconcile_bell 등록(쓰는 곳은 H5-3), S112~S116 은 hell_boss.js 의 HL_SFX_READY.
//   B57 bgm_story_skuld · 그림 faces/skuld · skuld_free · icons/icon_skuldknot · sk_contract_seidr 는 H5-3 에서 씀.
const HL_SFX_MORE = ['contract_seidr', 'skuldknot', 'reconcile_bell'];
const HL_JINGLES = ['hell', 'hellclear'];
for (const n of HL_SFX_MORE) if (!SFX_FILES.includes(n)) SFX_FILES.push(n);
for (const n of HL_JINGLES) if (!JINGLE_FILES.includes(n)) JINGLE_FILES.push(n);
Object.assign(SFX_GAP, { hourglass_tick: 0.4, time_over: 0.5, rewind_warn: 0.5, rewind: 0.5, enrage: 0.5, skuldknot: 0.3, reconcile_bell: 0.5, contract_seidr: 0.3 });
if (sfxLoading && AC) for (const k of HL_SFX_MORE.concat(HL_SFX_READY).map(n => 'sfx_' + n).concat(HL_JINGLES.map(n => 'jingle_' + n))) if (!SFXBUF[k])
  fetch('media/sfx/' + k + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no))).then(buf => { SFXBUF[k] = buf; }).catch(() => { });
// 회차 전환: 헬로 바꿀 때 J16 + 잿빛 하늘 2초 화면 (되감기 징글 대신)
function hlAshCut(ms = 2000) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;opacity:0;transition:opacity .45s;background:#3a3834 url(media/ui/cut_ashsky.webp) center/cover no-repeat';
  document.body.appendChild(el); requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 500); }, ms - 450);
}
artImg('media/ui/cut_ashsky.webp'); for (let i = 0; i < 3; i++) artImg('media/ui/hourglass_' + i + '.webp');
{ const orig = switchLoop; switchLoop = function (mode) {
  const before = P && (P.mode || 'normal');
  if (mode !== 'hell' || before === 'hell') return orig(mode);
  const j = jingle; jingle = n => { if (n !== 'rewind') j(n); };
  try { orig(mode); } finally { jingle = j; }
  if (P && P.mode === 'hell') { jingle('hell'); hlAshCut(); }
}; }
