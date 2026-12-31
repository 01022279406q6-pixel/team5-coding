// ===== v1.22 언어 (한국어 · English · 繁體中文 · 简体中文 · 日本語) =====
// 소스는 그대로 한국어로 쓴다. 빌드할 때 tools/i18n/build.js 가 한글 문자열을 번호표(_k · _f)로 바꾸고, 번역은 tools/i18n/lang/*.json 에서 읽는다.
// 번역이 없는 글은 한국어로 나온다. lgRaw('…') 로 감싼 글은 번역하지 않는다. 언어를 바꾸면 저장한 뒤 화면을 새로 연다.
const LANGS = [
  ['ko', lgRaw('한국어'), lgRaw('저장하고 다시 시작')], ['en', 'English', 'Save and restart'], ['zh-TW', '繁體中文', '儲存並重新啟動'], ['zh-CN', '简体中文', '保存并重新启动'], ['ja', '日本語', '保存して再起動'],
];
const lgSp = LANG === 'ja' || LANG.startsWith('zh') ? '' : ' ';   // 낱말 사이 빈칸 (중국어 · 일본어는 붙여 씀)
function lgRaw(t) { return t; }
function lgJoin(a, b) { return lgSp ? a.trimEnd() + ' ' + b : a.trimEnd() + b; }
function lgStart(t) { return String(t).startsWith('시작의 '.trimEnd()); }
// --- 저장: 장비 이름 · 칭호 · 맵 이름은 늘 한국어로 저장하고, 불러올 때 지금 언어로 바꾼다 (언어를 오가도 저장이 상하지 않음)
const LG_SAVE_KEYS = new Set(['name', 'title', 'mapName']);
let lgR = null, lgF = null;
function lgDict(back) {
  if (!lgR) { lgR = new Map(); lgF = new Map(); _ko.forEach((k, i) => { const t = _k[i]; if (t == null) return; lgF.set(k.trim(), t.trim()); if (!lgR.has(t.trim())) lgR.set(t.trim(), k.trim()); }); }
  return back ? lgR : lgF;
}
function lgName(n, back) {   // back: 지금 언어 → 한국어, 아니면 한국어 → 지금 언어
  if (LANG === 'ko' || typeof n !== 'string' || !n) return n;
  const D = lgDict(back), hit = D.get(n.trim()); if (hit) return hit;
  const ti = _ko.indexOf(lgRaw('{0}의 엠블럼')), src = back ? _k[ti] : _ko[ti], dst = back ? _ko[ti] : _k[ti];
  if (src) { const [a, b] = src.split('{0}'); if (n.startsWith(a) && n.endsWith(b) && n.length > a.length + b.length) { const m = D.get(n.slice(a.length, n.length - b.length).trim()); if (m) return dst.replace('{0}', () => m); } }
  for (let i = n.length - 1; i > 0; i--) { const p = D.get(n.slice(0, i).trim()); if (!p) continue; const rest = lgName(n.slice(i).trim(), back); if (rest !== n.slice(i).trim()) return back ? p + ' ' + rest : lgJoin(p, rest); }
  return n;
}
function lgSave(o) { return LANG === 'ko' ? JSON.stringify(o) : JSON.stringify(o, function (k, v) { return typeof v === 'string' && LG_SAVE_KEYS.has(k) && !(this === o && k === 'name') ? lgName(v, true) : v; }); }
function lgLoad(o) {
  if (LANG === 'ko' || !o) return o;
  (function w(v, top) { if (!v || typeof v !== 'object') return; for (const k in v) { if (typeof v[k] === 'string') { if (LG_SAVE_KEYS.has(k) && !(top && k === 'name')) v[k] = lgName(v[k], false); } else w(v[k]); } })(o, true);
  return o;
}
const lgLogo = `media/ui/title_logo${LANG === 'ko' ? '' : '_' + LANG}.webp`;   // v1.23: 언어별 타이틀 로고 (타이틀 · 크레딧)
// --- 화면에 박혀 있는 글(index.template.html)
if (LANG !== 'ko') {
  document.querySelector('#tLogo img').src = lgLogo;
  document.documentElement.lang = LANG;
  const M = new Map(); for (const i of _hx) M.set(_ko[i], _k[i]);
  const tr = t => { const s = t.trim(), r = M.get(s); return r == null ? null : t.replace(s, () => r); };
  const W = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = W.nextNode(); n; n = W.nextNode()) {
    if (n.nodeType === 3) { if (/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) continue; const r = tr(n.nodeValue); if (r != null) n.nodeValue = r; }
    else for (const a of ['title', 'placeholder', 'alt', 'aria-label']) if (n.hasAttribute(a)) { const r = tr(n.getAttribute(a)); if (r != null) n.setAttribute(a, r); }
    if (n.dataset && n.dataset.kbt) { const [k, t] = n.dataset.kbt.split('|'), r = tr(t); if (r != null) n.dataset.kbt = k + '|' + r; }
  }
  // 글꼴: 게임이 쓰는 이름(Pretendard)을 그 언어의 윈도우 기본 글꼴로 바꿔 줌
  const F = { en: ['Segoe UI', 'Segoe UI Bold', 'Noto Sans'], 'zh-TW': ['Microsoft JhengHei UI', 'Microsoft JhengHei UI Bold', 'Noto Sans CJK TC'], 'zh-CN': ['Microsoft YaHei UI', 'Microsoft YaHei UI Bold', 'Noto Sans CJK SC'], ja: ['Yu Gothic UI', 'Yu Gothic UI Bold', 'Noto Sans CJK JP'] }[LANG];
  const st = document.createElement('style');
  st.textContent = `@font-face{font-family:Pretendard;font-weight:100 500;src:local("${F[0]}"),local("${F[0]} Regular"),local("${F[2]}")}@font-face{font-family:Pretendard;font-weight:600 900;src:local("${F[1]}"),local("${F[2]} Bold")}:root{--fnt:Pretendard,"${F[0]}","${F[0].replace(' UI', '')}","${F[2]}"}` + (lgSp ? '' : '#crInfo p,#ldTip,#slogBody{word-break:normal!important}');
  document.head.appendChild(st);
}
// --- 설정 창
let lgPick = null;
function lgHtml() {
  const c = lgPick || LANG;
  return `<div class="lgl">${LANGS.map(([k, n]) => `<button class="lgb${k === c ? ' on' : ''}" lang="${k}" data-l="${k}" onclick="lgChoose('${k}')"><b>${n}</b>${k === LANG ? '<i>✔</i>' : ''}</button>`).join('')}</div>`
    + (c !== LANG ? `<div class="lgo"><button class="btn" id="lgGo" lang="${c}" onclick="lgApply()">${LANGS.find(l => l[0] === c)[2]}</button></div>` : '');
}
function lgChoose(k) { lgPick = k; sfx('click'); $('#sLang').innerHTML = lgHtml(); }
function lgApply() {
  const k = lgPick; if (!k || k === LANG) return; if (P && G.running) saveGame();
  try { localStorage.setItem(LANG_KEY, k); } catch (e) { toast('언어를 바꾸지 못했습니다 — 저장 공간이 막혀 있습니다', 'warn', 3000); return; }
  saveLock = true; location.reload();
}
