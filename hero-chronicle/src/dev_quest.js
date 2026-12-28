// ===== 영웅 연대기 — 제작자 모드 전용 퀘스트 (v1.01) · 정식 출시 때 없앨 것 =====
// 없애는 법: 이 파일을 지우고 build.py 의 FILES 에서 'dev_quest.js' 를 뺌 (다른 파일은 고칠 것 없음 — 받아 둔 채 저장한 기록은 불러올 때 저절로 지워짐).
// 촌장 호빈(서막 · 모든 회차) → 신화 장비 12부위. 받을 때의 레벨 · 직업 무기에 맞춤. 끝낸 기록을 남기지 않아서 몇 번이든 다시 받을 수 있음.
{
  const ID = 'dev_myth', GEAR = 'dev_myth_gear';
  QUESTS[ID] = { global: true, name: '<제작자 전용> 신들이 맡긴 것', giver: 'chief', desc: '제작자 모드 전용. 받으면 바로 완료된다. 촌장 호빈에게 다시 말을 걸어 신화 장비를 받자.', goal: { event: true }, reward: { gold: 0, xp: 0, items: [GEAR] } };
  QUEST_TEXT[ID] = { offer: '자네, 이 세계를 만든 이로구먼. 신들이 맡기고 간 물건이 있네. 자네에게라면 내어 줘도 되겠지.', done: '자, 여기 있네. 열두 가지 모두일세. 직업이나 레벨이 바뀌거든 또 오게나.',
    rewardText: '<span style="color:#2fa4e7">신화</span> 장비 12종 (부위마다 하나 · 지금 레벨과 직업에 맞춤)' };
  const avail = availableQuests; availableQuests = npc => avail(npc).filter(id => id !== ID || !!P.cheat);
  const give = giveReward; giveReward = id => {
    if (id !== GEAR) return give(id); if (!P.cheat) return;
    for (const s of SLOTS) addEquip(makeEquip(s, P.lv, RAR_MYTHIC, CLASS_WEAPON[jobRoot(P.cls)]));
    toast(`🎁 <span style="color:#2fa4e7">신화 장비 ${SLOTS.length}종</span>을 받았다!`, 'good', 3200);
  };
  const done = completeQuest; completeQuest = id => { done(id); if (id === ID) { delete P.quests[ID]; UI.refresh(); saveGame(); } };
}
