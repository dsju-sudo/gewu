// 生成演示用的课件 PDF：tools/demo/第二章-一维无限深势阱.pdf
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(fs.existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome' } : {});
  const p = await b.newPage();
  await p.goto('file://' + path.join(__dirname, 'slides.html'));
  await p.addScriptTag({ path: path.join(__dirname, '..', '..', 'node_modules', 'mathjax', 'es5', 'tex-svg-full.js') });
  await p.waitForFunction(() => window.MathJax && MathJax.startup && MathJax.startup.promise).then(() => p.evaluate(() => MathJax.startup.promise));
  await p.pdf({ path: path.join(__dirname, '第二章-一维无限深势阱.pdf'), width: '1280px', height: '720px', printBackground: true });
  await b.close(); console.log('ok');
})();
