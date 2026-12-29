// ===== UI · 입력 · 소리 =====
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- 소리 (WebAudio 합성) ----------
let AC = null, muted = false;
// 사운드 설정 (배경음악·효과음 볼륨, 전체 음소거) — localStorage 에 보관
const SET_KEY = 'heroChronicle.settings';
const SET = Object.assign({ bgm: 70, sfx: 80, mute: false }, (() => { try { return JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch (e) { return {}; } })());
muted = !!SET.mute;
function saveSettings() { SET.mute = muted; try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) { } }
// v0.37 — 실제 효과음(media/sfx). 로드 전/실패 시 기존 오실레이터 비프로 대체
const SFX_FILES = ['boom','bow','breath','buff','click','coin','counter','crit','dash','die','enh_fail','enh_ok','equip','fire','flamethrower','footstep_snow','gatling','guard','gun','heal','hit','hurt','ice','levelup','magic','nope','panel','pick','portal','potion','quest','rare','roar','rocket','shuriken','summon','swing','teleport','victory','whoosh','wolf','zap','boar_snort','boar_charge','boar_stun','witch_laugh','revive','spear_fall','warn','wings','loom','cat','lava_burst','sword_ring','eruption','obsidian','chain','giant_wake','dragon_roar_deep','frost_breath','ice_shatter','mist_shift','lantern_light','spring_surge','anchor_slam','bone_hand','chain_heavy','hound_howl','judgment_bell','poison_wave','serpent_hiss','shadow_mimic','ship_creak','thread_unravel','odin_command','darkness','herald_dash','fake_lantern','cool_steam','light_blades','protect_alarm','heart_shard','trial_fail','trial_pass','memory_shard','sound_ring','club_throw','hermod_horn','rift_tear','rift_portal','frag_get','rift_gauge', 'od_charge', 'od_shield_break', 'od_airburst', 'od_huginn', 'od_muninn', 'od_hoof', 'od_thrust', 'od_recall', 'od_rune', 'od_majesty', 'od_awaken', 'od_forbidden', 'od_brand_cast', 'od_brand_tick', 'od_brand_boom', 'od_tile_crack', 'od_tile_fall', 'od_rune_dark'];
const JINGLE_FILES = ['stageup', 'actclear','death','jobchange','levelup','quest','awaken','unchain','finalclear','rewind','memory','hardclear'];
const AMB_FILES = ['cave','forest','forge','snow','sea','marsh','meadow','sky','frostwood','iceriver','icecave','helfield','bladeriver','helcastle'];
const SFXBUF = {}; let sfxLoading = false;
const SFX_GAIN = { ice: 1.6, guard: 1.35, pick: 1.3, equip: 1.25, hit: 0.8, swing: 0.75, coin: 0.8, click: 0.7, panel: 0.7, footstep_snow: 0.5 };
const SFX_GAP = { boar_charge: 0.5, boar_snort: 0.6, warn: 0.3, spear_fall: 0.12, cat: 2, wings: 0.5, witch_laugh: 2, loom: 2, rare: 0.4, roar: 1, breath: 1, panel: 0.08, hit: 0.05, crit: 0.06, swing: 0.06, coin: 0.06, pick: 0.08, hurt: 0.12, bow: 0.05, magic: 0.05, gun: 0.05, shuriken: 0.05, boom: 0.08, click: 0.03, od_hoof: 0.45, od_thrust: 0.12, od_rune: 0.25, od_tile_crack: 0.5, od_tile_fall: 0.2, od_huginn: 0.8, od_muninn: 0.8, od_brand_tick: 0.6 };
const sfxLast = {}; let sfxVoices = 0;
function audioCtx() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return null; } return AC; }
function sfxPreload() {
  if (sfxLoading) return; sfxLoading = true; const ac = audioCtx(); if (!ac) return;
  const list = SFX_FILES.map(n => ['sfx_' + n]).concat(JINGLE_FILES.map(n => ['jingle_' + n]), AMB_FILES.map(n => ['amb_' + n]));
  if (location.protocol === 'file:') { for (const [k] of list) { const el = new Audio('media/sfx/' + k + '.mp3'); el.preload = 'auto'; el.oncanplaythrough = () => { if (!SFXBUF[k]) { SFXBUF[k] = { el }; if (k.startsWith('amb_')) ambSync(); } }; el.load(); } return; }   // 파일로 직접 열었을 때: fetch 대신 <audio>
  for (const [k] of list) fetch('media/sfx/' + k + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(buf => { SFXBUF[k] = buf; if (k.startsWith('amb_')) ambSync(); }).catch(() => { });
}
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, sfxPreload, { once: true, capture: true }));
function playBuf(k, vol, opts = {}) {
  const ac = AC, buf = SFXBUF[k]; if (!ac || !buf) return null;
  if (!opts.loop && sfxVoices >= 14) return null;
  if (buf.el) {   // <audio> 대체 재생
    const a = opts.loop ? buf.el : buf.el.cloneNode(); a.loop = !!opts.loop; a.volume = Math.max(0, Math.min(1, vol)); if (opts.rate) a.playbackRate = opts.rate;
    const p = a.play(); if (p && p.catch) p.catch(() => { });
    if (!opts.loop) { sfxVoices++; a.onended = () => { sfxVoices--; }; }
    const g = { gain: { value: vol, setTargetAtTime: (v) => { a.volume = Math.max(0, Math.min(1, v)); } } };
    return { src: { stop: () => { a.pause(); a.currentTime = 0; } }, g };
  }
  const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf; src.loop = !!opts.loop;
  if (opts.rate) src.playbackRate.value = opts.rate;
  g.gain.value = vol; src.connect(g); g.connect(ac.destination); src.start();
  if (!opts.loop) { sfxVoices++; src.onended = () => { sfxVoices--; }; }
  return { src, g };
}
function sfx(n) {
  if (muted || SET.sfx <= 0) return; const ac = audioCtx(); if (!ac) return;
  const now = ac.currentTime, gap = SFX_GAP[n] || 0.03; if (sfxLast[n] != null && now - sfxLast[n] < gap) return; sfxLast[n] = now;
  if (SFXBUF['sfx_' + n]) { playBuf('sfx_' + n, 0.9 * (SFX_GAIN[n] || 1) * SET.sfx / 80, { rate: /^(hit|swing|coin|pick|bow|gun|shuriken)$/.test(n) ? 0.94 + Math.random() * 0.12 : 1 }); return; }
  beep(n);
}
function jingle(n) { if (muted || SET.sfx <= 0) return; audioCtx(); if (SFXBUF['jingle_' + n]) playBuf('jingle_' + n, 0.95 * SET.sfx / 80); else beep(n === 'death' ? 'die' : n === 'actclear' || n === 'jobchange' ? 'victory' : n); }
// 반복 재생(환경음·발소리)
const SFX_LOOPS = {};
function loopSet(k, on, vol) {
  const L = SFX_LOOPS[k]; const want = on && !muted && SET.sfx > 0 && SFXBUF[k];
  if (!want) { if (L) { try { L.g.gain.setTargetAtTime(0, AC.currentTime, 0.25); const s = L.src; setTimeout(() => { try { s.stop(); } catch (e) { } }, 900); } catch (e) { } delete SFX_LOOPS[k]; } return; }
  const v = vol * SET.sfx / 80;
  if (L) { L.g.gain.setTargetAtTime(v, AC.currentTime, 0.2); return; }
  const p = playBuf(k, 0, { loop: true }); if (!p) return; p.g.gain.setTargetAtTime(v, AC.currentTime, 0.6); SFX_LOOPS[k] = p;
}
function ambKey(m) {
  if (!m) return null; const id = (m.inf && m.src ? m.src : m.id) || '';
  if (id === 'cave' || id === 'mtcave') return 'amb_cave';
  if (m.theme === 'sv') return 'amb_forge';
  if (m.theme === 'jt') return 'amb_snow';
  if (m.theme === 'hl') return id === 'hlfield2' || id === 'naglfar' ? 'amb_bladeriver' : id === 'hlhub' || id === 'hlfield1' ? 'amb_helfield' : id === 'bifrost' ? null : 'amb_helcastle';   // v0.49 종막
  if (m.theme === 'nf') return id === 'nffield2' ? 'amb_iceriver' : id === 'hvergelmir' || id === 'mistvale' || id === 'nidroot' ? 'amb_icecave' : 'amb_frostwood';   // v0.43 6막
  if (m.theme === 'ms') return id === 'skolden' || id === 'serpentpit' ? 'amb_cave' : 'amb_forge';   // v0.41 5막 (전용 환경음 A09~A11 이 오기 전까지 빌려 씀)
  if (m.theme === 'vn') return id === 'vnhub' || id === 'vnfield2' ? 'amb_sea' : id === 'witchmarsh' ? 'amb_marsh' : id === 'valkyrie' ? 'amb_sky' : id === 'boarden' ? 'amb_cave' : 'amb_meadow';   // v0.40 4막
  if (m.theme === 'alf' || m.theme === 'thorn' || id === 'field') return 'amb_forest';
  return null;
}
function ambSync() {
  const want = (typeof G !== 'undefined' && G.running && G.map) ? ambKey(G.map) : null;
  for (const a of AMB_FILES) loopSet('amb_' + a, 'amb_' + a === want, 0.45);
}
function stepSync(moving) { loopSet('sfx_footstep_snow', !!(moving && G.map && G.map.snow && !PS.dead), 0.35); }
function beep(n) {
  try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const t = AC.currentTime; const o = AC.createOscillator(); const g = AC.createGain(); o.connect(g); g.connect(AC.destination);
  const S = {
    hit: ['square', 220, 110, 0.06, 0.05], crit: ['square', 420, 160, 0.1, 0.07], swing: ['triangle', 300, 120, 0.07, 0.04], hurt: ['sawtooth', 160, 70, 0.12, 0.06],
    coin: ['square', 900, 1400, 0.08, 0.04], pick: ['triangle', 600, 900, 0.08, 0.05], potion: ['sine', 400, 800, 0.15, 0.06], levelup: ['triangle', 400, 1200, 0.5, 0.08],
    quest: ['sine', 660, 990, 0.25, 0.07], victory: ['triangle', 520, 1040, 0.6, 0.08], boom: ['sawtooth', 120, 40, 0.25, 0.08], whoosh: ['triangle', 500, 150, 0.18, 0.05],
    magic: ['sine', 700, 300, 0.12, 0.05], fire: ['sawtooth', 300, 120, 0.2, 0.05], ice: ['sine', 1200, 600, 0.25, 0.05], zap: ['square', 1000, 300, 0.15, 0.04], bow: ['triangle', 800, 400, 0.07, 0.04],
    dash: ['triangle', 200, 600, 0.15, 0.06], heal: ['sine', 500, 1000, 0.3, 0.06], buff: ['sine', 300, 900, 0.35, 0.06], equip: ['square', 300, 450, 0.08, 0.04], portal: ['sine', 300, 700, 0.35, 0.05],
    nope: ['square', 150, 120, 0.1, 0.04], die: ['sawtooth', 300, 60, 0.8, 0.07], enh_ok: ['triangle', 600, 1500, 0.4, 0.08], enh_fail: ['sawtooth', 300, 90, 0.4, 0.07], click: ['sine', 800, 800, 0.03, 0.03],
    gun: ['square', 180, 60, 0.08, 0.06], rocket: ['sawtooth', 200, 60, 0.3, 0.06], shuriken: ['triangle', 1200, 700, 0.06, 0.04], teleport: ['sine', 900, 300, 0.2, 0.05],
    summon: ['sine', 200, 600, 0.4, 0.06], wolf: ['sawtooth', 400, 250, 0.4, 0.05], guard: ['square', 500, 500, 0.06, 0.05], roar: ['sawtooth', 90, 50, 0.9, 0.08], breath: ['sawtooth', 150, 80, 0.6, 0.06],
    rare: ['triangle', 900, 1600, 0.3, 0.06], panel: ['sine', 500, 700, 0.04, 0.03], counter: ['square', 600, 300, 0.1, 0.06],
  }[n]; if (!S) return;
  o.type = S[0]; o.frequency.setValueAtTime(S[1], t); o.frequency.exponentialRampToValueAtTime(Math.max(30, S[2]), t + S[3]);
  g.gain.setValueAtTime(S[4] * SET.sfx / 80, t); g.gain.exponentialRampToValueAtTime(0.0001, t + S[3]); o.start(t); o.stop(t + S[3] + 0.02);
}

// ---------- 입력 ----------
const APP_WIN = /app=win/.test(location.search);
const Input = { keys: {}, mx: 0, my: 0, down: false, overNpc: false, rdown: false };
const HOT_KEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F'];
const HOT_CODES = HOT_KEYS.map(k => 'Key' + k);
kbApply();   // v1.02 바꾼 단축키 반영 (keys.js)
const hk0 = c => HOT_CODES.includes(c);
window.addEventListener('keydown', e => {
  if (APP_WIN && (e.code === 'F5' || (e.ctrlKey && ['KeyR', 'KeyP', 'KeyF', 'KeyG', 'KeyJ', 'KeyS', 'KeyU'].includes(e.kbRaw)) || (e.altKey && ['ArrowLeft', 'ArrowRight'].includes(e.code)))) e.preventDefault();   // v0.91 exe: 새로고침 · 인쇄 · 찾기로 게임이 끊기지 않게
  if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.target.tagName === 'INPUT') { if (e.target.type !== 'checkbox') return; e.target.blur(); }   // v0.91: 체크 칸을 누른 뒤에도 게임 키가 듣게
  if ($('#settings').classList.contains('show')) return;   // v0.91: 설정 창이 열려 있으면 게임 키를 막음
  Input.keys[e.code] = true;
  if (!G.running) return;
  if (UI.modal) { if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') UI.modalKey(e.code); return; }
  if (e.key === '#' && P && P.cheat) { toggleGod(); return; }   // v0.40: 제작자 모드 무적 (Shift+3)
  if (typeof infAutoManual === 'function' && (hk0(e.code) || e.code === 'Space' || e.code.startsWith('Arrow'))) infAutoManual();   // v0.56 무한: 손을 대면 3초 수동
  if (e.code === 'KeyZ' && typeof infAutoToggle === 'function') { infAutoToggle(); return; }   // v0.56 무한: 자동전투
  const hk = HOT_CODES.indexOf(e.code); if (hk >= 0) { if (e.repeat && PS.guardHold && PS.guardHold.key === e.code) return; castSkill(hk, e.code); return; }   // v0.42: 방패 막기를 누르고 있는 동안의 반복 입력은 무시
  switch (e.code) {
    case 'Digit1': qsUse('hp'); break; case 'Digit2': qsUse('mp'); break; case 'Digit3': qsUse('sc'); break; case 'Digit4': qsUse('bf'); break;   // v0.68 칸마다 고른 아이템
    case 'KeyI': case 'KeyB': UI.toggle('inv'); break; case 'KeyC': UI.toggle('stat'); break; case 'KeyK': UI.toggle('skill'); break; case 'KeyJ': UI.toggle('quest'); break; case 'KeyN': UI.toggle('craft'); break; case 'KeyP': UI.toggle('cash'); break;
    case 'KeyM': UI.toggleMinimap(); break;
    case 'Tab': if (e.altKey || e.ctrlKey || e.metaKey) break; e.preventDefault(); if (!e.repeat) hotSwap(); break;   // v0.90 단축키 묶음 바꾸기
    case 'KeyV': if (!e.repeat) j3VKey(true); break;   // v0.77 3차 고유 장치
    case 'Space': e.preventDefault(); playerDash(); break;
    case 'KeyG': talkNearest(); break;
    case 'Escape': if (UI.open) UI.close(UI.open); else UI.toggle('menu'); break;   // v0.40: 맨 위 창부터 하나씩 닫음
  }
});
window.addEventListener('keyup', e => { Input.keys[e.code] = false; if (e.code === 'KeyV' && G.running) j3VKey(false); });   // v0.79 V 를 뗄 때: 웨폰마스터 무기 고르기
window.addEventListener('blur', () => { Input.keys = {}; Input.down = false; Input.rdown = false; if (PS.j3) PS.j3.vDown = null; });
cv.addEventListener('mousemove', e => { Input.mx = e.clientX; Input.my = e.clientY; if (Input.rdown && G.running && !UI.modal) setMoveTarget(e.clientX, e.clientY, false); });
cv.addEventListener('mousedown', e => {
  if (!G.running || UI.modal) return; Input.mx = e.clientX; Input.my = e.clientY;
  if (typeof infAutoManual === 'function' && (e.button === 0 || e.button === 2)) infAutoManual();   // v0.56 무한: 클릭하면 3초 수동
  if (e.button === 2) { Input.rdown = true; setMoveTarget(e.clientX, e.clientY, true); return; }
  if (e.button !== 0) return;
  const n = npcAt(e.clientX, e.clientY);
  if (n) { Input.overNpc = true; if (Math.hypot(n.x - PS.x, n.y - PS.y) < TALK_R) talk(n.id); else { PS.target = { x: n.x, y: n.y, npc: n.id }; PS.stuckT = 0; } return; }
  Input.overNpc = false; Input.down = true; if (AC && AC.state === 'suspended') AC.resume();
});
window.addEventListener('mouseup', e => { if (e.button === 2) { Input.rdown = false; return; } Input.down = false; Input.overNpc = false; });
// 우클릭 이동: 누른 곳으로 걸어가고, 누르고 끌면 커서를 따라간다. NPC를 우클릭하면 다가가서 말을 건다
function setMoveTarget(sx, sy, click) {
  const n = click ? npcAt(sx, sy) : null;
  if (n) { PS.target = { x: n.x, y: n.y, npc: n.id }; PS.stuckT = 0; return; }
  const w = screenToWorld(sx, sy); PS.target = { x: w.x, y: w.y }; PS.stuckT = 0;
  if (click) addFx({ k: 'ring', x: w.x, y: w.y, r: 0.45, col: '#bff3ff', max: 0.35 });
}
cv.addEventListener('contextmenu', e => e.preventDefault());
function npcAt(sx, sy) { const cs = G.map.charScale || 1; for (const n of G.map.npcs) { const [x, y] = W2S(n.x, n.y); const h = n.art ? n.art.h * G.map.art.S : 70 * cs; if (Math.abs(sx - x) < 30 * cs && sy < y + 6 && sy > y - h) return n; } return null; }
function talkNearest() { let best = null, bd = TALK_R; for (const n of G.map.npcs) { const d = Math.hypot(n.x - PS.x, n.y - PS.y); if (d < bd) { bd = d; best = n; } } if (best) talk(best.id); }

// ---------- 토스트 ----------
function toast(html, kind, ms) {
  if (LD.on) { LD.after.push(() => toast(html, kind, ms)); return; }   // v1.05 로딩 창이 닫힌 뒤에
  if (!slogRoute(html, kind)) return;   // v1.07 시스템 알림은 왼쪽 로그로
  const box = $('#toasts'); const lastT = box.lastElementChild; if (lastT && lastT.dataset.h === html && !lastT.classList.contains('out')) return; const d = document.createElement('div'); d.dataset.h = html; d.className = 'toast ' + (kind || ''); d.innerHTML = html; box.appendChild(d);
  while (box.children.length > 6) box.removeChild(box.firstChild);
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, ms || 2200);
}

