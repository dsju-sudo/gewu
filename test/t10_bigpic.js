const req = n => { try { return require(n); } catch (e) { return require('/opt/npm-tools/node_modules/' + n); } }; // 先找项目里装的，再找全局的
// Inside Claude: a large photo attached to a question must fit the store's 256 KiB document cap and come back after a reload.
const { start, ok, done, sleep, server } = require('./lib'); const fs = require('fs'), path = require('path'); const FX = path.join(__dirname, 'fx');
const sharp = req('sharp');
(async () => {
  const big = path.join(FX, 'big.jpg');
  await sharp(require('crypto').randomBytes(2400 * 1800 * 3), { raw: { width: 2400, height: 1800, channels: 3 } }).jpeg({ quality: 92 }).toFile(big);
  console.log('photo on disk:', (fs.statSync(big).size / 1048576).toFixed(1), 'MB');
  const T = await start({ cdn: 'cdnjs', file: '格物.html', init: { path: path.join(__dirname, 'claude_mock.js') } }); const { page } = T;
  await page.waitForSelector('.hero'); await sleep(400);
  const capOk = await page.evaluate(async () => { const db = await claude.use('db'); try { await db.collection('x').doc('y').set({ d: 'a'.repeat(300000) }); return 'accepted'; } catch (e) { return e.code; } });
  ok(capOk === 'invalid_argument', 'the stand-in store refuses a document over 256 KiB, like the real one', capOk);
  await page.click('#impBtn'); await page.click('details.paste summary'); await page.fill('#pasteIn', ('质能关系说的是质量和能量可以互相换算。'.repeat(30) + '\n\n').repeat(3)); await page.click('#pasteGo');
  await page.waitForSelector('#toc', { timeout: 30000 }); await page.waitForFunction(() => !document.querySelector('#impM').classList.contains('on'));
  await page.click('#goNext'); await page.waitForFunction(() => document.querySelector('#p0 .pacts') && !document.querySelector('#p0 .body.caret'), null, { timeout: 30000 });
  await page.click('#cards .card.slot .chead');
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#cards .card.slot.open [data-img]')]); await fc.setFiles(big);
  await page.waitForSelector('#cards .card.slot.open .quote .qimg', { timeout: 30000 });
  await page.click('#cards .card.slot.open [data-send]');
  await page.waitForFunction(() => { const a = document.querySelector('#cards .card.open .ans'); return a && /量纲/.test(a.textContent) && !document.querySelector('#cards .card.open .spin'); }, null, { timeout: 30000 });
  const mem = await page.evaluate(() => window.__t.state().parts[0].qas.find(q => q.img).img.length);
  await page.waitForFunction(() => Object.keys(JSON.parse(localStorage.getItem('__mockdb'))).some(k => /\/qimgs\//.test(k)), null, { timeout: 30000 }).catch(() => {});
  await sleep(1200);
  const docs = await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('__mockdb')); return Object.keys(o).filter(k => /\/qimgs\//.test(k)).map(k => [o[k].d.slice(0, 23), o[k].d.length]); });
  console.log('   in the page:', mem, 'chars; stored:', docs.map(d => d[1]));
  ok(mem > 262144, 'the picture as attached is larger than one document may be', mem);
  ok(docs.length === 1 && docs[0][0] === 'data:image/jpeg;base64,' && docs[0][1] <= 230010 && docs[0][1] > 5000, 'stored shrunk, under the cap', docs);
  await page.reload(); await page.waitForSelector('#p0 .body', { timeout: 20000 }); await sleep(500);
  const back = await page.evaluate(() => window.__t.state().parts[0].qas.filter(q => q.img).map(q => q.img.slice(0, 23)));
  ok(back.length === 1 && back[0] === 'data:image/jpeg;base64,', 'the picture comes back after a reload', back);
  if (!(await page.locator('#cards .card.open .cbody > .qimg').count())) { await page.click('#cards .card[data-id] .chead'); await sleep(400); }
  ok(await page.locator('#cards .card.open .cbody > .qimg').count() === 1 && await page.evaluate(() => { const i = document.querySelector('#cards .card.open .cbody > .qimg'); return i.complete && i.naturalWidth > 0; }), 'and is shown in its card');
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
