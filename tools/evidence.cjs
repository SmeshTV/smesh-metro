/* SMESH METRO - tools/evidence.cjs
 * Builds 03_AI_Evidence.pdf out of the real session logs, not out of memory.
 *
 *   node tools/evidence.cjs                      writes build/evidence.html
 *   node tools/evidence.cjs --pdf                also prints build/03_AI_Evidence.pdf
 *
 * What goes in, and where it is provably from:
 *
 *   X1  the one sentence I was given as the assignment, copied out of the main
 *       session transcript, plus the log of the tool calls made in reply to it;
 *   X2..Xn  every delegated review agent: the prompt it received and its
 *       complete reply, both verbatim from its own transcript file;
 *   X6  the five Bolt.new prompts from the plan file, verbatim, with the note
 *       that this route was rejected before any code was generated;
 *   the evaluation of each exchange is hand written in docs/ai-evidence-notes.md
 *       because it is a judgement, not a log.
 *
 * The transcript paths are machine-specific, so they come from the environment
 * or the command line; nothing here is invented when a log is missing.
 */

const fs = require('fs');
const path = require('path');
const { markdown, esc, CSS, ROOT, BUILD } = require('./report.cjs');

const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}

const SESSION = argv.session || process.env.SMETRO_SESSION || '';
const AGENT_DIR = argv.agents || process.env.SMETRO_AGENTS || '';
const PLAN = argv.plan || process.env.SMETRO_PLAN || 'C:/Users/Arman/Downloads/bolt_prompts.md';

function read(p) {
  try { return fs.readFileSync(p, 'utf8'); } catch (e) { return null; }
}

/* one JSON record per line; the harness writes both tool traffic and prose */
function records(p) {
  const src = read(p);
  if (!src) return [];
  const out = [];
  for (const line of src.split('\n')) {
    if (!line.trim()) continue;
    try { out.push(JSON.parse(line)); } catch (e) { /* a half-written tail line */ }
  }
  return out;
}

function textOf(rec) {
  const m = rec.message || {};
  const c = m.content;
  if (typeof c === 'string') return [{ type: 'text', text: c }];
  return Array.isArray(c) ? c : [];
}

/* ---- X1: the assignment sentence and the reply to it ---------------------- */
function humanTurns(recs) {
  const skip = [/^(<[a-z-]+ |Caveat:|Caveat$|The user (interrupted|picked|sent))/i,
    /^This session is being continued/i, /^\[SYSTEM NOTIFICATION/i,
    /^\[Request interrupted/i, /^Base directory for this skill:/i];
  const out = [];
  for (const r of recs) {
    const m = r.message || {};
    if ((m.role || r.role) !== 'user') continue;
    const blocks = textOf(r).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
    if (!blocks.trim()) continue;
    if (skip.some((re) => re.test(blocks.trim()))) continue;
    out.push({ at: r.timestamp || '', text: blocks });
  }
  return out;
}

function actionLog(recs, fromAt, untilAt) {
  const seen = new Set();
  const rows = [];
  for (const r of recs) {
    const m = r.message || {};
    if ((m.role || r.role) !== 'assistant') continue;
    const at = r.timestamp || '';
    if (at <= fromAt || (untilAt && at >= untilAt)) continue;
    for (const b of textOf(r)) {
      if (b.type !== 'tool_use') continue;
      const inp = b.input || {};
      const what = String(inp.command || inp.file_path || inp.pattern || inp.requirements ||
        inp.description || inp.url || inp.prompt || '').replace(/\s+/g, ' ').trim();
      const key = b.name + '|' + what.slice(0, 150);
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ name: b.name, what: what.slice(0, 150) });
    }
  }
  return rows;
}

/* ---- X2..Xn: a delegated agent, prompt and complete reply ----------------- */
function agentExchange(file) {
  const recs = records(file);
  let prompt = '', at = '', done = '';
  const models = new Set();
  const reply = [];
  const calls = {};
  for (const r of recs) {
    const m = r.message || {};
    if (r.type === 'user' && !prompt) {
      const blocks = textOf(r);
      if (blocks.length && blocks[0].type === 'text') { prompt = blocks[0].text; at = r.timestamp || ''; }
    }
    if ((m.role || r.role) !== 'assistant') continue;
    if (m.model) models.add(m.model);
    for (const b of textOf(r)) {
      if (b.type === 'tool_use') calls[b.name] = (calls[b.name] || 0) + 1;
      if (b.type === 'text') { reply.push(b.text); done = r.timestamp || done; }
    }
  }
  const meta = read(file.replace(/\.jsonl$/, '.meta.json'));
  let label = '';
  try { label = JSON.parse(meta).description || ''; } catch (e) { /* no meta */ }
  return {
    file: path.basename(file), label, at, done, prompt,
    reply: reply.join('\n\n'),
    models: [...models].join(', ') || 'not recorded',
    calls: Object.entries(calls).map(([k, v]) => k + ' x' + v).join(', ') || 'none',
    records: recs.length
  };
}