// ---------- 대화 ----------
const TALK = {
  chief: ['허허, 오늘도 새싹 마을은 평화… 했으면 좋겠구먼.', '요즘 들판이 시끌시끌해. 몸조심하게, 젊은이.', '이 마을 분수는 내가 젊을 때 직접 쌓았다네. 믿거나 말거나!', '미드가르드 끝자락이라 아스가르드 소식은 늘 늦게 오지.'],
  merchant: ['어서 오세요! 물약은 넉넉히 챙기는 게 모험의 기본이죠.', '이끼 동굴엔 반짝 이끼가 많대요. 비싸게 쳐 드릴게요!'],
  smith: ['쇠는 두드릴수록 단단해지지! 강화하러 왔나?', '+10까지는 올려 두면 다시 내려가지 않아. +11부터는 실패하면 한 단계 떨어지니 축복의 가루를 챙기라고.', '+15에 닿은 쇠에는 금빛 실이 감긴다더군. 실패할수록 실이 늘고, 다 감기면 반드시 붙지. 대장장이들은 그걸 <b>스쿨드의 보은</b>이라 불러.'],
  trainer: ['몸과 마음이 준비되면 길이 보이는 법이에요.', '전직은 Lv 10부터! 다섯 갈래의 길이 기다리고 있죠.'],
  mina: ['우리 아빠 가게 물약은 세계 최고야!', '박쥐는 반짝이는 걸 좋아한대…', '있잖아… 나 오늘 아침을 꿈에서 본 것 같아. 아주 여러 번.'],
  elara: ['리오스에 온 걸 환영해, 미드가르드의 용사. …이상하지, 너를 처음 보는 것 같지가 않아.', '빛의 요정은 꿈을 잘 기억하지 않아. 그런데 요즘은 같은 꿈을 계속 꿔.', '알프헤임의 빛이 조금씩 흐려지고 있어. 누군가 빛의 실을 뽑아 가는 것처럼.'],
  fio: ['반짝반짝한 물건 있어? 사고 팔고 강화까지! 피오 상점이야!', '미드가르드 금화도 받아. 요정은 동전 소리를 좋아하거든.', '수정 뿔 조각은 비싸게 쳐 줄게!'],
  bard: ['♪ 아홉 세계를 잇는 물푸레나무, 그 뿌리 아래 세 자매가 실을 잣네…', '노르니르의 노래를 아니? 우르드는 과거를, 베르단디는 현재를, 스쿨드는 미래를 짠대.', '이상해. 이 노래의 마지막 소절만 아무리 불러도 기억이 안 나.'],
  eitri: ['어서 오게, 실 없는 용사. 니다벨리르의 망치 소리는 아홉 세계에서 가장 정직하지.', '궁니르는 이발디의 아들들이 만들었고, 나는 그 창에 룬을 새겼네. …오딘의 부탁으로.', '형 브로크의 망치 소리가 요즘 밤마다 들려. 죽은 자는 망치를 들지 않는 법인데.'],
  dvalin: ['헤헤, 금화는 거짓말을 안 하지. 뭐든 사고 팔아!', '파프니르 둥지 근처에선 금화 줍지 마. 저주가 붙어 있다니까.', '용광로 기사들 투구는 비싸게 쳐 줄 수 있는데… 나르가 먼저 찾더군.'],
  nar: ['아버지 이발디는 궁니르의 창날을 벼리셨어요. 저는… 그때 너무 어렸지요.', '용광로 기사들이 아버지의 투구를 녹여 쓴대요. 그건 우리 가문의 유일한 유품인데.', '이상하죠, 당신 얼굴을 어디서 본 것 같아요. 아주 오래전… 아니, 아주 나중에?'],
  skadi: ['요툰헤임에 온 걸 환영한다, 작은 사람. 여긴 거인들의 땅이지.', '이상한 일이야. 거인들은 다들 "우린 매번 같은 날 죽는다"고 말해. 나만 그 말을 믿지 않았었는데…', '마을 동쪽이 오로라 설원이야. 더 가면 거인의 뼈 빙하, 그 끝에 흐룽니르의 결투장이 있지.'],
  grid: ['어서 오렴, 꼬마 손님. 거인용 물약이라 양이 좀 많단다. 호호.', '이 할미는 오래 살았지. 같은 겨울을 몇 번이나 본 것 같구나.', '털가죽은 언제든 사 주마. 산양 뿔이라면 더 좋고.'],
  mokk: ['우와, 진짜 작은 사람이다! 나 뫼크야. 곧 첫 사냥을 나갈 거야!', '스카디 누나가 아직 사냥은 위험하대. 설원의 서리 늑대는 엄청 빠르거든!', '어른들은 다 같은 꿈을 꾼대. 산이 무너지는 꿈. 나는 아직 안 꿔 봤어.'],
  freyja: ['어서 와요, 먼 데서 온 손님. 노아툰의 꽃은 지는 법이 없답니다. …정말이에요. 한 번도.', '바니르는 풍요의 신이에요. 씨를 뿌리면 거두고, 거두면 다시 뿌리죠. 그런데 요즘은 매번 같은 씨앗이 나와요.', '당신에게선 실 냄새가 나지 않아요. 신기하죠? 아홉 세계 누구에게나 노르니르의 실이 붙어 있는데.'],
  njord: ['스카디의 편지를 들고 온 녀석이 너냐. …그 여자는 아직도 산이 좋다더냐.', '바다는 거짓말을 안 해. 밀물은 밀물이고 썰물은 썰물이지. 그런데 요즘 파도가 매번 같은 모양으로 부서진다.', '물건은 넉넉히 실어 왔다. 사 가든 팔든 마음대로 해.'],
  solbi: ['쉿! 고양이들 자고 있어. 프레이야 님 수레를 끄는 고양이들이야. 엄청 크지?', '한 마리가 안 돌아왔어… 보리밭에 나비 쫓으러 갔다가 길을 잃었나 봐.', '고양이는 꿈을 잘 기억한대. 우리 고양이들은 매일 같은 꿈을 꾸는 것 같아.'],
  sinmara: ['불꽃 성채 엘드보르에 온 걸 환영하지, 실 없는 자. …브륀힐드가 너를 보냈다고? 그 아이도 드디어 맹세에서 풀렸구나.', '나는 수르트의 아내, 이 성채의 불을 지키는 자. 그이는 천 번째 라그나로크 뒤로 한 번도 눈을 뜨지 않았다.', '불은 거짓말을 안 해. 타는 건 타고 꺼지는 건 꺼지지. 그런데 이 땅의 불은 매번 같은 모양으로 탄다.'],
  logi: ['어서 와! 불 붙는 건 뭐든 팔고 불에 녹는 건 뭐든 고쳐 주지. 로기의 불꽃 상점이야!', '나? 로키랑 이름이 비슷하다고? 하하, 먹기 내기에서 그 녀석한테 이긴 적도 있다고.', '흑요석 조각은 비싸게 쳐 줄게. 화로 바닥에 깔면 불이 세 배는 오래 가거든.'],
  iska: ['쉿… 이 등잔불 꺼지면 안 돼. 엄마가 남겨 준 불씨야.', '잿불새 깃털을 넣으면 불이 다시 살아난대. 근데 사막은 너무 무서워…', '용사님도 꿈에서 같은 아침을 봐? 나는 매일 이 불이 꺼지는 꿈을 꿔.'],
  surtr: ['…눈을 뜬 것은 몇 번째 라그나로크 이후인가. 고맙다, 실 없는 자.', '오딘은 매번 같은 날 나에게 세상에 불을 지르라 명했다. 레바테인은 내 손을 떠나 홀로 그 명령을 기억하고 있었지.', '불은 얼음을 만나야 처음이 된다. 옥좌 뒤에 김 서린 동굴 길을 열어 두었다. 그 끝, 얼음 강 엘리바가르의 나루로 가라.'],
  modgudr: ['멈춰라. 이 나루는 산 자가 올 곳이 아니다. …그런데 너에게선 실 냄새가 나지 않는구나.', '나는 굘 다리의 다리지기 모드구드. 헬헤임으로 건너가는 망자들의 이름을 묻는 것이 내 일이다. 요즘은 매번 같은 이름들이 온다.', '니드호그가 세계수의 뿌리를 갉고 있다. 뿌리가 끊어지면 아홉 세계가 무너진다… 오딘은 그렇게 말했다.'],
  frosti: ['어이쿠, 손님이다! 니플헤임에서 장사한 지 삼백 년, 불 냄새 나는 손님은 처음이야!', '얼음 송곳 결정은 비싸게 쳐 주지. 녹지 않는 얼음은 드베르그 대장장이들이 줄을 서서 산다고.', '모드구드는 무뚝뚝해도 착해. 망자들한테 한 명 한 명 이름을 물어봐 주거든. 삼백 년 동안 매번 같은 이름이라도.'],
  signy: ['…언니(오빠)도 길을 잃었어? 나는 집에 가는 길을 잃어버렸어.', '이 등불이 있으면 집으로 가는 길이 보인대. 근데 얼음 까마귀가 유리를 물어 가 버렸어…', '나는 매일 같은 꿈을 꿔. 등불을 들고 다리를 건너는 꿈. 근데 다리 끝에 닿기 전에 늘 깨.'],
  nidhogg_rest: ['…사슬이 풀렸다. 몇 번의 겨울 만에 처음으로 숨이 편하구나, 실 없는 자.', '나는 뿌리를 갉은 것이 아니다. 뿌리에 감긴 실, 오딘의 베틀로 이어진 운명의 실을 끊으려 했을 뿐.', '오딘은 금빛 룬 족쇄로 내 이빨이 실에 닿지 못하게 막아 왔다. 모드구드에게 가라. 굘 다리 너머, 헬헤임에 실의 끝이 있다.'],
  hermod: ['오딘의 전령 헤르모드다. 굘 다리를 건너왔다니, 모드구드가 너를 믿었다는 뜻이군.', '헬의 4천왕 — 가름 · 흐림 · 헬의 그림자 · 요르문간드. 넷을 쓰러뜨리면 옥좌로 가는 문이 열린다.', '라그나로크는 정해진 날 온다. 우리가 할 일은 그날까지 헬을 막는 것뿐이다. …오딘께서 그렇게 말씀하셨다.', '발드르와는 너무 오래 이야기하지 마라. 죽은 자의 말은 산 자를 흐리게 한다.'],
  grima: ['어서 오시게, 숨 쉬는 손님. 망자는 돈을 안 쓰니 장사가 영 시원찮았지.', '영혼불 구슬은 비싸게 쳐 주지. 그 안에 담긴 얼굴들은… 내가 알아서 하마.', '헬헤임에선 모든 게 낡지 않아. 녹도 같은 자리에만 슬지. 이상하지 않은가?'],
  baldr: ['…너를 본 적이 있다. 아니, 너와 처음 만나는 게 아닌 것 같다.', '나는 빛의 신 발드르. 겨우살이 화살 한 대에 죽어 이곳에 왔지. 그런데 그 화살이 날아오는 꿈을 매일 밤 꾼다. 늘 같은 각도로.', '헤르모드는 나를 데리러 왔다고 했다. 그런데 몇 번을 왔는지 기억하나? 나는 기억한다. 아주 많이.', '이 정자 곁의 무덤에는 이름이 없다. 누군가 지운 것이 아니라… 매번 처음부터 다시 쓰이기 때문이겠지.'],
  freyjacat: ['(커다란 고양이가 그르릉거리며 머리를 비빈다)', '냐아앙… (수레 끄는 끈이 보리 이삭에 엉켜 있다)', '(고양이가 노아툰 쪽을 바라보며 꼬리를 흔든다)'],
  stone: ['오래된 석판에 글씨가 새겨져 있다. "영웅의 연대기는 반복된다—"', '(석판 가장자리에 회차를 고르는 룬이 새겨져 있다 — 노말 종막을 끝내면 빛난다)', '석판 아래쪽 룬이 거꾸로 새겨져 있다. 마치 누군가 시간을 되감은 것처럼…'],
};
const QUEST_TEXT = {
  m1: { offer: '오, 자네가 그 견습 모험가로군! 마침 잘 왔네. 들판의 말랑이들이 밭을 엉망으로 만들고 있어. 10마리만 혼내 주게나.', done: '허허, 말랑이들이 조용해졌구먼! 그런데… 들판에서 이상한 발자국이 보였다는 소문이 있다네.' },
  m2: { offer: '들판 북동쪽에서 고블린을 봤다는 사람이 있네. 고블린이 이 근처에 올 리가 없는데… 고블린 깃발 3개를 가져와 주게. 누가 보냈는지 알아봐야겠어.', done: '이 깃발… 반쪽은 산 자, 반쪽은 망자의 얼굴. 아스가르드 신관들이 말하던 <b>헬헤임 망자 군단</b>의 문장이야! 저승의 여왕, 마왕 <b>헬</b>의 군대가 미드가르드까지… 예언 속 라그나로크가 정말 오려는 건가. 일단 상인 도리에게 가 보게. 그 친구가 소식통이거든.' },
  m3: { offer: '고블린들 말이죠? 동쪽 이끼 동굴을 지나서 들어왔다는 얘기를 들었어요. 그런데 동굴 깊은 곳에 거대한 왕 말랑이가 길을 막고 있대요. 그 녀석을 치우면 고블린 길도 끊기겠죠!', done: '왕 말랑이를요?! 대단해요! 이제 정식 모험가가 될 때예요. 전직 교관 레아님을 찾아가 보세요.' },
  m4: { offer: '당신에게서 가능성이 보여요. Lv 10이 되면 다시 오세요. 전사, 마법사, 암살자, 궁수, 투사… 원하는 길을 고를 수 있어요.', done: '훌륭해요! 새로운 힘이 느껴지죠? 촌장님이 급히 찾으세요.' },
  m5: { offer: '큰일이네! 헬의 선봉장, <b>트롤 대장 그롬</b>이 고블린들을 이끌고 들판 북쪽 끝에 진지를 차렸다는군. 진지 입구의 붉은 포탈로 들어가 그 녀석을 혼내 주게! 자네라면 할 수 있어.', done: '해냈구먼! 그롬이 지닌 이 조각… <b>오딘의 룬</b>이 새겨져 있군. 왜 헬의 부하가 이런 걸…? 방금 아스가르드의 전령이 다녀갔네. "용사는 아홉 세계를 돌며 라그나로크를 막으라. 첫 땅은 빛의 요정 나라 <b>알프헤임</b>." 마을 북쪽에 <b>비프로스트 조각</b>이 열렸다네.<br><br>그런데 이상하지, 나는 이 장면을… 전에도 본 것 같다네.' },
  a0: { offer: '마을 북쪽에 무지개빛 문이 열렸네. 아스가르드에서 내려온 <b>비프로스트 조각</b>이라더군. 그 너머가 빛의 요정 나라 알프헤임이야. 그곳 수호자 <b>엘라라</b>를 찾아가게.', done: '너구나, 미드가르드에서 온 용사. 전령에게 들었어. …잠깐, 너. 머리 위에 <b>운명의 실</b>이 보이지 않아. 모든 존재는 노르니르가 짠 실을 달고 태어나는데… 넌 대체 뭐지?<br><br>아니, 지금은 그게 중요한 게 아니야. 알프헤임이 이상해. 도와줘.' },
  a1: { offer: '빛꽃 들판의 꽃 말랑이들이 갑자기 사나워졌어. 원래는 꽃가루나 나르던 순한 애들인데. 15마리만 진정시켜 줘. 이유를 알아볼게.', done: '고마워. 말랑이들 안에서 <b>그림자 가루</b>가 나왔어. 누군가 들판의 빛을 빼앗고 그림자를 채워 넣고 있어. 아마도… 북동쪽 공터의 그 녀석이야.' },
  a2: { offer: '들판 북동쪽 <b>빛의 공터</b>에 거대한 나방이 나타났어. 알프헤임의 빛을 갉아먹으며 자라고 있지. 저대로 두면 요정들이 날지 못하게 돼. 부탁해.', done: '해냈구나! …그런데 나방 여왕이 사라지기 직전에 한 말, 들었어? "실 없는 아이야, 이번에도 여기까지 왔구나." <b>이번에도</b>라니. 넌 여기 온 적이 있어?' },
  a3: { offer: '들판 남동쪽 <b>가시덩굴 숲</b>이 하룻밤 사이에 자라 길을 막았어. 숲 깊은 곳에 <b>가시덩굴 수호자</b>가 있다는데, 원래 숲을 지키던 존재가 왜 길을 막는지 모르겠어.', done: '수호자가 쓰러지면서 덩굴이 걷혔어. 그 안에 이런 게 있었어. 오래된 <b>베틀 북</b>… 실 잣는 도구야. 왜 이런 게 숲속에? 음유시인 리엘이라면 알지도 몰라.' },
  a4: { offer: '요정 기사 단장 <b>에이린</b>이 너를 만나고 싶대. 운명의 실이 없는 자는 예언에 없는 자, 믿을 수 없다고. 들판 북쪽 <b>빛의 전당 수련장</b>에서 시험을 받으래. 에이린은… 정말 강해.', done: '에이린이 졌다고? 그녀가 남긴 말을 전해 줄게. "이 검술은 처음 보는데, 몸은 기억하고 있었다. 우리는 이미 몇 번이고 싸웠던 거야." 그리고 이걸 줬어. 또 <b>오딘의 룬</b>이야.<br><br>미드가르드에서도, 알프헤임에서도. 왜 오딘의 흔적이 적들 곁에 있는 걸까. 다음 땅 <b>스바르트알프헤임</b>의 난쟁이들이라면 이 룬을 읽을 수 있을 거야.' },
  a_s1: { offer: '아, 나그네여. 내 노래가 흩어져 버렸어. 빛나비와 수정뿔 사슴이 그 조각을 삼켜 버렸거든. 조각 여섯 개만 찾아 줄래? 이 노래엔 아주 오래된 이야기가 담겨 있어.', done: '♪ …세 자매의 베틀을 외눈의 왕이 훔쳤네, 늑대의 이빨이 두려워 시간을 감았네… ♪<br><br>마지막 소절이 돌아왔어! 그런데 이 가사, 누가 만든 걸까? 외눈의 왕이라니, 설마… 아니야. 그냥 옛 노래일 뿐이야.' },
  ev_start: { offer: '허허, 이건 <b>노말 모드</b>에서만 주는 특별한 선물이라네! 모험을 서두르는 자네를 위해 장비를 좀 챙겨 뒀지. 받기만 하면 되니 부담 갖지 말게.', done: '자, 약속한 선물일세. 가방에 넣어 두었으니 바로 착용해 보게나! (시작의 장비는 강화할 수 없다네)', rewardText: '<span style="color:#c27bff">영웅</span> 시작의 장비 11종(+5 검·모자·견갑·상의·하의·장갑·장화·반지·귀걸이·팔찌, +15 엠블럼 「준비를 함께하는 자」) · 엘릭서 ×300 · 30,000 G<br><b>추가</b> 서막 메인 퀘스트를 모두 끝내면 <span style="color:#ff9d2e">전설</span> +10 걸음마를 뗀 자의 팬던트(목걸이)<br><small>요구 Lv 1 · 강화 불가 · 가방 빈칸 12칸 필요</small>' },
  p_guide: { offer: '알프헤임의 생명들은 오래 살아온 만큼 몸에 기술이 배어 있지. 그들을 쓰러뜨리다 보면 가끔 그 기술이 적힌 <b>패시브 스킬북</b>을 남길 거야. 직업에 맞는 책만 읽을 수 있고, 책의 등급(희귀 · 영웅 · 전설)이 높을수록 더 깊이 익힐 수 있어. 일반 몬스터는 희귀, 네임드는 영웅까지, 보스는 전설까지 떨어뜨려.', done: '자, 첫 책은 내가 줄게. 「평정심」 — 어느 직업이든 익힐 수 있는 마음가짐이야. 스킬창 아래 「패시브 스킬」에서 SP를 넣어 봐.', rewardText: '<span style="color:#5fe06a">고급</span> 패시브 스킬북: 평정심 (모든 직업 · SP 투자 상한 3 · 나보다 레벨 높은 적에게 피해 2/4/6%)' },
  b0: { offer: '에이린이 남긴 룬, 나도 읽을 수 없어. 하지만 드베르그라면 읽을 수 있을 거야. 마을 남동쪽 <b>룬 승강기</b>를 타면 땅 밑 스바르트알프헤임, 드베르그의 지하 도시 <b>니다벨리르</b>에 닿아. 명장 <b>에이트리</b>를 찾아가.', done: '…이 룬. 내가 새긴 룬이군. 오딘의 창 <b>궁니르</b>에 새긴 것과 같은 결이야. 그런데 이게 왜 헬의 졸개와 요정 기사 손에 있었지?<br><br>좋네, 실 없는 용사. 궁니르의 비밀을 알고 싶다면 먼저 니다벨리르를 도와주게.' },
  b1: { offer: '갱도로 가는 <b>잿빛 광산 협곡</b>에 숯 말랑이들이 들끓어. 꺼지지 않는 숯불이라니, 누군가 용광로를 다시 지핀 게야. 20마리만 치워 주게.', done: '숯불이 잦아들었군. 그 녀석들 속에서 오딘의 룬 가루가 나왔어. 불을 지핀 건 우리가 아니야. <b>위에서</b> 내려온 손이지.' },
  b2: { offer: '궁니르를 만들 때 쓴 <b>청동 톱니</b>가 녹슨 자동인형 몸속에 남아 있다네. 그 톱니에 창의 설계가 새겨져 있지. 6개를 모아 오게.', done: '맞아, 이 톱니야. 설계를 맞춰 보니… 궁니르에는 창날 말고도 <b>무언가를 감는</b> 장치가 들어 있었어. 실패처럼. 오딘은 창에 왜 이런 걸 달라고 했을까.' },
  b3: { offer: '협곡 위쪽 <b>용광로 갱도</b> 끝방에서 <b>용광로 골렘</b>이 깨어났어. 원래는 불을 지키던 녀석인데, 룬에 꿰여 미쳐 버렸지. 멈춰 주게. 붉은 문은 지금 열어 두지.', done: '골렘이 남긴 이 심장석에도 오딘의 룬이야. …그리고 형 브로크의 망치 자국. 설마, 형이 이걸 만들었다고? 형은 죽었는데.' },
  b4: { offer: '용암 강 기슭 위쪽, 형 <b>브로크의 옛 대장간</b>에서 망치 소리가 나. 오딘의 룬이 형의 망령을 묶어 쇠를 벼리게 하고 있어. 형을… 풀어 주게.', done: '형이 마지막에 웃었다고? …그래. 고맙네.<br><br>풀려난 형이 남긴 말: "파프니르가 삼킨 금 속에 궁니르의 마지막 조각이 있다. 그 금은 <b>되감긴 시간</b>의 냄새가 난다." 용암 강 기슭 아래쪽 문 너머가 놈의 <b>황금 둥지</b>야.' },
  c0: { offer: '궁니르가 물레라는 걸 알았으니, 다음은 그 실이 어디로 이어지는지 봐야겠지. 서쪽 테라스 위 아치 너머에 <b>얼어붙은 갱도 승강기</b>가 있네. 위로 올라가면 거인의 땅 <b>요툰헤임</b>이야. 거기 사냥꾼 <b>스카디</b>가 오딘을 의심하기 시작했다더군. 만나 보게.', done: '…니다벨리르에서 왔다고? 에이트리 영감이 보냈군. 잘 왔다, 실 없는 자.<br><br>거인들은 모두 "우린 매번 같은 날 죽는다"고 말해. 나도 처음엔 웃었지. 그런데 너를 보니 알겠어. 이번 겨울은 뭔가 다르다는 걸.<br><br><span class="sd">3막 「요툰헤임」의 사냥터와 던전은 다음 업데이트에서 열립니다. 지금은 마을을 둘러보고 그뤼드의 잡화점을 이용할 수 있어요.</span>' },
  b5: { offer: '<b>파프니르</b>. 원래는 드베르그였던 자가 황금에 눈이 멀어 용이 됐지. 놈은 궁니르의 비밀이 담긴 금을 삼켰어. 조심하게. 놈의 둥지에 들어간 드베르그 중 돌아온 자는 없었다네.', done: '이 금 조각… 궁니르의 마지막 톱니로군. 맞춰 보니 알겠어. 궁니르는 창이 아니야. <b>노르니르의 실을 되감는 물레</b>지.<br><br>오딘은 라그나로크를 막으려고 세계의 시간을 몇 번이고 되감았어. 그리고 실이 없는 자는… 그 되감기 밖에서 태어난 존재. 바로 자네야.' },
  c1: { offer: '눈보라가 그쳤다. 마을 동쪽 <b>오로라 설원</b>으로 나가는 길이 열렸어. 그런데 눈 말랑이들이 길을 막고 있지. 25마리만 치워 줘. 사냥꾼의 첫 일은 길을 내는 거야.', done: '수고했어. 이상하지? 저 말랑이들, 매년 같은 날 같은 자리에서 생겨나. 마치 누군가 겨울을 <b>복사해 붙인</b> 것처럼.' },
  c2: { offer: '설원의 <b>산양 기수</b>들이 모는 산양의 뿔에는 거인들의 기억이 새겨져. 나이테처럼. <b>산양 뿔</b> 8개를 모아 와. 우리가 정말 같은 날을 되풀이하는지 확인해 보고 싶어.', done: '…봐. 뿔마다 나이테가 딱 같은 자리에서 끊겨 있어. 몇 번을 자라도 같은 날 멈춰. 우리 모두 <b>같은 겨울 안에 갇혀</b> 있는 거야.' },
  c3: { offer: '설원 북동쪽 <b>산의 거인의 동굴</b>. 그 안의 <b>베르그리시</b>는 매일 밤 산을 무너뜨리는 꿈을 꾼대. 꿈이 아니라 기억이라면? 가서 멈춰 줘. 붉은 문은 내가 열어 둘게.', done: '베르그리시가 쓰러지며 중얼거렸다고? "또 그 작은 것이 왔다…" …너도 이 겨울을 반복하고 있었던 거야. 다만 넌 실이 없어서 <b>기억하지 못할 뿐</b>.' },
  c4: { offer: '거인의 뼈 빙하 북쪽 <b>우트가르드 성</b>. 그곳 <b>환술사</b>가 거인들에게 "오늘은 처음이다"라는 환상을 보여 주고 있어. 조심해. 그 성에서는 눈에 보이는 걸 다 믿으면 안 돼.', done: '환술이 풀리자 거인들이 기억해 냈어. 같은 날을 백 번, 천 번… 그리고 그 끝엔 늘 <b>흐룽니르</b>가 있었대. 돌 심장의 거인. 오딘의 룬이 그 심장에 박혀 있다는 거야.' },
  c5: { offer: '빙하 동쪽 끝 <b>돌 심장 결투장</b>. 흐룽니르는 매번 같은 결투를 되풀이해. 놈이 하늘을 보고 <b>포효</b>하는 걸 끝까지 들은 자 중에, 살아 돌아온 이는 많지 않아.', done: '돌 심장이… 다시 뛰고 있어. 흐룽니르가 웃었다고? 처음 보는 일이야.<br><br>이 룬, 세 번째 <b>오딘의 룬</b>이지. 미드가르드, 알프헤임, 스바르트알프헤임, 그리고 요툰헤임. 오딘은 아홉 세계를 <b>하나의 날</b>에 묶어 두고 있어. 실 없는 자, 넌 그 매듭을 풀 수 있는 유일한 손이야.' },
  d0: { offer: '…뇨르드에게 전해 줘. 이 편지. 우린 바다와 산 사이에서 끝내 살 곳을 못 정했지만, 그 사람은 바다의 일은 뭐든 알아. 거인의 땅 바깥, <b>바나헤임</b>에도 같은 날이 되풀이되는지 그가 알 거야. 마을 <b>북서쪽 나루터</b>에 그의 배가 와 있어.', done: '…스카디의 글씨군. 여전히 짧고 차갑구먼. "바다에서도 같은 날이 오는지 알려 줘" 라.<br><br>그래, 온다. 파도가 매번 같은 모양으로 부서지지. 잘 왔다, 실 없는 녀석. 여긴 바니르의 꽃항구 <b>노아툰</b>이다.' },
  d1: { offer: '항구 동쪽 <b>황금빛 보리 평원</b>에 보리 말랑이가 끓어 수확을 못 한다. 배에 실을 보리가 없으면 나도 장사를 못 하지. 25마리만 치워 줘.', done: '좋아. 근데 이상하지 않나? 저 말랑이들, 해마다 같은 이랑에서 같은 수만큼 생겨나. 프레이야 님을 만나 봐라. 꽃의 궁 <b>세스룸니르</b>에 계신다.' },
  d2: { offer: '어머, 스카디의 편지를 들고 온 손님이군요. 손님을 맞으려면 꿀술이 있어야죠. 보리 평원의 <b>꽃가루 요정</b>들이 지닌 <b>꿀 방울</b> 8개를 모아 줄래요? 요정들은 장난이 심하니 조심해요.', done: '고마워요. …이 꿀, 작년 꿀이랑 맛이 똑같아요. 재작년이랑도. 바니르는 풍요의 신인데, 풍요가 <b>복사</b>되고 있다니 이상한 일이죠.' },
  d3: { offer: '내 황금 멧돼지 <b>힐디스빈</b>이 평원 북쪽 굴에서 날뛰고 있어요. 원래 순한 아이인데… 누가 눈에 룬을 새겼나 봐요. 그 아이를 진정시켜 줘요.', done: '힐디스빈이 돌아왔어요. 눈의 룬은… 오딘의 것이었어요. 그분이 왜 바나헤임에까지 손을 뻗었을까요.' },
  d4: { offer: '안개 해안 절벽 위 <b>갈대 늪</b>에 쌍둥이 마녀 <b>글로드</b>와 <b>프로스타</b>가 살아요. 불과 서리, 서로를 되살리는 자매죠. 한 번 쓰러뜨렸다고 안심하면 안 돼요.', done: '둘이 마지막에 이렇게 말했다고요? "언니, 이번엔 처음으로 끝났어." …처음으로. 그 말이 마음에 걸려요.' },
  d5: { offer: '안개 해안 절벽 동쪽 큰 계단 위, <b>발키리의 구름 결투장</b>. 브륀힐드는 오딘의 맹세 룬에 묶여 "<b>실 없는 자</b>"를 찾고 있어요. …당신을요. 그녀를 풀어 줘요.', done: '…이제 말해야겠군요. 우르드의 샘 곁에는 <b>운명의 베틀</b>이 있어요. 노르니르가 아홉 세계의 실을 짜는 베틀. 그리고 오딘은 라그나로크가 올 때마다 그 베틀을 <b>되감아</b> 세상을 같은 날로 돌려놓아요.<br><br>당신은 베틀에서 짜이지 않은 아이 — <b>실 없는 아이</b>예요. 그래서 되감겨도 기억이 남는 거예요. 오딘이 당신을 찾는 이유도.' },
  e0: { offer: '브륀힐드가 풀려나며 결투장 <b>동쪽 끝</b>에 무지개 조각 하나가 열렸어요. 붉게 타오르는 비프로스트… 불의 땅 <b>무스펠헤임</b>으로 이어져요. 그곳 <b>불꽃 성채 엘드보르</b>의 안주인 <b>신마라</b>를 찾아가요. 수르트의 아내예요. 오딘의 베틀 이야기를 하면 문을 열어 줄 거예요.', done: '…프레이야의 손님이로군. 실 없는 자라. 그이가 잠들기 전에 한 말이 있다. "언젠가 짜이지 않은 실이 이 문을 두드릴 것이다." 들어와라.' },
  e1: { offer: '성채 <b>동쪽 다리</b> 너머 <b>용암 강 협곡</b>에 용암 젤리가 끓어 넘쳐 다리를 녹이고 있다. 25마리만 식혀 다오(처치). 그래야 사막으로 가는 길이 열린다.', done: '다리가 버텼군. 이상하지. 저 젤리들은 매번 같은 날 같은 바위틈에서 끓어오른다. 불이 기억을 갖고 있는 것처럼.' },
  e2: { offer: '협곡의 <b>화염 정령</b>들이 지닌 <b>불씨</b> 8개를 모아 다오. 그이가 잠든 뒤에도 이 땅의 불씨는 꺼지지 않고, 매번 <b>같은 모양</b>으로 탄다. 직접 보면 알 거다.', done: '…보아라. 불씨 여덟 개가 모두 같은 춤을 춘다. 같은 순간에 튀고, 같은 순간에 숨는다. 이건 불이 아니라 <b>되감긴 실</b>이다.' },
  e3: { offer: '협곡 북동쪽 <b>스콜의 불타는 굴</b>. 해를 쫓는 늑대 <b>스콜</b>이 매일 같은 날 해를 삼키려 달린다.', done: '스콜이 쓰러지며 "해가… 처음으로 도망치지 않았다"고 했다고? 그 늑대도 같은 날에 갇혀 있었던 거다.' },
  e4: { offer: '<b>재의 흑요석 사막</b> 북쪽 <b>마그마 굴</b>. 용암 뱀 <b>스바르트오름</b>이 다섯 용암 구멍을 오가며 숨는다.', done: '뱀의 비늘에 룬이 새겨져 있었다고? 오딘의 손길이 무스펠헤임의 바닥까지 닿아 있었군.' },
  e5: { offer: '사막 남쪽 끝 <b>수르트의 옥좌</b>. 그이는 사슬에 묶여 잠들어 있고, 그 손의 검 <b>레바테인</b>만 홀로 깨어 같은 명령을 되풀이한다. 검이 <b>하늘로 솟구치는</b> 날이면 성채까지 불바다가 된다는 이야기만 전해진다.', done: '…그이가 눈을 떴다. 천 번의 불바다 끝에, 처음으로. 고맙다, 실 없는 자. 이제 남은 건 <b>아스가르드</b>뿐이다.' },
  e_s1: { offer: '저기… 엄마가 남겨 준 이 등잔불이 자꾸 작아져. 사막의 <b>잿불새</b>가 떨어뜨리는 <b>불새 깃털</b> 6개를 넣으면 다시 살아난대. 대신 가져다줄 수 있어?', done: '불이… 커졌어! 봐, 춤추는 모양이 어제랑 달라! 고마워, 용사님. 이건 엄마가 모아 둔 <b>주황 불꽃 룬</b>이야. 반짝여서 좋아했었어.' },
  f0: { offer: '멈춰라, 실 없는 자. 수르트가 길을 열어 줬다고? 불의 거인의 말은 믿을 수 없다. 나루의 서리 드베르그 <b>프로스티</b>가 너를 안다고 하면 들여보내 주지. 가서 말을 걸어 와라.', done: '프로스티가 너를 "불 냄새 나는 좋은 손님"이라더군. …좋다. 엘리바가르 나루에 온 것을 환영한다. 나는 굘 다리의 다리지기 <b>모드구드</b>다.' },
  f1: { offer: '나루 북쪽 <b>서리 안개 숲</b>에 <b>서리 말랑이</b>가 불어나 망자들이 쉬어 가는 길을 얼려 버렸다. 30마리만 치워 다오. 망자들이 발이 얼어 다리까지 오지 못한다.', done: '길이 녹았다. 이상하지… 저 말랑이들은 매번 같은 날 같은 나무 밑에서 생겨난다. 니플헤임의 얼음도 무언가를 기억하는 것처럼.' },
  f2: { offer: '숲의 <b>얼음 송곳 정령</b>이 지닌 결정은 녹지 않는다. 8개를 모아 다오. 망자의 길을 밝히는 등불에 박아 넣을 것이다.', done: '…보아라. 결정 여덟 개가 모두 같은 모양이다. 같은 금이 가고, 같은 곳이 빛난다. 이건 얼음이 아니라 <b>되감긴 실</b>로 짠 것이다.' },
  f3: { offer: '숲 북쪽, 모든 강이 시작되는 샘 <b>흐베르겔미르</b>. 샘의 정령 <b>흐베라</b>가 샘을 얼려 버렸다.', done: '샘이 다시 흐른다. 흐베라가 마지막에 "처음으로 다른 물이 솟았다"고 했다고? …샘도 같은 물을 되풀이하고 있었구나.' },
  f4: { offer: '얼음 강 북쪽 <b>안개 거인의 골짜기</b>. 안개 거인 <b>무르크</b>는 안개로 흩어졌다가 <b>분신 셋</b>과 함께 나타난다. 안개는 그림자를 남기지 않는다는 말이 있지.', done: '무르크가 쓰러지며 "나는 몇 번째 무르크였지?" 하고 물었다고? …그 거인도 매번 같은 날에 갇혀 있었던 거다.' },
  f5: { offer: '얼음 강 동쪽 끝, <b>세계수의 세 번째 뿌리</b>. 니드호그가 뿌리를 갉고 있다. 오딘은 그렇게 말했다. 놈이 토하는 <b>「망각의 안개」</b>에 삼켜지면 제 이름조차 잊는다고 하지.', done: '…니드호그의 목에 금빛 족쇄가 있었다고? 오딘의 룬이 새겨진? 그럼 놈은 뿌리를 갉은 게 아니라… 실을 끊으려 했던 것인가. <b>굘 다리</b>를 열어 주마. 그 너머 <b>헬헤임</b>에 답이 있을 것이다.' },
  g0: { offer: '굘 다리를 건너왔군, 실 없는 자. 나는 오딘의 전령 <b>헤르모드</b>. 여긴 헬의 성문 마을 <b>헬그린드</b>다. 싸우기 전에 마을 끝 <b>돌 정자</b>의 <b>발드르</b>를 만나 봐라. 그는 헬헤임을 누구보다 오래 지켜본 자다.', done: '발드르가 "처음 만나는 것 같지 않다"고 했다고? …죽은 자들은 꿈과 기억을 헷갈리지. 신경 쓰지 마라. 우리에겐 할 일이 있다.' },
  g1: { offer: '성문 동쪽 <b>회색 망자의 들</b>. 헬의 <b>해골 창병</b>들이 성으로 가는 길을 막고 있다. 30마리를 쓰러뜨려 길을 열어라. 놈들은 쓰러져도 다음 날 같은 자리에 서 있겠지만… 오늘 하루만 열리면 된다.', done: '길이 열렸다. …창병들의 투구에 새겨진 숫자를 봤나? 모두 같은 숫자였다. 같은 병사가 같은 날을 몇 번이고 서 있는 거다.' },
  g2: { offer: '들판 북쪽 <b>그니파헬리르</b>. 헬의 문을 지키는 사냥개 <b>가름</b>이 쇠말뚝에 사슬로 묶여 있다.', done: '가름이 쓰러졌다. 놈이 마지막에 "또 같은 길이"라고 했다고? …사냥개의 헛소리다. 다음은 칼날 강이다.' },
  g3: { offer: '칼날 강 <b>슬리드</b> 남쪽 <b>나글파르 선착장</b>. 망자의 손톱으로 짓는 배, 라그나로크에 헬의 군세를 싣고 떠날 배다. 선장 <b>흐림</b>은 망자의 선원들을 끝없이 불러낸다.', done: '배는 멈췄다. 흐림이 "손톱 하나 모자람 없이 매번 같은 날 뜬다"고 했다고? …그럴 리 없다. 배는 라그나로크에 단 한 번 뜬다.' },
  g4: { offer: '칼날 강 북쪽 <b>그림자 회랑</b>. 그 안의 <b>헬의 그림자</b>는 들어온 자의 모습과 기술을 흉내 낸다. 어둠 속의 그림자를 베어 본 자는 아무도 없다.', done: '그림자가 너의 기술을 쓰더라고? 네가 아직 한 번도 쓰지 않은 기술까지? …회랑은 거울 같은 곳이다. 지나친 생각은 하지 마라.' },
  g5: { offer: '칼날 강 동쪽 끝, 헬의 성 <b>엘류드니르</b>를 두른 독의 해자. 세계를 감싼 뱀 <b>요르문간드</b>가 꼬리를 문 채 잠들어 있다.', done: '세계뱀이 쓰러졌다. 이제 옥좌로 가는 성문이 열린다. …그 뱀이 "또다시 처음"이라고 했다지. 다들 같은 말을 하는군.' },
  g6: { offer: '<b>헬의 옥좌 엘류드니르</b>. 마왕 <b>헬</b>이 기다린다. 반은 산 자, 반은 망자의 얼굴. 옥좌 홀 바닥도 <b>금빛(삶)</b>과 <b>검은(죽음)</b> 반쪽으로 나뉘어 있다. 그녀가 저울을 기울이는 순간을 놓치지 마라.', done: '…해냈군. 라그나로크의 뿔나팔은 내가 불겠다. 오딘께서 그렇게 정하셨으니.' },
  g_s1: { offer: '이 정자 곁에 <b>이름 없는 무덤</b>이 있다. 칼날 강의 <b>망각의 영혼불</b>이 이름을 삼켰기 때문이지. 영혼불이 떨구는 <b>이름 조각 6개</b>를 모아 다오. 비석에 이름을 되돌려 주고 싶다.', done: '…조각을 맞추니 이름이 보인다. 이건… 네 이름이다. 아니, 네 이름과 아주 닮은 이름이다. 몇 번째 너였을까. 이 무덤은 그를 위한 것이었구나.' },
  f_s1: { offer: '…언니(오빠), 이 등불 좀 봐. 유리가 다 깨졌어. <b>얼음 강</b>의 <b>얼음 까마귀</b>들이 반짝이는 조각을 물어 갔대. <b>6개</b>만 찾아 줄 수 있어? 그러면 집에 가는 길이 보일 거야.', done: '불이 켜졌어! 봐, 길이 보여… 다리 너머로 이어져 있어. 고마워. 이건 내가 주운 <b>은빛 안개 룬</b>이야. 반짝여서 모아 뒀는데, 이제 필요 없을 것 같아.' },
  d_s1: { offer: '저기… 프레이야 님 수레를 끄는 큰 고양이 한 마리가 안 돌아왔어. 보리 평원 <b>풍차 근처</b>에서 나비 쫓는 걸 봤다는데… 찾아서 말 좀 걸어 줄래? 그러면 냄새 맡고 집으로 올 거야.', done: '왔다! 우리 큰 고양이! 고마워, 고마워! 이건 프레이야 님이 고양이 찾아 준 사람한테 주라던 거야. 초록색 룬이래.' },
  c_s1: { offer: '나도 사냥하고 싶어! 근데 스카디 누나가 아직 안 된대… 대신 용사님이 <b>서리 늑대</b> 15마리를 사냥하고 와서 얘기해 줄래? 어떻게 싸웠는지 전부!', done: '우와아! 늑대가 그렇게 빨라? 나도 크면 용사님처럼 할 거야! 이거, 내가 주운 <b>푸른 서리 룬</b>이야. 반짝여서 모아 뒀는데, 용사님 줄게!' },
  b_s1: { offer: '용광로 기사들이 아버지의 <b>불꽃 투구</b>를 녹여 쓰고 있어요. 투구 조각 5개만 찾아 주세요. 붙이면 다시 아버지 것이 될 거예요.', done: '…아버지 냄새가 나요. 쇠와 숯 냄새. 고마워요. 이건 아버지가 남긴 <b>붉은 룬</b>이에요. 에이트리 님께 가져가면 장신구에 새겨 줄 거예요.' },
  b_s2: { offer: '헤헤, 일감 하나 줄까? 탐욕의 망령들이 들고 다니는 <b>저주받은 금화</b> 8개. 파프니르의 저주를 씻어 내면 꽤 값이 나가거든.', done: '좋아 좋아! 저주는 내가 알아서 씻을게. 자, 약속한 보수. 금화는 거짓말을 안 하지.' },
  s1: { offer: '이봐, 모험가! 고블린 녀석들이 녹슨 톱니를 잔뜩 갖고 다니더군. 5개만 모아 오면 강화석으로 보답하지.', done: '좋아 좋아, 이 톱니면 새 풀무를 만들 수 있겠어! 자, 강화석이다.' },
  s2: { offer: '흑흑… 동굴 박쥐 우두머리가 내 리본을 물어 갔어. 엄마가 만들어 준 건데… 찾아 줄 수 있어?', done: '내 리본! 고마워! 이건… 내가 만든 똑같은 리본이야. 언니(오빠)도 하고 다녀!' },
};
QUEST_TEXT.h_job3 = { offer: '당신은 이미 여러 번, 이 하루를 걸었죠. 이제 당신이 넘어야 할 상대는 괴물이 아니에요. …지난 루프의 당신이에요.', done: '넘어섰군요. 이제 당신은 처음 걸었던 그 사람이 아니에요. 세 번째 길을 고르세요.', rewardText: '3차 전직 · SP 10 · 「기억의 무기」' };   // v0.77
Object.assign(QUEST_TEXT, HARD_QUEST_TEXT);   // v0.52 하드 퀘스트 대사 (hard.js)
TALK.torvald = [];   // 하드 전용 NPC — 대사는 hard.js 의 HARD_TALK
// 대화 초상화가 있는 NPC (media/faces/<id>.webp, art/cut_faces.py)
const NPC_FACES = ['infkeeper', 'infmerchant', 'chief', 'merchant', 'smith', 'trainer', 'mina', 'elara', 'fio', 'bard', 'eitri', 'dvalin', 'nar', 'skadi', 'grid', 'mokk', 'freyja', 'njord', 'solbi', 'logi', 'surtr', 'nidhogg_rest', 'modgudr', 'frosti', 'signy', 'hermod', 'grima', 'baldr', 'hel_2', 'torvald', 'hermod_wrath', 'hel_1', 'tyr', 'tyr_wrath', 'hrungnir_1', 'hrungnir_2', 'nidhogg', 'sinmara', 'iska', 'ranya', 'bor'];   // v0.63 나이트메어 N-3
// v0.17: 보스 대사 알림에 붙이는 작은 초상화
const faceTag = f => f ? `<img class="tface" src="media/faces/${f}.webp" alt="">` : '';
// 가방 탭: 장비 / 소비(물약·스크롤·비약) / 기타(전리품·재료·퀘스트)
// 보스 체력 줄 색 (줄이 넘어갈 때마다 바뀜)
const BOSS_LINE_COLORS = ['#d8323c', '#ff7a2e', '#e6b928', '#4fbf5a', '#2fa8c8', '#4a6dff', '#9b5cff', '#d64fb0'];
// ── v0.23 버프 표시: HP 바 위 작은 아이콘 (크기 · 중요도는 설정 → 버프 표시) ──
// 앞으로 추가될 버프 아이템은 BUFF_DEFS 에 { icon, name, desc } 를 등록하고 P.buffs[id] = { t, max } 로 걸면 그대로 표시됨
const BUFF_DEFS = { nextCrit: { icon: '👤', name: '확정 치명타', desc: '다음 공격이 반드시 치명타로 들어갑니다' }, counterOpen: { icon: '⚔️', name: '반격 가능', desc: '방패 막기에 성공했습니다. 3초 안에 반격을 쓸 수 있습니다' } };
const BUFF_PRI = [['3', '높음'], ['2', '보통'], ['1', '낮음'], ['0', '숨김']];
function buffDef(id) { if (BUFF_DEFS[id]) return BUFF_DEFS[id]; const s = SKILLS[id]; return s ? { icon: s.icon, name: s.name, desc: s.desc } : { icon: '✨', name: id, desc: '' }; }
function buffPri(id) { const v = SET.buffPri && SET.buffPri[id]; return v == null ? 2 : +v; }
function buffList() {
  const out = []; for (const id in P.buffs) { const b = P.buffs[id]; out.push(Object.assign({ id, t: b.aura ? null : b.t, max: b.aura ? null : b.max || (SKILLS[id] && SKILLS[id].dur) || b.t }, buffDef(id))); }
  if (PS.counterT > 0) out.push(Object.assign({ id: 'counterOpen', t: PS.counterT, max: 3 }, buffDef('counterOpen')));   // v0.38 나이트 반격 가능 시간
  if (PS.nextCrit) out.push(Object.assign({ id: 'nextCrit', t: null, max: null }, buffDef('nextCrit')));
  return out.map(b => Object.assign(b, { pri: buffPri(b.id) })).filter(b => b.pri > 0).sort((a, b) => b.pri - a.pri || (a.t == null) - (b.t == null) || a.t - b.t);
}
function buffTip(b) { return `${b.icon} ${b.name}${b.desc ? ' — ' + b.desc : ''}${b.t != null ? ` (남은 시간 ${Math.ceil(b.t)}초 / ${Math.round(b.max)}초)` : ''}`; }
function renderBuffs() {
  const el = $('#buffs'); if (!el) return; const L = buffList();
  el.style.setProperty('--bfs', (SET.buffScale || 100) / 100);
  const sig = L.map(b => b.id + b.pri).join(',');
  if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.innerHTML = L.map(b => `<div class="bf p${b.pri}" data-b="${b.id}"><span class="bi">${SKILLS[b.id] ? skillIco(b.id) : icoImg(b.id, b.icon)}</span><i></i><span class="bt"></span></div>`).join(''); }
  L.forEach((b, i) => { const c = el.children[i]; if (!c) return; const sec = b.t == null ? '' : b.t >= 60 ? Math.ceil(b.t / 60) + 'm' : Math.ceil(b.t) + ''; const bt = c.querySelector('.bt'); if (bt.textContent !== sec) bt.textContent = sec; c.querySelector('i').style.height = b.t == null ? '0' : Math.round(100 * (1 - b.t / b.max)) + '%'; c.title = buffTip(b); c.classList.toggle('blink', b.t != null && b.t < 3); });
}
function allBuffIds() { const ids = Object.keys(SKILLS).filter(id => SKILLS[id].kind === 'buff' || SKILLS[id].kind === 'aura'); for (const id in BUFF_DEFS) if (!ids.includes(id)) ids.push(id); return ids; }
function syncBuffSettings() {
  $('#sBuffScale').value = SET.buffScale || 100; $('#sBuffScaleV').textContent = (SET.buffScale || 100) + '%';
  $('#sBuffList').innerHTML = allBuffIds().map(id => { const d = buffDef(id); const p = buffPri(id); return `<div class="bprow"><span>${SKILLS[id] ? skillIco(id) : icoImg(id, d.icon)} ${d.name}</span><div class="bpb">${BUFF_PRI.map(([v, n]) => `<button class="${+v === p ? 'on' : ''}" onclick="setBuffPri('${id}',${v})">${n}</button>`).join('')}</div></div>`; }).join('');
}
function setBuffPri(id, v) { SET.buffPri = SET.buffPri || {}; SET.buffPri[id] = v; saveSettings(); sfx('click'); syncBuffSettings(); }
const BAG_TABS = [['equip', emIc('gear') + ' 장비'], ['cons', '🧪 소비'], ['etc', '📦 기타']];
function sortBag() {
  const ck = Object.keys(CONSUMABLES), lk = Object.keys(LOOT), tabs = BAG_TABS.map(t => t[0]);
  const key = e => e.kind === 'equip' ? [SLOTS.indexOf(e.slot), -e.rarity, -(e.lv || 0), -(e.enh || 0)] : e.kind === 'cons' ? [ck.indexOf(e.id), 0, 0, 0] : [LOOT[e.id].quest ? 0 : 1, lk.indexOf(e.id), 0, 0];
  P.bag.sort((a, b) => { const d = tabs.indexOf(bagTabOf(a)) - tabs.indexOf(bagTabOf(b)); if (d) return d; const ka = key(a), kb = key(b); for (let i = 0; i < 4; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i]; return 0; });
  sfx('click'); UI.refresh();
}
function talk(npc) {
  const def = NPCS[npc]; const opts = [];
  if (npc === 'freyjacat' || npc === 'solbi') sfx('cat');   // v0.40
  if (npc === 'freyjacat' && questActive('d_s1') && !P.flags.talk_freyjacat) { P.flags.talk_freyjacat = true; toast('🐈 큰 고양이를 찾았다! 솔비에게 알려 주자', 'good', 3000); questCheck(); }
  for (const id in P.quests) { const g = QUESTS[id] && QUESTS[id].goal; if (g && g.talk === npc && questActive(id) && !P.flags['talk_' + npc]) { P.flags['talk_' + npc] = true; toast(`💬 ${NPCS[npc].name}을(를) 만났다! ${NPCS[qTurnin(id)].name}에게 알리자`, 'good', 3000); questCheck(); } }   // v0.49: 「찾아서 말 걸기」 목표가 기록되지 않던 문제(6막 f0 프로스티 등)
  // 완료 보고
  for (const id in P.quests) if (questActive(id) && qTurnin(id) === npc && questDone(id) && !(QUESTS[id].devEvent && !evOn()) && !nmbNoReport(id)) opts.push({ label: `✔ ${esc(nmbQName(id))} (완료 보고)`, fn: () => { UI.dialog(def.name, qText(id, 'done'), [{ label: '보상 받기', fn: () => { const room = rewardRoomMsg(QUESTS[id]); if (room) { toast(room, 'warn', 3200); return; } completeQuest(id); UI.closeModal(); } }]); } });
  for (const id of availableQuests(npc)) opts.push({ label: `❗ ${esc(nmbQName(id))}`, fn: () => UI.dialog(def.name, qText(id, 'offer') + `<div class="qbox"><b>목표</b> ${esc(nmbDesc(id) || QUESTS[id].desc)}<br><b>보상</b> ${QUEST_TEXT[id].rewardText || `${questReward(id).gold.toLocaleString()} G, EXP ${questReward(id).xp.toLocaleString()}${rewardItemsTxt(QUESTS[id].reward.items)}`}</div>`, [{ label: '수락한다', fn: () => { acceptQuest(id); UI.closeModal(); } }, { label: '나중에', fn: () => UI.closeModal() }]) });
  if (def.shop) opts.push({ label: '🛒 상점 열기', fn: () => { UI.closeModal(); UI.toggle('shop', true); } });
  if (def.smithy) opts.push({ label: '🔨 장비 강화', fn: () => { UI.closeModal(); UI.smithForge = false; UI.toggle('smith', true); UI.renderPanel('smith'); } });
  if (def.smithy && P && ((P.loopMax || 0) >= 2 || P.cheat)) opts.push({ label: '인챈트', fn: () => { UI.closeModal(); nmOpenEngrave(); } });   // v0.60 나이트메어
  if (def.runes) opts.push({ label: runeIco('forge') + ' 룬 부여', fn: () => UI.openRunes(def.name) });
  if (def.trainer) opts.push({ label: P.cls === 'beginner' ? '⭐ 1차 전직' : (CLASSES[P.cls].tier || 1) >= 2 ? '🌠 3차 전직' : '🌟 2차 전직', fn: () => {
    if (P.cls === 'beginner') { if (P.lv < 10) UI.dialog(def.name, `아직 조금 일러요. Lv 10이 되면 다시 와 주세요. (현재 Lv ${P.lv})`, [{ label: '알겠어요', fn: () => UI.closeModal() }]); else { UI.closeModal(); UI.openJob(false); } return; }
    if ((CLASSES[P.cls].tier || 1) >= 2) { j3Talk(); return; }   // v0.77
    if (P.lv < JOB2_LV) { UI.dialog(def.name, `${CLASSES[P.cls].name}의 다음 길(2차 전직)은 Lv ${JOB2_LV}에 열려요. (현재 Lv ${P.lv})<br>갈래: ${JOB2[P.cls].map(c => '<b>' + CLASSES[c].name + '</b>').join(' · ')}`, [{ label: '알겠어요', fn: () => UI.closeModal() }]); return; }
    UI.closeModal(); UI.openJob2(); } });
  if (npc === 'stone') {   // v0.50 연대기 석판: 회차 선택 · 기억으로 건너뛰기
    if ((P.loopMax || 0) >= 1 || P.cheat) opts.unshift({ label: '📜 회차 선택', fn: () => UI.openLoops() });
    for (const a of [0, 1]) if (canSkipAct(a)) opts.unshift({ label: `🧵 ${a === 0 ? '서막' : '1막'} 기억으로 건너뛰기`, fn: () => UI.dialog('연대기 석판', `${a === 0 ? '서막' : '1막'}의 메인 퀘스트(${SKIP_ACTS[a].map(id => QUESTS[id].name.replace(/^\[[^\]]*\] /, '')).join(' · ')})를 <b>기억으로 건너뜁니다</b>.<br><span class="sd">진행만 넘어가고 퀘스트 보상은 경험치 · 골드의 절반만 받습니다(아이템 없음). 서브 퀘스트는 그대로 남습니다.</span>`, [{ label: '건너뛰기', fn: () => { UI.closeModal(); skipAct(a); } }, { label: '그만두기', fn: () => UI.closeModal() }]) });
  }
  // m4: 전직 퀘스트는 교관에게서 받되, 수락 즉시 조건 확인
  const lines = asLines(npc) || nmbLines(npc) || hardLines(npc); const line = lines[Math.floor(Math.random() * lines.length)] || '…';   // v0.52: 하드는 하드 대사를 더해서
  hardTalkOpts(npc, opts);   // v0.53 하드 전용 선택지
  nmbTalkOpts(npc, opts);   // v0.63 나이트메어 (솔비 → 베틀의 소문)
  infTalkOpts(npc, opts);   // v0.55 무한 모드
  if (typeof hlsTalkOpts === 'function') hlsTalkOpts(npc, opts);   // v0.69 헬: 흐룽니르 상인 「돌 심장의 좌판」 (hell_shop.js)
  if (typeof hlfTalkOpts === 'function') hlfTalkOpts(npc, opts);   // v0.70 헬: 대장장이 수르트 「무스펠의 담금질」 (hell_end.js)
  opts.push({ label: '잘 있어요', fn: () => UI.closeModal() });
  UI.face = (typeof hlsFace === 'function' && hlsFace(npc)) || (npc === 'surtr_smith' ? 'surtr' : npc); UI.dialog(def.name, line, opts);
}

