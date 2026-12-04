/* SMESH METRO - tools/check.cjs
 * The automated quality gate for the site. Node only, no dependencies, so it
 * runs the same on my laptop and on any other machine:
 *
 *   node tools/check.cjs
 *
 * It checks the things that are easy to break by accident in a three-language
 * static site: missing translations, labels that point at a key that does not
 * exist, links to pages that are not in the folder, images without alt text,
 * secrets that must never be published, and the size budget for free hosting.
 * Every check prints PASS or FAIL, the command exits with 1 if anything failed.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const LOCALES = ['kk', 'ru', 'en'];
const HTML = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const JS = fs.readdirSync(path.join(ROOT, 'assets/js')).filter((f) => f.endsWith('.js'));

let failures = 0;
const rows = [];

/* node tools/check.cjs --verbose prints every problem instead of the first 12 */
const VERBOSE = process.argv.includes('--verbose');

function report(name, problems, detail) {
  const ok = problems.length === 0;
  if (!ok) failures++;
  rows.push({ check: name, result: ok ? 'PASS' : 'FAIL', count: problems.length, detail: detail || '' });
  if (!ok) (VERBOSE ? problems : problems.slice(0, 12)).forEach((p) => console.log('   - ' + p));
  if (ok && detail) console.log('   ' + detail);
  return ok;
}

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/^/, ''));
}

