/* ---------- storage: Claude's cloud database when the page runs inside Claude, IndexedDB in this browser everywhere else ---------- */
let db=null,uid=null,remote=false;
const LS='gewu.v2';/* where versions before 4.0 kept local records; moved into IndexedDB once */
const chains={};
const queued=(k,fn)=>(chains[k]=(chains[k]||Promise.resolve()).then(fn,fn).catch(e=>{console.error(e);if(e&&(e.code==='quota_exceeded'||e.name==='QuotaExceededError'))toast('存储空间已满，请删掉一些旧的学习记录')}));
const sCol=()=>db.collection('data/users/'+uid);
/* a small key-value layer over IndexedDB; keys: s/<id> record, pg/<id>/<k> page text, im/<id>/<k> page pictures, pt/<id>/<i> lesson part, ui/<id> reading position */
const kv=(()=>{
 let dbp=null,memOnly=false;const mem=new Map();
 const open=()=>dbp||(dbp=new Promise(res=>{setTimeout(()=>res(null),5000);/* a frame where storage neither opens nor fails: go on in memory */try{const r=indexedDB.open('gewu',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv')};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}}).then(d=>{if(!d)memOnly=true;return d}));
 const rq=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
 const rng=p=>IDBKeyRange.bound(p,p+'￿');
 const write=async fn=>{const d=await open();if(!d)return fn(null);return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.oncomplete=()=>res();t.onerror=t.onabort=()=>rej(t.error||new Error('存储出错'));fn(t.objectStore('kv'))})};
 return{
  ready:open,
  isMem:()=>memOnly,
  async get(k){const d=await open();return d?rq(d.transaction('kv').objectStore('kv').get(k)):mem.get(k)},
  set(k,v){return write(s=>{if(s)s.put(v,k);else mem.set(k,v)})},
  del(k){return write(s=>{if(s)s.delete(k);else mem.delete(k)})},
  async list(p){const d=await open();if(!d)return[...mem.keys()].filter(k=>k.startsWith(p)).sort().map(k=>({k,v:mem.get(k)}));
   const s=d.transaction('kv').objectStore('kv'),[ks,vs]=await Promise.all([rq(s.getAllKeys(rng(p))),rq(s.getAll(rng(p)))]);return ks.map((k,i)=>({k,v:vs[i]}))},
  async keys(p){const d=await open();if(!d)return[...mem.keys()].filter(k=>k.startsWith(p)).sort();return rq(d.transaction('kv').objectStore('kv').getAllKeys(rng(p)))},
  delAll(p){return write(s=>{if(s)s.delete(rng(p));else[...mem.keys()].forEach(k=>{if(k.startsWith(p))mem.delete(k)})})}
 }})();
const tailNo=k=>+k.slice(k.lastIndexOf('/')+1);
const meta=s=>{const o={title:s.title,created:s.created,updated:s.updated,kind:s.kind||'pdf',n:s.n,outline:s.outline,done:s.done||0,subject:s.subject||''};if(s.po)o.po=s.po;if(s.pack){o.pack=s.pack;o.pv=s.pv||0}if(s.hidden)o.hidden=true;return o};
/* slim: the cloud copy keeps a question's picture in a document of its own, so the part stays small */
const partBody=(p,slim)=>({...(p.uk?{uk:p.uk}:{}),i:p.i,title:p.title,md:p.md,sug:p.sug||[],known:p.known||[],qas:(p.qas||[]).map(q=>({id:q.id,quotes:q.quotes||[],quote:q.quote||'',...(q.img?{img:slim?'@':q.img}:{}),block:q.block??-1,thread:q.thread.map(t=>({q:t.q,a:t.a||'',quote:t.quote||'',sug:t.sug||[],pk:t.pk??null,pb:t.pb??-1}))}))});
const store={
 async list(all){
  let L;
  if(remote){const q=await sCol().get();L=q.docs.map(d=>({...d.data(),id:d.id}))}
  else L=(await kv.list('s/')).map(e=>({...e.v,id:e.k.slice(2)}));
  return L.filter(x=>all||!x.hidden).map(x=>({id:x.id,title:x.title,updated:x.updated||0,created:x.created||0,n:(x.outline||[]).length,done:x.done||0,subject:x.subject||'',kind:x.kind||'pdf',pack:x.pack||'',pv:x.pv||0,hidden:!!x.hidden,units:(x.outline||[]).slice(0,4).map(u=>u.title)})).sort((a,b)=>b.updated-a.updated)},
 async patchMeta(id,o){if(remote){const r=sCol().doc(id),d=await r.get();if(d.exists)await queued(id,()=>r.set({...d.data(),...o}));return}const v=await kv.get('s/'+id);if(v)await kv.set('s/'+id,{...v,...o})},
 async load(id){
  if(remote){const d=await sCol().doc(id).get();if(!d.exists)return null;const x=d.data(),s={...x,id};
   const [pq,rq]=await Promise.all([sCol().doc(id).collection('pages').get(),sCol().doc(id).collection('parts').get()]);
   let pages=pq.docs.map(x=>({k:+x.id,...x.data()})).sort((a,b)=>a.k-b.k).map(x=>({raw:x.raw||'',tx:x.tx||''}));
   if(!pages.length&&Array.isArray(x.pages))pages=x.pages.map(t=>({raw:'',tx:String(t||'')}));
   let pos=null;try{const pd=await sCol().doc(id).collection('ui').doc('pos').get();if(pd.exists)pos=pd.data()}catch(e){}
   const parts=rq.docs.map(x=>({...x.data()})).sort((a,b)=>a.i-b.i);
   if(parts.some(p=>(p.qas||[]).some(q=>q.img))){const m={};try{(await sCol().doc(id).collection('qimgs').get()).docs.forEach(x=>{m[x.id]=(x.data()||{}).d||''})}catch(e){}
    parts.forEach(p=>(p.qas||[]).forEach(q=>{if(q.img)q.img=m[q.id]||'@'}))}
   return{s,pages,pos,parts}}
  const s0=await kv.get('s/'+id);if(!s0)return null;
  const [pg,pt,im,pos]=await Promise.all([kv.list('pg/'+id+'/'),kv.list('pt/'+id+'/'),kv.list('im/'+id+'/'),kv.get('ui/'+id)]),pages=[];
  pg.forEach(e=>{pages[tailNo(e.k)]={raw:e.v.raw||'',tx:e.v.tx||''}});
  for(let k=0;k<pages.length;k++)if(!pages[k])pages[k]={raw:'',tx:''};
  im.forEach(e=>{const p=pages[tailNo(e.k)];if(p)p.imgs=(e.v||[]).map(x=>new Blob([x.b],{type:x.t||'image/jpeg'}))});
  return{s:{...s0,id},pages,pos:pos||null,parts:pt.map(e=>e.v).filter(Boolean).sort((a,b)=>a.i-b.i)}},
 saveSession(s){s.updated=Date.now();const body=meta(s);
  if(remote)return queued(s.id,()=>sCol().doc(s.id).set(body));
  return queued(s.id,()=>kv.set('s/'+s.id,body))},
 savePage(sid,k,pg){const body={raw:pg.raw||'',tx:pg.tx||''};
  if(remote)return queued(sid+'/pg',()=>sCol().doc(sid).collection('pages').doc(pad(k)).set(body));
  return queued(sid+'/pg',()=>kv.set('pg/'+sid+'/'+pad(k),body))},
 saveImgs(sid,k,blobs){/* page pictures are kept only in this browser: the cloud copy holds text */
  if(remote||!blobs||!blobs.length)return Promise.resolve();
  return queued(sid+'/im',async()=>{const v=[];for(const b of blobs)v.push({t:b.type||'image/jpeg',b:await b.arrayBuffer()});await kv.set('im/'+sid+'/'+pad(k),v)})},
 savePart(sid,p){const body=partBody(p,remote);if(String(sid).startsWith('pk_')){body.md='';body.sug=[]}
  if(remote)return queued(sid+'/'+p.i,()=>sCol().doc(sid).collection('parts').doc(pad(p.i)).set(body));
  return queued(sid+'/'+p.i,()=>kv.set('pt/'+sid+'/'+pad(p.i),body))},
 saveQImg(sid,qid,d){/* a cloud document holds 256 KiB at most: the picture is shrunk until its text fits */
  if(!remote||!okImg(d))return Promise.resolve();
  return queued(sid+'/qi',async()=>{const s=await fitImg(d);if(s)await sCol().doc(sid).collection('qimgs').doc(qid).set({d:s})}).catch(()=>{})},
 delQImg(sid,qid){if(!remote)return Promise.resolve();return queued(sid+'/qi',()=>sCol().doc(sid).collection('qimgs').doc(qid).delete()).catch(()=>{})},
 savePos(sid,o){if(remote)return queued(sid+'/pos',()=>sCol().doc(sid).collection('ui').doc('pos').set(o));return queued(sid+'/pos',()=>kv.set('ui/'+sid,o))},
 async del(id,tomb){
  if(remote){for(const c of ['pages','parts','ui','qimgs']){const q=await sCol().doc(id).collection(c).get();for(const d of q.docs)await sCol().doc(id).collection(c).doc(d.id).delete()}if(tomb)await sCol().doc(id).set(tomb);else await sCol().doc(id).delete();return}
  for(const p of ['pg/','pt/','im/'])await kv.delAll(p+id+'/');await kv.del('ui/'+id);
  if(tomb)await kv.set('s/'+id,tomb);else await kv.del('s/'+id)},
 async trim(sid,n,m=n){/* drop pages numbered n and above and parts numbered m and above (a record that got shorter) */
  if(remote){for(const [c,lim] of [['pages',n],['parts',m]]){const q=await sCol().doc(sid).collection(c).get();for(const d of q.docs)if(+d.id>=lim)await sCol().doc(sid).collection(c).doc(d.id).delete()}return}
  for(const [p,lim] of [['pg/',n],['im/',n],['pt/',m]])for(const k of await kv.keys(p+sid+'/'))if(tailNo(k)>=lim)await kv.del(k)}
};
async function fitImg(d,lim=230000){
 if(d.length<=lim)return d;
 for(const [m,q] of [[1280,.8],[1024,.74],[820,.68],[640,.6],[480,.5],[320,.45]]){try{const s=await toJpeg(d,m,q);if(s.length<=lim)return s}catch(e){return''}}
 return''}
async function migrateLS(){/* records an earlier version left in localStorage */
 if(remote||pref('migr')||kv.isMem())return;let o=null;try{o=JSON.parse(localStorage.getItem(LS)||'null')}catch(e){}
 if(o&&typeof o==='object')for(const [id,x] of Object.entries(o)){if(!x||!x.s||await kv.get('s/'+id))continue;
  await kv.set('s/'+id,x.s);
  for(const [k,p] of (x.pages||[]).entries())if(p)await kv.set('pg/'+id+'/'+pad(k),{raw:p.raw||'',tx:p.tx||''});
  for(const p of (x.parts||[]))if(p)await kv.set('pt/'+id+'/'+pad(p.i),p);
  if(x.pos)await kv.set('ui/'+id,x.pos)}
 pref('migr','1')}

/* ---------- archives: every record in one .gewu.json file, to move between Claude, a browser, another account ---------- */
const GAP_MD='> 这一小节在导入的存档里还没有讲过。点下面的“重讲这一小节”，现在就讲。';
async function exportArchive(ids){
 const L=(await store.list()).filter(x=>!ids||ids.includes(x.id)),items=[];
 for(const x of L){const d=await store.load(x.id);if(!d)continue;
  if(x.kind==='pack'&&!d.parts.some(p=>(p.qas||[]).length))continue;/* a resource pack nobody asked anything in: the lessons come with the page, there is nothing of the student's to keep */
  items.push({s:{...meta(d.s),id:x.id},pages:d.pages.map(p=>({raw:p.raw||'',tx:p.tx||''})),parts:d.parts.map(p=>partBody(p,false)).map(p=>({...p,qas:p.qas.map(q=>q.img==='@'?(({img,...r})=>r)(q):q)})),pos:d.pos||null})}
 return{app:'gewu',v:4,at:Date.now(),items}}
function archiveItem(it){/* one record of an archive, from this version or from the standalone v3 edition, in the shape this version stores.
 An archive is a file that may come from anywhere: every field is rebuilt here with the type the page expects, ids are plain words, pictures are plain base64 images. */
 const s0=it&&it.s;if(!s0||typeof s0!=='object'||s0.id==null)return null;
 const str=(v,n=1e7)=>typeof v==='string'?v.slice(0,n):'',int=(v,d)=>v==null||v===''||!Number.isFinite(+v)?d:Math.trunc(+v),strs=(a,n,m)=>(Array.isArray(a)?a:[]).filter(x=>typeof x==='string').slice(0,n).map(x=>x.slice(0,m)),word=v=>/^[\w-]{1,40}$/.test(String(v))?String(v):'';
 const outline=(Array.isArray(s0.outline)?s0.outline:[]).filter(u=>u&&u.title).map(u=>{const f=Math.max(1,int(u.from,1));return{title:String(u.title).slice(0,120),from:f,to:Math.max(f,int(u.to,f))}});if(!outline.length)return null;
 const pack=s0.kind==='pack',pages=(Array.isArray(it.pages)?it.pages:[]).map(p=>({raw:str(p&&p.raw),tx:str(p&&p.tx),img:p&&okImg(p.img)?p.img:''}));
 const qa=q=>({id:word(q.id)||uid8(),quotes:(Array.isArray(q.quotes)?q.quotes:[]).filter(x=>x&&typeof x.text==='string'&&x.text).slice(0,8).map(x=>({text:x.text,part:Math.max(0,int(x.part,0)),block:int(x.block,-1),src:x.src==='ans'?'ans':'lesson'})),quote:str(q.quote),...(okImg(q.img)?{img:q.img}:{}),block:int(q.block,-1),
  thread:q.thread.filter(t=>t&&typeof t==='object').map(t=>({q:str(String(t.q||'')),a:str(t.a),quote:str(t.quote),sug:strs(t.sug,6,400),pk:int(t.pk,null),pb:int(t.pb,-1)}))});
 const qas=p=>(Array.isArray(p.qas)?p.qas:[]).filter(q=>q&&q.id!=null&&Array.isArray(q.thread)&&q.thread.length).map(qa).filter(q=>q.thread.length);
 let parts=[];
 if(pack)parts=(Array.isArray(it.parts)?it.parts:[]).filter(p=>p&&p.uk!=null).map(p=>({uk:String(p.uk).slice(0,40),i:Math.max(0,int(p.i,0)),title:str(p.title,120),md:'',sug:[],known:strs(p.known,80,200),qas:qas(p)}));
 else{const by={};(Array.isArray(it.parts)?it.parts:[]).forEach(p=>{if(p&&Number.isInteger(p.i)&&p.i>=0&&p.i<outline.length&&(p.md||(p.qas||[]).length))by[p.i]=p});
  const last=Math.max(-1,...Object.keys(by).map(Number));
  for(let i=0;i<=last;i++){const p=by[i]||{};parts.push({i,title:str(p.title,120)||outline[i].title,md:str(p.md)||GAP_MD,sug:strs(p.sug,6,400),known:strs(p.known,80,200),qas:qas(p)})}}
 const po=int(s0.po,0)||int(s0.pageOffset,0)||0,o=it.pos&&typeof it.pos==='object'?it.pos:null,ca=o&&o.ca&&typeof o.ca==='object'?{sel:str(o.ca.sel,200),off:int(o.ca.off,0)}:'';
 const pos=o?{i:Math.max(0,int(o.i,0)),b:Math.max(0,int(o.b,0)),act:Math.max(0,int(o.act,0)),card:word(o.card),ca,off:int(o.off,0),t:int(o.t,0)}:null;
 const kind=pack?'pack':s0.kind==='md'?'text':/^(pdf|pptx|img|text|epub|docx)$/.test(s0.kind)?s0.kind:'pdf',pk=pack?word(s0.pack)||word(String(s0.id).slice(3)):'';
 if(pack&&!pk)return null;
 return{s:{id:pack?'pk_'+pk:word(s0.id)||'s'+Date.now().toString(36)+uid8().slice(0,4),title:(str(String(s0.title||''),80)||'未命名'),created:int(s0.created,0)||Date.now(),updated:int(s0.updated,0)||Date.now(),kind,n:pages.length||Math.max(0,int(s0.n,0)),outline,done:pack?outline.length:parts.length,subject:str(String(s0.subject||''),20),...(po?{po}:{}),...(pack?{pack:pk,pv:Math.max(0,int(s0.pv,0))}:{})},pages,parts,pos}}
async function importArchive(data,onStep){
 const items=Array.isArray(data&&data.items)?data.items:(data&&data.s?[data]:[]);if(!items.length)throw new Error('这个文件里没有学习记录');
 const have=new Map((await store.list(true)).map(x=>[x.id,x])),ids=[];let skip=0;
 for(const [j,it] of items.entries()){
  const c=archiveItem(it);if(!c){skip++;continue}
  if(onStep)onStep(j+1,items.length,c.s.title);
  if(c.s.kind==='pack'&&!(await packUnits(c.s.pack))){skip++;continue}
  let id=c.s.id;const old=have.get(id);
  if(old&&!old.hidden&&c.s.kind!=='pack'&&(old.updated||0)>c.s.updated){id='s'+Date.now().toString(36)+uid8().slice(0,4);c.s.title=(c.s.title+'（存档）').slice(0,80)}
  await store.saveSession({...c.s,id});
  for(const [k,p] of c.pages.entries()){await store.savePage(id,k,p);if(p.img&&!remote){const b=durlBlob(p.img);if(b)await store.saveImgs(id,k,[b])}}
  for(const p of c.parts){await store.savePart(id,p);if(remote)for(const q of p.qas)if(q.img)await store.saveQImg(id,q.id,q.img)}
  if(c.pos)await store.savePos(id,c.pos);
  if(old&&id===c.s.id)await store.trim(id,c.pages.length,c.parts.length);
  ids.push(id)}
 return{n:ids.length,skip,ids}}
/* records that the standalone v3 edition left in this browser (its own IndexedDB) */
function oldDb(){return new Promise(res=>{try{
 if(kv.isMem()||!indexedDB.databases){res(null);return}/* no storage here (a sandboxed preview, private mode): nothing to look for */
 indexedDB.databases().then(L=>{if(!L.some(d=>d.name==='gewu_study_db_v3')){res(null);return}
  const r=indexedDB.open('gewu_study_db_v3');r.onsuccess=()=>{const d=r.result;if(d.objectStoreNames.contains('sessions'))res(d);else{d.close();res(null)}};r.onerror=r.onblocked=()=>res(null)},()=>res(null))}catch(e){res(null)}})}
const idbAll=(d,st,idx,key)=>new Promise(res=>{try{const s=d.transaction(st).objectStore(st),q=idx?s.index(idx).getAll(IDBKeyRange.only(key)):s.getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])}catch(e){res([])}});
async function oldList(){const d=await oldDb();if(!d)return[];const L=await idbAll(d,'sessions');d.close();return L.filter(s=>s&&s.id&&s.title)}
async function oldItem(s){const d=await oldDb();if(!d)return null;const [pp,rr]=await Promise.all([idbAll(d,'pages','by_sid',s.id),idbAll(d,'parts','by_sid',s.id)]);d.close();
 const pages=[];pp.forEach(p=>{pages[p.k]=p});for(let k=0;k<pages.length;k++)if(!pages[k])pages[k]={raw:'',tx:''};
 return{s,pos:s.pos||null,pages,parts:rr}}