// ---------- UI ----------
function bbY(y) { return G.bossTarget && !G.bossTarget.dead ? y + 50 : y; }   // v1.10 화면 위 안내 글: 보스 체력바(그림 틀)가 떠 있으면 그 아래로
function goldDraw() { const g = $('#goldHud'), t = P.gold.toLocaleString(); if (g.dataset.g !== t) { g.dataset.g = t; g.innerHTML = '💰 ' + t; } }   // v1.10 값이 바뀔 때만
function hIc(k) { return `<img class="em hic" src="media/ui/mb_${k}.webp" alt="" draggable="false">`; }   // v1.10 창 제목 아이콘 = 메뉴 단추 그림
function mIc(k) { return `<img class="mic" src="media/ui/mi_${k}.webp" alt="" draggable="false">`; }   // v1.06 메뉴 창 아이콘
function nCom(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
// v1.09 전직 창 공통 틀 (1차 · 2차 · 3차 · 전직 스크롤) — 그림은 art/cut_ui_v109.py
function jobMedal(c, ico) { return `<div class="jm ring"><i style="background:radial-gradient(circle at 40% 32%,${c.color},#1c120c 82%)">${ico}</i></div>`; }
function jobCard(j, act, medal, body, cls = '') { return `<div class="job ${cls}" data-job="${j}" ${act ? `onclick="${act}"` : ''} style="--jc:${CLASSES[j].color}">${medal}<b class="jn">${CLASSES[j].name}</b>${body}</div>`; }
function jobBox(title, sub, cards, o) { return `<div class="jbox ${o.cls || ''}"><div class="jtitle"><h2${title.length > 13 ? ' class="lg"' : ''}><img src="media/ui/jp_star.webp" alt="">${title}</h2></div><p class="jsub">${sub}</p><div class="jobs" style="--n:${o.n}">${cards.join('')}</div>${o.foot ? `<div class="jfoot">${o.foot}</div>` : ''}<button class="jbtn" onclick="UI.closeModal()">${o.back || '조금 더 고민할게요'}</button></div>`; }
const UI = {
  open: null, modal: null,
  blocking() { return !!this.modal; },
  mapName(n) { $('#mapName').textContent = n + (P && curLoop().tag ? ' · ' + curLoop().tag : ''); const b = $('#zoneBanner'); b.textContent = n; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); },
  // v0.40: 여러 창을 동시에 띄움 (opens: 열린 창 이름, 뒤쪽이 위) · 머리글을 끌어 옮기고 위치를 기억
  opens: [], panelZ: 10,
  restack() { this.opens.forEach((n, i) => { this.panelEl(n).style.zIndex = 10 + i; }); },   // v0.42: 창 z-index 가 계속 올라 아이템 정보(#tip) · 대화창을 덮던 문제 — 열린 창 순서대로 10 · 11 · 12 … 로 다시 매김
  panelEl(name) {
    let el = document.getElementById('panel_' + name);
    if (!el) { el = document.createElement('div'); el.id = 'panel_' + name; el.className = 'panel p-' + name; el.dataset.name = name; $('#panel').after(el);
      el.addEventListener('pointerdown', () => this.focus(name), true); }
    return el;
  },
  focus(name) { const i = this.opens.indexOf(name); if (i < 0) return; this.opens.splice(i, 1); this.opens.push(name); this.open = name; this.restack(); },
  placePanel(name, el) {
    const sp = (SET.panelPos || {})[name]; let x, y;
    if (sp) { x = sp.x * innerWidth; y = sp.y * innerHeight; }
    else {   // 기본: 왼쪽부터 빈자리에 나란히 (자리가 없으면 계단식)
      const others = this.opens.filter(n => n !== name).map(n => this.panelEl(n).getBoundingClientRect()); x = 16; y = 70;
      for (const r of others) if (r.left < x + el.offsetWidth && r.right > x) x = r.right + 8;
      if (x + el.offsetWidth > innerWidth - 8) { x = 16 + others.length * 28; y = 70 + others.length * 28; }
    }
    el.style.left = Math.round(clamp(x, 0, Math.max(0, innerWidth - el.offsetWidth))) + 'px'; el.style.top = Math.round(clamp(y, 0, Math.max(0, innerHeight - 60))) + 'px';
  },
  toggle(name, force) {
    if (this.opens.includes(name)) { if (force) return this.focus(name); return this.close(name); }
    this.opens.push(name); this.open = name; const el = this.panelEl(name); el.classList.add('show'); this.restack();
    this.renderPanel(name); this.placePanel(name, el); sfx('panel');
  },
  close(name) {   // 이름이 없으면 모두 닫음
    const list = name ? [name] : this.opens.slice();
    for (const n of list) { const i = this.opens.indexOf(n); if (i >= 0) this.opens.splice(i, 1); const el = document.getElementById('panel_' + n); if (el) { el.classList.remove('show'); el.innerHTML = ''; } if (n === 'smith') this.smithForge = false; if (n === 'inv' || n === 'shop' || n === 'smith') { this.invMode = null; this.disSel.clear(); } }
    this.open = this.opens[this.opens.length - 1] || null; $('#tip').style.display = 'none';
  },
  invMode: null, disSel: new Set(), shopTab: 'buy',
  setInvMode(m) { this.invMode = this.invMode === m ? null : m; this.disSel.clear(); if (m === 'dis' && this.invMode) this.bagTab = 'equip'; sfx('click'); this.renderPanel(); },
  refresh() { if (P && P.flags.ev_pendant_warn && !P.flags.ev_pendant && bagFree('equip') > 0) tryGivePendant(); if (P && !P.flags.ev_shoes) tryGiveEvShoes(); this.hud(); if (this.opens.length) this.renderPanel(); this.questTracker(); },
  renderPanel(only) {
    if (only == null) { for (const nm of this.opens) this.renderPanel(nm); return; }
    const n = only; if (!this.opens.includes(n)) return; const el = this.panelEl(n); $('#tip').style.display = 'none'; const sc = el.scrollTop;
    const head = (t) => `<div class="ph" title="끌어서 옮기기"><span>${t}</span><button class="x" onclick="UI.close('${n}')">✕</button></div>`;
    if (n === 'inv') el.innerHTML = head(`${hIc('inv')}장비 · 가방 <small>(${kbLabel('KeyI')})</small>`) + this.equipHtml() + this.bagHtml('use');
    else if (n === 'stat') el.innerHTML = head(`${hIc('stat')}능력치 <small>(${kbLabel('KeyC')})</small>`) + this.statHtml();
    else if (n === 'skill') el.innerHTML = head(`${hIc('skill')}스킬 <small>(${kbLabel('KeyK')})</small>`) + this.skillHtml();
    else if (n === 'quest') el.innerHTML = head(`${hIc('quest')}퀘스트 <small>(${kbLabel('KeyJ')})</small>`) + this.questHtml();
    else if (n === 'shop') el.innerHTML = head(G.map.home === 'hlhub' ? '🛒 망자 상점 — 그리마' : G.map.home === 'nfhub' ? '🛒 서리 상점 — 프로스티' : G.map.home === 'mshub' ? '🛒 불꽃 상점 — 로기' : G.map.home === 'vnhub' ? '🛒 선착장 상점 — 뇨르드' : G.map.home === 'jthub' ? '🛒 거인의 잡화점 — 그뤼드' : G.map.home === 'svhub' ? '🛒 드베르그 상점 — 드발린' : G.map.home === 'alfhub' ? '🛒 요정 상점 — 피오' : '🛒 잡화점 — 도리') + `<div class="btabs stab"><button class="${this.shopTab === 'buy' ? 'on' : ''}" onclick="UI.shopTab='buy';UI.renderPanel()">🛒 구매</button><button class="${this.shopTab === 'rebuy' ? 'on' : ''}" onclick="UI.shopTab='rebuy';UI.renderPanel()">↩ 재구매<small>${(P.buyback || []).length}</small></button></div>` + (this.shopTab === 'rebuy' ? this.rebuyHtml() : this.shopHtml()) + `<div class="sub">가방 (클릭하면 판매 · 🔒 잠근 아이템은 팔 수 없음)</div>` + this.bagHtml('sell') + `<div class="row"><button class="btn" onclick="sellJunk()">전리품 모두 팔기</button><button class="btn" onclick="sellCommon()">일반·고급 장비 모두 팔기</button></div>`;
    else if (n === 'smith') el.innerHTML = head(this.smithForge ? '🔥 무스펠의 담금질 — 대장장이 수르트' : G.map.home === 'hlhub' ? '🔨 망자의 대장간 — 그리마' : G.map.home === 'nfhub' ? '🔨 서리 대장간 — 프로스티' : G.map.home === 'mshub' ? '🔨 불꽃 대장간 — 로기' : G.map.home === 'vnhub' ? '🔨 선착장 대장간 — 뇨르드' : G.map.home === 'svhub' ? '🔨 명장의 대장간 — 에이트리' : G.map.home === 'alfhub' ? '🔨 요정 공방 — 피오' : '🔨 대장간 — 브론') + this.smithHtml();
    else if (n === 'craft') el.innerHTML = head(`${hIc('craft')}제작 <small>(${kbLabel('KeyN')})</small>`) + this.craftHtml();
    else if (n === 'menu') el.innerHTML = head(mIc('gear') + '메뉴') + this.menuHtml();
    else if (n === 'cash') el.innerHTML = head(`${hIc('cash')}캐시상점 <small>(${kbLabel('KeyP')})</small>`) + this.cashHtml();
    else if (n === 'showroom') el.innerHTML = head('🧪 쇼룸 — 몬스터 소환') + this.showroomHtml();
    el.scrollTop = sc; this.bindTips();
  },
  equipHtml() {
    let h = '<div class="equip">';
    for (const s of SLOTS) { const it = P.equip[s]; h += `<div class="eslot ${it ? 'r' + it.rarity : ''}" data-eq="${s}" onclick="unequip('${s}')"><span class="ic">${it ? itemIco(it) : icoImg(s === 'weapon' ? 'w_sword' : 's_' + s, SLOT_ICON[s], 'dim')}</span><span class="nm">${it ? rarName(it.rarity, esc(itemLabel(it))) : `<i>${SLOT_NAMES[s]}</i>`}</span></div>`; }
    h += '<div class="gold">💰 ' + P.gold.toLocaleString() + ' G</div></div>';
    if (Object.keys(P.deco).length) h += `<div class="sub">특수 · 장식: ${P.deco.ribbon ? '🎀 미나의 리본' : ''}</div>`;
    return h;
  },
  bagHtml(mode) {
    const tab = this.bagTab || 'equip'; const cnt = { equip: 0, cons: 0, etc: 0 };
    for (const e of P.bag) cnt[bagTabOf(e)]++;
    let h = `<div class="btabs">${BAG_TABS.map(([k, nm]) => `<button class="${k === tab ? 'on' : ''}" onclick="UI.bagTab='${k}';UI.renderPanel()">${nm}<small>${cnt[k]}</small></button>`).join('')}<button class="sortb" title="가방 정렬" onclick="sortBag()">⇅ 정렬</button></div>`;
    if (mode === 'use') h += this.invToolsHtml();
    h += `<div class="bag ${this.invMode && mode === 'use' ? 'mode-' + this.invMode : ''}">`;
    const idx = []; P.bag.forEach((e, i) => { if (bagTabOf(e) === tab) idx.push(i); });
    const cells = Math.max(BAG_SIZE, Math.ceil(idx.length / 8) * 8);
    for (let k = 0; k < cells; k++) {
      const i = idx[k], e = P.bag[i];
      if (!e) { h += '<div class="cell empty"></div>'; continue; }
      let ic, cls = '', n = '';
      if (e.kind === 'equip') { ic = itemIco(e); cls = 'r' + e.rarity; if (canEquip(e)) cls += ' no'; n = e.enh ? `<b class="enh">+${e.enh}</b>` : ''; }
      else { ic = itemIco(e); n = `<b>${P.cheat && e.kind === 'cons' ? '999+' : e.n}</b>`; if (hasGrade(e) && itemGrade(e) > 0) cls = 'r' + itemGrade(e); else if (e.kind === 'loot' && LOOT[e.id].quest) cls = 'qi'; }
      if (e.locked) cls += ' locked'; if (this.disSel.has(e.uid)) cls += ' dsel';
      const im = mode === 'use' ? this.invMode : null;
      const click = mode === 'sell' ? `if(event.detail===2)return;sellItem(${i})` : im === 'dis' ? `toggleDis(${i})` : im === 'lock' ? `toggleLock(${i})` : (e.kind === 'equip' ? 'if(event.detail===2)return;' : '') + `useItem(${i})`;   // v0.91: 두 번 클릭의 두 번째는 그 자리에 새로 온 아이템이라 무시
      const rc = im === 'dis' ? ` oncontextmenu="toggleDis(${i});return false"` : im === 'lock' ? ` oncontextmenu="toggleLock(${i});return false"` : ' oncontextmenu="return false"';
      h += `<div class="cell ${cls}" data-bag="${i}" onclick="${click}"${rc}>${ic}${n}${e.locked ? '<span class="lk">🔒</span>' : ''}</div>`;
    }
    return h + `</div><div class="bcap">「${BAG_TAB_NAME[tab]}」 ${cnt[tab]} / ${P.cheat ? '∞' : BAG_SIZE}칸 <small>${P.cheat ? '(제작자 모드: 칸 제한 없음)' : `(장비 · 소비 · 기타 탭마다 ${BAG_SIZE}칸)`}</small></div>`;
  },
  statHtml() {
    const d = P.d; const c = CLASSES[P.cls];
    let h = `<div class="sline"><b>${esc(P.name)}</b> · Lv ${P.lv} ${c.name} · EXP ${P.lv >= lvCap() ? 'MAX' : P.xp + ' / ' + xpToNext(P.lv)}</div>`;
    h += `<div class="cpow"><span>⚔️ 전투력</span><b>${combatPower().toLocaleString()}</b></div>`;
    h += `<div class="ap">남은 AP <b>${cheatNum(P.ap)}</b> <button class="btn sm" onclick="autoDistribute()" ${P.ap ? '' : 'disabled'}>자동 분배</button> <label class="chk"><input type="checkbox" ${P.autoAP ? 'checked' : ''} onchange="P.autoAP=this.checked"> 레벨 업 때 자동</label></div><div class="stats">`;
    for (const k of STAT_KEYS) { const extra = k === 'hp' || k === 'mp' ? '' : ` <small>(+${ceilV(d[k.toUpperCase()] - P.stats[k])})</small>`; h += `<div class="st"><span class="sk">${STAT_NAMES[k]}</span><span class="sv">${P.stats[k]}${extra}</span><button class="btn sm plus" onclick="addStat('${k}',event.shiftKey?5:1)" ${P.ap ? '' : 'disabled'}>+</button><div class="sd">${STAT_DESC[k]}</div></div>`; }
    h += `</div><div class="sub">세부 능력치 <small>(Shift+클릭: 5씩)</small></div><div class="derived">`;
    const rows = [['최대 HP', ceilV(d.maxHp)], ['최대 MP', ceilV(d.maxMp)], ['물리 공격력', ceilV(d.atk)], ['마법 공격력', ceilV(d.matk)], ['방어력', ceilV(d.def)], ['마법 방어력', ceilV(d.mdef)], ['치명타 확률', ceilV(d.crit * 100) + '%'], ['치명타 피해', ceilV(d.critDmg * 100) + '%'], ['회피', ceilV(d.eva * 100) + '%'], ['방어·마방 무시', ceilV(d.pen * 100) + '%'], ['공격 속도', '+' + ceilV(d.aspd * 100) + '%'], ['이동 속도', '+' + ceilV(d.mspd * 100) + '%']];
    for (const [a, b] of rows) h += `<div><span>${a}</span><b>${b}</b></div>`;
    return h + `</div><div class="sub">주 공격: ${c.type === 'mag' ? '마법 (INT)' : '물리 (STR)'} · 플레이 ${Math.floor(P.playTime / 60)}분 · 쓰러짐 ${P.deaths}회</div>`;
  },
  skillHtml() {
    let h = `<div class="ap">남은 SP <b>${cheatNum(P.sp)}</b> <small>· 스킬 레벨 상한 10${j3On() ? ' (3차 스킬은 아래)' : ''}</small></div>`;
    if (P.lv >= lvCap()) h += `<div class="sub spconv">🌟 레벨 상한(Lv ${lvCap()}) 도달 — 남는 <b>SP ${SP_TO_AP}</b> 로 <b>능력의 비약 1개</b>를 만들 수 있습니다 (골드 없음) <button class="btn sm" onclick="spToAp(1)" ${P.sp >= SP_TO_AP ? '' : 'disabled'}>1개 제작</button> <button class="btn sm" onclick="spToAp(0)" ${P.sp >= SP_TO_AP * 2 ? '' : 'disabled'}>모두 제작 (${Math.floor(P.sp / SP_TO_AP)}개)</button></div>`;   // v0.42
    const hot = hotbar();
    h += `<details class="skhelp"><summary>단축키 · 자동 사용 안내</summary>스킬 단축키: 스킬 옆 <b>${kbRow(0, 8)}</b> 버튼을 눌러 등록 (같은 버튼을 다시 누르면 해제). 한 묶음에 8개씩, <b>두 묶음 16개</b>까지. <b>${kbLabel('Tab')}</b> 키를 누르면 묶음이 바뀝니다.<br>버프 · 오라의 <b>자동</b>을 켜면 싸우는 동안 꺼질 때마다 알아서 다시 씁니다 (단축키 칸이 필요 없음 · MP 와 재사용은 그대로).</details><div class="hotpgs">${[0, 1].map(p => `<button class="btn sm ${p === (P.hotPage || 0) ? 'on' : ''}" onclick="hotSwap(${p})">단축키 묶음 ${p + 1}${p === (P.hotPage || 0) ? ' (지금)' : ''}</button>`).join('')}<small>글자 버튼은 지금 묶음에 등록합니다. 같은 스킬을 두 묶음에 모두 넣어도 됩니다.</small></div>`;
    // v0.30: 지금 직업 스킬 + 이전 단계(초보자 등) 스킬. 다른 계열로 바꾼 옛 직업 스킬은 보이지 않음
    const line = classLine(P.cls); const ids = [];
    line.forEach((c, k) => { if (!k && CLASSES[c].tier === 3) h += j3SkillHead(); if (k > 0) h += `<div class="sub sksec">⤷ 이전 단계 · ${CLASSES[c].name} 스킬 <small>(전직 후에도 배우고 등록해 쓸 수 있음)</small></div>`; (CLASSES[c].slots || []).concat(CLASSES[c].skills).forEach(id => { ids.push(id); h += UI.skillRow(id, hot); }); });
    if (CLASSES[P.cls].parent === 'beginner' && JOB2[P.cls]) h += `<div class="sub">Lv ${JOB2_LV}에 전직 교관 레아에게서 2차 전직(${JOB2[P.cls].map(c => CLASSES[c].name).join(' · ')})을 받으면 2차 스킬 3종이 열립니다.</div>`;
    if (P.cls === 'beginner') h += `<div class="sub">Lv 10에 1차 전직하면 직업 스킬 4종이 열립니다. 남은 SP는 그대로 이어지고, 초보자 스킬도 계속 쓸 수 있습니다.</div>`;
    // v0.31 패시브: 스킬북으로 익히고, 읽은 책 등급만큼 SP 투자 가능
    h += `<div class="sub sksec">🧠 패시브 스킬 <small>(스킬북을 읽으면 SP 투자 상한이 열림 · 고급 3 / 희귀 5 / 영웅 10 / 전설 15)</small></div>`;
    for (const id of ownPassives()) { const p = PASSIVES[id]; const cap = passiveCap(id); if (p.cls === 'all' && !cap) continue;   // v0.35: 스킬북을 아직 읽지 않은 공용 패시브는 숨김
      const lv = Math.min(P.skills[id] || 0, cap);
      h += `<div class="skrow ${cap ? '' : 'locked'}"><div class="skic">${icoImg('sk_' + id, p.icon, 'sk')}</div><div class="skinfo"><div><b>${p.name}</b> <span class="lv">Lv ${lv}/${cap || '—'}</span>${p.cls === 'all' ? ' <small>공용</small>' : ''}</div><div class="sd">${passiveDesc(id, lv)}${lv < cap ? ` <span style="color:#9be36b">→ 다음 Lv ${passiveVal(id, lv + 1)}</span>` : ''}</div><div class="sd">${cap ? `SP 투자 상한 ${cap}` : '📕 스킬북을 읽어야 배울 수 있음'}</div></div><button class="btn sm" onclick="learnPassive('${id}')" ${P.sp > 0 && lv < cap ? '' : 'disabled'}>${lv ? '+1' : '배우기'}</button></div>`; }
    return h;
  },
  skillRow(id, hot) {
    let h = ''; [id].forEach((id, i) => { const s = SKILLS[id]; const lv = P.skills[id] || 0; const nm = skillMult(s, Math.max(1, lv)); const mp = skillMp(s, Math.max(1, lv)), cap = skillCap(id);
      h += `<div class="skrow"><div class="skic">${skillIco(id)}<b>${hot.indexOf(id) >= 0 ? HOT_KEYS[hot.indexOf(id)] : ''}</b>${P.hot2.includes(id) ? `<u title="단축키 묶음 ${P.hotPage ? 1 : 2}">${P.hotPage ? '①' : '②'}${HOT_KEYS[P.hot2.indexOf(id)]}</u>` : ''}</div><div class="skinfo"><div><b>${s.name}</b> <span class="lv">${s.slot ? '무기에 따라 바뀜' : `Lv ${lv}/${cap || '—'}`}</span>${s.ult ? ' <small>궁극기</small>' : ''}</div><div class="sd">${s.desc}</div><div class="sd">${s.j3 ? j3RowInfo(id, lv) : (s.kind === 'buff' ? '' : s.kind === 'heal' ? `회복 ${(nm * 100).toFixed(0)}% · ` : `배율 ${(nm * 100).toFixed(0)}% · `) + `MP ${mp} · 재사용 ${s.cd}초`}</div></div><div class="hkset">${s.kind === 'always' ? '' : HOT_KEYS.map((k, j) => `<button class="hk ${hot[j] === id ? 'on' : hot[j] ? 'used' : ''}" title="${hot[j] && hot[j] !== id ? SKILLS[hot[j]].name + ' 자리' : ''}" onclick="assignHot(${j},'${id}')">${k}</button>`).join('')}${autoOk(id) ? `<button class="hk au ${lv && P.auto && P.auto[id] ? 'on' : ''}" ${lv ? '' : 'disabled'} title="싸우는 동안 꺼지면 알아서 다시 씀" onclick="autoSet('${id}')">🔁 자동 ${lv && P.auto && P.auto[id] ? '켬' : '끔'}</button>` : ''}</div>${s.slot ? '' : `<button class="btn sm" onclick="learnSkill('${id}')" ${P.sp > 0 && lv < cap ? '' : 'disabled'}>${lv ? '+1' : '배우기'}</button>`}</div>`; });
    return h;
  },
  questHtml() {
    let h = ''; const act = Object.keys(P.quests).filter(questActive), done = Object.keys(P.quests).filter(id => P.quests[id].state === 'done');
    if (!act.length) h += '<div class="sub">진행 중인 퀘스트가 없습니다. 머리 위에 <b style="color:#ffd84d">!</b> 가 뜬 NPC에게 말을 걸어 보세요.</div>';
    for (const id of act) { const q = QUESTS[id]; const n = q.goal.n || 1; h += `<div class="qrow ${q.main ? 'main' : ''}"><b>${nmbQName(id)}</b><div class="sd">${q.desc}</div><div class="qp">${questProgress(id)} / ${n} ${questDone(id) ? '— <span style="color:#7dff8a">완료! ' + NPCS[qTurnin(id)].name + '에게 보고</span>' : ''}</div></div>`; }
    if (done.length) h += `<div class="sub">완료한 퀘스트</div>` + done.map(id => `<div class="qrow done">✔ ${nmbQName(id)}</div>`).join('');
    return h;
  },
  shopHtml() {
    let h = '<div class="shop">';
    const rcId = 'rc_' + ((G.map && G.map.home) || 'town');   // v0.42 지역 귀환서: 그 막 마을 상점에서만
    for (const id of SHOP_LIST.concat(CONSUMABLES[rcId] ? [rcId] : [], actBuffId() || [])) { const c = CONSUMABLES[id]; h += `<div class="shopi"><span class="ic">${icoImg(itemIconKey({ id }), c.icon)}</span><span class="nm">${c.name}<small>${c.desc}</small></span><span class="pr">${c.price} G</span><button class="btn sm" onclick="buy('${id}',1)">1개</button><button class="btn sm" onclick="buy('${id}',10)">10개</button></div>`; }
    return h + `</div><div class="gold">💰 ${P.gold.toLocaleString()} G</div>`;
  },
  invToolsHtml() {
    const m = this.invMode;
    let h = `<div class="invtools"><button class="btn sm ${m === 'dis' ? 'on' : ''}" onclick="UI.setInvMode('dis')" title="장비를 분해해서 강화석·장비 파편을 얻습니다">🔧 분해</button><button class="gearb" onclick="openDisCfg()" title="분해 범위 설정">⚙️</button><button class="btn sm ${m === 'lock' ? 'on' : ''}" onclick="UI.setInvMode('lock')" title="아이템을 잠가 판매·분해를 막습니다">🔒 잠금</button><button class="btn sm autodis ${autoDisCfg().on ? 'on' : 'off'}" onclick="openAutoDis()" title="주운 장비 중 설정한 조건에 맞는 것을 바로 분해합니다">🤖 자동 분해 ${autoDisCfg().on ? 'ON' : 'OFF'}</button></div>`;
    if (this.bagTab === 'etc') h += alcBarHtml();   // v0.73 전리품 → 연금 가루
    if (m === 'dis') { const list = disSelected(); const y = disYield(list); h += `<div class="modebar dis"><div><b>🔧 분해 모드</b> — 장비를 <b>우클릭</b>(또는 클릭)해서 여러 개 고르세요. <b>${list.length}개</b> 선택${list.length ? ` · 예상: 💎 약 ${Math.round(y.st * 10) / 10} · 🔩 ${y.sh}${y.du ? ` · ✨ 약 ${Math.round(y.du * 10) / 10}` : ''}` : ''}</div><div class="row"><button class="btn sm" onclick="disSelectRange()">⚙️ 범위 선택</button><button class="btn sm alt" onclick="UI.disSel.clear();UI.renderPanel()">선택 해제</button><button class="btn sm red" onclick="dismantleSel()" ${list.length ? '' : 'disabled'}>🔧 분해하기 (${list.length})</button><button class="btn sm alt" onclick="UI.setInvMode('dis')">닫기</button></div></div>`; }
    if (m === 'lock') h += `<div class="modebar lock"><div><b>🔒 잠금 모드</b> — 아이템을 클릭(또는 우클릭)하면 잠급니다. 잠근 아이템은 팔거나 분해할 수 없고, <b>이 맵을 벗어나기 전까지 잠금을 풀 수 없습니다.</b></div><div class="row"><button class="btn sm alt" onclick="UI.setInvMode('lock')">닫기</button></div></div>`;
    return h;
  },
  rebuyHtml() {
    const L = P.buyback || [];
    let h = `<div class="sub">판매한 아이템은 판 금액 그대로, 분해한 장비는 이번 접속 중이면 100% · 게임을 껐다 켜면 120% 가격으로 되살 수 있습니다. (최대 ${BUYBACK_MAX}개, 넘치면 오래된 것부터 사라짐)</div><div class="shop rebuy">`;
    if (!L.length) h += '<div class="sub">되살 수 있는 아이템이 없습니다.</div>';
    for (let i = L.length - 1; i >= 0; i--) { const b = L[i], it = b.item; const eq = it.kind === 'equip'; const d = eq ? null : it.kind === 'cons' ? CONSUMABLES[it.id] : LOOT[it.id]; const ic = itemIco(it); const pr = buybackPrice(b); const up = pr > b.price;
      h += `<div class="shopi" data-bb="${i}"><span class="ic">${ic}</span><span class="nm">${eq ? rarName(it.rarity, esc(itemLabel(it))) : d.name + ' x' + it.n}<small>${b.how === 'sell' ? '판매함' : '분해함'}${up ? ' · 지난 접속에서 분해 (+20%)' : ''}</small></span><span class="pr">${pr.toLocaleString()} G</span><button class="btn sm" onclick="rebuy(${i})">재구매</button></div>`; }
    return h + `</div><div class="gold">💰 ${P.gold.toLocaleString()} G</div>`;
  },
  smithSel: null, smithForge: false,   // v0.70 smithForge: 대장장이 수르트 「무스펠의 담금질」 (hell_end.js — 제목 · 설명 · 비용 줄만 바꿈)
  smithHtml() {
    const list = []; for (const s of SLOTS) if (P.equip[s]) list.push({ it: P.equip[s], where: '착용' }); P.bag.forEach(e => { if (e.kind === 'equip') list.push({ it: e, where: '가방' }); });
    const F = this.smithForge && typeof hlfOn === 'function' && hlfOn();
    let h = F ? hlfSubHtml() : `<div class="sub">강화할 장비를 고르세요. 강화석 보유: 💎 ${bagCount('stone')} · 축복의 가루 ✨ ${bagCount('dust')} · 장비 파편 🔩 ${bagCount('shard')} · 💰 ${P.gold.toLocaleString()} G</div><div class="row"><button class="btn sm" onclick="shardTrade(1)" ${bagCount('shard') >= shardPerStone() ? '' : 'disabled'}>🔩 파편 ${shardPerStone()}개 → 💎 강화석 1개</button><button class="btn sm" onclick="shardTrade(99)" ${bagCount('shard') >= shardPerStone() ? '' : 'disabled'}>가능한 만큼 모두 교환</button></div>${ancientCraftHtml()}<div class="smithlist">`;
    for (const { it, where } of list) h += `<div class="smi r${it.rarity} ${this.smithSel === it.uid ? 'sel' : ''}" data-uid="${it.uid}" onclick="UI.smithSel=${it.uid};UI.renderPanel()"><span class="ic">${itemIco(it)}</span> ${rarName(it.rarity, esc(itemLabel(it)))} <small>${where}</small></div>`;
    h += '</div>';
    const sel = list.find(x => x.it.uid === this.smithSel);
    if (sel && F && hlfRefuse(sel.it)) h += `<div class="enhbox">${faceTag('surtr')}${hlfRefuse(sel.it)}</div>`;
    else if (sel) { const it = sel.it; if (it.noEnh && !P.cheat) h += `<div class="enhbox">${esc(itemLabel(it))} 은(는) 강화할 수 없는 장비입니다.</div>`; else if (it.enh >= maxEnh(it)) h += `<div class="enhbox">${it.rarity >= RAR_MYTHIC && !P.cheat ? `${rarName(RAR_MYTHIC, '신화')} 장비는 강화할 수 없습니다.` : maxEnh(it) >= 20 ? `최대 강화(+${maxEnh(it)})에 도달했습니다!` : `+${maxEnh(it)} 이 이 장비의 한계입니다. 더 높은 강화는 ${rarName(RAR_RELIC, '유물')}(+16) · ${rarName(RAR_ANCIENT, '고대')}(+20) 등급(또는 특전 장비)만 할 수 있습니다.`}</div>`; else { const c = enhCost(it); const rate = enhRateOf(it), full = skbFull(it); const a = itemStats(it); const b = itemStats(Object.assign({}, it, { enh: it.enh + 1 }));
      const diff = Object.keys(b).filter(k => b[k] !== a[k]).map(k => `${statName(k)} ${fmtStat(k, a[k])} → <b>${fmtStat(k, b[k])}</b>`).join('<br>');
      h += `<div class="enhbox"><div><b>${esc(itemLabel(it))}</b> → +${it.enh + 1}</div><div class="sd">${diff}</div><div>성공 확률 <b${full ? ' class="skbsure"' : ''}>${full ? '100% 확정' : +(rate * 100).toFixed(it.enh >= 15 ? 1 : 0) + '%'}</b> · 비용 ${F ? hlfCostHtml(it) : `${c.gold} G + 💎 ${c.stone}`}</div>${skbHtml(it)}${full ? '<div class="sd">이번 강화는 실패하지 않습니다. 축복의 가루도 들지 않습니다.</div>' : F ? '<div class="sd">🔥 수르트의 불 — 실패해도 단계가 떨어지지 않습니다.</div>' : enhDrops(it.enh) ? `<div class="sd">실패 시 단계 -1 ${bagCount('dust') ? '<label class="chk"><input type="checkbox" id="useDust" checked> 축복의 가루 사용(하락 방지)</label>' : '(축복의 가루 없음)'}</div>` : `<div class="sd">실패해도 ${it.enh >= ENH_FLOOR ? `+${it.enh} 아래로 ` : '단계가 '}떨어지지 않습니다.</div>`}<button class="btn big" onclick="${F ? 'hlfEnhance' : 'enhance'}(${it.uid})">${full ? '🧵 확정 강화하기' : F ? '🔥 담금질하기' : '🔨 강화하기'}</button></div>`; } }
    return h;
  },
  craftTab: 'potion',
  craftHtml() {
    const tab = this.craftTab;
    let h = `<div class="btabs">${CRAFT_CATS.map(([k, nm]) => `<button class="${k === tab ? 'on' : ''}" onclick="UI.craftTab='${k}';UI.renderPanel()">${nm}</button>`).join('')}</div><div class="craftlist">`;
    h = `<div class="alcbar">${icoImg('alpow', LOOT.alpow.icon)} 연금 가루 <b>${bagCount('alpow').toLocaleString()}</b>개</div>` + alcBarHtml() + h;
    const list = RECIPES.filter(r => r.cat === tab);
    if (!list.length) h += `<div class="cempty">📕 <b>스킬북 제작</b>은 아직 준비 중입니다.<br>희귀한 스킬은 앞으로 이곳에서 <b>제작으로만</b>얻을 수 있게 됩니다.</div>`;
    for (const r of list) {
      const c = CONSUMABLES[r.out], max = craftMax(r), lock = r.lv && P.lv < r.lv;
      const mats = Object.entries(r.need).map(([id, n]) => { const have = bagCount(id), d = LOOT[id] || CONSUMABLES[id]; return `<span class="cm ${have >= n ? 'ok' : 'no'}">${icoImg(id, d.icon)}${d.name} <b>${have}/${n}</b></span>`; }).join('');
      h += `<div class="crow ${lock ? 'lock' : ''}"><div class="cout">${icoImg(r.out, c.icon)}<b>x${r.n}</b></div><div class="cinfo"><div class="cname">${c.name} <small>${c.desc}</small></div><div class="cmats">${mats}<span class="cm ${P.gold >= r.gold ? 'ok' : 'no'}">💰 <b>${r.gold} G</b></span></div></div><div class="cbtn">${lock ? `<span class="clv">Lv ${r.lv} 이상</span>` : `<button class="btn sm" onclick="craft('${r.id}',1)" ${max ? '' : 'disabled'}>제작</button><button class="btn sm alt" onclick="craft('${r.id}',${Math.max(1, max)})" ${max > 1 ? '' : 'disabled'}>최대 ${max}</button>`}</div></div>`;
    }
    return h + `</div><div class="sd">전리품을 분해해 얻은 연금 가루로 만듭니다. 제작은 어디서나 할 수 있고, 특산품은 그 막의 마을 상점에서도 팝니다.</div>`;
  },
  showroomHtml() {   // v0.40: MONSTERS 를 그대로 읽어 막 · 종류별로 나열 → 새로 들어온 몬스터도 자동으로 보임
    if (!P.cheat) return '<div class="sub">제작자 모드에서만 쓸 수 있습니다.</div>';
    const inRoom = G.map.id === 'showroom'; const ACT = ['서막', '1막', '2막', '3막', '4막', '5막', '6막', '7막', '8막', '9막'];
    const groups = {}; for (const id in MONSTERS) { const d = MONSTERS[id]; const a = d.act || 0; const kind = d.boss ? '보스' : d.named ? '네임드' : d.phantom ? '소환물' : '일반'; (groups[a] = groups[a] || []).push({ id, d, kind }); }
    let h = inRoom ? `<div class="row"><button class="btn sm red" onclick="showroomClear()">🧹 모두 지우기</button><button class="btn sm ${PS.god ? '' : 'alt'}" onclick="toggleGod();UI.renderPanel()">🛡 무적 ${PS.god ? 'ON' : 'OFF'} (#)</button><span class="sd">지금 ${G.mobs.filter(m => !m.dead).length}마리</span></div><div class="sd">이름을 누르면 1마리, ×5 를 누르면 5마리를 바라보는 쪽에 소환합니다.</div>`
      : `<div class="row"><button class="btn big" onclick="enterShowroom()">🧪 쇼룸으로 이동</button></div>`;
    const order = { '보스': 0, '네임드': 1, '일반': 2, '소환물': 3 };
    for (const a of Object.keys(groups).sort((x, y) => x - y)) {
      h += `<div class="sub">${ACT[a] || a + '막'}</div><div class="srlist">`;
      for (const { id, d, kind } of groups[a].sort((x, y) => order[x.kind] - order[y.kind] || x.d.lv - y.d.lv))
        h += `<div class="sri k${order[kind]}"><button class="btn sm" ${inRoom ? '' : 'disabled'} onclick="showroomSummon('${id}',1)"><small>${kind}</small> Lv${d.lv} ${esc(d.name)}</button>${kind === '일반' ? `<button class="btn sm alt" ${inRoom ? '' : 'disabled'} onclick="showroomSummon('${id}',5)">×5</button>` : ''}</div>`;
      h += '</div>';
    }
    return h;
  },
  menuHtml() {
    return `<div class="menu"><button class="btn big" onclick="saveGame();toast('저장했습니다','good')">${mIc('save')}저장하기</button><button class="btn big" onclick="exportSave()">${mIc('export')}저장 파일 내보내기</button><button class="btn big" onclick="importSave()">${mIc('load')}저장 파일 불러오기</button><button class="btn big" onclick="openSettings()">${mIc('set')}설정 (소리 · UI)</button><button class="btn big" onclick="uiEditStart()">${mIc('move')}UI 위치 옮기기</button><button class="btn big" onclick="setMuted(!muted);toast(muted?'소리 끔':'소리 켬');UI.renderPanel()">${muted ? mIc('sound') + '소리 켜기' : mIc('mute') + '소리 끄기'}</button>${P.cheat ? '<button class="btn big" onclick="enterShowroom()">' + mIc('tube') + '쇼룸 (제작자 모드)</button><button class="btn big" onclick="UI.closeAll&&UI.closeAll();asOpenGate()">' + mIc('asgard') + '아스가르드 (제작자 모드)</button>' : ''}<button class="btn big" onclick="UI.help()">${mIc('help')}조작법</button><button class="btn big" onclick="goTitle()">${mIc('title')}타이틀로 (다른 캐릭터)</button><button class="btn big danger" onclick="if(confirm('저장 칸 '+slotCur+'의 이 캐릭터를 지울까요? 다른 칸의 캐릭터는 그대로 남습니다.')){resetSave()}">${mIc('trash')}이 캐릭터 지우기</button></div><div class="sub">영웅 연대기 ${GAME_VERSION} · 저장 칸 ${slotCur}</div>`;
  },
  // 툴팁
  bindTips() {
    const tip = $('#tip');
    document.querySelectorAll('.panel [data-bag],.panel [data-eq],.panel [data-uid],.panel [data-bb]').forEach(el => {
      el.onmouseenter = ev => { let e; if (el.dataset.bb != null) { const b = (P.buyback || [])[+el.dataset.bb]; e = b && b.item; } else if (el.dataset.bag != null) e = P.bag[+el.dataset.bag]; else if (el.dataset.eq) e = P.equip[el.dataset.eq]; else { const u = +el.dataset.uid; e = Object.values(P.equip).find(x => x.uid === u) || P.bag.find(x => x.uid === u); } if (!e) return; tip.innerHTML = itemTip(e, el.dataset.eq != null); tip.style.display = 'block'; posTip(ev); };
      el.onmousemove = posTip; el.onmouseleave = () => tip.style.display = 'none';
    });
  },
  hud() {
    if (!P) return; const d = P.d; const c = CLASSES[P.cls];
    $('#hpFill').style.width = (100 * P.hp / d.maxHp) + '%'; $('#hpTxt').textContent = `${nCom(Math.ceil(P.hp))} / ${nCom(Math.ceil(d.maxHp))}`;
    $('#mpFill').style.width = (100 * P.mp / d.maxMp) + '%'; $('#mpTxt').textContent = `${nCom(Math.floor(P.mp))} / ${nCom(Math.ceil(d.maxMp))}`;
    const xn = xpToNext(P.lv); $('#xpFill').style.width = (P.lv >= lvCap() ? 100 : 100 * P.xp / xn) + '%'; $('#xpTxt').textContent = P.lv >= lvCap() ? 'MAX' : `EXP ${(100 * P.xp / xn).toFixed(1)}%`;
    $('#who').innerHTML = `<b${P.cheat ? ' class="lvClick" title="눌러서 레벨 바꾸기 (제작자 모드)" onclick="cheatSetLv()"' : ''}>Lv ${P.lv}</b> ${esc(P.name)} <span class="cls" style="background:${c.color}">${c.name}</span>${P.ap ? ` <span class="pt" onclick="UI.toggle('stat')">AP ${cheatNum(P.ap)}</span>` : ''}${P.sp ? ` <span class="pt sp" onclick="UI.toggle('skill')">SP ${cheatNum(P.sp)}</span>` : ''}${PS.god ? ' <span class="pt god">🛡 무적</span>' : ''}`;
    goldDraw();
    const ids = hotbar(), alt = P.hot2 || []; const keys = HOT_KEYS, pg = P.hotPage || 0;
    let h = j3SlotHtml(); for (let i = 0; i < 8; i++) { if (i === 4) h += `<div class="hotpg p${pg}" title="단축키 묶음 바꾸기 (${kbLabel('Tab')}) — 지금 묶음 ${pg + 1}" onclick="hotSwap()"><b>${pg + 1}</b><small>${kbLabel('Tab')}</small></div>`; const id = ids[i] && skHot(ids[i]); const s = id && SKILLS[id]; const lv = id ? skLv(id) : 0; h += `<div class="slot ${!s || !lv ? 'off' : ''}" title="${s ? s.name : ''}" onclick="castSkill(${i})"><span class="ic">${s ? skillIco(id) : ''}</span><span class="k">${keys[i]}</span><div class="cd" id="cd${i}"></div>${s && lv ? `<span class="lvl">${lv}</span>` : ''}${s && lv && P.auto && P.auto[id] ? '<span class="aut">자동</span>' : ''}${alt[i] ? `<span class="alt" id="alt${i}" title="묶음 ${2 - pg}: ${SKILLS[skHot(alt[i])].name}">${skillIco(skHot(alt[i]))}</span>` : ''}</div>`; }
    h += qsSlotHtml('hp', kbLabel('Digit1')) + qsSlotHtml('mp', kbLabel('Digit2')) + qsSlotHtml('sc', kbLabel('Digit3')) + qsSlotHtml('bf', kbLabel('Digit4'));   // v0.68 오른클릭으로 칸 아이템 바꾸기 (quickslot.js)
    h += `<div class="slot dash" title="대쉬 (재사용 ${DASH_CD}초)" onclick="playerDash()"><span class="ic">${icoImg('sk_dash', '💨', 'sk')}</span><span class="k">${kbLabel('Space')}</span><div class="cd" id="cdDash"></div></div>`;
    if (typeof infAutoSlotHtml === 'function') h += infAutoSlotHtml();   // v0.56 무한: 🤖 자동전투 칸
    if ($('#skills').dataset.sig !== h) { $('#skills').innerHTML = h; $('#skills').dataset.sig = h; }
  },
  hudTick() {
    if (!P) return; const d = P.d;
    $('#hpFill').style.width = (100 * P.hp / d.maxHp) + '%'; $('#hpTxt').textContent = `${nCom(Math.ceil(P.hp))} / ${nCom(Math.ceil(d.maxHp))}`;
    $('#mpFill').style.width = (100 * P.mp / d.maxMp) + '%'; $('#mpTxt').textContent = `${nCom(Math.floor(P.mp))} / ${nCom(Math.ceil(d.maxMp))}`;
    const ids = hotbar(); for (let i = 0; i < 8; i++) { const al = P.hot2 && P.hot2[i] && $('#alt' + i); if (al) al.classList.toggle('cool', (PS.cds[skHot(P.hot2[i])] || 0) > 0); const el = $('#cd' + i); if (!el) continue; const id = ids[i] && skHot(ids[i]); const cd = id && !bmBack(id) ? (PS.cds[id] || 0) : 0; el.style.height = cd > 0 ? Math.min(100, 100 * cd / SKILLS[id].cd) + '%' : id === 'lc_charge' && lcStage() < 1 ? 100 - 10 * lcCount() + '%' : '0'; }
    { const el = $('#cdDash'); if (el) el.style.height = PS.dashCd > 0 ? (100 * PS.dashCd / DASH_CD) + '%' : '0'; }
    renderBuffs(); mythHudTick(); j3HudTick(); nmcHudTick();   // v0.63 계약 칸
    const bt = G.bossTarget; const bb = $('#bossbar');
    document.body.classList.toggle('hasboss', !!bt); if (bt) { bb.style.display = 'block'; bb.classList.toggle('held', bgHeld(bt)); { const t = `Lv${mobLvTxt(bt.d)} ${bt.d.name}${bt.enraged ? ' (분노)' : ''}`, e = $('#bossName'); if (e.dataset.t !== t) { e.dataset.t = t; e.textContent = t; e.classList.toggle('lg', t.length > 15); e.classList.toggle('xl', t.length > 21); } } const L = bossLines(bt); const C = BOSS_LINE_COLORS; $('#bossFill').style.width = (100 * L.frac) + '%'; $('#bossFill').style.background = C[(L.left - 1 + C.length * 99) % C.length]; $('#bossBack').style.background = L.left > 1 ? C[(L.left - 2 + C.length * 99) % C.length] : 'transparent'; $('#bossLines').textContent = 'x' + L.left; $('#bossPct').textContent = `${Math.max(0, Math.ceil(bt.hp)).toLocaleString()} / ${Math.round(bt.maxHp).toLocaleString()}`; const rg = bt.roar && bt.roar.ph === 'gauge' ? bt.roar : null; const rb = $('#roarBar'); if (rb) { rb.style.display = rg ? 'block' : 'none'; if (rg) { $('#roarFill').style.width = (100 * rg.gauge / rg.gaugeMax) + '%'; $('#roarTxt').textContent = `포효 저지 ${Math.ceil(rg.gauge).toLocaleString()} · ${Math.max(0, rg.t).toFixed(1)}초`; } } } else bb.style.display = 'none';
    odMajHud(); nmPairHud(bt);   // v0.61 협공: 짝의 체력
    goldDraw();
  },
  questTracker() {
    if (!P) return; let h = '';
    for (const id in P.quests) if (questActive(id)) { const q = QUESTS[id]; const n = q.goal.n || 1; const ok = questDone(id); h += `<div class="tq ${q.main ? 'main' : ''}"><b>${nmbQName(id)}</b><span class="${ok ? 'ok' : ''}">${ok ? `✔ ${NPCS[qTurnin(id)].name}에게 보고` : `${goalText(q)}${q.goal.hl && n === 1 ? '' : ` ${questProgress(id)}/${n}`}`}</span></div>`; }
    if (!h) { const next = Object.keys(NPCS).find(n => npcMarker(n) === '!'); h = next ? `<div class="tq"><b>다음 할 일</b><span>${NPCS[next].name}에게 말 걸기</span></div>` : ''; }
    if (Object.keys(P.quests).some(id => questActive(id) && QUESTS[id].main) || Object.keys(NPCS).some(n => availableQuests(n).some(id => QUESTS[id].main))) h = `<div class="tq wpTog" onclick="toggleWaypoint()" title="메인 퀘스트 이정표 켜기 / 끄기">🧭 메인 퀘스트 이정표 <i class="${SET.wpOff ? 'off' : 'on'}">${SET.wpOff ? 'OFF' : 'ON'}</i></div>` + h;   // v0.40
    $('#tracker').innerHTML = h;
  },
  // 미니맵
  mm: null, mmOn: true,
  toggleMinimap() { this.mmOn = !this.mmOn; $('#mmWrap').style.display = this.mmOn ? 'block' : 'none'; },
  drawMinimapBase() {
    const m = G.map; const c = document.createElement('canvas'); c.width = m.w * 3; c.height = m.h * 3; const g = c.getContext('2d');
    if (m.art) { const im = artImg(m.art.img || 'town'); if (!(im.complete && im.naturalWidth)) { im.addEventListener('load', () => { if (G.map === m) UI.drawMinimapBase(); }, { once: true }); }
      else { const A = m.art; const sc = document.createElement('canvas'); sc.width = A.iw / 8; sc.height = A.ih / 8; const sg = sc.getContext('2d'); sg.drawImage(im, 0, 0, sc.width, sc.height); let px; try { px = sg.getImageData(0, 0, sc.width, sc.height).data; } catch (e) { px = null; }
        for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const [u, v] = artToImg(A, i + 0.5, j + 0.5); if (u < 0 || v < 0 || u >= A.iw || v >= A.ih) continue; const q = (Math.floor(v / 8) * sc.width + Math.floor(u / 8)) * 4; g.fillStyle = px ? `rgb(${px[q]},${px[q + 1]},${px[q + 2]})` : (m.block[j * m.w + i] ? '#2f4a2c' : '#a8c88a'); g.fillRect(i * 3, j * 3, 3, 3); } }
      this.mm = c; return; }
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const t = m.get(i, j); g.fillStyle = m.block[j * m.w + i] && t !== T.WALL ? '#3d7a3a' : ({ 0: '#7fc35f', 1: '#e3c58f', 2: '#5ec8f2', 3: '#2a2420', 4: '#8fd16a', 5: '#8d8a88', 6: '#d9b98a', 7: '#d8d0c4', 8: '#b8946a' })[t]; g.fillRect(i * 3, j * 3, 3, 3); }
    this.mm = c;
  },
  drawMinimap() {
    if (!this.mmOn || !this.mm) return; const c = $('#minimap'); const g = c.getContext('2d'); const S = c.width; const m = G.map;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#18202a'; g.fillRect(0, 0, S, S);
    // 아이소 미니맵 (45도 회전)
    const sc = S / (Math.max(m.w, m.h) * 3) * 0.72;
    g.setTransform(sc, sc * 0.5, -sc, sc * 0.5, S / 2, S / 2 - (m.w + m.h) * 3 * sc * 0.25);
    g.drawImage(this.mm, 0, 0);
    const dot = (x, y, col, r) => { g.fillStyle = col; g.beginPath(); g.arc(x * 3, y * 3, r, 0, 7); g.fill(); };
    for (const p of m.portals) { g.strokeStyle = p.red ? '#ff5d5d' : '#6fe3ff'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo((p.ax ?? p.x) * 3, (p.ay ?? p.y) * 3); g.lineTo((p.bx ?? p.x) * 3, (p.by ?? p.y) * 3); g.stroke(); }   // v0.40 선형 포탈
    for (const mb of G.mobs) dot(mb.x, mb.y, mb.d.boss || mb.d.named ? '#ff3bd5' : '#ff5656', mb.d.boss || mb.d.named ? 6 : 2.5);
    for (const n of m.npcs) dot(n.x, n.y, npcMarker(n.id) ? '#ffd84d' : '#fff', 4);
    dot(PS.x, PS.y, '#ffffff', 5); dot(PS.x, PS.y, '#2b8cff', 3.5);
  },
  // 모달
  // v0.42: 각 막 최종 보스 맵에 들어가기 전 확인 + 유의사항
  bossConfirm(portal) {
    const type = actBossOf(portal.to); const d = loopMon(type); const tm = getMap(portal.to);
    const done = id => P.quests[id] && P.quests[id].state === 'done';
    const tips = [
      `권장 레벨 <b>Lv ${d.lv}</b> 이상 <small>(지금 Lv ${P.lv}${P.lv < d.lv ? ' — <span style="color:#ff7b6b">레벨이 낮습니다</span>' : ''})</small>`,
      '들어가면 보스를 쓰러뜨리기 전에는 <b>포탈 · 귀환 주문서로 나올 수 없습니다.</b>',
      '쓰러져도 <b>경험치를 잃지 않으며</b>, 마을 또는 이 포탈 앞에서 다시 일어날 수 있습니다.',
      '물약 · 엘릭서를 단축키 칸에 넣어 두세요.',
      BOSS_TIPS[type] || '',
      ACT_EMBLEMS[type] && !(P.flags || {})['emb_' + type] ? `처음 쓰러뜨리면 전설 엠블럼 <b>「${ACT_EMBLEMS[type]}의 엠블럼」</b>을 받습니다(옵션 고정 · 한 번만).` : '',
    ].filter(Boolean);
    const opts = [{ label: '⚔️ 전투 시작', fn: () => { this.closeModal(); loadMap(portal.to, portal.tx, portal.ty); } }];
    if (type === 'hel' && done('g6')) opts.push({ label: '🌈 무너지는 비프로스트 다시 보기', fn: () => { this.closeModal(); G.storyBgm = 'ragnarok'; loadMap('bifrost'); toast('🌈 무너진 다리의 기억… 다리 끝 베틀로 걸어가면 헬그린드 포탈이 있다', 'good', 3000); } });   // v0.49
    if (type === 'laevateinn' && done('e5')) opts.push({ label: '❄️ 싸우지 않고 니플헤임으로', fn: () => { this.closeModal(); const q = tm.portals.find(x => x.to === 'nfhub'); loadMap('nfhub', q.tx, q.ty); toast('🌫 김 서린 동굴 길을 지나 엘리바가르 나루에 도착했다', 'good', 2600); } });   // v0.43
    if (type === 'brynhild' && done('d5')) opts.push({ label: '🔥 싸우지 않고 무스펠헤임으로', fn: () => { this.closeModal(); const q = tm.portals.find(x => x.to === 'mshub'); loadMap('mshub', q.tx, q.ty); toast('🌈 불꽃 비프로스트를 건너 엘드보르에 도착했다', 'good', 2600); } });
    opts.push({ label: '돌아가기', fn: () => this.closeModal() });
    this.face = null;
    this.dialog(tm.name, `<b style="font-size:1.12em">${d.name}와(과) 전투를 시작하시겠습니까?</b><div class="btips"><b>⚠ 유의사항</b><ul>${tips.map(t => `<li>${t}</li>`).join('')}</ul></div>`, opts);
  },
  dialog(name, text, opts, after) {   // after: 뒤처리가 있는 이야기 — Esc 로 닫아도 이 함수를 부름 (v0.91)
    this._esc = after || null; this.modal = 'dialog'; const el = $('#dialog'); el.style.display = 'flex';
    { const A = typeof NMB_NPC_ART !== 'undefined' && NMB_NPC_ART[this.face]; if (A && A.face && !NPC_FACES.includes(this.face)) this.face = A.face; }   // v1.12 쉬고 있는 흐룽니르 · 헬 · 티르: 이미 있는 얼굴 그림
    const face = this.face && NPC_FACES.includes(this.face) ? `<img class="dface" src="media/faces/${this.face}.webp" alt="">` : '';
    el.innerHTML = `<div class="dbox${face ? ' hasface' : ''}">${face}<div class="dmain"><div class="dn">${String(name).startsWith('<img class="em"') ? name : esc(name)}</div><div class="dt">${text}</div><div class="dopts">${opts.map((o, i) => `<button class="btn" data-i="${i}">${o.label}</button>`).join('')}</div></div></div>`;
    el.querySelectorAll('.dopts > button[data-i]').forEach(b => b.onclick = () => { sfx('click'); opts[+b.dataset.i].fn(); });   // v0.72: 아래쪽 선택지만 — 본문 안 버튼(변경권 · +5 강화 · 무기 변환)의 onclick 을 덮어쓰던 문제
    this._opts = opts;
  },
  closeModal() { if (this.modal === 'clear') G.storyBgm = null; this.modal = null; this.face = null; ['#dialog', '#jobModal', '#deathModal', '#clearModal'].forEach(s => $(s).style.display = 'none'); this.refresh(); },
  modalKey(code) { if (this.modal === 'uiedit') { if (code === 'Escape' || code === 'Enter') uiEditEnd(); return; } if (this.modal === 'dialog') { if (code === 'Escape') { if (!(G.ending && G.ending.ph === 'story')) { const f = this._esc; this._esc = null; this.closeModal(); if (f) f(); } } else if (this._opts && this._opts.length === 1) this._opts[0].fn(); } else if (this.modal === 'death' && code !== 'Escape' && !G.deathGate) { this.closeModal(); respawn(); } else if (this.modal === 'clear' || this.modal === 'help') { const clr = this.modal === 'clear', fin = clr && G.ending && G.ending.ph === 'clear', f = clr && this._clr; this._clr = null; this.closeModal(); if (f) f(); else if (fin) endingRewind(); } else if (code === 'Escape' && this.modal === 'job') this.closeModal(); },
  openJob2() {   // v0.33 2차 전직: 1차 직업의 두 갈래 중 하나
    this.modal = 'job'; const el = $('#jobModal'); el.style.display = 'flex'; const root = P.cls; const list = JOB2[root] || [];
    el.innerHTML = jobBox(`2차 전직 — ${CLASSES[root].name}의 ${list.length} 갈래`, '하나를 고르세요. 1차 · 초보자 스킬과 SP · AP는 그대로 이어지고, 2차 스킬과 2차 직업 패시브가 열립니다.', list.map(j => { const c = CLASSES[j]; return jobCard(j, `chooseJob2('${j}')`, jobMedal(c, skillIco(c.skills[0])), `<small>${c.desc}</small><div class="jsk">${c.skills.map(s => `<div>${skillIco(s)} ${SKILLS[s].name}</div>`).join('')}${(c.passives || []).map(p => `<div>${icoImg('sk_' + p, '🧠', 'sk')} ${PASSIVES[p].name} <small>패시브</small></div>`).join('')}</div><div class="jst">무기: ${WEAPON_TYPES[CLASS_WEAPON[j]].name}</div>`); }), { n: list.length, cls: 'j2box' });
  },
  cashHtml() {   // v0.47 캐시상점: 정식 출시 전까지는 골드로 판매
    let h = `<div class="qbox">💎 정식 출시 전까지는 <b>골드</b>로 살 수 있습니다. 산 상품은 가방 「소비」 칸에 들어가고, 가방에서 사용합니다.${P.cheat ? '<br>🛠 제작자 모드: 무료' : ''}</div>`;
    for (const q of CASH_SHOP) { const c = CONSUMABLES[q.id]; const can = P.cheat || P.gold >= q.gold;
      h += `<div class="shopi"><span class="ic">${icoImg(itemIconKey({ id: q.id }), c.icon)}</span><span class="nm" style="color:${c.color}">${c.name}<small>${c.desc} · 보유 ${bagCount(q.id)}개</small></span><span class="pr">💰 ${q.gold.toLocaleString()}</span><button class="btn sm" ${can ? '' : 'disabled'} onclick="buyCash('${q.id}',1)">구매</button><button class="btn sm alt" ${P.cheat || P.gold >= q.gold * 10 ? '' : 'disabled'} onclick="buyCash('${q.id}',10)">x10</button></div>`; }
    return h + `<div class="sub">보유 골드 💰 ${P.cheat ? '∞' : P.gold.toLocaleString()}</div>`;
  },
  confirmApsp() {
    const base = apspBaseline(); let sp = P.sp; for (const k in P.skills) sp += P.skills[k] - (base[k] || 0);
    const ap = (P.stats.str + P.stats.dex + P.stats.int + P.stats.luk - 16) + P.stats.hp + P.stats.mp + P.ap;
    this.dialog('♻️ AP / SP 초기화권', `직업(<b>${CLASSES[P.cls].name}</b>)은 그대로 두고 찍어 둔 능력치 · 스킬을 모두 되돌립니다.<div class="qbox">· 돌려받는 AP <b>${ap}</b> · SP <b>${Math.max(0, sp)}</b><br>· 패시브 스킬북으로 익힌 투자 상한은 그대로<br>· 켜 둔 오라는 꺼집니다</div>초기화할까요?`, [{ label: '초기화', fn: () => { UI.closeModal(); resetApSp(); } }, { label: '취소', fn: () => UI.closeModal() }]);
  },
  openOptChange(mode, uid, li) {   // v0.47 옵션 변경권(랜덤 · 선택) · +5 강화 주문서: 장비 고르기 → (선택이면) 줄 고르기 → 옵션 고르기
    const T = { rand: ['🎲 장비 옵션 변경권 (랜덤)', '옵션을 모두 새로 굴릴 장비를 고르세요. (옵션 개수 · 등급도 새로 정해집니다)'], pick: ['🎯 장비 옵션 변경권 (선택)', '옵션 한 줄을 바꿀 장비를 고르세요.'], enh5: ['⚒️ +5 강화 주문서', '+5 로 만들 장비를 고르세요. <b>0강인 장비에만</b> 쓸 수 있습니다.'] }[mode];
    const optLine = (it, o) => `<span style="color:${OPT_GRADES[o.g || 0].color}">${optName(o.k)} +${o.v}${(OPT_POOL.find(q => q.k === o.k) || SPECIAL_OPTS.find(q => q.k === o.k) || {}).pct ? '%' : ''}</span>`;
    const itRow = (it, btn) => `<div class="shopi"><span class="ic">${icoImg(itemIconKey(it), itemEmoji(it))}</span><span class="nm">${rarName(it.rarity, esc(itemLabel(it)))}<small>Lv ${it.lv} · ${RARITY[it.rarity].name}${Object.values(P.equip).includes(it) ? ' · 장착 중' : ''}${it.opts.length ? ' · ' + it.opts.map(o => optLine(it, o)).join(' / ') : ''}</small></span>${btn}</div>`;
    const it = uid != null ? optTargets(mode).find(x => x.uid === uid) : null;
    let h;
    if (mode === 'pick' && it && li != null) {
      const o = it.opts[li]; h = `<b>${esc(itemLabel(it))}</b>의 「${optLine(it, o)}」 줄을 무엇으로 바꿀까요? <small>(등급 ${OPT_GRADES[o.g || 0].name} 그대로)</small><div class="optpick">`;
      h += optPickCands(it, li).map(c => { const v = optPickVal(it, o, c.k, c.sp); const pct = (OPT_POOL.find(q => q.k === c.k) || SPECIAL_OPTS.find(q => q.k === c.k) || {}).pct; return `<button class="btn sm ${c.sp ? 'alt' : ''}" onclick="if(pickOpt(${it.uid},${li},'${c.k}'))UI.closeModal()">${optName(c.k)} +${v}${pct ? '%' : ''}</button>`; }).join('') + '</div>';
      return this.dialog(T[0], h, [{ label: '뒤로', fn: () => UI.openOptChange('pick', it.uid) }, { label: '닫기', fn: () => UI.closeModal() }]);
    }
    if (mode === 'pick' && it) {
      h = `<b>${esc(itemLabel(it))}</b> — 바꿀 줄을 고르세요.` + it.opts.map((o, j) => `<div class="shopi"><span class="nm">${j + 1}. ${optLine(it, o)}${o.sp ? ' <small>(부위 전용)</small>' : ''}</span><button class="btn sm" onclick="UI.openOptChange('pick',${it.uid},${j})">이 줄 바꾸기</button></div>`).join('');
      return this.dialog(T[0], h, [{ label: '뒤로', fn: () => UI.openOptChange('pick') }, { label: '닫기', fn: () => UI.closeModal() }]);
    }
    const list = optTargets(mode); h = T[1];
    if (!list.length) h += `<div class="sub">${mode === 'enh5' ? '0강인 장비가 없습니다.' : '옵션이 있는 장비가 없습니다.'}</div>`;
    else h += '<div class="tklist">' + list.map(x => itRow(x, mode === 'rand' ? `<button class="btn sm" onclick="if(rerollOpts(${x.uid}))UI.closeModal()">굴리기</button>` : mode === 'enh5' ? `<button class="btn sm" onclick="if(applyEnh5(${x.uid}))UI.closeModal()">+5 강화</button>` : `<button class="btn sm" onclick="UI.openOptChange('pick',${x.uid})">고르기</button>`)).join('') + '</div>';
    this.dialog(T[0], h, [{ label: '닫기', fn: () => UI.closeModal() }]);
  },
  openWconv() {   // v0.42 무기 변환권
    const w = CLASS_WEAPON[P.cls] || 'sword', [mk, sk] = clsStats(P.cls), list = wconvTargets();
    let h = `지금 직업 <b>${CLASSES[P.cls].name}</b>의 무기 <b>${WEAPON_TYPES[w].icon} ${WEAPON_TYPES[w].name}</b>(으)로 바꿉니다.<div class="qbox">· 영웅 등급 이상 무기만 · 레벨 · 등급 · 강화 단계는 그대로<br>· 옵션 중 2종은 무조건 <b>${mk.toUpperCase()}(주스탯) · ${sk.toUpperCase()}(부스탯) 옵션(중급 등급)</b>이 됩니다 (나머지 옵션은 부위 전용 · 높은 등급 순으로 남김)</div>`;
    if (!list.length) h += '<div class="sub">바꿀 수 있는 무기가 없습니다. (가방 · 장착 중인 영웅 등급 이상의 다른 직업 무기)</div>';
    else h += '<div class="tklist">' + list.map(it => `<div class="shopi"><span class="ic">${icoImg(itemIconKey(it), itemEmoji(it))}</span><span class="nm">${rarName(it.rarity, esc(itemLabel(it)))}<small>Lv ${it.lv} · ${RARITY[it.rarity].name}${P.equip.weapon === it ? ' · 장착 중' : ''} · ${it.opts.map(o => (OPT_POOL.find(q => q.k === o.k) || SPECIAL_OPTS.find(q => q.k === o.k) || { name: o.k }).name).join(' / ')}</small></span><button class="btn sm" onclick="if(convertWeapon(${it.uid}))UI.closeModal()">변환</button></div>`).join('') + '</div>';
    this.dialog('🔁 무기 변환권', h, [{ label: '닫기', fn: () => UI.closeModal() }]);
  },
  openJob(free) {
    this.modal = 'job'; const el = $('#jobModal'); el.style.display = 'flex';
    const T2 = JOB_LIST.map(j => JOB2[j].map(k => CLASSES[k].name).join('·')).join(' / ');   // v1.09: 안내 글은 실제 전직표에서 (히든 직업 문구 삭제)
    el.innerHTML = jobBox(free ? '전직 스크롤 — 자유 전직' : '1차 전직', free ? '원하는 1차 직업을 고르세요. AP·SP가 모두 초기화됩니다.' : '다섯 갈래의 길 중 하나를 고르세요. (전직 후에도 전직 스크롤로 바꿀 수 있어요)', JOB_LIST.map(j => { const c = CLASSES[j]; return jobCard(j, `chooseJob('${j}',${free})`, `<div class="jm" style="background-image:url(media/ui/jp_${j}.webp)"></div>`, `<small>${c.desc}</small><div class="jsk">${c.skills.map(s => `<div>${skillIco(s)} ${SKILLS[s].name}</div>`).join('')}</div><div class="jst">HP ${c.hp} · MP ${c.mp}<br>무기: ${WEAPON_TYPES[CLASS_WEAPON[j]].name}</div>`); }), { n: 5, foot: `2차 전직(Lv 40): ${T2}`, back: free ? '닫기' : '' });
  },
  // v0.32 룬 부여 — 장신구 고르기 → 룬 고르기
  openRunes(who) {
    if (!(P.quests.b5 && P.quests.b5.state === 'done') && !P.cheat) { this.dialog(who, '룬을 새기려면 파프니르의 금에서 녹여 낸 <b>룬 잉크</b>가 필요하네. 놈을 쓰러뜨리고 오게. <span class="sd">(2막 메인 퀘스트 「황금 둥지의 용」 완료 후 열림)</span>', [{ label: '확인', fn: () => UI.closeModal() }]); return; }
    const list = runeTargets();
    const head = `장신구(목걸이 · 반지 · 귀걸이 · 팔찌)에 룬을 하나씩 새길 수 있네. 이미 룬이 있으면 <b>새 룬으로 바뀌고</b>, 장비를 분해하면 룬도 사라지지.<div class="qbox"><b>비용</b> 붉은 룬 ×${RUNE_COST.redrune} (보유 ${bagCount('redrune')}) · ${RUNE_COST.gold.toLocaleString()} G<br>${Object.keys(RUNES).map(k => `${runeIco(k)} <b>${RUNES[k].name}</b> — ${RUNES[k].desc}`).join('<br>')}</div>`;
    if (!list.length) { this.dialog(who, head + '<br>룬을 새길 장신구가 없군.', [{ label: '확인', fn: () => UI.closeModal() }]); return; }
    this.dialog(who, head + '어느 장신구에 새기겠나?', list.slice(0, 10).map(({ it, eq }) => ({ label: `${SLOT_ICON[it.slot]} ${esc(itemLabel(it))}${eq ? ' (착용)' : ''}${it.rune ? ` — ${runeIco(it.rune)} ${RUNES[it.rune].name}` : ''}`, fn: () => UI.pickRune(who, it) })).concat([{ label: '그만두기', fn: () => UI.closeModal() }]));
  },
  pickRune(who, it) {
    this.dialog(who, `<b>${esc(itemLabel(it))}</b>에 어떤 룬을 새기겠나?${it.rune ? `<br><span class="sd">지금 새겨진 룬: ${RUNES[it.rune].name} (바꾸면 사라짐)</span>` : ''}`, Object.keys(RUNES).map(k => ({ label: `${runeIco(k)} ${RUNES[k].name}`, fn: () => { if (applyRune(it, k)) UI.openRunes(who); } })).concat([{ label: '뒤로', fn: () => UI.openRunes(who) }]));
  },
  showDeath(loss, gate) { this.modal = 'death'; const el = $('#deathModal'); el.style.display = 'flex';
    const lossTxt = loss > 0 ? `경험치 ${loss} 를 잃었습니다.` : gate && gate.j3 ? '시험에서는 경험치를 잃지 않습니다.' : '최종 보스와의 싸움이라 경험치를 잃지 않았습니다.';
    el.innerHTML = gate
      ? `<div class="dbox center"><h2>💫 쓰러졌다…</h2><p>${lossTxt}<br>어디에서 일어날까?</p><div class="drow"><button class="btn big" onclick="UI.closeModal();respawn('gate')">${gate.j3 ? '🌠 다시 도전한다' : '⚔️ 보스 포탈 앞에서 일어나기'}<br><small>${esc(gate.name)}</small></button><button class="btn big" onclick="UI.closeModal();respawn()">🏠 마을에서 일어나기</button></div></div>`
      : `<div class="dbox center"><h2>💫 쓰러졌다…</h2><p>정신을 차려 보니 가까운 마을이다.<br>${lossTxt}</p><button class="btn big" onclick="UI.closeModal();respawn()">마을에서 일어나기</button></div>`; },
  showPrologueClear() { this.modal = 'clear'; const el = $('#clearModal'); el.style.display = 'flex'; el.innerHTML = `<div class="dbox center clear"><h1>🏆 서막 클리어!</h1><p>헬의 선봉장 트롤 대장 그롬을 물리치고 <b>오딘의 룬이 새겨진 조각</b>을 손에 넣었다.<br>그 순간, 하늘의 별자리가 아주 잠깐 거꾸로 돌았다…</p><p class="sd"><b>1막 「알프헤임」이 열렸습니다!</b> 촌장 호빈에게 말을 걸고, 마을 북쪽 비프로스트 조각으로 가 보세요.<br>그롬 진영은 언제든 재도전할 수 있습니다.</p><button class="btn big" onclick="UI.closeModal()">계속 모험하기</button></div>`; },
  // v0.49 종막 엔딩: 헬의 마지막 말 → 무너지는 비프로스트 → 노말 1회차 클리어
  endingStory() {
    G.storyBgm = 'ending'; this.face = 'hel_2';
    const pages = [
      ['마왕 헬', '…또 이겼구나. 축하한다, 실 없는 자. 이번이 몇 번째인지 너는 모르겠지.'],
      ['마왕 헬', '나는 기억한다. 반은 산 자의 눈으로, 반은 망자의 눈으로. 네가 이 옥좌에 오른 모든 날을. 그리고 매번 같은 자의 뿔나팔이 울리는 것을.'],
      ['마왕 헬', '잘 들어라. <b>다음엔… 오딘의 전령을 믿지 마.</b>'],
      ['헤르모드', '(멀리서 뿔나팔 소리가 울린다) …때가 되었다. 오딘께서 정하신 대로. <b>라그나로크</b>다.'],
    ];
    const show = i => { const [n, t] = pages[i]; this.face = n === '헤르모드' ? 'hermod' : 'hel_2'; if (n === '헤르모드') sfx('judgment_bell');
      this.dialog(n, t, [{ label: i < pages.length - 1 ? '▶' : '🌈 비프로스트로', fn: () => { if (i < pages.length - 1) show(i + 1); else { this.closeModal(); endingToBifrost(); } } }]); };
    show(0);
  },
  openLoops() {   // v0.50 연대기 석판 — 회차 선택
    const cur = P.mode || 'normal'; const max = P.cheat ? RUN_LOOPS.length - 1 : (P.loopMax || 0);
    const st = id => { const L = P.loops && P.loops[id]; const q = id === cur ? P.quests : (L ? L.quests : {}); const n = Object.keys(q || {}).filter(k => LOOP_Q(k) && q[k].state === 'done').length; return n; };
    const row = (L, i) => `<div class="qbox">${L.pick ? `<b class="lpn" style="--lc:${L.color}">${L.n}회차 · ${L.pick}</b>` : `<b class="lpn" style="--lc:${L.color}">${L.n}회차 · ${L.name}</b> — 레벨 상한 ${L.cap}${L.lv ? ` · 몬스터 Lv ${L.lv[0][1]}~${L.lv[L.lv.length - 1][1]}` : ' · 몬스터 Lv 1~100'}`}<br><span class="sd">${i > max ? (L.lock || '🔒 앞 회차 종막을 깨면 열립니다') : `끝낸 퀘스트 ${st(L.id)}개${L.id === cur ? ' · <b>지금 회차</b>' : ''}`}</span></div>`;
    const h = `${RUN_LOOPS.map(row).join('')}${RUN_LOOPS_LOCKED.length ? `<div class="qbox">${RUN_LOOPS_LOCKED.map(L => `<b>${L.n}회차 · ${L.name}</b>`).join(' · ')}<br><span class="sd">🔒 다음 업데이트에서 열립니다</span></div>` : ''}<span class="sd">회차를 바꾸면 레벨 · 장비 · 스킬 · 가방 · 골드는 그대로, 막 퀘스트 진행만 그 회차의 것으로 바뀝니다 (각 회차 진행은 따로 저장). 새싹 마을에서 다시 시작합니다.${(P.xpBank || 0) > 0 ? `<br>📦 보관 경험치 ${P.xpBank.toLocaleString()} (다음 회차가 열리면 반영)` : ''}</span>`;
    const opts = RUN_LOOPS.filter((L, i) => i <= max && L.id !== cur).map(L => ({ label: `${L.name} 회차로`, fn: () => { UI.closeModal(); switchLoop(L.id); } }));
    opts.push({ label: '닫기', fn: () => UI.closeModal() });
    this.face = null; this.dialog(emIc('stele') + ' 연대기 석판 — 회차 선택', h, opts);
  },
  clearHtml(d, body, onclick) {   // v0.51 막 · 최종 클리어 창 (문구는 story.js 의 STORY_CLEAR)
    return `<div class="dbox center clear"><img class="cface" src="media/faces/${d.face}.webp" alt=""><p class="cquote">${d.who}: "${d.line}"</p><h1>${d.title}</h1><p>${body}</p><p class="sd">${d.sd}</p><button class="btn big" onclick="${onclick}">${d.btn}</button></div>`;
  },
  openClear(after) { this._clr = after || null; this.modal = 'clear'; const el = $('#clearModal'); el.style.display = 'flex'; return el; },
  showFinalClear() {
    const d = STORY_CLEAR.final[P.mode] || STORY_CLEAR.final.normal;
    const L = curLoop(), E = d.emblem || (L.emblem && { flag: L.emblem.flag, name: L.emblem.name + '의 엠블럼' });
    const emb = E && (P.flags || {})[E.flag] ? `<br>전설 엠블럼 <b>「${E.name}」</b>을 받았다.` : '';
    jingle(d.jingle); this.openClear().innerHTML = this.clearHtml(d, d.body.replace('{emb}', emb), 'UI.closeModal();endingRewind()');
  },
  showActClear(n) {
    const d = (isNightmare() && STORY_CLEAR.nmAct && STORY_CLEAR.nmAct[n]) || STORY_CLEAR.act[n] || STORY_CLEAR.act[1];   // v0.63 나이트메어 막 클리어
    jingle(d.jingle); if ('bgm' in d) G.storyBgm = d.bgm;
    if (d.jingle2) setTimeout(() => jingle(d.jingle2[0]), d.jingle2[1]);
    const el = this.openClear(); if (d.sfx) sfx(d.sfx);
    el.innerHTML = this.clearHtml(d, d.body, 'UI.closeModal()');
  },
  intro() { this.dialog('📖 영웅 연대기 — 서막', `인간의 세계 미드가르드 끝자락, 평화로운 <b>새싹 마을</b>. 오늘은 견습 모험가 <b>${esc(P.name)}</b>의 첫 모험 날이다.<br><br>그런데 마을 촌장님이 무언가 걱정스러운 얼굴로 기다리고 있다. 머리 위에 <b style="color:#b5520f">!</b> 가 뜬 <b>촌장 호빈</b>에게 가서 말을 걸어 보자.<div class="qbox"><b>조작</b> 마우스 오른쪽(누르고 있기) 또는 방향키 이동 · 마우스 왼쪽 공격(누르고 있기) · ${kbLabel('Space')} 대쉬<br>${kbRow(0, 4)} · ${kbRow(4, 8)} 스킬 · ${kbLabel('Digit1')} HP 물약 · ${kbLabel('Digit2')} MP 물약 · ${kbLabel('Digit3')} 귀환 주문서 · ${kbLabel('Digit4')} 특산품 (칸을 오른쪽 클릭하면 다른 등급으로 바꿈) · Ctrl+1~4 계약(나이트메어 · 헬)<br>${kbLabel('KeyG')} 또는 클릭 NPC 대화 · ${kbLabel('KeyI')} 가방 · ${kbLabel('KeyC')} 능력치 · ${kbLabel('KeyK')} 스킬 · ${kbLabel('KeyJ')} 퀘스트 · ${kbLabel('KeyN')} 제작 · ${kbLabel('KeyP')} 캐시상점 · ${kbLabel('KeyM')} 미니맵 · Esc 메뉴<br>단축키는 Esc 메뉴 → 설정 → ⌨ 단축키에서 바꿀 수 있습니다.</div>`, [{ label: '모험 시작!', fn: () => UI.closeModal() }]); },
  help() { this.close(); this.dialog('❔ 조작법', `<div class="qbox helpg"><b>이동</b><span>마우스 오른쪽 버튼 (누른 곳으로 이동, 누른 채 끌면 따라감) · 방향키</span><b>달리기</b><span>Shift 를 누른 채 이동</span><b>대쉬</b><span>${kbLabel('Space')} — 커서 방향(방향키를 누르고 있으면 그 방향)으로 빠르게 4칸, 도중 무적 · 재사용 3초 (모든 직업 공통)</span><b>기본 공격</b><span>마우스 왼쪽 버튼 (누르고 있으면 연속 공격, 커서 방향)</span><b>스킬</b><span>${kbRow(0, 4)} / ${kbRow(4, 8)} — 8칸 × 2묶음, <b>${kbLabel('Tab')}</b> 키로 묶음 바꾸기 (${kbLabel('KeyK')} 스킬창에서 등록 · 버프는 「자동」을 켜면 싸우는 동안 알아서 다시 씀)</span><b>물약</b><span>${kbLabel('Digit1')} HP · ${kbLabel('Digit2')} MP · ${kbLabel('Digit3')} 귀환 스크롤 · ${kbLabel('Digit4')} 특산품</span><b>계약</b><span>Ctrl+1 · 2 · 3 — 나이트메어에서 맺은 계약 스킬 (보스전에서 계약 게이지를 씀 · 스킬 바 위 계약 칸을 눌러도 됨)</span><b>대화</b><span>NPC 근처에서 ${kbLabel('KeyG')}, 또는 NPC 클릭 (멀면 걸어가서 말 걸기)</span><b>창</b><span>${kbLabel('KeyI')} 가방 · ${kbLabel('KeyC')} 능력치 · ${kbLabel('KeyK')} 스킬 · ${kbLabel('KeyJ')} 퀘스트 · ${kbLabel('KeyN')} 제작 · ${kbLabel('KeyM')} 미니맵 · Esc 메뉴</span><b>팁</b><span>보스의 <span style="color:#c62f1c;font-weight:800">붉은 장판</span>이 차오르면 피하세요!</span></div>`, [{ label: '확인', fn: () => UI.closeModal() }]); },
};
function goalText(q) { const g = q.goal; { const nt = nmGoalText(q); if (nt) return nt; } { const nb = nmbGoalText(q); if (nb) return nb; } if (g.nx) return q.goalTxt || '실 매듭 끊기'; if (g.talk && q.goalTxt) return q.goalTxt; if (g.trial) return '헬의 시험 통과'; if (g.hx) return q.goalTxt || '목표 달성'; if (g.kill === 'twinwitch') return '쌍둥이 마녀 함께 처치'; if (g.kill) return MONSTERS[g.kill].name + ' 처치'; if (g.talk) return NPCS[g.talk].name + ' 찾기'; if (g.item) return LOOT[g.item].name; if (g.job) return '1차 전직'; if (g.guide) return '안내 듣기'; if (g.visit) return getMap(g.visit).name + ' 도착'; if (g.event) return '이벤트'; return ''; }
function statName(k) { return ({ atk: '공격력', matk: '마법 공격력', def: '방어력', mdef: '마법 방어력', hpMax: '최대 HP', mpMax: '최대 MP', str: 'STR', dex: 'DEX', int: 'INT', luk: 'LUK', crit: '치명타 확률', critDmg: '치명타 피해', atkP: '공격력', aspd: '공격 속도', mspd: '이동 속도', xpP: '경험치', goldP: '골드 획득', pen: '방어 무시', bossDmg: '보스 공격 시 피해', bossDef: '보스 공격 시 적 방어력 감소', normDmg: '네임드 이하 공격 시 피해', mpBack: '네임드 이하 공격 시 사용한 MP 회복' })[k] || k; }
// v0.23: 화면에 보이는 능력치는 소수점 아래를 올림 (내부 계산값은 그대로)
function ceilV(v) { return v < 0 ? -Math.ceil(-v - 1e-6) : Math.ceil(v - 1e-6); }
function fmtStat(k, v) { const pct = ['crit', 'critDmg', 'atkP', 'aspd', 'mspd', 'xpP', 'goldP', 'pen', 'bossDmg', 'bossDef', 'normDmg', 'mpBack'].includes(k); return pct ? ceilV(v) + '%' : ceilV(v); }
function itemTip(e, equipped) {
  if (e.kind !== 'equip') { const d = e.kind === 'cons' ? CONSUMABLES[e.id] : LOOT[e.id]; const gr = hasGrade(e) ? RARITY[itemGrade(e)] : null; return `<div class="tn"${gr ? ` style="${rarStyle(itemGrade(e))}"` : ''}>${itemIco(e)} ${d.name}${e.n > 1 ? ' x' + e.n : ''}</div>${gr ? `<div class="sd"><span style="${rarStyle(itemGrade(e))}">${gr.name}</span> ${bagTabOf(e) === 'cons' ? '소비' : d.quest ? '퀘스트' : d.mat ? '재료' : '기타'} 아이템</div>` : ''}<div class="sd">${d.desc || (LOOT[e.id] && LOOT[e.id].quest ? '퀘스트 아이템' : '상점에 팔 수 있는 전리품')}</div>${craftHint(e.id)}${e.locked ? '<div class="sd" style="color:#ffd24a">🔒 잠김 — 판매 불가</div>' : ''}<div class="sd">판매가 ${sellPrice(e)} G</div>`; }
  const R = RARITY[e.rarity]; const s = itemStats(e);
  let cpTag = ''; if (!equipped) { const dv = cpIfEquip(e) - combatPower(); cpTag = `<div class="cpd ${dv > 0 ? 'up' : dv < 0 ? 'dn' : 'eq'}" title="착용 중인 장비 대비 전투력">${dv > 0 ? '+' : dv < 0 ? '-' : '±'}${Math.abs(dv).toLocaleString()}</div>`; }
  let h = cpTag + `<div class="tn${cpTag ? ' hascp' : ''}" style="${rarStyle(e.rarity)}">${R.mark ? R.mark + ' ' : ''}${esc(itemLabel(e))}</div><div class="sd"><span style="${rarStyle(e.rarity)}">${R.name}</span> ${e.slot === 'weapon' ? WEAPON_TYPES[e.wtype].name : SLOT_NAMES[e.slot]} · ${e.grow ? `요구 Lv 없음` : `요구 Lv ${e.lv}`}${equipped ? ' · <b>착용 중</b>' : ''}${enhTag(e)}</div>`;
  const baseK = Object.keys(e.base); h += '<div class="tb">' + baseK.map(k => `${statName(k)} +${fmtStat(k, s[k] - e.opts.filter(o => o.k === k).reduce((a, o) => a + o.v, 0))}`).join('<br>') + '</div>';
  if (e.opts.length) h += '<div class="to">' + e.opts.map(o => { const G = OPT_GRADES[o.g || 0]; return `<span style="color:${G.color}">${o.sp ? '★' : '◆'} [${G.name}] ${statName(o.k)} +${o.k === 'mpBack' || o.k === 'bossDef' ? o.v + '%' : fmtStat(o.k, o.v)}</span>`; }).join('<br>') + '</div>';
  if (e.rune && RUNES[e.rune]) { const r = RUNES[e.rune]; h += `<div class="to"><span style="color:${r.color}">${runeIco(e.rune)} ${r.name} — ${r.desc}</span></div>`; }
  h += ancientTip(e) + mythicTip(e) + nmEngrTag(e);   // v0.60 인챈트
  if (e.grow) h += `<div class="sd" style="color:#9be36b">🌱 성장형 장비 — 현재 Lv${e.lv} 성능 (캐릭터 레벨업마다 성장, 최대 Lv${GROW_MAX})</div>`; if (e.allCls) h += '<div class="sd">모든 직업 사용 가능</div>'; if (e.noEnh) h += '<div class="sd" style="color:#ffb3b3">강화할 수 없는 장비</div>';
  if (e.noDis) h += '<div class="sd" style="color:#ffb3b3">재구매한 장비 — 분해할 수 없음</div>'; if (e.grow) h += '<div class="sd" style="color:#ffb3b3">특전 장비 — 분해할 수 없음</div>';
  if (e.locked) h += `<div class="sd" style="color:#ffd24a">🔒 잠김 — 판매·분해 불가${P.mapSeq === e.lockSeq ? ' (이 맵을 벗어나야 잠금 해제 가능)' : ' (잠금 모드에서 해제 가능)'}</div>`;
  const why = canEquip(e); if (why) h += `<div class="warn">${why}</div>`;
  if (!equipped && P.equip[e.slot]) { const cur = itemStats(P.equip[e.slot]); const keys = new Set([...Object.keys(s), ...Object.keys(cur)]); const diffs = []; for (const k of keys) { const dv = (s[k] || 0) - (cur[k] || 0); if (Math.abs(dv) > 0.05) diffs.push(`<span style="color:${dv > 0 ? '#7dff8a' : '#ff7b7b'}">${statName(k)} ${dv > 0 ? '+' : ''}${fmtStat(k, dv)}</span>`); } if (diffs.length) h += `<div class="cmp">착용 중 대비: ${diffs.join(' · ')}</div>`; }
  h += `<div class="sd">판매가 ${sellPrice(e)} G · 클릭: ${equipped ? '해제' : '장착'}</div>`;
  return h;
}
// ── v0.58 등급 개편 화면: 강화 상한 · 고대 세트 · 신화 고유 효과 · 신화 HUD · 고대 무기 제작 ──
function enhCap(it) { if (typeof maxEnh === 'function') return maxEnh(it); const R = RARITY[it.rarity]; return R && R.enh != null ? R.enh : 14; }
function enhTag(e) {
  if (e.rarity >= RAR_MYTHIC && !(P && P.cheat)) return ' · <span style="color:#9aa">강화 불가</span>';
  if (e.noEnh && !(P && P.cheat)) return ''; const cap = enhCap(e);
  return cap > 0 ? ` · 강화 +${e.enh || 0} / ${cap >= 999 ? '∞' : cap}${skbMax(e) && e.enh < cap ? ` · <span style="color:#ffd86b">🧵 스쿨드의 보은 ${skbN(e)}/${skbMax(e)}</span>` : ''}` : ' · <span style="color:#9aa">강화 불가</span>';
}
const FX_NAME = { atkP: '공격력', hpP: '최대 HP', dmgCut: '받는 피해 감소', crit: '치명타 확률', critDmg: '치명타 피해', aspd: '공격 속도', mspd: '이동 속도', defP: '방어력', regen: '초당 HP 회복', bossDmg: '보스 피해', dmgAll: '주는 피해', cdr: '재사용 감소', mpP: '최대 MP', matkP: '마법 공격력', far: '먼 거리 피해', close: '가까운 거리 피해', stun: '기절 시간', potion: '물약 회복', goldP: '골드', killHp: '처치 시 HP 회복', killMp: '처치 시 MP 회복', lowHp: 'HP 50% 아래 주는 피해', exec: '체력 30% 아래 적에게 피해' };
function fxLine(fx) { return Object.entries(fx || {}).map(([k, v]) => { const pc = v * 100; const t = Math.abs(pc) < 1 ? pc.toFixed(1) : (Math.round(pc * 10) / 10).toString(); return `${FX_NAME[k] || k} ${v >= 0 ? '+' : ''}${t}%`; }).join(' · '); }
function setCount(key) { if (!P || !P.equip) return 0; return Object.values(P.equip).filter(x => x && x.set === key).length; }
function ancientTip(e) {
  if (!e.set || typeof ANCIENT_SETS === 'undefined' || !ANCIENT_SETS[e.set]) return ''; const S = ANCIENT_SETS[e.set]; const n = setCount(e.set);
  return `<div class="tset"><div class="tsh">${icoImg('as_' + e.set, '⚜', 'tsi')} 〈${S.name}〉 세트 <small>(착용 ${n}/6)</small></div>` + [2, 4, 6].filter(k => S.fx[k]).map(k => `<div class="${n >= k ? 'on' : 'off'}">${k}세트: ${fxLine(S.fx[k])}</div>`).join('') + '</div>';
}
function mythicDef(e) { if (!e.myth || typeof MYTHICS === 'undefined') return null; return MYTHICS[e.slot] && MYTHICS[e.slot].id === e.myth ? MYTHICS[e.slot] : Object.values(MYTHICS).find(m => m.id === e.myth) || null; }
function mythicTip(e) {
  const M = mythicDef(e); if (!M) return '';
  return M.kind === 'auto' ? `<div class="tmyth auto"><div class="tmh">⚡ 자동 발동 · 재사용 ${M.cd}초</div>${M.desc}</div>` : `<div class="tmyth pas"><div class="tmh">◆ 패시브</div>${M.desc}</div>`;
}
function mythHudIco(m) { const k = typeof MYTHICS !== 'undefined' && Object.keys(MYTHICS).find(s => MYTHICS[s].id === m.id || MYTHICS[s].name === m.name); return k ? icoImg('my_' + k, esc((m.name || '✦')[0])) : esc((m.name || '✦')[0]); }   // v0.58.1 icon-M1
// 신화 HUD: 스킬 바 옆. mythicHud() (로직 담당) 결과로 그림. 없거나 비면 숨김
function mythHudTick() {
  const box = document.getElementById('mythHud'); if (!box) return;
  let L = []; try { if (typeof mythicHud === 'function') L = mythicHud() || []; } catch (err) { L = []; }
  const sig = L.map(m => m.id).join(',');
  if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.innerHTML = L.map((m, i) => `<div class="myslot" id="myS${i}" title="${esc(m.name || '')}"><span class="mi">${mythHudIco(m)}</span><div class="mcd"></div><b class="mt"></b></div>`).join(''); box.style.display = L.length ? '' : 'none'; }
  L.forEach((m, i) => {
    const el = document.getElementById('myS' + i); if (!el) return; const cd = m.cd > 0 && m.cdMax > 0 ? Math.min(1, m.cd / m.cdMax) : 0;
    el.querySelector('.mcd').style.background = cd > 0 ? `conic-gradient(rgba(0,0,0,.68) ${cd * 360}deg, transparent 0)` : 'none';
    el.querySelector('.mt').textContent = m.cd > 0 ? Math.ceil(m.cd) : '';
    el.classList.toggle('buff', m.buff > 0); el.classList.toggle('flash', m.flash > 0);
    el.title = `${m.name || ''}${m.buff > 0 ? ` — 발동 중 ${Math.ceil(m.buff)}초` : m.cd > 0 ? ` — 재사용 ${Math.ceil(m.cd)}초` : ' — 준비됨'}`;
  });
}
// 대장간: 고대 무기 제작 (ancientRecipes() 에 등록된 제작법이 있을 때만)
function ancientCraftHtml() {
  if (typeof ancientRecipes !== 'function') return ''; let L; try { L = ancientRecipes() || []; } catch (err) { return ''; } if (!L.length) return '';
  return `<div class="ancraft"><div class="ach">⚜ ${rarName(RAR_ANCIENT, '고대 무기')} 제작</div>` + L.map(r => `<div class="acrow"><span class="acn">${icoImg('as_' + r.set, '', 'tsi')}${rarName(RAR_ANCIENT, esc(r.name || ((ANCIENT_SETS[r.set] || {}).name || '') + ' 고대 무기'))}</span><span class="cm ${r.have >= r.need ? 'ok' : 'no'}">고대 파편 <b>${r.have}/${r.need}</b></span><span class="cm ${P.gold >= r.gold ? 'ok' : 'no'}">💰 <b>${(r.gold || 0).toLocaleString()} G</b></span><button class="btn sm" ${r.ok ? '' : 'disabled'} onclick="if(typeof craftAncientWeapon==='function'){craftAncientWeapon(${r.act});UI.refresh();}">제작</button></div>`).join('') + '</div>';
}
// v0.36: 이 아이템이 재료로 쓰이는 제작법 힌트
function craftHint(id) {
  const L = LOOT[id]; const rs = CRAFT_USE[id];
  if (!rs) return L && alcJunk(id) ? `<div class="chint">⚗️ 분해하면 1개당 연금 가루 <b>${alcYield(id)}</b>개</div>` : '';
  if (id === 'alpow') return '<div class="chint">🛠 제작 창(N): 물약 · 특산품 · 귀환 스크롤 · 강화석</div>';
  const cat = c => (CRAFT_CATS.find(x => x[0] === c) || [, ''])[1];
  return '<div class="chint">🛠 제작 재료 <small>(N 제작 창)</small><br>' + rs.map(r => `· ${cat(r.cat)} 「${CONSUMABLES[r.out].name}」 x${r.n} — ${r.need[id]}개 필요${r.lv ? ` · Lv${r.lv}` : ''}`).join('<br>') + '</div>';
}
function posTip(ev) { const t = $('#tip'); const x = Math.min(ev.clientX + 16, window.innerWidth - t.offsetWidth - 8), y = Math.min(ev.clientY + 12, window.innerHeight - t.offsetHeight - 8); t.style.left = x + 'px'; t.style.top = y + 'px'; }

