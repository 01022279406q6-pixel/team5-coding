// ===== 영웅 연대기 — 이모지 → 원화 아이콘 (v1.10) =====
// 창 · 대화 · 로그 · 설정에 글자로 적힌 이모지를 그려진 아이콘으로 바꿔 보여 줌. 글은 그대로 두고 화면에 붙는 순간에만 바꾸므로 새 글에도 저절로 적용.
// 그림: media/ui/em_*.webp (art/cut_ui_v110.py) + 이미 있는 아이템 · 메뉴 아이콘. 표에 없는 이모지는 글자 그대로.
const EMO = (() => {
  const e = {}, put = (dir, s) => s.trim().split(/\s+/).forEach(x => { const [k, f] = x.split('='); for (const c of Array.from(k)) e[c] = 'media/' + dir + f + '.webp'; });
  put('ui/em_', '🛒🏪=shop 🔨⚒🛠=anvil 🔥=forge 🔒=lock 🔓=unlock ⇅=sort 🔧💥💨=salvage 🎲=dice 🎯=target 🎵=note 🔔=bell 🛡=buff 🖱✋=cursor ⌨=key 🧭=compass 🎟=ticket 🔎🔍📏=zoom 🗓📅=calendar ↺=undo ❗=quest ✔✅=check 💫💀☠=fallen 🏆=trophy 🌟=star2 🌠=star3 💬=talk 🏕=camp 🌀=swirl 🌈=bridge 🧠=mind ⚠=warn 🔁🔄♻⏪=loop ⚔🗡🏹🪓=power 📦🎁=box 🤝=talk 🏅🎖🥇🥈🥉🎉=trophy 🗺=compass 🏷=ticket 🔀=loop 🪦💔=fallen 📯📣=bell 👁=zoom');
  put('ui/', '⭐=jp_star ⚙=mi_gear ❔❓=mi_help 🏠=mi_title 🗑🧹=mi_trash 🔊=mi_sound 🔇=mi_mute 🧪=mi_tube 🖥=mi_move 💾=mi_save 🎒=mb_inv 🍲=mb_craft ⌛⏳=hourglass_0');
  put('icons/', '💰=gold 💎=stone 🔩=shard ✨=dust 🧵=infspool 🪢🧶🪡🔗=infthread ❤💚💖=hp_m 🧩=infrag 🤖=infauto 📜=recall 📘📖=jobscroll 📕=pbook ⚗=elixir ⚡=rune_shock ❄=rune_frost 💧=th_dew 🌫=as_niflheim 🏔=as_jotunheim ⚓=as_vanaheim 🎀=ribbon 👑=crown');
  return e;
})();
const EMO_RE = new RegExp('(' + Object.keys(EMO).join('|') + ')\\uFE0F?', 'gu');
function emImg(src) { const i = document.createElement('img'); i.className = 'em'; i.src = src; i.alt = ''; i.draggable = false; return i; }
function emIc(k) { return `<img class="em" src="media/ui/em_${k}.webp" alt="" draggable="false">`; }
function emoText(n) {   // 글자 노드 하나
  const t = n.nodeValue; EMO_RE.lastIndex = 0; if (!t || !EMO_RE.test(t)) return; const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(p.nodeName)) return;
  const f = document.createDocumentFragment(); let i = 0; EMO_RE.lastIndex = 0; for (let m; (m = EMO_RE.exec(t));) { if (m.index > i) f.appendChild(document.createTextNode(t.slice(i, m.index))); f.appendChild(emImg(EMO[m[1]])); i = m.index + m[0].length; }
  if (i < t.length) f.appendChild(document.createTextNode(t.slice(i))); p.replaceChild(f, n);
}
function emoWalk(r) {
  if (r.nodeType === 3) return emoText(r); if (r.nodeType !== 1) return;
  const w = document.createTreeWalker(r, 4), L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(emoText);
}
(() => { if (typeof document === 'undefined' || !document.body || typeof MutationObserver === 'undefined') return; emoWalk(document.body);
  new MutationObserver(R => { for (const r of R) { if (r.type === 'characterData') emoText(r.target); else r.addedNodes.forEach(n => { if (n.isConnected) emoWalk(n); }); } }).observe(document.body, { childList: true, subtree: true, characterData: true }); })();
