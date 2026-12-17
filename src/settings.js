/* ---------- AI settings: which engine, and the profiles for your own API ---------- */
let apiDraft=null;
let mods=[];/* the models under the two model boxes: {id, t: when it came out (seconds, 0 if the endpoint does not say), oth: not for teaching} */
const NOT_CHAT=/(^|[-_/.:])(tts|transcribe|whisper|audio|realtime|embed|embeds|embedding|embeddings|moderation|dall-e|image|images|sora|rerank|reranker|bge|speech|search|computer-use|deep-research|davinci|babbage)(?=$|[-_/.:\d])/i;
function setModels(L){const seen=new Set();mods=[];
 (L||[]).forEach((x,i)=>{const id=String(typeof x==='string'?x:(x&&(x.id||x.name))||'').trim();if(!id||seen.has(id))return;seen.add(id);
  let t=x&&typeof x==='object'?Number(x.created)||0:0;if(t>1e12)t=Math.round(t/1000);mods.push({id,t,oth:NOT_CHAT.test(id),i})});
 mods.sort((a,b)=>(a.oth-b.oth)||(b.t-a.t)||(a.i-b.i))}
function mpOpen(inp,filtered){/* filtered: only when the student is typing; clicking the box always shows the whole list */
 const w=inp.closest('.mpick'),box=w.querySelector('.mplist'),q=filtered?inp.value.trim().toLowerCase():'',cur=inp.value.trim();
 let L=mods,sug=false;
 if(!L.length){const p=PRESETS.find(x=>x.base&&x.base===$('#apiBase').value.trim());if(p){L=[p.model,...(p.more||[])].filter(Boolean).map((id,i)=>({id,t:0,oth:false,i}));sug=true}}
 const hit=q?L.filter(m=>m.id.toLowerCase().includes(q)):L,chat=hit.filter(m=>!m.oth),oth=hit.filter(m=>m.oth),dated=chat.some(m=>m.t);
 const day=t=>t?new Date(t*1000).toISOString().slice(0,10):'';
 const row=m=>`<div class="mi${m.oth?' oth':''}${m.id===cur?' cur':''}" role="option" data-id="${esc(m.id)}"><span>${esc(m.id)}</span>${m.t?`<small>${day(m.t)}</small>`:''}</div>`;
 box.innerHTML=!L.length?'<div class="me">还没有模型列表：点上面的“拉取模型列表”，或者直接填模型名。</div>'
  :!hit.length?`<div class="me">列表里没有名字含“${esc(inp.value.trim())}”的模型。确定名字没写错的话，直接用就行。</div>`
  :(chat.length?`<div class="mh">${sug?'常用的（点“拉取模型列表”能看到这个 Key 能用的全部）':dated?'能用来讲课的 · 新的在前':'能用来讲课的'}</div>`+chat.map(row).join(''):'')
   +(oth.length?'<div class="mh">其他用途（语音、画图、向量、搜索等），不能用来讲课</div>'+oth.map(row).join(''):'');
 const was=box.hidden;box.hidden=false;inp.setAttribute('aria-expanded','true');
 if(was)box.scrollIntoView({block:'nearest'});/* the list opens in place and pushes what is below it down, so it never covers a button */
 box.scrollTop=0/* always from the top: the newest models are the point; the one in the box is marked in red */}
