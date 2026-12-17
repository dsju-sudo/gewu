const { start, ok, done, sleep, server, log } = require('./lib'); const path = require('path'); const FX = path.join(__dirname, 'fx'), SHOTS = path.join(__dirname, 'shots');
(async () => {
  const T = await start({ cdn: 'none' }); const { page, base } = T;
  await page.evaluate(b => { localStorage.setItem('gewu.api', JSON.stringify({ bgv: 1, use: '', activeId: 'p1', profiles: [{ id: 'p1', name: 'mock', format: 'openai', base: b + '/v1', key: 'k', model: 'mock-large', visionModel: 'mock-vision', sendImgs: true, bgOcr: false }] })); }, base);
  await page.reload(); await page.waitForSelector('#p41 .body', { timeout: 40000 }).catch(() => {});
  console.log('PowerPoint');
  await page.click('#impBtn'); await page.setInputFiles('#fileIn', path.join(FX, 'slides.pptx'));
  await page.waitForFunction(() => document.querySelector('#toc') && !document.querySelector('#impM').classList.contains('on') && window.__t.state().S.kind === 'pptx', null, { timeout: 60000 });
  const st = await page.evaluate(() => { const s = window.__t.state(); return { kind: s.S.kind, pages: s.pages.map(p => [p.tx.slice(0, 12), (p.imgs || []).length]) }; });
  ok(st.pages.length === 3 && st.pages.every(p => /第 \d 张/.test(p[0])) && st.pages[1][1] === 1 && st.pages[0][1] === 0, 'three slides read (JSZip packed in the file); the picture on slide 2 kept', st.pages);
  log.length = 0; await page.click('#goNext'); await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 30000 });
  const rq = log.find(x => /===问题===/.test(x.text)); ok(rq && !rq.hasImg && rq.model === 'mock-large', 'slides have their text: taught by the main model, no pictures sent', rq && [rq.hasImg, rq.model]);
  await page.click('#origBtn'); await page.selectOption('#origSel', '1'); await page.waitForSelector('#orig.on .opage img');
  ok(await page.locator('#orig .otxt').count() === 1, 'viewer shows the slide\'s picture and its text'); await page.screenshot({ path: SHOTS + '/g1_pptx_viewer.png' });
  // a picture question goes to the vision model
  await page.click('#cropBtn'); const bb = await page.locator('.opage img').boundingBox(); await page.mouse.move(bb.x + 20, bb.y + 20); await page.mouse.down(); await page.mouse.move(bb.x + 160, bb.y + 110, { steps: 5 }); await page.mouse.up();
  await page.waitForSelector('#cards .card.slot.open .quote .qimg'); log.length = 0; await page.click('#cards .card.slot.open .chips button');
  await page.waitForFunction(() => { const a = document.querySelector('#cards .card.open .ans'); return a && /量纲/.test(a.textContent) && !document.querySelector('#cards .card.open .spin'); }, null, { timeout: 30000 });
  ok(log.length === 1 && log[0].hasImg && log[0].model === 'mock-vision', 'a question with a picture goes to the vision model when one is set', log.map(x => [x.hasImg, x.model]));
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