/* flatten an object into "a.b.c" keys; arrays become key[0], key[1] ... */
function flatten(obj, prefix, out) {
  for (const k of Object.keys(obj)) {
    const key = prefix ? prefix + '.' + k : k;
    const v = obj[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else if (Array.isArray(v)) v.forEach((item, i) => out[key + '[' + i + ']'] = item);
    else out[key] = v;
  }
  return out;
}

const dicts = {};
LOCALES.forEach((code) => {
  dicts[code] = flatten(readJson('locales/' + code + '.json'), '', {});
});

/* helper: a key is satisfied by a string or by an array under the same name */
function hasKey(dict, key) {
  return dict[key] !== undefined || Object.keys(dict).some((k) => k.startsWith(key + '['));
}

/* 1. the three dictionaries hold exactly the same keys */
(function keyParity() {
  const problems = [];
  const base = Object.keys(dicts.en).sort();
  LOCALES.forEach((code) => {
    const keys = Object.keys(dicts[code]).sort();
    keys.filter((k) => !base.includes(k)).forEach((k) => problems.push(code + ' has a key en does not: ' + k));
    base.filter((k) => !keys.includes(k)).forEach((k) => problems.push(code + ' is missing: ' + k));
  });
  report('locale key parity', problems, base.length + ' keys x ' + LOCALES.length + ' languages');
})();

/* 2. arrays of the same length, so a bullet list is not shorter in one language */
(function listParity() {
  const problems = [];
  Object.keys(dicts.en).forEach((k) => {
    if (!k.includes('[')) return;
    const idx = k.replace(/\[\d+\]$/, '');
    LOCALES.forEach((code) => {
      const n = Object.keys(dicts[code]).filter((x) => x.startsWith(idx + '[')).length;
      const en = Object.keys(dicts.en).filter((x) => x.startsWith(idx + '[')).length;
      if (n !== en) problems.push(code + ' ' + idx + ' has ' + n + ' items, en has ' + en);
    });
  });
  report('list length parity', [...new Set(problems)]);
})();

/* 3. no empty string, and no copy that still holds a sentence from another language.
   Names of courses, tools and brands stay in English inside kk and ru text on
   purpose, so the allowlist is built from the English dictionary itself: every
   proper noun there is allowed. A whole untranslated sentence is not, because the
   small lowercase words in the middle of it are not proper nouns anywhere. */
const TERMS = ['Smesh Metro', 'cookie', 'cookies', 'tracker', 'online', 'offline', 'Enter', 'Esc', 'Site',
  'low-code', 'pull request', 'review'];

(function suspicious() {
  const values = Object.values(dicts.en).filter((v) => typeof v === 'string');
  const phrases = new Set();
  values.forEach((v) => {
    (v.match(/(?:[A-Z][A-Za-z'&.-]+)(?:\s+(?:and|of|for|the|on|to|in|or)\s+[A-Z][A-Za-z'&.-]+|\s+[A-Z][A-Za-z'&.-]+)*/g) || [])
      .forEach((p) => phrases.add(p.trim()));
    (v.match(/[A-Za-z][A-Za-z.'+/-]{2,}/g) || []).forEach((w) => {
      if (/^[A-Z]/.test(w)) phrases.add(w);
    });
  });
  TERMS.forEach((t) => phrases.add(t));

  const allow = [...phrases].filter(Boolean).sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const allowRe = allow.length ? new RegExp('\\b(?:' + allow.join('|') + ')\\b', 'gi') : null;

  const problems = [];
  LOCALES.forEach((code) => {
    Object.entries(dicts[code]).forEach(([k, v]) => {
      if (typeof v !== 'string') return;
      if (!v.trim()) problems.push(code + ' ' + k + ' is empty');
      /* CJK or Korean script never belongs in kk/ru/en copy */
      if (/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(v)) problems.push(code + ' ' + k + ' holds CJK characters');
      if (code === 'en') return;
      let rest = v.replace(/https?:\/\/\S+/g, ' ');
      if (allowRe) rest = rest.replace(allowRe, ' ');
      const left = rest.match(/[A-Za-z][A-Za-z.'-]{2,}/g) || [];
      if (left.length > 1) {
        problems.push(code + ' ' + k + ' still reads as English (' + left.slice(0, 6).join(' ') + '): ' + v.slice(0, 72));
      }
    });
  });
  report('empty and untranslated copy', [...new Set(problems)]);
})();

/* 4. every key the HTML asks for exists in every language */
(function htmlKeys() {
  const problems = [];
  HTML.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const used = [...src.matchAll(/data-i18n(?:-aria|-ph|-title)?="([^"]+)"/g)].map((m) => m[1]);
    const tk = [...src.matchAll(/data-(?:title|desc)-key="([^"]+)"/g)].map((m) => m[1]);
    used.concat(tk).forEach((key) => {
      LOCALES.forEach((code) => {
        if (!hasKey(dicts[code], key)) problems.push(file + ' asks for ' + code + ' "' + key + '" which is missing');
      });
    });
  });
  report('data-i18n keys resolve', [...new Set(problems)]);
})();

/* 5. every literal key the scripts ask for exists */
(function jsKeys() {
  const problems = [];
  const dynamic = ['ui.status.', 'station.', 'meta.', 'page.', 'nav.', 'privacy.', 'contact.', 'home.', 'ui.'];
  JS.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, 'assets/js', file), 'utf8');
    [...src.matchAll(/i18n\.t(?:list)?\('([^']+)'/g)]
      .map((m) => m[1])
      .filter((k) => !dynamic.some((d) => k.endsWith(d)))
      .forEach((key) => {
        LOCALES.forEach((code) => {
          if (!hasKey(dicts[code], key)) problems.push(file + ' asks for ' + code + ' "' + key + '" which is missing');
        });
      });
  });
  report('t() keys resolve', [...new Set(problems)]);
})();

/* 6. internal links point at files that exist */
(function links() {
  const problems = [];
  HTML.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    [...src.matchAll(/href="([^"#]+)(?:#[^"]*)?"/g)].map((m) => m[1]).forEach((href) => {
      if (/^(https?:|mailto:|tel:|\/\/)/.test(href) || href === '') return;
      if (!fs.existsSync(path.join(ROOT, href))) problems.push(file + ' links to a missing file: ' + href);
    });
    [...src.matchAll(/src="([^"]+)"/g)].map((m) => m[1]).forEach((src2) => {
      if (/^(https?:|data:)/.test(src2)) return;
      if (!fs.existsSync(path.join(ROOT, src2))) problems.push(file + ' loads a missing file: ' + src2);
    });
  });
  report('internal links and assets resolve', [...new Set(problems)]);
})();

