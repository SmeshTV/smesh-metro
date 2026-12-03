/* SMESH METRO - tools/pdf.cjs
 * Prints a page to PDF through the same debuggable Chrome the test suite uses:
 *
 *   node tools/pdf.cjs --url=http://localhost:8123/build/report.html --out=build/01_Report.pdf
 *
 * Nothing here belongs to the site. It is a local assembly tool, so the report
 * can be rebuilt from the documents without a word processor or a package.
 */

const fs = require('fs');
const path = require('path');

const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}
const PORT = argv.port || '9222';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  /* the DevTools socket alone does not keep the event loop alive, so a long
     printToPDF call would end the process before the answer arrived */
  const keep = setInterval(() => {}, 500);
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const target = list.find((t) => t.type === 'page');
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
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: argv.url });
  await sleep(parseInt(argv.wait || '6000', 10));

  const doc = await send('Runtime.evaluate', { expression: 'document.readyState + " " + document.images.length + " " + [...document.images].filter(i=>i.naturalWidth===0).length', returnByValue: true });
  console.log('PAGE ' + JSON.stringify(doc.result.value));

  const pdf = await send('Page.printToPDF', {
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: argv.footer === 'true',
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:7.5px;color:#6b7280;width:100%;text-align:center;-webkit-print-color-adjust:exact">' +
      (argv.title || 'SMESH METRO') + ' &nbsp;·&nbsp; <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    marginTop: argv.mt ? +argv.mt : 0,
    marginBottom: argv.mb ? +argv.mb : 0.45,
    marginLeft: 0,
    marginRight: 0
  });
  if (!pdf.data) throw new Error(JSON.stringify(pdf));
  const out = path.resolve(argv.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(pdf.data, 'base64'));
  console.log('WROTE ' + out + '  (' + (fs.statSync(out).size / 1024 / 1024).toFixed(2) + ' MB)');
  clearInterval(keep);
  ws.close();
  process.exit(0);
})().catch((e) => { console.log('ERR ' + e.message); process.exit(1); });
