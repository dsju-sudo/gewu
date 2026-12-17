#!/usr/bin/env python3
"""构建格物：以 src/base.html（v2.33）为底，打上 src/ 里的模块和下面的补丁。每个补丁必须恰好匹配一次。

用法：python build.py [--packs 资料包文件夹]   （默认用 packs/ 里的示例资料包）
输出：dist/格物.html、dist/格物-离线版.html、dist/格物-小帮手.pyw
"""
import re, sys, base64, gzip, pathlib

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'
html = (SRC / 'base.html').read_text(encoding='utf-8')  # 格物 v2.33（Claude artifact 版），下面的补丁在它上面改
rd = lambda n: (SRC / n).read_text(encoding='utf-8')
fails = []

def rep(name, old, new, count=1):
    global html
    n = html.count(old)
    if n != count:
        fails.append(f'{name}: expected {count} match(es), found {n}')
        return
    html = html.replace(old, new)

def cut(name, start, end, new):
    """replace everything from the marker `start` up to (not including) the marker `end`"""
    global html
    if html.count(start) != 1 or html.count(end) != 1:
        fails.append(f'{name}: markers found {html.count(start)}/{html.count(end)} times')
        return
    a, b = html.index(start), html.index(end)
    if a >= b:
        fails.append(f'{name}: markers out of order'); return
    html = html[:a] + new + html[b:]

def sub(name, pattern, new, flags=0):
    global html
    html, n = re.subn(pattern, lambda m: new, html, flags=flags)
    if n != 1:
        fails.append(f'{name}: regex matched {n} times')

VER = 'v4.4'
# ---------- head ----------
sub('comment', r'<!-- 格物 · 课件学习 v2\.33[^\n]*-->',
    '<!-- 格物 · 课件学习 ' + VER + '，2026-12-16。开源项目，源码和说明见 README。三种用法：'
    '① 发给 Claude 时说：原样发布成 artifact，声明 db、user、sample、downloads 四个能力，sample 要开 images。在 Claude 里打开时自动用内置的 Claude，学习记录存在云端。'
    '② 直接用浏览器打开这个文件：点右上角“AI 设置”，填自己的接口地址、API Key 和模型（OpenAI 兼容、Claude、Gemini、本地 Ollama 都行）；没有 API 也能用“网页版 AI”，把任务复制到 ChatGPT、Gemini 等网页对话里，再把回答粘贴回来。学习记录存在这个浏览器里，可以在“学习记录”里打包备份带走。'
    '③ Windows 上双击“格物-小帮手.pyw”，可以用自己的 ChatGPT 订阅自动讲解。'
    '这个文件不带解析组件和资料包：公式、PDF 等组件用到时从网上加载；资料包要放在页面旁边的 packs/ 文件夹里才有。要断网也能用，请用文件名里带“离线版”的那个文件。 -->')
sub('meta', r'<meta name="claude:search" content="[^"]*">',
    '<meta name="claude:search" content="格物是一个课件学习页面：左边是一小节一小节的讲解，右边是一格一格可折叠的问答卡片，选中讲解里的文字或公式就能追问，也能对照课件原页框选一块来问。可以导入 PDF、PPTX、Word、EPUB 或截图。在 Claude 里打开时用内置的 Claude 讲解；单独用浏览器打开时，可以接入自己的 API 和模型。夜间书桌风格，深色背景配白色文字和红色强调。">')
rep('theme-init', "<script>\nwindow.MathJax={",
    "<script>\ntry{var t0=localStorage.getItem('gewu.theme')||localStorage.getItem('gewu3.theme');if(t0==='dark'||t0==='light')document.documentElement.dataset.theme=t0}catch(e){}\nwindow.MathJax={")
rep('css', '</style>\n</head>', rd('add.css') + '</style>\n</head>')

# ---------- body ----------
rep('seal', 'title="格物 v2.33"', f'title="格物 {VER}"')
rep('header-buttons',
    ' <div class="fsz" title="讲解字号"><button id="fsDn" aria-label="字号减小">A−</button><button id="fsUp" aria-label="字号加大">A＋</button></div>\n',
    ' <button id="origBtn" title="在讲解上方打开课件原页，对照着看" hidden>原稿</button>\n'
    ' <button id="pedBtn" title="讲解的深浅、学科类型和额外要求">讲法</button>\n'
    ' <button id="apiBtn" title="用哪个 AI 来讲：内置的 Claude，或者自己的接口和模型"><i class="adot" id="apiDot"></i><span id="apiLab">AI 设置</span></button>\n'
    ' <div class="fsz" title="讲解字号，深色或浅色"><button id="fsDn" aria-label="字号减小">A−</button><button id="fsUp" aria-label="字号加大">A＋</button><button id="themeBtn" aria-label="切换深色和浅色" title="切换深色 / 浅色">◐</button></div>\n')
rep('left-wrap-open', ' <section id="left"><div id="backBar">',
    ' <div id="leftCol">\n'
    '  <div id="orig">\n'
    '   <div class="obar"><b>原稿对照</b><button id="origPrev" aria-label="上一页">‹</button><select id="origSel" aria-label="页码"></select><button id="origNext" aria-label="下一页">›</button>'
    '<button id="origSync" title="跳到正在读的这一小节对应的页">本节的页</button><span class="sp"></span>'
    '<button id="cropBtn" title="在课件原页上拖一个框（图、公式、例题），带着这块画面去提问">框选提问</button>'
    '<button id="ocrBtn" title="把这一页转写成文字和 LaTeX 公式">转写本页</button>'
    '<span class="fsz"><button id="zmOut" aria-label="缩小">−</button><button id="zmV" title="回到 100%">100%</button><button id="zmIn" aria-label="放大">＋</button></span>'
    '<button id="origClose" class="ghost" aria-label="收起原稿">✕</button></div>\n'
    '   <div id="origStage"></div>\n'
    '   <div id="origRz" title="上下拖动，调整原稿的高度"></div>\n'
    '  </div>\n'
    '  <section id="left"><div id="backBar">')
rep('left-wrap-close', '<div id="lessonWrap"></div></section>\n', '<div id="lessonWrap"></div></section>\n </div>\n')
rep('imp-file', '<input type="file" id="fileIn" multiple accept=".pdf,.pptx,.ppt,application/pdf,image/*">\n   <strong>点这里选文件，或把文件拖进来</strong>PDF、PPTX，或多张课件截图</label>\n'
    '  <p class="note">公式多的课件用 PDF 最准。老版 .ppt 请先在 PowerPoint 里另存为 PDF。</p>',
    '<input type="file" id="fileIn" multiple accept=".pdf,.pptx,.ppt,.docx,.doc,.epub,.md,.markdown,.txt,application/pdf,image/*">\n   <strong>点这里选文件，或把文件拖进来</strong>PDF、PPTX、Word（.docx）、EPUB、Markdown / TXT，或多张课件截图</label>\n'
    '  <div id="shotBar" hidden><span>已粘贴 <b>0</b> 张截图</span><button id="shotGo" class="pri">用这些截图开始</button><button id="shotClr">清空</button></div>\n'
    '  <p class="note">也可以直接按 Ctrl+V 粘贴截图。公式多的课件用 PDF 最准；整本教材的 PDF 会先问你要学哪几页。老版 .ppt / .doc 请先另存为 PDF。</p>')
