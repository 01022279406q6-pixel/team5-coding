#!/usr/bin/env node
// 데이터 검사 (브라우저 없이 node 만으로): node tests/check_data.js
//  1) 최상위 const/let/var/function/class 이름이 src/*.js 파일 사이(또는 한 파일 안)에서 겹치지 않는지
//  2) QUESTS: giver/turnin NPC, goal(kill 몬스터 · item 아이템 · visit 맵 · talk NPC), next/after 퀘스트, reward.items 가 실제로 있는지
//  3) MONSTERS 의 loot(드롭)이 LOOT/CONSUMABLES 에 있는지, RECIPES 재료·결과, SHOP_LIST 가 있는지
//  4) 코드에 적힌 media 경로(효과음 · 배경음 · 초상화 · 아이콘 · 'media/...' 문자열)가 실제 파일로 있는지
// 문제가 없으면 NO ERRORS, 있으면 목록을 찍고 exit 1
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), SRC = path.join(ROOT, 'src');
const errors = [];
const err = (msg) => errors.push(msg);

// build.py 와 같은 순서 (build.py 의 목록을 그대로 읽어 온다)
const buildPy = fs.readFileSync(path.join(ROOT, 'build.py'), 'utf8');
const m = buildPy.match(/^FILES\s*=\s*(\[[^\]]*\])/m) || buildPy.match(/for f in (\[[^\]]*\])/);
if (!m) { console.log('build.py 에서 src 파일 목록을 찾지 못했다'); process.exit(1); }
const FILES = JSON.parse(m[1].replace(/'/g, '"'));
for (const f of FILES) if (!fs.existsSync(path.join(SRC, f))) { console.log(`build.py 목록의 src/${f} 가 없다`); process.exit(1); }
const code = {}; for (const f of FILES) code[f] = fs.readFileSync(path.join(SRC, f), 'utf8');
const gameCode = () => FILES.filter(f => f !== 'data.js').map(f => code[f]).join('\n');   // 보상 · 획득처 처리 코드 (game.js 가 boss.js 등으로 나뉘어도 찾게)

// ---------- 1) 최상위 이름 겹침 ----------
// 줄 맨 앞(들여쓰기 없음)에서 시작하는 선언만 최상위로 본다. `const A = ..., B = ...` 처럼 한 줄에 여럿이면 괄호 깊이 0 의 쉼표 뒤 이름도 센다.
function topNames(src) {
  const out = [];
  for (const line of src.split('\n')) {
    const d = line.match(/^(?:async\s+)?(function\*?|class)\s+([A-Za-z_$][\w$]*)/);
    if (d) { out.push(d[2]); continue; }
    const v = line.match(/^(const|let|var)\s+/);
    if (!v) continue;
    // 첫 이름 + 깊이 0 의 `, 이름 =`
    let s = line.slice(v[0].length), depth = 0, q = null, i = 0, expectName = true;
    while (i < s.length) {
      const c = s[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = null; i++; continue; }
      if (expectName) {
        const n = s.slice(i).match(/^\s*([A-Za-z_$][\w$]*)\s*(=|;|,|$)/);
        if (n) { out.push(n[1]); i += n[0].length - (n[2] === ',' ? 1 : 0); expectName = false; continue; }
        if (/^\s*[[{]/.test(s.slice(i))) { expectName = false; continue; }   // 구조 분해는 건너뜀
        break;
      }
      if (c === '/' && s[i + 1] === '/') break;   // 줄 끝 주석
      if (c === '"' || c === "'" || c === '`') q = c;
      else if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') depth--;
      else if (c === ';' && depth === 0) break;
      else if (c === ',' && depth === 0) expectName = true;
      i++;
    }
  }
  return out;
}
const owner = {};
for (const f of FILES) {
  const seen = new Set();
  for (const n of topNames(code[f])) {
    if (seen.has(n)) err(`이름 겹침: ${n} — ${f} 안에서 두 번 선언`);
    seen.add(n);
    if (owner[n] && owner[n] !== f) err(`이름 겹침: ${n} — ${owner[n]} 와 ${f}`);
    else owner[n] = f;
  }
}

// ---------- 2·3) 데이터 표 ----------
let D;
try {
  const ctx = { console, Math, JSON }; vm.createContext(ctx);
  D = vm.runInContext(code['data.js'] + '\n;({ QUESTS, MONSTERS, LOOT, CONSUMABLES, NPCS, RECIPES, SHOP_LIST, ICON_ART, QUEST_DROPS });', ctx, { filename: 'data.js' });
} catch (e) { console.log('data.js 를 평가하지 못했다: ' + e.message); process.exit(1); }
const { QUESTS, MONSTERS, LOOT, CONSUMABLES, NPCS, RECIPES, SHOP_LIST, ICON_ART, QUEST_DROPS } = D;
const isItem = id => !!(CONSUMABLES[id] || LOOT[id]);
// 맵 id: maps.js 의 newMap('id', ...) · artMap('id', ...)
const MAP_IDS = new Set([...code['maps.js'].matchAll(/\b(?:newMap|artMap)\(\s*'([\w]+)'/g)].map(x => x[1]));
// 보상 전용 특수 id (game.js 가 따로 처리) — game.js 에 그 문자열이 있어야 인정
const specialReward = id => new RegExp(`id === '${id}'`).test(gameCode());

// v1.11 몬스터 전리품으로 모으는 퀘스트는 QUEST_DROPS 에도 있어야 실제로 떨어짐
for (const [qid, q] of Object.entries(QUESTS)) { const it = q.goal && q.goal.item; if (it && LOOT[it] && LOOT[it].quest && Object.values(MONSTERS).some(m => (m.loot || []).includes(it)) && !QUEST_DROPS[it]) err(`QUESTS.${qid}: 모을 아이템 '${it}' 이 QUEST_DROPS 에 없음 (떨어지지 않음)`); }
for (const [qid, q] of Object.entries(QUESTS)) {
  const at = `QUESTS.${qid}`;
  if (q.giver && !NPCS[q.giver]) err(`${at}: giver NPC 없음 '${q.giver}'`);
  if (q.turnin && !NPCS[q.turnin]) err(`${at}: turnin NPC 없음 '${q.turnin}'`);
  for (const k of ['next', 'after']) if (q[k] && !QUESTS[q[k]]) err(`${at}: ${k} 퀘스트 없음 '${q[k]}'`);
  const g = q.goal || {};
  // 몬스터 표에 없는 가상 처치(예: 쌍둥이 마녀 'twinwitch')는 코드가 questKill('그 키') 를 부르면 인정
  if (g.kill && !MONSTERS[g.kill] && !gameCode().includes(`questKill('${g.kill}')`)) err(`${at}: goal.kill 몬스터 없음 '${g.kill}'`);
  if (g.item && !isItem(g.item)) err(`${at}: goal.item 아이템 없음 '${g.item}'`);
  if (g.visit && !MAP_IDS.has(g.visit)) err(`${at}: goal.visit 맵 없음 '${g.visit}'`);
  if (g.talk && !NPCS[g.talk]) err(`${at}: goal.talk NPC 없음 '${g.talk}'`);
  if (g.item) {   // 모으는 아이템을 실제로 떨구는 몬스터가 있어야 함 (상점 · 제작품이면 통과)
    const drops = Object.values(MONSTERS).some(d => (d.loot || []).includes(g.item));
    const made = RECIPES.some(r => r.out === g.item || r.id === g.item) || SHOP_LIST.includes(g.item);
    if (!drops && !made && !new RegExp(`'${g.item}'`).test(gameCode())) err(`${at}: goal.item '${g.item}' 을(를) 얻을 곳이 없음 (드롭·제작·상점·game.js 모두 없음)`);
  }
  for (const it of (q.reward && q.reward.items) || []) {
    const id = String(it).split(':')[0];
    if (!isItem(id) && !specialReward(id)) err(`${at}: reward.items 아이템 없음 '${it}'`);
  }
}
for (const [mid, d] of Object.entries(MONSTERS)) for (const id of d.loot || []) if (!isItem(id)) err(`MONSTERS.${mid}: loot 아이템 없음 '${id}'`);
for (const id of SHOP_LIST) if (!isItem(id)) err(`SHOP_LIST: 아이템 없음 '${id}'`);
RECIPES.forEach((r, i) => {
  for (const id in r.need || {}) if (id !== 'gold' && !isItem(id)) err(`RECIPES[${i}]: 재료 없음 '${id}'`);
  const out = r.out || r.id;
  if (typeof out === 'string' && !isItem(out)) err(`RECIPES[${i}]: 결과 아이템 없음 '${out}'`);
});

// ---------- 3b) v0.58 등급 개편 (RARITY · LOOP_DROP · 고대 세트 · 신화) ----------
{
  let R;
  try { const c2 = { console, Math, JSON }; vm.createContext(c2); R = vm.runInContext(code['data.js'] + '\n;({ RARITY, LOOP_DROP, ANCIENT_SETS, ACT_SET, MYTHICS, SLOTS, OPT_GRADE_ODDS, PFX });', c2, { filename: 'data.js' }); }
  catch (e) { err('data.js 등급 표 평가 실패: ' + e.message); }
  if (R) {
    if (R.RARITY.length !== 8) err(`RARITY: 8등급(0~7)이어야 함 — ${R.RARITY.length}`);
    R.RARITY.forEach((r, i) => { if (r.id !== i) err(`RARITY[${i}]: id 불일치`); if (r.enh == null || r.mult == null || r.opts == null) err(`RARITY[${i}]: enh · mult · opts 필요`); });
    for (let i = 0; i < 7; i++) if (!R.OPT_GRADE_ODDS[i] || Math.abs(R.OPT_GRADE_ODDS[i].reduce((a, b) => a + b, 0) - 1) > 1e-6) err(`OPT_GRADE_ODDS[${i}]: 합이 1 이 아님 / 없음`);
    for (const id of ['normal', 'hard', 'nightmare', 'hell']) {
      const L = R.LOOP_DROP[id]; if (!L) { err(`LOOP_DROP.${id} 없음`); continue; }
      if (!(L.top === L.main + 1 && L.top < R.RARITY.length)) err(`LOOP_DROP.${id}: top = main + 1 이어야 함`);
      if (!Array.isArray(L.p) || L.p.length !== 3 || L.p.some(q => q.length !== 2 || q[0] + q[1] > 100)) err(`LOOP_DROP.${id}: p 는 [주력%, 위%] × 3`);
    }
    // 장비 효과 키는 game.js 의 pfx('키') 로 실제 쓰여야 함
    const used = new Set([...gameCode().matchAll(/pfx\('(\w+)'\)/g)].map(x => x[1]));
    const sets = Object.keys(R.ANCIENT_SETS); if (sets.length !== 8) err(`ANCIENT_SETS: 8세트여야 함 — ${sets.length}`);
    for (const k of R.ACT_SET) if (!R.ANCIENT_SETS[k]) err(`ACT_SET: 세트 없음 '${k}'`);
    for (const [k, S] of Object.entries(R.ANCIENT_SETS)) for (const n in S.fx) for (const fk in S.fx[n]) if (!used.has(fk)) err(`ANCIENT_SETS.${k}.fx[${n}]: '${fk}' 은(는) pfx 에서 쓰이지 않는 키`);
    const ms = Object.keys(R.MYTHICS); if (ms.length !== R.SLOTS.length || R.SLOTS.some(s => !R.MYTHICS[s])) err(`MYTHICS: SLOTS(${R.SLOTS.length}) 와 부위가 맞지 않음`);
    const ids = new Set(); const ONS = ['kill', 'bossWarn', 'hit5', 'bigHit', 'bossRoom', 'skill3'];
    for (const [sl, m] of Object.entries(R.MYTHICS)) {
      if (ids.has(m.id)) err(`MYTHICS.${sl}: id 겹침 '${m.id}'`); ids.add(m.id);
      if (m.kind === 'auto' && (!ONS.includes(m.on) || !(m.cd > 0))) err(`MYTHICS.${sl}: auto 는 on(${ONS.join('·')}) · cd 필요`);
      for (const fk in m.fx || {}) if (!used.has(fk)) err(`MYTHICS.${sl}.fx: '${fk}' 은(는) pfx 에서 쓰이지 않는 키`);
    }
  }
}

// ---------- 4) media 파일 ----------
const mediaOk = new Map();
function needMedia(rel, from) {
  if (mediaOk.has(rel)) return;
  const ok = fs.existsSync(path.join(ROOT, rel)); mediaOk.set(rel, ok);
  if (!ok) err(`media 파일 없음: ${rel} (${from})`);
}
// (a) 코드에 그대로 적힌 'media/...확장자' 문자열 (템플릿 ${} 없는 것)
for (const f of FILES.concat(['index.template.html'])) {
  const s = f === 'index.template.html' ? fs.readFileSync(path.join(SRC, f), 'utf8') : code[f];
  for (const x of s.matchAll(/media\/[\w\-./]+\.(?:webp|png|jpg|mp3|ogg|wav)/g)) needMedia(x[0], f);
}
// (b) 이름 목록으로 만드는 경로 — ui.js 의 리터럴 표를 그대로 읽어 평가
function literal(file, name) {
  const s = code[file]; const i = s.search(new RegExp(`^const ${name}\\s*=`, 'm'));
  if (i < 0) { err(`${file}: ${name} 표를 찾지 못함 (검사 갱신 필요)`); return null; }
  let j = s.indexOf('=', i) + 1, depth = 0, q = null, k = j;
  for (; k < s.length; k++) {
    const c = s[k];
    if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') q = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { depth--; if (depth === 0) { k++; break; } }
  }
  try { return vm.runInNewContext('(' + s.slice(j, k) + ')'); } catch (e) { err(`${file}: ${name} 평가 실패 ${e.message}`); return null; }
}
const lists = [
  ['SFX_FILES', n => `media/sfx/sfx_${n}.mp3`], ['JINGLE_FILES', n => `media/sfx/jingle_${n}.mp3`], ['AMB_FILES', n => `media/sfx/amb_${n}.mp3`],
  ['NPC_FACES', n => `media/faces/${n}.webp`],
];
for (const [name, fn] of lists) { const L = literal('ui.js', name); if (L) for (const n of L) needMedia(fn(n), `ui.js ${name}`); }
const bgmKeys = new Set(['named']);   // bgmFight 의 기본 곡
for (const name of ['BGM_MAP', 'BGM_BOSS']) { const o = literal('ui.js', name); if (o) for (const v of Object.values(o)) bgmKeys.add(v); }
for (const f of FILES) for (const x of code[f].matchAll(/storyBgm = '([\w]+)'/g)) bgmKeys.add(x[1]);
for (const k of bgmKeys) needMedia(`media/bgm/bgm_${k}.mp3`, 'BGM');
for (const k of ICON_ART) needMedia(`media/icons/${k}.webp`, 'data.js ICON_ART');

// ---------- 결과 ----------
if (errors.length) {
  console.log(`문제 ${errors.length}건:`);
  for (const e of errors) console.log(' - ' + e);
  process.exit(1);
}
console.log(`검사: 파일 ${FILES.length}개 · 최상위 이름 ${Object.keys(owner).length}개 · 퀘스트 ${Object.keys(QUESTS).length}개 · 몬스터 ${Object.keys(MONSTERS).length}종 · media ${mediaOk.size}개`);
console.log('NO ERRORS');
