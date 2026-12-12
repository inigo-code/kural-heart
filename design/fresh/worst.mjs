// The worst-case pass (break-ui) on Lamp and silk's new pieces: real long values from the pack and plausible names,
// at 320 and 412 wide, 100% and 200%. Needs kh-web and kh-web-iso running.
//   node design/fresh/worst.mjs  ->  design/fresh/shots/worst/<case>.png
// Demo is the plain URL; the worst case is the same URL with the values below (the toggle is the URL itself).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const out = join(HERE, 'shots', 'worst');
mkdirSync(out, { recursive: true });
const LONG = encodeURIComponent('Thirunavukkarasu Venkatasubramanian');
const ALL = [
  // Today: a long first name (the greeting shows the first word), no name, Tamil at 200% on a narrow phone.
  ['today-longname-320', `/?theme=ivory&name=${LONG}`, 320, 100],
  ['today-longname-ta-320-200', `/?theme=midnight&ta=1&name=${LONG}`, 320, 200],
  ['today-noname-412', '/?theme=ivory&name=', 412, 100],
  ['today-longname-412', `/?theme=ivory&name=${LONG}`, 412, 100],
  ['today-oneletter-ta', '/?theme=midnight&ta=1&name=Jo', 412, 130],
  // The chapter silk: the longest Tamil name (45) and the longest English name (120).
  ['chapter45-ta-320-200', '/chapter/45?theme=midnight&ta=1', 320, 200],
  ['chapter45-en-320', '/chapter/45?theme=ivory', 320, 100],
  ['chapter45-ta-360-130', '/chapter/45?theme=midnight&ta=1', 360, 130],
  ['chapter45-ta-412-200', '/chapter/45?theme=midnight&ta=1', 412, 200],
  ['today-longname-360-130', `/?theme=ivory&name=${LONG}`, 360, 130],
  ['write1141-ta-360-130', '/write?kural=1141&theme=midnight&ta=1', 360, 130],
  ['kural1191-en-320-200', '/kural/1191?theme=ivory', 320, 200],
  ['kural1191-en-412', '/kural/1191?theme=ivory', 412, 100],
  // The silk question: the longest Tamil question (chapter 115) and the longest English mind question (105).
  ['write1141-ta-320-200', '/write?kural=1141&theme=midnight&ta=1', 320, 200],
  ['write1041-en-320', '/write?kural=1041&theme=ivory', 320, 100],
  // The part silks and the Journey header on a narrow phone.
  ['kuraltab-ta-320-200', '/kural?theme=midnight&ta=1', 320, 200],
  ['journey-ta-320-200', '/journey?theme=midnight&ta=1', 320, 200],
  ['journey-en-320', '/journey?theme=ivory', 320, 100],
];
const only = process.argv.slice(2);
const CASES = only.length ? ALL.filter(([n]) => only.some((o) => n.startsWith(o))) : ALL;
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9432;
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${process.env.TEMP}\\kh-shot-worst`, 'about:blank'], { stdio: 'ignore' });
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
for (const [name, path, w, scale] of CASES) {
  const h = scale > 130 ? 2600 : 1400;
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: `http://localhost:8187${path}&shot=1&scale=${scale}` });
  for (let i = 0; i < 120; i++) {
    await sleep(500);
    if (await evaluate('!!globalThis.__kh && document.body.innerText.length > 40')) break;
  }
  await sleep(3500);
  // The start screen (Valluvar's wink) can still be up: wait for a screen's worth of text, then for it to settle.
  for (let i = 0; i < 40 && !(await evaluate('document.body.innerText.length > 260')); i++) await sleep(500);
  await sleep(1500);
  if (!(await evaluate('!!globalThis.__kh'))) {
    console.log('NOT THE APP, skipped:', name);
    continue;
  }
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  writeFileSync(join(out, `${name}.png`), Buffer.from(shot.result.data, 'base64'));
}
ws.close();
edge.kill();
