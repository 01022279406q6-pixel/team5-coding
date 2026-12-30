// ===== v1.20 크레딧 (타이틀 CREDITS · 게임 메뉴 「크레딧」) =====
// 만든 사람 이름은 CR_MAKER 한 곳. 출처는 docs/출시_사용조건_목록.md 와 맞출 것
const CR_MAKER = ['Mir Jong (미르종)', 'Mir Jong Project'];
const CREDITS = [
  ['기획 · 제작', CR_MAKER],
  ['그림 · 타이틀 영상', ['Google Gemini']],
  ['음악', ['Google Gemini', 'Suno (일부 곡)']],
  ['효과음', ['ElevenLabs', 'Pixabay']],
  ['스킬 이펙트', ['pixelfx — © 2026 Patch, Hugo Duprez (MIT)', 'hollow-crown — © 2026 rehan-remade (MIT)']],
  ['글꼴', ['Cinzel — © 2020 The Cinzel Project Authors (SIL OFL 1.1)']],
  ['오픈소스', ['go-webview2 — © 2020 John Chadwick, © 2017 Serge Zaitsev (MIT)', 'go-winloader — © 2021 John Chadwick (ISC)', 'Go — © 2009 The Go Authors (BSD 3-Clause)', 'WebView2 Loader — © Microsoft Corporation (BSD 3-Clause)']],
];
let crRun = 0, crY = 0, crLast = 0;
function creditsHtml() {
  const sup = cosOwned('sup') ? `<section><h3>함께해 주신 분</h3>${P ? `<p class="crs">${esc(P.name)}</p>` : ''}<p>서포터 팩으로 이 연대기를 응원해 주셔서 감사합니다.</p></section>` : '';
  return `<img src="media/ui/title_logo.webp" alt="영웅 연대기">` + CREDITS.map(([h, L]) => `<section><h3>${h}</h3>${L.map(t => `<p>${esc(t)}</p>`).join('')}</section>`).join('') + sup
    + `<section class="crn"><p>이 게임의 그림 · 영상 · 음악 · 효과음은 생성형 AI 도구를 사용해 만들고,<br>제작자가 고르고 다듬어 게임에 넣었습니다.</p><p>라이선스 전문은 게임 폴더의 「오픈소스_고지.txt」에 있습니다.</p></section><section class="cre"><p>플레이해 주셔서 감사합니다.</p></section>`;
}
function creditsOn() { return $('#credits').classList.contains('show'); }
function openCredits() {
  const el = $('#credits'); sfx('click'); Input.keys = {}; $('#crRoll').innerHTML = creditsHtml(); el.classList.add('show'); el.scrollTop = 0; crY = 0; crLast = 0; const id = ++crRun;
  const step = now => { if (id !== crRun || !creditsOn()) return; if (crLast) { if (Math.abs(el.scrollTop - crY) > 3) crY = el.scrollTop; crY += Math.min(0.1, (now - crLast) / 1000) * 42; el.scrollTop = crY; crY = Math.min(crY, el.scrollHeight - el.clientHeight); } crLast = now; requestAnimationFrame(step); };   // 저절로 올라감 · 휠로 움직이면 그 자리부터
  requestAnimationFrame(step);
}
function closeCredits() { crRun++; $('#credits').classList.remove('show'); sfx('click'); }
window.addEventListener('keydown', e => { if (!creditsOn()) return; if (e.code === 'Escape' || e.code === 'Enter') closeCredits(); e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true });
$('#mCred').onclick = openCredits; $('#crX').onclick = closeCredits;
