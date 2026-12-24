// ---------- v0.60 나이트메어 (3번째 루프) N-1 바탕 ----------
// 향후계획서 4-5 · 4-7, docs/나이트메어_보스기획안.md 공통 규칙.
// 엘리트 변이 7종 · 악몽의 정수 · 변이 각인(대장간) · 보스방 HP 기억(10분) · 피의 달 필터(render.js drawBloodTint)
// 스토리(대사 · 메인 퀘스트 바뀜 · 티르 · 계약 스킬)는 N-2 · N-3 에서. 지금은 노말 글을 그대로 쓴다.
function isNightmare() { return !!(P && P.mode === 'nightmare'); }
// 하드 보스 기믹 25종 · 공통 규칙은 하드 이상 회차에서 모두 켜짐 (하드 전용 이야기는 isHard() 그대로)
function hardRules() { return !!(P && isLoopAtLeast('hard')); }

const NM_MUT = {
  fire:   { ic: '🔥', name: '불붙은',   col: '#ff7a2e', desc: '주변 1.6칸 안에 있으면 1초마다 최대 HP 1.5% 화상' },
  frost:  { ic: '❄',  name: '서리',     col: '#8fd8ff', desc: '맞으면 2초 동안 이동 속도 −35%' },
  bolt:   { ic: '⚡', name: '번개 사슬', col: '#ffe45a', desc: '5초마다 발밑에 번개 — 최대 HP 12%' },
  ward:   { ic: '🛡', name: '수호',     col: '#6aa8ff', desc: '반지름 4칸 안 다른 몬스터가 받는 피해 −40%' },
  undead: { ic: '💀', name: '망자의',   col: '#c9d3bd', desc: '쓰러지면 2초 뒤 한 번 HP 40%로 다시 일어남' },
  blink:  { ic: '🌀', name: '순간이동', col: '#c08bff', desc: '6초마다, 멀리 있으면 내 옆으로 순간이동' },
  thread: { ic: '🧵', name: '실 묶인',  col: '#ffd166', desc: '금빛 실로 묶인 몬스터가 살아 있고 8칸 안이면 받는 피해 −50%' },
};
const NM_MUT_KEYS = Object.keys(NM_MUT);
const NM_FIRE_R = 1.6, NM_FIRE_DMG = 0.015, NM_FROST_SLOW = 0.35, NM_FROST_T = 2, NM_BOLT_CD = 5, NM_BOLT_DMG = 0.12, NM_BOLT_WARN = 0.9;
const NM_WARD_R = 4, NM_WARD_CUT = 0.4, NM_UNDEAD_T = 2, NM_UNDEAD_HP = 0.4, NM_BLINK_CD = 6, NM_THREAD_R = 8, NM_THREAD_CUT = 0.5;
const NM_ESS_RATE = 0.4, NM_ENGR_NEED = 5, NM_ENGR_TAKEN = 0.2, NM_ENGR_DEAL = 0.15, NM_KEEP_MS = 10 * 60 * 1000;
LOOT.nm_essence = { name: '악몽의 정수', icon: '🌑', price: 0, mat: true, desc: `나이트메어 회차의 변이 엘리트가 떨어뜨린다. 대장간에서 「변이 각인」에 ${NM_ENGR_NEED}개 쓴다.` };