/* 7. accessibility basics in the markup */
(function a11y() {
  const problems = [];
  HTML.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    [...src.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).forEach((tag) => {
      if (!/\balt=/.test(tag)) problems.push(file + ': <img> without alt');
    });
    [...src.matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]).forEach((tag) => {
      if (/role="img"/.test(tag) && !/aria-label=/.test(tag)) problems.push(file + ': decorative <svg role=img> without aria-label');
    });
    /* a button is labelled when its own opening tag says so, or when the markup
       inside it holds visible text, or when it only holds an icon that carries
       its own aria-label */
    [...src.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].forEach((m) => {
      const attrs = m[1];
      const inner = m[2];
      /* a lone icon entity is not a label a screen reader can announce */
      const text = inner.replace(/<[^>]+>/g, ' ').replace(/&#?\w+;/g, ' ').trim();
      if (text) return;
      const iconNamed = /aria-label="[^"]+"|<svg[^>]*aria-label="[^"]+"/.test(attrs + inner);
      if (!/aria-label|data-i18n-aria|title=/.test(attrs) && !iconNamed) {
        problems.push(file + ': empty button ' + (m[0].match(/class="([^"]+)"/) || ['', ''])[1]);
      }
    });
    if (!/<html[^>]*\blang=/.test(src)) problems.push(file + ': <html> has no lang');
    if (!/name="viewport"/.test(src)) problems.push(file + ': no viewport meta');
    if (!/charset="utf-8"/i.test(src)) problems.push(file + ': no utf-8 charset');
    if (!/name="description"/.test(src)) problems.push(file + ': no meta description');
  });
  report('accessibility and metadata', [...new Set(problems)]);
})();

/* 8. nothing secret and nothing third-party at runtime */
(function secrets() {
  const problems = [];
  const bad = [/service_role/i, /secret[_-]?key\s*[:=]/i, /password\s*[:=]\s*['"][^'"]{4,}/i, /BEGIN (RSA|OPENSSH) PRIVATE KEY/];
  const walk = (dir) => {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        /* build/, shots/ and tmp/ hold scratch output that never goes on the host:
           the report draft and its screenshots, which quote the words this check is
           looking for. They are the same folders the size budget skips. */
        if (['.git', 'node_modules', 'build', 'shots', 'tmp'].includes(e.name)) return;
        walk(p);
        return;
      }
      if (/\.(html|js|css|json|md|txt|htaccess)$|\.example$/.test(e.name) || e.name === '.htaccess') {
        const src = fs.readFileSync(p, 'utf8');
        bad.forEach((re) => {
          if (re.test(src)) problems.push(path.relative(ROOT, p) + ' matches ' + re);
        });
      }
      if (/\.(html|css|js)$/.test(e.name)) {
        const src = fs.readFileSync(p, 'utf8');
        [...src.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]).forEach((u) => {
          const host = u.split('/')[2];
          if (!/github\.com|linkedin\.com|t\.me|infinityfree|kesug\.com/.test(host)) {
            problems.push(path.relative(ROOT, p) + ' loads a runtime request to ' + host);
          }
        });
      }
    });
  };
  walk(ROOT);
  report('no secrets, no external requests', [...new Set(problems)]);
})();

/* 9. the public content rules from docs/content-privacy.md */
(function privacy() {
  const problems = [];
  const banned = [/student\s*id\b/i, /\bGPA\b/i, /service_role/, /password/i, /\+7\s?\d{3}/];
  const files = HTML.concat(['locales/kk.json', 'locales/ru.json', 'locales/en.json']);
  files.forEach((rel) => {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    banned.forEach((re) => {
      const m = src.match(re);
      if (m && !/password field|passwords for personal accounts/.test(src)) problems.push(rel + ' contains ' + re);
    });
  });
  report('no private data published', [...new Set(problems)]);
})();

/* 10. size budget for free hosting. The number has to mean what the visitor
       downloads, so it walks the site only: not the documents, not the tools,
       not the folders .gitignore keeps out of the release, and not the five
       repository files that never leave the laptop. This is the same set
       tools/package.cjs puts in the zip, so the two agree: 41 files. */
(function budget() {
  let total = 0;
  const skip = ['.git', 'node_modules', 'docs', 'tools', 'build', 'shots', 'tmp'];
  const notUploaded = ['README.md', 'AGENTS.md', 'LICENSE', 'THIRD_PARTY_LICENSES.md',
    '.gitignore', '.gitattributes', '.qoder'];
  const walk = (dir) => {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (skip.includes(e.name) || notUploaded.includes(e.name)) return;
        walk(p);
        return;
      }
      if (notUploaded.includes(e.name)) return;
      total += fs.statSync(p).size;
    });
  };
  walk(ROOT);
  const kb = total / 1024;
  report('release size under 2 MB', kb > 2048 ? ['site is ' + kb.toFixed(0) + ' KB'] : [], kb.toFixed(0) + ' KB to upload');
})();

