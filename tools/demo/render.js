// 把 record.js 录下的画面做成成品：片头 + 正片（下方字幕条）+ 片尾 → docs/demo.mp4、docs/demo.gif
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const OUT = path.join(__dirname, 'out'), DOCS = path.join(__dirname, '..', '..', 'docs');
const W = 1280, H = 880, ENC = ['-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', '30'];
const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const tc = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = (s % 60).toFixed(2).padStart(5, '0'); return `${h}:${String(m).padStart(2, '0')}:${x}`; };
(async () => {
  const b = await chromium.launch(fs.existsSync('/usr/bin/google-chrome') ? { executablePath: '/usr/bin/google-chrome' } : {});
  const p = await b.newPage({ viewport: { width: W, height: H } });
  for (const k of ['title', 'end']) { await p.goto('file://' + path.join(__dirname, 'cards.html') + '?' + k); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, k + '.png') }); }
  await b.close();
  const { marks, dur } = JSON.parse(fs.readFileSync(path.join(OUT, 'marks.json'), 'utf8'));
  let ass = `[Script Info]\nScriptType: v4.00+\nPlayResX: ${W}\nPlayResY: ${H}\nWrapStyle: 2\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n`
    + 'Style: Cap,Noto Sans CJK SC,31,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,1,64,40,24,1\n'
    + 'Style: Dot,Noto Sans CJK SC,22,&H002B47D9,&H002B47D9,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,1,34,40,29,1\n'
    + 'Style: Note,Noto Sans CJK SC,17,&H00A8A29A,&H00A8A29A,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,3,40,34,30,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n';
  marks.forEach((m, i) => { if (!m.text) return; const a = i ? m.t : 0, e = marks[i + 1] ? marks[i + 1].t : dur;
    ass += `Dialogue: 0,${tc(a)},${tc(e)},Dot,,0,0,0,,◆\nDialogue: 0,${tc(a)},${tc(e)},Cap,,0,0,0,,{\\fad(180,120)}${m.text}\n`; });
  ass += `Dialogue: 0,${tc(0)},${tc(dur)},Note,,0,0,0,,演示用示例回答\n`;
  fs.writeFileSync(path.join(OUT, 'caps.ass'), ass);
  const tmp = n => path.join(OUT, n + '.part.mp4'), fin = n => path.join(OUT, n + '.mp4');
  const still = (n, sec) => { ff(['-framerate', '30', '-i', path.join(OUT, n + '.png'), '-vf', `format=yuv420p,loop=-1:1,trim=duration=${sec},fade=t=in:st=0:d=0.4,fade=t=out:st=${sec - 0.5}:d=0.5`, ...ENC, tmp(n)]); fs.renameSync(tmp(n), fin(n)); };
  still('title', 3); still('end', 4);
  ff(['-i', path.join(OUT, 'raw.webm'), '-vf', `fps=30,pad=${W}:${H}:0:0:color=0x17191e,ass=${path.join(OUT, 'caps.ass')},fade=t=in:st=0:d=0.3`, ...ENC, '-an', tmp('main')]); fs.renameSync(tmp('main'), fin('main'));
  fs.writeFileSync(path.join(OUT, 'list.txt'), ['title', 'main', 'end'].map(n => `file '${fin(n)}'`).join('\n'));
  fs.mkdirSync(DOCS, { recursive: true });
  ff(['-f', 'concat', '-safe', '0', '-i', path.join(OUT, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', path.join(DOCS, 'demo.mp4')]);
  // README 里直接播放的动图：正片加速 1.5 倍、宽 800、每秒 8 帧
  const pal = path.join(OUT, 'pal.png'), gv = 'setpts=PTS/1.5,fps=8,scale=800:-1:flags=lanczos';
  ff(['-i', fin('main'), '-vf', gv + ',palettegen=max_colors=96:stats_mode=diff', pal]);
  ff(['-i', fin('main'), '-i', pal, '-lavfi', gv + '[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', path.join(DOCS, 'demo.gif')]);
  for (const f of ['demo.mp4', 'demo.gif']) console.log(f, (fs.statSync(path.join(DOCS, f)).size / 1e6).toFixed(1) + ' MB');
})().catch(e => { console.error(e); process.exit(1); });