function nmOn() { return isLoopAtLeast('nightmare') && G.map && !G.map.inf && !G.map.asgard; }
// 몬스터가 생길 때: 나이트메어 이상 회차의 스토리 엘리트에 변이 1개
function nmSpawn(mob) {
  if (!mob.elite || !P || !nmOn() || mob.d.as || mob.d.still || mob.d.clone || mob.d.core) return;
  mob.nmMut = NM_MUT_KEYS[Math.floor(Math.random() * NM_MUT_KEYS.length)];
  mob.nmT = rand(1.5, 3); mob.nmAcc = 0;
}
function nmThreadMate(m) {
  if (m.nmMate && !m.nmMate.dead && G.mobs.includes(m.nmMate)) return m.nmMate;
  let best = null, bd = 1e9;
  for (const o of G.mobs) { if (o === m || o.dead || o.d.still || o.hidden) continue; const d = Math.hypot(o.x - m.x, o.y - m.y); if (d < bd) { bd = d; best = o; } }
  return (m.nmMate = best && bd < NM_THREAD_R ? best : null);
}
function nmMobTick(m, dt) {
  const k = m.nmMut; if (!k || m.dead || m.hidden || PS.dead || !P) return;
  const dist = Math.hypot(PS.x - m.x, PS.y - m.y);
  if (k === 'fire') {
    m.nmAcc += dt; if (m.nmAcc >= 1) { m.nmAcc = 0; if (dist < NM_FIRE_R && !PS.god) { trueHurt(P.d.maxHp * NM_FIRE_DMG * nmTakenMul('fire'), '#ff9a4d'); } }
  } else if (k === 'bolt') {
    if (!m.aggro || dist > 12) return; m.nmT -= dt; if (m.nmT > 0) return; m.nmT = NM_BOLT_CD;
    tele({ tk: 'gimmick', shape: 'circle', x: PS.x, y: PS.y, r: 1.3, delay: NM_BOLT_WARN, dmg: 0, nmBolt: true, onHit: t => {
      sfx('zap'); addPx('zap', t.x, t.y, { sc: 1.2 });
      if (!PS.dead && !PS.god && Math.hypot(PS.x - t.x, PS.y - t.y) <= t.r + 0.2 && !(PS.dashT > 0)) trueHurt(P.d.maxHp * NM_BOLT_DMG * nmTakenMul('bolt'), '#ffe45a');
    } });
  } else if (k === 'blink') {
    if (!m.aggro) return; m.nmT -= dt; if (m.nmT > 0) return; m.nmT = NM_BLINK_CD;
    if (dist > 3 && dist < 14) { const [x, y] = randomFloor(G.map, PS.x, PS.y, 1.6); addPx('poof', m.x, m.y, { sc: 1 }); m.x = x; m.y = y; addPx('poof', x, y, { sc: 1 }); sfx('teleport'); m.atkCd = Math.max(m.atkCd || 0, 0.6); }
  } else if (k === 'thread') { if (Math.random() < dt) nmThreadMate(m); }
}
// 몬스터가 받는 피해 배수 (수호 · 실 묶인 · 변이 각인)
function nmDmgMul(mob) {
  if (!P || !nmOn()) return 1;
  let k = 1;
  if (mob.nmMut === 'thread') { const o = nmThreadMate(mob); if (o && !o.dead && Math.hypot(o.x - mob.x, o.y - mob.y) < NM_THREAD_R) k *= 1 - NM_THREAD_CUT; }
  for (const o of G.mobs) if (o !== mob && o.nmMut === 'ward' && !o.dead && !o.hidden && Math.hypot(o.x - mob.x, o.y - mob.y) < NM_WARD_R) { k *= 1 - NM_WARD_CUT; break; }
  if (mob.nmMut && nmEngraved(mob.nmMut)) k *= 1 + NM_ENGR_DEAL;
  k *= nmKnotMul(mob);   // v0.61 오딘의 실
  k *= nmPatMul(mob);   // v0.62 새 패턴 (발할라 전사 · 파프니르 바위)
  return k;
}
// 내가 받는 피해: 각인한 변이 −20% · 서리에 맞으면 느려짐
function nmTakenMul(k) { return k && nmEngraved(k) ? 1 - NM_ENGR_TAKEN : 1; }
function nmTaken(dmg, src) {
  if (nmOn()) dmg = Math.round(dmg * nmBrandMul());   // v0.62 에이린 「맹세의 낙인」
  const k = src && src.nmMut; if (!k) return dmg;
  if (k === 'frost' && !ccImmune('status')) { PS.status = { k: 'slow', t: NM_FROST_T, max: NM_FROST_T, v: NM_FROST_SLOW, name: '서리' }; }
  return Math.max(1, Math.round(dmg * nmTakenMul(k)));
}
// 망자의: 처음 쓰러질 때 2초 누웠다가 HP 40%로 일어남 (그동안 무적 · 표적 아님) → true 면 killMob 을 멈춤
function nmUndead(mob) {
  if (mob.nmMut !== 'undead' || mob.nmRose) return false;
  mob.nmRose = true; mob.dead = false; mob.hp = 1; mob.hidden = true; mob.nmDown = NM_UNDEAD_T;
  addText(mob.x, mob.y - 0.6, '💀 …아직이다', NM_MUT.undead.col);
  G.delayed.push({ t: NM_UNDEAD_T, fn: () => { if (!G.mobs.includes(mob) || mob.dead) return; mob.hidden = false; mob.nmDown = 0; mob.hp = Math.round(mob.maxHp * NM_UNDEAD_HP); addPx('poof', mob.x, mob.y, { sc: 1.3 }); sfx('summon'); } });
  return true;
}
// 처치 보상: 변이 엘리트 정수 40% · 나이트메어 네임드 · 보스 2~3개
function nmKill(mob) {
  if (!P || !isLoopAtLeast('nightmare') || !G.map || G.map.inf || mob.infBoss || mob.d.as) return;
  let n = 0;
  if (mob.nmMut && Math.random() < NM_ESS_RATE) n = 1;
  if ((mob.d.boss || mob.d.named) && !mob.d.clone) n = 2 + (Math.random() < 0.5 ? 1 : 0);
  if (n) dropAt(mob.x, mob.y, { kind: 'loot', id: 'nm_essence', n });
  if (mob.d.boss || mob.d.named) nmForget(G.map.id, mob.type);
}

