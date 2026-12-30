// ===== 영웅 연대기 — 게임 코어 =====
const TW = 64, TH = 32, HW = 32, HH = 16;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
let CW = 0, CH = 0, DPR = 1;
function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); CW = window.innerWidth; CH = window.innerHeight; cv.width = CW * DPR; cv.height = CH * DPR; cv.style.width = CW + 'px'; cv.style.height = CH + 'px'; }
window.addEventListener('resize', resize); resize();

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return Math.abs(d); };
let UID = 1;

// ---------- 상태 ----------
const G = { allies: [], map: null, mobs: [], projs: [], fx: [], tele: [], drops: [], delayed: [], time: 0, cam: { x: 0, y: 0 }, running: false, shake: 0, bossTarget: null, portalLock: true };
let P = null; // 플레이어(저장 대상)
const PS = { x: 0, y: 0, face: 0, atkT: 0, swing: 0, walk: 0, moving: false, running: false, target: null, stuckT: 0, cds: {}, potCd: 0, dashCd: 0, dashT: 0, dashVx: 0, dashVy: 0, dashFrom: null, hurtT: 0, nextCrit: false, dead: false, regenT: 0 };

function newPlayer(name) {
  return {
    v: 1, name: name || '용사', gender: 'm', lv: 1, xp: 0, cls: 'beginner', ap: 0, sp: 1,
    stats: { str: 4, dex: 4, int: 4, luk: 4, hp: 0, mp: 0 },
    skills: { b_power: 1 }, equip: {}, bag: [], gold: 100,
    quests: {}, kills: {}, deco: {}, flags: {}, mapId: 'town', x: null, y: null, hp: 1, mp: 1, buffs: {}, deaths: 0, playTime: 0, autoAP: false,
  };
}

// ---------- 능력치 계산 ----------
// v0.30.1: 예전 저장의 「경험치 %」 옵션은 아직 그 장비에 없는 다른 옵션으로 바꾼다 (같은 등급 · 레벨 기준으로 값을 새로 굴림)
// v0.31: 옵션 등급 · 부위 전용 옵션 이전 — 예전 장비의 옵션에 등급(g)을 붙이고, 부위에 맞지 않는 치명타 · 공격 속도 옵션이나 두 번째 전용 옵션은 일반 옵션으로 바꾼다
function isSpecialItem(it) { return !!(it.grow || it.evStart || it.noEnh && it.rarity >= 3); }
function fixXpOpt(it) {
  if (!it.opts || it.optV === 2) return;
  const gDef = isSpecialItem(it) || it.rarity >= RAR_ANCIENT ? 3 : it.rarity >= RAR_RELIC ? 2 : it.rarity >= 4 ? 2 : it.rarity >= 3 ? 1 : 0;   // v0.58: 유물 2 · 고대 3 · 신화 3
  let hasSp = false;
  for (const o of it.opts) {
    if (o.g == null) o.g = gDef;
    const sp = SPECIAL_OPTS.find(q => q.k === o.k);
    if (sp && sp.slot === it.slot && !hasSp) { hasSp = true; o.sp = true; o.v = sp.v[o.g]; continue; }
    if (sp || o.k === 'xpP' || !OPT_POOL.some(q => q.k === o.k)) { const pool = OPT_POOL.filter(q => !it.opts.some(x => x.k === q.k)); const q = pool[Math.floor(Math.random() * pool.length)] || OPT_POOL[0]; o.k = q.k; delete o.sp; }
    const d = OPT_POOL.find(q => q.k === o.k); o.v = optVal(d, Math.max(1, it.lv), it.rarity, o.r || 1, o.g);
  }
  it.optV = 2;
}
// v0.58 등급 개편: 강화 상한 = RARITY[등급].enh (0~4 +14 · 유물 +16 · 고대 +20 · 신화 0 = 강화 불가). 특전 · 성장 장비는 +20
function isMythic(it) { return !!(it && it.rarity >= RAR_MYTHIC); }
function maxEnh(it) { if (isMythic(it)) return 0; if (P && P.cheat) return 999; if (isSpecialItem(it)) return 20; const R = RARITY[it.rarity]; return R && R.enh != null ? R.enh : 14; }   // v0.40: 제작자 모드는 강화 상한 없음 (신화는 제작자 모드에서도 불가)
// 특전 장비: 모든 옵션을 「고정」 등급으로
function setFixedGrade(it) { for (const o of it.opts) { o.g = 3; const sp = SPECIAL_OPTS.find(q => q.k === o.k); if (o.sp && sp) o.v = sp.v[3]; } it.growSynced = false; }
function rollGrade(rarity) { if (rarity >= RAR_MYTHIC) return 3;   // v0.58: 신화만 모두 고정 (유물 · 고대는 OPT_GRADE_ODDS)
  const od = OPT_GRADE_ODDS[rarity]; let r = Math.random(); for (let g = 0; g < 3; g++) { if (r < od[g]) return g; r -= od[g]; } return 0; }
function optVal(o, L, rarity, r, g) { const v = optValue(o, L, rarity, r) * OPT_GRADES[g || 0].mul; return o.pct ? Math.round(v * 10) / 10 : Math.round(v); }
// 옵션 굴리기: 희귀도 = 옵션 개수, 줄마다 등급을 굴리고, 부위 전용 옵션은 최대 1개
function rollOpts(slot, L, rarity) {
  const n = RARITY[rarity].opts; const opts = []; if (!n) return opts;
  const sps = SPECIAL_OPTS.filter(q => q.slot === slot);
  if (sps.length && (rarity >= RAR_MYTHIC || Math.random() < SPECIAL_CHANCE)) { const q = sps[Math.floor(Math.random() * sps.length)]; const g = rollGrade(rarity); opts.push({ k: q.k, v: q.v[g], g, sp: true }); }
  const pool = OPT_POOL.slice();
  while (opts.length < n && pool.length) { const o = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; const r = rand(0.7, 1.15); const g = rollGrade(rarity); opts.push({ k: o.k, v: optVal(o, L, rarity, r, g), r, g }); }
  return opts;
}
function itemStats(it) {
  if (it.kind === 'equip') { syncGrow(it); fixXpOpt(it); }
  const s = Object.assign({}, it.base);
  const m = 1 + it.enh * 0.06;
  for (const k in s) s[k] = Math.round(s[k] * m * 10) / 10;
  if (it.enh > 0) {
    if (it.slot === 'weapon') { if (s.atk) s.atk += Math.round(it.enh * (1 + it.lv * 0.15)); if (s.matk) s.matk += Math.round(it.enh * (1 + it.lv * 0.15)); }
    else if (s.def != null) s.def += Math.round(it.enh * (0.5 + it.lv * 0.05));
  }
  for (const o of it.opts) s[o.k] = (s[o.k] || 0) + o.v;
  return s;
}
// 제작자 실험용 치트: 이름이 '9406M' 이면 소지금 무한 · AP · SP 무제한 · 레벨 직접 지정 (v0.51.4: 스탯 99999 고정은 뺌 — 레벨 · AP로 직접 맞춤)
const CHEAT_NAME = '9406M', CHEAT_LV = 300, CHEAT_GOLD = 999999999;
// v0.40 제작자 모드 확장: 레벨은 왼쪽 위 레벨을 눌러 바꿈(P.cheatLv) · AP · SP 999+ · 모든 소비 아이템 999+ · 강화 제한 없음 · # 키 무적 · 쇼룸
const CHEAT_PTS = 999, CHEAT_CONS = 999;
function cheatFix() { // 바뀐 게 있으면 true
  if (!P || !P.cheat) return false; let ch = false;
  if (P.gold !== CHEAT_GOLD) P.gold = CHEAT_GOLD;
  const L = P.cheatLv || CHEAT_LV; if (P.lv !== L) { P.lv = L; P.xp = 0; ch = true; }
  if (!P.cheatStatFix) { P.cheatStatFix = true; if (Object.values(P.stats).some(v => v >= 99999)) { P.stats = { str: 4, dex: 4, int: 4, luk: 4, hp: 0, mp: 0 }; ch = true; } }   // v0.51.4: 한 번만 — 예전 99999 스탯 저장은 처음 값으로 되돌림 (AP 무제한이라 다시 찍으면 됨)
  if (P.ap < CHEAT_PTS) P.ap = CHEAT_PTS; if (P.sp < CHEAT_PTS) P.sp = CHEAT_PTS;
  const have = {}; for (const e of P.bag) if (e.kind === 'cons') have[e.id] = e;
  for (const id in CONSUMABLES) { const e = have[id]; if (!e) P.bag.push({ kind: 'cons', id, n: CHEAT_CONS }); else if (e.n < CHEAT_CONS) e.n = CHEAT_CONS; }   // 가방 칸 제한 없이 채움
  return ch;
}
function cheatNum(v) { return P && P.cheat ? '999+' : v; }
function cheatSetLv() {
  if (!P || !P.cheat) return;
  const ok = () => { const v = Math.round(+document.getElementById('cheatLvIn').value); if (!(v >= 1 && v <= CHEAT_LV)) { toast(`1 ~ ${CHEAT_LV} 사이로 입력하세요`, 'warn'); return; }
    P.cheatLv = v; cheatFix(); for (const s of SLOTS) if (P.equip[s]) P.equip[s].growSynced = false; for (const e of P.bag) if (e.kind === 'equip') e.growSynced = false;
    recalc(); P.hp = P.d.maxHp; P.mp = P.d.maxMp; UI.closeModal(); toast(`🛠 레벨을 Lv ${v}(으)로 바꿨습니다`, 'good'); UI.refresh(); saveGame(); };
  UI.dialog('🛠 제작자 모드 — 레벨 변경', `바꿀 레벨 (1 ~ ${CHEAT_LV})<br><input id="cheatLvIn" type="number" min="1" max="${CHEAT_LV}" value="${P.lv}" style="width:120px;font-size:18px;margin-top:8px">`,
    [{ label: '적용', fn: ok }, { label: '취소', fn: () => UI.closeModal() }]);
  setTimeout(() => { const el = document.getElementById('cheatLvIn'); if (el) { el.focus(); el.select(); el.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } }; } }, 30);
}
function toggleGod() { if (!P || !P.cheat) return; PS.god = !PS.god; toast(PS.god ? '🛡 무적 모드 ON — 피해를 입지 않습니다 (# 로 끄기)' : '무적 모드 OFF', PS.god ? 'good' : 'warn', 2200); sfx('click'); UI.hud(); }
// 쇼룸: 서막 최종 보스 맵(그롬의 진영)을 빌려 씀 · 몬스터 목록은 MONSTERS 에서 바로 만들어 새 몬스터가 생기면 자동으로 들어감
function enterShowroom() { if (!P || !P.cheat) return; UI.close(); loadMap('showroom'); setTimeout(() => UI.toggle('showroom', true), 300); }
function showroomSummon(type, n) {
  if (!P || !P.cheat || G.map.id !== 'showroom' || !MONSTERS[type]) return;
  for (let k = 0; k < (n || 1); k++) { const a = PS.face + (k - ((n || 1) - 1) / 2) * 0.5, r = MONSTERS[type].boss ? 4.5 : 3.2; let x = PS.x + Math.cos(a) * r, y = PS.y + Math.sin(a) * r; if (G.map.isBlocked(x, y)) [x, y] = randomFloor(G.map, PS.x, PS.y, 4);
    const mob = spawnMob(type, x, y, null, false); mob.unique = !!(MONSTERS[type].boss || MONSTERS[type].named); mob.aggro = true; mob.showroom = true; }
  sfx('summon'); toast(`🧪 ${MONSTERS[type].name} 소환${n > 1 ? ' ×' + n : ''}`, 'good', 1200);
}
function showroomClear() { if (G.map.id !== 'showroom') return; G.mobs = []; G.projs = []; G.tele = []; G.delayed = []; G.bossTarget = null; G.twinT = null; toast('🧹 소환한 몬스터를 모두 지웠습니다'); }
function recalc() {
  calcGearFx();   // v0.58: pfx 가 쓰는 장비 효과 합계를 먼저
  const c = CLASSES[P.cls]; const st = P.stats;
  const add = { str: 0, dex: 0, int: 0, luk: 0, hpMax: 0, mpMax: 0, atk: 0, matk: 0, def: 0, mdef: 0, atkP: 0, crit: 0, critDmg: 0, aspd: 0, mspd: 0, goldP: 0, pen: 0, bossDmg: 0, bossDef: 0, normDmg: 0, mpBack: 0 };
  for (const sl of SLOTS) { const it = P.equip[sl]; if (!it) continue; const s = itemStats(it); for (const k in s) add[k] = (add[k] || 0) + s[k]; }
  const STR = st.str + add.str, DEX = st.dex + add.dex, INT = st.int + add.int, LUK = st.luk + add.luk;
  const b = P.buffs; let atkP = add.atkP / 100, defP = 0, critAdd = 0, aspd = add.aspd / 100;
  for (const id in b) { const bf = SKILLS[id] && SKILLS[id].buff; if (!bf) continue; const lv = P.skills[id] || 1, jk = j3BuffMul(id); if (bf.atkP) atkP += (bf.atkP + (bf.atkPer || 0) * (lv - 1)) * jk; if (bf.defP) defP += bf.defP * jk; if (bf.critAdd) critAdd += bf.critAdd * jk; if (bf.aspd) aspd += bf.aspd + (bf.aspdPer ?? 0.02) * (lv - 1); }
  const d = {};
  d.STR = STR; d.DEX = DEX; d.INT = INT; d.LUK = LUK;
  d.maxHp = Math.round((c.hp + (P.lv - 1) * c.hpG + st.hp * 12 + add.hpMax) * (1 + pv('f_p_body') + pv('c_vigor') + pfx('hpP')));
  d.hpFull = d.maxHp; if (G.allies && G.allies.length) d.maxHp = Math.round(d.maxHp * (1 - ALLY_SHARE * G.allies.filter(a => !a.undead && !a.turret).length));   // v0.38 서먼: 정령 하나당 최대 HP 10%를 나눠 씀
  d.maxMp = Math.round((c.mp + (P.lv - 1) * c.mpG + st.mp * 8 + add.mpMax) * (1 + pv('m_p_flow') + pv('c_wisdom') + pfx('mpP')));
  d.atk = Math.round((add.atk + STR * 2 + 4) * (1 + atkP) * (1 + pv('gn_p_powder') + pfx('atkP')));
  d.matk = Math.round((add.matk + INT * 2 + 4) * (1 + atkP) * (1 + pv('m_p_focus') + pfx('matkP')));
  if (PS.vowT > 0) defP += 0.2;   // v0.38 나이트 기사의 맹세
  d.def = Math.round((add.def + STR) * (1 + defP + pv('w_p_iron') + pfx('defP')));
  d.mdef = Math.round((add.mdef + INT + add.def * 0.3) * (1 + defP));
  d.crit = Math.min(0.75, 0.05 + DEX * 0.0015 + add.crit / 100 + critAdd + pv('r_p_eagle') + pv('c_keen') + pfx('crit'));
  d.eva = Math.min(0.4, DEX * 0.001 + pv('a_p_shadow') + pfx('eva'));
  d.critDmg = 1.5 + LUK * 0.006 + add.critDmg / 100 + pv('a_p_vital') + pfx('critDmg');
  d.pen = Math.min(0.5, LUK * 0.001 + add.pen / 100);
  d.aspd = aspd + pv('f_p_flow') + pfx('aspd'); d.bossDmg = add.bossDmg / 100; d.bossDef = Math.min(0.9, add.bossDef / 100); d.normDmg = add.normDmg / 100; d.mpBack = add.mpBack / 100;
  d.mspd = add.mspd / 100 + pv('rg_p_wind') + pv('c_swift') + pfx('mspd'); d.goldP = add.goldP / 100;
  j3Recalc(d);   // v0.77 뱅가드 돌파
  d.power = c.type === 'mag' ? d.matk : d.atk;
  if (typeof infThreadVal === 'function') { d.maxHp = Math.round(d.maxHp * (1 + infThreadVal('hpP'))); d.crit = Math.min(0.75, d.crit + infThreadVal('crit')); d.aspd += infThreadVal('aspd'); d.mspd += infThreadVal('mspd'); }   // v0.57 무한: 운명의 실
  P.d = d;
  P.hp = Math.min(P.hp, d.maxHp); P.mp = Math.min(P.mp, d.maxMp);
}
const COMBAT_HOLD = 3;   // v0.36: 때리거나 맞은 뒤 이 시간(초) 동안 전투 상태
// ---------- v0.36 전투력 ----------
// 갓 만든 캐릭터(초보자 Lv1 · 연습용 목검 + 견습생 튜닉) = 1000. 공격(65%) · 생존(35%) 비중으로 기준 대비 배율을 곱한다.
//  공격 = 주 공격력 × 치명타 기댓값(확률 × (치명 피해-1)) × (1+공격 속도) × (1+방어 무시×0.6) × (1+보스·일반 추가 피해 평균) × 룬
//  생존 = 최대 HP × (1+(방어+마방)/2 ÷ 80) ÷ (1-회피) × (1+MP 보너스 최대 15%)  ·  이동 속도는 ×(1+이속×0.3)
function cpParts(d, rn, withPassive) {
  rn = rn || {};
  const pas = withPassive ? (pv('c_hunter') + pv('c_slayer')) / 2 : 0;
  const pow = d.power + (rn.fixed || 0) * (P ? P.lv : 1) * 6;
  const off = pow * (1 + Math.min(1, d.crit) * Math.max(0, d.critDmg - 1)) * (1 + d.aspd) * (1 + d.pen * 0.6) * (1 + (d.bossDmg + d.normDmg) / 2 + pas) * (1 + 0.06 * ((rn.burn || 0) + (rn.shock || 0)) + 0.03 * (rn.frost || 0));
  const ehp = d.maxHp * (1 + (d.def + d.mdef) / 2 / 80) / (1 - Math.min(0.9, d.eva)) * (1 + d.maxMp / (d.maxMp + 3000) * 0.15);
  return { off, ehp, util: 1 + d.mspd * 0.3 };
}
const CP_BASE = (() => { const b = cpParts({ power: 20, crit: 0.056, critDmg: 1.524, aspd: 0, pen: 0.004, bossDmg: 0, normDmg: 0, maxHp: 107, maxMp: 30, def: 8, mdef: 5, eva: 0.004, mspd: 0 }); return b; })();
function combatPower(d) {
  d = d || P.d; const c = cpParts(d, equippedRunes(), true);
  return Math.max(1, Math.round(1000 * Math.pow(c.off / CP_BASE.off, 0.65) * Math.pow(c.ehp / CP_BASE.ehp, 0.35) * c.util));
}
// 이 장비를 끼면 전투력이 얼마가 되는지 (실제 착용 상태는 건드리지 않음)
function cpIfEquip(it) {
  const sl = it.slot, old = P.equip[sl], d0 = P.d, hp = P.hp, mp = P.mp, gf = P.gearFx;
  P.equip[sl] = it; let v; try { recalc(); v = combatPower(); } finally { P.equip[sl] = old; P.d = d0; P.hp = hp; P.mp = mp; P.gearFx = gf; }
  return v;
}

// ---------- 아이템 생성 ----------
function tierName(lv) { let n = TIERS[0][1]; for (const [l, t] of TIERS) if (lv >= l) n = t; return n; }
function equipBase(slot, L, mul, wtype, ringKey) {
  const base = {};
  if (slot === 'weapon') {
    if (wtype === 'staff') { base.matk = Math.round((7 + L * 2.3) * mul); base.atk = Math.round((2 + L * 0.5) * mul); }
    else base.atk = Math.round((6 + L * 2.2) * mul * (wtype === 'dagger' ? 0.92 : wtype === 'knuckle' ? 0.96 : 1));
  }
  else if (slot === 'helm') base.def = Math.round((2 + L * 0.8) * mul);
  else if (slot === 'shoulder') { base.def = Math.round((1.5 + L * 0.6) * mul); base.hpMax = Math.round((3 + L * 1.5) * mul); }
  else if (slot === 'top') { base.def = Math.round((3 + L * 1.0) * mul); base.hpMax = Math.round((5 + L * 2) * mul); }
  else if (slot === 'bottom') base.def = Math.round((2 + L * 0.9) * mul);
  else if (slot === 'glove') { base.def = Math.round((1 + L * 0.4) * mul); base.atk = Math.round((1 + L * 0.3) * mul); }
  else if (slot === 'shoes') { base.def = Math.round((1.5 + L * 0.6) * mul); base.mspd = Math.round((1 + L * 0.04) * mul * 10) / 10; }   // v0.31 신발: 방어력 + 이동 속도 %
  else if (slot === 'neck') { base.hpMax = Math.round((10 + L * 4) * mul); base.mpMax = Math.round((5 + L * 2) * mul); }
  else if (slot === 'ring') { const k = ringKey || ['str', 'dex', 'int', 'luk'][Math.floor(Math.random() * 4)]; base[k] = Math.round((1 + L * 0.3) * mul); }
  else if (slot === 'earring') { base.matk = Math.round((2 + L * 0.6) * mul); base.mpMax = Math.round((4 + L * 1.5) * mul); }
  else if (slot === 'bracelet') { base.crit = Math.round((1 + L * 0.05) * mul * 10) / 10; base.atk = Math.round((1 + L * 0.25) * mul); }
  else if (slot === 'emblem') { const v = Math.round((1 + L * 0.2) * mul); base.str = v; base.dex = v; base.int = v; base.luk = v; }
  return base;
}
function optValue(o, L, rarity, r) { const v = o.base + o.per * L * r * (1 + rarity * 0.12); return o.pct ? Math.round(v * 10) / 10 : Math.round(v); }
// v0.58: act = 막 번호(고대 세트를 정함 · 없으면 무작위). 무기는 고대로 떨어지지 않음(제작 전용 → craft=true 일 때만 고대 무기)
function makeEquip(slot, ilv, rarity, wtype, act, craft) {
  rarity = clamp(rarity | 0, 0, RARITY.length - 1);
  if (slot === 'weapon' && rarity === RAR_ANCIENT && !craft) rarity = RAR_RELIC;
  if (rarity === RAR_MYTHIC && !MYTHICS[slot]) rarity = RAR_ANCIENT;
  const R = RARITY[rarity]; const L = Math.max(1, ilv);
  if (slot === 'weapon') wtype = wtype || Object.keys(WEAPON_TYPES)[Math.floor(Math.random() * 5)];
  const base = equipBase(slot, L, R.mult, wtype);
  const opts = rollOpts(slot, L, rarity);
  let name = slot === 'weapon' ? lgJoin(tierName(L), WEAPON_TYPES[wtype].name) : lgJoin(tierName(L), SLOT_NAMES[slot]);
  const it = { uid: UID++, kind: 'equip', slot, wtype: slot === 'weapon' ? wtype : null, lv: L, rarity, base, opts, enh: 0, name, optV: 2 };
  if (rarity === RAR_ANCIENT) it.set = ACT_SET[act >= 0 && act < ACT_SET.length ? act : Math.floor(Math.random() * ACT_SET.length)];
  if (rarity === RAR_MYTHIC) { const M = MYTHICS[slot]; it.myth = M.id; it.name = M.name; }
  return it;
}
// 성장형 장비(특전 시작의 장비 · 걸음마를 뗀 자의 팬던트): 요구 레벨 없음. 캐릭터 Lv1 = 장비 Lv20 성능 → 레벨업마다 성장 → 캐릭터 Lv21 이후 장비 Lv35 성능 고정
const GROW_MIN = 20, GROW_MAX = 35;
function growLv() { return Math.min(GROW_MAX, GROW_MIN + Math.floor(((P ? P.lv : 1) - 1) * 0.75)); }
// v0.28: 특전 시작의 무기는 지금 직업의 무기로 모양이 바뀜(시작의 검 → 지팡이·단검·활·너클). 전직 스크롤로 직업을 바꿔도 그대로 착용
function isStartWeapon(it) { return it.slot === 'weapon' && (it.evStart || (it.noEnh && it.rarity === 3 && lgStart(it.name))); }
function adaptStartWeapon(it) {
  if (!isStartWeapon(it)) return;
  it.evStart = true; it.allCls = true; it.grow = true;
  const w = CLASS_WEAPON[P && P.cls] || 'sword';
  if (it.wtype !== w) { it.wtype = w; it.name = lgJoin('시작의 ', WEAPON_TYPES[w].name); it.growSynced = false; }
}
function adaptStartGearAll() { if (!P) return; if (P.equip.weapon) adaptStartWeapon(P.equip.weapon); for (const e of P.bag) if (e.kind === 'equip') adaptStartWeapon(e); recalc(); }
function syncGrow(it) {
  adaptStartWeapon(it);
  if (!it.grow) { if (it.noEnh && ((it.rarity === 3 && EV_START_GEAR.some(g => g[1] === it.name)) || (it.rarity === 4 && it.name === PENDANT_NAME))) it.grow = true; else return; }   // 예전 저장의 Lv1 시작의 장비도 성장형으로 전환
  const L = growLv(); if (it.lv === L && it.growSynced) return;
  it.lv = L; it.growSynced = true;
  const ringKey = it.slot === 'ring' ? Object.keys(it.base)[0] : null;
  it.base = equipBase(it.slot, L, RARITY[it.rarity].mult, it.wtype || 'sword', ringKey);
  if (it.allCls && it.base.atk && it.wtype !== 'staff') it.base.matk = it.base.atk;
  fixXpOpt(it); for (const o of it.opts) { if (o.sp) continue; const d = OPT_POOL.find(x => x.k === o.k); if (!d) continue; if (o.r == null) o.r = rand(0.7, 1.15); o.v = optVal(d, L, it.rarity, o.r, o.g); }
}
// v0.58 등급 개편 (향후계획서 3-5): 회차별 LOOP_DROP — 위 두 등급(주력 · 그 위)은 표의 %, 나머지는 예전 아래 등급 공식을 주력−1 까지로 자름
function loopDrop() { const L = P && curLoop(); return (L && LOOP_DROP[L.id]) || LOOP_DROP.normal; }   // 아직 RUN_LOOPS 에 없는 회차는 노말
function rarTier(bonus) { return bonus >= 3 ? 2 : bonus >= 1 ? 1 : 0; }   // bonus 0 일반 몬스터 · 1~2 엘리트 · 네임드 · 3 보스 상자 → LOOP_DROP.p 행
function lowRarity(b) { const r = Math.random() * 100; if (r < 0.4 + b * 0.5) return 4; if (r < 2.5 + b * 2) return 3; if (r < 12 + b * 6) return 2; if (r < 40 + b * 8) return 1; return 0; }
function rollRarity(bonus) { if (infOn()) return infRarity(bonus);   // v0.55 무한 모드 등급 표
  const L = loopDrop(), p = L.p[rarTier(bonus || 0)], r = Math.random() * 100;
  if (r < p[1]) return L.top; if (r < p[1] + p[0]) return L.main;
  return Math.min(L.main - 1, lowRarity(bonus || 0) + Math.max(0, L.main - 4)); }   // 나이트메어 · 헬은 아래 등급도 한두 칸 위로 (주력−1 까지 나오게)
