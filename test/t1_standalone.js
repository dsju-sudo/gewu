// Standalone: opened in a plain browser, own API (mock), IndexedDB storage. Offline edition, no network but the mock.
const { start, ok, done, sleep, server, log } = require('./lib');
const fs = require('fs'), path = require('path');
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const para = (k, n) => `第${k}段。` + '质能关系说的是质量和能量可以互相换算，这是狭义相对论最有名的结论之一。'.repeat(n);
(async () => {
  const T = await start({ cdn: 'none' }); const { page, base, errors } = T;
  const toastText = () => page.evaluate(() => { const t = document.querySelector('#toast'); return t.style.display === 'block' ? t.textContent : ''; });
  console.log('1. first open');
  await page.waitForSelector('.hero');
  ok(await page.locator('.hero .need').count() === 1, 'hero asks to set up the AI first');
  ok((await page.textContent('#apiLab')) === '配置 AI', 'badge says 配置 AI', await page.textContent('#apiLab'));
  ok(await page.locator('#origBtn').isHidden(), 'no 原稿 button without a session');
  await page.screenshot({ path: SHOTS + '/a1_hero.png' });

  console.log('2. AI settings');
  await page.click('#emApi');
  await page.waitForSelector('#apiM.on');
  ok(await page.locator('#engRow').isHidden(), 'engine switch hidden outside Claude');
  await page.click('#presetBar button:has-text("Gemini")');
  ok((await page.inputValue('#apiModel')) === 'gemini-4-hydrogen' && (await page.inputValue('#apiFormat')) === 'gemini', 'Gemini preset fills format and model');
  ok(/generativelanguage.*gemini-4-hydrogen:generateContent\?key=…/.test(await page.textContent('#urlPreview')), 'url preview for gemini', await page.textContent('#urlPreview'));
  await page.click('#presetBar button:has-text("OpenAI")');
  ok((await page.inputValue('#apiModel')) === 'gpt-6.3-astra', 'OpenAI preset model');
  await page.fill('#apiBase', base + '/v1'); await page.fill('#apiKey', 'sk-test-123'); await page.fill('#apiModel', '');
  await page.click('#fetchModels'); await page.waitForSelector('#apiMsg .okmsg');
  ok(/3 个模型/.test(await page.textContent('#apiMsg')), 'model list fetched', await page.textContent('#apiMsg'));
  ok((await page.inputValue('#apiModel')) === 'mock-large', 'first model filled in');
  await page.click('#apiTest');
  await page.waitForFunction(() => /能看图|看不了图|连接失败/.test(document.querySelector('#apiMsg').textContent), null, { timeout: 20000 });
  const tm = await page.textContent('#apiMsg');
  ok(/连接成功/.test(tm) && /能看图/.test(tm), 'test connection: text + vision ok', tm);
  await page.screenshot({ path: SHOTS + '/a2_settings.png' });
  await page.click('#apiSave');
  ok((await page.textContent('#apiLab')) === 'mock-large', 'badge shows the model', await page.textContent('#apiLab'));
  ok(await page.locator('.hero .need').count() === 0, 'hero callout gone after setup');

  console.log('3. import pasted text');
  await page.click('#impBtn'); await page.click('details.paste summary');
  await page.fill('#pasteIn', [para(1, 40), para(2, 40), para(3, 40)].join('\n\n'));
  await page.click('#pasteGo');
  await page.waitForSelector('#toc', { timeout: 30000 });
  await page.waitForSelector('#impM.on', { state: 'detached' }).catch(() => {}); await page.waitForFunction(() => !document.querySelector('#impM').classList.contains('on'));
  let st = await page.evaluate(() => window.__t.state());
  ok(st.S && st.S.outline.length === st.pages.length && st.pages.length >= 2, 'outline from the model, one unit per page', { n: st.pages.length, o: st.S && st.S.outline.length });
  ok(st.S.subject === '狭义相对论' && st.S.title === '第1章 质能关系', 'subject and title from the model', st.S);
  ok(!st.remote && !st.inClaude && st.useApi, 'local mode');

  console.log('4. teach');
  await page.click('#goNext');
  await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 30000 });
  ok(await page.locator('#p0 .body .figbox svg').count() === 1, 'plot drawn');
  await page.waitForFunction(() => document.querySelectorAll('#p0 .body mjx-container').length > 2, null, { timeout: 30000 }).catch(() => {});
  ok(await page.locator('#p0 .body mjx-container').count() > 2, 'MathJax (packed in the file) typeset the formulas');
  ok(!/===问题|===已讲/.test(await page.textContent('#p0 .body')), 'markers cut from the lesson');
  st = await page.evaluate(() => window.__t.state());
  ok(st.parts[0].sug.length === 4 && st.parts[0].known.length === 2, 'suggestions and known symbols parsed', st.parts[0].sug);
  const teachReq = log.filter(x => /===问题===/.test(x.text)).pop();
  ok(teachReq && teachReq.stream && /你是耐心的大学家教，正在辅导「狭义相对论」这门课，学生这门课和数学的基础都很弱。讲解规则：/.test(teachReq.text) && /绝不写“显然”/.test(teachReq.text) && !/@@/.test(teachReq.text), 'teach prompt has the default (gentle) style, no placeholders left');
  ok(teachReq.auth === 'Bearer sk-test-123', 'key sent as Bearer');
  await page.screenshot({ path: SHOTS + '/a3_lesson.png' });

  console.log('5. ask, follow up');
  await page.click('#cards .card.sug button');
  await page.waitForFunction(() => { const a = document.querySelector('#cards .card.open .ans'); return a && /量纲/.test(a.textContent) && !document.querySelector('#cards .card.open .spin'); }, null, { timeout: 30000 });
  ok(/一句话结论/.test(await page.textContent('#cards .card.open .ans')), 'answer shown');
  ok(await page.locator('#cards .card.open .fboxes .fbox').count() >= 5, 'follow-up boxes (2 suggested + 3 fixed)');
  await page.click('#cards .card.open .fboxes [data-fs="0"]');
  await page.waitForFunction(() => document.querySelectorAll('#cards .card.open .turn').length === 2 && !document.querySelector('#cards .card.open .spin'), null, { timeout: 30000 });
  const qaReq = log.filter(x => /===追问===/.test(x.first)).pop();
  ok(qaReq && qaReq.n === 3 && qaReq.all[1].role === 'assistant', 'follow-up sent with the earlier turn as context', qaReq && qaReq.n);
  // own question in a slot, with Ctrl+Enter
  await page.click('#cards .card.slot .chead'); await page.fill('#cards .card.slot.open textarea', '我自己写的问题：$E$ 的单位是什么？'); await page.keyboard.press('Control+Enter');
  await page.waitForFunction(() => document.querySelectorAll('#cards .card[data-id]').length === 2 && !document.querySelector('#cards .spin'), null, { timeout: 30000 });
  ok(true, 'own question answered');
  await page.screenshot({ path: SHOTS + '/a4_qa.png' });

  console.log('6. reload: everything comes back from IndexedDB');
  await sleep(1800); await page.reload();
  await page.waitForSelector('#p0 .body', { timeout: 20000 });
  st = await page.evaluate(() => window.__t.state());
  ok(st.parts.length === 1 && st.parts[0].qas.length === 2 && st.parts[0].qas[1].thread.length === 2, 'parts and questions restored', st.parts.map(p => p.qas.length));
  ok((await page.textContent('#apiLab')) === 'mock-large', 'API settings remembered');
  const keys = await page.evaluate(async () => (await window.__t.kv.keys('')).map(k => k.split('/')[0]).reduce((a, k) => (a[k] = (a[k] || 0) + 1, a), {}));
  ok(keys.s === 3 /* the record and the two packs inside the offline file */ && keys.pg === st.pages.length && keys.pt === 1 && keys.ui === 1, 'IndexedDB keys', keys);

  console.log('7. how to teach');
  await page.click('#pedBtn'); await page.selectOption('#pedDepth', 'advanced'); await page.selectOption('#pedKind', 'cs'); await page.fill('#pedCustom', '专业名词附英文 $x$'); await page.click('#pedSave');
  const sty = await page.evaluate(() => window.__t.styleFor());
  ok(/你是水平很高的大学家教，正在辅导「狭义相对论」这门课，学生基础扎实，想学得更深。讲解规则：/.test(sty) && /计算机与工程类/.test(sty) && /专业名词附英文 \$x\$/.test(sty) && !/@@/.test(sty) && !/绝不写“显然”/.test(sty), 'style prompt follows the settings', sty.slice(0, 200));
  await page.click('#pedBtn'); await page.selectOption('#pedDepth', 'gentle'); await page.selectOption('#pedKind', 'auto'); await page.fill('#pedCustom', ''); await page.click('#pedSave');

  console.log('8. backup → fresh browser → restore');
  await page.click('#listBtn'); await page.waitForSelector('#slist li[data-id]');
  ok(await page.locator('#slist li.gh b').first().textContent() === '狭义相对论', 'records grouped by subject');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bakAll')]);
  const bak = path.join(SHOTS, 'backup.gewu.json'); await dl.saveAs(bak);
  const arch = JSON.parse(fs.readFileSync(bak, 'utf8'));
  ok(arch.app === 'gewu' && arch.items.length === 1 && arch.items[0].parts[0].qas.length === 2 && arch.items[0].pages.length === st.pages.length && !/sk-test/.test(fs.readFileSync(bak, 'utf8')), 'archive has the record and no API key', dl.suggestedFilename());
  await page.click('#listClose');
  const T2 = await start({ cdn: 'none' });
  await T2.page.waitForSelector('.hero'); await T2.page.click('#listBtn'); await T2.page.setInputFiles('#bakFile', bak);
  await T2.page.waitForSelector('#p0 .body', { timeout: 20000 });
  const st2 = await T2.page.evaluate(() => window.__t.state());
  ok(st2.S.id === st.S.id && st2.parts[0].qas.length === 2 && st2.pages.length === st.pages.length, 'restored in a fresh browser', st2.parts.length);
  ok(T2.errors.length === 0, 'no script errors in the second browser', T2.errors);
  await T2.browser.close();

  console.log('9. export');
  await page.click('#expBtn'); await page.waitForSelector('#expM.on');
  ok(await page.locator('#xPrint').isVisible(), 'print button offered outside Claude');
  const [md] = await Promise.all([page.waitForEvent('download'), page.click('#xMd')]);
  const mdp = path.join(SHOTS, 'export.md'); await md.saveAs(mdp); const mdt = fs.readFileSync(mdp, 'utf8');
  ok(/^# 第1章 质能关系/.test(mdt) && /#### 问题 1/.test(mdt) && /\*\*追问/.test(mdt), 'markdown export with questions', mdt.slice(0, 80));
  const [pop] = await Promise.all([page.waitForEvent('popup'), page.click('#xPrint')]);
  await pop.waitForSelector('.exp'); ok(await pop.locator('.exp h1').count() === 1 && await pop.locator('.exp mjx-container').count() > 3, 'print window has the lesson with formulas'); await pop.close();
  const [pdf] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#xPdf')]);
  const pdfp = path.join(SHOTS, 'export.pdf'); await pdf.saveAs(pdfp);
  ok(fs.statSync(pdfp).size > 20000 && fs.readFileSync(pdfp).slice(0, 5).toString() === '%PDF-', 'PDF export (html2canvas + jsPDF packed in the file)', fs.statSync(pdfp).size);
  await page.click('#xClose');

  console.log('10. theme');
  const before = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.click('#themeBtn'); const after = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(before !== after && await page.locator('#p0 .body').count() === 1, 'theme switches and the lesson is still there', before + ' → ' + after);
  await page.screenshot({ path: SHOTS + '/a5_theme.png' });
  await page.click('#themeBtn');

  ok(errors.length === 0, 'no script errors', errors);
  await T.ctx.storageState({ path: path.join(SHOTS, 'state.json') });
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
