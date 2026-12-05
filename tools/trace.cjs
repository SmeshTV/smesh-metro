/* SMESH METRO - tools/trace.cjs
 * Prints the traceability table in docs/testing.md section 7.
 *
 *   node tools/trace.cjs            the markdown table body
 *   node tools/trace.cjs --check    fail if the table in docs/testing.md disagrees
 *
 * Why a tool prints it: the test-case column used to be typed, and a typed table
 * drifts. A case that stops carrying a requirement disappears from the table here,
 * which turns a false claim into a visible gap. The requirement labels come from
 * the `req` field of each case in docs/evidence/verify.json, the file the browser
 * suite writes; nothing in this file can add a case that did not run.
 *
 * The gate and manual columns are written by hand, because they point at documents
 * and at a person, not at a test that can record itself.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const EVIDENCE = path.join(ROOT, 'docs', 'evidence', 'verify.json');

/* requirement -> [gate checks, documentary evidence]. Keys are in report order. */
const ORDER = [
  ['FR-01', 'network of six lines', '', 'sitemap diagram'],
  ['FR-02', 'line page', '', 'wireframe in design.md'],
  ['FR-03', 'the descent', '', 'screenshots'],
  ['FR-04', 'departures board', '', 'screenshot'],
  ['FR-05', 'language switch', '', 'step 2: tray found, switch not reported'],
  ['FR-06', 'local state', '', 'privacy page inventory'],
  ['FR-07', 'the ride sequence', '', 'frames 09 and 20, taken mid-ride'],
  ['FR-08', 'clickable map', '', 'step 7 failed: the schema was not reached, P-02'],
  ['FR-09', 'station addresses', '', 'README link table'],
  ['FR-10', 'terminus hands over', '', 'step 4: not confirmed remotely'],
  ['FR-11', 'list view', '', 'frame 13; step 1 and the content gap P-01'],
  ['FR-12', 'contact form', '', 'step 5: the mail app opened, P-03'],
  ['FR-13', 'own 404 page', '', 'hosting note in deployment.md'],
  ['FR-14', 'swipe', '', 'step 9: not covered remotely'],
  ['FR-15', 'privacy page', '', 'content-privacy.md'],
  ['FR-16', 'station chime', '', 'step 6: not covered, no ears on this side'],
  ['NFR-01', 'no dependencies', '1, 8', 'THIRD_PARTY_LICENSES.md'],
  ['NFR-02', 'size', '10', 'deployment.md'],
  ['NFR-03', 'small screens', '11', 'phone screenshots'],
  ['NFR-04', 'two themes', '', 'screenshots of both'],
  ['NFR-05', 'reduced motion', '', 'step 10: not covered remotely'],
  ['NFR-06', 'complete translations', '2-5', 'copy review by a native reader'],
  ['NFR-07', 'keyboard', '', 'step 3: not covered, phone only'],
  ['NFR-08', 'no private data', '9', 'content-privacy.md'],
  ['NFR-09', 'accessible names', '7', 'screenshot of the menu open'],
  ['NFR-10', 'without JavaScript', '13, 14', 'step 11: not covered on a phone'],
  ['NFR-11', 'graceful dictionary failure', '14', 'frames 26 and 27'],
  ['NFR-12', 'motion measured, not admired', '16, 17', 'perf evidence; step 12 gave one smooth report on a phone']
];

function table() {
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, 'utf8'));
  const rows = ORDER.map(([id, name, gates, manual]) => {
    const cases = ev.results.filter((r) => (r.req || '').split(/\s+/).includes(id))
      .map((r) => r.id);
    const gateText = gates
      ? 'gate ' + gates.split(',').map((g) => g.trim()).map((g) =>
        g.includes('-') ? '#' + g.split('-')[0] + '-#' + g.split('-')[1] : '#' + g).join(', ')
      : '';
    const auto = [gateText, cases.length ? cases.join(', ') : '']
      .filter(Boolean).join(', ') || 'nothing automated';
    return '| ' + id + ' ' + name + ' | ' + auto + ' | ' + manual + ' |';
  });
  const head = '| Requirement | Automated | Manual or documentary |\n' +
    '|-------------|-----------|-----------------------|';
  return [head].concat(rows).join('\n');
}

const out = table();
if (argvCheck()) {
  const doc = fs.readFileSync(path.join(ROOT, 'docs', 'testing.md'), 'utf8');
  const want = out.split('\n').slice(2);
  const missing = want.filter((row) => !doc.includes(row));
  console.log(missing.length
    ? 'TRACE TABLE DIFFERS from docs/testing.md in ' + missing.length + ' row(s):\n' + missing.join('\n')
    : 'trace table matches docs/testing.md (' + want.length + ' requirements)');
  process.exit(missing.length ? 1 : 0);
}
console.log(out);

function argvCheck() { return process.argv.includes('--check'); }
