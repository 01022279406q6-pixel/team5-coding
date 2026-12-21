// ===== 맵 생성 =====
const T = { GRASS: 0, PATH: 1, WATER: 2, WALL: 3, FLOWER: 4, CAVE: 5, ARENA: 6, STONE: 7, DIRT: 8 };
const WALKABLE = [1, 1, 0, 0, 1, 1, 1, 1, 1];

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function newMap(id, name, w, h, fill) {
  const m = { id, name, w, h, tiles: new Uint8Array(w * h).fill(fill), block: new Uint8Array(w * h), objs: [], portals: [], spawns: [], npcs: [], uniques: [] };
  m.get = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? T.WALL : m.tiles[y * w + x];
  m.set = (x, y, t) => { if (x >= 0 && y >= 0 && x < w && y < h) m.tiles[y * w + x] = t; };
  m.isBlocked = (x, y) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return true; const t = m.tiles[y * w + x]; return !WALKABLE[t] || m.block[y * w + x] === 1; };
  m.blockRect = (x, y, bw, bh) => { for (let j = y; j < y + bh; j++) for (let i = x; i < x + bw; i++) if (i >= 0 && j >= 0 && i < w && j < h) m.block[j * w + i] = 1; };
  return m;
}
function tree(m, x, y, s, kind) { if (m.block[y * m.w + x]) return; m.objs.push({ t: 'tree', x: x + 0.5, y: y + 0.5, s: s || 1, kind: kind || 0, sort: x + y + 1 }); m.block[y * m.w + x] = 1; }
function rock(m, x, y) { m.objs.push({ t: 'rock', x: x + 0.5, y: y + 0.5, sort: x + y + 1 }); m.block[y * m.w + x] = 1; }
function house(m, x, y, w, h, roof, sign) { m.objs.push({ t: 'house', x, y, w, h, roof, sign, sort: x + y + w + h - 1 }); m.blockRect(x, y, w, h); }
function carveEllipse(m, cx, cy, rx, ry, t) { for (let j = Math.floor(cy - ry); j <= cy + ry; j++) for (let i = Math.floor(cx - rx); i <= cx + rx; i++) { const dx = (i + 0.5 - cx) / rx, dy = (j + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) m.set(i, j, t); } }
function carveLine(m, x0, y0, x1, y1, wdt, t) { // L자 통로
  const sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0); let x = x0, y = y0;
  while (x !== x1) { for (let k = 0; k < wdt; k++) m.set(x, y + k, t); x += sx; }
  while (y !== y1) { for (let k = 0; k < wdt; k++) m.set(x + k, y, t); y += sy; }
  for (let k = 0; k < wdt; k++) m.set(x + k, y, t);
}
function wigglePath(m, pts, wdt, t, rnd) {
  for (let p = 0; p < pts.length - 1; p++) {
    let [x, y] = pts[p]; const [tx, ty] = pts[p + 1];
    let guard = 0;
    while ((Math.abs(x - tx) > 0 || Math.abs(y - ty) > 0) && guard++ < 999) {
      for (let a = 0; a < wdt; a++) for (let b = 0; b < wdt; b++) m.set(x + a, y + b, t);
      const dx = tx - x, dy = ty - y;
      if (rnd() < Math.abs(dx) / (Math.abs(dx) + Math.abs(dy))) x += Math.sign(dx); else y += Math.sign(dy);
    }
    for (let a = 0; a < wdt; a++) for (let b = 0; b < wdt; b++) m.set(tx + a, ty + b, t);
  }
}
function nearPath(m, x, y, d) { for (let j = y - d; j <= y + d; j++) for (let i = x - d; i <= x + d; i++) { const t = m.get(i, j); if (t === T.PATH || t === T.STONE || t === T.DIRT) return true; } return false; }

// ===== 이미지 아트 맵 =====
const ART_IMG = {};
function artImg(key) { if (!ART_IMG[key]) { const im = new Image(); im.src = ASSET_SRC[key] || key; ART_IMG[key] = im; } return ART_IMG[key]; }
for (const k in ASSET_SRC) artImg(k);
function decodeMask(mk) { const a = new Uint8Array(mk.w * mk.h); let p = 0, v = 0; for (const n of mk.rle) { if (v) a.fill(1, p, p + n); p += n; v ^= 1; } return a; }
// 막힌 칸 중 열린 칸과 맞닿은 테두리를 n번 깎음 (그림 밖 경계는 그대로)
function erodeMask(a, w, h, n) {
  for (let it = 0; it < n; it++) {
    const open = [];
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; if (a[k] && (!a[k - 1] || !a[k + 1] || !a[k - w] || !a[k + w])) open.push(k); }
    for (const k of open) a[k] = 0;
  }
}
function artToImg(A, x, y) { return [A.U0 + (x - y) * 32 / A.S, A.V0 + (x + y) * 16 / A.S]; }

