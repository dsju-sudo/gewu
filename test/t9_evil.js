// A hostile archive must come in as plain text: nothing in it may run or add attributes to the page.
const { start, ok, done, sleep, server, log } = require('./lib'); const path = require('path'), fs = require('fs'); const FX = path.join(__dirname, 'fx');
fs.writeFileSync(path.join(FX, 'evil.gewu.json'), JSON.stringify(require('./fx_evil')));
async function run(label, T, f) {
  console.log(label);
  await f.waitForSelector('.hero');
  await f.evaluate(() => { window.__pwn = 0; });
  await f.click('#listBtn'); await f.waitForSelector('#listM.on'); await f.setInputFiles('#bakFile', path.join(FX, 'evil.gewu.json'));
  await f.waitForFunction(() => window.__t.state().S && /恶意存档/.test(window.__t.state().S.title), null, { timeout: 30000 });
  await f.waitForSelector('#p0 .body'); await sleep(800);
  const st = await f.evaluate(() => { const s = window.__t.state(); return { id: s.S.id, kind: s.S.kind, po: s.S.po, out: s.S.outline, q: s.parts[0].qas.map(q => [q.id, q.img ? q.img.slice(0, 30) : '', q.block, JSON.stringify(q.quotes), q.thread[0].pk, q.thread[0].pb]), pages: s.pages.map(p => [typeof p.raw, typeof p.tx, (p.imgs || []).length]) }; });
  ok(/^s[\w-]+$/.test(st.id) && st.kind === 'pdf' && !st.po && st.out[0].from === 1 && st.out[0].to === 1, 'record id, kind, page numbers rebuilt as plain values', st);
  ok(st.q.length === 3 && /^[\w-]+$/.test(st.q[0][0]) && st.q.every(x => !x[1]) && st.q[0][2] === -1 && /"part":0,"block":-1,"src":"lesson"/.test(st.q[0][3]) && st.q[0][4] === null && st.q[0][5] === -1, 'question ids, positions and pictures rebuilt; bad pictures dropped', st.q);
  ok(st.pages.every(p => p[0] === 'string' && p[1] === 'string' && p[2] === 0), 'page text is text; the fake page picture is dropped', st.pages);
  // walk through every view that shows stored fields
  for (const c of await f.locator('#cards .card .chead').all()) { await c.click().catch(() => {}); await sleep(150); }
  await f.click('#listBtn'); await sleep(500); await f.click('#listClose');
  await f.click('#origBtn').catch(() => {}); await sleep(400);
  await f.click('#expBtn'); await f.waitForSelector('#expM.on'); await f.click('#xMd').catch(() => {}); await sleep(600); await f.click('#xClose');
  await f.click('#sumBtn').catch(() => {}); await sleep(600);
  const dom = await f.evaluate(() => ({ pwn: window.__pwn, onerr: document.querySelectorAll('[onerror],[onload],[onclick]').length, scripts: [...document.querySelectorAll('#left script,#cards script,#right script')].length, js: [...document.querySelectorAll('a[href^="javascript:" i]')].length, imgs: [...document.querySelectorAll('#left img,#cards img,#listM img')].map(i => i.getAttribute('src').slice(0, 24)) }));
  ok(dom.pwn === 0 && dom.onerr === 0 && dom.scripts === 0 && dom.js === 0, 'nothing from the archive ran, no handler attributes or script links in the page', dom);
  ok(T.errors.filter(e => !/Failed to load|ERR_/.test(e)).length === 0, 'no script errors', T.errors);
}
(async () => {
  let T = await start({ cdn: 'none' });
  await T.page.evaluate(b => { localStorage.setItem('gewu.api', JSON.stringify({ bgv: 1, use: '', activeId: 'p1', profiles: [{ id: 'p1', name: 'mock', format: 'openai', base: b + '/v1', key: 'k', model: 'mock-large', visionModel: '', sendImgs: true, bgOcr: false }] })); }, T.base);
  await T.page.reload();
  await run('hostile archive, standalone (IndexedDB)', T, T.page);
  // after a reload the stored copy is shown again
  await T.page.reload(); await T.page.waitForSelector('#p0 .body'); await sleep(600);
  ok(await T.page.evaluate(() => !window.__pwn && document.querySelectorAll('[onerror]').length === 0), 'still inert after a reload');
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
