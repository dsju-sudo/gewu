// 演示用的“模型”：按 OpenAI 兼容接口流式返回预先写好的回答，同时提供 dist/ 里的页面。
// 只用于录制 README 里的演示视频，回答内容是写死的示例。
const http = require('http'), fs = require('fs'), path = require('path');
const DIST = path.join(__dirname, '..', '..', 'dist');
const OUTLINE = { subject: '量子力学', title: '第二章 一维无限深势阱', units: [
  { title: '2.1 一维无限深势阱：模型', from: 1, to: 1 }, { title: '2.2 定态薛定谔方程与通解', from: 2, to: 2 }, { title: '2.3 能级与归一化波函数', from: 3, to: 3 }] };
const TX = {
  1: '# 2.1 一维无限深势阱：模型\n质量为 $m$ 的粒子只能在 $x$ 轴上运动，势能为\n$$V(x)=\\begin{cases}0,&0<x<a\\\\ \\infty,&x\\le0\\ \\text{或}\\ x\\ge a\\end{cases}$$\n势能无穷大的区域，粒子不可能出现：\n$$\\psi(x)=0\\qquad(x\\le0\\ \\text{或}\\ x\\ge a)$$\n[图：两堵无限高的墙夹着宽为 a 的区域]',
  2: '# 2.2 定态薛定谔方程与通解\n$$-\\frac{\\hbar^2}{2m}\\frac{d^2\\psi}{dx^2}+V(x)\\psi=E\\psi$$\n阱内 $V=0$，记 $k=\\sqrt{2mE}/\\hbar$：\n$$\\psi(x)=A\\sin kx+B\\cos kx$$\n边界条件 $\\psi(0)=\\psi(a)=0$ 给出 $B=0$，$\\sin ka=0$。',
  3: '# 2.3 能级与归一化波函数\n$$E_n=\\frac{n^2\\pi^2\\hbar^2}{2ma^2},\\quad n=1,2,3,\\dots$$\n$$\\psi_n(x)=\\sqrt{\\frac{2}{a}}\\sin\\frac{n\\pi x}{a}$$\n[图：ψ₁、ψ₂ 的形状]' };
const LESSON = `这一小节先把模型说清楚：粒子被关在长度为 $a$ 的一段区间里，区间外它去不了。后面两小节再解出它能取哪些能量。

## 1. 势能怎么定义

粒子质量为 $m$，只在 $x$ 轴上运动。势能 $V(x)$ 分两段：

$$V(x)=\\begin{cases}0, & 0<x<a\\\\ \\infty, & x\\le 0\\ \\text{或}\\ x\\ge a\\end{cases}$$

- 阱内（$0<x<a$）势能为零，粒子不受力，自由运动；
- 阱外势能为无穷大，相当于两堵无限高的墙。

## 2. 为什么阱外 $\\psi=0$

$|\\psi(x)|^2$ 是在 $x$ 附近找到粒子的概率密度。粒子要出现在阱外，需要无穷大的能量，这做不到，所以在阱外找到它的概率为零：

$$\\psi(x)=0\\qquad(x\\le 0\\ \\text{或}\\ x\\ge a)$$

## 3. 这个结论马上变成边界条件

波函数必须连续，所以阱内的解在两堵墙处也要等于零：

$$\\psi(0)=0,\\qquad \\psi(a)=0$$

下一小节解薛定谔方程时，正是这两个条件把能量“卡”成一个个分立的值。

===问题===
Q: 为什么波函数必须连续？
Q: 真实世界里有无限深的势阱吗？
Q: 经典粒子在这个阱里会怎样运动？
===已讲===
$V(x)$：势能，随位置变化
$\\psi(x)$：波函数，$|\\psi|^2$ 是概率密度
$a$：势阱的宽度`;
const ANSWER = `**一句话结论：** 粒子出现在势能无穷大的地方需要无穷大的能量，所以在那里找到它的概率只能是零。

从薛定谔方程看更直接。把它改写成

$$\\psi''=\\frac{2m}{\\hbar^2}\\,(V-E)\\,\\psi$$

- 如果阱外 $\\psi\\neq0$，右边乘上 $V=\\infty$ 就是无穷大，方程两边对不上；
- 唯一不矛盾的选择是 $\\psi=0$。

也可以把它看成有限深势阱 $V_0\\to\\infty$ 的极限：阱外波函数按 $e^{-\\kappa x}$ 衰减，$\\kappa=\\sqrt{2m(V_0-E)}/\\hbar$ 随 $V_0$ 增大而变大，衰减越来越快，极限就是 $0$。

===追问===
Q: 有限深势阱的阱外为什么是指数衰减？
Q: 这和隧穿效应有什么关系？`;
const CROP = `这张图画的就是势能 $V(x)$ 的样子：

- 中间宽为 $a$ 的一段是 $V=0$，粒子可以自由运动；
- 两边红色的竖线是“无限高的墙”，墙外（浅红色区域）$V=\\infty$。

所以这张图和上面的分段函数说的是同一件事：粒子只能待在 $0<x<a$ 里，碰到墙就被弹回来。

===追问===
Q: 墙的高度如果有限，图会变成什么样？`;
function reply(text) {
  if (/框选区域/.test(text)) return CROP;
  if (/只回复这一句话：连接成功/.test(text)) return '连接成功。';
  if (/只输出 JSON：\{"subject"/.test(text)) return '```json\n' + JSON.stringify(OUTLINE) + '\n```';
  if (/只输出 JSON 数组：\[\{"i":编号/.test(text)) return '[{"i":0,"subject":"量子力学"}]';
  if (/忠实转写成 Markdown/.test(text)) return (text.match(/<<<P\d+>>>/g) || ['<<<P1>>>']).map(m => m + '\n' + (TX[+m.match(/\d+/)[0]] || '')).join('\n\n');
  if (/===问题===/.test(text)) return LESSON;
  if (/===追问===/.test(text)) return ANSWER;
  return '（示例回答）';
}
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (req.method === 'GET' && /\/models$/.test(u.pathname)) { res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ object: 'list', data: [{ id: 'demo-model', created: 1765000000 }] })); }
  if (req.method === 'POST') {
    let body = ''; req.on('data', c => body += c); req.on('end', () => {
      const j = JSON.parse(body || '{}'), m = j.messages || [];
      const flat = c => typeof c === 'string' ? c : (c || []).filter(x => x.type === 'text').map(x => x.text).join('');
      const text = m.map(x => flat(x.content)).join('\n'), out = reply(text);
      const slow = /===问题===|===追问===/.test(text) && !/忠实转写/.test(text);
      if (!j.stream) { res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ choices: [{ message: { content: out } }] })); }
      res.writeHead(200, { ...cors, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      const bits = out.match(slow ? /[\s\S]{1,5}/g : /[\s\S]{1,40}/g) || ['']; let i = 0;
      const t = setInterval(() => { if (i >= bits.length) { clearInterval(t); res.write('data: [DONE]\n\n'); return res.end(); } res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: bits[i++] } }] }) + '\n\n'); }, slow ? 22 : 5);
      res.on('close', () => clearInterval(t));
    }); return;
  }
  const f = path.join(DIST, decodeURIComponent(u.pathname));
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': /\.html$/.test(f) ? 'text/html; charset=utf-8' : /\.json$/.test(f) ? 'application/json' : 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
module.exports = server;
