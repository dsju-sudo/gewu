# 格物

把课件放进来，一小节一小节讲明白。

格物是一个课件学习页面：左边按小节讲解，右边是一格一格可折叠的问答卡片。读到不懂的地方，选中那段文字或那个公式就能问，回答和原文并排放着，方便对照。整个程序就是一个 HTML 文件，不需要服务器。

![格物实操演示：导入课件、分节讲解、点公式提问、对照原页框选提问](docs/demo.gif)

▶ [观看完整演示视频（74 秒，有字幕）](docs/demo.mp4)　·　演示中的 AI 回答是预先写好的示例，用来展示界面。

## 为什么做格物

直接把课件丢给 ChatGPT、Claude 这类对话 AI 来学，很快会碰到这些麻烦：

| 用普通 AI 对话学课件 | 格物的做法 |
|---|---|
| **回答把原文挤走**：问一句答一句，回答越堆越长，原来的讲解被顶到上面，没法对照着看 | 讲解在左、问答在右，回答和原文始终并排 |
| **问过的找不回来**：追问多了对话很长，想复习之前问过的问题只能一路往上翻 | 每个问题一张可折叠的卡片，按小节归档，“全部问题”一页回看 |
| **引用某一句很麻烦**：想问某句话或某个公式，得先复制粘贴，再解释是哪一处 | 选中文字或点一下公式就能问，引文和位置自动带上；回答里也能接着选中追问 |
| **大文件拖不进去**：PDF 太大或页数太多，对话框上传不了；压缩后能传了，又怕公式和图变糊、影响效果 | 课件在你自己的浏览器里读取，不用上传整个文件，也不用压缩；整本教材会先问你学哪几页，每次只把这一节的几页发给 AI |
| **得反复催“继续讲”**：整份课件丢进去，要么讲得笼统跳步，要么得自己分好段、一遍遍提示 | 导入后自动按课件分成小节，一次讲一节，点“继续讲解”讲下一节 |
| **公式乱码**：LaTeX 不渲染、复制出来是乱码，截图里的公式也常识别错 | 公式用 MathJax 排版；后台先把每页课件的公式转写成 LaTeX 再讲 |
| **对不上课件原页**：讲着讲着不知道对应哪一页，图和讲解对不上 | 每节标出对应的原稿页，可以打开原页对照，框出一块图或公式带着去问 |
| **被迫开新对话，前面全忘了**：单个对话有图片和长度上限，截图提问用不了多久就得开新对话；新对话不记得前面讲到哪、讲过什么，学起来很不连贯 | 格物里没有“一个对话”会被用满：每次讲解、每个问题都是单独的一次请求，自动带上这一节的课件和前面讲过的要点；截图只在用到时才发，不会越攒越多。学习记录一直接着，关掉再打开也回到上次的位置 |
| **记录散落各处**：学习记录散在一堆对话里，很难按课程、科目整理 | 学习记录按课件、科目分开保存，可以打包备份带走 |

## 能做什么

- **导入课件**：PDF、PPTX、Word（.docx）、EPUB、Markdown / TXT，或者直接粘贴截图。自动分成小节，整本教材会先问你学哪几页。
- **分节讲解**：每次讲一小节，从定义讲起，公式用 MathJax 显示。可以调讲解的深浅和学科类型。
- **随文提问**：选中讲解里的文字或公式就能问；回答里还能接着选、接着问。多个提问格随时切换，问过的都留着复习。
- **原稿对照**：在讲解上方打开课件原页，框选一块图或公式带着去问；扫描版课件可以转写成文字和 LaTeX。
- **资料包**：整理好的讲义可以做成资料包，打开就能读，照样能提问（`packs/` 里有两个自编的示例）。
- **学习记录**：按课件、科目分开保存，可以打包备份成 `.gewu.json` 带到别的电脑。
- **导出**：讲解和问答导出成 Markdown、PDF 或图片。

## 用哪个 AI 来讲

| 方式 | 需要什么 | 自动吗 |
|---|---|---|
| **自己的 API** | 任何 OpenAI 兼容接口、Claude、Gemini（Google AI Studio 有免费额度）、OpenRouter、本地 Ollama 等，填接口地址、Key 和模型 | 自动 |
| **ChatGPT 订阅** | Windows + 小帮手，用 ChatGPT 账号登录授权 | 自动 |
| **Antigravity 订阅** | Windows + 小帮手，电脑上装好官方 Antigravity CLI（`agy`）并登录过一次 | 自动 |
| **网页版 AI** | 什么都不用装：格物把任务整理好，你复制到 ChatGPT、Gemini、Claude、DeepSeek 等网页对话里，再把回答粘贴回来 | 手动复制粘贴 |
| **在 Claude 里用** | 把页面发布成 Claude 的 artifact，自动用内置的 Claude | 自动 |

## 下载和使用

到 [Releases](../../releases) 下载构建好的文件：

