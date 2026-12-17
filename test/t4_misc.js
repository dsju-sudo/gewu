// No AI yet, records from earlier versions, the slim build with and without a CDN, storage that refuses, narrow screens.
const { start, ok, done, sleep, server, log } = require('./lib');
const fs = require('fs'), path = require('path');
const SHOTS = path.join(__dirname, 'shots'), FX = path.join(__dirname, 'fx');
(async () => {
  console.log('A. nothing configured: import still works, teaching asks for the settings');
  let T = await start({ cdn: 'none' }); let page = T.page;
  await page.waitForSelector('.hero'); await page.click('#impBtn'); await page.setInputFiles('#fileIn', path.join(FX, 'notes.md'));
  await page.waitForSelector('#toc', { timeout: 30000 }); await page.waitForFunction(() => !document.querySelector('#impM').classList.contains('on'));
  let st = await page.evaluate(() => window.__t.state());
  ok(st.S.outline.length === 3 && st.S.outline[0].title === '第一讲 波函数' && st.S.outline[2].title === '第二讲 算符' && !st.canAsk, 'cut by the file\'s own headings, no model needed', st.S.outline);
  await page.click('#goNext'); await page.waitForSelector('#apiM.on');
  ok(await page.locator('#p0').count() === 0 && /先在“AI 设置”里/.test(await page.textContent('#toast')), '开始讲解 opens the settings instead of failing');
  await page.click('#apiClose');
  // Ollama preset: no key needed
  await page.click('#apiBtn'); await page.click('#presetBar button:has-text("Ollama")'); await page.fill('#apiModel', 'qwen3:8b'); await page.click('#apiTest');
  await page.waitForFunction(() => /连接失败/.test(document.querySelector('#apiMsg').textContent), null, { timeout: 30000 });
  ok(/Ollama 已经启动/.test(await page.textContent('#apiMsg')) && /OLLAMA_ORIGINS/.test(await page.textContent('#apiMsg')), 'a local model that is not running: says what to check', await page.textContent('#apiMsg'));
  await page.click('#apiClose'); ok(T.errors.length === 0, 'no script errors', T.errors); await T.browser.close();

  console.log('B. records and settings left in this browser by earlier versions');
  T = await start({ cdn: 'none', init: () => {
    if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1');
    localStorage.setItem('gewu.v2', JSON.stringify({ slocal1: { s: { title: '旧本地记录', created: 1, updated: 5, kind: 'text', n: 1, outline: [{ title: '只有一节', from: 1, to: 1 }], done: 1, subject: '量子力学' }, pages: [{ raw: 'r', tx: 't' }], parts: [{ i: 0, title: '只有一节', md: '旧讲解 $x$', sug: [], known: [], qas: [] }], pos: null } }));
    localStorage.setItem('gewu3.apiStore', JSON.stringify({ activeId: 'p1', profiles: [{ id: 'p1', name: 'Gemini 官方 (免费填 hydrogen)', format: 'gemini', base: 'https://generativelanguage.googleapis.com/v1beta', key: 'AQ.oldkey', model: 'gemini-4-hydrogen', visionModel: '', sendImgs: true }] }));
    localStorage.setItem('gewu3.pedagogy', JSON.stringify({ subject: 'humanities', depth: 'standard', custom: '多举例', autoBgOcr: false }));
    localStorage.setItem('gewu3.theme', 'dark');
    const r = indexedDB.open('gewu_study_db_v3', 1);
    r.onupgradeneeded = e => { const d = e.target.result; d.createObjectStore('sessions', { keyPath: 'id' }); d.createObjectStore('pages', { keyPath: 'pk' }).createIndex('by_sid', 'sid'); d.createObjectStore('parts', { keyPath: 'pk' }).createIndex('by_sid', 'sid'); d.createObjectStore('files', { keyPath: 'sid' }); };
    r.onsuccess = () => { const d = r.result, t = d.transaction(['sessions', 'pages', 'parts'], 'readwrite');
      t.objectStore('sessions').put({ id: 'sv3aaa', title: 'v3 里的光学', created: 2, updated: 9, kind: 'pdf', n: 2, outline: [{ title: '干涉', from: 1, to: 1 }, { title: '衍射', from: 2, to: 2 }], done: 1, pageOffset: 0, pos: null, clips: [] });
      t.objectStore('pages').put({ pk: 'sv3aaa:0000', sid: 'sv3aaa', k: 0, raw: 'a', tx: '干涉页', img: '', label: '' }); t.objectStore('pages').put({ pk: 'sv3aaa:0001', sid: 'sv3aaa', k: 1, raw: 'b', tx: '', img: '', label: '' });
      t.objectStore('parts').put({ pk: 'sv3aaa:0001', sid: 'sv3aaa', i: 1, title: '衍射', md: '衍射的讲解', think: '', sug: [], qas: [] }); t.oncomplete = () => d.close(); };
  } }); page = T.page;
  await page.waitForFunction(() => window.__t.state().S && document.querySelector('#p0 .body'), null, { timeout: 20000 }).catch(() => {});
  st = await page.evaluate(() => window.__t.state());
  ok(st.S && st.S.id === 'slocal1' && st.parts[0].md === '旧讲解 $x$' && st.S.subject === '量子力学', 'a record from the old localStorage store is moved into IndexedDB and opened', st.S);
  ok((await page.textContent('#apiLab')) === 'gemini-4-hydrogen' && st.canAsk, 'the v3 edition\'s API settings are picked up', await page.textContent('#apiLab'));
  ok(/你是讲解清楚的大学家教/.test(await page.evaluate(() => window.__t.styleFor())) && /人文与语言类/.test(await page.evaluate(() => window.__t.styleFor())) && /多举例/.test(await page.evaluate(() => window.__t.styleFor())), 'the v3 edition\'s teaching settings are picked up');
  ok(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'the v3 edition\'s theme is picked up');
  await page.click('#listBtn'); await page.waitForSelector('#oldNote:not([hidden])', { timeout: 10000 });
  ok(/v3 里的光学/.test(await page.textContent('#oldNote')), 'the list offers to bring over the v3 edition\'s records', await page.textContent('#oldNote'));
  await page.screenshot({ path: SHOTS + '/d1_oldnote.png' });
  await page.click('#oldGo'); await page.waitForFunction(() => window.__t.state().S && window.__t.state().S.id === 'sv3aaa', null, { timeout: 20000 });
  st = await page.evaluate(() => window.__t.state());
  ok(st.parts.length === 2 && /还没有讲过/.test(st.parts[0].md) && st.parts[1].md === '衍射的讲解' && st.pages[0].tx === '干涉页', 'v3 record brought over; the section it skipped is a placeholder', st.parts.map(p => p.md));
  await page.click('#listBtn'); await sleep(800); ok(await page.locator('#oldNote').isHidden(), 'offered only once'); await page.click('#listClose');
  await page.reload(); await page.waitForSelector('#p1 .body'); ok((await page.evaluate(async () => (await window.__t.store.list()).filter(x => x.kind !== 'pack').length)) === 2, 'both records there after a reload');
  ok(T.errors.length === 0, 'no script errors', T.errors); await T.browser.close();

  console.log('C. slim build: libraries from a CDN');
  T = await start({ cdn: 'cdnjs', file: '格物.html' }); page = T.page;
  await page.waitForFunction(() => window.MathJax && MathJax.version, null, { timeout: 30000 });
  ok(await page.evaluate(() => MathJax.version) === '3.2.2', 'MathJax from cdnjs');
  await page.click('#impBtn'); await page.setInputFiles('#fileIn', path.join(FX, 'small.pdf')); await page.waitForSelector('#toc', { timeout: 40000 });
  ok(await page.evaluate(() => window.__t.state().pages.length) === 3 && await page.evaluate(() => !!window.pdfjsWorker), 'pdf.js and its worker from cdnjs: PDF read');
  await T.browser.close();
  T = await start({ cdn: 'mirror', file: '格物.html' }); page = T.page;
  await page.waitForFunction(() => window.MathJax && MathJax.version, null, { timeout: 40000 });
  ok(T.blocked.some(u => /cdnjs/.test(u)) && await page.evaluate(() => MathJax.version) === '3.2.2', 'with cdnjs, jsDelivr and unpkg unreachable, the checksummed mirror serves MathJax');
  ok(await page.evaluate(() => [...document.scripts].some(s => /npmmirror/.test(s.src) && s.integrity && s.crossOrigin === 'anonymous')), 'mirror script loaded with an integrity check');
  await T.browser.close();
  T = await start({ cdn: 'none', file: '格物.html' }); page = T.page;
  await page.waitForFunction(() => /公式显示组件没加载出来/.test(document.querySelector('#toast').textContent), null, { timeout: 150000 });
  await page.click('#impBtn'); await page.setInputFiles('#fileIn', path.join(FX, 'notes.md')); await page.waitForSelector('#toc', { timeout: 30000 });
  ok(true, 'no CDN at all: a notice, and the page still works for text');
  ok(T.errors.length === 0, 'no script errors', T.errors); await T.browser.close();

  console.log('D. a browser that refuses storage');
  T = await start({ cdn: 'none', init: () => { Object.defineProperty(window, 'indexedDB', { get() { throw new DOMException('denied', 'SecurityError'); } }); Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }); } }); page = T.page;
  await page.waitForSelector('.hero'); await page.waitForFunction(() => /存不了学习记录/.test(document.querySelector('#toast').textContent), null, { timeout: 10000 });
  await page.click('#impBtn'); await page.setInputFiles('#fileIn', path.join(FX, 'notes.md')); await page.waitForSelector('#toc', { timeout: 30000 });
  ok(await page.evaluate(async () => (await window.__t.store.list()).filter(x => x.kind !== 'pack').length) === 1, 'records kept in memory for this visit, with a warning to back up');
  ok(T.errors.length === 0, 'no script errors', T.errors); await T.browser.close();

  console.log('E. narrow screens');
  T = await start({ cdn: 'none' }); page = T.page; await page.waitForSelector('.hero');
  for (const [w, h] of [[1100, 800], [820, 900], [390, 780]]) { await page.setViewportSize({ width: w, height: h }); await sleep(150); const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, hh: document.querySelector('header').offsetHeight })); ok(o.sw <= o.cw + 1, `no sideways scroll at ${w}px (header ${o.hh}px tall)`, o); await page.screenshot({ path: SHOTS + `/e_${w}.png` }); }
  await page.click('#apiBtn'); await sleep(400); await page.screenshot({ path: SHOTS + '/e_390_settings.png' });
  ok(T.errors.length === 0, 'no script errors', T.errors); await T.browser.close();
  server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