function agentFiles() {
  if (!AGENT_DIR || !fs.existsSync(AGENT_DIR)) return [];
  const want = (argv.exchange || 'Focused code review,Traceability spot audit,Audit requirements traceability,Review code for bugs and security,Review three-language completeness,Review design from captured frames')
    .split(',').map((s) => s.trim().toLowerCase());
  return fs.readdirSync(AGENT_DIR).filter((f) => f.endsWith('.jsonl')).map((f) => {
    const p = path.join(AGENT_DIR, f);
    const meta = read(p.replace(/\.jsonl$/, '.meta.json'));
    let desc = '';
    try { desc = (JSON.parse(meta).description || '').toLowerCase(); } catch (e) { }
    return { p, desc };
  }).filter((x) => want.some((w) => x.desc.includes(w.toLowerCase()))).map((x) => x.p);
}

/* ---- the Bolt.new plan ---------------------------------------------------- */
function planPrompts() {
  const src = read(PLAN);
  if (!src) return null;
  const parts = src.split(/^## /m).slice(1);
  return parts.filter((p) => /^ПРОМТ \d/.test(p.trim())).map((p) => {
    const nl = p.indexOf('\n');
    return { title: p.slice(0, nl).trim(), body: p.slice(nl + 1).trim() };
  });
}

function fence(text) {
  const ticks = (String(text).match(/`+/g) || []).reduce((a, m) => Math.max(a, m.length), 0);
  const bar = '`'.repeat(Math.max(3, ticks + 1));
  return bar + '\n' + text + '\n' + bar;
}

function build() {
  const notes = read(path.join(ROOT, 'docs/ai-evidence-notes.md'));
  if (!notes) {
    console.log('docs/ai-evidence-notes.md is missing: that file carries the evaluation of every exchange, and the brief asks for it.');
    process.exit(1);
  }

  const blocks = [];
  blocks.push('# AI evidence: prompts, responses, evaluation\n');
  blocks.push(read(path.join(ROOT, 'docs/ai-workflow.md')));

  blocks.push('\n---\n\n# Exchange log, taken from the session files\n');
  blocks.push('The text below is copied out of the transcripts the assistant writes as it ' +
    'works, by `tools/evidence.cjs`, and re-stated nowhere. Line breaks inside a quoted block ' +
    'are the ones the file contains. Where a reply is long it is quoted complete; nothing here ' +
    'is summarised and called a quote.\n');

  const recs = records(SESSION);
  const humans = humanTurns(recs);
  const latest = humans[humans.length - 1];
  /* The heading of this section promises the assignment, so the turn quoted under
     it has to be the one that sent the assignment. Taking the last human turn was
     a caption describing the wrong picture: in a session that has been continued,
     the last turn is whatever was complained about most recently. The turn is
     therefore chosen by what it says, and the sentence that opened the current
     round is quoted as its own exchange under it. */
  const brief = humans.find((h) => /метро|экскурс|сызы/i.test(h.text)) || latest;
  if (brief) {
    const until = brief === latest ? null : latest.at;
    const acts = actionLog(recs, brief.at, until);
    blocks.push('\n## X1. The assignment as it was sent\n');
    blocks.push('Session transcript `' + path.basename(SESSION) + '`, human turn ' +
      (humans.indexOf(brief) + 1) + ' of ' + humans.length + ', ' + brief.at + '.\n');
    blocks.push('**Prompt, verbatim, spelling included:**\n' + fence(brief.text.trim()) + '\n');
    if (/附件引用/.test(brief.text)) {
      blocks.push('The two lines at the end of that block are the harness listing the attached ' +
        'files; the sentence above them is what was typed.\n');
    }
    blocks.push('**Response.** There is no chat reply to quote: the answer to this sentence ' +
      'was work. The transcript records ' + acts.length +
      ' distinct tool calls made after it, listed in order. The first forty:\n');
    blocks.push(fence(acts.slice(0, 40).map((a, i) => String(i + 1).padStart(3) + '. ' + a.name + '  ' + a.what).join('\n')) + '\n');
    const counts = {};
    acts.forEach((a) => { counts[a.name] = (counts[a.name] || 0) + 1; });
    blocks.push('Whole reply by tool: ' + Object.entries(counts).map(([k, v]) => '`' + k + '` x' + v).join(', ') +
      ', ' + acts.length + ' distinct calls in total.\n');
    if (brief !== latest) {
      const round = actionLog(recs, latest.at, null);
      blocks.push('\n## X1b. The sentence that opened the next round\n');
      blocks.push('Same transcript, human turn ' + (humans.indexOf(latest) + 1) + ' of ' +
        humans.length + ', ' + latest.at + '.\n');
      blocks.push('**Prompt, verbatim, spelling included:**\n' + fence(latest.text.trim()) + '\n');
      blocks.push('**Response.** Again there is no chat reply to quote: ' + round.length +
        ' distinct tool calls follow it, the first forty in order.\n');
      blocks.push(fence(round.slice(0, 40).map((a, i) => String(i + 1).padStart(3) + '. ' + a.name + '  ' + a.what).join('\n')) + '\n');
    }
  } else {
    blocks.push('\n## X1. The assignment as it was sent\n\nNo session transcript was supplied, ' +
      'so this exchange is not evidenced here. Run with `--session=<path to the session .jsonl>`.\n');
  }

  const agents = agentFiles().map(agentExchange);
  agents.forEach((a, i) => {
    blocks.push('\n## X' + (i + 2) + '. ' + a.label + '\n');
    blocks.push('Delegated agent, transcript `' + a.file + '`, model `' + a.models +
      '`, started ' + a.at + ', finished ' + a.done + ', ' + a.records + ' records, tool calls: ' + a.calls + '.\n');
    blocks.push('**Prompt given to the agent, verbatim:**\n' + fence(a.prompt.trim()) + '\n');
    blocks.push('**Complete response from the agent, verbatim:**\n' + fence(a.reply.trim() || '(the transcript holds no prose reply for this agent)') + '\n');
  });
  if (!agents.length) {
    blocks.push('\n## X2 and onward. Delegated review agents\n\nNo agent transcripts were found. ' +
      'Run with `--agents=<the subagents folder of the session>`.\n');
  }

  const plan = planPrompts();
  if (plan && plan.length) {
    blocks.push('\n## X' + (agents.length + 2) + '. The route that was planned first, and dropped\n');
    blocks.push('Before this build I wrote five prompts for Bolt.new, in Russian, and attached ' +
      'the file to the assignment sentence. They are quoted complete because the brief asks for ' +
      'the exact initial prompt, and this was it. Nothing was generated with them, which is why ' +
      'there is no response to quote; the rejection and its reason are recorded as E2 above.\n');
    plan.forEach((p) => blocks.push('\n### ' + p.title + '\n' + fence(p.body) + '\n'));
  }

  blocks.push('\n---\n\n# Evaluation\n');
  blocks.push(notes);

  const html = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">' +
    '<title>SMESH METRO - TSIS #01 AI evidence</title>\n<style>' + CSS + '</style>\n</head>\n<body>\n' +
    '<section class="cover"><span class="mark">M</span><h1>SMESH METRO</h1>' +
    '<p class="sub">03_AI_Evidence.pdf: the prompts, the answers, and what I did with them</p>' +
    '<dl>' +
    '<dt>Assignment</dt><dd>TSIS #01 - Vibe-Coded Personal Website</dd>' +
    '<dt>Course</dt><dd>Software Engineering, KBTU</dd>' +
    '<dt>Author</dt><dd>Arman Nurmakhanbetov</dd>' +
    /* read at build time, for the reason written in tools/report.cjs */
    '<dt>Date</dt><dd>' + new Date().toLocaleDateString('en-CA') + '</dd>' +
    '<dt>Tool</dt><dd>Qoder Desktop, model tier recorded per exchange where the log carries it</dd>' +
    '<dt>Evidence</dt><dd>session transcript and agent transcripts, extracted by tools/evidence.cjs</dd>' +
    '</dl></section>\n' +
    blocks.map((b, i) => '<section class="part"' + (i ? '' : ' style="break-before:auto"') + '>' + markdown(b) + '</section>').join('\n') +
    '</body>\n</html>\n';

  fs.mkdirSync(BUILD, { recursive: true });
  const out = path.join(BUILD, 'evidence.html');
  fs.writeFileSync(out, html);
  console.log('WROTE ' + out + '  (' + (fs.statSync(out).size / 1024).toFixed(0) + ' KB, ' +
    agents.length + ' agent exchanges, ' + (plan ? plan.length : 0) + ' plan prompts)');

  if (argv.pdf) {
    const { execFileSync } = require('child_process');
    try {
      console.log(execFileSync(process.execPath, [path.join(ROOT, 'tools', 'pdf.cjs'),
        '--url=http://localhost:8123/build/evidence.html',
        '--out=' + path.join(BUILD, '03_AI_Evidence.pdf'),
        '--footer=true', '--title=SMESH METRO - TSIS #01 - AI Evidence', '--wait=9000'].concat(
        process.env.NO_PROXY ? [] : []), { encoding: 'utf8' }));
    } catch (e) { console.log('PDF step failed: ' + (e.stdout || '') + (e.stderr || '') + e.message); }
  }
}

build();