function randomSlot(boss) { const s = SLOTS.filter(x => x !== 'emblem'); return s[Math.floor(Math.random() * s.length)]; }   // v0.42: 엠블럼은 무작위로 나오지 않음(특전 · 막 보스 최초 클리어 전용)
// v0.42: 각 막 최종 보스를 처음 쓰러뜨렸을 때만 그 막의 엠블럼 지급 — 전설 · 옵션 고정(공격력 % · 방어 무시 % · 보스 피해 · 최대 HP, 모두 「고정」 등급 최고치)
const ACT_EMBLEMS = { hel: '루프를 본 자', grom: '그롬을 넘어선 자', elfCaptain: '빛의 시험을 통과한 자', fafnir: '용의 황금을 거둔 자', hrungnir: '돌 심장을 깨운 자', brynhild: '맹세를 풀어 준 자', laevateinn: '세계의 불씨를 끈 자', nidhogg: '니드호그를 넘어선 자' };
function makeActEmblem(type, lvOver) {
  const d = MONSTERS[type]; const L = lvOver || d.lv; const it = makeEquip('emblem', L, 4);
  const fx = k => { const o = OPT_POOL.find(q => q.k === k); return { k, v: optVal(o, L, 4, 1.15, 3), r: 1.15, g: 3 }; };
  it.opts = [{ k: 'bossDmg', v: SPECIAL_OPTS.find(q => q.k === 'bossDmg').v[3], g: 3, sp: true }, fx('atkP'), fx('pen'), fx('hpMax')];
  it.name = `${ACT_EMBLEMS[type]}의 엠블럼`; it.actEmblem = type; return it;
}
function tryActEmblem(mob) {
  const t = mob.type; if (!ACT_EMBLEMS[t] || !P) return; P.flags = P.flags || {}; if (P.flags['emb_' + t]) return;
  P.flags['emb_' + t] = true; const it = makeActEmblem(t);
  P.bag.push(it);   // v1.11: 한 번뿐인 보상 — 가방이 가득 차도 받음 (바닥에 두면 맵을 옮길 때 사라졌음)
  toast(`🏅 최초 클리어 보상: <span style="color:#ff9d2e">${it.name}</span> (전설 · 옵션 고정)`, 'good', 4500);
}
// ---------- v0.58 등급 개편: 고대 세트 · 신화 · 고대 무기 제작 (향후계획서 3장) ----------
// 전리품: 「〈막〉의 고대 파편」(세트 무기 재료) · 「〈막〉 고대 무기 제작서」(그림 · 이름용 — 실제로는 kind:'recipe' 드랍으로 주우면 바로 등록, 가방에 들어가지 않음)
for (let a = 0; a < ACT_SET.length; a++) {
  const S = ANCIENT_SETS[ACT_SET[a]];
  LOOT['ashard_' + a] = { name: `${S.name}의 고대 파편`, icon: '🟫', price: 0, mat: true, grade: RAR_ANCIENT, desc: `${S.name} 세트 고대 무기를 만드는 재료 (${ANCIENT_SHARD_NEED}개 + 골드). 나이트메어 · 헬 회차 그 막의 네임드 · 최종 보스가 떨어뜨린다.` };
  LOOT['arecipe_' + a] = { name: `${S.name} 고대 무기 제작서`, icon: '📜', price: 0, special: true, grade: RAR_ANCIENT, desc: `주우면 「${S.name}」 고대 무기 제작법이 바로 등록된다.` };
}
const MYTH_BY_ID = {}; for (const sl in MYTHICS) MYTH_BY_ID[MYTHICS[sl].id] = Object.assign({ slot: sl }, MYTHICS[sl]);
function isLoopAtLeast(id) { const L = P && curLoop(); const order = ['normal', 'hard', 'nightmare', 'hell']; return !!L && order.indexOf(L.id) >= order.indexOf(id); }
// 예전 저장 방어: 신화(7) 인데 myth 가 없으면 고대(6)로, 표 밖 등급은 표 끝으로. (옛 5 '신화'는 그대로 5 = 유물)
// v0.76: 가방에 들어가 버린 「없는 막의 파편」(ashard_8)을 헬헤임 파편으로 바꿔 줌 (매번)
function fixUnknownStacks() {
  for (const e of (P.bag || []).filter(q => q.kind === 'loot' && /^ashard_\d+$/.test(q.id) && !LOOT[q.id])) {
    const id = 'ashard_' + (ACT_SET.length - 1), ex = P.bag.find(q => q.kind === 'loot' && q.id === id);
    if (ex) { ex.n += e.n; P.bag.splice(P.bag.indexOf(e), 1); } else e.id = id;
  }
}
function fixRarities() {
  if (!P) return; const all = [...SLOTS.map(sl => P.equip && P.equip[sl]), ...(P.bag || [])];
  for (const it of all) { if (!it || it.kind !== 'equip') continue; if (!(it.rarity >= 0)) it.rarity = 0; if (it.rarity > RAR_MYTHIC) it.rarity = RAR_MYTHIC; if (it.rarity >= RAR_MYTHIC && !it.myth) it.rarity = RAR_ANCIENT; }
}
// 장비가 떨어지는 막 (고대 세트용): 무한 모드는 그 섬의 막, 스토리는 몬스터의 막. 모르면 -1 (= 무작위)
function dropAct(mob) {
  if (G.map && G.map.inf && typeof infIsland === 'function') { const isl = infIsland(G.map.src || G.map.id.slice(4)); if (isl) return isl[1]; }
  const a = mob && mob.d && mob.d.act; return a >= 0 ? a : -1;
}
// 막 최종 보스(ACT_EMBLEMS)를 그 회차(하드 이상)에서 처음 잡으면 장비 1개 더 — LOOP_DROP.first % 로 위 등급, 아니면 주력 등급 (무한 모드 제외)
function firstTopBonus(mob, ilv, act) {
  if (!P || G.map.inf || mob.infBoss || loopIdx() < 1) return; const t = mob.type;
  if (!ACT_EMBLEMS[t] && t !== 'odin') return;
  const L = loopDrop(), fk = 'ftop_' + curLoop().id + '_' + t; P.flags = P.flags || {}; if (P.flags[fk]) return; P.flags[fk] = true;
  const pct = t === 'odin' && L.odin != null ? L.odin : L.first || 0;
  const r = Math.random() * 100 < pct ? L.top : L.main;
  const it = makeEquip(randomSlot(true), ilv, r, null, act);
  dropAt(mob.x, mob.y, { kind: 'item', item: it });
  toast(`🏆 ${curLoop().name} 첫 처치 보상: ${rarName(it.rarity, esc(it.name))}`, 'good', 4200);
}
// 나이트메어 · 헬 스토리 전용: 네임드 파편 1~2 · 막 최종 보스 파편 3~5 (헬 2배) · 막 최종 보스는 제작법이 없으면 제작서
// v0.76: 아스가르드(8막)는 자기 세트가 없음 → 고대 장비처럼 아무 막의 파편 (없는 아이템 ashard_8 이 떨어져 게임이 멈추던 문제)
function ancientDrops(mob) {
  if (!P || !G.map || G.map.inf || mob.infBoss || !isLoopAtLeast('nightmare')) return;
  const d = mob.d, act = d.act >= 0 && d.act < ACT_SET.length ? d.act : Math.floor(Math.random() * ACT_SET.length), mul = isLoopAtLeast('hell') ? 2 : 1, top = !!ACT_EMBLEMS[mob.type];
  if (!top && !d.named) return;
  const n = (top ? 3 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2)) * mul;
  dropAt(mob.x, mob.y, { kind: 'loot', id: 'ashard_' + act, n });
  if (top && !(P.recipes || {})['aw_' + act]) { dropAt(mob.x, mob.y, { kind: 'recipe', act, id: 'arecipe_' + act, n: 1 }); sfx('rare'); }
}
function learnRecipe(act) {
  P.recipes = P.recipes || {}; const k = 'aw_' + act; if (P.recipes[k]) return false;
  P.recipes[k] = true; const S = ANCIENT_SETS[ACT_SET[act]];
  toast(`📜 제작법 등록: <span style="${rarStyle(RAR_ANCIENT)}">〈${S ? S.name : act}〉 고대 무기</span>`, 'good', 4200); sfx('quest'); saveGame(); return true;
}
function ancientGold() { return Math.max(1, P.lv) * 5000; }
// 화면 담당용: 등록된 고대 무기 제작법 목록
function ancientRecipes() {
  if (!P) return []; const R = P.recipes || {}, out = [];
  for (let act = 0; act < ACT_SET.length; act++) { if (!R['aw_' + act]) continue; const set = ACT_SET[act], S = ANCIENT_SETS[set], have = bagCount('ashard_' + act), gold = ancientGold();
    out.push({ act, set, setName: S.name, name: `${S.name} 고대 무기`, have, need: ANCIENT_SHARD_NEED, gold, ok: (P.cheat || (have >= ANCIENT_SHARD_NEED && P.gold >= gold)) && bagFree('equip') > 0 }); }
  return out;
}
function craftAncientWeapon(act) {
  if (!P) return null; act = act | 0; if (!(P.recipes || {})['aw_' + act]) { toast('아직 모르는 제작법입니다', 'warn'); sfx('nope'); return null; }
  const S = ANCIENT_SETS[ACT_SET[act]], gold = ancientGold();
  if (!P.cheat && bagCount('ashard_' + act) < ANCIENT_SHARD_NEED) { toast(`${S.name}의 고대 파편이 부족합니다 (${bagCount('ashard_' + act)}/${ANCIENT_SHARD_NEED})`, 'warn'); sfx('nope'); return null; }
  if (!P.cheat && P.gold < gold) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return null; }
  if (bagFree('equip') <= 0) { bagFullMsg('equip'); return null; }
  const it = makeEquip('weapon', Math.min(P.lv, lvCap()), RAR_ANCIENT, CLASS_WEAPON[P.cls], act, true); it.set = ACT_SET[act];
  if (!addEquip(it)) return null;
  if (!P.cheat) { removeStack('ashard_' + act, ANCIENT_SHARD_NEED); P.gold -= gold; }
  sfx('enh_ok'); toast(`⚒️ 제작 완료: ${rarName(it.rarity, esc(it.name))} (${S.name} 세트)`, 'good', 4200); UI.refresh(); saveGame(); return it;
}
// 장비 효과 합계 (pfx 에 더해짐): 고대 세트 2 · 4 · 6 + 신화 패시브 + 켜져 있는 신화 자동 발동 버프. 값은 data.js 와 같은 비율 단위(0.1 = 10%) — pv() 도 비율이라 그대로 더함
function mythDefOf(it) { return it && it.myth ? MYTH_BY_ID[it.myth] || null : null; }
function equippedMyths() { const out = []; if (!P || !P.equip) return out; for (const sl of SLOTS) { const m = mythDefOf(P.equip[sl]); if (m && !out.includes(m)) out.push(m); } return out; }   // 같은 신화는 하나만 셈
function hasMyth(id) { return equippedMyths().some(m => m.id === id); }
function setCounts() { const c = {}; if (!P || !P.equip) return c; for (const sl of SLOTS) { const it = P.equip[sl]; if (it && it.rarity === RAR_ANCIENT && it.set && ANCIENT_SETS[it.set]) c[it.set] = (c[it.set] || 0) + 1; } return c; }
function calcGearFx() {
  if (!P) return; const fx = {}; const add = o => { if (o) for (const k in o) fx[k] = (fx[k] || 0) + o[k]; };
  const cnt = setCounts(); for (const set in cnt) for (const n of [2, 4, 6]) if (cnt[set] >= n) add(ANCIENT_SETS[set].fx[n]);
  const M = G.myth; for (const m of equippedMyths()) { if (m.kind === 'passive') add(m.fx); else if (M && M.buff[m.id] > 0) add(m.fx); }
  P.gearFx = fx;
}
// ---------- 신화 자동 발동 (G.myth — 저장하지 않음) ----------
function mythState() { return G.myth || (G.myth = { cd: {}, buff: {}, bmax: {}, flash: {}, cnt: {}, kills: 0 }); }
function mythReady(m) { return (mythState().cd[m.id] || 0) <= 0; }
function mythAuto(on) { return equippedMyths().filter(m => m.kind === 'auto' && m.on === on); }
function mythFire(on, o) { if (!P || PS.dead) return false; let any = false; for (const m of mythAuto(on)) if (mythReady(m)) { mythActivate(m, o); any = true; } return any; }
function mythActivate(m, o) {
  const M = mythState(); o = o || {};
  M.cd[m.id] = m.cd || 0; M.flash[m.id] = 1;
  const dur = o.dur || m.dur || 0; if (dur) { M.buff[m.id] = dur; M.bmax[m.id] = dur; }
  addText(PS.x, PS.y - 1.4, '✦ ' + m.name, '#2fa4e7', true); sfx('buff');
  addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.5, col: '#2fa4e7', max: 0.7 }); addPx('buff', PS.x, PS.y, { sc: 0.8 });
  if (m.id === 'jarngreipr') { for (const t of o.targets || []) { addFx({ k: 'bolt', x1: PS.x, y1: PS.y, x2: t.x, y2: t.y, max: 0.3 }); addPx('zap', t.x, t.y, { sc: 1.1 }); damageMob(t, 3, { zap: true, noKnock: true }); } }   // 공격력 300% 번개
  if (m.id === 'vidar') { PS.armorT = Math.max(PS.armorT || 0, dur); if (PS.cc && PS.cc.k === 'stagger') PS.cc = null; }   // 경직 무시
  if (m.id === 'gjallarhorn') { for (const t of mobsAround(PS.x, PS.y, 6)) t.slow = Math.max(t.slow || 0, dur); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 6, col: '#9fdcff', max: 0.9 }); }   // 주변 적 둔화
  if (m.fx) recalc();
}
function mythTick(dt) {
  if (!G.myth && !(G.map && G.map.bossRoom && hasMyth('gjallarhorn'))) return;
  const S = mythState(); let chg = false;
  for (const id in S.cd) if (S.cd[id] > 0) S.cd[id] = Math.max(0, S.cd[id] - dt);
  for (const id in S.buff) { S.buff[id] -= dt; if (S.buff[id] <= 0) { delete S.buff[id]; chg = true; } }
  for (const id in S.flash) { S.flash[id] -= dt / 0.8; if (S.flash[id] <= 0) delete S.flash[id]; }
  if (G.map && G.map.bossRoom && !PS.dead && G.mobs.some(q => !q.dead && (q.d.boss || q.d.named))) mythFire('bossRoom');   // 보스방: 들어갈 때 · 재사용(60초)마다
  if (chg) recalc();
}
function mythRoomEnter() { if (!P || !hasMyth('gjallarhorn')) return; mythState().cd.gjallarhorn = 0; }   // 입장하면 재사용과 상관없이 바로 (다음 프레임 mythTick)
function mythCount(kind) {
  const ms = mythAuto(kind); if (!ms.length) return; const S = mythState();
  if (kind === 'hit5') { S.cnt.hit5 = (S.cnt.hit5 || 0) + 1; if (S.cnt.hit5 < 5) return; S.cnt.hit5 = 0;
    const targets = mobsAround(PS.x, PS.y, 3); if (!targets.length) return; for (const m of ms) if (mythReady(m)) mythActivate(m, { targets }); return; }
  if (kind === 'skill3') { if (!ms.some(mythReady)) return; S.cnt.skill3 = (S.cnt.skill3 || 0) + 1; if (S.cnt.skill3 < 3) return; S.cnt.skill3 = 0; mythFire('skill3'); }
}
function mythOnKill(mob) {
  if (!P || !P.equip) return; mythFire('kill');
  if (hasMyth('draupnir')) { const S = mythState(); S.kills = (S.kills || 0) + 1; if (S.kills % 9 === 0) { mob.draupnir = true; addText(mob.x, mob.y - 1, '✦ 드라우프니르', '#2fa4e7', true); } }
}
function draupnirBonus(mob, gold, ilv, act) {   // 9번째 처치: 골드 한 번 더 + 장비 굴림 한 번 더(확정 1개)
  const d = mob.d; dropAt(mob.x, mob.y, { kind: 'gold', n: gold });
  const b = d.boss || mob.infBoss ? 3 : d.named ? 2 : mob.elite ? 1 : 0, w = Math.random() < 0.3;
  dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(w ? 'weapon' : randomSlot(false), ilv, rollRarity(b), w ? CLASS_WEAPON[P.cls] : null, act) });
}
// 보스 장판 경고: 보스 · 네임드가 가까이 있고 새 장판이 내 자리를 덮으면 = 「보스가 큰 공격을 준비」로 봄
function teleCovers(t, x, y, mg) {
  if (t.shape === 'circle') return Math.hypot(x - t.x, y - t.y) <= (t.r || 0) + mg;
  if (t.shape === 'cone') return typeof coneHit === 'function' && coneHit(Object.assign({}, t, { len: (t.len || 0) + mg }), x, y);
  if (t.shape === 'line') { const rx = x - t.x, ry = y - t.y, along = rx * Math.cos(t.a) + ry * Math.sin(t.a), perp = Math.abs(-rx * Math.sin(t.a) + ry * Math.cos(t.a)); return along > -0.5 - mg && along < (t.len || 0) + mg && perp < (t.w || 0) / 2 + mg; }
  return false;
}
function mythTeleWarn(t) {
  if (!P || PS.dead || !t || !t.dmg) return; const ms = mythAuto('bossWarn'); if (!ms.length || !ms.some(mythReady)) return;
  const boss = (G.bossTarget && !G.bossTarget.dead) ? G.bossTarget : G.mobs.find(q => !q.dead && (q.d.boss || q.d.named) && Math.hypot(q.x - PS.x, q.y - PS.y) < 14);
  if (!boss || !(boss.d.boss || boss.d.named)) return;
  if (!teleCovers(t, PS.x, PS.y, 0.6)) return;
  for (const m of ms) if (mythReady(m)) mythActivate(m, { dur: Math.min(4, Math.max(m.dur || 2, (t.delay || 0) + 0.3)) });   // 장판이 터질 때까지는 지속 (최대 4초)
}
// 화면 담당용: 착용 중인 자동 발동 신화의 재사용 · 지속 · 번쩍임 [{ id, name, slot, on, cd, cdMax, buff, buffMax, flash }]
function mythicHud() {
  if (!P) return []; const S = G.myth || { cd: {}, buff: {}, bmax: {}, flash: {} };
  return equippedMyths().filter(m => m.kind === 'auto').map(m => ({ id: m.id, name: m.name, slot: m.slot, on: m.on, cd: Math.max(0, S.cd[m.id] || 0), cdMax: m.cd || 0, buff: Math.max(0, S.buff[m.id] || 0), buffMax: S.bmax[m.id] || m.dur || 0, flash: Math.max(0, Math.min(1, S.flash[m.id] || 0)) }));
}
// 화면 담당용: 강화 시도 전에 부르면 됨 — 신화면 토스트 띄우고 true
function mythEnhGuard(it) { if (!isMythic(it)) return false; toast('신화 장비는 강화할 수 없습니다', 'warn'); sfx('nope'); return true; }
function itemLabel(it) { return (it.enh ? `+${it.enh} ` : '') + (typeof nmEnchPre === 'function' ? nmEnchPre(it) : '') + it.name; }   // v0.62 인챈트 접두
function sellPrice(e) { if (e.kind === 'equip') return Math.round((10 + e.lv * 6) * (1 + e.rarity * 0.8) * (1 + e.enh * 0.2)); if (e.kind === 'cons') { const c = CONSUMABLES[e.id]; return c.sell != null ? c.sell : Math.floor((c.price || 0) * 0.3); } if (e.kind === 'loot') return LOOT[e.id].price; return 0; }

// ---------- 가방 ----------
const BAG_SIZE = 48;   // v0.29: 장비 · 소비 · 기타 탭마다 따로 48칸
const BAG_TAB_NAME = { equip: '장비', cons: '소비', etc: '기타' };
function bagTabOf(e) { return e.kind === 'equip' ? 'equip' : e.kind === 'cons' && !CONSUMABLES[e.id].mat ? 'cons' : 'etc'; }
function bagUsed(tab) { let n = 0; for (const e of P.bag) if (bagTabOf(e) === tab) n++; return n; }
function bagFree(tab) { return P && P.cheat ? Infinity : BAG_SIZE - bagUsed(tab); }   // v0.47: 제작자 모드는 가방 칸 무한
function bagFullMsg(tab) { toast(`가방 「${BAG_TAB_NAME[tab]}」 칸이 가득 찼습니다!`, 'warn'); }
function bagCount(id) { let n = 0; for (const e of P.bag) if (e.id === id) n += e.n; return n; }
function addStack(kind, id, n) {
  const ex = P.bag.find(e => e.kind === kind && e.id === id);
  if (ex) { ex.n += n; return true; }
  const tab = bagTabOf({ kind, id }); if (bagFree(tab) <= 0) { bagFullMsg(tab); return false; }
  P.bag.push({ kind, id, n }); return true;
}
function bagShort(list) { const need = {}; for (const [kind, id] of list) if (!P.bag.some(e => e.kind === kind && e.id === id)) { const t = bagTabOf({ kind, id }); need[t] = (need[t] || 0) + 1; } for (const t in need) if (need[t] > bagFree(t)) return t; return null; }   // v0.91: 새 칸이 모자란 탭 (없으면 null)
function removeStack(id, n) { for (let i = P.bag.length - 1; i >= 0 && n > 0; i--) { const e = P.bag[i]; if (e.id !== id) continue; const k = Math.min(n, e.n); e.n -= k; n -= k; if (e.n <= 0) P.bag.splice(i, 1); } }
function addEquip(it) { if (bagFree('equip') <= 0) { bagFullMsg('equip'); return false; } P.bag.push(it); return true; }
// 특전 이벤트 장비: 영웅 등급 · 요구 Lv 1 · 강화 불가
const EV_START_GEAR = [['weapon', '시작의 검', 5], ['helm', '시작의 모자', 5], ['shoulder', '시작의 견갑', 5], ['top', '시작의 상의', 5], ['bottom', '시작의 하의', 5], ['glove', '시작의 장갑', 5], ['shoes', '시작의 장화', 5], ['ring', '시작의 반지', 5], ['earring', '시작의 귀걸이', 5], ['bracelet', '시작의 팔찌', 5], ['emblem', '준비를 함께하는 자', 15]];
function makeStartGear(slot, name, enh) {
  const it = makeEquip(slot, 1, 3, slot === 'weapon' ? 'sword' : undefined);
  it.name = name; it.enh = enh; it.noEnh = true; it.grow = true; setFixedGrade(it);
  if (slot === 'weapon') { it.allCls = true; it.evStart = true; }   // 모든 직업이 쓸 수 있는 무기(지금 직업의 무기 모양으로 바뀜)
  syncGrow(it);
  return it;
}
// 특전 이벤트 추가 지급: 서막 메인 퀘스트(m1~m5)를 모두 끝내면 +10 걸음마를 뗀 자의 팬던트(전설 목걸이, 강화 불가)
const PENDANT_NAME = '걸음마를 뗀 자의 팬던트';
const PROLOGUE_MAIN = ['m1', 'm2', 'm3', 'm4', 'm5'];
// v0.31: 신발 칸이 생기기 전에 특전 이벤트를 받은 캐릭터에게 「시작의 장화」를 한 번 지급
function tryGiveEvShoes() {
  if (!P || P.flags.ev_shoes || !(P.quests.ev_start && P.quests.ev_start.state === 'done')) return;
  if (P.equip.shoes && P.equip.shoes.name === '시작의 장화' || P.bag.some(e => e.name === '시작의 장화')) { P.flags.ev_shoes = true; return; }
  if (bagFree('equip') <= 0) return;
  P.flags.ev_shoes = true; addEquip(makeStartGear('shoes', '시작의 장화', 5)); toast('🎁 새 장비 칸 「신발」 — 특전 <span style="color:#c27bff">시작의 장화</span>을 받았다!', 'good', 3500);
}
function tryGivePendant() {
  if (!evOn() || !P || P.flags.ev_pendant) return;
  if (!PROLOGUE_MAIN.every(id => P.quests[id] && P.quests[id].state === 'done')) return;
  if (bagFree('equip') <= 0) { if (!P.flags.ev_pendant_warn) { P.flags.ev_pendant_warn = true; toast('🎁 특전 보상 「걸음마를 뗀 자의 팬던트」를 받으려면 가방 「장비」 빈칸 1칸이 필요합니다', 'warn', 4000); } return; }
  const it = makeEquip('neck', 1, 4); it.name = PENDANT_NAME; it.enh = 10; it.noEnh = true; it.grow = true; setFixedGrade(it); syncGrow(it);
  addEquip(it); P.flags.ev_pendant = true;
  toast('🎁 <특전 이벤트> 서막 완료 보상: <span style="color:#ff9d2e">+10 걸음마를 뗀 자의 팬던트</span>를 받았다!', 'good', 4500); sfx('quest'); UI.refresh(); saveGame();
}
function rewardSlots(q) {   // 탭별로 필요한 빈칸 수
  const need = { equip: 0, cons: 0, etc: 0 };
  for (const r of q.reward.items.map(loopReward)) { const [id] = r.split(':'); if (id === 'legend') { need.equip++; continue; } if (id.startsWith('hxmem_') || id.startsWith('title_')) continue; if (id === 'ev_start_gear') need.equip += EV_START_GEAR.length; else if (id === 'deco_ribbon') continue; else if (!P.bag.some(e => e.id === id)) { const kind = CONSUMABLES[id] ? 'cons' : LOOT[id] ? 'loot' : null; if (kind) need[bagTabOf({ kind, id })]++; } }
  return need;
}
function rewardRoomMsg(q) { const need = rewardSlots(q); for (const t in need) if (need[t] > Math.max(0, bagFree(t))) return `가방 「${BAG_TAB_NAME[t]}」 빈칸이 ${need[t]}칸 필요합니다 (지금 ${Math.max(0, bagFree(t))}칸)`; return null; }
function giveReward(id) {
  if (hardReward(id)) return;
  if (nmbReward(id)) return;   // v0.63 나이트메어: 실 조각 · 유물 상자 · 계약   // v0.53 하드: 기억 조각 · 전설 장비 · 칭호
  const put = (kind, rid, n) => { if (!addStack(kind, rid, n)) P.bag.push({ kind, id: rid, n }); };   // v1.11 대화로 받는 보상은 미리 빈칸을 확인함 — 엔딩에서 저절로 끝나는 퀘스트만 가득 찬 가방에서 보상을 잃던 문제
  const [rid, cnt] = id.split(':'); if (cnt) { const n = +cnt; if (CONSUMABLES[rid]) put('cons', rid, n); else if (LOOT[rid]) put('loot', rid, n); return; }
  if (id === 'ev_start_gear') { for (const [s, nm, e] of EV_START_GEAR) addEquip(makeStartGear(s, nm, e)); toast(`🎁 <span style="color:#c27bff">시작의 장비 ${EV_START_GEAR.length}종</span>을 받았다!`, 'good', 3200); return; }
  if (id === 'deco_ribbon') { P.deco.ribbon = true; toast('🎀 장식 [미나의 리본]을 얻었다! (머리에 표시)', 'good'); return; }
  if (CONSUMABLES[id]) put('cons', id, 1); else if (LOOT[id]) put('loot', id, 1);
}
function canEquip(it) { if (it.kind === 'equip') syncGrow(it); if (!it.grow && it.lv > P.lv) return `레벨 ${it.lv} 이상 필요`; if (it.slot === 'weapon' && !it.allCls && !WEAPON_TYPES[it.wtype].cls.includes(P.cls)) return `${WEAPON_TYPES[it.wtype].cls.filter(c => c !== 'beginner').map(c => CLASSES[c].name).join('·')} 전용`; return null; }
function equipItem(idx) {
  const it = P.bag[idx]; const why = canEquip(it); if (why) { toast(why, 'warn'); return; }
  P.bag.splice(idx, 1); const old = P.equip[it.slot]; P.equip[it.slot] = it; if (old) P.bag.splice(idx, 0, old);
  recalc(); sfx('equip'); UI.refresh(); saveSoon();
}
function unequip(slot) { const it = P.equip[slot]; if (!it) return; if (bagFree('equip') <= 0) { bagFullMsg('equip'); return; } delete P.equip[slot]; P.bag.push(it); recalc(); UI.refresh(); saveSoon(); }
function useItem(idx) {
  const e = P.bag[idx]; if (!e) return;
  if (e.kind === 'equip') return equipItem(idx);
  if (e.kind !== 'cons') return;
  const c = CONSUMABLES[e.id]; if (c.mat) return;
  const u = c.use;
  if (u.pbook) { readPassiveBook(e, u.pbook); return; }
  if (ccLocked()) { toast('지금은 움직일 수 없다!', 'warn', 900); return; }   // v0.31 경직 · 에어본 중에는 아이템 사용 불가
  if ((u.hp || u.hpP) && PS.noHeal) { toast('☠ 독 브레스에 중독되어 물약이 듣지 않는다!', 'warn', 1200); sfx('nope'); return; }   // v0.32 파프니르 기믹
  if (u.hp) { if (PS.potCd > 0) return; if (P.hp >= P.d.maxHp) { toast('HP가 가득 차 있습니다'); return; } const ha = Math.round((u.hp + (u.hpPct || 0) * P.d.maxHp) * (1 + pfx('potion') + infThreadVal('potion'))); P.hp = Math.min(P.d.maxHp, P.hp + ha); PS.potCd = 0.8; addText(PS.x, PS.y, '+' + ha, '#7dff8a'); }
  if (u.mp) { if (PS.potCd > 0) return; if (P.mp >= P.d.maxMp) { toast('MP가 가득 차 있습니다'); return; } const ma = Math.round((u.mp + (u.mpPct || 0) * P.d.maxMp) * (1 + pfx('potion') + infThreadVal('potion'))); P.mp = Math.min(P.d.maxMp, P.mp + ma); PS.potCd = 0.8; addText(PS.x, PS.y, '+' + ma, '#7db7ff'); }
  if (u.hpP) { if (PS.potCd > 0) return; if (P.hp >= P.d.maxHp && P.mp >= P.d.maxMp) { toast('HP · MP가 가득 차 있습니다'); return; } const h = Math.round(P.d.maxHp * u.hpP * (1 + pfx('potion') + infThreadVal('potion'))), m = Math.round(P.d.maxMp * u.mpP * (1 + pfx('potion') + infThreadVal('potion'))); P.hp = Math.min(P.d.maxHp, P.hp + h); P.mp = Math.min(P.d.maxMp, P.mp + m); PS.potCd = 0.8; addText(PS.x, PS.y, '+' + h, '#7dff8a'); }
  if (u.buff) { if (!useBuffItem(u.buff)) return; }   // v0.73 막 특산품
  if (u.ap) { P.ap += u.ap; toast('AP +1', 'good'); }
  if (u.sp) { P.sp += u.sp; toast('SP +1', 'good'); }
  if ((u.recall || u.recallTo) && (G.ending || (G.map && G.map.id === 'bifrost'))) { toast('🌈 무너지는 비프로스트에서는 귀환할 수 없다! 다리 끝까지 걸어가자.', 'warn', 2600); sfx('nope'); return; }   // v0.51: 엔딩 도중 귀환하면 엔딩이 멈추던 문제
  if ((u.recall || u.recallTo) && G.map && G.map.asgard) { toast('🌅 아스가르드에서는 귀환할 수 없다. (돌아가는 무지개로만 나갈 수 있음)', 'warn', 2600); sfx('nope'); return; }   // v0.59
  if ((u.recall || u.recallTo) && bossRoomLocked()) { toast('🔒 보스와 싸우는 중에는 귀환할 수 없다! (보스를 쓰러뜨리거나 쓰러질 때까지)', 'warn', 2600); sfx('nope'); return; }
  if (u.recall) { const home = G.map.home || 'town'; if (G.map.id === home) { toast('이미 마을입니다'); return; } loadMap(home); toast(`📜 ${getMap(home).name}(으)로 귀환했습니다`); }
  if (u.recallTo) { const h = u.recallTo; if (G.map.id === h) { toast('이미 그 마을입니다'); return; } if (loopIdx() && !P.flags['visit_' + h]) { toast(`🔒 이번 회차에서는 아직 ${getMap(h).name}에 가 본 적이 없다`, 'warn', 2600); sfx('nope'); return; } loadMap(h); toast(`🗺️ ${getMap(h).name}(으)로 귀환했습니다`); }   // v0.42 지역 귀환서 · v0.51 하드는 그 회차에 가 본 곳만
  if (u.wconv) { UI.openWconv(); return; }   // v0.42 무기 변환권: 고른 뒤에 소모
  if (u.apsp) { UI.confirmApsp(); return; }   // v0.47 노른의 공방 상품: 고른 뒤에 소모
  if (u.optRand) { UI.openOptChange('rand'); return; }
  if (u.optPick) { UI.openOptChange('pick'); return; }
  if (u.enh5) { UI.openOptChange('enh5'); return; }
  if (u.job) { if (P.lv < 10) { toast('Lv 10 이상에서 사용할 수 있습니다', 'warn'); return; } UI.openJob(true); return; }   // v0.91: 스크롤은 직업을 고를 때 소모 (chooseJob)
  sfx('potion'); removeStack(e.id, 1); UI.refresh();
}
// v0.42 무기 변환권: 영웅 등급 이상 무기 → 지금 직업 무기. 레벨 · 등급 · 강화는 그대로, 옵션 중 2종은 무조건 주스탯 · 부스탯 옵션(중급 등급)으로
function wconvTargets() {
  const w = CLASS_WEAPON[P.cls] || 'sword'; const all = [P.equip.weapon, ...P.bag].filter(Boolean);
  return all.filter(it => it.kind === 'equip' && it.slot === 'weapon' && it.rarity >= 3 && !it.allCls && !it.grow && it.wtype !== w);
}
function convertWeapon(uid) {
  const i = P.bag.findIndex(e => e.kind === 'cons' && e.id === 'wconv'); if (i < 0) { toast('무기 변환권이 없습니다', 'warn'); return false; }
  const it = wconvTargets().find(x => x.uid === uid); if (!it) { toast('바꿀 수 없는 무기입니다 (영웅 등급 이상 · 다른 직업 무기만)', 'warn'); return false; }
  const w = CLASS_WEAPON[P.cls] || 'sword', oldName = WEAPON_TYPES[it.wtype].name, L = Math.max(1, it.lv);
  syncGrow(it); fixXpOpt(it);
  it.wtype = w; it.base = equipBase('weapon', L, RARITY[it.rarity].mult, w);
  it.name = it.name.includes(oldName) ? it.name.split(oldName).join(WEAPON_TYPES[w].name) : lgJoin(tierName(L), WEAPON_TYPES[w].name);
  const [mk, sk] = clsStats(P.cls); const STAT = ['str', 'dex', 'int', 'luk'];
  const fixOpt = k => { const o = OPT_POOL.find(q => q.k === k); return { k, v: optVal(o, L, it.rarity, 1, 1), r: 1, g: 1, lock: true }; };
  let opts = it.opts.filter(o => o.k !== mk && o.k !== sk);
  const n = Math.max(2, it.opts.length);
  // 남길 줄: 부위 전용 → 등급 높은 순, 다른 능력치 옵션은 먼저 뺀다
  opts.sort((a, b) => (b.sp ? 1 : 0) - (a.sp ? 1 : 0) || (STAT.includes(a.k) ? 1 : 0) - (STAT.includes(b.k) ? 1 : 0) || (b.g || 0) - (a.g || 0));
  it.opts = [fixOpt(mk), fixOpt(sk)].concat(opts.slice(0, n - 2));
  it.wconv = P.cls; it.growSynced = false;
  P.bag[i].n--; if (P.bag[i].n <= 0) P.bag.splice(i, 1);
  recalc(); sfx('enh_ok');
  toast(`🔁 무기 변환 완료! ${itemLabel ? itemLabel(it) : it.name} — ${mk.toUpperCase()} · ${sk.toUpperCase()} 옵션(중급)`, 'good', 4200);
  UI.refresh(); saveGame(); return true;
}
// ---------- v0.47 노른의 공방 (골드 전용) · 쿠폰 ----------
function useCashTicket(id) { const i = P.bag.findIndex(e => e.kind === 'cons' && e.id === id); if (i < 0) { toast(`${CONSUMABLES[id].name}이(가) 없습니다`, 'warn'); return false; } P.bag[i].n--; if (P.bag[i].n <= 0) P.bag.splice(i, 1); return true; }
function buyCash(id, n) {
  const c = CASH_SHOP.find(q => q.id === id); if (!c) return; n = n || 1; const cost = c.gold * n;
  if (!P.cheat && P.gold < cost) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return; }
  if (!addStack('cons', id, n)) return;
  if (!P.cheat) P.gold -= cost; sfx('coin'); toast(`💎 ${CONSUMABLES[id].icon} ${CONSUMABLES[id].name} x${n} 구매 (가방 · 소비)`, 'good', 2200); UI.refresh(); saveGame();
}
function apspBaseline() { const b = { b_power: 1 }; for (const c of classLine(P.cls)) { if (c === 'beginner') continue; const f = CLASSES[c].skills[0]; if (f) b[f] = 1; } return b; }
function resetApSp() {
  if (!useCashTicket('apsp_reset')) return false;
  const tot = (P.stats.str + P.stats.dex + P.stats.int + P.stats.luk - 16) + P.stats.hp + P.stats.mp + P.ap;
  const base = apspBaseline(); let sp = P.sp; for (const k in P.skills) sp += P.skills[k] - (base[k] || 0);
  for (const k in base) if (!(k in P.skills)) sp -= base[k];   // 기본 1레벨을 안 가진 경우(예전 저장)는 공짜로 주지 않음
  P.stats = { str: 4, dex: 4, int: 4, luk: 4, hp: 0, mp: 0 }; P.ap = tot; P.skills = Object.assign({}, base); P.sp = Math.max(0, sp);
  P.buffs = {}; j3Reset();   // v0.91: 스킬 버프 · 3차 게이지도 비움
  P.hot = null; ensureHot(); G.allies = []; recalc(); P.hp = Math.min(P.hp, P.d.maxHp); P.mp = Math.min(P.mp, P.d.maxMp);
  sfx('buff'); toast(`♻️ AP · SP 초기화 완료 — AP ${P.ap} · SP ${P.sp} (C · K 창에서 다시 찍으세요)`, 'good', 4000); UI.refresh(); saveGame(); return true;
}
function optTargets(mode) {
  const all = [...SLOTS.map(sl => P.equip[sl]), ...P.bag].filter(it => it && it.kind === 'equip');
  if (mode === 'enh5') return all.filter(it => (it.enh || 0) === 0 && (!it.noEnh || P.cheat) && maxEnh(it) > 0);   // v0.58: 신화 제외
  return all.filter(it => (RARITY[it.rarity].opts || 0) > 0 || it.opts.length);
}
function optName(k) { return (OPT_POOL.find(q => q.k === k) || SPECIAL_OPTS.find(q => q.k === k) || { name: k }).name; }
function rerollOpts(uid) {
  const it = optTargets('rand').find(x => x.uid === uid); if (!it) return false; if (!useCashTicket('opt_rand')) return false;
  syncGrow(it); it.opts = rollOpts(it.slot, Math.max(1, it.lv), it.rarity); if (isSpecialItem(it)) setFixedGrade(it); delete it.wconv;
  it.growSynced = false; recalc(); sfx('enh_ok'); toast(`🎲 옵션을 새로 굴렸다! — ${it.opts.map(o => optName(o.k)).join(' / ')}`, 'good', 3600); UI.refresh(); saveGame(); return true;
}
function optPickCands(it, li) {   // 바꿀 수 있는 옵션: 같은 장비에 없는 일반 옵션 (+ 부위 전용 줄이면 이 부위 전용 옵션)
  const o = it.opts[li]; const have = it.opts.filter((x, j) => j !== li).map(x => x.k);
  const out = OPT_POOL.filter(q => !have.includes(q.k) && q.k !== o.k).map(q => ({ k: q.k, sp: false }));
  if (o.sp) for (const q of SPECIAL_OPTS) if (q.slot === it.slot && q.k !== o.k && !have.includes(q.k)) out.unshift({ k: q.k, sp: true });
  return out;
}
function optPickVal(it, o, k, sp) { if (sp) { const q = SPECIAL_OPTS.find(x => x.k === k); return q.v[o.g || 0]; } return optVal(OPT_POOL.find(q => q.k === k), Math.max(1, it.lv), it.rarity, o.r || 1, o.g); }
function pickOpt(uid, li, k) {
  const it = optTargets('pick').find(x => x.uid === uid); if (!it || !it.opts[li]) return false;
  const c = optPickCands(it, li).find(q => q.k === k); if (!c) { toast('고를 수 없는 옵션입니다', 'warn'); return false; }
  if (!useCashTicket('opt_pick')) return false;
  syncGrow(it); const o = it.opts[li]; const old = optName(o.k); o.k = k; o.v = optPickVal(it, o, k, c.sp); if (c.sp) o.sp = true; else delete o.sp; if (!o.r && !c.sp) o.r = 1; delete o.lock;
  it.growSynced = false; recalc(); sfx('enh_ok'); toast(`🎯 옵션 변경: ${old} → <b>${optName(k)}</b> (${OPT_GRADES[o.g || 0].name})`, 'good', 3600); UI.refresh(); saveGame(); return true;
}
function applyEnh5(uid) {
  { const m = [...SLOTS.map(sl => P.equip[sl]), ...P.bag].find(x => x && x.uid === uid); if (isMythic(m)) { toast('신화 장비는 강화할 수 없습니다', 'warn'); sfx('nope'); return false; } }
  const it = optTargets('enh5').find(x => x.uid === uid); if (!it) { toast('0강인 장비에만 쓸 수 있습니다', 'warn'); sfx('nope'); return false; }
  if (!useCashTicket('enh5')) return false;
  it.enh = Math.min(5, maxEnh(it)); it.growSynced = false; recalc(); sfx('enh_ok'); toast(`⚒️ ${esc(itemLabel(it))} — +5 강화 완료!`, 'good', 3200); UI.refresh(); saveGame(); return true;
}
function redeemCoupon(code) {
  if (!P) return '캐릭터로 접속한 뒤에 쓸 수 있습니다.';
  const key = String(code || '').trim().toUpperCase(); const c = RELEASE && key === 'HCTESTER' ? null : COUPONS[key];
  if (!key) return '쿠폰 번호를 입력하세요.';
  if (!c) { sfx('nope'); return '없는 쿠폰 번호입니다.'; }
  P.coupons = P.coupons || {}; if (P.coupons[key]) { sfx('nope'); return '이미 사용한 쿠폰입니다.'; }
  { const t = bagShort((c.items || []).map(q => ['cons', q[0]])); if (t) { sfx('nope'); return `가방 「${BAG_TAB_NAME[t]}」 칸이 모자랍니다. 자리를 비우고 다시 입력해 주세요 (쿠폰은 아직 쓰이지 않았습니다).`; } }
  P.coupons[key] = true; if (c.gold) P.gold += c.gold;
  for (const [id, n] of c.items || []) addStack('cons', id, n);
  const got = [c.gold ? `골드 ${c.gold.toLocaleString()}` : null].concat((c.items || []).map(([id, n]) => `${CONSUMABLES[id].name} ${n}개`)).filter(Boolean).join(' · ');
  sfx('quest'); toast(`🎟 ${c.name} 등록! ${got}`, 'good', 4000); UI.refresh(); saveGame(); return `✅ ${c.name} 등록 완료 — ${got}`;
}
function quickPotion(type) {
  const order = type === 'hp' ? ['hp_x', 'hp_l', 'hp_m', 'hp_s', 'elixir'] : ['mp_x', 'mp_m', 'mp_s', 'elixir'];   // v0.57: 상급 물약   // 물약이 없으면 엘릭서
  const missing = type === 'hp' ? P.d.maxHp - P.hp : P.d.maxMp - P.mp;
  // 부족한 양에 맞춰 작은 물약부터 고려
  let pick = null; for (const id of order) if (bagCount(id) > 0) { pick = id; if ((CONSUMABLES[id].use[type] || 0) <= missing) break; }
  if (!pick) { toast(type === 'hp' ? 'HP 물약이 없습니다' : 'MP 물약이 없습니다', 'warn'); return; }
  useItem(P.bag.findIndex(e => e.id === pick));
}

