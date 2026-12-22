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
  const gDef = isSpecialItem(it) || it.rarity >= 5 ? 3 : it.rarity >= 4 ? 2 : it.rarity >= 3 ? 1 : 0;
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
// v0.31: +15 이상 강화는 신화 등급(또는 특전 장비)만. 나머지는 +14까지
function maxEnh(it) { if (P && P.cheat) return 999; return it.rarity >= 5 || isSpecialItem(it) ? 20 : 14; }   // v0.40: 제작자 모드는 강화 상한 없음
// 특전 장비: 모든 옵션을 「고정」 등급으로
function setFixedGrade(it) { for (const o of it.opts) { o.g = 3; const sp = SPECIAL_OPTS.find(q => q.k === o.k); if (o.sp && sp) o.v = sp.v[3]; } it.growSynced = false; }
function rollGrade(rarity) { if (rarity >= 5) return 3; const od = OPT_GRADE_ODDS[rarity]; let r = Math.random(); for (let g = 0; g < 3; g++) { if (r < od[g]) return g; r -= od[g]; } return 0; }
function optVal(o, L, rarity, r, g) { const v = optValue(o, L, rarity, r) * OPT_GRADES[g || 0].mul; return o.pct ? Math.round(v * 10) / 10 : Math.round(v); }
// 옵션 굴리기: 희귀도 = 옵션 개수, 줄마다 등급을 굴리고, 부위 전용 옵션은 최대 1개
function rollOpts(slot, L, rarity) {
  const n = RARITY[rarity].opts; const opts = []; if (!n) return opts;
  const sps = SPECIAL_OPTS.filter(q => q.slot === slot);
  if (sps.length && (rarity >= 5 || Math.random() < SPECIAL_CHANCE)) { const q = sps[Math.floor(Math.random() * sps.length)]; const g = rollGrade(rarity); opts.push({ k: q.k, v: q.v[g], g, sp: true }); }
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
// 제작자 실험용 치트: 이름이 '9406M' 이면 소지금 무한 · 모든 스탯 99999 · 레벨 300 고정
const CHEAT_NAME = '9406M', CHEAT_STAT = 99999, CHEAT_LV = 300, CHEAT_GOLD = 999999999;
// v0.40 제작자 모드 확장: 레벨은 왼쪽 위 레벨을 눌러 바꿈(P.cheatLv) · AP · SP 999+ · 모든 소비 아이템 999+ · 강화 제한 없음 · # 키 무적 · 쇼룸
const CHEAT_PTS = 999, CHEAT_CONS = 999;
function cheatFix() { // 바뀐 게 있으면 true
  if (!P || !P.cheat) return false; let ch = false;
  if (P.gold !== CHEAT_GOLD) P.gold = CHEAT_GOLD;
  const L = P.cheatLv || CHEAT_LV; if (P.lv !== L) { P.lv = L; P.xp = 0; ch = true; }
  for (const k of ['str', 'dex', 'int', 'luk', 'hp', 'mp']) if (!(P.stats[k] >= CHEAT_STAT)) { P.stats[k] = CHEAT_STAT; ch = true; }   // AP 로 더 올릴 수는 있음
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
  const c = CLASSES[P.cls]; const st = P.stats;
  const add = { str: 0, dex: 0, int: 0, luk: 0, hpMax: 0, mpMax: 0, atk: 0, matk: 0, def: 0, mdef: 0, atkP: 0, crit: 0, critDmg: 0, aspd: 0, mspd: 0, goldP: 0, pen: 0, bossDmg: 0, bossDef: 0, normDmg: 0, mpBack: 0 };
  for (const sl of SLOTS) { const it = P.equip[sl]; if (!it) continue; const s = itemStats(it); for (const k in s) add[k] = (add[k] || 0) + s[k]; }
  const STR = st.str + add.str, DEX = st.dex + add.dex, INT = st.int + add.int, LUK = st.luk + add.luk;
  const b = P.buffs; let atkP = add.atkP / 100, defP = 0, critAdd = 0, aspd = add.aspd / 100;
  for (const id in b) { const bf = SKILLS[id] && SKILLS[id].buff; if (!bf) continue; const lv = P.skills[id] || 1; if (bf.atkP) atkP += bf.atkP + (bf.atkPer || 0) * (lv - 1); if (bf.defP) defP += bf.defP; if (bf.critAdd) critAdd += bf.critAdd; if (bf.aspd) aspd += bf.aspd + 0.02 * (lv - 1); }
  const d = {};
  d.STR = STR; d.DEX = DEX; d.INT = INT; d.LUK = LUK;
  d.maxHp = Math.round((c.hp + (P.lv - 1) * c.hpG + st.hp * 12 + add.hpMax) * (1 + pv('f_p_body') + pv('c_vigor') + pfx('hpP')));
  d.hpFull = d.maxHp; if (G.allies && G.allies.length) d.maxHp = Math.round(d.maxHp * (1 - ALLY_SHARE * G.allies.length));   // v0.38 서먼: 정령 하나당 최대 HP 10%를 나눠 씀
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
  d.power = c.type === 'mag' ? d.matk : d.atk;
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
  const sl = it.slot, old = P.equip[sl], d0 = P.d, hp = P.hp, mp = P.mp;
  P.equip[sl] = it; let v; try { recalc(); v = combatPower(); } finally { P.equip[sl] = old; P.d = d0; P.hp = hp; P.mp = mp; }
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
function makeEquip(slot, ilv, rarity, wtype) {
  const R = RARITY[rarity]; const L = Math.max(1, ilv);
  if (slot === 'weapon') wtype = wtype || Object.keys(WEAPON_TYPES)[Math.floor(Math.random() * 5)];
  const base = equipBase(slot, L, R.mult, wtype);
  const opts = rollOpts(slot, L, rarity);
  let name = slot === 'weapon' ? `${tierName(L)} ${WEAPON_TYPES[wtype].name}` : `${tierName(L)} ${SLOT_NAMES[slot]}`;
  return { uid: UID++, kind: 'equip', slot, wtype: slot === 'weapon' ? wtype : null, lv: L, rarity, base, opts, enh: 0, name, optV: 2 };
}
// 성장형 장비(특전 시작의 장비 · 걸음마를 뗀 자의 팬던트): 요구 레벨 없음. 캐릭터 Lv1 = 장비 Lv20 성능 → 레벨업마다 성장 → 캐릭터 Lv21 이후 장비 Lv35 성능 고정
const GROW_MIN = 20, GROW_MAX = 35;
function growLv() { return Math.min(GROW_MAX, GROW_MIN + Math.floor(((P ? P.lv : 1) - 1) * 0.75)); }
// v0.28: 특전 시작의 무기는 지금 직업의 무기로 모양이 바뀜(시작의 검 → 지팡이·단검·활·너클). 전직 스크롤로 직업을 바꿔도 그대로 착용
function isStartWeapon(it) { return it.slot === 'weapon' && (it.evStart || (it.noEnh && it.rarity === 3 && /^시작의 /.test(it.name))); }
function adaptStartWeapon(it) {
  if (!isStartWeapon(it)) return;
  it.evStart = true; it.allCls = true; it.grow = true;
  const w = CLASS_WEAPON[P && P.cls] || 'sword';
  if (it.wtype !== w) { it.wtype = w; it.name = '시작의 ' + WEAPON_TYPES[w].name; it.growSynced = false; }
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
function rollRarity(bonus) { const r = Math.random() * 100; const b = (bonus || 0) + (P ? curLoop().rarB : 0); if (r < 0.4 + b * 0.5) return 4; if (r < 2.5 + b * 2) return 3; if (r < 12 + b * 6) return 2; if (r < 40 + b * 8) return 1; return 0; }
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
  if (!addEquip(it)) dropAt(mob.x, mob.y, { kind: 'item', item: it });
  toast(`🏅 최초 클리어 보상: <span style="color:#ff9d2e">${it.name}</span> (전설 · 옵션 고정)`, 'good', 4500);
}
function itemLabel(it) { return (it.enh ? `+${it.enh} ` : '') + it.name; }
function sellPrice(e) { if (e.kind === 'equip') return Math.round((10 + e.lv * 6) * (1 + e.rarity * 0.8) * (1 + e.enh * 0.2)); if (e.kind === 'cons') return Math.floor((CONSUMABLES[e.id].price || 0) * 0.3); if (e.kind === 'loot') return LOOT[e.id].price; return 0; }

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
  for (const r of q.reward.items) { const [id] = r.split(':'); if (id === 'ev_start_gear') need.equip += EV_START_GEAR.length; else if (id === 'deco_ribbon') continue; else if (!P.bag.some(e => e.id === id)) { const kind = CONSUMABLES[id] ? 'cons' : LOOT[id] ? 'loot' : null; if (kind) need[bagTabOf({ kind, id })]++; } }
  return need;
}
function rewardRoomMsg(q) { const need = rewardSlots(q); for (const t in need) if (need[t] > bagFree(t)) return `가방 「${BAG_TAB_NAME[t]}」 빈칸이 ${need[t]}칸 필요합니다 (지금 ${bagFree(t)}칸)`; return null; }
function giveReward(id) {
  const [rid, cnt] = id.split(':'); if (cnt) { const n = +cnt; if (CONSUMABLES[rid]) addStack('cons', rid, n); else if (LOOT[rid]) addStack('loot', rid, n); return; }
  if (id === 'ev_start_gear') { for (const [s, nm, e] of EV_START_GEAR) addEquip(makeStartGear(s, nm, e)); toast(`🎁 <span style="color:#c27bff">시작의 장비 ${EV_START_GEAR.length}종</span>을 받았다!`, 'good', 3200); return; }
  if (id === 'deco_ribbon') { P.deco.ribbon = true; toast('🎀 장식 [미나의 리본]을 얻었다! (머리에 표시)', 'good'); return; }
  if (CONSUMABLES[id]) addStack('cons', id, 1); else if (LOOT[id]) addStack('loot', id, 1);
}
function canEquip(it) { if (it.kind === 'equip') syncGrow(it); if (!it.grow && it.lv > P.lv) return `레벨 ${it.lv} 이상 필요`; if (it.slot === 'weapon' && !it.allCls && !WEAPON_TYPES[it.wtype].cls.includes(P.cls)) return `${WEAPON_TYPES[it.wtype].cls.filter(c => c !== 'beginner').map(c => CLASSES[c].name).join('·')} 전용`; return null; }
function equipItem(idx) {
  const it = P.bag[idx]; const why = canEquip(it); if (why) { toast(why, 'warn'); return; }
  P.bag.splice(idx, 1); const old = P.equip[it.slot]; P.equip[it.slot] = it; if (old) P.bag.splice(idx, 0, old);
  recalc(); sfx('equip'); UI.refresh();
}
function unequip(slot) { const it = P.equip[slot]; if (!it) return; if (bagFree('equip') <= 0) { bagFullMsg('equip'); return; } delete P.equip[slot]; P.bag.push(it); recalc(); UI.refresh(); }
function useItem(idx) {
  const e = P.bag[idx]; if (!e) return;
  if (e.kind === 'equip') return equipItem(idx);
  if (e.kind !== 'cons') return;
  const c = CONSUMABLES[e.id]; if (c.mat) return;
  const u = c.use;
  if (u.pbook) { readPassiveBook(e, u.pbook); return; }
  if (ccLocked()) { toast('지금은 움직일 수 없다!', 'warn', 900); return; }   // v0.31 경직 · 에어본 중에는 아이템 사용 불가
  if ((u.hp || u.hpP) && PS.noHeal) { toast('☠ 독 브레스에 중독되어 물약이 듣지 않는다!', 'warn', 1200); sfx('nope'); return; }   // v0.32 파프니르 기믹
  if (u.hp) { if (PS.potCd > 0) return; if (P.hp >= P.d.maxHp) { toast('HP가 가득 차 있습니다'); return; } const ha = Math.round(u.hp * (1 + pfx('potion'))); P.hp = Math.min(P.d.maxHp, P.hp + ha); PS.potCd = 0.8; addText(PS.x, PS.y, '+' + ha, '#7dff8a'); }
  if (u.mp) { if (PS.potCd > 0) return; if (P.mp >= P.d.maxMp) { toast('MP가 가득 차 있습니다'); return; } const ma = Math.round(u.mp * (1 + pfx('potion'))); P.mp = Math.min(P.d.maxMp, P.mp + ma); PS.potCd = 0.8; addText(PS.x, PS.y, '+' + ma, '#7db7ff'); }
  if (u.hpP) { if (PS.potCd > 0) return; if (P.hp >= P.d.maxHp && P.mp >= P.d.maxMp) { toast('HP · MP가 가득 차 있습니다'); return; } const h = Math.round(P.d.maxHp * u.hpP * (1 + pfx('potion'))), m = Math.round(P.d.maxMp * u.mpP * (1 + pfx('potion'))); P.hp = Math.min(P.d.maxHp, P.hp + h); P.mp = Math.min(P.d.maxMp, P.mp + m); PS.potCd = 0.8; addText(PS.x, PS.y, '+' + h, '#7dff8a'); }
  if (u.ap) { P.ap += u.ap; toast('AP +1', 'good'); }
  if (u.sp) { P.sp += u.sp; toast('SP +1', 'good'); }
  if ((u.recall || u.recallTo) && (G.ending || (G.map && G.map.id === 'bifrost'))) { toast('🌈 무너지는 비프로스트에서는 귀환할 수 없다! 다리 끝까지 걸어가자.', 'warn', 2600); sfx('nope'); return; }   // v0.51: 엔딩 도중 귀환하면 엔딩이 멈추던 문제
  if ((u.recall || u.recallTo) && bossRoomLocked()) { toast('🔒 보스와 싸우는 중에는 귀환할 수 없다! (보스를 쓰러뜨리거나 쓰러질 때까지)', 'warn', 2600); sfx('nope'); return; }
  if (u.recall) { const home = G.map.home || 'town'; if (G.map.id === home) { toast('이미 마을입니다'); return; } loadMap(home); toast(`📜 ${getMap(home).name}(으)로 귀환했습니다`); }
  if (u.recallTo) { const h = u.recallTo; if (G.map.id === h) { toast('이미 그 마을입니다'); return; } if (loopIdx() && !P.flags['visit_' + h]) { toast(`🔒 이번 회차에서는 아직 ${getMap(h).name}에 가 본 적이 없다`, 'warn', 2600); sfx('nope'); return; } loadMap(h); toast(`🗺️ ${getMap(h).name}(으)로 귀환했습니다`); }   // v0.42 지역 귀환서 · v0.51 하드는 그 회차에 가 본 곳만
  if (u.wconv) { UI.openWconv(); return; }   // v0.42 무기 변환권: 고른 뒤에 소모
  if (u.apsp) { UI.confirmApsp(); return; }   // v0.47 캐시상점 상품: 고른 뒤에 소모
  if (u.optRand) { UI.openOptChange('rand'); return; }
  if (u.optPick) { UI.openOptChange('pick'); return; }
  if (u.enh5) { UI.openOptChange('enh5'); return; }
  if (u.job) { if (P.lv < 10) { toast('Lv 10 이상에서 사용할 수 있습니다', 'warn'); return; } removeStack(e.id, 1); UI.openJob(true); return; }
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
  it.name = it.name.includes(oldName) ? it.name.split(oldName).join(WEAPON_TYPES[w].name) : `${tierName(L)} ${WEAPON_TYPES[w].name}`;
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
// ---------- v0.47 캐시상점 (정식 출시 전까지는 골드) · 쿠폰 ----------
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
  for (const id in P.buffs) if (SKILLS[id] && SKILLS[id].kind === 'aura') delete P.buffs[id];
  P.hot = null; ensureHot(); G.allies = []; recalc(); P.hp = Math.min(P.hp, P.d.maxHp); P.mp = Math.min(P.mp, P.d.maxMp);
  sfx('buff'); toast(`♻️ AP · SP 초기화 완료 — AP ${P.ap} · SP ${P.sp} (C · K 창에서 다시 찍으세요)`, 'good', 4000); UI.refresh(); saveGame(); return true;
}
function optTargets(mode) {
  const all = [...SLOTS.map(sl => P.equip[sl]), ...P.bag].filter(it => it && it.kind === 'equip');
  if (mode === 'enh5') return all.filter(it => (it.enh || 0) === 0 && (!it.noEnh || P.cheat));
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
  const it = optTargets('enh5').find(x => x.uid === uid); if (!it) { toast('0강인 장비에만 쓸 수 있습니다', 'warn'); sfx('nope'); return false; }
  if (!useCashTicket('enh5')) return false;
  it.enh = Math.min(5, maxEnh(it)); it.growSynced = false; recalc(); sfx('enh_ok'); toast(`⚒️ ${esc(itemLabel(it))} — +5 강화 완료!`, 'good', 3200); UI.refresh(); saveGame(); return true;
}
function redeemCoupon(code) {
  if (!P) return '캐릭터로 접속한 뒤에 쓸 수 있습니다.';
  const key = String(code || '').trim().toUpperCase(); const c = COUPONS[key];
  if (!key) return '쿠폰 번호를 입력하세요.';
  if (!c) { sfx('nope'); return '없는 쿠폰 번호입니다.'; }
  P.coupons = P.coupons || {}; if (P.coupons[key]) { sfx('nope'); return '이미 사용한 쿠폰입니다.'; }
  P.coupons[key] = true; if (c.gold) P.gold += c.gold;
  for (const [id, n] of c.items || []) addStack('cons', id, n);
  const got = [c.gold ? `골드 ${c.gold.toLocaleString()}` : null].concat((c.items || []).map(([id, n]) => `${CONSUMABLES[id].name} ${n}개`)).filter(Boolean).join(' · ');
  sfx('quest'); toast(`🎟 ${c.name} 등록! ${got}`, 'good', 4000); UI.refresh(); saveGame(); return `✅ ${c.name} 등록 완료 — ${got}`;
}
function quickPotion(type) {
  const order = type === 'hp' ? ['hp_m', 'hp_s', 'elixir'] : ['mp_m', 'mp_s', 'elixir'];   // 물약이 없으면 엘릭서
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
function loopIdx() { return P && P.mode === 'hard' ? 1 : 0; }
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
  const xs = Object.values(MONSTERS).filter(d => monKind(d) === k && (d.act || 0) === act && d[st] > 3 && !d.core && !d.pile && !d.clone && !d.phantom && !d.noSpawn).map(d => d[st]);
  return ACT_MEAN[key] = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}
function loopMon(type) {
  const d = MONSTERS[type]; if (!d || !P || !loopIdx()) return d;
  const key = P.mode + ':' + type; if (LOOP_MON[key]) return LOOP_MON[key];
  const k = monKind(d), Lh = loopLv(d.lv), o = Object.assign({}, d, { lv: Lh, baseLv: d.lv, loop: P.mode });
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
const LOOP_Q = id => /^([mabcdefg]\d+|[a-g]_s\d+|s\d+)$/.test(id);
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
  G.ending = null; G.storyBgm = null; G.allies = [];
  questReadyNotified = {}; for (const id in P.quests) if (questActive(id) && questDone(id)) questReadyNotified[id] = true;
  jingle('rewind'); loadMap('town'); recalc(); P.hp = P.d.maxHp; P.mp = P.d.maxMp;
  const L = curLoop();
  toast(first && mode === 'hard' ? '🌗 하드 — 2번째 루프. 서막의 그 아침… 그런데 이번에는 무언가 기억난다.' : `📜 ${L.name} 회차로 돌아왔다. (진행은 그 회차에서 멈춘 곳부터)`, 'good', 5000);
  saveGame(); UI.refresh(); UI.questTracker();
}
// 하드 이상: 서막 · 1막 메인 퀘스트를 「기억으로 건너뛰기」 (보상 없이 진행만)
const SKIP_ACTS = { 0: ['m1', 'm2', 'm3', 'm4', 'm5'], 1: ['a0', 'a1', 'a2', 'a3', 'a4'] };
function canSkipAct(a) { if (!loopIdx()) return false; const ids = SKIP_ACTS[a]; if (!ids || ids.every(id => P.quests[id] && P.quests[id].state === 'done')) return false; return a === 0 || SKIP_ACTS[a - 1].every(id => P.quests[id] && P.quests[id].state === 'done'); }
function skipAct(a) {
  if (!canSkipAct(a)) return;
  for (const id of SKIP_ACTS[a]) P.quests[id] = { state: 'done', prog: 0, skipped: true };
  for (const k in MAP_CACHE) delete MAP_CACHE[k];
  sfx('thread_unravel'); toast(`🧵 ${a === 0 ? '서막' : '1막'}의 기억이 되살아났다 — 메인 퀘스트를 건너뛰었다. (보상 없음)`, 'good', 3600);
  saveGame(); UI.questTracker(); UI.refresh();
}
// 다음 회차가 열릴 때: 레벨 상한이 오르고 보관 경험치가 한꺼번에 들어온다
function unlockLoop(i) {
  if ((P.loopMax || 0) >= i) return; P.loopMax = i;
  if (P.xpBank > 0) { const b = P.xpBank; P.xpBank = 0; gainXp(b, 'bank'); toast(`📦 보관 경험치 ${b.toLocaleString()} 가 반영되었다`, 'good', 3200); }
}
function makeLoopEmblem(name, L) { const it = makeActEmblem('hel', L); it.name = `${name}의 엠블럼`; return it; }
function spawnMob(type, x, y, spawn, elite) {
  const d = loopMon(type); const e = elite ? 1 : 0;
  const mob = {
    id: UID++, type, d, x, y, sp: spawn, elite: !!elite,
    maxHp: Math.round(d.hp * (e ? 2.6 : 1)), atk: Math.round(d.atk * (e ? 1.35 : 1)), def: d.def, mdef: Math.round(d.def * 0.7),
    spd: d.spd, size: (d.size || 1) * (e ? 1.2 : 1), face: Math.random() * 6.28, state: 'idle', t: rand(0, 2), atkCd: rand(0.5, 1.5), wind: 0,
    stun: 0, slow: 0, poison: null, flash: 0, aggro: false, wander: null, anim: Math.random() * 10, pat: 0, patCd: 2.5, phase: 0,
  };
  mob.hp = mob.maxHp;
  G.mobs.push(mob); return mob;
}
function randomFloor(m, cx, cy, r) { for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, rr = Math.random() * r; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (!m.isBlocked(x, y)) return [x, y]; } return [cx, cy]; }

