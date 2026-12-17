/* 按课件标题、页码和附图数在浏览器切节。目录空隙也会保留下来。 */
async function gwOutline(pg,name,subs=[],mode='auto',toc=[],po=0){
 const n=pg.length,units=[],marks=new Map();
 const clean=v=>String(v||'').replace(/^\s*#{1,6}\s*/,'').replace(/\s+/g,' ').trim();
 const head=k=>{const s=clean((pg[k-1]?.raw||'').trim().split(/\r?\n/)[0]);return s&&s.length<=52&&!/^\d+$/.test(s)&&!/[，。！？；]$/.test(s)&&!/^<<<P/.test(s)?s:''};
 const force=mode==='fixed';
 if(!force){
  for(const t of toc||[]){const a=Math.round(+t.page);if(a>=1&&a<=n&&clean(t.title))marks.set(a,short(clean(t.title),65))}
  if(mode!=='toc'||marks.size<2)for(let i=1;i<=n;i++){
   if(marks.has(i))continue;const v=head(i);
   if(v&&/^(?:第[一二三四五六七八九十零百千〇\d]+[章讲节单篇部]|[§]|[一二三四五六七八九十]+、|\d+\.\d+[\s.、]|例题?\s*\d+|chapter\s+\d+|lecture\s+\d+)/i.test(v))marks.set(i,v)}}
 const cut=[...new Set([1,...marks.keys(),n+1])].sort((a,b)=>a-b);
 for(let j=0;j<cut.length-1;j++){
  const first=cut[j],last=cut[j+1]-1,topic=marks.get(first);
  for(let a=first;a<=last;){
   let b=a,chars=0,images=0,limit=force?2:topic?4:2;
   while(b<=last&&b<a+limit){const p=pg[b-1],cx=(p.tx||p.raw||'').length,im=(p.imgs||[]).length;
    if(b>a&&(chars+cx>7200||images+im>imgMax()))break;
    chars+=cx;images+=im;b++}
   --b;
   const label=a===b?'第 '+(po+a)+' 页':'第 '+(po+a)+'–'+(po+b)+' 页';
   const title=topic?topic+(a>first?' · 续 '+label:''):(!force&&head(a))||label;
   units.push({title:short(title,85),from:a,to:b});a=b+1}}
 const title=(name==='粘贴的课件'&&head(1))||name||'未命名课件';
 const subject=subs.find(k=>k&&(title+' '+String(pg[0]?.raw||'').slice(0,100)).includes(k))||'';
 log('在本地分节，未调用模型。');return {title:short(title,60),units,subject}}


