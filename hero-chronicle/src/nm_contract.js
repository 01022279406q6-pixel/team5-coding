// ========== v0.63 나이트메어 N-3 「계약」 (기획 1-7 계약 게이지 · 7장 계약 스킬 3 + 공명) ==========
// 계약 게이지: 3칸(칸마다 100) · 나이트메어(이상) 스토리 보스방 · 네임드방에서만 · 방을 나가거나 쓰러지면 0
//   보스 · 네임드에게 최대 HP 1% 피해마다 +2.5 (협공 짝은 절반) · 실 매듭 셋을 모두 끊으면 +40 · 협공 회복을 막으면 +20 · 하드 기믹 성공 +15 (nmcAdd)
//   신화 발크누트(엠블럼): 게이지 +25% · 계약 효과 시간 +2초
// 계약 스킬 (Ctrl+1 · 2 · 3 — 스킬 바 위 계약 칸을 눌러도 됨) · 같은 계약은 지속 중 다시 못 씀 · 공용 재사용 1초
//   1 흐룽니르 「돌 심장의 계약」 1칸 · 흰 방패(최대 HP 35%) · 방패가 남은 동안 방어 +40% · 12초 · 끝날 때 남은 방패 ×3 을 가장 가까운 보스에게 (보스 최대 HP 4%까지)
//   2 니드호그 「망각의 계약」 2칸 · 공격 +40% · 12초 · 새로 시작한 큰 기믹 하나를 잊게 함(경고 1초 뒤 사라짐 · 한 번)
//   3 마왕 헬 「망자의 계약」 2칸 · 공격 · 방어 +25% · 방패 20% · 15초 · 쓰러질 때 한 번 HP 40%로 일어남(계약 끝)
//   흰 방패는 합쳐 최대 HP 55%까지 · 공명: 계약이 겹치면 둘 다 효과 +20% (방패는 시작할 때 ×1.2 한 번)
// 해금: P.flags.nmc_stone (n_c6) · nmc_oblivion (n_f6) · nmc_dead (n_g7) — 회차를 가리지 않는 깃발이라 헬 회차에서도 그대로
// v0.63 N-4 밸런스: 피해로 차는 양 4 → 2.5 (보스 HP 1%당), 협공 짝은 둘을 합쳐 한 보스 몫(NMC_PAIR_DMG 0.5) — 보스전 한 번에 계약 2~3번 (docs/나이트메어_밸런스.md)
const NMC_CELL = 100, NMC_MAX = 300, NMC_PER_PCT = 2.5, NMC_PAIR_DMG = 0.5, NMC_KNOTS = 40, NMC_PAIR = 20, NMC_GIM = 15, NMC_SHIELD_CAP = 0.55, NMC_RES = 0.2, NMC_GCD = 1;
const NMC = {
  stone:    { n: 1, key: 1, cost: 1, dur: 12, name: '돌 심장의 계약', who: '서리 거인 흐룽니르', face: 'hrungnir_2', ic: '🪨', icon: 'sk_contract_stone', col: '#cfd8e6', flag: 'nmc_stone', q: 'n_c6', shield: 0.35, def: 0.4,
    desc: '흰 방패(최대 HP 35%) · 방패가 남은 동안 방어 +40% · 12초. 끝날 때 남은 방패의 3배를 가장 가까운 보스에게 되돌려 준다.' },
  oblivion: { n: 2, key: 2, cost: 2, dur: 12, name: '망각의 계약', who: '니드호그', face: 'nidhogg_rest', ic: '🌫️', icon: 'sk_contract_oblivion', col: '#b48cff', flag: 'nmc_oblivion', q: 'n_f6', atk: 0.4,
    desc: '공격 +40% · 12초. 그동안 보스가 새로 꺼낸 큰 기믹 하나를 잊게 한다.' },
  dead:     { n: 3, key: 3, cost: 2, dur: 15, name: '망자의 계약', who: '마왕 헬', face: 'hel_2', ic: '💀', icon: 'sk_contract_dead', col: '#ffd84d', flag: 'nmc_dead', q: 'n_g7', atk: 0.25, def: 0.25, shield: 0.2, defy: 0.4,
    desc: '공격 · 방어 +25% · 흰 방패(최대 HP 20%) · 15초. 그동안 쓰러지면 한 번 HP 40%로 일어난다.' },
};
const NMC_IDS = ['stone', 'oblivion', 'dead'];
// v0.68 헬 (헬_기획안 1-10): 칸 · 상한 · 피해 몫(1%당 2.5%)은 같음 · 되감기 경고 3초 동안 준 피해 몫 ×2 는 hell_boss.js 의 nmcDmg 감싸기(한 곳)가 함
//   기믹 몫은 하드 기믹 성공 +15%(nmcGimmick)만 — 매듭 셋 +40 · 이어진 실 +20 은 헬에서 받지 않음(장치 자체가 나이트메어만이지만 한 번 더 막음)
//   쓸 수 있는 곳: 헬 스토리 보스방 · 네임드방 + 헬 회차의 아스가르드 보스 · 네임드방 (하드 · 나이트메어의 아스가르드는 그대로 안 됨)
//   Ctrl+4 프레이야는 H5-3
function nmcHell() { return !!(P && P.mode === 'hell'); }
function nmcAsRoom() { return nmcHell() && !!G.map && !!G.map.asgard && !G.map.showroom && G.mobs.some(o => o.asBoss && !o.dead && !o.d.still && !o.d.noHit); }
if (typeof ICON_ART !== 'undefined') for (const k of ['sk_contract_stone', 'sk_contract_oblivion', 'sk_contract_dead', 'nm_threadpiece']) ICON_ART.add(k);