// 그림 맵 공통: 충돌 마스크 · 건물 스프라이트 · 캐릭터 크기
function artSetup(m, A) {
  m.art = A; m.charScale = 1.4; m.mobScale = 1.25;
  const mask = decodeMask(A.mask), mk = A.mask;
  erodeMask(mask, mk.w, mk.h, 2); // v0.8.2: 벽·건물 가장자리를 2칸(그림 16px) 깎아 다닐 수 있는 곳을 넓힘
  m.isBlocked = (x, y) => { const [u, v] = artToImg(A, x, y); if (u < 0 || v < 0 || u >= A.iw || v >= A.ih) return true; return mask[Math.floor(v / mk.cell) * mk.w + Math.floor(u / mk.cell)] === 1; };
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) if (m.isBlocked(i + 0.5, j + 0.5)) m.block[j * m.w + i] = 1;
  for (const b of A.bld || []) m.objs.push({ t: 'sprite', b, sort: b.sort });
}
const AP = (id, k) => MAP_ART[id].pts[k];
// 사용자 그림 맵 (art/make_maps.py → MAP_ART): 스폰 · 이름 몬스터 · 시작점까지 그림 좌표에서 옴
function artMap(id, name, opt) {
  const A = MAP_ART[id]; const m = newMap(id, name, A.w, A.h, T.GRASS);
  Object.assign(m, opt); artSetup(m, A);
  m.spawns = A.spawns.map(s => Object.assign({}, s)); m.uniques = A.uniques.map(u => Object.assign({}, u));
  m.start = { x: A.pts.start[0], y: A.pts.start[1] };
  return m;
}
function portalTo(m, at, to, toPt, label, extra) { const [x, y] = AP(m.id, at), [tx, ty] = AP(to, toPt); m.portals.push(Object.assign({ x, y, to, tx, ty, label }, extra || {})); }

function buildTown() {
  const A = TOWN_ART; const m = newMap('town', '새싹 마을', A.w, A.h, T.GRASS);
  m.ambient = '#bfe9ff'; m.bg = '#2c3a22';
  artSetup(m, A);
  m.npcs = [
    { id: 'chief', x: A.npc.chief.x, y: A.npc.chief.y, art: A.npc.chief }, { id: 'merchant', x: A.npc.merchant.x, y: A.npc.merchant.y, art: A.npc.merchant },
    { id: 'smith', x: A.npc.smith.x, y: A.npc.smith.y, art: A.npc.smith }, { id: 'trainer', x: A.npc.trainer.x, y: A.npc.trainer.y, art: A.npc.trainer },
    { id: 'mina', x: A.mina[0], y: A.mina[1] }, { id: 'stone', x: A.stone[0], y: A.stone[1], painted: true },
  ];
  m.portals.push({ x: A.east[0], y: A.east[1], to: 'field', tx: AP('field', 'in_town')[0], ty: AP('field', 'in_town')[1], label: '햇살 들판' });
  m.portals.push({ x: A.north[0], y: A.north[1], to: 'alfhub', tx: AP('alfhub', 'in_town')[0], ty: AP('alfhub', 'in_town')[1], label: '알프헤임 (비프로스트 조각)', rainbow: true, reqDone: 'm5', lockMsg: '🔒 무지개 빛이 희미하다… (서막 「트롤 대장 그롬」 완료 후 열림)' });
  m.start = { x: A.start[0], y: A.start[1] };
  m.safe = true; m.home = 'town';
  return m;
}

function buildField() {
  const m = artMap('field', '햇살 들판', { ambient: '#d4f5c0', bg: '#2d4a26', home: 'town' });
  m.portals.push({ x: AP('field', 'town')[0], y: AP('field', 'town')[1], to: 'town', tx: TOWN_ART.eastIn[0], ty: TOWN_ART.eastIn[1], label: '새싹 마을' });
  portalTo(m, 'cave', 'cave', 'in_field', '이끼 동굴');
  portalTo(m, 'arena', 'arena', 'in_field', '그롬의 진영', { red: true, req: 'm5' });
  return m;
}
function buildCave() {
  const m = artMap('cave', '이끼 동굴', { ambient: '#9fb7c9', dark: true, bg: '#07060a', home: 'town' });
  portalTo(m, 'field', 'field', 'in_cave', '햇살 들판');
  return m;
}
function buildArena() {
  const m = artMap('arena', '그롬의 진영', { ambient: '#ffd9b0', bg: '#2a2418', home: 'town', bossRoom: true });
  portalTo(m, 'field', 'field', 'in_arena', '햇살 들판');
  m.exit = ['field', ...AP('field', 'in_arena')];
  m.bossMsg = '⚔️ 트롤 대장 그롬: "헬 님의 선봉에 맞서겠다고? 크하하!"';
  return m;
}

// ===== 1막 · 알프헤임 =====
function buildAlfHub() {
  const m = artMap('alfhub', '요정 마을 리오스', { theme: 'alf', bg: '#2f5a48', safe: true, home: 'alfhub' });
  m.npcs = ['elara', 'fio', 'bard'].map(id => ({ id, x: AP('alfhub', id)[0], y: AP('alfhub', id)[1] }));
  m.portals.push({ x: AP('alfhub', 'town')[0], y: AP('alfhub', 'town')[1], to: 'town', tx: TOWN_ART.northIn[0], ty: TOWN_ART.northIn[1], label: '새싹 마을 (비프로스트)', rainbow: true });
  portalTo(m, 'alffield', 'alffield', 'in_hub', '빛꽃 들판');
  portalTo(m, 'svhub', 'svhub', 'in_alf', '스바르트알프헤임 (룬 승강기)', { rainbow: true, reqDone: 'a4', lockMsg: '🔒 룬 승강기가 잠들어 있다… (1막 「빛의 전당의 시험」 완료 후 열림)' });
  return m;
}
function buildAlfField() {
  const m = artMap('alffield', '빛꽃 들판', { theme: 'alf', bg: '#24403a', home: 'alfhub' });
  portalTo(m, 'alfhub', 'alfhub', 'in_field', '요정 마을 리오스');
  portalTo(m, 'thorn', 'thorn', 'in_field', '가시덩굴 숲');
  portalTo(m, 'alfarena', 'alfarena', 'in_field', '빛의 전당 수련장', { red: true, req: 'a4', lockMsg: '🔒 요정 기사들이 길을 막고 있다. (메인 퀘스트 「빛의 전당의 시험」 진행 시 열림)' });
  return m;
}
function buildThorn() {
  const m = artMap('thorn', '가시덩굴 숲', { theme: 'thorn', bg: '#141f14', home: 'alfhub' });
  portalTo(m, 'alffield', 'alffield', 'in_thorn', '빛꽃 들판');
  return m;
}
function buildAlfArena() {
  const m = artMap('alfarena', '빛의 전당 수련장', { theme: 'alf', bg: '#3a4656', home: 'alfhub', bossRoom: true });
  portalTo(m, 'alffield', 'alffield', 'in_arena', '빛꽃 들판');
  m.exit = ['alffield', ...AP('alffield', 'in_arena')];
  m.bossMsg = '⚔️ 에이린: "운명의 실이 없는 자여. 그 검이 진짜인지 확인하겠다!"'; m.bossFace = 'elfCaptain_1';
  return m;
}

