// One-click presets never move a key from one service to another; a key that does not fit the service is pointed out.
const { start, ok, done, sleep, server } = require('./lib');
const profs = page => page.evaluate(() => [...document.querySelectorAll('#profileSel option')].map(o => o.textContent));
const hint = page => page.evaluate(() => { const h = document.querySelector('#keyHint'); return h.hidden ? '' : h.textContent; });
(async () => {
  let T = await start({ cdn: 'none' }); let { page } = T;
  await page.waitForSelector('.hero'); await page.click('#emApi'); await page.waitForSelector('#apiM.on');
  await page.click('#presetBar button:has-text("OpenAI")'); await page.click('#apiM h2'); await sleep(200);
  ok((await profs(page)).length === 1 && (await page.inputValue('#apiBase')) === 'https://api.openai.com/v1', 'a fresh set with no key is filled in place', await profs(page));
  await page.fill('#apiKey', 'sk-proj-OPENAIKEY'); await page.fill('#apiModel', 'gpt-4o'); await page.click('#apiM h2'); await sleep(200);
  ok((await hint(page)) === '', 'an OpenAI key in the OpenAI set: no warning');
  await page.click('#apiSave');

  console.log('the case from the screenshot: OpenAI set open, then "Claude 官方"');
  await page.click('#apiBtn'); await page.waitForSelector('#apiM.on');
  await page.click('#presetBar button:has-text("Claude 官方")'); await page.click('#apiM h2'); await sleep(200);
  let P = await profs(page);
  ok(P.length === 2 && (await page.inputValue('#apiKey')) === '' && (await page.inputValue('#apiBase')) === 'https://api.anthropic.com', 'a new Claude set with an empty key box', P);
  ok(/已新建一套“Claude 官方”的配置/.test(await page.textContent('#apiMsg')) && /OpenAI \/ 通用中转/.test(await page.textContent('#apiMsg')), 'says so, and that the old set is still there', await page.textContent('#apiMsg'));
  await page.fill('#apiKey', 'sk-proj-OPENAIKEY');
  ok(/是 OpenAI 的，不是 Claude 的，用不了/.test(await hint(page)) && /sk-ant-/.test(await hint(page)), 'pasting the OpenAI key here is pointed out', await hint(page));
  await page.fill('#apiKey', 'sk-ant-CLAUDEKEY');
  ok((await hint(page)) === '', 'a Claude key: the warning goes');
  await page.click('#presetBar button:has-text("OpenAI")'); await page.click('#apiM h2'); await sleep(200);
  ok((await profs(page)).length === 2 && (await page.inputValue('#apiKey')) === 'sk-proj-OPENAIKEY' && (await page.inputValue('#apiModel')) === 'gpt-4o', 'back to the saved OpenAI set, key and model as they were', await profs(page));
  ok(/已切换到之前存的“OpenAI \/ 通用中转”/.test(await page.textContent('#apiMsg')), 'says it switched');
  await page.click('#presetBar button:has-text("Claude 官方")'); await page.click('#apiM h2'); await sleep(200);
  ok((await page.inputValue('#apiKey')) === 'sk-ant-CLAUDEKEY' && (await profs(page)).length === 2, 'and to the Claude set again, its own key kept');
  await page.click('#apiSave'); await T.browser.close();

  console.log('settings already mixed up before this version');
  T = await start({ cdn: 'none' }); page = T.page;
  await page.evaluate(() => localStorage.setItem('gewu.api', JSON.stringify({ bgv: 1, use: '', activeId: 'p1', profiles: [{ id: 'p1', name: 'Claude 官方', format: 'anthropic', base: 'https://api.anthropic.com', key: 'sk-proj-MIXEDUP', model: 'claude-opus-5-5', visionModel: '', sendImgs: true, bgOcr: true }] })));
  await page.reload(); await page.waitForSelector('#apiBtn'); await page.click('#apiBtn'); await page.waitForSelector('#apiM.on');
  ok(/是 OpenAI 的，不是 Claude 的/.test(await hint(page)), 'the warning shows as soon as the dialog opens', await hint(page));
  await page.click('#presetBar button:has-text("OpenAI")'); await page.click('#apiM h2'); await sleep(200);
  P = await profs(page);
  ok(P.length === 1 && (await page.inputValue('#apiKey')) === 'sk-proj-MIXEDUP' && (await page.inputValue('#apiBase')) === 'https://api.openai.com/v1' && (await hint(page)) === '', '"OpenAI" puts that OpenAI key back with OpenAI, no new set needed', P);
  for (const [base, key, re] of [['https://api.openai.com/v1', 'sk-ant-x', /是 Claude 的，不是 OpenAI 的/], ['https://generativelanguage.googleapis.com/v1beta', 'sk-proj-x', /不是 Gemini 的/], ['https://api.deepseek.com', 'sk-anything', /^$/], ['https://my-relay.example.com/v1', 'sk-proj-x', /^$/]]) {
    await page.fill('#apiBase', base); await page.fill('#apiKey', key);
    ok(re.test(await hint(page)), `${base.replace('https://', '')} with ${key}: ${re.source === '^$' ? 'no warning' : 'warned'}`, await hint(page));
  }
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
