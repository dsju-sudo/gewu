/* ---------- the original pages, above the lesson: read them side by side, drag a box on a page to ask about it ---------- */
let origOn=false,origK=0,origZoom=100,cropOn=false,origUrls=[];
const pageNo=k=>k+1+((S&&S.po)||0);
const hasOrig=()=>!!S&&pages.length>0&&S.kind!=='pack';
function freeOrig(){origUrls.forEach(u=>{try{URL.revokeObjectURL(u)}catch(e){}});origUrls=[]}
function openOrig(k){
 if(!hasOrig())return;origOn=true;
 if(k==null)k=((S.outline[parts.length?readIdx():0]||{}).from||1)-1;
 origK=Math.max(0,Math.min(pages.length-1,k));
 $('#orig').classList.add('on');$('#origBtn').classList.add('act');if(narrow())setTab('left');drawOrig()}
function closeOrig(){origOn=false;cropOn=false;$('#orig').classList.remove('on');$('#origBtn').classList.remove('act');freeOrig();$('#origStage').innerHTML=''}
function drawOrig(){
 if(!origOn)return;if(!hasOrig()){closeOrig();return}
 origK=Math.max(0,Math.min(pages.length-1,origK));
 const pg=pages[origK],st=$('#origStage'),im=(pg.imgs||[]).filter(Boolean),txt=pg.tx||pg.raw||'',lost=S.kind==='pdf'||S.kind==='img';
 $('#origSel').innerHTML=pages.map((_,k)=>`<option value="${k}"${k===origK?' selected':''}>第 ${pageNo(k)} 页（${k+1}/${pages.length}）</option>`).join('');
 $('#origPrev').disabled=origK<=0;$('#origNext').disabled=origK>=pages.length-1;$('#zmV').textContent=origZoom+'%';
 freeOrig();setCrop(false);$('#cropBtn').hidden=!im.length;$('#ocrBtn').hidden=!im.length||!canSee();
 const refill=lost?'<p><button id="origRefill">重选原文件，把课件截图读回来</button></p>':'';
 if(im.length){
  st.innerHTML=im.map((b,i)=>{const u=URL.createObjectURL(b);origUrls.push(u);return`<div class="opage" style="width:${origZoom}%;max-width:${Math.round(9.4*origZoom)}px"><img src="${u}" alt="课件第 ${pageNo(origK)} 页" draggable="false">${i?'':'<div id="cropMask"><div id="cropRect"></div></div>'}</div>`}).join('')+
   (txt.trim()?`<details class="otxt"><summary>这一页的文字${pg.tx&&lost?'（已转写）':lost?'（程序提取的，公式可能是乱码）':''}</summary><div class="ocard${pg.tx?'':' raw'}"></div></details>`:'');
  const c=st.querySelector('.ocard');if(c){if(pg.tx)setMd(c,pg.tx);else c.textContent=txt}
  bindCrop()}
 else if(txt.trim()){
  st.innerHTML=`<div class="ocard" style="font-size:${Math.round(15.5*origZoom/100)}px"></div>`+(lost?`<div class="note opad">这是这一页转写出来的文字；课件截图现在不在手边${remote?'（在 Claude 里，截图只在导入的那一次保留）':''}。${refill}</div>`:'');
  setMd(st.firstChild,txt)}
 else st.innerHTML=`<div class="note opad">这一页的课件截图现在不在手边${remote?'（在 Claude 里，截图只在导入的那一次保留）':''}。${refill}</div>`;
 const rb=$('#origRefill');if(rb)rb.onclick=()=>$('#refillIn').click();
 st.scrollTop=0;st.scrollLeft=0}
