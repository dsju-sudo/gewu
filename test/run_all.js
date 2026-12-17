// 依次运行所有测试，最后汇总。用法：node test/run_all.js   （先 python3 build.py）
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const files = fs.readdirSync(__dirname).filter(f => /^t\d+_.*\.js$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
let bad = [];
for (const f of files) {
  console.log('\n===== ' + f);
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit', env: { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } });
  if (r.status !== 0) bad.push(f);
}
const py = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-I', path.join(__dirname, 'helper_route.py')], { stdio: 'inherit' });
if (py.status !== 0) bad.push('helper_route.py');
console.log(bad.length ? '\n有失败的测试：' + bad.join('、') : '\n全部通过');
process.exit(bad.length ? 1 : 0);