// ---------- 보스방 HP 기억 (쓰러진 뒤 10분 안에 다시 들어오면 그 HP로) ----------
function nmDied() {
  if (!P || !isLoopAtLeast('nightmare') || !G.map || !G.map.bossRoom || G.map.inf || G.map.asgard) return;
  const keep = {};
  for (const m of G.mobs) if (!m.dead && (m.d.boss || m.d.named) && !m.d.clone && m.hp < m.maxHp) keep[m.type] = m.hp / m.maxHp;
  nmPairDeadKeep(keep);   // v0.61 협공: 쓰러진 쪽은 쓰러진 채로
  P.nmKeep = P.nmKeep || {};
  if (Object.keys(keep).length) P.nmKeep[G.map.id] = { at: Date.now(), hp: keep };
}
function nmForget(mapId, type) { const K = P.nmKeep && P.nmKeep[mapId]; if (K && K.hp) { delete K.hp[type]; if (!Object.keys(K.hp).length) delete P.nmKeep[mapId]; } }
function nmMapEnter(m) {
  nmRoomSetup(m);   // v0.61 오딘의 실 · 협공
  if (!P || !P.nmKeep) return; const K = P.nmKeep[m.id]; if (!K) return;
  if (!isLoopAtLeast('nightmare') || Date.now() - K.at > NM_KEEP_MS) { delete P.nmKeep[m.id]; return; }
  let any = false;
  for (const mob of G.mobs) { const r = K.hp[mob.type]; if (r == null || mob.dead) continue; if (r === 0) { nmPairRestoreDead(mob); any = true; continue; } mob.hp = Math.max(1, Math.round(mob.maxHp * r)); any = true; }
  if (any) setTimeout(() => toast(`🌑 상처는 그대로다 — 보스가 남은 HP로 기다리고 있다 (${Math.ceil((NM_KEEP_MS - (Date.now() - K.at)) / 60000)}분 안)`, 'warn', 3600), 900);
}

