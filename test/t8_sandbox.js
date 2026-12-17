// Inside a sandboxed frame with no origin of its own (the way chat apps preview an HTML file): no storage, maybe no downloads.
const { start, ok, done, sleep, server, log } = require('./lib'); const path = require('path'); const SHOTS = path.join(__dirname, 'shots');
(async () => {
  const T = await start({ cdn: 'none' }); const { page, base, ctx } = T;
  await ctx.route(base + '/host.html', r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: `<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe sandbox="allow-scripts allow-forms allow-modals" src="${base}/${encodeURIComponent('格物-离线版.html')}" style="border:0;width:100vw;height:100vh"></iframe>` }));
  await page.goto(base + '/host.html'); await sleep(500);
  const f = page.frames().find(x => x !== page.mainFrame()); await f.waitForSelector('.hero');
  const env = await f.evaluate(() => { let ls = 'ok'; try { localStorage.getItem('x') } catch (e) { ls = e.name } return { origin: self.origin, ls } });
  ok(env.origin === 'null' && env.ls === 'SecurityError', 'frame has no origin and no storage', env);
  await f.waitForFunction(() => /存不了学习记录/.test(document.querySelector('#toast').textContent), null, { timeout: 15000 });
  ok(await f.evaluate(() => window.__t.kv.isMem()), 'falls back to memory, with the warning on screen');
  await f.click('#emApi'); await f.waitForSelector('#apiM.on');
  await f.click('#presetBar button:has-text("OpenAI")'); await f.fill('#apiBase', base + '/v1'); await f.fill('#apiKey', 'sk-test-sbx'); await f.fill('#apiModel', 'mock-large');
  await f.click('#apiSave');
  ok((await f.textContent('#apiLab')) === 'mock-large' && await f.locator('.hero .need').count() === 0, 'API settings hold for this visit');
  await f.click('#impBtn'); await f.click('details.paste summary'); await f.fill('#pasteIn', ('质能关系说的是质量和能量可以互相换算。'.repeat(30) + '\n\n').repeat(3)); await f.click('#pasteGo');
  await f.waitForFunction(() => document.querySelector('#toc') && !document.querySelector('#impM').classList.contains('on') && window.__t.state().S, null, { timeout: 60000 });
  await f.click('#goNext'); await f.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 40000 });
  await f.waitForFunction(() => document.querySelectorAll('#p0 .body mjx-container').length > 0, null, { timeout: 30000 }).catch(() => {});
  ok(await f.locator('#p0 .body mjx-container').count() > 0, 'lesson taught with the API, formulas typeset from the copy inside the file');
  await f.click('#listBtn'); await f.waitForSelector('#slist li[data-id^="pk_"]'); ok(await f.locator('#slist li[data-id^="pk_"]').count() === 2, 'packs listed'); await f.click('#listClose');
  // saving a file from a frame that may not download: must not throw
  await f.click('#expBtn'); await f.waitForSelector('#expM.on'); await f.click('#xMd'); await sleep(1200);
  const xp = await f.textContent('#xProg'); console.log('   export says:', xp);
  await page.screenshot({ path: SHOTS + '/i1_sandbox.png' });
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