function loadMap(id, x, y) {
  const m = getMap(id); G.map = m; if (P) P.mapSeq = (P.mapSeq || 0) + 1;   // v0.23: 맵을 옮길 때마다 증가 → 아이템 잠금 해제 기준
  if (!GROUND[id] && !m.art) renderGround(m);
  G.twinT = null; G.fireTrail = []; G.lava = null; G.flameLines = null; G.fog = null; G.hl = null; G.scale = null; G.mobs = []; G.projs = []; G.tele = []; G.drops = G.drops.filter(() => false); G.fx = []; G.delayed = []; G.bossTarget = null;
  for (const s of m.spawns) for (let k = 0; k < s.n; k++) { const [mx, my] = randomFloor(m, s.x, s.y, s.r); spawnMob(s.type, mx, my, s, Math.random() < curLoop().elite); }
  for (const u of m.uniques) { const mob = spawnMob(u.type, u.x, u.y, null, false); mob.unique = true; }
  if (x == null || m.isBlocked(x, y)) { x = m.start.x; y = m.start.y; }
  PS.x = x; PS.y = y; PS.target = null; P.mapId = id;
  for (const a of G.allies) { a.x = x; a.y = y; a.wind = 0; a.onWind = null; }   // v0.38 소환수는 맵을 따라옴
  G.portalLock = true; PS.noHeal = false;   // v0.40: 주석 속에 묻혀 있던 줄을 살림 (도착하자마자 포탈을 다시 타지 않게)
  if (!P.flags['visit_' + id]) { P.flags['visit_' + id] = true; setTimeout(questCheck, 50); }
  const [cx, cy] = iso(PS.x, PS.y); G.cam.x = cx; G.cam.y = cy;
  UI.mapName(m.name); UI.drawMinimapBase(); saveGame(); sfx('portal'); ambSync();
  if (m.bossMsg) setTimeout(() => toast(faceTag(m.bossFace) + m.bossMsg, 'boss', 3500), 400);
}

// ---------- 전투 ----------
function addText(x, y, txt, col, big) { G.fx.push({ k: 'text', x, y, z: 0, txt, col, big, t: 0, max: 0.9 }); }
function addFx(o) { o.t = 0; G.fx.push(o); }
// v0.9: pixelfx 이펙트 (art/fx/make_fx.py 로 구운 시트). key 는 FX_ART 의 이름, h 는 땅에서 띄울 높이(화면 px), a 는 방향
function addPx(key, x, y, o) { if (typeof FX_ART === 'undefined' || !FX_ART[key]) return; const M = FX_ART[key]; addFx(Object.assign({ k: 'px', key, x, y, max: M.n / M.fps }, o || {})); }
function mobRadius(m) { return 0.35 * m.size; }

function damageMob(mob, mult, opts) {
  if (mob.hp <= 0 || mob.gim || mob.judg || mob.hidden || (mob.ember && mob.ember.ph !== 'down')) return;   // v0.41 스바르트오름 잠수 · 레바테인 솟구침 중 무적   // v0.32: 파프니르 기믹 중에는 무적 · v0.40 브륀힐드 심판 중에도
  opts = opts || {};
  if (mob.mistOn && !mob.d.mistclone) mistReveal(mob);   // v0.43 무르크: 분신 사이에서 진짜를 때림 → 3초 경직
  const type = opts.type || CLASSES[P.cls].type;
  let dmg = (type === 'mag' ? P.d.matk : P.d.atk) * mult * rand(0.9, 1.1);
  const isBoss = !!mob.d.boss;
  let def = (type === 'mag' ? mob.mdef : mob.def) * (1 - P.d.pen);
  const mga = type !== 'mag' && !opts.dot && !opts.ally ? buffSum('magAdd') : 0;   // v0.38 마검 해방: 물리 공격에 마법 피해 추가
  if (opts.bossMul && (mob.d.boss || mob.d.named)) dmg *= opts.bossMul;
  if (!opts.dot) { if (isBoss) { dmg *= 1 + P.d.bossDmg; def *= 1 - P.d.bossDef; } else dmg *= 1 + P.d.normDmg; dmg *= passiveDmgMul(mob); }   // v0.31 부위 전용 옵션 · 패시브
  if (!isBoss && PS.mpBack > 0 && !opts.dot && !opts.ally) { P.mp = Math.min(P.d.maxMp, P.mp + PS.mpBack); addText(PS.x, PS.y - 0.6, '+' + Math.round(PS.mpBack) + ' MP', '#7fb6ff'); PS.mpBack = 0; }   // 반지: 사용한 MP 일부 회복(스킬 1회당 1번)
  dmg *= 60 / (60 + def);
  if (mga) dmg += P.d.atk * mult * mga * 60 / (60 + mob.mdef * (1 - P.d.pen));
  let crit = Math.random() < P.d.crit || PS.nextCrit || opts.crit; if (PS.nextCrit && !opts.dot) PS.nextCrit = false;
  if (opts.dot) crit = false;
  if (crit) dmg *= P.d.critDmg;
  dmg = Math.max(1, Math.round(dmg));
  if (mob.vuln > 0) dmg = Math.round(dmg * 1.5);
  if (mob.d.gimmick === 'mirror' && !inLight(mob.x, mob.y)) dmg = Math.max(1, Math.round(dmg * SHADOW_CUT));   // v0.49 헬의 그림자: 빛줄기 밖 90% 감소   // v0.40 힐디스빈 기절 · 브륀힐드 멈춤: 받는 피해 +50%
  const rn = opts.dot ? null : equippedRunes(); if (rn && rn.fixed) dmg += P.lv * 6 * rn.fixed;   // v0.32 고정의 룬
  if (mob.roar && mob.roar.ph === 'gauge') { mob.roar.gauge = Math.max(0, mob.roar.gauge - dmg); mob.flash = 0.12; addText(mob.x, mob.y, crit ? dmg + '!' : '' + dmg, '#ffd84d', crit); G.bossTarget = mob; if (!opts.dot) { sfx(crit ? 'crit' : 'hit'); addPx(crit ? 'crit' : 'hit', mob.x, mob.y, { h: 34 * mob.size }); } return; }   // v0.35 흐룽니르 포효: 피해가 노란 게이지를 깎음
  mob.hp -= dmg; mob.flash = 0.12; mob.aggro = true; PS.combatT = COMBAT_HOLD;
  if (rn) runeProcs(mob, dmg, rn);
  if (opts.stun) mob.stun = Math.max(mob.stun, (mob.d.boss || mob.d.named) ? opts.stun * 0.35 : opts.stun);
  if (opts.slow) mob.slow = Math.max(mob.slow, opts.slow);
  const pz = buffSum('poison'); if (pz && !opts.dot) mob.poison = { dps: P.d.atk * pz, t: 3 };
  if (opts.burn) mob.burn = { dps: P.d.atk * 0.12, t: 3, acc: 0 };
  const cl = !opts.dot && !opts.clone && !opts.ally ? buffSum('clone') : 0;   // v0.38 그림자 분신술: 분신 2체가 따라 벰
  if (cl) for (let i = 1; i <= 2; i++) G.delayed.push({ t: 0.1 * i, fn: () => { if (!mob.dead && mob.hp > 0) { addFx({ k: 'trail', x1: PS.x + (i === 1 ? -0.6 : 0.6), y1: PS.y + 0.4, x2: mob.x, y2: mob.y, col: '#3a4a7a', max: 0.18 }); damageMob(mob, mult * cl, { type, clone: true, noKnock: true }); } } });
  if (!opts.dot) addPx(crit ? 'crit' : (opts.zap ? 'zap' : 'hit'), mob.x, mob.y, { h: 34 * mob.size, a: Math.atan2(mob.y - PS.y, mob.x - PS.x) });
  addText(mob.x, mob.y, crit ? dmg + '!' : '' + dmg, crit ? '#ffcf3f' : (opts.dot ? '#9be36b' : '#fff'), crit);
  if (mob.d.boss || mob.d.named) G.bossTarget = mob;
  if (!opts.dot) { sfx(crit ? 'crit' : 'hit'); if (!opts.noKnock && !mob.d.boss && !mob.d.named) { const src = opts.ally || PS; const a = Math.atan2(mob.y - src.y, mob.x - src.x); tryMove(mob, Math.cos(a) * 0.12, Math.sin(a) * 0.12, mobRadius(mob)); } }
  if (mob.hp <= 0) killMob(mob);
}
// ---------- v0.32 룬 부여 ----------
function equippedRunes() { const r = {}; let any = false; for (const sl of RUNE_SLOTS) { const it = P.equip[sl]; if (it && it.rune) { r[it.rune] = (r[it.rune] || 0) + 1; any = true; } } return any ? r : null; }
function runeProcs(mob, dmg, rn) {
  const big = mob.d.boss || mob.d.named;
  if (rn.frost && Math.random() < 1 - Math.pow(0.85, rn.frost)) { if (big) mob.slow = Math.max(mob.slow, 2); else { mob.stun = Math.max(mob.stun, 1.5); mob.frozen = 1.5; } addText(mob.x, mob.y - 0.7, big ? '둔화' : '빙결!', '#9fe4ff'); }
  if (rn.burn && Math.random() < 1 - Math.pow(0.8, rn.burn)) { mob.burn = { dps: P.d.atk * 0.15 * rn.burn, t: 3, acc: 0 }; addText(mob.x, mob.y - 0.7, '화상', '#ff9a3c'); }
  if (rn.shock && Math.random() < 1 - Math.pow(0.85, rn.shock)) {
    const near = G.mobs.filter(o => o !== mob && !o.dead && !o.gim && Math.hypot(o.x - mob.x, o.y - mob.y) < 4).sort((a, b) => Math.hypot(a.x - mob.x, a.y - mob.y) - Math.hypot(b.x - mob.x, b.y - mob.y)).slice(0, 3);
    for (const o of near) { const d = Math.max(1, Math.round(dmg * 0.4)); o.hp -= d; o.aggro = true; addFx({ k: 'bolt', x1: mob.x, y1: mob.y, x2: o.x, y2: o.y, max: 0.3 }); addText(o.x, o.y, '' + d, '#ffe066'); if (o.hp <= 0) killMob(o); }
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
  mob.hp = 0; mob.dead = true;
  const d = mob.d;
  if (d.mistclone) { mistCounter(mob); return; }   // v0.43 무르크의 안개 분신: 가짜를 때리면 안개 주먹 반격
  if (d.clone) { addPx('poof', mob.x, mob.y, { sc: 1.2 }); addText(mob.x, mob.y - 0.6, '환영이었다!', '#b9a8ff'); return; }
  if (d.phantom) { addPx('poof', mob.x, mob.y, { sc: 1.4 }); phantomKill(); return; }
  if (d.core) { addPx('poof', mob.x, mob.y, { sc: 1.6 }); if (d.pile) pileKill(); else coreKill(); return; }   // v0.41 레바테인의 불씨 핵   // v0.40 발키리의 환영: 경험치 · 전리품 없음
  if (d.twin) twinKill(mob);   // v0.40 쌍둥이 마녀
  if (d.boss) tryActEmblem(mob);
  if (mob.type === 'hel' && questActive('g6')) setTimeout(startEnding, 2600);   // v0.51: 클리어 뒤 다시 잡을 때는 엔딩 반복 안 함   // v0.49 엔딩   // v0.42 막 보스 최초 클리어 엠블럼
  if (mob.revived) { addPx('poof', mob.x, mob.y, { sc: 1.4 }); addText(mob.x, mob.y - 0.6, '다시 쓰러졌다!', d.glow); return; }   // v0.35 환술사의 분신: 경험치 · 전리품 없음
  addPx('poof', mob.x, mob.y, { sc: Math.min(1.6, 0.7 + mob.size * 0.35) });
  const lvDiff = P.lv - d.lv; let xp = d.xp * (mob.elite ? 3 : 1); if (lvDiff > 5) xp *= Math.max(0.1, 1 - (lvDiff - 5) * 0.15);
  gainXp(Math.round(xp * (1 + pv('c_learn') + pfx('xpP'))), d.boss || d.named ? 'boss' : 'kill');
  if (!PS.dead && pfx('killHp')) P.hp = Math.min(P.d.maxHp, P.hp + P.d.maxHp * pfx('killHp'));   // v0.42
  if (!PS.dead && pfx('killMp')) P.mp = Math.min(P.d.maxMp, P.mp + P.d.maxMp * pfx('killMp'));
  if (plv('sb_p_hunger') && !PS.dead) P.mp = Math.min(P.d.maxMp, P.mp + P.d.maxMp * pv('sb_p_hunger'));   // v0.38 마검사 패시브 (광전사 피의 갈증은 3차로 옮김)
  P.kills[mob.type] = (P.kills[mob.type] || 0) + 1;
  questKill(mob.type);
  // 드랍
  const gold = Math.round(d.lv * rand(2, 5) * (mob.elite ? 3 : 1) * (d.boss ? 40 : d.named ? 15 : 1) * (1 + P.d.goldP + pv('th_p_greed') + pfx('goldP')));
  if (Math.random() < 0.7 || d.boss || d.named) dropAt(mob.x, mob.y, { kind: 'gold', n: gold });
  const ilv = clamp(d.lv + Math.round(rand(-1, 1.4)), 1, lvCap());
  if (d.boss) {
    dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(randomSlot(true), ilv, 3) });
    for (let i = 0; i < 3; i++) dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(randomSlot(true), ilv, Math.max(1, rollRarity(3))) });
    dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip('weapon', ilv, Math.max(2, rollRarity(3)), CLASS_WEAPON[P.cls]) });
    dropAt(mob.x, mob.y, { kind: 'cons', id: 'stone', n: 3 }); if (d.act > 0) dropAt(mob.x, mob.y, { kind: 'cons', id: 'dust', n: d.act });   // v0.31: 축복의 가루 = 막 번호(서막 0 · 1막 1 · 2막 2 …)
    if (Math.random() < 0.5) dropAt(mob.x, mob.y, { kind: 'cons', id: 'ap_e', n: 1 });
    if (Math.random() < 0.08) dropAt(mob.x, mob.y, { kind: 'cons', id: 'jobscroll', n: 1 });
  } else if (d.named) {
    dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(randomSlot(false), ilv, Math.max(2, rollRarity(2))) });
    dropAt(mob.x, mob.y, { kind: 'item', item: makeEquip(randomSlot(false), ilv, Math.max(1, rollRarity(2))) });
    dropAt(mob.x, mob.y, { kind: 'cons', id: 'stone', n: 2 });
    if (Math.random() < 0.3) dropAt(mob.x, mob.y, { kind: 'cons', id: Math.random() < 0.6 ? 'ap_e' : 'sp_e', n: 1 });   // v0.42: SP 비약 비중 50 → 40%
    if (Math.random() < 0.03) dropAt(mob.x, mob.y, { kind: 'cons', id: 'jobscroll', n: 1 });
  } else {
    if (Math.random() < (mob.elite ? 0.65 : 0.1)) { const it = makeEquip(Math.random() < 0.3 ? 'weapon' : randomSlot(false), ilv, mob.elite ? Math.max(1, rollRarity(1)) : rollRarity(0), Math.random() < 0.6 ? CLASS_WEAPON[P.cls] : null); dropAt(mob.x, mob.y, { kind: 'item', item: it }); }
    if (Math.random() < 0.09) dropAt(mob.x, mob.y, { kind: 'cons', id: d.lv >= 6 && Math.random() < 0.4 ? 'hp_m' : 'hp_s', n: 1 });
    if (Math.random() < 0.06) dropAt(mob.x, mob.y, { kind: 'cons', id: 'mp_s', n: 1 });
    if (Math.random() < (mob.elite ? 0.3 : 0.025)) dropAt(mob.x, mob.y, { kind: 'cons', id: 'stone', n: 1 });
    if (Math.random() < 0.0015) dropAt(mob.x, mob.y, { kind: 'cons', id: 'jobscroll', n: 1 });
    if (Math.random() < 0.0015) dropAt(mob.x, mob.y, { kind: 'cons', id: 'ap_e', n: 1 });
    if (Math.random() < 0.001) dropAt(mob.x, mob.y, { kind: 'cons', id: 'sp_e', n: 1 });   // v0.42: SP 비약 0.15% → 0.1%
  }
  dropPassiveBook(mob);
  for (const l of d.loot) {
    const L = LOOT[l];
    if (l === 'frostrune') { if (Math.random() < (d.boss || d.named ? 1 : mob.elite ? 0.3 : 0.06)) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: d.boss || d.named ? 2 : 1 }); continue; }   // v0.35 3막 룬 재료
    if (l === 'redrune') { if (Math.random() < (d.boss || d.named ? 1 : mob.elite ? 0.3 : 0.06)) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: d.boss || d.named ? 2 : 1 }); continue; }   // v0.32 룬 부여 재료
    if (L.quest) {
      if (l === 'bronzegear' && questActive('b2') && Math.random() < 0.4) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
      if (l === 'cursedcoin' && questActive('b_s2') && Math.random() < 0.35) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
      if (l === 'rune2' || l === 'rune3' || l === 'rune4' || l === 'rune5' || l === 'rune6') dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });   // v0.43: 4 · 5막 룬 조각이 빠져 있던 것 고침
      if (l === 'lampglass' && questActive('f_s1') && bagCount('lampglass') < 6 && Math.random() < 0.35) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
      if (l === 'goathorn' && questActive('c2') && Math.random() < 0.4) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
      if (l === 'flag' && questActive('m2') && Math.random() < 0.4) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
      if (l === 'gear' && questActive('s1') && Math.random() < 0.35) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
      if (l === 'ribbon' && questActive('s2') && bagCount('ribbon') === 0) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
      if (l === 'crown' || l === 'rune') dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
      if (l === 'song' && questActive('a_s1') && bagCount('song') < 6 && Math.random() < 0.35) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
    } else if (Math.random() < (d.boss || d.named ? 1 : 0.35)) dropAt(mob.x, mob.y, { kind: 'loot', id: l, n: 1 });
  }
  if (d.boss || d.named) { for (const o of G.mobs) if (o.d.clone && !o.dead) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.2 }); }
    G.bossTarget = null; toast(`★ ${d.name} 토벌!`, 'boss', 3000); sfx('victory'); }
  if (mob.sp) setTimeout(() => { if (G.map && mob.sp && G.map.spawns.includes(mob.sp)) { const [x, y] = randomFloor(G.map, mob.sp.x, mob.sp.y, mob.sp.r); if (Math.hypot(x - PS.x, y - PS.y) > 7) spawnMob(mob.type, x, y, mob.sp, Math.random() < curLoop().elite); else spawnMob(mob.type, ...randomFloor(G.map, mob.sp.x, mob.sp.y, mob.sp.r), mob.sp, false); } }, questNeedsMob(mob.type) ? 7000 + Math.random() * 3000 : 18000 + Math.random() * 8000);   // v0.42: 진행 중인 퀘스트에 필요한 몬스터는 7~10초
}
function dropAt(x, y, o) { const a = Math.random() * 6.283, r = rand(0.2, 1.0); o.x = x + Math.cos(a) * r; o.y = y + Math.sin(a) * r; if (G.map.isBlocked(o.x, o.y)) { o.x = x; o.y = y; } o.t = 0; o.z = 0; G.drops.push(o);  if ((o.kind === 'item' && o.item.rarity >= 3) || ((o.kind === 'cons' || o.kind === 'loot') && itemGrade(o) >= 4)) sfx('rare'); }

