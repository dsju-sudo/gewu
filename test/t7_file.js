// Opened straight from disk (file://), the way the standalone file is meant to be used.
const { start, ok, done, sleep, server, log } = require('./lib'); const path = require('path'), fs = require('fs'); const FX = path.join(__dirname, 'fx'), SHOTS = path.join(__dirname, 'shots');
(async () => {
  let T = await start({ cdn: 'none', asFile: true }); let { page, base } = T;
  console.log('offline edition from disk: ' + T.url.slice(0, 60));
  await page.waitForSelector('.hero');
  ok(await page.locator('.hero .need').count() === 1, 'first screen points to the AI settings');
  await page.waitForFunction(async () => (await window.__t.kv.list('s/')).length === 2, null, { timeout: 20000 });
  await sleep(600);
  ok(await page.locator('.hero .need').count() === 1 && !(await page.evaluate(() => window.__t.state().S)), 'packs inside the file were added without taking over the first screen');
  ok(!(await page.evaluate(() => window.__t.kv.isMem())), 'IndexedDB works for a page opened from disk');
  // settings through the dialog
  await page.click('#emApi'); await page.waitForSelector('#apiM.on');
  await page.click('#presetBar button:has-text("OpenAI")'); await page.fill('#apiBase', base + '/v1'); await page.fill('#apiKey', 'sk-test-file'); await page.fill('#apiModel', 'mock-large');
  await page.click('#apiTest'); await page.waitForFunction(() => /能看图|看不了图|连接失败/.test(document.querySelector('#apiMsg').textContent), null, { timeout: 20000 });
  ok(/连接成功/.test(await page.textContent('#apiMsg')), 'API reached from a file:// page (origin null)', await page.textContent('#apiMsg'));
  await page.click('#apiSave');
  // PDF
  await page.click('#impBtn'); await page.setInputFiles('#fileIn', path.join(FX, 'small.pdf'));
  await page.waitForFunction(() => document.querySelector('#toc') && !document.querySelector('#impM').classList.contains('on') && window.__t.state().S, null, { timeout: 90000 });
  const st = await page.evaluate(() => { const s = window.__t.state(); return { kind: s.S.kind, n: s.pages.length, imgs: s.pages.map(p => (p.imgs || []).length) }; });
  ok(st.kind === 'pdf' && st.n >= 2 && st.imgs.every(x => x === 1), 'PDF read with page pictures (pdf.js from inside the file, no worker file needed)', st);
  await page.click('#goNext'); await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 40000 });
  await page.waitForFunction(() => document.querySelectorAll('#p0 .body mjx-container').length > 0, null, { timeout: 30000 }).catch(() => {});
  ok(await page.locator('#p0 .body mjx-container').count() > 0, 'lesson taught, formulas typeset');
  await page.reload(); await page.waitForSelector('#p0 .body', { timeout: 30000 });
  ok(await page.evaluate(() => window.__t.state().pages.every(p => (p.imgs || []).length === 1)) && (await page.textContent('#apiLab')) === 'mock-large', 'after reload: record, page pictures and API settings are still there');
  // a pack from inside the file
  await page.click('#listBtn'); await page.waitForSelector('#slist li[data-id^="pk_"]'); await page.click('#slist li[data-id^="pk_"] .t');
  await page.waitForFunction(() => window.__t.state().S && window.__t.state().S.kind === 'pack' && window.__t.state().parts.length >= 3 && document.querySelector('#p2'), null, { timeout: 30000 });
  ok(await page.evaluate(() => window.__t.state().parts.length) >= 3, 'a pack opens from inside the file', await page.evaluate(() => window.__t.state().parts.length));
  // exports
  await page.click('#expBtn'); await page.waitForSelector('#expM.on');
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#xMd')]);
  ok(/\.md$/.test(dl.suggestedFilename()), 'Markdown saved through the browser\'s download', dl.suggestedFilename());
  await page.screenshot({ path: SHOTS + '/h1_file.png' });
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close();

  console.log('slim edition from disk, CDN reachable');
  T = await start({ cdn: 'cdnjs', asFile: true, file: '格物.html' }); page = T.page; base = T.base;
  await page.waitForSelector('.hero');
  await page.evaluate(b => { localStorage.setItem('gewu.api', JSON.stringify({ bgv: 1, use: '', activeId: 'p1', profiles: [{ id: 'p1', name: 'mock', format: 'openai', base: b + '/v1', key: 'k', model: 'mock-large', visionModel: '', sendImgs: true, bgOcr: false }] })); }, base);
  await page.reload(); await page.waitForSelector('.hero');
  ok(await page.locator('.hero .need').count() === 0 && (await page.textContent('#apiLab')) === 'mock-large', 'settings kept for a page opened from disk');
  await page.click('#impBtn'); await page.click('details.paste summary'); await page.fill('#pasteIn', ('质能关系说的是质量和能量可以互相换算。'.repeat(30) + '\n\n').repeat(3)); await page.click('#pasteGo');
  await page.waitForFunction(() => document.querySelector('#toc') && !document.querySelector('#impM').classList.contains('on') && window.__t.state().S, null, { timeout: 60000 });
  await page.click('#goNext'); await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 40000 });
  await page.waitForFunction(() => document.querySelectorAll('#p0 .body mjx-container').length > 0, null, { timeout: 30000 }).catch(() => {});
  ok(await page.locator('#p0 .body mjx-container').count() > 0, 'MathJax came from the CDN');
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