// ===== 2막 · 스바르트알프헤임 =====
function buildSvHub() {
  const m = artMap('svhub', '드베르그 지하 도시 니다벨리르', { theme: 'sv', bg: '#1d1510', safe: true, home: 'svhub' });
  m.npcs = ['eitri', 'dvalin', 'nar'].map(id => ({ id, x: AP('svhub', id)[0], y: AP('svhub', id)[1] }));
  portalTo(m, 'alfhub', 'alfhub', 'in_sv', '요정 마을 리오스 (룬 승강기)', { rainbow: true });
  portalTo(m, 'svfield1', 'svfield1', 'in_hub', '잿빛 광산 협곡');
  portalTo(m, 'jthub', 'jthub', 'in_sv', '요툰헤임 (얼어붙은 갱도 승강기)', { rainbow: true, reqDone: 'b5', lockMsg: '🔒 승강기 줄이 얼어붙어 꿈쩍도 않는다… (2막 「황금 둥지의 용」 완료 후 열림)' });
  return m;
}

// ===== 3막 · 요툰헤임 (v0.34: 거점 마을만. 사냥터 · 던전은 원화를 받은 뒤) =====
function buildJtHub() {
  const m = artMap('jthub', '스카디의 산장 마을 스림헤임', { theme: 'jt', bg: '#2a3442', safe: true, home: 'jthub', snow: true });
  m.npcs = ['skadi', 'grid', 'mokk'].map(id => ({ id, x: AP('jthub', id)[0], y: AP('jthub', id)[1] }));
  portalTo(m, 'svhub', 'svhub', 'in_sv2', '니다벨리르 (얼어붙은 갱도 승강기)', { rainbow: true });
  portalTo(m, 'jtfield1', 'jtfield1', 'in_hub', '오로라 설원');
  portalTo(m, 'vnhub', 'vnhub', 'in_jt', '노아툰 (뇨르드의 배 · 북서쪽 나루터)', { rainbow: true, reqDone: 'c5', lockMsg: '🔒 나루터에 배가 없다… (3막 「돌 심장의 결투」 완료 후 열림)' });
  return m;
}
// v0.35: 3막 사냥터 · 인던 · 보스방 (받은 원화)
function buildJtField1() {
  const m = artMap('jtfield1', '오로라 설원', { theme: 'jt', bg: '#26323f', home: 'jthub', snow: true });
  portalTo(m, 'jthub', 'jthub', 'in_field', '스카디의 산장 마을 스림헤임');
  portalTo(m, 'mtcave', 'mtcave', 'in_field1', '산의 거인의 동굴', { red: true, req: 'c3', lockMsg: '🔒 무너진 바위가 동굴 입구를 막고 있다. (메인 퀘스트 「산의 거인의 동굴」 진행 시 열림)' });
  portalTo(m, 'jtfield2', 'jtfield2', 'in_field1', '거인의 뼈 빙하');
  return m;
}
function buildJtField2() {
  const m = artMap('jtfield2', '거인의 뼈 빙하', { theme: 'jt', bg: '#222c38', home: 'jthub', snow: true });
  portalTo(m, 'jtfield1', 'jtfield1', 'in_field1b', '오로라 설원');
  portalTo(m, 'utgard', 'utgard', 'in_field2', '우트가르드 환술 성', { red: true, req: 'c4', lockMsg: '🔒 환술의 안개가 성문을 가리고 있다. (메인 퀘스트 「우트가르드 환술 성」 진행 시 열림)' });
  portalTo(m, 'hrungnir', 'hrungnir', 'in_field2', '흐룽니르의 돌 심장 결투장', { red: true, req: 'c5', lockMsg: '🔒 돌 계단이 얼음에 뒤덮여 있다. (메인 퀘스트 「돌 심장의 결투」 진행 시 열림)' });
  return m;
}
function buildMtCave() {
  const m = artMap('mtcave', '산의 거인의 동굴', { theme: 'jt', bg: '#141a22', home: 'jthub', bossRoom: true });
  portalTo(m, 'jtfield1', 'jtfield1', 'in_field1', '오로라 설원');
  m.exit = ['jtfield1', ...AP('jtfield1', 'in_field1')];
  m.bossMsg = '⚔️ 베르그리시: "작은 것… 또… 왔구나… 산이… 무너진다…"';
  return m;
}
function buildUtgard() {
  const m = artMap('utgard', '우트가르드 환술 성', { theme: 'jt', bg: '#1a1626', home: 'jthub', bossRoom: true });
  portalTo(m, 'jtfield2', 'jtfield2', 'in_utgard', '거인의 뼈 빙하');
  m.exit = ['jtfield2', ...AP('jtfield2', 'in_utgard')];
  m.bossMsg = '⚔️ 환술사: "어서 오게, 손님. 오늘은… 처음 만나는 날이지?"';
  return m;
}
function buildHrungnir() {
  const m = artMap('hrungnir', '흐룽니르의 돌 심장 결투장', { theme: 'jt', bg: '#1b232d', home: 'jthub', bossRoom: true, snow: true });
  portalTo(m, 'jtfield2', 'jtfield2', 'in_hrung', '거인의 뼈 빙하');
  m.exit = ['jtfield2', ...AP('jtfield2', 'in_hrung')];
  m.bossMsg = '⚔️ 흐룽니르: "또 결투인가. 좋다… 이번에도 같은 끝이겠지."'; m.bossFace = 'hrungnir_1';
  return m;
}
function buildSvField1() {
  const m = artMap('svfield1', '잿빛 광산 협곡', { theme: 'sv', bg: '#1a120d', home: 'svhub' });
  portalTo(m, 'svhub', 'svhub', 'in_field', '드베르그 지하 도시 니다벨리르');
  portalTo(m, 'forge', 'forge', 'in_field1', '용광로 갱도', { red: true, req: 'b3', lockMsg: '🔒 용광로의 열기가 길을 막는다. (메인 퀘스트 「용광로 갱도의 골렘」 진행 시 열림)' });
  portalTo(m, 'svfield2', 'svfield2', 'in_field1', '용암 강 기슭');
  return m;
}
function buildSvField2() {
  const m = artMap('svfield2', '용암 강 기슭', { theme: 'sv', bg: '#1c0f0a', home: 'svhub' });
  portalTo(m, 'svfield1', 'svfield1', 'in_field2', '잿빛 광산 협곡');
  portalTo(m, 'smithy', 'smithy', 'in_field2', '브로크의 옛 대장간', { red: true, req: 'b4', lockMsg: '🔒 붉은 룬이 문을 봉인했다. (메인 퀘스트 「옛 대장간의 망령」 진행 시 열림)' });
  portalTo(m, 'hoard', 'hoard', 'in_field2', '파프니르의 황금 둥지', { red: true, req: 'b5', lockMsg: '🔒 독기가 짙어 들어갈 수 없다. (메인 퀘스트 「황금 둥지의 용」 진행 시 열림)' });
  return m;
}
function buildForge() {
  const m = artMap('forge', '용광로 갱도', { theme: 'sv', bg: '#1a0d08', home: 'svhub', bossRoom: true });
  portalTo(m, 'svfield1', 'svfield1', 'in_forge', '잿빛 광산 협곡');
  m.bossMsg = '⚔️ 용광로 골렘: "쿠웅… 불… 꺼지지… 않는다…"';
  return m;
}
function buildSmithy() {
  const m = artMap('smithy', '브로크의 옛 대장간', { theme: 'sv', bg: '#160e0b', home: 'svhub', bossRoom: true });
  portalTo(m, 'svfield2', 'svfield2', 'in_smithy', '용암 강 기슭');
  m.bossMsg = '⚔️ 브로크: "…룬이… 명령한다… 침입자를… 벼려라…"'; m.bossFace = 'brokk_1';
  return m;
}
function buildHoard() {
  const m = artMap('hoard', '파프니르의 황금 둥지', { theme: 'sv', bg: '#0f140c', home: 'svhub', bossRoom: true });
  portalTo(m, 'svfield2', 'svfield2', 'in_hoard', '용암 강 기슭');
  m.exit = ['svfield2', ...AP('svfield2', 'in_hoard')];
  m.bossMsg = '⚔️ 파프니르: "내 황금 냄새를 맡고 온 벌레로구나. 독에 녹아라!"';
  return m;
}