// ---------- 맵 로드 ----------
const GROUND = {};
function iso(x, y) { return [(x - y) * HW, (x + y) * HH]; }
function tileColor(t, i, j, theme) {
  const h = ((i * 73856093) ^ (j * 19349663)) >>> 0; const v = (h % 17) / 17;
  if (theme === 'alf') switch (t) {
    case T.GRASS: return `hsl(${150 + v * 14},${48 + v * 8}%,${62 + v * 6}%)`;
    case T.FLOWER: return `hsl(${145 + v * 10},46%,${66 + v * 5}%)`;
    case T.PATH: return `hsl(${270 + v * 10},${30 + v * 10}%,${86 + v * 4}%)`;
    case T.WATER: return `hsl(${185 + v * 8},80%,${64 + v * 4}%)`;
    case T.STONE: return `hsl(${200 + v * 20},${20 + v * 8}%,${86 + v * 5}%)`;
    case T.ARENA: return `hsl(${205 + v * 15},${18 + v * 8}%,${84 + v * 6}%)`;
    case T.WALL: return `hsl(210,25%,${30 + v * 4}%)`;
  }
  if (theme === 'thorn') switch (t) {
    case T.CAVE: return `hsl(${88 + v * 18},${30 + v * 8}%,${48 + v * 6}%)`;
    case T.WALL: return `hsl(120,25%,${20 + v * 4}%)`;
  }
  switch (t) {
    case T.GRASS: return `hsl(${96 + v * 14},${52 + v * 8}%,${58 + v * 6}%)`;
    case T.FLOWER: return `hsl(${100 + v * 10},${50}%,${60 + v * 5}%)`;
    case T.PATH: return `hsl(38,${55 + v * 10}%,${72 + v * 5}%)`;
    case T.WATER: return `hsl(${196 + v * 6},80%,${62 + v * 4}%)`;
    case T.WALL: return `hsl(25,12%,${26 + v * 4}%)`;
    case T.CAVE: return `hsl(${200 + v * 20},12%,${46 + v * 6}%)`;
    case T.ARENA: return `hsl(32,${40 + v * 10}%,${66 + v * 6}%)`;
    case T.STONE: return `hsl(35,${15 + v * 8}%,${78 + v * 6}%)`;
    case T.DIRT: return `hsl(30,${38 + v * 10}%,${58 + v * 6}%)`;
  }
}
function renderGround(m) {
  const c = document.createElement('canvas'); const ox = m.h * HW, oy = 40;
  c.width = (m.w + m.h) * HW; c.height = (m.w + m.h) * HH + 80; const g = c.getContext('2d');
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
    const t = m.get(i, j); let [sx, sy] = iso(i, j); sx += ox; sy += oy;
    g.fillStyle = tileColor(t, i, j, m.theme);
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + HW + 0.6, sy + HH); g.lineTo(sx, sy + TH + 0.6); g.lineTo(sx - HW - 0.6, sy + HH); g.closePath(); g.fill();
    const h = ((i * 2654435761) ^ (j * 40503)) >>> 0;
    if (t === T.FLOWER) { const cols = m.theme === 'alf' ? ['#fff', '#ffc2e2', '#9ff5e4', '#fff3a0'] : ['#fff', '#ffd84d', '#ff8fc4', '#b388ff']; for (let k = 0; k < 3; k++) { g.fillStyle = cols[(h >> (k * 3)) % 4]; g.beginPath(); g.arc(sx - 14 + ((h >> (k * 5)) % 28), sy + 8 + ((h >> (k * 4 + 2)) % 16), 2.2, 0, 7); g.fill(); } }
    if (t === T.GRASS && h % 5 === 0) { g.strokeStyle = 'rgba(60,120,40,.35)'; g.lineWidth = 1.2; const gx = sx - 8 + (h % 16), gy = sy + 14 + (h >> 4) % 8; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx - 2, gy - 5); g.moveTo(gx + 2, gy); g.lineTo(gx + 3, gy - 6); g.stroke(); }
    if ((t === T.CAVE || t === T.ARENA || t === T.DIRT) && h % 4 === 0) { g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(sx + (h % 20) - 10, sy + 16, 4, 2, 0, 0, 7); g.fill(); }
    if (t === T.STONE) { g.strokeStyle = 'rgba(120,100,80,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + HW, sy + HH); g.lineTo(sx, sy + TH); g.lineTo(sx - HW, sy + HH); g.closePath(); g.stroke(); }
    // 물가 테두리
    if (t === T.WATER) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; const e = [[0, -1, sx, sy, sx + HW, sy + HH], [-1, 0, sx - HW, sy + HH, sx, sy], [1, 0, sx + HW, sy + HH, sx, sy + TH], [0, 1, sx, sy + TH, sx - HW, sy + HH]]; for (const [a, b, x1, y1, x2, y2] of e) if (m.get(i + a, j + b) !== T.WATER) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } }
  }
  GROUND[m.id] = { c, ox, oy };
}

// ---------- v0.50 회차(루프) ----------
function loopIdx() { if (!P || !P.mode) return 0; const i = RUN_LOOPS.findIndex(L => L.id === P.mode); return i < 0 ? 0 : i; }   // v0.51: 회차 표에서 찾음
function curLoop() { return RUN_LOOPS[loopIdx()]; }
function lvCap() { return P && P.loopMax ? RUN_LOOPS[Math.min(P.loopMax, RUN_LOOPS.length - 1)].cap : LEVEL_CAP; }
function loopLv(L) { const t = curLoop().lv; if (!t || L == null) return L; for (let i = 1; i < t.length; i++) if (L <= t[i][0]) { const [a, A] = t[i - 1], [b, B] = t[i]; return Math.round(A + (Math.max(L, a) - a) / (b - a) * (B - A)); } return t[t.length - 1][1] + (L - t[t.length - 1][0]); }
// 노말 몬스터 수치 곡선 (Lv 30 이상 몬스터로 맞춘 거듭제곱 [지수, ln 계수]) — 회차 몬스터는 「노말 Lv 95 같은 종류」 값에서 출발해 레벨 비율로 늘린다
const MCURVE = { mob: { hp: [2.377, -0.669], atk: [1.281, 0.092], def: [1.127, -0.394], xp: [1.448, 2.090] },   // v0.51: 일반 몹 공격 · 경험치 곡선 다시 맞춤
  named: { hp: [3.336, -1.623], atk: [1.231, 0.305], def: [1.052, 0.009], xp: [1.448, 3.882] },
  boss: { hp: [4.295, -5.177], atk: [1.284, 0.082], def: [1.134, -0.289], xp: [1.448, 4.574] } };
const LOOP_EXP = { hp: 1.55, atk: 1.0, def: 1.0, xp: 1.7 };   // v0.51: hp 2.0 → 1.55 (회차 후반 처치 시간이 크게 늘던 문제)   // 회차 안에서 레벨이 오를 때 늘어나는 정도 (경험치 1.7 = 레벨업 필요 경험치와 같은 비율 → 레벨마다 잡는 수 일정)
const LOOP_MON = {}, ACT_MEAN = {};
function monKind(d) { return d.boss ? 'boss' : d.named ? 'named' : 'mob'; }
function actMean(k, act, st) {
  const key = k + act + st; if (ACT_MEAN[key] != null) return ACT_MEAN[key];
  const xs = Object.values(MONSTERS).filter(d => monKind(d) === k && (d.act || 0) === act && d[st] > 3 && !d.core && !d.pile && !d.clone && !d.phantom && !d.noSpawn && !d.still).map(d => d[st]);   // v0.54: 하드 소품형 몬스터는 평균에서 뺌
  return ACT_MEAN[key] = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}
// v0.55: 몬스터 수치 곡선을 따로 (회차 · 무한 모드가 함께 씀)
function monStats(d, o, Lh) {
  const k = monKind(d);
  const special = d.core || d.pile || d.clone || d.phantom;
  const actF = k === 'mob' ? 1 : 0.6 + 0.4 * Math.min(7, d.act || 0) / 7;   // 이른 막 보스는 조금 덜 단단하게
  for (const st of ['hp', 'atk', 'def', 'xp']) {
    if (d[st] == null) continue;
    if (d[st] === 0 && st !== 'hp') { o[st] = 0; continue; }
    if (special || (st === 'hp' && d[st] <= 3)) { o[st] = st === 'hp' && d[st] <= 3 ? d[st] : Math.round(d[st] * (st === 'xp' ? 1 : Lh / Math.max(1, d.lv))); continue; }   // 분신 · 기믹 오브젝트: 레벨 비율만
    const mean = actMean(k, d.act || 0, st); const ratio = mean ? clamp(d[st] / mean, 0.85, 1.6) : 1;   // v0.51: 하한 0.6 → 0.85 (하드 서막 몹이 노말 종막보다 약하던 문제)
    const c = MCURVE[k][st]; const ref = Math.exp(c[1]) * Math.pow(95, c[0]);
    o[st] = Math.max(1, Math.round(ref * ratio * Math.pow(Lh / 95, LOOP_EXP[st]) * (st === 'hp' ? actF : 1)));
  }
}
function loopMon(type) {
  const d = MONSTERS[type]; if (!d || !P || !loopIdx() || d.as) return d;   // v0.59 아스가르드: Lv 300 고정 (회차 배율 안 탐)
  const key = P.mode + ':' + type; if (LOOP_MON[key]) return LOOP_MON[key];
  const Lh = loopLv(d.lv), o = Object.assign({}, d, { lv: Lh, baseLv: d.lv, loop: P.mode });
  monStats(d, o, Lh);
  if (P.mode === 'nightmare' && NM_BOSS_HP[type]) o.hp = Math.round(o.hp * NM_BOSS_HP[type]);   // v0.63 N-4 밸런스: 나이트메어 막 보스 HP 배수 (data.js)
  if ((o.boss || o.named) && BOSS_ATK[P.mode] && o.atk > 0) o.atk = Math.round(o.atk * BOSS_ATK[P.mode]);   // v0.93 보스 공격력 (data.js)
  if (P.mode === 'hard' && typeof HARD_ENRAGE !== 'undefined' && HARD_ENRAGE[type]) o.enrageMsg = HARD_ENRAGE[type];   // v0.52 하드 분노 대사
  if (P.mode === 'nightmare' && typeof nmbEnrageMsg === 'function' && nmbEnrageMsg(type)) o.enrageMsg = nmbEnrageMsg(type);   // v0.63 나이트메어 분노 대사
  hbLoopMon(o);   // v0.54 하드 공통 규칙 (분노 55% · 패턴 간격 −12%)
  return LOOP_MON[key] = o;
}
// 퀘스트 보상도 회차 레벨에 맞춰 (경험치 = 그 레벨 필요 경험치 비율, 골드 = 레벨 비율)
const QUEST_ACT_LV = { m: 1, s: 3, a: 10, b: 25, c: 40, d: 55, e: 68, f: 80, g: 90 };
function questLv(id) { const q = QUESTS[id]; return q.minLv || (q.goal && q.goal.kill && MONSTERS[q.goal.kill] && MONSTERS[q.goal.kill].lv) || QUEST_ACT_LV[id[0]] || 1; }
function questReward(id) {
  const r = QUESTS[id].reward; if (!loopIdx()) return { gold: r.gold, xp: r.xp || 0 };
  const L = questLv(id), Lh = loopLv(L);
  return { gold: Math.round((r.gold || 0) * Lh / L), xp: Math.round(Math.min((r.xp || 0) / xpToNext(L), 3) * xpToNext(Lh)) };   // v0.51: 필요 경험치의 3배까지만
}
// 회차마다 따로 저장하는 것: 막 메인 · 서브 퀘스트, 대화 · 방문 기록
const LOOP_Q = id => QUESTS[id] ? !QUESTS[id].global : /^([a-z]\d+|[a-z]_s\d+|s\d+)$/.test(id);   // v0.51: 공용 퀘스트는 QUESTS 의 global 표시로 (새 막 접두사도 자동으로 회차별)
const LOOP_F = k => /^(talk_|visit_)/.test(k);
function switchLoop(mode) {
  if (!P) return; const cur = P.mode || 'normal'; if (mode === cur) return;
  P.loops = P.loops || {}; const q = {}, fl = {};
  for (const id in P.quests) if (LOOP_Q(id)) { q[id] = P.quests[id]; delete P.quests[id]; }
  for (const k in P.flags) if (LOOP_F(k)) { fl[k] = P.flags[k]; delete P.flags[k]; }
  const qi = new Set(Object.values(QUESTS).map(Q => Q.goal && Q.goal.item).filter(Boolean)), items = [];   // v0.51: 퀘스트 수집 아이템도 회차마다 따로
  for (let i = P.bag.length - 1; i >= 0; i--) { const e = P.bag[i]; if (e.kind !== 'equip' && qi.has(e.id)) { items.push({ kind: e.kind, id: e.id, n: e.n }); P.bag.splice(i, 1); } }
  P.loops[cur] = { quests: q, flags: fl, items };
  const nx = P.loops[mode] || { quests: {}, flags: {} };
  Object.assign(P.quests, nx.quests); Object.assign(P.flags, nx.flags);
  for (const e of nx.items || []) if (!addStack(e.kind, e.id, e.n)) P.bag.push({ kind: e.kind, id: e.id, n: e.n });
  P.mode = mode; P.loopSeen = P.loopSeen || {}; const first = !P.loopSeen[mode]; P.loopSeen[mode] = true;
  for (const k in MAP_CACHE) delete MAP_CACHE[k];   // 퀘스트에 따라 달라지는 NPC · 포탈을 다시 만든다
  wpReset();
  G.ending = null; G.storyBgm = null; G.allies = [];
  questReadyNotified = {}; for (const id in P.quests) if (questActive(id) && questDone(id)) questReadyNotified[id] = true;
  jingle('rewind'); loadMap('town'); recalc(); P.hp = P.d.maxHp; P.mp = P.d.maxMp;
  const L = curLoop();
  toast(first && L.firstToast ? L.firstToast : `${L.switchToast || `📜 ${L.name} 회차로 돌아왔다.`} (진행은 그 회차에서 멈춘 곳부터)`, 'good', 5000);
  saveGame(); UI.refresh(); UI.questTracker(); hardOnSwitch(first); nmbOnSwitch(first);   // v0.63 나이트메어 「세 번째 아침」   // v0.52 하드 첫 진입 이야기 · 「같은 아침」
}
// 하드 이상: 서막 · 1막 메인 퀘스트를 「기억으로 건너뛰기」 (v0.51.1: 남은 퀘스트의 경험치 · 골드 절반, 아이템 없음)
const SKIP_ACTS = { 0: ['m1', 'm2', 'm3', 'm4', 'm5'], 1: ['a0', 'a1', 'a2', 'a3', 'a4'] };
function canSkipAct(a) { if (!loopIdx()) return false; const ids = SKIP_ACTS[a]; if (!ids || ids.every(id => P.quests[id] && P.quests[id].state === 'done')) return false; return a === 0 || SKIP_ACTS[a - 1].every(id => P.quests[id] && P.quests[id].state === 'done'); }
function skipAct(a) {
  if (!canSkipAct(a)) return;
  let xp = 0, gold = 0; for (const id of SKIP_ACTS[a]) { if (!(P.quests[id] && P.quests[id].state === 'done')) { const r = questReward(id); xp += Math.round(r.xp / 2); gold += Math.round(r.gold / 2); } P.quests[id] = { state: 'done', prog: 0, skipped: true }; }   // v0.51.1: 남은 퀘스트 보상의 절반 (아이템 제외)
  for (const k in MAP_CACHE) delete MAP_CACHE[k];
  sfx('thread_unravel'); toast(`🧵 ${a === 0 ? '서막' : '1막'}의 기억이 되살아났다 — 메인 퀘스트를 건너뛰었다. (경험치 · 골드 절반)`, 'good', 3600); P.gold += gold; if (xp) gainXp(xp, 'quest');
  saveGame(); UI.questTracker(); UI.refresh();
}
// 다음 회차가 열릴 때: 레벨 상한이 오르고 보관 경험치가 한꺼번에 들어온다
function unlockLoop(i) {
  if ((P.loopMax || 0) >= i) return; P.loopMax = i;
  if (P.xpBank > 0) { const b = P.xpBank; P.xpBank = 0; gainXp(b, 'bank'); toast(`📦 보관 경험치 ${b.toLocaleString()} 가 반영되었다`, 'good', 3200); }
}
function makeLoopEmblem(name, L) { const it = makeActEmblem('hel', L); it.name = `${name}의 엠블럼`; return it; }
function spawnMob(type, x, y, spawn, elite) {
  const d = infMon(type) || loopMon(type); const e = elite ? 1 : 0;   // v0.55 무한 모드: 기준 레벨 + 단계
  const mob = {
    id: UID++, type, d, x, y, sp: spawn, elite: !!elite,
    maxHp: Math.round(d.hp * (e ? 2.6 : 1) * j3MobHp(d)), atk: Math.round(d.atk * (e ? 1.35 : 1)), def: d.def, mdef: Math.round(d.def * 0.7),
    spd: d.spd, size: (d.size || 1) * (e ? 1.2 : 1), face: Math.random() * 6.28, state: 'idle', t: rand(0, 2), atkCd: rand(0.5, 1.5), wind: 0,
    stun: 0, slow: 0, poison: null, flash: 0, aggro: false, wander: null, anim: Math.random() * 10, pat: 0, patCd: 2.5, phase: 0,
  };
  mob.hp = mob.maxHp;
  nmSpawn(mob);   // v0.60 나이트메어: 엘리트 변이
  ldMobWarm(mob); G.mobs.push(mob); return mob;
}
function randomFloor(m, cx, cy, r) { for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, rr = Math.random() * r; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (!m.isBlocked(x, y)) return [x, y]; } return [cx, cy]; }

function loadMap(id, x, y) {
  let m = infLoadMap(id); if (!m && id.startsWith('inf_')) id = 'town';   // v0.55 무한 모드: 기억의 섬 · 틈의 쉼터
  m = m || getMap(id); G.map = m; if (P) P.mapSeq = (P.mapSeq || 0) + 1;   // v0.23: 맵을 옮길 때마다 증가 → 아이템 잠금 해제 기준
  if (!GROUND[id] && !m.art) renderGround(m);
  G.twinT = null; G.fireTrail = []; G.lava = null; G.flameLines = null; G.fog = null; G.hl = null; G.scale = null; G.mobs = []; G.projs = []; G.tele = []; G.drops = G.drops.filter(() => false); G.fx = []; G.delayed = []; G.bossTarget = null;
  for (const s of m.spawns) for (let k = 0; k < s.n; k++) { const [mx, my] = randomFloor(m, s.x, s.y, s.r); spawnMob(s.type, mx, my, s, Math.random() < (m.eliteRate || curLoop().elite)); }
  for (const u of m.uniques) { if (nmNoUnique(m, u)) continue; if (nmbSkipUnique(m, u)) continue; const mob = spawnMob(u.type, u.x, u.y, null, false); mob.unique = true; }   // v0.61 나이트메어: 협공 네임드는 자기 맵에 없음
  if (x == null || m.isBlocked(x, y)) { x = m.start.x; y = m.start.y; }
  PS.x = x; PS.y = y; PS.target = null; P.mapId = id;
  G.allies = G.allies.filter(a => !a.turret || a.kind === 'titan'); for (const a of G.allies) { a.x = x; a.y = y; a.wind = 0; a.onWind = null; }   // v0.38 소환수는 맵을 따라옴
  G.portalLock = true; PS.noHeal = false;   // v0.40: 주석 속에 묻혀 있던 줄을 살림 (도착하자마자 포탈을 다시 타지 않게)
  if (!P.flags['visit_' + id]) { P.flags['visit_' + id] = true; setTimeout(questCheck, 50); }
  const [cx, cy] = iso(PS.x, PS.y); G.cam.x = cx; G.cam.y = cy;
  UI.mapName(m.name); UI.drawMinimapBase(); saveGame(); sfx('portal'); ambSync();
  const hbm = nmBossMsg(m) || hardBossMsg(m);   // v0.52 하드: 보스방 입장 대사 · v0.63 나이트메어
  if (hbm) setTimeout(() => toast(faceTag(hbm[0]) + hbm[1], 'boss', 4000), 400); else if (m.bossMsg) setTimeout(() => toast(faceTag(m.bossFace) + m.bossMsg, 'boss', 3500), 400);
  hardMapEnter(m); infMapEnter(m); asMapEnter(m);   // v0.59 아스가르드
  nmMapEnter(m);   // v0.60 나이트메어: 보스방 HP 기억
  hlMapEnter(m);   // v0.67 헬 H5-2: 제한 시간 · 되감기 · 광폭화 (hell_boss.js — 아스가르드 포함, 사망 기억 G.hlKeep 을 씀)
  nmcReset(); nmbMapEnter(m); nmcRoomEnter();   // v0.63 N-3 계약 게이지 0 · 룬 족쇄 · 티르 · 이야기
  j3TrialEnter(m);   // v0.77 길의 시험
  if (m.bossRoom) mythRoomEnter();   // v0.58 신화 걀라르호른: 보스방 입장
  ldMap(m);   // v1.05 이 맵에 필요한 그림을 다 받을 때까지 로딩 창
}

// ---------- 전투 ----------
function addText(x, y, txt, col, big) { G.fx.push({ k: 'text', x, y, z: 0, txt, col, big, t: 0, max: 0.9 }); }
function addFx(o) { o.t = 0; G.fx.push(o); }
// v0.9: pixelfx 이펙트 (art/fx/make_fx.py 로 구운 시트). key 는 FX_ART 의 이름, h 는 땅에서 띄울 높이(화면 px), a 는 방향
function addPx(key, x, y, o) { if (typeof FX_ART === 'undefined' || !FX_ART[key]) return; const M = FX_ART[key]; const f = Object.assign({ k: 'px', key, x, y, max: M.n / M.fps / ((o && o.spd) || 1) }, o || {}); addFx(f); if (f.t0 && !f.loop) f.t = Math.min(f.max, f.t0); }   // v0.74 t0: 중간부터 · spd: 빠르기 · gl: 바닥 층 · rot: 끝까지 돌림 · loop · al: 진하기
function mobRadius(m) { return 0.35 * m.size; }   // 몸 크기 (걷기 · 밀어내기 · 보스가 때리는 거리)
// v0.75 보스 피격 판정: 플레이어 · 소환수의 공격이 닿는 크기만 넓힘. 인간형 보스의 옛 판정을 1 × 1 로 보고 막 보스 3 × 3 · 네임드 2.5 × 2.5 (v0.75.1) · 용은 5 × 5
const HURT_DRAGON = { fafnir: 1, nidhogg: 1, jormungandr: 1 }, HURT_BOSS = 3, HURT_NAMED = 2.5, HURT_DRAGON_R = 4.5;   // 4.5 = 인간형 보스 옛 반지름 0.9 × 5
function mobHurt(m) { const r = mobRadius(m); if (!m.d.boss && !m.d.named) return r; return Math.max(r, HURT_DRAGON[m.d.art || m.type] ? HURT_DRAGON_R : r * (m.d.boss ? HURT_BOSS : HURT_NAMED)); }
// 넓힌 판정에 스친 투사체: 몸에 가장 가까워진 순간에 맞음(그 앞에 졸개 · 기믹이 있으면 그쪽이 먼저). 그 너머의 다른 적을 겨눈 것이면 지나감
function projGraze(p, end) {
  for (const m of G.mobs) {
    if (m.dead || p.hit.has(m) || m.hp <= 0 || m.hidden || m.d.noHit || !(m.d.boss || m.d.named)) continue;
    const d = Math.hypot(m.x - p.x, m.y - p.y), g = p.gz || (p.gz = new Map()), o = g.get(m);
    if (d >= mobHurt(m) + p.size && !(o && o.near)) continue;
    if (!o) { g.set(m, { d, near: false }); if (!end) continue; }
    const q = g.get(m); if (d < q.d) { q.near = true; q.d = d; if (!end) continue; }
    if (!q.near) { q.d = d; continue; }
    const sp = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / sp, uy = p.vy / sp, left = Math.max(0, p.ttl) * sp;
    if (!end && G.mobs.some(o2 => { if (o2 === m || o2.dead || o2.hp <= 0 || o2.d.noHit || p.hit.has(o2)) return false; const rx = o2.x - p.x, ry = o2.y - p.y, al = rx * ux + ry * uy; return al > 0 && al < left && Math.abs(-rx * uy + ry * ux) < mobRadius(o2) + p.size; })) { q.near = false; continue; }
    return m;
  }
  return null;
}

