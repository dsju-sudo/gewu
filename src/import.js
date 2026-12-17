/* ---------- libraries: the copies packed inside this file (offline edition) come first, then the CDNs ---------- */
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const LIBS={/* key: [npm package, file in it, path on cdnjs, checksum of the npm file] */
 mathjax:['mathjax@3.2.2','es5/tex-svg-full.js','mathjax/3.2.2/es5/tex-svg-full.js','sha384-4kE/rQ11E8xT9QgrCBTyvenkuPfQo8rXYQvJZuMgxyPOoUfpatjQPlgdv6V5yhUK'],/* the full build: \\boldsymbol, \\ket, \\cancel … are inside it, nothing is fetched later while typesetting */
 pdfjs:['pdfjs-dist@3.11.174','build/pdf.min.js','pdf.js/3.11.174/pdf.min.js','sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e'],
 pdfworker:['pdfjs-dist@3.11.174','build/pdf.worker.min.js','pdf.js/3.11.174/pdf.worker.min.js','sha384-SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2'],
 jszip:['jszip@3.10.1','dist/jszip.min.js','jszip/3.10.1/jszip.min.js','sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG'],
 h2c:['html2canvas@1.4.1','dist/html2canvas.min.js','html2canvas/1.4.1/html2canvas.min.js','sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H','lib/html2canvas.min.js'],
 jspdf:['jspdf@2.5.1','dist/jspdf.umd.min.js','jspdf/2.5.1/jspdf.umd.min.js','sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk','lib/jspdf.umd.min.js']};
const inCN=(()=>{try{return /^(Asia\/(Shanghai|Chongqing|Harbin|Urumqi|Kashgar)|PRC)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)}catch(e){return false}})();
function libUrls(key){/* [url, checksum?] in the order to try. Mirrors that are reachable from mainland China are checked against the checksum of the official npm file */
 const [pkg,file,cj,sri,own]=LIBS[key],[name,ver]=pkg.split('@');
 const a=[['https://cdnjs.cloudflare.com/ajax/libs/'+cj],['https://cdn.jsdelivr.net/npm/'+pkg+'/'+file],['https://unpkg.com/'+pkg+'/'+file]];
 const b=[['https://registry.npmmirror.com/'+name+'/'+ver+'/files/'+file,sri],['https://fastly.jsdelivr.net/npm/'+pkg+'/'+file,sri]];
 return[...(own&&location.protocol!=='file:'?[[own]]:[]),...(inClaude?a:inCN?[...b,...a]:[...a,...b])]}
const loadJs=(u,ms=15000,sri)=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.async=true;if(sri){s.integrity=sri;s.crossOrigin='anonymous'}let back=null;const done=()=>{if(back){back();back=null}};s.onload=()=>{done();res()};s.onerror=()=>{done();rej(new Error('加载失败 '+u))};if(!/mathjax/i.test(u))back=hideMods();document.head.appendChild(s);setTimeout(()=>{done();rej(new Error('加载超时 '+u))},ms)});
async function runPacked(key){/* <script type="text/plain" id="emb-KEY" data-gz="1">: the library, gzipped and base64-encoded */
 const el=document.getElementById('emb-'+key);if(!el||typeof DecompressionStream==='undefined')return false;
 const b64=el.textContent.trim();if(!b64)return false;
 const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
 const code=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
 const sc=document.createElement('script');sc.textContent=code;const back=key==='mathjax'?null:hideMods();
 try{document.head.appendChild(sc)}finally{if(back)back()}
 el.textContent='';return true}
const libJobs={};let libErr='';
function ensureLib(key,test,ms=15000){
 if(test())return Promise.resolve(true);
 return libJobs[key]=libJobs[key]||(async()=>{
  try{if(await runPacked(key)&&test())return true}catch(e){console.warn('[格物] 内置组件没能运行，改用网络加载：',key,e)}
  for(const [u,sri] of libUrls(key)){if(gone)break;try{await loadJs(u,ms,sri);if(test())return true}catch(e){libErr=String(e&&e.message||e)}}
  delete libJobs[key];return test()})()}