function nmcHas(id) { return !!(P && P.flags && P.flags[NMC[id].flag]); }
function nmcAny() { return NMC_IDS.some(nmcHas); }
function nmcLoopOk() { return !!(P && isLoopAtLeast('nightmare')); }
function nmcVal() { return typeof hasMyth === 'function' && hasMyth('valknut'); }
// 게이지가 차는 방: 나이트메어(이상) 스토리의 보스 · 네임드가 살아 있는 방
function nmcRoom() { return nmcLoopOk() && ((typeof nmStory === 'function' && nmStory() && G.mobs.some(o => nmBossy(o) || (o.nmcBoss && !o.dead))) || nmcAsRoom()); }
function nmcState() { if (!G.nmc) G.nmc = { g: 0, cd: 0, act: {}, sh: 0, fx: [], seenK: 0, seenP: 0, first: false }; return G.nmc; }
function nmcReset() { const S = nmcState(); for (const id in S.act) nmcEnd(id, true); S.g = 0; S.act = {}; S.sh = 0; S.cd = 0; S.seenK = 0; S.seenP = 0; S.ring = 0; }
function nmcAdd(v) {   // 하드 기믹 성공 등 바깥에서도 부름 (게이지 단위: 1칸 = 100)
  if (!nmcAny() || !nmcRoom()) return; const S = nmcState(); const before = S.g;
  S.g = Math.min(NMC_MAX, S.g + v * (nmcVal() ? 1.25 : 1));
  if (Math.floor(S.g / NMC_CELL) > Math.floor(before / NMC_CELL)) {
    nmSfx('contract_ready', 'buff');
    if (!P.flags.nmc_firstCell) { P.flags.nmc_firstCell = true; toast('🤝 계약의 힘이 차올랐다', 'good', 2600); }
  }
}
function nmcGimmick() { nmcAdd(NMC_GIM); }
// damageMob 이 부름: 보스 · 네임드에게 준 피해
function nmcDmg(mob, dmg) {
  if (!mob || !(mob.d.boss || mob.d.named || mob.nmcBoss) || mob.d.still || !mob.maxHp) return;
  nmcAdd(dmg / mob.maxHp * 100 * NMC_PER_PCT * (mob.nmPairMob ? NMC_PAIR_DMG : 1));
}
function nmcBonus(id) { const S = nmcState(), A = S.act[id]; return A && A.res ? 1 + NMC_RES : 1; }
// 공격 · 방어 배율 (damageMob · hurtPlayer)
function nmcAtkMul() { const S = G.nmc; if (!S) return 1; let v = 0; for (const id in S.act) v += (NMC[id].atk || 0) * nmcBonus(id); return 1 + v; }
function nmcDefMul() { const S = G.nmc; if (!S) return 1; let v = 0; for (const id in S.act) { const C = NMC[id]; if (!C.def) continue; if (id === 'stone' && !(S.sh > 0)) continue; v += C.def * nmcBonus(id); } return 1 + v; }
// 흰 방패가 먼저 받음 (hurtPlayer · trueHurt)
function nmcAbsorb(dmg) {
  const S = G.nmc; if (!S || !(S.sh > 0) || dmg <= 0) return dmg;
  const ab = Math.min(S.sh, dmg); S.sh -= ab; addText(PS.x, PS.y - 0.4, '흰 방패 -' + Math.round(ab), '#ffffff');
  if (S.sh <= 0.5) { S.sh = 0; nmSfx('whiteshield_break', 'guard'); addPx('poof', PS.x, PS.y, { sc: 1 }); }
  return dmg - ab;
}
// die() 가 맨 앞에서 부름: 망자의 계약이면 한 번 일어남 → true
function nmcDefy() {
  const S = G.nmc; if (!S || !S.act.dead || S.act.dead.used) return false;
  S.act.dead.used = true; P.hp = Math.max(1, Math.round(P.d.maxHp * NMC.dead.defy)); PS.dead = false;
  G.shake = Math.max(G.shake, 8); nmSfx('contract_dead', 'heal'); addPx('buff', PS.x, PS.y, { h: 20 });
  toast(faceTag('hel_2') + '마왕 헬: "아직이다. 내 계약자는 그렇게 쉽게 내 나라로 오지 않는다."', 'boss', 3200);
  nmcEnd('dead'); return true;
}
// 망각의 계약: 보스가 큰 기믹을 시작할 때 부름 → true 면 그 기믹은 1초 뒤 사라짐 (한 번)
function nmcForget(label) {
  const S = G.nmc; const A = S && S.act.oblivion; if (!A || A.forgot) return false;
  A.forgot = true;
  setTimeout(() => { if (G.nmc === S) { toast(faceTag('nidhogg_rest') + '🌫️ 니드호그의 안개가 ' + (label ? '「' + label + '」을(를) ' : '그 기억을 ') + '삼켰다', 'good', 2600); nmSfx('contract_oblivion', 'magic'); } }, 1000);
  return true;
}
// tele() 가 부름: 큰 장판(준비 2초 이상 · 큰 피해)이면 1초 뒤 지움
function nmcTele(t) {
  if (!t || !(t.delay >= 2) || !G.nmc || !G.nmc.act.oblivion || G.nmc.act.oblivion.forgot) return;
  if (!(t.dmg > 0 && P && t.dmg >= P.d.maxHp * 0.25) && !t.nmBig) return;
  if (!G.mobs.some(o => (o.d.boss || o.d.named) && !o.dead)) return;
  if (!nmcForget()) return;
  const all = G.tele.filter(q => q !== t && Math.abs(q.max - t.max) < 0.05 && q.t > q.max - 0.05);   // 같은 때 나온 장판 묶음
  G.delayed.push({ t: 1, fn: () => { for (const q of [t].concat(all)) { q.dmg = 0; q.onHit = null; q.t = Math.min(q.t, 0.0001); q.forgot = true; } } });
}