// ===== 4막 · 바나헤임 (v0.40) =====
function buildVnHub() {
  const m = artMap('vnhub', '바니르의 꽃항구 노아툰', { theme: 'vn', bg: '#2a4a5a', safe: true, home: 'vnhub' });
  m.npcs = ['freyja', 'njord', 'solbi'].map(id => ({ id, x: AP('vnhub', id)[0], y: AP('vnhub', id)[1] }));
  portalTo(m, 'jthub', 'jthub', 'in_vn', '스림헤임 (뇨르드의 배)', { rainbow: true });
  portalTo(m, 'vnfield1', 'vnfield1', 'in_hub', '황금빛 보리 평원');
  return m;
}
function buildVnField1() {
  const m = artMap('vnfield1', '황금빛 보리 평원', { theme: 'vn', bg: '#4a4a2a', home: 'vnhub' });
  m.npcs = [{ id: 'freyjacat', x: AP('vnfield1', 'freyjacat')[0], y: AP('vnfield1', 'freyjacat')[1] }];
  portalTo(m, 'vnhub', 'vnhub', 'in_field', '바니르의 꽃항구 노아툰');
  portalTo(m, 'boarden', 'boarden', 'in_field1', '힐디스빈의 황금 숲 굴', { red: true, req: 'd3', lockMsg: '🔒 굴 입구를 황금 가시덤불이 막고 있다. (메인 퀘스트 「황금 숲 굴의 멧돼지」 진행 시 열림)' });
  portalTo(m, 'vnfield2', 'vnfield2', 'in_field2', '안개 해안 절벽');
  return m;
}
function buildVnField2() {
  const m = artMap('vnfield2', '안개 해안 절벽', { theme: 'vn', bg: '#2a3a44', home: 'vnhub' });
  portalTo(m, 'vnfield1', 'vnfield1', 'in_field1b', '황금빛 보리 평원');
  portalTo(m, 'witchmarsh', 'witchmarsh', 'in_field2', '쌍둥이 마녀의 갈대 늪', { red: true, req: 'd4', lockMsg: '🔒 짙은 안개가 늪으로 가는 계단을 가린다. (메인 퀘스트 「갈대 늪의 쌍둥이 마녀」 진행 시 열림)' });
  portalTo(m, 'valkyrie', 'valkyrie', 'in_field2', '발키리의 구름 결투장', { red: true, req: 'd5', lockMsg: '🔒 큰 계단 위에 금빛 결계가 쳐져 있다. (메인 퀘스트 「발키리의 심판」 진행 시 열림)' });
  return m;
}
function buildBoarDen() {
  const m = artMap('boarden', '힐디스빈의 황금 숲 굴', { theme: 'vn', bg: '#1e1a10', home: 'vnhub', bossRoom: true });
  portalTo(m, 'vnfield1', 'vnfield1', 'in_field1', '황금빛 보리 평원');
  m.exit = ['vnfield1', ...AP('vnfield1', 'in_field1')];
  m.bossMsg = '⚔️ 힐디스빈이 땅을 긁으며 콧김을 뿜는다… (돌진을 그루터기 · 뿌리 기둥에 부딪히게 하면 기절!)';
  return m;
}
function buildWitchMarsh() {
  const m = artMap('witchmarsh', '쌍둥이 마녀의 갈대 늪', { theme: 'vn', bg: '#14201c', home: 'vnhub', bossRoom: true });
  portalTo(m, 'vnfield2', 'vnfield2', 'in_field2m', '안개 해안 절벽');
  m.exit = ['vnfield2', ...AP('vnfield2', 'in_field2m')];
  m.bossMsg = '⚔️ 글로드 · 프로스타: "언니가 쓰러지면 내가 깨우고, 내가 쓰러지면 언니가 깨우지. 히히히…"';
  return m;
}
function buildValkyrie() {
  const m = artMap('valkyrie', '발키리의 구름 결투장', { theme: 'vn', bg: '#3a3440', home: 'vnhub', bossRoom: true });
  portalTo(m, 'vnfield2', 'vnfield2', 'in_field2', '안개 해안 절벽');
  m.exit = ['vnfield2', ...AP('vnfield2', 'in_field2v')];
  m.bossMsg = '⚔️ 브륀힐드: "실 없는 자… 오딘께서 너를 데려오라 하셨다."'; m.bossFace = 'brynhild_1';
  portalTo(m, 'mshub', 'mshub', 'in_valk', '무스펠헤임 (불꽃 비프로스트)', { rainbow: true, reqDone: 'd5', lockMsg: '🔒 무지개 조각이 아직 식어 있다… (4막 「발키리의 심판」 완료 후 열림)' });   // v0.41
  return m;
}