- **`格物-离线版.html`**：推荐。双击用浏览器打开就能用，所有组件都装在文件里，断网也能解析课件、显示公式。点右上角“AI 设置”接入自己的 API，或者点“订阅 · 网页版”。
- **`格物-小帮手.pyw`**（Windows）：双击运行（需要装 [Python 3](https://www.python.org/downloads/)），会自动打开浏览器。在“订阅 · 网页版”里可以选 **ChatGPT 订阅** 或 **Antigravity**。小帮手只在本机 `127.0.0.1` 上运行，空闲几分钟后自动退出。
- **`格物.html`**：轻量版，组件用到时从 CDN 加载。要在 Claude 里用，就把这个文件发给 Claude，说：“原样发布成 artifact，声明 db、user、sample、downloads 四个能力，sample 要开 images。”

学习记录存在浏览器里（IndexedDB），换浏览器或清除网站数据会丢失，记得在“学习记录”里打包备份。

### 关于订阅登录

- **ChatGPT 订阅**用的是 OpenAI 官方的 [Sign in with ChatGPT](https://developers.openai.com/siwc/token-sharing-open-source/sign-in)，这项授权对开源和在本机运行的个人项目开放。登录凭据用 Windows 的数据保护（DPAPI）加密存在本机，浏览器页面接触不到。请不要把凭据或额度分享给别人，这是 OpenAI 条款禁止的。
- **Antigravity** 只是在本机启动你自己安装、自己登录的官方 `agy` 程序（无界面模式，`agy -p`），读取它的输出，**不会读取或转用你的 Antigravity 登录凭据**。这是 Antigravity 条款允许的用法；把 Antigravity 的登录凭据拿到第三方软件里用是被禁止的，格物不这样做。额度只能自己用，不要共享。
- 安装 Antigravity CLI（Windows）：在 PowerShell 里运行 `irm https://antigravity.google/cli/install.ps1 | iex`，再新开一个窗口运行一次 `agy` 登录。它和 Antigravity 桌面应用是两个独立的程序，账号和订阅通用。
- 小帮手连不上 OpenAI 时，会依次尝试系统代理、直连、PAC 里写的代理和 v2rayN / Clash 的常用本机端口。

## 从源码构建

需要 Python 3.9+ 和 Node.js 18+。

```bash
npm ci                 # 安装要内嵌进离线版的组件（PDF.js、MathJax 等）
python3 build.py       # 生成 dist/ 里的三个文件
```

用自己的资料包构建（比如放在 `packs-private/`，这个文件夹已经被 `.gitignore` 排除）：

```bash
python3 build.py --packs packs-private
```

### 代码结构

```
src/base.html       格物 v2.33（Claude artifact 版），构建的底稿
src/*.js / *.css    在底稿上加的模块：存储、多家模型接口、导入、原稿对照、设置……
src/relay*.js       网页版 AI、ChatGPT / Antigravity 订阅的页面部分
src/*.html          新增的对话框
build.py            把模块和补丁打到底稿上（每个补丁必须恰好匹配一次），再生成离线版和小帮手
helper/             小帮手源码（只用 Python 标准库）
packs/              示例资料包
test/               浏览器自动化测试（Playwright）和小帮手测试
```

### 测试

```bash
npx playwright install chromium   # 第一次需要
python3 build.py && npm test
```

测试会用假的模型接口、假的 Claude 环境和假的 `agy` 程序跑完整流程，不会联网调用真实模型。

### 重新录制演示视频

演示视频是用 Playwright 驱动真实页面录下来的，AI 回答由 `tools/demo/server.js` 里写好的示例提供：

```bash
python3 build.py --packs none     # 不带资料包构建，避免首次打开时自动弹出资料包
node tools/demo/record.js         # 录制画面（约 70 秒）
node tools/demo/render.js         # 加片头片尾和字幕，生成 docs/demo.mp4 和 docs/demo.gif（需要 ffmpeg）
python3 build.py                  # 录完记得重新正常构建
```

### 资料包格式

资料包是一个 JSON 数组：第一项是包的信息，后面每一项是一节讲义。

```json
[
  {"pack": "my-pack", "ver": 1, "title": "资料包标题", "subject": "量子力学", "subjectMatch": "量子", "n": 2},
  {"k": "s0", "title": "0 总览", "md": "Markdown 讲义，公式用 $...$", "sug": ["推荐的问题"]},
  {"k": "s1", "title": "1 第一节", "md": "……", "sug": []}
]
```

再在 `manifest.json` 里登记它。注意：考试真题、教材习题和课件可能受版权保护，公开分享前请确认你有权发布。

## 许可

MIT，见 [LICENSE](LICENSE)。内嵌的第三方组件见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

最初的版本由 Claude 协助编写；网页版 AI（原名“对话接力”）和小帮手最初由 Astra 6.3 编写，之后合并进来并做了修改。