function mobInvul(m) { return !!(m.d.noHit || m.gim || m.judg || m.hidden || (m.ember && m.ember.ph !== 'down')); }   // v0.91: 기믹 무적 — 때리기 · 번개 룬 · 독 · 화상이 같이 씀
function setBurn(m, dps) { const b = m.burn; if (b && b.t > 0 && b.dps > dps * 1.001) return; m.burn = { dps, t: 3, acc: b && b.t > 0 ? b.acc : 0 }; }   // v0.91: 약한 화상이 센 화상을 덮지 않음
function dotTick(m, d, col) {   // 독 · 화상 한 박자
  if (mobInvul(m)) return; const G0 = bgPre(m, d); d = G0 > 0 ? hbDmgIn(m, G0, { dot: true }) : 0; if (!(d > 0)) return;
  if (m.roar && m.roar.ph === 'gauge') { m.roar.gauge = Math.max(0, m.roar.gauge - d); addText(m.x, m.y, '' + d, '#ffd84d'); return; }
  d = bgCut(m, d); if (!(d > 0)) return;
  m.hp -= d; addText(m.x, m.y, '' + d, col); hbHit(m, d, { dot: true }); if (m.hp <= 0 && !m.dead) killMob(m);
}
function damageMob(mob, mult, opts) {
  if (mob.d.noHit) return;   // v0.52 헬의 시험: 헬은 싸우지 않음
  if (mob.hp <= 0 || mobInvul(mob)) return;   // v0.41 스바르트오름 잠수 · 레바테인 솟구침 중 무적   // v0.32: 파프니르 기믹 중에는 무적 · v0.40 브륀힐드 심판 중에도
  opts = opts || {};
  if (mob.mistOn && !mob.d.mistclone) mistReveal(mob);   // v0.43 무르크: 분신 사이에서 진짜를 때림 → 3초 경직
  const type = opts.type || CLASSES[P.cls].type;
  let dmg = (type === 'mag' ? P.d.matk : P.d.atk) * mult * rand(0.9, 1.1);
  const isBoss = !!mob.d.boss;
  let def = (type === 'mag' ? mob.mdef : mob.def) * (1 - P.d.pen);
  const mga = type !== 'mag' && !opts.dot && !opts.ally ? buffSum('magAdd') : 0;   // v0.38 마검 해방: 물리 공격에 마법 피해 추가
  if (mob.vnRot > 0) def *= 1 - mob.vnRotK;   // v0.81 베놈 「부식」
  if (opts.penMul) def *= 1 - opts.penMul;   // v0.83 차징 랜스: 원래 방어 무시와 곱연산
  if (opts.noDef) def = 0;   // v0.79 철갑탄 · 룬 탄
  if (opts.bossMul && (mob.d.boss || mob.d.named)) dmg *= opts.bossMul;
  if (!opts.dot) { if (isBoss) { dmg *= 1 + P.d.bossDmg; def *= 1 - P.d.bossDef; } else dmg *= 1 + P.d.normDmg; dmg *= passiveDmgMul(mob); }   // v0.31 부위 전용 옵션 · 패시브
  if (!isBoss && PS.mpBack > 0 && !opts.dot && !opts.ally) { P.mp = Math.min(P.d.maxMp, P.mp + PS.mpBack); addText(PS.x, PS.y - 0.6, '+' + Math.round(PS.mpBack) + ' MP', '#7fb6ff'); PS.mpBack = 0; }   // 반지: 사용한 MP 일부 회복(스킬 1회당 1번)
  dmg *= 60 / (60 + def);
  dmg *= nmDmgMul(mob);   // v0.60 나이트메어: 수호 · 실 묶인 · 변이 각인
  if (!opts.ally) dmg *= nmcAtkMul() * nmbDmgMul(mob, opts);   // v0.63 계약 스킬 공격 · N-3 보스 (방패 정면 · 맹세의 파기)
  dmg *= j3DmgMul(mob, opts);   // v0.77 3차 고유 장치
  dmg *= 1 + infThreadVal('dmg');   // v0.57 무한: 실 (주는 피해) · v1.12 소환수 · 포탑이 준 피해에도
  if (mga) dmg += P.d.atk * mult * mga * 60 / (60 + mob.mdef * (1 - P.d.pen));
  let crit = Math.random() < P.d.crit + j3Crit(mob, opts) || PS.nextCrit || opts.crit; if (PS.nextCrit && !opts.dot) PS.nextCrit = false;
  if (opts.dot || opts.flat) crit = false; opts.cr = crit;   // v0.81 갬블러 판돈
  if (crit) dmg *= P.d.critDmg + j3CritDmg(mob, opts);
  dmg = Math.max(1, Math.round(opts.flat || dmg));   // v0.81 flat: 모아 둔 피해를 그대로 (리퍼 「죽음의 예고」)
  if (mob.vuln > 0) dmg = Math.round(dmg * 1.5);
  if (mob.d.gimmick === 'mirror' && !inLight(mob.x, mob.y)) dmg = Math.max(1, Math.round(dmg * SHADOW_CUT));   // v0.49 헬의 그림자: 빛줄기 밖 90% 감소   // v0.40 힐디스빈 기절 · 브륀힐드 멈춤: 받는 피해 +50%
  const rn = opts.dot ? null : equippedRunes(); if (rn && rn.fixed) dmg += P.lv * 6 * rn.fixed;   // v0.32 고정의 룬
  const pre = bgPre(mob, dmg), shown = dmg;   // v0.93 버티기: 치명 피해로 상태가 바뀌는 보스는 먼저 자름
  dmg = mob.j3 ? j3TrialIn(mob, dmg) : pre > 0 ? hbDmgIn(mob, pre, opts) : 0; if (dmg <= 0 && pre > 0) { addText(mob.x, mob.y, '막힘', '#9aa'); return; }   // v0.54 하드 보스 기믹: 감소 · 약점 · 무적
  if (mob.roar && mob.roar.ph === 'gauge') { mob.roar.gauge = Math.max(0, mob.roar.gauge - dmg); mob.flash = 0.12; addText(mob.x, mob.y, crit ? dmg + '!' : '' + dmg, '#ffd84d', crit); G.bossTarget = mob; if (!opts.dot) { sfx(crit ? 'crit' : 'hit'); addPx(crit ? 'crit' : 'hit', mob.x, mob.y, { h: 34 * mob.size }); } return; }   // v0.35 흐룽니르 포효: 피해가 노란 게이지를 깎음
  const cut = pre > 0 ? bgCut(mob, dmg) : 0, hold = cut < dmg || pre < shown, real = pre < shown ? shown : dmg; dmg = cut;   // v0.93 버티기: 깎이는 몫만 줄고 숫자 · 직업 장치는 그대로
  mob.hp -= dmg; mob.flash = 0.12; mob.aggro = true; PS.combatT = COMBAT_HOLD;
  hbHit(mob, dmg, opts);   // v0.54
  j3OnHit(mob, real, opts);
  nmcDmg(mob, dmg); nmbHit(mob, dmg);   // v0.63 계약 게이지 · 룬 족쇄의 룬
  if (rn) runeProcs(mob, real, rn);
  if (opts.stun) mob.stun = Math.max(mob.stun, (mob.d.boss || mob.d.named) ? opts.stun * 0.35 : opts.stun);
  if (opts.slow) mob.slow = Math.max(mob.slow, opts.slow);
  const pz = buffSum('poison'); if (pz && !opts.dot) mob.poison = { dps: P.d.atk * pz, t: 3 };
  if (opts.burn) setBurn(mob, P.d.atk * 0.12);
  const cl = !opts.dot && !opts.clone && !opts.ally ? buffSum('clone') : 0;   // v0.38 그림자 분신술: 분신 2체가 따라 벰
  if (cl) for (let i = 1; i <= 2; i++) G.delayed.push({ t: 0.1 * i, fn: () => { if (!mob.dead && mob.hp > 0) { addFx({ k: 'trail', x1: PS.x + (i === 1 ? -0.6 : 0.6), y1: PS.y + 0.4, x2: mob.x, y2: mob.y, col: '#3a4a7a', max: 0.18 }); damageMob(mob, mult * cl, { type, clone: true, noKnock: true }); } } });
  if (!opts.dot) { const ha = Math.atan2(mob.y - PS.y, mob.x - PS.x), done = opts.sk ? skHitPx(opts.sk, mob, ha) : false; if (crit || !done) addPx(crit ? 'crit' : (opts.zap ? 'zap' : 'hit'), mob.x, mob.y, { h: 16 * mob.size, a: ha, hitFx: true }); }   // v0.74 스킬별 타격 그림
  addText(mob.x, mob.y, crit ? real + '!' : '' + real, hold ? '#aeb8c8' : crit ? '#ffcf3f' : (opts.col || (opts.dot ? '#9be36b' : '#fff')), crit);
  if (mob.d.boss || mob.d.named) G.bossTarget = mob;
  if (!opts.dot) { sfx(crit ? 'crit' : 'hit'); if (!opts.noKnock && !mob.d.boss && !mob.d.named) { const src = opts.ally || PS; const a = Math.atan2(mob.y - src.y, mob.x - src.x); tryMove(mob, Math.cos(a) * 0.12, Math.sin(a) * 0.12, mobRadius(mob)); } }
  if (mob.hp <= 0) killMob(mob);
}
// ---------- v0.32 룬 부여 ----------
function equippedRunes() { const r = {}; let any = false; for (const sl of RUNE_SLOTS) { const it = P.equip[sl]; if (it && it.rune) { r[it.rune] = (r[it.rune] || 0) + 1; any = true; } } return any ? r : null; }
function runeProcs(mob, dmg, rn) {
  const big = mob.d.boss || mob.d.named;
  if (rn.frost && Math.random() < 1 - Math.pow(0.85, rn.frost)) { if (big) mob.slow = Math.max(mob.slow, 2); else { mob.stun = Math.max(mob.stun, 1.5); mob.frozen = 1.5; } addText(mob.x, mob.y - 0.7, big ? '둔화' : '빙결!', '#9fe4ff'); }
  if (rn.burn && Math.random() < 1 - Math.pow(0.8, rn.burn)) { setBurn(mob, (CLASSES[P.cls].type === 'mag' ? P.d.matk : P.d.atk) * 0.15 * rn.burn); addText(mob.x, mob.y - 0.7, '화상', '#ff9a3c'); }
  if (rn.shock && Math.random() < 1 - Math.pow(0.85, rn.shock)) {
    const near = G.mobs.filter(o => o !== mob && !o.dead && !mobInvul(o) && Math.hypot(o.x - mob.x, o.y - mob.y) < 4).sort((a, b) => Math.hypot(a.x - mob.x, a.y - mob.y) - Math.hypot(b.x - mob.x, b.y - mob.y)).slice(0, 3);
    for (const o of near) { const d = Math.max(1, Math.round(dmg * 0.4)); addFx({ k: 'bolt', x1: mob.x, y1: mob.y, x2: o.x, y2: o.y, max: 0.3 }); damageMob(o, 0, { flat: d, dot: true, noKnock: true, col: '#ffe066' }); }
  }
}
function runeTargets() { const out = []; for (const sl of RUNE_SLOTS) if (P.equip[sl]) out.push({ it: P.equip[sl], eq: true }); for (const e of P.bag) if (e.kind === 'equip' && RUNE_SLOTS.includes(e.slot)) out.push({ it: e, eq: false }); return out; }
function applyRune(it, kind) {
  if (!it || !RUNES[kind] || !RUNE_SLOTS.includes(it.slot)) return false;
  if (!P.cheat) {
    if (bagCount('redrune') < RUNE_COST.redrune) { toast(`붉은 룬이 부족합니다 (${RUNE_COST.redrune}개 필요)`, 'warn'); sfx('nope'); return false; }
    if (P.gold < RUNE_COST.gold) { toast('골드가 부족합니다', 'warn'); sfx('nope'); return false; }
    removeStack('redrune', RUNE_COST.redrune); P.gold -= RUNE_COST.gold;
  }
  it.rune = kind; recalc(); sfx('buff'); toast(`${runeIco(kind)} ${esc(itemLabel(it))}에 <span style="color:${RUNES[kind].color}">${RUNES[kind].name}</span>을(를) 새겼다!`, 'good', 2600); saveGame(); UI.refresh(); return true;
}
function killMob(mob) {
  if (mob.x < -50 || mob.y < -50) { mob.x = PS.x; mob.y = PS.y; }   // v0.91: 기믹으로 화면 밖에 있을 때 쓰러지면 전리품은 플레이어 곁에
  mob.hp = 0; mob.dead = true;
  if (!mob.d.odPart && nmUndead(mob)) return;   // v0.60 나이트메어 💀 망자의: 한 번 다시 일어남
  const d = mob.d;
  if (d.odPart) { hbKill(mob); return; }   // v0.98 오딘의 까마귀 · 말: 보상 없음
  if (d.still && mob.type.startsWith('hb_')) { hbKill(mob); return; }   // v0.54 하드 소품: 보상 없음
  if (d.pastme) { j3TrialWin(mob); return; }   // v0.77 길의 시험
  j3Kill(mob);
  if (d.mistclone) { mistCounter(mob); return; }   // v0.43 무르크의 안개 분신: 가짜를 때리면 안개 주먹 반격
  if (d.clone) { addPx('poof', mob.x, mob.y, { sc: 1.2 }); addText(mob.x, mob.y - 0.6, '환영이었다!', '#b9a8ff'); return; }
  if (d.phantom) { addPx('poof', mob.x, mob.y, { sc: 1.4 }); phantomKill(); return; }
  if (d.core) { addPx('poof', mob.x, mob.y, { sc: 1.6 }); if (d.pile) pileKill(); else coreKill(); return; }   // v0.41 레바테인의 불씨 핵   // v0.40 발키리의 환영: 경험치 · 전리품 없음
  if (d.twin) twinKill(mob);   // v0.40 쌍둥이 마녀
  if (d.boss && !mob.infBoss) tryActEmblem(mob);   // v0.55: 균열 보스는 스토리 진행 · 문장 · 퀘스트에 넣지 않음
  infKill(mob);   // v0.55 무한 모드: 균열 게이지 · 보스
  asKill(mob);   // v0.59 아스가르드: 보스방 끝 · 「같은 날」 깃털
  nmKill(mob);   // v0.60 나이트메어: 악몽의 정수
  nmbKill(mob);   // v0.63 나이트메어 N-3: 룬 족쇄 · 티르 · 실 끊기
  hardKill(mob);   // v0.52 하드: 금이 간 룬 · 헤르모드 → 하드 엔딩
  if (mob.type === 'hel' && questActive('g6')) setTimeout(startEnding, 2600);   // v0.51: 클리어 뒤 다시 잡을 때는 엔딩 반복 안 함   // v0.49 엔딩   // v0.42 막 보스 최초 클리어 엠블럼
  if (mob.revived) { addPx('poof', mob.x, mob.y, { sc: 1.4 }); if (!mob.odBorn) addText(mob.x, mob.y - 0.6, '다시 쓰러졌다!', d.glow); return; }   // v0.35 환술사의 분신: 경험치 · 전리품 없음
  mythOnKill(mob);   // v0.58 신화: 티르빙(처치 발동) · 드라우프니르(9번째 처치마다 한 번 더)
  addPx('poof', mob.x, mob.y, { sc: Math.min(1.6, 0.7 + mob.size * 0.35) });
  const lvDiff = P.lv - d.lv; let xp = d.xp * (mob.elite ? 3 : 1); if (lvDiff > 5) xp *= Math.max(0.1, 1 - (lvDiff - 5) * 0.15);
  gainXp(Math.round(xp * (1 + pv('c_learn') + pfx('xpP')) * infAutoMul('xpgold')), d.boss || d.named ? 'boss' : 'kill');
  if (!PS.dead && pfx('killHp')) P.hp = Math.min(P.d.maxHp, P.hp + P.d.maxHp * pfx('killHp'));   // v0.42
  if (!PS.dead && pfx('killMp')) P.mp = Math.min(P.d.maxMp, P.mp + P.d.maxMp * pfx('killMp'));
  if (plv('sb_p_hunger') && !PS.dead) P.mp = Math.min(P.d.maxMp, P.mp + P.d.maxMp * pv('sb_p_hunger'));   // v0.38 마검사 패시브 (광전사 피의 갈증은 3차로 옮김)
  P.kills[mob.type] = (P.kills[mob.type] || 0) + 1;
  if (!mob.infBoss && !nmQuestKill(mob)) questKill(nmbKillType(mob));   // v0.63: 룬 족쇄 = 6막 · 티르 = 종막 처치로 셈   // v0.61 나이트메어 협공: 둘 다 쓰러져야
  // 드랍
  const gold = Math.round(d.lv * rand(2, 5) * (mob.elite ? 3 : 1) * (d.boss ? 40 : d.named ? 15 : 1) * (1 + P.d.goldP + pv('th_p_greed') + pfx('goldP')) * infGoldMul() * infAutoMul('xpgold'));   // v0.56: 자동전투 ×0.7
  if (Math.random() < 0.7 || d.boss || d.named) dropAt(mob.x, mob.y, { kind: 'gold', n: gold });
  const ilv = clamp(d.lv + Math.round(rand(-1, 1.4)), 1, lvCap());
  const act = dropAct(mob), LD = loopDrop();   // v0.58: 고대 세트는 그 막 (무한 모드는 그 섬의 막)
  if (d.boss || mob.infBoss) {   // v0.55: 무한 모드 균열 보스는 네임드도 보스 상자
    const AB = mob.infBoss && infAutoBox();   // v0.56: 자동전투면 장비 2개 · 무기 없음
    if (AB) { for (let i = 0; i < AB.equip; i++) dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(randomSlot(true), ilv, Math.max(1, rollRarity(3)), null, act) }); }
    else {
    dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(randomSlot(true), ilv, Math.max(3, LD.main - 1), null, act) });   // v0.58: 확정 1개 = 영웅 (나이트메어 · 헬은 주력−1)
    for (let i = 0; i < 3; i++) dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(randomSlot(true), ilv, Math.max(1, rollRarity(3)), null, act) });
    dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip('weapon', ilv, Math.max(2, rollRarity(3)), CLASS_WEAPON[P.cls], act) });
    }
    if (!mob.infBoss) firstTopBonus(mob, ilv, act);   // v0.58 막 최종 보스 그 회차 첫 처치: 장비 1개 더
    dropAt(mob.x, mob.y, { kind: 'cons', id: 'stone', n: 3 }); { const dn = (d.act || 0) + (mob.infBoss ? 0 : 2); if (dn > 0) dropAt(mob.x, mob.y, { kind: 'cons', id: 'dust', n: dn }); }   // v0.94: 스토리 보스 +2   // v0.31: 축복의 가루 = 막 번호(서막 0 · 1막 1 · 2막 2 …)
    if (Math.random() < 0.5) dropAt(mob.x, mob.y, { kind: 'cons', id: 'ap_e', n: 1 });
    if (Math.random() < 0.08) dropAt(mob.x, mob.y, { kind: 'cons', id: 'jobscroll', n: 1 });
  } else if (d.named) {
    if (isHard() && !G.map.inf && !mob.infBoss) dropAt(mob.x, mob.y, { kind: 'loot', id: 'h_namemark', n: (d.act || 0) >= 5 ? 2 : 1 });   // v0.57: 하드 스토리 네임드 → 영웅 공용 스킬북 제작 재료
    dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(randomSlot(false), ilv, Math.max(2, rollRarity(2)), null, act) });
    dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(randomSlot(false), ilv, Math.max(1, rollRarity(2)), null, act) });
    dropAt(mob.x, mob.y, { kind: 'cons', id: 'stone', n: 2 });
    if (Math.random() < 0.3) dropAt(mob.x, mob.y, { kind: 'cons', id: Math.random() < 0.6 ? 'ap_e' : 'sp_e', n: 1 });   // v0.42: SP 비약 비중 50 → 40%
    if (Math.random() < 0.03) dropAt(mob.x, mob.y, { kind: 'cons', id: 'jobscroll', n: 1 });
  } else {
    if (Math.random() < (mob.elite ? 0.65 : infOn() ? 0.12 : 0.1) * infAutoMul('equip')) { const it = makeEquip(Math.random() < 0.3 ? 'weapon' : randomSlot(false), ilv, mob.elite ? Math.max(1, rollRarity(1)) : rollRarity(0), Math.random() < 0.6 ? CLASS_WEAPON[P.cls] : null, act); dropAt(mob.x, mob.y, { kind: 'item', item: it }); }
    if (Math.random() < 0.09) dropAt(mob.x, mob.y, { kind: 'cons', id: rollPotion('hp', d.lv), n: 1 });   // v0.72: 몬스터 레벨에 맞는 등급 (data.js POTION_DROP)
    if (Math.random() < 0.06) dropAt(mob.x, mob.y, { kind: 'cons', id: rollPotion('mp', d.lv), n: 1 });
    if (Math.random() < (mob.elite ? 0.3 : 0.025) * infAutoMul('mat')) dropAt(mob.x, mob.y, { kind: 'cons', id: 'stone', n: 1 });
    if (Math.random() < 0.0015) dropAt(mob.x, mob.y, { kind: 'cons', id: 'jobscroll', n: 1 });
    if (Math.random() < 0.0015) dropAt(mob.x, mob.y, { kind: 'cons', id: 'ap_e', n: 1 });
    if (Math.random() < 0.001) dropAt(mob.x, mob.y, { kind: 'cons', id: 'sp_e', n: 1 });   // v0.42: SP 비약 0.15% → 0.1%
  }
  dropPassiveBook(mob);
  ancientDrops(mob);   // v0.58 나이트메어 · 헬 스토리: 고대 파편 · 고대 무기 제작서
  if (mob.draupnir) draupnirBonus(mob, gold, ilv, act);
  for (const l of d.loot) {
    const L = LOOT[l];
    if (l === 'frostrune') { if (Math.random() < (d.boss || d.named ? 1 : mob.elite ? 0.3 : 0.06)) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: d.boss || d.named ? 2 : 1 }); continue; }   // v0.35 3막 룬 재료
    if (l === 'redrune') { if (Math.random() < (d.boss || d.named ? 1 : mob.elite ? 0.3 : 0.06)) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: d.boss || d.named ? 2 : 1 }); continue; }   // v0.32 룬 부여 재료
    if (L.quest) {
      const qd = QUEST_DROPS[l];   // v0.51: 퀘스트 전리품은 data.js 표로 (q: 진행 중이어야 할 퀘스트 · p: 확률 · max: 가방에 이만큼까지)
      if (qd && (!qd.q || questActive(qd.q)) && (qd.max == null || bagCount(l) < qd.max) && Math.random() < qd.p) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
    } else if (Math.random() < (d.boss || d.named ? 1 : 0.35) * infAutoMul('mat')) { dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 }); const pw = !L.mat && POW_DROP.find(q => d.lv >= q[0]); if (pw) dropAt(mob.x, mob.y, { kind: 'loot', id: 'alpow', n: pw[1] }); }   // v0.73
  }
  if (d.boss || d.named) { for (const o of G.mobs) if (o.d.clone && !o.dead) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.2 }); }
    G.bossTarget = null; toast(`★ ${d.name} 토벌!`, 'boss', 3000); sfx('victory'); }
  const seq = P.mapSeq;   // v0.91: 맵을 나갔다 오면 새로 채워지므로, 떠나기 전의 되살리기는 버림
  if (mob.sp && !(G.map && G.map.id === 'as_hall')) setTimeout(() => { if (P && P.mapSeq === seq && G.map && mob.sp && G.map.spawns.includes(mob.sp)) { const [x, y] = randomFloor(G.map, mob.sp.x, mob.sp.y, mob.sp.r); if (Math.hypot(x - PS.x, y - PS.y) > 7) spawnMob(mob.type, x, y, mob.sp, Math.random() < curLoop().elite); else spawnMob(mob.type, ...randomFloor(G.map, mob.sp.x, mob.sp.y, mob.sp.r), mob.sp, false); } }, questNeedsMob(mob.type) ? 7000 + Math.random() * 3000 : 18000 + Math.random() * 8000);   // v0.42: 진행 중인 퀘스트에 필요한 몬스터는 7~10초
}
function knownDrop(o) { return o.kind === 'cons' ? !!CONSUMABLES[o.id] : o.kind === 'loot' ? !!LOOT[o.id] : o.kind === 'item' ? !!o.item : true; }
function dropAt(x, y, o) { if (!knownDrop(o)) { console.error('없는 아이템 드랍', o.kind, o.id); return; }   // v0.76: 정의가 없는 아이템은 떨어뜨리지 않음 (그리다가 게임이 멈춤)
  const a = Math.random() * 6.283, r = rand(0.2, 1.0); o.x = x + Math.cos(a) * r; o.y = y + Math.sin(a) * r; if (G.map.isBlocked(o.x, o.y)) { o.x = x; o.y = y; } o.t = 0; o.z = 0; G.drops.push(o);  if ((o.kind === 'item' && o.item.rarity >= 3) || ((o.kind === 'cons' || o.kind === 'loot') && itemGrade(o) >= 4)) sfx('rare'); }

// v0.30.1: 경험치는 이 세 곳에서만 들어온다 — kill(몬스터 처치) · quest(퀘스트 보상) · boss(보스 · 네임드 클리어 보상). 다른 출처는 무시
const XP_SOURCES = ['kill', 'quest', 'boss', 'bank'];
function gainXp(n, src) {
  if (!XP_SOURCES.includes(src)) { console.warn('gainXp: 허용되지 않은 경험치 출처', src); return; }
  if (!(n > 0)) return;
  if (P.lv >= lvCap()) {   // v0.50 상한에서는 다음 회차용 「보관 경험치」로 (최대 1레벨분)
    const mx = xpToNext(lvCap()); if ((P.xpBank || 0) < mx) { const add = Math.min(n, mx - (P.xpBank || 0)); P.xpBank = (P.xpBank || 0) + add; slogXp(add); addText(PS.x, PS.y - 0.4, `+${add} 보관`, '#9fb6c8'); }
    return;
  }
  P.xp += n; slogXp(n); addText(PS.x, PS.y - 0.4, `+${n} EXP`, '#b6f0ff');
  if (src === 'boss') toast(`👑 보스 클리어 보상: 경험치 +${n.toLocaleString()}`, 'good', 3000);
  let up = false;
  while (P.lv < lvCap() && P.xp >= xpToNext(P.lv)) { P.xp -= xpToNext(P.lv); P.lv++; P.ap += 5; P.sp += 3; up = true; }
  if (P.lv >= lvCap()) P.xp = 0;
  if (up) {
    if (P.autoAP) autoDistribute(true);
    recalc(); P.hp = P.d.maxHp; P.mp = P.d.maxMp;
    addPx('levelup', PS.x, PS.y, { follow: true }); jingle('levelup');
    toast(`🎉 레벨 업! Lv ${P.lv}` + (P.ap > 0 ? `  (${kbLabel('KeyC')}: 능력치 분배)` : ''), 'good', 2600);
    if (P.lv >= 10 && P.cls === 'beginner') toast('✨ 전직 교관 레아에게 1차 전직을 받을 수 있습니다!', 'good', 4000);
    if (P.lv >= JOB2_LV && JOB2[P.cls]) toast(`🌟 전직 교관 레아에게 2차 전직(${JOB2[P.cls].map(c => CLASSES[c].name).join(' · ')})을 받을 수 있습니다!`, 'good', 4500);
    questCheck(); UI.refresh();
  }
}
function autoDistribute(silent) {
  if (P.ap <= 0) return; const r = CLASSES[P.cls].auto; const tot = r.reduce((a, b) => a + b, 0);
  let i = 0; const acc = [0, 0, 0, 0, 0, 0];
  while (P.ap > 0) { // 비율에 가장 못 미친 스탯부터
    let best = 0, bv = -1e9; const sum = acc.reduce((a, b) => a + b, 0) + 1;
    for (let k = 0; k < 6; k++) { if (!r[k]) continue; const v = r[k] / tot - acc[k] / sum; if (v > bv) { bv = v; best = k; } }
    acc[best]++; P.stats[STAT_KEYS[best]]++; P.ap--; if (++i > 9999) break;
  }
  recalc(); if (!silent) { toast('능력치를 직업에 맞게 자동 분배했습니다', 'good'); UI.refresh(); }
}

// v0.51: 방어 상수를 공격자 레벨에 맞춰 늘림 (예전 80 고정 → 후반에 방어가 피해를 95% 넘게 지워 몹이 아프지 않던 문제)
function defTaken(raw, def, lv) { const K = Math.max(80, 14 * (lv || P.lv)); return raw * K / (K + def); }
function hurtPlayer(raw, magic, src) {
  if (PS.god) return;   // v0.40: 제작자 모드 무적 (#)
  if (PS.dead || P.hp <= 0) return;
  if (PS.j3inv > 0) { j3Dodged(); addText(PS.x, PS.y, '무적', '#bff3ff'); return; }   // v0.77 선봉의 길 · 기적
  if (infThreadVal('dashInv') && G.time - (PS.lastDashT ?? -9) < infThreadVal('dashInv')) { addText(PS.x, PS.y, '무적', '#bff3ff'); return; }   // v0.57 실: 대쉬 뒤 무적
  { const di = pfx('dashIframe'); if (di && G.time - (PS.lastDashT ?? -9) < DASH_TIME + di) { addText(PS.x, PS.y, '무적', '#bff3ff'); return; } }   // v0.58 신화 스키드블라드니르: 대시(0.2초) + 뒤 무적 N초
  PS.combatT = COMBAT_HOLD;
  if (PS.guardT > 0 || PS.j3full > 0) {   // v0.38 나이트 방패 막기 · v0.42: 처음 100% → 막을수록 · 오래 들수록 30%까지 약해짐
    const pow = guardPow(); guardSuccess(pow); if (PS.guardHold) PS.guardHold.blocks++;
    if (pow >= 0.999) return 'guard';
    raw *= 1 - pow;
  }
  // v0.31: 대쉬(스페이스 회피)는 더 이상 무적이 아니다 — 피해는 그대로 받고, 경직 · 에어본 · 상태 이상만 막는다
  if (Math.random() < P.d.eva) { addText(PS.x, PS.y, '회피', '#b0e0ff'); return; }
  if (j3fBlock()) return;   // v0.80 카게무샤 허깨비
  let dmg = defTaken(raw * rand(0.9, 1.1), (magic ? P.d.mdef : P.d.def) * nmcDefMul(), src && src.lv);   // v0.63 계약: 방어 +
  dmg = Math.max(1, Math.round(dmg));
  if (plv('mk_p_inner')) dmg = Math.max(1, Math.round(dmg * (1 - pv('mk_p_inner'))));   // v0.33 무승 패시브
  const cut = buffSum('dmgCut') + pv('hg_p_plate') + pfx('dmgCut') + pfx(magic ? 'magCut' : 'physCut'); if (cut) dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.6, cut))));   // v0.38 강철의 오라 · 중장갑 · v0.58 세트 · 신화
  if (P.hp <= P.d.maxHp * 0.5) { const lc = pfx('lowHpCut'); if (lc) dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.5, lc)))); }   // v0.58 신화 브리싱가멘: HP 50% 아래 받는 피해 감소
  { const tk = infThreadVal('taken'); if (tk) dmg = Math.max(1, Math.round(dmg * (1 + tk))); }   // v0.57 실: 받는 피해
  dmg = j3Taken(dmg, src);
  dmg = nmTaken(dmg, src);   // v0.60 나이트메어: 변이 각인 · 서리
  dmg = Math.round(nmcAbsorb(dmg)); if (dmg <= 0) return;   // v0.63 계약: 흰 방패
  const ms = buffSum('manaShield'); if (ms && P.mp > 0) { const ab = Math.min(P.mp, Math.round(dmg * ms)); P.mp -= ab; dmg -= ab; }
  P.hp -= dmg; G.hurtN = (G.hurtN || 0) + 1; PS.hurtT = 0.25; G.shake = Math.min(8, G.shake + (dmg > P.d.maxHp * 0.15 ? 6 : 2));
  addText(PS.x, PS.y, '-' + dmg, '#ff5a5a');
  sfx('hurt');
  j3Hurt(dmg, src);
  if (P.hp <= 0) die();
  else if (dmg > P.d.maxHp * 0.2) mythFire('bigHit');   // v0.58 신화 비다르의 장화
}
// v0.32: 방어 · 회피를 무시하는 피해 (지속 피해 · 파프니르 독 브레스)
function trueHurt(v, col) {
  if (PS.dead || P.hp <= 0 || PS.god || PS.j3inv > 0) return; const dmg = Math.round(nmcAbsorb(Math.max(1, Math.round(v)))); if (dmg <= 0) return;   // v0.63 계약: 흰 방패
  P.hp -= dmg; G.hurtN = (G.hurtN || 0) + 1; PS.hurtT = 0.2; addText(PS.x, PS.y, '-' + dmg, col || '#ff5a5a');
  if (j3Is('berserk')) j3Hurt(dmg);
  if (P.hp <= 0) die();
}
// v0.40: 각 막의 최종 보스(보스방 + boss 몬스터)와 싸우다 쓰러지면 경험치를 잃지 않고, 마을 / 보스 포탈 앞 중 골라 일어난다
function isActBossMap(m) { return !!(m && m.bossRoom && m.uniques.some(u => MONSTERS[u.type] && MONSTERS[u.type].boss)); }
function bossGateOf(id) {   // 보스방으로 들어가는 포탈이 있는 맵과, 그 포탈 바로 앞(걷는 쪽) 자리
  for (const mid of Object.keys(MAP_BUILDERS)) {
    if (mid === id || mid === 'showroom') continue; let m; try { m = getMap(mid); } catch (e) { continue; }
    const p = m.portals.find(q => q.to === id); if (!p) continue;
    for (const d of [2.2, 1.8, 2.8, 1.4, 3.4]) { const x = p.x + (p.nx || 0) * d, y = p.y + (p.ny || 0) * d; if (!m.isBlocked(x, y) && portalDist(p, x, y) > PORTAL_HIT + 0.3) return { id: mid, x, y, name: m.name }; }
    return { id: mid, x: null, y: null, name: m.name };
  }
  return null;
}
function die() {
  if (j3Miracle()) return;   // v0.77 팔라딘 「기적」 (계약보다 먼저)
  if (nmcDefy()) return;   // v0.63 망자의 계약: 한 번 일어남
  nmcReset(); j3Reset();
  P.hp = 0; PS.dead = true; P.deaths++; sfx('die'); setTimeout(() => jingle('death'), 450);
  const boss = isActBossMap(G.map), inf = infDie();   // v0.55 무한 모드: 런 끝 (경험치 손실 없음)
  const j3g = j3TrialGate(), loss = boss || inf || j3g ? 0 : Math.floor(xpToNext(P.lv) * 0.05); P.xp = Math.max(0, P.xp - loss);
  nmDied();   // v0.60 나이트메어: 보스방 HP 기억
  G.deathGate = j3g || asDie() || (boss ? bossGateOf(G.map.id) : null);   // v0.59 아스가르드: 베틀 실 표식
  UI.showDeath(loss, G.deathGate);
}
function respawn(where) {
  clearAllies(); PS.dead = false; PS.status = null; PS.cc = null; P.hp = P.d.maxHp; P.mp = P.d.maxMp; P.buffs = {}; recalc();
  const g = where === 'gate' ? G.deathGate : null; G.deathGate = null;
  if (g) { loadMap(g.id, g.x, g.y); if (g.as) asRespawned(); } else loadMap((G.map && G.map.home) || 'town');
}

