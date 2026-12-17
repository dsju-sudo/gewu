// 录制 README 里的演示视频：node tools/demo/record.js  →  tools/demo/out/raw.webm + marks.json
// 需要先 python3 build.py。用的是 tools/demo/server.js 里写好的示例回答，不调用真实模型。
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const server = require('./server');
const OUT = path.join(__dirname, 'out'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const W = 1280, H = 800, sleep = ms => new Promise(r => setTimeout(r, ms));
const CURSOR = () => {
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div');
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 26 26"><path d="M3 2 L3 21 L8.5 16 L12 24 L15.5 22.5 L12 15 L19.5 15 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);filter:drop-shadow(0 2px 3px #0005)';
    document.documentElement.appendChild(c);
    const ring = document.createElement('div');
    ring.style.cssText = 'position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #d9472b;z-index:2147483646;pointer-events:none;opacity:0;transition:transform .35s ease-out,opacity .35s ease-out';
    document.documentElement.appendChild(ring);
    addEventListener('mousemove', e => { c.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`; }, true);
    addEventListener('mousedown', e => { ring.style.transition = 'none'; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; ring.style.transform = 'scale(.4)'; ring.style.opacity = '1';
      requestAnimationFrame(() => requestAnimationFrame(() => { ring.style.transition = 'transform .45s ease-out,opacity .45s ease-out'; ring.style.transform = 'scale(1.3)'; ring.style.opacity = '0'; })); }, true);
  });
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ ...(fs.existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome' } : {}), args: ['--no-sandbox', '--font-render-hinting=none'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: OUT, size: { width: W, height: H } }, locale: 'zh-CN', colorScheme: 'light' });
  await ctx.addInitScript(b => {
    if (localStorage.getItem('gewu.api')) return;
    localStorage.setItem('gewu.api', JSON.stringify({ bgv: 1, use: '', activeId: 'p1', profiles: [{ id: 'p1', name: '我的接口', format: 'openai', base: b + '/v1', key: 'demo-key', model: 'demo-model', visionModel: '', sendImgs: true, bgOcr: true }] }));
    localStorage.setItem('gewu.theme', 'light');
  }, base);
  await ctx.addInitScript(CURSOR); global.__ctx = ctx;
  const page = await ctx.newPage(); const t0 = Date.now(); const marks = [];
  const cap = text => { marks.push({ t: (Date.now() - t0) / 1000, text }); console.log(((Date.now() - t0) / 1000).toFixed(1), text); };
  let mx = W / 2, my = H / 2;
  const move = async (x, y, steps = 22) => { await page.mouse.move(x, y, { steps }); mx = x; my = y; };
  const box = async sel => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const click = async (sel, pause = 250) => { const [x, y] = await box(sel); await move(x, y); await sleep(pause); await page.mouse.down(); await sleep(70); await page.mouse.up(); await sleep(200); };
  const wheel = async (sel, dy, n) => { const [x, y] = await box(sel); await move(x, y, 12); for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy); await sleep(110); } };

  await page.goto(base + '/' + encodeURIComponent('格物-离线版.html'));
  await page.waitForSelector('.hero'); await page.evaluate(() => document.fonts.ready); await sleep(600);
  cap('格物：把课件放进来，一小节一小节讲明白');
  await move(420, 300, 30); await sleep(2600);

  cap('接入任意大模型：OpenAI 兼容接口、Claude、Gemini、本地 Ollama……');
  await click('#apiBtn'); await page.waitForSelector('#apiM.on'); await sleep(900);
  await move(...(await box('#presetBar button')), 26); await sleep(700);
  await move(...(await box('#apiModel')), 20); await sleep(1500);
  cap('没有 API Key 也能用：ChatGPT / Antigravity 订阅（小帮手），或网页版 AI');
  await click('#gwAccess'); await page.waitForSelector('#gwSub.on'); await sleep(2800);
  await click('#gwSubClose'); await sleep(300); await click('#apiClose'); await sleep(400);

  cap('导入 PDF、PPTX、Word、EPUB 或截图，自动分成小节');
  await click('#impBtn'); await page.waitForSelector('#impM.on'); await sleep(900);
  await move(...(await box('#impM label')), 20); await sleep(500);
  await page.setInputFiles('#fileIn', { name: '第二章-一维无限深势阱.pdf', mimeType: 'application/pdf', buffer: fs.readFileSync(path.join(__dirname, '第二章-一维无限深势阱.pdf')) });
  await page.waitForFunction(() => document.querySelector('#toc') && !document.querySelector('#impM').classList.contains('on'), null, { timeout: 60000 });
  await sleep(900); await click('#toc summary', 200); await sleep(1600); await click('#toc summary', 200); await sleep(500);

  cap('每次讲一小节：从定义讲起，公式自动排版');
  await click('#goNext');
  await page.waitForFunction(() => { const b = document.querySelector('#p0 .body'); return b && !b.classList.contains('caret') && document.querySelector('#p0 .pacts'); }, null, { timeout: 60000 });
  await sleep(500); await wheel('#left', 120, 10); await sleep(800);

  cap('哪里不懂点哪里：点一下公式，或者选中一段文字，就能提问');
  const fsel = await page.evaluate(() => { const m = [...document.querySelectorAll('#p0 .body .m')].find(e => /\\psi\(x\)=0/.test(e.dataset.tex || '')); if (!m) return null; m.id = 'demoF'; m.scrollIntoView({ block: 'center', behavior: 'instant' }); return '#demoF'; });
  await sleep(700); await click(fsel, 400); await page.waitForSelector('#askPop', { state: 'visible' }); await sleep(900);
  await click('#askPop button'); await sleep(600);
  await page.keyboard.type('为什么势能无穷大的地方，波函数就一定是 0？', { delay: 85 }); await sleep(500);
  await page.keyboard.press('Control+Enter');
  cap('回答放在右边，和原文并排对照；可以接着追问，问过的都留着复习');
  await page.waitForFunction(() => { const a = document.querySelector('#cards .card.open .ans'); return a && /极限就是/.test(a.textContent) && !document.querySelector('#cards .card.open .spin'); }, null, { timeout: 60000 });
  await sleep(900);
  const sug = '#cards .card.open .sug button, #cards .card.open [data-q]';
  if (await page.locator(sug).count()) { await move(...(await box(sug)), 24); await sleep(1400); }

  cap('打开课件原页对照，框出一块图或公式，带着它去问');
  await click('#origBtn'); await page.waitForFunction(() => { const i = document.querySelector('#orig.on .opage img'); return i && i.naturalWidth > 100; }, null, { timeout: 20000 }); await sleep(1200);
  { const [rx, ry] = await box('#origRz'); await move(rx, ry, 18); await page.mouse.down(); await move(rx, ry + 230, 26); await page.mouse.up(); await sleep(900); }
  await click('#cropBtn'); await sleep(500);
  const st = await page.locator('#origStage .opage img').first().boundingBox();
  await move(st.x + st.width * .63, st.y + st.height * .12, 20); await page.mouse.down();
  await move(st.x + st.width * .93, st.y + st.height * .62, 30); await page.mouse.up();
  await page.waitForSelector('#cards .card.slot.open .quote .qimg', { timeout: 8000 }); await sleep(700);
  await click('#cards .card.slot.open textarea', 150);
  await page.keyboard.type('这张图怎么看？', { delay: 90 }); await sleep(300); await click('#cards .card.slot.open [data-send]');
  await page.waitForFunction(() => { const a = document.querySelector('#cards .card.open .ans'); return a && /弹回来/.test(a.textContent) && !document.querySelector('#cards .card.open .spin'); }, null, { timeout: 60000 });
  await sleep(1800); await click('#origClose'); await sleep(500);

  cap('学习记录按科目分开保存，可以打包备份；深色、浅色随时切换');
  await click('#listBtn'); await page.waitForSelector('#listM.on, #slist li', { timeout: 10000 }); await sleep(1800);
  await click('#listClose'); await sleep(400);
  await click('#themeBtn'); await sleep(2200);
  await click('#themeBtn'); await sleep(1200);
  cap('');
  const dur = (Date.now() - t0) / 1000;
  await ctx.close(); await browser.close(); server.close();
  const vid = fs.readdirSync(OUT).find(f => f.endsWith('.webm')); fs.renameSync(path.join(OUT, vid), path.join(OUT, 'raw.webm'));
  fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify({ dur, marks }, null, 1));
  console.log('done', dur.toFixed(1) + 's');
})().catch(async e => { console.error(e);
  try { const p = global.__ctx.pages()[0]; await p.screenshot({ path: path.join(OUT, 'fail.png') }); console.log(await p.evaluate(() => [...document.querySelectorAll('#impM .log, #impRun, #impLog')].map(x => x.innerText).join('\n'))); } catch (x) { console.error(x); }
  process.exit(1); });