/* 11. one document per page. A duplicated tail is text the browser silently
       folds back into <body>, which leaves the page with two #ticket elements
       and two noscript blocks while still looking like valid HTML. */
(function structure() {
  const problems = [];
  HTML.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const count = (re) => (src.match(re) || []).length;
    if (count(/<\/html>/g) !== 1) problems.push(file + ': ' + count(/<\/html>/g) + ' closing </html>');
    if (count(/<\/body>/g) !== 1) problems.push(file + ': ' + count(/<\/body>/g) + ' closing </body>');
    if ((src.split('</html>')[1] || '').replace(/\s/g, '')) problems.push(file + ': markup after </html>');
    const ids = [...src.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    const dup = [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))];
    if (dup.length) problems.push(file + ': duplicate id ' + dup.join(', '));
    if (count(/<main\b/g) !== 1) problems.push(file + ': ' + count(/<main\b/g) + ' <main> elements');
    if (!/<h1[\s>]/.test(src)) problems.push(file + ': no <h1>');
  });
  report('one document per page', problems);
})();

/* 12. headings say one thing each. A heading that borrows the key of another
       heading on the same page prints the same words twice, which is what the
       privacy page did until the short list got its own title. The Kazakh text
       written into the HTML is what a visitor sees before the dictionary loads,
       so it has to be the dictionary value, not a paraphrase. */
(function headings() {
  const problems = [];
  const kk = readJson(path.join('locales', 'kk.json'));
  HTML.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const found = [...src.matchAll(/<h[1-4][^>]*\bdata-i18n="([^"]+)"[^>]*>([^<]*)</g)]
      .map((m) => ({ key: m[1], text: m[2].trim() }));
    const twice = [...new Set(found.map((h) => h.key).filter((k, i, a) => a.indexOf(k) !== i))];
    twice.forEach((k) => problems.push(file + ': heading key ' + k + ' used twice'));
    found.forEach((h) => {
      if (!Object.prototype.hasOwnProperty.call(kk, h.key)) problems.push(file + ': heading key ' + h.key + ' is not in kk.json');
      else if (typeof kk[h.key] === 'string' && h.text && h.text !== kk[h.key]) {
        problems.push(file + ': heading ' + h.key + ' reads "' + h.text + '" in HTML, "' + kk[h.key] + '" in kk.json');
      }
    });
  });
  report('headings say one thing each', problems);
})();

/* 13. a page that cannot run JavaScript still speaks. NFR-10 has been credited
       to "gate #7" in the traceability table while no check looked at
       <noscript> at all: the suite only counted the blocks as a duplicate
       structure test. A visitor with scripts off has to learn what is missing. */
(function noscript() {
  const problems = [];
  HTML.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const blocks = [...src.matchAll(/<noscript>([\s\S]*?)<\/noscript>/g)];
    if (blocks.length !== 1) { problems.push(file + ': ' + blocks.length + ' noscript blocks'); return; }
    const words = blocks[0][1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (words.length < 30) problems.push(file + ': noscript says only "' + words + '"');
    if (!/[А-Яа-яЁё]/.test(words)) problems.push(file + ': noscript text is not in the language of the markup');
  });
  report('every page speaks without JavaScript', problems);
})();

/* 14. the markup carries its own words. An element tagged for translation with
       nothing inside it has no Kazakh fallback at all: it is blank until a
       dictionary is fetched, which quietly breaks NFR-10 (no JavaScript) and
       NFR-11 (no readable dictionary). Four pages had such elements; the 404
       heading was one of them, so a missing page announced itself with an empty
       <h1> whenever locales could not be read. */
(function fallbackText() {
  const problems = [];
  HTML.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const m of src.matchAll(/<([a-z0-9]+)((?:"[^"]*"|[^>"])*?)\bdata-i18n="([^"]+)"((?:"[^"]*"|[^>"])*?)>([^<]*)</gi)) {
      const tag = m[1];
      const attrs = m[2] + m[4];
      if (/\bdata-i18n-(aria|ph|title)=/.test(attrs)) continue;
      if (!m[5].trim()) problems.push(file + ': <' + tag + ' data-i18n="' + m[3] + '"> has no text of its own');
    }
  });
  report('every translated element has fallback text', problems);
})();

