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
 * docs/evidence/shots), --w/--h (default 1500x950), --scroll (pixels; the tool
 * prints the scroll it reached and the depth the page reports, and refuses if the
 * pixels were not reachable),
 * --wait (milliseconds after load, default 2600), --block (repeatable URL glob,
 * used by the degraded-release frame), --theme (day|night), --lang (kk|ru|en,
 * default kk), --script (JavaScript
 * run in the page after load, for the frames that need a click), --after
 * (milliseconds to settle after that script, default 900).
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
/* --dir sends a frame somewhere other than the appendix folder, which matters
   while checking a defect: a scratch frame must not become evidence, and an
   evidence frame must not be overwritten by a scratch one. */
const OUT_DIR = argv.dir ? path.resolve(ROOT, String(argv.dir)) : path.join(ROOT, 'docs', 'evidence', 'shots');
const OUT = path.join(OUT_DIR, argv.out || 'shot.png');
const W = Number(argv.w || 1500);
const H = Number(argv.h || 950);
const WAIT = Number(argv.wait || 2600);
/* Kazakh is the language of the submission, so it is the default of the tool
   rather than of whatever the throwaway profile happens to remember: one frame
   taken after the English test would otherwise come out in English. */
const LANG = String(argv.lang || 'kk');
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
  const send = (method, params) => new Promise((res, rej) => {
    const n = ++id;
    pend.set(n, { res, rej, method });
    ws.send(JSON.stringify({ id: n, method, params: params || {} }));
  });
  /* A rejected command used to resolve with an undefined result, so a frame could
     be written from a page that never got the instruction. The night shots that
     came out looking like day were exactly that: Page.addScriptToEvaluateOnNewDocument
     is refused until the Page domain is enabled, and the refusal was swallowed. */
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    const p = msg.id && pend.get(msg.id);
    if (!p) return;
    pend.delete(msg.id);
    if (msg.error) p.rej(new Error(p.method + ': ' + msg.error.message));
    else p.res(msg.result);
  };

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const boot = ["localStorage.setItem('smetro.lang','" + LANG + "')"];
  if (argv.theme) boot.push("localStorage.setItem('smetro.theme','" + argv.theme + "')");
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'try{' + boot.join(';') + '}catch(e){}'
  });
  await send('Network.enable');
  if (blocks.length) await send('Network.setBlockedURLs', { urls: blocks });
  await send('Page.navigate', { url: BASE + PAGE });
  await new Promise((r) => setTimeout(r, WAIT));
  /* The page is taller after it has been looked at than when it is first asked:
     the descent reveals its stages and the network section is built once the
     dictionary arrives. And `html { scroll-behavior: smooth }` in base.css turns
     every programmatic scroll into an animation, so `scrollTo(0, 4340)` is a
     request that takes time to arrive rather than a position. Both of those made a
     frame captioned -24 m come out written at scrollY 4090, where the page reads
     -22 m. The page is therefore walked to the bottom and back before the shutter
     position is asked for, every scroll here asks for `behavior: "instant"`, and
     the depth the page itself reports is printed next to the file name so a caption
     can be checked against a measurement instead of against an intention. */
  const walk = async (y) => {
    await send('Runtime.evaluate', {
      expression: 'window.scrollTo({top: ' + y + ', behavior: "instant"})' });
    await new Promise((r) => setTimeout(r, 600));
  };
  await walk('document.documentElement.scrollHeight');
  await walk('0');
  const readBack = async () => {
    const r = await send('Runtime.evaluate', {
      expression: 'JSON.stringify([Math.round(scrollY), Math.round(document.documentElement.scrollHeight - innerHeight),' +
        '(document.querySelector(".descent__view")||{dataset:{}}).dataset.p||null,' +
        '(document.querySelector(".gauge__num")||{}).textContent||null])',
      returnByValue: true
    });
    return JSON.parse(r.result.value);
  };
  /* Some frames are only true after a click: the ride in motion, the doors open,
     the board switched. --script runs in the page after it has loaded and before
     the shutter, so the caption of such a frame carries the click it needs. */
  let landed = '';
  if (argv.script) {
    await send('Runtime.evaluate', { expression: '(async () => { ' + argv.script + ' })()', awaitPromise: true });
    await new Promise((r) => setTimeout(r, Number(argv.after || 900)));
    landed = 'at ' + (await readBack())[0] + ' px';
  }
  if (argv.scroll) {
    const want = Number(argv.scroll);
    await send('Runtime.evaluate', { expression: 'window.scrollTo({top: ' + want + ', behavior: "instant"})' });
    await new Promise((r) => setTimeout(r, 700));
    const [got, max, pct, depth] = await readBack();
    if (got < want - 2) {
      console.error(OUT + ': asked for ' + want + ' px, reached ' + got + ' (the page scrolls to ' + max + ')');
      process.exit(1);
    }
    landed = 'at ' + got + ' px' + (pct !== null ? ', p ' + pct + ', ' + depth : '');
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT, Buffer.from(shot.data, 'base64'));
  console.log(OUT, fs.statSync(OUT).size, 'bytes', W + 'x' + H, PAGE, landed);
  await send('Network.setBlockedURLs', { urls: [] });
  ws.close();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