rep('imp-row', '  <div class="row"><span class="sp"></span><button id="impClose">关闭</button></div>\n </div>\n <div id="impRun" hidden>',
    '  <div class="row"><button id="impBak" class="ghost" title="读入之前用“打包备份”存下的 .gewu.json 文件">从备份存档恢复</button><span class="sp"></span><button id="impClose">关闭</button></div>\n </div>\n'
    ' <div id="impScope" hidden>\n'
    '  <p class="note" id="scopeInfo"></p>\n'
    '  <div class="grid2"><div class="field"><label id="scopeFromL">从第几页</label><input type="number" id="scopeFrom" min="1" value="1"></div><div class="field"><label id="scopeToL">到第几页</label><input type="number" id="scopeTo" min="1" value="1"></div></div>\n'
    '  <div class="field" id="scopeTocWrap" hidden><label><span>原书目录（勾选要学的章节，上面的范围会跟着变）</span><button type="button" id="scopeAll" class="mini">全选 / 全不选</button></label><div class="tocpick" id="scopeToc"></div></div>\n'
    '  <div class="field"><label>怎么分小节</label><select id="scopeMode"><option value="ai">让 AI 按内容划分（适合课件和单独一章）</option><option value="toc">按原书目录划分（快，不花额度，适合整本教材）</option><option value="fixed">按页数划分（每两页一小节）</option></select></div>\n'
    '  <p class="note">页数很多时，每一页都要读一下，会比较久。建议一次只导入一章，学完再导下一章。</p>\n'
    '  <div class="row"><button id="scopeCancel">重选文件</button><span class="sp"></span><button id="scopeGo" class="pri">开始导入</button></div>\n'
    ' </div>\n <div id="impRun" hidden>')
rep('imp-step', '<li><i></i><span>请 Claude 划分小节</span></li>', '<li><i></i><span>划分小节</span></li>')
rep('exp-modal', ' <div id="xProg" class="note" style="min-height:22px"></div>\n <div class="row"><button class="pri" id="xPdf">导出 PDF</button><button id="xMd">导出 Markdown</button>',
    ' <p class="note" id="xPrintNote" hidden>“打印版 PDF”会打开浏览器的打印窗口，在打印机里选“另存为 PDF”：这样存下来的文件，文字可以复制和搜索。</p>\n'
    ' <div id="xProg" class="note" style="min-height:22px"></div>\n <div class="row"><button class="pri" id="xPdf">导出 PDF</button><button id="xPrint" hidden>打印版 PDF</button><button id="xMd">导出 Markdown</button>')
rep('list-modal', '<div class="modal" id="listM"><div class="dlg">\n <h2>学习记录</h2>\n <ul class="slist" id="slist"></ul>\n <div class="row"><button id="newImp" class="pri">导入新课件</button><span class="note" id="verNote">版本 v2.33</span>',
    '<div class="modal" id="listM"><div class="dlg wide">\n <h2>学习记录</h2>\n <ul class="slist" id="slist"></ul>\n <div id="oldNote" class="okmsg" hidden></div>\n'
    ' <div class="row"><button id="newImp" class="pri">导入新课件</button><button id="bakAll" title="把全部学习记录存成一个文件：换电脑、换浏览器、换账号都能恢复">打包备份</button><button id="bakIn" title="读入之前存下的 .gewu.json 存档">导入存档</button><span class="note" id="verNote">版本 ' + VER + '</span>')
rep('modals', '<div id="toast"></div>', rd('modals.html') + '<div id="toast"></div>')

# ---------- script: helpers ----------
PREF = "const pref=(k,v)=>{try{if(v===undefined)return localStorage.getItem('gewu.'+k);localStorage.setItem('gewu.'+k,v)}catch(e){return null}};\n"
rep('pref-move-out', PREF, '')
OKIMG = "const okImg=s=>typeof s==='string'&&s.length<8e6&&/^data:image\\/(?:png|jpe?g|webp|gif|bmp);base64,[A-Za-z0-9+\\/]+=*$/.test(s);/* a picture kept with a question: only a plain base64 image may reach the page's HTML (archives come from files) */\n"
rep('pref-move-in', "const timeout=(p,ms,what)=>", PREF + OKIMG + "const timeout=(p,ms,what)=>")
rep('style-head', '你是耐心的大学家教，正在辅导「@@SUB@@」这门课，学生这门课和数学的基础都很弱。讲解规则：', '你是@@WHO@@，正在辅导「@@SUB@@」这门课，@@LEVEL@@讲解规则：')
eng = rd('engine.js')
gentle = re.search(r"gentle:\{who:'耐心的大学家教',level:'学生这门课和数学的基础都很弱。',rules:`(.*?)`\}", eng, re.S).group(1)
rep('style-rules', gentle + '\n', '@@RULES@@\n')
rep('errmsg', "const errMsg=e=>!e?'未知错误':e.code==='rate_limited'?", "const errMsg=e=>!e?'未知错误':e.api&&e.message?e.message:e.code==='rate_limited'?")

# ---------- script: storage and the AI ----------
cut('storage', '/* ---------- storage ---------- */', '/* ---------- Claude ---------- */', rd('store.js') + '\n')
cut('engine', '/* ---------- Claude ---------- */', '/* ---------- markdown + math ---------- */', eng)
rep('mjready', "document.querySelectorAll('.body,.ans,.quote,.chead,.turnq').forEach(typeset)", "document.querySelectorAll('.body,.ans,.quote,.chead,.turnq,.ocard').forEach(typeset)")

# ---------- script: lesson ----------
rep('sethead',
    " $('#sessBtn').textContent=S?(S.subject?S.subject+' · ':'')+S.title:'还没有学习记录';\n"
    " const miss=S?pages.filter(p=>!p.tx&&!(p.imgs&&p.imgs.length)).length:0,todo=S?pages.filter(p=>!p.tx&&p.imgs&&p.imgs.length).length:0,c=$('#bgChip');",
    " $('#sessBtn').textContent=S?(S.subject?S.subject+' · ':'')+S.title:'还没有学习记录';\n"
    " $('#origBtn').hidden=!hasOrig();apiBadge();\n"
    " const see=!!S&&imgMax()>0,miss=see?pages.filter(p=>!p.tx&&!(p.imgs&&p.imgs.length)).length:0,todo=see&&bgWanted()?pages.filter(p=>!p.tx&&p.imgs&&p.imgs.length).length:0,c=$('#bgChip');")
rep('hero-btn', ' <div><button class="pri" id="emImp" style="min-height:50px;padding:8px 26px;font-size:17px">导入课件</button></div>',
    ' ${useApi()&&!apiReady()?\'<div class="need"><span>现在是用浏览器直接打开的：先填好 AI 接口和模型，才能讲解和答疑。</span><button id="emApi" class="pri">AI 设置</button></div>\':\'\'}\n'
    ' <div><button class="pri" id="emImp" style="min-height:50px;padding:8px 26px;font-size:17px">导入课件</button></div>')
rep('hero-how', '<span>PDF、PPTX 或截图，自动分成小节</span>', '<span>PDF、PPTX、Word、EPUB 或截图，自动分成小节</span>')
rep('render-empty', "if(!S){W.innerHTML=heroHTML();$('#emImp').onclick=openImport;renderRight();return}",
    "if(!S){W.innerHTML=heroHTML();$('#emImp').onclick=openImport;const ea=$('#emApi');if(ea)ea.onclick=openApi;const er=$('#emRelay');if(er)er.onclick=()=>openSubscription();if(origOn)closeOrig();renderRight();return}")