function setCrop(on){cropOn=!!on;const b=$('#cropBtn');b.classList.toggle('act',cropOn);b.textContent=cropOn?'取消框选':'框选提问';const m=$('#cropMask');if(m)m.classList.toggle('on',cropOn);if(cropOn)toast('按住鼠标，在课件上拖出一个框')}
function bindCrop(){
 const mask=$('#cropMask'),rect=$('#cropRect'),img=mask&&mask.parentElement.querySelector('img');if(!mask||!img)return;let sx=0,sy=0,drag=false;
 const at=e=>{const r=mask.getBoundingClientRect();return[Math.max(0,Math.min(r.width,e.clientX-r.left)),Math.max(0,Math.min(r.height,e.clientY-r.top)),r]};
 mask.onpointerdown=e=>{if(!cropOn)return;e.preventDefault();try{mask.setPointerCapture(e.pointerId)}catch(x){}[sx,sy]=at(e);drag=true;Object.assign(rect.style,{display:'block',left:sx+'px',top:sy+'px',width:'0px',height:'0px'})};
 mask.onpointermove=e=>{if(!drag)return;const [cx,cy]=at(e);Object.assign(rect.style,{left:Math.min(sx,cx)+'px',top:Math.min(sy,cy)+'px',width:Math.abs(cx-sx)+'px',height:Math.abs(cy-sy)+'px'})};
 mask.onpointercancel=()=>{drag=false;rect.style.display='none'};
 mask.onpointerup=e=>{if(!drag)return;drag=false;rect.style.display='none';
  const [cx,cy,r]=at(e),x=Math.min(sx,cx),y=Math.min(sy,cy),w=Math.abs(cx-sx),h=Math.abs(cy-sy);
  if(w<16||h<16){toast('框太小了：按住鼠标，在课件上拖出一个框');return}
  if(!parts.length){setCrop(false);toast('先点“开始讲解”讲完第一小节，再来框选提问');return}
  const fx=img.naturalWidth/r.width,fy=img.naturalHeight/r.height,sc=Math.min(1,1500/Math.max(w*fx,h*fy)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(w*fx*sc));c.height=Math.max(1,Math.round(h*fy*sc));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  g.drawImage(img,x*fx,y*fy,w*fx,h*fy,0,0,c.width,c.height);let d='';try{d=c.toDataURL('image/jpeg',.88)}catch(x){}c.width=c.height=0;setCrop(false);
  if(!d){toast('这块画面截不下来');return}
  const hit=S.outline.findIndex(u=>origK+1>=u.from&&origK+1<=u.to),part=hit>=0&&parts[hit]?hit:Math.min(active,parts.length-1);
  pq={text:`课件第 ${pageNo(origK)} 页的框选区域`,img:d,part,block:-1};pin=true;active=part;view='part';openCard=drafts.new0&&!drafts.new1?'new1':'new0';
  renderRight();if(narrow())setTab('right');$('#cards').scrollTop=0;focusSlot();toast('已截下框选的画面，在右边写上问题就能问')}}
async function ocrPage(){/* turn the page on show into text and LaTeX, once */
 const k=origK,pg=pages[k];if(!S||!pg||!(pg.imgs||[]).length)return;const b=$('#ocrBtn'),sid=S.id;b.disabled=true;b.innerHTML='<span class="spin"></span> 转写中…';
 try{const r=await ask(`附带的图片是课件第 ${k+1} 页的截图。请把这一页忠实转写成 Markdown：公式全部写成 LaTeX（行内 $...$，独立公式 $$...$$），示意图用一句“[图：……]”描述。只转写，不解释、不补充、不省略。`,{images:pg.imgs.slice(0,1),forceImages:true});
  if(S&&S.id===sid){pg.tx=r.text.trim();store.savePage(sid,k,pg);toast('这一页的文字和公式转写好了');setHead();if(origOn&&origK===k)drawOrig()}}
 catch(e){if(!e||e.code!=='cancelled')toast('转写失败：'+errMsg(e),6000)}
 b.disabled=false;b.textContent='转写本页'}
$('#origBtn').onclick=()=>origOn?closeOrig():openOrig();
$('#origClose').onclick=closeOrig;
$('#origPrev').onclick=()=>{origK--;drawOrig()};$('#origNext').onclick=()=>{origK++;drawOrig()};
$('#origSel').onchange=e=>{origK=+e.target.value;drawOrig()};
$('#origSync').onclick=()=>openOrig();
$('#cropBtn').onclick=()=>setCrop(!cropOn);$('#ocrBtn').onclick=ocrPage;
$('#zmOut').onclick=()=>{origZoom=Math.max(50,origZoom-25);drawOrig()};$('#zmIn').onclick=()=>{origZoom=Math.min(300,origZoom+25);drawOrig()};$('#zmV').onclick=()=>{origZoom=100;drawOrig()};
{const rz=$('#origRz'),box=$('#orig');if(+pref('oh'))box.style.setProperty('--oh',+pref('oh')+'px');
 rz.onpointerdown=e=>{rz.setPointerCapture(e.pointerId);const top=box.getBoundingClientRect().top,max=$('#leftCol').clientHeight*.8;
  rz.onpointermove=ev=>{const h=Math.round(Math.min(max,Math.max(150,ev.clientY-top)));box.style.setProperty('--oh',h+'px');pref('oh',h)};
  rz.onpointerup=()=>{rz.onpointermove=null}}}

