const QUICK_I=['讲讲这张图里的内容','这道题怎么做？一步一步讲','图里这一步是怎么来的？'];
let imgSlot='';
$('#qImgIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f||!imgSlot)return;
 try{drafts[imgSlot+'#img']=await toJpeg(f,1500,.86);renderCards();focusSlot()}catch(x){toast('这张图片读不出来')}});
function slotNode(p,key){
 const open=openCard===key,el=document.createElement('div');el.className='card slot'+(open?' open':'');
 const im0=open?(pq&&pq.img)||drafts[key+'#img']||'':'',im=okImg(im0)?im0:'',QS=im?QUICK_I:pq?QUICK_Q:QUICK_N;
 el.innerHTML=`<button class="chead"><span class="no">＋</span><span class="q">${drafts[key]?esc(short(drafts[key],40)):'空白提问格'}<small>${drafts[key]?'还没发出去的问题':drafts[key+'#img']?'带了一张图片，还没发出去':'自己写问题，或在左边选中内容来问'}</small></span></button>`+
 (open?`<div class="cbody">${pq||im?`<div class="quote">${pq&&pq.text?'<span></span>':''}${im?`<img class="qimg" src="${im}" alt="要问的图片">`:''}<button data-qx title="不带这段引用和图片">✕</button></div>`:'<p class="tip">在左边选中一句话，或点一个公式，就能把它带到这里来问。也可以带图提问：在输入框里粘贴截图，或点“配图”。</p>'}
  <textarea rows="3" placeholder="${im?'想问这张图的什么？不写就默认“讲讲这张图里的内容”':pq?'想问什么？不写就默认“这里看不懂”':'写下你的问题…'}"></textarea>
  <div class="chips">${QS.map((c,k)=>`<button data-c="${k}">${esc(c)}</button>`).join('')}</div>
  <div class="tools"><button class="pri" data-send>提问</button><button data-img title="带一张图片来问：题目、笔记或课件的截图。也可以直接在输入框里粘贴">配图</button><span class="plab">Ctrl+Enter 发送</span><span class="sp"></span><button data-fold>收起 ▴</button></div></div>`:'');
 el.querySelector('.chead').onclick=()=>{openCard=open?null:key;renderCards();if(!open)focusSlot()};
 if(open){
  const ta=el.querySelector('textarea');ta.value=drafts[key]||'';ta.oninput=()=>{drafts[key]=ta.value};
  el.querySelector('[data-fold]').onclick=()=>{openCard=null;renderCards()};
  const send=t=>{if(needAI())return;const q0=pq,tp=q0?parts[+q0.part]||p:(view==='all'&&parts[active])||p,q=q0?{...q0}:im?{text:'',block:-1}:null;if(q&&im)q.img=im;
   drafts[key]='';delete drafts[key+'#img'];pq=null;submit(tp,t,q)};
  el.querySelector('[data-send]').onclick=()=>{const t=ta.value.trim();if(!t&&!pq&&!im){ta.focus();return}send(t)};
  ta.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))el.querySelector('[data-send]').click()};
  ta.addEventListener('paste',async e=>{const it=[...((e.clipboardData&&e.clipboardData.items)||[])].find(x=>x.type.startsWith('image/')),f=it&&it.getAsFile();if(!f)return;
   e.preventDefault();try{drafts[key+'#img']=await toJpeg(f,1500,.86);if(pq&&pq.img)pq.img='';renderCards();focusSlot()}catch(x){toast('这张图片读不出来')}});
  el.querySelector('[data-img]').onclick=()=>{imgSlot=key;if(pq&&pq.img)pq.img='';$('#qImgIn').click()};
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>send(QS[+b.dataset.c]));
  if(pq&&pq.text)setMd(el.querySelector('.quote span'),pq.text);
  const qx=el.querySelector('[data-qx]');if(qx)qx.onclick=()=>{pq=null;delete drafts[key+'#img'];renderCards();focusSlot()}}
 return el}
