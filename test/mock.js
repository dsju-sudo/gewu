// A stand-in for three kinds of model API (OpenAI-compatible, Anthropic, Gemini) + a static file server for dist/.
const http = require('http'), fs = require('fs'), path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const log = [];
const LESSON = n => `这一小节要解决的问题：质能关系从哪里来。它承接前面讲过的内容。

## 1. 定义

静止能量 $E_0$ 读作“E 零”，定义为

$$E_0 = mc^2$$

其中 $m$ 是静止质量，$c$ 是真空中的光速。

\`\`\`plot
{"title":"E 随 m 变化","xlabel":"m","x":[0,4],"curves":[{"expr":"9*x","label":"E=mc^2"}]}
\`\`\`

上图是一条过原点的直线。

## 2. 小结

- 质量和能量可以互相换算（第 ${n} 次讲解）。
- 换算系数是 $c^2$。

===问题===
Q: 为什么是 $c^2$ 而不是 $c$？
Q: 静止质量和相对论质量有什么区别？
Q: 这个公式什么时候不适用？
Q: 举一个具体的例子
===已讲===
$E_0$：读作 E 零，静止能量
$c$：真空中的光速`;
const ANSWER = q => `**一句话结论：** 因为量纲要求能量等于质量乘以速度的平方。

展开来说，$[E]=\\mathrm{kg\\,m^2/s^2}$。

- 第一步：写出量纲。
- 第二步：比较两边。

（你问的是：${String(q).slice(0, 40)}）

===追问===
Q: 量纲分析能确定系数吗？
Q: 为什么系数恰好是 1？`;
let lessons = 0;
function reply(text, hasImg, model) {
  if (/blind/.test(model) && hasImg) return { status: 400, error: 'this model does not support image input' };
  if (/badkey/.test(model)) return { status: 401, error: 'Incorrect API key provided' };
  if (/只回复这一句话：连接成功/.test(text)) return { text: '连接成功。' };
  if (/哪个数字/.test(text)) return { text: hasImg ? '7' : '我看不到图片' };
  if (/只输出 JSON：\{"subject"/.test(text)) {
    const n = (text.match(/共 (\d+) 页/) || [0, 2])[1] | 0;
    const units = []; for (let a = 1; a <= n; a += 1) units.push({ title: `§${a} 第 ${a} 段的内容`, from: a, to: a });
    return { text: '```json\n' + JSON.stringify({ subject: '狭义相对论', title: '第1章 质能关系', units }) + '\n```' };
  }
  if (/只输出 JSON 数组，每页一项/.test(text)) return { text: JSON.stringify([{ page: 1, headings: ['图片课件第一节'] }, { page: 2, headings: ['图片课件第二节'] }]) };
  if (/只输出 JSON 数组：\[\{"i":编号/.test(text)) return { text: '[{"i":0,"subject":"狭义相对论"}]' };
  if (/忠实转写成 Markdown/.test(text)) return { text: (text.match(/<<<P\d+>>>/g) || ['']).map(m => `${m}\n转写的文字 $a^2+b^2=c^2$`).join('\n') };
  if (/===问题===/.test(text)) return { text: LESSON(++lessons) };
  if (/===追问===/.test(text)) return { text: ANSWER((text.match(/学生的问题：([\s\S]*)$/) || [0, text.slice(-80)])[1]) };
  return { text: '（mock）' + text.slice(0, 60) };
}
function sse(res, events, delay = 8) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' });
  let i = 0; const t = setInterval(() => { if (i >= events.length) { clearInterval(t); res.end(); return; } res.write(events[i++]); }, delay);
  res.on('close', () => clearInterval(t));
}
const pieces = s => s.match(/[\s\S]{1,14}/g) || [''];
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  if (u.pathname === '/__log') { res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); res.end(JSON.stringify(log)); return; }
  if (u.pathname === '/__clear') { log.length = 0; res.writeHead(200, cors); res.end('ok'); return; }
  if (req.method === 'GET' && /\/models$/.test(u.pathname)) {
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
    if ((req.headers.authorization || '') === 'Bearer sk-rich') { /* an account like the real one: many models, in no useful order, with release times */
      res.end(JSON.stringify({ object: 'list', data: [['gpt-4o-mini-tts-2025-12-15', 1765756800], ['gpt-5', 1754524800], ['gpt-image-2-2026-04-21', 1776729600], ['gpt-4o', 1715299200], ['gpt-4o-mini-transcribe', 1742169600], ['gpt-6.2-sol', 1790000000], ['text-embedding-3-large', 1705953180], ['gpt-6.3-astra', 1796947200], ['gpt-audio', 1756339200], ['gpt-5-search-api-2025-10-14', 1760400000], ['gpt-4o-2024-11-20', 1732060800], ['gpt-6-luna', 1785000000], ['omni-moderation-latest', 1731689265], ['need-verify', 1700000000], ['resp-only', 1700000001]].map(([id, created]) => ({ id, object: 'model', created, owned_by: 'system' })) }));
      return;
    }
    res.end(JSON.stringify(u.pathname.includes('v1beta') ? { models: [{ name: 'models/gemini-4-hydrogen', supportedGenerationMethods: ['generateContent'] }, { name: 'models/embed-x', supportedGenerationMethods: ['embedContent'] }] } : { data: [{ id: 'mock-large' }, { id: 'mock-small' }, { id: 'think-model' }] }));
    return;
  }
  if (req.method === 'POST') {
    let body = ''; req.on('data', c => body += c); req.on('end', () => {
      let j = {}; try { j = JSON.parse(body); } catch (e) {}
      let kind = 'openai', text = '', hasImg = false, model = j.model || '', stream = !!j.stream;
      if (/\/messages$/.test(u.pathname)) { kind = 'anthropic'; const m = j.messages[j.messages.length - 1]; if (Array.isArray(m.content)) { hasImg = m.content.some(x => x.type === 'image'); text = m.content.filter(x => x.type === 'text').map(x => x.text).join(''); } else text = m.content; }
      else if (/:(stream)?[gG]enerateContent/.test(u.pathname)) { kind = 'gemini'; model = decodeURIComponent(u.pathname.split('/models/')[1].split(':')[0]); stream = /streamGenerateContent/.test(u.pathname); const m = j.contents[j.contents.length - 1]; hasImg = m.parts.some(p => p.inlineData); text = m.parts.filter(p => p.text).map(p => p.text).join(''); }
      else { const m = j.messages[j.messages.length - 1]; if (Array.isArray(m.content)) { hasImg = m.content.some(x => x.type === 'image_url'); text = m.content.filter(x => x.type === 'text').map(x => x.text).join(''); } else text = m.content; }
      const first = kind === 'gemini' ? j.contents[0].parts.map(p => p.text || '').join('') : (typeof j.messages[0].content === 'string' ? j.messages[0].content : j.messages[0].content.filter(x => x.type === 'text').map(x => x.text).join(''));
      const all = kind === 'gemini' ? j.contents.map(c => ({ role: c.role, text: c.parts.map(p => p.text || '').join('') })) : j.messages.map(m => ({ role: m.role, text: typeof m.content === 'string' ? m.content : m.content.filter(x => x.type === 'text').map(x => x.text).join('') }));
      log.push({ kind, path: u.pathname, model, stream, hasImg, n: all.length, text, first, all, auth: req.headers.authorization || req.headers['x-api-key'] || u.searchParams.get('key') || '' });
      const no = (code, message) => { res.writeHead(code, { ...cors, 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: { message, type: 'invalid_request_error' } })); };
      if (model === 'need-verify' && stream) return no(400, 'Your organization must be verified to stream this model. Please go to: https://platform.openai.com/settings/organization/general and click on Verify Organization. If you just verified, it can take up to 15 minutes for access to propagate.');
      if (model === 'resp-only') return no(400, 'This model is only supported in v1/responses and not in v1/chat/completions.');
      const r = reply(all.length > 1 ? first + '\n' + text : text, hasImg, model);
      if (r.status) { res.writeHead(r.status, { ...cors, 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: { message: r.error } })); return; }
      const think = /think/.test(model) ? '让我想一想这个问题……先回忆定义。' : '';
      if (!stream) {
        res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
        if (kind === 'anthropic') res.end(JSON.stringify({ content: [{ type: 'text', text: r.text }] }));
        else if (kind === 'gemini') res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: r.text }] } }] }));
        else res.end(JSON.stringify({ choices: [{ message: { content: r.text, reasoning_content: think } }] }));
        return;
      }
      const ev = [];
      if (kind === 'anthropic') { ev.push('event: message_start\ndata: {"type":"message_start"}\n\n'); pieces(r.text).forEach(p => ev.push('event: content_block_delta\ndata: ' + JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: p } }) + '\n\n')); ev.push('data: {"type":"message_stop"}\n\n'); }
      else if (kind === 'gemini') pieces(r.text).forEach(p => ev.push('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: p }] } }] }) + '\r\n\r\n'));
      else { if (think) pieces(think).forEach(p => ev.push('data: ' + JSON.stringify({ choices: [{ delta: { reasoning_content: p } }] }) + '\n\n')); if (/tagthink/.test(model)) ev.push('data: ' + JSON.stringify({ choices: [{ delta: { content: '<think>内嵌的思考</think>' } }] }) + '\n\n'); pieces(r.text).forEach(p => ev.push('data: ' + JSON.stringify({ choices: [{ delta: { content: p } }] }) + '\n\n')); ev.push('data: [DONE]\n\n'); }
      sse(res, ev, /slow/.test(model) ? 60 : 4);
    }); return;
  }
  // static files
  let f = path.join(DIST, decodeURIComponent(u.pathname));
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404, cors); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': /\.html$/.test(f) ? 'text/html; charset=utf-8' : /\.json$/.test(f) ? 'application/json' : 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
module.exports = { server, log };
if (require.main === module) server.listen(+process.argv[2] || 8765, () => console.log('mock on', server.address().port));