/* ---------- import ---------- */
let importing=false,logs=[],shots=[];
function impView(v,keep){$('#impPick').hidden=v!=='pick';$('#impScope').hidden=v!=='scope';$('#impRun').hidden=v!=='run';if(v==='run'&&!keep){$('#impErr').innerHTML='';$('#impBack').hidden=true;$('#impLog').textContent='';$('#impTime').textContent='';logs=[];step(0)}}
function log(m){logs.push(m);const L=$('#impLog');L.textContent=logs.join('\n');L.scrollTop=L.scrollHeight}
function logLast(m){logs[logs.length-1]=m;$('#impLog').textContent=logs.join('\n')}
function step(k){document.querySelectorAll('#steps li').forEach((li,i)=>{li.className=i<k?'ok':i===k?'now':''})}
function drawShots(){const b=$('#shotBar');b.hidden=!shots.length;if(shots.length)b.querySelector('b').textContent=shots.length}
function openImport(){if(importing){$('#impM').classList.add('on');return}if(busy){toast('正在讲解，等这一节讲完再导入');return}impView('pick');shots=[];drawShots();$('#impM').classList.add('on')}
$('#impBtn').onclick=openImport;$('#impClose').onclick=()=>$('#impM').classList.remove('on');$('#impBack').onclick=()=>impView('pick');
const drop=$('#drop');
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');doImport([...e.dataTransfer.files])};
$('#fileIn').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';doImport(f)});
$('#pasteGo').onclick=()=>{const t=$('#pasteIn').value.trim();if(t.length<30){toast('文字太少了');return}doImport([],t)};
/* Ctrl+V while the import window is open: screenshots pile up, then become one set of pages */
document.addEventListener('paste',e=>{
 if(!$('#impM').classList.contains('on')||$('#impPick').hidden||importing||e.target===$('#pasteIn'))return;
 const fs=[...((e.clipboardData&&e.clipboardData.items)||[])].filter(x=>x.type.startsWith('image/')).map(x=>x.getAsFile()).filter(Boolean);if(!fs.length)return;
 e.preventDefault();fs.forEach(f=>shots.push(new File([f],`粘贴的截图 ${String(shots.length+1).padStart(2,'0')}.png`,{type:f.type||'image/png'})));drawShots();toast(`已粘贴 ${shots.length} 张截图。可以接着粘贴，贴完点“用这些截图开始”`)});
$('#shotGo').onclick=()=>{const f=shots;shots=[];drawShots();doImport(f)};$('#shotClr').onclick=()=>{shots=[];drawShots()};
const toBlob=c=>new Promise(r=>c.toBlob(r,'image/jpeg',.85));