rep('render-full', " parts.forEach(p=>mountPart(p));renderToc();renderDock();renderRight()}\nfunction renderToc(){",
    " parts.forEach(p=>mountPart(p));renderToc();renderDock();renderRight();if(origOn)drawOrig()}\nfunction renderToc(){")
rep('dock-next',
    "<button class=\"pri\" id=\"goNext\">${d?'继续讲解':'开始讲解'}</button>`;$('#goNext').onclick=()=>teach(d)}",
    "${hasOrig()?'<button id=\"dockOrig\" title=\"先看看这一小节的课件原页\">看原稿</button>':''}<button class=\"pri\" id=\"goNext\">${d?'继续讲解':'开始讲解'}</button>`;$('#goNext').onclick=()=>teach(d);const od=$('#dockOrig');if(od)od.onclick=()=>openOrig((S.outline[d].from||1)-1)}")
rep('part-pill', " a.innerHTML=`<div class=\"pk\">第 ${p.i+1} 小节</div><h2 class=\"ptitle\">",
    " const u=(S&&S.outline[p.i])||{},pill=hasOrig()&&u.from?`<button class=\"opill\" data-orig title=\"在上方打开这一小节对应的课件原页\">原稿 第 ${pageNo(u.from-1)}${u.to>u.from?'–'+pageNo(u.to-1):''} 页</button>`:'';\n"
    " a.innerHTML=`<div class=\"pk\">第 ${p.i+1} 小节${pill}</div><h2 class=\"ptitle\">")
rep('part-pill-bind', " const r=a.querySelector('[data-redo]');if(r)r.onclick=()=>teach(p.i,true);\n",
    " const r=a.querySelector('[data-redo]');if(r)r.onclick=()=>teach(p.i,true);\n const ob=a.querySelector('[data-orig]');if(ob)ob.onclick=()=>openOrig(u.from-1);\n")

# ---------- script: teaching ----------
rep('unit-imgs', "const imgs=allTx?[]:idx.flatMap(k=>pages[k].imgs||[]).slice(0,maxImgs);", "const imgs=allTx?[]:idx.flatMap(k=>pages[k].imgs||[]).slice(0,imgMax());")
rep('teach-guard', " const u=S.outline[i];if(!u)return;\n const follow=redo||!parts.length;", " const u=S.outline[i];if(!u||needAI())return;\n const follow=redo||!parts.length;")
rep('teach-note', " body.innerHTML='<span class=\"note\">Claude 正在读这一节的课件，通常要等十几秒到一分钟…</span>';",
    " body.innerHTML=`<span class=\"note\">${AI()} 正在读这一节的课件，通常要等十几秒到一分钟…</span>`;")
rep('teach-ontext', "   onText:({text})=>{txt=text;const t=Date.now();if(t-last>500){last=t;shown=",
    "   onText:({text,think})=>{txt=text;const t=Date.now();if(!text){if(think&&t-last>500){last=t;const dn=$('#dockN');if(dn)dn.textContent='· 模型正在思考（已经想了 '+think.length+' 字）'}return}if(t-last>500){last=t;shown=")
rep('bg-guard', " if(bgOn||!S||!sample||!maxImgs)return;bgOn=true;const sid=S.id;setHead();", " if(bgOn||!S||!canAsk()||!imgMax()||!bgWanted())return;bgOn=true;const sid=S.id;setHead();")
rep('bg-loop', "   if(busy){await sleep(1500);continue}\n   const idx=pages.map((_,k)=>k).filter(k=>!pages[k].tx&&pages[k].imgs&&pages[k].imgs.length).slice(0,2);",
    "   if(busy){await sleep(1500);continue}\n   if(!imgMax()||!bgWanted())break;\n   const idx=pages.map((_,k)=>k).filter(k=>!pages[k].tx&&pages[k].imgs&&pages[k].imgs.length).slice(0,2);")
rep('bg-call', "   const r=await sample(prompt,{...BEST,signal:life.signal,images:idx.flatMap(k=>pages[k].imgs.slice(0,1)).slice(0,maxImgs)});",
    "   const r=await ask(prompt,{images:idx.flatMap(k=>pages[k].imgs.slice(0,1)).slice(0,imgMax())});")

# ---------- script: questions ----------
cut('slot', 'function slotNode(p,key){', 'const focusSlot=()=>', rd('slot.js'))
rep('addturn-guard', " if(q.busy){toast('这张卡片正在回答，等它答完再问下一个');return}\n const t=(text||'').trim();if(!t&&!o.quote)return;",
    " if(q.busy){toast('这张卡片正在回答，等它答完再问下一个');return}\n const t=(text||'').trim();if(!t&&!o.quote)return;\n if(needAI())return;")
rep('card-head', "”</span>`:''}${mdi(q.thread[0].q)}</span><span class=\"st\">", "”</span>`:''}${q.img?'<span class=\"qq\">［带图提问］</span>':''}${mdi(q.thread[0].q)}</span><span class=\"st\">")
rep('card-img', "</div>`:''}<div class=\"turns\"></div>",
    "</div>`:''}${okImg(q.img)?`<img class=\"qimg\" src=\"${q.img}\" alt=\"提问时带的图片\" title=\"点一下放大或缩小\">`:q.img?'<p class=\"tip\">这个问题的配图没有加载出来。</p>':''}<div class=\"turns\"></div>")
rep('card-img-bind', "  const T=el.querySelector('.turns');tp.forEach(k=>T.appendChild(turnNode(p,q,k,false)));",
    "  const T=el.querySelector('.turns');tp.forEach(k=>T.appendChild(turnNode(p,q,k,false)));\n  const qi=el.querySelector('.cbody>.qimg');if(qi)qi.onclick=()=>qi.classList.toggle('big');")
rep('card-del', "   p.qas=p.qas.filter(x=>x!==q);store.savePart(S.id,p);parts.forEach(markAsked);renderRight()}}",
    "   p.qas=p.qas.filter(x=>x!==q);store.savePart(S.id,p);if(q.img)store.delQImg(S.id,q.id);parts.forEach(markAsked);renderRight()}}")
rep('qa-prompt', "${q.quote?`学生在讲解里选中了这一处：「${q.quote}」\\n`:''}\n请只回答学生问的问题",
    "${q.quote?`学生${q.img?'指的是':'在讲解里选中了这一处'}：「${q.quote}」\\n`:''}${q.img?'学生附了一张图片（课件原页上框选的一块，或者题目、笔记的截图）。请先仔细看图里的公式、图形和文字，再回答。\\n':''}\n请只回答学生问的问题")
rep('qa-run', " try{const r=await ask(msgs,{cache:false,onText:({text})=>{t.a=cutQ(text)[0];",
    " const pic=okImg(q.img)?durlBlob(q.img):null;if(pic&&!canSee()&&k===q.thread.length-1&&!redo)toast('现在用的模型看不了图片，这次只发了文字。',5000);\n"
    " try{const r=await ask(msgs,{cache:false,images:pic&&canSee()?[pic]:undefined,forceImages:true,onText:({text})=>{t.a=cutQ(text)[0];")
rep('submit', "function submit(p,text,qt){\n const q={id:uid8(),quote:qt?qt.text:'',block:qt?qt.block:-1,thread:[{q:text||'这里看不懂，请一步一步解释。',a:''}]};\n",
    "function submit(p,text,qt){\n if(needAI())return;\n"
    " const q={id:uid8(),quote:qt?qt.text||'':'',block:qt?qt.block??-1:-1,thread:[{q:text||(qt&&qt.img&&!qt.text?'请讲讲这张图里的内容。':'这里看不懂，请一步一步解释。'),a:''}]};\n"
    " if(qt&&qt.img){q.img=qt.img;store.saveQImg(S.id,q.id,q.img)}\n")
