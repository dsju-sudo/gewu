/* ---------- the AI: Claude itself when the page is opened inside Claude; any model through your own API key everywhere else ---------- */
let sample=null,maxImgs=0,warned=false,gone=false;
const inClaude=!!(window.claude&&window.claude.use);
const boxed=!inClaude&&(()=>{try{return self.origin==='null'&&window.top!==window}catch(e){return true}})();/* previewed inside another app's sandboxed frame: no storage, often no downloads */
const life=new AbortController();
addEventListener('pagehide',()=>{gone=true;try{life.abort()}catch(e){}try{ctrl&&ctrl.abort()}catch(e){}clearTimeout(toast.h);
 document.querySelectorAll('script[src],link[rel=stylesheet][href^="http"]').forEach(n=>{try{n.remove()}catch(e){}})});
const BEST={model:'claude-opus-5-5',modelTier:'complex'};
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
/* how to teach: depth, kind of subject, the student's own extra wishes */
const PED={
 gentle:{who:'耐心的大学家教',level:'学生这门课和数学的基础都很弱。',rules:`- 每个概念从定义讲起；符号在这门课里第一次出现时说明它是什么、怎么读。学生已经学过的符号读法和前置知识（会在下面列出）不要再重复讲，直接用。
- 绝不写“显然”“易得”“不难看出”。每一步推导都写出来，并说明依据（用了哪个定义、公式或数学技巧）。
- 需要、但还没讲过的前置知识（比如线性代数、微积分、复数）就地简短补上。
- 可以用类比帮助理解，但要说明类比的局限。`},
 standard:{who:'讲解清楚的大学家教',level:'学生有一定基础。',rules:`- 核心概念和关键推导完整展开，每一步说明依据；简单的代数运算和常识性的铺垫可以一笔带过，把篇幅留给最关键的逻辑转折和容易混淆的地方。
- 符号在这门课里第一次出现时说明它是什么。学生已经学过的符号读法和前置知识（会在下面列出）不要再重复讲，直接用。
- 用到还没讲过的前置知识时，用一两句话点明。
- 可以用类比帮助理解，但要说明类比的局限。`},
 advanced:{who:'水平很高的大学家教',level:'学生基础扎实，想学得更深。',rules:`- 直接讲概念和定理的本质结构、物理或几何直觉、隐含的前提，以及结论在什么情况下不成立（给出反例或边界情况）。
- 推导只展开关键步骤，但每个关键步骤都要说明依据；指出这一节和前后章节、更高阶理论的联系，以及常见的思维误区。
- 学生已经学过的符号读法和前置知识（会在下面列出）不要再重复讲，直接用。`}};
const PED_KIND={stem:'这门课属于数理类：每个概念同时给出严格定义和物理或几何直觉，推导一步不跳。',cs:'这门课属于计算机与工程类：讲清设计动机和核心抽象；遇到算法或代码，用一个很小的具体输入一步步手算演示，并说明复杂度和边界情况。',biomed:'这门课属于化学、生物、医学类：把反应机理、信号通路、生理和病理机制拆成因果链，容易混的概念用对比表格区分。',econ:'这门课属于经济、管理、法律、社科类：先说清理论或条文要解决的现实问题和前提假设，再梳理推理链条和适用边界，并配具体案例。',hum:'这门课属于人文与语言类：交代文本的历史文化背景和它要回应的问题，细读核心论点和论证层次，每个判断都要有文本依据。'};
function loadPed(){let p=null;try{p=JSON.parse(pref('ped')||'null')}catch(e){}
 if(!p)try{const o=JSON.parse(localStorage.getItem('gewu3.pedagogy')||'null');if(o)p={kind:o.subject==='humanities'?'hum':o.subject,depth:String(o.depth||'').trim(),custom:o.custom||''}}catch(e){}
 p={kind:'auto',depth:'gentle',custom:'',...(p||{})};if(!PED[p.depth])p.depth='gentle';if(p.kind!=='auto'&&!PED_KIND[p.kind])p.kind='auto';return p}
function styleFor(){
 const p=loadPed(),d=PED[p.depth],soft=p.kind==='hum'||p.kind==='econ';
 const rules=d.rules+(PED_KIND[p.kind]?'\n- '+PED_KIND[p.kind]:'')+(p.custom?'\n- 学生自己提的额外要求（优先照做）：'+String(p.custom).trim().slice(0,600):'');
 return STYLE_T.replace('@@WHO@@',d.who).replace('@@LEVEL@@',soft&&p.depth==='gentle'?'学生这门课的基础很弱。':d.level).replace('@@RULES@@',()=>rules).replace('@@SUB@@',()=>(S&&S.subject)||'大学课程').replaceAll('@@INK@@',isDark()?'白色':'黑色')}
