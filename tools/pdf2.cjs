/* SMESH METRO - tools/pdf2.cjs
 * Prints a page to PDF through Page.printToPDF with an explicit A4 box instead of
 * the document's own @page rule.
 *
 *   node tools/pdf2.cjs --port=9223 --url=http://localhost:8123/build/report.html \
 *       --out=build/01_Report.pdf --footer=true --wait=4000
 *
 * Why this exists: tools/pdf.cjs asks Chrome to prefer the CSS page size, and on this
 * document that call never comes back. It was 55 A4 pages with 26 embedded frames when
 * this tool was written and printed in 3.1 MB by the headless command line in 25 seconds;
 * it is 72 pages with 31 frames in 4.07 MB in 1.3 seconds now, and re-run against
 * each of those builds the protocol call was still unanswered: after 240, 420 and 600
 * seconds once, after 95 seconds once, after 240 seconds again on that build, and after
 * 150 seconds on the one that carries the station card, where the page had reported
 * `complete 31 0`. That
 * says the layout is fine and the
 * page-size negotiation is what hangs. This variant sets the paper explicitly, keeps the
 * footer, and adds a hard deadline so a stuck print is an exit code rather than a frozen
 * terminal.
 */
const fs = require('fs');
const path = require('path');

const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}
const PORT = argv.port || '9222';
const DEADLINE = Number(argv.deadline || 240000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const killer = setTimeout(() => { console.log('TIMEOUT after ' + DEADLINE + ' ms'); process.exit(1); }, DEADLINE);

(async () => {
  const keep = setInterval(() => {}, 500);
  const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
  const target = list.find((t) => t.type === 'page' && /build\//.test(t.url)) || list.find((t) => t.type === 'page');
  if (!target) throw new Error('no page target');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pend = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pend.set(mid, (m) => res(m.result || m.error || {}));
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

  await send('Page.enable');
  await send('Page.navigate', { url: argv.url });
  await sleep(parseInt(argv.wait || '4000', 10));
  const doc = await send('Runtime.evaluate', {
    expression: 'document.readyState + " " + document.images.length + " " + [...document.images].filter(i=>i.naturalWidth===0).length',
    returnByValue: true
  });
  console.log('PAGE ' + JSON.stringify(doc.result.value));

  const t0 = Date.now();
  const pdf = await send('Page.printToPDF', {
    preferCSSPageSize: false,
    paperWidth: 8.27, paperHeight: 11.69,
    printBackground: true,
    displayHeaderFooter: argv.footer === 'true',
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:7.5px;color:#6b7280;width:100%;text-align:center;-webkit-print-color-adjust:exact">' +
      (argv.title || 'SMESH METRO') + '  ·  <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    marginTop: 0, marginBottom: 0.45, marginLeft: 0, marginRight: 0
  });
  if (!pdf.data) throw new Error(JSON.stringify(pdf));
  const out = path.resolve(argv.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(pdf.data, 'base64'));
  console.log('WROTE ' + out + ' (' + (fs.statSync(out).size / 1024 / 1024).toFixed(2) + ' MB, printed in ' +
    ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  clearTimeout(killer);
  clearInterval(keep);
  ws.close();
  process.exit(0);
})().catch((e) => { console.log('ERR ' + e.message); process.exit(1); });