rep('tray-guard', " const go=t=>{if(!clips.length)return;const p=parts[active]||parts[parts.length-1];", " const go=t=>{if(!clips.length||needAI())return;const p=parts[active]||parts[parts.length-1];")

# ---------- script: import section (whole) + the page viewer ----------
cut('import', '/* ---------- import ---------- */', '/* ---------- export ---------- */', rd('import.js') + rd('viewer.js'))

# ---------- script: export ----------
cut('export-libs', "const H2C=['lib/html2canvas.min.js'", 'let downloads=null,exporting=false;', '')
cut('export-needlib', 'function runLib(id,test){', "const xprog=m=>{$('#xProg').innerHTML=m};",
    "async function needLib(key,test,name){if(test())return;if(!(await ensureLib(key,test,30000)))throw new Error(name+'组件加载不了（'+(libErr||'加载后没有找到组件')+'）')}\n")
rep('export-open', "$('#xN').textContent=parts.length;$('#xCur').textContent=(parts[active]||parts[0]).title;xprog('');",
    "$('#xN').textContent=parts.length;$('#xCur').textContent=(parts[active]||parts[0]).title;xprog('');$('#xPrint').hidden=$('#xPrintNote').hidden=inClaude;")
rep('export-nosave', "if(!downloads){xprog('这个界面不能保存文件。请在浏览器里打开这个网站再导出。');return}", "if(!canSave()){xprog('这个界面不能保存文件。请在浏览器里打开这个网站再导出。');return}", count=2)
rep('export-need', "await needLib(()=>window.html2canvas,H2C,'截图','lib-h2c');await needLib(()=>window.jspdf&&window.jspdf.jsPDF,JSPDF,'PDF ','lib-jspdf');",
    "await needLib('h2c',()=>window.html2canvas,'截图');await needLib('jspdf',()=>window.jspdf&&window.jspdf.jsPDF,'PDF ');")
rep('export-saving', "xprog('文件已生成，请在弹出的窗口里确认保存。');", "xprog(downloads?'文件已生成，请在弹出的窗口里确认保存。':'文件已生成，正在保存到下载文件夹…');")
rep('export-save-pdf', "await downloads.save({filename:name,data:pdf.output('blob')});", "await saveFile(name,pdf.output('blob'));")
rep('export-save-md', "try{await downloads.save({filename:safeName(S.title)+(list.length===1&&parts.length>1?' - '+safeName(list[0].title):'')+'.md',data:s});xprog('已导出 Markdown。')}",
    "try{await saveFile(safeName(S.title)+(list.length===1&&parts.length>1?' - '+safeName(list[0].title):'')+'.md',s);xprog('已导出 Markdown。')}")
rep('export-q-img', "<span class=\"n\">${n+1}</span>${mdi(q.thread[0].q)}`);", "<span class=\"n\">${n+1}</span>${mdi(q.thread[0].q)}${okImg(q.img)?`<img src=\"${q.img}\" alt=\"\">`:''}`);")
rep('export-md-img', "    if(q.quote)s+=`> ${q.quote.replace(/\\n/g,'\\n> ')}\\n\\n`;\n", "    if(q.quote)s+=`> ${q.quote.replace(/\\n/g,'\\n> ')}\\n\\n`;\n    if(q.img)s+='（提问时带了一张图片）\\n\\n';\n")
PRINT = r'''async function exportPrint(){/* the browser's own print window: saved as PDF from there, the text stays selectable */
 if(exporting)return;const list=expList(),withQA=$('#xQA').checked,bs=['#xPdf','#xMd','#xPrint'].map(s=>$(s));exporting=true;bs.forEach(b=>{b.disabled=true});let host=null;
 try{xprog('<span class="spin"></span> 正在排版…');const b=await buildFlow(list,withQA);host=b.host;
  const defs=document.getElementById('MJX-SVG-global-cache'),css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n'),w=window.open('','_blank');
  if(!w)throw new Error('浏览器拦住了打印窗口。请允许这个页面弹出窗口，或者改用“导出 PDF”。');
  w.document.open();w.document.write(`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>${esc(S.title)}</title><style>${css.replace(/<\/style/gi,'')}
html,body{height:auto!important;overflow:visible!important;background:#fff!important;color:#1b1c20!important;display:block!important;color-scheme:light}
.exp{width:auto;max-width:700px;margin:0 auto;padding:6px 2px}
h1,h2,h3,h4,.x-ph,.x-q,.x-fq,.x-qtitle{break-after:avoid}.figbox,table,pre,blockquote,mjx-container[display=true]{break-inside:avoid}
@page{size:A4;margin:16mm 15mm}</style></head><body>${defs?defs.outerHTML:''}<div class="exp">${b.flow.innerHTML}</div></body></html>`);
  w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch(e){}},600);
  xprog('已打开打印窗口：在“打印机”里选“另存为 PDF”就能保存。')}
 catch(e){console.error(e);xprog('没能打开打印窗口：'+esc(e&&e.message||e))}
 finally{if(host)host.remove();exporting=false;bs.forEach(b=>{b.disabled=false})}}
'''
rep('export-print', "$('#expBtn').onclick=openExport;", PRINT + "$('#expBtn').onclick=openExport;$('#xPrint').onclick=exportPrint;")

# ---------- script: summaries, sessions ----------
rep('raw-parts', " const o=lsGet()[id];return o?(o.parts||[]).filter(Boolean):[]}", " return(await kv.list('pt/'+id+'/')).map(e=>e.v).filter(Boolean).sort((a,b)=>a.i-b.i)}")
rep('sum-nosave', "$('#sumMd').onclick=async()=>{if(!downloads){toast(", "$('#sumMd').onclick=async()=>{if(!canSave()){toast(")
rep('sum-save', "try{await downloads.save({filename:safeName('小结 - '+(one?sumData[0].title:(S.subject||'全部')))+'.md',data:t});toast('已导出')}",
    "try{await saveFile(safeName('小结 - '+(one?sumData[0].title:(S.subject||'全部')))+'.md',t);toast('已导出')}")
rep('sort-guard', "const un=L.filter(x=>!x.subject);if(!un.length||!sample||sorting)return false;", "const un=L.filter(x=>!x.subject);if(!un.length||!canAsk()||sorting)return false;")
rep('list-open', " const ul=$('#slist');if(!again)ul.innerHTML='<li><span class=\"spin\"></span></li>';$('#listM').classList.add('on');",
    " const ul=$('#slist');if(!again)ul.innerHTML='<li><span class=\"spin\"></span></li>';$('#listM').classList.add('on');if(!again)oldNote();")
rep('list-sort', "if(!again&&L.some(x=>!x.subject)&&sample){", "if(!again&&L.some(x=>!x.subject)&&canAsk()){")
rep('list-row', "<button data-sub>换科目</button><button data-ren>改名</button><button data-del>删除</button></li>`",
    "<button data-bak title=\"把这一份单独存成一个文件\">备份</button><button data-sub>换科目</button><button data-ren>改名</button><button data-del>删除</button></li>`")
