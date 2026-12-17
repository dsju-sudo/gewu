# 第三方组件

格物本身以 MIT 许可发布（见 `LICENSE`）。构建出的页面里包含或会加载下面这些开源组件，它们各自的许可证全文在 `licenses/` 文件夹里。

| 组件 | 版本 | 许可证 | 在哪里用到 | 许可证全文 |
|---|---|---|---|---|
| [marked](https://github.com/markedjs/marked) | 18.0.10 | MIT | 所有版本，内嵌在页面里：把 Markdown 讲解变成网页 | `licenses/marked.md` |
| [DOMPurify](https://github.com/cure53/DOMPurify) | 3.4.14 | Apache-2.0 或 MPL-2.0（本项目按 Apache-2.0 使用） | 所有版本，内嵌在页面里：清理模型返回的 HTML | `licenses/dompurify.txt` |
| [MathJax](https://github.com/mathjax/MathJax) | 3.2.2 | Apache-2.0 | 显示公式。离线版内嵌，普通版用到时从 CDN 加载 | `licenses/mathjax.txt` |
| [PDF.js](https://github.com/mozilla/pdf.js)（pdfjs-dist） | 3.11.174 | Apache-2.0 | 读取 PDF 课件。离线版内嵌，普通版从 CDN 加载 | `licenses/pdfjs-dist.txt` |
| [JSZip](https://github.com/Stuk/jszip) | 3.10.1 | MIT 或 GPL-3.0（本项目按 MIT 使用） | 读取 PPTX、DOCX、EPUB。离线版内嵌，普通版从 CDN 加载 | `licenses/jszip.md` |
| [html2canvas](https://github.com/niklasvh/html2canvas) | 1.4.1 | MIT | 导出讲解为图片 / PDF。离线版内嵌，普通版从 CDN 加载 | `licenses/html2canvas.txt` |
| [jsPDF](https://github.com/parallax/jsPDF) | 2.5.1 | MIT | 导出 PDF。离线版内嵌，普通版从 CDN 加载 | `licenses/jspdf.txt` |

离线版和小帮手里内嵌的组件是从 npm 安装的原版文件（见 `package.json` 和 `package-lock.json`），只做了 gzip 压缩和 base64 编码，没有修改内容。

小帮手（`helper/gewu_helper.pyw`）只用 Python 标准库。它使用 OpenAI 公开的 [Sign in with ChatGPT](https://developers.openai.com/siwc/token-sharing-open-source/sign-in) 协议；Antigravity 部分只启动用户自己安装的官方 Antigravity CLI，不包含也不分发 Google 的任何代码。
