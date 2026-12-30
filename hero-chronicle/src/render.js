// ===== 그리기 =====
function W2S(x, y) { return [(x - y) * HW - G.cam.x + CW / 2, (x + y) * HH - G.cam.y + CH / 2]; }
function worldTransform() { // 바닥 평면 좌표계 (월드 1칸 = 1)
  const ox = -G.cam.x + CW / 2, oy = -G.cam.y + CH / 2;
  ctx.setTransform(HW * DPR, HH * DPR, -HW * DPR, HH * DPR, ox * DPR, oy * DPR);
}
function screenTransform() { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
function shade(hex, f) { // f>0 밝게, f<0 어둡게
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  let r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
  if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function shadow(sx, sy, rx) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(sx, sy, rx, rx * 0.45, 0, 0, 7); ctx.fill(); }
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// --- 사람형 캐릭터 ---
function drawHumanoid(sx, sy, o) {
  const s = o.size || 1; const t = o.walk || 0; const bob = o.moving ? Math.abs(Math.sin(t)) * 2.5 : Math.sin(G.time * 2.2 + (o.seed || 0)) * 0.8;
  const flip = o.flip ? -1 : 1;
  shadow(sx, sy, 13 * s);
  ctx.save(); ctx.translate(sx, sy - bob); ctx.scale(flip * s, s);
  const leg = o.moving ? Math.sin(t) * 4 : 0;
  // 다리
  ctx.fillStyle = shade(o.body, -0.45); rrect(-6 + leg * 0.5, -12, 5, 12, 2); ctx.fill(); rrect(1 - leg * 0.5, -12, 5, 12, 2); ctx.fill();
  // 몸통
  ctx.fillStyle = o.body; rrect(-9, -30, 18, 20, 6); ctx.fill();
  ctx.fillStyle = shade(o.body, 0.25); rrect(-9, -30, 18, 6, 4); ctx.fill();
  ctx.fillStyle = shade(o.body, -0.3); ctx.fillRect(-9, -14, 18, 3);
  if (o.cape) { ctx.fillStyle = o.cape; ctx.beginPath(); ctx.moveTo(-9, -28); ctx.lineTo(-13, -8); ctx.lineTo(-4, -10); ctx.closePath(); ctx.fill(); }
  // 무기 (뒤쪽 팔)
  const sw = o.swing > 0 ? (1 - o.swing / 0.25) : -1;
  drawWeapon(o.weapon, sw, o.wcol);
  // 머리
  ctx.fillStyle = '#ffdcb8'; ctx.beginPath(); ctx.arc(0, -39, 10, 0, 7); ctx.fill();
  ctx.fillStyle = o.hair || '#5b3a1e';
  ctx.beginPath(); ctx.arc(0, -42, 10.5, Math.PI * 1.05, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(-6, -41, 5, 0, 7); ctx.fill();
  if (o.elf) { ctx.fillStyle = '#ffdcb8'; ctx.beginPath(); ctx.moveTo(-7, -42); ctx.lineTo(-17, -50); ctx.lineTo(-8, -36); ctx.closePath(); ctx.fill(); }
  if (o.beard) { ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.arc(2, -32, 6.5, 0, Math.PI); ctx.fill(); }
  // 눈
  ctx.fillStyle = '#2b2233'; ctx.fillRect(2, -40, 2.4, 3.6); ctx.fillRect(6.5, -40, 2.4, 3.6);
  ctx.fillStyle = 'rgba(255,120,120,.35)'; ctx.beginPath(); ctx.arc(8, -35, 2.2, 0, 7); ctx.fill();
  if (o.hat === 'wizard') { ctx.fillStyle = o.body; ctx.beginPath(); ctx.moveTo(-12, -46); ctx.lineTo(12, -46); ctx.lineTo(-2, -66); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffd84d'; ctx.fillRect(-12, -47, 24, 3); }
  if (o.hat === 'hood') { ctx.fillStyle = shade(o.body, -0.2); ctx.beginPath(); ctx.arc(0, -42, 12, Math.PI * 1.0, Math.PI * 2.0); ctx.fill(); ctx.fillRect(-12, -42, 4, 10); }
  if (o.hat === 'band') { ctx.fillStyle = '#e94b3c'; ctx.fillRect(-10.5, -47, 21, 4); ctx.fillRect(-14, -46, 5, 2); }
  if (o.hat === 'helm') { ctx.fillStyle = '#c9d1db'; ctx.beginPath(); ctx.arc(0, -43, 11, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#8f99a6'; ctx.fillRect(-11, -44, 22, 3); }
  if (o.hat === 'feather') { ctx.fillStyle = '#3f7f4a'; ctx.beginPath(); ctx.ellipse(0, -47, 12, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.ellipse(-8, -54, 3, 8, -0.6, 0, 7); ctx.fill(); }
  if (o.ribbon) { ctx.fillStyle = '#ff5fa2'; ctx.beginPath(); ctx.moveTo(-6, -50); ctx.lineTo(-14, -55); ctx.lineTo(-14, -45); ctx.closePath(); ctx.moveTo(-6, -50); ctx.lineTo(2, -55); ctx.lineTo(2, -45); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(-6, -50, 2.5, 0, 7); ctx.fill(); }
  ctx.restore();
  if (o.hurt > 0) { ctx.globalAlpha = o.hurt * 2; ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.arc(sx, sy - 30 * s, 16 * s, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
}
function drawWeapon(w, sw, col) {
  ctx.save(); ctx.translate(8, -22);
  const rot = sw >= 0 ? -1.6 + sw * 2.6 : -0.5 + Math.sin(G.time * 2) * 0.05; ctx.rotate(rot);
  ctx.fillStyle = '#ffdcb8'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, 7); ctx.fill();
  if (w === 'sword') { ctx.fillStyle = '#7a5230'; ctx.fillRect(-1.5, -6, 3, 6); ctx.fillStyle = '#d8b04a'; ctx.fillRect(-5, -7, 10, 2.5); ctx.fillStyle = col || '#e8eef5'; ctx.beginPath(); ctx.moveTo(-2.5, -7); ctx.lineTo(2.5, -7); ctx.lineTo(2, -28); ctx.lineTo(0, -32); ctx.lineTo(-2, -28); ctx.closePath(); ctx.fill(); }
  else if (w === 'staff') { ctx.fillStyle = '#8b5a2b'; ctx.fillRect(-1.5, -30, 3, 38); ctx.fillStyle = col || '#a98bff'; ctx.beginPath(); ctx.arc(0, -33, 5, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(200,180,255,.35)'; ctx.beginPath(); ctx.arc(0, -33, 8 + Math.sin(G.time * 5) * 1.5, 0, 7); ctx.fill(); }
  else if (w === 'dagger') { ctx.fillStyle = '#333'; ctx.fillRect(-1.2, -4, 2.4, 5); ctx.fillStyle = col || '#dfe6ee'; ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(2, -4); ctx.lineTo(0, -17); ctx.closePath(); ctx.fill(); }
  else if (w === 'bow') { ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-4, -8, 14, -1.2, 1.2); ctx.stroke(); ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-4 + 14 * Math.cos(-1.2), -8 + 14 * Math.sin(-1.2)); ctx.lineTo(-4 + 14 * Math.cos(1.2), -8 + 14 * Math.sin(1.2)); ctx.stroke(); }
  else if (w === 'knuckle') { ctx.fillStyle = col || '#ffb347'; ctx.beginPath(); ctx.arc(0, -2, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#c77d1c'; ctx.fillRect(-5, -5, 10, 2); }
  else if (w === 'axe') { ctx.fillStyle = '#7a5230'; ctx.fillRect(-1.5, -26, 3, 30); ctx.fillStyle = '#b8c2cc'; ctx.beginPath(); ctx.moveTo(1, -26); ctx.quadraticCurveTo(14, -22, 12, -12); ctx.lineTo(1, -16); ctx.closePath(); ctx.fill(); }
  else if (w === 'spear') { ctx.fillStyle = '#7a5230'; ctx.fillRect(-1.2, -30, 2.4, 36); ctx.fillStyle = '#d0d6dc'; ctx.beginPath(); ctx.moveTo(-3, -30); ctx.lineTo(3, -30); ctx.lineTo(0, -38); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function playerLook() {
  const c = jobRoot(P.cls); const w = P.equip.weapon ? P.equip.weapon.wtype : CLASS_WEAPON[c];   // v0.33: 2차 직업은 1차 직업 모습(원화가 오기 전까지)
  const o = { body: CLASSES[P.cls].color, weapon: w, hair: '#5b3a1e' };
  if (c === 'mage') o.hat = 'wizard'; if (c === 'assassin') o.hat = 'hood'; if (c === 'fighter') o.hat = 'band'; if (c === 'warrior') { o.hat = 'helm'; o.cape = '#c0392b'; } if (c === 'archer') o.hat = 'feather';
  if (P.equip.weapon && P.equip.weapon.rarity >= 3) o.wcol = RARITY[P.equip.weapon.rarity].color;
  o.ribbon = P.deco.ribbon && c !== 'mage' && c !== 'assassin';
  return o;
}
// --- 용사 스프라이트 (초보자·전사: 원화 / 그 외 직업: 기존 도형 캐릭터) ---
const HERO_SPR_CLS = { beginner: 1, warrior: 1, mage: 1, archer: 1, assassin: 1, fighter: 1 };
// v0.25: 1차 직업 외형 원화(art/cut_jobs.py) — 있으면 <직업>_<성별>_<동작>_<방향>. 달리기 그림(run1·run2)이 있으면 쓰고, 없으면 대기 그림 + 흔들림
// v0.70: 초보자도 움직이는 원화(아트 요청서 R3, art/cut_r3_hero.py → beginner_<성별>_<idle|atk|walk|run>_<방향> 프레임 띠). 예전 멈춘 그림(<성별>_idle_<방향> 등)은 띠를 불러오기 전 대신 씀
const HERO_JOB_ART = { beginner: 1, warrior: 1, mage: 1, archer: 1, assassin: 1, fighter: 1 };
function heroDir(a) { // 월드 방향각 → 화면 기준 4방향
  const dx = (Math.cos(a) - Math.sin(a)) * HW, dy = (Math.cos(a) + Math.sin(a)) * HH;
  if (Math.abs(dx) > Math.abs(dy) * 1.1) return dx < 0 ? 'left' : 'right';
  return dy > 0 ? 'front' : 'back';
}
// 되풀이하는 프레임 띠의 몇 번째 장인지. pp: 처음 자세로 돌아오지 않는 원화는 앞으로 갔다가 거꾸로 돌아옴 (v0.76)
function stripFrame(M, t) { t = Math.floor(t); if (!M.pp) return t % M.n; const c = t % (2 * M.n - 2); return c < M.n ? c : 2 * M.n - 2 - c; }
function heroImg(name) { return artImg('media/hero/' + name + '.webp'); }
for (const k in CREATE_ART) heroImg('create_' + k);   // v1.03 캐릭터 생성 창 — 가장 먼저 보이므로 먼저 불러옴
for (const k in HERO_ART) if (!/_(atk|walk|run)/.test(k)) ldLater(() => heroImg(k));   // v1.05: 나머지는 뒤에서 차례로 (loading.js)
function drawHeroSprite(sx, sy, o) { // 그렸으면 true
  const g = (P.gender === 'f') ? 'f' : 'm';
  // 동작: 공격 > 뛰기(왼발·오른발) > 걷기(왼발·모음·오른발·모음) > 대기
  let pose = 'idle', ph = 0;
  if (o.swing > 0) pose = 'atk';
  else if (o.moving && PS.running) { ph = Math.floor((o.walk || 0) / 2.4) % 2; pose = ph ? 'run2' : 'run1'; }
  else if (o.moving) { ph = Math.floor((o.walk || 0) / 1.5) % 4; pose = ['walk1', 'idle', 'walk2', 'idle'][ph]; }
  const ac = classLine(P.cls).find(c => c !== 'beginner' && HERO_ART[c + '_' + g + '_idle_front']) || jobRoot(P.cls);   // v0.33: 2차 직업 원화가 없으면 1차 직업 원화
  const base = (HERO_JOB_ART[ac] || CLASSES[ac].tier >= 2) && HERO_ART[ac + '_' + g + '_idle_front'] ? ac + '_' + g : g;
  if (pose === 'run2' && base !== g && !HERO_ART[base + '_run2_front']) pose = 'run1';   // 직업 달리기 그림이 한 장뿐이면 두 박자 모두 그 그림
  let name = base + '_' + pose + '_' + heroDir(PS.face);
  let meta = HERO_ART[name], im = meta ? heroImg(name) : null;   // 그림 정보가 없는 이름은 불러오지 않음(404 방지)
  // v0.29: 직업별 움직이는 걷기·달리기(프레임 띠). 한쪽만 있으면 그걸로 대신(걷기만 있으면 빠르게 재생)
  if (o.moving && !(o.swing > 0) && base !== g) {
    const want = PS.running ? 'run' : 'walk', alt = PS.running ? 'walk' : 'run';
    const rb = jobRoot(P.cls) + '_' + g;   // v0.38: 2차 달리기 그림이 없으면 1차 직업 달리기
    for (const [b0, p] of [[base, want], [base, alt], [rb, want], [rb, alt]]) {
      const nm = b0 + '_' + p + '_' + heroDir(PS.face), M = HERO_ART[nm]; if (!M || !M.n) continue;
      const img = heroImg(nm); if (!img.complete || !img.naturalWidth) continue;
      const sp = p === want ? 1 : (PS.running ? 1.5 : 0.75);
      PS.animT = (PS.animT || 0); const fi = Math.floor(PS.animT * M.fps * sp) % M.n;
      const k = 0.33 * (o.size || 1);
      shadow(sx, sy, 20 * (o.size || 1));
      ctx.drawImage(img, fi * M.w, 0, M.w, M.h, sx - M.ax * k, sy - M.ay * k, M.w * k, M.h * k);
      if (o.hurt > 0) { ctx.globalAlpha = Math.min(0.5, o.hurt * 2); ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.ellipse(sx, sy - M.ay * k * 0.5, M.w * k * 0.45, M.ay * k * 0.5, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      return true;
    }
  }
  if (!meta || !im.complete || !im.naturalWidth) { name = base + '_idle_' + heroDir(PS.face); meta = HERO_ART[name]; im = meta ? heroImg(name) : null; }
  if (!meta || !im.complete || !im.naturalWidth) { name = g + '_idle_' + heroDir(PS.face); meta = HERO_ART[name]; im = meta ? heroImg(name) : null; }
  if (!meta || !im.complete || !im.naturalWidth) return false;
  const k = 0.33 * (o.size || 1);
  if (meta.n > 1) {   // v0.38: 2차 직업 대기·공격도 움직이는 그림(프레임 띠)
    const prog = pose === 'atk' ? (o.swing > 0.25 ? (G.time * 2.5) % 1 : Math.max(0, Math.min(0.999, 1 - o.swing / 0.25))) : -1;
    const fi = prog >= 0 ? Math.floor(prog * meta.n) : stripFrame(meta, G.time * (meta.fps || 10));
    shadow(sx, sy, 20 * (o.size || 1));
    ctx.drawImage(im, fi * meta.w, 0, meta.w, meta.h, sx - meta.ax * k, sy - meta.ay * k, meta.w * k, meta.h * k);
    if (o.hurt > 0) { ctx.globalAlpha = Math.min(0.5, o.hurt * 2); ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.ellipse(sx, sy - meta.ay * k * 0.5, meta.w * k * 0.45, meta.ay * k * 0.5, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    return true;
  }
  const bob = o.moving ? (PS.running ? 2.5 : 1.2) * Math.abs(Math.sin((o.walk || 0) * (PS.running ? 1.3 : 2.1))) : Math.sin(G.time * 2.2) * 0.6;
  const sway = 0;
  shadow(sx, sy, 20 * (o.size || 1));
  ctx.save(); ctx.translate(sx, sy - bob); ctx.rotate(sway);
  ctx.drawImage(im, -meta.ax * k, -meta.ay * k, meta.w * k, meta.h * k);
  ctx.restore();
  if (o.hurt > 0) { ctx.globalAlpha = Math.min(0.5, o.hurt * 2); ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.ellipse(sx, sy - meta.ay * k * 0.5, meta.w * k * 0.45, meta.ay * k * 0.5, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  return true;
}
function faceFlip(a) { return ((Math.cos(a) - Math.sin(a)) < 0); }

// --- 몬스터 ---
function drawMob(m) {
  if (m.d.pastme && j3DrawPast(m)) { const [px, py] = W2S(m.x, m.y); drawMobUI(m, px, py, m.size); return; }   // v0.77
  if (hbDrawMob(m)) return;   // v0.54 하드 소품형 몬스터
  if (m.hidden) return;
  const g = m.gim; let fly = 0;   // v0.32: 파프니르가 날아오르고(fly) 내려앉는(land) 높이
  if (g && g.ph === 'fly') fly = 1 - g.t / g.flyMax; else if (g && g.ph === 'land') fly = Math.max(0, g.t / g.landMax);
  const J = m.judg; if (J && J.ph === 'rise') fly = 1 - Math.max(0, J.t) / JUDG_RISE; else if (J && J.ph === 'land') fly = Math.max(0, J.t / JUDG_LAND);   // v0.40 브륀힐드
  if (m.ember && m.ember.ph === 'rise') fly = 1 - Math.max(0, m.ember.t) / EMBER_RISE;   // v0.41 레바테인
  if (m.d.phantom && fly <= 0) { ctx.save(); ctx.globalAlpha = 0.62 + 0.12 * Math.sin(G.time * 5 + m.id); drawMob0(m); ctx.restore(); return; }
  if (fly > 0) { ctx.save(); ctx.globalAlpha = 1 - fly * 0.85; ctx.translate(0, -fly * fly * 520); drawMob0(m); ctx.restore(); return; }
  drawMob0(m);
}
function drawMob0(m) {
  const [sx, sy0] = W2S(m.x, m.y); const s = m.size * (G.map.mobScale || 1); const d = m.d;
  let sy = sy0; if (m.jump) { const k = 1 - m.wind / 1.1; const jx = m.jump.sx + (m.jump.tx - m.jump.sx) * k, jy = m.jump.sy + (m.jump.ty - m.jump.sy) * k; const [a, b] = W2S(jx, jy); shadow(a, b, 20 * s); ctx.save(); ctx.translate(a - sx, b - sy - Math.sin(k * Math.PI) * 90); drawMobBody(m, sx, sy, s, d); ctx.restore(); return drawMobUI(m, sx, sy, s); }
  if (!d.mistclone) shadow(sx, sy, (d.shape === 'bat' ? 9 : 14) * s);   // v0.43 무르크의 안개 분신은 그림자가 없음
  if (m.mistOn) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sx, sy, 22 * s, 9 * s, 0, 0, 7); ctx.fill(); }
  drawMobBody(m, sx, sy, s, d); drawMobUI(m, sx, sy, s);
}
// --- v0.10: 원화 스프라이트 (art/cut_mobs.py → MOB_ART). 없으면 아래 도형 그리기로 대체 ---
// 종류별 키(도형 단위, ×크기·맵 배율). 박쥐류는 날개 포함 높이, hover 는 땅에서 뜬 높이
const MOB_SPR = {
  slime: { h: 30 }, fslime: { h: 30 }, pslime: { h: 30 }, mslime: { h: 32 }, kingSlime: { h: 30 },
  dog: { h: 36 }, mush: { h: 38 },
  gob: { h: 56 }, gobA: { h: 56 }, gobW: { h: 60 }, gobS: { h: 62 }, grom: { h: 62 },
  bat: { h: 34, hover: 16 }, batChief: { h: 34, hover: 18 }, golem: { h: 60 },
  // 1막 몬스터
  deer: { h: 62 }, vine: { h: 54 }, shade: { h: 52, hover: 10 }, thornGolem: { h: 74 }, elfguard: { h: 76 }, lightbat: { h: 46, hover: 14 },
  // 1막 보스
  mothQueen: { h: 40, hover: 20 }, thornGuard: { h: 64 }, elfCaptain: { h: 64 },
  // v0.32 2막 몬스터 · 보스 (원화가 움직이는 프레임 띠)
  cinder: { h: 32 }, emberbat: { h: 44, hover: 16 }, automaton: { h: 64 }, beetle: { h: 42 }, lavalizard: { h: 40 }, greedghost: { h: 64, hover: 8 }, forgeknight: { h: 74 },
  forgeGolem: { h: 40 }, brokk: { h: 38 }, fafnir: { h: 40 },
  // v0.35 3막 몬스터 · 네임드 · 보스
  snowjelly: { h: 34 }, frostwolf: { h: 44 }, icewisp: { h: 48, hover: 12 }, goatrider: { h: 78 }, icetroll: { h: 82 }, frostgiant: { h: 92 }, icewyvern: { h: 56, hover: 16 },
  bergrisi: { h: 42 }, illusionist: { h: 46 }, hrungnir: { h: 44 },
  // v0.40 4막 몬스터 · 네임드 · 보스
  barleyjelly: { h: 34 }, goldboar: { h: 46 }, pollenfae: { h: 46, hover: 12 }, vanirmage: { h: 80 }, mistraven: { h: 46, hover: 14 }, valkyriesquire: { h: 86 },
  hildisvini: { h: 44 }, witchfire: { h: 56 }, witchfrost: { h: 56 }, brynhild: { h: 52 },
  // v0.41 5막 몬스터 · 네임드 · 보스
  magmajelly: { h: 36 }, magmalizard: { h: 40 }, firewolf: { h: 48 }, flamesprite: { h: 54, hover: 12 }, obsidiangolem: { h: 88 }, muspelwarrior: { h: 88 }, cinderbird: { h: 50, hover: 16 },
  skoll: { h: 48 }, svartormr: { h: 46 }, laevateinn: { h: 58, hover: 10 },
  // v0.43 6막 몬스터 · 네임드 · 보스
  frostjelly: { h: 36 }, frostserpent: { h: 50 }, iciclewisp: { h: 54, hover: 12 }, misthunter: { h: 88 }, mistgiant: { h: 104 }, draugr: { h: 90 }, icecrow: { h: 50, hover: 16 },
  hvera: { h: 54 }, murkr: { h: 50 }, nidhogg: { h: 56 },
  // v0.49 종막 몬스터 · 4천왕 · 마왕 헬
  helspear: { h: 88 }, helhound: { h: 48 }, wraith: { h: 58, hover: 12 }, nailcrew: { h: 88 }, bladeeel: { h: 46 }, helknight: { h: 94 }, soulwisp: { h: 50, hover: 14 },
  garm: { h: 46 }, hrym: { h: 50 }, helshadow: { h: 52 }, jormungandr: { h: 54 }, hel: { h: 54 }, helwrath: { h: 56 }, hermod: { h: 66 },
  // v0.59 진 종막 아스가르드 (Lv 300)
  einherjar_spear: { h: 90 }, einherjar_bow: { h: 90 }, einherjar_sword: { h: 90 }, sigrun: { h: 56 }, sigrun2: { h: 58 }, eagle: { h: 56 }, heimdall: { h: 62 }, modi: { h: 58 }, magni: { h: 62 }, thor: { h: 62 },
  runeFetter: { h: 58, hover: 14 }, tyr: { h: 64 }, hel_chained: { h: 54 },   // v0.63 나이트메어 N-3
  odin1: { h: 66 }, odin3: { h: 66 }, odride: { h: 70 }, huginn: { h: 42, hover: 22 }, muninn: { h: 42, hover: 22 }, odin2: { h: 66 }, ravens: { h: 40, hover: 18 }, sleipnir: { h: 70 }, fenrir: { h: 80 },
  // v0.38 서먼 소환수
  sumwolf: { h: 44 }, sumgolem: { h: 70 }, sumsalamander: { h: 36 },
};
const NPC_SPR = { loki: 112, infkeeper: 116, infmerchant: 100, chief: 102, merchant: 106, smith: 108, trainer: 108, mina: 64, elara: 110, fio: 72, bard: 106, eitri: 100, dvalin: 98, nar: 100, skadi: 120, grid: 112, mokk: 92, freyja: 118, njord: 120, solbi: 66, freyjacat: 74, sinmara: 122, logi: 108, iska: 68, surtr: 150, modgudr: 132, frosti: 80, signy: 66, nidhogg_rest: 170, hermod: 112, torvald: 104, grima: 104, baldr: 130 }; // 화면 px (캐릭터 배율 1.4 기준)
function mobImg(name) { return artImg('media/mobs/' + name + '.webp'); }
if (typeof MOB_ART !== 'undefined') for (const k in MOB_ART) if (!k.endsWith('_base')) ldLater(() => mobImg(k));
for (const k in HERO_ART) if (/_(atk|walk|run)/.test(k)) ldLater(() => heroImg(k));
// v0.75 자세마다 원화 배율 · 발 위치가 다른 보스를 대기 그림 크기에 맞춤: [배율, 발 높이(원화 px)]
const POSE_FIX = {
  muninn_atk_left: [0.78], muninn_atk_right: [0.78], odin3_sweep_left: [0.88], odin3_sweep_right: [0.88],   // v0.98 오딘 리메이크
  nidhogg_atk_front: [1.2], nidhogg_atk_back: [1.45, 195], nidhogg_atk_left: [1.8, 129], nidhogg_atk_right: [1.8, 129],
  nidhogg_sp_front: [1.55, 138], nidhogg_sp_back: [1.85, 147], nidhogg_sp_left: [2.1, 136], nidhogg_sp_right: [2.1, 136],
  fafnir_wing_front: [1.6], fafnir_wing_back: [1.6], fafnir_wing_left: [1.55], fafnir_wing_right: [1.55],
  garm_atk_front: [1.2], garm_atk_back: [1.2], garm_atk_left: [1.2], garm_atk_right: [1.2], garm_sp_front: [1.4], garm_sp_back: [1.35], garm_sp_left: [1.45], garm_sp_right: [1.45],
  hildisvini_atk_front: [1.2], hildisvini_atk_back: [1.2], hildisvini_atk_left: [1.42], hildisvini_atk_right: [1.42],
  hrungnir_atk_front: [1.2, 290], hrungnir_atk_back: [1.18],
};
if (typeof MOB_ART !== 'undefined') for (const k in POSE_FIX) if (MOB_ART[k]) { const [fs, ay] = POSE_FIX[k]; MOB_ART[k].fs = fs; if (ay != null) MOB_ART[k].ay = ay; }
function sprPick(key, pose, dir) { // pose 가 없으면 idle 로
  for (const p of [pose, 'idle']) { const nm = key + '_' + p + '_' + dir, M = MOB_ART[nm]; if (!M) continue; const im = mobImg(nm); if (im.complete && im.naturalWidth) return [M, im]; }
  return null;
}
// v0.38 서먼 소환수: 몬스터 그림 그리기를 빌려 쓰고, 초록 체력 막대
function drawAlly(a) {
  if (a.turret && a.kind !== 'titan') { drawTurret(a); return; }   // v0.79 메카닉 터렛
  const [sx, sy] = W2S(a.x, a.y); const s = a.size;
  shadow(sx, sy, 14 * s);
  if (!drawMobSprite(a, sx, sy, s, a.d)) { ctx.fillStyle = '#8ff0d8'; ctx.beginPath(); ctx.arc(sx, sy - 18 * s, 14 * s, 0, 7); ctx.fill(); }
  const h = (a._sprH || 40) + 8, w = 34;
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(sx - w / 2, sy - h, w, 5);
  ctx.fillStyle = '#5fe08a'; ctx.fillRect(sx - w / 2 + 1, sy - h + 1, (w - 2) * Math.max(0, a.hp / a.maxHp), 3);
}
function mobArtKey(m) { return m.d.art || m.type; }   // v0.35: 환술사의 분신은 환술사 그림으로
function mobPose(m) {
  const d = m.d;
  if (m.gim && m.gim.wing > 0 && MOB_ART[m.type + '_wing_front']) return 'wing';
  if (m.roar && MOB_ART[mobArtKey(m) + '_roar_front']) return 'roar';   // v0.35 흐룽니르 포효 (기믹 전조) // v0.32: 파프니르 기믹 전조(날갯짓)
  if (m.wind > 0 && m.curPat) return (d.spPats || ['ring', 'roots']).includes(m.curPat) && MOB_ART[mobArtKey(m) + '_sp_front'] ? 'sp' : 'atk';
  if (m.wind > 0) return d.ai && (m.windMax || 0) >= 0.6 && MOB_ART[mobArtKey(m) + '_sp_front'] ? 'sp' : 'atk';
  if (m.atkT > 0) return 'atk';
  return 'idle';
}
function drawMobSprite(m, sx, sy, s, d) { // 그렸으면 true
  const ak = mobArtKey(m); const cfg = MOB_SPR[ak]; if (!cfg || typeof MOB_ART === 'undefined' || !MOB_ART[ak + '_base']) return false;
  const pk = sprPick(ak, mobPose(m), heroDir(m.face)); if (!pk) return false;
  let [M, im] = pk; let k = cfg.h * s / MOB_ART[ak + '_base'];
  // v0.29: 달리기 원화(프레임 띠)가 있는 보스는 움직이는 동안 그걸로
  const mv = m._lx !== undefined && Math.hypot(m.x - m._lx, m.y - m._ly) > 0.001; m._lx = m.x; m._ly = m.y;
  m._mvT = mv ? 0.2 : Math.max(0, (m._mvT || 0) - 1 / 60);
  let fi = -1;
  if (M.n) { // v0.32: 움직이는 원화 — 대기는 되풀이, 공격 · 특수기는 준비 시간에 맞춰 한 번
    const pose = mobPose(m);
    if (pose === 'idle' || pose === 'roar') { m._pose = null; fi = stripFrame(M, G.time * M.fps + (m.seed || 0) * 7); }
    else { if (m._pose !== pose) { m._pose = pose; m._ps = G.time; m._pd = pose === 'wing' ? (m.gim.wingMax || 1.5) : (m.wind > 0 ? m.wind : 0) + 0.3; } fi = Math.min(M.n - 1, Math.floor((G.time - m._ps) / Math.max(0.2, m._pd) * M.n)); }
  }
  if (m._mvT > 0 && mobPose(m) === 'idle') { const nm = ak + '_run_' + heroDir(m.face), R = MOB_ART[nm]; if (R && R.n) { const ri = mobImg(nm); if (ri.complete && ri.naturalWidth) { M = R; im = ri; fi = Math.floor(G.time * R.fps) % R.n; } } }
  const t = m.anim; let bob = 0, sqx = 1, sqy = 1;
  if (cfg.hover) bob = cfg.hover * s + Math.sin(t * 3) * 3 * s;
  else if (d.shape === 'slime') { const q = Math.sin(t * 5) * 0.05; sqx = 1 - q; sqy = 1 + q; }
  else bob = Math.abs(Math.sin(t * (m.aggro ? 7 : 2.2))) * (m.aggro ? 2 : 0.8) * s;
  ctx.save(); ctx.translate(sx, sy - bob); ctx.scale(sqx, sqy);
  if (m.wind > 0 && !d.ai && d.shape !== 'ally') { ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = 14; }
  if (m.elite) { ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 14; } else if (d.glow) { ctx.shadowColor = d.glow; ctx.shadowBlur = 16; }
  if (d.artFilter && ak !== m.type) ctx.filter = d.artFilter;   // v0.63 티르: 원화가 없으면 헤르모드 그림을 물들여서
  k *= M.fs || 1;
  if (d.tint) {   // v0.78 되살린 동료: 한 칸만 떠서 어둡게 물들임
    J3_CV.width = M.w; J3_CV.height = M.h; const q = J3_CV.getContext('2d'); q.drawImage(im, fi >= 0 ? fi * M.w : 0, 0, M.w, M.h, 0, 0, M.w, M.h); q.globalCompositeOperation = 'source-atop'; q.fillStyle = d.tint; q.fillRect(0, 0, M.w, M.h); im = J3_CV; if (fi > 0) fi = 0;
  }
  const put = () => { if (fi >= 0) ctx.drawImage(im, fi * M.w, 0, M.w, M.h, -M.ax * k, -M.ay * k, M.w * k, M.h * k); else ctx.drawImage(im, -M.ax * k, -M.ay * k, M.w * k, M.h * k); };
  if (fi >= 0) bob = 0;
  put();
  if (m.flash > 0) { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; ctx.globalCompositeOperation = 'lighter'; put(); put(); }   // v0.74 맞은 번쩍임: 색 필터(몹마다 십수 ms) 대신 같은 그림을 밝게 겹침
  ctx.restore();
  m._sprH = M.ay * k + bob;
  return true;
}
function drawMobBody(m, sx, sy, s, d) {
  if (drawMobSprite(m, sx, sy, s, d)) { drawMobStatus(m, sx, sy, s); return; }
  const col = m.flash > 0 ? '#ffffff' : (m.elite ? shade(d.color, -0.1) : d.color); const flip = faceFlip(m.face) ? -1 : 1; const t = m.anim;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(flip * s, s);
  if (m.wind > 0 && !d.ai && d.shape !== 'ally') { ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = 14; }
  if (m.elite) { ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 12; }
  else if (d.glow) { ctx.shadowColor = d.glow; ctx.shadowBlur = 16; }
  if (d.shape === 'slime') {
    const sq = 1 + Math.sin(t * 5) * 0.08; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -11 * sq, 15 / sq, 12 * sq, 0, Math.PI, 0); ctx.quadraticCurveTo(15, 0, 0, 0); ctx.quadraticCurveTo(-15, 0, -15 / sq, -11 * sq); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-6, -17, 4, 2.5, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#233'; ctx.beginPath(); ctx.arc(3, -11, 2, 0, 7); ctx.arc(9, -11, 2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#233'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(6, -8, 2, 0.2, Math.PI - 0.2); ctx.stroke();
    if (d.flower) { ctx.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; ctx.beginPath(); ctx.arc(-2 + Math.cos(a) * 3.5, -23 * sq + Math.sin(a) * 3.5, 2.6, 0, 7); ctx.fill(); } ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(-2, -23 * sq, 2.2, 0, 7); ctx.fill(); }
  } else if (d.shape === 'dog') {
    const r = Math.sin(t * 10) * (m.aggro ? 3 : 1);
    ctx.fillStyle = shade(col, -0.25); ctx.fillRect(-10, -8, 4, 8 + r * 0.3); ctx.fillRect(6, -8, 4, 8 - r * 0.3);
    ctx.fillStyle = col; rrect(-13, -20, 24, 13, 6); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -21, 7.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, -27); ctx.lineTo(10, -33); ctx.lineTo(14, -27); ctx.fill();
    ctx.fillStyle = shade(col, -0.4); ctx.beginPath(); ctx.ellipse(18, -19, 3, 2.2, 0, 0, 7); ctx.fill();
    if (d.horn) { ctx.fillStyle = '#9ff5e4'; ctx.beginPath(); ctx.moveTo(10, -27); ctx.lineTo(6, -42); ctx.lineTo(13, -29); ctx.moveTo(14, -27); ctx.lineTo(18, -41); ctx.lineTo(16, -27); ctx.fill(); }
    ctx.fillStyle = '#222'; ctx.fillRect(13, -23, 2, 2); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-13, -17); ctx.lineTo(-20, -24 + r); ctx.lineTo(-12, -14); ctx.fill();
  } else if (d.shape === 'mush') {
    ctx.fillStyle = '#fff1dc'; rrect(-7, -14, 14, 14, 4); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -15, 16, 11 + Math.sin(t * 4), 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; for (const [a, b, r] of [[-8, -19, 3], [3, -23, 3.5], [9, -17, 2.5]]) { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#333'; ctx.fillRect(0, -10, 2, 3); ctx.fillRect(4, -10, 2, 3);
  } else if (d.shape === 'goblin') {
    const leg = Math.sin(t * 8) * 3;
    ctx.fillStyle = shade(col, -0.35); rrect(-6 + leg * 0.4, -10, 5, 10, 2); ctx.fill(); rrect(1 - leg * 0.4, -10, 5, 10, 2); ctx.fill();
    ctx.fillStyle = '#8b5a2b'; rrect(-8, -25, 16, 16, 5); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -32, 9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-7, -34); ctx.lineTo(-17, -40); ctx.lineTo(-7, -29); ctx.fill(); ctx.beginPath(); ctx.moveTo(7, -34); ctx.lineTo(17, -40); ctx.lineTo(7, -29); ctx.fill();
    ctx.fillStyle = '#ffeb3b'; ctx.fillRect(1, -34, 3, 3); ctx.fillRect(5.5, -34, 3, 3); ctx.fillStyle = '#222'; ctx.fillRect(2, -33, 1.5, 1.5); ctx.fillRect(6.5, -33, 1.5, 1.5);
    if (d.tusks) { ctx.fillStyle = '#fff8e1'; ctx.beginPath(); ctx.moveTo(1, -27); ctx.lineTo(3, -33); ctx.lineTo(4, -27); ctx.moveTo(6, -27); ctx.lineTo(8, -33); ctx.lineTo(9, -27); ctx.fill(); }
    if (d.hat) { ctx.fillStyle = '#7b4fd1'; ctx.beginPath(); ctx.moveTo(-9, -38); ctx.lineTo(9, -38); ctx.lineTo(0, -54); ctx.closePath(); ctx.fill(); }
    if (d.crown || m.d.crown) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-7, -39); ctx.lineTo(-7, -47); ctx.lineTo(-3, -43); ctx.lineTo(0, -49); ctx.lineTo(3, -43); ctx.lineTo(7, -47); ctx.lineTo(7, -39); ctx.closePath(); ctx.fill(); }
    ctx.shadowBlur = 0;
    const sw = m.wind > 0 ? 1 - m.wind / 0.45 : -1;
    drawWeapon(d.weapon || (d.ranged ? (d.magic ? 'staff' : 'spear') : 'spear'), sw);
  } else if (d.shape === 'bat') {
    const f = Math.sin(t * 16) * 0.6; const hy = -26 + Math.sin(t * 3) * 3;
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, hy, 8, 9, 0, 0, 7); ctx.fill();
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 5, hy - 2); ctx.quadraticCurveTo(sd * 18, hy - 14 - f * 10, sd * 24, hy - 2 + f * 6); ctx.quadraticCurveTo(sd * 16, hy + 2, sd * 5, hy + 4); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-5, hy - 7); ctx.lineTo(-3, hy - 14); ctx.lineTo(0, hy - 8); ctx.lineTo(3, hy - 14); ctx.lineTo(5, hy - 7); ctx.fill();
    ctx.fillStyle = '#ffeb3b'; ctx.fillRect(-4, hy - 3, 3, 3); ctx.fillRect(2, hy - 3, 3, 3);
  } else if (d.shape === 'human') {
    ctx.restore(); ctx.save(); ctx.translate(sx, sy); ctx.scale(s, s);
    drawHumanoid(0, 0, { body: col, hair: d.hair, weapon: d.weapon, hat: d.hatK, cape: d.cape, elf: true, flip: flip < 0, moving: m.aggro, walk: t * 8, swing: m.wind > 0 ? 0.25 * (m.wind / 0.45) : 0, seed: m.id });
  } else if (d.shape === 'golem') {
    ctx.fillStyle = shade(col, -0.25); rrect(-11, -10, 8, 10, 2); ctx.fill(); rrect(3, -10, 8, 10, 2); ctx.fill();
    ctx.fillStyle = col; rrect(-14, -34, 28, 26, 7); ctx.fill(); ctx.fillStyle = shade(col, 0.2); rrect(-9, -44, 18, 12, 5); ctx.fill();
    ctx.fillStyle = shade(col, -0.2); rrect(-21, -32, 8, 18, 4); ctx.fill(); rrect(13, -32, 8, 18, 4); ctx.fill();
    ctx.fillStyle = '#7ff5d4'; ctx.fillRect(-5, -40, 3, 3); ctx.fillRect(3, -40, 3, 3);
    ctx.fillStyle = '#6fcf6f'; ctx.beginPath(); ctx.ellipse(-6, -34, 6, 2.5, 0, 0, 7); ctx.fill();
  }
  if (d.crown && d.shape === 'slime') { ctx.shadowBlur = 0; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-7, -21); ctx.lineTo(-7, -29); ctx.lineTo(-3, -25); ctx.lineTo(0, -31); ctx.lineTo(3, -25); ctx.lineTo(7, -29); ctx.lineTo(7, -21); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  drawMobStatus(m, sx, sy, s);
}
function drawMobStatus(m, sx, sy, s) {
  if (m.stun > 0) { ctx.fillStyle = '#ffe14d'; for (let i = 0; i < 3; i++) { const a = G.time * 5 + i * 2.1; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 10 * s, sy - 44 * s + Math.sin(a) * 3, 2.5, 0, 7); ctx.fill(); } }
  if (m.slow > 0) { ctx.fillStyle = 'rgba(150,220,255,.35)'; ctx.beginPath(); ctx.ellipse(sx, sy - 4, 16 * s, 7 * s, 0, 0, 7); ctx.fill(); }
  if (m.poison) { ctx.fillStyle = 'rgba(130,220,90,.7)'; ctx.beginPath(); ctx.arc(sx + Math.sin(G.time * 7) * 6, sy - 30 * s - (G.time * 20 % 12), 2.5, 0, 7); ctx.fill(); }
}
function drawMobUI(m, sx, sy, s) {
  if (m.d.boss || m.d.named) return;
  if (m.hp < m.maxHp || m.elite || Math.hypot(m.x - PS.x, m.y - PS.y) < 3) {
    const w = 34, y = m._sprH ? sy - m._sprH - 10 : sy - (m.d.shape === 'golem' ? 52 : m.d.shape === 'goblin' ? 50 : 40) * s;
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(sx - w / 2 - 1, y - 1, w + 2, 6);
    ctx.fillStyle = m.elite ? '#ffb02e' : '#ff5656'; ctx.fillRect(sx - w / 2, y, w * m.hp / m.maxHp, 4);
    ctx.font = '600 11px Pretendard, "Malgun Gothic", sans-serif'; ctx.textAlign = 'center';
    const lvcol = m.d.lv > P.lv + 3 ? '#ff7b7b' : m.d.lv < P.lv - 5 ? '#aaa' : '#fff';
    strokeText(`${m.elite ? '★' : ''}Lv${mobLvTxt(m.d)} ${m.elite ? (m.nmMut ? nmMutTag(m) : '단단한 ') : ''}${m.d.name}`, sx, y - 4, lvcol);
  }
}
function strokeText(t, x, y, c, w) { ctx.lineWidth = w || 3; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y); }

// --- 오브젝트 ---
function artOrigin(A) { return [-A.U0 * A.S - G.cam.x + CW / 2, -A.V0 * A.S - G.cam.y + CH / 2]; }
function drawSprite(o) {
  const A = G.map.art, b = o.b; const im = artImg(b.key); if (!im.complete) return; const [gx, gy] = artOrigin(A);
  ctx.drawImage(im, gx + b.u * A.S, gy + b.v * A.S, im.width * b.k * A.S, im.height * b.k * A.S);
  for (const [u, v] of b.smoke) { const sx = gx + u * A.S, sy = gy + v * A.S; for (let i = 0; i < 6; i++) { const k = (G.time * 0.35 + i / 6) % 1; ctx.fillStyle = `rgba(215,215,220,${0.42 * (1 - k)})`; ctx.beginPath(); ctx.arc(sx + Math.sin(k * 5 + i) * 6 + k * 18, sy - k * 70, 5 + k * 13, 0, 7); ctx.fill(); } }
  if (b.sign) { const sx = gx + b.signAt[0] * A.S, sy = gy + b.signAt[1] * A.S; ctx.font = '700 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; const w = ctx.measureText(b.sign).width + 14; ctx.fillStyle = 'rgba(40,28,16,.78)'; rrect(sx - w / 2, sy - 11, w, 18, 5); ctx.fill(); ctx.fillStyle = '#ffe9b8'; ctx.fillText(b.sign, sx, sy + 3); }
}
function drawObj(o) {   // v0.51 정리: 모든 맵이 그림 맵이라 오브젝트는 건물 스프라이트(t: 'sprite')뿐
  if (o.t === 'sprite') drawSprite(o);
}
function drawWallBlock(i, j) {
  const M = G.map; const H = M.wallH || 30; const top = M.wallTop || '#8d7a66';
  const a = W2S(i, j), b = W2S(i + 1, j), c = W2S(i + 1, j + 1), d = W2S(i, j + 1);
  ctx.fillStyle = shade(top, -0.3); ctx.beginPath(); ctx.moveTo(d[0], d[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] - H); ctx.lineTo(d[0], d[1] - H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(top, -0.45); ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b[0], b[1] - H); ctx.lineTo(c[0], c[1] - H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(a[0], a[1] - H); ctx.lineTo(b[0], b[1] - H); ctx.lineTo(c[0], c[1] - H); ctx.lineTo(d[0], d[1] - H); ctx.closePath(); ctx.fill();
  if (M.hedge && (i * 5 + j * 11) % 4 === 0) { ctx.fillStyle = (i + j) % 2 ? '#ffb3d9' : '#fff3a0'; ctx.beginPath(); ctx.arc(c[0] - 10 + (i * 7) % 20, c[1] - H - 12 + (j * 5) % 8, 2.6, 0, 7); ctx.fill(); }
  if (M.marble) { ctx.fillStyle = '#9ff5e4'; ctx.fillRect(d[0] + 2, d[1] - H + 4, (c[0] - d[0]) - 4, 2); }
  else if (!M.hedge && (i * 7 + j * 13) % 6 === 0) { ctx.fillStyle = '#5faa6a'; ctx.beginPath(); ctx.ellipse(c[0] - 6, c[1] - H - 14, 8, 3, 0, 0, 7); ctx.fill(); }
}

function drawPortal(p) {   // v0.40: 길쭉한 빛의 문 — 바닥 띠 + 위로 솟는 빛의 막 + 떠오르는 알갱이
  if (p.inf && typeof infPortalArt === 'function' && infPortalArt(p)) return;   // v0.57 무한: 균열 그림
  const ok = p_req(p); const base = !ok ? [0, 0, 62] : p.red ? [0, 95, 66] : p.gold ? [45, 95, 60] : [192, 95, 70];
  const hue = u => p.rainbow && ok ? (G.time * 90 + u * 300) % 360 : base[0];
  const col = (u, a) => `hsla(${hue(u)},${base[1]}%,${base[2]}%,${a})`;
  const A = W2S(p.ax, p.ay), B = W2S(p.bx, p.by), [mx, my] = W2S(p.x, p.y);
  ctx.lineCap = 'round';
  for (const [w, al] of [[26, 0.14], [14, 0.3], [5, 0.85]]) {
    const g = ctx.createLinearGradient(A[0], A[1], B[0], B[1]); for (let k = 0; k <= 4; k++) g.addColorStop(k / 4, col(k / 4, al * (0.85 + 0.15 * Math.sin(G.time * 3 + k))));
    ctx.strokeStyle = g; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
  }
  const N = 18, H = 64;
  for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N, x0 = A[0] + (B[0] - A[0]) * u0, y0 = A[1] + (B[1] - A[1]) * u0, x1 = A[0] + (B[0] - A[0]) * u1, y1 = A[1] + (B[1] - A[1]) * u1;
    const h = H * (0.75 + 0.25 * Math.sin(G.time * 2.4 + i * 0.9)) * Math.sin(Math.PI * (u0 + u1) / 2) ** 0.35;
    const g = ctx.createLinearGradient(0, y0, 0, y0 - h); g.addColorStop(0, col(u0, 0.6)); g.addColorStop(0.55, col(u0, 0.22)); g.addColorStop(1, col(u0, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - h); ctx.lineTo(x0, y0 - h); ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 14; i++) {
    const u = ((i * 0.618) % 1), k = (G.time * 0.7 + i / 14) % 1, x = A[0] + (B[0] - A[0]) * u, y = A[1] + (B[1] - A[1]) * u - k * 60;
    ctx.fillStyle = col(u, 0.8 * (1 - k)); ctx.beginPath(); ctx.arc(x, y, 2.6 * (1 - k) + 0.6, 0, 7); ctx.fill();
  }
  ctx.lineCap = 'butt'; ctx.globalAlpha = 1; ctx.font = '700 12px Pretendard, sans-serif'; ctx.textAlign = 'center';
  strokeText((ok ? '▶ ' : '🔒 ') + p.label, mx, Math.min(A[1], B[1], my) - H - 6, ok ? '#fff' : '#ccc');
}
function drawNpc(n) {
  const def = NPCS[n.id]; const [sx, sy] = W2S(n.x, n.y); const cs = G.map.charScale || 1; let topY = null;
  const nk = 'npc_' + n.id;
  if (typeof MOB_ART !== 'undefined' && MOB_ART[nk + '_base'] && NPC_SPR[n.id] && sprPick(nk, 'idle', 'front')) { // v0.10: 4방향 원화, 플레이어 쪽을 봄
    const near = Math.hypot(PS.x - n.x, PS.y - n.y) < 7;
    const [M, im] = sprPick(nk, 'idle', near ? heroDir(Math.atan2(PS.y - n.y, PS.x - n.x)) : 'front');
    const k = NPC_SPR[n.id] * cs / 1.4 / MOB_ART[nk + '_base'];
    shadow(sx, sy, (n.id === 'mina' ? 12 : 18) * cs / 1.4);
    if (M.n) { const fi = Math.floor(G.time * M.fps + n.x) % M.n; ctx.drawImage(im, fi * M.w, 0, M.w, M.h, sx - M.ax * k, sy - M.ay * k, M.w * k, M.h * k); } // v0.32: 움직이는 NPC
    else ctx.drawImage(im, sx - M.ax * k, sy - M.ay * k + Math.sin(G.time * 2 + n.x) * 0.6, M.w * k, M.h * k);
    topY = sy - M.ay * k - 4;
  }
  else if (typeof NMB_NPC_ART !== 'undefined' && NMB_NPC_ART[n.id] && (topY = nmbDrawNpcArt(n, sx, sy)) != null) { }   // v0.63 나이트메어 NPC (흐룽니르 · 헬 · 티르 · 라냐 · 뵈르) — 몬스터 원화로
  else if (n.art) { const A = G.map.art; const im = artImg(n.art.key); const [gx, gy] = artOrigin(A); if (im.complete) ctx.drawImage(im, gx + n.art.u * A.S, gy + n.art.v * A.S, im.width * A.S, im.height * A.S); topY = sy - n.art.h * A.S - 4; }
  else if (n.id === 'stone' && artImg('media/maps/obj_stone.webp').naturalWidth) { // v0.26: 연대기 석판 원화 (art/cut_stone.py) — 배경에 그려진 석판 위에 덮어 그림
    const im = artImg('media/maps/obj_stone.webp'), h = 118 * cs / 1.4, w = h * im.naturalWidth / im.naturalHeight;
    shadow(sx, sy, 26 * cs / 1.4); ctx.drawImage(im, sx - w / 2, sy - h + 6, w, h);
    topY = sy - h;
  }
  else if (n.painted) { topY = sy - 78; }
  else if (def.statue) {
    shadow(sx, sy, 22); ctx.fillStyle = '#9aa6b5'; rrect(sx - 18, sy - 50, 36, 50, 6); ctx.fill(); ctx.fillStyle = '#c3ccd8'; rrect(sx - 14, sy - 46, 28, 40, 4); ctx.fill(); ctx.fillStyle = '#6fe3ff'; ctx.globalAlpha = 0.6 + Math.sin(G.time * 2) * 0.3; ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📖', sx, sy - 18); ctx.globalAlpha = 1;
  } else {
    const flip = faceFlip(Math.atan2(PS.y - n.y, PS.x - n.x));
    drawHumanoid(sx, sy, { body: def.color, hair: def.hair, beard: def.beard, elf: def.elf, cape: n.id === 'elara' ? '#ffffff' : null, size: (def.small ? 0.8 : def.big ? 1.3 : 1) * cs, flip, seed: n.x, weapon: n.id === 'smith' ? 'axe' : n.id === 'trainer' ? 'sword' : n.id === 'elara' || n.id === 'skadi' ? 'bow' : n.id === 'bard' || n.id === 'grid' ? 'staff' : null });
  }
  ctx.font = '700 12px Pretendard, sans-serif'; ctx.textAlign = 'center';
  const top = topY != null ? topY - 30 : sy - (def.small ? 60 : def.big ? 94 : 72) * cs;
  strokeText(def.name, sx, top + 14, '#ffe9a8'); ctx.font = '11px Pretendard, sans-serif'; strokeText(`<${def.title}>`, sx, top + 27, '#e0e0e0', 2.5);
  const mk = npcMarker(n.id);
  if (mk) { ctx.font = '900 26px Pretendard, sans-serif'; strokeText(mk, sx, top - 6 + Math.sin(G.time * 4) * 3, mk === '?' ? '#7dff8a' : '#ffd84d', 4); }
}
function drawDrop(o) {
  const [sx, sy0] = W2S(o.x, o.y); const z = o.t < 0.4 ? Math.sin(o.t / 0.4 * Math.PI) * 24 : Math.sin(G.time * 3 + o.x) * 2; const sy = sy0 - z;
  shadow(sx, sy0, 7);
  if (o.kind === 'gold') { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(sx, sy - 5, 6, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(sx - 2, sy - 7, 1.8, 0, 7); ctx.fill(); return; }
  let icon, col, name;
  if (o.kind === 'item') { icon = o.item.slot === 'weapon' ? WEAPON_TYPES[o.item.wtype].icon : SLOT_ICON[o.item.slot]; col = RARITY[o.item.rarity].color; name = o.item.name; }
  else { const d = o.kind === 'cons' ? CONSUMABLES[o.id] : LOOT[o.id]; icon = d.icon; col = hasGrade(o) ? RARITY[itemGrade(o)].color : LOOT[o.id] && LOOT[o.id].quest ? '#ffe066' : '#ddd'; name = d.name; }
  const gr = o.kind === 'item' ? o.item.rarity : itemGrade(o);
  if (gr >= RAR_RELIC) drawDropPillar(sx, sy, sy0, gr, col, o);   // v0.58: 유물 · 고대 · 신화 빛기둥
  else if (gr >= 2) { ctx.fillStyle = col; ctx.globalAlpha = 0.25 + Math.sin(G.time * 4) * 0.1; ctx.fillRect(sx - 2, sy - 70, 4, 64); ctx.globalAlpha = 1; }
  const ik = o.kind === 'item' ? itemIconKey(o.item) : o.id, iim = ICON_ART.has(ik) ? artImg('media/icons/' + ik + '.webp') : null;
  const art = iim && iim.complete && iim.naturalWidth; ctx.textAlign = 'center';
  if (art) ctx.drawImage(iim, sx - 13, sy - 26, 26, 26);
  else { ctx.font = '16px sans-serif'; ctx.fillText(icon, sx, sy - 2); }
  const RB = (RARITY[gr] || {}).bold || 0, mk = o.kind === 'item' && RARITY[gr] && RARITY[gr].mark ? RARITY[gr].mark + ' ' : '';
  ctx.font = `${RB === 2 ? 800 : RB ? 700 : 600} ${RB === 2 ? 12 : 11}px Pretendard, sans-serif`;
  if (RB === 2) { ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(mk + name, sx, sy - (art ? 30 : 20)); ctx.fillStyle = col; ctx.fillText(mk + name, sx, sy - (art ? 30 : 20)); }
  else strokeText(mk + name, sx, sy - (art ? 30 : 20), col);
}
// v0.58: 높은 등급 바닥 드랍 — 위로 옅어지는 빛기둥 + 바닥 고리, 신화는 반짝이 입자
function drawDropPillar(sx, sy, sy0, gr, col, o) {
  const t = G.time, pulse = 0.75 + Math.sin(t * 3 + o.x) * 0.25, H = gr >= RAR_MYTHIC ? 150 : gr >= RAR_ANCIENT ? 120 : 95, w = gr >= RAR_MYTHIC ? 14 : 10;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, sy0, 0, sy0 - H); g.addColorStop(0, col); g.addColorStop(0.6, col + '55'); g.addColorStop(1, col + '00');
  ctx.globalAlpha = 0.45 * pulse; ctx.fillStyle = g; ctx.fillRect(sx - w / 2, sy0 - H, w, H);
  ctx.globalAlpha = 0.8 * pulse; ctx.fillRect(sx - 1.5, sy0 - H * 0.85, 3, H * 0.85);
  ctx.globalAlpha = 0.55 * pulse; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy0, 14 + Math.sin(t * 4) * 2, 6, 0, 0, 7); ctx.stroke();
  if (gr >= RAR_MYTHIC) {
    ctx.fillStyle = '#d8f2ff';
    for (let i = 0; i < 7; i++) { const ph = (t * 0.6 + i / 7 + o.x * 0.13) % 1; const px = sx + Math.sin(i * 2.3 + t * 2) * 10, py = sy0 - ph * H; ctx.globalAlpha = (1 - ph) * 0.9; const r = 1.2 + (i % 3) * 0.6; ctx.beginPath(); ctx.moveTo(px, py - r * 2.5); ctx.lineTo(px + r, py); ctx.lineTo(px, py + r * 2.5); ctx.lineTo(px - r, py); ctx.closePath(); ctx.fill(); }
  }
  ctx.restore();
}

const TELE_COL = { red: '235,30,30', yellow: '255,200,0', blue: '30,110,255', gimmick: '150,40,235' };   // v0.42: 더 짙게
function drawTele(t) {
  const k = 1 - t.t / t.max; worldTransform();
  // v0.31: 빨강 = 경직 · 노랑 = 에어본 · 파랑 = 상태 이상 · 그 밖(보라 등) = 기믹
  const C = TELE_COL[t.tk] || TELE_COL.red;
  // v0.42: 장판을 짙게 — 바탕 0.18 → 0.34, 차오르는 부분 0.35 → 0.6, 검은 테두리 + 색 테두리 두 겹(밝은 맵에서도 보이게)
  ctx.fillStyle = `rgba(${C},.34)`;
  const edge = () => { ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 0.16; ctx.stroke(); ctx.strokeStyle = `rgba(${C},1)`; ctx.lineWidth = 0.08; ctx.stroke(); };
  if (t.shape === 'circle') { ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill(); edge(); ctx.fillStyle = `rgba(${C},.6)`; ctx.beginPath(); ctx.arc(t.x, t.y, t.r * k, 0, 7); ctx.fill(); }
  else if (t.shape === 'cone') { ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.arc(t.x, t.y, t.len, t.a - t.arc / 2, t.a + t.arc / 2); ctx.closePath(); ctx.fill(); edge(); ctx.fillStyle = `rgba(${C},.6)`; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.arc(t.x, t.y, t.len * k, t.a - t.arc / 2, t.a + t.arc / 2); ctx.closePath(); ctx.fill(); }   // v0.49 부채꼴
  else if (t.shape === 'line') { ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.a); ctx.beginPath(); ctx.rect(0, -t.w / 2, t.len, t.w); ctx.fill(); edge(); ctx.fillStyle = `rgba(${C},.6)`; ctx.fillRect(0, -t.w / 2, t.len * k, t.w); ctx.restore(); }
  screenTransform();
}

// v0.32: 파프니르 독 브레스 장판 — 단위 원(sx 오른쪽 · sy 아래)을 화면 타원으로 펴서 그림
function gimPath(tile) {   // 큰 사각형 + 안전 띠 → evenodd 로 채우면 독 부분만 남음 (원으로 자른 뒤)
  ctx.beginPath(); ctx.rect(-1.2, -1.2, 2.4, 2.4);
  const [nx, ny] = tile.n, px = -ny, py = nx;
  for (const [a0, b0] of tile.safe) { const a = Math.max(-2, a0), b = Math.min(2, b0); ctx.moveTo(nx * a + px * 2, ny * a + py * 2); ctx.lineTo(nx * b + px * 2, ny * b + py * 2); ctx.lineTo(nx * b - px * 2, ny * b - py * 2); ctx.lineTo(nx * a - px * 2, ny * a - py * 2); ctx.closePath(); }
}
function drawGimTile(tile, alpha, col) {
  ctx.save(); ctx.globalAlpha = alpha;
  if (tile.k === 'hatch') {
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 0.035; ctx.beginPath(); for (let k = -2; k <= 2; k += 0.14) { ctx.moveTo(k - 1.2, -1.2); ctx.lineTo(k + 1.2, 1.2); } ctx.stroke(); ctx.restore();
    ctx.save(); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 0.035; ctx.beginPath(); ctx.moveTo(-0.5, 0.5); ctx.lineTo(0.42, -0.42); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0.55, -0.55); ctx.lineTo(0.33, -0.47); ctx.lineTo(0.47, -0.33); ctx.closePath(); ctx.fill(); ctx.restore();   // 브레스가 솟는 방향
  } else { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(-1.1, -1.1, 2.2, 2.2); ctx.fillStyle = col; gimPath(tile); ctx.fill('evenodd'); ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 0.025; ctx.stroke(); ctx.restore(); }
  ctx.globalAlpha = Math.min(1, alpha * 1.6); ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.014; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.stroke();
  ctx.restore();
}
// v0.32.1: 빗금 브레스 — 빗금 줄기가 왼쪽 아래에서 오른쪽 위로 하나씩 솟아오름 (앞머리는 밝게, 지나간 줄기는 흐려짐)
function drawGimSweep(g) {
  const w = g.sweep; if (!w) return; const f = -1.15 + 2.3 * Math.min(1, w.t / GIM_SWEEP); const fade = w.done ? Math.max(0, 1 - (w.t - GIM_SWEEP) / 0.4) : 1;
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.clip(); ctx.lineCap = 'round';
  for (let k = -1.6; k <= 1.6; k += 0.14) {
    const c = k * Math.SQRT1_2; if (c > f) continue; const age = f - c;   // 지나간 거리
    const a = Math.max(0.12, 1 - age * 1.6) * fade; if (a <= 0) continue;
    ctx.globalAlpha = a; ctx.strokeStyle = age < 0.12 ? '#e9ffb0' : 'rgb(120,230,60)'; ctx.lineWidth = age < 0.12 ? 0.07 : 0.045;
    ctx.beginPath(); ctx.moveTo(k - 1.2, -1.2); ctx.lineTo(k + 1.2, 1.2); ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawGim(m) {
  const g = m.gim; if (!g) return;
  const [cx, cy] = W2S(g.cx, g.cy), k = Math.SQRT2 * GIM_R;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k * HW, k * HH);
  if (g.ph === 'show') drawGimTile(GIM_TILES[g.tiles[g.i]], 0.6 + 0.3 * Math.min(1, (0.5 - g.t) * 6), 'rgb(140,30,225)');   // v0.42: 기억할 장판 = 기믹 색(보라), 더 짙게
  else if (g.ph === 'fire' || g.ph === 'land' || g.ph === 'fly') { ctx.globalAlpha = 0.55; ctx.strokeStyle = '#b8ff6a'; ctx.lineWidth = 0.01; ctx.setLineDash([0.04, 0.03]); ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  for (const b of g.boom) { if (b.sweep) drawGimSweep(g); else drawGimTile(GIM_TILES[b.key], 0.9 * b.t / b.max, 'rgb(70,190,20)'); }
  ctx.restore();
  if (g.ph === 'show' || g.ph === 'fire') { ctx.font = '800 22px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(g.ph === 'show' ? `독 날개 ${g.i + 1} / ${g.tiles.length}` : `독 브레스 ${g.i + 1} / ${g.tiles.length}`, CW / 2, bbY(120), g.ph === 'show' ? '#d9a8ff' : '#b8ff6a', 4); }
}
// v0.40 브륀힐드 「발키리의 심판」: 빛나는 조각(경고) → 창이 떨어진 조각(번쩍)
function drawJudg(m) {
  const J = m.judg; const warn = J.ph === 'warn'; const segs = warn ? J.segs : J.boom > 0 ? J.hitSegs : null;
  if (segs) {
    const [cx, cy] = W2S(J.cx, J.cy); ctx.save(); ctx.translate(cx, cy); ctx.scale(JUDG_RX, JUDG_RY);
    for (const s of segs) {
      // v0.42: 노랑(에어본 색)이 구름 결투장 금빛 바닥에 묻혀 → 기믹 색(짙은 보라) + 검은 · 흰 테두리, 깜빡임 최소 0.5
      ctx.globalAlpha = warn ? 0.5 + 0.35 * (1 - J.t / JUDG_WARN) * (0.7 + 0.3 * Math.sin(G.time * 16)) : 0.8 * J.boom / 0.6;
      ctx.fillStyle = warn ? 'rgb(120,20,200)' : 'rgb(255,250,225)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1.12, s * Math.PI / 4, (s + 1) * Math.PI / 4); ctx.closePath(); ctx.fill();
      if (warn) { ctx.globalAlpha = 0.9; ctx.lineWidth = 0.012; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.stroke(); ctx.lineWidth = 0.005; ctx.strokeStyle = '#f0d8ff'; ctx.stroke(); }
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  if (warn || J.ph === 'fall' || J.ph === 'gap') { ctx.font = '800 22px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(`발키리의 심판 ${Math.min(J.wave + 1, JUDG_WAVES)} / ${JUDG_WAVES}`, CW / 2, bbY(120), '#d9a8ff', 4); }
}
// v0.41 5막 바닥 기믹: 스콜의 불길 · 스바르트오름의 용암(식은 섬) · 레바테인의 회전 불꽃 줄기 · 불씨 핵 남은 시간
function drawMsFloor() {
  const tr = G.fireTrail, L = G.lava, F = G.flameLines; const E = (G.mobs.find(o => o.ember) || {}).ember;
  if ((!tr || !tr.length) && !L && !F && !E) return;
  worldTransform();
  if (tr) for (const f of tr) { const a = Math.min(1, f.t / 0.8) * (0.75 + 0.25 * Math.sin(G.time * 20 + f.x * 3)); const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, FIRE_TRAIL_R); g.addColorStop(0, `rgba(255,220,120,${0.8 * a})`); g.addColorStop(0.5, `rgba(255,120,30,${0.6 * a})`); g.addColorStop(1, 'rgba(200,40,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, FIRE_TRAIL_R, 0, 7); ctx.fill(); }
  if (L) {
    const warn = L.ph === 'warn', k = warn ? 1 - L.t / LAVA_WARN : 1;
    ctx.globalAlpha = warn ? 0.12 + 0.28 * k * (0.6 + 0.4 * Math.sin(G.time * 12)) : 0.62 + 0.08 * Math.sin(G.time * 6);
    const g = ctx.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, LAVA_AREA); g.addColorStop(0, '#ff8a2a'); g.addColorStop(0.85, '#e0400a'); g.addColorStop(1, 'rgba(160,20,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(L.cx, L.cy, LAVA_AREA, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    for (const s of L.safe) { ctx.fillStyle = '#1c1618'; ctx.beginPath(); ctx.arc(s[0], s[1], LAVA_R, 0, 7); ctx.fill(); ctx.strokeStyle = warn ? '#9ab0c8' : '#5a5a66'; ctx.lineWidth = 0.12; ctx.stroke(); }
  }
  if (F) {
    const warn = F.warn > 0;
    for (let i = 0; i < 3; i++) {
      const a = F.a + i * Math.PI * 2 / 3, x2 = F.cx + Math.cos(a) * FLAME_LEN, y2 = F.cy + Math.sin(a) * FLAME_LEN;
      ctx.lineCap = 'round';
      if (warn) { ctx.globalAlpha = 0.6 + 0.25 * Math.sin(G.time * 18); ctx.strokeStyle = '#8a1ee0'; ctx.lineWidth = FLAME_W; ctx.setLineDash([0.5, 0.35]); ctx.beginPath(); ctx.moveTo(F.cx, F.cy); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); }
      else { ctx.globalAlpha = 0.85; ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = FLAME_W; ctx.beginPath(); ctx.moveTo(F.cx, F.cy); ctx.lineTo(x2, y2); ctx.stroke(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = FLAME_W * 0.4; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }
  screenTransform();
  ctx.font = '800 22px Pretendard, sans-serif'; ctx.textAlign = 'center';
  if (E && E.ph === 'cores') strokeText(`불씨 ${E.cores.filter(c => c.dead).length} / ${E.cores.length} · ${Math.max(0, E.t).toFixed(1)}초`, CW / 2, bbY(120), '#ffb15a', 4);
  else if (L && L.ph === 'warn') strokeText(`용암이 차오른다! ${Math.max(0, L.t).toFixed(1)}초`, CW / 2, bbY(120), '#ff8a3c', 4);
}
// v0.49 종막 바닥 기믹: 가름의 사슬 고리 · 손톱 더미 · 금빛 빛줄기 · 독의 해자 · 헬의 저울 · 망자의 심판 화로
function drawHlFloor() {
  if (!G.map || G.map.theme !== 'hl') return;
  const id = G.map.id, alive = g => G.mobs.find(o => o.d.gimmick === g && !o.dead);
  const garm = alive('chain'), hrym = alive('piles'), shd = alive('mirror'), hel = alive('scale'), H = G.hl, S = G.scale;
  if (!garm && !hrym && !shd && !hel && !H) return;
  worldTransform();
  if (garm && !hardRules()) { const s = AP(id, 'stake');   // v0.54 하드: 사슬 고리 둘은 hb_c.js 가 그림
  if (s) { ctx.globalAlpha = 0.75; ctx.strokeStyle = '#1a0a2a'; ctx.lineWidth = 0.32; ctx.setLineDash([0.6, 0.4]); ctx.beginPath(); ctx.arc(s[0], s[1], CHAIN_R, 0, 7); ctx.stroke(); ctx.strokeStyle = '#b26bff'; ctx.lineWidth = 0.16; ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 0.85; ctx.strokeStyle = '#6a6070'; ctx.lineWidth = 0.14; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(garm.x, garm.y); ctx.stroke(); ctx.globalAlpha = 1; } }
  if (hrym && hrym.piles) for (const p of hrym.piles) { if (p.dead) continue; ctx.globalAlpha = 0.45 + 0.2 * Math.sin(G.time * 6); ctx.fillStyle = '#6a2aa8'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#b26bff'; ctx.lineWidth = 0.12; ctx.stroke(); }
  if (shd && !hardRules()) for (let i = 0; i < 4; i++) { const q = AP(id, 'light' + i);   // v0.54 하드: 도는 빛줄기는 hb_c.js 가 그림
  if (!q) continue; const on = Math.hypot(shd.x - q[0], shd.y - q[1]) < LIGHT_R; const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], LIGHT_R); g.addColorStop(0, `rgba(255,230,140,${on ? 0.7 : 0.45})`); g.addColorStop(1, 'rgba(255,200,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], LIGHT_R, 0, 7); ctx.fill(); ctx.strokeStyle = on ? '#fff3a0' : '#ffd84d'; ctx.lineWidth = 0.1; ctx.stroke(); }
  if (H && H.k === 'ring') { ctx.save(); ctx.globalAlpha = 0.38 + 0.08 * Math.sin(G.time * 4); ctx.fillStyle = '#4a9a1a'; ctx.beginPath(); ctx.arc(H.cx, H.cy, 30, 0, 7); ctx.arc(H.cx, H.cy, H.r, 0, 7, true); ctx.fill('evenodd'); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#b8ff6a'; ctx.lineWidth = 0.15; ctx.beginPath(); ctx.arc(H.cx, H.cy, H.r, 0, 7); ctx.stroke(); ctx.restore(); }
  if (S) {   // 위험한 반쪽을 칠함: 삶 → 검은(오른쪽), 죽음 → 금빛(왼쪽). 경계선 x - y = cx - cy
    const k = 1 - S.t / S.max, L = 40, sg = S.life ? 1 : -1; ctx.save(); ctx.globalAlpha = 0.18 + 0.32 * k * (0.7 + 0.3 * Math.sin(G.time * 14)); ctx.fillStyle = S.life ? '#3a0a4a' : '#ffcc33';
    ctx.beginPath(); ctx.moveTo(S.cx - L, S.cy - L); ctx.lineTo(S.cx + L, S.cy + L); ctx.lineTo(S.cx + L + sg * L, S.cy + L - sg * L); ctx.lineTo(S.cx - L + sg * L, S.cy - L - sg * L); ctx.closePath(); ctx.fill(); ctx.restore(); }
  if (hel && hel.hjudg) { const J = hel.hjudg; for (const q of J.lit) { const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], BRAZ_R); g.addColorStop(0, 'rgba(140,255,240,.65)'); g.addColorStop(1, 'rgba(60,200,220,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], BRAZ_R, 0, 7); ctx.fill(); ctx.strokeStyle = '#9ff0ff'; ctx.lineWidth = 0.14; ctx.stroke(); }
    for (const q of J.dark) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#1a0a10'; ctx.beginPath(); ctx.arc(q[0], q[1], 1.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } }
  screenTransform();
  ctx.font = '800 22px Pretendard, sans-serif'; ctx.textAlign = 'center';
  if (hel && hel.hjudg) strokeText(`망자의 심판 ${Math.max(0, hel.hjudg.t).toFixed(1)}초`, CW / 2, bbY(120), '#9ff0ff', 4);
  else if (S) strokeText(S.life ? `⚖ 「삶」 ${Math.max(0, S.t).toFixed(1)}초` : `⚖ 「죽음」 ${Math.max(0, S.t).toFixed(1)}초`, CW / 2, bbY(120), S.life ? '#ffe27a' : '#d9a8ff', 4);
  
}
// v0.52 하드: 헬의 시험 연속 횟수 · 헤르모드 「뿔나팔」(화면 전체 금빛 경고 — 울리는 순간 대시)
function drawHardOverlay() {
  const T = G.trial, H = G.horn; if (!T && !H) return;
  screenTransform(); ctx.font = '800 22px Pretendard, sans-serif'; ctx.textAlign = 'center';
  if (T && !G.scale) strokeText(`헬의 시험 — 피해 없이 연속 ${T.streak} / ${T.need}`, CW / 2, bbY(120), '#ffe27a', 4);
  if (T) strokeText('🧵'.repeat(T.streak) + '·'.repeat(Math.max(0, T.need - T.streak)), CW / 2, 150, '#ffe27a', 3);
  if (H) { const k = 1 - H.t / H.max; ctx.save(); ctx.globalAlpha = 0.08 + 0.32 * k * k; ctx.fillStyle = '#ffd86a'; ctx.fillRect(0, 0, CW, CH);
    ctx.globalAlpha = 0.5 + 0.5 * k; ctx.strokeStyle = '#fff2c0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(CW / 2, CH / 2, Math.max(CW, CH) * (1 - k) * 0.75 + 20, 0, 7); ctx.stroke(); ctx.restore();
    strokeText(`📯 뿔나팔 ${Math.max(0, H.t).toFixed(1)}초`, CW / 2, bbY(120), '#fff2c0', 4); }
}
// v0.43 6막 바닥 기믹: 흐베라의 샘(보라 = 숨은 샘) · 니드호그의 얼음 등불
function drawNfFloor() {
  const hv = G.mobs.find(o => o.d.gimmick === 'spring' && !o.dead), O = G.fog;
  if (!hv && !O) return;
  worldTransform();
  if (hv) for (let i = 0; i < 3; i++) {
    const q = AP(G.map.id, 'spring' + i); if (!q) continue; const S = hv.spring, on = S && S.i === i;
    ctx.globalAlpha = on ? 0.55 + 0.2 * Math.sin(G.time * 8) : 0.28;
    ctx.fillStyle = on ? '#6a2aa8' : '#2a6a9a'; ctx.beginPath(); ctx.arc(q[0], q[1], SPRING_R, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = on ? '#1a0a2a' : '#0a2030'; ctx.lineWidth = 0.1; ctx.stroke();
    if (on && S.stand > 0) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 0.16; ctx.beginPath(); ctx.arc(q[0], q[1], SPRING_R + 0.15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, S.stand / SPRING_KICK)); ctx.stroke(); }
  }
  if (O && O.lamps) for (const L of O.lamps) {
    if (L.lit) { const g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, LAMP_CLEAR); g.addColorStop(0, 'rgba(160,230,255,.55)'); g.addColorStop(1, 'rgba(90,180,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(L.x, L.y, LAMP_CLEAR, 0, 7); ctx.fill(); }
    ctx.globalAlpha = L.lit ? 0.9 : 0.5 + 0.2 * Math.sin(G.time * 6); ctx.strokeStyle = L.lit ? '#bff3ff' : '#6a2aa8'; ctx.lineWidth = 0.14; ctx.beginPath(); ctx.arc(L.x, L.y, LAMP_R, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    if (!L.lit && L.p > 0) { ctx.strokeStyle = '#9fe3ff'; ctx.lineWidth = 0.22; ctx.beginPath(); ctx.arc(L.x, L.y, LAMP_R + 0.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, L.p / LAMP_T)); ctx.stroke(); }
  }
  screenTransform();
}
function drawNfFog() {
  const O = G.fog; if (!O || O.ph !== 'fog') return;
  const lit = O.lamps.filter(q => q.lit).length, [sx, sy] = W2S(PS.x, PS.y);
  const r0 = 90 + lit * 40, r1 = 230 + lit * 70;
  const g = ctx.createRadialGradient(sx, sy - 20, r0, sx, sy - 20, r1); g.addColorStop(0, 'rgba(200,215,235,0)'); g.addColorStop(1, 'rgba(178,190,214,.93)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
  for (const L of O.lamps) { const [lx, ly] = W2S(L.x, L.y); ctx.fillStyle = L.lit ? '#bff3ff' : '#8a5ad8'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(lx, ly - 30, L.lit ? 9 : 6, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  ctx.font = '800 22px Pretendard, sans-serif'; ctx.textAlign = 'center';
  strokeText(`망각의 안개 ${lit} / ${O.lamps.filter(q => !q.fake).length} · ${Math.max(0, O.t).toFixed(1)}초`, CW / 2, bbY(120), '#bfe8ff', 4);
}
function drawGroundFx(f) {
  const k = f.t / f.max; worldTransform();
  if (f.k === 'slash') { ctx.fillStyle = f.col; ctx.globalAlpha = (1 - k) * (f.soft ? 0.16 : 0.55); const half = f.arc * Math.PI / 360; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.arc(f.x, f.y, f.r * (0.6 + k * 0.4), f.a - half, f.a + half); ctx.closePath(); ctx.fill(); }
  else if (f.k === 'ring') { ctx.strokeStyle = f.col; ctx.globalAlpha = (1 - k) * (f.soft ? 0.45 : 1); ctx.lineWidth = f.soft ? 0.1 : 0.18; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + k * 0.7), 0, 7); ctx.stroke(); if (f.fill) { ctx.fillStyle = f.col; ctx.globalAlpha = (1 - k) * 0.4; ctx.fill(); } }
  else if (f.k === 'quake') { ctx.fillStyle = '#c98b4a'; ctx.globalAlpha = (1 - k) * 0.6; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 0.08; for (let i = 0; i < 7; i++) { const a = i * 0.9; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r); ctx.stroke(); } }
  else if (f.k === 'mark') { ctx.strokeStyle = f.col; ctx.globalAlpha = 0.7; ctx.lineWidth = 0.08; ctx.setLineDash([0.3, 0.2]); ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  else if (f.k === 'trail') { ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 0.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke(); }
  ctx.globalAlpha = 1; screenTransform();
}
// v0.9: pixelfx 시트 이펙트 — 픽셀이 뭉개지지 않게 최근접 확대, 방향(a)이 있으면 화면 방향으로 돌림
const FX_IMG = {};
function fxImg(key) { return FX_IMG[key] || (FX_IMG[key] = artImg('media/fx/' + key + '.webp')); }
function drawPx(f) {
  const M = FX_ART[f.key], im = fxImg(f.key); if (!M || !im.complete || !im.naturalWidth) return;
  let fr = Math.floor((f.loop ? f.t + (f.t0 || 0) : f.t) * M.fps * (f.spd || 1)); fr = f.loop ? fr % M.n : Math.min(M.n - 1, fr);
  let x = f.follow ? PS.x : f.x, y = f.follow ? PS.y : f.y;
  if (f.orb) { const O = f.orb, a = O.a + f.t * O.w; x = (O.follow ? PS.x : O.x) + Math.cos(a) * O.r; y = (O.follow ? PS.y : O.y) + Math.sin(a) * O.r; }   // v0.74 둘레를 도는 회오리
  const cs = (G.map && G.map.charScale) || 1, S = 1.45 * cs * (f.sc || 1);
  const [sx, sy] = W2S(x, y);
  const left = f.max - f.t, tail = f.loop ? 0.18 : Math.min(0.3, f.max * 0.25);   // v0.74 끝에서 툭 끊기지 않게
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.max(0, Math.min(1, left / tail)) * (f.al || 1) * fxAlpha();
  ctx.translate(sx, sy - (f.h || 0) * cs);
  const fa = f.aim ? PS.face + (f.off || 0) : f.a;
  if (fa != null) {
    const [ax, ay] = W2S(x + Math.cos(fa), y + Math.sin(fa)); const ang = Math.atan2(ay - sy, ax - sx);
    let th; if (ax - sx < -1e-6) { ctx.scale(-1, 1); th = Math.PI - ang; } else th = ang;
    th = Math.atan2(Math.sin(th), Math.cos(th)); const lim = f.rot ? 1.6 : 0.9; th = Math.max(-lim, Math.min(lim, th));
    if (f.rot === 'p') ctx.rotate(th); else if (f.rot) { ctx.translate(0, -24 * cs); ctx.rotate(th); ctx.translate(0, 24 * cs); } else ctx.rotate(th);   // 끝까지 도는 것은 몸 가운데를 축으로
  }
  ctx.drawImage(cosImg(f.key, im, fr, f.own), (fr % M.cols) * M.w, Math.floor(fr / M.cols) * M.h, M.w, M.h, (-M.px + (f.dx || 0)) * S, (-M.py + (f.dy || 0)) * S, M.w * S, M.h * S);
  ctx.restore();
}
function drawAirFx(f) {
  const k = f.t / f.max;
  if (f.k === 'text') { const [sx, sy] = W2S(f.x, f.y); ctx.font = `800 ${f.big ? 20 : 14}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = 1 - k * k; strokeText(f.txt, sx + (f.ox || 0), sy - 46 - k * 34, f.col, 3.5); ctx.globalAlpha = 1; }
  else if (f.k === 'poof') { const [sx, sy] = W2S(f.x, f.y); ctx.fillStyle = f.col; ctx.globalAlpha = 1 - k; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 26 * k * f.s, sy - 14 + Math.sin(a) * 12 * k * f.s - k * 10, 6 * (1 - k) * f.s + 1, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  else if (f.k === 'bolt') drawBolt(f, k);
  else if (f.k === 'arrowfall') { const [sx, sy] = W2S(f.x, f.y); ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 2; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.moveTo(sx + 6, sy - 80 + k * 76 - 18); ctx.lineTo(sx, sy - 80 + k * 76); ctx.stroke(); ctx.globalAlpha = 1; }
  else if (f.k === 'levelup') { const [sx, sy] = W2S(f.x, f.y); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffe066'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + k * 3; ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 30, sy - 20 - k * 60 + Math.sin(a) * 10, 3, 0, 7); ctx.fill(); } ctx.font = '900 22px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('LEVEL UP!', sx, sy - 80 - k * 20, '#ffe066', 4); ctx.globalAlpha = 1; }
}
function drawProj(p) {
  const [sx, sy] = W2S(p.x, p.y); const hy = sy - 22;
  const [ax, ay] = [(Math.cos(p.a) - Math.sin(p.a)) * HW, (Math.cos(p.a) + Math.sin(p.a)) * HH]; const ang = Math.atan2(ay, ax);
  if (p.px && FX_ART[p.px[0]]) {   // v0.74 투사체 시트 (머리가 기준점)
    const M = FX_ART[p.px[0]], im = fxImg(p.px[0]);
    if (im.complete && im.naturalWidth) {
      const cs = (G.map && G.map.charScale) || 1, S = 1.45 * cs * p.px[1], fr = Math.floor((G.time + (p.x0 || (p.x0 = Math.random()))) * M.fps) % M.n;
      ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = Math.max(0.5, fxAlpha()); ctx.translate(sx, sy - 24 * cs);
      const va = Math.atan2((p.vx + p.vy) * HH, (p.vx - p.vy) * HW); if (Math.cos(va) < 0) { ctx.scale(-1, 1); ctx.rotate(Math.PI - va); } else ctx.rotate(va);
      ctx.drawImage(cosImg(p.px[0], im, fr, p.own), (fr % M.cols) * M.w, Math.floor(fr / M.cols) * M.h, M.w, M.h, -M.px * S, -M.py * S, M.w * S, M.h * S); ctx.restore(); return;
    }
  }
  ctx.save(); ctx.translate(sx, hy); ctx.rotate(ang);
  if (p.arrow) { ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(8, 0); ctx.stroke(); ctx.fillStyle = p.color || '#ddd'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(6, -3); ctx.lineTo(6, 3); ctx.closePath(); ctx.fill(); }
  else if (p.spear) { ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(10, 0); ctx.stroke(); ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(9, -3); ctx.lineTo(9, 3); ctx.fill(); }
  else if (p.star) { ctx.rotate(G.time * 20); ctx.fillStyle = p.color; for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(8, 0); ctx.lineTo(0, 2); ctx.fill(); } }
  else if (p.wave) { ctx.strokeStyle = p.color; ctx.lineWidth = 4; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(-6, 0, 18, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(-14, 0, 14, -0.8, 0.8); ctx.stroke(); }
  else { const r = (p.fire ? 9 : 6) * (p.from === 'm' && p.size > 0.22 ? p.size / 0.22 : 1); ctx.fillStyle = p.color; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(2, -1, r * 0.4, 0, 7); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1;
}

// v0.40: 메인 퀘스트 이정표 — 캐릭터 둘레의 금빛 화살표 + 목표 위 표식 (0.3초마다 목표를 다시 계산)
let WP_T = null, WP_AT = -1;
function drawWaypoint() {
  if (G.time - WP_AT > 0.3 || WP_AT > G.time) { WP_AT = G.time; try { WP_T = wpTarget(); } catch (e) { WP_T = null; } }
  const t = WP_T; if (!t || PS.dead) return;
  const [px, py0] = W2S(PS.x, PS.y), py = py0 - 34, [tx, ty0] = W2S(t.x, t.y), ty = ty0 - (t.portal ? 40 : 70);
  const dx = tx - px, dy = ty - py, d = Math.hypot(dx, dy), far = Math.hypot(t.x - PS.x, t.y - PS.y);
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 4);
  if (far > 2.2) {   // 캐릭터 둘레 화살표
    const a = Math.atan2(dy, dx), sz = SET.wpSize || 1, R = (58 + pulse * 4) * Math.max(1, sz * 0.85), ax = px + Math.cos(a) * R, ay = py + Math.sin(a) * R * 0.8;
    const ic = SET.wpIcon == null ? WP_ICON_DEF : SET.wpIcon, im = artImg('media/ui/wp_' + ic + '.webp');
    ctx.save(); ctx.translate(ax, ay);
    if (im.complete && im.naturalWidth) {   // v0.40: 원화 화살표 (설정에서 모양 · 크기 선택)
      const L = 46 * sz, k = L / Math.max(im.naturalWidth, im.naturalHeight); ctx.rotate(a - WP_ICON_ANG[ic]); ctx.globalAlpha = 0.85 + pulse * 0.15;
      ctx.shadowColor = 'rgba(255,220,120,.7)'; ctx.shadowBlur = 8 + pulse * 6; ctx.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k);
    } else {
      ctx.rotate(a); ctx.globalAlpha = 0.92; ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = '#5a3a08'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-7, -11); ctx.lineTo(-2, 0); ctx.lineTo(-7, 11); ctx.closePath(); ctx.stroke(); ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  const onScr = tx > 20 && tx < CW - 20 && ty > 30 && ty < CH - 20;
  if (onScr && far > 1.2) {   // 목표 위 표식
    const by = ty - 10 - pulse * 6; ctx.fillStyle = '#ffd84d'; ctx.strokeStyle = '#5a3a08'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(tx, by + 12); ctx.lineTo(tx - 10, by - 4); ctx.lineTo(tx + 10, by - 4); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.font = '800 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText('🧭 ' + (t.portal ? t.portal.label : t.label), tx, by - 10, '#ffe27a', 3);
  } else if (!onScr && far > 2.2) {   // 화면 밖이면 화살표 옆에 이름
    const a = Math.atan2(dy, dx); ctx.font = '700 11px Pretendard, sans-serif'; ctx.textAlign = 'center';
    const sz = SET.wpSize || 1; strokeText(t.portal ? '→ ' + t.portal.label : t.label, px + Math.cos(a) * (92 + 30 * (sz - 1)), py + Math.sin(a) * (74 + 24 * (sz - 1)) + 4, '#ffe27a', 3);
  }
}
// v0.50 하드(2번째 루프): 해질녘 빛 + 떠다니는 금빛 실 — 같은 맵이 다른 루프임을 보여 준다
// v0.60 나이트메어 「피의 달」: 붉게 눌러 어둡게 + 오른쪽 위 붉은 달빛 + 떠다니는 금빛 실
function drawBloodTint() {
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  const g = ctx.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, 'rgb(235,105,115)'); g.addColorStop(0.55, 'rgb(215,130,145)'); g.addColorStop(1, 'rgb(140,95,125)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); ctx.restore();
  const h = ctx.createRadialGradient(CW * 0.82, -CH * 0.05, 0, CW * 0.82, -CH * 0.05, CH * 0.8); h.addColorStop(0, 'rgba(255,50,60,.32)'); h.addColorStop(1, 'rgba(255,50,60,0)');
  ctx.fillStyle = h; ctx.fillRect(0, 0, CW, CH);
  ctx.save(); ctx.strokeStyle = 'rgba(255,205,110,.5)'; ctx.lineWidth = 1;
  for (let i = 0; i < 10; i++) { const t = G.time * (0.15 + (i % 4) * 0.03) + i * 2.3, x = ((i * 157.3 + t * 30) % (CW + 120)) - 60, y = ((i * 97.1 + t * 12) % (CH + 80)) - 40;
    ctx.globalAlpha = 0.25 + 0.3 * Math.sin(t * 1.7); ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 20, y - 12, x + 40, y + 14, x + 70, y + 2); ctx.stroke(); }
  ctx.restore();
}
function drawLoopTint() {
  ctx.save(); ctx.globalCompositeOperation = 'multiply';   // 해질녘: 위는 주황, 아래는 보랏빛으로 눌러 어둡게
  const g = ctx.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, 'rgb(255,196,150)'); g.addColorStop(0.5, 'rgb(225,180,205)'); g.addColorStop(1, 'rgb(160,140,205)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); ctx.restore();
  const h = ctx.createRadialGradient(CW * 0.5, -CH * 0.1, 0, CW * 0.5, -CH * 0.1, CH * 0.9); h.addColorStop(0, 'rgba(255,170,90,.18)'); h.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = h; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = 'rgba(255,215,120,.45)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 16; i++) { const t = G.time * (0.25 + (i % 5) * 0.04) + i * 1.7, x = ((i * 131.7 + t * 40) % (CW + 80)) - 40, y = ((i * 89.3 + t * 18) % (CH + 60)) - 30;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y + 8 * Math.sin(t), x + 30, y + 3); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function render() {
  screenTransform(); const m = G.map; if (!m) return;
  ctx.fillStyle = m.bg || (m.dark ? '#1e1a22' : '#2f6b3a'); ctx.fillRect(0, 0, CW, CH);
  let tc = iso(PS.x, PS.y);
  for (const mb of G.mobs) if (mb.gim && mb.gim.ph !== 'wing') { const c = iso(mb.gim.cx, mb.gim.cy); tc = [c[0], c[1] - 20]; }   // v0.32: 독 브레스 기믹 중에는 투기장 전체가 보이게
  if (m.art) { const A = m.art; const l = -A.U0 * A.S, r = (A.iw - A.U0) * A.S, t = -A.V0 * A.S, b = (A.ih - A.V0) * A.S; tc[0] = r - l > CW ? clamp(tc[0], l + CW / 2, r - CW / 2) : (l + r) / 2; tc[1] = b - t > CH ? clamp(tc[1], t + CH / 2, b - CH / 2) : (t + b) / 2; } G.cam.x += (tc[0] - G.cam.x) * 0.15; G.cam.y += (tc[1] - G.cam.y) * 0.15;
  const shx = G.shake ? rand(-G.shake, G.shake) : 0, shy = G.shake ? rand(-G.shake, G.shake) : 0; G.cam.x += shx; G.cam.y += shy;
  if (m.art) { const im = artImg(m.art.img || 'town'); const [gx, gy] = artOrigin(m.art); if (im.complete && im.naturalWidth) ctx.drawImage(im, gx, gy, m.art.iw * m.art.S, m.art.ih * m.art.S); }
  else { const gr = GROUND[m.id]; ctx.drawImage(gr.c, Math.round(-G.cam.x + CW / 2 - gr.ox), Math.round(-G.cam.y + CH / 2 - gr.oy)); }
  // 물 반짝임
  if (!m.dark) { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 40; i++) { const x = (i * 37.7) % m.w, y = (i * 53.3 + G.time * 0.3) % m.h; if (m.get(Math.floor(x), Math.floor(y)) === T.WATER) { const [sx, sy] = W2S(x, y); ctx.fillRect(sx, sy, 6 + Math.sin(G.time * 3 + i) * 3, 1.5); } } }
  for (const p of m.portals) drawPortal(p);
  for (const t of G.tele) drawTele(t);
  for (const mb of G.mobs) if (mb.gim) drawGim(mb);
  for (const mb of G.mobs) if (mb.judg) drawJudg(mb);
  drawMsFloor();   // v0.41
  drawNfFloor();   // v0.43
  drawHlFloor();   // v0.49
  hbDrawFloor();   // v0.54 하드 보스 기믹 바닥
  asDrawFloor();   // v0.59 아스가르드: 샘 · 깃털 · 표식
  nmCoopFloor();   // v0.61 오딘의 실 · 이어진 실 · 실 자국
  nmDrawFloor();   // v0.60 나이트메어 변이 (수호 고리 · 불 · 실)
  ctx.save(); screenTransform(); nmbDrawFloor(); ctx.restore();   // v0.63 N-3 룬 족쇄 · 티르 바닥 (죄어듦 · 결투장 · 판결 · 사슬 묶인 헬)
  drawHardOverlay();   // v0.52 하드: 헬의 시험 연속 횟수 · 헤르모드 뿔나팔
  for (const f of G.fx) if (f.k === 'slash' || f.k === 'ring' || f.k === 'quake' || f.k === 'mark' || f.k === 'trail') drawGroundFx(f);
  skFxPreload(); drawSkFloor(); for (const f of G.fx) if (f.k === 'px' && f.gl) drawPx(f);   // v0.74 바닥 층 이펙트
  // 정렬 그리기
  const list = [];
  const c0 = screenToWorld(0, 0), c1 = screenToWorld(CW, 0), c2 = screenToWorld(0, CH + 120), c3 = screenToWorld(CW, CH + 120);
  const minX = Math.max(0, Math.floor(Math.min(c0.x, c1.x, c2.x, c3.x)) - 2), maxX = Math.min(m.w - 1, Math.ceil(Math.max(c0.x, c1.x, c2.x, c3.x)) + 2);
  const minY = Math.max(0, Math.floor(Math.min(c0.y, c1.y, c2.y, c3.y)) - 2), maxY = Math.min(m.h - 1, Math.ceil(Math.max(c0.y, c1.y, c2.y, c3.y)) + 2);
  const inView = (x, y) => x >= minX - 3 && x <= maxX + 3 && y >= minY - 3 && y <= maxY + 3;
  for (let j = minY; j <= maxY; j++) for (let i = minX; i <= maxX; i++) if (m.tiles[j * m.w + i] === T.WALL) {
    if (WALKABLE[m.get(i - 1, j)] || WALKABLE[m.get(i + 1, j)] || WALKABLE[m.get(i, j - 1)] || WALKABLE[m.get(i, j + 1)] || WALKABLE[m.get(i + 1, j + 1)] || WALKABLE[m.get(i - 1, j - 1)] || WALKABLE[m.get(i + 1, j - 1)] || WALKABLE[m.get(i - 1, j + 1)]) list.push({ s: i + j + 1, f: () => drawWallBlock(i, j) });
  }
  for (const o of m.objs) list.push({ s: o.sort, f: () => drawObj(o) });   // 건물 스프라이트는 항상 그림 (화면 밖이면 drawImage 가 알아서 잘림)
  for (const n of m.npcs) list.push({ s: n.x + n.y, f: () => drawNpc(n) });
  for (const mb of G.mobs) if (inView(mb.x, mb.y)) list.push({ s: mb.x + mb.y, f: () => drawMob(mb) });
  for (const al of G.allies) if (inView(al.x, al.y)) list.push({ s: al.x + al.y, f: () => drawAlly(al) });
  j3fDrawList(list);   // v0.80 카게무샤 분신
  hardDrawList(list);   // v0.53 하드: 지킬 대상 · 얼음 등불
  if (typeof infMetaDrawList === 'function') infMetaDrawList(list);   // v0.57 무한: 쉼터 「틈의 비석」
  for (const o of G.drops) list.push({ s: o.x + o.y - 0.3, f: () => drawDrop(o) });
  for (const p of G.projs) list.push({ s: p.x + p.y, f: () => drawProj(p) });
  list.push({ s: PS.x + PS.y, f: () => { const [sx, sy0] = W2S(PS.x, PS.y); const lift = PS.cc && PS.cc.k === 'air' ? Math.sin(Math.PI * (1 - PS.cc.t / PS.cc.max)) * 46 : 0; if (lift) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sx, sy0, 16, 6, 0, 0, 7); ctx.fill(); } const sy = sy0 - lift; const look = Object.assign(playerLook(), { size: m.charScale || 1, moving: PS.moving, walk: PS.walk, flip: faceFlip(PS.face), swing: PS.swing, hurt: PS.hurtT }); if (!(HERO_SPR_CLS[jobRoot(P.cls)] && drawHeroSprite(sx, sy, look))) drawHumanoid(sx, sy, look); if (buffSum('manaShield')) { ctx.strokeStyle = 'rgba(150,130,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy - 28, 26, 0, 7); ctx.stroke(); } ctx.font = '700 12px Pretendard, sans-serif'; ctx.textAlign = 'center'; const nc = cosNameplate(sx, sy); strokeText(P.name, sx, sy + 16, nc); const ti = cosTitle() || P.title; if (ti) { ctx.font = '700 10px Pretendard, sans-serif'; strokeText('「' + ti + '」', sx, sy + (cosPlate() ? 0 : 3), '#ffd86a'); ctx.font = '700 12px Pretendard, sans-serif'; } const ccTag = PS.cc ? (PS.cc.k === 'air' ? '에어본' : '경직') : PS.status ? PS.status.name : ''; if (ccTag) { ctx.font = '800 13px Pretendard, sans-serif'; strokeText(ccTag, sx, sy - 78, PS.cc ? (PS.cc.k === 'air' ? '#ffd84d' : '#ff6b6b') : ({ burn: '#ff9a3c', poison: '#8be04a' }[PS.status.k] || '#7fb6ff')); } } });
  list.sort((a, b) => a.s - b.s);
  for (const it of list) it.f();
  for (const f of G.fx) if (f.k === 'px' && !f.gl) drawPx(f);
  drawSkBody();
  for (const f of G.fx) if (f.k !== 'px') drawAirFx(f);
  if (!G.trial && !G.horn) { const X = hxHudText(); if (X) { ctx.save(); screenTransform(); ctx.font = '800 22px Pretendard, sans-serif'; ctx.textAlign = 'center'; strokeText(X, CW / 2, bbY(120), '#ffe27a', 4); ctx.restore(); } }   // v0.53 「오늘은 다르게」 안내 (건물에 가리지 않게 맨 위)
  infDrawTop();   // v0.55 무한 모드 단계 · 균열 게이지
  hbDrawTop();   // v0.54 하드 보스 기믹 화면 덮개 · 안내
  ctx.save(); screenTransform(); nmcDrawTop(); ctx.restore();   // v0.63 계약: 동료 모습 · 흰 방패
  asDrawTop();   // v0.59 아스가르드: 모래시계
  // v0.34: 눈 내리는 맵 (화면 기준 눈송이)
  if (m.snow) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 90; i++) { const sp = 22 + (i * 13) % 30, x = ((i * 97.3 + Math.sin(G.time * 0.7 + i) * 18 + G.time * 9) % CW + CW) % CW, y = (i * 61.7 + G.time * sp) % (CH + 20) - 10; ctx.globalAlpha = 0.35 + (i % 5) * 0.12; ctx.beginPath(); ctx.arc(x, y, 1.2 + (i % 3) * 0.7, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  drawNfFog();   // v0.43 니드호그 「망각의 안개」
  const L = P && curLoop(); if (L && L.tint === 'dusk') drawLoopTint(); else if (L && L.tint === 'blood' && !(G.map && (G.map.inf || G.map.asgard))) drawBloodTint();   // v0.60 피의 달
  else if (L && L.tint === 'ash' && !(G.map && (G.map.inf || G.map.asgard))) drawAshTint();   // v0.66 헬 잿빛 하늘 (hell.js)
  if (G.map && G.map.inf) infTint();   // v0.55 무한 모드 공허 필터   // v0.50 하드 「황혼 필터」 — v0.51: 회차 표(RUN_LOOPS)의 tint 로 정함
  if (typeof infAutoDraw === 'function') infAutoDraw();   // v0.56 무한: 자동전투 띠 · 🧶 실타래 게이지 (공허 필터 위에)
  // 동굴 어둠
  if (m.dark) { const [sx, sy] = W2S(PS.x, PS.y); const g = ctx.createRadialGradient(sx, sy - 20, 120, sx, sy - 20, Math.max(CW, CH) * 0.7); g.addColorStop(0, 'rgba(10,8,20,0)'); g.addColorStop(1, 'rgba(10,8,20,.72)'); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); }
  if (!SET.wpOff) drawWaypoint();
  // 조준점
  if (!UI.blocking() && !SET.cursor) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(Input.mx, Input.my, 7, 0, 7); ctx.stroke(); }
}

// v0.63 나이트메어 NPC 를 몬스터 원화로 (없으면 null → 아래 사람 그림)
function nmbDrawNpcArt(n, sx, sy) {
  const A = NMB_NPC_ART[n.id], cs = (G.map.charScale || 1) / 1.4;
  if (A.art.startsWith('npc_')) { const nk = A.art; if (typeof MOB_ART === 'undefined' || !MOB_ART[nk + '_base']) return null; const pk = sprPick(nk, 'idle', 'front'); if (!pk) return null; const [M, im] = pk, k = 64 * A.size * cs / MOB_ART[nk + '_base'];
    ctx.save(); ctx.filter = 'hue-rotate(150deg)'; if (M.n) { const fi = Math.floor(G.time * M.fps + n.x) % M.n; ctx.drawImage(im, fi * M.w, 0, M.w, M.h, sx - M.ax * k, sy - M.ay * k, M.w * k, M.h * k); } else ctx.drawImage(im, sx - M.ax * k, sy - M.ay * k, M.w * k, M.h * k); ctx.restore(); return sy - M.ay * k - 4; }
  let art = A.art; if (typeof MOB_ART === 'undefined' || !MOB_ART[art + '_base']) art = A.fb; if (!art || !MOB_ART[art + '_base']) return null;
  const dm = { d: { art, spPats: [], artFilter: art === A.fb ? MONSTERS.tyr.artFilter : null }, type: n.id, face: Math.atan2(PS.y - n.y, PS.x - n.x), anim: G.time, wind: 0, atkT: 0, x: n.x, y: n.y, size: A.size, _lx: n.x, _ly: n.y, seed: 2 };
  shadow(sx, sy, 20 * A.size / 2);
  ctx.save(); if (A.kneel) { ctx.translate(sx, sy); ctx.scale(1, 0.82); ctx.translate(-sx, -sy); }
  let ok = false; try { ok = drawMobSprite(dm, sx, sy, A.size, dm.d); } catch (e) { ok = false; } ctx.restore();
  if (!ok) return null; const cfg = MOB_SPR[art]; return sy - (cfg ? cfg.h * A.size : 80) - 10;
}