rep('list-bak-bind', "  li.querySelector('.t').onclick=()=>{$('#listM').classList.remove('on');openSession(id)};\n",
    "  li.querySelector('.t').onclick=()=>{$('#listM').classList.remove('on');openSession(id)};\n  li.querySelector('[data-bak]').onclick=()=>doBackup([id],it.title);\n")
rep('open-pages', " S=d.s;S.n=S.n||d.pages.length;pages=d.pages.map(p=>({raw:p.raw||'',tx:p.tx||'',imgs:[]}));\n if(S.kind==='pptx'||S.kind==='text')pages.forEach(p=>{p.tx=p.tx||p.raw||' '});",
    " S=d.s;S.n=S.n||d.pages.length;pages=d.pages.map(p=>({raw:p.raw||'',tx:p.tx||'',imgs:p.imgs||[]}));origK=0;\n if(/^(pptx|text|epub|docx|md)$/.test(S.kind))pages.forEach(p=>{p.tx=p.tx||p.raw||' '});")
rep('open-end', " renderLesson();if(parts.length)setTimeout(restorePos,80);else posReady=true}", " renderLesson();if(parts.length)setTimeout(restorePos,80);else posReady=true;bgRun()}")

# ---------- script: resource packs can also be packed inside the file ----------
rep('pack-file', "function packUnits(pk){", "async function packFile(name){/* beside the page (packs/NAME.json), or packed inside this file (offline edition) */\n if(location.protocol!=='file:')try{const r=await fetch('packs/'+name+'.json',{cache:'no-cache'});if(r.ok)return await r.json()}catch(e){}\n const el=document.getElementById('pack-'+name);if(el)try{return JSON.parse(el.textContent)}catch(e){}\n return null}\nfunction packUnits(pk){")
rep('pack-units', "return packC[pk]=packC[pk]||(async()=>{try{const r=await fetch('packs/'+pk+'.json',{cache:'no-cache'});if(!r.ok)throw 0;const R=await r.json();", "return packC[pk]=packC[pk]||(async()=>{try{const R=await packFile(pk);")
rep('pack-manifest', " let M;try{const r=await fetch('packs/manifest.json',{cache:'no-cache'});if(!r.ok)return;M=await r.json()}catch(e){return}", " const M=await packFile('manifest');if(!M)return;")
rep('pack-open', " if(!S&&!importing)openSession(added[0].id)}", " if(!S&&!importing&&!(useApi()&&!apiReady()))openSession(added[0].id)}/* with no AI set up yet, the first screen keeps its pointer to the AI settings */")
rep('pack-toast', " toast(`已加入整理好的资料包：${added.map(x=>'「'+x.title+'」').join('、')}。在“学习记录”里打开。`,7000);", " if(remote||!kv.isMem())toast(`已加入整理好的资料包：${added.map(x=>'「'+x.title+'」').join('、')}。在“学习记录”里打开。`,7000);/* a browser that cannot store anything keeps its warning on screen instead */")
# ---------- script: settings (before boot) and boot ----------
rep('settings', '/* ---------- boot ---------- */\n', rd('settings.js') + '/* ---------- boot ---------- */\n')
cut('boot-mathjax', "(async()=>{await sleep(300);for(const u of ['https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-svg.js'", "const use=n=>{",
    "(async()=>{await sleep(300);if(await ensureLib('mathjax',()=>!!(window.MathJax&&MathJax.version),25000)||gone)return;\n"
    " toast('公式显示组件没加载出来，公式会暂时显示成代码。检查网络后刷新页面。',7000)})();\n")
rep('boot-db', " if(dbx&&uid){db=dbx;remote=true}\n if(S)return;\n if(!remote)toast('现在没有云端存储，学习记录只保存在这个浏览器里',5000);",
    " if(dbx&&uid){db=dbx;remote=true}\n apiBadge();\n if(!remote){await kv.ready();try{await migrateLS()}catch(e){console.warn(e)}}\n if(S)return;\n"
    " if(!remote&&kv.isMem())toast(boxed?'这里是预览窗口，存不了学习记录和 AI 设置，关掉就没了。要长期用，请把这个 HTML 文件下载到电脑上，用浏览器直接打开。':'这个浏览器现在存不了学习记录（无痕模式，或者存储被禁用了）。关掉页面前，请在“学习记录”里点“打包备份”存一份。',10000);\n"
    " else if(!remote&&inClaude)toast('现在没有云端存储，学习记录只保存在这个浏览器里',5000);")
rep('harness', "if(window.__mem)window.__t={syncPacks,sumOfMd};/* test harness only */",
    "if(window.__mem)window.__t={syncPacks,sumOfMd,store,kv,exportArchive,importArchive,archiveItem,looseJson,cutThink,chatUrl,modelsUrl,styleFor,apiCall,libUrls,bootP,state:()=>({S,pages,parts,active,remote,inClaude,useApi:useApi(),canAsk:canAsk(),imgMax:imgMax()})};/* test harness only */")