// ===== 5막 · 무스펠헤임 (v0.41) — 용암 강 협곡 · 흑요석 사막 · 마그마 굴은 원화가 오기 전까지 2막 그림을 빌려 씀 =====
function buildMsHub() {
  const m = artMap('mshub', '불꽃 성채 엘드보르', { theme: 'ms', bg: '#2a1410', safe: true, home: 'mshub' });
  m.npcs = ['sinmara', 'logi', 'iska'].map(id => ({ id, x: AP('mshub', id)[0], y: AP('mshub', id)[1] }));
  portalTo(m, 'valkyrie', 'valkyrie', 'in_ms', '발키리의 구름 결투장 (불꽃 비프로스트)', { rainbow: true });
  portalTo(m, 'msfield1', 'msfield1', 'in_hub', '용암 강 협곡');
  return m;
}
function buildMsField1() {
  const m = artMap('msfield1', '용암 강 협곡', { theme: 'ms', bg: '#2a140c', home: 'mshub' });
  portalTo(m, 'mshub', 'mshub', 'in_field', '불꽃 성채 엘드보르');
  portalTo(m, 'skolden', 'skolden', 'in_field1', '스콜의 불타는 굴', { red: true, req: 'e3', lockMsg: '🔒 굴 입구에 불길이 벽처럼 서 있다. (메인 퀘스트 「해를 쫓는 늑대」 진행 시 열림)' });
  portalTo(m, 'msfield2', 'msfield2', 'in_field1', '재의 흑요석 사막');
  return m;
}
function buildMsField2() {
  const m = artMap('msfield2', '재의 흑요석 사막', { theme: 'ms', bg: '#221a18', home: 'mshub' });
  portalTo(m, 'msfield1', 'msfield1', 'in_field2', '용암 강 협곡');
  portalTo(m, 'serpentpit', 'serpentpit', 'in_field2', '용암 뱀의 마그마 굴', { red: true, req: 'e4', lockMsg: '🔒 굴 입구가 굳은 용암으로 막혀 있다. (메인 퀘스트 「마그마 굴의 뱀」 진행 시 열림)' });
  portalTo(m, 'surtthrone', 'surtthrone', 'in_field2', '수르트의 옥좌', { red: true, req: 'e5', lockMsg: '🔒 옥좌로 가는 계단에 불꽃 사슬이 걸려 있다. (메인 퀘스트 「수르트의 옥좌」 진행 시 열림)' });
  return m;
}
function buildSkolDen() {
  const m = artMap('skolden', '스콜의 불타는 굴', { theme: 'ms', bg: '#1e0e08', home: 'mshub', bossRoom: true });
  portalTo(m, 'msfield1', 'msfield1', 'in_skolden', '용암 강 협곡');
  m.start = { x: AP('skolden', 'in_field1')[0], y: AP('skolden', 'in_field1')[1] };
  m.exit = ['msfield1', ...AP('msfield1', 'in_skolden')];
  m.bossMsg = '⚔️ 스콜: "또 너냐. 해는 오늘도 도망치겠지." (돌진이 남긴 불길을 피하라! 세 번 달리면 숨을 고른다)';
  return m;
}
function buildSerpentPit() {
  const m = artMap('serpentpit', '용암 뱀의 마그마 굴', { theme: 'ms', bg: '#1a0c08', home: 'mshub', bossRoom: true });
  portalTo(m, 'msfield2', 'msfield2', 'in_serpent', '재의 흑요석 사막');
  m.exit = ['msfield2', ...AP('msfield2', 'in_serpent')];
  m.bossMsg = '⚔️ 스바르트오름이 용암 구멍 속으로 미끄러져 들어간다… (경고 원을 피하라! 용암이 차오르면 식은 검은 섬 위로)';
  return m;
}
function buildSurtThrone() {
  const m = artMap('surtthrone', '수르트의 옥좌', { theme: 'ms', bg: '#2a0e08', home: 'mshub', bossRoom: true });
  portalTo(m, 'msfield2', 'msfield2', 'in_throne', '재의 흑요석 사막');
  m.exit = ['msfield2', ...AP('msfield2', 'in_throne')];
  m.bossMsg = '⚔️ 사슬에 묶인 수르트의 손에서 검 레바테인이 홀로 뽑혀 나온다…'; m.bossFace = 'surtr';
  if (P && P.quests && P.quests.e5 && P.quests.e5.state === 'done') m.npcs = [{ id: 'surtr', x: AP('surtthrone', 'surtr')[0], y: AP('surtthrone', 'surtr')[1] }];
  portalTo(m, 'nfhub', 'nfhub', 'in_surt', '니플헤임 (옥좌 뒤 김 서린 동굴 길)', { rainbow: true, reqDone: 'e5', lockMsg: '🔒 옥좌 뒤 동굴 길이 불길에 막혀 있다… (5막 「수르트의 옥좌」 완료 후 열림)' });   // v0.43
  return m;
}