// 대쉬 (Space): 모든 직업 공통, MP 소모 없음, 쿨타임 동일. 커서 방향(방향키를 누르고 있으면 그 방향)으로 짧게 돌진, 도중 무적
// ---------- v0.31 장판 피격: 빨강 = 경직 1초, 노랑 = 에어본, 파랑 = 보스별 상태 이상, 그 밖의 색 = 기믹 ----------
const CC_STAGGER = 1.0, CC_AIR = 0.9;
// 시전하는 동안(초) 경직 면역인 스킬 — air: true 면 피격 이상(에어본)도 면역 (전사 한정)
const CC_ARMOR_SKILLS = { w_charge: { t: 0.7, air: true }, w_whirl: { t: 0.6 }, a_blink: { t: 0.5 }, f_kick: { t: 0.5 }, m_nova: { t: 0.4 }, r_rain: { t: 0.4 } };
// 지속 중 경직 면역인 버프 — air: true 면 에어본도 면역 (전사 함성)
const CC_ARMOR_BUFFS = { w_cry: { air: true }, f_qi: {}, m_shield: {}, ds_weight: { air: true }, df_guts: { air: true }, pl_immortal: { air: true } };
function ccLocked() { return !!(PS.cc && PS.cc.t > 0); }
function ccImmune(kind) {
  if (PS.dashT > 0) return true;   // 스페이스 회피 중: 경직 · 에어본 · 상태 이상 모두 면역
  if (kind === 'stagger' && plv('hg_p_plate')) return true;   // v0.38 해비거너 중장갑
  if (kind === 'stagger') return PS.armorT > 0 || Object.keys(CC_ARMOR_BUFFS).some(b => P.buffs[b]);
  if (kind === 'air') return PS.airArmorT > 0 || Object.keys(CC_ARMOR_BUFFS).some(b => P.buffs[b] && CC_ARMOR_BUFFS[b].air);
  return false;
}
function applyTeleCC(t) {
  if (t.tk === 'red') { if (ccImmune('stagger')) { addText(PS.x, PS.y - 0.8, '경직 면역', '#ffe9a8'); return; } const ct = CC_STAGGER * (1 - buffSum('ccCut')); PS.cc = { k: 'stagger', t: ct, max: ct }; PS.target = null; addText(PS.x, PS.y - 0.8, '경직!', '#ff6b6b', true); }
  else if (t.tk === 'yellow') { if (ccImmune('air')) { addText(PS.x, PS.y - 0.8, '에어본 면역', '#ffe9a8'); return; } const ct = CC_AIR * (1 - buffSum('ccCut')); PS.cc = { k: 'air', t: ct, max: ct }; PS.target = null; PS.dashT = 0; addText(PS.x, PS.y - 0.8, '에어본!', '#ffd84d', true); }
  else if (t.tk === 'blue' && t.status) { if (ccImmune('status')) return; PS.status = Object.assign({}, t.status, { t: t.status.t * (1 - buffSum('ccCut')), max: t.status.t * (1 - buffSum('ccCut')) }); addText(PS.x, PS.y - 0.8, t.status.name + '!', '#7fb6ff', true); }
}
function updateCC(dt) {
  if (PS.cc) { PS.cc.t -= dt; if (PS.cc.t <= 0) PS.cc = null; }
  if (PS.status) {
    const st = PS.status;
    if (!st.scut) { st.scut = 1; const sc = st.k === 'slow' ? pfx('slowCut') : 0; if (sc) { const f = 1 - Math.min(0.8, sc); st.t *= f; if (st.max) st.max *= f; } }   // v0.58 신화 흐림팍시: 둔화 시간 감소 (걸린 첫 프레임에 한 번)
    st.t -= dt;
    // v0.32: 화상 · 맹독 = 1초마다 최대 HP 의 v 만큼 피해 (방어 무시)
    if ((st.k === 'burn' || st.k === 'poison') && !PS.dead) { st.tick = (st.tick || 0) + dt; while (st.tick >= 1) { st.tick -= 1; trueHurt(P.d.maxHp * st.v, st.k === 'burn' ? '#ff9a3c' : '#8be04a'); } }
    if (st.t <= 0) PS.status = null;
  }
  if (PS.armorT > 0) PS.armorT -= dt; if (PS.airArmorT > 0) PS.airArmorT -= dt;
}
const DASH_CD = 3, DASH_DIST = 4, DASH_TIME = 0.2;
// 돌진 스킬: 한 걸음(0.15칸)씩 · 걸음마다 fn. 빈칸을 뛰어넘는 맵(v0.99)은 내려앉을 자리까지 곧장
function dashSteps(ang, dist, fn) {
  const H = G.map.hop ? G.map.hop(PS.x, PS.y, ang, dist) : null;
  for (let i = 0, n = Math.round((H == null ? dist : H) / 0.15); i < n; i++) {
    if (H != null) { PS.x += Math.cos(ang) * H / n; PS.y += Math.sin(ang) * H / n; } else { const ox = PS.x, oy = PS.y; tryMove(PS, Math.cos(ang) * 0.15, Math.sin(ang) * 0.15, PLAYER_R); if (ox === PS.x && oy === PS.y) break; }
    if (fn) fn();
  }
}
function playerDash() {
  if (PS.dead || !G.running || UI.blocking()) return;
  if (PS.cc && PS.cc.k === 'air') return;   // 공중에서는 회피 불가
  if (PS.dashCd <= 0 && PS.cc) PS.cc = null;   // 경직은 스페이스 회피로 풀 수 있다
  if (PS.dashCd > 0) { toast(`💨 대쉬 재사용 대기 ${PS.dashCd.toFixed(1)}초`, 'warn', 900); return; }
  const K = Input.keys; let ix = 0, iy = 0;
  if (K.ArrowUp) iy -= 1; if (K.ArrowDown) iy += 1; if (K.ArrowLeft) ix -= 1; if (K.ArrowRight) ix += 1;
  let a;
  if (ix || iy) a = Math.atan2(-ix + iy, ix + iy);
  else { const w = screenToWorld(Input.mx, Input.my); const dx = w.x - PS.x, dy = w.y - PS.y; a = Math.hypot(dx, dy) > 0.05 ? Math.atan2(dy, dx) : PS.face; }
  const DD = G.map.hop ? G.map.hop(PS.x, PS.y, a, DASH_DIST) : DASH_DIST; PS.dashHop = !!G.map.hop;   // v0.99 빈칸이 있는 맵: 내려앉을 자리까지만
  PS.dashVx = Math.cos(a) * DD / DASH_TIME; PS.dashVy = Math.sin(a) * DD / DASH_TIME;
  if (P.buffs.ln_stand) delete P.buffs.ln_stand;   // v0.79 런처: 대쉬하면 받침대를 접음
  PS.dashT = DASH_TIME; PS.dashCd = DASH_CD * (1 - Math.min(0.6, pv('nj_p_shadow') + pfx('dashCdr'))); PS.lastDashT = G.time; PS.dashFrom = { x: PS.x, y: PS.y };
  PS.target = null; PS.face = a; PS.walk += 1;
  addPx('poof', PS.x, PS.y, { sc: 0.6 }); sfx('dash');
}
// v0.23 보스 체력 줄: 보스마다 bars 줄로 나눔(기본 100 HP당 1줄). 남은 줄 수 = 앞으로 패턴 기믹의 기준
function bossLines(m) { const bars = m.d.bars || Math.max(1, Math.round(m.maxHp / 100)); const lineHp = m.maxHp / bars; const left = Math.max(0, Math.ceil(m.hp / lineHp - 1e-9)); return { bars, lineHp, left, frac: left ? (m.hp - (left - 1) * lineHp) / lineHp : 0 }; }
const PLAYER_R = 0.18;  // v0.8.2: 0.28 → 0.18 (좁은 길·건물 옆에서 덜 끼게)
const TALK_R = 4.5;     // v0.8.2: NPC 대화 거리 (이전 2.2~3.2)
// ---------- 길찾기 (v0.8.2) : 칸 단위 A* + 직선으로 갈 수 있는 점은 건너뜀 ----------
const PATH_RES = 2; // 길찾기 격자: 한 칸을 2×2 로 나눔
// v0.59.3: 엄격한 길찾기 격자 — 칸 안 어디에 서 있어도 몸(PLAYER_R)이 닿을 수 있는 넓이 전체를 0.1칸 간격으로 봄.
//   예전 격자는 칸 가운데 + 모서리 4점만 봐서, 맵 걷는 곳 그림의 작은 막힌 점(점 하나 크기 벽)을 지나가는 길을 만들고 → 캐릭터는 그 점에 걸려 계속 벽을 밀었음 (자동전투 끼임).
//   좁은 길이 끊기지 않게 엄격한 격자로 길이 없으면 예전 격자로 다시 찾음 (findPath)
function walkGridStrict(m) {
  if (m._walkS) return m._walkS; if (m.fastWalk) return (m._walkS = m.fastWalk(0.25 + PLAYER_R + 0.04));
  const W = m.w * PATH_RES, H = m.h * PATH_RES, g = new Uint8Array(W * H), half = 0.5 / PATH_RES + PLAYER_R + 0.04, n = Math.ceil(half * 2 / 0.1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const cx = (i + 0.5) / PATH_RES, cy = (j + 0.5) / PATH_RES; let ok = 1;
    for (let a = 0; a <= n && ok; a++) for (let b = 0; b <= n; b++) if (m.isBlocked(cx - half + a * 2 * half / n, cy - half + b * 2 * half / n)) { ok = 0; break; }
    g[j * W + i] = ok; }
  return (m._walkS = { g, W, H });
}
function walkGrid(m) {
  if (m._walk) return m._walk; if (m.fastWalk) return (m._walk = m.fastWalk(PLAYER_R + 0.06));
  const W = m.w * PATH_RES, H = m.h * PATH_RES, g = new Uint8Array(W * H), r = PLAYER_R + 0.06;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / PATH_RES, y = (j + 0.5) / PATH_RES;
    g[j * W + i] = (m.isBlocked(x, y) || m.isBlocked(x - r, y - r) || m.isBlocked(x + r, y - r) || m.isBlocked(x - r, y + r) || m.isBlocked(x + r, y + r)) ? 0 : 1; }
  return (m._walk = { g, W, H });
}
function clearLine(x0, y0, x1, y1, r) {
  const m = G.map, d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.15);
  for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
    if (m.isBlocked(x - r, y - r) || m.isBlocked(x + r, y - r) || m.isBlocked(x - r, y + r) || m.isBlocked(x + r, y + r) || (HB_BLOCK.length && hbBlocked(x, y))) return false;
    if (m.isBlocked(x, y) || m.isBlocked(x - r, y) || m.isBlocked(x + r, y) || m.isBlocked(x, y - r) || m.isBlocked(x, y + r)) return false; }   // v0.59.3: 가운데 · 변 가운데도 — 얇은 비스듬한 울타리가 네 모서리 사이로 빠져나가던 문제
  return true;
}
// v1.02: 0.25칸 격자 — 0.5칸 격자가 「막힘」으로 보는 좁은 목(이끼 동굴 가운데 등)을 지나가기 위한 마지막 수단
function walkGridFine(m) {
  if (m._walkF) return m._walkF; const R = PATH_RES * 2, W = m.w * R, H = m.h * R, g = new Uint8Array(W * H), r = PLAYER_R + 0.01;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / R, y = (j + 0.5) / R;
    g[j * W + i] = (m.isBlocked(x, y) || m.isBlocked(x - r, y - r) || m.isBlocked(x + r, y - r) || m.isBlocked(x - r, y + r) || m.isBlocked(x + r, y + r)) ? 0 : 1; }
  return (m._walkF = { g, W, H, R });
}
function findPath(sx, sy, tx, ty) { return findPathOn(walkGridStrict(G.map), sx, sy, tx, ty) || findPathOn(walkGrid(G.map), sx, sy, tx, ty) || (G.map.fastWalk ? null : findPathOn(walkGridFine(G.map), sx, sy, tx, ty)); }   // v0.59.3
function findPathOn(grid, sx, sy, tx, ty) {
  const m = G.map, { g, W, H } = grid, R = grid.R || PATH_RES;
  if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return null;
  const S = Math.floor(sy * R) * W + Math.floor(sx * R);
  let E = Math.floor(ty * R) * W + Math.floor(tx * R);
  if (!g[E]) { // 목표가 막혀 있으면 가장 가까운 빈 점으로
    let best = -1, bd = 1e9; const ex = Math.floor(tx * R), ey = Math.floor(ty * R);
    for (let j = ey - 8; j <= ey + 8; j++) for (let i = ex - 8; i <= ex + 8; i++) if (i >= 0 && j >= 0 && i < W && j < H && g[j * W + i]) { const dd = (i - ex) ** 2 + (j - ey) ** 2; if (dd < bd) { bd = dd; best = j * W + i; } }
    if (best < 0) return null; E = best; tx = (E % W + 0.5) / R; ty = (((E / W) | 0) + 0.5) / R;
  }
  if (S === E) return [{ x: tx, y: ty }];
  const N = W * H, gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const ex = E % W, ey = (E / W) | 0;
  const hf = k => { const dx = Math.abs(k % W - ex), dy = Math.abs(((k / W) | 0) - ey); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  // 이진 힙
  const hk = [], hv = [];
  const push = (k, f) => { let i = hk.length; hk.push(k); hv.push(f); while (i > 0) { const pi = (i - 1) >> 1; if (hv[pi] <= hv[i]) break; [hk[pi], hk[i]] = [hk[i], hk[pi]]; [hv[pi], hv[i]] = [hv[i], hv[pi]]; i = pi; } };
  const pop = () => { const k = hk[0], lk = hk.pop(), lv = hv.pop(); if (hk.length) { hk[0] = lk; hv[0] = lv; let i = 0; for (;;) { const l = i * 2 + 1, rr = l + 1; let s = i; if (l < hk.length && hv[l] < hv[s]) s = l; if (rr < hk.length && hv[rr] < hv[s]) s = rr; if (s === i) break; [hk[s], hk[i]] = [hk[i], hk[s]]; [hv[s], hv[i]] = [hv[i], hv[s]]; i = s; } } return k; };
  gs[S] = 0; push(S, hf(S)); let iter = 0;
  while (hk.length && iter++ < (grid.R ? 200000 : 40000)) {
    const c = pop(); if (c === E) break; if (closed[c]) continue; closed[c] = 1;
    const cx = c % W, cy = (c / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const k = ny * W + nx; if (!g[k] || closed[k]) continue;
      if (HB_BLOCK.length && hbBlocked((nx + 0.5) / R, (ny + 0.5) / R)) continue;   // v0.58 다듬기: 하드 금화 벽 · 기둥(움직이는 막힘)도 길찾기에서 피함
      if (dx && dy && (!g[cy * W + nx] || !g[ny * W + cx])) continue; // 모서리 자르기 금지
      const ng = gs[c] + (dx && dy ? 1.414 : 1); if (ng >= gs[k]) continue;
      { // 얇은 울타리를 건너뛰지 않도록 두 점 사이 선을 확인
        const x0 = (cx + 0.5) / R, y0 = (cy + 0.5) / R; let thin = false;
        for (let q = 1; q <= 5 && !thin; q++) if (m.isBlocked(x0 + dx * q / (6 * R), y0 + dy * q / (6 * R))) thin = true;
        if (thin) continue; }
      gs[k] = ng; from[k] = c; push(k, ng + hf(k));
    }
  }
  if (from[E] < 0) return null;
  const pts = []; for (let k = E; k !== S && k >= 0; k = from[k]) pts.push({ x: (k % W + 0.5) / R, y: (((k / W) | 0) + 0.5) / R });
  pts.reverse(); pts[pts.length - 1] = { x: tx, y: ty };
  return pts;
}
function nextWaypoint(t) {
  if (!t.path) {
    const prev = PS._lastPathT; // 드래그 중 같은 칸이면 이전 길을 다시 씀
    if (prev && prev !== t && prev.path && prev.path.length && Math.floor(prev.x) === Math.floor(t.x) && Math.floor(prev.y) === Math.floor(t.y)) {   // v1.08: 끝점도 새로 누른 자리로 (예전에는 이전 끝점에서 떨었음)
      t.path = prev.path.slice(); const q = t.path.length - 1, e = t.path[q]; if (!t.npc && clearLine(e.x, e.y, t.x, t.y, PLAYER_R + 0.02)) t.path[q] = { x: t.x, y: t.y };
    }
    else t.path = findPath(PS.x, PS.y, t.x, t.y) || [{ x: t.x, y: t.y }];
    PS._lastPathT = t;
  }
  const path = t.path; t.end = path[path.length - 1];   // v1.08 실제로 설 자리 (막힌 곳을 누르면 가장 가까운 빈 자리)
  // 직선으로 보이는 가장 먼 점까지 건너뜀
  for (let q = Math.min(path.length - 1, 24); q > 0; q--) if (clearLine(PS.x, PS.y, path[q].x, path[q].y, PLAYER_R + 0.08)) { path.splice(0, q); break; }   // v0.59.3: 벽에 바짝 붙어 지름길을 내지 않게 여유 0.08
  while (path.length > 1 && Math.hypot(path[0].x - PS.x, path[0].y - PS.y) < 0.25) path.shift();
  // v0.59.3: 다음 점이 곧장 보이지 않으면(벽 너머로 지름길을 냈거나 밀려남) 0.5초에 한 번 길을 다시 찾음
  if (path[0] && Math.hypot(path[0].x - PS.x, path[0].y - PS.y) > 0.6 && !clearLine(PS.x, PS.y, path[0].x, path[0].y, PLAYER_R) && G.time - (t._rp || -9) > 0.5) {
    t._rp = G.time; const np = findPath(PS.x, PS.y, t.x, t.y); if (np) { t.path = np; t.end = np[np.length - 1]; for (let q = Math.min(np.length - 1, 24); q > 0; q--) if (clearLine(PS.x, PS.y, np[q].x, np[q].y, PLAYER_R + 0.08)) { np.splice(0, q); break; } }
  }
  return t.path[0] || t;
}
// v1.08: 걷고는 있는데 0.4초 동안 거의 제자리면(벽 · 모서리에서 떨림) 길을 한 번 다시 찾고, 그래도면 멈춰 섬
function moveJam(sp, dt) {
  if (!PS.target) { PS.jam = null; return; }
  const j = PS.jam || (PS.jam = { x: PS.x, y: PS.y, t: 0, e: 0, n: 0 }); j.t += dt; j.e += sp; if (j.t < 0.4) return;
  if (j.e > 0.05 && Math.hypot(PS.x - j.x, PS.y - j.y) < j.e * 0.2) { if (++j.n >= 2) { PS.target = null; PS.moving = false; PS.jam = null; return; } PS.target.path = null; PS._lastPathT = null; } else j.n = 0;
  j.x = PS.x; j.y = PS.y; j.t = j.e = 0;
}
function tryMove(e, dx, dy, r, slide) {
  const m = G.map; r = Math.min(r || 0.28, 1.05);   // v0.51.4: 보스가 커져도 벽 충돌 반경은 예전 최대치(1.05)까지만 — 좁은 길에 끼지 않게
  const ok = (x, y) => !m.isBlocked(x - r, y - r) && !m.isBlocked(x + r, y - r) && !m.isBlocked(x - r, y + r) && !m.isBlocked(x + r, y + r) && !hbBlocked(x, y);   // v0.54 하드: 금화 벽 · 울타리
  // 이미 벽에 걸쳐 있으면(끼임): 가장 가까운 빈 자리로 밀어냄 (가는 방향 쪽을 조금 더 선호)
  if (!ok(e.x, e.y)) {
    const l = Math.hypot(dx, dy) || 0.05, a0 = Math.atan2(dy, dx);
    let best = null, bs = 1e9;
    for (let rr = 0.04; rr <= 0.6 && !best; rr += 0.04) for (let k = 0; k < 16; k++) {
      const an = k * Math.PI / 8, nx = e.x + Math.cos(an) * rr, ny = e.y + Math.sin(an) * rr;
      if (!ok(nx, ny)) continue; const sc = rr * (1.3 - 0.3 * Math.cos(an - a0)); if (sc < bs) { bs = sc; best = [nx, ny]; }
    }
    if (best) { const bx = best[0] - e.x, by = best[1] - e.y, bl = Math.hypot(bx, by), k = Math.min(1, Math.max(l, 0.08) / bl); e.x += bx * k; e.y += by * k; }
    else if (!m.isBlocked(e.x + dx, e.y + dy)) { e.x += dx; e.y += dy; }
    return;
  }
  const ox = e.x, oy = e.y;
  if (slide && ok(e.x + dx, e.y + dy)) { e.x += dx; e.y += dy; return; }   // v0.59.3: 대각선 한 걸음이 되면 그대로 (축마다 따로 막히는 모서리에서 멈추지 않게)
  if (ok(e.x + dx, e.y)) e.x += dx;
  if (ok(e.x, e.y + dy)) e.y += dy;
  if (slide && Math.hypot(e.x - ox, e.y - oy) < Math.hypot(dx, dy) * 0.3) { e.x = ox; e.y = oy; }   // 거의 못 갔으면 아래에서 비스듬히 돌아감
  if (!slide || e.x !== ox || e.y !== oy) return;
  // 정면이 막히면 비스듬히 미끄러져 모서리를 돌아감
  const a = Math.atan2(dy, dx), l = Math.hypot(dx, dy);
  for (const da of [0.4, -0.4, 0.8, -0.8, 1.15, -1.15, 1.5, -1.5]) {
    const k = l * Math.cos(da) * 0.9, nx = Math.cos(a + da) * k, ny = Math.sin(a + da) * k;
    if (ok(e.x + nx, e.y + ny)) { e.x += nx; e.y += ny; return; }
  }
}

// ---------- 플레이어 공격 / 스킬 ----------
// v0.75 커서가 큰 보스의 몸 그림 위에 있으면(판정은 발밑이라 그대로 쓰면 뒤쪽 땅을 겨눔) 그 보스를 겨눔. 커서 밑에 다른 적이 있으면 그대로
function aimPoint() {
  const w = screenToWorld(Input.mx, Input.my); let best = null, bs = 1e9;
  for (const m of G.mobs) {
    if (m.dead || m.hp <= 0 || m.hidden || m.d.noHit) continue; const [sx, sy] = W2S(m.x, m.y), h = m._sprH || 60, dx = Math.abs(Input.mx - sx), up = sy - Input.my;
    if (!m.d.boss && !m.d.named) { if (Math.hypot(m.x - w.x, m.y - w.y) < 0.8 || (dx < 22 && up > -12 && up < h)) return w; continue; }
    if (up > 0 && up < h && dx < Math.min(mobHurt(m) * 45 * 0.8, h * 0.75) && dx < bs) { bs = dx; best = m; }
  }
  return best && Math.hypot(best.x - w.x, best.y - w.y) > mobHurt(best) * 0.5 ? { x: best.x, y: best.y } : w;
}
function aimAngle() { const w = aimPoint(); return Math.atan2(w.y - PS.y, w.x - PS.x); }
const SKILL_SFX = { su_wolf: 'wolf', su_golem: 'summon', su_wisp: 'summon', gs_guard: 'guard', mk_bell: 'guard', as_shadow: 'teleport', th_smoke: 'teleport', gn_snipe: 'gun', gn_shotgun: 'gun', gn_grenade: 'rocket', hg_gatling: 'gatling', hg_flame: 'flamethrower', hg_rocket: 'rocket', kn_guard: 'guard', kn_counter: 'counter', nj_shuriken: 'shuriken', su_salamander: 'summon', su_tele: 'teleport', el_bolt: 'zap', el_icelance: 'ice', el_flame: 'fire' };
function mobsInCone(r, arcDeg, ang) { const out = []; const half = arcDeg * Math.PI / 360; for (const m of G.mobs) { if (m.dead) continue; const d = Math.hypot(m.x - PS.x, m.y - PS.y); const R = mobHurt(m); if (d > r + R) continue; const wide = R > mobRadius(m) ? Math.asin(Math.min(1, R / Math.max(d, 0.01))) : 0;   /* v0.75 넓은 몸의 가장자리가 부채꼴에 걸려도 맞음 */ if (d < 0.5 + mobRadius(m) || angDiff(Math.atan2(m.y - PS.y, m.x - PS.x), ang) <= half + wide) out.push(m); } return out; }
function mobsAround(x, y, r) { return G.mobs.filter(m => !m.dead && Math.hypot(m.x - x, m.y - y) <= r + mobHurt(m)); }

function basicAttack() {
  if (ccLocked()) return;
  const c = CLASSES[P.cls]; let ang = aimAngle();
  if (c.atk !== 'melee') { const t = autoAimTarget(c.atk === 'bolt' ? 10.5 : 14); if (t) ang = Math.atan2(t.y - PS.y, t.x - PS.x); }   // v0.36 원거리 기본 공격 자동 조준
  PS.face = ang;
  const interval = 0.55 / (1 + P.d.aspd); PS.atkT = interval; PS.swing = 0.22;
  mythCount('hit5');   // v0.58 신화 야른그레이프르: 공격 5번째마다
  if (lcBasic(ang)) return;   // v0.83 랜스 마스터리
  if (j3fBasic(ang)) return;   // v0.80 수라 야수화
  if (c.atk === 'melee') {
    const hits = mobsInCone(1.7, 110, ang); for (const m of hits) damageMob(m, 1);
    addPx(jobRoot() === 'fighter' ? 'slash_gold' : 'slash', PS.x, PS.y, { a: ang, h: 2, sc: 0.8, follow: true });
    sfx('swing');
  } else if (c.atk === 'bolt') { shoot(ang, 12, 1, { color: '#b49bff', type: 'mag', size: 0.25, px: ['p_bolt', 0.8] }); sfx('magic'); }
  else { shoot(ang, 16, 1, { color: '#f5deb3', arrow: true, px: isGun() ? ['p_bullet', 0.7] : ['p_arrow', 0.85] }); sfx(isGun() ? 'gun' : 'bow'); }
}
// v0.36: 사거리 안 살아 있는 적 중 커서에 가장 가까운 적 (커서가 적 위에 있으면 그 적). 없으면 null → 커서 방향
function autoAimTarget(range) {
  const w = aimPoint(); let best = null, bs = 1e9;
  for (const m of G.mobs) { if (m.dead || m.hp <= 0) continue; if (typeof hbAimSkip === 'function' && hbAimSkip(m)) continue; const d = Math.hypot(m.x - PS.x, m.y - PS.y); if (d > range + mobHurt(m)) continue; const sc = Math.hypot(m.x - w.x, m.y - w.y) - mobRadius(m); if (sc < bs) { bs = sc; best = m; } }
  return best;
}
function shoot(ang, speed, mult, o) {
  G.projs.push(Object.assign({ x: PS.x + Math.cos(ang) * 0.4, y: PS.y + Math.sin(ang) * 0.4, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, a: ang, mult, from: 'p', ttl: 0.9, hit: new Set(), pierce: 0, size: 0.2 }, o));
  j3Shot(G.projs[G.projs.length - 1]);
}
// ---------- v0.38 2차 전직 트리 개편: 예전 저장 옮기기 ----------
function migrateJobTree() {
  if (!P) return;
  if (P.cls === 'berserker') { P.cls = 'greatsword'; setTimeout(() => toast('🗡 광전사가 3차 직업으로 옮겨져, 대검전사로 바뀌었습니다. 쓴 스킬 포인트는 돌려 드렸습니다', 'good', 5000), 1200); }
  let back = 0;
  if (P.skills.lc_thrust) { P.skills.lc_master = Math.max(P.skills.lc_master || 0, P.skills.lc_thrust); delete P.skills.lc_thrust; if (P.hot) { const i = P.hot.indexOf('lc_thrust'); if (i >= 0) P.hot[i] = 'lc_charge'; } }   // v0.83 랜스 찌르기 → 랜스 마스터리
  if (P.skills.lc_shield > PASSIVES.lc_shield.max) { back += P.skills.lc_shield - PASSIVES.lc_shield.max; P.skills.lc_shield = PASSIVES.lc_shield.max; }   // 대형 방패: 패시브(상한 15)로 옮기고 남는 SP 는 돌려줌
  for (const id in P.skills) if (!SKILLS[id] && !PASSIVES[id]) { back += P.skills[id]; delete P.skills[id]; }
  if (back) P.sp = (P.sp || 0) + back;
  if (P.pcap) for (const id in P.pcap) if (!PASSIVES[id]) delete P.pcap[id];
  if (P.bag) for (const it of P.bag) if (it && typeof it.id === 'string' && it.id.startsWith('pb_bk_p_blood_')) it.id = it.id.replace('pb_bk_p_blood_', 'pb_gs_p_giant_');
}
// ---------- v0.38 나이트 방패 막기 ----------
// v0.42 방패 막기: 키를 누르고 있는 동안 계속 유지. 막는 힘 = 100% 에서 시작해 들고 있는 시간(초당 -20%, 스킬 레벨마다 조금 느리게) · 막은 횟수(-8%)만큼 줄어 최저 30%
const GUARD_MIN = 0.3, GUARD_DECAY = 0.2, GUARD_HIT = 0.08;
function guardPow() { const h = PS.guardHold; if (!h || PS.j3full > 0 || PS.j3aegis > 0) return 1; const jk = j3GuardK(), dec = GUARD_DECAY * (1 - 0.04 * (h.lv - 1)) * jk; return Math.max(jk < 1 ? 0.4 : GUARD_MIN, 1 - dec * Math.max(0, h.t - 0.3) - GUARD_HIT * jk * h.blocks); }
function updateGuard(dt) {
  const r = PS.guardRest; if (r) { r.t = Math.max(0, r.t - dt * 1.5); r.blocks = Math.max(0, r.blocks - dt * 1.5); if (!(r.t > 0.3) && !(r.blocks > 0)) PS.guardRest = null; }   // v0.45 재사용 대기 없음: 떼었다 다시 들어도 약해진 정도는 초당 조금씩만 회복
  const h = PS.guardHold; if (!h) return;
  const held = h.key && Input.keys[h.key] && !PS.dead && !ccLocked();
  if (held) { h.t += dt; PS.guardT = Math.max(PS.guardT, 0.12); if (Math.floor((h.t - dt) * 4) !== Math.floor(h.t * 4)) addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.1, col: guardPow() > 0.65 ? '#9fd0ff' : '#ffb36b', max: 0.3 }); }
  else if (!(PS.guardT > 0)) { PS.cds[h.id] = Math.max(PS.cds[h.id] || 0, h.cd); PS.guardRest = { t: h.t, blocks: h.blocks }; PS.guardHold = null; }   // 손을 떼면 그때부터 재사용 대기
}
function guardSuccess(pow) {
  if (!(PS.blockFx > 0)) { addText(PS.x, PS.y - 0.6, pow != null && pow < 0.999 ? `막음 ${Math.round(pow * 100)}%` : '막음!', '#bfe0ff', true); addPx('kn_block', PS.x, PS.y, { a: PS.face, sc: 1.1, follow: true }); sfx('guard'); PS.blockFx = 0.15; j3Guarded(); }
  const first = !(PS.counterT > 0); PS.counterT = 3;
  if (first) { if (plv('kn_p_vow')) { P.mp = Math.min(P.d.maxMp, P.mp + P.d.maxMp * pv('kn_p_vow')); PS.vowT = 3; recalc(); } toast('⚔️ 반격 가능! (3초)', 'good', 1200); }
}
// ---------- v0.38 서먼 소환수 ----------
const ALLY_SHARE = 0.1;   // 정령 하나당 플레이어 최대 HP 의 10% 를 나눠 씀
const ALLY_DEF = {
  wolf:       { name: '정령 늑대', art: 'sumwolf', hpK: 2.0, spd: 4.4, range: 1.0, cd: 0.8, size: 0.9, sprH: 40 },
  golem:      { name: '대지 정령', art: 'sumgolem', hpK: 4.0, spd: 2.2, range: 1.3, cd: 2.2, size: 1.25, slam: 2.4, stun: 1.0, taunt: 5.5, sprH: 66 },
  salamander: { name: '살라만더', art: 'sumsalamander', hpK: 1.6, spd: 3.2, range: 6.5, cd: 1.3, size: 0.9, ranged: true, sprH: 34 },
};
function summonAlly(kind, sk, lv) {
  const old = G.allies.find(a => a.kind === kind); if (old) G.allies.splice(G.allies.indexOf(old), 1);
  const D = ALLY_DEF[kind]; const n0 = G.allies.length;
  recalc(); const share = P.d.hpFull * ALLY_SHARE;
  const a = { kind, sk, d: { art: D.art, size: D.size, shape: 'ally', name: D.name }, type: D.art, x: PS.x + rand(-1, 1), y: PS.y + rand(-1, 1), face: PS.face, anim: 0, seed: Math.random(), size: D.size, atkT: 0, wind: 0, cd: 0.3, hp: 0, maxHp: 0 };
  a.maxHp = a.hp = Math.round(share * D.hpK); if (G.map.isBlocked(a.x, a.y)) { a.x = PS.x; a.y = PS.y; }
  G.allies.push(a); recalc(); if (P.hp > P.d.maxHp) P.hp = P.d.maxHp;
  addPx({ wolf: 'su_wolf', golem: 'su_golem', salamander: 'su_sala' }[kind], a.x, a.y, { sc: kind === 'golem' ? 1 : 0.8 });
  if (n0 === 0 || !old) toast(`🔮 ${D.name} 소환 — 최대 HP ${Math.round(ALLY_SHARE * 100)}%를 나눠 씀`, 'good', 1800);
}
function allyMult(a) { if (a.undead) return j3AllyMul(a); const s = SKILLS[a.sk]; return skillMult(s, P.skills[a.sk] || 1) * (1 + buffSum('allyAtk')) * j3AllyMul(a); }
function allyHurt(a, raw, magic) {
  if (a.ward) return wardHurt(a, raw);   // v0.53 하드: 지킬 대상
  if (a.dead) return; const dmg = Math.max(1, Math.round(defTaken(raw * rand(0.9, 1.1), magic ? P.d.mdef : P.d.def)));
  a.hp -= dmg; a.flash = 0.12; addText(a.x, a.y, '-' + dmg, '#ffb0b0');
  if (a.hp <= 0) { a.dead = true; addPx('poof', a.x, a.y, { sc: 0.9 }); if (!a.undead && !a.turret) toast(`💫 ${ALLY_DEF[a.kind].name}의 몫이 다 닳아 돌아갔습니다`, 'warn', 1800); G.allies = G.allies.filter(x => !x.dead); recalc(); }
}
function clearAllies() { if (G.allies && G.allies.length) { G.allies = []; if (P) recalc(); } }
function updateAllies(dt) {
  j3aAllies(dt); if (!G.allies.length) return;
  const asp = 1 + buffSum('allyAspd') + j3AllyAspd(), focus = j3Is('necromancer') && PS.j3 ? PS.j3.focus : null;
  if (G.allies.some(a => a.undead)) { for (const a of G.allies) if (a.undead && ((a.life -= dt) <= 0 || !j3Is('necromancer'))) { a.dead = true; addPx('poof', a.x, a.y, { sc: 0.7 }); } G.allies = G.allies.filter(a => !a.dead); }   // v0.78 되살린 동료는 40초
  G.allies.forEach((a, i) => {
    if (a.turret) return;
    const D = allyDef(a); a.anim += dt; if (a.flash > 0) a.flash -= dt; if (a.atkT > 0) a.atkT -= dt; a.cd -= dt * asp;
    if (Math.hypot(a.x - PS.x, a.y - PS.y) > 14) { a.x = PS.x; a.y = PS.y; }
    if (a.wind > 0) { a.wind -= dt * asp; if (a.wind <= 0) { a.onWind && a.onWind(); a.atkT = 0.35; } return; }
    let tgt = null, best = 1e9;
    for (const m of G.mobs) { if (m.dead || m.hidden || m.gim) continue; const dp = Math.hypot(m.x - PS.x, m.y - PS.y); if (dp > 9) continue; const da = Math.hypot(m.x - a.x, m.y - a.y); if (da < best) { best = da; tgt = m; } }
    if (a.undead && focus && !focus.dead && !focus.hidden && !focus.gim && Math.hypot(focus.x - PS.x, focus.y - PS.y) < 11) { tgt = focus; best = Math.hypot(tgt.x - a.x, tgt.y - a.y); }
    if (tgt) {
      const ang = Math.atan2(tgt.y - a.y, tgt.x - a.x); a.face = ang; const reach = D.range + mobRadius(tgt);
      if (best > reach) tryMove(a, Math.cos(ang) * D.spd * dt, Math.sin(ang) * D.spd * dt, 0.25);
      else if (D.ranged && best < 2.2) tryMove(a, -Math.cos(ang) * D.spd * 0.6 * dt, -Math.sin(ang) * D.spd * 0.6 * dt, 0.25);
      if (best <= reach + 0.2 && a.cd <= 0) {
        a.cd = D.cd; a.wind = D.ranged ? 0.35 : D.slam ? 0.6 : 0.2; const t = tgt;
        a.onWind = () => {
          if (D.ranged) { const aa = Math.atan2(t.y - a.y, t.x - a.x); G.projs.push({ x: a.x, y: a.y, vx: Math.cos(aa) * 11, vy: Math.sin(aa) * 11, a: aa, mult: allyMult(a), from: 'a', ally: a, ttl: 0.9, hit: new Set(), pierce: 0, size: 0.32, color: '#ff8a2e', fire: true, type: 'mag', px: SKFX_PROJ.salamander, sk: 'm_fire' }); sfx('fire'); }
          else if (D.slam) { addFx({ k: 'ring', x: a.x, y: a.y, r: D.slam, col: '#8ff0d8', max: 0.4 }); skRing('quake', a.x, a.y, D.slam); addPx('gs_quake', a.x, a.y, { sc: 0.7, max: 1 }); for (const m of mobsAround(a.x, a.y, D.slam)) damageMob(m, allyMult(a), { type: 'mag', ally: a, stun: D.stun }); sfx('boom'); }
          else { if (!t.dead) { addPx('su_claw', t.x, t.y, { h: 6, sc: 0.9 }); damageMob(t, allyMult(a), { type: 'mag', ally: a }); } }
        };
      }
    } else {   // 따라다님: 플레이어 뒤쪽 자리
      const off = (i - 1) * 1.1, bx = PS.x - Math.cos(PS.face) * 1.4 - Math.sin(PS.face) * off, by = PS.y - Math.sin(PS.face) * 1.4 + Math.cos(PS.face) * off;
      const dd = Math.hypot(bx - a.x, by - a.y); if (dd > 0.3) { const ang = Math.atan2(by - a.y, bx - a.x); a.face = ang; const v = Math.min(dd, D.spd * (dd > 4 ? 1.6 : 1) * dt); tryMove(a, Math.cos(ang) * v, Math.sin(ang) * v, 0.25); }
    }
  });
}
// 일반 몬스터가 노릴 대상: 대지 정령이 가까우면 도발, 정령이 나보다 훨씬 가까우면 정령
function mobTarget(m) {
  const HW = hardWardFor(m) || j3Bait(m); if (HW) return HW;   // v0.53 하드: 지킬 대상
  if (!G.allies.length || m.d.ai) return PS;
  let best = PS, bd = Math.hypot(PS.x - m.x, PS.y - m.y) - 1.0;
  for (const a of G.allies) { if (a.dead) continue; const d = Math.hypot(a.x - m.x, a.y - m.y); const D = allyDef(a); if (D.taunt && d < D.taunt) return a; if (d < bd) { bd = d; best = a; } }
  return best;
}
// ---------- v0.31 패시브 스킬 ----------
const COMMON_PASSIVES = Object.keys(PASSIVES).filter(id => PASSIVES[id].cls === 'all');   // 평정심 + v0.33 공용 패시브
function ownPassives(cls) { const out = COMMON_PASSIVES.slice(); for (const c of classLine(cls || P.cls)) for (const id of (CLASSES[c].passives || [])) out.push(id); return out; }
function buffSum(k) { let v = 0; for (const id in P.buffs) { const b = SKILLS[id] && SKILLS[id].buff; if (b && b[k]) v += (b[k] + (b[k + 'Per'] || 0) * ((P.skills[id] || 1) - 1)) * j3BuffMul(id); } return v; }   // v0.33: 버프 효과(독 · 마나 실드 · 재생)를 스킬 이름 대신 효과로 합산
function jobRoot(cls) { const L = classLine(cls || P.cls); return L.length >= 2 ? L[L.length - 2] : L[0]; }   // 1차 직업(초보자는 그대로)
function plv(id) { return ownPassives().includes(id) ? Math.min(P.skills[id] || 0, passiveCap(id)) : 0; }
function pv(id) { return passiveVal(id, plv(id)) / 100; }   // 효과 비율 (0.02 = 2%)
function pfx(k) { if (!P) return 0; const l = PFX[k]; let v = (P.gearFx && P.gearFx[k] || 0) + itemBuffSum(k); if (l) for (const id of l) if (P.skills[id]) v += pv(id); return v; }   // v0.42 효과 키 합계 · v0.58: + 장비 효과(고대 세트 · 신화, P.gearFx — 같은 비율 단위)
function passiveDmgMul(mob) {
  let k = 1;
  if (plv('calm') && mob.d.lv > P.lv) k += pv('calm');
  if (plv('w_p_fury') && P.hp <= P.d.maxHp * 0.5) k += pv('w_p_fury');
  if (plv('r_p_range') && Math.hypot(mob.x - PS.x, mob.y - PS.y) >= 4) k += pv('r_p_range');
  const big = mob.d.boss || mob.d.named;
  if (big) k += pv('gs_p_giant') + pv('c_slayer'); else k += pv('c_hunter');
  if (plv('as_p_exec') && mob.hp <= mob.maxHp * 0.3) k += pv('as_p_exec');
  if (plv('br_p_iron') && mob.stun > 0) k += pv('br_p_iron');
  // v0.42 새 패시브
  const dist = Math.hypot(mob.x - PS.x, mob.y - PS.y);
  k += pfx('dmgAll') + (big ? pfx('bossDmg') : pfx('normDmg'));
  if (P.hp <= P.d.maxHp * 0.5) k += pfx('lowHp');
  if (mob.hp <= mob.maxHp * 0.3) k += pfx('exec');
  if (mob.hp >= mob.maxHp * 0.8) k += pfx('fresh');
  if (mob.stun > 0) k += pfx('stun');
  if (dist >= 4) k += pfx('far'); else if (dist <= 2) k += pfx('close');
  return k;
}
function readPassiveBook(e, b) {
  const p = PASSIVES[b.skill];
  if (!ownPassives().includes(b.skill)) { toast(`📕 「${p.name}」은(는) ${CLASSES[p.cls].name} 패시브라 지금 직업으로는 읽을 수 없습니다${CLASSES[p.cls].tier === 3 ? ` (Lv ${JOB3_LV} 3차 전직 후)` : CLASSES[p.cls].tier === 2 ? ` (Lv ${JOB2_LV} 2차 전직 후)` : ''}`, 'warn', 2600); sfx('nope'); return; }
  P.pcap = P.pcap || {}; const cur = P.pcap[b.skill] || 0;
  if (cur >= b.cap) { toast(`📕 이미 「${p.name}」을(를) 상한 ${cur}까지 익혔습니다 (더 높은 등급의 스킬북이 필요)`, 'warn', 2600); sfx('nope'); return; }
  P.pcap[b.skill] = b.cap; removeStack(e.id, 1);
  toast(`📕 패시브 「${p.name}」 습득! SP 투자 상한 ${b.cap} (K: 스킬창)`, 'good', 3200); sfx('buff'); recalc(); UI.refresh(); saveGame();
}
// 1막부터: 일반 · 네임드 · 보스 모두 5%로 지금 직업의 패시브 스킬북. 일반 = 희귀, 네임드 = 영웅까지, 보스 = 전설까지
const PBOOK_DROP = 0.07;   // v0.42: 패시브가 늘어 0.05 → 0.07
function dropPassiveBook(mob) {
  const d = mob.d; if (!(d.act >= 1) || Math.random() >= PBOOK_DROP) return;
  const list = ownPassives().filter(id => id !== 'calm' && (loopIdx() >= 1 || !(CLASSES[PASSIVES[id].cls] || {}).tier || CLASSES[PASSIVES[id].cls].tier < 3)); if (!list.length) return;   // v0.33: 지금 직업 계보(1차 · 2차) 패시브 + 공용 패시브
  const r = Math.random();
  const g = d.boss ? (r < 0.15 ? 4 : r < 0.45 ? 3 : 2) : d.named ? (r < 0.3 ? 3 : 2) : 2;
  // v0.32.1: 이미 읽어서 익힌(상한 등록) 스킬북은 같은 등급(과 그 아래)이 더 이상 나오지 않음. 주웠지만 안 읽은 책은 계속 나옴
  const ok = list.filter(id => { const c = CONSUMABLES[`pb_${id}_${g}`]; return c && !(((P.pcap || {})[id] || 0) >= c.use.pbook.cap); });
  if (!ok.length) return;
  const id = ok[Math.floor(Math.random() * ok.length)];
  dropAt(mob.x, mob.y, { kind: 'cons', id: `pb_${id}_${g}`, n: 1 });
}
function skillMult(s, lv) { return s.mult + s.per * (lv - 1); }
// 스킬 단축키 8칸 (Q W E R / A S D F). 직업 스킬 중 원하는 것을 등록
// v0.30: 스킬 계보 — 전직해도 이전 단계(초보자 · 앞으로 1차 → 2차…)의 스킬은 계속 배우고 쓸 수 있다.
// 전직 스크롤로 다른 계열로 바꾸면(전사 → 궁수) 옛 직업 스킬은 계보에 없으므로 쓸 수 없다.
function classLine(cls) { const out = []; for (let c = cls, k = 0; c && CLASSES[c] && k < 8; c = CLASSES[c].parent, k++) out.push(c); return out; }   // [지금 직업, 부모, …, 초보자]
function usableSkills(cls) { const out = []; for (const c of classLine(cls || P.cls)) for (const id of (CLASSES[c].slots || []).concat(CLASSES[c].skills)) out.push(id); return out; }
function ensureHot() {
  const own = usableSkills();
  const act = own.filter(id => SKILLS[id].kind !== 'always'), fill = L => Array.from({ length: 8 }, (_, i) => L[i] || null), ok = a => Array.isArray(a) && a.length === 8;
  if (!ok(P.hot)) { P.hot = fill(act); P.hot2 = fill(act.slice(8)); P.hotPage = 0; }   // 전직 등으로 새로 채울 때는 두 묶음 모두
  if (!ok(P.hot2)) { P.hot2 = fill(act.filter(id => P.skills[id] && !P.hot.includes(id))); P.hotPage = 0; }   // v0.90 예전 저장: 배웠는데 칸에 없던 스킬을 묶음 2 에
  for (const a of [P.hot, P.hot2]) for (let i = 0; i < 8; i++) if (a[i] && !own.includes(a[i])) a[i] = null;
  return P.hot;
}
// v0.90 단축키 묶음 둘 (Tab): P.hot = 지금 쓰는 묶음, P.hot2 = 반대쪽 묶음, P.hotPage = 지금 묶음 번호(0 · 1). 같은 스킬을 두 묶음에 다 놓아도 됨
function hotSwap(p) { if (!P || p != null && p === (P.hotPage || 0)) return; ensureHot(); [P.hot, P.hot2] = [P.hot2, P.hot]; P.hotPage = P.hotPage ? 0 : 1; sfx('click'); UI.hud(); UI.hudTick(); if (UI.open) UI.refresh(); }
function hotAll() { ensureHot(); return P.hotPage ? P.hot2.concat(P.hot) : P.hot.concat(P.hot2); }   // 묶음 1 여덟 칸 + 묶음 2 여덟 칸 (지금 어느 쪽을 쓰든 같은 순서)
function hotSlot(i) { return P.hotPage ? i ^ 8 : i; }   // hotAll 의 번호 → castSkill 칸 번호 (8~15 = 반대쪽 묶음)
function hotSealIds() { ensureHot(); const a = P.hot.filter(Boolean); return a.length >= 3 ? a : [...new Set(a.concat(P.hot2.filter(Boolean)))]; }   // 보스의 봉인: 거의 빈 묶음으로 바꿔 피하지 못하게
function hotbar() { return P.hot || ensureHot(); }
function assignHot(slot, id) { ensureHot(); if (!usableSkills().includes(id) || SKILLS[id].kind === 'always') return; if (P.hot[slot] === id) P.hot[slot] = null; else { const k = P.hot.indexOf(id); if (k >= 0) P.hot[k] = null; P.hot[slot] = id; } sfx('click'); UI.refresh(); }
// v0.89 버프 자동 유지: 스킬 창에서 「자동」을 켠 버프 · 오라는 싸우는 동안 꺼지면 알아서 다시 씀 (단축키 칸 없이도). MP · 재사용은 그대로
// HP 나 정령을 바치는 것, 짧거나 쓰는 때가 중요한 것은 빠짐
const AUTO_NO = { sb_awaken: 1, dk_pact: 1, cv_heart: 1, rp_omen: 1, ln_stand: 1 };
function autoOk(id) { const s = SKILLS[id]; return !!s && !s.hidden && !AUTO_NO[id] && (s.kind === 'aura' || s.kind === 'buff' && s.dur >= 10); }
function autoSet(id) {
  if (!autoOk(id) || !P.skills[id]) return; const A = P.auto = P.auto || {}, s = SKILLS[id];
  if (A[id]) delete A[id]; else { if (s.kind === 'aura') for (const k in A) if (SKILLS[k] && SKILLS[k].kind === 'aura') delete A[k]; A[id] = 1; }
  toast(A[id] ? `🔁 ${s.name} 자동 유지 켬${hotAll().includes(id) ? ' — 단축키 칸은 비워도 됩니다' : ''}` : `🔁 ${s.name} 자동 유지 끔`, A[id] ? 'good' : '', 1800); sfx('click'); UI.refresh(); if (UI.hud) UI.hud();
}
let autoT = 0;
function autoBuffTick(dt) {
  if (!P.auto || (autoT -= dt) > 0) return; autoT = 0.35;   // 한 번에 하나씩
  if (PS.dead || ccLocked() || PS.dashT > 0 || PS.guardHold) return;
  if (G.mobs.some(m => m.asListen)) return;   // 헤임달이 듣는 동안은 쓰지 않음
  if (!G.mobs.some(m => !m.dead && m.hp > 0 && Math.hypot(m.x - PS.x, m.y - PS.y) < 13)) return;   // 적이 가까이 있을 때만
  const own = usableSkills(), auraOn = Object.keys(P.buffs).some(k => SKILLS[k] && SKILLS[k].kind === 'aura');
  for (const id in P.auto) {
    const s = SKILLS[id], lv = P.skills[id]; if (!lv || !autoOk(id) || !own.includes(id) || P.buffs[id] || (PS.cds[id] || 0) > 0) continue;
    if (s.kind === 'aura' && (auraOn || P.mp < P.d.maxMp * 0.2)) continue;   // MP 가 바닥나 꺼진 오라는 조금 찬 뒤에
    if (id === 'vg_one' && P.buffs.sb_awaken || P.mp < castMp(s, lv)) continue;
    castSkill(id, 'auto'); return;
  }
}
function castMp(s, lv) { return Math.round(skillMp(s, lv) * (1 - Math.min(0.6, pv('su_p_bond') + pfx('mpCost')))); }
function castSkill(slot, key) {   // slot: 단축키 칸 번호, 자동 유지면 스킬 id (key 'auto')
  const auto = key === 'auto'; if (PS.dead || ccLocked()) return; if (!auto) G.castKey = key || null;
  const id0 = auto ? slot : slot > 7 ? (P.hot2 || [])[slot - 8] : hotbar()[slot]; if (!id0) return; const id = skHot(id0); if (!auto) PS.lastCastT = G.time;   // v0.59: 헤임달 「모든 것을 듣는 자」가 스킬 사용을 들음
  let s = SKILLS[id]; const lv = skLv(id);
  if (!usableSkills().includes(id0)) return;
  if (!lv) { toast(`[${s.name}] 아직 배우지 않은 스킬입니다 (K: 스킬창)`, 'warn'); return; }
  if (bmBack(id, true)) return;   // v0.83 섬광 접근: 2초 안에 다시 쓰면 제자리로
  if ((PS.cds[id] || 0) > 0 || !j3Pre(id, s)) return;
  if (s.kind === 'aura' && P.buffs[id]) { delete P.buffs[id]; if (P.auto && P.auto[id]) { delete P.auto[id]; UI.refresh(); } recalc(); toast(`${s.icon} ${s.name} 끔`); sfx('click'); PS.cds[id] = 0.5; return; }   // v0.38 오라: 다시 쓰면 끔
  if (s.kind === 'counter' && !(PS.counterT > 0)) { toast('⚔️ 반격은 방패 막기에 성공한 뒤 3초 안에만 쓸 수 있습니다', 'warn', 1800); sfx('nope'); return; }
  const mp = castMp(s, lv);
  if (P.mp < mp) { toast('MP가 부족합니다', 'warn'); sfx('nope'); return; }
  P.mp -= mp; PS.cds[id] = s.cd * (1 + (s.cdPer || 0) * (lv - 1)) * (1 - Math.min(0.5, pv('el_p_amp') + pfx('cdr'))); if (!auto) { PS.mpBack = mp * (P.d.mpBack || 0); G.atkSeq = (G.atkSeq || 0) + 1; }
  mythCount('skill3');   // v0.58 신화 메깅요르드: 스킬 3번마다
  const ang = auto ? PS.face : aimAngle(); if (!auto) { PS.face = ang; PS.swing = 0.25; PS.atkT = Math.max(PS.atkT, 0.25); }   // 자동은 하던 동작을 끊지 않음
  if (CC_ARMOR_SKILLS[id]) { PS.armorT = Math.max(PS.armorT || 0, CC_ARMOR_SKILLS[id].t); if (CC_ARMOR_SKILLS[id].air) PS.airArmorT = Math.max(PS.airArmorT || 0, CC_ARMOR_SKILLS[id].t); }
  let mult = skillMult(s, lv); const type = s.cls === 'beginner' ? CLASSES[P.cls].type : CLASSES[s.cls].type;   // v0.30: 초보자 스킬은 지금 직업의 공격 방식(마법사면 마법)
  const col = CLASSES[s.cls].color; const snd = (n) => sfx(SKILL_SFX[id] || n);   // v0.37: 스킬별 실제 효과음
  { const r = j3Any(id, s, mult); s = r.s; mult = r.mult; }   // v0.78 소서리스 원소 순환
  if (s.j3 || id === 'sb_awaken') { const r = j3Cast(id, s, lv, ang, mult); if (!r) return; s = r.s; mult = r.mult; }   // v0.77 3차 스킬 (job3.js)
  switch (s.kind) {
    case 'cone': {
      const hits = s.hits || 1;
      skillFx(id, s, ang);
      if (s.burn) { for (let h = 0; h < hits; h++) G.delayed.push({ t: h * s.gap, fn: () => { const a = PS.face; for (const m of mobsInCone(s.r, s.arc, a)) damageMob(m, mult, { type, sk: id, noKnock: true, burn: h === hits - 1 }); if (h % 2 === 0) snd('flamethrower'); } }); break; }   // v0.38 화염 방사기
      for (let h = 0; h < hits; h++) G.delayed.push({ t: h * (s.gap || 0.11), fn: () => { const a = PS.face; for (const m of mobsInCone(s.r, s.arc, a)) damageMob(m, mult, { type, sk: id, noKnock: h < hits - 1 }); addFx({ k: 'slash', soft: true, x: PS.x, y: PS.y, a, r: s.r, arc: s.arc, col: '#fff6a8', max: 0.2, wide: true }); snd('swing'); } });
      break;
    }
    case 'around': {
      const hits = s.hits || 1;
      const cold = s.slow || s.ice; skillFx(id, s, ang);
      for (let h = 0; h < hits; h++) G.delayed.push({ t: h * (s.gap || 0.2), fn: () => { for (const m of mobsAround(PS.x, PS.y, s.r)) damageMob(m, mult, { type, sk: id, stun: s.stun, slow: s.slow, noKnock: s.fire }); addFx({ k: 'ring', x: PS.x, y: PS.y, r: s.r, col: s.fire ? '#ff7a2e' : cold ? '#9fe8ff' : '#ffe9a8', max: 0.35, soft: true }); if (s.fire && h % 3 === 0) snd('fire'); } });
      if (!s.fire) snd(cold ? 'ice' : 'whoosh'); break;
    }
    case 'proj': {
      const n = s.count || 1; const spread = (s.spread || 0) * Math.PI / 180;
      skillFx(id, s, ang);
      for (let i = 0; i < n; i++) { const a = n > 1 ? ang - spread / 2 + spread * i / (n - 1) : ang; shoot(a, s.speed, mult, { color: s.color, type, pierce: s.pierce || 0, boom: s.boom, size: s.size || 0.24, arrow: s.cls === 'archer', star: id === 'a_fan' || s.star, wave: id === 'f_wave' || s.crescent, fire: id === 'm_fire' || s.rocket, ttl: s.boomerang ? 1.4 : id === 'f_wave' ? 0.7 : 0.9, boomerang: s.boomerang, ttl0: 1.4, sk: id, px: SKFX_PROJ[id] }); }
      snd(s.star ? 'shuriken' : s.rocket ? 'rocket' : id === 'a_fan' ? 'shuriken' : s.cls === 'archer' || s.cls === 'ranger' ? 'bow' : type === 'mag' ? 'fire' : 'whoosh'); break;
    }
    case 'chain': {
      let from = { x: PS.x, y: PS.y }; const hit = new Set(); const jumps = s.jumps + (s.j3 ? 0 : Math.floor((lv - 1) / 3));
      let cand = G.mobs.filter(m => !m.dead && Math.hypot(m.x - PS.x, m.y - PS.y) < s.r + mobHurt(m) - mobRadius(m)).sort((a, b) => angDiff(Math.atan2(a.y - PS.y, a.x - PS.x), ang) * 3 + Math.hypot(a.x - PS.x, a.y - PS.y) * 0.3 - (angDiff(Math.atan2(b.y - PS.y, b.x - PS.x), ang) * 3 + Math.hypot(b.x - PS.x, b.y - PS.y) * 0.3));
      let tgt = cand[0];
      if (!tgt) { const w = screenToWorld(Input.mx, Input.my); addFx({ k: 'bolt', x1: PS.x, y1: PS.y, x2: PS.x + Math.cos(ang) * 4, y2: PS.y + Math.sin(ang) * 4, max: 0.25 }); }
      for (let j = 0; j <= jumps && tgt; j++) {
        hit.add(tgt); const t = tgt, f = from;
        G.delayed.push({ t: j * 0.07, fn: () => { addFx({ k: 'bolt', x1: f.x, y1: f.y, x2: t.x, y2: t.y, max: 0.3, c0: id === 'el_storm' ? '#6b2cc0' : id === 'sc_net' ? '#c48412' : null, c1: id === 'el_storm' ? '#c684ff' : id === 'sc_net' ? '#ffe066' : null }); if (id === 'el_storm' || id === 'sc_net') addPx('el_bolt', t.x, t.y, { sc: 0.68, spd: 1.35, a: j % 2 ? Math.PI * 0.75 : null }); damageMob(t, mult, { type, sk: id, zap: true }); } });
        from = { x: tgt.x, y: tgt.y };
        tgt = G.mobs.filter(m => !m.dead && !hit.has(m) && Math.hypot(m.x - from.x, m.y - from.y) < 4.5 + mobHurt(m) - mobRadius(m)).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
      }
      snd('zap'); break;
    }
    case 'dash': {
      const hitSet = new Set(); const sx = PS.x, sy = PS.y;
      dashSteps(ang, s.dist, () => { for (const m of mobsAround(PS.x, PS.y, 1.1)) if (!hitSet.has(m)) { hitSet.add(m); damageMob(m, mult, { type, sk: id, stun: s.stun }); } });
      if (s.openCounter && hitSet.size) { PS.counterT = 3; toast('⚔️ 반격 가능! (3초)', 'good', 1200); }   // v0.45 방패 돌격: 부딪히면 반격이 열림
      skillFx(id, s, ang, { sx, sy }); snd('dash'); break;
    }
    case 'blink': {
      const w = screenToWorld(Input.mx, Input.my); let dx = w.x - PS.x, dy = w.y - PS.y; const d = Math.hypot(dx, dy); if (d > s.dist) { dx *= s.dist / d; dy *= s.dist / d; }
      let tx = PS.x + dx, ty = PS.y + dy; let k = 1;
      while (k > 0 && G.map.isBlocked(tx, ty)) { k -= 0.1; tx = PS.x + dx * k; ty = PS.y + dy * k; }
      const bx = PS.x, by = PS.y; PS.x = tx; PS.y = ty; skillFx(id, s, ang, { sx: bx, sy: by });
      if (s.noHit) { PS.target = null; snd('teleport'); for (const al of G.allies) if (Math.hypot(al.x - PS.x, al.y - PS.y) > 9) { al.x = PS.x; al.y = PS.y; } break; }   // v0.38 서먼 텔레포트: 이동기
      for (const m of mobsAround(PS.x, PS.y, s.r)) damageMob(m, mult, { type, sk: id });
      PS.nextCrit = true; snd('teleport'); break;
    }
    case 'rain': {
      const w = aimPoint(); let dx = w.x - PS.x, dy = w.y - PS.y; const d = Math.hypot(dx, dy); if (d > s.range) { dx *= s.range / d; dy *= s.range / d; }
      const tx = PS.x + dx, ty = PS.y + dy;
      const gap = s.gap || 0.3;
      addFx({ k: 'mark', x: tx, y: ty, r: s.r, col: s.col || '#ffe066', max: s.ticks * gap + 0.35 });
      if (s.fall === 'fire') { skillRainFx(id, s, tx, ty, 0, 0.35); G.delayed.push({ t: 0.35, fn: () => { G.shake = Math.max(G.shake, 6); for (const m of mobsAround(tx, ty, s.r)) damageMob(m, mult, { type, sk: id, burn: true }); snd('boom'); } }); break; }   // v0.38 업화 낙하
      for (let i = 0; i < s.ticks; i++) skillRainFx(id, s, tx, ty, i, 0.15 + i * gap);
      for (let i = 0; i < s.ticks; i++) G.delayed.push({ t: 0.15 + i * gap, fn: () => { if (id === 'el_meteor') G.shake = Math.max(G.shake, 5); for (const m of mobsAround(tx, ty, s.r)) damageMob(m, mult, { type, sk: id, noKnock: true }); snd(s.fall === 'ice' ? 'ice' : 'bow'); } });
      break;
    }
    // ---------- v0.38 새 2차 직업 ----------
    case 'line': {   // 일직선 관통 (마검 일섬 · 뇌격)
      const sx0 = PS.x, sy0 = PS.y;
      if (s.lunge) dashSteps(ang, s.lunge);
      const back = Math.hypot(PS.x - sx0, PS.y - sy0);   // v0.77: 파고들며 지나친 적도 맞음
      const L = s.len, x0 = PS.x, y0 = PS.y, ex = x0 + Math.cos(ang) * L, ey = y0 + Math.sin(ang) * L;
      const hitL = () => { for (const m of G.mobs) { if (m.dead) continue; const rx = m.x - x0, ry = m.y - y0; const al = rx * Math.cos(ang) + ry * Math.sin(ang); if (al < -0.4 - back || al > L + mobHurt(m)) continue; if (Math.abs(-rx * Math.sin(ang) + ry * Math.cos(ang)) < s.w / 2 + mobHurt(m)) damageMob(m, mult, { type, sk: id, zap: s.bolt }); } };
      if (s.bolt) { skillFx(id, s, ang); G.delayed.push({ t: 0.12, fn: hitL }); snd('zap'); }
      else { skillFx(id, s, ang); hitL(); snd('whoosh'); }
      break;
    }
    case 'burst': {   // 개틀링 난사
      const sp = s.spread * Math.PI / 180; skillFx(id, s, ang);
      for (let i = 0; i < s.shots; i++) G.delayed.push({ t: i * s.gap, fn: () => { if (PS.dead) return; const a = PS.face + rand(-sp / 2, sp / 2); shoot(a, s.speed, mult, { color: s.color, type, size: s.size, bullet: true, sk: id, px: SKFX_PROJ[id] }); if (i % 3 === 0) snd('gatling'); } });
      PS.swing = s.shots * s.gap; break;
    }
    case 'summon': { summonAlly(s.ally, id, lv); snd('summon'); break; }
    case 'guard': { const gr = PS.guardHold || PS.guardRest; PS.guardT = s.guard + s.guardPer * (lv - 1); PS.guardHold = { id, lv, up: G.time, t: gr ? gr.t : 0, blocks: gr ? gr.blocks : 0, key: G.castKey, cd: PS.cds[id] }; PS.guardRest = null; PS.guardMax = PS.guardT; addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.1, col: '#9fd0ff', max: PS.guardT }); snd('guard'); break; }
    case 'counter': {
      PS.counterT = 0; const a = PS.face;
      for (const m of mobsInCone(s.r, s.arc, a)) damageMob(m, mult, { type, sk: id, stun: s.stun, bossMul: 1.5 });
      skillFx(id, s, a);
      G.shake = Math.max(G.shake, 4); snd('counter'); break;
    }
    case 'aura': {
      for (const k in P.buffs) if (SKILLS[k] && SKILLS[k].kind === 'aura') delete P.buffs[k];
      P.buffs[id] = { t: 9999, max: 9999, aura: true }; recalc(); j3AuraOn(id); skillFx(id, s, ang); if (!auto) toast(`${s.icon} ${s.name} 켬 (초당 MP 소모 · 다시 쓰면 끔)`, 'good'); snd('buff'); break;
    }
    case 'heal': { const v = PS.noHeal ? 0 : Math.round(P.d.maxHp * mult); P.hp = Math.min(P.d.maxHp, P.hp + v); addText(PS.x, PS.y, '+' + v, '#7dff8a', true); skillFx(id, s, ang); snd('heal'); break; }
    case 'buff': { P.buffs[id] = { t: s.dur, max: s.dur }; recalc(); skillFx(id, s, ang); if (!auto) toast(`${s.icon} ${s.name} (${s.dur}초)`, 'good'); snd('buff'); break; }
  }
}

