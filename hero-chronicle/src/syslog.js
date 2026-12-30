// ══ v1.07 시스템 로그: 획득 · 경험치 · 골드 · 퀘스트 · 상태 알림을 화면 왼쪽에 쌓아 둠 (대사 · 보스 경고는 가운데 그대로) ══
const SLOG_MAX = 200, SLOG = { n: 0, xp: 0, gold: null, who: null, last: null, stick: true };
function slogTalk(t) { return /[:：]\s*["“「]/.test(t); }   // 이름: "대사"
function slogFight() { return G.mobs && G.mobs.some(m => !m.dead && m.aggro && m.d && (m.d.boss || m.d.named)); }
// 알림 하나를 어디에 보일지: 로그에 적고, 가운데에도 띄워야 하면 true
function slogRoute(html, kind) {
  if (!G.running || !P) return true;
  const e = document.createElement('div'); e.innerHTML = html; const t = e.textContent.trim();
  if (slogTalk(t)) return true; if (kind === 'boss') { if (/^★/.test(t)) slogAdd(html, 'good'); return true; }
  slogAdd(html, kind || '');
  return kind === 'warn' || kind !== 'item' && (!!UI.modal || UI.opens.length > 0 || slogFight());   // 못 한 까닭 · 창이 로그를 가릴 때 · 보스전 중에는 가운데에도
}
function slogAdd(html, kind) {
  const b = $('#slogBody'), L = SLOG.last;
  if (L && L.isConnected && L._h === html && L._k === kind) { L._n++; L.lastChild.textContent = ' ×' + L._n; }
  else { const d = document.createElement('div'); d.className = 'sl ' + kind; d.innerHTML = html + '<i></i>'; d._h = html; d._k = kind; d._n = 1; b.appendChild(d); SLOG.last = d; while (b.children.length > SLOG_MAX) b.removeChild(b.firstChild); }
  if (SET.logFold) { SLOG.n++; slogBadge(); } else if (SLOG.stick) b.scrollTop = b.scrollHeight;
}
function slogBadge() { const e = $('#slogNew'); e.textContent = SLOG.n > 99 ? '99+' : SLOG.n; e.style.display = SET.logFold && SLOG.n ? '' : 'none'; }
function slogFold(v) {
  SET.logFold = v; if (!v) SLOG.n = 0; $('#sysLog').classList.toggle('fold', !!v); slogBadge();
  const b = $('#slogBtn'); b.textContent = v ? '≫' : '≪'; b.title = v ? '로그 펼치기' : '로그 접기'; if (!v) { SLOG.stick = true; $('#slogBody').scrollTop = 1e9; }
}
// 경험치 · 골드는 1초 동안 모아서 한 줄로
function slogXp(n) { SLOG.xp += n; }
function slogTick() {
  if (!G.running || !P || LD.on) return; if (SLOG.who !== P) { SLOG.who = P; SLOG.gold = P.gold; }
  if (SLOG.xp > 0) { slogAdd(`경험치를 <b class="slx">${nCom(Math.round(SLOG.xp))}</b> 획득했습니다.`, 'gain'); SLOG.xp = 0; }
  const d = Math.round(P.gold - SLOG.gold); SLOG.gold = P.gold; if (d && !P.cheat) slogAdd(`골드를 <b class="slg">${nCom(Math.abs(d))}</b> ${d > 0 ? '획득' : '사용'}했습니다.`, 'gain');
}
setInterval(slogTick, 1000);
$('#slogBtn').onclick = e => { slogFold(!SET.logFold); saveSettings(); sfx('click'); e.currentTarget.blur(); };
// 로그 글 위의 클릭은 게임으로 지나가고, 휠만 로그를 넘김
window.addEventListener('wheel', e => {
  if (SET.logFold || !G.running || e.target.id !== 'game' && !$('#sysLog').contains(e.target)) return; const b = $('#slogBody'), r = b.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
  e.preventDefault(); e.stopPropagation(); b.scrollTop += Math.sign(e.deltaY) * 54; SLOG.stick = b.scrollTop + b.clientHeight >= b.scrollHeight - 6;
}, { capture: true, passive: false });
slogFold(!!SET.logFold);