function nmcCan(id) {
  const S = nmcState(), C = NMC[id];
  if (!nmcHas(id)) return '아직 맺지 않은 계약이다';
  if (!nmcLoopOk()) return '계약은 나이트메어 · 헬 회차에서만 쓸 수 있다';
  if (S.act[id]) return '이미 계약이 이어지는 중이다';
  if (S.cd > 0) return null;   // 조용히 무시
  if (S.g < C.cost * NMC_CELL) return `계약 게이지가 모자라다 (${C.cost}칸)`;
  if (!nmcRoom()) return '보스 · 네임드와 싸울 때만 계약의 힘이 닿는다';
  return '';
}
function nmcUse(id) {
  if (!P || PS.dead || !G.running) return; const why = nmcCan(id);
  if (why === null) return; if (why) { toast('🤝 ' + why, 'warn', 1800); sfx('nope'); return; }
  const S = nmcState(), C = NMC[id]; S.g -= C.cost * NMC_CELL; S.cd = NMC_GCD;
  const res = Object.keys(S.act).length > 0; const dur = C.dur + (nmcVal() ? 2 : 0);
  S.act[id] = { t: dur, max: dur, res };
  if (res) { for (const k in S.act) S.act[k].res = true; S.ring = 1.2; nmSfx('contract_ready', 'levelup'); toast('🤝 공명 — 두 계약이 함께 울린다', 'good', 2200); }
  if (C.shield) { S.sh = Math.min(P.d.maxHp * NMC_SHIELD_CAP, (S.sh || 0) + P.d.maxHp * C.shield * (res ? 1 + NMC_RES : 1)); if (id === 'stone') S.act[id].sh0 = S.sh; }
  S.fx.push({ id, t: 0 });
  nmSfx('contract_' + id, 'buff'); G.shake = Math.max(G.shake, 4); addPx('buff', PS.x, PS.y, { h: 20 });
  addText(PS.x, PS.y - 1.1, C.ic + ' ' + C.name, C.col, true);
  nmcHellLine(id);
  UI.hud();
}
// v0.68 헬: 계약을 쓸 때 그 계약 동료가 보스방에 있으면 한 줄 (스크립트_헬 5-5 · 8-5)
function nmcHellLine(id) {
  if (!nmcHell() || !G.map || G.map.asgard) return;
  const has = t => G.mobs.some(o => o.type === t && !o.dead);
  if (id === 'stone' && has('hrungnir')) setTimeout(() => toast(faceTag('hrungnir_2') + '흐룽니르: 「내 심장이 나를 막는구나. 하하! 좋다!」', 'boss', 2600), 500);
  if (id === 'oblivion' && has('runeFetter')) setTimeout(() => toast(faceTag('nidhogg') + '니드호그 (묶인 채): 「묶여 있어도 숨은 쉰다!」', 'boss', 2600), 500);
}
function nmcEnd(id, quiet) {
  const S = G.nmc; if (!S || !S.act[id]) return; const A = S.act[id]; delete S.act[id];
  if (id === 'stone' && !quiet) {   // 남은 방패 ×3 → 가장 가까운 보스
    const left = S.sh || 0; let tg = null, best = 1e9;
    for (const o of G.mobs) if (!o.dead && (o.d.boss || o.d.named || o.nmcBoss) && !o.d.still && !o.d.noHit) { const d = Math.hypot(o.x - PS.x, o.y - PS.y); if (d < best) { best = d; tg = o; } }
    if (left > 1 && tg) {
      const v = Math.max(1, Math.round(Math.min(left * 3, tg.maxHp * 0.04))); tg.hp -= v; tg.flash = 0.2; addText(tg.x, tg.y, '' + v, '#ffffff', true);
      addPx('crit', tg.x, tg.y, { h: 34 * tg.size }); G.shake = Math.max(G.shake, 6); nmSfx('whiteshield_break', 'boom'); if (tg.hp <= 0 && !tg.dead) killMob(tg);
    }
    S.sh = 0;
  }
  if (!Object.keys(S.act).length) S.sh = 0;
  if (!Object.keys(S.act).some(k => S.act[k].res)) S.ring = 0;
}
function nmcTick(dt) {
  const S = G.nmc; if (!S) return;
  if (S.cd > 0) S.cd -= dt; if (S.ring > 0) S.ring = Math.max(0.3, S.ring - dt);
  for (const id in S.act) { const A = S.act[id]; A.t -= dt; if (A.t <= 0) nmcEnd(id); }
  if (id0(S.act).length && Object.keys(S.act).filter(k => S.act[k].res).length < 2) { for (const k in S.act) S.act[k].res = false; S.ring = 0; }
  S.fx = S.fx.filter(f => (f.t += dt) < 1);
  // 매듭 셋을 모두 끊었을 때 · 협공 회복을 막았을 때 (nm_coop 의 횟수를 지켜봄)
  const K = G.nmKnots, R = G.nmPair;
  if (K && (K.saves || 0) > S.seenK) { S.seenK = K.saves; if (!nmcHell()) nmcAdd(NMC_KNOTS); }
  if (R && (R.saves || 0) > S.seenP) { S.seenP = R.saves; if (!nmcHell()) nmcAdd(NMC_PAIR); }
  if (!nmcRoom() && S.g > 0 && !G.mobs.some(o => (o.d.boss || o.d.named) && !o.dead)) S.g = 0;
}
function id0(o) { return Object.keys(o); }
// 처음 보스방에서 계약 게이지를 볼 때 (스크립트 1-6)
function nmcRoomEnter() {
  if (!nmcAny() || !nmcLoopOk() || P.flags.nmc_intro) return;
  setTimeout(() => { if (!nmcRoom() || P.flags.nmc_intro) return; P.flags.nmc_intro = true;
    UI.face = null; UI.dialog('🤝 계약', '보스와 마주 서자 가슴 안쪽에서 돌 심장 하나가 쿵 하고 울린다. 흐룽니르와 맺은 계약이다.<div class="qbox">🤝 <b>계약 게이지</b> — 싸움 속에서 차오른다. <b>Ctrl+1 · 2 · 3</b></div>', [{ label: '확인', fn: () => UI.closeModal() }]); }, 1200);
}