// ---------- 행동 ----------
function addStat(k, n) { n = Math.min(n, P.ap); if (n <= 0) return; P.stats[k] += n; P.ap -= n; const hpR = P.hp / P.d.maxHp; recalc(); if (k === 'hp') P.hp = Math.min(P.d.maxHp, P.hp + 12 * n); if (k === 'mp') P.mp = Math.min(P.d.maxMp, P.mp + 8 * n); sfx('click'); UI.refresh(); saveSoon(); }
const BOSS_TIPS = {};   // v0.58: 보스 패턴 안내 문구 제거 (부딪혀 보며 익히는 성취감)
// v0.42: 레벨 상한에 도달하면 남는 SP 3 → 능력의 비약 1 (골드 소모 없음). n = 0 이면 만들 수 있는 만큼 모두
const SP_TO_AP = 3;
function spToAp(n) {
  if (!P || P.lv < lvCap()) return; let k = Math.floor(P.sp / SP_TO_AP); if (n) k = Math.min(k, n); if (k <= 0) { toast(`SP가 ${SP_TO_AP} 이상 있어야 합니다`, 'warn'); return; }
  if (!addStack('cons', 'ap_e', k)) return;
  P.sp -= k * SP_TO_AP; toast(`🌟 SP ${k * SP_TO_AP} → 능력의 비약 ×${k}`, 'good', 2600); sfx('buff'); UI.refresh(); saveGame();
}
function learnPassive(id) { if (!ownPassives().includes(id)) return; const cap = passiveCap(id); const lv = P.skills[id] || 0; if (P.sp <= 0 || lv >= cap) return; P.sp--; P.skills[id] = lv + 1; recalc(); sfx('buff'); UI.refresh(); }
function learnSkill(id) { if (!usableSkills().includes(id) || SKILLS[id].slot) return; const s = SKILLS[id]; const lv = P.skills[id] || 0; if (P.sp <= 0 || lv >= skillCap(id)) return; P.sp--; P.skills[id] = lv + 1; if (P.buffs[id]) recalc(); sfx('buff'); UI.refresh(); saveSoon(); }
function buy(id, n) { const c = CONSUMABLES[id]; const cost = c.price * n; if (P.gold < cost) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return; } if (!addStack('cons', id, n)) return; P.gold -= cost; sfx('coin'); UI.refresh(); saveSoon(); }
function sellItem(i) { const e = P.bag[i]; if (!e) return; if (e.kind === 'loot' && LOOT[e.id].quest) { toast('퀘스트 아이템은 팔 수 없습니다', 'warn'); return; } if (e.locked) { toast('🔒 잠근 아이템은 팔 수 없습니다', 'warn'); sfx('nope'); return; } const p = sellPrice(e) * (e.n || 1); P.gold += p; P.bag.splice(i, 1); addBuyback(e, p, 'sell'); toast(`판매: +${p} G (상점 「재구매」 탭에서 되살 수 있음)`); sfx('coin'); UI.refresh(); saveSoon(); }
function sellJunk() { let t = 0; for (let i = P.bag.length - 1; i >= 0; i--) { const e = P.bag[i]; if (e.kind === 'loot' && !LOOT[e.id].quest && !LOOT[e.id].mat && !e.locked) { const p = sellPrice(e) * e.n; t += p; P.bag.splice(i, 1); addBuyback(e, p, 'sell'); } } if (t) { P.gold += t; toast(`전리품 판매: +${t} G`, 'good'); sfx('coin'); } UI.refresh(); saveSoon(); }
function sellCommon() { let t = 0; for (let i = P.bag.length - 1; i >= 0; i--) { const e = P.bag[i]; if (e.kind === 'equip' && e.rarity <= 1 && !e.enh && !e.locked && !e.grow) { const p = sellPrice(e); t += p; P.bag.splice(i, 1); addBuyback(e, p, 'sell'); } } if (t) { P.gold += t; toast(`장비 판매: +${t} G`, 'good'); sfx('coin'); } UI.refresh(); saveSoon(); }
// ── v0.23 재구매: 판매 = 판 금액 그대로, 분해(파괴) = 같은 세션 100% · 게임을 껐다 켜면 120%. 가득 차면 가장 오래된 것부터 삭제 ──
const SESSION_ID = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const BUYBACK_MAX = 24;
function addBuyback(e, price, how) { P.buyback = P.buyback || []; const it = JSON.parse(JSON.stringify(e)); delete it.locked; delete it.lockSeq; P.buyback.push({ item: it, price, how, sess: SESSION_ID }); while (P.buyback.length > BUYBACK_MAX) P.buyback.shift(); }
function buybackPrice(b) { return b.how === 'sell' || b.sess === SESSION_ID ? b.price : Math.ceil(b.price * 1.2); }
function rebuy(i) {
  const b = (P.buyback || [])[i]; if (!b) return; const cost = buybackPrice(b);
  if (P.gold < cost) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return; }
  const it = b.item; let ok;
  if (it.kind === 'equip') { const e = JSON.parse(JSON.stringify(it)); e.uid = UID++; if (b.how === 'destroy') e.noDis = true; ok = addEquip(e); }
  else ok = addStack(it.kind, it.id, it.n);
  if (!ok) return;
  P.gold -= cost; P.buyback.splice(i, 1); toast(`↩ 재구매: ${it.kind === 'equip' ? esc(itemLabel(it)) : (it.kind === 'cons' ? CONSUMABLES[it.id] : LOOT[it.id]).name + ' x' + it.n} (-${cost} G)`, 'good'); sfx('coin'); UI.refresh(); saveGame();
}
// ── v0.23 잠금: 잠근 아이템은 판매·분해 불가. 한번 잠그면 그 맵을 벗어나기 전까지 풀 수 없음 ──
function toggleLock(i) {
  const e = P.bag[i]; if (!e) return;
  if (e.locked) { if (P.mapSeq === e.lockSeq) { toast('🔒 맵을 벗어나기 전까지는 잠금을 풀 수 없습니다', 'warn'); sfx('nope'); return; } delete e.locked; delete e.lockSeq; toast('🔓 잠금 해제'); }
  else { e.locked = true; e.lockSeq = P.mapSeq; UI.disSel.delete(e.uid); toast('🔒 잠금 — 이 맵을 벗어나기 전까지 풀 수 없습니다', 'good'); }
  sfx('click'); UI.refresh(); saveGame();
}
// ── v0.23 분해: 장비 → 강화석 · 장비 파편 · (영웅 이상) 축복의 가루 ──
const SHARD_PER_LOOP = [10, 20, 35, 50];   // v0.51.3: 회차가 오를수록 파편 → 강화석 교환 비율 상향 (노말 10 · 하드 20 · 나이트메어 35 · 헬 50)
function shardPerStone() { const n = P ? curLoop().n : 1; return SHARD_PER_LOOP[Math.min(SHARD_PER_LOOP.length, Math.max(1, n)) - 1]; }
const DIS_W = { stone: [0.25, 0.5, 1, 2, 3, 4, 5, 8], dust: [0, 0, 0, 0.2, 0.5, 1, 1.5, 3] };   // v0.58: 5 유물 · 6 고대 · 7 신화
const DIS_DEF = { r: [true, true, false, false, false, false, false, false], enh: false, maxLv: 0 };
function disCfg() { return Object.assign({}, DIS_DEF, SET.disCfg || {}); }
function canDis(e) { return e && e.kind === 'equip' && !e.locked && !e.noDis && !e.grow; }
function disWhyNot(e) { return e.locked ? '🔒 잠근 장비는 분해할 수 없습니다' : e.grow ? '특전 장비는 분해할 수 없습니다' : e.noDis ? '재구매한 장비는 다시 분해할 수 없습니다' : '장비와 몬스터 전리품만 분해할 수 있습니다'; }
function disYield(list) { let st = 0, du = 0, sh = 0; for (const e of list) { st += DIS_W.stone[e.rarity] * (1 + e.lv / 50) + (e.enh || 0) / 3; /* v0.30: 장비 레벨이 높을수록 강화석 조금 더 */ du += DIS_W.dust[e.rarity]; sh += 1 + Math.floor(e.lv / 25) + e.rarity * 2;   /* v0.51.3: 레벨 비중 ↓ · 등급 비중 ↑ */ } return { st, du, sh }; }
function rollN(x) { return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); }
function toggleDis(i) { const e = P.bag[i]; if (!e) return; if (alcOne(i)) return; if (!canDis(e)) { toast(disWhyNot(e), 'warn'); sfx('nope'); return; } if (UI.disSel.has(e.uid)) UI.disSel.delete(e.uid); else UI.disSel.add(e.uid); sfx('click'); UI.renderPanel(); }
function disSelectRange() { const c = disCfg(); let n = 0; for (const e of P.bag) if (canDis(e) && e.rarity < RAR_MYTHIC && c.r[e.rarity] && (c.enh || !e.enh) && (!c.maxLv || e.lv <= c.maxLv)) { UI.disSel.add(e.uid); n++; } toast(n ? `설정한 범위의 장비 ${n}개를 골랐습니다` : '설정한 범위에 맞는 장비가 없습니다 (⚙️ 에서 범위 설정)'); sfx('click'); UI.renderPanel(); }
function disSelected() { return P.bag.filter(e => UI.disSel.has(e.uid) && canDis(e)); }
function dismantleSel() {
  const list = disSelected(); if (!list.length) { toast('분해할 장비를 우클릭으로 골라 주세요', 'warn'); return; }
  const rare = list.filter(e => e.rarity >= 2 || e.enh > 0).length;
  if (rare) UI.dialog('🔧 분해 확인', `고른 장비 <b>${list.length}개</b> 중 <b style="color:#4fa8ff">희귀 이상이거나 강화된 장비 ${rare}개</b>가 있습니다.<br>정말 분해할까요? (상점 「재구매」 탭에서 되살 수 있습니다)`, [{ label: '🔧 분해하기', fn: () => { UI.closeModal(); doDismantle(list); } }, { label: '취소', fn: () => UI.closeModal() }]);
  else doDismantle(list);
}
function doDismantle(list) {
  const y = disYield(list); const st = rollN(y.st), du = rollN(y.du), sh = y.sh;
  { const t = bagShort([st && ['cons', 'stone'], du && ['cons', 'dust'], sh && ['loot', 'shard']].filter(Boolean)); if (t) { toast(`분해 재료를 담을 가방 「${BAG_TAB_NAME[t]}」 칸이 모자랍니다`, 'warn', 3000); sfx('nope'); return; } }
  for (const e of list) { const i = P.bag.indexOf(e); if (i >= 0) P.bag.splice(i, 1); addBuyback(e, sellPrice(e), 'destroy'); }
  if (st) addStack('cons', 'stone', st); if (du) addStack('cons', 'dust', du); if (sh) addStack('loot', 'shard', sh);
  UI.disSel.clear(); toast(`🔧 장비 ${list.length}개 분해: 💎 강화석 ${st} · 🔩 장비 파편 ${sh}${du ? ` · ✨ 축복의 가루 ${du}` : ''}`, 'good', 3500); sfx('enh_ok'); UI.refresh(); saveGame();
}
function openDisCfg() {
  const c = disCfg();
  const html = `<div class="qbox discfg"><b>「범위 선택」 버튼으로 한 번에 고를 장비</b><div class="dcr">${RARITY.slice(0, RAR_MYTHIC).map((r, i) => `<label class="chk"><input type="checkbox" id="dcR${i}" ${c.r[i] ? 'checked' : ''}> <span style="${rarStyle(i)}">${r.name}</span></label>`).join('')}</div><label class="chk"><input type="checkbox" id="dcEnh" ${c.enh ? 'checked' : ''}> 강화된 장비(+1 이상)도 포함</label><label class="chk">장비 레벨 <input type="number" id="dcLv" min="0" max="200" value="${c.maxLv || 0}" style="width:60px"> 이하만 (0 = 제한 없음)</label><div class="sd">🔒 잠근 장비 · 특전 장비 · 재구매한 장비는 언제나 빠집니다.</div><div class="sd">분해 결과(1개당): 강화석 일반 0.25 · 고급 0.5 · 희귀 1 · 영웅 2 · 전설 3 · 유물 4 · 고대 5개 (장비 레벨 50마다 +100%, 강화 3단계마다 +1개, 소수점은 확률), 장비 파편 1 + 레벨/25 + 등급×2, 영웅 이상은 축복의 가루 확률</div></div>`;
  UI.dialog('⚙️ 분해 범위 설정', html, [{ label: '저장', fn: () => { SET.disCfg = { r: RARITY.map((r, i) => { const el = i < RAR_MYTHIC && document.getElementById('dcR' + i); return el ? el.checked : false; }), enh: $('#dcEnh').checked, maxLv: Math.max(0, +$('#dcLv').value || 0) }; saveSettings(); UI.closeModal(); toast('분해 범위를 저장했습니다', 'good'); UI.renderPanel(); } }, { label: '취소', fn: () => UI.closeModal() }]);
}
// ── v0.29 자동 분해: 주운 장비가 설정한 조건에 맞으면 가방에 넣지 않고 바로 분해(재구매 탭에서 되살 수 있음) ──
const AUTO_DIS_DEF = { on: false, r: [true, false, false, false, false, false, false, false], enh: false, maxLv: 0, offCls: false };
function autoDisCfg() { return Object.assign({}, AUTO_DIS_DEF, (P && P.autoDis) || {}); }
function autoDisMatch(e) {
  const c = autoDisCfg(); if (!c.on || !canDis(e)) return false;
  if (!c.enh && e.enh) return false;
  if (c.maxLv && e.lv > c.maxLv) return false;
  if (e.rarity >= RAR_MYTHIC) return false;   // v0.58: 신화는 자동 분해하지 않음
  if (c.r[e.rarity]) return true;
  // 다른 직업 전용 무기(영웅 미만)
  return !!(c.offCls && e.slot === 'weapon' && e.rarity < 3 && P.cls !== 'beginner' && !e.allCls && !WEAPON_TYPES[e.wtype].cls.includes(P.cls));
}
let autoDisLog = null;
function autoDismantle(e) {
  const y = disYield([e]); const st = rollN(y.st), du = rollN(y.du), sh = y.sh;
  // 재료 칸이 없으면 분해하지 않고 그냥 줍기
  const need = (st && !bagCount('stone') ? 1 : 0) + (du && !bagCount('dust') ? 1 : 0) + (sh && !bagCount('shard') ? 1 : 0);
  if (need > bagFree('etc')) return false;
  addBuyback(e, sellPrice(e), 'destroy');
  if (st) addStack('cons', 'stone', st); if (du) addStack('cons', 'dust', du); if (sh) addStack('loot', 'shard', sh);
  if (!autoDisLog) { autoDisLog = { n: 0, st: 0, du: 0, sh: 0 }; setTimeout(() => { const L = autoDisLog; autoDisLog = null; if (L) toast(`🤖 자동 분해 ${L.n}개: 💎 강화석 ${L.st} · 🔩 장비 파편 ${L.sh}${L.du ? ` · ✨ 축복의 가루 ${L.du}` : ''}`, 'good', 2600); }, 900); }
  autoDisLog.n++; autoDisLog.st += st; autoDisLog.du += du; autoDisLog.sh += sh;
  sfx('pick'); UI.refresh(); return true;
}
function openAutoDis() {
  const c = autoDisCfg();
  const html = `<div class="qbox discfg"><label class="chk big"><input type="checkbox" id="adOn" ${c.on ? 'checked' : ''}> <b>자동 분해 켜기</b></label><div class="sd">켜 두면 <b>바닥에서 주운 장비</b> 중 아래 조건에 맞는 것을 가방에 넣지 않고 바로 분해합니다.</div><b>분해할 등급</b><div class="dcr">${RARITY.slice(0, RAR_MYTHIC).map((r, i) => `<label class="chk"><input type="checkbox" id="adR${i}" ${c.r[i] ? 'checked' : ''}> <span style="${rarStyle(i)}">${r.name}</span></label>`).join('')}</div><div class="sd">${rarName(RAR_MYTHIC, '신화')} 장비는 자동 분해하지 않습니다.</div><label class="chk"><input type="checkbox" id="adCls" ${c.offCls ? 'checked' : ''}> 지금 직업이 쓸 수 없는 무기도 분해 (영웅 미만, 등급 체크와 상관없이)</label><label class="chk"><input type="checkbox" id="adEnh" ${c.enh ? 'checked' : ''}> 강화된 장비(+1 이상)도 포함</label><label class="chk">장비 레벨 <input type="number" id="adLv" min="0" max="200" value="${c.maxLv || 0}" style="width:60px"> 이하만 (0 = 제한 없음)</label><div class="sd">퀘스트 보상 · 특전 장비 · 재구매한 장비는 분해하지 않습니다. 자동 분해한 장비도 상점 「재구매」 탭에서 되살 수 있습니다. 기타 칸이 가득 차 재료를 넣을 수 없으면 분해하지 않고 그냥 줍습니다.</div></div>`;
  UI.dialog('🤖 자동 분해 설정', html, [{ label: '저장', fn: () => { P.autoDis = { on: $('#adOn').checked, r: RARITY.map((r, i) => { const el = i < RAR_MYTHIC && document.getElementById('adR' + i); return el ? el.checked : false; }), enh: $('#adEnh').checked, maxLv: Math.max(0, +$('#adLv').value || 0), offCls: $('#adCls').checked }; UI.closeModal(); toast(P.autoDis.on ? '🤖 자동 분해를 켰습니다' : '자동 분해를 껐습니다', 'good'); UI.refresh(); saveGame(); } }, { label: '취소', fn: () => UI.closeModal() }]);
}
// ── v0.29 제작 ──
function craftMax(r) { if (P.cheat) return 99; if (r.lv && P.lv < r.lv) return 0; let m = r.gold ? Math.floor(P.gold / r.gold) : 99; for (const id in r.need) m = Math.min(m, Math.floor(bagCount(id) / r.need[id])); return Math.max(0, Math.min(m, 99)); }
function craft(rid, times) {
  const r = RECIPES.find(x => x.id === rid); if (!r) return;
  const n = Math.min(times, craftMax(r)); if (n <= 0) { toast('재료나 골드가 부족합니다', 'warn'); sfx('nope'); return; }
  if (!addStack('cons', r.out, r.n * n)) return;
  for (const id in r.need) removeStack(id, r.need[id] * n);
  if (!P.cheat) P.gold -= r.gold * n;
  toast(`⚗️ 제작 완료: ${CONSUMABLES[r.out].name} x${r.n * n}`, 'good'); sfx('buff'); UI.refresh(); saveGame();
}
function shardTrade(max) { const n = Math.min(max, Math.floor(bagCount('shard') / shardPerStone())); if (n <= 0) { toast(`장비 파편이 ${shardPerStone()}개 필요합니다`, 'warn'); return; } if (!addStack('cons', 'stone', n)) return; removeStack('shard', n * shardPerStone()); toast(`🔩 → 💎 강화석 ${n}개로 교환했습니다`, 'good'); sfx('coin'); UI.refresh(); saveGame(); }
// ── v0.95 「스쿨드의 보은」: +15 ~ +20 도전의 확정 강화 (규칙은 data.js SKB_MAX · enhRoll) ──
function skbFailMsg(R) { return R.mx ? `<br>🧵 스쿨드의 보은 (+${R.lv} → +${R.lv + 1}) <b>${R.n} / ${R.mx}</b>${R.n >= R.mx ? ' — 다음 도전은 <b>반드시 성공</b>합니다!' : ''}` : ''; }
function skbOkMsg(it) { return `🧵 <b>스쿨드의 보은</b> — 확정 강화 성공! ${itemLabel(it)}`; }
function skbHtml(it) {   // 강화 창 안의 게이지
  const mx = skbMax(it), q = `<button class="btn sm" onclick="skbGuide()">❔ 자세히</button>`;
  if (!mx) return it.enh >= 10 && it.enh < 15 && maxEnh(it) > 15 ? `<div class="skb pre"><div class="skbh"><span>🧵 +15에 닿으면 <b>스쿨드의 보은</b>이 시작됩니다 (실패가 쌓이면 확정 강화)</span>${q}</div></div>` : '';
  const n = skbN(it), full = n >= mx;
  return `<div class="skb${full ? ' full' : ''}"><div class="skbh"><span>🧵 <b>스쿨드의 보은</b> · +${it.enh} → +${it.enh + 1}</span><b>${n} / ${mx}</b>${q}</div><div class="skbbar">${Array.from({ length: mx }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`
    + `<div class="sd">${full ? '금실이 모두 모였습니다. <b>다음 강화는 100% 성공합니다.</b>' : `실패할 때마다 금실이 한 가닥씩 쌓입니다. <b>${mx - n}번 더 실패하면</b> 그다음 강화는 100% 성공합니다.`}</div></div>`;
}
function skbGuide(after) {
  if (P) P.flags.skbGuide = true;
  UI.face = P && (P.loopMax || 0) >= 3 ? 'skuld' : null;   // 얼굴은 헬 회차부터
  const rows = Object.keys(SKB_MAX).map(k => `<tr><td>+${k} → +${+k + 1}</td><td>${+(enhRate(+k) * 100).toFixed(1)}%</td><td><b>${SKB_MAX[k]}번</b></td><td>${enhDrops(+k) ? '한 단계 하락' : '<b>그대로</b>'}</td></tr>`).join('');
  UI.dialog('🧵 스쿨드의 보은', `<i>「끊어진 실도 버리지 않아. 모아 두었다가, 네가 다시 두드릴 때 돌려줄게.」</i>
<div class="qbox skbg"><b>+15부터 +20까지, 실패가 쌓이면 반드시 성공합니다.</b><ol>
<li>강화에 실패할 때마다 그 장비에 <b>금실이 한 가닥</b> 쌓입니다.</li>
<li>금실이 <b>가득 차면 다음 강화는 100% 성공</b>합니다.</li>
<li>성공하면(확정이 아니어도) 그 단계의 금실은 0이 되고, 다음 단계는 새로 모읍니다.</li></ol>
<table class="skbt"><tr><th>도전</th><th>기본 확률</th><th>금실 최대</th><th>실패하면</th></tr>${rows}</table>
<ul><li><b>+15는 바닥</b>입니다. 한 번 닿으면 다시 +14로 내려가지 않습니다.</li>
<li>+16부터는 실패하면 한 단계 떨어집니다. <b>축복의 가루</b>를 쓰면 단계를 지키고, 금실도 똑같이 쌓입니다.</li>
<li>단계가 떨어져도 <b>모아 둔 금실은 사라지지 않습니다.</b> 그 단계로 돌아오면 이어서 쌓입니다.</li>
<li>금실은 <b>장비마다 · 단계마다 따로</b>입니다. 다른 장비로 옮길 수 없고, 팔거나 분해하면 함께 사라집니다.</li>
<li>유물은 +16, 고대 · 특전 장비는 +20까지 도전할 수 있습니다.</li></ul></div>`,
    [{ label: '알겠습니다', fn: () => UI.closeModal() }]);
}
function skbFirst(it) { if (!skbMax(it) || !P || P.flags.skbGuide) return false; skbGuide(); return true; }   // 첫 도전 전에 한 번 (재료는 아직 안 씀)
function skbReach(it) { if (it.enh === 15 && maxEnh(it) > 15 && !P.flags.skbGuide) skbGuide(); }   // 처음 +15 에 닿은 순간
function enhance(uid) {
  const it = Object.values(P.equip).find(x => x.uid === uid) || P.bag.find(x => x.uid === uid); if (!it) return; if (typeof mythEnhGuard === 'function' && mythEnhGuard(it)) return; if (it.enh >= maxEnh(it)) return; if (it.noEnh && !P.cheat) { toast('강화할 수 없는 장비입니다', 'warn'); return; }
  if (skbFirst(it)) return;
  const c = enhCost(it); if (P.gold < c.gold) { toast('골드가 부족합니다', 'warn'); return; } if (bagCount('stone') < c.stone) { toast('강화석이 부족합니다 (상점에서 구매 가능)', 'warn'); return; }
  P.gold -= c.gold; removeStack('stone', c.stone);
  const dustEl = document.getElementById('useDust'), dusted = !!(dustEl && dustEl.checked && bagCount('dust')), R = enhRoll(it);
  if (R.ok) { toast(R.full ? skbOkMsg(it) : `✨ 강화 성공! ${itemLabel(it)}`, 'good', 2600); sfx('enh_ok'); skbReach(it); }
  else {
    if (!enhDrops(it.enh)) toast(`💨 강화 실패… (단계 유지)${skbFailMsg(R)}`, 'warn');
    else if (dusted) { removeStack('dust', 1); toast(`💨 강화 실패… 축복의 가루가 하락을 막았다${skbFailMsg(R)}`, 'warn'); }
    else { it.enh--; toast(`💥 강화 실패… +${it.enh}로 하락${skbFailMsg(R)}`, 'warn'); }
    sfx('enh_fail');
  }
  recalc(); UI.refresh(); saveGame();
}
function chooseJob2(j) {   // v0.33 2차 전직
  const c = CLASSES[j]; if (!c || c.parent !== P.cls || P.lv < JOB2_LV) return;
  P.cls = j; const first = c.skills[0]; if (!P.skills[first]) P.skills[first] = 1;
  P.hot = null; ensureHot();
  const gift = makeEquip('weapon', JOB2_LV, 3, CLASS_WEAPON[j]); gift.name = '교관의 ' + gift.name; P.bag.push(gift);   // v0.91: 가방이 가득 차도 선물은 받음
  P.buffs = {}; G.allies = []; recalc(); P.hp = P.d.maxHp; P.mp = P.d.maxMp;
  UI.closeModal(); addFx({ k: 'levelup', x: PS.x, y: PS.y, max: 1.4 }); jingle('jobchange');
  toast(`🌟 ${c.name}(으)로 2차 전직했습니다! 새 스킬 ${c.skills.length}종(K: 스킬창) · 가방의 [교관의 ${WEAPON_TYPES[CLASS_WEAPON[j]].name}](영웅)`, 'good', 5000);
  UI.refresh(); saveGame();
}
function chooseJob(j, free) {
  const prevCls = P.cls;
  if (free) { // 전직 스크롤: AP·SP 초기화
    removeStack('jobscroll', 1);
    const tot = (P.stats.str + P.stats.dex + P.stats.int + P.stats.luk - 16) + P.stats.hp + P.stats.mp + P.ap;
    let sp = P.sp; const b1 = apspBaseline(); for (const k in P.skills) sp += P.skills[k] - (b1[k] || 0);   // v0.77: 전직 때 공짜로 받은 첫 스킬 1레벨은 SP 로 돌려주지 않음
   
    P.stats = { str: 4, dex: 4, int: 4, luk: 4, hp: 0, mp: 0 }; P.ap = tot; P.skills = { b_power: 1 }; P.sp = sp;
  }
  P.cls = j; adaptStartGearAll(); const first = CLASSES[j].skills[0]; if (!P.skills[first]) P.skills[first] = 1;
  P.hot = null; ensureHot();
  // v0.42 전직 스크롤로 무기 종류가 바뀌면 무기 변환권 1장
  if (free && CLASS_WEAPON[prevCls] !== CLASS_WEAPON[j]) { const w = P.bag.find(e => e.kind === 'cons' && e.id === 'wconv'); if (w) w.n++; else P.bag.push({ kind: 'cons', id: 'wconv', n: 1 }); setTimeout(() => toast('🔁 무기 변환권을 받았습니다 — 가방에서 사용하면 영웅 등급 이상 무기를 새 직업 무기로 바꿀 수 있습니다', 'good', 5000), 900); }
  // 무기가 안 맞으면 해제
  if (P.equip.weapon && !WEAPON_TYPES[P.equip.weapon.wtype].cls.includes(j)) { const w = P.equip.weapon; delete P.equip.weapon; P.bag.push(w); }
  // 전직 선물: 직업 무기
  const gift = makeEquip('weapon', 10, 2, CLASS_WEAPON[j]); gift.name = '교관의 ' + gift.name; P.bag.push(gift);   // v0.91: 가방이 가득 차도 선물은 받음
  P.buffs = {}; G.allies = []; recalc(); P.hp = P.d.maxHp; P.mp = P.d.maxMp;
  UI.closeModal(); addFx({ k: 'levelup', x: PS.x, y: PS.y, max: 1.4 }); jingle('jobchange');
  toast(`⭐ ${CLASSES[j].name}(으)로 전직했습니다! 가방의 [교관의 ${WEAPON_TYPES[CLASS_WEAPON[j]].name}]을 장착해 보세요`, 'good', 4500);
  if (!P.quests.m4 && P.quests.m3 && P.quests.m3.state === 'done') acceptQuest('m4');
  questCheck(); UI.refresh(); saveGame();
}
function exportSave() { saveGame(); const data = localStorage.getItem(SAVE_KEY); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = `영웅연대기_${P.name}_Lv${P.lv}.json`; a.click(); }
function resetSave() { saveGame(); saveBackup('.bak', localStorage.getItem(SAVE_KEY)); saveLock = true; localStorage.removeItem(SAVE_KEY); location.reload(); }
function importSave() {   // v1.02: 빈 저장 칸이 있으면 거기에 (지금 캐릭터는 그대로), 모두 찼으면 지금 칸에
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json';
  i.onchange = () => { const f = i.files[0]; if (!f) return; f.text().then(t => { const cur = slotCur; try {
    const o = JSON.parse(t); if (!saveOk(o)) throw 0; const e = slotEmpty();
    if (!e && !confirm(`저장 칸이 모두 찼습니다. 지금 쓰는 칸 ${cur}(${slotWho(P)})에 덮어쓸까요?`)) return;
    saveGame(); if (e) slotSet(e); else saveBackup('.bak', localStorage.getItem(SAVE_KEY));
    saveLock = true; localStorage.setItem(SAVE_KEY, JSON.stringify(o)); slotRemember(); location.reload();
  } catch (e) { slotSet(cur); saveLock = false; toast('올바른 저장 파일이 아니거나 저장 공간이 부족합니다', 'warn'); } }); };
  i.click();
}

