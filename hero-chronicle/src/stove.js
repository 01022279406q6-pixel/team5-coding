// ===== v1.24 스토브 연결 (exe 의 stove_sdk.go 와 짝) — 유료 팩 소유권 · 이용 시간 알림 =====
// 스토브 판 exe 만 stovePoll · stoveShop 을 넣어 준다. 다른 판에서는 아무 일도 하지 않음.
let stShops = [], stBusy = false;
async function stPoll(again) {
  if (stBusy || typeof window.stovePoll !== 'function') return; stBusy = true;
  try {
    const s = await window.stovePoll(!!again), before = (window.STOVE_OWNED || []).join(); stShops = s.shops || [];
    if (s.ready) { window.STOVE_OWNED = s.owned || []; if (window.STOVE_OWNED.join() !== before) stChanged(before.split(',')); stSeen = true; }
    (s.notices || []).forEach(stNotice);
  } catch (e) { } finally { stBusy = false; }
}
function stChanged(before) {
  const add = window.STOVE_OWNED.filter(id => !before.includes(id) && COS_PACKS[id]);
  if (P && stSeen && add.length) toast(add.map(id => COS_PACKS[id].n).join(' · ') + '을 쓸 수 있습니다', 'good', 4000);
  if (P) UI.renderPanel();
}
let stSeen = false;
// 과몰입 방지 · 게임시간선택제: 스토브가 보낸 글을 정해진 시간만큼 보여 준다. end 면 저장하고 게임을 끝낸다
function stNotice(n) {
  const d = document.createElement('div'); d.className = 'stnote' + (n.end ? ' end' : ''); const b = document.createElement('div'); b.textContent = n.text || '게임 이용 시간이 끝났습니다.'; d.append(b);
  const sec = Math.max(n.end ? 10 : 3, n.sec || 0);
  if (n.end) {
    let left = false; const bye = () => { if (left) return; left = true; if (P) saveGame(); if (typeof window.appQuit === 'function') window.appQuit(); };
    const ok = document.createElement('button'); ok.className = 'btn big'; ok.textContent = '저장하고 게임 끝내기'; ok.onclick = bye; d.append(ok); setTimeout(bye, sec * 1000);
    if (P) saveGame();
  } else setTimeout(() => d.remove(), sec * 1000);
  document.body.append(d);
}
if (typeof window.stovePoll === 'function') { stPoll(); setInterval(stPoll, 3000); addEventListener('focus', () => stPoll(true)); }
