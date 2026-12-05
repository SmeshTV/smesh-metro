/* SMESH METRO - tools/gaplens.cjs
 * Reads the air between visible controls off a real page, one page at a time, without
 * the thresholds. tools/audit.cjs is the gate: it decides. This tool is the lens: it
 * prints every visible control box and every neighbouring pair under a distance, so a
 * number quoted in docs/testing.md can be traced to the pixels on the screen instead of
 * to the CSS value someone expected. Same channel as the suite, no packages.
 *
 *   chrome.exe --headless=new --remote-debugging-port=9222 --user-data-dir=%TEMP%/smetro-test
 *   node tools/serve.cjs
 *   node tools/gaplens.cjs [--port=9222] [--base=http://localhost:8123]
 *                          [--page=index.html] [--w=1500] [--h=950] [--scroll=0] [--min=28]
 *
 * The gap is measured between the boxes the elements paint, so a control that wraps
 * another control is widened to its children first and the pair is never counted twice.
 * `axis` says which way they are nearest: beside, stacked, or overlap. `[both tall]` marks
 * a pair where both boxes are 44 px high or more, which is the case where a small gap
 * reads as a group rather than a crowd. Pairs inside one bordered tray, such as the three
 * language chips, print their real distance and are excused by the gate, not here.
 */
const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}
const PORT = argv.port || '9222';
const BASE = (argv.base || 'http://localhost:8123').replace(/\/$/, '');
const PAGE = argv.page || 'index.html';
const W = Number(argv.w || 1500);
const H = Number(argv.h || 950);
const SCROLL = Number(argv.scroll || 0);
const MIN = Number(argv.min || 28);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROBE = [
  '(() => {',
  '  const out = []; const errs = [];',
  '  const sel = "a[href], button, input, select, textarea, [role=\\"button\\"], [tabindex]";',
  '  const name = (el) => (el.getAttribute("aria-label") || el.textContent || el.id || el.className || el.tagName).replace(/\\s+/g, " ").trim().slice(0, 26);',
  '  const vis = (el) => { for (let n = el; n && n !== document.documentElement; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === "hidden" || +s.opacity < 0.05 || s.display === "none") return null; } const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return null; if (r.bottom < -2 || r.top > innerHeight + 2) return null; return r; };',
  '  const box = (el) => { let r = vis(el); if (!r) return null; for (const ch of el.querySelectorAll("a[href],button,input,[role=\\"button\\"]")) { if (getComputedStyle(ch).position !== "absolute" && getComputedStyle(ch).position !== "fixed") continue; const cr = ch.getBoundingClientRect(); r = { left: Math.min(r.left, cr.left), top: Math.min(r.top, cr.top), right: Math.max(r.right, cr.right), bottom: Math.max(r.bottom, cr.bottom) }; } return r; };',
  '  const seen = [];',
  '  for (const el of document.querySelectorAll(sel)) {',
  '    const r = box(el); if (!r) continue;',
  '    let dup = false;',
  '    for (const s of seen) { if (s.el.contains(el) || el.contains(s.el)) { dup = true; break; } }',
  '    if (dup) continue;',
  '    seen.push({ el, r });',
  '    out.push({ tag: el.tagName.toLowerCase(), label: name(el), parent: (el.parentElement ? (el.parentElement.className || el.parentElement.tagName) : "").toString().slice(0, 24), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), cls: (el.className || "").toString().slice(0, 26) });',
  '  }',
  '  const pairs = [];',
  '  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {',
  '    const a = out[i], b = out[j];',
  '    const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);',
  '    const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);',
  '    let gap = null, axis = null;',
  '    if (ox > 4 && oy > 4) { gap = -Math.min(ox, oy); axis = "overlap"; }',
  '    else if (ox > 4) { gap = Math.max(a.t - b.b, b.t - a.b); axis = "stacked"; }',
  '    else if (oy > 4) { gap = Math.max(a.l - b.r, b.l - a.r); axis = "beside"; }',
  '    else continue;',
  '    if (gap >= ' + MIN + ') continue;',
  '    const sameTray = a.cls && b.cls && a.parent === b.parent;',
  '    pairs.push({ a: a.tag + "." + a.cls, b: b.tag + "." + b.cls, ta: a.label, tb: b.label, axis, gap: +gap.toFixed(1), ah: a.h, bh: b.h, sameTray });',
  '  }',
  '  return JSON.stringify({ y: Math.round(scrollY), n: out.length, items: out, pairs });',
  '})()'
].join('\n');

(async () => {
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
  let id = 0; const pend = new Map();
  const route = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  };
  ws.onmessage = route;
  const send = (method, params = {}) => new Promise((res) => { const n = ++id; pend.set(n, (m) => res(m.result || m.error || {})); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.exceptionDetails) throw new Error(((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text));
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
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 500 });
  await send('Page.navigate', { url: BASE + '/' + PAGE });
  await sleep(2500);
  /* the descent reveals its stages as it is looked at, so a scroll position is only
     reachable after the page has been through it once */
  await ev('window.scrollTo({top: document.body.scrollHeight, behavior: "instant"})');
  await sleep(500);
  await ev('window.scrollTo({top: 0, behavior: "instant"})');
  await sleep(400);
  if (SCROLL) { await ev('window.scrollTo({top: ' + SCROLL + ', behavior: "instant"})'); await sleep(700); }
  const d = JSON.parse(await ev(PROBE));
  console.log(PAGE + ' ' + W + 'x' + H + ' scrollY ' + d.y + '  visible controls ' + d.n);
  for (const it of d.items) {
    console.log('  ' + it.tag.padEnd(7) + String(it.w).padStart(4) + 'x' + String(it.h).padStart(4) +
      '  x' + String(it.l).padStart(5) + ' y' + String(it.t).padStart(5) + '  .' + it.cls.padEnd(26) + ' "' + it.label + '"');
  }
  console.log('  tight pairs under ' + MIN + 'px:');
  if (!d.pairs.length) console.log('    none');
  for (const p of d.pairs) {
    console.log('    ' + p.axis.padEnd(8) + String(p.gap).padStart(6) + 'px  ' + p.a + ' "' + p.ta + '"  <->  ' + p.b + ' "' + p.tb + '"' +
      (p.ah >= 44 && p.bh >= 44 ? '   [both tall]' : '') + (p.sameTray ? '   [one tray]' : ''));
  }
  ws.close();
  setTimeout(() => process.exit(0), 800).unref();
})().catch((e) => { console.log('ERR ' + e.message); process.exit(1); });
