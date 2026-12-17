const req = n => { try { return require(n); } catch (e) { return require('/opt/npm-tools/node_modules/' + n); } }; // 先找项目里装的，再找全局的
// Make the files the tests import: PDFs, a Word document, an EPUB, a Markdown file, an archive in the old (v3) format.
const fs = require('fs'), path = require('path');
const { PDFDocument, StandardFonts, rgb } = req('pdf-lib');
const docx = req('docx');
const JSZip = require(require('path').join(__dirname, '..', 'node_modules', 'jszip'));
const OUT = path.join(__dirname, 'fx'); fs.mkdirSync(OUT, { recursive: true });
async function pdf(name, n) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= n; i++) { const p = d.addPage([595, 842]); p.drawText(`Page ${i}: Section ${Math.ceil(i / 2)} of the lecture`, { x: 60, y: 760, size: 22, font: f });
    p.drawText(`E = m c^2 holds on page ${i}. `.repeat(6), { x: 60, y: 700, size: 12, font: f, maxWidth: 470, lineHeight: 16 });
    p.drawRectangle({ x: 150, y: 380, width: 280, height: 160, borderColor: rgb(.8, .2, .1), borderWidth: 3 }); p.drawText('FIGURE ' + i, { x: 230, y: 450, size: 26, font: f, color: rgb(.8, .2, .1) }); }
  fs.writeFileSync(path.join(OUT, name), await d.save());
}
(async () => {
  await pdf('small.pdf', 3); await pdf('long.pdf', 46);
  const { Document, Packer, Paragraph, HeadingLevel, Table, TableRow, TableCell } = docx;
  const body = []; for (let s = 1; s <= 3; s++) { body.push(new Paragraph({ text: `第 ${s} 节 热力学第${s}定律`, heading: HeadingLevel.HEADING_1 })); for (let k = 0; k < 5; k++) body.push(new Paragraph('这是第 ' + s + ' 节的第 ' + (k + 1) + ' 段正文。' + '内能的变化等于吸收的热量减去对外做的功。'.repeat(6))); }
  body.push(new Table({ rows: [new TableRow({ children: [new TableCell({ children: [new Paragraph('量')] }), new TableCell({ children: [new Paragraph('单位')] })] }), new TableRow({ children: [new TableCell({ children: [new Paragraph('熵')] }), new TableCell({ children: [new Paragraph('J/K')] })] })] }));
  fs.writeFileSync(path.join(OUT, 'notes.docx'), await Packer.toBuffer(new Document({ sections: [{ children: body }] })));
  const z = new JSZip();
  z.file('mimetype', 'application/epub+zip');
  z.file('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  const chs = [1, 2, 3, 4, 5];
  z.file('OEBPS/content.opf', `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>统计物理小书</dc:title></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${chs.map(c => `<item id="c${c}" href="text/ch${c}.xhtml" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${chs.map(c => `<itemref idref="c${c}"/>`).join('')}</spine></package>`);
  z.file('OEBPS/nav.xhtml', `<html xmlns="http://www.w3.org/1999/xhtml"><body><nav><ol>${chs.map(c => `<li><a href="text/ch${c}.xhtml">第${c}章 系综理论（${c}）</a></li>`).join('')}</ol></nav></body></html>`);
  chs.forEach(c => z.file(`OEBPS/text/ch${c}.xhtml`, `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>ch${c}</title></head><body><h1>第${c}章 系综理论（${c}）</h1>${Array.from({ length: 6 }, (_, k) => `<p>第${c}章第${k + 1}段。${'正则系综描述与热库接触的系统。'.repeat(20)}</p>`).join('')}<ul><li><p>要点一</p></li><li>要点二</li></ul></body></html>`));
  fs.writeFileSync(path.join(OUT, 'book.epub'), await z.generateAsync({ type: 'nodebuffer' }));
  fs.writeFileSync(path.join(OUT, 'notes.md'), ['# 第一讲 波函数', '波函数的统计诠释。'.repeat(30), '', '## 归一化', '归一化条件的含义。'.repeat(40), '', '# 第二讲 算符', '算符与可观测量。'.repeat(40), '', '$$\\hat p=-i\\hbar\\partial_x$$'].join('\n'));
  // an archive as the standalone v3 edition wrote it: sparse parts (0 and 2 taught, 1 skipped), think text, page pictures as data URLs
  const px = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAUklEQVR4nO3PQQ0AIBDAMMC/5+ONAvZoFSzZnplVts4OeDVgNWA1YDVgNWA1YDVgNWA1YDVgNWA1YDVgNWA1YDVgNWA1YDVgNWA1YDVgNWBdF7kEAUaRKq4AAAAASUVORK5CYII=';
  const old = { app: 'gewu-standalone', version: '3.0', exportedAt: Date.now(), items: [{
    s: { id: 'sold12345abcd', title: '旧版里的电磁学', created: 1790000000000, updated: 1790000500000, kind: 'pdf', n: 3, outline: [{ title: '库仑定律', from: 1, to: 1 }, { title: '电场', from: 2, to: 2 }, { title: '高斯定理', from: 3, to: 3 }], done: 2, pageOffset: 10, pos: { i: 0, b: 0 }, clips: [] },
    pages: [{ raw: 'p1 raw', tx: '第一页转写', img: px, label: '第 11 页' }, { raw: 'p2 raw', tx: '', img: px, label: '第 12 页' }, { raw: 'p3 raw', tx: '', img: '', label: '第 13 页' }],
    pos: { i: 0, b: 0 }, clips: [],
    parts: [
      { pk: 'sold12345abcd:0000', sid: 'sold12345abcd', i: 0, title: '库仑定律', md: '库仑定律的讲解 $F=kq_1q_2/r^2$\n\n### 本节小结\n- 平方反比', think: '想了一会', sug: ['为什么是平方反比？'], qas: [{ id: 'q1aaaaaa', quotes: [], quote: '平方反比', img: px, block: 0, unread: false, thread: [{ q: '为什么？', a: '因为……', think: 'x', quote: '', img: '', sug: [], pk: null, pb: -1, fold: false }] }] },
      { pk: 'sold12345abcd:0002', sid: 'sold12345abcd', i: 2, title: '高斯定理', md: '高斯定理的讲解', think: '', sug: [], qas: [] }] }] };
  fs.writeFileSync(path.join(OUT, 'old.gewu.json'), JSON.stringify(old));
  console.log(fs.readdirSync(OUT).map(f => f + ' ' + fs.statSync(path.join(OUT, f)).size).join('\n'));
})();
// a PowerPoint file: three slides, the second with a picture
(async () => {
  const pptxgen = req('pptxgenjs'), sharp = req('sharp');
  const noise = require('crypto').randomBytes(240 * 180 * 3);
  const png = await sharp(noise, { raw: { width: 240, height: 180, channels: 3 } }).png().toBuffer();
  const p = new pptxgen(); for (let i = 1; i <= 3; i++) { const s = p.addSlide(); s.addText(`第 ${i} 张：热力学第一定律`, { x: 0.5, y: 0.4, fontSize: 28 }); s.addText('内能的变化等于吸收的热量减去对外做的功。'.repeat(3), { x: 0.5, y: 1.5, w: 9, fontSize: 16 }); if (i === 2) s.addImage({ data: 'image/png;base64,' + png.toString('base64'), x: 1, y: 3, w: 3, h: 2.2 }); }
  await p.writeFile({ fileName: require('path').join(__dirname, 'fx', 'slides.pptx') }); console.log('slides.pptx', png.length);
})();
