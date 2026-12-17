// Resource packs (beside the page inside Claude, packed in the file offline), the PDF path inside Claude compared with v2.33, stopping a lesson, the summaries window.
const { start, ok, done, sleep, server, log } = require('./lib');
const fs = require('fs'), path = require('path');
const SHOTS = path.join(__dirname, 'shots'), FX = path.join(__dirname, 'fx'), DIST = path.join(__dirname, '..', 'dist'), PACKS = process.env.GEWU_PACKS ? path.resolve(process.env.GEWU_PACKS) : path.join(__dirname, '..', 'packs');
const MAN = JSON.parse(fs.readFileSync(path.join(PACKS, 'manifest.json'), 'utf8')).packs, P0 = MAN[0].id, PK0 = JSON.parse(fs.readFileSync(path.join(PACKS, P0 + '.json'), 'utf8')), LAST = '#p' + (PK0.length - 2) + ' .body';
// 资料包随构建而定：默认是 packs/ 里的示例；用 GEWU_PACKS=别的文件夹 测试自己的资料包（构建时也要用同一个 --packs）
fs.copyFileSync(path.join(__dirname, '..', 'src/base.html'), path.join(DIST, 'v233.html'));
fs.mkdirSync(path.join(DIST, 'packs'), { recursive: true }); for (const f of fs.readdirSync(PACKS)) fs.copyFileSync(path.join(PACKS, f), path.join(DIST, 'packs', f));
const cleanup = () => { try { fs.unlinkSync(path.join(DIST, 'v233.html')); fs.rmSync(path.join(DIST, 'packs'), { recursive: true }); } catch (e) {} };
const strip = db => { const o = {}; for (const [k, v] of Object.entries(db)) { const kk = k.replace(/users\/u1\/s[0-9a-z]+/, 'users/u1/SID'); const vv = JSON.parse(JSON.stringify(v)); for (const f of ['created', 'updated', 't', 'off']) delete vv[f]; if (vv.qas) vv.qas.forEach(q => { q.id = 'ID'; }); if (vv.card) vv.card = 'ID'; if (vv.ca && vv.ca.sel) vv.ca.sel = vv.ca.sel.replace(/[0-9a-z]{8}/, 'ID'); o[kk] = vv; } return o; };
async function claudeFlow(file) {
  const T = await start({ cdn: 'cdnjs', file, init: { path: path.join(__dirname, 'claude_mock.js') } }); const { page } = T;
  await page.emulateMedia({ colorScheme: 'dark' });
  // packs arrive by themselves; the first one opens
  await page.waitForSelector(LAST, { timeout: 40000 });
  await page.click('#cards .card.slot .chead'); await page.fill('#cards .card.slot.open textarea', '总览里说的“先做哪些”是什么意思？'); await page.keyboard.press('Control+Enter');
  await page.waitForFunction(() => { const a = document.querySelector('#cards .card.open .ans'); return a && /量纲/.test(a.textContent) && !document.querySelector('#cards .card.open .spin'); }, null, { timeout: 30000 });
  // then a PDF: pictures are transcribed in the background, the lesson is taught from the transcription
  await page.click('#impBtn'); await page.setInputFiles('#fileIn', path.join(FX, 'small.pdf'));
  await page.waitForFunction(sel => document.querySelector('#toc') && !document.querySelector('#impM').classList.contains('on') && !document.querySelector(sel), LAST.split(' ')[0], { timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('#bgChip').classList.contains('on'), null, { timeout: 40000 }); await sleep(300);
  await page.click('#goNext'); await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 30000 });
  await sleep(2200);
  const out = await page.evaluate(() => ({ log: window.__claudeLog, db: JSON.parse(localStorage.getItem('__mockdb') || '{}') }));
  return { T, ...out };
}
(async () => {
  console.log('A. inside Claude with packs and a PDF: v2.33, then v4');
  const A = await claudeFlow('v233.html'); ok(A.T.errors.length === 0, 'v2.33: no script errors', A.T.errors); await A.T.browser.close();
  const B = await claudeFlow('格物.html'); ok(B.T.errors.length === 0, 'v4: no script errors', B.T.errors);
  const key = e => JSON.stringify(e), sa = A.log.map(key).sort(), sb = B.log.map(key).sort();
  ok(sa.length === sb.length && sa.length >= 4, 'same number of calls to Claude', [sa.length, sb.length]);
  const onlyA = sa.filter(x => !sb.includes(x)), onlyB = sb.filter(x => !sa.includes(x));
  ok(!onlyA.length && !onlyB.length, 'every call identical (prompt, pictures, options, model)', { onlyA: onlyA.map(x => x.slice(0, 260)), onlyB: onlyB.map(x => x.slice(0, 260)) });
  ok(B.log.some(e => e.images === 2 && /忠实转写成 Markdown/.test(JSON.stringify(e.input))) && B.log.filter(e => /===问题===/.test(JSON.stringify(e.input))).every(e => e.images === 0), 'PDF inside Claude: background transcription with pictures, lesson from the text', B.log.map(e => e.images));
  const da = strip(A.db), dbb = strip(B.db), ka = Object.keys(da).sort(), kb = Object.keys(dbb).sort();
  ok(JSON.stringify(ka) === JSON.stringify(kb), 'same documents in the database (pack records included)', [ka.length, kb.length, kb.filter(k => !ka.includes(k)), ka.filter(k => !kb.includes(k))]);
  const diff = ka.filter(k => JSON.stringify(da[k]) !== JSON.stringify(dbb[k]));
  ok(diff.length === 0, 'same document contents', diff.map(k => k + ' A=' + JSON.stringify(da[k]).slice(0, 200) + ' B=' + JSON.stringify(dbb[k]).slice(0, 200)));
  const packPart = Object.entries(B.db).find(([k, v]) => k.includes('pk_' + P0 + '/parts/') && v.qas.length);
  ok(packPart && packPart[1].md === '' && packPart[1].uk, 'a pack part stores the question, not the lesson text', packPart && packPart[0]);
  await B.T.browser.close(); cleanup();

  console.log('B. offline edition in a plain browser: packs come out of the file');
  const T = await start({ cdn: 'none' }); const { page, base } = T;
  await page.waitForFunction(async n => (await window.__t.kv.list('s/')).length === n, MAN.length, { timeout: 20000 }); await sleep(500);
  ok(await page.locator('.hero .need').count() === 1, 'with no AI set up, the first screen stays and the packs wait in the list');
  await page.click('#listBtn'); await page.click('#slist li[data-id="pk_' + P0 + '"] .t');
  await page.waitForSelector(LAST, { timeout: 40000 });
  let st = await page.evaluate(() => window.__t.state());
  ok(st.S.kind === 'pack' && st.parts.length === PK0.length - 1 && st.parts[0].title === PK0[1].title && st.parts[0].md.length > 200, 'the exam pack opens from inside the file', [st.S.title, st.parts.length]);
  ok(await page.locator('#origBtn').isHidden() && await page.locator('#p0 .opill').count() === 0 && await page.locator('#p0 [data-redo]').count() === 0, 'a pack has no original pages and no re-teach button');
  await page.screenshot({ path: SHOTS + '/f1_pack.png' });
  await page.evaluate(b => { localStorage.setItem('gewu.api', JSON.stringify({ bgv: 1, use: '', activeId: 'p1', profiles: [{ id: 'p1', name: 'mock', format: 'openai', base: b + '/v1', key: 'k', model: 'slow-model', visionModel: '', sendImgs: true, bgOcr: false }] })); }, base);
  await page.reload(); await page.waitForSelector(LAST, { timeout: 40000 });
  await page.click('#cards .card.slot .chead'); await page.fill('#cards .card.slot.open textarea', '先做哪些题？'); await page.keyboard.press('Control+Enter');
  await page.waitForFunction(() => { const a = document.querySelector('#cards .card.open .ans'); return a && /第二步/.test(a.textContent) && !document.querySelector('#cards .card.open .spin'); }, null, { timeout: 60000 });
  await sleep(1500); await page.reload(); await page.waitForSelector(LAST, { timeout: 40000 });
  st = await page.evaluate(() => window.__t.state());
  const asked = st.parts.filter(p => p.qas.length);
  ok(asked.length === 1 && asked[0].md.length > 200, 'a question asked in a pack survives a reload, merged with the pack text');
  const stored = await page.evaluate(async p0 => (await window.__t.kv.list('pt/pk_' + p0 + '/')).map(e => [e.v.uk, e.v.md.length, e.v.qas.length]), P0);
  ok(stored.length === 1 && stored[0][1] === 0 && stored[0][2] === 1, 'only the question is stored for a pack', stored);
  await page.click('#listBtn'); await page.waitForSelector('#slist li[data-id]');
  ok(await page.locator('#slist .tagpk').count() === MAN.length, 'every pack listed');
  await page.click('#listClose');

  console.log('C. stopping a lesson half way (slow model)');
  await page.click('#impBtn'); await page.click('details.paste summary'); await page.fill('#pasteIn', ('这是一段足够长的课件文字，用来测试停止。'.repeat(60) + '\n\n').repeat(2)); await page.click('#pasteGo');
  await page.waitForFunction(sel => document.querySelector('#toc') && !document.querySelector('#impM').classList.contains('on') && !document.querySelector(sel), LAST.split(' ')[0], { timeout: 60000 });
  await page.click('#goNext'); await page.waitForFunction(() => /已写 \d+ 字/.test((document.querySelector('#dockN') || {}).textContent || ''), null, { timeout: 30000 });
  await page.click('#stopB'); await page.waitForFunction(() => !document.querySelector('#dock .spin'), null, { timeout: 10000 });
  st = await page.evaluate(() => window.__t.state());
  ok(st.parts.length === 1 && st.parts[0].md.length > 10 && st.parts[0].md.length < 300, 'stop keeps what was written so far', st.parts.map(p => p.md.length));
  await page.click('#p0 [data-redo]'); await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret') && !document.querySelector('#dock .spin'), null, { timeout: 90000 });
  st = await page.evaluate(() => window.__t.state()); ok(/小结/.test(st.parts[0].md), 're-teach replaces it with the full lesson');

  console.log('D. summaries');
  await page.click('#sumBtn'); await page.waitForSelector('#sumM.on .sumc');
  ok(/质量和能量可以互相换算/.test(await page.textContent('#sumBody')), 'this chapter\'s summary shown');
  await page.click('#sumM [data-sc=sub]'); await sleep(800);
  ok(await page.locator('#sumBody .sumc').count() >= 1, 'whole-subject view works from IndexedDB');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#sumMd')]); ok(/小结/.test(dl.suggestedFilename()), 'summary export downloads', dl.suggestedFilename());
  await page.click('#sumClose');
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); cleanup(); process.exit(2); });
