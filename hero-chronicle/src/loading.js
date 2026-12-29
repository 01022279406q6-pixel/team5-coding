// ===== 그림 불러오기 순서 · 로딩 창 (v1.05) =====
// 예전에는 켜자마자 그림 2천여 장을 한꺼번에 불러서, 지금 들어간 맵 · 몬스터 그림이 뒤로 밀리면 덜 그려진 채로 시작했음.
// 이제 ① 지금 필요한 그림을 먼저 받고(그동안 로딩 창 · 게임은 멈춤) ② 나머지는 뒤에서 조금씩 받아 둔다. 실패한 그림은 두 번 더 시도.
const LD = { q: [], qi: 0, busy: 0, on: false, ims: [], total: 0, t0: 0, last: 0, lastN: -1, shown: -1, after: [], timer: 0, tip: 0, warm: new Set(), cls: null };
const LD_BG = 4, LD_MIN = 450, LD_STALL = 15000;   // 뒤에서 한 번에 받는 수 · 창이 떠 있는 가장 짧은 시간(ms) · 이만큼 진행이 없으면 그냥 시작
const LD_TIPS = ['저장 칸은 3개입니다. 타이틀에서 다른 용사로 바꿔 이어할 수 있습니다.', '단축키는 설정의 「단축키」 탭에서 바꿀 수 있습니다.', '마우스 오른쪽 단추로 걷고, Shift 를 함께 누르면 달립니다.', '필요 없는 장비는 분해하면 강화 재료가 됩니다.', '미니맵 이정표를 켜 두면 다음 퀘스트 장소를 쉽게 찾을 수 있습니다.', '화면의 창과 칸은 「UI 위치 옮기기」로 마음대로 놓을 수 있습니다.', '연대기 석판에서는 지나온 회차로 언제든 돌아갈 수 있습니다.', '게임은 자동으로 저장됩니다. 메뉴에서 직접 저장할 수도 있습니다.'];
function ldWatch(im) { im.addEventListener('error', () => { im._try = (im._try || 0) + 1; if (im._try > 2) { im._bad = true; return; } setTimeout(() => { im.src = im.src; }, 350 * im._try); }); }   // artImg 가 새 그림마다 부름
function ldReady(im) { return im._bad || (im.complete && im.naturalWidth > 0 && !im._dec); }
function ldLater(fn) { LD.q.push(fn); }   // fn → 그림. 화면이 다 열린 뒤(load) 뒤에서 차례로
window.addEventListener('load', () => { LD.open = true; ldPump(); });
function ldPump() {
  while (LD.open && !LD.on && LD.busy < LD_BG && LD.qi < LD.q.length) {
    const im = LD.q[LD.qi++](); if (!im || ldReady(im)) continue; LD.busy++;
    const end = () => { if (im._ldEnd) return; if (!ldReady(im) && !im.naturalWidth) return; im._ldEnd = true; LD.busy--; ldPump(); };
    im.addEventListener('load', end); im.addEventListener('error', () => setTimeout(end, 0));
  }
}
// 로딩 창: 아직 못 받은 그림이 있으면 열고 true. done 은 다 받은 뒤 (이미 다 있으면 바로)
function ldGate(title, ims, done, big) {
  ims = [...new Set(ims.filter(Boolean))]; const now = performance.now();
  for (const im of big || []) if (im && im.decode && !im._decOk) { im._dec = true; const ok = () => { im._dec = false; im._decOk = true; }; const go = () => im.decode().then(ok, ok); if (im.complete && im.naturalWidth) go(); else { im.addEventListener('load', go, { once: true }); } }   // 큰 맵 그림은 풀어 두기까지
  if (ims.every(ldReady)) { if (LD.on) ldFinish(); else ldHide(); if (done) done(); return false; }
  const fresh = !LD.on; LD.on = true; LD.ims = ims; LD.total = ims.length; LD.done = done; LD.last = now; LD.lastN = -1; LD.shown = 0; if (fresh) LD.t0 = now;
  const el = $('#loading'); el.classList.remove('out'); el.classList.add('show'); $('#ldT').textContent = title; if (fresh) { LD.tip = Math.floor(Math.random() * LD_TIPS.length); $('#ldTip').textContent = LD_TIPS[LD.tip]; }
  clearInterval(LD.timer); LD.timer = setInterval(ldTick, 50); ldTick(); return true;
}
function ldTick() {
  const now = performance.now(), n = LD.ims.filter(ldReady).length; if (n !== LD.lastN) { LD.lastN = n; LD.last = now; }
  const stall = now - LD.last > LD_STALL, p = LD.total ? n / LD.total : 1; LD.shown = Math.max(LD.shown, p);
  $('#ldBar i').style.width = (LD.shown * 100).toFixed(1) + '%'; $('#ldPct').textContent = Math.floor(LD.shown * 100) + '%'; $('#ldN').textContent = `그림 ${n} / ${LD.total}`;
  if ((n >= LD.total && now - LD.t0 >= LD_MIN) || stall) { const bad = LD.ims.filter(im => im._bad || !im.naturalWidth).length; ldFinish(); if (LD.done) LD.done(); if (bad) toast(`그림 ${bad}개를 불러오지 못했습니다. 데이터 파일이 게임과 같은 폴더에 있는지 확인해 주세요.`, 'warn', 6000); }
}
function ldFinish() { clearInterval(LD.timer); LD.on = false; ldHide(); const A = LD.after; LD.after = []; for (const f of A) f(); ldPump(); }
function ldHide() { const el = $('#loading'); if (!el.classList.contains('show')) return; el.classList.add('out'); setTimeout(() => { if (!LD.on) el.classList.remove('show', 'out'); }, 350); }
// 불러오는 동안에는 게임 키를 받지 않음
for (const n of ['keydown', 'keypress']) window.addEventListener(n, e => { if (LD.on) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

function ldMobIms(ak) { const out = [], h = ak + '_'; for (const k in MOB_ART) if (k.startsWith(h) && !k.endsWith('_base')) out.push(mobImg(k)); return out; }
function ldMobWarm(m) { const ak = mobArtKey(m); if (LD.warm.has(ak)) return; LD.warm.add(ak); ldMobIms(ak); }   // 싸움 중에 새로 나온 몬스터: 순서를 기다리지 않고 바로
function ldHeroIms(cls, g) {   // 지금 직업 그림 + 없는 동작을 빌려 오는 1차 직업 그림
  g = g === 'f' ? 'f' : 'm'; const c = classLine(cls).find(q => q !== 'beginner' && HERO_ART[q + '_' + g + '_idle_front']) || jobRoot(cls), S = [...new Set([c, jobRoot(cls)])].map(q => q + '_' + g + '_'), out = [];
  for (const k in HERO_ART) if (S.some(h => k.startsWith(h))) out.push(heroImg(k)); return out;
}
function ldMap(m) {   // loadMap 끝에서
  const ims = [], big = []; if (m.art) { const im = artImg(m.art.img || 'town'); ims.push(im); big.push(im); }
  for (const o of m.objs || []) if (o.b && o.b.key) ims.push(artImg(o.b.key));
  for (const n of m.npcs) { if (n.art && n.art.key) ims.push(artImg(n.art.key)); if (MOB_ART['npc_' + n.id + '_base']) ims.push(...ldMobIms('npc_' + n.id)); }
  const K = new Set(G.mobs.map(mobArtKey)); for (const s of m.spawns.concat(m.uniques)) { const d = MONSTERS[s.type]; if (d) K.add(d.art || s.type); } for (const a of G.allies) K.add(mobArtKey(a));
  for (const ak of K) { LD.warm.add(ak); ims.push(...ldMobIms(ak)); }
  ims.push(...ldHeroIms(P.cls, P.gender)); LD.cls = P.cls;
  ldGate(m.name, ims, () => { if (G.map === m) { UI.mapName(m.name); UI.drawMinimapBase(); } }, big);
}
function ldTitle() {   // 켤 때: 타이틀 · 캐릭터 생성 · 선택 창 그림
  const ims = ['create_bg', 'select_bg', 'loading_bg', 'ui/bar_hp', 'ui/bar_hp_fill', 'ui/bar_mp', 'ui/bar_mp_fill', ...['inv', 'stat', 'skill', 'quest', 'craft', 'cash', 'menu'].map(k => 'ui/mb_' + k), ...['gear', 'save', 'export', 'load', 'set', 'move', 'mute', 'sound', 'tube', 'asgard', 'help', 'title', 'trash'].map(k => 'ui/mi_' + k)].map(k => artImg('media/' + k + '.webp')); for (const k in CREATE_ART) ims.push(heroImg('create_' + k));
  for (const s of slotList()) if (s && !s.broken) { const c = CLASSES[s.cls] ? s.cls : 'greatsword', g = s.gender === 'f' ? 'f' : 'm'; for (const q of classLine(c)) if (HERO_ART[q + '_' + g + '_idle_front']) { ims.push(heroImg(q + '_' + g + '_idle_front')); break; } }
  ldGate('영웅 연대기', ims);
}