// ---------- 몬스터 AI ----------
function mobAttackMelee(m, mult) {
  const reach = (0.8 + mobRadius(m) + 0.3) * (m.d.aoe || 1);
  if (Math.hypot(PS.x - m.x, PS.y - m.y) <= reach + 0.2) hurtPlayer(m.atk * (mult || 1), m.d.magic, m);
  addPx('slash_mob', m.x, m.y, { a: m.face, h: 6, sc: Math.min(1.5, 0.6 + m.size * 0.4) });
}
function mobShoot(m, ang, speed, col, mult) { G.projs.push({ nmMut: m.nmMut, nmMut2: m.nmMut2, x: m.x, y: m.y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, a: ang, from: 'm', dmg: m.atk * (mult || 1), lv: m.lv, magic: !!m.d.magic, ttl: 2, color: col, size: 0.22, hit: new Set(), spear: !m.d.magic }); }

// v0.51: 보스 기믹(파프니르 · 흐룽니르 · 5막 · 6막 · 종막 · 힐디스빈 · 쌍둥이 마녀 · 브륀힐드)과 엔딩은 src/boss.js 로 옮김
function shotBlk(x, y) { return (G.map.shotBlocked || G.map.isBlocked)(x, y); }   // 투사체가 막히는 곳
function tele(o) { o.t = o.max = o.delay; G.tele.push(o); mythTeleWarn(o); nmcTele(o); }   // v0.63 망각의 계약   // v0.58 신화 에기스햘름: 보스 장판 경고
function updateMob(m, dt) {
  m.anim += dt; if (m.flash > 0) m.flash -= dt; if (m.atkT > 0) m.atkT -= dt;
  if (m.wind > 0 && !(m._wl > 0)) m.windMax = m.wind; m._wl = m.wind; // 그림 동작용: 준비 시간이 길면 특수기
  if (m.j3) { m.poison = m.burn = null; if (!m.dead) j3TrialTick(m, dt); return; }   // v0.77 지난 루프의 나 (job3.js)
  if (m.poison) { m.poison.t -= dt; m.poison.acc = (m.poison.acc || 0) + dt; if (m.poison.acc >= 0.5) { m.poison.acc = 0; const d = Math.round(m.poison.dps * 0.5); dotTick(m, d, '#9be36b'); } if (m.poison && m.poison.t <= 0) m.poison = null; }
  if (m.burn) { m.burn.t -= dt; m.burn.acc += dt; if (m.burn.acc >= 0.5) { m.burn.acc = 0; const d = Math.max(1, Math.round(m.burn.dps * 0.5)); dotTick(m, d, '#ff9a4d'); } if (m.burn && m.burn.t <= 0) m.burn = null; }   // v0.38 화상
  if (m.frozen > 0) m.frozen -= dt;
  if (m.dead) return;
  nmMobTick(m, dt);   // v0.60 나이트메어 변이
  if (hbMobTick(m, dt)) return;   // v0.54 하드 보스 기믹 (hard_boss.js)
  if (G.twinT && m.d.twin === G.twinT.type) twinTick(m, dt);
  if (m.vuln > 0) m.vuln -= dt;
  if (m.d.core) return;   // v0.41 불씨 핵은 움직이지 않음
  if (m.ember) { updateEmber(m, dt); return; }
  if (m.spring) { updateSpring(m, dt); return; }
  if (m.obl) { updateObl(m, dt); return; }
  if (m.hjudg) { updateHJudg(m, dt); return; }   // v0.49 헬 「망자의 심판」
  if (m.judg) { updateJudg(m, dt); return; }
  if (m.gim) { updateGim(m, dt); return; }
  if (m.roar) { updateRoar(m, dt); return; }
  if (m.stun > 0) { m.stun -= dt; if (m.roarStun && m.stun <= 0) { m.roarStun = false; toast(faceTag(m.d.face) + '흐룽니르가 정신을 차렸다!', 'boss', 2000); } return; }
  if (m.slow > 0) m.slow -= dt;
  const spd = m.spd * (m.slow > 0 ? 0.55 : 1) * (m.enraged ? 1.3 : 1);
  const hide = j3Hide(m); if (hide && m.aggro) { m.aggro = false; m.wander = null; m.t = 0.6; }   // v0.81 팬텀 「사라지는 묘기」
  const T = m.aggro ? mobTarget(m) : PS;   // v0.38: 소환수를 노릴 수 있음
  const dx = T.x - m.x, dy = T.y - m.y, d = Math.hypot(dx, dy); const ang = Math.atan2(dy, dx);
  if (PS.dead || (G.map.safe && !m.hx)) { m.aggro = false; }   // v0.53: 마을 · 헬그린드의 「오늘은 다르게」 습격 몬스터는 예외
  if (!m.aggro && !hide && !PS.dead && d < (m.d.boss ? 9 : m.d.named ? 7 : 6)) m.aggro = true;
  if (m.aggro && m.sp && Math.hypot(m.x - m.sp.x, m.y - m.sp.y) > m.sp.r + 13) { m.aggro = false; m.hp = m.maxHp; m.returning = true; }
  if (m.wind > 0) { m.wind -= dt; if (m.wind <= 0) { m.onWind && m.onWind(); m.atkT = 0.3; m.curPat = null; } return; }
  m.atkCd -= dt;
  if (m.aggro) {
    if (m.d.ai) { bossAI(m, dt, d, ang, spd); return; }
    m.face = ang;
    if (m.d.ranged) {
      if (d > m.d.ranged) tryMove(m, Math.cos(ang) * spd * dt, Math.sin(ang) * spd * dt, mobRadius(m));
      else if (d < 2.5) tryMove(m, -Math.cos(ang) * spd * dt * 0.7, -Math.sin(ang) * spd * dt * 0.7, mobRadius(m));
      if (d <= m.d.ranged + 1 && m.atkCd <= 0) { m.atkCd = 2.0; m.wind = 0.45; m.onWind = () => mobShoot(m, Math.atan2(T.y - m.y, T.x - m.x), m.d.magic ? 6 : 8, m.d.proj); }
    } else {
      const reach = 0.8 + mobRadius(m);
      if (d > reach) tryMove(m, Math.cos(ang) * spd * dt, Math.sin(ang) * spd * dt, mobRadius(m));
      else if (m.atkCd <= 0) { m.atkCd = 1.4; m.wind = 0.4; m.onWind = () => { if (T !== PS) { if (!T.dead && !T.bait && Math.hypot(T.x - m.x, T.y - m.y) <= reach + 0.5) allyHurt(T, m.atk, m.d.magic); addPx('slash_mob', m.x, m.y, { a: m.face, h: 6, sc: Math.min(1.5, 0.6 + m.size * 0.4) }); } else mobAttackMelee(m); }; }
    }
  } else {
    // 배회 / 귀환
    const home = m.sp || { x: m.x, y: m.y, r: 2 };
    if (m.returning) { const a = Math.atan2(home.y - m.y, home.x - m.x); tryMove(m, Math.cos(a) * spd * 1.5 * dt, Math.sin(a) * spd * 1.5 * dt, mobRadius(m)); if (Math.hypot(home.x - m.x, home.y - m.y) < home.r) m.returning = false; return; }
    m.t -= dt;
    if (m.t <= 0) { m.t = rand(1.5, 4); m.wander = Math.random() < 0.6 ? randomFloor(G.map, home.x, home.y, home.r) : null; }
    if (m.wander) { const a = Math.atan2(m.wander[1] - m.y, m.wander[0] - m.x); m.face = a; tryMove(m, Math.cos(a) * spd * 0.4 * dt, Math.sin(a) * spd * 0.4 * dt, mobRadius(m)); if (Math.hypot(m.wander[0] - m.x, m.wander[1] - m.y) < 0.2) m.wander = null; }
  }
}