function noteModel(r){if(warned||!r||r.modelApplied)return;warned=true;toast('这个账号现在用不了 Opus 5.5，已自动改用它能用的最好模型。',6000)}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const flaky=e=>!!e&&e.name!=='AbortError'&&e.code!=='cancelled'&&(e.code==='upstream_error'||e.code==='empty_completion'||!e.code);
async function retrying(run,opts){/* a failure before any text arrives (network or service hiccup) is tried again, at most twice, without bothering the reader */
 for(let i=0;;i++){let got=false;const o={...BEST,signal:life.signal,...opts};if(opts.onText)o.onText=x=>{if(x&&x.text)got=true;opts.onText(x)};
  try{return await run(o)}catch(e){if(i<2&&!got&&!gone&&flaky(e)&&!(o.signal&&o.signal.aborted)){await pause(i?4000:1500);continue}throw e}}}

/* your own API: profiles are kept in this browser only */
const PRESETS=[
 {name:'OpenAI / 通用中转',format:'openai',base:'https://api.openai.com/v1',model:'gpt-6.3-astra',more:['gpt-6.2-sol','gpt-6-luna']},
 {name:'DeepSeek 官方',format:'openai',base:'https://api.deepseek.com',model:'deepseek-v4-pro',more:['deepseek-flash'],imgs:false},
 {name:'硅基流动 SiliconFlow',format:'openai',base:'https://api.siliconflow.cn/v1',model:'Qwen/Qwen2.5-VL-32B-Instruct'},
 {name:'Claude 官方',format:'anthropic',base:'https://api.anthropic.com',model:'claude-opus-5-5',more:['claude-fable-5-2','claude-sonnet-5-5','claude-haiku-5-5']},
 {name:'Gemini 官方（免费层用 hydrogen）',format:'gemini',base:'https://generativelanguage.googleapis.com/v1beta',model:'gemini-4-hydrogen',more:['gemini-4-neon','gemini-4-carbon','gemini-3.5-flash-lite']},
 {name:'阿里云百炼（通义）',format:'openai',base:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-max'},
 {name:'智谱 GLM',format:'openai',base:'https://open.bigmodel.cn/api/paas/v4',model:'glm-5v-turbo'},
 {name:'Kimi（Moonshot）',format:'openai',base:'https://api.moonshot.cn/v1',model:'kimi-k2.6'},
 {name:'OpenRouter',format:'openai',base:'https://openrouter.ai/api/v1',model:''},
 {name:'本地 Ollama',format:'openai',base:'http://localhost:11434/v1',model:''}];
const newProfile=(id,name)=>({id:id||'p'+uid8(),name:name||'我的接口',format:'openai',base:'',key:'',model:'',visionModel:'',sendImgs:true,bgOcr:true});
function loadApi(){
 let d=null,saved=false;try{d=JSON.parse(pref('api')||'null')}catch(e){}
 if(d&&Array.isArray(d.profiles)&&d.profiles.length)saved=true;else{d=null;
  try{const o=JSON.parse(localStorage.getItem('gewu3.apiStore')||'null');/* settings left by the standalone v3 edition */
   if(o&&Array.isArray(o.profiles)&&o.profiles.some(p=>p&&p.key))d={use:'',activeId:o.activeId,profiles:o.profiles.filter(Boolean).map(p=>({...newProfile(String(p.id||''),String(p.name||'')),format:p.format||'openai',base:p.base||'',key:p.key||'',model:p.model||'',visionModel:p.visionModel||'',sendImgs:p.sendImgs!==false}))}}catch(e){}}
 d=d||{use:'',activeId:'p1',profiles:[newProfile('p1')]};
 if(!d.bgv){/* once: background formula reading became the default (v4.2); settings saved before that only held the old default */
  d.profiles.forEach(p=>{if(p)p.bgOcr=true});d.bgv=1;if(saved)pref('api',JSON.stringify(d))/* write back only what was already saved: a fresh browser still picks up v3's settings later */}
 return d}
let apiStore=loadApi();
const saveApi=()=>{pref('api',JSON.stringify(apiStore));apiBadge()};
const apiCfg=()=>apiStore.profiles.find(p=>p.id===apiStore.activeId)||apiStore.profiles[0];
const isLocal=u=>/^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(String(u||'').trim());
const apiReady=(c=apiCfg())=>!!(c&&c.base&&c.model&&(c.key||isLocal(c.base)));
const useApi=()=>!inClaude||apiStore.use==='api';
const canAsk=()=>useApi()?apiReady():!!sample;
const noVis={},vk=(c=apiCfg())=>c.id+'|'+(c.visionModel||c.model);
const canSee=()=>useApi()?apiReady()&&!noVis[vk()]:maxImgs>0;
const imgMax=()=>useApi()?(canSee()&&apiCfg().sendImgs!==false?5:0):maxImgs;
const bgWanted=()=>!useApi()||!!apiCfg().bgOcr;
const AI=()=>useApi()?'AI':'Claude';
const NO_CLAUDE='这个页面现在连不上 Claude。请在 claude.ai 或 Claude 应用里打开它。';
function needAI(){/* your own API chosen but not filled in yet: open the settings instead of failing */
 if(!useApi()||apiReady())return false;openApi();toast('先在“AI 设置”里填好接口地址、API Key 和模型，才能讲解和提问',5000);return true}
function apiBadge(){const d=$('#apiDot'),l=$('#apiLab');if(!d)return;
 if(useApi()){const ok=apiReady();d.className='adot '+(ok?'ok':'no');l.textContent=ok?short(apiCfg().model.replace(/^.*\//,''),18):'配置 AI'}
 else{d.className='adot'+(sample?' ok':'');l.textContent='Claude'}}

const gemModel=m=>{const s=String(m||'').trim(),lo=s.toLowerCase().replace(/\s+/g,'-');
 for(const x of ['carbon','neon'])if(lo===x||lo==='gemini-4-'+x||lo.startsWith('gemini-4-'+x+'-'))return'gemini-4-'+x;
 for(const x of ['hydrogen','argon'])if(lo===x||lo==='gemini-4-'+x)return'gemini-4-'+x;return s};
function chatUrl(c,model,stream){
 let b=String(c.base||'').trim().replace(/\/+$/,'');
 if(c.format==='anthropic')return /\/messages$/i.test(b)?b:/\/v1$/i.test(b)?b+'/messages':b+'/v1/messages';
 if(c.format==='gemini'){b=b.replace(/\/models$/i,'');
  if(/aiplatform\.googleapis\.com/i.test(b)){if(!/\/publishers\/google$/i.test(b))b=b.replace(/\/v1beta1?$|\/v1$/i,'')+'/v1beta1/publishers/google'}
  else if(!/\/v1beta$|\/v1$/i.test(b))b+='/v1beta';
  return `${b}/models/${encodeURIComponent(gemModel(model))}:${stream?'streamGenerateContent?alt=sse&':'generateContent?'}key=${encodeURIComponent(String(c.key||'').trim())}`}
 return /\/chat\/completions(\?|$)/i.test(b)?b:/\/v\d+$/i.test(b)?b+'/chat/completions':b+'/v1/chat/completions'}
function modelsUrl(c){
 let b=String(c.base||'').trim().replace(/\/+$/,'');
 if(c.format==='gemini'){b=b.replace(/\/models$/i,'');if(!/\/v1beta$|\/v1$/i.test(b))b+='/v1beta';return b+'/models?pageSize=200&key='+encodeURIComponent(String(c.key||'').trim())}
 b=b.replace(/\/chat\/completions$|\/messages$/i,'');return /\/v\d+$/i.test(b)?b+'/models':b+'/v1/models'}
const hostOf=u=>{try{return new URL(u).host}catch(e){return String(u||'')}};
function netHint(c,e){
 if(inClaude)return'在 Claude 里打开的页面连不上外部接口（会被 Claude 拦住）。请在“AI 设置”里切回“内置 Claude”；要用自己的接口，请用电脑上的格物离线版文件：用浏览器直接打开它就行。';
 if(isLocal(c.base))return'连不上本机的模型（'+hostOf(c.base)+'）。先确认 Ollama 已经启动；如果已经启动，需要允许网页访问它：设置环境变量 OLLAMA_ORIGINS=* 后重启 Ollama。';
 if(location.protocol==='https:'&&/^http:\/\//i.test(String(c.base).trim()))return'这个页面是 https 的，浏览器不让它访问 http 的接口。请换成 https 的接口地址，或者改用电脑上的格物离线版文件（用浏览器直接打开）。';
 return'连不上接口（'+hostOf(c.base)+'）。常见原因：网络或代理不通（Gemini、OpenAI、Claude 官方接口在国内要开代理）；接口地址写错了；或者这家接口不允许网页直接调用。浏览器给的原因：'+((e&&e.message)||e)}
function httpHint(c,model,st,d){
 if(/free tier is not available/i.test(d))return`Google 拒绝了免费调用（HTTP ${st}）。gemini-4-carbon 和 gemini-4-neon 只有绑卡付费的账号能用，免费层请把模型改成 gemini-4-hydrogen，并清空“识图模型”；如果已经是 hydrogen 还报这个错，说明代理所在的地区不支持免费层，换到美国、新加坡或日本的节点再试。`;
 const h=`接口返回错误（HTTP ${st}）`,t=d?' 接口的说明：'+short(d,220):'';
 if(/must be verified/i.test(d))return h+'：OpenAI 要求先验证你的组织，才能用这个模型（或者才能边写边显示）。到 platform.openai.com 的 Settings → Organization → General，点 Verify Organization；验证完最多要等 15 分钟才生效。'+t;
 if(/v1\/responses/i.test(d)&&/chat\/completions/i.test(d))return h+`：${model} 只能用 OpenAI 的 Responses 接口，格物用的是 Chat Completions 接口，请换一个模型。`+t;
 if(st===401||st===403)return h+'：API Key 不对，或者这个 Key 没有权限用这个模型。'+t;
 if(st===402)return h+'：账户余额不足。'+t;
 if(st===404)return h+`：接口地址或模型名不对（现在的模型名是 ${model}）。可以点“拉取模型列表”看这个接口有哪些模型。`+t;
 if(st===429)return h+'：调用太频繁，或者额度用完了，过一会儿再试。'+t;
 return h+'。'+t}

function toJpeg(src,max=1568,q=.85){/* a Blob or a data: URL → a JPEG data: URL no larger than max on its long side */
 return new Promise((res,rej)=>{const str=typeof src==='string',url=str?src:URL.createObjectURL(src),im=new Image();
  im.onload=()=>{let w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;const r=Math.min(1,max/Math.max(w,h,1));w=Math.max(1,Math.round(w*r));h=Math.max(1,Math.round(h*r));
   const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);
   if(!str)URL.revokeObjectURL(url);let out='';try{out=c.toDataURL('image/jpeg',q)}catch(e){}c.width=c.height=0;out?res(out):rej(new Error('图片读不出来'))};
  im.onerror=()=>{if(!str)URL.revokeObjectURL(url);rej(new Error('图片读不出来'))};im.src=url})}
const durlParts=d=>{const m=String(d||'').match(/^data:(image\/[\w.+-]+);base64,(.+)$/);return m?{mime:m[1],data:m[2],full:d}:null};
function durlBlob(d){const p=durlParts(d);if(!p)return null;try{const b=atob(p.data),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Blob([u],{type:p.mime})}catch(e){return null}}
function cutThink(raw,think=''){/* some models put their reasoning inside <think>…</think>: keep it out of the answer */
 let t=String(raw||''),k=String(think||'');
 t=t.replace(/<think>([\s\S]*?)<\/think>/gi,(_,x)=>{k+=(k?'\n':'')+x.trim();return''});
 const i=t.search(/<think>/i);if(i>=0){k+=(k?'\n':'')+t.slice(i+7).trim();t=t.slice(0,i)}
 return{text:t.replace(/^\s+/,''),think:k.trim()}}
function looseJson(t){
 const s=String(t||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'').trim();
 try{return JSON.parse(s)}catch(e){}
 const a=s.indexOf('['),b=s.indexOf('{'),order=a>=0&&(b<0||a<b)?['[]','{}']:['{}','[]'];
 for(const p of order){const i=s.indexOf(p[0]),j=s.lastIndexOf(p[1]);if(i>=0&&j>i)try{return JSON.parse(s.slice(i,j+1))}catch(e){}}
 throw{code:'invalid_json',api:true,message:'模型返回的格式不对，请再试一次。'}}
function linked(sig,ms){/* one signal that fires when the caller stops, or when nothing has arrived for ms */
 const c=new AbortController();let why='',t=0;const stop=()=>{why='user';c.abort()};
 if(sig){if(sig.aborted)stop();else sig.addEventListener('abort',stop,{once:true})}
 const kick=()=>{clearTimeout(t);t=setTimeout(()=>{why='idle';c.abort()},ms)};kick();
 return{signal:c.signal,kick,setMs(x){ms=x},why:()=>why,done(){clearTimeout(t);if(sig)sig.removeEventListener('abort',stop)}}}
const noStream={};/* endpoint|model that may not stream (OpenAI asks some organizations to be verified first): ask for the whole answer at once */
async function apiOnce(input,o,c,imgs){
 const fmt=c.format||'openai',model=String((imgs.length&&c.visionModel)||c.model).trim(),key=String(c.key||'').trim();
 const msgs=(Array.isArray(input)?input:[{role:'user',content:input}]).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content??'')}));
 const lu=msgs.map(m=>m.role).lastIndexOf('user'),stream=!!o.onText&&!noStream[c.base+'|'+model],head={'Content-Type':'application/json'};let body;
 if(fmt==='anthropic'){Object.assign(head,{'x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'});
  body={model,max_tokens:o.maxOut||16000,stream,messages:msgs.map((m,i)=>({role:m.role,content:i===lu&&imgs.length?[...imgs.map(x=>({type:'image',source:{type:'base64',media_type:x.mime,data:x.data}})),{type:'text',text:m.content}]:m.content}))}}
 else if(fmt==='gemini')body={contents:msgs.map((m,i)=>({role:m.role==='assistant'?'model':'user',parts:[...(i===lu?imgs.map(x=>({inlineData:{mimeType:x.mime,data:x.data}})):[]),{text:m.content}]}))};
 else{if(key)head.Authorization='Bearer '+key;if(key&&/\.azure\.com/i.test(c.base))head['api-key']=key;
  body={model,stream,messages:msgs.map((m,i)=>({role:m.role,content:i===lu&&imgs.length?[{type:'text',text:m.content},...imgs.map(x=>({type:'image_url',image_url:{url:x.full}}))]:m.content}))}}
 let text='',think='',rd=null,warm=false;/* a reasoning model can think for minutes before its first word; once words flow, a 2-minute silence means the line is dead */
 const part=()=>cutThink(text,think),lk=linked(o.signal,stream?300000:480000),errText=x=>typeof x==='string'?x:(x&&x.message)||JSON.stringify(x);
 const slow={code:'api_timeout',api:true,message:'接口太久没有回应，已经断开。请再试一次，或者换一个模型。'},empty=()=>({code:'empty_completion',api:true,message:'模型没有给出内容'+(think?'（只输出了思考过程）':'')+'，请再试一次。'});
 try{
  let resp;
  try{resp=await fetch(chatUrl(c,model,stream),{method:'POST',headers:head,body:JSON.stringify(body),signal:lk.signal})}
  catch(e){if(lk.why()==='user')throw{code:'cancelled',message:'已停止'};if(lk.why()==='idle')throw slow;throw{code:'upstream_error',api:true,message:netHint(c,e)}}
  if(!resp.ok){let d='';try{d=await resp.text();try{const j=JSON.parse(d);d=(j.error&&errText(j.error))||j.message||j.msg||d}catch(e){}}catch(e){}
   throw{code:resp.status>=500?'upstream_error':'api_http',api:true,status:resp.status,message:httpHint(c,model,resp.status,String(d||resp.statusText||''))}}
  if(!resp.body||!(resp.headers.get('content-type')||'').toLowerCase().includes('event-stream')){
   let j;try{j=await resp.json()}catch(e){if(lk.why()==='user')throw{code:'cancelled',message:'已停止'};throw{code:'api_http',api:true,message:'接口返回的内容不是预期的格式。请检查接口地址和“接口协议”有没有选对。'}}
   if(j&&j.error)throw{code:'api_http',api:true,message:'接口报错：'+short(errText(j.error),240)};
   if(fmt==='anthropic')(j.content||[]).forEach(b=>{if(b.type==='thinking')think+=b.thinking||'';else if(b.type==='text')text+=b.text||''});
   else if(fmt==='gemini')((((j.candidates||[])[0]||{}).content||{}).parts||[]).forEach(p=>{if(p.thought)think+=p.text||'';else text+=p.text||''});
   else{const m=((j.choices||[])[0]||{}).message||{};text=typeof m.content==='string'?m.content:Array.isArray(m.content)?m.content.map(x=>(x&&x.text)||'').join(''):'';think=m.reasoning_content||m.reasoning||''}
   const out=part();if(!out.text.trim())throw empty();if(o.onText)o.onText(out);return out}
  rd=resp.body.getReader();const dec=new TextDecoder();let buf='';
  const feed=ln=>{ln=ln.trim();if(!ln.startsWith('data:'))return 0;const pl=ln.slice(5).trim();if(!pl||pl==='[DONE]')return 0;let ev;try{ev=JSON.parse(pl)}catch(e){return 0}
   if(ev.error)throw{code:'api_http',api:true,message:'接口中途报错：'+short(errText(ev.error),240),text:part().text||undefined};
   if(fmt==='anthropic'){const d=ev.type==='content_block_delta'&&ev.delta;if(d){if(d.type==='text_delta')text+=d.text||'';else if(d.type==='thinking_delta')think+=d.thinking||''}}
   else if(fmt==='gemini')((((ev.candidates||[])[0]||{}).content||{}).parts||[]).forEach(p=>{if(p.thought)think+=p.text||'';else text+=p.text||''});
   else{const d=((ev.choices||[])[0]||{}).delta||{};if(typeof d.content==='string')text+=d.content;const r=d.reasoning_content||d.reasoning;if(typeof r==='string')think+=r}
   return 1};
  for(;;){let ch;
   try{ch=await rd.read()}catch(e){const t=part().text||undefined;if(lk.why()==='user')throw{code:'cancelled',message:'已停止',text:t};if(lk.why()==='idle')throw{...slow,text:t};throw{code:t?'api_cut':'upstream_error',api:true,message:'连接中断了，回答没有写完。',text:t}}
   if(ch.done)break;lk.kick();buf+=dec.decode(ch.value,{stream:true});const lines=buf.split('\n');buf=lines.pop()||'';
   let n=0;for(const ln of lines)n+=feed(ln);if(!warm&&(text||think)){warm=true;lk.setMs(120000)}if(n&&o.onText)o.onText(part())}
  if(buf.trim()&&feed(buf)&&o.onText)o.onText(part());
  const out=part();if(!out.text.trim())throw empty();return out
 }finally{lk.done();if(rd)try{rd.cancel().catch(()=>{})}catch(e){}}}
