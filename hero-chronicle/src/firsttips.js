// v1.02 첫걸음 안내: 노말 첫 회차 Lv 15 까지, 필요한 순간에 한 번씩만 (P.flags.tips 에 기억)
const FIRST_TIPS = [
  { id: 'pot', on: () => P.hp > 0 && P.hp < P.d.maxHp * 0.45 && bagCount('hp_s') > 0, msg: () => `❤️ 체력이 낮습니다 — <b>${kbLabel('Digit1')}</b> 키로 물약을 마실 수 있습니다` },
  { id: 'skill', on: () => P.sp > 0 && P.lv >= 2, msg: () => `📘 스킬 포인트가 있습니다 — <b>${kbLabel('KeyK')}</b> 키로 스킬을 배우거나 올릴 수 있습니다` },
  { id: 'gear', on: () => P.bag.some(e => e.kind === 'equip' && !canEquip(e) && (!P.equip[e.slot] || cpIfEquip(e) > combatPower())), msg: () => `🎒 더 좋은 장비를 얻었습니다 — <b>${kbLabel('KeyI')}</b> 키로 가방을 열어 입을 수 있습니다` },
];
let firstTipT = 0;
function firstTipsTick() {
  if (!G.running || !P || !P.d || PS.dead || UI.modal || P.cheat || P.lv > 15 || (P.loopMax || 0) > 0 || (P.mode && P.mode !== 'normal') || Date.now() < firstTipT) return;
  P.flags = P.flags || {}; const seen = P.flags.tips = P.flags.tips || {};
  const t = FIRST_TIPS.find(q => !seen[q.id] && q.on()); if (!t) return;
  seen[t.id] = 1; firstTipT = Date.now() + 9000; toast(t.msg(), 'good', 6000); saveSoon();
}
setInterval(firstTipsTick, 1000);