function bossAI(m, dt, d, ang, spd) {
  const id = m.d.ai; m.face = ang; m.patCd -= dt * (m.enraged ? 1.4 : 1);
  const hpR = m.hp / m.maxHp;
  if (id === 'grom') {
    if (hpR < 0.7 && m.phase === 0) { m.phase = 1; summon(m, ['gob', 'gob', 'gobA']); toast('그롬: "졸개들아, 나와라! 헬 님께 바칠 공이다!"', 'boss'); }
    if (hpR < 0.4 && m.phase === 1) { m.phase = 2; summon(m, ['gobW', 'gobW', 'gobS']); toast('그롬: "크아악! 진짜 화났다!"', 'boss'); }
    if (hpR < 0.3 && !m.enraged) { m.enraged = true; addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#ff4d4d', max: 0.8 }); toast('⚠ 그롬이 분노했다! 패턴이 빨라진다', 'boss'); }
    if (m.patCd <= 0) {
      const pats = ['slam', 'charge', 'spin', 'slam']; const p = pats[m.pat++ % pats.length]; m.patCd = rand(3.2, 4.4);
      if (p === 'slam') {
        const n = m.enraged ? 3 : 1;
        for (let i = 0; i < n; i++) { const ox = i ? rand(-2.5, 2.5) : 0, oy = i ? rand(-2.5, 2.5) : 0; tele({ tk: 'yellow', shape: 'circle', x: PS.x + ox, y: PS.y + oy, r: 2.1, delay: 1.0 + i * 0.25, dmg: m.atk * 1.7, onHit: (t) => { addFx({ k: 'quake', x: t.x, y: t.y, r: t.r, max: 0.45 }); addPx('quake', t.x, t.y, { sc: Math.min(1.8, 0.6 + t.r * 0.35) }); G.shake = 7; sfx('boom'); } }); }
        m.wind = 1.0; m.onWind = () => {};
      } else if (p === 'charge') {
        const a = ang; const len = 9; tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a, len, w: 1.6, delay: 0.95, dmg: m.atk * 1.9 });
        m.wind = 0.95; m.onWind = () => { const steps = 40; for (let i = 0; i < steps; i++) G.delayed.push({ t: i * 0.008, fn: () => tryMove(m, Math.cos(a) * len / steps, Math.sin(a) * len / steps, mobRadius(m) * 0.6) }); sfx('dash'); };
      } else if (p === 'spin') {
        tele({ tk: 'red', shape: 'circle', x: m.x, y: m.y, r: 3.4, delay: 1.25, follow: m, dmg: m.atk * 1.5, onHit: (t) => { addFx({ k: 'ring', x: t.x, y: t.y, r: 3.4, col: '#ffcf8a', max: 0.4 }); sfx('whoosh'); } });
        m.wind = 1.25; m.onWind = () => {};
      }
      return;
    }
  } else if (id === 'kingSlime') {
    const thr = [0.75, 0.5, 0.25]; if (m.phase < 3 && hpR < thr[m.phase]) { m.phase++; summon(m, ['mslime', 'slime', 'mslime']); m.size *= 0.9; toast('왕 말랑이가 분열했다!', 'boss'); }
    if (m.patCd <= 0) {
      m.patCd = rand(3.5, 4.5); const tx = PS.x, ty = PS.y;
      tele({ tk: 'yellow', shape: 'circle', x: tx, y: ty, r: 2.4, delay: 1.1, dmg: m.atk * 1.6, onHit: (t) => { addFx({ k: 'quake', x: t.x, y: t.y, r: t.r, max: 0.45 }); addPx('quake', t.x, t.y, { sc: Math.min(1.8, 0.6 + t.r * 0.35) }); G.shake = 6; sfx('boom'); } });
      m.wind = 1.1; m.jump = { sx: m.x, sy: m.y, tx, ty, t: 0 };
      m.onWind = () => { if (!G.map.isBlocked(tx, ty)) { m.x = tx; m.y = ty; } m.jump = null; };
      return;
    }
  } else if (id === 'pattern') {
    const D = m.d;
    if (gimCheck(m)) return;
    if (D.summons && m.phase < D.summons.length && hpR < D.summons[m.phase].at) { const sm = D.summons[m.phase++]; summon(m, sm.types); toast(faceTag(D.face) + sm.msg, 'boss'); }
    if (D.enrageAt && hpR < D.enrageAt && !m.enraged) { m.enraged = true; addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#ff4d4d', max: 0.8 }); toast(faceTag(D.enrageFace || D.face) + (D.enrageMsg || `⚠ ${D.name}이(가) 분노했다! 패턴이 빨라진다`), 'boss', D.enrageFace ? 4000 : undefined); }
    if (m.patCd <= 0) { const p = D.pats[m.pat++ % D.pats.length]; m.patCd = rand(D.cd[0], D.cd[1]) * (m.cdMul || 1); doPattern(m, p, ang); return; }
  } else if (id === 'batChief') {
    if (m.patCd <= 0) {
      m.patCd = rand(2.8, 3.8); m.pat++;
      if (m.pat % 3 === 0) { summon(m, ['bat', 'bat']); toast('박쥐 우두머리가 초음파로 부하를 불렀다!', 'boss'); }
      else { const a = ang; const len = 8; tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a, len, w: 1.3, delay: 0.7, dmg: m.atk * 1.6 }); m.wind = 0.7; m.onWind = () => { for (let i = 0; i < 30; i++) G.delayed.push({ t: i * 0.008, fn: () => tryMove(m, Math.cos(a) * len / 30, Math.sin(a) * len / 30, 0.3) }); sfx('dash'); }; }
      return;
    }
  }
  // 기본 근접 추적
  const reach = (0.8 + mobRadius(m)) * (m.d.aoe || 1);
  if (d > reach) tryMove(m, Math.cos(ang) * spd * dt, Math.sin(ang) * spd * dt, mobRadius(m) * 0.6);
  else if (m.atkCd <= 0) { m.atkCd = m.enraged ? 1.0 : 1.4; m.wind = 0.45; m.onWind = () => mobAttackMelee(m); }
}
function orbShot(m, a, spd, col, mult, sc) { mobShoot(m, a, spd, col, mult); const pr = G.projs[G.projs.length - 1]; pr.spear = false; pr.magic = true; if (sc && sc !== 1) { pr.size *= sc; pr.ttl *= sc; } }
function doPattern(m, p, ang) {
  m.curPat = p;
  if (hlPattern(m, p, ang)) return;   // v0.49 종막 패턴
  if (hardPattern(m, p, ang)) return;
  if (hbPattern(m, p, ang)) return;   // v0.54 하드 보스 기믹   // v0.52 헤르모드   // v0.49 종막 패턴
  const S = m.d.aoe || 1;   // v0.36: 보스별 공격 범위 배율 (흐룽니르 1.35)
  const A = m.atk; const boomFx = (t) => { addFx({ k: 'quake', x: t.x, y: t.y, r: t.r, max: 0.45 }); addPx('quake', t.x, t.y, { sc: Math.min(1.8, 0.6 + t.r * 0.35) }); G.shake = 6; sfx('boom'); };
  if (p === 'slam') {
    const n = m.enraged ? 3 : 1;
    for (let i = 0; i < n; i++) { const ox = i ? rand(-2.5, 2.5) * S : 0, oy = i ? rand(-2.5, 2.5) * S : 0; tele({ tk: 'yellow', shape: 'circle', x: PS.x + ox, y: PS.y + oy, r: 2.1 * S, delay: 1.0 + i * 0.25, dmg: A * 1.7, onHit: boomFx }); }
    m.wind = 1.0; m.onWind = () => {};
  } else if (p === 'charge') {
    const len = 9 * S; tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a: ang, len, w: 1.6 * S, delay: 0.9, dmg: A * 1.9 });
    m.wind = 0.9; m.onWind = () => { for (let i = 0; i < 40; i++) G.delayed.push({ t: i * 0.008, fn: () => tryMove(m, Math.cos(ang) * len / 40, Math.sin(ang) * len / 40, mobRadius(m) * 0.6) }); sfx('dash'); };
  } else if (p === 'spin') {
    tele({ tk: 'red', shape: 'circle', x: m.x, y: m.y, r: 3.4 * S, delay: 1.2, follow: m, dmg: A * 1.5, onHit: (t) => { addFx({ k: 'ring', x: t.x, y: t.y, r: 3.4 * S, col: '#ffcf8a', max: 0.4 }); sfx('whoosh'); } });
    m.wind = 1.2; m.onWind = () => {};
  } else if (p === 'ring') {
    const n = m.enraged ? 18 : 12; addFx({ k: 'ring', x: m.x, y: m.y, r: 2, col: m.d.glow || '#fff3a0', max: 0.8 });
    m.wind = 0.8; m.onWind = () => { const off = Math.random(); for (let i = 0; i < n; i++) orbShot(m, (i + off) / n * Math.PI * 2, 5, m.d.glow || m.d.color, 1.1, S); sfx('whoosh'); };
  } else if (p === 'fan') {
    m.wind = 0.6; m.onWind = () => { const a0 = Math.atan2(PS.y - m.y, PS.x - m.x); const n = m.enraged ? 7 : 5; for (let i = 0; i < n; i++) orbShot(m, a0 + (i - (n - 1) / 2) * 0.22, 7, m.d.glow || '#c8ff9a', 1.2, S); sfx('whoosh'); };
  } else if (p === 'roots') {
    const n = m.enraged ? 7 : 5;
    const st = m.d.status; const tk = st ? 'blue' : 'yellow';   // v0.31: 상태 이상을 가진 보스의 덩굴 = 파란 장판
    tele({ tk, status: st, shape: 'circle', x: PS.x, y: PS.y, r: 1.5 * S, delay: 1.2, dmg: A * 1.6, onHit: boomFx });
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, rr = rand(1.8, 4) * S; tele({ tk, status: st, shape: 'circle', x: PS.x + Math.cos(a) * rr, y: PS.y + Math.sin(a) * rr, r: 1.4 * S, delay: 1.2 + i * 0.12, dmg: A * 1.6, onHit: boomFx }); }
    m.wind = 1.0; m.onWind = () => {};
  } else if (p === 'roll') {   // v0.35 베르그리시: 바위 굴리기 — 나란한 직선 경고 3줄
    const len = 12, nx = -Math.sin(ang), ny = Math.cos(ang);
    for (const k of [-2.2, 0, 2.2]) tele({ tk: 'red', shape: 'line', x: m.x + nx * k, y: m.y + ny * k, a: ang, len, w: 1.5, delay: 1.1 + Math.abs(k) * 0.1, dmg: A * 1.9, onHit: (t) => { addPx('quake', t.x + Math.cos(t.a) * len * 0.5, t.y + Math.sin(t.a) * len * 0.5, { sc: 1.2 }); G.shake = 6; sfx('boom'); } });
    m.wind = 1.1; m.onWind = () => {};
  } else if (p === 'clone') {  // v0.35 환술사: 다른 자리로 순간이동하며 분신 3개 (분신은 한 대에 사라지지만 공격은 함)
    for (const o of G.mobs) if (o.d.clone && !o.dead) o.dead = true;
    m.wind = 0.8; m.onWind = () => {
      const spots = []; for (let i = 0; i < 4; i++) spots.push(randomFloor(G.map, PS.x, PS.y, 6));
      const [x, y] = spots[0]; addPx('poof', m.x, m.y, { sc: 1.4 }); m.x = x; m.y = y;
      for (let i = 1; i < 4; i++) { const c = spawnMob('illusionClone', spots[i][0], spots[i][1], null, false); c.aggro = true; c.summoned = true; c.face = m.face; addPx('poof', c.x, c.y, { sc: 1.4 }); }
      toast(faceTag(m.d.face) + '환술사: "어느 쪽이 진짜일까?"', 'boss', 1800); sfx('whoosh');
    };
  } else if (p === 'boarcharge') {   // v0.40 힐디스빈: 긴 돌진. 그루터기 · 뿌리 기둥에 부딪히면 3초 기절 + 받는 피해 +50%
    const len = 13; tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a: ang, len, w: 1.8, delay: 1.1, dmg: A * 2.0 });
    sfx('boar_snort'); m.cStop = false;
    m.wind = 1.1; m.onWind = () => {
      sfx('boar_charge'); const pil = [0, 1, 2, 3].map(i => AP(G.map.id, 'pillar' + i)).filter(Boolean);
      for (let i = 0; i < 50; i++) G.delayed.push({ t: i * 0.01, fn: () => {
        if (m.cStop || m.dead) return; tryMove(m, Math.cos(ang) * len / 50, Math.sin(ang) * len / 50, mobRadius(m) * 0.6);
        for (const q of pil) if (Math.hypot(q[0] - m.x, q[1] - m.y) < BOAR_HIT + mobRadius(m) * 0.5) { boarStun(m, q); return; }
      } });
    };
  } else if (p === 'firedash') {   // v0.41 스콜: 불길 돌진 — 지나간 자리에 4초 불길, 3번 달리면 2초 숨 고르기(받는 피해 +50%)
    const len = 11; tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a: ang, len, w: 1.7, delay: 0.85, dmg: A * 1.9 });
    m.wind = 0.85; m.onWind = () => {
      sfx('dash'); sfx('fire');
      for (let i = 0; i < 40; i++) G.delayed.push({ t: i * 0.009, fn: () => { if (m.dead) return; tryMove(m, Math.cos(ang) * len / 40, Math.sin(ang) * len / 40, mobRadius(m) * 0.6); if (i % 3 === 0) (G.fireTrail = G.fireTrail || []).push({ x: m.x, y: m.y, t: FIRE_TRAIL_T }); } });
      m.dashN = (m.dashN || 0) + 1;
      if (m.dashN % 3 === 0) G.delayed.push({ t: 0.45, fn: () => { if (m.dead) return; m.stun = 2; m.vuln = 2; m.wind = 0; m.onWind = null; addText(m.x, m.y - 1.2, '헉헉…', '#ffd27a', true); toast('🐺 스콜이 숨을 고른다! (2초 · 받는 피해 +50%)', 'good', 2200); } });
    };
  } else if (p === 'dive') {   // v0.41 스바르트오름: 용암 구멍 속으로 숨었다가 경고 원 자리(구멍)로 솟구침
    const holes = [0, 1, 2, 3, 4].map(i => AP(G.map.id, 'hole' + i)).filter(Boolean);
    if (!holes.length) { m.curPat = null; return; }
    holes.sort((a, b) => Math.hypot(a[0] - PS.x, a[1] - PS.y) - Math.hypot(b[0] - PS.x, b[1] - PS.y));
    const h = Math.random() < 0.7 ? holes[0] : holes[1 + Math.floor(Math.random() * (holes.length - 1))] || holes[0];
    addPx('poof', m.x, m.y, { sc: 1.8 }); sfx('lava_burst'); m.hidden = true; m.wind = 1.7; m.onWind = () => {};
    tele({ tk: 'red', shape: 'circle', x: h[0], y: h[1], r: 2.6, delay: 1.6, dmg: A * 2.1, onHit: (q) => { m.hidden = false; m.x = q.x; m.y = q.y; addPx('quake', q.x, q.y, { sc: 1.8 }); G.shake = Math.max(G.shake, 9); sfx('lava_burst'); sfx('boom'); } });
    G.delayed.push({ t: 2.0, fn: () => { if (m.hidden && !m.dead) { m.hidden = false; m.x = h[0]; m.y = h[1]; } } });   // 장판이 지워져도 반드시 다시 나타남
    toast('🐍 스바르트오름이 용암 속으로 사라졌다…', 'warn', 1600);
  } else if (p === 'mistclone') {   // v0.43 무르크: 안개로 흩어졌다가 분신 3과 함께 나타남 (진짜만 발밑 그림자)
    for (const o of G.mobs) if (o.d.mistclone && !o.dead) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.4 }); }
    addPx('poof', m.x, m.y, { sc: 2 }); sfx('mist_shift'); m.wind = 0.9;
    m.onWind = () => {
      const spots = []; for (let i = 0; i < 4; i++) { let q, k = 0; do { q = randomFloor(G.map, PS.x, PS.y, 6); k++; } while (k < 12 && spots.some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 2.6)); spots.push(q); }
      spots.sort(() => Math.random() - 0.5);
      m.x = spots[0][0]; m.y = spots[0][1]; m.mistOn = true; m.mistWave = (m.mistWave || 0) + 1; const wave = m.mistWave;
      for (let i = 1; i < 4; i++) { const c = spawnMob('murkrClone', spots[i][0], spots[i][1], null, false); c.aggro = true; c.summoned = true; c.face = m.face; addPx('poof', c.x, c.y, { sc: 1.6 }); }
      G.delayed.push({ t: 12, fn: () => { if (m.mistWave !== wave) return; m.mistOn = false; for (const o of G.mobs) if (o.d.mistclone && !o.dead) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.4 }); } } });
      toast(faceTag(m.d.face) + '무르크: "안개는 그림자를 남기지 않는다." (발밑 그림자가 있는 것이 진짜!)', 'boss', 2200);
    };
  } else if (p === 'multi') {
    for (let i = 0; i < 4; i++) { const k = (1.6 + i * 2.1) * S; tele({ tk: 'yellow', shape: 'circle', x: m.x + Math.cos(ang) * k, y: m.y + Math.sin(ang) * k, r: 1.6 * S, delay: 0.75 + i * 0.22, dmg: A * 1.6, onHit: boomFx }); }
    m.wind = 0.8; m.onWind = () => {};
  }
}
// ---------- 메인 루프 ----------
function screenToWorld(sx, sy) {
  const px = sx - CW / 2 + G.cam.x, py = sy - CH / 2 + G.cam.y;
  return { x: (px / HW + py / HH) / 2, y: (py / HH - px / HW) / 2 };
}
function update(dt) {
  G.time += dt; P.playTime += dt;
  if (PS.combatT > 0) PS.combatT -= dt; if (PS.dead) PS.combatT = 0;
  { const ic = PS.combatT > 0; if (ic !== !!G.inCombat) { G.inCombat = ic; document.body.classList.toggle('incombat', ic); } }   // v0.36: 전투 중에는 열린 창을 반투명하게
  if (P.cheat && cheatFix()) { recalc(); P.hp = P.d.maxHp; P.mp = P.d.maxMp; }
  if (PS.dead) return;
  // 버프
  let bchg = false; for (const id in P.buffs) { if (P.buffs[id].aura) continue; P.buffs[id].t -= dt; if (P.buffs[id].t <= 0) { delete P.buffs[id]; bchg = true; } }
  // v0.38 나이트 오라(켜 둔 동안 MP 소모) · 마검 해방(초당 HP 소모) · 방패 막기 · 반격 시간
  for (const id in P.buffs) if (P.buffs[id].aura) { P.mp -= (P.d.maxMp * 0.006 + 0.5) * (SKILLS[id].mpx || 1) * dt; if (P.mp <= 0) { P.mp = 0; delete P.buffs[id]; bchg = true; toast(`${SKILLS[id].icon} MP가 바닥나 ${SKILLS[id].name}가 꺼졌습니다`, 'warn'); } }
  const hd = buffSum('hpDrain'); if (hd && !PS.dead) P.hp = Math.max(1, P.hp - P.d.maxHp * hd * dt);
  updateGuard(dt); if (PS.guardT > 0) PS.guardT -= dt; if (PS.counterT > 0) PS.counterT -= dt; if (PS.blockFx > 0) PS.blockFx -= dt;
  if (PS.vowT > 0) { PS.vowT -= dt; if (PS.vowT <= 0) bchg = true; }
  if (bchg) recalc();
  j3Update(dt);   // v0.77 3차 고유 장치
  mythTick(dt);   // v0.58 신화 자동 발동 재사용 · 지속
  for (const k in PS.cds) if (PS.cds[k] > 0) PS.cds[k] -= dt;
  if (PS.dashCd > 0) PS.dashCd -= dt;
  if (PS.dashT > 0) { // 대쉬 이동
    const step = Math.min(dt, PS.dashT); PS.dashT -= dt; const n = Math.max(1, Math.ceil(Math.hypot(PS.dashVx, PS.dashVy) * step / 0.15));
    if (PS.dashHop && G.map.hop) { PS.x += PS.dashVx * step; PS.y += PS.dashVy * step; } else for (let i = 0; i < n; i++) tryMove(PS, PS.dashVx * step / n, PS.dashVy * step / n, PLAYER_R);
    if (PS.dashT <= 0) { PS.dashT = 0; if (PS.dashFrom) addFx({ k: 'trail', x1: PS.dashFrom.x, y1: PS.dashFrom.y, x2: PS.x, y2: PS.y, col: '#bff3ff', max: 0.3 }); PS.dashFrom = null; }
  }
  updateCC(dt);
  if (PS.potCd > 0) PS.potCd -= dt; if (PS.atkT > 0) PS.atkT -= dt; if (PS.swing > 0) PS.swing -= dt; if (PS.hurtT > 0) PS.hurtT -= dt;
  // 재생
  autoBuffTick(dt);
  PS.regenT += dt; if (PS.regenT >= 1 && !PS.noHeal) { PS.regenT = 0; const inTown = G.map.safe; P.hp = Math.min(P.d.maxHp, P.hp + P.d.maxHp * (inTown ? 0.05 : 0.004) + P.d.maxHp * (buffSum('regen') + pv('c_regen') + pfx('regen'))); P.mp = Math.min(P.d.maxMp, P.mp + P.d.maxMp * ((inTown ? 0.05 : 0.015) + pfx('mpRegen')) + 1 + P.lv * 0.1); }   // v0.30: 필드 MP 재생 1.2%+0.5 → 1.5%+1+Lv×0.1 (MP 적은 물리 직업 보정)
  // 이동
  if (!UI.blocking() && PS.dashT <= 0 && !ccLocked()) {
    let ix = 0, iy = 0; const K = Input.keys;
    if (K.ArrowUp) iy -= 1; if (K.ArrowDown) iy += 1; if (K.ArrowLeft) ix -= 1; if (K.ArrowRight) ix += 1;
    let wx = 0, wy = 0;
    if (ix || iy) { PS.target = null; wx = ix + iy; wy = -ix + iy; const l = Math.hypot(wx, wy); wx /= l; wy /= l; }
    else if (PS.target) { // 우클릭 이동 (v0.8.2: 길찾기로 장애물을 돌아감)
      const t = PS.target, d = Math.hypot(t.x - PS.x, t.y - PS.y);
      if (t.npc && d < TALK_R - 0.3) { PS.target = null; talk(t.npc); }
      else if (d < 0.12) PS.target = null;
      else {
        const wp = nextWaypoint(t); const dx = wp.x - PS.x, dy = wp.y - PS.y, l = Math.hypot(dx, dy) || 1;
        if (t.path.length <= 1 && Math.hypot(t.end.x - PS.x, t.end.y - PS.y) < 0.12) { PS.target = null; if (t.npc && d < TALK_R) talk(t.npc); }   // v1.08 갈 수 있는 끝에 닿음
        else { wx = dx / l; wy = dy / l; }
      }
    }
    PS.moving = !!(wx || wy);
    PS.running = PS.moving && !!(K.ShiftLeft || K.ShiftRight);
    if (PS.moving) {
      let sp = 4.2 * (1 + P.d.mspd) * (PS.running ? 1.6 : 1) * j3MoveMul() * (PS.status ? (PS.status.k === 'root' ? 0 : PS.status.k === 'slow' ? 1 - PS.status.v : 1) : 1) * dt;
      if (PS.target && PS.target.path && PS.target.path.length <= 1) { const e = PS.target.end || PS.target; sp = Math.min(sp, Math.hypot(e.x - PS.x, e.y - PS.y)); }
      const ox = PS.x, oy = PS.y; tryMove(PS, wx * sp, wy * sp, PLAYER_R, true);
      const moved = Math.hypot(PS.x - ox, PS.y - oy);
      if (PS.target) { if (moved < sp * 0.15) { PS.stuckT += dt; if (PS.stuckT > 0.5) { PS.target.retry = (PS.target.retry || 0) + 1; if (PS.target.retry <= 2) { PS.target.path = null; PS._lastPathT = null; PS.stuckT = 0; } else PS.target = null; } } else PS.stuckT = 0; } // 벽에 막히면 멈춤
      moveJam(sp, dt);
      PS.walk += moved * (PS.running ? 2.2 : 2.6); PS.animT = (PS.animT || 0) + dt * (1 + P.d.mspd);
      if (PS.atkT <= 0 && !Input.down) PS.face = Math.atan2(wy, wx);
    } else PS.jam = null;
    if (Input.down && PS.atkT <= 0 && !Input.overNpc) basicAttack();
  } else { PS.moving = false; PS.jam = null; }
  stepSync(PS.moving);
  // 포탈
  let onPortal = null; for (const p of G.map.portals) if (portalDist(p, PS.x, PS.y) < PORTAL_HIT) onPortal = p;
  if (!onPortal) G.portalLock = false;
  else if (!G.portalLock) {
    const msPass = ((G.map.id === 'valkyrie' && onPortal.to === 'mshub') || (G.map.id === 'surtthrone' && onPortal.to === 'nfhub') || (G.map.id === 'moat' && onPortal.to === 'eljudnir')) && p_req(onPortal);   // v1.11: 해자 → 헬의 옥좌도 같은 방식 (옥좌에서 쓰러질 때마다 요르문간드를 다시 잡아야 하던 문제)   // v0.43: 수르트의 옥좌 → 니플헤임도 같은 방식   // v0.42: 무스펠헤임 자격이 있으면 브륀힐드를 잡지 않아도 이 포탈만은 지나갈 수 있음
    if (onPortal.inf) { G.portalLock = true; infPortal(onPortal); return; }   // v0.55 무한 모드 균열 포탈
    if (onPortal.asNext && !asPortalOpen(onPortal)) { G.portalLock = true; toast('🔒 금빛 실이 길을 막고 있다.', 'warn', 2400); }
    else if (onPortal.asOut && !PS.dead && G.mobs.some(o => o.asBoss && !o.dead && o.aggro)) { G.portalLock = true; toast('🔒 싸우는 중에는 물러설 수 없다!', 'warn', 2400); }
    else if (bossRoomLocked() && !msPass) { G.portalLock = true; toast('🔒 보스를 쓰러뜨리기 전에는 나갈 수 없다!' + (G.map.id === 'valkyrie' ? ' (무스펠헤임 자격이 생기면 동쪽 불꽃 비프로스트만은 지나갈 수 있음)' : G.map.id === 'surtthrone' ? ' (5막을 마치면 옥좌 뒤 동굴 길만은 지나갈 수 있음)' : G.map.id === 'moat' ? ' (「옥좌」 퀘스트를 받으면 성문만은 지나갈 수 있음)' : ''), 'warn', 2600); sfx('nope'); }
    else if (p_req(onPortal)) { if (actBossOf(onPortal.to) && !PS.dead) { G.portalLock = true; UI.bossConfirm(onPortal); return; } if (onPortal.asOut) { asLeave(); return; } loadMap(onPortal.to, onPortal.tx, onPortal.ty); return; }
    else { G.portalLock = true; toast(onPortal.lockMsg || '🔒 아직 들어갈 수 없다.', 'warn', 3000); }
  }
  // 몬스터
  for (const m of G.mobs) updateMob(m, dt);
  updateAllies(dt);
  // 서로 밀어내기
  const ms = G.mobs; for (let i = 0; i < ms.length; i++) { const a = ms[i]; if (a.dead) continue; for (let j = i + 1; j < ms.length; j++) { const b = ms[j]; if (b.dead) continue; const dx = b.x - a.x, dy = b.y - a.y; const r = mobRadius(a) + mobRadius(b); if (Math.abs(dx) > r || Math.abs(dy) > r) continue; const d = Math.hypot(dx, dy) || 0.01; if (d < r) { const p = (r - d) * 0.5; tryMove(a, -dx / d * p, -dy / d * p, mobRadius(a) * 0.6); tryMove(b, dx / d * p, dy / d * p, mobRadius(b) * 0.6); } } }
  G.mobs = G.mobs.filter(m => !m.dead);
  // 투사체
  for (const p of G.projs) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.ttl -= dt;
    const mine = p.from === 'p' || p.from === 'a', grz = mine ? projGraze(p, p.ttl <= 0 || (!p.wave && shotBlk(p.x, p.y))) : null;
    if (grz) { p.hit.add(grz); if (p.boom) { boom(p); p.ttl = 0; continue; } damageMob(grz, p.mult, projOpts(p)); if (p.pierce-- <= 0) { p.ttl = 0; continue; } }
    if (shotBlk(p.x, p.y) && !p.wave) { p.ttl = 0; if (p.boom) boom(p); continue; }
    if (p.boomerang && !p.back && p.ttl < p.ttl0 / 2) { p.back = true; p.hit = new Set(); p.gz = null; }   // v0.38 풍마 수리검: 돌아오며 한 번 더
    if (p.back) { const ba = Math.atan2(PS.y - p.y, PS.x - p.x), sp = Math.hypot(p.vx, p.vy); p.vx = Math.cos(ba) * sp; p.vy = Math.sin(ba) * sp; if (Math.hypot(PS.x - p.x, PS.y - p.y) < 0.5) { p.ttl = 0; continue; } }
    if (p.from === 'p' || p.from === 'a') {
      for (const m of G.mobs) { if (m.dead || p.hit.has(m)) continue; if (Math.hypot(m.x - p.x, m.y - p.y) < mobRadius(m) + p.size + (p.wide || 0)) { p.hit.add(m); if (p.boom) { boom(p); p.ttl = 0; break; } damageMob(m, p.mult, projOpts(p)); if (p.pierce-- <= 0) { p.ttl = 0; break; } } }
    } else {
      if (!PS.dead && Math.hypot(PS.x - p.x, PS.y - p.y) < 0.35 + p.size) { hurtPlayer(p.dmg, p.magic, p); p.ttl = 0; continue; }
      for (const al of hitAllies()) if (!al.dead && Math.hypot(al.x - p.x, al.y - p.y) < 0.4 + p.size) { allyHurt(al, p.dmg, p.magic); p.ttl = 0; break; }
    }
  }
  G.projs = G.projs.filter(p => p.ttl > 0);
  msTick(dt);   // v0.41 5막 바닥 기믹 (불길 · 용암 · 회전 불꽃)
  nfTick(dt);   // v0.43 6막 망각의 안개
  hlTick(dt); endingTick(dt); hardTick(dt); asTick(dt); hlTimerTick(dt); nmTick(dt); nmcTick(dt); nmbTick(dt);   // v0.49 종막
  // 장판(예고)
  for (const t of G.tele) {
    if (t.follow) { t.x = t.follow.x; t.y = t.follow.y; }
    t.t -= dt;
    if (t.t <= 0) {
      let hit = false;
      if (t.shape === 'circle') hit = Math.hypot(PS.x - t.x, PS.y - t.y) <= t.r + 0.2;
      else if (t.shape === 'cone') hit = coneHit(t, PS.x, PS.y);
      else if (t.shape === 'line') { const rx = PS.x - t.x, ry = PS.y - t.y; const along = rx * Math.cos(t.a) + ry * Math.sin(t.a); const perp = Math.abs(-rx * Math.sin(t.a) + ry * Math.cos(t.a)); hit = along > -0.5 && along < t.len && perp < t.w / 2 + 0.2; }
      if (hit && !t.nmBolt) { if (hurtPlayer(t.dmg, false) !== 'guard' && !PS.dead) applyTeleCC(t); }   // v0.60: 번개 사슬은 onHit 에서 직접
      for (const al of hitAllies()) if (!al.dead && (t.shape === 'circle' ? Math.hypot(al.x - t.x, al.y - t.y) <= t.r : t.shape === 'cone' ? coneHit(t, al.x, al.y) : (() => { const rx = al.x - t.x, ry = al.y - t.y; const along = rx * Math.cos(t.a) + ry * Math.sin(t.a); return along > -0.5 && along < t.len && Math.abs(-rx * Math.sin(t.a) + ry * Math.cos(t.a)) < t.w / 2; })())) allyHurt(al, t.dmg, false);
      if (t.onHit) t.onHit(t);
    }
  }
  G.tele = G.tele.filter(t => t.t > 0);
  // 지연 실행
  for (const d of G.delayed) { d.t -= dt; if (d.t <= 0 && !d.done) { d.done = true; d.fn(); } }
  G.delayed = G.delayed.filter(d => !d.done);
  // 효과
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter(f => f.t < f.max);
  // 드랍 줍기
  for (const o of G.drops) {
    o.t += dt; const dd = Math.hypot(o.x - PS.x, o.y - PS.y);
    if (o.t < 0.4) continue;
    if (o.kind === 'gold' && dd < 1.6) { P.gold += o.n; o.got = true; addText(PS.x, PS.y, `+${o.n} G`, '#ffd84d'); sfx('coin'); }
    else if (dd < 1.0) {
      if (o.kind === 'item') { if (autoDisMatch(o.item) && autoDismantle(o.item)) { o.got = true; } else if (addEquip(o.item)) { o.got = true; toast(`획득: ${rarName(o.item.rarity, esc(itemLabel(o.item)))}`, 'item'); sfx('pick'); } }
      else if (o.kind === 'recipe') { learnRecipe(o.act); o.got = true; }   // v0.58 고대 무기 제작서: 주우면 바로 등록 (가방이 가득 차도)
      else if (alcPick(o)) { o.got = true; sfx('pick'); }   // v0.73 전리품 자동 분해
      else if (o.kind === 'cons' || o.kind === 'loot') { if (addStack(o.kind, o.id, o.n)) { o.got = true; const def = o.kind === 'cons' ? CONSUMABLES[o.id] : LOOT[o.id]; toast(`획득: ${def.icon} ${hasGrade(o) ? rarName(itemGrade(o), def.name) : def.name}${o.n > 1 ? ' x' + o.n : ''}`, 'item'); sfx('pick'); questCheck(); } }
    }
  }
  G.drops = G.drops.filter(o => !o.got);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 20);
  // 보스바
  if (G.bossTarget && (G.bossTarget.dead || !G.mobs.includes(G.bossTarget))) G.bossTarget = null;
  if (!G.bossTarget) for (const m of G.mobs) if ((m.d.boss || m.d.named) && m.aggro && Math.hypot(m.x - PS.x, m.y - PS.y) < 10) G.bossTarget = m;
}
// v0.35: 보스방(포탈로 들어온 네임드 · 보스 방)은 보스를 쓰러뜨리거나 쓰러질 때까지 나갈 수 없다
// v0.42: 각 막 최종 보스의 맵이면 그 보스 종류 (들어가기 전에 전투 확인 창)
// v0.42: 진행 중인 퀘스트(처치 목표 · 모아야 할 전리품)에 필요한 몬스터인지
function questNeedsMob(type) {
  if (!P) return false; const d = MONSTERS[type]; if (!d) return false;
  for (const id in P.quests) { if (!questActive(id)) continue; const g = QUESTS[id].goal; if (g.kill === type) return true; if (g.item && (d.loot || []).includes(g.item)) return true; }
  return false;
}
function actBossOf(id) { let m; try { m = getMap(id); } catch (e) { return null; } const u = (m.uniques || []).find(q => ACT_EMBLEMS[q.type]); return u ? u.type : null; }
function bossRoomLocked() { return !!(!(P && P.cheat) && G.map && G.map.bossRoom && !PS.dead && G.mobs.some(o => o.unique && !o.dead && (o.d.boss || o.d.named))); }   // v1.11 보스만 셈 (에이린을 이겨도 호위병이 남아 있으면 안 열리던 문제)
function p_req(p) { if (p.soon) return false; if (P && P.cheat) return true;   // v0.47: 제작자 모드는 퀘스트와 상관없이 모든 맵 입장
  if (p.reqDone) return !!(P.quests[p.reqDone] && P.quests[p.reqDone].state === 'done'); if (!p.req) return true; const q = P.quests[p.req] || (p.req === 'f5' && isHell() ? P.quests.l_f5 : null); return !!q; }   // v1.11 헬 6막은 f5 대신 l_f5 (세 번째 뿌리로 못 들어가던 문제)