# ---------- 网页版 AI / ChatGPT 订阅（移植自 Astra 6.3 做的版本）----------
rep('relay-2', '.keyhint{color:var(--red);font-size:13px;line-height:1.55}\n', '.keyhint{color:var(--red);font-size:13px;line-height:1.55}\n' + rd('relay.css'))
rep('relay-3', '<div class="modal" id="apiM"><div class="dlg wide">\n <h2>AI 设置</h2>\n', '<div class="modal" id="apiM"><div class="dlg wide">\n <h2>AI 设置<button type="button" class="gwAccess" id="gwAccess" title="不用 API Key：用 ChatGPT / Antigravity 订阅（需小帮手），或网页版 AI">订阅 · 网页版</button></h2>\n')
rep('relay-4', ' <div class="row"><span class="sp"></span><button id="pedClose">取消</button><button id="pedSave" class="pri">保存</button></div>\n</div></div>\n', ' <div class="row"><span class="sp"></span><button id="pedClose">取消</button><button id="pedSave" class="pri">保存</button></div>\n</div></div>\n' + rd('relay.html'))
rep('relay-5', "const useApi=()=>!inClaude||apiStore.use==='api';\nconst canAsk=()=>useApi()?apiReady():!!sample;\n", "const useApi=()=>!inClaude||apiStore.use==='api';\nconst canAsk=()=>gwAddon()?true:useApi()?apiReady():!!sample;\n")
rep('relay-6', "const noVis={},vk=(c=apiCfg())=>c.id+'|'+(c.visionModel||c.model);\nconst canSee=()=>useApi()?apiReady()&&!noVis[vk()]:maxImgs>0;\nconst imgMax=()=>useApi()?(canSee()&&apiCfg().sendImgs!==false?5:0):maxImgs;\nconst bgWanted=()=>!useApi()||!!apiCfg().bgOcr;\nconst AI=()=>useApi()?'AI':'Claude';\n", "const noVis={},vk=(c=apiCfg())=>c.id+'|'+(c.visionModel||c.model);\nconst canSee=()=>gwAddon()?true:useApi()?apiReady()&&!noVis[vk()]:maxImgs>0;\nconst imgMax=()=>gwAddon()?(gwMode()==='claude'&&maxImgs?Math.min(maxImgs,5):5):useApi()?(canSee()&&apiCfg().sendImgs!==false?5:0):maxImgs;\nconst bgWanted=()=>!gwAddon()&&(!useApi()||!!apiCfg().bgOcr);/* 网页版 AI时不在后台调用模型；内置 Claude 和自己的接口照常转写 */\nconst AI=()=>gwAddon()?gwSubLabel():useApi()?'AI':'Claude';\n")
rep('relay-7', 'function needAI(){/* your own API chosen but not filled in yet: open the settings instead of failing */\n', "function needAI(){/* your own API chosen but not filled in yet: open the settings instead of failing */\n if(gwAddon()){if(gwBusy||gwWaiting){toast('请先完成上一次讲解或提问');return true}return false}\n")
rep('relay-8', "function apiBadge(){const d=$('#apiDot'),l=$('#apiLab');if(!d)return;\n", "function apiBadge(){const d=$('#apiDot'),l=$('#apiLab');if(!d)return;\n if(gwOwn()){const ready=gwMode()==='agy'?!!gwAccount.agy?.found&&!gwLapsed:gwMode()!=='plan'||(gwAccount.enabled&&!gwLapsed);d.className='adot '+(ready?'ok':'no');l.textContent=ready?gwSubLabel():'配置 AI';return}\n")
rep('relay-9', " else{d.className='adot'+(sample?' ok':'');l.textContent='Claude'}}\n", " else{d.className='adot'+(sample?' ok':'');l.textContent='Claude'}}\n" + rd('relay.js'))
rep('relay-10', 'async function ask(input,opts={}){\n', 'async function ask(input,opts={}){\n if(gwAddon())return gwAsk(input,opts);\n')
rep('relay-11', 'async function askJson(input,opts={}){\n', "async function askJson(input,opts={}){\n if(gwAddon())throw new Error('请改用本地分节或手动整理。');\n")
rep('relay-12', ' h=h.replace(/@@M(\\d+)@@/g,(_,i)=>{const t=keep[+i];return \'<span class="m" data-tex="\'+esc(t)+\'">\'+esc(t)+\'</span>\'});\n return window.DOMPurify?DOMPurify.sanitize(h,{ADD_ATTR:[\'data-tex\']}):esc(src)}\n', ' h=h.replace(/@@M(\\d+)@@/g,(_,i)=>{const t=keep[+i];return \'<span class="m" data-tex="\'+esc(t)+\'">\'+esc(t)+\'</span>\'});\n return window.DOMPurify?DOMPurify.sanitize(h,{ADD_ATTR:[\'data-tex\'],FORBID_TAGS:[\'img\',\'video\',\'audio\',\'source\',\'iframe\',\'style\',\'form\',\'input\',\'button\',\'object\',\'embed\',\'base\',\'svg\',\'math\'],FORBID_ATTR:[\'style\',\'srcset\',\'id\',\'name\',\'target\',\'autofocus\']}):esc(src)}\n')
rep('relay-13', ' h=h.replace(/@@M(\\d+)@@/g,(_,i)=>esc(keep[+i]));\n return window.DOMPurify?DOMPurify.sanitize(h):esc(src)}\n', " h=h.replace(/@@M(\\d+)@@/g,(_,i)=>esc(keep[+i]));\n return window.DOMPurify?DOMPurify.sanitize(h,{FORBID_TAGS:['img','video','audio','source','style','form','input','button','svg','math'],FORBID_ATTR:['style','srcset','id','name','target','autofocus']}):esc(src)}\n")
rep('relay-14', '   if(/language-plot/.test(c.className)){let spec;try{spec=JSON.parse(raw)}catch(e){throw null}box.appendChild(plotNode(spec))}\n   else{if(!/<\\/svg>$/.test(raw)||!window.DOMPurify)throw null;box.innerHTML=DOMPurify.sanitize(raw,{USE_PROFILES:{svg:true,svgFilters:true}});\n', "   if(/language-plot/.test(c.className)){let spec;try{spec=JSON.parse(raw)}catch(e){throw null}box.appendChild(plotNode(spec))}\n   else{if(!/<\\/svg>$/.test(raw)||!window.DOMPurify)throw null;box.innerHTML=DOMPurify.sanitize(raw,{USE_PROFILES:{svg:true,svgFilters:true},FORBID_TAGS:['style','script','a','image','foreignObject','animate','set','use'],FORBID_ATTR:['href','xlink:href','style','src']});\n")
rep('relay-15', ' <p>左边是讲解，右边是一格一格的问答。读到不懂的地方，选中它就能问，回答和原文并排放着对照看。</p>\n ${useApi()&&!apiReady()?\'<div class="need"><span>现在是用浏览器直接打开的：先填好 AI 接口和模型，才能讲解和答疑。</span><button id="emApi" class="pri">AI 设置</button></div>\':\'\'}\n', ' <p>左边是讲解，右边是一格一格的问答。读到不懂的地方，选中它就能问，回答和原文并排放着对照看。</p>\n ${(!gwOwn()&&useApi()&&!apiReady())?\'<div class="need"><span>现在是用浏览器直接打开的：先填好 AI 接口和模型，才能讲解和答疑。没有 API Key 的话，点“订阅 · 网页版”：用 ChatGPT / Antigravity 订阅自动讲（需要小帮手），或者借网页对话来讲。</span><button id="emApi" class="pri">AI 设置</button><button id="emRelay">订阅 · 网页版</button></div>\':\'\'}\n')
rep('relay-16', " const imgs=allTx?[]:idx.flatMap(k=>pages[k].imgs||[]).slice(0,imgMax());\n const text=idx.map(k=>`<<<P${k+1}>>>\\n${pages[k].tx||pages[k].raw||'（这一页没有文字，见图片）'}`).join('\\n\\n');\n return{a,b,text,imgs,allTx}}\n", " const imgs=allTx?[]:idx.flatMap(k=>pages[k].imgs||[]).slice(0,imgMax());\n const text=idx.map(k=>`<<<P${pageNo(k)}>>>\\n${pages[k].tx||pages[k].raw||'（这一页没有文字，见图片）'}`).join('\\n\\n');\n return{a:pageNo(a-1),b:pageNo(b-1),text,imgs,allTx}}\n")
rep('relay-17', ' }catch(e){\n  if(e&&e.text)txt=e.text;\n', " }catch(e){\n  if(gwAddon())txt='';/* 自己的接口停下时保留已写的部分 */else if(e&&e.text)txt=e.text;\n")
rep('relay-18', 'async function runQA(p,q,redo){\n', 'async function runQA(p,q,redo){\n const runSid=S.id;\n')
rep('relay-19', " try{const r=await ask(msgs,{cache:false,images:pic&&canSee()?[pic]:undefined,forceImages:true,onText:({text})=>{t.a=cutQ(text)[0];const n=Date.now();if(n-last>450){last=n;paint(q,k)}}});[t.a,t.sug]=cutQ(r.text)}\n catch(e){let g=cutQ((e&&e.text)||t.a||'')[0];if((g.match(/```/g)||[]).length%2)g+='\\n```';t.a=g+`\\n\\n> 回答中断了：${errMsg(e)}`}\n", " try{const r=await ask(msgs,{cache:false,images:pic&&canSee()?[pic]:undefined,forceImages:true,onText:({text})=>{t.a=cutQ(text)[0];const n=Date.now();if(n-last>450){last=n;paint(q,k)}}});[t.a,t.sug]=cutQ(r.text)}\n catch(e){if(e?.code==='cancelled'&&gwAddon()){t.a='> 回答中断了：已取消';t.sug=[]}else{let g=cutQ((e&&e.text)||t.a||'')[0];if((g.match(/```/g)||[]).length%2)g+='\\n```';t.a=g+`\\n\\n> 回答中断了：${errMsg(e)}`}\n }\n")
rep('relay-20', ' q.busy=false;if(openCard!==q.id||parts[active]!==p)q.unread=true;\n store.savePart(S.id,p);\n', ' q.busy=false;if(openCard!==q.id||parts[active]!==p)q.unread=true;\n if(!S||runSid!==S.id)return;store.savePart(runSid,p);\n')
rep('relay-21', " const code=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();\n const sc=document.createElement('script');sc.textContent=code;const back=key==='mathjax'?null:hideMods();\n", " const code=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();\n const sc=document.createElement('script');if(gwNonce)sc.nonce=gwNonce;sc.textContent=code;const back=key==='mathjax'?null:hideMods();\n")
rep('relay-24', " const buf=new Uint8Array(await timeout(file.arrayBuffer(),30000,'读取文件'));\n const pdf=await timeout(pdfjsLib.getDocument({data:buf}).promise,45000,'打开 PDF ');\n", " const buf=new Uint8Array(await timeout(file.arrayBuffer(),30000,'读取文件'));\n const pdf=await timeout(pdfjsLib.getDocument({data:buf,isEvalSupported:false,enableXfa:false}).promise,45000,'打开 PDF ');\n")
rep('relay-25', " for(const ln of String(text||'').replace(/\\r\\n?/g,'\\n').split('\\n')){const h=ln.match(/^(#{1,2})\\s+(.+)$/);\n  if(h&&buf.join('\\n').trim().length>120){flush();title=h[2].trim()}else if(h&&!title)title=h[2].trim();\n", " for(const ln of String(text||'').replace(/\\r\\n?/g,'\\n').split('\\n')){const h=ln.match(/^(#{1,2})\\s+(.+)$/);\n  if(h&&buf.join('\\n').trim().length>(gwLocalOnly()?0:120)){flush();title=h[2].trim()}else if(h&&!title)title=h[2].trim();\n")
rep('relay-26', ' return{pages:out,toc}}\n\n', ' return{pages:out,toc}}\n\n' + rd('relay-outline.js'))
rep('relay-27', "async function makeOutline(pg,name,subs=[],mode='ai',toc=[],po=0){\n", "async function makeOutline(pg,name,subs=[],mode='ai',toc=[],po=0){\n if(gwLocalOnly())return gwOutline(pg,name,subs,mode,toc,po);\n")
rep('relay-28', " if(importing||(!pasted&&!files.length))return;\n if(busy){toast('正在讲解，等这一节讲完再导入');return}\n", " if(importing||(!pasted&&!files.length))return;\n if(busy||gwBusy){toast('正在讲解，等这一节讲完再导入');return}\n")
rep('relay-29', "  let pg,kind,name,toc=[],mode='ai',po=0;\n  if(pasted){kind='text';name='粘贴的课件';log('已收到粘贴的文字（'+pasted.length+' 字）');pg=textPages(pasted)}\n", "  let pg,kind,name,toc=[],mode='ai',po=0;\n  if(pasted){kind='text';name='粘贴的课件';log('已收到粘贴的文字（'+pasted.length+' 字）');if(gwLocalOnly()&&/^#{1,2}\\s/m.test(pasted)){const r=mdPages(pasted);pg=r.pages;toc=r.toc}else pg=textPages(pasted)}\n")
rep('relay-30', "  step(1);\n  if(!useApi()&&!sample){log('正在连接 Claude…');await bootP}\n  if(!useApi()&&!sample)throw new Error(NO_CLAUDE);\n", "  step(1);\n  if(inClaude&&!sample){log('正在连接 Claude…');await bootP}\n  if(!gwAddon()&&!useApi()&&!sample)throw new Error(NO_CLAUDE);\n")
rep('relay-31', "  step(3);await sleep(500);$('#impM').classList.remove('on');renderLesson();$('#left').scrollTop=0;bgRun();\n  if(!subject&&canAsk())store.list().then(L=>sortSubjects(L)).catch(()=>{});\n", "  step(3);await sleep(500);$('#impM').classList.remove('on');renderLesson();$('#left').scrollTop=0;bgRun();\n  if(!gwLocalOnly()&&!subject&&canAsk())store.list().then(L=>sortSubjects(L)).catch(()=>{});\n")
rep('relay-32', '  $(\'#impErr\').innerHTML=`<div class="err">导入没成功：${esc(m)}</div><p class="note">如果反复失败，把下面这几行文字复制给 Claude，就能定位问题。</p>`;$(\'#impBack\').hidden=false;\n  log(`[诊断] v4.0 pdfjs=${window.pdfjsLib?(pdfjsLib.version||\'有\'):\'无\'} worker=${window.pdfjsWorker?\'有\':\'无\'} jszip=${window.JSZip?\'有\':\'无\'} AI=${useApi()?\'自己的接口\':\'Claude\'}（${canAsk()?\'可用\':\'不可用\'}） 图片=${imgMax()} 云存储=${remote?\'有\':\'无\'}`)}\n', '  $(\'#impErr\').innerHTML=`<div class="err">导入没成功：${esc(m)}</div><p class="note">如果反复失败，把下面这几行文字复制给 Claude，就能定位问题。</p>`;$(\'#impBack\').hidden=false;\n  log(`[诊断] v4.0 pdfjs=${window.pdfjsLib?(pdfjsLib.version||\'有\'):\'无\'} worker=${window.pdfjsWorker?\'有\':\'无\'} jszip=${window.JSZip?\'有\':\'无\'} AI=${gwAddon()?gwSubLabel():useApi()?\'自己的接口\':\'Claude\'}（${canAsk()?\'可用\':\'不可用\'}） 图片=${imgMax()} 云存储=${remote?\'有\':\'无\'}`)}\n')
rep('relay-33', 'async function ocrPage(){/* turn the page on show into text and LaTeX, once */\n const k=origK,pg=pages[k];if(!S||!pg||!(pg.imgs||[]).length)return;const b=$(\'#ocrBtn\'),sid=S.id;b.disabled=true;b.innerHTML=\'<span class="spin"></span> 转写中…\';\n try{const r=await ask(`附带的图片是课件第 ${k+1} 页的截图。请把这一页忠实转写成 Markdown：公式全部写成 LaTeX（行内 $...$，独立公式 $$...$$），示意图用一句“[图：……]”描述。只转写，不解释、不补充、不省略。`,{images:pg.imgs.slice(0,1),forceImages:true});\n', 'async function ocrPage(){/* turn the page on show into text and LaTeX, once */\n const k=origK,pg=pages[k];if(gwBusy||!S||!pg||!(pg.imgs||[]).length)return;const b=$(\'#ocrBtn\'),sid=S.id;b.disabled=true;b.innerHTML=\'<span class="spin"></span> 转写中…\';\n try{const r=await ask(`附带的图片是课件第 ${pageNo(k)} 页的截图。请把这一页忠实转写成 Markdown：公式全部写成 LaTeX（行内 $...$，独立公式 $$...$$），示意图用一句“[图：……]”描述。只转写，不解释、不补充、不省略。`,{images:pg.imgs.slice(0,1),forceImages:true});\n')
rep('relay-34', 'async function sortSubjects(L){/* records from before subjects existed: Claude sorts them into subjects once */\n const un=L.filter(x=>!x.subject);if(!un.length||!canAsk()||sorting)return false;sorting=true;\n', 'async function sortSubjects(L){/* records from before subjects existed: Claude sorts them into subjects once */\n const un=L.filter(x=>!x.subject);if(gwLocalOnly()||!un.length||!canAsk()||sorting)return false;sorting=true;\n')
rep('relay-35', ' if(!L.length){ul.innerHTML=\'<li class="note">还没有学习记录。导入一份课件就会出现在这里。</li>\';return}\n if(!again&&L.some(x=>!x.subject)&&canAsk()){ul.innerHTML=\'<li class="note"><span class="spin"></span> 第一次打开：正在按科目整理学习记录…</li>\';if(await sortSubjects(L))try{L=await store.list()}catch(e){}}\n', ' if(!L.length){ul.innerHTML=\'<li class="note">还没有学习记录。导入一份课件就会出现在这里。</li>\';return}\n if(!gwLocalOnly()&&!again&&L.some(x=>!x.subject)&&canAsk()){ul.innerHTML=\'<li class="note"><span class="spin"></span> 第一次打开：正在按科目整理学习记录…</li>\';if(await sortSubjects(L))try{L=await store.list()}catch(e){}}\n')
rep('relay-36', "async function openSession(id){\n if(busy){toast('正在讲解，等这一节讲完再切换');return}\n", "async function openSession(id){\n if(busy||gwBusy){toast('正在讲解，等这一节讲完再切换');return}\n")
rep('relay-37', " $('#profileDel').onclick=()=>{if(st.profiles.length<2){toast('至少留一套配置');return}st.profiles=st.profiles.filter(p=>p!==cur);st.activeId=st.profiles[0].id;drawApi()};\n $('#apiSave').onclick=()=>{readApi(cur);apiStore=st;saveApi();$('#apiM').classList.remove('on');\n", " $('#profileDel').onclick=()=>{if(st.profiles.length<2){toast('至少留一套配置');return}st.profiles=st.profiles.filter(p=>p!==cur);st.activeId=st.profiles[0].id;drawApi()};\n $('#apiSave').onclick=()=>{readApi(cur);gwActive='';pref('gwMode',st.use);apiStore=st;saveApi();$('#apiM').classList.remove('on');\n")
rep('relay-40', '/* ---------- boot ---------- */\nrenderLesson();\n', '/* ---------- boot ---------- */\ninitGW();renderLesson();\n')
rep('relay-41', " toast('公式显示组件没加载出来，公式会暂时显示成代码。检查网络后刷新页面。',7000)})();\nconst use=n=>{try{return window.claude&&claude.use?claude.use(n).catch(()=>null):Promise.resolve(null)}catch(e){return Promise.resolve(null)}};\n", " toast('公式显示组件没加载出来，公式会暂时显示成代码。检查网络后刷新页面。',7000)})();\nconst use=async n=>{try{return window.claude&&window.claude.use?await timeout(Promise.resolve(window.claude.use(n)),9000,'连接画布'):null}catch(e){return null}};\n")
rep('relay-42', " sample=sx;downloads=await use('downloads');\n if(sample&&sample.limits){try{const l=await sample.limits();maxImgs=l&&l.images?Math.min(6,l.images.maxCount||1):0}catch(e){}}\n", " sample=sx;downloads=await use('downloads');\n if(sample&&sample.limits){try{const l=await timeout(sample.limits(),4500,'查询识图能力');maxImgs=l&&l.images?Math.min(6,l.images.maxCount||1):0}catch(e){}}\n")
rep('relay-43', ' if(dbx&&uid){db=dbx;remote=true}\n apiBadge();\n', " if(dbx&&uid){db=dbx;remote=true}\n gwChoose();if($('#gwSub').classList.contains('on'))gwRenderModes();\n")