// ---------- 변이 각인 (대장간) ----------
function nmEngraved(k) { if (!P || !P.equip) return false; for (const sl of SLOTS) { const it = P.equip[sl]; if (it && it.nmEngr === k) return true; } return false; }
function nmEngrGold() { return Math.max(1, P.lv) * 2000; }
function nmEngrave(slot, k) {
  const it = P.equip[slot]; if (!it || !NM_MUT[k]) return false;
  const g = nmEngrGold();
  if (!P.cheat && bagCount('nm_essence') < NM_ENGR_NEED) { toast(`악몽의 정수가 부족합니다 (${bagCount('nm_essence')}/${NM_ENGR_NEED})`, 'warn'); sfx('nope'); return false; }
  if (!P.cheat && P.gold < g) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return false; }
  if (!P.cheat) { removeStack('nm_essence', NM_ENGR_NEED); P.gold -= g; }
  it.nmEngr = k; recalc(); saveGame(); sfx('enh_ok');
  toast(`🌑 변이 각인: ${esc(it.name)} — ${NM_MUT[k].ic} ${NM_MUT[k].name} 몬스터에게 받는 피해 −20% · 주는 피해 +15%`, 'good', 4200);
  return true;
}
function nmEngrTag(it) { const M = it && it.nmEngr && NM_MUT[it.nmEngr]; return M ? `<div style="color:${M.col}">🌑 변이 각인 — ${M.ic} ${M.name}: 받는 피해 −20% · 주는 피해 +15%</div>` : ''; }
function nmOpenEngrave(slot) {
  if (!P) return;
  const sl = slot || SLOTS.find(s => P.equip[s]);
  const tabs = SLOTS.filter(s => P.equip[s]).map(s => `<span class="btn ${s === sl ? 'gold' : ''}" style="display:inline-block;margin:2px" onclick="nmOpenEngrave('${s}')">${SLOT_NAMES[s] || s}</span>`).join(' ');
  const it = sl && P.equip[sl];
  const rows = NM_MUT_KEYS.map(k => { const M = NM_MUT[k], cur = it && it.nmEngr === k, own = nmEngraved(k) && !cur;
    return `<div class="qbox" style="display:flex;align-items:center;gap:8px"><span style="font-size:20px">${M.ic}</span><div style="flex:1"><b style="color:${M.col}">${M.name}</b> <span class="sd">${M.desc}</span>${own ? '<br><span class="sd">다른 장비에 이미 새김 (겹치지 않음)</span>' : ''}</div>${cur ? '<b>새김</b>' : `<span class="btn" style="display:inline-block" onclick="if(nmEngrave('${sl}','${k}'))nmOpenEngrave('${sl}')">새기기</span>`}</div>`; }).join('');
  UI.dialog('🌑 변이 각인', `장착한 장비 하나에 변이 하나를 새긴다 — 그 변이 몬스터에게 <b>받는 피해 −20% · 주는 피해 +15%</b>. 다시 새기면 덮어쓴다.<br>
    비용: 악몽의 정수 <b>${NM_ENGR_NEED}</b>개 (가진 것 ${bagCount('nm_essence')}) · 골드 <b>${nmEngrGold().toLocaleString()}</b><div style="margin:6px 0">${tabs || '장착한 장비가 없습니다'}</div>
    ${it ? `<div class="sd" style="margin-bottom:4px">${rarName(it.rarity, esc(it.name))}${it.nmEngr ? ` — 지금: ${NM_MUT[it.nmEngr].ic} ${NM_MUT[it.nmEngr].name}` : ''}</div>${rows}` : ''}`, [{ label: '닫기', fn: () => UI.closeModal() }]);
}

// ---------- 그리기 (render.js 가 부름) ----------
function nmDrawFloor() {
  if (!P || !G.map || !G.mobs) return;
  ctx.save();
  for (const m of G.mobs) {
    if (!m.nmMut || m.dead) continue; const M = NM_MUT[m.nmMut];
    if (m.hidden) { if (m.nmDown > 0) { screenTransform(); const [x, y] = W2S(m.x, m.y); ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(G.time * 8); ctx.fillText('💀', x, y - 10); ctx.globalAlpha = 1; } continue; }
    if (m.nmMut === 'ward' || m.nmMut === 'fire') {   // 바닥 평면 좌표(월드 1칸 = 1)
      worldTransform(); const r = m.nmMut === 'ward' ? NM_WARD_R : NM_FIRE_R;
      ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, 6.283);
      if (m.nmMut === 'fire') { ctx.globalAlpha = 0.2 + 0.06 * Math.sin(G.time * 6); ctx.fillStyle = M.col; ctx.fill(); }
      else { ctx.globalAlpha = 0.45 + 0.15 * Math.sin(G.time * 3); ctx.strokeStyle = M.col; ctx.lineWidth = 0.07; ctx.stroke(); }
      ctx.globalAlpha = 1;
    } else if (m.nmMut === 'thread' && m.nmMate && !m.nmMate.dead) {
      screenTransform(); const [x, y] = W2S(m.x, m.y), [x2, y2] = W2S(m.nmMate.x, m.nmMate.y);
      ctx.globalAlpha = 0.75; ctx.strokeStyle = M.col; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.quadraticCurveTo((x + x2) / 2, Math.min(y, y2) - 60, x2, y2 - 24); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
  }
  ctx.restore(); screenTransform();
}
function nmMutTag(m) { const M = m.nmMut && NM_MUT[m.nmMut]; return M ? M.ic + ' ' + M.name + ' ' : ''; }