function boom(p) { addFx({ k: 'ring', x: p.x, y: p.y, r: p.boom, col: '#ff9a4d', max: 0.25 }); { const bk = p.sk === 'hg_rocket' ? 'hg_boom' : 'boom'; skRing(bk, p.x, p.y, p.boom); if (bk === 'hg_boom') skRing('f_ring', p.x, p.y, p.boom); } for (const m of mobsAround(p.x, p.y, p.boom)) damageMob(m, p.mult, projOpts(p)); sfx('boom'); }

// ---------- 퀘스트 ----------
function questActive(id) { return P.quests[id] && P.quests[id].state === 'active'; }
function questProgress(id) {
  const q = QUESTS[id], s = P.quests[id]; if (!s) return 0; const g = q.goal;
  { const nt = nmTraceProg(id); if (nt != null) return nt; }
  { const nb = nmbProg(id); if (nb != null) return nb; }   // v0.63 N-3: 실 끊기 · 장면   // v0.61 나이트메어: 빈 자리의 실 자국 조사
  if (g.kill) return Math.min(g.n, s.prog || 0);
  if (g.item) return Math.min(g.n, bagCount(g.item));
  if (g.job) return P.cls !== 'beginner' ? 1 : 0;
  if (g.talk) return P.flags['talk_' + g.talk] ? 1 : 0;   // v0.40 찾아서 말 걸기
  if (g.visit) return P.flags['visit_' + g.visit] ? 1 : 0;
  if (g.trial) return 0;
  if (g.hx) return P.flags['hxok_' + id] ? 1 : 0;   // v0.53 「오늘은 다르게」 장면을 해냄   // v0.52 헬의 시험: 시험을 통과하면 바로 끝남
  if (g.event) return 1;   // 특전 이벤트: 받는 즉시 완료
  if (g.guide) return 1;   // v0.31 안내 퀘스트: 받으면 바로 보고 가능
  return 0;
}
function questDone(id) { const q = QUESTS[id]; const n = q.goal.n || 1; return questProgress(id) >= n; }
function questKill(type) { for (const id in P.quests) { const s = P.quests[id]; if (s.state === 'active' && QUESTS[id].goal.kill === type) { s.prog = (s.prog || 0) + 1; } } questCheck(); }
let questReadyNotified = {};
function questCheck() { for (const id in P.quests) if (questActive(id) && questDone(id) && !questReadyNotified[id]) { questReadyNotified[id] = true; toast(`✔ 퀘스트 목표 달성: ${QUESTS[id].name} → ${NPCS[qTurnin(id)].name}에게 보고`, 'good', 3500); sfx('quest'); } UI.questTracker(); }
function acceptQuest(id) { P.quests[id] = { state: 'active', prog: 0 }; questReadyNotified[id] = false; toast(`📜 퀘스트 수락: ${QUESTS[id].name}`, 'good'); sfx('quest'); questCheck(); saveGame(); }
function completeQuest(id) {
  const q = QUESTS[id]; if (q.goal.item) removeStack(q.goal.item, q.goal.n);
  const rw = questReward(id); P.quests[id].state = 'done'; P.gold += rw.gold; for (const it of q.reward.items) giveReward(loopReward(it));   // v0.73: 물약은 회차에 맞는 등급
  const od = QUEST_DONE[id] || {};   // v0.51: 퀘스트를 끝냈을 때 일어나는 일은 data.js 표로
  if (od.loopClear) loopClear();   // 어떤 길로 끝내도 회차 클리어 (엔딩이 끊겨도 다음 회차가 열림)
  toast(`🏆 퀘스트 완료: ${q.name}  (+${rw.gold.toLocaleString()} G)`, 'good', 3200); jingle('quest');
  if (rw.xp) gainXp(rw.xp, 'quest');
  if (q.next && QUESTS[q.next]) { /* 다음 메인 퀘스트는 해당 NPC에게 */ }
  if (od.prologue) setTimeout(() => UI.showPrologueClear(), 800);
  tryGivePendant();
  if (od.act) setTimeout(() => UI.showActClear(od.act), 800);
  nmbQuestDone(id);   // v0.63 나이트메어: 다음 장면 퀘스트 · 계약 · 엔딩
  if (od.npc) { const [mid, nid] = od.npc, tm = MAP_CACHE[mid]; if (tm && !tm.npcs.some(n => n.id === nid)) { const a = AP(mid, nid); tm.npcs.push({ id: nid, x: a[0], y: a[1] }); } }   // 수르트가 깨어남 · 니드호그의 족쇄가 깨짐
  UI.refresh(); saveGame();
}
function availableQuests(npc) {
  const out = [];
  for (const id in QUESTS) {
    const q = QUESTS[id]; if (qGiver(id) !== npc || P.quests[id]) continue;
    if (q.devEvent && !evOn()) continue;
    if (q.auto || (q.loop && q.loop !== (P.mode || 'normal'))) continue;   // v0.52: 회차 전용 · 이야기 흐름에서 자동 수락하는 퀘스트
    if (nmbHideQuest(id)) continue;   // v0.63 나이트메어: 다른 회차 전용 · 대신하는 퀘스트
    if (q.main) { const prev = Object.keys(QUESTS).find(k => QUESTS[k].next === id); if (prev && !(P.quests[prev] && P.quests[prev].state === 'done')) continue; }
    if (q.minLv && P.lv < loopLv(q.minLv)) continue;
    if (q.needFlag && !P.flags[q.needFlag]) continue;   // v0.53: 먼저 누군가와 이야기해야 함
    if (q.before && P.quests[q.before] && P.quests[q.before].state === 'done') continue;   // v0.53: 이 퀘스트를 끝내기 전까지만
    if (q.after && !(P.quests[q.after] && P.quests[q.after].state === 'done')) continue;   // v0.31: 앞 퀘스트를 끝내야 받을 수 있음
    out.push(id);
  }
  return out;
}
function qGiver(id) { return nmbGiver(id, QUESTS[id].giver); }   // v0.63 나이트메어: 헤르모드 대신 발드르
function qTurnin(id) { return nmbGiver(id, QUESTS[id].turnin || QUESTS[id].giver, true); }
// v0.40: 메인 퀘스트 이정표 — 가야 할 곳(같은 맵이면 목표 지점, 아니면 다음 포탈)을 찾음
let WP_ADJ = null; const WP_LOC = {};
// v1.11 이야기가 진행돼야 서는 NPC 의 맵 (맵을 만들 때는 없어서 이정표가 길을 못 찾던 문제)
const WP_DYN = { hrungnir_rest: 'hrungnir', surtr: 'surtthrone', nidhogg_rest: 'nidroot', tyr_rest: 'eljudnir', hel_rest: 'eljudnir', eirin_rest: 'alfarena', brokk_rest: 'svhub', hrungnir_shop: 'jthub', surtr_smith: 'mshub' };
function wpReset() { WP_ADJ = null; for (const k in WP_LOC) delete WP_LOC[k]; }
function wpAdj() { if (!WP_ADJ) { WP_ADJ = {}; for (const id in MAP_BUILDERS) { try { WP_ADJ[id] = getMap(id).portals.map(p => p.to); } catch (e) { WP_ADJ[id] = []; } } } return WP_ADJ; }
function wpMapsOf(kind, key) {   // 그 NPC · 몬스터가 있는 맵들
  const ck = kind + ':' + key; if (WP_LOC[ck]) return WP_LOC[ck]; const out = [];
  for (const id in wpAdj()) { const m = getMap(id);
    if (kind === 'npc' ? m.npcs.some(n => n.id === key) : (m.spawns.some(s => s.type === key) || m.uniques.some(u => u.type === key))) out.push(id); }
  if (!out.length && kind === 'npc' && WP_DYN[key]) return [WP_DYN[key]];
  return (WP_LOC[ck] = out);
}
function wpGoal() {   // { kind:'npc'|'mob'|'map', key, label }
  const ids = Object.keys(P.quests).filter(id => questActive(id) && QUESTS[id].main);
  if (ids.length) {
    const id = ids[0], q = QUESTS[id], g = q.goal;
    { const hw = hsWp(id); if (hw) return hw; }   // v1.11 헬 이야기 퀘스트 (hell_story.js)
    if (questDone(id)) return { kind: 'npc', key: qTurnin(id), label: NPCS[qTurnin(id)].name };
    if (g.visit) return { kind: 'map', key: g.visit, label: getMap(g.visit).name };
    if (g.talk) return { kind: 'npc', key: g.talk, label: NPCS[g.talk].name };
    if (g.kill === 'hel' && loopIdx()) return { kind: 'map', key: 'eljudnir', label: MONSTERS.hel.name };   // v1.11 하드 이상은 옥좌에 헬 대신 다른 상대가 서 있어 길을 못 찾던 문제
    if (g.kill) { const k = g.kill === 'twinwitch' ? 'witchfire' : g.kill, T = nmTraceOf(id); return { kind: 'mob', key: k, label: MONSTERS[k].name, spot: T && T.kind === 'cross' ? nmTraceSpot(T) : null }; }   // v1.11 마른 해자: 옥좌 문 앞을 가리킴
    if (g.item) { const k = Object.keys(MONSTERS).find(t => (MONSTERS[t].loot || []).includes(g.item) && wpMapsOf('mob', t).length); if (k) return { kind: 'mob', key: k, label: MONSTERS[k].name }; }
    if (g.job) return { kind: 'npc', key: 'trainer', label: NPCS.trainer.name };
    return { kind: 'npc', key: qGiver(id), label: NPCS[qGiver(id)].name };
  }
  for (const n in NPCS) if (availableQuests(n).some(id => QUESTS[id].main)) return { kind: 'npc', key: n, label: NPCS[n].name };
  return null;
}
function wpTarget() {   // { x, y, label, portal } — 이 맵에서 향할 곳
  if (G.ending && G.ending.ph === 'bifrost' && G.map && G.map.id === 'bifrost') { const e = AP('bifrost', 'end'); return e && { x: e[0], y: e[1], label: '다리 끝' }; }   // v1.11 엔딩: 무너진 뒤쪽 문을 가리키던 문제
  if (!P || !G.map) return null; const goal = wpGoal(); if (!goal) return null; const cur = G.map.id;
  const maps = goal.maps ? goal.maps : goal.kind === 'map' ? [goal.key] : wpMapsOf(goal.kind, goal.key);
  if (maps.includes(cur)) {
    if (goal.kind === 'map') return null;
    if (goal.spot) return { x: goal.spot[0], y: goal.spot[1], label: goal.label };
    if (goal.kind === 'npc') { const n = G.map.npcs.find(n => n.id === goal.key); return n && { x: n.x, y: n.y, label: goal.label }; }
    let best = null, bd = 1e9; for (const mb of G.mobs) if (!mb.dead && mb.type === goal.key) { const d = Math.hypot(mb.x - PS.x, mb.y - PS.y); if (d < bd) { bd = d; best = mb; } }
    if (best) return { x: best.x, y: best.y, label: goal.label };
    const sp = G.map.spawns.find(s => s.type === goal.key) || G.map.uniques.find(u => u.type === goal.key); return sp && { x: sp.x, y: sp.y, label: goal.label };
  }
  // 맵 사이 최단 경로(BFS) → 첫 포탈
  const adj = wpAdj(), prev = { [cur]: null }, qu = [cur]; let hit = null;
  while (qu.length && !hit) { const a = qu.shift(); for (const b of adj[a] || []) if (!(b in prev)) { prev[b] = a; if (maps.includes(b)) { hit = b; break; } qu.push(b); } }
  if (!hit) return null; let step = hit; while (prev[step] !== cur) step = prev[step];
  const po = G.map.portals.filter(p => p.to === step).sort((a, b) => Math.hypot(a.x - PS.x, a.y - PS.y) - Math.hypot(b.x - PS.x, b.y - PS.y))[0];
  return po && { x: po.x, y: po.y, label: goal.label, portal: po };
}
function toggleWaypoint() { SET.wpOff = !SET.wpOff; saveSettings(); sfx('click'); UI.questTracker(); }
function npcMarker(npc) { for (const id in P.quests) if (questActive(id) && qTurnin(id) === npc && questDone(id)) return '?'; if (availableQuests(npc).length) return '!'; if (npc === 'trainer' && ((P.cls === 'beginner' && P.lv >= 10) || (JOB2[P.cls] && P.lv >= JOB2_LV) || j3Marker())) return '!'; return null; }

// ---------- 저장 ----------
let SAVE_KEY = 'heroChronicle.save.v1';   // v1.02 저장 칸마다 다름 (saveslot.js slotSet)
let saveLock = false;   // v0.91: 불러오기 · 처음부터 다시 뒤에는 지금 캐릭터가 덮어쓰지 않게
function saveGame() { if (!P || saveLock) return; P.x = PS.x; P.y = PS.y; try { const o = Object.assign({}, P); delete o.d; o.savedAt = Date.now(); if (G.map) o.mapName = G.map.name; localStorage.setItem(SAVE_KEY, lgSave(o)); saveGame.warned = false; } catch (e) { if (!saveGame.warned) { saveGame.warned = true; toast('⚠ 저장에 실패했습니다 — 브라우저 저장 공간이 가득 찼거나 막혀 있습니다. (설정 → 저장 파일 내보내기로 백업해 두세요)', 'warn', 6000); } } }   // v0.51: 실패를 알림
let saveSoonT = 0; function saveSoon() { if (!saveSoonT) saveSoonT = setTimeout(() => { saveSoonT = 0; if (G.running) saveGame(); }, 1000); }   // v0.91: 장착 · 매매 · 찍기 뒤 1초
// v0.91 저장 검사: 꼭 필요한 것(직업 · 능력치)이 없으면 읽을 수 없는 저장, 나머지 빈칸은 새 캐릭터 값으로 채움
function saveOk(o) { return !!(o && typeof o === 'object' && o.stats && typeof o.stats === 'object' && o.lv >= 1 && (CLASSES[o.cls] || o.cls === 'berserker')); }
function saveKnown(e) { return !!e && typeof e === 'object' && (e.kind === 'equip' ? SLOTS.includes(e.slot) && Array.isArray(e.opts) : e.kind === 'cons' ? !!CONSUMABLES[e.id] : e.kind === 'loot' && (!!LOOT[e.id] || /^ashard_/.test(e.id) || String(e.id).startsWith('pb_'))); }
function saveFill(o) {
  const d = newPlayer(o.name); let cut = 0;
  for (const k in d) if (d[k] != null && (o[k] == null || typeof o[k] !== typeof d[k] || Array.isArray(o[k]) !== Array.isArray(d[k]))) o[k] = d[k];
  for (const k in d.stats) if (!Number.isFinite(o.stats[k])) o.stats[k] = d.stats[k];
  const n = o.bag.length; o.bag = o.bag.filter(saveKnown); cut += n - o.bag.length;
  for (const k in o.equip) if (!saveKnown(o.equip[k])) { delete o.equip[k]; cut++; }
  if (o.mode && !RUN_LOOPS.some(L => L.id === o.mode)) { delete o.mode; cut++; }
  return cut;
}
function saveBackup(tag, raw) { try { if (raw && localStorage.getItem(SAVE_KEY + tag) !== raw) localStorage.setItem(SAVE_KEY + tag, raw); } catch (e) { } }
let saveBroken = false;
function loadSave() {
  saveBroken = false; let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { } if (!raw) return null;
  try { const o = JSON.parse(raw); if (saveOk(o)) { if (saveFill(o)) saveBackup('.broken', raw); return lgLoad(o); } } catch (e) { }
  saveBroken = true; saveBackup('.broken', raw); return null;   // 원문은 따로 보관
}
const MAP_VER = 2;
// v0.51: 저장 데이터 버전 — 옛 저장을 옮기는 일은 여기 순서대로 (새 옮기기는 맨 끝에 { v: 다음 번호, fn } 를 붙인다)
const SAVE_VER = 4;
const MIGRATIONS = [
  { v: 1, fn: () => { migrateJobTree(); if (P.flags.normalClear && !P.loopMax) P.loopMax = 1; } },   // v0.38 직업 트리 · v0.50 노말을 깬 저장 → 하드 열기
  { v: 2, fn: () => { if (P.quests.g6 && P.quests.g6.state === 'done' && !P.flags[curLoop().clearFlag]) loopClear(); } },   // v0.51 엔딩이 끊겨 회차 클리어가 빠진 저장 살리기
  { v: 3, fn: () => { if (P.flags.hardClear && (P.loopMax || 0) < 2) unlockLoop(2); } },   // v0.60 하드를 깬 저장 → 나이트메어 열기
  { v: 4, fn: () => { if (P.flags.nightmareClear && (P.loopMax || 0) < 3) unlockLoop(3); } },   // v0.66 나이트메어를 깬 저장 → 헬 열기 (보관 경험치도 이때 반영)
];
function runMigrations() {
  P.flags = P.flags || {}; P.quests = P.quests || {}; for (const id in P.quests) if (!QUESTS[id]) delete P.quests[id];   // v1.01: 없어진 퀘스트 기록 정리
  migrateJobTree();   // 직업 트리는 버전과 상관없이 매번 맞춘다 (예전과 같은 동작)
  for (const m of MIGRATIONS) if ((P.saveVer || 0) < m.v) m.fn();
  P.saveVer = SAVE_VER;
  fixUnknownStacks();
  fixRarities();   // v0.58 등급 개편: 이상한 등급 값 방어 (매번)
}
function loopStoryResume() {   // v0.91: 회차 첫 이야기 도중에 끈 저장 — 첫 퀘스트를 다시 권함
  if (!P || !loopIdx() || G.map.inf) return;
  hardOnSwitch(false); nmbOnSwitch(false); if (isHell()) { if (P.flags.hl_morning) hsOfferM0(); else hlOnSwitch(false); }
}
function startGame(p) {
  P = p; PS.target = null; G.allies = []; G.myth = null; runMigrations(); ensureHot();
  PS.god = false; if (RELEASE) delete P.cheat; if (!RELEASE && P.name === CHEAT_NAME) { P.cheat = true; cheatFix(); setTimeout(() => toast('🛠 제작자 실험 모드: 소지금 무한 · AP · SP · 소비 아이템 999+ · 강화 제한 없음<br>· 왼쪽 위 레벨을 누르면 레벨 변경 · <b>#</b> 무적 · 메뉴(Esc) → 🧪 쇼룸', 'good', 6500), 600); } for (const it of P.bag) if (it.uid) UID = Math.max(UID, it.uid + 1); for (const k in P.equip) UID = Math.max(UID, P.equip[k].uid + 1);
  recalc(); if (P.hp <= 1) { P.hp = P.d.maxHp; P.mp = P.d.maxMp; }
  questReadyNotified = {}; for (const id in P.quests) if (questActive(id) && questDone(id)) questReadyNotified[id] = true;
  const sm = MAP_BUILDERS[P.mapId] ? getMap(P.mapId) : getMap('town');
  // v0.6: 들판·동굴·1막 맵이 그림 맵으로 바뀌어 예전 좌표는 쓰지 않음 (그 맵의 시작점으로)
  const keepPos = sm.id === P.mapId && (P.mapVer === MAP_VER || sm.id === 'town'); P.mapVer = MAP_VER;
  if (sm.exit) loadMap(sm.exit[0], sm.exit[1], sm.exit[2]); else loadMap(sm.id, keepPos ? P.x : null, keepPos ? P.y : null);
  G.running = true; UI.refresh(); UI.questTracker();
  if (!P.flags.intro) { P.flags.intro = true; UI.intro(); }
  setTimeout(loopStoryResume, 1200);
  setTimeout(tryGivePendant, 1500);   // 이미 서막을 끝낸 저장 파일도 받음
}
setInterval(() => { if (G.running) saveGame(); }, 20000);
window.addEventListener('beforeunload', saveGame); window.addEventListener('pagehide', saveGame);
document.addEventListener('visibilitychange', () => { if (document.hidden && G.running) saveGame(); });
