// v0.69 메인 화면 영상 두 개를 번갈아: 파프니르전(title_loop) → 검정으로 어두워짐 → 발키리 · 마법사(title_loop2) 밝아지며 시작 → 끝나면 어두워지고 다시 파프니르전.
// 어두워짐 · 밝아짐은 ui.js 의 tvFadeTick(영상 시간으로 계산)이 그대로 함. 영상은 늘 음소거 — 메인 화면 음악(#bgm)은 따로 돌아 끊기지 않음.
const TV_LIST = ['media/title_loop.webm', 'media/title_loop2.webm'];
let tvIdx = 0;
{ const v = document.getElementById('tVid');
  if (v) {
    v.loop = false; v.removeAttribute('loop'); v.muted = true;
    v.addEventListener('ended', () => {
      tvIdx = (tvIdx + 1) % TV_LIST.length;
      v.src = TV_LIST[tvIdx]; v.muted = true;
      if (document.getElementById('title').style.display !== 'none') { const p = v.play(); if (p && p.catch) p.catch(() => { }); }
    });
    // 다음 영상을 미리 받아 둠 (넘어갈 때 검정 화면이 길어지지 않게)
    const pre = document.createElement('link'); pre.rel = 'preload'; pre.as = 'video'; pre.href = TV_LIST[1]; document.head.appendChild(pre);
  }
}
