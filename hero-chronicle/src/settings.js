// ===== v1.15 설정 창 =====
// 창 크기는 늘 같고, 왼쪽에서 종류를 누르면 그 아래로 자세한 항목이 펼쳐진다. 새 설정은 SETS 에 한 줄 + 쪽(.spage[data-sp]) 하나를 넣으면 된다.
// 항목 = [쪽 이름, 보이는 이름, 설명, 기본값으로 되돌리기]. 쪽 이름이 「key:0」이면 쪽은 key, 뒤의 0 은 그 안에서 보여 줄 묶음
const stAuto = L => () => { if (!P) return false; const A = infAutoCfg(); for (const k of L) A[k] = Array.isArray(INF_AUTO_DEF[k]) ? INF_AUTO_DEF[k].slice() : INF_AUTO_DEF[k]; if (typeof IA !== 'undefined') IA.choice = null; saveGame(); if (UI.hud) UI.hud(); };
const SETS = [
  { i: '🔊', n: '소리', c: [['snd', '소리', '배경음악과 효과음의 크기를 정합니다.', () => { SET.bgm = 70; SET.sfx = 80; setMuted(false); }]] },
  { i: '🖥', n: '화면', c: [
    ['ui', 'UI 배치', '체력 막대 · 스킬 칸 · 미니맵 · 퀘스트 알림 · 메뉴 버튼 등을 원하는 곳으로 끌어다 놓을 수 있습니다.', () => { SET.ui = {}; SET.uiScale = 100; applyUiLayout(); }],
    ['fx', '스킬 이펙트', '스킬을 쓸 때 나오는 빛과 효과를 얼마나 진하게 보일지 정합니다.', () => { SET.fxAlpha = 100; }],
    ['cur', '마우스 커서', '「기본」은 게임 화면에서 작은 조준 원, 메뉴에서 일반 화살표를 씁니다.', () => { SET.cursor = 0; SET.cursorSize = 40; applyCursor(); }]] },
  { i: '🌐', n: '언어 · Language', c: [['lang', '언어 · Language', '게임에 나오는 모든 글의 언어를 고릅니다. 바꾸면 저장한 뒤 타이틀 화면부터 다시 시작합니다.']] },
  { i: '🧭', n: '게임 표시', c: [
    ['buff', '버프 표시', '체력 막대 위에 걸려 있는 버프의 크기와 중요도를 정합니다.', () => { SET.buffScale = 100; SET.buffPri = {}; if (P) renderBuffs(); }],
    ['wp', '이정표', '캐릭터 둘레에서 메인 퀘스트로 갈 곳을 가리키는 화살표입니다. 켜고 끄기는 오른쪽 퀘스트 알림에서 합니다.', () => { SET.wpIcon = WP_ICON_DEF; SET.wpSize = 1; }]] },
  { i: '⌨', n: '단축키', c: KB_ACTS.map(([g, L], i) => ['key:' + i, g + ' 키', '바꿀 칸을 누른 다음 새 키를 누르세요. 이미 쓰는 키를 고르면 두 칸의 키가 서로 바뀝니다.', () => { for (const [l] of L) if (SET.keys[l]) kbSet(l, l); kbRefresh(); }]) },
  { i: '🤖', n: '자동전투', c: [
    ['auto:sk', '스킬 사용', '무한 모드에서 자동전투가 어떤 스킬을 쓸지 칸마다 고릅니다.', stAuto(['sk'])],
    ['auto:pot', '자동 물약', '무한 모드에서 HP · MP 가 정한 만큼 줄면 물약을 저절로 마십니다.', stAuto(['potOn', 'hp', 'mp', 'potOrd', 'potElix'])],
    ['auto:act', '전투 · 줍기', '위험할 때와 가방이 찼을 때 어떻게 할지, 어떤 장비를 주울지 정합니다.', stAuto(['danger', 'pick', 'full'])],
    ['auto:isl', '섬 · 운명의 실', '다음 섬과 운명의 실을 고르는 순서를 정합니다.', stAuto(['isl', 'rest', 'fate'])]] },
  { i: '🎟', n: '쿠폰', c: [['coupon', '쿠폰', '쿠폰 번호를 입력하고 등록하세요. 대소문자는 가리지 않으며, 캐릭터마다 한 번 쓸 수 있습니다.']] },
];
let stTab = 'snd', stOpen = -1, stArm = 0;
const stGroup = t => SETS.findIndex(g => g.c.some(a => a[0] === t)), stItem = t => SETS[stGroup(t)].c.find(a => a[0] === t);
function stNav() {
  const cur = stGroup(stTab);
  $('#stNav').innerHTML = SETS.map((g, i) => {
    const one = g.c.length === 1, open = !one && stOpen === i;
    return `<button class="stg${i === cur ? ' on' : ''}${open ? ' open' : ''}" data-g="${i}" onclick="stPick(${i})"${one ? '' : ` aria-expanded="${open}"`}><span>${g.i} ${g.n}</span>${one ? '' : '<i></i>'}</button>`
      + (open ? `<div class="stsub">${g.c.map(a => `<button class="sti${a[0] === stTab ? ' on' : ''}" data-t="${a[0]}" onclick="sfx('click');setTab('${a[0]}')">${a[1]}</button>`).join('')}</div>` : '');
  }).join('');
}
function stPick(i) {   // 종류를 누름: 접혀 있으면 펼치고 첫 항목을 보여 줌, 펼쳐져 있으면 접음
  sfx('click'); const g = SETS[i];
  if (g.c.length > 1 && stOpen === i) { stOpen = -1; stNav(); return; }
  setTab(i === stGroup(stTab) ? stTab : g.c[0][0]);
}
function stSync() {   // 지금 쪽의 값을 다시 읽어 그림
  const [pg, sub] = stTab.split(':'); syncSettings(); syncUiSettings();
  if (pg === 'buff') syncBuffSettings(); if (pg === 'lang') { lgPick = null; $('#sLang').innerHTML = lgHtml(); } if (pg === 'cur') syncCursorSettings(); if (pg === 'wp') syncWpSettings(); if (pg === 'key') syncKeySettings(+sub); if (pg === 'auto') $('#sAutoPage').innerHTML = infAutoSettingsHtml(sub);
}
function setTab(t) {
  if (stGroup(t) < 0) t = (SETS.flatMap(g => g.c).find(a => a[0].split(':')[0] === t) || ['snd'])[0];   // 'key' → 'key:0'
  stTab = t; stOpen = stGroup(t); kbWait = null; $('#sKeyMsg').textContent = ''; stDisarm();
  const a = stItem(t), pg = t.split(':')[0]; stNav();
  document.querySelectorAll('.spage').forEach(p => p.style.display = p.dataset.sp === pg ? '' : 'none');
  $('#stTitle').textContent = a[1]; $('#stDesc').textContent = a[2]; $('#stReset').style.display = a[3] ? '' : 'none'; $('#stReset').disabled = pg === 'auto' && !P;
  stSync(); $('#stBody').scrollTop = 0;
}
function stReset() { const a = stItem(stTab); if (!a[3] || a[3]() === false) return; saveSettings(); stSync(); sfx('click'); toast(`「${a[1]}」 설정을 기본값으로 되돌렸습니다`, 'good'); }
function stDisarm() { clearTimeout(stArm); stArm = 0; const b = $('#stResetAll'); b.textContent = '전체 초기화'; b.classList.remove('arm'); }
function stResetAll() {   // 실수로 누르지 않게 두 번 눌러야 함
  const b = $('#stResetAll'); sfx('click');
  if (!stArm) { b.textContent = '한 번 더 누르면 초기화'; b.classList.add('arm'); stArm = setTimeout(stDisarm, 4000); return; }
  stDisarm(); for (const g of SETS) for (const a of g.c) if (a[3]) a[3](); saveSettings(); stSync(); toast('모든 설정을 기본값으로 되돌렸습니다', 'good');
}
function openSettings() { Input.keys = {}; setTab(stTab); $('#settings').classList.add('show'); }
function closeSettings() { kbWait = null; stDisarm(); $('#settings').classList.remove('show'); }
$('#stReset').onclick = stReset; $('#stResetAll').onclick = stResetAll;
$('#sClose').onclick = $('#stX').onclick = closeSettings; $('#mSet').onclick = openSettings;
