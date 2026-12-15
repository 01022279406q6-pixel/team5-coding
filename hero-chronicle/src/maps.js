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

function buildTown() {
  const m = newMap('town', '새싹 마을', 30, 30, T.GRASS); const r = mulberry32(11);
  m.ambient = '#bfe9ff';
  for (let i = 0; i < m.tiles.length; i++) if (r() < 0.12) m.tiles[i] = T.FLOWER;
  wigglePath(m, [[2, 14], [28, 14]], 2, T.PATH, () => 0.99);
  wigglePath(m, [[14, 3], [14, 26]], 2, T.PATH, () => 0.0);
  for (let j = 10; j <= 19; j++) for (let i = 10; i <= 19; i++) m.set(i, j, T.STONE);
  carveEllipse(m, 24.5, 24.5, 2.6, 2, T.WATER);
  m.objs.push({ t: 'fountain', x: 15, y: 15, sort: 30 }); m.blockRect(14, 14, 2, 2);
  house(m, 4, 5, 5, 4, '#d9534f', '촌장의 집');
  house(m, 19, 4, 5, 4, '#3f87d6', '잡화점');
  house(m, 4, 19, 5, 4, '#7a5c3e', '대장간');
  house(m, 21, 18, 4, 4, '#b65bd6', '전직의 전당');
  for (let i = 0; i < 30; i++) { tree(m, i, 0, 1.1); tree(m, i, 29, 1.1); if (i < 12 || i > 17) { tree(m, 0, i, 1.1); } if (i < 13 || i > 16) tree(m, 29, i, 1.1); }
  for (let k = 0; k < 26; k++) { const x = 1 + Math.floor(r() * 28), y = 1 + Math.floor(r() * 28); if (m.get(x, y) === T.GRASS || m.get(x, y) === T.FLOWER) if (!nearPath(m, x, y, 1) && !m.block[y * 30 + x]) tree(m, x, y, 0.8 + r() * 0.4); }
  m.npcs = [
    { id: 'chief', x: 7.5, y: 10.5 }, { id: 'merchant', x: 21.5, y: 9.2 }, { id: 'smith', x: 9.6, y: 20.5 },
    { id: 'trainer', x: 20.2, y: 19.8 }, { id: 'mina', x: 17.5, y: 11.2 }, { id: 'stone', x: 11.5, y: 17.5 },
  ];
  for (const n of m.npcs) m.block[Math.floor(n.y) * m.w + Math.floor(n.x)] = 0;
  m.portals.push({ x: 28.5, y: 15, to: 'field', tx: 3, ty: 33, label: '햇살 들판' });
  m.start = { x: 15, y: 17.5 };
  m.safe = true;
  return m;
}

function buildField() {
  const W = 66, H = 66; const m = newMap('field', '햇살 들판', W, H, T.GRASS); const r = mulberry32(2024);
  m.ambient = '#d4f5c0';
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const n = Math.sin(i * 0.31) * Math.cos(j * 0.27) + Math.sin((i + j) * 0.11); if (n > 1.15) m.set(i, j, T.FLOWER); }
  // 고블린 진지
  for (let j = 2; j <= 15; j++) for (let i = 20; i <= 46; i++) if (r() < 0.9) m.set(i, j, T.DIRT);
  wigglePath(m, [[1, 33], [20, 32], [33, 33], [33, 16], [33, 3]], 2, T.PATH, r);
  wigglePath(m, [[33, 33], [46, 40], [57, 57]], 2, T.PATH, r);
  carveEllipse(m, 16, 48, 5, 3.5, T.WATER); carveEllipse(m, 50, 26, 3.5, 4.5, T.WATER); carveEllipse(m, 8, 16, 3, 2.5, T.WATER);
  // 테두리 숲
  for (let i = 0; i < W; i++) for (const j of [0, 1, H - 1, H - 2]) tree(m, i, j, 1.1 + r() * 0.3);
  for (let j = 0; j < H; j++) for (const i of [0, W - 1, W - 2]) if (!(i === 0 && j >= 32 && j <= 35)) tree(m, i, j, 1.1 + r() * 0.3);
  for (let i = 31; i <= 35; i++) { m.block[0 * W + i] = 0; m.block[1 * W + i] = 0; m.objs = m.objs.filter(o => !(o.t === 'tree' && o.y < 2 && o.x > 31 && o.x < 36)); }
  // 울타리·천막
  for (let i = 20; i <= 46; i++) if (i < 31 || i > 35) m.objs.push({ t: 'fence', x: i + 0.5, y: 16.5, sort: i + 17 }), m.block[16 * W + i] = 1;
  const tents = [[24, 5], [40, 5], [26, 11], [41, 11]];
  for (const [x, y] of tents) { m.objs.push({ t: 'tent', x, y, sort: x + y + 3 }); m.blockRect(x, y, 2, 2); }
  m.objs.push({ t: 'fire', x: 33.5, y: 9.5, sort: 43 }); m.block[9 * W + 33] = 1;
  // 나무·바위
  const avoid = [[12, 30, 4], [14, 42, 3], [27, 45, 3], [30, 24, 3], [43, 22, 4], [48, 15, 3]];
  for (let k = 0; k < 330; k++) {
    const x = 2 + Math.floor(r() * (W - 4)), y = 2 + Math.floor(r() * (H - 4)); const t = m.get(x, y);
    if ((t !== T.GRASS && t !== T.FLOWER) || nearPath(m, x, y, 1)) continue;
    if (avoid.some(([ax, ay, ar]) => Math.hypot(ax - x, ay - y) < ar)) continue;
    if (x < 6 && y > 29 && y < 37) continue;
    if (r() < 0.85) tree(m, x, y, 0.8 + r() * 0.5, r() < 0.2 ? 1 : 0); else rock(m, x, y);
  }
  m.objs.push({ t: 'sign', x: 5.5, y: 31.5, text: '← 새싹 마을', sort: 37 });
  m.objs.push({ t: 'sign', x: 33.5, y: 19.5, text: '↑ 고블린 진지', sort: 53 });
  m.objs.push({ t: 'sign', x: 52.5, y: 50.5, text: '↘ 이끼 동굴', sort: 103 });
  m.objs.push({ t: 'cave', x: 58, y: 58, sort: 118 });
  m.portals.push({ x: 1.2, y: 34, to: 'town', tx: 27, ty: 15, label: '새싹 마을' });
  m.portals.push({ x: 58.5, y: 58.5, to: 'cave', tx: 6, ty: 6, label: '이끼 동굴' });
  m.portals.push({ x: 34, y: 2.6, to: 'arena', tx: 12, ty: 19.5, label: '그롬의 진영', red: true, req: 'm5' });
  m.spawns = [
    { x: 12, y: 30, r: 5, type: 'slime', n: 7 }, { x: 8, y: 40, r: 4, type: 'slime', n: 4 }, { x: 15, y: 41, r: 4, type: 'pslime', n: 6 },
    { x: 26, y: 46, r: 5, type: 'dog', n: 5 }, { x: 22, y: 22, r: 5, type: 'dog', n: 4 }, { x: 30, y: 25, r: 4, type: 'mush', n: 5 }, { x: 40, y: 50, r: 5, type: 'mush', n: 5 },
    { x: 43, y: 23, r: 5, type: 'gob', n: 6 }, { x: 48, y: 15, r: 4, type: 'gobA', n: 4 }, { x: 54, y: 36, r: 4, type: 'gob', n: 4 },
    { x: 27, y: 8, r: 4, type: 'gobW', n: 4 }, { x: 39, y: 9, r: 4, type: 'gobS', n: 3 }, { x: 33, y: 12, r: 3, type: 'gobW', n: 2 },
  ];
  m.start = { x: 3, y: 33 };
  return m;
}

