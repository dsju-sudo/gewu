// An archive written by someone hostile: every field that reaches the page carries markup.
const X = '"><img src=x onerror="window.__pwn=(window.__pwn||0)+1">', XS = `<img src=x onerror="window.__pwn=(window.__pwn||0)+1">`;
module.exports = { app: 'gewu', v: 4, at: Date.now(), items: [{
  s: { id: 'evil' + X, title: '恶意存档' + XS, created: 1, updated: 2, kind: 'pdf' + X, n: 2, subject: '科目' + XS, po: '3' + X, outline: [{ title: '第一节' + XS, from: '1' + X, to: '2' + X }, { title: '第二节', from: 2, to: 2 }] },
  pages: [{ raw: '第一页' + XS, tx: '转写' + XS, img: 'data:image/png;base64,AAAA' + X }, { raw: { toString() { return XS } }, tx: 5 }],
  parts: [{ i: 0, title: '讲解一' + XS, md: '正文 ' + XS + '\n\n<script>window.__pwn=99</script>\n\n[点我](javascript:window.__pwn=98)', sug: ['追问' + XS, { a: 1 }], known: ['符号' + XS],
    qas: [{ id: 'q1' + X, quote: '引用' + XS, img: 'data:image/png;base64,AAAA' + X, block: '0' + X,
      quotes: [{ text: '摘录' + XS, part: '0' + X, block: '1' + X, src: 'ans' + X }],
      thread: [{ q: '问题' + XS, a: '回答' + XS, quote: XS, sug: ['建议' + XS], pk: '0' + X, pb: '1' + X }] },
    { id: 'q2', img: 'javascript:alert(1)', thread: [{ q: '第二问', a: '答' }] },
    { id: 'q3', img: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9IndpbmRvdy5fX3B3bj03NyI+', thread: [{ q: '第三问', a: '答' }] }] }],
  pos: { i: '0' + X, b: X, act: X, card: 'q1' + X, ca: { sel: X, off: X }, off: X, t: X } }] };
