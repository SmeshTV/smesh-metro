/* SMESH METRO - tools/shots.cjs
 * One frame, one page, one scroll position. The screenshots in
 * docs/evidence/shots/ come from this file, so the appendix in the report is
 * reproducible instead of a claim.
 *
 *   node tools/serve.cjs &                 # the site on http://localhost:8123
 *   chrome --headless=new --remote-debugging-port=9222 --user-data-dir=%TEMP%/smetro-shot
 *   node tools/shots.cjs --page=/index.html --out=01_street.png
 *
 * Options: --page (default /index.html), --out (file name inside
 * docs/evidence/shots), --w/--h (default 1500x950), --scroll (pixels),
 * --wait (milliseconds after load, default 2600), --block (repeatable URL glob,
 * used by the degraded-release frame), --theme (day|night).
 *
 * Nothing is uploaded and nothing is written outside the shots folder. The
 * profile is a throwaway one, which is why no personal tab can appear in a frame.
 */
const fs = require('fs');
const path = require('path');

const argv = {};
const blocks = [];
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (!m) continue;
  if (m[1] === 'block') blocks.push(m[2]);
  else argv[m[1]] = m[2] === undefined ? true : m[2];
}

const PORT = argv.port || '9222';
const BASE = (argv.base || 'http://localhost:8123').replace(/\/$/, '');
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'docs', 'evidence', 'shots');
const OUT = path.join(OUT_DIR, argv.out || 'shot.png');
const W = Number(argv.w || 1500);
const H = Number(argv.h || 950);
const WAIT = Number(argv.wait || 2600);
/* a leading slash is added here and not in the shell: Git Bash on Windows rewrites
   an argument that starts with / into a filesystem path. */
const PAGE = '/' + String(argv.page || 'index.html').replace(/^\/+/, '');

async function main() {
  const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
  const target = list.find((t) => t.type === 'page' && t.url.startsWith(BASE)) || list.find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pend = new Map();
  const send = (method, params) => new Promise((res) => {
    const n = ++id;
    pend.set(n, res);
    ws.send(JSON.stringify({ id: n, method, params: params || {} }));
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pend.has(msg.id)) { pend.get(msg.id)(msg.result); pend.delete(msg.id); }
  };

  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  if (argv.theme) {
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: "try{localStorage.setItem('smetro.theme','" + argv.theme + "')}catch(e){}"
    });
  }
  await send('Network.enable');
  if (blocks.length) await send('Network.setBlockedURLs', { urls: blocks });
  await send('Page.navigate', { url: BASE + PAGE });
  await new Promise((r) => setTimeout(r, WAIT));
  if (argv.scroll) {
    await send('Runtime.evaluate', { expression: 'window.scrollTo(0,' + Number(argv.scroll) + ')' });
    await new Promise((r) => setTimeout(r, 700));
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT, Buffer.from(shot.data, 'base64'));
  console.log(OUT, fs.statSync(OUT).size, 'bytes', W + 'x' + H, PAGE);
  await send('Network.setBlockedURLs', { urls: [] });
  ws.close();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
