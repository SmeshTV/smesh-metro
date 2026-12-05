# Instructions for AI agents working on this repository

Read this before changing anything. It is written by the owner of the site, and
these rules are the reason the site still works on free hosting and still sounds
like him.

## What this project is

A static, three-language, animated personal site for a KBTU software engineering
coursework submission. It is graded on the process documents in `docs/` as much as
on the pages, so a change that breaks an explained decision is a regression even
if it looks better.

## Hard rules

1. **No dependencies, no build step.** Do not add npm packages, a bundler,
   Tailwind, React or a CSS preprocessor. The deployed artifact is this folder
   copied into `htdocs/`. If a feature seems to need a library, implement it in a
   few lines or drop the feature.
2. **No runtime requests to third parties.** No CDN fonts, no remote analytics,
   no external scripts. The privacy page promises this, so breaking it makes the
   site a lie. Only these hosts may appear as ordinary hyperlinks: github.com,
   linkedin.com, t.me.
3. **Content belongs to the owner.** Write in his voice, in the first person, and
   never invent a fact about his life, his grades, an employer, a project, a metric
   or an award. If a claim cannot be checked in his repository or in `docs/`, ask
   instead of writing it.
4. **Private things stay private.** No student ID, no GPA, no phone number, no
   e-mail of another person, no screenshot of a chat. Names of other people are
   not published.
5. **Three languages move together.** Any new visible string needs a key in
   `locales/kk.json`, `locales/ru.json` and `locales/en.json`, with the same key
   path, the same interpolation tokens and arrays of the same length. Kazakh is
   the default language of the pages.
6. **Do not publish anything without being asked.** No `git commit`, no `git push`,
   no deploy, no message to a person, unless the owner requested that specific
   action in this conversation.

## Conventions you should follow

- HTML at the repository root, one file per page. Headings and labels carry
  `data-i18n`, `data-i18n-aria`, `data-i18n-ph` or `data-i18n-title`; page title
  and description use `data-title-key` and `data-desc-key` on `<html>`.
- CSS uses the tokens in `assets/css/base.css` (`--bg`, `--fg`, `--line`, `--lc`,
  and so on). A new colour that only exists in night mode is a bug: day and night
  themes are both tested.
- JavaScript is ES modules loaded with `type="module"`. Structure goes in
  `data.js`, prose goes in the locale JSON. Do not put station text in JS.
- Comments explain *why* something is done in an unusual way, in English, in
  complete sentences. Do not comment what the next line obviously does.
- Animation timing lives in the `D` object in `ride.js` and in CSS variables.
  Anything that moves must also behave under `prefers-reduced-motion`: the class
  `.reduced` disables the looping animations and the ride jumps instead of travel.
- Keep the file count boring. A new page needs an entry in `LINES` or in the nav
  of every page, and an entry in the sitemap section of `docs/design.md`.
- Scroll-driven values belong on the carrier nodes and nowhere else. `--p` is
  registered in `base.css` with `inherits: false`, on purpose, because writing it
  once onto the sticky view and letting it inherit restyles a few hundred elements
  per frame; the consequence is that `var(--p)` inside any descendant of a
  carrier resolves to its initial value, 0, silently. A transform or an angle
  written with `var(--p)` on a child of `.descent__escalator` is not stale, it is
  a constant nobody notices, which took a CDP probe printing the computed `--p`
  per node to find. The carriers are the selector list in `assets/js/home.js`,
  near the top of the descent module.
- A CDP harness attaches to a tab of the site or to no tab at all. Never fall back
  to "any page target": targets are shared with the screenshot and PDF helpers, and
  one of them navigates the site tab into `build/01_Report.pdf` while it works. The
  suite then runs inside the PDF viewer, prints a confident number about a document
  about the site, and looks like a regression in the tree. `tools/verify.cjs` opens
  its own tab when there is no site tab; do not soften that into a guess.
  Choosing the right document is only half of it: Chrome throttles
  `requestAnimationFrame` to nothing in a tab it considers hidden, so a tab that
  belongs to the site and is not the foreground tab still answers every text
  assertion and freezes every motion case. A harness calls `Page.bringToFront`
  and refuses to run when the page still reports `document.visibilityState`
  other than `visible`. A page under `/build/` is not the site either, even
  though the same local server serves it.

## Before you say a change is done

```
node tools/check.cjs
```