function buildCave() {
  const W = 46, H = 46; const m = newMap('cave', '이끼 동굴', W, H, T.WALL); const r = mulberry32(77);
  m.ambient = '#9fb7c9'; m.dark = true;
  const rooms = [[6, 6, 4, 3.5], [16, 8, 4.5, 3.5], [11, 19, 4, 4], [22, 22, 5, 4], [33, 14, 4.5, 4], [36, 27, 5.5, 4.5], [26, 35, 5, 4], [38, 39, 5.5, 4.5]];
  for (let k = 0; k < rooms.length; k++) {
    const [x, y, rx, ry] = rooms[k]; carveEllipse(m, x, y, rx, ry, T.CAVE);
    if (k > 0) carveLine(m, Math.floor(rooms[k - 1][0]), Math.floor(rooms[k - 1][1]), Math.floor(x), Math.floor(y), 2, T.CAVE);
  }
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) if (m.get(i, j) === T.CAVE && r() < 0.035) { m.objs.push({ t: 'crystal', x: i + 0.5, y: j + 0.5, c: r() < 0.5 ? '#7ff5d4' : '#a98bff', sort: i + j + 1 }); }
  for (let k = 0; k < 40; k++) { const x = 1 + Math.floor(r() * (W - 2)), y = 1 + Math.floor(r() * (H - 2)); if (m.get(x, y) === T.CAVE && Math.hypot(x - 6, y - 6) > 4 && r() < 0.5) { const cnt = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([a, b]) => m.get(x + a, y + b) === T.CAVE).length; if (cnt === 4) rock(m, x, y); } }
  m.portals.push({ x: 4.2, y: 4.6, to: 'field', tx: 56, ty: 56, label: '햇살 들판' });
  m.spawns = [
    { x: 16, y: 8, r: 3, type: 'bat', n: 4 }, { x: 11, y: 19, r: 3, type: 'mslime', n: 4 }, { x: 22, y: 22, r: 4, type: 'bat', n: 3 }, { x: 22, y: 22, r: 4, type: 'golem', n: 2 },
    { x: 33, y: 14, r: 3, type: 'mslime', n: 4 }, { x: 26, y: 35, r: 4, type: 'golem', n: 3 }, { x: 26, y: 35, r: 4, type: 'bat', n: 2 },
  ];
  m.uniques = [{ type: 'batChief', x: 37, y: 27 }, { type: 'kingSlime', x: 39, y: 40 }];
  m.start = { x: 6, y: 6 };
  return m;
}

function buildArena() {
  const W = 25, H = 25; const m = newMap('arena', '그롬의 진영', W, H, T.WALL);
  m.ambient = '#ffd9b0';
  carveEllipse(m, 12.5, 12.5, 10.5, 10.5, T.ARENA);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; m.objs.push({ t: 'torch', x: 12.5 + Math.cos(a) * 9.6, y: 12.5 + Math.sin(a) * 9.6, sort: 25 + Math.cos(a) * 9.6 + Math.sin(a) * 9.6 }); }
  m.objs.push({ t: 'banner', x: 12.5, y: 2.6, sort: 15 });
  m.portals.push({ x: 12.5, y: 22.2, to: 'field', tx: 34, ty: 5, label: '햇살 들판' });
  m.uniques = [{ type: 'grom', x: 12.5, y: 8 }];
  m.start = { x: 12.5, y: 19.5 };
  m.bossRoom = true;
  return m;
}

const MAP_BUILDERS = { town: buildTown, field: buildField, cave: buildCave, arena: buildArena };
const MAP_CACHE = {};
function getMap(id) { if (!MAP_CACHE[id]) MAP_CACHE[id] = MAP_BUILDERS[id](); return MAP_CACHE[id]; }