// ===== 6막 · 니플헤임 (v0.43 · 원화는 v0.44) =====
function buildNfHub() {
  const m = artMap('nfhub', '엘리바가르 나루', { theme: 'nf', bg: '#1c2634', safe: true, home: 'nfhub', snow: true });
  m.npcs = ['modgudr', 'frosti', 'signy'].map(id => ({ id, x: AP('nfhub', id)[0], y: AP('nfhub', id)[1] }));
  portalTo(m, 'surtthrone', 'surtthrone', 'in_nf', '수르트의 옥좌 (김 서린 동굴 길)', { rainbow: true });
  portalTo(m, 'nffield1', 'nffield1', 'in_hub', '서리 안개 숲');
  portalTo(m, 'hlhub', 'hlhub', 'in_nf', '헬헤임 (굘 다리)', { rainbow: true, reqDone: 'f5', lockMsg: '🔒 굘 다리 위에 금빛 사슬이 걸려 있다… (6막 「세 번째 뿌리」 완료 후 열림)' });   // v0.49
  return m;
}
function buildNfField1() {
  const m = artMap('nffield1', '서리 안개 숲', { theme: 'nf', bg: '#1a2430', home: 'nfhub', snow: true });
  portalTo(m, 'nfhub', 'nfhub', 'in_field', '엘리바가르 나루');
  portalTo(m, 'hvergelmir', 'hvergelmir', 'in_field1', '얼어붙은 샘 흐베르겔미르', { red: true, req: 'f3', lockMsg: '🔒 샘으로 내려가는 길이 얼음벽으로 막혀 있다. (메인 퀘스트 「얼어붙은 샘」 진행 시 열림)' });
  portalTo(m, 'nffield2', 'nffield2', 'in_field1', '엘리바가르 얼음 강');
  return m;
}
function buildNfField2() {
  const m = artMap('nffield2', '엘리바가르 얼음 강', { theme: 'nf', bg: '#182230', home: 'nfhub', snow: true });
  portalTo(m, 'nffield1', 'nffield1', 'in_field1b', '서리 안개 숲');
  portalTo(m, 'mistvale', 'mistvale', 'in_field2', '안개 거인의 골짜기', { red: true, req: 'f4', lockMsg: '🔒 골짜기 입구에 짙은 안개가 벽처럼 서 있다. (메인 퀘스트 「안개 거인의 골짜기」 진행 시 열림)' });
  portalTo(m, 'nidroot', 'nidroot', 'in_field2', '세계수의 세 번째 뿌리', { red: true, req: 'f5', lockMsg: '🔒 뿌리로 내려가는 얼음 계단에 금빛 사슬이 걸려 있다. (메인 퀘스트 「세 번째 뿌리」 진행 시 열림)' });
  return m;
}
function buildHvergelmir() {
  const m = artMap('hvergelmir', '얼어붙은 샘 흐베르겔미르', { theme: 'nf', bg: '#121c28', home: 'nfhub', bossRoom: true, snow: true });
  portalTo(m, 'nffield1', 'nffield1', 'in_field1', '서리 안개 숲');
  m.exit = ['nffield1', ...AP('nffield1', 'in_field1')];
  m.bossMsg = '⚔️ 흐베라: "샘은 기억해. 너 같은 손님은… 처음이야." (보라 장판 = 흐베라가 숨은 샘! 그 위에 서면 회복이 멈춘다)';
  return m;
}
function buildMistvale() {
  const m = artMap('mistvale', '안개 거인의 골짜기', { theme: 'nf', bg: '#141c26', home: 'nfhub', bossRoom: true, snow: true });
  portalTo(m, 'nffield2', 'nffield2', 'in_mist', '엘리바가르 얼음 강');
  m.exit = ['nffield2', ...AP('nffield2', 'in_mist')];
  m.bossMsg = '⚔️ 무르크: "안개는 그림자를 남기지 않는다… 진짜만 빼고." (발밑 그림자가 있는 것이 진짜!)';
  return m;
}
function buildNidRoot() {
  const m = artMap('nidroot', '세계수의 세 번째 뿌리', { theme: 'nf', bg: '#0e1622', home: 'nfhub', bossRoom: true });
  portalTo(m, 'nffield2', 'nffield2', 'in_nid', '엘리바가르 얼음 강');
  m.exit = ['nffield2', ...AP('nffield2', 'in_nid')];
  m.bossMsg = '⚔️ 니드호그: "실 없는 자… 너도 오딘의 사슬을 들고 왔느냐." (안개가 덮이면 얼음 등불 4개를 켜라!)'; m.bossFace = 'nidhogg';
  if (P && P.quests && P.quests.f5 && P.quests.f5.state === 'done') m.npcs = [{ id: 'nidhogg_rest', x: AP('nidroot', 'nidhogg_rest')[0], y: AP('nidroot', 'nidhogg_rest')[1] }];
  return m;
}