document.querySelectorAll('.mpick').forEach(w=>{const inp=w.querySelector('input'),box=w.querySelector('.mplist'),arr=w.querySelector('.mparr');
 const close=()=>{box.hidden=true;inp.setAttribute('aria-expanded','false')};
 const pick=id=>{inp.value=id;close();if(inp.id==='apiModel')urlPreview()};
 inp.addEventListener('focus',()=>mpOpen(inp,false));
 inp.addEventListener('click',()=>{if(box.hidden)mpOpen(inp,false)});
 inp.addEventListener('input',()=>mpOpen(inp,true));
 inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp)close()},150));
 arr.addEventListener('mousedown',e=>{e.preventDefault();if(box.hidden){if(document.activeElement===inp)mpOpen(inp,false);else inp.focus()}else close()});
 box.addEventListener('mousedown',e=>{e.preventDefault();const it=e.target.closest('.mi');if(it)pick(it.dataset.id)});
 inp.addEventListener('keydown',e=>{const items=[...box.querySelectorAll('.mi')];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(box.hidden){mpOpen(inp,false);return}
   let k=items.findIndex(x=>x.classList.contains('kb'));if(k<0)k=items.findIndex(x=>x.classList.contains('cur'));
   k=e.key==='ArrowDown'?Math.min(items.length-1,k+1):Math.max(0,k-1);items.forEach((x,i)=>x.classList.toggle('kb',i===k));
   const it=items[k];if(it){if(it.offsetTop<box.scrollTop+28)box.scrollTop=it.offsetTop-28;else if(it.offsetTop+it.offsetHeight>box.scrollTop+box.clientHeight)box.scrollTop=it.offsetTop+it.offsetHeight-box.clientHeight}}
  else if(e.key==='Enter'){const it=items.find(x=>x.classList.contains('kb'));if(!box.hidden&&it){e.preventDefault();pick(it.dataset.id)}}
  else if(e.key==='Escape'&&!box.hidden){e.preventDefault();e.stopPropagation();close()}})});
const keyOwner=k=>/^sk-ant-/.test(k)?'anthropic':/^(AIza|AQ\.)/.test(k)?'gemini':/^sk-or-/.test(k)?'openrouter':/^(sk-proj-|sk-svcacct-|sk-admin-)/.test(k)?'openai':'';
const baseOwner=b=>/api\.anthropic\.com/i.test(b)?'anthropic':/generativelanguage\.googleapis\.com|aiplatform\.googleapis\.com/i.test(b)?'gemini':/openrouter\.ai/i.test(b)?'openrouter':/api\.openai\.com/i.test(b)?'openai':'';
const OWNER_NAME={anthropic:'Claude',gemini:'Gemini',openrouter:'OpenRouter',openai:'OpenAI'},OWNER_HEAD={anthropic:'sk-ant-',gemini:'AIza',openrouter:'sk-or-',openai:'sk-proj-'};
function keyHint(){/* a key from one service pasted into another's settings never works: say so where the key is typed */
 const k=$('#apiKey').value.trim(),want=baseOwner($('#apiBase').value),have=keyOwner(k),h=$('#keyHint');
 const m=k&&want&&have!==want&&(have||want==='anthropic'||want==='gemini'||want==='openrouter')?`这个 Key ${have?'是 '+OWNER_NAME[have]+' 的，':''}不是 ${OWNER_NAME[want]} 的，用不了。${OWNER_NAME[want]} 的 Key 一般以 ${OWNER_HEAD[want]} 开头。`:'';
 h.textContent=m;h.hidden=!m}
function urlPreview(){const c={format:$('#apiFormat').value,base:$('#apiBase').value,key:'KEY'};
 $('#urlPreview').textContent=c.base.trim()?'实际请求：'+chatUrl(c,$('#apiModel').value.trim()||'模型名',false).replace(/key=KEY$/,'key=…'):''}
function readApi(p){p.format=$('#apiFormat').value;p.base=$('#apiBase').value.trim();p.key=$('#apiKey').value.trim();p.model=$('#apiModel').value.trim();p.visionModel=$('#apiVision').value.trim();p.sendImgs=$('#apiImgs').checked;p.bgOcr=$('#apiBg').checked}
function openApi(){
 if($('#apiM').classList.contains('on'))return;
 apiDraft=JSON.parse(JSON.stringify(apiStore));apiDraft.use=!inClaude||apiDraft.use==='api'?'api':'claude';
 $('#apiMsg').innerHTML='';setModels([]);drawApi();$('#apiM').classList.add('on')}
