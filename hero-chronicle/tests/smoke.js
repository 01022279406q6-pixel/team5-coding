#!/usr/bin/env node
// Playwright 스모크 테스트: node tests/smoke.js [URL]   (기본 http://127.0.0.1:8765/index.html)
// 로드 → 새 게임 → 마을 → 하드 전환(맵 이름에 하드 표시 · 황혼 필터 회차) → 노말 복귀 → 저장 → 새로고침 → 이어하기
// 페이지 오류(pageerror · console error)가 하나도 없고 모든 확인이 맞으면 NO ERRORS, 아니면 exit 1
'use strict';
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8765/index.html';
const problems = [];
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) problems.push(msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
    page.on('pageerror', e => problems.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') problems.push('console error: ' + m.text()); });
    page.on('dialog', d => d.accept());   // 덮어쓰기 확인창 등은 자동 수락

    await page.goto(URL, { waitUntil: 'load' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'load' });
    await sleep(800);
    check(await page.isVisible('#mNew'), '타이틀 화면 · NEW GAME 메뉴');

    // 새 게임
    await page.click('#mNew'); await page.fill('#nameIn', '시험용사');
    await page.click('#newBtn');
    await sleep(1500);
    await page.keyboard.press('Enter');   // 서막 이야기 넘기기
    await sleep(1000);
    const st = await page.evaluate(() => ({ running: G.running, map: G.map && G.map.id, name: P && P.name, mode: P && P.mode }));
    check(st.running && st.name === '시험용사', `새 게임 시작 (running=${st.running}, name=${st.name})`);
    check(st.map === 'town', `시작 맵이 마을 (map=${st.map})`);
    const n0 = await page.textContent('#mapName');
    check(!/하드/.test(n0), `노말 맵 이름에 하드 표시 없음 ("${n0}")`);

    // 하드로 전환
    await page.evaluate(() => switchLoop('hard'));
    await sleep(800);
    const h = await page.evaluate(() => ({ mode: P.mode, map: G.map.id, tint: curLoop().tint, name: document.querySelector('#mapName').textContent }));
    check(h.mode === 'hard' && h.map === 'town', `하드 전환 후 마을 (mode=${h.mode}, map=${h.map})`);
    check(/하드/.test(h.name), `하드 맵 이름에 하드 표시 ("${h.name}")`);
    check(h.tint === 'dusk', `하드 회차 tint = dusk (${h.tint})`);
    await sleep(500);   // 황혼 필터가 몇 프레임 그려지게 (오류 감시)

    // 노말로 복귀
    await page.evaluate(() => switchLoop('normal'));
    await sleep(800);
    const n = await page.evaluate(() => ({ mode: P.mode, tint: curLoop().tint, name: document.querySelector('#mapName').textContent }));
    check(n.mode === 'normal' && n.tint == null && !/하드/.test(n.name), `노말 복귀 (mode=${n.mode}, "${n.name}")`);

    // 저장 → 새로고침 → 이어하기
    await page.evaluate(() => saveGame());
    await page.reload({ waitUntil: 'load' });
    await sleep(800);
    const canCont = await page.evaluate(() => { const b = document.querySelector('#continueBtn'); return !!b && !b.disabled && getComputedStyle(b).display !== 'none'; });
    check(canCont, '새로고침 후 이어하기 버튼 사용 가능');
    if (canCont) {
      await page.click('#continueBtn'); await page.click('#tSlotGo');
      await sleep(1500);
      const c = await page.evaluate(() => ({ running: G.running, name: P && P.name, map: G.map && G.map.id }));
      check(c.running && c.name === '시험용사', `이어하기로 같은 캐릭터 (name=${c.name}, map=${c.map})`);
    }
    await sleep(500);
  } catch (e) {
    problems.push('테스트 실행 오류: ' + e.message);
  } finally {
    await browser.close();
  }
  if (problems.length) { console.log(`\n문제 ${problems.length}건:`); for (const p of [...new Set(problems)]) console.log(' - ' + p); process.exit(1); }
  console.log('\nNO ERRORS');
})();
