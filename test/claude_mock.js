// Injected before the page's own scripts: a stand-in for window.claude (db, user, sample, downloads).
// The database lives in localStorage so that it survives a reload, like the real one.
(() => {
  const KEY = '__mockdb', load = () => JSON.parse(localStorage.getItem(KEY) || '{}'), save = o => localStorage.setItem(KEY, JSON.stringify(o));
  const coll = path => ({
    doc(id) { const p = path + '/' + id; return {
      async get() { const o = load(); return { exists: p in o, id, data: () => JSON.parse(JSON.stringify(o[p])) }; },
      async set(v) { const js = JSON.stringify(v); if (new Blob([js]).size > 262144) throw { code: 'invalid_argument', message: 'document over 256 KiB' }; if (!p.split('/').every(g => /^[A-Za-z0-9_\-.~:@+]{1,200}$/.test(g)) || p.split('/').length % 2) throw new TypeError('bad document path ' + p); const o = load(); o[p] = JSON.parse(js); save(o); },
      async delete() { const o = load(); delete o[p]; save(o); },
      collection: c => coll(p + '/' + c) }; },
    async get() { const o = load(), pre = path + '/'; return { docs: Object.keys(o).filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/')).sort().map(k => ({ id: k.slice(pre.length), data: () => JSON.parse(JSON.stringify(o[k])) })) }; }
  });
  let lessons = 0;
  const LESSON = n => `这一小节要解决的问题：质能关系从哪里来。\n\n## 1. 定义\n\n静止能量 $E_0$ 读作“E 零”，定义为\n\n$$E_0 = mc^2$$\n\n\`\`\`svg\n<svg viewBox="0 0 640 120" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="60" x2="600" y2="60" stroke="currentColor"/><text x="30" y="40" font-size="14" fill="currentColor">黑线是坐标轴</text></svg>\n\`\`\`\n\n图里的黑线是坐标轴。\n\n## 2. 小结\n\n- 质量和能量可以互相换算（第 ${n} 次讲解）。\n- 换算系数是 $c^2$。\n\n===问题===\nQ: 为什么是 $c^2$ 而不是 $c$？\nQ: 静止质量和相对论质量有什么区别？\nQ: 这个公式什么时候不适用？\nQ: 举一个具体的例子\n===已讲===\n$E_0$：读作 E 零，静止能量\n$c$：真空中的光速`;
  const ANSWER = `**一句话结论：** 因为量纲要求能量等于质量乘以速度的平方。\n\n展开来说，$[E]=\\mathrm{kg\\,m^2/s^2}$。\n\n- 第一步：写出量纲。\n- 第二步：比较两边。\n\n===追问===\nQ: 量纲分析能确定系数吗？\nQ: 为什么系数恰好是 1？`;
  function reply(text, nImg) {
    if (/只输出 JSON：\{"subject"/.test(text)) { const n = (text.match(/共 (\d+) 页/) || [0, 2])[1] | 0, units = []; for (let a = 1; a <= n; a++) units.push({ title: `§${a} 第 ${a} 段的内容`, from: a, to: a }); return JSON.stringify({ subject: '狭义相对论', title: '第1章 质能关系', units }); }
    if (/只输出 JSON 数组，每页一项/.test(text)) return JSON.stringify([{ page: 1, headings: ['图片课件第一节'] }, { page: 2, headings: ['图片课件第二节'] }]);
    if (/只输出 JSON 数组：\[\{"i":编号/.test(text)) return '[{"i":0,"subject":"狭义相对论"}]';
    if (/忠实转写成 Markdown/.test(text)) return (text.match(/<<<P\d+>>>/g) || ['']).filter((m, i, a) => a.indexOf(m) === i).map(m => `${m}\n转写的文字 $a^2+b^2=c^2$`).join('\n');
    if (/===问题===/.test(text)) return LESSON(++lessons);
    if (/===追问===/.test(text)) return ANSWER;
    return '（mock）';
  }
  const flat = input => Array.isArray(input) ? input.map(m => m.content).join('\n') : String(input);
  window.__claudeLog = [];
  const record = (kind, input, opts = {}) => { const e = { kind, input: JSON.parse(JSON.stringify(input)), opts: Object.keys(opts).filter(k => opts[k] !== undefined).sort(), images: (opts.images || []).length, imgTypes: (opts.images || []).map(b => b && b.type), model: opts.model, tier: opts.modelTier, cache: opts.cache }; window.__claudeLog.push(e); return e; };
  async function sample(input, opts = {}) {
    for (const k of Object.keys(opts)) if (!['model', 'modelTier', 'effort', 'signal', 'onText', 'images', 'cache', 'tools', 'webSearch'].includes(k)) throw { code: 'invalid_option', message: 'unknown option ' + k };
    record('text', input, opts);
    if (window.__sampleFail) { const f = window.__sampleFail; window.__sampleFail = null; throw f; }
    const text = reply(flat(input), (opts.images || []).length), parts = text.match(/[\s\S]{1,40}/g) || [''];
    let acc = '';
    for (const p of parts) { if (opts.signal && opts.signal.aborted) throw { code: 'cancelled', message: 'stopped', text: acc }; acc += p; if (opts.onText) opts.onText({ text: acc, delta: p }); await new Promise(r => setTimeout(r, 3)); }
    return { text, truncated: false, modelApplied: true };
  }
  sample.json = async (input, opts = {}) => { for (const k of Object.keys(opts)) if (!['model', 'modelTier', 'effort', 'signal', 'onText', 'images', 'cache'].includes(k)) throw { code: 'invalid_option', message: 'unknown option ' + k }; record('json', input, opts); return JSON.parse(reply(flat(input), (opts.images || []).length)); };
  sample.limits = async () => ({ images: { maxCount: 20 } });
  window.__saved = [];
  const downloads = { async save({ filename, data }) { window.__saved.push({ filename, text: typeof data === 'string' ? data : null, size: typeof data === 'string' ? data.length : data.size }); } };
  const caps = { db: { collection: coll }, user: { id: async () => 'u1' }, sample, downloads };
  window.claude = { use: async n => { await new Promise(r => setTimeout(r, 30)); return (window.__noCaps || []).includes(n) ? null : caps[n] || null; } };
})();