// ---------- 타이틀 · 배경음악 · 설정 ----------
const BGM = $('#bgm');
let bgmFade = null, bgmLeaving = false;
function bgmTarget() { return muted ? 0 : SET.bgm / 100; }
function bgmApply() { if (!bgmLeaving) BGM.volume = bgmTarget(); $('#tMute').classList.toggle('off', muted); }
function bgmPlay() {
  if (bgmLeaving || G.running) return;
  bgmApply(); const pr = BGM.play();
  if (pr && pr.then) pr.then(() => $('#tHint').classList.remove('show')).catch(() => $('#tHint').classList.add('show'));
}
// 브라우저 자동재생 차단 시 첫 클릭·키 입력에 재생
['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { if (BGM.paused && !G.running && !bgmLeaving) bgmPlay(); }, { capture: true }));
function bgmFadeOut(ms) {
  bgmLeaving = true; clearInterval(bgmFade);
  const v0 = BGM.volume, t0 = performance.now();
  bgmFade = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    BGM.volume = Math.max(0, v0 * (1 - k) * (1 - k));
    if (k >= 1) { clearInterval(bgmFade); BGM.pause(); }
  }, 40);
}
// ---------- v0.41 맵 배경음악 (media/bgm/bgm_<키>.mp3) — 맵마다 · 보스/네임드와 싸울 때 · 막 클리어 이야기 장면. 바뀔 때 1.5초 교차 페이드 ----------
const BGM_MAP = { town: 'town', showroom: 'town', field: 'field', arena: 'field', cave: 'cave', alfhub: 'alfhub', alffield: 'alffield', alfarena: 'alffield', thorn: 'thorn',
  svhub: 'svhub', svfield1: 'svfield', svfield2: 'svfield', forge: 'sv_dungeon', smithy: 'sv_dungeon', hoard: 'sv_dungeon',
  jthub: 'jthub', jtfield1: 'jtfield', jtfield2: 'jtfield', mtcave: 'jt_dungeon', utgard: 'jt_dungeon', hrungnir: 'jt_dungeon',
  vnhub: 'vnhub', vnfield1: 'vnfield', vnfield2: 'vnfield', boarden: 'vn_dungeon', witchmarsh: 'vn_dungeon', valkyrie: 'vn_dungeon',
  mshub: 'mshub', msfield1: 'msfield', msfield2: 'msfield', skolden: 'ms_dungeon', serpentpit: 'ms_dungeon', surtthrone: 'ms_dungeon',
  // v0.58.1 6막 전용 곡 (B28 · B29 · B30) — 3막 곡 빌려 쓰던 것 교체
  nfhub: 'nfhub', nffield1: 'nffield', nffield2: 'nffield', hvergelmir: 'nf_dungeon', mistvale: 'nf_dungeon', nidroot: 'nf_dungeon',
  // v0.49 종막 헬헤임
  inf_rest: 'inf_rest',   // v0.57 무한 모드 쉼터 (B43, 2곡 중 하나)
  hlhub: 'hlhub', hlfield1: 'hlfield', hlfield2: 'hlfield', gnipa: 'hldungeon', naglfar: 'hldungeon', shadowhall: 'hldungeon', moat: 'hldungeon', eljudnir: 'hldungeon', bifrost: 'ragnarok',
  // v0.58.2 아스가르드(제작자 모드 전용, 맵은 원화를 받은 뒤 만듦) — 맵 id 는 아트 요청서 AS1 의 map_as_* 이름으로 미리 연결
  as_field: 'as_field', as_hall: 'as_hall', as_nest: 'as_field', as_watch: 'as_field', as_drill: 'as_field', as_yard: 'as_hall', as_thor: 'as_hall', as_stairs: 'as_hall', as_loom: 'as_hall', as_root: 'as_hall' };
