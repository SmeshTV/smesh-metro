/* SMESH METRO - tools/lag.cjs
 * Answers "where does it hitch", not "is it fast on average".
 *
 * tools/perf.cjs times a whole scenario and prints one histogram for it, so a page
 * that runs at 240 fps for five seconds and stops for one tenth of a second passes.
 * That number cannot find a place. This tool scrolls the same page in slices and
 * reports one row per slice: the frame cadence inside that slice, the layout and
 * style work the browser spent in it, and what the page says it is showing there
 * (the depth gauge label and the metre). The row that is red is the place, and the
 * columns say which kind of work made it red, which is the difference between
 * "the metro part lags" and "the escalator wall costs 4 ms of style per frame".
 *
 *   chrome.exe --headless=new --remote-debugging-port=9222 --user-data-dir=%TEMP%/smetro-test
 *   node tools/serve.cjs
 *   node tools/lag.cjs [--page=index.html] [--from=0] [--to=0] [--slice=300]
 *                      [--rate=900] [--w=1500] [--h=950] [--cpu=1] [--out=lag.json]
 *
 * The scroll is continuous, not stepped: inside a slice the page is advanced by
 * rate/slice pixels per animation frame, the same way the descent is meant to be
 * read by a wheel. --cpu=N is the amplifier, because a fast laptop hides a hitch a
 * visitor will feel. Frames are compared with this machine's own idle clock, which
 * the tool measures first, so a 60 Hz run and a 240 Hz run point at the same slice.
 *
 * --from/--to bound the travel in pixels; 0 means "the whole scrollable document".
 */
const fs = require('fs');
const path = require('path');

const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}
const PORT = argv.port || '9222';
const BASE = (argv.base || 'http://localhost:8123').replace(/\/$/, '');
const PAGE = '/' + String(argv.page || 'index.html').replace(/^\/+/, '');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'evidence', argv.out || 'lag.json');
const W = Number(argv.w || 1500);
const H = Number(argv.h || 950);
/* The pixel count the GPU actually rasterises. A Windows laptop at 150 % scale
   paints 2.25 times the pixels a deviceScaleFactor 1 measurement asks for, and a
   scroll-driven page whose cost is in paint looks free at 1 and stalls at 1.5. */
const DSF = Number(argv.dsf || 1);
const CPU = argv.cpu ? Number(argv.cpu) : 1;
const RATE = Number(argv.rate || 900);      /* px per second, a person on a wheel */
const SLICE = Number(argv.slice || 300);    /* px of travel per reported row */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* One continuous push from a to b, collecting the frame deltas it costs, plus the
   long-animation-frames the browser reported inside that window. A LoAF entry splits
   itself into script (startTime -> styleAndLayoutStart), style and layout
   (-> renderStart) and render (renderStart -> duration), which is the difference
   between "the page computes too much" and "the GPU repaints too much". */
const DRIVE = (a, b) => `
  const RATE = ${RATE}, SLICE = ${SLICE};
  const deltas = [];
  let prev = 0;
  let y = ${a};
  const t0 = performance.now();
  while (y < ${b} - 0.5) {
    const elapsed = performance.now() - t0;
    y = Math.min(${b}, ${a} + RATE * elapsed / 1000);
    window.scrollTo({ top: y, behavior: 'instant' });
    const d = await new Promise((r) => requestAnimationFrame((now) => { if (prev) deltas.push(now - prev); prev = now; r(now); }));
  }
  const g = document.querySelector('.gauge__stage');
  const n = document.querySelector('.gauge__num');
  const sorted = deltas.slice().sort((x, y2) => x - y2);
  const q = (f) => sorted.length ? +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * f))].toFixed(2) : 0;
  const sum = deltas.reduce((x, y2) => x + y2, 0);
  const lf = (window.__lf || []).splice(0);
  const add = (k) => +lf.reduce((x, e) => x + (e[k] || 0), 0).toFixed(1);
  return {
    frames: deltas.length, sampleMs: +sum.toFixed(0),
    p50: q(0.5), p95: q(0.95), worst: sorted.length ? +sorted[sorted.length - 1].toFixed(2) : 0,
    overTwice: sorted.filter((x) => x > q(0.5) * 2).length,
    over50: sorted.filter((x) => x > 50).length,
    loaf: lf.length, loafMax: lf.length ? +Math.max(...lf.map((e) => e.duration)).toFixed(1) : 0,
    loafOver200: lf.filter((e) => e.duration > 200).length,
    lfTop: lf.filter((e) => e.duration > 80).sort((x, y) => y.duration - x.duration).slice(0, 4),
    scriptMs: add('script'), styleLayoutMs: add('styleLayout'), renderMs: add('render'),
    stage: g ? g.textContent : '', depth: n ? n.textContent : '',
    scrollY: Math.round(window.scrollY),
    anims: document.getAnimations ? document.getAnimations().length : -1
  };`;