// v0.30.1: 경험치는 이 세 곳에서만 들어온다 — kill(몬스터 처치) · quest(퀘스트 보상) · boss(보스 · 네임드 클리어 보상). 다른 출처는 무시
const XP_SOURCES = ['kill', 'quest', 'boss', 'bank'];
function gainXp(n, src) {
  if (!XP_SOURCES.includes(src)) { console.warn('gainXp: 허용되지 않은 경험치 출처', src); return; }
  if (!(n > 0)) return;
  if (P.lv >= lvCap()) {   // v0.50 상한에서는 다음 회차용 「보관 경험치」로 (최대 1레벨분)
    const mx = xpToNext(lvCap()); if ((P.xpBank || 0) < mx) { const add = Math.min(n, mx - (P.xpBank || 0)); P.xpBank = (P.xpBank || 0) + add; addText(PS.x, PS.y - 0.4, `+${add} 보관`, '#9fb6c8'); }
    return;
  }
  P.xp += n; addText(PS.x, PS.y - 0.4, `+${n} EXP`, '#b6f0ff');
  if (src === 'boss') toast(`👑 보스 클리어 보상: 경험치 +${n.toLocaleString()}`, 'good', 3000);
  let up = false;
  while (P.lv < lvCap() && P.xp >= xpToNext(P.lv)) { P.xp -= xpToNext(P.lv); P.lv++; P.ap += 5; P.sp += 3; up = true; }
  if (P.lv >= lvCap()) P.xp = 0;
  if (up) {
    if (P.autoAP) autoDistribute(true);
    recalc(); P.hp = P.d.maxHp; P.mp = P.d.maxMp;
    addPx('levelup', PS.x, PS.y, { follow: true }); jingle('levelup');
    toast(`🎉 레벨 업! Lv ${P.lv}` + (P.ap > 0 ? '  (C: 능력치 분배)' : ''), 'good', 2600);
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
  PS.combatT = COMBAT_HOLD;
  if (PS.guardT > 0) {   // v0.38 나이트 방패 막기 · v0.42: 처음 100% → 막을수록 · 오래 들수록 30%까지 약해짐
    const pow = guardPow(); guardSuccess(pow); if (PS.guardHold) PS.guardHold.blocks++;
    if (pow >= 0.999) return 'guard';
    raw *= 1 - pow;
  }
  // v0.31: 대쉬(스페이스 회피)는 더 이상 무적이 아니다 — 피해는 그대로 받고, 경직 · 에어본 · 상태 이상만 막는다
  if (Math.random() < P.d.eva) { addText(PS.x, PS.y, '회피', '#b0e0ff'); return; }
  let dmg = defTaken(raw * rand(0.9, 1.1), magic ? P.d.mdef : P.d.def, src && src.lv);
  dmg = Math.max(1, Math.round(dmg));
  if (plv('mk_p_inner')) dmg = Math.max(1, Math.round(dmg * (1 - pv('mk_p_inner'))));   // v0.33 무승 패시브
  const cut = buffSum('dmgCut') + pv('hg_p_plate') + pfx('dmgCut'); if (cut) dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.6, cut))));   // v0.38 강철의 오라 · 중장갑
  const ms = buffSum('manaShield'); if (ms && P.mp > 0) { const ab = Math.min(P.mp, Math.round(dmg * ms)); P.mp -= ab; dmg -= ab; }
  P.hp -= dmg; PS.hurtT = 0.25; G.shake = Math.min(8, G.shake + (dmg > P.d.maxHp * 0.15 ? 6 : 2));
  addText(PS.x, PS.y, '-' + dmg, '#ff5a5a');
  sfx('hurt');
  if (P.hp <= 0) die();
}
// v0.32: 방어 · 회피를 무시하는 피해 (지속 피해 · 파프니르 독 브레스)
function trueHurt(v, col) {
  if (PS.dead || P.hp <= 0 || PS.god) return; const dmg = Math.max(1, Math.round(v));
  P.hp -= dmg; PS.hurtT = 0.2; addText(PS.x, PS.y, '-' + dmg, col || '#ff5a5a');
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
  P.hp = 0; PS.dead = true; P.deaths++; sfx('die'); setTimeout(() => jingle('death'), 450);
  const boss = isActBossMap(G.map);
  const loss = boss ? 0 : Math.floor(xpToNext(P.lv) * 0.05); P.xp = Math.max(0, P.xp - loss);
  G.deathGate = boss ? bossGateOf(G.map.id) : null;
  UI.showDeath(loss, G.deathGate);
}
function respawn(where) {
  clearAllies(); PS.dead = false; P.hp = P.d.maxHp; P.mp = P.d.maxMp; P.buffs = {}; recalc();
  const g = where === 'gate' ? G.deathGate : null; G.deathGate = null;
  if (g) loadMap(g.id, g.x, g.y); else loadMap((G.map && G.map.home) || 'town');
}