// ===== 종막 · 헬헤임 → 비프로스트 (v0.49) =====
function buildHlHub() {
  const m = artMap('hlhub', '헬그린드', { theme: 'hl', bg: '#16141c', safe: true, home: 'hlhub' });
  m.npcs = ['hermod', 'grima', 'baldr'].map(id => ({ id, x: AP('hlhub', id)[0], y: AP('hlhub', id)[1] }));
  portalTo(m, 'nfhub', 'nfhub', 'in_hl', '엘리바가르 나루 (굘 다리)', { rainbow: true });
  portalTo(m, 'hlfield1', 'hlfield1', 'in_hub', '회색 망자의 들');
  return m;
}
function buildHlField1() {
  const m = artMap('hlfield1', '회색 망자의 들', { theme: 'hl', bg: '#1a1a20', home: 'hlhub' });
  portalTo(m, 'hlhub', 'hlhub', 'in_field', '헬그린드');
  portalTo(m, 'gnipa', 'gnipa', 'in_field1', '가름의 굴 그니파헬리르', { red: true, req: 'g2', lockMsg: '🔒 굴 입구에 쇠사슬이 겹겹이 걸려 있다. (메인 퀘스트 「가름의 굴」 진행 시 열림)' });
  portalTo(m, 'hlfield2', 'hlfield2', 'in_field1', '칼날 강 슬리드');
  return m;
}
function buildHlField2() {
  const m = artMap('hlfield2', '칼날 강 슬리드', { theme: 'hl', bg: '#141820', home: 'hlhub' });
  portalTo(m, 'hlfield1', 'hlfield1', 'in_field1b', '회색 망자의 들');
  portalTo(m, 'naglfar', 'naglfar', 'in_field2', '나글파르 선착장', { red: true, req: 'g3', lockMsg: '🔒 선착장으로 가는 부두에 손톱 배의 닻줄이 걸려 있다. (메인 퀘스트 「나글파르 선착장」 진행 시 열림)' });
  portalTo(m, 'shadowhall', 'shadowhall', 'in_field2', '그림자 회랑', { red: true, req: 'g4', lockMsg: '🔒 회랑 문 너머가 칠흑같이 어둡다. (메인 퀘스트 「그림자 회랑」 진행 시 열림)' });
  portalTo(m, 'moat', 'moat', 'in_field2', '엘류드니르 성 해자', { red: true, req: 'g5', lockMsg: '🔒 해자로 내려가는 계단이 독 안개에 잠겨 있다. (메인 퀘스트 「엘류드니르 성 해자」 진행 시 열림)' });
  return m;
}
function buildGnipa() {
  const m = artMap('gnipa', '가름의 굴 그니파헬리르', { theme: 'hl', bg: '#140e10', home: 'hlhub', bossRoom: true });
  portalTo(m, 'hlfield1', 'hlfield1', 'in_field1', '회색 망자의 들');
  m.exit = ['hlfield1', ...AP('hlfield1', 'in_field1')];
  m.bossMsg = '⚔️ 가름: "살아 있는 냄새… 아니, 실 없는 냄새로구나." (보라 고리 밖으로 끌어내면 사슬에 걸려 경직!)';
  return m;
}
function buildNaglfar() {
  const m = artMap('naglfar', '나글파르 선착장', { theme: 'hl', bg: '#10141a', home: 'hlhub', bossRoom: true });
  portalTo(m, 'hlfield2', 'hlfield2', 'in_nag', '칼날 강 슬리드');
  m.exit = ['hlfield2', ...AP('hlfield2', 'in_nag')];
  m.bossMsg = '⚔️ 흐림: "손톱 하나가 모자라 배가 못 떠난다. 네 손톱이면 되겠군." (보라색 손톱 더미를 부숴라!)';
  return m;
}
function buildShadowHall() {
  const m = artMap('shadowhall', '그림자 회랑', { theme: 'hl', bg: '#0c0a10', home: 'hlhub', bossRoom: true });
  portalTo(m, 'hlfield2', 'hlfield2', 'in_shadow', '칼날 강 슬리드');
  m.exit = ['hlfield2', ...AP('hlfield2', 'in_shadow')];
  m.bossMsg = '⚔️ 헬의 그림자가 네 모습을 하고 일어선다… (금빛 빛줄기 안으로 끌어들여야 제대로 피해를 준다!)';
  return m;
}
function buildMoat() {
  const m = artMap('moat', '엘류드니르 성 해자', { theme: 'hl', bg: '#0e1a12', home: 'hlhub', bossRoom: true });
  portalTo(m, 'hlfield2', 'hlfield2', 'in_moat', '칼날 강 슬리드');
  portalTo(m, 'eljudnir', 'eljudnir', 'in_moat', '헬의 옥좌 엘류드니르', { red: true, req: 'g6', lockMsg: '🔒 성문이 굳게 닫혀 있다. (요르문간드를 쓰러뜨리고 메인 퀘스트 「헬의 옥좌」 진행 시 열림)' });
  m.exit = ['hlfield2', ...AP('hlfield2', 'in_moat')];
  m.bossMsg = '⚔️ 독의 해자가 끓어오른다… 세계뱀 요르문간드! (보라 표시 = 머리가 솟을 자리 · 파란 부채꼴 = 독 해일)';
  return m;
}
function buildEljudnir() {
  const m = artMap('eljudnir', '헬의 옥좌 엘류드니르', { theme: 'hl', bg: '#100c12', home: 'hlhub', bossRoom: true });
  portalTo(m, 'moat', 'moat', 'in_castle', '엘류드니르 성 해자');
  m.exit = ['moat', ...AP('moat', 'in_castle')];
  m.bossMsg = '⚔️ 헬: "또 왔구나… 아니, 너는 기억하지 못하겠지." (「삶」 → 검은 쪽 위험 · 「죽음」 → 금빛 쪽 위험)'; m.bossFace = 'hel_1';
  return m;
}
function buildBifrost() {
  const m = artMap('bifrost', '무너지는 비프로스트', { theme: 'hl', bg: '#0a0c18', home: 'hlhub', safe: true, story: true });
  portalTo(m, 'eljudnir', 'hlhub', 'start', '헬그린드', { rainbow: true, reqDone: 'g6', lockMsg: '🌈 뒤쪽 다리가 이미 무너져 내렸다… 앞으로 걸어가자!' });
  return m;
}

