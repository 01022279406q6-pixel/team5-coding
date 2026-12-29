// ===== 캐릭터 생성 창 (v1.03) =====
// NEW GAME → 이름 · 성별을 고르면서 만들 용사를 크게 봄. 돌려 보기(끌기 · ⟲ ⟳) · 동작 보기 · 1차 직업 미리 보기.
// 창 자체는 #tNew (열고 닫기는 ui.js titleOpenNew 가 createOpen · createClose 를 부름). 큰 초보자 그림은 CREATE_ART(art/cut_create.py), 나머지는 게임 그림(HERO_ART).
const CR_DIRS = ['front', 'left', 'back', 'right'], CR_JOBS = ['beginner', 'warrior', 'mage', 'archer', 'assassin', 'fighter'], CR_POSES = [['idle', '서기'], ['walk', '걷기'], ['run', '달리기'], ['atk', '공격']];
const CR = { on: false, job: 'beginner', dir: 0, pose: 'idle', t: 0, last: 0, flash: 0, drag: null };
function crArt() {   // 지금 보여 줄 그림: 없는 동작은 비슷한 동작으로
  const g = UI.gender === 'f' ? 'f' : 'm', d = CR_DIRS[CR.dir], hi = CR.job === 'beginner' && CR.pose === 'idle' && CREATE_ART[g + '_' + d];
  if (hi) { const im = heroImg('create_' + g + '_' + d); if (im.complete && im.naturalWidth) return [hi, im, hi.s]; }
  for (const p of { idle: ['idle'], walk: ['walk', 'run', 'idle'], run: ['run', 'walk', 'idle'], atk: ['atk', 'idle'] }[CR.pose]) {
    const n = CR.job + '_' + g + '_' + p + '_' + d, M = HERO_ART[n]; if (!M || (p !== 'idle' && !M.n)) continue;
    const im = heroImg(n); if (im.complete && im.naturalWidth) return [M, im, 1];
  }
  return null;
}
function crDraw(now) {
  if (!CR.on) return; requestAnimationFrame(crDraw);
  const cv = $('#crCv'), W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if (!W) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const dt = Math.min(0.1, (now - CR.last) / 1000 || 0); CR.last = now; CR.t += dt; CR.flash = Math.max(0, CR.flash - dt * 2.5);
  const c = cv.getContext('2d'), x = W / 2, y = H * 0.745, u = H / 720; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.imageSmoothingQuality = 'high';
  // 빛기둥 · 발밑 룬 원
  let gr = c.createRadialGradient(x, y - 190 * u, 10, x, y - 190 * u, 330 * u); gr.addColorStop(0, `rgba(255,214,140,${0.30 + CR.flash * 0.3})`); gr.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
  c.save(); c.translate(x, y); c.scale(1, 0.36);
  gr = c.createRadialGradient(0, 0, 10, 0, 0, 175 * u); gr.addColorStop(0, 'rgba(20,14,8,.75)'); gr.addColorStop(0.75, 'rgba(20,14,8,.45)'); gr.addColorStop(1, 'rgba(20,14,8,0)'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 175 * u, 0, 7); c.fill();
  c.shadowColor = '#ffc860'; c.shadowBlur = 12 * u; c.strokeStyle = `rgba(255,214,140,${0.6 + CR.flash * 0.4})`; c.lineWidth = 2.5 * u;
  for (const r of [150, 122]) { c.beginPath(); c.arc(0, 0, r * u, 0, 7); c.stroke(); }
  c.fillStyle = 'rgba(255,224,160,.85)'; c.font = `${22 * u}px serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < 16; i++) { c.save(); c.rotate(i * Math.PI / 8 + CR.t * 0.12); c.translate(0, -136 * u); c.fillText('ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊ'[i], 0, 0); c.restore(); }
  c.restore();
  const A = crArt(); if (!A) return; const [M, im, s] = A, k = 1.62 * u * s, fi = M.n > 1 ? stripFrame(M, CR.t * (M.fps || 10)) : 0;
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(x, y, 62 * u, 17 * u, 0, 0, 7); c.fill();
  c.drawImage(im, fi * M.w, 0, M.w, M.h, x - M.ax * k, y - M.ay * k, M.w * k, M.h * k);
}
function crInfo() {
  const C = CLASSES[CR.job], b = CR.job === 'beginner';
  $('#crJobs').innerHTML = CR_JOBS.map(j => `<button class="crj ${j === CR.job ? 'on' : ''}" data-job="${j}">${CLASSES[j].name}</button>`).join('');
  $('#crInfo').innerHTML = b
    ? `<h3>초보자 <small>시작 모습</small></h3><p>새싹 마을에서 첫 모험을 떠나는 견습 용사. 검과 방패를 들고 시작합니다.</p><p class="crs">시작 스킬 · ${C.skills.map(i => esc(SKILLS[i].name)).join(' · ')}</p><p class="crs">Lv 10이 되면 다섯 직업 가운데 하나를 고릅니다. 직업을 눌러 모습을 미리 볼 수 있습니다.</p>`
    : `<h3>${esc(C.name)} <small>Lv 10 전직 뒤 모습</small></h3><p>${esc(C.desc)}</p><p class="crs">무기 · ${esc(WEAPON_TYPES[CLASS_WEAPON[CR.job]].name)}</p><p class="crs">2차 전직 · ${JOB2[CR.job].map(i => esc(CLASSES[i].name)).join(' · ')}</p><p class="crn">미리 보기입니다. 시작은 모두 초보자이고, 직업은 나중에 게임 안에서 고릅니다.</p>`;
  $('#crPoses').innerHTML = CR_POSES.map(([p, n]) => `<button class="crj ${p === CR.pose ? 'on' : ''}" data-pose="${p}">${n}</button>`).join('');
  $('#crName').textContent = ($('#nameIn').value || '').trim().slice(0, 10) || '용사';
}
function crTurn(n) { CR.dir = (CR.dir + n + 4) % 4; }
function createOpen() {
  Object.assign(CR, { job: 'beginner', dir: 0, pose: 'idle', t: 0, flash: 1, drag: null }); crInfo();
  const bg = $('#crBg'); if (!bg.style.backgroundImage) bg.style.backgroundImage = `url(${ASSET_SRC.town})`;
  if (!CR.on) { CR.on = true; CR.last = performance.now(); requestAnimationFrame(crDraw); }
}
function createClose() { CR.on = false; }
function createGender() { CR.flash = 1; CR.t = 0; }
$('#tNew').addEventListener('click', e => {
  const b = e.target.closest('.crj, .crt'); if (!b) return; sfx('click');
  if (b.dataset.job) { CR.job = b.dataset.job; CR.t = 0; CR.flash = 1; } else if (b.dataset.pose) { CR.pose = b.dataset.pose; CR.t = 0; } else crTurn(+b.dataset.turn);
  crInfo(); b.blur();
});
$('#nameIn').addEventListener('input', () => { $('#crName').textContent = $('#nameIn').value.trim().slice(0, 10) || '용사'; });
{ const cv = $('#crCv');
  cv.addEventListener('pointerdown', e => { CR.drag = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch (q) { } });
  cv.addEventListener('pointermove', e => { if (CR.drag == null) return; const d = e.clientX - CR.drag; if (Math.abs(d) > 60) { crTurn(d > 0 ? 1 : -1); CR.drag = e.clientX; } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { CR.drag = null; }); }