// 대쉬 (Space): 모든 직업 공통, MP 소모 없음, 쿨타임 동일. 커서 방향(방향키를 누르고 있으면 그 방향)으로 짧게 돌진, 도중 무적
// ---------- v0.31 장판 피격: 빨강 = 경직 1초, 노랑 = 에어본, 파랑 = 보스별 상태 이상, 그 밖의 색 = 기믹 ----------
const CC_STAGGER = 1.0, CC_AIR = 0.9;
// 시전하는 동안(초) 경직 면역인 스킬 — air: true 면 피격 이상(에어본)도 면역 (전사 한정)
const CC_ARMOR_SKILLS = { w_charge: { t: 0.7, air: true }, w_whirl: { t: 0.6 }, a_blink: { t: 0.5 }, f_kick: { t: 0.5 }, m_nova: { t: 0.4 }, r_rain: { t: 0.4 } };
// 지속 중 경직 면역인 버프 — air: true 면 에어본도 면역 (전사 함성)
const CC_ARMOR_BUFFS = { w_cry: { air: true }, f_qi: {}, m_shield: {} };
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
    const st = PS.status; st.t -= dt;
    // v0.32: 화상 · 맹독 = 1초마다 최대 HP 의 v 만큼 피해 (방어 무시)
    if ((st.k === 'burn' || st.k === 'poison') && !PS.dead) { st.tick = (st.tick || 0) + dt; while (st.tick >= 1) { st.tick -= 1; trueHurt(P.d.maxHp * st.v, st.k === 'burn' ? '#ff9a3c' : '#8be04a'); } }
    if (st.t <= 0) PS.status = null;
  }
  if (PS.armorT > 0) PS.armorT -= dt; if (PS.airArmorT > 0) PS.airArmorT -= dt;
}
const DASH_CD = 3, DASH_DIST = 4, DASH_TIME = 0.2;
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
  PS.dashVx = Math.cos(a) * DASH_DIST / DASH_TIME; PS.dashVy = Math.sin(a) * DASH_DIST / DASH_TIME;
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
function walkGrid(m) {
  if (m._walk) return m._walk;
  const W = m.w * PATH_RES, H = m.h * PATH_RES, g = new Uint8Array(W * H), r = PLAYER_R + 0.06;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) / PATH_RES, y = (j + 0.5) / PATH_RES;
    g[j * W + i] = (m.isBlocked(x, y) || m.isBlocked(x - r, y - r) || m.isBlocked(x + r, y - r) || m.isBlocked(x - r, y + r) || m.isBlocked(x + r, y + r)) ? 0 : 1; }
  return (m._walk = { g, W, H });
}
function clearLine(x0, y0, x1, y1, r) {
  const m = G.map, d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.15);
  for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
    if (m.isBlocked(x - r, y - r) || m.isBlocked(x + r, y - r) || m.isBlocked(x - r, y + r) || m.isBlocked(x + r, y + r)) return false; }
  return true;
}
function findPath(sx, sy, tx, ty) {
  const m = G.map, { g, W, H } = walkGrid(m), R = PATH_RES;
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
  while (hk.length && iter++ < 40000) {
    const c = pop(); if (c === E) break; if (closed[c]) continue; closed[c] = 1;
    const cx = c % W, cy = (c / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const k = ny * W + nx; if (!g[k] || closed[k]) continue;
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
    if (prev && prev !== t && prev.path && prev.path.length && Math.floor(prev.x) === Math.floor(t.x) && Math.floor(prev.y) === Math.floor(t.y)) t.path = prev.path.slice();
    else t.path = findPath(PS.x, PS.y, t.x, t.y) || [{ x: t.x, y: t.y }];
    PS._lastPathT = t;
  }
  const path = t.path;
  // 직선으로 보이는 가장 먼 점까지 건너뜀
  for (let q = Math.min(path.length - 1, 24); q > 0; q--) if (clearLine(PS.x, PS.y, path[q].x, path[q].y, PLAYER_R)) { path.splice(0, q); break; }
  while (path.length > 1 && Math.hypot(path[0].x - PS.x, path[0].y - PS.y) < 0.25) path.shift();
  return path[0] || t;
}
function tryMove(e, dx, dy, r, slide) {
  const m = G.map; r = r || 0.28;
  const ok = (x, y) => !m.isBlocked(x - r, y - r) && !m.isBlocked(x + r, y - r) && !m.isBlocked(x - r, y + r) && !m.isBlocked(x + r, y + r);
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
  if (ok(e.x + dx, e.y)) e.x += dx;
  if (ok(e.x, e.y + dy)) e.y += dy;
  if (!slide || e.x !== ox || e.y !== oy) return;
  // 정면이 막히면 비스듬히 미끄러져 모서리를 돌아감
  const a = Math.atan2(dy, dx), l = Math.hypot(dx, dy);
  for (const da of [0.6, -0.6, 1.1, -1.1, 1.5, -1.5]) {
    const k = l * Math.cos(da) * 0.9, nx = Math.cos(a + da) * k, ny = Math.sin(a + da) * k;
    if (ok(e.x + nx, e.y + ny)) { e.x += nx; e.y += ny; return; }
  }
}

// ---------- 플레이어 공격 / 스킬 ----------
function aimAngle() { const w = screenToWorld(Input.mx, Input.my); return Math.atan2(w.y - PS.y, w.x - PS.x); }
const SKILL_SFX = { su_wolf: 'wolf', su_golem: 'summon', su_wisp: 'summon', gs_guard: 'guard', mk_bell: 'guard', as_shadow: 'teleport', th_smoke: 'teleport', gn_snipe: 'gun', gn_shotgun: 'gun', gn_grenade: 'rocket', hg_gatling: 'gatling', hg_flame: 'flamethrower', hg_rocket: 'rocket', kn_guard: 'guard', kn_counter: 'counter', nj_shuriken: 'shuriken', su_salamander: 'summon', su_tele: 'teleport', el_bolt: 'zap', el_icelance: 'ice', el_flame: 'fire' };
function mobsInCone(r, arcDeg, ang) { const out = []; const half = arcDeg * Math.PI / 360; for (const m of G.mobs) { if (m.dead) continue; const d = Math.hypot(m.x - PS.x, m.y - PS.y); if (d > r + mobRadius(m)) continue; if (d < 0.5 + mobRadius(m) || angDiff(Math.atan2(m.y - PS.y, m.x - PS.x), ang) <= half) out.push(m); } return out; }
function mobsAround(x, y, r) { return G.mobs.filter(m => !m.dead && Math.hypot(m.x - x, m.y - y) <= r + mobRadius(m)); }

function basicAttack() {
  if (ccLocked()) return;
  const c = CLASSES[P.cls]; let ang = aimAngle();
  if (c.atk !== 'melee') { const t = autoAimTarget(c.atk === 'bolt' ? 10.5 : 14); if (t) ang = Math.atan2(t.y - PS.y, t.x - PS.x); }   // v0.36 원거리 기본 공격 자동 조준
  PS.face = ang;
  const interval = 0.55 / (1 + P.d.aspd); PS.atkT = interval; PS.swing = 0.22;
  if (c.atk === 'melee') {
    const hits = mobsInCone(1.7, 110, ang); for (const m of hits) damageMob(m, 1);
    addPx(jobRoot() === 'fighter' ? 'slash_gold' : 'slash', PS.x, PS.y, { a: ang, h: 2, sc: 0.8, follow: true });
    sfx('swing');
  } else if (c.atk === 'bolt') { shoot(ang, 12, 1, { color: '#b49bff', type: 'mag', size: 0.25 }); sfx('magic'); }
  else { shoot(ang, 16, 1, { color: '#f5deb3', arrow: true }); sfx(P.cls === 'gunner' || P.cls === 'heavygunner' ? 'gun' : 'bow'); }
}
// v0.36: 사거리 안 살아 있는 적 중 커서에 가장 가까운 적 (커서가 적 위에 있으면 그 적). 없으면 null → 커서 방향
function autoAimTarget(range) {
  const w = screenToWorld(Input.mx, Input.my); let best = null, bs = 1e9;
  for (const m of G.mobs) { if (m.dead || m.hp <= 0) continue; const d = Math.hypot(m.x - PS.x, m.y - PS.y); if (d > range + mobRadius(m)) continue; const sc = Math.hypot(m.x - w.x, m.y - w.y) - mobRadius(m); if (sc < bs) { bs = sc; best = m; } }
  return best;
}
function shoot(ang, speed, mult, o) {
  G.projs.push(Object.assign({ x: PS.x + Math.cos(ang) * 0.4, y: PS.y + Math.sin(ang) * 0.4, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, a: ang, mult, from: 'p', ttl: 0.9, hit: new Set(), pierce: 0, size: 0.2 }, o));
}
// ---------- v0.38 2차 전직 트리 개편: 예전 저장 옮기기 ----------
function migrateJobTree() {
  if (!P) return;
  if (P.cls === 'berserker') { P.cls = 'greatsword'; setTimeout(() => toast('🗡 광전사가 3차 직업으로 옮겨져, 대검전사로 바뀌었습니다. 쓴 스킬 포인트는 돌려 드렸습니다', 'good', 5000), 1200); }
  let back = 0;
  for (const id in P.skills) if (!SKILLS[id] && !PASSIVES[id]) { back += P.skills[id]; delete P.skills[id]; }
  if (back) P.sp = (P.sp || 0) + back;
  if (P.pcap) for (const id in P.pcap) if (!PASSIVES[id]) delete P.pcap[id];
  if (P.bag) for (const it of P.bag) if (it && typeof it.id === 'string' && it.id.startsWith('pb_bk_p_blood_')) it.id = it.id.replace('pb_bk_p_blood_', 'pb_gs_p_giant_');
}
// ---------- v0.38 나이트 방패 막기 ----------
// v0.42 방패 막기: 키를 누르고 있는 동안 계속 유지. 막는 힘 = 100% 에서 시작해 들고 있는 시간(초당 -20%, 스킬 레벨마다 조금 느리게) · 막은 횟수(-8%)만큼 줄어 최저 30%
const GUARD_MIN = 0.3, GUARD_DECAY = 0.2, GUARD_HIT = 0.08;
function guardPow() { const h = PS.guardHold; if (!h) return 1; const dec = GUARD_DECAY * (1 - 0.04 * (h.lv - 1)); return Math.max(GUARD_MIN, 1 - dec * Math.max(0, h.t - 0.3) - GUARD_HIT * h.blocks); }
function updateGuard(dt) {
  const r = PS.guardRest; if (r) { r.t = Math.max(0, r.t - dt * 1.5); r.blocks = Math.max(0, r.blocks - dt * 1.5); if (!(r.t > 0.3) && !(r.blocks > 0)) PS.guardRest = null; }   // v0.45 재사용 대기 없음: 떼었다 다시 들어도 약해진 정도는 초당 조금씩만 회복
  const h = PS.guardHold; if (!h) return;
  const held = h.key && Input.keys[h.key] && !PS.dead && !ccLocked();
  if (held) { h.t += dt; PS.guardT = Math.max(PS.guardT, 0.12); if (Math.floor((h.t - dt) * 4) !== Math.floor(h.t * 4)) addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.1, col: guardPow() > 0.65 ? '#9fd0ff' : '#ffb36b', max: 0.3 }); }
  else if (!(PS.guardT > 0)) { PS.cds[h.id] = Math.max(PS.cds[h.id] || 0, h.cd); PS.guardRest = { t: h.t, blocks: h.blocks }; PS.guardHold = null; }   // 손을 떼면 그때부터 재사용 대기
}
function guardSuccess(pow) {
  if (!(PS.blockFx > 0)) { addText(PS.x, PS.y - 0.6, pow != null && pow < 0.999 ? `막음 ${Math.round(pow * 100)}%` : '막음!', '#bfe0ff', true); addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.4, col: '#fff3c0', max: 0.3 }); sfx('guard'); PS.blockFx = 0.15; }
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
  addFx({ k: 'ring', x: a.x, y: a.y, r: 1.3, col: '#8ff0d8', max: 0.5 }); addPx('buff', a.x, a.y, { h: 30 });
  if (n0 === 0 || !old) toast(`🔮 ${D.name} 소환 — 최대 HP ${Math.round(ALLY_SHARE * 100)}%를 나눠 씀`, 'good', 1800);
}
function allyMult(a) { const s = SKILLS[a.sk]; return skillMult(s, P.skills[a.sk] || 1) * (1 + buffSum('allyAtk')); }
function allyHurt(a, raw, magic) {
  if (a.dead) return; const dmg = Math.max(1, Math.round(defTaken(raw * rand(0.9, 1.1), magic ? P.d.mdef : P.d.def)));
  a.hp -= dmg; a.flash = 0.12; addText(a.x, a.y, '-' + dmg, '#ffb0b0');
  if (a.hp <= 0) { a.dead = true; addPx('poof', a.x, a.y, { sc: 0.9 }); toast(`💫 ${ALLY_DEF[a.kind].name}의 몫이 다 닳아 돌아갔습니다`, 'warn', 1800); G.allies = G.allies.filter(x => !x.dead); recalc(); }
}
function clearAllies() { if (G.allies && G.allies.length) { G.allies = []; if (P) recalc(); } }
function updateAllies(dt) {
  if (!G.allies.length) return;
  const asp = 1 + buffSum('allyAspd');
  G.allies.forEach((a, i) => {
    const D = ALLY_DEF[a.kind]; a.anim += dt; if (a.flash > 0) a.flash -= dt; if (a.atkT > 0) a.atkT -= dt; a.cd -= dt * asp;
    if (Math.hypot(a.x - PS.x, a.y - PS.y) > 14) { a.x = PS.x; a.y = PS.y; }
    if (a.wind > 0) { a.wind -= dt * asp; if (a.wind <= 0) { a.onWind && a.onWind(); a.atkT = 0.35; } return; }
    let tgt = null, best = 1e9;
    for (const m of G.mobs) { if (m.dead || m.hidden || m.gim) continue; const dp = Math.hypot(m.x - PS.x, m.y - PS.y); if (dp > 9) continue; const da = Math.hypot(m.x - a.x, m.y - a.y); if (da < best) { best = da; tgt = m; } }
    if (tgt) {
      const ang = Math.atan2(tgt.y - a.y, tgt.x - a.x); a.face = ang; const reach = D.range + mobRadius(tgt);
      if (best > reach) tryMove(a, Math.cos(ang) * D.spd * dt, Math.sin(ang) * D.spd * dt, 0.25);
      else if (D.ranged && best < 2.2) tryMove(a, -Math.cos(ang) * D.spd * 0.6 * dt, -Math.sin(ang) * D.spd * 0.6 * dt, 0.25);
      if (best <= reach + 0.2 && a.cd <= 0) {
        a.cd = D.cd; a.wind = D.ranged ? 0.35 : D.slam ? 0.6 : 0.2; const t = tgt;
        a.onWind = () => {
          if (D.ranged) { const aa = Math.atan2(t.y - a.y, t.x - a.x); G.projs.push({ x: a.x, y: a.y, vx: Math.cos(aa) * 11, vy: Math.sin(aa) * 11, a: aa, mult: allyMult(a), from: 'a', ally: a, ttl: 0.9, hit: new Set(), pierce: 0, size: 0.32, color: '#ff8a2e', fire: true, type: 'mag' }); sfx('fire'); }
          else if (D.slam) { addFx({ k: 'ring', x: a.x, y: a.y, r: D.slam, col: '#8ff0d8', max: 0.4 }); addPx('quake', a.x, a.y, { sc: 1.0 }); for (const m of mobsAround(a.x, a.y, D.slam)) damageMob(m, allyMult(a), { type: 'mag', ally: a, stun: D.stun }); sfx('boom'); }
          else { if (!t.dead) { addPx('slash', t.x, t.y, { a: a.face, h: 2, sc: 0.7 }); damageMob(t, allyMult(a), { type: 'mag', ally: a }); } }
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
  if (!G.allies.length || m.d.ai) return PS;
  let best = PS, bd = Math.hypot(PS.x - m.x, PS.y - m.y) - 1.0;
  for (const a of G.allies) { if (a.dead) continue; const d = Math.hypot(a.x - m.x, a.y - m.y); const D = ALLY_DEF[a.kind]; if (D.taunt && d < D.taunt) return a; if (d < bd) { bd = d; best = a; } }
  return best;
}
// ---------- v0.31 패시브 스킬 ----------
const COMMON_PASSIVES = Object.keys(PASSIVES).filter(id => PASSIVES[id].cls === 'all');   // 평정심 + v0.33 공용 패시브
function ownPassives(cls) { const out = COMMON_PASSIVES.slice(); for (const c of classLine(cls || P.cls)) for (const id of (CLASSES[c].passives || [])) out.push(id); return out; }
function buffSum(k) { let v = 0; for (const id in P.buffs) { const b = SKILLS[id] && SKILLS[id].buff; if (b && b[k]) v += b[k] + (b[k + 'Per'] || 0) * ((P.skills[id] || 1) - 1); } return v; }   // v0.33: 버프 효과(독 · 마나 실드 · 재생)를 스킬 이름 대신 효과로 합산
function jobRoot(cls) { const L = classLine(cls || P.cls); return L.length >= 2 ? L[L.length - 2] : L[0]; }   // 1차 직업(초보자는 그대로)
function plv(id) { return ownPassives().includes(id) ? Math.min(P.skills[id] || 0, (P.pcap || {})[id] || 0) : 0; }
function pv(id) { return passiveVal(id, plv(id)) / 100; }   // 효과 비율 (0.02 = 2%)
function pfx(k) { const l = PFX[k]; if (!l || !P) return 0; let v = 0; for (const id of l) if (P.skills[id]) v += pv(id); return v; }   // v0.42 효과 키 합계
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
  if (!ownPassives().includes(b.skill)) { toast(`📕 「${p.name}」은(는) ${CLASSES[p.cls].name} 패시브라 지금 직업으로는 읽을 수 없습니다${CLASSES[p.cls].tier === 2 ? ` (Lv ${JOB2_LV} 2차 전직 후)` : ''}`, 'warn', 2600); sfx('nope'); return; }
  P.pcap = P.pcap || {}; const cur = P.pcap[b.skill] || 0;
  if (cur >= b.cap) { toast(`📕 이미 「${p.name}」을(를) 상한 ${cur}까지 익혔습니다 (더 높은 등급의 스킬북이 필요)`, 'warn', 2600); sfx('nope'); return; }
  P.pcap[b.skill] = b.cap; removeStack(e.id, 1);
  toast(`📕 패시브 「${p.name}」 습득! SP 투자 상한 ${b.cap} (K: 스킬창)`, 'good', 3200); sfx('buff'); recalc(); UI.refresh(); saveGame();
}
// 1막부터: 일반 · 네임드 · 보스 모두 5%로 지금 직업의 패시브 스킬북. 일반 = 희귀, 네임드 = 영웅까지, 보스 = 전설까지
const PBOOK_DROP = 0.07;   // v0.42: 패시브가 늘어 0.05 → 0.07
function dropPassiveBook(mob) {
  const d = mob.d; if (!(d.act >= 1) || Math.random() >= PBOOK_DROP) return;
  const list = ownPassives().filter(id => id !== 'calm'); if (!list.length) return;   // v0.33: 지금 직업 계보(1차 · 2차) 패시브 + 공용 패시브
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
function usableSkills(cls) { const out = []; for (const c of classLine(cls || P.cls)) for (const id of CLASSES[c].skills) out.push(id); return out; }
function ensureHot() {
  const own = usableSkills();
  if (!Array.isArray(P.hot) || P.hot.length !== 8) { P.hot = [null, null, null, null, null, null, null, null]; own.slice(0, 8).forEach((id, i) => { P.hot[i] = id; }); }
  for (let i = 0; i < 8; i++) if (P.hot[i] && !own.includes(P.hot[i])) P.hot[i] = null;
  return P.hot;
}
function hotbar() { return P.hot || ensureHot(); }
function assignHot(slot, id) { ensureHot(); if (!usableSkills().includes(id)) return; if (P.hot[slot] === id) P.hot[slot] = null; else { const k = P.hot.indexOf(id); if (k >= 0) P.hot[k] = null; P.hot[slot] = id; } sfx('click'); UI.refresh(); }
function castSkill(slot, key) {
  if (PS.dead || ccLocked()) return; G.castKey = key || null;
  const id = hotbar()[slot]; if (!id) return;
  const s = SKILLS[id]; const lv = P.skills[id] || 0;
  if (!usableSkills().includes(id)) return;
  if (!lv) { toast(`[${s.name}] 아직 배우지 않은 스킬입니다 (K: 스킬창)`, 'warn'); return; }
  if ((PS.cds[id] || 0) > 0) return;
  if (s.kind === 'aura' && P.buffs[id]) { delete P.buffs[id]; recalc(); toast(`${s.icon} ${s.name} 끔`); sfx('click'); PS.cds[id] = 0.5; return; }   // v0.38 오라: 다시 쓰면 끔
  if (s.kind === 'counter' && !(PS.counterT > 0)) { toast('⚔️ 반격은 방패 막기에 성공한 뒤 3초 안에만 쓸 수 있습니다', 'warn', 1800); sfx('nope'); return; }
  const mp = Math.round((s.mp + Math.floor((lv - 1) * s.mp * 0.08)) * (1 - Math.min(0.6, pv('su_p_bond') + pfx('mpCost'))));
  if (P.mp < mp) { toast('MP가 부족합니다', 'warn'); sfx('nope'); return; }
  P.mp -= mp; PS.cds[id] = s.cd * (1 + (s.cdPer || 0) * (lv - 1)) * (1 - Math.min(0.5, pv('el_p_amp') + pfx('cdr'))); PS.mpBack = mp * (P.d.mpBack || 0);
  const ang = aimAngle(); PS.face = ang; PS.swing = 0.25; PS.atkT = Math.max(PS.atkT, 0.25);
  if (CC_ARMOR_SKILLS[id]) { PS.armorT = Math.max(PS.armorT || 0, CC_ARMOR_SKILLS[id].t); if (CC_ARMOR_SKILLS[id].air) PS.airArmorT = Math.max(PS.airArmorT || 0, CC_ARMOR_SKILLS[id].t); }
  const mult = skillMult(s, lv); const type = s.cls === 'beginner' ? CLASSES[P.cls].type : CLASSES[s.cls].type;   // v0.30: 초보자 스킬은 지금 직업의 공격 방식(마법사면 마법)
  const col = CLASSES[s.cls].color; const snd = (n) => sfx(SKILL_SFX[id] || n);   // v0.37: 스킬별 실제 효과음
  switch (s.kind) {
    case 'cone': {
      const hits = s.hits || 1;
      if (s.burn) { for (let h = 0; h < hits; h++) G.delayed.push({ t: h * s.gap, fn: () => { const a = PS.face; for (const m of mobsInCone(s.r, s.arc, a)) damageMob(m, mult, { type, noKnock: true, burn: h === hits - 1 }); for (let q = 0; q < 5; q++) { const aa = a + rand(-0.5, 0.5) * s.arc * Math.PI / 180, rr = rand(0.6, s.r); addFx({ k: 'ring', x: PS.x + Math.cos(aa) * rr, y: PS.y + Math.sin(aa) * rr, r: rand(0.3, 0.6), col: '#ff8a2e', max: 0.3, fill: true }); } if (h % 2 === 0) snd('flamethrower'); } }); break; }   // v0.38 화염 방사기
      for (let h = 0; h < hits; h++) G.delayed.push({ t: h * (s.gap || 0.11), fn: () => { const a = PS.face; for (const m of mobsInCone(s.r, s.arc, a)) damageMob(m, mult, { type, noKnock: h < hits - 1 }); addPx('slash_gold', PS.x, PS.y, { a: a + (h % 2 ? 0.25 : -0.25) * (hits > 1 ? 1 : 0), h: 2, sc: Math.min(1.3, 0.7 + s.r * 0.15) }); addFx({ k: 'slash', x: PS.x, y: PS.y, a: a + (h % 2 ? 0.25 : -0.25) * (hits > 1 ? 1 : 0), r: s.r, arc: s.arc, col: '#fff6a8', max: 0.2, wide: true }); snd('swing'); } });
      break;
    }
    case 'around': {
      const hits = s.hits || 1;
      const cold = s.slow || s.ice;
      for (let h = 0; h < hits; h++) G.delayed.push({ t: h * (s.gap || 0.2), fn: () => { for (const m of mobsAround(PS.x, PS.y, s.r)) damageMob(m, mult, { type, stun: s.stun, slow: s.slow, noKnock: s.fire }); addFx({ k: 'ring', x: PS.x, y: PS.y, r: s.r, col: s.fire ? '#ff7a2e' : cold ? '#9fe8ff' : '#ffe9a8', max: 0.35, fill: s.fire }); if (s.fire) { addPx('spin', PS.x, PS.y, { h: 4, sc: Math.min(1.8, 0.7 + s.r * 0.25) }); if (h % 3 === 0) snd('fire'); } else if (!cold) addPx('spin', PS.x, PS.y, { h: 4, sc: Math.min(1.8, 0.7 + s.r * 0.25) }); } });
      if (!s.fire) snd(cold ? 'ice' : 'whoosh'); break;
    }
    case 'proj': {
      const n = s.count || 1; const spread = (s.spread || 0) * Math.PI / 180;
      for (let i = 0; i < n; i++) { const a = n > 1 ? ang - spread / 2 + spread * i / (n - 1) : ang; shoot(a, s.speed, mult, { color: s.color, type, pierce: s.pierce || 0, boom: s.boom, size: s.size || 0.24, arrow: s.cls === 'archer', star: id === 'a_fan' || s.star, wave: id === 'f_wave' || s.crescent, fire: id === 'm_fire' || s.rocket, ttl: s.boomerang ? 1.4 : id === 'f_wave' ? 0.7 : 0.9, boomerang: s.boomerang, ttl0: 1.4 }); }
      snd(s.star ? 'shuriken' : s.rocket ? 'rocket' : id === 'a_fan' ? 'shuriken' : s.cls === 'archer' || s.cls === 'ranger' ? 'bow' : type === 'mag' ? 'fire' : 'whoosh'); break;
    }
    case 'chain': {
      let from = { x: PS.x, y: PS.y }; const hit = new Set(); const jumps = s.jumps + Math.floor((lv - 1) / 3);
      let cand = G.mobs.filter(m => !m.dead && Math.hypot(m.x - PS.x, m.y - PS.y) < s.r).sort((a, b) => angDiff(Math.atan2(a.y - PS.y, a.x - PS.x), ang) * 3 + Math.hypot(a.x - PS.x, a.y - PS.y) * 0.3 - (angDiff(Math.atan2(b.y - PS.y, b.x - PS.x), ang) * 3 + Math.hypot(b.x - PS.x, b.y - PS.y) * 0.3));
      let tgt = cand[0];
      if (!tgt) { const w = screenToWorld(Input.mx, Input.my); addFx({ k: 'bolt', x1: PS.x, y1: PS.y, x2: PS.x + Math.cos(ang) * 4, y2: PS.y + Math.sin(ang) * 4, max: 0.25 }); }
      for (let j = 0; j <= jumps && tgt; j++) {
        hit.add(tgt); const t = tgt, f = from;
        G.delayed.push({ t: j * 0.07, fn: () => { addFx({ k: 'bolt', x1: f.x, y1: f.y, x2: t.x, y2: t.y, max: 0.25 }); damageMob(t, mult, { type, zap: true }); } });
        from = { x: tgt.x, y: tgt.y };
        tgt = G.mobs.filter(m => !m.dead && !hit.has(m) && Math.hypot(m.x - from.x, m.y - from.y) < 4.5).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
      }
      snd('zap'); break;
    }
    case 'dash': {
      const hitSet = new Set(); const steps = Math.round(s.dist / 0.15); const sx = PS.x, sy = PS.y;
      for (let i = 0; i < steps; i++) { const ox = PS.x, oy = PS.y; tryMove(PS, Math.cos(ang) * 0.15, Math.sin(ang) * 0.15, PLAYER_R); if (ox === PS.x && oy === PS.y) break; for (const m of mobsAround(PS.x, PS.y, 1.1)) if (!hitSet.has(m)) { hitSet.add(m); damageMob(m, mult, { type, stun: s.stun }); } }
      if (s.openCounter && hitSet.size) { PS.counterT = 3; toast('⚔️ 반격 가능! (3초)', 'good', 1200); }   // v0.45 방패 돌격: 부딪히면 반격이 열림
      addFx({ k: 'trail', x1: sx, y1: sy, x2: PS.x, y2: PS.y, col: col, max: 0.35 }); snd('dash'); break;
    }
    case 'blink': {
      const w = screenToWorld(Input.mx, Input.my); let dx = w.x - PS.x, dy = w.y - PS.y; const d = Math.hypot(dx, dy); if (d > s.dist) { dx *= s.dist / d; dy *= s.dist / d; }
      let tx = PS.x + dx, ty = PS.y + dy; let k = 1;
      while (k > 0 && G.map.isBlocked(tx, ty)) { k -= 0.1; tx = PS.x + dx * k; ty = PS.y + dy * k; }
      addPx('poof_dark', PS.x, PS.y); PS.x = tx; PS.y = ty; addPx('poof_dark', PS.x, PS.y, { sc: 1.2 });
      if (s.noHit) { addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.2, col: '#8ff0d8', max: 0.35 }); PS.target = null; snd('teleport'); for (const al of G.allies) if (Math.hypot(al.x - PS.x, al.y - PS.y) > 9) { al.x = PS.x; al.y = PS.y; } break; }   // v0.38 서먼 텔레포트: 이동기
      for (const m of mobsAround(PS.x, PS.y, s.r)) damageMob(m, mult, { type });
      PS.nextCrit = true; snd('teleport'); break;
    }
    case 'rain': {
      const w = screenToWorld(Input.mx, Input.my); let dx = w.x - PS.x, dy = w.y - PS.y; const d = Math.hypot(dx, dy); if (d > s.range) { dx *= s.range / d; dy *= s.range / d; }
      const tx = PS.x + dx, ty = PS.y + dy;
      const gap = s.gap || 0.3;
      addFx({ k: 'mark', x: tx, y: ty, r: s.r, col: s.col || '#ffe066', max: s.ticks * gap + 0.35 });
      if (s.fall === 'fire') { G.delayed.push({ t: 0.35, fn: () => { addFx({ k: 'ring', x: tx, y: ty, r: s.r, col: '#ff7a2e', max: 0.45, fill: true }); addPx('boom', tx, ty, { sc: Math.min(2.2, 0.8 + s.r * 0.35) }); G.shake = Math.max(G.shake, 6); for (const m of mobsAround(tx, ty, s.r)) damageMob(m, mult, { type, burn: true }); snd('boom'); } }); break; }   // v0.38 화둔 업화구
      for (let i = 0; i < s.ticks; i++) G.delayed.push({ t: 0.15 + i * gap, fn: () => { if (s.fall === 'ice') { const ix = tx + rand(-s.r, s.r) * 0.6, iy = ty + rand(-s.r, s.r) * 0.6; addFx({ k: 'arrowfall', x: ix, y: iy, max: 0.3, col: '#bff0ff' }); addFx({ k: 'ring', x: ix, y: iy, r: 1.0, col: '#9fe8ff', max: 0.3 }); } else for (let q = 0; q < 6; q++) addFx({ k: 'arrowfall', x: tx + rand(-s.r, s.r) * 0.7, y: ty + rand(-s.r, s.r) * 0.7, max: 0.3 }); for (const m of mobsAround(tx, ty, s.r)) damageMob(m, mult, { type, noKnock: true }); snd(s.fall === 'ice' ? 'ice' : 'bow'); } });
      break;
    }
    // ---------- v0.38 새 2차 직업 ----------
    case 'line': {   // 일직선 관통 (마검 일섬 · 뇌격)
      const sx0 = PS.x, sy0 = PS.y;
      if (s.lunge) { for (let i = 0; i < Math.round(s.lunge / 0.15); i++) { const ox = PS.x, oy = PS.y; tryMove(PS, Math.cos(ang) * 0.15, Math.sin(ang) * 0.15, PLAYER_R); if (ox === PS.x && oy === PS.y) break; } addFx({ k: 'trail', x1: sx0, y1: sy0, x2: PS.x, y2: PS.y, col: s.col, max: 0.3 }); }
      const L = s.len, x0 = PS.x, y0 = PS.y, ex = x0 + Math.cos(ang) * L, ey = y0 + Math.sin(ang) * L;
      const hitL = () => { for (const m of G.mobs) { if (m.dead) continue; const rx = m.x - x0, ry = m.y - y0; const al = rx * Math.cos(ang) + ry * Math.sin(ang); if (al < -0.4 || al > L + mobRadius(m)) continue; if (Math.abs(-rx * Math.sin(ang) + ry * Math.cos(ang)) < s.w / 2 + mobRadius(m)) damageMob(m, mult, { type, zap: s.bolt }); } };
      if (s.bolt) { for (let i = 0; i <= 4; i++) { const k = i / 4; G.delayed.push({ t: 0.05 + i * 0.03, fn: () => addFx({ k: 'bolt', x1: x0 + Math.cos(ang) * L * k + rand(-0.3, 0.3), y1: y0 + Math.sin(ang) * L * k - 3, x2: x0 + Math.cos(ang) * L * k, y2: y0 + Math.sin(ang) * L * k, max: 0.3 }) }); } G.delayed.push({ t: 0.12, fn: hitL }); snd('zap'); }
      else { addFx({ k: 'trail', x1: x0, y1: y0, x2: ex, y2: ey, col: s.col, max: 0.3 }); addPx('slash_gold', x0, y0, { a: ang, h: 2, sc: 1.1 }); hitL(); snd('whoosh'); }
      break;
    }
    case 'burst': {   // 개틀링 난사
      const sp = s.spread * Math.PI / 180;
      for (let i = 0; i < s.shots; i++) G.delayed.push({ t: i * s.gap, fn: () => { if (PS.dead) return; const a = PS.face + rand(-sp / 2, sp / 2); shoot(a, s.speed, mult, { color: s.color, type, size: s.size, bullet: true }); if (i % 3 === 0) snd('gatling'); } });
      PS.swing = s.shots * s.gap; break;
    }
    case 'summon': { summonAlly(s.ally, id, lv); snd('summon'); break; }
    case 'guard': { const gr = PS.guardHold || PS.guardRest; PS.guardT = s.guard + s.guardPer * (lv - 1); PS.guardHold = { id, lv, t: gr ? gr.t : 0, blocks: gr ? gr.blocks : 0, key: G.castKey, cd: PS.cds[id] }; PS.guardRest = null; PS.guardMax = PS.guardT; addFx({ k: 'ring', x: PS.x, y: PS.y, r: 1.1, col: '#9fd0ff', max: PS.guardT }); snd('guard'); break; }
    case 'counter': {
      PS.counterT = 0; const a = PS.face;
      for (const m of mobsInCone(s.r, s.arc, a)) damageMob(m, mult, { type, stun: s.stun, bossMul: 1.5 });
      addFx({ k: 'trail', x1: PS.x, y1: PS.y, x2: PS.x + Math.cos(a) * s.r, y2: PS.y + Math.sin(a) * s.r, col: '#ffffff', max: 0.3 }); addFx({ k: 'ring', x: PS.x + Math.cos(a) * s.r * 0.7, y: PS.y + Math.sin(a) * s.r * 0.7, r: 1.2, col: '#fff3c0', max: 0.35 });
      G.shake = Math.max(G.shake, 4); snd('counter'); break;
    }
    case 'aura': {
      for (const k in P.buffs) if (SKILLS[k] && SKILLS[k].kind === 'aura') delete P.buffs[k];
      P.buffs[id] = { t: 9999, max: 9999, aura: true }; recalc(); addPx('buff', PS.x, PS.y, { h: 40, follow: true }); toast(`${s.icon} ${s.name} 켬 (초당 MP 소모 · 다시 쓰면 끔)`, 'good'); snd('buff'); break;
    }
    case 'heal': { const v = PS.noHeal ? 0 : Math.round(P.d.maxHp * mult); P.hp = Math.min(P.d.maxHp, P.hp + v); addText(PS.x, PS.y, '+' + v, '#7dff8a', true); addPx('heal', PS.x, PS.y, { follow: true }); snd('heal'); break; }
    case 'buff': { P.buffs[id] = { t: s.dur, max: s.dur }; recalc(); addPx('buff', PS.x, PS.y, { h: 40, follow: true }); toast(`${s.icon} ${s.name} (${s.dur}초)`, 'good'); snd('buff'); break; }
  }
}

// ---------- 몬스터 AI ----------
function mobAttackMelee(m, mult) {
  const reach = (0.8 + mobRadius(m) + 0.3) * (m.d.aoe || 1);
  if (Math.hypot(PS.x - m.x, PS.y - m.y) <= reach + 0.2) hurtPlayer(m.atk * (mult || 1), m.d.magic, m);
  addPx('slash_mob', m.x, m.y, { a: m.face, h: 6, sc: Math.min(1.5, 0.6 + m.size * 0.4) });
}
function mobShoot(m, ang, speed, col, mult) { G.projs.push({ x: m.x, y: m.y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, a: ang, from: 'm', dmg: m.atk * (mult || 1), lv: m.lv, magic: !!m.d.magic, ttl: 2, color: col, size: 0.22, hit: new Set(), spear: !m.d.magic }); }

// ---------- v0.32 파프니르 독 브레스 기믹 (200줄 중 150줄 · 75줄) ----------
// 장판은 화면에 보이는 원(투기장)을 단위 원으로 펴서 정의: sx 오른쪽, sy 아래. band = 법선 n 방향 거리 t 가 safe 구간이면 안전, 아니면 독.
const GN_SL = [Math.SQRT1_2, Math.SQRT1_2], GN_BK = [-Math.SQRT1_2, Math.SQRT1_2], GN_SH = [-0.5, 0.866];
const GIM_TILES = {
  A1: { k: 'band', n: GN_SL, safe: [[-0.2, 0.2], [0.62, 9], [-9, -0.62]] },   // / 줄무늬, 가운데 안전
  LL: { k: 'band', n: GN_BK, safe: [[0.45, 9]] },                            // 왼쪽 아래만 안전
  UL: { k: 'band', n: GN_SL, safe: [[-9, -0.5]] },                           // 왼쪽 위만 안전
  SH: { k: 'band', n: GN_SH, safe: [[-0.15, 0.2], [0.75, 9], [-9, -0.75]] },  // 완만한 \ 줄무늬
  S3: { k: 'band', n: GN_SL, safe: [[0.05, 0.4], [-9, -0.75], [0.8, 9]] },    // / 줄무늬, 가운데 오른쪽 안전
  UR: { k: 'band', n: GN_BK, safe: [[-9, -0.5]] },                           // 오른쪽 위만 안전
  H: { k: 'hatch' },                                                           // 빗금 = 온 바닥, 터지는 순간 Space 로 넘기기
};
const GIM_PATS = { 1: ['A1', 'LL', 'UL', 'SH'], 2: ['LL', 'UL', 'SH', 'UL'], 3: ['H', 'S3', 'SH'], 4: ['H', 'UR'] };
const GIM_R = 12, GIM_DODGE = 0.35, GIM_DMG = 0.45, GIM_SWEEP = 0.7;   // v0.32.1: 한 번 맞을 때 최대 HP 45%, 빗금 브레스는 0.7초에 걸쳐 왼쪽 아래 → 오른쪽 위로 훑음
function gimNorm(g, x, y) { const dx = x - g.cx, dy = y - g.cy, k = Math.SQRT2 * GIM_R; return [(dx - dy) / k, (dx + dy) / k]; }
function gimDanger(tile, sx, sy) {
  if (tile.k === 'hatch') return true;
  const t = sx * tile.n[0] + sy * tile.n[1];
  return !tile.safe.some(([a, b]) => t >= a && t <= b);
}
function gimCheck(m) {
  if (m.d.gimmick === 'roar') return roarCheck(m);
  if (m.d.gimmick === 'judgment') return judgCheck(m);
  if (m.d.gimmick === 'lava') return lavaCheck(m);
  if (m.d.gimmick === 'ember') return emberCheck(m);
  if (m.d.gimmick === 'spring') return springCheck(m);
  if (m.d.gimmick === 'oblivion') return oblCheck(m);
  if (['chain', 'piles', 'serpent', 'scale'].includes(m.d.gimmick)) return hlCheck(m);   // v0.49 종막
  if (m.d.gimmick !== 'breath' || m.gim) return false;
  const L = bossLines(m).left; m.gimN = m.gimN || 0;
  const at = [150, 75][m.gimN]; if (at == null || L > at) return false;
  m.gimN++; const pat = m.gimN === 1 ? (Math.random() < 0.5 ? 1 : 2) : (Math.random() < 0.5 ? 3 : 4);
  const c = AP(G.map.id, 'center') || [m.x, m.y];
  m.gim = { ph: 'wing', t: 1.6, wing: 1.6, wingMax: 1.6, pat, tiles: GIM_PATS[pat], i: 0, cx: c[0], cy: c[1], hx: m.x, hy: m.y, boom: [] };
  m.wind = 0; m.onWind = null; G.tele = G.tele.filter(t => !t.gimKeep);
  toast(faceTag(m.d.face) + '⚠ 파프니르가 독 날개를 크게 펼친다!', 'boss', 2200); sfx('breath');
  return true;
}
function gimHit(g, why) {
  g.fails++; PS.noHeal = true;   // 한 번이라도 맞으면 기믹이 끝날 때까지 회복 불가(물약 · 회복 스킬 · 자연 회복)
  trueHurt(P.d.maxHp * GIM_DMG, '#8be04a'); addText(PS.x, PS.y - 0.9, why, '#8be04a', true); G.shake = Math.max(G.shake, 9);
}
function gimBoom(m, g) {
  const key = g.tiles[g.i], tile = GIM_TILES[key]; G.shake = Math.max(G.shake, 7); sfx('boom');
  if (tile.k === 'hatch') { g.sweep = { t: 0, prev: -9, done: false }; g.boom.push({ key, t: GIM_SWEEP + 0.4, max: GIM_SWEEP + 0.4, sweep: true }); return; }
  g.boom.push({ key, t: 0.7, max: 0.7 });
  if (PS.dead) return;
  const [sx, sy] = gimNorm(g, PS.x, PS.y); if (gimDanger(tile, sx, sy)) gimHit(g, '독 브레스!');
}
// 빗금: 브레스 줄기가 왼쪽 아래(-1)에서 오른쪽 위(+1)로 차례로 솟음. 앞머리가 내 자리를 지나가는 순간 회피(Space) 중이어야 무사
function gimSweep(g, dt) {
  const w = g.sweep; if (!w || w.done) return;
  w.t += dt; const f = -1.15 + 2.3 * Math.min(1, w.t / GIM_SWEEP);
  if (!PS.dead) {
    const [sx, sy] = gimNorm(g, PS.x, PS.y); const p = (sx - sy) * Math.SQRT1_2;
    if (w.prev < p && f >= p) { if (PS.dashT > 0 || (G.time - (PS.lastDashT || -9)) < GIM_DODGE) addText(PS.x, PS.y - 0.9, '회피 성공!', '#b0ffb0', true); else gimHit(g, '독 브레스!'); }
  }
  w.prev = f; if (w.t >= GIM_SWEEP) w.done = true;
}
function updateGim(m, dt) {
  const g = m.gim; g.t -= dt; for (const b of g.boom) b.t -= dt; g.boom = g.boom.filter(b => b.t > 0);
  gimSweep(g, dt);
  // v0.32.1: 장판이 보이기 시작하면 투기장 원 밖은 즉사
  if ((g.ph === 'show' || g.ph === 'fire') && !PS.dead && P.mapId === G.map.id) { const [sx, sy] = gimNorm(g, PS.x, PS.y); if (sx * sx + sy * sy > 1) { addText(PS.x, PS.y - 0.9, '독 안개에 삼켜졌다!', '#8be04a', true); toast('☠ 투기장 밖은 파프니르의 독 안개! 즉사했다', 'warn', 2500); trueHurt(P.d.maxHp * 10); } }
  if (g.ph === 'wing') { g.wing = Math.max(0, g.t); if (g.t <= 0) { g.ph = 'fly'; g.t = g.flyMax = 0.9; g.wing = 0; sfx('whoosh'); } }
  else if (g.ph === 'fly') { if (g.t <= 0) { g.ph = 'show'; g.t = 0.5; g.i = 0; g.fails = 0; m.hidden = true; toast('⚠ 장판 순서를 기억하라! 투기장 원 밖으로 나가면 즉사', 'warn', 2500); m.x = -1000; m.y = -1000; } }   // 화면 밖으로 (스킬 · 충돌 대상에서 빠짐)
  else if (g.ph === 'show') { if (g.t <= 0) { g.i++; if (g.i >= g.tiles.length) { g.ph = 'fire'; g.i = 0; g.t = 1; toast(faceTag(m.d.face) + '파프니르: "내 황금에 손대는 자, 독에 녹아 사라져라!"', 'boss', 3000); } else g.t = 0.5; } }
  else if (g.ph === 'fire') { if (g.t <= 0) { gimBoom(m, g); g.i++; if (g.i >= g.tiles.length) { g.ph = 'land'; g.t = g.landMax = 1.0; m.hidden = false; m.x = g.cx; m.y = g.cy; } else g.t = 1; } }
  else if (g.ph === 'land') {
    // 하나도 못 피했으면 물약으로도 못 버팀: 마지막 브레스(빗금은 훑기가 끝난 뒤)까지 다 맞았으면 쓰러짐
    if (!g.judged && (!g.sweep || g.sweep.done)) { g.judged = true; if (g.fails >= g.tiles.length && !PS.dead) { toast('☠ 독 브레스를 하나도 피하지 못했다…', 'warn', 2500); trueHurt(P.d.maxHp * 10); } }
    if (g.t <= 0 && !g.boom.length) { PS.noHeal = false; m.gim = null; m.patCd = 2; addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#b8ff6a', max: 0.6 }); G.shake = 6; } }
}
// ---------- v0.35 흐룽니르 포효 기믹: 130줄에 단 한 번 ----------
// 포효(전조 동작) → 보스 체력 아래 노란 게이지가 차오름. 제한 시간 안에 게이지를 다 깎으면 10초 경직(아무 행동도 안 함),
// 못 깎으면 체력이 최대 체력의 90%까지 즉시 회복되고 공격력 +500% (×6)
const ROAR_AT = 130, ROAR_WIND = 2.2, ROAR_TIME = 15, ROAR_LINES = 18, ROAR_STUN = 10, ROAR_ATK = 6, ROAR_HEAL = 0.9;
function roarCheck(m) {
  if (m.roarDone || m.roar) return false;
  if (bossLines(m).left > ROAR_AT) return false;
  m.roarDone = true; m.wind = 0; m.onWind = null; m.curPat = null; G.bossTarget = m;
  m.roar = { ph: 'wind', t: ROAR_WIND, max: ROAR_WIND };
  toast(faceTag(m.d.face) + '⚠ 흐룽니르가 하늘을 향해 포효한다!', 'boss', 2400); sfx('roar'); G.shake = Math.max(G.shake, 8);
  addFx({ k: 'ring', x: m.x, y: m.y, r: 5, col: '#ffd84d', max: 1.0 });
  return true;
}
function updateRoar(m, dt) {
  const r = m.roar; r.t -= dt;
  if (r.ph === 'wind') {
    if (r.t <= 0) { const L = bossLines(m); r.ph = 'gauge'; r.t = r.max = ROAR_TIME; r.gauge = r.gaugeMax = L.lineHp * ROAR_LINES; toast(`⚠ ${ROAR_TIME}초 안에 흐룽니르의 노란 게이지를 깎아라!`, 'warn', 3000); sfx('whoosh'); }
    return;
  }
  if (r.gauge <= 0) {   // 성공 — 경직
    m.roar = null; m.stun = ROAR_STUN; m.roarStun = true; m.patCd = 2;
    toast(faceTag(m.d.face) + '💥 포효를 끊어 냈다! 흐룽니르가 10초 동안 경직된다', 'good', 3000); sfx('crit'); G.shake = Math.max(G.shake, 10);
    addFx({ k: 'ring', x: m.x, y: m.y, r: 4, col: '#fff3a0', max: 0.8 });
    return;
  }
  if (r.t <= 0) {        // 실패 — 회복 + 공격력 ×6
    m.roar = null; m.hp = Math.max(m.hp, m.maxHp * ROAR_HEAL); m.atk *= ROAR_ATK; m.roarBuff = true; m.patCd = 1.5;
    toast(faceTag(m.d.enrageFace || m.d.face) + '☠ 포효가 완성됐다! 흐룽니르의 체력이 90%로 회복되고 공격력이 500% 올랐다', 'warn', 4000); sfx('die'); G.shake = Math.max(G.shake, 12);
    addFx({ k: 'ring', x: m.x, y: m.y, r: 6, col: '#ff4d4d', max: 1.0 });
  }
}
function tele(o) { o.t = o.max = o.delay; G.tele.push(o); }
function updateMob(m, dt) {
  m.anim += dt; if (m.flash > 0) m.flash -= dt; if (m.atkT > 0) m.atkT -= dt;
  if (m.wind > 0 && !(m._wl > 0)) m.windMax = m.wind; m._wl = m.wind; // 그림 동작용: 준비 시간이 길면 특수기
  if (m.poison) { m.poison.t -= dt; m.poison.acc = (m.poison.acc || 0) + dt; if (m.poison.acc >= 0.5) { m.poison.acc = 0; const d = Math.round(m.poison.dps * 0.5); m.hp -= d; addText(m.x, m.y, '' + d, '#9be36b'); if (m.hp <= 0 && !m.dead) killMob(m); } if (m.poison && m.poison.t <= 0) m.poison = null; }
  if (m.burn) { m.burn.t -= dt; m.burn.acc += dt; if (m.burn.acc >= 0.5) { m.burn.acc = 0; const d = Math.max(1, Math.round(m.burn.dps * 0.5)); m.hp -= d; addText(m.x, m.y, '' + d, '#ff9a4d'); if (m.hp <= 0 && !m.dead) killMob(m); } if (m.burn && m.burn.t <= 0) m.burn = null; }   // v0.38 화상
  if (m.frozen > 0) m.frozen -= dt;
  if (m.dead) return;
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
  const T = m.aggro ? mobTarget(m) : PS;   // v0.38: 소환수를 노릴 수 있음
  const dx = T.x - m.x, dy = T.y - m.y, d = Math.hypot(dx, dy); const ang = Math.atan2(dy, dx);
  if (PS.dead || G.map.safe) { m.aggro = false; }
  if (!m.aggro && !PS.dead && d < (m.d.boss ? 9 : m.d.named ? 7 : 6)) m.aggro = true;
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
      else if (m.atkCd <= 0) { m.atkCd = 1.4; m.wind = 0.4; m.onWind = () => { if (T !== PS) { if (!T.dead && Math.hypot(T.x - m.x, T.y - m.y) <= reach + 0.5) allyHurt(T, m.atk, m.d.magic); addPx('slash_mob', m.x, m.y, { a: m.face, h: 6, sc: Math.min(1.5, 0.6 + m.size * 0.4) }); } else mobAttackMelee(m); }; }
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
    if (m.patCd <= 0) { const p = D.pats[m.pat++ % D.pats.length]; m.patCd = rand(D.cd[0], D.cd[1]); doPattern(m, p, ang); return; }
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
    toast('🐍 스바르트오름이 용암 속으로 사라졌다… 경고 원을 피하라!', 'warn', 1600);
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
// ---------- v0.41 5막 무스펠헤임 기믹 ----------
const FIRE_TRAIL_T = 4, FIRE_TRAIL_R = 0.95, FIRE_TRAIL_DMG = 0.05;
const LAVA_WARN = 3.2, LAVA_FLOOD = 4, LAVA_DMG = 0.1, LAVA_CD = 18, LAVA_R = 1.9, LAVA_AREA = 13;
const EMBER_AT = 150, EMBER_T = 15, EMBER_RISE = 1.4, EMBER_STUN = 5, FLAME_AT = [70, 30], FLAME_T = 8, FLAME_WARN = 1.6, FLAME_LEN = 13, FLAME_W = 1.1, FLAME_DMG = 0.12;
function burnPlayer(v) { if (ccImmune('status')) return; PS.status = { k: 'burn', t: 3, max: 3, v: v || 0.03, name: '화상' }; }
function msTick(dt) {
  if (G.fireTrail && G.fireTrail.length) {
    for (const f of G.fireTrail) f.t -= dt; G.fireTrail = G.fireTrail.filter(f => f.t > 0);
    G.trailCd = (G.trailCd || 0) - dt;
    if (!PS.dead && G.trailCd <= 0 && PS.dashT <= 0 && G.fireTrail.some(f => Math.hypot(f.x - PS.x, f.y - PS.y) < FIRE_TRAIL_R)) { G.trailCd = 0.5; trueHurt(P.d.maxHp * FIRE_TRAIL_DMG, '#ff8a2a'); burnPlayer(); addText(PS.x, PS.y - 0.9, '불길!', '#ff8a2a'); }
  }
  const L = G.lava;
  if (L) {
    L.t -= dt;
    if (L.ph === 'warn' && L.t <= 0) { L.ph = 'flood'; L.t = LAVA_FLOOD; L.tick = 0; sfx('eruption'); G.shake = Math.max(G.shake, 8); toast('🌋 용암이 차올랐다! 검은 섬 위에만 서라', 'warn', 2000); }
    else if (L.ph === 'flood') {
      L.tick -= dt;
      if (L.tick <= 0) { L.tick = 0.5; if (!PS.dead && Math.hypot(PS.x - L.cx, PS.y - L.cy) < LAVA_AREA && !L.safe.some(s => Math.hypot(PS.x - s[0], PS.y - s[1]) < LAVA_R)) { trueHurt(P.d.maxHp * LAVA_DMG, '#ff6a2a'); burnPlayer(0.04); addText(PS.x, PS.y - 0.9, '용암!', '#ff6a2a', true); } }
      if (L.t <= 0) { G.lava = null; toast('용암이 다시 가라앉는다…', 'good', 1600); }
    }
  }
  const F = G.flameLines;
  if (F) {
    F.t -= dt; if (F.warn > 0) F.warn -= dt; else F.a += F.spd * dt;
    F.cd = (F.cd || 0) - dt;
    if (F.warn <= 0 && !PS.dead && F.cd <= 0 && PS.dashT <= 0) {
      const rx = PS.x - F.cx, ry = PS.y - F.cy, r = Math.hypot(rx, ry);
      if (r < FLAME_LEN && r > 0.6) for (let i = 0; i < 3; i++) { const a = F.a + i * Math.PI * 2 / 3; const along = rx * Math.cos(a) + ry * Math.sin(a), perp = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); if (along > 0 && perp < FLAME_W / 2) { F.cd = 0.5; trueHurt(P.d.maxHp * FLAME_DMG, '#ff8a2a'); burnPlayer(0.04); addText(PS.x, PS.y - 0.9, '회전 불꽃!', '#ff8a2a', true); break; } }
    }
    if (F.t <= 0) G.flameLines = null;
  }
}
// 스바르트오름: 체력 50% 아래에서 18초마다 용암이 차오름 (3.2초 경고 동안 식은 검은 섬 3곳 표시)
function lavaCheck(m) {
  if (m.hp / m.maxHp >= 0.5 || G.lava) return false;
  m.lavaCd = (m.lavaCd == null ? 0 : m.lavaCd); if (m.lavaCd > G.time) return false;
  m.lavaCd = G.time + LAVA_CD;
  const c = AP(G.map.id, 'center') || [m.x, m.y]; const safe = [];
  for (let i = 0; i < 3; i++) { let best = null; for (let k = 0; k < 12; k++) { const q = randomFloor(G.map, c[0], c[1], 7); if (!best || safe.every(s => Math.hypot(s[0] - q[0], s[1] - q[1]) > 4)) { best = q; if (safe.every(s => Math.hypot(s[0] - q[0], s[1] - q[1]) > 4)) break; } } safe.push(best); }
  G.lava = { ph: 'warn', t: LAVA_WARN, cx: c[0], cy: c[1], safe };
  toast(faceTag(m.d.face) + '⚠ 굴이 흔들린다… 용암이 차오른다! 식은 검은 섬으로!', 'boss', 2600); sfx('warn'); sfx('lava_burst');
  return false;
}
// 레바테인: 150줄에 솟구쳐 무적 → 네 화로에 불씨 핵. 15초 안에 다 부수면 5초 기절(받는 피해 +50%), 못 부수면 최대 HP 60% + 남은 핵 하나당 10%
//          70줄 · 30줄에 회전하는 불꽃 줄기 3개 (8초)
function emberCheck(m) {
  const left = bossLines(m).left; m.flN = m.flN || 0;
  if (m.flN < FLAME_AT.length && left <= FLAME_AT[m.flN] && !G.flameLines && !m.ember) {
    m.flN++; const c = AP(G.map.id, 'center') || [m.x, m.y];
    G.flameLines = { cx: c[0], cy: c[1], a: Math.random() * 6.283, spd: (Math.random() < 0.5 ? -1 : 1) * 0.55, t: FLAME_T + FLAME_WARN, warn: FLAME_WARN };
    toast(faceTag(m.d.face) + '⚠ 레바테인이 바닥에 꽂히며 불꽃 줄기가 돌기 시작한다!', 'boss', 2400); sfx('sword_ring');
  }
  if (m.emberDone || left > EMBER_AT) return false;
  m.emberDone = true; m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 0; G.bossTarget = m;
  const c = AP(G.map.id, 'center') || [m.x, m.y];
  m.ember = { ph: 'rise', t: EMBER_RISE, cx: c[0], cy: c[1] };
  toast(faceTag(m.d.face) + '⚠ 레바테인이 하늘로 솟구친다! 네 화로에 불씨 핵이 맺힌다', 'boss', 2600); sfx('sword_ring');
  return true;
}
function updateEmber(m, dt) {
  const E = m.ember; E.t -= dt;
  if (E.ph === 'rise') {
    if (E.t > 0) return;
    m.hidden = true; m.x = -1000; m.y = -1000; E.ph = 'cores'; E.t = EMBER_T; E.cores = [];
    for (let i = 0; i < 4; i++) { const q = AP(G.map.id, 'pillar' + i); if (!q) continue; const dx = E.cx - q[0], dy = E.cy - q[1], l = Math.hypot(dx, dy) || 1; const c = spawnMob('embercore', q[0] + dx / l * 1.5, q[1] + dy / l * 1.5, null, false); c.summoned = true; E.cores.push(c); addPx('poof', c.x, c.y, { sc: 1.4 }); }
    sfx('lava_burst'); toast(`🔥 불씨 핵 ${E.cores.length}개! ${EMBER_T}초 안에 모두 부숴라`, 'warn', 2600); return;
  }
  if (E.ph === 'cores') {
    const left = E.cores.filter(c => !c.dead).length;
    if (left === 0) { emberLand(m, true); return; }
    if (E.t <= 0) {
      for (const c of E.cores) if (!c.dead) { c.dead = true; addPx('quake', c.x, c.y, { sc: 1.6 }); }
      if (!PS.dead) { trueHurt(P.d.maxHp * (0.6 + 0.1 * left), '#ff6a2a'); burnPlayer(0.04); addText(PS.x, PS.y - 0.9, '불씨 폭발!', '#ff6a2a', true); }
      G.shake = Math.max(G.shake, 12); sfx('eruption'); emberLand(m, false);
    }
  }
}
function emberLand(m, ok) {
  const E = m.ember; m.ember = null; m.hidden = false; m.x = E.cx; m.y = E.cy; m.patCd = 2;
  addFx({ k: 'ring', x: m.x, y: m.y, r: 3.5, col: '#ffb15a', max: 0.7 }); addPx('quake', m.x, m.y, { sc: 2 }); G.shake = Math.max(G.shake, 8); sfx('boom');
  if (ok) { m.stun = EMBER_STUN; m.vuln = EMBER_STUN; addText(m.x, m.y - 1.4, '불꽃이 꺼졌다!', '#ffd27a', true); toast(`✨ 불씨 핵을 모두 부쉈다! 레바테인이 땅에 박혀 꼼짝 못 한다 (${EMBER_STUN}초 · 받는 피해 +50%)`, 'good', 3000); }
  else toast(faceTag(m.d.face) + '레바테인이 불길을 두르고 다시 내려앉는다…', 'boss', 2200);
}
function coreKill() {
  const b = G.mobs.find(o => o.ember && o.ember.cores); if (!b) return;
  const left = b.ember.cores.filter(c => !c.dead).length; sfx('obsidian');
  if (left > 0) toast(`🔥 불씨 핵 ${4 - left} / 4`, 'good', 1200);
}
// ---------- v0.43 6막 니플헤임 기믹 ----------
// 무르크: 진짜를 때리면 3초 경직(받는 피해 +50%) · 분신이 모두 흩어짐 / 분신을 때리면 그 자리에서 안개 주먹 반격
function mistReveal(m) {
  m.mistOn = false; m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 3; m.vuln = 3;
  for (const o of G.mobs) if (o.d.mistclone && !o.dead) { o.dead = true; addPx('poof', o.x, o.y, { sc: 1.4 }); }
  addText(m.x, m.y - 1.6, '진짜다!', '#ffe27a', true); toast('🌫 진짜 무르크를 찾았다! 3초 경직 · 받는 피해 +50%', 'good', 2200); sfx('ice_shatter');
}
function mistCounter(c) {
  addPx('poof', c.x, c.y, { sc: 1.6 }); addText(c.x, c.y - 1.2, '가짜다!', '#b9c8ff', true); sfx('mist_shift');
  tele({ tk: 'red', shape: 'circle', x: PS.x, y: PS.y, r: 1.7, delay: 0.55, dmg: (c.atk || 280) * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.2 }); G.shake = Math.max(G.shake, 6); sfx('boom'); } });
}
// 흐베라: HP 90% 아래에서 16초마다 샘 3곳 중 하나로 숨어 회복(보라 장판). 그 샘 위에 서 있으면 회복이 멈추고, 2초 서 있으면 끌려 나와 2.5초 기절
//          HP 50% 아래에서는 9초마다 파랑 결빙 장판 (밟으면 동상 → 2초 뒤에도 동상이면 1.5초 빙결)
const SPRING_CD = 16, SPRING_T = 6, SPRING_R = 1.6, SPRING_HEAL = 0.015, SPRING_KICK = 2, SPRING_STUN = 2.5, FROSTTILE_CD = 9;
function springCheck(m) {
  const hp = m.hp / m.maxHp;
  if (hp < 0.5 && G.time > (m.frostCd || 0)) {
    m.frostCd = G.time + FROSTTILE_CD; const st = { k: 'slow', t: 2.2, v: 0.5, name: '동상' };
    for (let i = 0; i < 6; i++) { const q = i ? randomFloor(G.map, PS.x, PS.y, 5) : [PS.x, PS.y]; tele({ tk: 'blue', status: st, shape: 'circle', x: q[0], y: q[1], r: 1.4, delay: 1.3 + i * 0.1, dmg: m.atk * 1.2, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1 }); sfx('ice_shatter'); } }); }
    G.delayed.push({ t: 3.6, fn: () => { if (!PS.dead && PS.status && PS.status.name === '동상' && !ccImmune('status')) { PS.status = { k: 'root', t: 1.5, max: 1.5, v: 0, name: '빙결' }; addText(PS.x, PS.y - 0.9, '빙결!', '#7fb6ff', true); sfx('ice'); } } });
    toast(faceTag(m.d.face) + '⚠ 바닥이 얼어붙는다! 파란 장판을 피하라 (동상 → 빙결)', 'boss', 1800);
  }
  if (hp >= 0.9 || G.time < (m.springCd || 0)) return false;
  const sp = [0, 1, 2].map(i => AP(G.map.id, 'spring' + i)).filter(Boolean); if (!sp.length) return false;
  const i = Math.floor(Math.random() * sp.length);
  m.wind = 0; m.onWind = null; m.curPat = null; G.bossTarget = m; addPx('poof', m.x, m.y, { sc: 1.8 }); sfx('spring_surge');
  m.spring = { i, x: sp[i][0], y: sp[i][1], t: SPRING_T, stand: 0, healT: 0 }; m.hidden = true; m.x = sp[i][0]; m.y = sp[i][1];
  toast(faceTag(m.d.face) + '💧 흐베라가 샘 속으로 숨었다! 보라 장판(숨은 샘) 위에 서서 회복을 막아라', 'boss', 2600);
  return true;
}
function updateSpring(m, dt) {
  const S = m.spring; S.t -= dt;
  const on = !PS.dead && Math.hypot(PS.x - S.x, PS.y - S.y) < SPRING_R;
  if (on) { S.stand += dt; if (S.stand >= SPRING_KICK) { springOut(m, true); return; } }
  else { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * SPRING_HEAL * dt); S.healT -= dt; if (S.healT <= 0) { S.healT = 0.8; addText(S.x, S.y - 1.2, '+샘의 회복', '#8fe8ff'); } }
  if (S.t <= 0) springOut(m, false);
}
function springOut(m, ok) {
  m.spring = null; m.hidden = false; m.springCd = G.time + SPRING_CD; m.patCd = 1.5;
  addPx('poof', m.x, m.y, { sc: 1.8 }); sfx('spring_surge');
  if (ok) { m.stun = SPRING_STUN; m.vuln = SPRING_STUN; addText(m.x, m.y - 1.6, '끌려 나왔다!', '#ffe27a', true); toast(`💧 흐베라를 샘에서 끌어냈다! (${SPRING_STUN}초 기절 · 받는 피해 +50%)`, 'good', 2400); }
  else toast(faceTag(m.d.face) + '흐베라가 샘물을 두르고 다시 솟아오른다…', 'boss', 1800);
}
// 니드호그 「망각의 안개」: 160줄에 안개 속으로 사라짐 → 얼음 등불 4개 옆에 2초씩 서서 20초 안에 모두 켜면 5초 기절(받는 피해 +50%)
//   못 켜면 최대 HP 50% + 꺼진 등불 1개마다 10%. 안개 속(켜진 등불 곁 밖)에 있으면 2초마다 최대 HP 5% 서리 피해 · 시야가 좁아짐
//   70줄 · 30줄: 파랑 부채꼴 장판 뒤 서리 브레스(맞으면 2초 빙결)
const OBL_AT = 160, OBL_T = 20, OBL_RISE = 1.2, LAMP_T = 2, LAMP_R = 2.4, LAMP_CLEAR = 3.4, OBL_TICK = 2, OBL_DMG = 0.05, OBL_STUN = 5, NBREATH_AT = [70, 30];
function oblCheck(m) {
  const left = bossLines(m).left; m.brN = m.brN || 0;
  if (m.brN < NBREATH_AT.length && left <= NBREATH_AT[m.brN] && !m.obl) {
    m.brN++; const a0 = Math.atan2(PS.y - m.y, PS.x - m.x), st = { k: 'root', t: 2, v: 0, name: '빙결' };
    for (const k of [-0.44, -0.22, 0, 0.22, 0.44]) tele({ tk: 'blue', status: st, shape: 'line', x: m.x, y: m.y, a: a0 + k, len: 12, w: 1.7, delay: 1.8, dmg: m.atk * 1.8 });
    m.curPat = 'breath'; m.wind = 1.8; m.onWind = () => { sfx('frost_breath'); addFx({ k: 'ring', x: m.x, y: m.y, r: 4, col: '#b9a8ff', max: 0.6 }); };
    toast(faceTag(m.d.face) + '⚠ 니드호그가 숨을 들이마신다… 파란 부채꼴 밖으로! (서리 브레스 · 빙결)', 'boss', 2200); sfx('dragon_roar_deep');
    return true;
  }
  if (m.oblDone || left > OBL_AT) return false;
  m.oblDone = true; m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 0; G.bossTarget = m;
  const c = AP(G.map.id, 'center') || [m.x, m.y];
  m.obl = { ph: 'rise', t: OBL_RISE, cx: c[0], cy: c[1] };
  toast(faceTag(m.d.face) + '⚠ 니드호그가 「망각의 안개」를 토해 낸다! 얼음 등불 4개를 켜라', 'boss', 2800); sfx('dragon_roar_deep'); sfx('mist_shift');
  return true;
}
function updateObl(m, dt) {
  const O = m.obl; O.t -= dt;
  if (O.ph === 'rise') {
    if (O.t > 0) return;
    m.hidden = true; O.ph = 'fog'; O.t = OBL_T; O.tick = OBL_TICK;
    O.lamps = [0, 1, 2, 3].map(i => AP(G.map.id, 'lamp' + i)).filter(Boolean).map(q => ({ x: q[0], y: q[1], p: 0, lit: false }));
    G.fog = O; toast(`🌫 안개가 결투장을 덮었다! ${OBL_T}초 안에 얼음 등불 ${O.lamps.length}개 옆에 ${LAMP_T}초씩 서 있자`, 'warn', 2800); return;
  }
  if (O.ph !== 'fog') return;
  for (const L of O.lamps) {
    if (L.lit) continue;
    if (!PS.dead && Math.hypot(PS.x - L.x, PS.y - L.y) < LAMP_R) { L.p += dt; if (L.p >= LAMP_T) { L.lit = true; sfx('lantern_light'); addText(L.x, L.y - 1.2, '등불이 켜졌다!', '#9fe3ff', true); toast(`🏮 얼음 등불 ${O.lamps.filter(q => q.lit).length} / ${O.lamps.length}`, 'good', 1200); } }
    else L.p = Math.max(0, L.p - dt * 0.5);
  }
  if (O.lamps.every(q => q.lit)) { oblLand(m, true); return; }
  if (O.t <= 0) {
    const left = O.lamps.filter(q => !q.lit).length;
    if (!PS.dead) { trueHurt(P.d.maxHp * (0.5 + 0.1 * left), '#b9a8ff'); addText(PS.x, PS.y - 0.9, '망각!', '#b9a8ff', true); }
    G.shake = Math.max(G.shake, 12); sfx('ice_shatter'); oblLand(m, false);
  }
}
function oblLand(m, ok) {
  const O = m.obl; m.obl = null; G.fog = null; m.hidden = false; m.x = O.cx; m.y = O.cy; m.patCd = 2;
  addFx({ k: 'ring', x: m.x, y: m.y, r: 3.8, col: '#b9a8ff', max: 0.7 }); addPx('quake', m.x, m.y, { sc: 2 }); G.shake = Math.max(G.shake, 8); sfx('dragon_roar_deep');
  if (ok) { m.stun = OBL_STUN; m.vuln = OBL_STUN; addText(m.x, m.y - 1.6, '안개가 걷혔다!', '#9fe3ff', true); toast(`✨ 얼음 등불이 모두 켜졌다! 안개가 걷히고 니드호그가 휘청인다 (${OBL_STUN}초 · 받는 피해 +50%)`, 'good', 3000); }
  else toast(faceTag(m.d.face) + '니드호그가 안개 속에서 다시 모습을 드러낸다…', 'boss', 2200);
}
function nfTick(dt) {
  const O = G.fog; if (!O || O.ph !== 'fog' || PS.dead) return;
  O.tick -= dt; if (O.tick > 0) return; O.tick = OBL_TICK;
  if (O.lamps.some(L => L.lit && Math.hypot(PS.x - L.x, PS.y - L.y) < LAMP_CLEAR)) return;
  trueHurt(P.d.maxHp * OBL_DMG, '#b9c8ff'); addText(PS.x, PS.y - 0.9, '서리 안개!', '#b9c8ff');
}
// ---------- v0.49 종막 헬헤임 기믹 ----------
// 가름: 쇠말뚝(stake)에 사슬로 묶임 — 보라 고리(CHAIN_R) 밖으로 끌려 나오면 사슬에 걸려 3초 경직(받는 피해 +50%) 후 고리 안으로 끌려감.
//       경직 뒤 CHAIN_CD 동안은 고리 밖으로 못 나옴. HP 50% 아래에서 12초마다 「피의 울부짖음」(빨강 장판 6개)
const CHAIN_R = 11, CHAIN_STUN = 3, CHAIN_CD = 9, HOWL_CD = 12;
// 흐림: 손톱 더미 3곳(보라) — 더미마다 8초마다 선원 1명(최대 6명). 더미를 부수면 그 더미는 멈춤. 「닻 내리찍기」 = 노랑(에어본)
const PILE_SUMMON = 8, PILE_CAP = 6;
// 헬의 그림자: 금빛 빛줄기 4곳(light0~3) 안에 서 있을 때만 제대로 피해(밖에서는 90% 감소). 주인공 직업 공격을 흉내(mimic)
const LIGHT_R = 2.6, SHADOW_CUT = 0.1;
// 요르문간드: 섬 둘레 6곳(head0~5) 중 한 곳으로 머리(2초 전 보라 표시) · 「독 해일」 파랑 부채꼴(중독) · HP 30% 아래 바깥 고리가 독
const HEAD_WARN = 2, SERPENT_RING_AT = 0.3, SERPENT_SAFE = 8, SERPENT_DMG = 0.04;
// 헬 「삶과 죽음의 저울」: 15초마다 「삶」(검은 쪽 위험) · 「죽음」(금빛 쪽 위험) 3초 경고 → 최대 HP 55%. 200줄에서 헬(분노)로 변신,
//   100줄 · 40줄 「망자의 심판」: 화로 8개 중 4개가 켜짐 → 6초 뒤 켜진 화로 곁(BRAZ_R)이 아니면 최대 HP 80%
const SCALE_CD = 15, SCALE_WARN = 3, SCALE_DMG = 0.55, WRATH_AT = 200, HJUDGE_AT = [100, 40], HJUDGE_T = 6, BRAZ_R = 3, HJUDGE_DMG = 0.8;
function hlCheck(m) {
  const g = m.d.gimmick;
  if (g === 'chain') return chainCheck(m);
  if (g === 'piles') return pileCheck(m);
  if (g === 'serpent') return serpentCheck(m);
  if (g === 'scale') return scaleCheck(m);
  return false;
}
function chainCheck(m) {
  const s = AP(G.map.id, 'stake'); if (!s) return false;
  const dx = m.x - s[0], dy = m.y - s[1], d = Math.hypot(dx, dy);
  if (d > CHAIN_R) {
    const k = (CHAIN_R - 0.6) / d;
    if (G.time >= (m.chainCd || 0)) {
      m.chainCd = G.time + CHAIN_STUN + CHAIN_CD; m.stun = CHAIN_STUN; m.vuln = CHAIN_STUN; m.wind = 0; m.onWind = null; m.curPat = null; m.cStop = true;
      G.shake = Math.max(G.shake, 9); sfx('chain_heavy'); addText(m.x, m.y - 1.4, '사슬에 걸렸다!', '#d9a8ff', true);
      toast(`⛓ 가름이 사슬 끝에 걸려 넘어졌다! (${CHAIN_STUN}초 경직 · 받는 피해 +50%)`, 'good', 2400);
      G.delayed.push({ t: CHAIN_STUN, fn: () => { if (m.dead) return; m.x = s[0] + dx * k; m.y = s[1] + dy * k; addPx('poof', m.x, m.y, { sc: 1.4 }); sfx('chain_heavy'); } });
      return true;
    }
    m.x = s[0] + dx * k; m.y = s[1] + dy * k;   // 경직 뒤 잠깐은 사슬이 팽팽해 고리 밖으로 못 나옴
  }
  if (m.hp / m.maxHp < 0.5 && G.time >= (m.howlCd || 0)) {
    m.howlCd = G.time + HOWL_CD; sfx('hound_howl');
    for (let i = 0; i < 6; i++) { const q = i ? randomFloor(G.map, PS.x, PS.y, 5) : [PS.x, PS.y]; tele({ tk: 'red', shape: 'circle', x: q[0], y: q[1], r: 1.8, delay: 1.2 + i * 0.12, dmg: m.atk * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.1 }); G.shake = Math.max(G.shake, 5); sfx('boom'); } }); }
    toast('🐺 가름의 「피의 울부짖음」! 빨간 장판을 피하라', 'boss', 1800);
  }
  return false;
}
function pileCheck(m) {
  if (!m.piles) {
    m.piles = [0, 1, 2].map(i => AP(G.map.id, 'pile' + i)).filter(Boolean).map(q => { const c = spawnMob('nailpile', q[0], q[1], null, false); c.summoned = true; c.pileT = PILE_SUMMON * (0.5 + Math.random() * 0.5); return c; });
    toast('⚓ 손톱 더미에서 선원들이 기어 나온다! 보라색 더미를 부숴라', 'boss', 2600); sfx('ship_creak');
  }
  return false;
}
function pileTick(dt) {
  const b = G.mobs.find(o => o.piles && !o.dead); if (!b) return;
  for (const p of b.piles) {
    if (p.dead) continue; p.pileT -= dt; if (p.pileT > 0) continue; p.pileT = PILE_SUMMON;
    if (G.mobs.filter(o => o.type === 'nailcrew' && o.summoned && !o.dead).length >= PILE_CAP) continue;
    const [x, y] = randomFloor(G.map, p.x, p.y, 1.8); const c = spawnMob('nailcrew', x, y, null, false); c.aggro = true; c.summoned = true; addPx('poof', x, y, { sc: 1.3 }); sfx('ship_creak');
  }
}
function pileKill() { const b = G.mobs.find(o => o.piles); if (!b) return; const left = b.piles.filter(p => !p.dead).length; sfx('obsidian'); toast(left ? `⚓ 손톱 더미 ${3 - left} / 3 부숨` : '⚓ 손톱 더미를 모두 부쉈다! 더 이상 선원이 오지 않는다', 'good', 1800); }
function inLight(x, y) { for (let i = 0; i < 4; i++) { const q = AP(G.map.id, 'light' + i); if (q && Math.hypot(q[0] - x, q[1] - y) < LIGHT_R) return true; } return false; }
function serpentCheck(m) {
  if (!G.hl && m.hp / m.maxHp < SERPENT_RING_AT) {
    const c = AP(G.map.id, 'center') || [m.x, m.y];
    G.hl = { k: 'ring', cx: c[0], cy: c[1], r: SERPENT_SAFE, tick: 1 };
    toast(faceTag(m.d.face) + '☠ 해자의 독이 섬 가장자리로 넘쳐 오른다! 가운데로 모여라', 'boss', 2800); sfx('poison_wave');
  }
  return false;
}
function scaleCheck(m) {
  const L = bossLines(m).left;
  if (!m.wrath && L <= WRATH_AT) {   // 헬 → 헬(분노)
    m.wrath = true; m.d = loopMon('helwrath'); m.atk = Math.round(m.atk * 1.15); m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 2; m.patCd = 2.5;
    addFx({ k: 'ring', x: m.x, y: m.y, r: 5, col: '#ff4d4d', max: 1 }); addPx('quake', m.x, m.y, { sc: 2.2 }); G.shake = Math.max(G.shake, 14); sfx('bone_hand'); sfx('roar');
    toast(faceTag('hel_2') + '헬: "그만. 이번만큼은… 진심으로 상대해 주지." — 헬이 분노했다!', 'boss', 4000);
    return true;
  }
  m.hjN = m.hjN || 0;
  if (m.wrath && m.hjN < HJUDGE_AT.length && L <= HJUDGE_AT[m.hjN] && !m.hjudg) {
    m.hjN++; const all = []; const cc = AP(G.map.id, 'center') || [m.x, m.y]; for (let i = 0; i < 8; i++) { let q = AP(G.map.id, 'brazier' + i); if (!q) continue; q = [q[0], q[1]]; for (let k = 0; k < 40 && G.map.isBlocked(q[0], q[1]); k++) { const d = Math.hypot(cc[0] - q[0], cc[1] - q[1]) || 1; q[0] += (cc[0] - q[0]) / d * 0.25; q[1] += (cc[1] - q[1]) / d * 0.25; } const d = Math.hypot(cc[0] - q[0], cc[1] - q[1]) || 1; q[0] += (cc[0] - q[0]) / d * 1.2; q[1] += (cc[1] - q[1]) / d * 1.2; all.push(q); }   // 화로 곁 바닥(홀 안쪽)이 안전 지점
    all.sort(() => Math.random() - 0.5); m.hjudg = { t: HJUDGE_T, max: HJUDGE_T, lit: all.slice(0, 4), dark: all.slice(4) };
    m.wind = 0; m.onWind = null; m.curPat = null; G.bossTarget = m; G.scale = null;
    toast(faceTag('hel_2') + '⚠ 「망자의 심판」! 켜진 화로 4개 중 하나 곁으로 피하라', 'boss', 2800); sfx('judgment_bell');
    return true;
  }
  if (m.scaleCd == null) m.scaleCd = G.time + 6;
  if (!G.scale && !m.hjudg && G.time >= m.scaleCd) {
    m.scaleCd = G.time + SCALE_CD; const life = Math.random() < 0.5;
    const c = AP(G.map.id, 'center') || [m.x, m.y];
    G.scale = { life, t: SCALE_WARN, max: SCALE_WARN, cx: c[0], cy: c[1] };
    toast(faceTag(m.d.face) + (life ? '⚖ 헬: "삶!" — <b>검은 쪽</b>이 무너진다! 금빛 쪽으로' : '⚖ 헬: "죽음!" — <b>금빛 쪽</b>이 무너진다! 검은 쪽으로'), 'boss', 2600); sfx('judgment_bell');
  }
  return false;
}
// 금빛(삶) = 화면 왼쪽 반 (x - y < 중심), 검은(죽음) = 오른쪽 반
function onGold(S, x, y) { return (x - y) < (S.cx - S.cy); }
function updateHJudg(m, dt) {
  const J = m.hjudg; J.t -= dt; if (J.t > 0) return;
  m.hjudg = null; m.patCd = 1.5; G.shake = Math.max(G.shake, 12); sfx('boom'); sfx('bone_hand');
  if (!PS.dead && !J.lit.some(q => Math.hypot(q[0] - PS.x, q[1] - PS.y) < BRAZ_R)) { trueHurt(P.d.maxHp * HJUDGE_DMG, '#ff4d4d'); addText(PS.x, PS.y - 0.9, '망자의 심판!', '#ff6a6a', true); }
  else if (!PS.dead) addText(PS.x, PS.y - 0.9, '영혼불이 지켜 줬다!', '#9ff0ff', true);
}
function hlTick(dt) {
  pileTick(dt);
  const S = G.scale;
  if (S) { S.t -= dt; if (S.t <= 0) { G.scale = null; G.shake = Math.max(G.shake, 10); sfx('boom');
    if (!PS.dead && onGold(S, PS.x, PS.y) !== S.life) { trueHurt(P.d.maxHp * SCALE_DMG, S.life ? '#ffd84d' : '#b26bff'); addText(PS.x, PS.y - 0.9, S.life ? '삶의 무게!' : '죽음의 무게!', '#ffe27a', true); }
    else if (!PS.dead) addText(PS.x, PS.y - 0.9, '저울을 피했다!', '#b0ffb0', true); } }
  const H = G.hl;
  if (H && H.k === 'ring' && !PS.dead) { H.tick -= dt; if (H.tick <= 0) { H.tick = 1; if (Math.hypot(PS.x - H.cx, PS.y - H.cy) > H.r) { trueHurt(P.d.maxHp * SERPENT_DMG, '#8be04a'); if (!ccImmune('status')) PS.status = { k: 'poison', t: 3, max: 3, v: 0.02, name: '중독' }; addText(PS.x, PS.y - 0.9, '독의 해자!', '#8be04a'); } } }
  if (H && !G.mobs.some(o => o.d.gimmick === 'serpent' && !o.dead)) G.hl = null;
  if (S && !G.mobs.some(o => o.d.gimmick === 'scale' && !o.dead)) G.scale = null;
}
function hlPattern(m, p, ang) {
  const A = m.atk, boomFx = (t) => { addFx({ k: 'quake', x: t.x, y: t.y, r: t.r, max: 0.45 }); addPx('quake', t.x, t.y, { sc: Math.min(1.8, 0.6 + t.r * 0.35) }); G.shake = 6; sfx('boom'); };
  if (p === 'anchor') {   // 흐림 「닻 내리찍기」: 노랑(에어본)
    tele({ tk: 'yellow', shape: 'circle', x: PS.x, y: PS.y, r: 3, delay: 1.2, dmg: A * 2.0, onHit: (t) => { boomFx(t); sfx('anchor_slam'); G.shake = 9; } });
    m.wind = 1.2; m.onWind = () => {}; return true;
  }
  if (p === 'mimic') {   // 헬의 그림자: 주인공 무기를 흉내
    const w = (P.equip.weapon || {}).wtype, mag = CLASSES[P.cls].type === 'mag';
    sfx('shadow_mimic'); toast(`🌑 헬의 그림자가 너의 「${CLASSES[P.cls].name}」 기술을 흉내 낸다!`, 'boss', 1600);
    if (w === 'bow') { m.wind = 0.7; m.onWind = () => { const a0 = Math.atan2(PS.y - m.y, PS.x - m.x); for (let i = 0; i < 7; i++) orbShot(m, a0 + (i - 3) * 0.16, 9, '#ffd84d', 1.2); sfx('bow'); }; }
    else if (mag || w === 'staff') { for (let i = 0; i < 4; i++) { const q = i ? randomFloor(G.map, PS.x, PS.y, 3.5) : [PS.x, PS.y]; tele({ tk: 'red', shape: 'circle', x: q[0], y: q[1], r: 1.8, delay: 1.0 + i * 0.15, dmg: A * 1.7, onHit: boomFx }); } m.wind = 1.0; m.onWind = () => {}; }
    else { const len = 10; tele({ tk: 'red', shape: 'line', x: m.x, y: m.y, a: ang, len, w: 1.8, delay: 0.85, dmg: A * 1.9 }); m.wind = 0.85; m.onWind = () => { for (let i = 0; i < 40; i++) G.delayed.push({ t: i * 0.008, fn: () => tryMove(m, Math.cos(ang) * len / 40, Math.sin(ang) * len / 40, mobRadius(m) * 0.6) }); sfx('dash'); }; }
    return true;
  }
  if (p === 'emerge') {   // 요르문간드: 섬 둘레 6곳 중 한 곳으로 머리 — 2초 전 보라 표시
    const hs = [0, 1, 2, 3, 4, 5].map(i => AP(G.map.id, 'head' + i)).filter(Boolean); if (!hs.length) return false;
    hs.sort((a, b) => Math.hypot(a[0] - PS.x, a[1] - PS.y) - Math.hypot(b[0] - PS.x, b[1] - PS.y));
    const h = Math.random() < 0.7 ? hs[0] : hs[1 + Math.floor(Math.random() * (hs.length - 1))] || hs[0];
    addPx('poof', m.x, m.y, { sc: 2 }); sfx('serpent_hiss'); m.hidden = true; m.wind = HEAD_WARN + 0.1; m.onWind = () => {};
    tele({ tk: 'gimmick', shape: 'circle', x: h[0], y: h[1], r: 3, delay: HEAD_WARN, dmg: A * 2.1, onHit: (q) => { m.hidden = false; m.x = q.x; m.y = q.y; addPx('quake', q.x, q.y, { sc: 2 }); G.shake = Math.max(G.shake, 10); sfx('serpent_hiss'); sfx('boom'); } });
    G.delayed.push({ t: HEAD_WARN + 0.4, fn: () => { if (m.hidden && !m.dead) { m.hidden = false; m.x = h[0]; m.y = h[1]; } } });
    toast('🐍 요르문간드가 독 속으로 잠겼다… 보라 표시에서 머리가 솟는다!', 'warn', 1600); return true;
  }
  if (p === 'poisonwave') {   // 「독 해일」: 파랑 부채꼴(중독)
    tele({ tk: 'blue', status: m.d.status, shape: 'cone', x: m.x, y: m.y, a: ang, len: 12, arc: 1.4, delay: 1.4, dmg: A * 1.7 });
    m.wind = 1.4; m.onWind = () => { sfx('poison_wave'); G.shake = Math.max(G.shake, 6); }; return true;
  }
  if (p === 'hands') {   // 헬(분노) 「망자의 손」: 빨강 · 노랑 장판
    for (let i = 0; i < 7; i++) { const q = i ? randomFloor(G.map, PS.x, PS.y, 5) : [PS.x, PS.y]; tele({ tk: i % 2 ? 'yellow' : 'red', shape: 'circle', x: q[0], y: q[1], r: 1.7, delay: 1.1 + i * 0.12, dmg: A * 1.8, onHit: (t) => { addPx('quake', t.x, t.y, { sc: 1.1 }); sfx('bone_hand'); G.shake = Math.max(G.shake, 5); } }); }
    m.wind = 1.1; m.onWind = () => {}; return true;
  }
  return false;
}
function coneHit(t, x, y) { const rx = x - t.x, ry = y - t.y, d = Math.hypot(rx, ry); if (d > t.len) return false; if (d < 0.6) return true; let da = Math.atan2(ry, rx) - t.a; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) <= t.arc / 2; }
// 헬을 쓰러뜨리면 엔딩: 이야기 → 무너지는 비프로스트(라그나로크) → 노말 1회차 클리어 → 서막의 아침
function startEnding() {
  if (G.ending) return;
  if (!G.running || PS.dead || UI.modal) { setTimeout(startEnding, 1500); return; }   // 쓰러졌거나 창이 떠 있으면 잠시 뒤 다시
  G.ending = { ph: 'story' };
  UI.endingStory();
}
function endingToBifrost() {
  G.ending = { ph: 'bifrost', t: 0 }; G.storyBgm = 'ragnarok';
  loadMap('bifrost'); G.shake = 10; sfx('thread_unravel');
  const lines = ['🌈 하늘이 갈라지며 헤르모드의 뿔나팔 소리가 울린다 — 라그나로크.', '🌈 비프로스트가 끝에서부터 금빛 실로 풀려 나간다…', '🌈 다리 끝, 운명의 베틀이 보인다. 앞으로 걸어가자.'];
  lines.forEach((l, i) => setTimeout(() => { if (G.ending && G.ending.ph === 'bifrost') toast(l, 'boss', 3600); }, 800 + i * 3800));
}
function endingTick(dt) {
  if (!G.ending && G.map && G.map.id === 'bifrost' && questActive('g6')) { G.ending = { ph: 'bifrost', t: 0 }; G.storyBgm = 'ragnarok'; }   // 엔딩 도중 저장 · 다시 불러오기
  const E = G.ending; if (!E || E.ph !== 'bifrost' || !G.map || G.map.id !== 'bifrost') return;
  E.t += dt; if (Math.random() < dt * 3) { const [x, y] = randomFloor(G.map, PS.x, PS.y, 7); addPx('poof', x, y, { sc: 0.8 }); }
  const e = AP('bifrost', 'end');
  if ((e && Math.hypot(PS.x - e[0], PS.y - e[1]) < 2.5) || E.t > 40) { E.ph = 'clear'; G.storyBgm = 'ending'; sfx('thread_unravel'); if (questActive('g6')) completeQuest('g6'); else loopClear(); saveGame(); setTimeout(() => UI.showFinalClear(), 600); }
}
function loopClear() {   // v0.50 회차 종막 클리어
  if (P.mode === 'hard') { P.flags.hardClear = true; if (!P.flags.emb_loop_hard) { P.flags.emb_loop_hard = true; const it = makeLoopEmblem('되감기를 거스른 자', 180); if (!addEquip(it)) dropAt(PS.x, PS.y, { kind: 'item', item: it }); } }   // v0.51: 가방이 차면 바닥에
  else { P.flags.normalClear = true; unlockLoop(1); }
}
function endingRewind() {
  G.ending = null; G.storyBgm = null; jingle('rewind');
  loadMap('town'); toast('🌅 …눈을 뜨니 새싹 마을의 그 아침이다. 촌장 호빈이 똑같은 얼굴로 기다리고 있다.', 'good', 5000);
}
function summon(m, types) { for (const t of types) { const [x, y] = randomFloor(G.map, m.x, m.y, 3); const s = spawnMob(t, x, y, null, false); s.aggro = true; s.summoned = true; addFx({ k: 'poof', x, y, col: '#c8ffb0', s: 1, max: 0.5 }); } }