// ---------- 키 (Ctrl+1 · 2 · 3) — 브라우저 탭 전환보다 먼저 가로챔 ----------
window.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || !/^Digit[123]$/.test(e.code)) return;
  if (!P || !G.running || !nmcAny()) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (UI.modal || e.repeat) return;
  nmcUse(NMC_IDS[+e.code.slice(5) - 1]);
}, true);

// ---------- 화면: 스킬 바 위 계약 칸 · HP 막대의 흰 방패 ----------
function nmcHudEl() {
  let el = document.getElementById('nmcHud');
  if (!el) { el = document.createElement('div'); el.id = 'nmcHud'; el.className = 'hud'; (document.getElementById('hud') || document.body).appendChild(el); }
  return el;
}
function nmcHudTick() {
  const show = P && nmcAny() && nmcLoopOk() && G.map && !G.map.inf && (!G.map.asgard || nmcHell());   // v0.68: 헬 회차는 아스가르드에서도
  const el = nmcHudEl(); if (!show) { if (el.style.display !== 'none') el.style.display = 'none'; nmcShieldBar(0); return; }
  el.style.display = 'flex'; const S = nmcState(), room = nmcRoom();
  let cells = ''; for (let i = 0; i < 3; i++) { const f = Math.max(0, Math.min(1, (S.g - i * NMC_CELL) / NMC_CELL)); cells += `<div class="nmcCell${f >= 1 ? ' full' : ''}"><div style="width:${(f * 100).toFixed(1)}%"></div></div>`; }
  let slots = '';
  for (const id of NMC_IDS) {
    const C = NMC[id], has = nmcHas(id), A = S.act[id], ok = has && !A && S.g >= C.cost * NMC_CELL && room;
    slots += `<div class="nmcSlot${has ? '' : ' lock'}${ok ? ' ready' : ''}${A ? ' on' : ''}${A && A.res ? ' res' : ''}" title="${has ? `Ctrl+${C.key} ${C.who} 「${C.name}」 (${C.cost}칸) — ${C.desc}` : '🔒 아직 맺지 않은 계약'}" onclick="nmcUse('${id}')">`
      + (has ? `<img src="media/faces/${C.face}.webp" alt="" onerror="this.style.display='none'">` : '<span class="lk">🔒</span>')
      + `<span class="k">Ctrl+${C.key}</span><span class="c">${'◆'.repeat(C.cost)}</span>${A ? `<div class="t" style="height:${(100 * A.t / A.max).toFixed(0)}%"></div>` : ''}</div>`;
  }
  const ring = S.ring > 0 ? '<div class="nmcRing"></div>' : '';
  const h = `<div class="nmcCells">${cells}</div><div class="nmcSlots">${slots}${ring}</div>`;
  if (el._h !== h) { el.innerHTML = h; el._h = h; }
  nmcShieldBar(S.sh || 0);
}
function nmcShieldBar(v) {
  const bar = document.querySelector('#vitals .bar.hp') || (document.getElementById('hpFill') || {}).parentNode; if (!bar || !bar.appendChild) return;
  let s = document.getElementById('hpShield'); if (!s) { s = document.createElement('div'); s.id = 'hpShield'; bar.insertBefore(s, bar.children[1] || null); }
  const w = v > 0 && P ? Math.min(100, 100 * v / P.d.maxHp) : 0; const ws = w.toFixed(1) + '%'; if (s.style.width !== ws) s.style.width = ws;
}
// 계약을 쓴 순간 동료의 모습이 1초 캐릭터 위에 (render.js 가 부름)
function nmcDrawTop() {
  const S = G.nmc; if (!S || !S.fx.length || !P) return;
  const [sx, sy] = W2S(PS.x, PS.y);
  for (const f of S.fx) {
    const C = NMC[f.id], k = f.t, a = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
    ctx.save(); ctx.globalAlpha = Math.max(0, a) * 0.85;
    const art = { stone: 'hrungnir', oblivion: 'nidhogg', dead: 'hel' }[f.id];
    const dummy = { d: { art }, type: art, face: 0.8, anim: G.time, wind: 0, atkT: 0, x: PS.x, y: PS.y, size: 1.6, _lx: PS.x, _ly: PS.y };
    ctx.translate(0, -40 - k * 30);
    let drawn = false; try { drawn = drawMobSprite(dummy, sx, sy, 1.6, dummy.d); } catch (e) { drawn = false; }
    if (!drawn) { ctx.fillStyle = C.col; ctx.font = '900 46px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(C.ic, sx, sy - 60); }
    ctx.restore();
  }
  if (S.sh > 0) { ctx.save(); ctx.globalAlpha = 0.25 + 0.1 * Math.sin(G.time * 6); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx, sy - 26, 26, 34, 0, 0, 7); ctx.stroke(); ctx.restore(); }
}
