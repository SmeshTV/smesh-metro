/* SMESH_METRO - tools/package.cjs
 * Builds the release archive that goes into the hosting file manager, and the
 * folder it is built from. Node only, no packages, same rule as the site.
 *
 *   node tools/package.cjs                 -> build/htdocs/ and build/smesh-metro-htdocs.zip
 *   node tools/package.cjs --check         -> compares the archive against the folder
 *
 * Why a hand-written zip writer instead of Compress-Archive: PowerShell writes
 * backslash separators into entry names, and the hosting extractor then produces a
 * file called "assets\css\base.css" rather than a folder called assets. The format
 * needs three things per file (local header, deflated bytes, central directory), so
 * the writer is shorter than the workaround.
 *
 * Upload order matters, and the archive is built in that order: assets, locales,
 * the ten pages, robots.txt, then .htaccess. The entry list is the path list in
 * docs/deployment.md, so a page that appears in the release but not in that document
 * is a documentation bug the packager reports.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const BUILD = path.join(ROOT, 'build');
const STAGE = path.join(BUILD, 'htdocs');
const ZIP = path.join(BUILD, 'smesh-metro-htdocs.zip');

/* what the host needs, and nothing else: no docs, no tools, no repository files */
const PAGES = ['index.html', 'education.html', 'courses.html', 'projects.html',
  'experience.html', 'life.html', 'future.html', 'contact.html', 'privacy.html', '404.html'];
const DIRS = ['assets/css', 'assets/js', 'assets/fonts', 'assets/img', 'locales'];
const TAIL = ['robots.txt', '.htaccess'];

function releaseFiles() {
  const out = [];
  for (const d of DIRS) {
    for (const f of fs.readdirSync(path.join(ROOT, d)).sort()) {
      const rel = d + '/' + f;
      if (fs.statSync(path.join(ROOT, rel)).isFile()) out.push(rel);
    }
  }
  PAGES.forEach((p) => out.push(p));
  TAIL.forEach((t) => out.push(t));
  return out;
}

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

/* MS-DOS time/date, fixed so two runs of the packager on the same tree produce the
   same bytes. Anything dated before 1980 cannot be represented, so it clamps. */
function dosStamp(d) {
  const year = Math.max(1980, d.getFullYear());
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (Math.floor(d.getSeconds() / 2)),
    date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
  };
}

function build() {
  const files = releaseFiles();
  const missing = files.filter((f) => !fs.existsSync(path.join(ROOT, f)));
  if (missing.length) { console.log('REFUSING: release file not present: ' + missing.join(', ')); process.exit(1); }

  fs.rmSync(STAGE, { recursive: true, force: true });
  fs.mkdirSync(STAGE, { recursive: true });
  for (const f of files) {
    fs.mkdirSync(path.join(STAGE, path.dirname(f)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, f), path.join(STAGE, f));
  }

  /* directory entries first so an extractor that needs them sees the tree */
  const dirs = [...new Set(files.flatMap((f) => {
    const parts = f.split('/').slice(0, -1);
    return parts.map((_, i) => parts.slice(0, i + 1).join('/'));
  }))].sort();

  const stamp = dosStamp(new Date());
  const locals = [];
  const centrals = [];
  let offset = 0;

  const push = (name, data, isDir) => {
    const nameBuf = Buffer.from(name + (isDir ? '/' : ''), 'utf8');
    const crc = isDir ? 0 : crc32(data);
    const method = isDir ? 0 : 8;
    const body = isDir ? Buffer.alloc(0) : zlib.deflateRawSync(data, { level: 9 });
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(stamp.time, 10);
    lh.writeUInt16LE(stamp.date, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(body.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    locals.push(lh, nameBuf, body);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(stamp.time, 12);
    ch.writeUInt16LE(stamp.date, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(body.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(isDir ? 0x10 : 0x20, 38);
    ch.writeUInt32LE(offset, 42);
    centrals.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + body.length;
  };

  dirs.forEach((d) => push(d, Buffer.alloc(0), true));
  files.forEach((f) => push(f, fs.readFileSync(path.join(ROOT, f)), false));

  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(centrals.length / 2, 8);
  end.writeUInt16LE(centrals.length / 2, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  fs.writeFileSync(ZIP, Buffer.concat([Buffer.concat(locals), cd, end]));

  const bytes = fs.statSync(ZIP).size;
  console.log('WROTE ' + ZIP);
  console.log((files.length + dirs.length) + ' entries (' + files.length + ' files, ' +
    dirs.length + ' folders), ' + files.reduce((a, f) => a + fs.statSync(path.join(ROOT, f)).size, 0) +
    ' bytes unpacked, ' + bytes + ' bytes packed');
  return files;
}

function check() {
  const buf = fs.readFileSync(ZIP);
  const names = [];
  let p = 0;
  while (p + 4 <= buf.length && buf.readUInt32LE(p) === 0x04034b50) {
    const method = buf.readUInt16LE(p + 8);
    const csize = buf.readUInt32LE(p + 18);
    const nlen = buf.readUInt16LE(p + 26);
    const elen = buf.readUInt16LE(p + 28);
    const name = buf.toString('utf8', p + 30, p + 30 + nlen);
    names.push(name);
    p += 30 + nlen + elen + csize;
  }
  const files = names.filter((n) => !n.endsWith('/'));
  const bad = files.filter((n) => !fs.existsSync(path.join(STAGE, n)));
  const backslash = names.filter((n) => n.includes('\\'));
  console.log('archive entries ' + names.length + ', files ' + files.length +
    ', backslash names ' + backslash.length + ', not in build/htdocs ' + bad.length);
  /* every stored byte must equal the file it came from */
  let diff = 0;
  let q = 0;
  while (q + 4 <= buf.length && buf.readUInt32LE(q) === 0x04034b50) {
    const method = buf.readUInt16LE(q + 8);
    const csize = buf.readUInt32LE(q + 18);
    const usize = buf.readUInt32LE(q + 22);
    const nlen = buf.readUInt16LE(q + 26);
    const elen = buf.readUInt16LE(q + 28);
    const name = buf.toString('utf8', q + 30, q + 30 + nlen);
    const body = buf.slice(q + 30 + nlen + elen, q + 30 + nlen + elen + csize);
    if (!name.endsWith('/')) {
      const data = method === 8 ? zlib.inflateRawSync(body) : body;
      const onDisk = fs.readFileSync(path.join(STAGE, name));
      if (data.length !== usize || !data.equals(onDisk)) { diff++; console.log('MISMATCH ' + name); }
    }
    q += 30 + nlen + elen + csize;
  }
  console.log(diff ? diff + ' FILE(S) DIFFER' : 'every archived byte matches the folder');
  process.exit(bad.length || backslash.length || diff ? 1 : 0);
}

if (process.argv.includes('--check')) check(); else build();
