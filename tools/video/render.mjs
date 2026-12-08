// Randează pagina cadru cu cadru în Chrome headless și salvează MP4-ul produs de pagină. Usage: node render.mjs <url> <out.mp4>
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const [url, out] = process.argv.slice(2);
const port = 9334, chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'vidprof-'));
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1200,1200', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  let t; for (let i = 0; i < 50 && !t; i++) { await sleep(200); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page'); } catch {} }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.consoleAPICalled') console.log('[page]', m.params.args.map(a => a.value ?? a.description).join(' ')); else if (m.method === 'Runtime.exceptionThrown') console.log('[err]', JSON.stringify(m.params.exceptionDetails).slice(0, 600)); });
  const send = (method, params = {}) => new Promise(r => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result?.result?.value;
  await send('Runtime.enable'); await send('Page.navigate', { url });
  for (let i = 0; i < 3600; i++) { await sleep(1000); const s = await ev('window.__state'); if (s === 'done' || s === 'error') break; }
  if (await ev('window.__state') !== 'done') throw new Error('render failed: ' + await ev('window.__state'));
  const n = await ev('window.__b64.length'); let b64 = '';
  for (let i = 0; i < n; i += 4e6) b64 += await ev(`window.__b64.slice(${i}, ${i + 4e6})`);
  fs.writeFileSync(out, Buffer.from(b64, 'base64')); console.log('wrote', out, fs.statSync(out).size);
  ws.close();
} finally { proc.kill(); }