async function ensurePdf(){
 if(!window.pdfjsLib){log('正在加载 PDF 组件…');await ensureLib('pdfjs',()=>!!window.pdfjsLib)}
 if(!window.pdfjsLib)throw new Error('PDF 组件加载不了（网络拦截了脚本）。可以改成把课件截图后导入图片。');
 if(!window.pdfjsWorker&&!pdfjsLib.GlobalWorkerOptions.workerSrc){
  await ensureLib('pdfworker',()=>!!window.pdfjsWorker);
  if(!window.pdfjsWorker)pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'}}
async function needZip(instead){
 if(!window.JSZip){log('正在加载解压组件…');await ensureLib('jszip',()=>!!window.JSZip)}
 if(!window.JSZip)throw new Error('解压组件加载不了。请'+instead+'再导入。')}
async function pdfToc(pdf){/* the PDF's own bookmarks, two levels deep */
 const flat=[];
 try{const walk=async(items,depth)=>{for(const it of items||[]){if(!it||!it.title)continue;let page=0;
    try{let d=it.dest;if(typeof d==='string')d=await pdf.getDestination(d);if(Array.isArray(d)&&d[0])page=(await pdf.getPageIndex(d[0]))+1}catch(e){}
    if(page)flat.push({title:String(it.title).replace(/\s+/g,' ').trim(),page,depth});
    if(it.items&&it.items.length&&depth<1)await walk(it.items,depth+1)}};
  await timeout(pdf.getOutline().then(o=>walk(o,0)),15000,'读取目录')}catch(e){}
 return flat.filter(t=>t.title)}
function askScope({total,toc,mode,label,unit='页'}){/* a long file: which part to import, and how to cut it into sections */
 return new Promise(resolve=>{
  impView('scope');
  $('#scopeInfo').textContent=`${label}共 ${total} ${unit}${toc.length?`，带 ${toc.length} 条目录`:''}。可以全部导入，也可以只导入这次要学的部分：`;
  $('#scopeFromL').textContent='从第几'+unit;$('#scopeToL').textContent='到第几'+unit;
  const fi=$('#scopeFrom'),ti=$('#scopeTo'),list=$('#scopeToc'),ms=$('#scopeMode'),has=toc.length>=2;fi.max=ti.max=total;fi.value=1;ti.value=total;
  $('#scopeTocWrap').hidden=!has;
  list.innerHTML=has?toc.map((t,i)=>{const end=t.to||(toc[i+1]?Math.max(t.page,toc[i+1].page-1):total);return`<label style="padding-left:${(t.depth||0)*18}px"><input type="checkbox" data-a="${t.page}" data-b="${end}" checked><span>${esc(t.title)} <small class="note">第 ${t.page}${end>t.page?'–'+end:''} ${unit}</small></span></label>`}).join(''):'';
  const sync=()=>{const on=[...list.querySelectorAll('input:checked')];if(!on.length)return;fi.value=Math.min(...on.map(c=>+c.dataset.a));ti.value=Math.max(...on.map(c=>+c.dataset.b))};
  list.querySelectorAll('input').forEach(c=>{c.onchange=sync});
  $('#scopeAll').onclick=()=>{const bs=[...list.querySelectorAll('input')],all=bs.every(b=>b.checked);bs.forEach(b=>{b.checked=!all});sync()};
  ms.querySelector('[value=toc]').disabled=!has;ms.value=has?mode:mode==='toc'?'ai':mode;
  $('#scopeCancel').onclick=()=>resolve(null);
  $('#scopeGo').onclick=()=>{const a=Math.max(1,Math.min(total,parseInt(fi.value,10)||1)),b=Math.max(a,Math.min(total,parseInt(ti.value,10)||total));impView('run',true);resolve({from:a,to:b,mode:ms.value})}})}
async function pdfPages(file,range){/* range {from,to}: read those pages again; without it, a long PDF asks which pages to import */
 await ensurePdf();log('正在打开 PDF…');
 const buf=new Uint8Array(await timeout(file.arrayBuffer(),30000,'读取文件'));
 const pdf=await timeout(pdfjsLib.getDocument({data:buf}).promise,45000,'打开 PDF ');
 const n=pdf.numPages,out=[];let a=1,b=n,mode='ai',toc=[];
 if(range){a=Math.max(1,Math.min(n,range.from));b=Math.max(a,Math.min(n,range.to))}
 else{toc=await pdfToc(pdf);log(`PDF 共 ${n} 页${toc.length?`，带 ${toc.length} 条目录书签`:''}`);
  if(n>40||toc.length>=3){const c=await askScope({total:n,toc,mode:toc.length>=3&&n>40?'toc':'ai',label:'这份 PDF '});if(!c)throw{cancel:true};a=c.from;b=c.to;mode=c.mode;if(a>1||b<n)log(`只导入第 ${a}–${b} 页`)}}
 log('');
 for(let k=a;k<=b;k++){logLast(`正在读取第 ${k}/${b} 页…`);
  const pg=await timeout(pdf.getPage(k),20000,`读取第 ${k} 页`);let raw='',imgs=[];
  try{const tc=await timeout(pg.getTextContent(),20000,'提取文字');raw=tc.items.map(i=>(i.str||'')+(i.hasEOL?'\n':' ')).join('').replace(/[ \t]+/g,' ').trim()}catch(e){}
  try{const v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(2.2,1300/v0.width)}),c=document.createElement('canvas');
   c.width=Math.round(v.width);c.height=Math.round(v.height);const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
   await timeout(pg.render({canvasContext:ctx,canvas:c,viewport:v,intent:'print'}).promise,30000,'渲染页面');
   const bl=await toBlob(c);if(bl)imgs=[bl]}catch(e){if(k===a){logLast('（页面截图没生成：'+(e.message||e)+'，改为只用文字）');log('')}}
  out.push({raw,imgs})}
 logLast(`已读取 ${out.length} 页`);
 return{pages:out,mode,po:a-1,toc:toc.filter(t=>t.page>=a&&t.page<=b).map(t=>({...t,page:t.page-a+1}))}}