/* 15. none of the defaults that make a page read as generated rather than drawn.
       Adrian Krebs audited 1 590 Show HN front pages and turned what separated the
       AI-made ones into deterministic rules measured on computed styles. Six of
       those rules can be read straight out of the source, so they are gated here:
       frosted glass, gradient-filled surfaces, a saturated stripe down the side of
       a card, coloured glow, a display face from the templated list, and the small
       uppercase tracked label sitting above a heading. The palette rule looks at the
       accent a page wears by default, not at the six line colours: a metro map needs
       a violet line the way it needs a red one, and assets/js/data.js is content. */
const TEMPLATED_FONTS = ['Inter', 'Manrope', 'Poppins', 'Montserrat', 'Roboto', 'Outfit',
  'Space Grotesk', 'Sora', 'Plus Jakarta Sans', 'DM Sans', 'Nunito', 'Raleway', 'Lato',
  'Open Sans', 'Work Sans', 'Figtree', 'Epilogue', 'Albert Sans'];

/* rules of a stylesheet as [selector, body] pairs; at-rule headers are skipped and
   the rules nested inside them are found instead */
function cssRules(src) {
  return [...src.matchAll(/([^{}\/@]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
}

(function designDefaults() {
  const problems = [];
  const cssFiles = fs.readdirSync(path.join(ROOT, 'assets/css')).filter((f) => f.endsWith('.css'));
  const sheets = cssFiles.map((f) => ({ f, src: fs.readFileSync(path.join(ROOT, 'assets/css', f), 'utf8') }));
  const rules = [];
  sheets.forEach(({ f, src }) => cssRules(src).forEach((r) => rules.push({ file: f, ...r })));

  sheets.forEach(({ f, src }) => {
    if (/backdrop-filter\s*:/.test(src)) problems.push(f + ': uses backdrop-filter (frosted glass)');
    if (/background-clip\s*:\s*text/.test(src)) problems.push(f + ': gradient clipped into text');
    if (/transition\s*:\s*all\b/.test(src)) problems.push(f + ': transition: all');
  });

  const SURFACES = /(^|[\s,>])(\.card|\.btn\b|\.chip|\.room|\.linecard|\.ticket|\.lv__row|\.map-shell|\.stage|\.mapcard)/;
  rules.forEach(({ file, sel, body }) => {
    if (!SURFACES.test(sel)) return;
    if (/background(-image)?\s*:[^;]*(linear|radial)-gradient/.test(body)) {
      problems.push(file + ': ' + sel.slice(0, 40) + ' fills a surface with a gradient');
    }
    (body.match(/box-shadow\s*:([^;]+)/g) || []).forEach((d) => {
      const px = [...d.matchAll(/(\d+(?:\.\d+)?)px/g)].map((m) => parseFloat(m[1]));
      const blur = px.length ? Math.max(...px) : 0;
      const chromatic = /var\(--l[ck]\)|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+/i.test(d) && !/rgba?\(\s*(\d+)\s*,\s*\1\s*,\s*\1/.test(d);
      if (blur >= 15 && chromatic) problems.push(file + ': ' + sel.slice(0, 40) + ' glows in colour: ' + d.trim().slice(0, 56));
    });
  });

  /* the side stripe: a narrow coloured bar doing the work a drawing should do */
  rules.forEach(({ file, sel, body }) => {
    if (!/::?(before|after)/.test(sel)) return;
    const bar = body.match(/width\s*:\s*(\d+(?:\.\d+)?)px/) || body.match(/border-(?:left|top)\s*:\s*(\d+(?:\.\d+)?)px/);
    if (bar && parseFloat(bar[1]) <= 8 && /var\(--l[ck]\)/.test(body)) {
      problems.push(file + ': ' + sel.slice(0, 40) + ' is an accent stripe ' + bar[1] + 'px wide');
    }
  });

  /* the display face has to be a face of its own, not one from the default list */
  const base = sheets.find((s) => s.f === 'base.css');
  const display = base && base.src.match(/--font-display\s*:\s*'([^']+)'/);
  if (!display) problems.push('base.css: no --font-display token');
  else if (TEMPLATED_FONTS.includes(display[1])) problems.push('base.css: display face ' + display[1] + ' is on the templated list');
  rules.forEach(({ file, sel, body }) => {
    if (!/(^|[\s,>])h[1-4]\b/.test(sel)) return;
    if (/font-family\s*:\s*var\(--font-body\)/.test(body)) problems.push(file + ': ' + sel.slice(0, 30) + ' sets headings in the body face');
  });

  /* the caption class must not be an uppercase tracked label above a heading */
  rules.forEach(({ file, sel, body }) => {
    if (!/\.kicker/.test(sel)) return;
    if (/text-transform\s*:\s*uppercase/.test(body) && /letter-spacing\s*:\s*0?\.\d{2,}em/.test(body)) {
      problems.push(file + ': ' + sel + ' is an uppercase tracked label above a heading');
    }
  });

  /* three different corners at least, and one of them tight: uniform big radii */
  const radii = [...new Set([...(base ? base.src.matchAll(/--r-[a-z]\s*:\s*(\d+(?:\.\d+)?)px/g) : [])].map((m) => parseFloat(m[1])))];
  if (radii.length < 3) problems.push('base.css: only ' + radii.length + ' radius steps');
  else if (Math.min(...radii) > 4) problems.push('base.css: the smallest radius is ' + Math.min(...radii) + 'px');

  /* nothing in the navigation may be an emoji */
  const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  LOCALES.forEach((code) => {
    Object.entries(dicts[code]).forEach(([k, v]) => {
      if (!/^nav\.[A-Z]\d$|^ui\.(home|contact|privacy)$/.test(k)) return;
      if (typeof v === 'string' && EMOJI.test(v)) problems.push(code + ' ' + k + ' labels a page with an emoji');
    });
  });

  /* a brand name repeated in a row is a marquee, not a design. The landing page
     carried one: the concourse band was `SMESH METRO &#183; SMESH METRO &#183;
     SMESH METRO &#183; SMESH METRO`, which is the tell people point at first.
     The scan decodes entities and splits on separators, then asks whether three
     tokens in a row are the same words, because the markup writes the band with
     `&#183;` rather than with a dot a regex would see. */
  const SEPARATORS = /[·•|/—–\n]+/;
  HTML.forEach((file) => {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8')
      .replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '').replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d))
      .replace(/&middot;/g, '·').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
      .replace(/<[^>]*>/g, '\n');
    const tokens = src.split(SEPARATORS).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
    for (let i = 0; i + 2 < tokens.length; i++) {
      const t = tokens[i];
      if (!/^[A-Z][A-Z .'-]{2,}$/.test(t)) continue;
      let n = 1;
      while (tokens[i + n] === t) n++;
      if (n >= 3) {
        problems.push(file + ': "' + t + '" repeated ' + n + ' times in one band');
        i += n - 1;
      }
    }
  });

  report('no AI design defaults', [...new Set(problems)],
    radii.length + ' radius steps, display face ' + (display ? display[1] : '?'));
})();

/* 16. the moving parts stay on the compositor. The same tells seen from the other
       side: an animation that repaints the screen is both the jank a visitor feels
       and the mark of a page nobody measured. These are the rules that
       tools/perf.cjs proved were costing frames: a layout property animated in
       @keyframes or listed in a transition, a filter on an element that is also
       animating, and will-change parked on permanently. */
(function compositedMotion() {
  const problems = [];
  const cssFiles = fs.readdirSync(path.join(ROOT, 'assets/css')).filter((f) => f.endsWith('.css'));
  const LAYOUT_PROPS = ['background-position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'margin', 'padding'];

  cssFiles.forEach((f) => {
    const src = fs.readFileSync(path.join(ROOT, 'assets/css', f), 'utf8');
    let at = 0;
    while ((at = src.indexOf('@keyframes', at)) !== -1) {
      const open = src.indexOf('{', at);
      let depth = 0;
      let i = open;
      for (; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}' && --depth === 0) break;
      }
      const name = src.slice(at + 12, open).trim();
      const body = src.slice(open, i + 1);
      LAYOUT_PROPS.forEach((prop) => {
        if (new RegExp('\\b' + prop + '\\s*:').test(body)) problems.push(f + ': @keyframes ' + name + ' animates ' + prop);
      });
      at = i;
    }
    cssRules(src).forEach(({ sel, body }) => {
      if (/animation\s*:/.test(body) && /filter\s*:\s*(blur|drop-shadow)/.test(body)) {
        problems.push(f + ': ' + sel.slice(0, 40) + ' filters an element it also animates');
      }
      /* The keyframes scan above misses the same mistake written the other way.
         `transition: top .3s` asks for a reflow on every frame of the reveal
         exactly as `@keyframes { to { top: … } }` does, and it is the form people
         reach for on a drawer or a sticky bar. `transition: all` is that rule for
         every animatable property at once, so it is reported too. */
      const tr = /(?:^|[;{])\s*transition(?:-property)?\s*:\s*([^;}]+)/.exec(body);
      if (!tr) return;
      if (/(?:^|,)\s*all(?:\s|,|$)/.test(tr[1])) {
        problems.push(f + ': ' + sel.slice(0, 40) + ' transitions all properties');
        return;
      }
      tr[1].split(',').forEach((part) => {
        const prop = part.trim().split(/\s+/)[0];
        if (LAYOUT_PROPS.indexOf(prop) >= 0) {
          problems.push(f + ': ' + sel.slice(0, 40) + ' transitions ' + prop);
        }
      });
    });
    const promoted = (src.match(/will-change\s*:/g) || []).length;
    if (promoted > 3) problems.push(f + ': ' + promoted + ' will-change declarations, count them');
  });

  report('motion stays on the compositor', [...new Set(problems)]);
})();

/* 17. the measured frames obey the budget written in docs/testing.md. This reads
       the two perf evidence files instead of re-running a browser, so it works on
       a machine with no Chrome, and it is the difference between "the descent is
       smooth" as an adjective and as a claim that can fail. Applied to the
       pre-optimization recording it goes red twice over: there the descent's p95
       frame was 8.4 ms while the same machine, doing nothing but moving clouds,
       delivered 4.2 ms, and the same trip spent 1561 ms in layout where the
       ceiling is 300 ms.
       Nothing here is a fixed 16.7 ms. That number is one frame on a 60 Hz panel,
       and this laptop has presented the same page at 240 Hz and at 60 Hz in
       different runs, so a fixed frame time is a rule about the display rather
       than about the page: on a 60 Hz run it failed four scenarios that had
       missed nothing at all (p50 16.7, p95 16.8, worst 17.4, zero frames over
       20 ms, zero milliseconds of layout). The clock therefore comes from the
       run's own idle scenario.
       The two files are not judged the same way, and the reason is six passes of
       the throttled scenario over one afternoon on one build: 16.7, 24.9, 29.2,
       37.5, 37.6 and 45.8 ms of median frame, hitch shares from 0 % to 28 %, with
       the machine quiet. A scroll-driven page does a fixed amount of work per
       input event, so an instance presenting at 240 Hz asks a CPU that has been
       slowed to a quarter for four times the work per second of a 60 Hz one, and
       the pipeline saturates. That is not a machine any visitor is on. The
       throttled run therefore decides work, not cadence: layout and style
       recalculation are ceilings on the work per second, and those two columns held
       inside themselves on every one of the six passes. The cadence decision belongs
       to the unthrottled run, where it is stable at any refresh rate.
       The work ceilings are a rate rather than a total because the samples are not
       all the same length any more. 300 ms and 1500 ms were written when every
       scenario ran about four seconds; the descent is now timed at a fixed scroll
       rate, so its sample is however long 5510 px takes at 900 px a second. Judging
       a six-and-a-half-second sample by a four-second total would have failed a page
       doing the same work per second as the one that passed. */
(function motionBudget() {
  const problems = [];
  const RUNS = [
    ['perf.json', { clock: 'idle', limit: 1.25, measure: 'p95ms', layoutMsPerSec: 75, recalcMsPerSec: 375, hitchShare: 0, cadence: true }],
    ['perf-cpu4.json', { clock: 'idle', limit: 2, measure: 'p50ms', layoutMsPerSec: 75, recalcMsPerSec: 375, hitchShare: 0.1, cadence: false }]
  ];
  const summary = [];

  RUNS.forEach(([file, budget]) => {
    const at = path.join(ROOT, 'docs', 'evidence', file);
    if (!fs.existsSync(at)) { problems.push('docs/evidence/' + file + ' is missing: run node tools/perf.cjs'); return; }
    let doc;
    try { doc = JSON.parse(fs.readFileSync(at, 'utf8')); }
    catch (e) { problems.push(file + ' is not readable JSON: ' + e.message); return; }
    if (!doc.rows || !doc.rows.length) { problems.push(file + ' records no scenarios'); return; }
    if (!/^Chrome\//.test(doc.browser || '')) problems.push(file + ' does not say which browser measured it');
    const idle = doc.rows.find((r) => r.scenario === 'hero-idle');
    if (!idle) { problems.push(file + ' has no hero-idle scenario, so the run carries no frame clock of its own'); return; }
    const clock = Math.max(1, idle.p50ms || 16.7);
    const cap = +(clock * budget.limit).toFixed(1);
    doc.rows.forEach((r) => {
      const sec = Math.max(0.5, (r.sampleMs || 4000) / 1000);
      const layoutCap = +(budget.layoutMsPerSec * sec).toFixed(0);
      const recalcCap = +(budget.recalcMsPerSec * sec).toFixed(0);
      const measured = r[budget.measure];
      if (budget.cadence && measured > cap) problems.push(`${file} ${r.scenario}: ${budget.measure} ${measured}ms is above ${cap}ms, ${budget.limit}x the ${clock.toFixed(1)}ms clock this machine showed while idle`);
      if (r.layoutMs > layoutCap) problems.push(`${file} ${r.scenario}: ${r.layoutMs}ms of layout in ${sec.toFixed(1)}s, above ${layoutCap}ms`);
      if (r.recalcMs > recalcCap) problems.push(`${file} ${r.scenario}: ${r.recalcMs}ms of style recalculation in ${sec.toFixed(1)}s, above ${recalcCap}ms`);
      const share = r.frames ? r.over50 / r.frames : 0;
      if (budget.cadence && share > budget.hitchShare + 1e-9) problems.push(`${file} ${r.scenario}: ${r.over50} of ${r.frames} frames took more than 50ms, ${(share * 100).toFixed(1)}% of the run below twenty frames a second where the ceiling is ${budget.hitchShare * 100}%`);
    });
    const d = doc.rows.find((r) => r.scenario === 'descent');
    if (d) summary.push(`${file.replace('.json', '')} descent ${d[budget.measure]}ms against a ${clock.toFixed(1)}ms idle clock (cap ${cap}ms${budget.cadence ? '' : ', cadence reported only'}), p95 ${d.p95ms}ms, ${d.over20}/${d.frames} over 20ms, ${d.over50}/${d.frames} over 50ms, layout ${d.layoutMs}ms of ${+(75 * Math.max(0.5, (d.sampleMs || 4000) / 1000)).toFixed(0)}, recalc ${d.recalcMs}ms of ${+(375 * Math.max(0.5, (d.sampleMs || 4000) / 1000)).toFixed(0)}`);
  });

  report('measured motion obeys its budget', problems, summary.join(' | '));
})();

console.log('');
console.log('CHECK'.padEnd(44) + 'RESULT'.padEnd(9) + 'ITEMS');
rows.forEach((r) => console.log(r.check.padEnd(44) + r.result.padEnd(9) + r.count));
console.log('');
console.log(failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED');

/* The numbers the report quotes come out of this run instead of being retyped
   into a document: which checks ran, what each measured, how big the release
   is and how many keys each language carries. */
try {
  const dir = path.join(ROOT, 'docs', 'evidence');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'check.json'), JSON.stringify({
    ran: new Date().toISOString(), node: process.version,
    passed: rows.filter((r) => r.result === 'PASS').length, total: rows.length,
    measured: Object.fromEntries(rows.filter((r) => r.detail).map((r) => [r.check, r.detail])),
    rows
  }, null, 2));
} catch (e) { console.log('evidence not written: ' + e.message); }

process.exit(failures === 0 ? 0 : 1);