(async () => {
  const keep = setInterval(() => {}, 500);
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  /* Same rule the suite follows: a tab of this site or a tab of our own making,
     never "whichever tab is on top". See E40 in docs/ai-workflow.md. */
  let target = list.find((t) => t.type === 'page' && t.url.startsWith(BASE) && !t.url.includes('/build/'));
  if (!target) {
    target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${BASE}${PAGE}`, { method: 'PUT' })).json();
    await sleep(1500);
  }
  if (!target || !target.webSocketDebuggerUrl) {
    console.log('NO TARGET: no tab on ' + BASE + ' and Chrome refused a new one');
    process.exit(1);
  }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pend = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || m.error || {}); pend.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pend.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const evalIn = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception && r.exceptionDetails.exception.description || JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const metrics = async () => {
    const o = {};
    (await send('Performance.getMetrics')).metrics?.forEach((x) => { o[x.name] = x.value; });
    return o;
  };

  await send('Page.enable');
  /* E47: Chrome runs no animation frames in a tab it considers hidden, so a lens
     that attaches to one measures a frozen page and prints a confident number
     about it. Take the foreground, or refuse to run. */
  await send('Page.bringToFront').catch(() => {});
  await sleep(400);
  if (String(await evalIn('return document.visibilityState;')) !== 'visible') {
    console.log('NO FOREGROUND TAB: the page does not report itself visible, so this run would measure a tab Chrome has stopped animating.');
    clearInterval(keep);
    ws.close();
    process.exit(2);
  }
  await send('Runtime.enable');
  await send('Performance.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DSF, mobile: false });
  if (CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: CPU });

  await send('Page.navigate', { url: BASE + PAGE });
  await sleep(2600);

  /* Long-animation-frame entries carry their own split of the frame, so the same
     run can tell a script stall from a style stall from a paint stall. On an engine
     without the entry type these columns stay zero and only the cadence is real. */
  const loafNote = await evalIn(`
    window.__lf = [];
    const types = PerformanceObserver.supportedEntryTypes || [];
    if (!types.includes('long-animation-frame')) return 'long-animation-frame unsupported';
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        const end = e.startTime + e.duration;
        const sla = e.styleAndLayoutStart > e.startTime ? e.styleAndLayoutStart : end;
        const rs = e.renderStart > e.startTime ? e.renderStart : end;
        const s = (e.scripts && e.scripts[0]) || null;
        window.__lf.push({
          at: +e.startTime.toFixed(1), duration: +e.duration.toFixed(1),
          blocking: +(e.blockingDuration || 0).toFixed(1),
          renderStart: +(rs - e.startTime).toFixed(1),
          script: +(sla - e.startTime).toFixed(1),
          styleLayout: +Math.max(0, rs - sla).toFixed(1),
          render: +Math.max(0, end - rs).toFixed(1),
          invoker: s ? (s.invoker || '') : '', src: s ? (s.sourceURL || '') : '', dur: s ? +(s.duration || 0).toFixed(1) : 0
        });
      }
    }).observe({ type: 'long-animation-frame', buffered: true });
    return 'observing';`);
  console.log('long frames: ' + loafNote);

  const geom = await evalIn(`
    window.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 400));
    const wrap = document.querySelector('.descent');
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return { max: Math.round(max),
             descentTop: wrap ? Math.round(wrap.getBoundingClientRect().top + window.scrollY) : -1,
             descentSpan: wrap ? Math.round(wrap.offsetHeight - window.innerHeight) : 0 };`);

  const from = argv.from !== undefined && argv.from !== true ? Number(argv.from) : Math.max(0, geom.descentTop);
  const to = argv.to !== undefined && argv.to !== true ? Number(argv.to) : (geom.descentSpan > 0 ? geom.descentTop + geom.descentSpan : geom.max);

  /* the machine's own clock, measured with nothing moving */
  const CLOCK = Number(await evalIn(`
    const d = []; let p = 0;
    for (let i = 0; i < 40; i++) await new Promise((r) => requestAnimationFrame((now) => { if (p) d.push(now - p); p = now; r(); }));
    d.sort((a, b) => a - b);
    return d.length ? +d[Math.floor(d.length / 2)].toFixed(2) : 16.7;`)) || 16.7;

  console.log(`page ${PAGE} at ${W}x${H}@${DSF}x = ${Math.round(W * DSF)}x${Math.round(H * DSF)} painted px` +
    `${CPU > 1 ? ', cpu/' + CPU : ''}, ` +
    `travel ${from}..${to} px, ${Math.round((to - from) / RATE * 1000) / 1000}s of scroll at ${RATE} px/s, idle clock ${CLOCK}ms`);
  console.log('slice      m  stage            frames   p50     p95   worst  >2x  >50   layout  recalc   anims   lf lfmax   scr   sty   ren');
  const rows = [];
  for (let a = from; a < to; a += SLICE) {
    const b = Math.min(to, a + SLICE);
    const m0 = await metrics();
    const r = await evalIn(DRIVE(a, b));
    const m1 = await metrics();
    const sec = Math.max(0.2, (r.sampleMs || 0) / 1000);
    r.from = a; r.to = b;
    r.layout = +(((m1.LayoutDuration || 0) - (m0.LayoutDuration || 0)) * 1000).toFixed(1);
    r.recalc = +(((m1.RecalcStyleDuration || 0) - (m0.RecalcStyleDuration || 0)) * 1000).toFixed(1);
    r.script = +(((m1.ScriptDuration || 0) - (m0.ScriptDuration || 0)) * 1000).toFixed(1);
    r.task = +(((m1.TaskDuration || 0) - (m0.TaskDuration || 0)) * 1000).toFixed(1);
    r.layoutPerSec = +(r.layout / sec).toFixed(1);
    r.recalcPerSec = +(r.recalc / sec).toFixed(1);
    r.p50Ratio = +(r.p50 / CLOCK).toFixed(2);
    rows.push(r);
    console.log(`${String(a).padStart(5)}-${String(b).padEnd(5)} ${(r.depth || '').padEnd(6)} ${(r.stage || '').slice(0, 14).padEnd(15)} ` +
      `${String(r.frames).padStart(6)} ${String(r.p50).padStart(6)} ${String(r.p95).padStart(6)} ${String(r.worst).padStart(7)} ` +
      `${String(r.overTwice).padStart(4)} ${String(r.over50).padStart(5)} ` +
      `${String(r.layout).padStart(7)} ${String(r.recalc).padStart(7)} ${String(r.anims).padStart(7)} ` +
      `${String(r.loaf).padStart(3)} ${String(r.loafMax).padStart(5)} ${String(r.scriptMs).padStart(6)} ${String(r.styleLayoutMs).padStart(5)} ${String(r.renderMs).padStart(6)}`);
  }

  const byTravel = rows.slice();
  rows.sort((x, y) => (y.p95 - x.p95));
  console.log('\nworst cadence: ' + rows.slice(0, 5).map((r) => `${r.from}-${r.to} ${r.depth || ''} p95 ${r.p95}ms (x${r.p50Ratio}) layout ${r.layoutPerSec}ms/s recalc ${r.recalcPerSec}ms/s`).join('\n               '));
  const heavy = [];
  rows.forEach((r) => (r.lfTop || []).forEach((e) => heavy.push(Object.assign({ slice: r.from + '-' + r.to, depth: r.depth }, e))));
  heavy.sort((x, y) => y.duration - x.duration);
  if (heavy.length) {
    console.log('\nlong animation frames over 80ms (script / style+layout / render split):');
    heavy.slice(0, 8).forEach((h) => console.log(`  ${h.slice} ${h.depth} ${h.duration}ms  script ${h.script}  style ${h.styleLayout}  render ${h.render}  ${h.invoker} ${h.src}`));
  }
  fs.writeFileSync(OUT, JSON.stringify({
    ran: new Date().toISOString(), page: PAGE, base: BASE, viewport: W + 'x' + H, cpuThrottle: CPU,
    ratePxPerSec: RATE, slicePx: SLICE, clockMs: CLOCK, travel: { from, to },
    worst: rows.slice(0, 8).map((r) => ({ from: r.from, to: r.to, depth: r.depth, stage: r.stage, p50: r.p50, p95: r.p95, worst: r.worst, layoutPerSec: r.layoutPerSec, recalcPerSec: r.recalcPerSec })),
    rows: byTravel
  }, null, 2) + '\n');
  console.log('WROTE ' + path.relative(ROOT, OUT));
  clearInterval(keep);
  ws.close();
  setTimeout(() => process.exit(0), 1200).unref();
})().catch((e) => { console.log('ERR ' + e.message); process.exit(1); });
