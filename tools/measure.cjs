/* SMESH METRO - tools/measure.cjs
 * A hand lens for one question at a time: where exactly are these boxes, and do
 * they touch. audit.cjs answers "is anything wrong anywhere"; this answers "what
 * did the browser actually do to this pair", which is what a frame only hints at.
 *
 *   node tools/measure.cjs --page=index.html --w=1500 --scroll=3058
 *   node tools/measure.cjs --page=courses.html --w=390 --mobile=1
 *
 * It reads getBoundingClientRect for a short list of named selectors and prints
 * every pair whose boxes overlap, plus the opacity of anything mid-fade. Nothing
 * here is a rule and nothing is judged; the numbers go to stdout for a person to
 * look at.
 */
const PORT = process.env.PORT || '9222';
const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}
const BASE = (argv.base || 'http://localhost:8123').replace(/\/$/, '');
const PAGE = argv.page || 'index.html';
const W = Number(argv.w || 1500);
const H = Number(argv.h || (W < 500 ? 844 : 950));
const SCROLL = Number(argv.scroll || 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SEL = [
  '.esc__caption', '.esc__rail--l', '.esc__rail--r', '.esc__steps', '.esc__panel--l',
  '.plaque', '.pavilion', '.gauge', '.gauge__stage', '.gauge__rail', '.gauge__num',
  '.descent__concourse .in', '.descent__concourse h2', '.descent__concourse p',
  '.arrows', '.train', '.dot.now', '.cap', '.led', '.ticket', '.map-scroll', '.map'
];

const PROBE = `(() => {
  const SEL = ${JSON.stringify(SEL)};
  const box = (r) => ({ l: Math.round(r.left), t: Math.round(r.top),
    r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) });
  const found = [];
  for (const sel of SEL) {
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 && r.height < 1) continue;
      const s = getComputedStyle(el);
      found.push({ sel, box: box(r), opacity: +(+s.opacity).toFixed(2),
        text: (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 22),
        pos: s.position });
    }
  }
  const hits = [];
  for (let i = 0; i < found.length; i++) {
    for (let j = i + 1; j < found.length; j++) {
      const a = found[i].box, b = found[j].box;
      const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
      const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (ox > 0 && oy > 0) hits.push({ a: found[i].sel + found[i].text.slice(0, 8),
        b: found[j].sel + found[j].text.slice(0, 8), ox, oy });
    }
  }
  return JSON.stringify({ scrollY: Math.round(window.scrollY), innerWidth: innerWidth, found, hits });
})()`;

async function main() {
  const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
  let target = list.find((t) => t.type === 'page' && t.url.startsWith(BASE) && !t.url.includes('/build/'));
  if (!target) {
    /* E47: a tab of this site, or a tab of my own making, never whatever is on
       top; and never a page under /build/, which the same local server happens to
       serve but which is not the site. */
    target = await (await fetch('http://127.0.0.1:' + PORT + '/json/new?' + BASE + '/' + PAGE,
      { method: 'PUT' })).json();
    await sleep(1500);
  }
  if (!target || !target.webSocketDebuggerUrl) {
    console.log('NO TARGET: start Chrome with --remote-debugging-port=' + PORT);
    process.exit(2);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pend = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const n = ++id;
    pend.set(n, (m) => res(m.result || m.error || {}));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.exceptionDetails) {
      throw new Error('probe: ' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) ||
        r.exceptionDetails.text));
    }
    return r.result && r.result.value;
  };

  await send('Page.enable');
  /* E47: Chrome runs no animation frames in a tab it considers hidden, so a lens
     that attaches to one measures a frozen page and prints a confident number
     about it. Take the foreground, or refuse to run. */
  await send('Page.bringToFront').catch(() => {});
  await sleep(400);
  if (String(await ev('document.visibilityState')) !== 'visible') {
    console.log('NO FOREGROUND TAB: the page does not report itself visible, so this run would measure a tab Chrome has stopped animating.');
    
    ws.close();
    process.exit(2);
  }
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 500 });
  await send('Page.navigate', { url: BASE + '/' + PAGE });
  await sleep(2200);
  if (SCROLL) { await ev('window.scrollTo({top: ' + SCROLL + ', behavior: "instant"})'); await sleep(600); }
  const out = JSON.parse(await ev(PROBE));
  console.log(PAGE + '  ' + W + 'x' + H + '  scrollY ' + out.scrollY + '  innerWidth ' + out.innerWidth);
  for (const f of out.found) {
    console.log('  ' + f.sel.padEnd(26) + ' x' + String(f.box.l).padStart(5) +
      ' y' + String(f.box.t).padStart(5) + '  ' + String(f.box.w).padStart(4) + 'x' +
      String(f.box.h).padStart(4) + '  op ' + String(f.opacity).padEnd(4) + ' ' + f.pos +
      (f.text ? '  "' + f.text + '"' : ''));
  }
  console.log('  overlapping pairs:');
  if (!out.hits.length) console.log('    none');
  for (const h of out.hits) console.log('    ' + h.a + '  /  ' + h.b + '   ' + h.ox + 'x' + h.oy + 'px');
  ws.close();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
