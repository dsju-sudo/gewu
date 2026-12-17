// Background formula reading is on by default; settings saved before the change are switched on once; a later "off" is kept.
const { start, ok, done, sleep, server, log } = require('./lib'); const path = require('path'); const FX = path.join(__dirname, 'fx');
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('gewu.api') || 'null'));
(async () => {
  let T = await start({ cdn: 'none' }); let { page, base } = T;
  await page.waitForSelector('.hero');
  await page.click('#emApi'); await page.waitForSelector('#apiM.on');
  ok(await page.isChecked('#apiBg'), 'a new browser: the box is ticked');
  await page.click('#profileAdd'); await sleep(200);
  ok(await page.isChecked('#apiBg'), 'a new profile: ticked too');
  await page.click('#apiClose');

  console.log('settings saved by v4.0 / v4.1 (old default: off)');
  await page.evaluate(b => localStorage.setItem('gewu.api', JSON.stringify({ use: '', activeId: 'p1', profiles: [{ id: 'p1', name: 'OpenAI / 通用中转（gpt-4o）', format: 'openai', base: b + '/v1', key: 'k', model: 'mock-large', visionModel: '', sendImgs: true, bgOcr: false }, { id: 'p2', name: '另一套', format: 'openai', base: b + '/v1', key: 'k2', model: 'mock-small', visionModel: '', sendImgs: true, bgOcr: false }] })), base);
  await page.reload(); await page.waitForSelector('.hero');
  let st = await stored(page);
  ok(st.bgv === 1 && st.profiles.every(p => p.bgOcr === true) && st.profiles[0].key === 'k' && st.profiles[1].model === 'mock-small', 'switched on once, everything else kept', st.profiles.map(p => [p.name, p.bgOcr]));
  await page.click('#apiBtn'); await page.waitForSelector('#apiM.on');
  ok(await page.isChecked('#apiBg'), 'the box shows it');
  await page.uncheck('#apiBg'); await page.click('#apiSave');
  await page.reload(); await page.waitForSelector('#apiBtn');
  st = await stored(page);
  ok(st.profiles[0].bgOcr === false && st.profiles[1].bgOcr === true, 'turned off afterwards: stays off after a reload', st.profiles.map(p => p.bgOcr));
  await T.browser.close();

  console.log('settings left by the standalone v3 edition');
  T = await start({ cdn: 'none' }); page = T.page; base = T.base;
  await page.evaluate(b => localStorage.setItem('gewu3.apiStore', JSON.stringify({ activeId: 'x1', profiles: [{ id: 'x1', name: '旧版的接口', format: 'openai', base: b + '/v1', key: 'sk-old', model: 'mock-large' }] })), base);
  await page.reload(); await page.waitForSelector('.hero');
  await page.click('#apiBtn'); await page.waitForSelector('#apiM.on');
  const v3 = [await page.inputValue('#apiKey'), await page.isChecked('#apiBg'), await page.textContent('#apiLab')];
  ok(v3[0] === 'sk-old' && v3[1] === true && v3[2] === 'mock-large', 'picked up and switched on', v3);
  await page.click('#apiClose');

  console.log('a PDF imported with the defaults');
  log.length = 0;
  await page.click('#impBtn'); await page.setInputFiles('#fileIn', path.join(FX, 'small.pdf'));
  await page.waitForFunction(() => document.querySelector('#toc') && !document.querySelector('#impM').classList.contains('on') && window.__t.state().S, null, { timeout: 90000 });
  await page.waitForFunction(() => window.__t.state().pages.every(p => p.tx), null, { timeout: 60000 });
  const n = await page.evaluate(() => window.__t.state().pages.length);
  const reads = log.filter(x => /忠实转写/.test(x.text));
  ok(reads.length >= 1 && reads.every(x => x.hasImg) && n >= 2, 'every page read in the background from its picture', [n, reads.length]);
  log.length = 0; await page.click('#goNext');
  await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 40000 });
  const lesson = log.find(x => /===问题===/.test(x.text));
  ok(lesson && !lesson.hasImg, 'the lesson then goes as text only', lesson && lesson.hasImg);
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
