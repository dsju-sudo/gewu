const req = n => { try { return require(n); } catch (e) { return require('/opt/npm-tools/node_modules/' + n); } }; // 先找项目里装的，再找全局的
const path = require('path');
const { chromium } = req('playwright');
const { server, log } = require('./mock');
const fs = require('fs');
const LIBS = path.join(__dirname, '..', 'node_modules') + '/';
const CDN_FILES = { // what a reachable CDN would serve
  'mathjax/3.2.2/es5/tex-svg.js': 'mathjax/es5/tex-svg.js', 'mathjax/3.2.2/es5/tex-svg-full.js': 'mathjax/es5/tex-svg-full.js', 'pdf.js/3.11.174/pdf.min.js': 'pdfjs-dist/build/pdf.min.js', 'pdf.js/3.11.174/pdf.worker.min.js': 'pdfjs-dist/build/pdf.worker.min.js',
  'jszip/3.10.1/jszip.min.js': 'jszip/dist/jszip.min.js', 'html2canvas/1.4.1/html2canvas.min.js': 'html2canvas/dist/html2canvas.min.js', 'jspdf/2.5.1/jspdf.umd.min.js': 'jspdf/dist/jspdf.umd.min.js'
};
async function start({ cdn = 'none', init, file = '格物-离线版.html', storageState, asFile = false } = {}) {
  if (!server.listening) await new Promise(r => server.listen(0, r));
  const port = server.address().port, base = `http://localhost:${port}`;
  const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : fs.existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome' } : {}), args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, storageState });
  const blocked = [];
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:') || (asFile && u.startsWith('file:'))) return r.continue();
    if (cdn === 'cdnjs' && u.startsWith('https://cdnjs.cloudflare.com/ajax/libs/')) { const k = u.split('/ajax/libs/')[1]; if (CDN_FILES[k]) return r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(LIBS + CDN_FILES[k]) }); }
    if (cdn === 'mirror' && u.startsWith('https://registry.npmmirror.com/')) { const m = u.match(/npmmirror\.com\/([^/]+)\/[^/]+\/files\/(.+)$/); if (m && fs.existsSync(LIBS + m[1] + '/' + m[2])) return r.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(LIBS + m[1] + '/' + m[2]) }); }
    blocked.push(u); return r.abort();
  });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.addInitScript(() => { window.__mem = 1; });
  if (init) await page.addInitScript(init);
  const url = asFile ? require('url').pathToFileURL(path.join(__dirname, '..', 'dist', file)).href : base + '/' + encodeURIComponent(file);
  await page.goto(url);
  return { browser, ctx, page, base, errors, blocked, log, url, port };
}
let pass = 0, fail = 0;
function ok(cond, name, extra) { if (cond) { pass++; console.log('  ✓', name); } else { fail++; console.log('  ✗ FAIL:', name, extra !== undefined ? '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 400) : ''); } }
const done = () => { console.log(`\n${pass} passed, ${fail} failed`); return fail; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = { start, ok, done, sleep, server, log };