function drawApi(){
 const st=apiDraft,cur=st.profiles.find(p=>p.id===st.activeId)||st.profiles[0];st.activeId=cur.id;
 $('#engRow').hidden=!inClaude;
 document.querySelectorAll('#engRow button').forEach(b=>{b.classList.toggle('on',b.dataset.e===st.use);b.onclick=()=>{readApi(cur);st.use=b.dataset.e;drawApi()}});
 $('#engNote').textContent=!inClaude?'现在是用浏览器直接打开的：讲解和答疑走下面填的接口。把这个文件发布到 Claude 里打开时，会自动改用内置的 Claude。'
  :st.use==='api'?'注意：在 Claude 里打开的页面连不上外部接口（会被 Claude 拦住）。要用自己的接口，请用电脑上的格物离线版文件：用浏览器直接打开它就行。'
  :'现在用的是 Claude 自己（优先 Opus 5.5），什么都不用填，走的是你 Claude 账号的额度。';
 $('#apiForm').hidden=st.use!=='api';$('#apiTest').hidden=st.use!=='api';
 $('#presetBar').innerHTML='<span class="note">一键填入：</span>'+PRESETS.map((p,i)=>`<button type="button" data-pr="${i}">${esc(p.name)}</button>`).join('');
 document.querySelectorAll('#presetBar [data-pr]').forEach(b=>{b.onclick=()=>{const p=PRESETS[+b.dataset.pr];readApi(cur);
  /* a service that already has its own set: switch to it. The set in the box has no key, or a key of this very service: fill it in.
     Otherwise a new set, so that one service's key never ends up in another's settings and the old set stays as it was. */
  const nb=u=>String(u||'').trim().replace(/\/+$/,'').toLowerCase();let t=st.profiles.find(x=>x.format===p.format&&nb(x.base)===nb(p.base)),how='';
  if(t){if(t!==cur)how=`已切换到之前存的“${t.name}”这一套。`}
  else if(!cur.key||keyOwner(cur.key)===baseOwner(p.base)){t=cur;Object.assign(t,{format:p.format,base:p.base,model:p.model,visionModel:'',sendImgs:p.imgs!==false});if(/^(我的接口|新接口 \d+)$/.test(t.name)||PRESETS.some(x=>x.name===t.name))t.name=p.name}
  else{t={...newProfile('',p.name),format:p.format,base:p.base,model:p.model,sendImgs:p.imgs!==false};st.profiles.push(t);how=`已新建一套“${p.name}”的配置，请填这一家自己的 API Key。原来那一套（${cur.name}）没动，在“配置方案”里能切回去。`}
  st.activeId=t.id;drawApi();setModels([p.model,...(p.more||[])].filter(Boolean));const cur2=t;
  $('#apiMsg').innerHTML=(how?`<p class="note">${esc(how)}</p>`:'')+(p.model?'':'<p class="note">这一家的模型要自己选：'+(isLocal(p.base)?'':'填好 API Key 后，')+'点“拉取模型列表”，再在“主模型”里挑一个。</p>');
  (cur2.key||isLocal(cur2.base)?$('#apiModel'):$('#apiKey')).focus()}});
 const ps=$('#profileSel');ps.innerHTML=st.profiles.map(p=>`<option value="${esc(p.id)}"${p.id===cur.id?' selected':''}>${esc(p.name)}${p.model?'（'+esc(short(p.model,20))+'）':''}</option>`).join('');
 ps.onchange=()=>{readApi(cur);st.activeId=ps.value;$('#apiMsg').innerHTML='';setModels([]);drawApi()};
 $('#apiFormat').value=cur.format||'openai';$('#apiBase').value=cur.base||'';$('#apiKey').value=cur.key||'';$('#apiModel').value=cur.model||'';$('#apiVision').value=cur.visionModel||'';$('#apiImgs').checked=cur.sendImgs!==false;$('#apiBg').checked=!!cur.bgOcr;
 urlPreview();keyHint();
 $('#profileAdd').onclick=()=>{readApi(cur);const p=newProfile('','新接口 '+(st.profiles.length+1));st.profiles.push(p);st.activeId=p.id;$('#apiMsg').innerHTML='';drawApi()};
 $('#profileDel').onclick=()=>{if(st.profiles.length<2){toast('至少留一套配置');return}st.profiles=st.profiles.filter(p=>p!==cur);st.activeId=st.profiles[0].id;drawApi()};
 $('#apiSave').onclick=()=>{readApi(cur);apiStore=st;saveApi();$('#apiM').classList.remove('on');
  toast(!useApi()?'已保存：用内置的 Claude':apiReady()?'已保存：用 '+short(apiCfg().model,28)+' 讲解和答疑':'已保存，但接口还没填完整（要有接口地址、API Key 和模型）',4500);
  setHead();if(!S)renderLesson();else renderDock();if(origOn)drawOrig();bgRun()};
 $('#apiTest').onclick=()=>testApi(cur);$('#fetchModels').onclick=()=>pullModels(cur)}
