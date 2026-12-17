// The model boxes list every model the endpoint offers (newest first), whatever is typed in them; new OpenAI models that must not stream still work.
const { start, ok, done, sleep, server, log } = require('./lib'); const path = require('path'); const SHOTS = path.join(__dirname, 'shots');
const ids = (page, sel) => page.$$eval(sel + ' ~ .mplist .mi', L => L.map(x => ({ id: x.dataset.id, oth: x.classList.contains('oth'), cur: x.classList.contains('cur'), date: (x.querySelector('small') || {}).textContent || '' })));
(async () => {
  const T = await start({ cdn: 'none' }); const { page, base } = T;
  await page.waitForSelector('.hero');
  await page.click('#emApi'); await page.waitForSelector('#apiM.on');
  await page.click('#presetBar button:has-text("OpenAI")');
  await page.click('#apiModel');
  let L = await ids(page, '#apiModel');
  ok(L.length >= 2 && L[0].id === 'gpt-6.3-astra' && L[0].cur, 'before pulling, the box offers the preset\'s models', L.map(x => x.id));
  await page.keyboard.press('Escape');
  ok(await page.locator('#apiModel ~ .mplist').isHidden() && await page.locator('#apiM.on').count() === 1, 'Esc closes the list, not the dialog');

  console.log('an account with many models; gpt-4o in the box');
  await page.fill('#apiBase', base + '/v1'); await page.fill('#apiKey', 'sk-rich'); await page.fill('#apiModel', 'gpt-4o'); await page.keyboard.press('Escape');
  await page.click('#fetchModels'); await page.waitForSelector('#apiMsg .okmsg');
  const msg = await page.textContent('#apiMsg');
  ok(/拉到 15 个模型，其中 8 个能用来讲课，最新的是 gpt-6\.3-astra、gpt-6\.2-sol、gpt-6-luna、gpt-5/.test(msg) && !/不在这个列表/.test(msg), 'message: how many, how many can teach, the newest', msg);
  await page.click('#apiModel'); L = await ids(page, '#apiModel');
  ok(L.length === 15, 'clicking the box shows all 15 models, not only the ones containing "gpt-4o"', L.length);
  ok(L[0].id === 'gpt-6.3-astra' && L[0].date === '2026-12-11' && L[1].id === 'gpt-6.2-sol' && L[2].id === 'gpt-6-luna', 'newest first, with release dates', L.slice(0, 3));
  const fo = L.findIndex(x => x.oth);
  ok(fo === 8 && L.slice(fo).every(x => x.oth) && ['gpt-4o-mini-tts-2025-12-15', 'gpt-image-2-2026-04-21', 'text-embedding-3-large', 'gpt-5-search-api-2025-10-14', 'gpt-audio', 'omni-moderation-latest', 'gpt-4o-mini-transcribe'].every(id => L.find(x => x.id === id).oth), 'speech, image, embedding, search and moderation models listed last, apart', L.map(x => x.id + (x.oth ? '*' : '')));
  ok(L.filter(x => x.cur).map(x => x.id).join() === 'gpt-4o', 'the model now in the box is marked');
  await page.screenshot({ path: SHOTS + '/k1_model_list.png' });
  await page.fill('#apiModel', 'astra'); let F = await ids(page, '#apiModel');
  ok(F.length === 1 && F[0].id === 'gpt-6.3-astra', 'typing narrows the list', F.map(x => x.id));
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  ok((await page.inputValue('#apiModel')) === 'gpt-6.3-astra' && await page.locator('#apiModel ~ .mplist').isHidden(), 'picked with the keyboard');
  await page.click('#apiModel ~ .mparr');
  ok((await ids(page, '#apiModel')).length === 15, 'the arrow opens the whole list again');
  await page.click('#apiModel ~ .mplist .mi[data-id="gpt-6.2-sol"]');
  ok((await page.inputValue('#apiModel')) === 'gpt-6.2-sol' && await page.locator('#apiModel ~ .mplist').isHidden(), 'picked with the mouse');
  await page.click('#apiVision'); await sleep(250);
  ok(await page.locator('#apiModel ~ .mplist').isHidden() && (await ids(page, '#apiVision')).length === 15, 'the vision box has the same list; the first one closed');
  await page.keyboard.press('Escape');
  await page.fill('#apiKey', 'sk-test'); await page.fill('#apiModel', 'gpt-7'); await page.keyboard.press('Escape');
  await page.click('#fetchModels'); await page.waitForFunction(() => /拉到 3 个/.test(document.querySelector('#apiMsg').textContent));
  ok(/现在填的 gpt-7 不在这个列表里/.test(await page.textContent('#apiMsg')), 'says when the model in the box is not on the list', await page.textContent('#apiMsg'));

  console.log('a model only the Responses API serves');
  await page.fill('#apiKey', 'sk-rich'); await page.fill('#apiModel', 'resp-only'); await page.keyboard.press('Escape');
  await page.click('#apiTest'); await page.waitForFunction(() => /连接失败|连接成功/.test(document.querySelector('#apiMsg').textContent), null, { timeout: 20000 });
  ok(/只能用 OpenAI 的 Responses 接口/.test(await page.textContent('#apiMsg')), 'explains a Responses-only model', await page.textContent('#apiMsg'));

  console.log('a model this organization may use but not stream yet');
  await page.fill('#apiModel', 'need-verify'); await page.keyboard.press('Escape'); await page.click('#apiSave');
  await page.click('#impBtn'); await page.click('details.paste summary'); await page.fill('#pasteIn', ('质能关系说的是质量和能量可以互相换算。'.repeat(30) + '\n\n').repeat(3)); await page.click('#pasteGo');
  await page.waitForFunction(() => document.querySelector('#toc') && !document.querySelector('#impM').classList.contains('on') && window.__t.state().S, null, { timeout: 60000 });
  log.length = 0; await page.click('#goNext');
  await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 40000 });
  const toast = await page.textContent('#toast');
  const calls = log.filter(x => /===问题===/.test(x.text)).map(x => x.stream);
  ok(calls.join() === 'true,false' && /验证组织/.test(toast), 'streaming refused → the same lesson asked for whole, with a note', [calls, toast]);
  const lt = await page.evaluate(() => document.querySelector('#p0 .body').innerText); ok(/质能关系从哪里来/.test(lt) && await page.locator('#p0 .body .figbox svg').count() === 1, 'the whole lesson is on the page (text and plot)', lt.length);
  const n = await page.evaluate(() => window.__t.state().S.outline.length);
  if (n > 1) {
    log.length = 0; await page.click('#goNext');
    await page.waitForFunction(() => document.querySelector('#p1 .pacts') && !document.querySelector('#p1 .body.caret'), null, { timeout: 40000 });
    ok(log.filter(x => /===问题===/.test(x.text)).map(x => x.stream).join() === 'false', 'remembered: the next lesson goes straight to the whole answer');
  }
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
