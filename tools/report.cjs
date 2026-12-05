/* SMESH METRO - tools/report.cjs
 * Assembles 01_Report.pdf from the documents in docs/ and the frames in
 * docs/evidence/shots/. Node only, no dependencies, same rule as the site:
 *
 *   node tools/report.cjs            writes build/report.html
 *   node tools/report.cjs --pdf      also prints it to build/01_Report.pdf
 *
 * The markdown subset understood here is deliberately small: headings,
 * paragraphs, tables, fenced code, lists, blockquotes, inline code, bold,
 * italics and links. Nothing else appears in docs/, and the converter refuses
 * to guess: a line that starts with a pipe must have a separator row under it.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BUILD = path.join(ROOT, 'build');

/* The order of the report. Each entry is one document; the title printed above
   it comes from the file itself, the first h1. */
const PARTS = [
  'reflection.md',
  'requirements.md',
  'stories.md',
  'content-privacy.md',
  'design.md',
  'testing.md',
  'partner-test.md',
  'ai-workflow.md',
  'backlog.md',
  'deployment.md'
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function inline(s) {
  let out = esc(s);
  out = out.replace(/`([^`]+)`/g, (m, c) => '<code>' + c + '</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) =>
    '<a href="' + u + '">' + t + '</a>');
  return out;
}

function markdown(src) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) { i++; continue; }

    if (/^(-{3,}|\*{3,})$/.test(line.trim())) { html.push('<hr>'); i++; continue; }

    if (/^```/.test(line)) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      html.push('<pre>' + esc(buf.join('\n')) + '</pre>');
      continue;
    }

    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const lvl = h[1].length;
      html.push('<h' + lvl + '>' + inline(h[2]) + '</h' + lvl + '>');
      i++;
      continue;
    }

    if (/^\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(/^\|[-\s|:]+\|$/.test(rows[1] || '') ? 2 : 1);
      html.push('<table><thead><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') +
        '</tr></thead><tbody>' +
        body.map((r) => '<tr>' + cells(r).map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') +
        '</tbody></table>');
      continue;
    }

    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      html.push('<blockquote>' + inline(buf.join(' ')) + '</blockquote>');
      continue;
    }

    if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      const ordered = /^\d+\.\s+/.test(line);
      const items = [];
      while (i < lines.length && (/^[-*]\s+/.test(lines[i]) || /^\d+\.\s+/.test(lines[i]))) {
        let text = lines[i].replace(/^[-*]\s+|^\d+\.\s+/, '');
        i++;
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^[-*\d]/.test(lines[i].trim())) {
          text += ' ' + lines[i].trim(); i++;
        }
        items.push('<li>' + inline(text) + '</li>');
      }
      html.push('<' + (ordered ? 'ol' : 'ul') + '>' + items.join('') + '</' + (ordered ? 'ol' : 'ul') + '>');
      continue;
    }

    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(```|#{1,4}\s|\||>|-|\d+\.)/.test(lines[i])) buf.push(lines[i++]);
    /* a line that starts with something the branches above did not claim would
       otherwise collect nothing and the loop would never move past it */
    if (!buf.length) buf.push(lines[i++]);
    html.push('<p>' + inline(buf.join(' ')) + '</p>');
  }
  return html.join('\n');
}

/* The appendix reads its captions from the frames document instead of keeping a
   second list that can disagree with the first. */
function frames() {
  const src = fs.readFileSync(path.join(ROOT, 'docs/evidence/frames.md'), 'utf8');
  const rows = src.split('\n').filter((l) => /^\|\s*`/.test(l));
  return rows.map((r) => {
    const c = r.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((x) => x.trim());
    /* frames.md holds two tables now: the appendix frames from the local rig and
       the eight frames taken from the published address. The file names say which
       is which, and the folder has to come from the name or the live frames get
       looked for in the shots folder and printed as broken images. */
    const file = c[0].replace(/`/g, '');
    return { file, dir: /_live_/.test(file) ? 'live' : 'shots', page: c[1], size: c[2], theme: c[3], shows: c[4] };
  });
}

const CSS = `
@page { size: A4; margin: 18mm 16mm; }
* { box-sizing: border-box; }
body { font-family: 'Segoe UI', system-ui, sans-serif; font-size: 10.5pt; line-height: 1.5;
  color: #14181f; margin: 0; }
h1 { font-size: 19pt; margin: 0 0 10pt; letter-spacing: -0.01em; }
h2 { font-size: 13.5pt; margin: 18pt 0 7pt; }
h3 { font-size: 11.5pt; margin: 13pt 0 5pt; }
h4 { font-size: 10.5pt; margin: 11pt 0 4pt; }
p { margin: 0 0 8pt; }
a { color: #14181f; text-decoration: none; border-bottom: 1px solid #b9c0ca; }
code { font-family: 'Consolas', monospace; font-size: 9.3pt; background: #f1efe9; padding: 1px 4px; border-radius: 3px; }
pre { font-family: 'Consolas', monospace; font-size: 8.6pt; line-height: 1.45; background: #f7f5f0;
  border: 1px solid #dcd7cb; border-radius: 6px; padding: 9pt 11pt; white-space: pre-wrap; overflow-wrap: anywhere; margin: 0 0 10pt; }
blockquote { margin: 0 0 9pt; padding: 2pt 0 2pt 11pt; border-left: 3px solid #c9c2b3; color: #3c4451; }
ul, ol { margin: 0 0 9pt; padding-left: 17pt; }
li { margin-bottom: 3pt; }
table { width: 100%; border-collapse: collapse; margin: 0 0 11pt; font-size: 9.2pt; }
th { text-align: left; background: #eceadf; border-bottom: 1.4px solid #b9b3a4; padding: 4pt 6pt; font-weight: 700; }
td { border-bottom: 1px solid #ddd8cc; padding: 4pt 6pt; vertical-align: top; }
tr { break-inside: avoid; }
h1, h2, h3 { break-after: avoid; }
section.part { break-before: page; }
.cover { text-align: left; padding-top: 40mm; }
.cover .mark { display: inline-block; width: 46px; height: 46px; border-radius: 50%;
  border: 4px solid #e2453c; color: #e2453c; font-weight: 800; font-size: 20pt; line-height: 38px; text-align: center; }
.cover h1 { font-size: 30pt; margin: 14pt 0 6pt; }
.cover .sub { font-size: 13pt; color: #4b5563; margin-bottom: 26pt; }
.cover dl { display: grid; grid-template-columns: 130px 1fr; gap: 4pt 10pt; font-size: 10.5pt; margin: 0; }
.cover dt { color: #6b7280; }
.cover dd { margin: 0; }
.toc { columns: 1; }
.toc li { margin-bottom: 2pt; }
figure { margin: 0 0 13pt; break-inside: avoid; }
/* Two frames are phone-shaped, 1200 x 2597. Width alone would print them 385mm
   tall, taller than the page, so both dimensions are capped and the image keeps
   its own ratio inside them. */
figure img { display: block; margin: 0 auto; max-width: 100%; max-height: 170mm;
  width: auto; height: auto; border: 1px solid #d5d0c4; border-radius: 5px; }
figcaption { font-size: 8.8pt; color: #5b6472; margin-top: 4pt; }
figcaption b { color: #14181f; }
.shots { display: grid; grid-template-columns: 1fr; gap: 12pt; }
`;

function build() {
  const parts = PARTS.map((f) => {
    const src = fs.readFileSync(path.join(ROOT, 'docs', f), 'utf8');
    const id = f.replace(/\.md$/, '');
    return { id, file: f, html: markdown(src) };
  });

  const toc = parts.map((p, n) =>
    '<li>' + esc(p.html.match(/<h1>([^<]+)<\/h1>/)[1]) + '</li>').join('');

  const body = parts.map((p) => '<section class="part" id="' + p.id + '">' + p.html + '</section>').join('\n');

  /* The twenty-four PNG frames weigh 4.1 MB together; printing them straight
     from the HTML never finished. tools/shrink.cjs writes a 1200 px JPEG copy
     of every frame (1.9 MB together) into build/shots, and the report uses
     those when they exist. The originals in docs/evidence/shots stay
     untouched and stay in git; the captions still name the PNG files. */
  const shots = frames().map((f) => {
    const jpg = f.file.replace(/\.png$/, '.jpg');
    const src = fs.existsSync(path.join(BUILD, 'shots', jpg))
      ? 'shots/' + jpg : '../docs/evidence/' + f.dir + '/' + f.file;
    return '<figure><img src="' + src + '" alt="' + esc(f.shows) + '">' +
    '<figcaption><b>' + esc(f.file) + '</b> &middot; ' + esc(f.page) + ' &middot; ' +
    esc(f.size) + ' &middot; ' + esc(f.theme) + ' &mdash; ' + esc(f.shows) + '</figcaption></figure>';
  }).join('\n');

  const html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">' +
    '<title>SMESH METRO - TSIS #01 report</title>\n<style>' + CSS + '</style>\n</head>\n<body>\n' +
    '<section class="cover"><span class="mark">M</span><h1>SMESH METRO</h1>' +
    '<p class="sub">An interactive metro network of one student\'s study and projects</p>' +
    '<dl>' +
    '<dt>Assignment</dt><dd>TSIS #01 - Vibe-Coded Personal Website</dd>' +
    '<dt>Course</dt><dd>Software Engineering, KBTU</dd>' +
    '<dt>Author</dt><dd>Arman Nurmakhanbetov</dd>' +
    /* The date is read at build time rather than typed. A date written into a
       generator is a date that quietly goes stale: this one said 2026-12-03 on a
       build taken after midnight, and the cover of a submission should name the
       day the pack was assembled. `en-CA` is the locale that answers in
       year-month-day without a package. */
    '<dt>Date</dt><dd>' + new Date().toLocaleDateString('en-CA') + '</dd>' +
    '<dt>Source</dt><dd>' + esc(process.env.SMETRO_REPO || 'github.com/SmeshTV/smesh-metro') + '</dd>' +
    '<dt>Live site</dt><dd>' + esc(process.env.SMETRO_URL || 'not published yet at this build') + '</dd>' +
    '<dt>Assistant</dt><dd>Qoder Desktop, documented in the AI workflow part</dd>' +
    '</dl></section>\n' +
    '<section class="part"><h1>Contents</h1><ol class="toc">' + toc +
    '<li>Screenshots</li></ol></section>\n' +
    body +
    '<section class="part" id="shots"><h1>Screenshots</h1>' +
    '<p>The first 31 frames were captured from the site itself over the Chrome DevTools ' +
    'protocol, from a local server, in a throwaway browser profile. The last eight were taken ' +
    'from the published address, in a real browser tab, on 2026-12-05; their captions name the ' +
    'path on that host instead of a file in the repository. Every caption repeats the page, the ' +
    'viewport, the palette and what the frame is meant to show.</p>' +
    '<div class="shots">' + shots + '</div></section>\n' +
    '</body>\n</html>\n';

  fs.mkdirSync(BUILD, { recursive: true });
  const out = path.join(BUILD, 'report.html');
  fs.writeFileSync(out, html);
  console.log('WROTE ' + out + '  (' + (fs.statSync(out).size / 1024).toFixed(0) + ' KB, ' +
    parts.length + ' parts, ' + frames().length + ' frames)');
}

module.exports = { markdown, esc, CSS, ROOT, BUILD };

/* tools/evidence.cjs renders the AI evidence document with the same stylesheet,
   so the two PDFs cannot drift apart typographically. */
if (require.main === module) build();