function testPic(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,128,128);g.fillStyle='#111';g.font='bold 96px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('7',64,70);return c.toDataURL('image/jpeg',.9)}
async function testApi(c){
 readApi(c);const box=$('#apiMsg'),btn=$('#apiTest');
 if(!apiReady(c)){box.innerHTML='<div class="err">先把接口地址、API Key 和主模型填上。</div>';return}
 btn.disabled=true;box.innerHTML='<p class="note"><span class="spin"></span> 正在发一条测试消息…</p>';const t0=Date.now();
 try{const r=await apiCall('请只回复这一句话：连接成功。',{quiet:true},c);
  let h=`连接成功（${((Date.now()-t0)/1000).toFixed(1)} 秒）。${esc(c.model)} 回答：${esc(short(r.text,60))}`;
  if($('#apiImgs').checked){box.innerHTML=`<div class="okmsg">${h}<br><span class="spin"></span> 再试一下它能不能看图…</div>`;let see=false,why='';
   try{const v=await apiOnce('这张图片里写的是哪个数字？只回答这个数字。',{},c,[durlParts(testPic())]);see=/7|七/.test(v.text);if(!see)why='它的回答是“'+short(v.text,30)+'”'}catch(e){why=errMsg(e)}
   if(see){delete noVis[vk(c)];h+='<br>能看图：课件截图会直接发给它，公式和图表读得最准。'}
   else{c.sendImgs=false;$('#apiImgs').checked=false;h+=`<br>看不了图（${esc(short(why,140))}）。已经取消“附带课件截图”；要读截图里的公式，可以在“识图模型”里另填一个能看图的模型。`}}
  box.innerHTML=`<div class="okmsg">${h}</div>`}
 catch(e){box.innerHTML=`<div class="err">连接失败：${esc(errMsg(e))}</div>`}
 btn.disabled=false}