async function apiCall(input,o={},c=apiCfg()){
 if(!apiReady(c)){if(!o.quiet)openApi();throw{code:'api_unset',api:true,message:'还没有配置好 AI 接口。请在“AI 设置”里填上接口地址、API Key 和模型。'}}
 const imgs=[];
 if(o.images&&o.images.length&&(o.forceImages||c.sendImgs!==false)&&!noVis[vk(c)])for(const b of o.images.slice(0,6)){try{const p=durlParts(await toJpeg(b));if(p)imgs.push(p)}catch(e){}}
 try{return await apiOnce(input,o,c,imgs)}
 catch(e){
  if(e&&e.status===400&&/max_tokens/i.test(e.message||'')&&!o.maxOut)return apiCall(input,{...o,maxOut:8000},c);/* an older model with a smaller output limit */
  if(e&&e.api&&o.onText&&/verif/i.test(e.message||'')&&/stream/i.test(e.message||'')&&!(o.signal&&o.signal.aborted)){/* allowed to answer, not yet to stream: take the answer whole */
   const k=c.base+'|'+String((imgs.length&&c.visionModel)||c.model).trim();
   if(!noStream[k]){noStream[k]=true;if(!o.quiet)toast('OpenAI 要求先验证组织，这个模型才能边写边显示。这次先改成写完后一次显示出来。',8000);return apiCall(input,o,c)}}
  /* a model that cannot read pictures usually answers 4xx: send the words alone, and remember */
  if(!imgs.length||!e||![400,404,415,422].includes(e.status)||(o.signal&&o.signal.aborted))throw e;
  let r;try{r=await apiOnce(input,o,c,[])}catch(e2){throw e}
  noVis[vk(c)]=true;if(!o.quiet)toast('这个模型看不了图片，这次只发了文字。可以在“AI 设置”里另填一个识图模型。',6500);return r}}
const forClaude=o=>{const r={};for(const k of ['model','modelTier','effort','signal','onText','images','cache'])if(o[k]!==undefined)r[k]=o[k];return r};
async function ask(input,opts={}){
 if(useApi())return retrying(o=>apiCall(input,o),opts);
 if(!sample)throw{code:'capability_disabled',message:NO_CLAUDE};
 const r=await retrying(o=>sample(input,forClaude(o)),opts);noteModel(r);return r}
async function askJson(input,opts={}){
 if(useApi())return looseJson((await retrying(o=>apiCall(input,{...o,onText:null}),opts)).text);
 if(!sample)throw{code:'capability_disabled',message:NO_CLAUDE};
 return retrying(o=>sample.json(input,forClaude(o)),opts)}

