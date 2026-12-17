// Every formula in both resource packs must typeset in the offline edition with no network: no red, unknown commands.
const { start, ok, done, sleep, server } = require('./lib'); const fs = require('fs'), path = require('path'); const SHOTS = path.join(__dirname, 'shots');
const FILE = process.argv[2] || '格物-离线版.html', LABEL = process.argv[3] || 'offline edition';
const PACKS = process.env.GEWU_PACKS ? path.resolve(process.env.GEWU_PACKS) : path.join(__dirname, '..', 'packs');
const MAN = JSON.parse(fs.readFileSync(path.join(PACKS, 'manifest.json'), 'utf8')).packs, P0 = MAN[0].id, LASTP = '#p' + (JSON.parse(fs.readFileSync(path.join(PACKS, P0 + '.json'), 'utf8')).length - 2);
const packs = JSON.parse(fs.readFileSync(path.join(PACKS, 'manifest.json'), 'utf8')).packs.map(p => JSON.parse(fs.readFileSync(path.join(PACKS, p.id + '.json'), 'utf8')));
const texts = packs.flatMap(d => d.slice(1).flatMap(x => [x.md || '', ...(x.sug || [])]));
(async () => {
  const T = await start({ cdn: process.argv[4] || 'none', file: FILE }); const { page } = T;
  await page.waitForFunction(() => window.MathJax && MathJax.tex2mml && MathJax.startup && MathJax.startup.document, null, { timeout: 60000 });
  const r = await page.evaluate(texts => {
    const segs = [];
    for (const t of texts) {
      const rest = t.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => { segs.push([m, true]); return ' '; });
      rest.replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (_, a, m) => { segs.push([m, false]); return ' '; });
    }
    const bad = [];
    for (const [tex, display] of segs) {
      let mml = '';
      try { mml = MathJax.tex2mml(tex, { display }); } catch (e) { bad.push(['throws ' + (e.message || e), tex.slice(0, 90)]); continue; }
      if (/merror|mathcolor="red"/.test(mml)) bad.push([(mml.match(/<mtext mathcolor="red">([^<]*)/) || mml.match(/<merror[^>]*>[\s\S]*?<mtext>([^<]*)/) || [0, '?'])[1], tex.slice(0, 90)]);
    }
    return { n: segs.length, bad };
  }, texts);
  console.log(`   ${LABEL}: ${r.n} formulas checked, ${r.bad.length} not understood`);
  const kinds = {}; r.bad.forEach(b => { kinds[b[0]] = (kinds[b[0]] || 0) + 1; });
  if (r.bad.length) console.log('   by command:', JSON.stringify(kinds), '\n   e.g.', JSON.stringify(r.bad.slice(0, 4)));
  ok(r.n > 20 && r.bad.length === 0, `${LABEL}: every formula in the packs is understood offline (${r.n})`, kinds);
  if (process.argv[2]) { await T.browser.close(); server.close(); process.exit(done() ? 1 : 0); }
  // the section from the screenshot, on the page
  await page.click('#listBtn'); await page.waitForSelector('#slist li[data-id="pk_' + P0 + '"]'); await page.click('#slist li[data-id="pk_' + P0 + '"] .t');
  await page.waitForSelector(LASTP + ' .body', { timeout: 30000 });
  await page.evaluate(s => document.querySelector(s).scrollIntoView(), LASTP);
  await page.waitForFunction(s => { const b = document.querySelector(s + ' .body'); return b && b.querySelectorAll('mjx-container').length > 3; }, LASTP, { timeout: 30000 });
  await sleep(1500);
  const sec = await page.evaluate(s => { const b = document.querySelector(s + ' .body'), m = [...b.querySelectorAll('mjx-container')];
    const h = [...b.querySelectorAll('h2,h3')].find(x => /碱金属/.test(x.textContent)); if (h) h.scrollIntoView();
    return { title: document.querySelector(s + ' h2') ? document.querySelector(s + ' h2').textContent.trim().slice(0, 30) : '', n: m.length, red: b.querySelectorAll('mjx-container [fill="red"], mjx-container [data-mml-node="merror"]').length, raw: /\\boldsymbol/.test(b.innerText) }; }, LASTP);
  await sleep(600); await page.screenshot({ path: SHOTS + '/m1_boldsymbol.png' });
  ok(sec.n > 3 && sec.red === 0 && !sec.raw, 'the last pack section on the page: formulas drawn, nothing red, no raw \\boldsymbol', sec);
  ok(T.errors.length === 0, 'no script errors', T.errors);
  await T.browser.close(); server.close(); process.exit(done() ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