async function pptxPages(file){
 await needZip('把 PPT 另存为 PDF ');
 log('正在打开 PPTX…');
 const zip=await timeout(JSZip.loadAsync(await file.arrayBuffer()),45000,'打开 PPTX '),P=new DOMParser(),xml=async n=>P.parseFromString(await zip.file(n).async('string'),'application/xml');
 let names=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>+a.match(/(\d+)\.xml/)[1]-+b.match(/(\d+)\.xml/)[1]);
 try{const rel=await xml('ppt/_rels/presentation.xml.rels'),map={};[...rel.getElementsByTagName('Relationship')].forEach(r=>map[r.getAttribute('Id')]='ppt/'+r.getAttribute('Target').replace(/^\//,'').replace(/^ppt\//,''));
  const pr=await xml('ppt/presentation.xml'),ord=[...pr.getElementsByTagName('*')].filter(e=>e.localName==='sldId').map(e=>map[e.getAttribute('r:id')]).filter(n=>n&&zip.file(n));if(ord.length)names=ord}catch(e){}
 if(!names.length)throw new Error('这个 PPTX 里没有找到幻灯片。');
 const out=[];log('');
 for(const [k,n] of names.entries()){logLast(`正在读取幻灯片 ${k+1}/${names.length}…`);
  const x=await xml(n),ps=[...x.getElementsByTagName('*')].filter(e=>e.localName==='p'&&e.prefix==='a');
  const raw=ps.map(p=>[...p.getElementsByTagName('*')].filter(e=>e.localName==='t').map(e=>e.textContent).join('')).filter(Boolean).join('\n');
  const imgs=[],rf=zip.file(n.replace('slides/','slides/_rels/')+'.rels');
  if(rf){const rx=P.parseFromString(await rf.async('string'),'application/xml');
   for(const r of [...rx.getElementsByTagName('Relationship')]){const t=r.getAttribute('Target')||'';if(!/\.(png|jpe?g|gif)$/i.test(t)||imgs.length>=2)continue;
    const f=zip.file('ppt/'+t.replace(/^(\.\.\/)+/,''));if(!f)continue;const b=await f.async('blob');if(b.size<8000||b.size>15e6)continue;
    imgs.push(new Blob([b],{type:/png$/i.test(t)?'image/png':/gif$/i.test(t)?'image/gif':'image/jpeg'}))}}
  out.push({raw,imgs,tx:raw||'（这张幻灯片没有文字）'})}
 logLast(`已读取 ${names.length} 张幻灯片`);return out}
function textPages(t){const out=[];let cur='';for(const para of t.split(/\n{2,}/)){if(cur.length+para.length>1600&&cur){out.push(cur);cur=''}cur+=(cur?'\n\n':'')+para}if(cur)out.push(cur);return out.map(x=>({raw:x,tx:x,imgs:[]}))}
/* EPUB, Word and Markdown: text first, cut into page-sized pieces; chapter headings become the table of contents */
const relPath=(base,href)=>{const h=String(href||'').split('#')[0].split('?')[0];if(!h)return'';const out=[];((base.includes('/')?base.slice(0,base.lastIndexOf('/')+1):'')+h).split('/').forEach(s=>{if(!s||s==='.')return;if(s==='..')out.pop();else out.push(s)});return out.join('/')};
const dec=s=>{try{return decodeURIComponent(s)}catch(e){return s}};
const picType=p=>/png$/i.test(p)?'image/png':/gif$/i.test(p)?'image/gif':/webp$/i.test(p)?'image/webp':'image/jpeg';
function chunks(text,max=1800){/* pages of about max characters, cut between paragraphs; a paragraph far longer than a page is cut at a line end, a sentence end, or flat */
 const out=[],big=max*2;let cur='';
 const paras=String(text||'').split(/\n{2,}/).flatMap(p=>{if(p.length<=big)return[p];const bits=[];let s=p;
  while(s.length>big){let c=s.lastIndexOf('\n',big);if(c<max/2)c=Math.max(s.lastIndexOf('。',big),s.lastIndexOf('. ',big),s.lastIndexOf('；',big))+1;if(c<max/2)c=big;bits.push(s.slice(0,c));s=s.slice(c)}
  if(s.trim())bits.push(s);return bits});
 for(const para of paras){if(cur&&cur.length+para.length>max){out.push(cur);cur=''}cur+=(cur?'\n\n':'')+para}
 if(cur)out.push(cur);return out.length?out:['']}
async function epubPages(file){
 await needZip('把电子书转成 PDF ');log('正在打开 EPUB…');
 const zip=await timeout(JSZip.loadAsync(await file.arrayBuffer()),45000,'打开 EPUB '),P=new DOMParser(),all=d=>[...d.getElementsByTagName('*')];
 const cf=zip.file('META-INF/container.xml');if(!cf)throw new Error('这个 EPUB 打不开：文件可能损坏了，或者带有版权加密（DRM）。');
 const root=P.parseFromString(await cf.async('string'),'application/xml').querySelector('rootfile'),opf=root&&root.getAttribute('full-path');
 if(!opf||!zip.file(opf))throw new Error('这个 EPUB 里找不到书的清单文件。');
 const od=P.parseFromString(await zip.file(opf).async('string'),'application/xml'),title=((all(od).find(e=>e.localName==='title')||{}).textContent||'').trim(),man={};
 all(od).filter(e=>e.localName==='item').forEach(it=>{man[it.getAttribute('id')]={href:relPath(opf,dec(it.getAttribute('href')||'')),media:it.getAttribute('media-type')||'',props:it.getAttribute('properties')||''}});
 const spine=all(od).filter(e=>e.localName==='itemref').map(r=>(man[r.getAttribute('idref')]||{}).href).filter(h=>h&&zip.file(h));
 if(!spine.length)throw new Error('这个 EPUB 里没有找到正文。');
 const names={},nav=Object.values(man).find(m=>/\bnav\b/.test(m.props)),ncx=Object.values(man).find(m=>/ncx/i.test(m.media)||/\.ncx$/i.test(m.href));
 if(nav&&zip.file(nav.href))P.parseFromString(await zip.file(nav.href).async('string'),'text/html').querySelectorAll('nav a[href]').forEach(a=>{const p=relPath(nav.href,dec(a.getAttribute('href'))),t=a.textContent.replace(/\s+/g,' ').trim();if(p&&t&&!names[p])names[p]=t});
 else if(ncx&&zip.file(ncx.href))all(P.parseFromString(await zip.file(ncx.href).async('string'),'application/xml')).filter(e=>e.localName==='navPoint').forEach(np=>{const l=all(np).find(e=>e.localName==='text'),c=all(np).find(e=>e.localName==='content');if(!l||!c)return;const p=relPath(ncx.href,dec(c.getAttribute('src')||'')),t=l.textContent.replace(/\s+/g,' ').trim();if(p&&t&&!names[p])names[p]=t});
 const out=[],toc=[];log('');
 for(const [k,href] of spine.entries()){logLast(`正在读取第 ${k+1}/${spine.length} 章…`);
  const doc=P.parseFromString(await zip.file(href).async('string'),'text/html');doc.querySelectorAll('script,style,nav').forEach(n=>n.remove());
  const body=doc.body||doc.documentElement,imgs=[],lines=[];
  for(const im of doc.querySelectorAll('img[src]')){if(imgs.length)break;const p=relPath(href,dec(im.getAttribute('src')||'')),f=p&&/\.(png|jpe?g|gif|webp)$/i.test(p)&&zip.file(p);if(!f)continue;const b=await f.async('blob');if(b.size>5000&&b.size<12e6)imgs.push(new Blob([b],{type:picType(p)}))}
  body.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,pre,tr').forEach(el=>{if(el.parentElement&&el.parentElement.closest('p,li,blockquote,pre,tr'))return;
   const t=el.textContent.replace(/\s+/g,' ').trim();if(!t)return;const tag=el.tagName.toLowerCase();
   if(/^h[1-4]$/.test(tag))lines.push('#'.repeat(+tag[1])+' '+t);else if(tag==='li')lines.push('- '+t);
   else if(tag==='tr'){const cs=[...el.querySelectorAll('th,td')].map(c=>c.textContent.replace(/\s+/g,' ').trim());if(cs.length)lines.push('| '+cs.join(' | ')+' |')}else lines.push(t)});
  const text=lines.join('\n\n').trim()||body.textContent.replace(/[ \t]+\n/g,'\n').trim();if(text.length<15&&!imgs.length)continue;
  const ch=names[href]||((doc.querySelector('h1,h2,h3,title')||{}).textContent||'').replace(/\s+/g,' ').trim()||`第 ${toc.length+1} 章`,start=out.length+1;
  chunks(text,2200).forEach((c,i)=>out.push({raw:c,tx:c,imgs:i?[]:imgs}));toc.push({title:short(ch,70),page:start,to:out.length,depth:0})}
 if(!out.length)throw new Error('没能从这个 EPUB 里读到文字。');
 logLast(`已读取 ${toc.length} 章，分成 ${out.length} 段`);return{pages:out,toc,title}}
