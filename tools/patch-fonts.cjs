/* One-time edit, kept in the repo so the change is reviewable: base.css used to
   pull fonts.css through @import, which makes the browser download base.css,
   parse it, only then discover fonts.css and only then start on the woff2 files.
   Three round trips before a single glyph is painted. The links are now written
   into every page, and the two faces the first screen always needs are preloaded
   so their download starts in parallel with the stylesheets.
   Run: node tools/patch-fonts.cjs
*/
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

const HEAD = [
  '<link rel="preload" href="assets/fonts/Manrope-400-cyrillic.woff2" as="font" type="font/woff2" crossorigin>',
  '<link rel="preload" href="assets/fonts/Unbounded-700-cyrillic.woff2" as="font" type="font/woff2" crossorigin>',
  '<link rel="stylesheet" href="assets/css/fonts.css">'
].join('\n');

let changed = 0;
fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')).forEach((f) => {
  const p = path.join(ROOT, f);
  let src = fs.readFileSync(p, 'utf8');
  if (src.includes('assets/css/fonts.css')) {
    console.log(f + ': already linked');
    return;
  }
  const anchor = '<link rel="stylesheet" href="assets/css/base.css">';
  if (!src.includes(anchor)) {
    console.log(f + ': NO ANCHOR, skipped');
    return;
  }
  src = src.replace(anchor, HEAD + '\n' + anchor);
  fs.writeFileSync(p, src);
  changed++;
  console.log(f + ': linked fonts.css + 2 preloads');
});
console.log(changed + ' page(s) updated');