// 막 최종 보스 전용 곡 (파프니르 · 브륀힐드 곡은 추후 바뀔 예정 — 파일만 갈아 끼우면 됨). 나머지 보스 · 네임드는 bgm_named
const BGM_BOSS = { hermod: 'boss_hermod', grom: 'boss_act0', elfCaptain: 'boss_act1', fafnir: 'boss_fafnir', hrungnir: 'boss_hrungnir', brynhild: 'boss_brynhild', laevateinn: 'boss_laevateinn', nidhogg: 'boss_nidhogg', garm: 'boss_fourkings', hrym: 'boss_fourkings', helshadow: 'boss_fourkings', jormungandr: 'boss_fourkings', hel: 'boss_hel', helwrath: 'boss_helwrath',
  sigrun: 'named_sigrun', sigrun2: 'named_sigrun_2', eagle: 'boss_eagle', heimdall: 'boss_heimdall', modi: 'boss_modimagni', magni: 'boss_modimagni', thor: 'boss_thor', odin1: 'odin_1', odin2: 'odin_2' };   // v0.59 아스가르드   // v0.58.2 아스가르드 네임드 (몬스터는 원화를 받은 뒤 추가) · 엔딩 곡 bgm_ending_newworld 도 미리 넣어 둠   // v0.43 니드호그: B31 이 오기 전까지 흐룽니르 곡