async function docxPages(file){
 await needZip('把文档另存为 PDF ');log('正在打开 Word 文档…');
 const zip=await timeout(JSZip.loadAsync(await file.arrayBuffer()),45000,'打开文档'),df=zip.file('word/document.xml');
 if(!df)throw new Error('这不是标准的 .docx 文件。老版 .doc 请先另存为 .docx 或 PDF。');
 const P=new DOMParser(),all=d=>[...d.getElementsByTagName('*')],x=P.parseFromString(await df.async('string'),'application/xml'),rel={},rf=zip.file('word/_rels/document.xml.rels');
 if(rf)[...P.parseFromString(await rf.async('string'),'application/xml').getElementsByTagName('Relationship')].forEach(r=>{rel[r.getAttribute('Id')]='word/'+(r.getAttribute('Target')||'').replace(/^\//,'').replace(/^word\//,'')});
 const body=all(x).find(e=>e.localName==='body');if(!body)throw new Error('这个文档是空的。');
 const secs=[];let cur={title:'',paras:[],imgs:[]};const push=()=>{const text=cur.paras.join('\n\n').trim();if(text||cur.imgs.length)secs.push({...cur,text});cur={title:'',paras:[],imgs:[]}};
 for(const nd of [...body.children]){
  if(nd.localName==='p'){const st=all(nd).find(e=>e.localName==='pStyle'),sv=st?(st.getAttribute('w:val')||st.getAttribute('val')||''):'',head=/^(heading\s*[1-3]|标题\s*[1-3]|[1-3])$/i.test(sv);let t='';
   for(const s of all(nd)){if(s.localName==='t')t+=s.textContent||'';
    else if(s.localName==='blip'&&!cur.imgs.length){const id=s.getAttribute('r:embed')||s.getAttribute('embed'),p=id&&rel[id],f=p&&/\.(png|jpe?g|gif)$/i.test(p)&&zip.file(p);if(f){const b=await f.async('blob');if(b.size>3000&&b.size<12e6)cur.imgs.push(new Blob([b],{type:picType(p)}))}}}
   t=t.trim();if(!t)continue;
   if(head&&(cur.paras.length>3||cur.paras.join('').length>300)){push();cur.title=t}else if(head&&!cur.title)cur.title=t;
   cur.paras.push(head?'## '+t:t)}
  else if(nd.localName==='tbl'){const rows=all(nd).filter(e=>e.localName==='tr').map(tr=>'| '+[...tr.children].filter(e=>e.localName==='tc').map(tc=>all(tc).filter(e=>e.localName==='t').map(e=>e.textContent).join('').replace(/\s+/g,' ').trim()).join(' | ')+' |');
   if(rows.length){const n=(rows[0].match(/\|/g)||[]).length-1;if(n>0)rows.splice(1,0,'| '+Array(n).fill('---').join(' | ')+' |');cur.paras.push(rows.join('\n'))}}}
 push();
 const out=[],toc=[];secs.forEach(s=>{const start=out.length+1;chunks(s.text,2000).forEach((c,i)=>out.push({raw:c,tx:c,imgs:i?[]:s.imgs}));if(s.title)toc.push({title:short(s.title,70),page:start,to:out.length,depth:0})});
 if(!out.length)throw new Error('没能从这个文档里读到文字。');
 log(`已读取 Word 文档，分成 ${out.length} 段`);return{pages:out,toc}}
function mdPages(text){
 const secs=[];let title='',buf=[];const flush=()=>{const b=buf.join('\n').trim();if(b)secs.push({title,text:b});buf=[]};
 for(const ln of String(text||'').replace(/\r\n?/g,'\n').split('\n')){const h=ln.match(/^(#{1,2})\s+(.+)$/);
  if(h&&buf.join('\n').trim().length>120){flush();title=h[2].trim()}else if(h&&!title)title=h[2].trim();
  buf.push(ln)}
 flush();
 const out=[],toc=[];secs.forEach(s=>{const start=out.length+1;chunks(s.text,1800).forEach(c=>out.push({raw:c,tx:c,imgs:[]}));if(s.title)toc.push({title:short(s.title,70),page:start,to:out.length,depth:0})});
 return{pages:out,toc}}

async function makeOutline(pg,name,subs=[],mode='ai',toc=[],po=0){
 const n=pg.length,avg=pg.reduce((a,p)=>a+p.raw.length,0)/n,has=toc.length>=2;let plan=null,title=name;
 const byToc=()=>toc.map((t,k)=>{const f=Math.min(n,Math.max(1,t.page));return{title:short(t.title,76),from:f,to:Math.min(n,Math.max(f,t.to||(toc[k+1]?toc[k+1].page-1:n)))}});
 const byPage=()=>{const u=[],st=n>60?4:2;for(let a=1;a<=n;a+=st){const b=Math.min(n,a+st-1);u.push({title:a<b?`第 ${a+po}–${b+po} 页`:`第 ${a+po} 页`,from:a,to:b})}return u};
 const plain=u=>({title:String(name).slice(0,60),units:u,subject:''});
 if(mode==='toc'&&has)return plain(byToc());
 if(mode==='fixed')return plain(byPage());
 if(!canAsk()){log(`还没有配置 AI，先按${has?'原书目录':'页数'}划分小节。配置好 AI 以后就能开始讲解。`);return plain(has?byToc():byPage())}
 const soft=e=>{if(e&&/^(not_granted|session_expired|sampling_disabled|rate_limited|capability_disabled|cancelled)$/.test(e.code))throw e;log('划分小节时出了点问题（'+errMsg(e)+'），先按'+(has?'原书目录':'页')+'划分');return null};
 if(avg>=40){
  const per=Math.max(200,Math.min(1500,Math.floor(60000/n)));
  log(useApi()?'正在请 AI 划分小节（通常 10–40 秒）…':'正在请 Claude 划分小节（通常 10–40 秒；第一次会弹出询问，请选“允许”）…');
  plan=await askJson(`下面是一份课件的文字（程序自动提取，公式可能是乱码，忽略即可），按页标了 <<<P页码>>>，共 ${n} 页。请把它切成适合“一次讲一小节”的学习单元，保持原顺序、覆盖全部页：每个单元对应课件里的一个小标题（如“§7.1 一、线性空间”）；内容超过两页的小标题可以拆成（上）（下）；例题跟随所属小节；“作业”不单独成单元。
只输出 JSON：{"subject":"这份课件属于哪门课：${subs.length?`若是这些已有科目之一就原样照写（${subs.join("、")}），否则写`:"写"}这门课的常用中文名称，如“量子力学”“热力学与统计物理”","title":"课件标题，如“第7章 量子力学的矩阵形式与表象变换”","units":[{"title":"单元标题","from":起始页码,"to":结束页码}]}

${pg.map((p,k)=>`<<<P${k+1}>>>\n${p.raw.slice(0,per)}`).join('\n\n')}`).catch(soft);
 }else if(imgMax()){
  const heads=[],mi=imgMax();
  for(let a=0;a<n;a+=mi){const b=Math.min(n,a+mi);log(`正在请 ${AI()} 看第 ${a+1}–${b} 页的标题…`);
   const r=await askJson(`附带的 ${b-a} 张图片是课件第 ${a+1}–${b} 页（按顺序）。只输出 JSON 数组，每页一项：[{"page":页码,"headings":["这一页上出现的章节标题或小标题，按出现顺序；没有就给空数组"]}]`,{images:pg.slice(a,b).map(p=>p.imgs[0]).filter(Boolean)}).catch(soft);
   (Array.isArray(r)?r:[]).forEach(x=>(x.headings||[]).forEach(h=>heads.push({title:String(h),from:+x.page||a+1})))}
  if(heads.length){title=heads[0].title;plan={title,units:heads.map((h,k)=>({...h,to:heads[k+1]?Math.max(h.from,heads[k+1].from):n}))}}
 }
 let units=(plan&&Array.isArray(plan.units)?plan.units:[]).filter(u=>u&&u.title).map(u=>{const f=Math.min(n,Math.max(1,Math.round(+u.from)||1));return{title:String(u.title).slice(0,80),from:f,to:Math.min(n,Math.max(f,Math.round(+u.to)||f))}}).slice(0,160);
 if(!units.length){if(has){log('没拿到小节划分，改为按原书目录划分');units=byToc()}else{log('没拿到小节划分，改为每两页一小节');for(let a=1;a<=n;a+=2)units.push({title:a<n?`第 ${a+po}–${a+1+po} 页`:`第 ${a+po} 页`,from:a,to:Math.min(n,a+1)})}}
 return{title:String((plan&&plan.title)||title).slice(0,60),units,subject:String((plan&&plan.subject)||'').trim().slice(0,20)}}

async function doImport(files,pasted){
 if(importing||(!pasted&&!files.length))return;
 if(busy){toast('正在讲解，等这一节讲完再导入');return}
 importing=true;$('#impM').classList.add('on');impView('run');const t0=Date.now();
 const tick=setInterval(()=>{$('#impTime').textContent='已用时 '+Math.round((Date.now()-t0)/1000)+' 秒'},1000);
 try{
  let pg,kind,name,toc=[],mode='ai',po=0;
  if(pasted){kind='text';name='粘贴的课件';log('已收到粘贴的文字（'+pasted.length+' 字）');pg=textPages(pasted)}
  else{const f=files[0],ext=(f.name.match(/\.([^.]+)$/)||[0,''])[1].toLowerCase();name=f.name.replace(/\.[^.]+$/,'').replace(/^[0-9a-f]{6,}[-_]+/i,'').replace(/[_-]+/g,' ').trim()||'未命名课件';
   log(`已选择：${files.length>3?files.length+' 个文件':files.map(x=>x.name).join('、')}（${(f.size/1048576).toFixed(2)} MB）`);
   if(ext==='ppt'||ext==='doc')throw new Error(`老版 .${ext} 读不了。请在 Office 或 WPS 里“另存为” PDF 或 .${ext}x 后再导入。`);
   if(ext==='pdf'||f.type==='application/pdf'){kind='pdf';const r=await pdfPages(f);pg=r.pages;toc=r.toc;mode=r.mode;po=r.po}
   else if(ext==='pptx'){kind='pptx';pg=await pptxPages(f)}
   else if(ext==='epub'){kind='epub';const r=await epubPages(f);pg=r.pages;toc=r.toc;if(r.title)name=r.title;
    if(pg.length>30||toc.length>=4){const c=await askScope({total:pg.length,toc,mode:toc.length>=3?'toc':'ai',label:'这本电子书',unit:'段'});if(!c)throw{cancel:true};
     pg=pg.slice(c.from-1,c.to);mode=c.mode;toc=toc.filter(t=>t.page>=c.from&&t.page<=c.to).map(t=>({...t,page:t.page-c.from+1,to:t.to?Math.min(c.to,t.to)-c.from+1:0}))}}
   else if(ext==='docx'){kind='docx';const r=await docxPages(f);pg=r.pages;toc=r.toc}
   else if(/^(md|markdown|txt)$/.test(ext)){kind='text';const r=mdPages(await f.text());pg=r.pages;toc=r.toc;log(`已读取文字，分成 ${pg.length} 段`)}
   else{const ims=files.filter(x=>x.type.startsWith('image/')||/\.(png|jpe?g|webp|gif|bmp)$/i.test(x.name)).sort((a,b)=>a.name.localeCompare(b.name,'zh',{numeric:true}));
    if(!ims.length)throw new Error('不支持这种文件。请选 PDF、PPTX、Word（.docx）、EPUB、Markdown / TXT，或课件截图。');kind='img';name=/^粘贴的截图/.test(name)?'粘贴的截图':name;pg=ims.map(x=>({raw:'',imgs:[x]}));log(`共 ${ims.length} 张图片`)}}
  if(!pg.length)throw new Error('没有读到任何内容。');
  step(1);
  if(!useApi()&&!sample){log('正在连接 Claude…');await bootP}
  if(!useApi()&&!sample)throw new Error(NO_CLAUDE);
  if(kind==='img'&&canAsk()&&!imgMax())throw new Error(useApi()?'只有图片的课件要用能看图的模型。请在“AI 设置”里勾上“附带课件截图”，并换一个能看图的模型（或者另填一个识图模型）。':'当前环境不能把图片发给 Claude，请改用 PDF 或 PPTX。');
  let subs=[];try{subs=[...new Set((await store.list()).map(x=>x.subject).filter(Boolean))]}catch(e){}
  const plan=await makeOutline(pg,name,subs,mode,toc,po);
  const subject=plan.subject;
  step(2);log(`分成了 ${plan.units.length} 个小节${subject?`，归入科目「${subject}」（分错了可以在“学习记录”里改）`:''}`);
  S={id:'s'+Date.now().toString(36)+uid8().slice(0,4),title:plan.title,created:Date.now(),kind,n:pg.length,outline:plan.units,done:0,subject};if(po)S.po=po;
  pages=pg.map(p=>{const im=p.imgs||[];return{raw:p.raw||'',tx:p.tx||(im.length?'':p.raw||'（这一页没有读到内容）'),imgs:im}});parts=[];active=0;openCard=null;pq=null;view='part';
  store.saveSession(S);pages.forEach((p,k)=>{store.savePage(S.id,k,p);store.saveImgs(S.id,k,p.imgs)});pref('last',S.id);
  posReady=true;lastPos='';savedPos=null;clips=[];origK=0;
  step(3);await sleep(500);$('#impM').classList.remove('on');renderLesson();$('#left').scrollTop=0;bgRun();
  if(!subject&&canAsk())store.list().then(L=>sortSubjects(L)).catch(()=>{});
 }catch(e){
  if(e&&e.cancel){impView('pick');return}
  console.error(e);const m=errMsg(e);log('失败：'+m);
  $('#impErr').innerHTML=`<div class="err">导入没成功：${esc(m)}</div><p class="note">如果反复失败，把下面这几行文字复制给 Claude，就能定位问题。</p>`;$('#impBack').hidden=false;
  log(`[诊断] v4.0 pdfjs=${window.pdfjsLib?(pdfjsLib.version||'有'):'无'} worker=${window.pdfjsWorker?'有':'无'} jszip=${window.JSZip?'有':'无'} AI=${useApi()?'自己的接口':'Claude'}（${canAsk()?'可用':'不可用'}） 图片=${imgMax()} 云存储=${remote?'有':'无'}`)}
 finally{importing=false;clearInterval(tick)}}

$('#refillIn').addEventListener('change',async e=>{const f=[...e.target.files];e.target.value='';if(!f.length||!S)return;
 toast('正在读取原文件…',8000);const sid=S.id;
 try{let pg;if(/\.pdf$/i.test(f[0].name)){impView('run');pg=(await pdfPages(f[0],{from:(S.po||0)+1,to:(S.po||0)+pages.length})).pages}else pg=f.filter(x=>x.type.startsWith('image/')).sort((a,b)=>a.name.localeCompare(b.name,'zh',{numeric:true})).map(x=>({imgs:[x]}));
  if(!S||S.id!==sid)return;
  if(pg.length!==pages.length){toast(`页数对不上（原来 ${pages.length} 页，这个文件 ${pg.length} 页）`,6000);return}
  pg.forEach((p,k)=>{pages[k].imgs=p.imgs;store.saveImgs(sid,k,p.imgs)});toast(imgMax()&&bgWanted()?'好了，继续在后台识读公式':'好了，课件截图读回来了');setHead();if(origOn)drawOrig();bgRun()}catch(err){toast('读取失败：'+errMsg(err),6000)}});

