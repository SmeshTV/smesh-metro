/* SMESH METRO - tools/transcript.cjs
 * Reads a Qoder session transcript (JSONL) and prints an index of the human
 * turns, or the full text of the ones selected with --pick.
 *
 *   node tools/transcript.cjs --file=<session.jsonl>                 index
 *   node tools/transcript.cjs --file=<session.jsonl> --pick=3,7,12   full text
 *
 * Nothing is written here; the output goes to stdout for review first. The
 * transcript is the raw record of the assistant session, so what it contains is
 * evidence, not something this tool invents.
 */
const fs = require('fs');

const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}
if (!argv.file) { console.log('usage: node tools/transcript.cjs --file=<session.jsonl> [--pick=1,2]'); process.exit(1); }

/* one JSON object per line; a 46 MB file parses fine line by line */
const lines = fs.readFileSync(argv.file, 'utf8').split('\n').filter((l) => l.trim());
const turns = [];
for (const line of lines) {
  let rec;
  try { rec = JSON.parse(line); } catch (e) { continue; }
  const msg = rec.message || rec;
  const role = msg.role || rec.role;
  if (!role) continue;
  const content = msg.content;
  let text = '';
  if (typeof content === 'string') text = content;
  else if (Array.isArray(content)) {
    text = content.filter((c) => c && c.type === 'text').map((c) => c.text).join('\n');
  }
  if (!text) continue;
  /* the harness injects reminders, compaction summaries and skill bodies into
     user turns; they are not what he typed, so they are not turns here */
  if (role === 'user' && (/^(<[a-z-]+ |Caveat:|Caveat$|The user (interrupted|picked|sent))/i.test(text.trim()) ||
      /^This session is being continued/i.test(text.trim()) ||
      /^\[SYSTEM NOTIFICATION/i.test(text.trim()) ||
      /^\[Request interrupted/i.test(text.trim()) ||
      /^Base directory for this skill:/i.test(text.trim()))) continue;
  turns.push({ role, at: rec.timestamp || msg.timestamp || '', text });
}

const humans = turns.filter((t) => t.role === 'user');
if (argv.actions) {
  /* the assistant's reply to a prompt is mostly tool calls, not chat text, so
     the honest rendering of "the response" is the action log itself */
  const n = Number(argv.actions);
  const h = humans[n - 1];
  if (!h) { console.log('no human turn ' + n); process.exit(1); }
  console.log('EXCHANGE ' + n + '  ' + h.at);
  console.log('PROMPT: ' + h.text.replace(/\s+/g, ' ').trim().slice(0, 400));
  const hi = turns.indexOf(h);
  const nextHuman = turns.slice(hi + 1).find((t) => t.role === 'user');
  const until = nextHuman ? nextHuman.at : '9999';
  const recs = lines.slice();
  let printed = 0;
  const seen = new Set();
  for (const line of recs) {
    let r; try { r = JSON.parse(line); } catch (e) { continue; }
    const m = r.message || r;
    if ((m.role || r.role) !== 'assistant') continue;
    const at = r.timestamp || '';
    if (at <= h.at || at >= until) continue;
    if (!Array.isArray(m.content)) continue;
    for (const c of m.content) {
      if (c.type !== 'tool_use') continue;
      const inp = c.input || {};
      const what = inp.command || inp.file_path || inp.pattern || inp.requirements || inp.description || inp.url || '';
      const label = String(what).replace(/\s+/g, ' ').trim().slice(0, 150);
      const key = c.name + '|' + label;
      if (seen.has(key)) continue;
      seen.add(key);
      console.log('  ' + c.name + ': ' + label);
      if (++printed >= Number(argv.max || 80)) { console.log('  ... truncated at ' + printed); process.exit(0); }
    }
  }
  console.log('  ' + printed + ' distinct tool calls recorded in reply');
  process.exit(0);
}
if (!argv.pick) {
  humans.forEach((t, i) => {
    const flat = t.text.replace(/\s+/g, ' ').trim();
    console.log(String(i + 1).padStart(3) + '  ' + (t.at || '').slice(0, 19) + '  ' + flat.slice(0, 110));
  });
  console.log('\n' + humans.length + ' human turns, ' + turns.filter((t) => t.role === 'assistant').length + ' assistant turns');
  process.exit(0);
}

const wanted = String(argv.pick).split(',').map(Number);
for (const n of wanted) {
  const h = humans[n - 1];
  if (!h) { console.log('no human turn ' + n); continue; }
  console.log('\n\n########## EXCHANGE ' + n + '  ' + h.at + ' ##########');
  console.log('\n--- PROMPT ---\n' + h.text.trim());
  const hi = turns.indexOf(h);
  const replies = [];
  for (let i = hi + 1; i < turns.length; i++) {
    if (turns[i].role === 'user') break;
    if (turns[i].role === 'assistant') replies.push(turns[i].text.trim());
  }
  console.log('\n--- RESPONSE (' + replies.length + ' assistant messages) ---');
  replies.forEach((r, i) => console.log('\n[' + (i + 1) + '] ' + r));
}
