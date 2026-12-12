// Before/after shots of the app's web preview (kh-web and kh-web-iso must be running), driven through Edge's
// DevTools protocol so each shot waits for the screen to settle.
//
//   node design/fresh/shoot.mjs <set> [screen ...]   ->  design/fresh/shots/<set>/<screen>-<combo>.png
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9431;
const SCREENS = { today: '/', kural: '/kural', kuralpage: '/kural/622', chapter: '/chapter/63', write: '/write?kural=622', journal: '/journal', journey: '/journey', settings: '/settings' };
const COMBOS = { 'day-en': 'theme=ivory', 'night-ta': 'theme=midnight&ta=1', 'day-en-200': 'theme=ivory&scale=200', 'night-ta-200': 'theme=midnight&ta=1&scale=200' };
const [set, ...only] = process.argv.slice(2);
const out = join(HERE, 'shots', set);
mkdirSync(out, { recursive: true });

const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${process.env.TEMP}\\kh-shot-cdp`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(300);
  try {
    target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
  } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const waiting = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) {
    waiting.get(m.id)(m);
    waiting.delete(m.id);
  }
});
const send = (method, params = {}) => new Promise((r) => {
  const n = ++id;
  waiting.set(n, r);
  ws.send(JSON.stringify({ id: n, method, params }));
});
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send('Page.enable');
for (const name of only.length ? only : Object.keys(SCREENS)) {
  for (const [combo, q] of Object.entries(COMBOS)) {
    if (existsSync(join(out, `${name}-${combo}.png`))) continue;
    const big = combo.endsWith('200');
    await send('Emulation.setDeviceMetricsOverride', { width: 412, height: big ? 4400 : 2600, deviceScaleFactor: 1, mobile: true });
    const path = SCREENS[name];
    await send('Page.navigate', { url: `http://localhost:8187${path}${path.includes('?') ? '&' : '?'}shot=1&${q}` });
    // Wait for the app to draw (its tab bar or a page title), then for fonts, the seed and entrances to settle.
    for (let i = 0; i < 120; i++) {
      await sleep(500);
      if (await evaluate("!!globalThis.__kh && document.body.innerText.length > 40")) break;
    }
    await sleep(3500);
    if (!(await evaluate('!!globalThis.__kh'))) {
      console.log('NOT THE APP, skipped:', name, combo);
      continue;
    }
    const h = big ? 4400 : 2600;
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 412, height: h, scale: 1 } });
    const f = join(out, `${name}-${combo}.png`);
    writeFileSync(f, Buffer.from(shot.result.data, 'base64'));
    console.log(f);
  }
}
ws.close();
edge.kill();