async function pullModels(c){
 readApi(c);const box=$('#apiMsg');if(!c.base){box.innerHTML='<div class="err">先填接口地址。</div>';return}
 box.innerHTML='<p class="note"><span class="spin"></span> 正在拉取模型列表…</p>';
 try{let ids;
  if(c.format==='gemini'&&(/^AQ\./i.test(c.key)||/aiplatform\.googleapis\.com/i.test(c.base)))ids=['gemini-4-hydrogen','gemini-4-neon','gemini-4-carbon','gemini-3.5-flash-lite'];
  else{const head={};if(c.format==='anthropic')Object.assign(head,{'x-api-key':c.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'});else if(c.format!=='gemini'&&c.key)head.Authorization='Bearer '+c.key;
   const r=await fetch(modelsUrl(c),{headers:head});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();
   ids=(j.data||j.models||[]).filter(x=>x&&(c.format!=='gemini'||!x.supportedGenerationMethods||x.supportedGenerationMethods.includes('generateContent'))).map(x=>({id:String(x.id||x.name||'').replace(/^models\//,''),created:x.created||0})).filter(x=>x.id)}
  if(!ids.length)throw new Error('接口没有返回模型');
  setModels(ids);const chat=mods.filter(m=>!m.oth),cur=$('#apiModel').value.trim(),dated=chat.some(m=>m.t);
  if(!cur){$('#apiModel').value=(chat[0]||mods[0]).id;urlPreview()}
  const pr=PRESETS.find(x=>x.base&&x.base===c.base),want=pr&&pr.model&&!mods.some(m=>m.id===pr.model)?pr.model:'',miss=cur&&!mods.some(m=>m.id===cur)?cur:'';
  box.innerHTML=`<div class="okmsg">拉到 ${mods.length} 个模型，其中 ${chat.length} 个能用来讲课${chat.length?`，${dated?'最新的是':'比如'} ${esc(chat.slice(0,4).map(m=>m.id).join('、'))}`:''}。点一下“主模型”的输入框，就能从完整列表里选。`
   +(miss?`<br>现在填的 ${esc(miss)} 不在这个列表里：可能名字写错了，或者这个 Key 用不了它。`:'')
   +(want?`<br>列表里没有推荐的 ${esc(want)}：这个 Key 所在的账号可能还没开通它。`:'')+'</div>'}
 catch(e){const p=PRESETS.find(x=>x.base===c.base),L=p?[p.model,...(p.more||[])].filter(Boolean):[];if(L.length)setModels(L);
  box.innerHTML=`<div class="err">没拉到模型列表（${esc(inClaude?'在 Claude 里打开时连不上外部接口':(e&&e.message)||e)}）。不影响使用，直接手动填模型名就行${L.length?'，常用的有：'+esc(L.join('、')):''}。</div>`}}
$('#apiBtn').onclick=openApi;$('#apiClose').onclick=()=>$('#apiM').classList.remove('on');
$('#apiFormat').onchange=()=>{urlPreview();keyHint()};$('#apiBase').oninput=()=>{urlPreview();keyHint()};$('#apiModel').oninput=urlPreview;
$('#keyVis').onclick=()=>{const i=$('#apiKey');i.type=i.type==='password'?'text':'password'};
$('#apiKey').oninput=()=>{/* a key that says where it is from fills in the rest, when the address is still empty */
 keyHint();const k=$('#apiKey').value.trim();if($('#apiBase').value.trim())return;
 const p=/^(AIza|AQ\.)/.test(k)?PRESETS.find(x=>x.format==='gemini'):/^sk-ant-/.test(k)?PRESETS.find(x=>x.format==='anthropic'):null;if(!p)return;
 $('#apiFormat').value=p.format;$('#apiBase').value=p.base;if(!$('#apiModel').value.trim())$('#apiModel').value=p.model;setModels([p.model,...(p.more||[])]);urlPreview()};

/* ---------- how to teach ---------- */
$('#pedBtn').onclick=()=>{const p=loadPed();$('#pedKind').value=p.kind;$('#pedDepth').value=p.depth;$('#pedCustom').value=p.custom||'';$('#pedM').classList.add('on')};
$('#pedClose').onclick=()=>$('#pedM').classList.remove('on');
$('#pedSave').onclick=()=>{pref('ped',JSON.stringify({kind:$('#pedKind').value,depth:$('#pedDepth').value,custom:$('#pedCustom').value.trim()}));$('#pedM').classList.remove('on');toast('讲法已更新：之后新讲的小节和新问的问题会照这个来')};
['apiM','pedM'].forEach(id=>$('#'+id).addEventListener('mousedown',e=>{if(e.target.id===id)$('#'+id).classList.remove('on')}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')['apiM','pedM'].forEach(id=>$('#'+id).classList.remove('on'))});

/* ---------- dark / light ---------- */
$('#themeBtn').onclick=()=>{const t=isDark()?'light':'dark';document.documentElement.dataset.theme=t;pref('theme',t);
 if(S&&parts.length&&!busy){const keep=curPos;parts.forEach(p=>mountPart(p));renderRight();if(keep)goBlock(keep)}/* figures name their line colour in words: redraw so the words match */
 if(origOn)drawOrig()};

/* ---------- saving a file: Claude's own save window inside Claude, a plain download elsewhere ---------- */
const canSave=()=>!!downloads||!inClaude;
async function saveFile(filename,data){
 if(downloads)return downloads.save({filename,data});
 if(inClaude)throw{code:'host_unavailable'};
 const blob=data instanceof Blob?data:new Blob([data],{type:/\.json$/i.test(filename)?'application/json':/\.md$/i.test(filename)?'text/markdown;charset=utf-8':'application/octet-stream'});
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},2000);
 if(boxed)setTimeout(()=>toast('如果刚才没有开始下载：这个预览窗口不让保存文件。把这个 HTML 文件下载到电脑上，用浏览器直接打开，就能保存了。',10000),1500)}

/* ---------- backup and restore ---------- */
async function doBackup(ids,label){
 if(!canSave()){toast('这个界面不能保存文件。请在浏览器里打开再备份。',5000);return}
 toast('正在整理存档…',60000);
 try{await Promise.all(Object.values(chains));const a=await exportArchive(ids);
  if(!a.items.length){toast(ids&&ids.length===1&&String(ids[0]).startsWith('pk_')?'资料包本身不用备份，会备份的是你在里面提的问题。现在里面还没有提问。':'没有可以备份的学习记录',5000);return}
  await saveFile(safeName('格物存档 - '+(label||new Date().toLocaleDateString('zh-CN').replace(/\//g,'-')))+'.gewu.json',JSON.stringify(a));
  toast(`已备份 ${a.items.length} 份学习记录`+(downloads?'':'，文件在浏览器的下载文件夹里'),5000)}
 catch(e){toast(e&&e.code==='declined'?'你取消了保存。':'备份失败：'+errMsg(e),6000)}}
async function restoreFrom(get){
 if(busy||importing){toast('等手头这一步做完，再恢复存档');return}
 try{let data;try{data=await get()}catch(e){throw new Error('这个文件不是格物的存档')}
  toast('正在恢复存档…',120000);
  const r=await importArchive(data,(i,n,t)=>toast(`正在恢复 ${i}/${n}：${short(t,22)}`,120000));
  await Promise.all(Object.values(chains));
  toast(r.n?`恢复了 ${r.n} 份学习记录`+(r.skip?`，跳过 ${r.skip} 份（资料包或空记录）`:''):'存档里没有能恢复的学习记录',6000);
  $('#impM').classList.remove('on');
  if(r.n&&(!S||r.n===1||r.ids.includes(S.id))){$('#listM').classList.remove('on');await openSession(S&&r.ids.includes(S.id)?S.id:r.ids[0])}
  if($('#listM').classList.contains('on'))openList(true)}
 catch(e){toast('恢复失败：'+errMsg(e),7000)}}
$('#bakAll').onclick=()=>doBackup(null);
$('#bakIn').onclick=$('#impBak').onclick=()=>$('#bakFile').click();
$('#bakFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)restoreFrom(async()=>JSON.parse(await f.text()))});
async function oldNote(){/* the standalone v3 edition kept its records in this browser: offer to bring them over */
 const box=$('#oldNote');box.hidden=true;if(remote)return;
 let L=[];try{const have=new Set((await store.list(true)).map(x=>x.id));L=(await oldList()).filter(s=>!have.has(s.id))}catch(e){}
 if(!L.length)return;
 box.hidden=false;box.innerHTML=`这个浏览器里还留着旧版（独立版 v3）的 ${L.length} 份学习记录：${esc(L.slice(0,3).map(s=>short(s.title,18)).join('、'))}${L.length>3?' 等':''}。 <button id="oldGo" class="mini">搬到这里</button>`;
 $('#oldGo').onclick=async()=>{$('#oldGo').disabled=true;await restoreFrom(async()=>({items:(await Promise.all(L.map(oldItem))).filter(Boolean)}));oldNote()}}

