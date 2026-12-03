/* SMESH METRO - tools/serve.cjs
 * A local server that behaves like the release does, so a test can be run
 * against http://localhost:8123 and mean the same thing it will mean on the
 * host. Node only, no packages, nothing written.
 *
 *   node tools/serve.cjs [--port=8123] [--root=.]
 *
 * Two behaviours matter and are the reason this file exists:
 *   - a missing path answers with my own 404.html at status 404, the way
 *     ErrorDocument does in .htaccess. A stock dev server returns its own
 *     error text, which is why "the 404 page works" could never be tested
 *     locally before;
 *   - the content types are the ones the browser needs to run ES modules and
 *     woff2 fonts, because a wrong type is a silent failure on the host too.
 */
const fs = require('fs');
const http = require('http');
const path = require('path');

const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}
const PORT = Number(argv.port || 8123);
const ROOT = path.resolve(argv.root || path.join(__dirname, '..'));

const TYPE = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon'
};

function send(res, code, file, body) {
  res.writeHead(code, {
    'Content-Type': TYPE[path.extname(file)] || 'application/octet-stream',
    'Content-Length': body.length,
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0].split('#')[0]);
  const rel = url === '/' ? '/index.html' : url;
  const file = path.join(ROOT, path.normalize(rel).replace(/^([.][.][/\\])+/, ''));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end('outside the release'); return; }
  let body;
  try {
    if (!fs.statSync(file).isFile()) throw new Error('not a file');
    body = fs.readFileSync(file);
  } catch (e) {
    /* ErrorDocument 404 /404.html, the same rule the host applies */
    try {
      body = fs.readFileSync(path.join(ROOT, '404.html'));
      res.writeHead(404, { 'Content-Type': TYPE['.html'], 'Content-Length': body.length, 'Cache-Control': 'no-store' });
      res.end(body);
      return;
    } catch (e2) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404');
      return;
    }
  }
  send(res, 200, file, body);
}).listen(PORT, '127.0.0.1', () => {
  console.log('serving ' + ROOT + ' on http://localhost:' + PORT + ' with ErrorDocument 404 /404.html');
});