if fails:
    print('PATCH FAILURES:'); [print('  -', f) for f in fails]; sys.exit(1)

# sanity: nothing left that names the removed pieces
for bad in ['lsGet(', 'lsSet(', 'PDFJS2', 'H2C', 'JSPDF,', 'runLib(', 'v2.33']:
    if bad in html:
        i = html.index(bad); print('LEFTOVER', repr(bad), '…', html[max(0, i-80):i+80].replace('\n', ' '))

out = ROOT / 'dist'; out.mkdir(exist_ok=True)
(out / '格物.html').write_text(html, encoding='utf-8')

# offline edition: the same page with the six libraries packed in (gzip + base64), read by runPacked()
LIBDIR = ROOT / 'node_modules'  # npm ci 装好的 pdfjs-dist、mathjax、jszip、html2canvas、jspdf
PACK = {'pdfjs': 'pdfjs-dist/build/pdf.min.js', 'pdfworker': 'pdfjs-dist/build/pdf.worker.min.js', 'jszip': 'jszip/dist/jszip.min.js',
        'mathjax': 'mathjax/es5/tex-svg-full.js',  # every TeX extension inside: \\boldsymbol, \\ket, \\cancel, \\ce … must not need a download
        'h2c': 'html2canvas/dist/html2canvas.min.js', 'jspdf': 'jspdf/dist/jspdf.umd.min.js'}
