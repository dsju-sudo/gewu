// Inside Claude (mocked window.claude): the same flow on v2.33 and on v4 must send Claude exactly the same prompts and write the same database.
const { start, ok, done, sleep, server } = require('./lib');
const fs = require('fs'), path = require('path');
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const DIST = path.join(__dirname, '..', 'dist');
fs.copyFileSync(path.join(__dirname, '..', 'src/base.html'), path.join(DIST, 'v233.html'));
const para = (k, n) => `第${k}段。` + '质能关系说的是质量和能量可以互相换算，这是狭义相对论最有名的结论之一。'.repeat(n);
const TEXT = [para(1, 40), para(2, 40), para(3, 40)].join('\n\n');
async function flow(file) {
  const T = await start({ cdn: 'cdnjs', file, init: { path: path.join(__dirname, 'claude_mock.js') } }); const { page } = T;
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForSelector('.hero'); await sleep(400);
  await page.click('#impBtn'); await page.click('details.paste summary'); await page.fill('#pasteIn', TEXT); await page.click('#pasteGo');
  await page.waitForSelector('#toc', { timeout: 30000 }); await page.waitForFunction(() => !document.querySelector('#impM').classList.contains('on'));
  await page.click('#goNext');
  await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 30000 });
  await page.click('#cards .card.sug button');
  await page.waitForFunction(() => { const a = document.querySelector('#cards .card.open .ans'); return a && /量纲/.test(a.textContent) && !document.querySelector('#cards .card.open .spin'); }, null, { timeout: 30000 });
  await page.click('#cards .card.open .fboxes [data-fs="0"]');
  await page.waitForFunction(() => document.querySelectorAll('#cards .card.open .turn').length === 2 && !document.querySelector('#cards .card.open .spin'), null, { timeout: 30000 });
  await page.click('#goNext');   // second section: uses the list of known symbols
  await page.waitForFunction(() => document.querySelector('#p1 .pacts') && !document.querySelector('#p1 .body.caret'), null, { timeout: 30000 });
  await sleep(2200);
  const out = await page.evaluate(() => ({ log: window.__claudeLog, db: JSON.parse(localStorage.getItem('__mockdb') || '{}') }));
  return { T, ...out };
}
const strip = db => { const o = {}; for (const [k, v] of Object.entries(db)) { const kk = k.replace(/users\/u1\/s[0-9a-z]+/, 'users/u1/SID'); const vv = JSON.parse(JSON.stringify(v)); for (const f of ['created', 'updated', 't', 'off']) delete vv[f]; if (vv.qas) vv.qas.forEach(q => { q.id = 'ID'; }); if (vv.card) vv.card = 'ID'; if (vv.ca && vv.ca.sel) vv.ca.sel = vv.ca.sel.replace(/[0-9a-z]{8}/, 'ID'); o[kk] = vv; } return o; };
(async () => {
  console.log('A. v2.33 under the mock');
  const A = await flow('v233.html'); ok(A.T.errors.length === 0, 'v2.33: no script errors', A.T.errors); await A.T.browser.close();
  console.log('B. v4 under the same mock');
  const B = await flow('格物.html'); const { page } = B.T;
  ok(B.T.errors.length === 0, 'v4: no script errors', B.T.errors);
  ok(A.log.length === B.log.length && A.log.length >= 5, 'same number of calls to Claude', [A.log.length, B.log.length]);
  for (let i = 0; i < Math.min(A.log.length, B.log.length); i++) {
    const a = A.log[i], b = B.log[i], same = JSON.stringify(a) === JSON.stringify(b);
    let where = ''; if (!same) { const sa = JSON.stringify(a.input), sb = JSON.stringify(b.input); let j = 0; while (j < sa.length && sa[j] === sb[j]) j++; where = `inputs differ at ${j}: A=…${sa.slice(Math.max(0, j - 60), j + 80)}… B=…${sb.slice(Math.max(0, j - 60), j + 80)}… | opts A=${a.opts} B=${b.opts} model ${a.model}/${b.model}`; }
    ok(same, `call ${i + 1} (${a.kind}) identical: prompt, options, model`, where);
  }
  const da = strip(A.db), db = strip(B.db);
  ok(JSON.stringify(Object.keys(da).sort()) === JSON.stringify(Object.keys(db).sort()), 'same documents in the database', [Object.keys(da).length, Object.keys(db).length, Object.keys(db).filter(k => !(k in da)), Object.keys(da).filter(k => !(k in db))]);
  const diff = Object.keys(da).filter(k => JSON.stringify(da[k]) !== JSON.stringify(db[k]));
  ok(diff.length === 0, 'same document contents', diff.map(k => k + ' A=' + JSON.stringify(da[k]).slice(0, 300) + ' B=' + JSON.stringify(db[k]).slice(0, 300)));

  console.log('C. v4 inside Claude: the rest');
  ok((await page.textContent('#apiLab')) === 'Claude' && await page.locator('#apiDot.ok').count() === 1, 'badge: Claude, connected');
  let st = await page.evaluate(() => window.__t.state());
  ok(st.remote && st.inClaude && !st.useApi && st.canAsk && st.imgMax === 6, 'cloud database, built-in Claude, 6 pictures a call', st.imgMax);
  ok(await page.locator('#origBtn').isVisible(), '原稿 button shown');
  await page.click('#origBtn'); await page.waitForSelector('#orig.on .ocard');
  ok(/第1段/.test(await page.textContent('#origStage .ocard')) || /第2段/.test(await page.textContent('#origStage .ocard')), 'original text shown for a text import');
  await page.screenshot({ path: SHOTS + '/b1_claude_orig.png' });
  await page.click('#origClose');
  await page.click('#apiBtn'); await page.waitForSelector('#apiM.on');
  ok(await page.locator('#engRow').isVisible() && await page.locator('#engRow button.on').getAttribute('data-e') === 'claude' && await page.locator('#apiForm').isHidden(), 'settings: engine switch shown, Claude selected, API form hidden');
  await page.click('#engRow [data-e=api]');
  ok(await page.locator('#apiForm').isVisible() && /连不上外部接口/.test(await page.textContent('#engNote')), 'choosing own API inside Claude warns that it is blocked');
  await page.screenshot({ path: SHOTS + '/b2_claude_settings.png' });
  await page.click('#apiClose');
  st = await page.evaluate(() => window.__t.state()); ok(!st.useApi, 'closing without saving keeps Claude');

  console.log('D. reload inside Claude');
  await page.reload(); await page.waitForSelector('#p1 .body', { timeout: 20000 });
  st = await page.evaluate(() => window.__t.state());
  ok(st.parts.length === 2 && st.parts[0].qas.length === 1 && st.parts[0].qas[0].thread.length === 2, 'restored from the cloud database', st.parts.map(p => p.qas.length));
  ok(await page.evaluate(async () => (await window.__t.kv.keys('')).length) === 0, 'nothing written to IndexedDB in cloud mode');

  console.log('E. a question with a picture');
  await page.click('#cards .card.slot .chead');
  const png = path.join(SHOTS, 'q.png'); fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAUklEQVR4nO3PQQ0AIBDAMMC/5+ONAvZoFSzZnplVts4OeDVgNWA1YDVgNWA1YDVgNWA1YDVgNWA1YDVgNWA1YDVgNWA1YDVgNWA1YDVgNWBdF7kEAUaRKq4AAAAASUVORK5CYII=', 'base64'));
  await page.evaluate(() => { window.__claudeLog.length = 0; });
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#cards .card.slot.open [data-img]')]); await fc.setFiles(png);
  await page.waitForSelector('#cards .card.slot.open .quote .qimg');
  ok(await page.locator('#cards .card.slot.open .chips button').first().textContent() === '讲讲这张图里的内容', 'picture chips offered');
  await page.fill('#cards .card.slot.open textarea', '这张图说明了什么？'); await page.click('#cards .card.slot.open [data-send]');
  await page.waitForFunction(() => { const a = document.querySelector('#cards .card.open .ans'); return a && /量纲/.test(a.textContent) && !document.querySelector('#cards .card.open .spin'); }, null, { timeout: 30000 });
  let lg = await page.evaluate(() => window.__claudeLog);
  ok(lg.length === 1 && lg[0].images === 1 && /^image\//.test(lg[0].imgTypes[0]) && /学生附了一张图片/.test(JSON.stringify(lg[0].input)), 'picture sent to Claude with the question', lg.map(x => [x.images, x.imgTypes]));
  ok(await page.locator('#cards .card.open .cbody > .qimg').count() === 1, 'picture shown in the card');
  await sleep(1500);
  let dbk = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('__mockdb'))));
  ok(dbk.filter(k => /\/qimgs\//.test(k)).length === 1, 'picture stored in its own document', dbk.filter(k => /qimgs/.test(k)));
  const marks = await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('__mockdb')); return Object.keys(o).filter(k => /\/parts\//.test(k)).flatMap(k => o[k].qas.filter(q => q.img).map(q => q.img.slice(0, 30))); });
  ok(marks.length === 1 && marks[0] === '@', 'the part document only keeps a marker for the picture', marks);
  await page.reload(); await page.waitForSelector('#p1 .body', { timeout: 20000 });
  st = await page.evaluate(() => window.__t.state());
  const withImg = st.parts.flatMap(p => p.qas).filter(q => q.img);
  ok(withImg.length === 1 && /^data:image\/jpeg;base64,/.test(withImg[0].img), 'picture comes back after a reload');

  console.log('F. export and backup through Claude\'s save window');
  await page.click('#expBtn'); await page.waitForSelector('#expM.on');
  ok(await page.locator('#xPrint').isHidden(), 'no print button inside Claude');
  await page.click('#xMd'); await page.waitForFunction(() => window.__saved.length === 1);
  await page.click('#xPdf'); await page.waitForFunction(() => window.__saved.length === 2, null, { timeout: 60000 });
  let saved = await page.evaluate(() => window.__saved);
  ok(/\.md$/.test(saved[0].filename) && /提问时带了一张图片/.test(saved[0].text) && /\.pdf$/.test(saved[1].filename) && saved[1].size > 20000, 'markdown and PDF saved', saved.map(s => [s.filename, s.size]));
  await page.click('#xClose');
  await page.click('#listBtn'); await page.waitForSelector('#slist li[data-id]'); await page.click('#bakAll'); await page.waitForFunction(() => window.__saved.length === 3);
  saved = await page.evaluate(() => window.__saved); const arch = JSON.parse(saved[2].text);
  ok(/\.gewu\.json$/.test(saved[2].filename) && arch.items.length === 1 && arch.items[0].parts.length === 2 && arch.items[0].parts.flatMap(p => p.qas).filter(q => /^data:image/.test(q.img || '')).length === 1, 'backup holds both parts and the picture', saved[2].filename);
  // wipe the database, restore from the archive
  await page.click('#slist li[data-id] [data-del]'); await page.click('#slist li[data-id] [data-del]'); await page.waitForFunction(() => !document.querySelector('#slist li[data-id]'));
  ok(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('__mockdb'))).length) === 0, 'delete removes every document, pictures included');
  const bak = path.join(SHOTS, 'claude.gewu.json'); fs.writeFileSync(bak, saved[2].text);
  await page.setInputFiles('#bakFile', bak);
  await page.waitForSelector('#p1 .body', { timeout: 30000 }); await sleep(800);
  st = await page.evaluate(() => window.__t.state());
  ok(st.parts.length === 2 && st.parts.flatMap(p => p.qas).length === 2 && st.parts.flatMap(p => p.qas).filter(q => /^data:image/.test(q.img || '')).length === 1, 'restored into the cloud database', st.parts.map(p => p.qas.length));
  dbk = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('__mockdb'))));
  ok(dbk.filter(k => /\/pages\//.test(k)).length === 3 && dbk.filter(k => /\/parts\//.test(k)).length === 2 && dbk.filter(k => /\/qimgs\//.test(k)).length === 1, 'documents written back', dbk.length);
  ok(B.T.errors.length === 0, 'v4: still no script errors', B.T.errors);
  await B.T.browser.close(); server.close(); fs.unlinkSync(path.join(DIST, 'v233.html')); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); try { fs.unlinkSync(path.join(DIST, 'v233.html')); } catch (x) {} process.exit(2); });
