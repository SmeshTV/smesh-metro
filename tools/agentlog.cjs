/* SMESH_METRO - tools/agentlog.cjs
 * Extracts one delegated agent exchange from a Qoder session transcript:
 * the exact prompt the agent was given, the model it ran on, what it did, and
 * its complete reply, verbatim.
 *
 *   node tools/agentlog.cjs --file=<agent-*.jsonl> [--max=4000]
 *
 * Read-only. Used to build 03_AI_Evidence.pdf from the real log rather than
 * from memory, so nothing here shortens a response except by the --max cap,
 * which is reported when it bites.
 */
const fs = require('fs');

const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}
if (!argv.file) { console.log('usage: node tools/agentlog.cjs --file=<agent.jsonl>'); process.exit(1); }

const lines = fs.readFileSync(argv.file, 'utf8').split('\n').filter((l) => l.trim());
let prompt = null, promptAt = '', models = new Set(), tools = {}, reply = [], replyAt = '';
for (const line of lines) {
  let r; try { r = JSON.parse(line); } catch (e) { continue; }
  const m = r.message || {};
  const c = m.content;
  if (r.type === 'user' && prompt === null && typeof c === 'string') { prompt = c; promptAt = r.timestamp || ''; }
  if (m.role !== 'assistant' || !Array.isArray(c)) continue;
  if (m.model) models.add(m.model);
  for (const block of c) {
    if (block.type === 'tool_use') tools[block.name] = (tools[block.name] || 0) + 1;
    if (block.type === 'text') { reply.push(block.text); replyAt = r.timestamp || replyAt; }
  }
}

const calls = Object.entries(tools).map(([k, v]) => k + ' x' + v).join(', ');
const max = Number(argv.max || 4000);
const full = reply.join('\n\n');
console.log('AGENT ' + argv.file.split('/').pop().split('\\').pop());
console.log('started ' + promptAt + '  finished ' + replyAt + '  records ' + lines.length);
console.log('model ' + [...models].join(', ') + '  tool calls: ' + (calls || 'none'));
console.log('\n--- PROMPT (verbatim, ' + prompt.length + ' chars) ---\n' + prompt.trim());
console.log('\n--- RESPONSE (verbatim, ' + full.length + ' chars' +
  (full.length > max ? ', truncated to ' + max : '') + ') ---\n' + full.trim().slice(0, max));