const MBGM = { cur: null, a: null, prev: {} };
// v0.57 곡이 여러 개인 키 (무한 모드 B43 · B44 각 2곡): 맵에 들어설 때 하나를 무작위로 고르고, 맵을 옮기지 않으면 그 곡만 반복
// v0.57.2: media/bgm/bgm_odin_1 · bgm_odin_2 — 헬 회차 진 종막 오딘전(1 · 2페이즈, 타이틀 BGM 오마주)용으로 미리 넣어 둠. 아직 쓰는 곳 없음 (향후계획서 5-1-A)
const BGM_VARS = { inf_rest: ['inf_rest', 'inf_rest_2'], inf_boss: ['inf_boss', 'inf_boss_2'], boss_nidhogg: ['boss_nidhogg', 'boss_nidhogg_2'] };   // v0.58.1 니드호그 2곡(「Roots of the World Tree」 추가)
const BGM_PICK = { map: null, k: {} };
function bgmVariant(want) {
  const L = BGM_VARS[want]; if (!L) return want;
  if (BGM_PICK.map !== G.map) { BGM_PICK.map = G.map; BGM_PICK.k = {}; }
  return BGM_PICK.k[want] || (BGM_PICK.k[want] = L[Math.floor(Math.random() * L.length)]);
}
function mbgmVol() { return muted ? 0 : SET.bgm / 100 * 0.8; }
// v0.59.1: 보스 곡이 끊겼다 처음부터 다시 나오던 문제 — 한 번 싸움이 시작되면 그 보스가 살아 있는 동안 곡을 붙잡아 둠
//   (예전에는 16칸 안 + 어그로일 때만이라, 넓은 보스방(오딘 · 수리 · 헤임달 …)에서 멀어지면 맵 곡으로 바뀌었다 돌아오며 0:00부터 다시 나옴)
const BGM_STICK = { map: null, key: null, mob: null, lostAt: 0 }, BGM_STICK_GRACE = 8000;
function bgmFightKey(o) { return G.map.inf && (o.infBoss || G.map.infRoom) ? 'inf_boss' : BGM_BOSS[o.d.id] || BGM_BOSS[o.type] || 'named'; }   // v0.49: 헬(분노)는 d 가 바뀜
function bgmBossy(o) { return !o.dead && (o.d.boss || o.d.named); }
function bgmFight() {
  const S = BGM_STICK;
  if (!G.map || PS.dead) { S.key = null; S.mob = null; return null; }
  if (S.map !== G.map) { S.map = G.map; S.key = null; S.mob = null; }
  for (const o of G.mobs) if (bgmBossy(o) && (o.aggro || o === G.bossTarget) && Math.hypot(o.x - PS.x, o.y - PS.y) < 16) { S.key = bgmFightKey(o); S.mob = o; S.lostAt = 0; return S.key; }
  if (!S.key) return null;
  // 붙잡은 보스(또는 같은 곡을 쓰는 다른 보스 — 쌍둥이 · 분노 · 2페이즈 교체)가 살아 있으면 거리와 상관없이 계속
  const alive = (S.mob && bgmBossy(S.mob) && G.mobs.includes(S.mob)) ? S.mob : G.mobs.find(o => bgmBossy(o) && bgmFightKey(o) === S.key);
  if (alive) {
    S.mob = alive;
    if (alive.aggro || alive === G.bossTarget || G.map.bossRoom || G.map.asgard) { S.lostAt = 0; return S.key; }
    if (!S.lostAt) S.lostAt = performance.now();   // 들판 네임드가 제자리로 돌아감: 조금 기다렸다 맵 곡으로
    if (performance.now() - S.lostAt < BGM_STICK_GRACE) return S.key;
  }
  S.key = null; S.mob = null; return null;
}
function bgmWant() { if (!G.running || !G.map) return null; if (G.storyBgm && !(G.ending || G.map.id === 'bifrost' || UI.modal === 'clear')) G.storyBgm = null;   // v0.51: 엔딩 곡이 남아 다른 맵 BGM을 덮던 문제
  return G.storyBgm || bgmFight() || BGM_MAP[G.map.id] || (G.map.src && BGM_MAP[G.map.src]) || (G.map.home && BGM_MAP[G.map.home]) || null; }
