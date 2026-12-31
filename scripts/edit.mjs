// Opens the page the words are edited on; starts the development server first if it isn't running.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const URL_ = 'http://localhost:5190/edit/', root = fileURLToPath(new URL('..', import.meta.url)), vite = `${root}node_modules/vite/bin/vite.js`;

/** 'ours', 'other' if something else answers there, or 'nobody'. */
async function who() {
  try { const r = await fetch(URL_, { signal: AbortSignal.timeout(5000) }); return (await r.text()).includes('name="offshore-edit"') ? 'ours' : 'other'; } catch (e) { return e.name === 'TimeoutError' ? 'other' : 'nobody'; }
}
function show() {
  if (process.env.NO_OPEN) return;
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', URL_]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [URL_]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => console.log(`请在浏览器里打开 ${URL_}`)).unref();
}
function stop(why) { console.error(`\n${why}\n`); process.exit(1); }

if (!existsSync(vite)) stop('还没装好需要的东西。先在这个文件夹里运行一次 npm install，再试。');
const there = await who();
if (there === 'other') stop('5190 这个端口被别的程序占着。关掉它再试，或者让 Claude 看一下。');
if (there === 'ours') { console.log(`已经开着了：${URL_}`); show(); } else {
  const server = spawn(process.execPath, [vite, '--port', '5190', '--strictPort', '--logLevel', 'warn'], { cwd: root, stdio: 'inherit' });
  server.on('exit', (code) => process.exit(code ?? 0));
  for (let i = 0; (await who()) !== 'ours'; i++) { if (i > 60) { server.kill(); stop('等了半分钟还没开起来，请让 Claude 看一下。'); } await new Promise((r) => setTimeout(r, 500)); }
  console.log(`\n编辑页开好了：${URL_}\n改的时候别关这个窗口，改完关掉就行。\n`); show();
}