// ---------- v0.40 힐디스빈: 돌진하다 그루터기 · 뿌리 기둥에 부딪히면 기절 ----------
const BOAR_STUN = 3, BOAR_HIT = 1.3;
function boarStun(m, q) {
  m.cStop = true; m.stun = BOAR_STUN; m.vuln = BOAR_STUN; m.wind = 0; m.onWind = null; G.shake = Math.max(G.shake, 10);
  sfx('boar_stun'); addPx('quake', (q[0] + m.x) / 2, (q[1] + m.y) / 2, { sc: 1.6 }); addText(m.x, m.y - 1.2, '기절!', '#ffe27a', true);
  toast('💥 힐디스빈이 기둥에 머리를 박고 기절했다! (3초 · 받는 피해 +50%)', 'good', 2500);
}
// ---------- v0.40 쌍둥이 마녀: 10초 안에 둘 다 쓰러뜨려야 함. 아니면 먼저 쓰러진 쪽이 HP 50%로 되살아남 ----------
const TWIN_T = 10;
function twinKill(mob) {
  const d = mob.d; const other = G.mobs.find(o => o.type === d.twin && !o.dead);
  if (other) { G.twinT = { type: mob.type, t: TWIN_T, x: mob.x, y: mob.y, warned: false }; toast(`⚠ ${d.name} 쓰러짐! ${TWIN_T}초 안에 ${other.d.name}도 쓰러뜨려라`, 'warn', 3000); sfx('warn'); }
  else { G.twinT = null; questKill('twinwitch'); toast('★ 쌍둥이 마녀를 함께 쓰러뜨렸다!', 'boss', 3000); }
}
function twinTick(m, dt) {
  const T = G.twinT; T.t -= dt;
  if (T.t <= 3 && !T.warned) { T.warned = true; sfx('warn'); }
  if (T.t > 0) return;
  G.twinT = null; const r = spawnMob(T.type, T.x, T.y, null, false); r.unique = true; r.revived = true; r.aggro = true; r.hp = Math.round(r.maxHp * 0.5);
  addPx('poof', T.x, T.y, { sc: 1.8 }); addFx({ k: 'ring', x: T.x, y: T.y, r: 4, col: m.d.glow || '#fff', max: 0.8 }); sfx('revive'); setTimeout(() => sfx('witch_laugh'), 400);
  toast(`☠ ${m.d.name}이(가) ${MONSTERS[T.type].name}을(를) 되살렸다! (HP 50%)`, 'warn', 3200);
}
// ---------- v0.40 발키리의 환영: 둘 다 잡으면 브륀힐드가 4초 멈춤 ----------
function phantomKill() {
  if (G.mobs.some(o => o.d.phantom && !o.dead)) return;
  const b = G.mobs.find(o => o.type === 'brynhild' && !o.dead); if (!b || b.judg) return;
  b.stun = 4; b.vuln = 4; b.wind = 0; b.onWind = null; addText(b.x, b.y - 1.4, '멈칫!', '#ffe9a8', true);
  toast(faceTag(b.d.face) + '브륀힐드: "자매들이… 흩어졌다…" (4초 멈춤 · 받는 피해 +50%)', 'good', 3000);
}
// ---------- v0.40 브륀힐드 「발키리의 심판」: 140줄에 한 번 ----------
// 하늘로 솟구쳐 무적 → 금빛 원의 8조각 중 4조각이 빛나고(1.8초) 창이 떨어짐. 3번 되풀이, 맞으면 최대 HP 40%
// 조각은 화면에 보이는 원(가로 반지름 JUDG_RX, 세로 JUDG_RY 화면 px)을 단위 원으로 펴서 45도씩 나눔
const JUDG_AT = 140, JUDG_RX = 800, JUDG_RY = 425, JUDG_WARN = 1.8, JUDG_DMG = 0.4, JUDG_WAVES = 3, JUDG_RISE = 1.4, JUDG_LAND = 1.0;
function judgSeg(cx, cy, x, y) { const [a, b] = iso(x, y), [c, d] = iso(cx, cy); const ang = Math.atan2((b - d) / JUDG_RY, (a - c) / JUDG_RX); return Math.floor(((ang + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8; }
function judgWorld(J, s, r) { const a = (s + 0.5) * Math.PI / 4, du = Math.cos(a) * r * JUDG_RX, dv = Math.sin(a) * r * JUDG_RY; return [J.cx + (du / HW + dv / HH) / 2, J.cy + (dv / HH - du / HW) / 2]; }
function judgCheck(m) {
  if (m.judgDone || bossLines(m).left > JUDG_AT) return false;
  m.judgDone = true; m.wind = 0; m.onWind = null; m.curPat = null; m.stun = 0; G.bossTarget = m;
  const c = AP(G.map.id, 'center') || [m.x, m.y];
  m.judg = { ph: 'rise', t: JUDG_RISE, cx: c[0], cy: c[1], wave: 0, segs: [], hitSegs: [], boom: 0 };
  toast(faceTag(m.d.face) + '⚠ 브륀힐드가 날개를 펼치고 하늘로 솟구친다! 「발키리의 심판」', 'boss', 2600); sfx('wings');
  return true;
}
function judgPick(J) { const a = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5); J.segs = a.slice(0, 4); J.ph = 'warn'; J.t = JUDG_WARN; sfx('warn'); toast(`⚠ 보라 조각에서 벗어나라! (${J.wave + 1} / ${JUDG_WAVES})`, 'warn', 1600); }
function updateJudg(m, dt) {
  const J = m.judg; J.t -= dt; if (J.boom > 0) J.boom -= dt;
  if (J.ph === 'rise') { if (J.t <= 0) { m.hidden = true; m.x = -1000; m.y = -1000; judgPick(J); } return; }
  if (J.ph === 'warn') { if (J.t <= 0) { J.ph = 'fall'; J.t = 0.35; sfx('spear_fall'); } return; }
  if (J.ph === 'fall') {
    if (J.t > 0) return;
    G.shake = Math.max(G.shake, 8); sfx('boom'); J.boom = 0.6; J.hitSegs = J.segs;
    for (const s of J.segs) for (const r of [0.35, 0.75]) { const [x, y] = judgWorld(J, s, r); addPx('quake', x, y, { sc: 1.3 }); }
    if (!PS.dead && J.segs.includes(judgSeg(J.cx, J.cy, PS.x, PS.y))) { trueHurt(P.d.maxHp * JUDG_DMG, '#ffe27a'); addText(PS.x, PS.y - 0.9, '심판의 창!', '#ffe27a', true); }
    J.wave++; if (J.wave >= JUDG_WAVES) { J.ph = 'land'; J.t = JUDG_LAND; m.hidden = false; m.x = J.cx; m.y = J.cy; } else { J.ph = 'gap'; J.t = 0.7; }
    return;
  }
  if (J.ph === 'gap') { if (J.t <= 0) judgPick(J); return; }
  if (J.ph === 'land' && J.t <= 0 && J.boom <= 0) { m.judg = null; m.patCd = 2; addFx({ k: 'ring', x: m.x, y: m.y, r: 3, col: '#ffe9a8', max: 0.6 }); G.shake = 6; toast(faceTag(m.d.face) + '브륀힐드: "…피했나. 실 없는 자여."', 'boss', 2200); }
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
  for (const id in P.buffs) if (P.buffs[id].aura) { P.mp -= (P.d.maxMp * 0.006 + 0.5) * dt; if (P.mp <= 0) { P.mp = 0; delete P.buffs[id]; bchg = true; toast(`${SKILLS[id].icon} MP가 바닥나 ${SKILLS[id].name}가 꺼졌습니다`, 'warn'); } }
  const hd = buffSum('hpDrain'); if (hd && !PS.dead) P.hp = Math.max(1, P.hp - P.d.maxHp * hd * dt);
  updateGuard(dt); if (PS.guardT > 0) PS.guardT -= dt; if (PS.counterT > 0) PS.counterT -= dt; if (PS.blockFx > 0) PS.blockFx -= dt;
  if (PS.vowT > 0) { PS.vowT -= dt; if (PS.vowT <= 0) bchg = true; }
  if (bchg) recalc();
  for (const k in PS.cds) if (PS.cds[k] > 0) PS.cds[k] -= dt;
  if (PS.dashCd > 0) PS.dashCd -= dt;
  if (PS.dashT > 0) { // 대쉬 이동
    const step = Math.min(dt, PS.dashT); PS.dashT -= dt; const n = Math.max(1, Math.ceil(Math.hypot(PS.dashVx, PS.dashVy) * step / 0.15));
    for (let i = 0; i < n; i++) tryMove(PS, PS.dashVx * step / n, PS.dashVy * step / n, PLAYER_R);
    if (PS.dashT <= 0) { PS.dashT = 0; if (PS.dashFrom) addFx({ k: 'trail', x1: PS.dashFrom.x, y1: PS.dashFrom.y, x2: PS.x, y2: PS.y, col: '#bff3ff', max: 0.3 }); PS.dashFrom = null; }
  }
  updateCC(dt);
  if (PS.potCd > 0) PS.potCd -= dt; if (PS.atkT > 0) PS.atkT -= dt; if (PS.swing > 0) PS.swing -= dt; if (PS.hurtT > 0) PS.hurtT -= dt;
  // 재생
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
        wx = dx / l; wy = dy / l;
      }
    }
    PS.moving = !!(wx || wy);
    PS.running = PS.moving && !!(K.ShiftLeft || K.ShiftRight);
    if (PS.moving) {
      let sp = 4.2 * (1 + P.d.mspd) * (PS.running ? 1.6 : 1) * (PS.swing > 0 ? 0.6 : 1) * (PS.status ? (PS.status.k === 'root' ? 0 : PS.status.k === 'slow' ? 1 - PS.status.v : 1) : 1) * dt;
      if (PS.target && PS.target.path && PS.target.path.length <= 1) sp = Math.min(sp, Math.hypot(PS.target.x - PS.x, PS.target.y - PS.y));
      const ox = PS.x, oy = PS.y; tryMove(PS, wx * sp, wy * sp, PLAYER_R, true);
      const moved = Math.hypot(PS.x - ox, PS.y - oy);
      if (PS.target) { if (moved < sp * 0.15) { PS.stuckT += dt; if (PS.stuckT > 0.5) { PS.target.retry = (PS.target.retry || 0) + 1; if (PS.target.retry <= 2) { PS.target.path = null; PS._lastPathT = null; PS.stuckT = 0; } else PS.target = null; } } else PS.stuckT = 0; } // 벽에 막히면 멈춤
      PS.walk += moved * (PS.running ? 2.2 : 2.6); PS.animT = (PS.animT || 0) + dt * (1 + P.d.mspd);
      if (PS.atkT <= 0 && !Input.down) PS.face = Math.atan2(wy, wx);
    }
    if (Input.down && PS.atkT <= 0 && !Input.overNpc) basicAttack();
  } else PS.moving = false;
  stepSync(PS.moving);
  // 포탈
  let onPortal = null; for (const p of G.map.portals) if (portalDist(p, PS.x, PS.y) < PORTAL_HIT) onPortal = p;
  if (!onPortal) G.portalLock = false;
  else if (!G.portalLock) {
    const msPass = ((G.map.id === 'valkyrie' && onPortal.to === 'mshub') || (G.map.id === 'surtthrone' && onPortal.to === 'nfhub')) && p_req(onPortal);   // v0.43: 수르트의 옥좌 → 니플헤임도 같은 방식   // v0.42: 무스펠헤임 자격이 있으면 브륀힐드를 잡지 않아도 이 포탈만은 지나갈 수 있음
    if (bossRoomLocked() && !msPass) { G.portalLock = true; toast('🔒 보스를 쓰러뜨리기 전에는 나갈 수 없다!' + (G.map.id === 'valkyrie' ? ' (무스펠헤임 자격이 생기면 동쪽 불꽃 비프로스트만은 지나갈 수 있음)' : G.map.id === 'surtthrone' ? ' (5막을 마치면 옥좌 뒤 동굴 길만은 지나갈 수 있음)' : ''), 'warn', 2600); sfx('nope'); }
    else if (p_req(onPortal)) { if (actBossOf(onPortal.to) && !PS.dead) { G.portalLock = true; UI.bossConfirm(onPortal); return; } loadMap(onPortal.to, onPortal.tx, onPortal.ty); return; }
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
    if (G.map.isBlocked(p.x, p.y) && !p.wave) { p.ttl = 0; if (p.boom) boom(p); continue; }
    if (p.boomerang && !p.back && p.ttl < p.ttl0 / 2) { p.back = true; p.hit = new Set(); }   // v0.38 풍마 수리검: 돌아오며 한 번 더
    if (p.back) { const ba = Math.atan2(PS.y - p.y, PS.x - p.x), sp = Math.hypot(p.vx, p.vy); p.vx = Math.cos(ba) * sp; p.vy = Math.sin(ba) * sp; if (Math.hypot(PS.x - p.x, PS.y - p.y) < 0.5) { p.ttl = 0; continue; } }
    if (p.from === 'p' || p.from === 'a') {
      for (const m of G.mobs) { if (m.dead || p.hit.has(m)) continue; if (Math.hypot(m.x - p.x, m.y - p.y) < mobRadius(m) + p.size) { p.hit.add(m); if (p.boom) { boom(p); p.ttl = 0; break; } damageMob(m, p.mult, { type: p.type, ally: p.ally }); if (p.pierce-- <= 0) { p.ttl = 0; break; } } }
    } else {
      if (!PS.dead && Math.hypot(PS.x - p.x, PS.y - p.y) < 0.35 + p.size) { hurtPlayer(p.dmg, p.magic, p); p.ttl = 0; continue; }
      for (const al of G.allies) if (!al.dead && Math.hypot(al.x - p.x, al.y - p.y) < 0.4 + p.size) { allyHurt(al, p.dmg, p.magic); p.ttl = 0; break; }
    }
  }
  G.projs = G.projs.filter(p => p.ttl > 0);
  msTick(dt);   // v0.41 5막 바닥 기믹 (불길 · 용암 · 회전 불꽃)
  nfTick(dt);   // v0.43 6막 망각의 안개
  hlTick(dt); endingTick(dt);   // v0.49 종막
  // 장판(예고)
  for (const t of G.tele) {
    if (t.follow) { t.x = t.follow.x; t.y = t.follow.y; }
    t.t -= dt;
    if (t.t <= 0) {
      let hit = false;
      if (t.shape === 'circle') hit = Math.hypot(PS.x - t.x, PS.y - t.y) <= t.r + 0.2;
      else if (t.shape === 'cone') hit = coneHit(t, PS.x, PS.y);
      else if (t.shape === 'line') { const rx = PS.x - t.x, ry = PS.y - t.y; const along = rx * Math.cos(t.a) + ry * Math.sin(t.a); const perp = Math.abs(-rx * Math.sin(t.a) + ry * Math.cos(t.a)); hit = along > -0.5 && along < t.len && perp < t.w / 2 + 0.2; }
      if (hit) { if (hurtPlayer(t.dmg, false) !== 'guard' && !PS.dead) applyTeleCC(t); }
      for (const al of G.allies) if (!al.dead && (t.shape === 'circle' ? Math.hypot(al.x - t.x, al.y - t.y) <= t.r : t.shape === 'cone' ? coneHit(t, al.x, al.y) : (() => { const rx = al.x - t.x, ry = al.y - t.y; const along = rx * Math.cos(t.a) + ry * Math.sin(t.a); return along > -0.5 && along < t.len && Math.abs(-rx * Math.sin(t.a) + ry * Math.cos(t.a)) < t.w / 2; })())) allyHurt(al, t.dmg, false);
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
      if (o.kind === 'item') { if (autoDisMatch(o.item) && autoDismantle(o.item)) { o.got = true; } else if (addEquip(o.item)) { o.got = true; toast(`획득: <span style="color:${RARITY[o.item.rarity].color}">${o.item.name}</span>`, 'item'); sfx('pick'); } }
      else if (o.kind === 'cons' || o.kind === 'loot') { if (addStack(o.kind, o.id, o.n)) { o.got = true; const def = o.kind === 'cons' ? CONSUMABLES[o.id] : LOOT[o.id]; toast(`획득: ${def.icon} ${hasGrade(o) ? `<span style="color:${RARITY[itemGrade(o)].color}">${def.name}</span>` : def.name}${o.n > 1 ? ' x' + o.n : ''}`, 'item'); sfx('pick'); questCheck(); } }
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
function bossRoomLocked() { return !!(!(P && P.cheat) && G.map && G.map.bossRoom && !PS.dead && G.mobs.some(o => o.unique && !o.dead)); }
function p_req(p) { if (p.soon) return false; if (P && P.cheat) return true;   // v0.47: 제작자 모드는 퀘스트와 상관없이 모든 맵 입장
  if (p.reqDone) return !!(P.quests[p.reqDone] && P.quests[p.reqDone].state === 'done'); if (!p.req) return true; const q = P.quests[p.req]; return !!q; }
function boom(p) { addFx({ k: 'ring', x: p.x, y: p.y, r: p.boom, col: '#ff9a4d', max: 0.25, fill: true }); addPx('boom', p.x, p.y, { sc: Math.min(1.6, 0.6 + p.boom * 0.3) }); for (const m of mobsAround(p.x, p.y, p.boom)) damageMob(m, p.mult, { type: p.type }); sfx('boom'); }

// ---------- 퀘스트 ----------
function questActive(id) { return P.quests[id] && P.quests[id].state === 'active'; }
function questProgress(id) {
  const q = QUESTS[id], s = P.quests[id]; if (!s) return 0; const g = q.goal;
  if (g.kill) return Math.min(g.n, s.prog || 0);
  if (g.item) return Math.min(g.n, bagCount(g.item));
  if (g.job) return P.cls !== 'beginner' ? 1 : 0;
  if (g.talk) return P.flags['talk_' + g.talk] ? 1 : 0;   // v0.40 찾아서 말 걸기
  if (g.visit) return P.flags['visit_' + g.visit] ? 1 : 0;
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
  const rw = questReward(id); P.quests[id].state = 'done'; P.gold += rw.gold; for (const it of q.reward.items) giveReward(it);
  if (id === 'g6') loopClear();   // v0.51: 어떤 길로 g6을 끝내도 회차 클리어 (엔딩이 끊겨도 하드가 열림)
  toast(`🏆 퀘스트 완료: ${q.name}  (+${rw.gold.toLocaleString()} G)`, 'good', 3200); jingle('quest');
  if (rw.xp) gainXp(rw.xp, 'quest');
  if (q.next && QUESTS[q.next]) { /* 다음 메인 퀘스트는 해당 NPC에게 */ }
  if (id === 'm5') setTimeout(() => UI.showPrologueClear(), 800);
  tryGivePendant();
  if (id === 'a4') setTimeout(() => UI.showActClear(1), 800);
  if (id === 'b5') setTimeout(() => UI.showActClear(2), 800);   // v0.32
  if (id === 'c5') setTimeout(() => UI.showActClear(3), 800);   // v0.35
  if (id === 'd5') setTimeout(() => UI.showActClear(4), 800);   // v0.40
  if (id === 'f5') { setTimeout(() => UI.showActClear(6), 800); const tm = MAP_CACHE.nidroot; if (tm && !tm.npcs.some(n => n.id === 'nidhogg_rest')) tm.npcs.push({ id: 'nidhogg_rest', x: AP('nidroot', 'nidhogg_rest')[0], y: AP('nidroot', 'nidhogg_rest')[1] }); }   // v0.43: 니드호그의 족쇄가 깨짐
  if (id === 'e5') { setTimeout(() => UI.showActClear(5), 800); const tm = MAP_CACHE.surtthrone; if (tm && !tm.npcs.some(n => n.id === 'surtr')) tm.npcs.push({ id: 'surtr', x: AP('surtthrone', 'surtr')[0], y: AP('surtthrone', 'surtr')[1] }); }   // v0.41: 수르트가 깨어남
  UI.refresh(); saveGame();
}
function availableQuests(npc) {
  const out = [];
  for (const id in QUESTS) {
    const q = QUESTS[id]; if (q.giver !== npc || P.quests[id]) continue;
    if (q.devEvent && !evOn()) continue;
    if (q.main) { const prev = Object.keys(QUESTS).find(k => QUESTS[k].next === id); if (prev && !(P.quests[prev] && P.quests[prev].state === 'done')) continue; }
    if (q.minLv && P.lv < loopLv(q.minLv)) continue;
    if (q.after && !(P.quests[q.after] && P.quests[q.after].state === 'done')) continue;   // v0.31: 앞 퀘스트를 끝내야 받을 수 있음
    out.push(id);
  }
  return out;
}
function qTurnin(id) { return QUESTS[id].turnin || QUESTS[id].giver; }
// v0.40: 메인 퀘스트 이정표 — 가야 할 곳(같은 맵이면 목표 지점, 아니면 다음 포탈)을 찾음
let WP_ADJ = null; const WP_LOC = {};
function wpAdj() { if (!WP_ADJ) { WP_ADJ = {}; for (const id in MAP_BUILDERS) { try { WP_ADJ[id] = getMap(id).portals.map(p => p.to); } catch (e) { WP_ADJ[id] = []; } } } return WP_ADJ; }
function wpMapsOf(kind, key) {   // 그 NPC · 몬스터가 있는 맵들
  const ck = kind + ':' + key; if (WP_LOC[ck]) return WP_LOC[ck]; const out = [];
  for (const id in wpAdj()) { const m = getMap(id);
    if (kind === 'npc' ? m.npcs.some(n => n.id === key) : (m.spawns.some(s => s.type === key) || m.uniques.some(u => u.type === key))) out.push(id); }
  return (WP_LOC[ck] = out);
}
function wpGoal() {   // { kind:'npc'|'mob'|'map', key, label }
  const ids = Object.keys(P.quests).filter(id => questActive(id) && QUESTS[id].main);
  if (ids.length) {
    const id = ids[0], q = QUESTS[id], g = q.goal;
    if (questDone(id)) return { kind: 'npc', key: qTurnin(id), label: NPCS[qTurnin(id)].name };
    if (g.visit) return { kind: 'map', key: g.visit, label: getMap(g.visit).name };
    if (g.talk) return { kind: 'npc', key: g.talk, label: NPCS[g.talk].name };
    if (g.kill) { const k = g.kill === 'twinwitch' ? 'witchfire' : g.kill; return { kind: 'mob', key: k, label: MONSTERS[k].name }; }
    if (g.item) { const k = Object.keys(MONSTERS).find(t => (MONSTERS[t].loot || []).includes(g.item) && wpMapsOf('mob', t).length); if (k) return { kind: 'mob', key: k, label: MONSTERS[k].name }; }
    if (g.job) return { kind: 'npc', key: 'trainer', label: NPCS.trainer.name };
    return { kind: 'npc', key: q.giver, label: NPCS[q.giver].name };
  }
  for (const n in NPCS) if (availableQuests(n).some(id => QUESTS[id].main)) return { kind: 'npc', key: n, label: NPCS[n].name };
  return null;
}
function wpTarget() {   // { x, y, label, portal } — 이 맵에서 향할 곳
  if (!P || !G.map) return null; const goal = wpGoal(); if (!goal) return null; const cur = G.map.id;
  const maps = goal.kind === 'map' ? [goal.key] : wpMapsOf(goal.kind, goal.key);
  if (maps.includes(cur)) {
    if (goal.kind === 'map') return null;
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
function npcMarker(npc) { for (const id in P.quests) if (questActive(id) && qTurnin(id) === npc && questDone(id)) return '?'; if (availableQuests(npc).length) return '!'; if (npc === 'trainer' && ((P.cls === 'beginner' && P.lv >= 10) || (JOB2[P.cls] && P.lv >= JOB2_LV))) return '!'; return null; }

// ---------- 저장 ----------
const SAVE_KEY = 'heroChronicle.save.v1';
function saveGame() { if (!P) return; P.x = PS.x; P.y = PS.y; try { const o = Object.assign({}, P); delete o.d; localStorage.setItem(SAVE_KEY, JSON.stringify(o)); } catch (e) { } }
function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); if (!s) return null; const o = JSON.parse(s); return o; } catch (e) { return null; } }
const MAP_VER = 2;
function startGame(p) {
  P = p; PS.target = null; G.allies = []; migrateJobTree(); ensureHot();
  PS.god = false; if (P.name === CHEAT_NAME) { P.cheat = true; cheatFix(); setTimeout(() => toast('🛠 제작자 실험 모드: 소지금 무한 · 스탯 99999 · AP · SP · 소비 아이템 999+ · 강화 제한 없음<br>· 왼쪽 위 레벨을 누르면 레벨 변경 · <b>#</b> 무적 · 메뉴(Esc) → 🧪 쇼룸', 'good', 6500), 600); } for (const it of P.bag) if (it.uid) UID = Math.max(UID, it.uid + 1); for (const k in P.equip) UID = Math.max(UID, P.equip[k].uid + 1);
  if (P.flags.normalClear && !P.loopMax) P.loopMax = 1;   // v0.50: v0.49에서 노말을 깬 저장 → 하드 열기
  if (P.quests.g6 && P.quests.g6.state === 'done' && !P.flags[P.mode === 'hard' ? 'hardClear' : 'normalClear']) loopClear();   // v0.51: 엔딩이 끊겨 회차 클리어가 빠진 저장 살리기
  recalc(); if (P.hp <= 1) { P.hp = P.d.maxHp; P.mp = P.d.maxMp; }
  questReadyNotified = {}; for (const id in P.quests) if (questActive(id) && questDone(id)) questReadyNotified[id] = true;
  const sm = MAP_BUILDERS[P.mapId] ? getMap(P.mapId) : getMap('town');
  // v0.6: 들판·동굴·1막 맵이 그림 맵으로 바뀌어 예전 좌표는 쓰지 않음 (그 맵의 시작점으로)
  const keepPos = sm.id === P.mapId && (P.mapVer === MAP_VER || sm.id === 'town'); P.mapVer = MAP_VER;
  if (sm.exit) loadMap(sm.exit[0], sm.exit[1], sm.exit[2]); else loadMap(sm.id, keepPos ? P.x : null, keepPos ? P.y : null);
  G.running = true; UI.refresh(); UI.questTracker();
  if (!P.flags.intro) { P.flags.intro = true; UI.intro(); }
  setTimeout(tryGivePendant, 1500);   // 이미 서막을 끝낸 저장 파일도 받음
}
setInterval(() => { if (G.running) saveGame(); }, 20000);
window.addEventListener('beforeunload', saveGame);
