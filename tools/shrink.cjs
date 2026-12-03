/* SMESH METRO - tools/shrink.cjs
 * Makes PDF-friendly copies of the evidence frames: same picture, 1200 px wide,
 * JPEG instead of PNG. The tracked originals in docs/evidence/shots stay exactly
 * as they were captured; these copies exist only so the report does not embed
 * three megabytes of lossless screenshots.
 *
 *   node tools/shrink.cjs
 *
 * Uses the same debuggable Chrome as the test suite, because the only thing that
 * can decode and re-encode a PNG without a dependency is a browser.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'docs/evidence/shots');
const OUT = path.join(ROOT, 'build/shots');
const PORT = process.env.PORT || '9222';
const BASE = process.env.BASE || 'http://localhost:8123';
const WIDTH = 1200;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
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
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: '(async()=>{' + expr + '})()', awaitPromise: true, returnByValue: true });
    return r.result ? r.result.value : r.value;
  };

  await send('Page.enable');
  await send('Page.navigate', { url: BASE + '/index.html' });
  await sleep(3500);

  fs.mkdirSync(OUT, { recursive: true });
  const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.png')).sort();
  let bytes = 0;
  for (const f of files) {
    const dataUrl = await ev(`
      const img = new Image();
      img.src = '${BASE}/docs/evidence/shots/' + ${JSON.stringify(f)} + '?t=' + Date.now();
      await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('load ' + ${JSON.stringify(f)})); });
      const w = ${WIDTH}, h = Math.round(img.naturalHeight * (${WIDTH} / img.naturalWidth));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      return c.toDataURL('image/jpeg', 0.82);
    `);
    if (!dataUrl || !dataUrl.startsWith('data:image/jpeg')) throw new Error('no jpeg for ' + f);
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    const name = f.replace(/\.png$/, '.jpg');
    fs.writeFileSync(path.join(OUT, name), buf);
    bytes += buf.length;
    console.log(name.padEnd(26) + (buf.length / 1024).toFixed(0).padStart(5) + ' KB');
  }
  console.log('total ' + (bytes / 1024 / 1024).toFixed(2) + ' MB for ' + files.length + ' frames');
  clearInterval(keep);
  ws.close();
  process.exit(0);
})().catch((e) => { console.log('ERR ' + e.message); process.exit(1); });