blocks = ''.join(f'<script type="text/plain" id="emb-{k}" data-gz="1">{base64.b64encode(gzip.compress((LIBDIR / p).read_bytes(), 9, mtime=0)).decode()}</script>\n' for k, p in PACK.items())
MARK = '<script>/* marked (inlined) */'
assert html.count(MARK) == 1
import json
PK = pathlib.Path(sys.argv[sys.argv.index('--packs') + 1]) if '--packs' in sys.argv else ROOT / 'packs'
if PK.exists():
    for f in sorted(PK.glob('*.json')):
        blocks += f'<script type="application/json" id="pack-{f.stem}">' + json.dumps(json.loads(f.read_text(encoding='utf-8')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + '</script>\n'
off = html.replace(MARK, blocks + MARK)
import re as _re
OFF_C = ('<!-- 格物 · 课件学习 ' + VER + '（离线版），2026-12-16。开源项目，源码和说明见 README。直接用浏览器打开这个文件就能用：点右上角“AI 设置”，填自己的接口地址、API Key 和模型（OpenAI 兼容、Claude、Gemini、本地 Ollama 都行）；'
         '没有 API 也能用“网页版 AI”。学习记录存在这个浏览器里，可以在“学习记录”里打包备份带走。PDF.js、MathJax、JSZip、导出组件和资料包都装在这个文件里，断网也能解析课件和显示公式。'
         '这个文件不要发给 Claude 发布（里面装着压缩过的组件，文件也太大）：要发布成 artifact，请用不带“离线版”的那个文件。 -->')
off, _n = _re.subn(r'<!-- 格物 · 课件学习 [^\n]*-->', lambda m: OFF_C, off, count=1)
assert _n == 1
(out / '格物-离线版.html').write_text(off, encoding='utf-8')
print('ok', len(html.encode()), len(off.encode()))

# ChatGPT 小帮手：把离线版页面压缩后填进 helper/gewu_helper.pyw，得到一个双击就能用的单文件
helper = (ROOT / 'helper' / 'gewu_helper.pyw').read_text(encoding='utf-8')
MARKP = 'PAGE_PAYLOAD = None  # @@PAGE_PAYLOAD@@'
assert helper.count(MARKP) == 1
payload = base64.b64encode(gzip.compress(off.encode('utf-8'), 9, mtime=0)).decode('ascii')
(out / '格物-小帮手.pyw').write_text(helper.replace(MARKP, "PAGE_PAYLOAD = b'" + payload + "'"), encoding='utf-8', newline='\n')
print('helper ok', (out / '格物-小帮手.pyw').stat().st_size)