const MAP_BUILDERS = { showroom: buildShowroom, town: buildTown, field: buildField, cave: buildCave, arena: buildArena, alfhub: buildAlfHub, alffield: buildAlfField, thorn: buildThorn, alfarena: buildAlfArena,
  svhub: buildSvHub, svfield1: buildSvField1, svfield2: buildSvField2, forge: buildForge, smithy: buildSmithy, hoard: buildHoard, jthub: buildJtHub,
  jtfield1: buildJtField1, jtfield2: buildJtField2, mtcave: buildMtCave, utgard: buildUtgard, hrungnir: buildHrungnir,
  vnhub: buildVnHub, vnfield1: buildVnField1, vnfield2: buildVnField2, boarden: buildBoarDen, witchmarsh: buildWitchMarsh, valkyrie: buildValkyrie,
  mshub: buildMsHub, msfield1: buildMsField1, msfield2: buildMsField2, skolden: buildSkolDen, serpentpit: buildSerpentPit, surtthrone: buildSurtThrone,
  nfhub: buildNfHub, nffield1: buildNfField1, nffield2: buildNfField2, hvergelmir: buildHvergelmir, mistvale: buildMistvale, nidroot: buildNidRoot,
  hlhub: buildHlHub, hlfield1: buildHlField1, hlfield2: buildHlField2, gnipa: buildGnipa, naglfar: buildNaglfar, shadowhall: buildShadowHall, moat: buildMoat, eljudnir: buildEljudnir, bifrost: buildBifrost };
const MAP_CACHE = {};
// v0.40: 포탈(게이트 · 비프로스트 포함)을 작은 원 대신 길쭉한 선으로 — 걸어 들어오는 쪽(안쪽)에 수직으로 눕힘
const PORTAL_HALF = 1.8, PORTAL_HIT = 0.75;
function shapePortals(m) {
  for (const p of m.portals) {
    if (p.ax != null) continue;
    let vx = 0, vy = 0;
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const r of [1.5, 2.5, 3.5]) if (!m.isBlocked(p.x + c * r, p.y + s * r)) { vx += c; vy += s; } }
    if (Math.hypot(vx, vy) < 0.5) { vx = m.start.x - p.x; vy = m.start.y - p.y; }
    const l = Math.hypot(vx, vy) || 1, nx = vx / l, ny = vy / l, tx = -ny, ty = nx;
    const reach = sg => { let d = 0; for (let t = 0.1; t <= PORTAL_HALF + 1e-6; t += 0.1) { const x = p.x + tx * t * sg, y = p.y + ty * t * sg; if (m.isBlocked(x, y) && m.isBlocked(x + nx * 0.5, y + ny * 0.5)) break; d = t; } return Math.max(0.7, d); };
    const d1 = reach(1), d2 = reach(-1);
    p.ax = p.x + tx * d1; p.ay = p.y + ty * d1; p.bx = p.x - tx * d2; p.by = p.y - ty * d2; p.nx = nx; p.ny = ny;
  }
}
function portalDist(p, x, y) {   // 점과 포탈 선분 사이 거리
  if (p.ax == null) return Math.hypot(p.x - x, p.y - y);
  const dx = p.bx - p.ax, dy = p.by - p.ay, L = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((x - p.ax) * dx + (y - p.ay) * dy) / L));
  return Math.hypot(p.ax + dx * t - x, p.ay + dy * t - y);
}
// v0.40: 제작자 모드 쇼룸 — 서막 최종 보스 맵 그림을 빌림 (몬스터 · 보스 잠금 없음, 새싹 마을로 나가는 포탈 하나)
if (typeof MAP_ART !== 'undefined' && MAP_ART.arena && !MAP_ART.showroom) MAP_ART.showroom = Object.assign({}, MAP_ART.arena, { pts: Object.assign({ center: [MAP_ART.arena.uniques[0].x, MAP_ART.arena.uniques[0].y] }, MAP_ART.arena.pts), spawns: [], uniques: [] });
function buildShowroom() {
  const m = artMap('showroom', '🧪 제작자 쇼룸', { ambient: '#d9e4ff', bg: '#20242c', home: 'town', showroom: true });
  const [x, y] = AP('showroom', 'field'); m.portals.push({ x, y, to: 'town', tx: TOWN_ART.eastIn[0], ty: TOWN_ART.eastIn[1], label: '새싹 마을 (쇼룸 나가기)' });
  m.start = { x: AP('showroom', 'center')[0] + 3, y: AP('showroom', 'center')[1] + 3 };
  return m;
}
function getMap(id) { if (!MAP_CACHE[id]) { MAP_CACHE[id] = MAP_BUILDERS[id](); shapePortals(MAP_CACHE[id]); } return MAP_CACHE[id]; }