That gate checks locale key parity, list lengths, empty or untranslated copy,
every `data-i18n` and `i18n.t()` key, every internal link and asset, alt text and
aria labels, `lang`, charset and description on each page, secrets and external
runtime requests, published private data, the 2 MB size budget of the free hosting
plan, and the shape of each document: one `</body>`, one `</html>`, no duplicate
`id`, one `<main>`, one `<h1>`. It also checks headings: no `data-i18n` key used by
two headings on one page, and the Kazakh text written into the HTML must equal the
dictionary value for that key, because that text is what shows before the
dictionary loads. Two more look at that fallback text itself: every page must carry
a `<noscript>` sentence in the language of its markup, and no element tagged
`data-i18n` may be empty in the HTML, because an empty one has no words until a
locale file is fetched. The next two are about how the page looks and moves: one
rejects the defaults a generated page falls into, one rejects an animation of
anything but `transform`, `opacity` or a registered custom property. The last one
reads `docs/evidence/perf.json` and `perf-cpu4.json` and fails if any scenario broke
its frame budget, so a performance claim in `docs/testing.md` cannot stay true after
someone edits the CSS. It must print `ALL CHECKS PASSED`.

Then run the browser suite against a local server and keep the recorded output,
because the gate cannot see what only happens at runtime:

```
node tools/serve.cjs --port=8123 &   # the repository's own server, 404 behaviour included
node tools/verify.cjs            # 35 cases, writes docs/evidence/verify.json
node tools/verify.cjs --only=TC-08
```

A case is only evidence if it can go red. `docs/testing.md` sections 4, 4b and 4c record
seventeen injected faults, each one turning a named guard red; when you add a case, do the
same before you believe it. Two of those faults were not invented: the brand band and the
throttled recording of the previous commit, which is the strongest form the test has.

If you changed anything that moves, measure it instead of arguing about it:

```
node tools/perf.cjs                          # writes docs/evidence/perf.json
node tools/perf.cjs --cpu=4                  # writes perf-cpu4.json, a slow machine
```

Compare only numbers taken in the same browser instance. `requestAnimationFrame` is
capped at the display refresh here, so 60 fps is a ceiling and not a measurement of
headroom; a figure of 86 fps taken from an uncapped instance of the same code meant
nothing. The honest way to get a before number is a worktree of the previous commit
served on another port:

```
git worktree add ../smesh-metro-base HEAD
node tools/serve.cjs --port=8124 --root=../smesh-metro-base &
node tools/perf.cjs --base=http://localhost:8124 --out=perf-head.json
git worktree remove --force ../smesh-metro-base
```

Then look at the pages in a real browser at desktop width and at 390 px, in both
themes, and check the browser console for errors. A passing gate is not a visual
verification.

When the visual change is real, re-take the appendix rather than describing it:

```
sh tools/frames.sh      # all 31 frames, one command, docs/evidence/frames.md lists them
```

`tools/shots.cjs` takes `--page`, `--w/--h`, `--theme`, `--lang`, `--scroll`,
`--script` and `--block`. Pass `--lang` explicitly for anything that is not Kazakh:
the throwaway profile remembers the last language clicked, which is how one frame of
the English test made the following nine come out in English. `--script` runs in the
page after load, so a frame that needs a click carries that click in its command.
`--scroll` is not taken on trust: the tool walks the page to the bottom and back before it
asks for a position, scrolls with `behavior: "instant"`, and exits non-zero if the pixels it
asked for were not reached. The line it prints ends with the depth the page itself reports
(`at 6436 px, p 100, -24 m`), which is where the numbers in `docs/evidence/frames.md` come
from. Without that read-back two frames captioned −24 m were being written at −22 m, because
`html { scroll-behavior: smooth }` turns a programmatic scroll into an animation and the
document is still growing when the tool first asks.

## Deployment notes

The site lives on a free shared hosting plan. Upload the assets before
`index.html`, because the first request to a partially uploaded folder shows a
broken page. The host serves an encrypted cookie challenge on a cold first visit
and that redirect strips the `#fragment`, so station deep links only work once the
visitor has passed the challenge. This is a documented hosting limitation, not a
bug to chase.

## Where the reasoning is

`docs/requirements.md` for what the site must do, `docs/design.md` for why it is
shaped this way, `docs/testing.md` for what has been proven, `docs/ai-workflow.md`
for how it was built.