function audioFade(a, to, ms, stop) {
  clearInterval(a._fade); const v0 = a.volume, t0 = performance.now();
  a._fade = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, v0 + (to - v0) * k)); if (k >= 1) { clearInterval(a._fade); a._fade = null; if (stop) a.pause(); } }, 50);
}
function bgmSync() {
  const want = bgmWant();
  if (want === MBGM.cur) { const a = MBGM.a; if (a && !a._fade) { a.volume = mbgmVol(); if (a.paused && want && !muted) { const p = a.play(); if (p && p.catch) p.catch(() => { }); } } return; }
  // v0.59.1: 방금 내린 곡으로 30초 안에 돌아오면 처음부터가 아니라 멈춘 자리에서 이어 틂
  if (MBGM.a) { audioFade(MBGM.a, 0, 1500, true); MBGM.prev[MBGM.cur] = { a: MBGM.a, t: performance.now(), map: G.map }; }
  MBGM.cur = want; MBGM.a = null;
  for (const k in MBGM.prev) if (performance.now() - MBGM.prev[k].t > 30000) delete MBGM.prev[k];
  if (!want) return;
  const back = MBGM.prev[want]; delete MBGM.prev[want];
  if (back && back.map === G.map) { const a = back.a; const p = a.play(); if (p && p.catch) p.catch(() => { }); MBGM.a = a; audioFade(a, mbgmVol(), 1200); return; }
  const a = new Audio('media/bgm/bgm_' + bgmVariant(want) + '.mp3'); a.loop = true; a.volume = 0; const p = a.play(); if (p && p.catch) p.catch(() => { });
  MBGM.a = a; audioFade(a, mbgmVol(), 1500);
}
setInterval(bgmSync, 400);
function setMuted(m) { muted = m; saveSettings(); bgmApply(); syncSettings(); ambSync(); if (muted) stepSync(false); }
function syncSettings() {
  $('#sBgm').value = SET.bgm; $('#sBgmV').textContent = SET.bgm; $('#sSfx').value = SET.sfx; $('#sSfxV').textContent = SET.sfx; $('#sMute').checked = muted;
}
function openSettings() { Input.keys = {}; syncSettings(); setTab('snd'); $('#settings').classList.add('show'); }
function closeSettings() { $('#settings').classList.remove('show'); }
$('#sBgm').oninput = e => { SET.bgm = +e.target.value; saveSettings(); syncSettings(); bgmApply(); };
$('#sSfx').oninput = e => { SET.sfx = +e.target.value; saveSettings(); syncSettings(); ambSync(); };
$('#sSfx').onchange = () => sfx('coin');
$('#sMute').onchange = e => setMuted(e.target.checked);
$('#sTest').onclick = () => sfx('levelup');
$('#sClose').onclick = closeSettings; $('#sKeyReset').onclick = () => { sfx('click'); kbReset(); $('#sKeyMsg').textContent = '모두 기본값으로 되돌렸습니다.'; };
$('#settings').addEventListener('pointerdown', e => { if (e.target.id === 'settings') closeSettings(); });
window.addEventListener('keydown', e => { if (e.code === 'Escape' && $('#settings').classList.contains('show')) { closeSettings(); e.stopImmediatePropagation(); } }, { capture: true });
$('#mSet').onclick = openSettings;
// 설정창 탭 (소리 / UI 배치)
const STABS = () => [...document.querySelectorAll('.stabs button')].map(b => b.dataset.st);
function stabStep(d) { const L = STABS(), cur = document.querySelector('.stabs button.on'); const i = L.indexOf(cur ? cur.dataset.st : L[0]); sfx('click'); setTab(L[(i + d + L.length) % L.length]); }
function couponSubmit() { const inp = $('#sCoupon'); const msg = redeemCoupon(inp.value); $('#sCouponMsg').innerHTML = msg; if (msg.startsWith('✅')) inp.value = ''; }   // v0.47 쿠폰 등록
function setTab(t) { const dots = $('#stDots'); if (dots) dots.innerHTML = STABS().map(k => `<span class="${k === t ? 'on' : ''}" onclick="sfx('click');setTab('${k}')"></span>`).join(''); if (t === 'wp') syncWpSettings(); document.querySelectorAll('.stabs button').forEach(b => b.classList.toggle('on', b.dataset.st === t)); document.querySelectorAll('.spage').forEach(p => p.style.display = p.dataset.sp === t ? '' : 'none'); $('#sTest').style.display = t === 'snd' ? '' : 'none'; syncUiSettings(); if (t === 'buff') syncBuffSettings(); if (t === 'cur') syncCursorSettings(); if (t === 'auto') syncAutoSettings(); kbWait = null; if (t === 'key') { $('#sKeyMsg').textContent = ''; syncKeySettings(); } }
// v0.56 무한: 설정 「🤖 자동전투」 탭 (탭 단추 · 쪽을 여기서 붙임)
(() => { const tabs = document.querySelector('.stabs'), btns = document.querySelector('#settings .sbtns'); if (!tabs || !btns || document.querySelector('[data-st="auto"]')) return;
  const b = document.createElement('button'); b.dataset.st = 'auto'; b.textContent = '🤖 자동전투'; tabs.appendChild(b);
  const pg = document.createElement('div'); pg.className = 'spage'; pg.dataset.sp = 'auto'; pg.id = 'sAutoPage'; pg.style.display = 'none'; btns.parentNode.insertBefore(pg, btns); })();
function syncAutoSettings() { const el = $('#sAutoPage'); if (el) el.innerHTML = typeof infAutoSettingsHtml === 'function' ? infAutoSettingsHtml() : '<div class="snote big">자동전투를 불러오지 못했습니다.</div>'; }
document.querySelectorAll('.stabs button').forEach(b => b.onclick = () => { sfx('click'); setTab(b.dataset.st); });
$('#stPrev').onclick = () => stabStep(-1); $('#stNext').onclick = () => stabStep(1);   // v0.44: ◀ ▶ 로 설정 탭 넘기기

// ── UI 배치: HUD 상자를 끌어 옮기고, 위치는 화면 비율(상자 가운데 기준)로 저장 ──
SET.ui = SET.ui || {}; SET.uiScale = SET.uiScale || 100;
function uiEls() { return [...document.querySelectorAll('#hud [data-ui]')]; }
function placeUi(el, x, y) { // 상자의 보이는 왼쪽 위를 (x, y)로, 화면 밖으로 나가지 않게
  el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.transform = 'none'; el.style.left = x + 'px'; el.style.top = y + 'px';
  const r = el.getBoundingClientRect(); if (!r.width) return;
  const tx = Math.max(0, Math.min(innerWidth - r.width, x)), ty = Math.max(0, Math.min(innerHeight - r.height, y));
  el.style.left = (tx - (r.left - x)) + 'px'; el.style.top = (ty - (r.top - y)) + 'px';
}
function applyUiLayout() {
  const s = SET.uiScale / 100;
  document.documentElement.style.setProperty('--uis', s);
  for (const el of uiEls()) {
    el.style.scale = s === 1 ? '' : s; el.style.transformOrigin = el.id === 'bottom' || el.id === 'vitals' ? 'center bottom' : el.id === 'sysLog' ? 'left bottom' : '';
    const p = SET.ui[el.id];
    if (!p) { el.style.left = el.style.top = el.style.right = el.style.bottom = el.style.transform = ''; continue; }
    const hid = getComputedStyle(el).display === 'none'; if (hid) el.style.display = 'block';
    const r = el.getBoundingClientRect(); placeUi(el, p.cx * innerWidth - r.width / 2, p.cy * innerHeight - r.height / 2);
    if (hid) el.style.display = '';
  }
}
function saveUiPos(el) { const r = el.getBoundingClientRect(); SET.ui[el.id] = { cx: (r.left + r.width / 2) / innerWidth, cy: (r.top + r.height / 2) / innerHeight }; saveSettings(); }
function uiEditStart() {
  if (!G.running) { toast('게임 안에서 UI를 옮길 수 있어요'); return; }
  closeSettings(); UI.close(); UI.closeModal(); UI.modal = 'uiedit'; document.body.classList.add('uiedit'); Input.down = Input.rdown = false; PS.target = null;
  sfx('click'); toast('상자를 끌어서 원하는 곳에 놓으세요. 다 되면 「완료」 또는 Esc', 'good', 3500);
}
function uiEditEnd() { document.body.classList.remove('uiedit'); UI.modal = null; applyUiLayout(); sfx('click'); toast('UI 배치를 저장했습니다', 'good'); }
function uiReset() { SET.ui = {}; saveSettings(); applyUiLayout(); toast('UI를 기본 배치로 되돌렸습니다'); syncUiSettings(); }
function syncUiSettings() { $('#sFxAlpha').value = SET.fxAlpha == null ? 100 : SET.fxAlpha; $('#sFxAlphaV').textContent = $('#sFxAlpha').value + '%';
  $('#sUiScale').value = SET.uiScale; $('#sUiScaleV').textContent = SET.uiScale + '%';
  const n = Object.keys(SET.ui).length; $('#sUiNote').textContent = (n ? `옮긴 상자 ${n}개 · ` : '기본 배치 사용 중 · ') + (G.running ? '설정은 자동 저장됩니다.' : '위치 옮기기는 게임을 시작한 뒤 할 수 있어요.');
  $('#sUiEdit').disabled = !G.running;
}
// ── v0.24 마우스 커서 선택 (설정 → 🖱 커서). 0 = 기본(게임 화면 조준 원 + 시스템 화살표) ──
const CURSOR_N = 20, CURSOR_SIZES = [[32, '작게'], [40, '보통'], [48, '크게']];
const CURSOR_HOT = {1:[.044,.044],2:[.023,.045],3:[.023,.023],4:[.023,.023],5:[.023,.045],6:[.023,.045],7:[.044,.022],8:[.022,.043],9:[.044,.044],10:[.045,.045],11:[.022,.022],12:[.044,.022],13:[.023,.023],14:[.07,.093],15:[.023,.023],16:[.023,.023],17:[.023,0],18:[.023,.023],19:[.044,.022],20:[.023,.023]};
function cursorFile(k, z) { return `media/cursors/c${String(k).padStart(2, '0')}_${z}.png`; }
function applyCursor() {
  let st = document.getElementById('curStyle'); if (!st) { st = document.createElement('style'); st.id = 'curStyle'; document.head.appendChild(st); }
  const k = SET.cursor | 0; if (!k || !CURSOR_HOT[k]) { st.textContent = ''; return; }
  const z = SET.cursorSize || 40; const [fx, fy] = CURSOR_HOT[k]; const hx = Math.round(fx * z), hy = Math.round(fy * z);
  st.textContent = `html,body,body *,canvas#game{cursor:url(${cursorFile(k, z)}) ${hx} ${hy},auto!important}`;
}
function setCursor(k) { SET.cursor = k; saveSettings(); applyCursor(); sfx('click'); syncCursorSettings(); }
function setCursorSize(z) { SET.cursorSize = z; saveSettings(); applyCursor(); sfx('click'); syncCursorSettings(); }
function syncCursorSettings() {
  const cur = SET.cursor | 0, z = SET.cursorSize || 40;
  $('#sCurSize').innerHTML = CURSOR_SIZES.map(([v, n]) => `<button class="${v === z ? 'on' : ''}" onclick="setCursorSize(${v})">${n}</button>`).join('');
  let h = `<button class="curopt ${cur ? '' : 'on'}" onclick="setCursor(0)" title="기본 커서"><span class="cdef">◯</span><small>기본</small></button>`;
  for (let k = 1; k <= CURSOR_N; k++) h += `<button class="curopt ${cur === k ? 'on' : ''}" onclick="setCursor(${k})" title="커서 ${k}"><img src="${cursorFile(k, 48)}" alt=""></button>`;
  $('#sCurGrid').innerHTML = h;
}
applyCursor();
$('#sBuffScale').oninput = e => { SET.buffScale = +e.target.value; saveSettings(); syncBuffSettings(); if (P) renderBuffs(); };
$('#sBuffReset').onclick = () => { SET.buffPri = {}; saveSettings(); syncBuffSettings(); sfx('click'); };
$('#sFxAlpha').oninput = e => { SET.fxAlpha = +e.target.value; saveSettings(); syncUiSettings(); };   // v0.74
$('#sUiScale').oninput = e => { SET.uiScale = +e.target.value; saveSettings(); applyUiLayout(); syncUiSettings(); };
$('#sUiEdit').onclick = uiEditStart; $('#sUiReset').onclick = uiReset;
$('#uiEditDone').onclick = uiEditEnd; $('#uiEditReset').onclick = () => { uiReset(); };
let uiDrag = null;
document.addEventListener('pointerdown', e => {
  if (!document.body.classList.contains('uiedit')) return; const el = e.target.closest && e.target.closest('#hud [data-ui]'); if (!el) return;
  e.preventDefault(); const r = el.getBoundingClientRect(); uiDrag = { el, ox: e.clientX - r.left, oy: e.clientY - r.top }; el.classList.add('drag');
});
document.addEventListener('pointermove', e => { if (uiDrag) placeUi(uiDrag.el, e.clientX - uiDrag.ox, e.clientY - uiDrag.oy); });
document.addEventListener('pointerup', () => { if (!uiDrag) return; uiDrag.el.classList.remove('drag'); saveUiPos(uiDrag.el); uiDrag = null; });
window.addEventListener('resize', applyUiLayout);
applyUiLayout();
$('#tMute').onclick = () => setMuted(!muted);

function showTitleInfo() {   // LOAD GAME 아래 글 (v1.02: 저장 칸이 여럿이면 몇 명인지)
  const s = loadSave(), n = slotList().filter(q => q && !q.broken).length; $('#continueBtn').disabled = !slotFirst(q => q);
  $('#tInfo').textContent = s ? slotWho(s) + (n > 1 ? ` · 캐릭터 ${n}명` : '') : saveBroken ? '저장을 읽을 수 없습니다 (원본은 따로 보관)' : '저장된 모험이 없습니다'; return s;
}
function showTitle() {
  const el = $('#title'); el.style.display = 'flex'; el.classList.remove('fade', 'newOpen', 'slotOpen'); slotInit(); const s = showTitleInfo();
  $('#ver').textContent = GAME_VERSION;
  if (/app=win/.test(location.search) || location.protocol === 'file:') $('#dlWin').style.display = 'none';
  const v = $('#tVid'); v.muted = true; const vp = v.play(); if (vp && vp.catch) vp.catch(() => { });   // 영상은 늘 음소거 · 음악(#bgm)과 따로 돎
  tmSel(s ? 1 : 0);
  bgmApply(); bgmPlay(); ldTitle();
}
// v0.65.1 영상이 끝날 때 검정으로 어두워지고, 처음으로 돌아가 다시 밝아짐 (영상 시간으로 계산 · 음악과는 상관없음)
const TV_FADE = 1.2;
function tvFadeTick() {
  const v = $('#tVid'), f = $('#tFade');
  if ($('#title').style.display !== 'none') {
    const d = v.duration, t = v.currentTime;
    let o = 1;
    if (d > 0 && v.readyState >= 2) o = Math.max(0, Math.min(1, Math.max(1 - t / TV_FADE, (t - (d - TV_FADE)) / TV_FADE)));
    f.style.opacity = o.toFixed(3);
  }
  requestAnimationFrame(tvFadeTick);
}
requestAnimationFrame(tvFadeTick);
// v0.65 메인 메뉴: 마우스 · ↑ ↓ · Enter / Space · Esc
function tmItems() { const C = $('#title').classList; return [...document.querySelectorAll(C.contains('newOpen') ? '#tNew .tm' : C.contains('slotOpen') ? '#tSlots .tm' : '#tMenu .tm')].filter(b => !b.disabled); }
let tmIdx = 0;
function tmSel(i, snd) {
  const L = tmItems(); if (!L.length) return; i = (i + L.length) % L.length;
  const prev = L[tmIdx]; tmIdx = i; document.querySelectorAll('#title .tm').forEach(b => b.classList.toggle('sel', b === L[i]));
  $('#tInfo').classList.toggle('show', L[i].id === 'continueBtn'); if (L[i].dataset.slot) slotSel(+L[i].dataset.slot);
  if (L[i].id === 'tNameRow') { if (document.activeElement !== $('#nameIn')) $('#nameIn').focus(); } else if (document.activeElement === $('#nameIn')) $('#nameIn').blur();
  if (snd && prev !== L[i]) sfx('click');
}
function titleActive() { const el = $('#title'); return el.style.display !== 'none' && !el.classList.contains('fade') && !$('#settings').classList.contains('show'); }
function titleHover(b) { b.addEventListener('pointerenter', () => { const L = tmItems(), i = L.indexOf(b); if (i >= 0) tmSel(i, true); }); }
function titleOpenNew(open) { $('#title').classList.toggle('newOpen', open); if (open) { createOpen(); $('#tSlotN').textContent = `저장 칸 ${slotCur}`; } else { createClose(); if (slotFrom) { slotOpen(slotMode); return; } slotInit(); showTitleInfo(); } tmIdx = 0; tmSel(0); if (!open) tmSel(0); }
function titleGender(g) { if (UI.gender !== g) createGender(); UI.gender = g; document.querySelectorAll('#genderSel button').forEach(x => x.classList.toggle('on', x.dataset.g === g)); }
function titleExit() {
  if (typeof window.appQuit === 'function') { window.appQuit(); return; }   // exe 창 (desktop/main.go 에서 묶음)
  window.close(); setTimeout(() => toast('브라우저에서는 탭을 직접 닫아 주세요', 'warn', 2400), 150);
}
window.addEventListener('keydown', e => {
  if (!titleActive() || LD.on) return;
  const k = e.key, inName = e.target === $('#nameIn');
  if (k === 'ArrowUp' || k === 'ArrowDown') { tmSel(tmIdx + (k === 'ArrowUp' ? -1 : 1), true); e.preventDefault(); e.stopImmediatePropagation(); return; }
  if ((k === 'ArrowLeft' || k === 'ArrowRight') && $('#title').classList.contains('newOpen') && !inName) { titleGender(k === 'ArrowLeft' ? 'm' : 'f'); e.preventDefault(); e.stopImmediatePropagation(); return; }
  if ($('#title').classList.contains('slotOpen')) {   // v1.05 캐릭터 선택 화면
    let go = true; if (k === 'ArrowLeft' || k === 'ArrowRight') { const i = (slotSelI - 1 + (k === 'ArrowLeft' ? SLOT_N - 1 : 1)) % SLOT_N; tmSel(i, true); } else if (k === 'Enter' && tmItems()[tmIdx].dataset.slot) slotPick(slotSelI); else if (k === 'Delete') slotDelete(slotSelI); else go = false;
    if (go) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  }
  if (k === 'Escape' && $('#title').classList.contains('slotOpen')) { slotClose(); e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (k === 'Escape' && $('#title').classList.contains('newOpen')) { titleOpenNew(false); e.preventDefault(); e.stopImmediatePropagation(); return; }
  if ((k === 'Enter' || (k === ' ' && !inName)) && !inName) { const L = tmItems(), b = L[tmIdx]; if (b && b.tagName === 'BUTTON') { b.click(); e.preventDefault(); e.stopImmediatePropagation(); } }
}, true);
document.querySelectorAll('#title .tm').forEach(titleHover);
$('#mNew').onclick = () => { sfx('click'); slotNewGame(); };
$('#tSlotL').addEventListener('click', e => { const b = e.target.closest('.tsc'); if (!b) return; sfx('click'); tmSel(+b.dataset.slot - 1); });
$('#tSlotL').addEventListener('dblclick', e => { const b = e.target.closest('.tsc'); if (b) slotPick(+b.dataset.slot); });
$('#tSlotGo').onclick = () => slotPick(slotSelI);
$('#tSlotDel').onclick = () => slotDelete(slotSelI);
$('#tSlotB').onclick = () => { sfx('click'); slotClose(); };
$('#tBack').onclick = () => { sfx('click'); titleOpenNew(false); };
$('#mExit').onclick = titleExit;
function leaveTitle(p) {
  slotRemember();
  $('#newBtn').disabled = $('#continueBtn').disabled = true; if (document.activeElement === $('#nameIn')) $('#nameIn').blur(); $('#newBtn').classList.add('busy');
  bgmFadeOut(2400);
  const el = $('#title'); el.classList.add('fade');
  setTimeout(() => { el.style.display = 'none'; $('#tVid').pause(); createClose(); }, 1850);
  startGame(p);
}
$('#newBtn').onclick = () => { const n = ($('#nameIn').value || '').trim().slice(0, 10) || '용사'; { const s = loadSave(); if ((s || saveBroken) && !confirm(`저장 칸 ${slotCur}에 이미 저장이 있습니다.\n${s ? slotWho(s) : '읽을 수 없는 저장'}\n\n덮어쓰고 새로 시작할까요?`)) return; if (s) saveBackup('.bak', localStorage.getItem(SAVE_KEY)); } const p = newPlayer(n); p.gender = UI.gender || 'm'; p.bag.push({ kind: 'cons', id: 'hp_s', n: 5 }, { kind: 'cons', id: 'mp_s', n: 3 }, { kind: 'cons', id: 'recall', n: 1 }); const w = makeEquip('weapon', 1, 0, 'sword'); w.name = '연습용 목검'; p.equip.weapon = w; const t = makeEquip('top', 1, 0); t.name = '견습생 튜닉'; p.equip.top = t; leaveTitle(p); };
$('#continueBtn').onclick = slotContinue;
document.querySelectorAll('#genderSel button').forEach(b => b.onclick = () => titleGender(b.dataset.g));
$('#nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('#newBtn').click(); });

let last = performance.now(), hudT = 0;
// v0.76: 한 프레임에서 오류가 나도 게임이 영영 멈추지 않게 다음 프레임을 먼저 예약하고, 오류는 같은 내용이면 한 번만 알림
const frameErrs = {};
function frame(now) {
  requestAnimationFrame(frame);
  try { frameBody(now); } catch (e) {
    for (let i = 0; i < 24; i++) ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
    const k = String(e && e.message); if (!frameErrs[k]) { frameErrs[k] = true; setTimeout(() => { throw e; }, 0); }
  }
}
function frameBody(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.running && LD.on) { hudT = 1; return; }   // v1.05 로딩 중에는 멈춤
  if (G.running && P.cls !== LD.cls) { LD.cls = P.cls; ldHeroIms(P.cls, P.gender); }   // 전직: 새 직업 그림 먼저
  if (G.running) { if (typeof infAutoGuard === 'function') infAutoGuard(); if (!UI.modal || UI.modal === 'help') { if (typeof infAutoTick === 'function') infAutoTick(dt); update(dt); } else G.time += dt; render(); hudT += dt; if (hudT > 0.1) { hudT = 0; UI.hudTick(); UI.drawMinimap(); } }
}
showTitle(); requestAnimationFrame(frame);
// 디버그 · 테스트용
window.__HC = { G, PS, get P() { return P; }, loadMap, gainXp, castSkill, spawnMob };

// v0.40: 창 머리글을 끌어서 옮기기 (위치는 설정에 저장 · 화면 밖으로 못 나감)
document.addEventListener('pointerdown', e => {
  const ph = e.target.closest && e.target.closest('.panel .ph'); if (!ph || e.target.closest('button') || e.button !== 0) return;
  const el = ph.closest('.panel'), name = el.dataset.name; if (!name) return; UI.focus(name);
  const r = el.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; el.classList.add('drag'); e.preventDefault();
  const mv = ev => { el.style.left = Math.round(clamp(ev.clientX - ox, 0, innerWidth - el.offsetWidth)) + 'px'; el.style.top = Math.round(clamp(ev.clientY - oy, 0, innerHeight - 50)) + 'px'; };
  const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); el.classList.remove('drag'); const q = el.getBoundingClientRect(); SET.panelPos = SET.panelPos || {}; SET.panelPos[name] = { x: q.left / innerWidth, y: q.top / innerHeight }; saveSettings(); };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
});
window.addEventListener('resize', () => { for (const n of UI.opens) { const el = UI.panelEl(n); el.style.left = Math.round(clamp(el.offsetLeft, 0, Math.max(0, innerWidth - el.offsetWidth))) + 'px'; el.style.top = Math.round(clamp(el.offsetTop, 0, Math.max(0, innerHeight - 60))) + 'px'; } });

// v0.40: 이정표 화살표 모양 8종 (art/cut_wp_arrows.py) · 크기 — 설정 「🧭 이정표」 탭
const WP_ICONS = ['돌 룬', '황금 날개', '덩굴', '얼음', '용암', '비전', '사암', '용골'], WP_ICON_DEF = 7;
const WP_ICON_ANG = [-0.85, -0.8, -0.8, -0.89, -0.85, -0.81, -0.81, -0.8];   // 그림 속 화살표가 가리키는 각도(라디안, 오른쪽 위)
function syncWpSettings() {
  const cur = SET.wpIcon == null ? WP_ICON_DEF : SET.wpIcon, z = Math.round((SET.wpSize || 1) * 100);
  $('#sWpSize').value = z; $('#sWpSizeV').textContent = z + '%';
  $('#sWpGrid').innerHTML = WP_ICONS.map((n, i) => `<button class="curopt ${i === cur ? 'on' : ''}" onclick="setWpIcon(${i})" title="${n}"><img src="media/ui/wp_${i}.webp" alt=""><small>${n}${i === WP_ICON_DEF ? ' (기본)' : ''}</small></button>`).join('');
}
function setWpIcon(i) { SET.wpIcon = i; saveSettings(); sfx('click'); syncWpSettings(); }
$('#sWpSize').oninput = e => { SET.wpSize = +e.target.value / 100; saveSettings(); syncWpSettings(); };
nmbLateInit();   // v0.63 나이트메어 N-3 대사 (nm_boss.js — QUEST_TEXT · TALK 가 여기서 정의된 뒤)
