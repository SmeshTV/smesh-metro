# SMESH METRO

My student life drawn as a metro system, and built so that you can actually ride
it. Six lines, twenty-six stations, three languages, no framework.

Live site: **<https://smesh-metro.infinityfreeapp.com>**, published 2026-12-05 from the commit
tagged `v1.0`. Source: <https://github.com/SmeshTV/smesh-metro>. What the free host does to a
first visit, and every check that was run against the deployed files, is in `docs/deployment.md`.

This is a coursework project for *Software Engineering* at KBTU, but it is not a
PDF portfolio with extra steps. The home page lowers you from street level down
an escalator into the network, and every line page is a ride: the doors close,
the tunnel moves, the announcement changes, and the platform card tells you what
happened at that station.

## Run it

There is no build step. The repository *is* the site.

```
node tools/check.cjs        # the quality gate, 17 checks, exits 1 on failure
```

To look at it in a browser, serve the folder over http. Opening `index.html` by
double-clicking does not work fully: the interface text is loaded from
`locales/*.json`, and a browser refuses that fetch on the `file://` protocol.

```
node tools/serve.cjs        # then open http://localhost:8123
```

`tools/serve.cjs` is the repository's own server rather than a stock one because the
release answers a missing address with `404.html` at status 404, and a test of that
behaviour needs a server that does the same.

## Layout

```
index.html            the descent from the street into the network: pavilion,
                      staircase, escalator hall, concourse, 680 vh of scroll for
                      24 metres of depth
education.html        L1 - schools and university
courses.html          L2 - what I studied
projects.html         L3 - what I built
experience.html       L4 - work and practice
life.html             L5 - community and life
future.html           L6 - what is under construction
contact.html          three ways to reach me, validated in the browser
privacy.html          what the site stores (four keys, on your device only) and
                      how AI was used
404.html              the closed exit
assets/css/           base.css tokens and chrome, home.css the descent,
                      ride.css the carriage, pages.css the two rooms
assets/js/            data.js topology, i18n.js dictionaries and switching,
                      chrome.js shared header/ticket/theme, home.js, map.js,
                      ride.js the ride engine, contact.js, static.js
assets/fonts/         self-hosted woff2 subsets, see THIRD_PARTY_LICENSES.md
locales/              kk.json, ru.json, en.json, flat keys, same key set in all
tools/check.cjs       the automated gate, 17 static checks
tools/verify.cjs      36 browser cases over Chrome DevTools Protocol
tools/perf.cjs        measures what the animations cost, writes docs/evidence/perf*.json
tools/audit.cjs       geometry and motion over every page: 104 reads with its thresholds,
                      including the one that measures a drawn plate against a control
tools/measure.cjs     one question, one element: rect and computed style at one depth
tools/gaplens.cjs     every visible control and the air between neighbours, no verdict
tools/serve.cjs       a local server that behaves like the host, including the 404
tools/shots.cjs       takes one evidence frame: page, viewport, depth, click
tools/frames.sh       re-takes the whole appendix in docs/evidence/shots in one pass
tools/trace.cjs       prints the traceability table out of the recorded evidence
tools/report.cjs      the submission report, docs -> HTML
tools/shrink.cjs      PDF-sized copies of the evidence frames
tools/pdf.cjs         prints that HTML to A4 through the same protocol
tools/pdf2.cjs        the same print with an explicit A4 box and a deadline
tools/evidence.cjs    assembles the AI-exchange evidence for the same brief
tools/transcript.cjs  indexes a real session transcript, read-only
tools/agentlog.cjs    extracts one delegated agent exchange from that transcript
tools/patch-fonts.cjs the one-time font-loading fix, kept so the change is reviewable
tools/package.cjs     builds and verifies the upload archive
docs/                 requirements, stories, design, diagrams, tests, AI log
```

The two PDF tools print through a running Chrome. `tools/pdf.cjs` asks the browser to
prefer the document's own `@page` rule, and on the report that call never returns. It was
re-run against this build and against the one before it: the page reported `complete` with
all 31 frames decoded and the print was still unanswered after 95 seconds; on the build that
carries the station card the same probe answered `complete 31 0` and was still unanswered
after 150; on earlier drafts
it was given 240, 420 and 600
seconds and answered none of them, and `tools/pdf2.cjs`, which sets A4 explicitly instead of
asking for the document's page size, also gave up after 240 seconds on this build. The same
document printed by the headless command line takes about 1.4 seconds and writes 4.07 MB
into a 72-page PDF on the build this pack is submitted from, so the report is printed that way:

```
chrome --headless=new --no-pdf-header-footer \
  --print-to-pdf=build/01_Report.pdf http://localhost:8123/build/report.html
```

It costs the page footer. The page numbers in the earlier draft came from the protocol
call that now hangs, and Chrome prints no `@page` margin boxes, so the report has no
numbering. The evidence document, which carries no screenshots, does answer the same call,
in under a second, and keeps its numbering.

## What the code does

`data.js` knows only structure: which station is on which line, its colour, its
drawing coordinate, whether it links to a public repository. It holds no prose.
Every visible string is a key resolved through `i18n.js`, which loads one JSON
file per language and re-renders the widgets that build their own labels.

`ride.js` drives the line pages. Doors shut for 620 ms, the carriage travels for
1000 ms, the content swaps while you cannot see it, the doors open for 620 ms.
If `prefers-reduced-motion` is set, the whole sequence collapses into an instant
switch. Navigation works by arrow keys, Home and End, by swiping more than 46 px
on touch, by clicking a station on the strip map, and by the URL fragment, so
`projects.html#L3-04` is a shareable address for one station.

The strip map is drawn in real pixels instead of a fixed viewBox. A fixed
coordinate space looked correct on a laptop and turned the station numbers into
unreadable specks on a phone; measuring the container and redrawing on resize
costs a few lines and keeps the map legible at 320 px.

Nothing is sent anywhere. The contact form validates in three languages and then
composes a `mailto:` and copies the message to the clipboard, because a form that
silently disappears into a free hosting plan is worse than an honest email link.
No cookies, no analytics, no tracking. The only things stored in the browser are
the chosen language, the chosen theme, the stations you have ridden and whether
the chime is on.

## Decisions worth knowing

- **Plain files instead of a React/Vite build.** Free hosting serves static files,
  a build step would have to be reproduced by whoever grades this, and I wanted to
  be able to explain every line. Trade-off in `docs/design.md`.
- **Three complete languages, not one plus a stub.** Kazakh is the default and is
  marked in `<html lang>`. Trade-off in `docs/design.md`.
- **Fonts self-hosted.** A Google Fonts `<link>` would leak every visitor's IP to
  a third party, which contradicts the privacy page.

## Known limits

The hosting plan runs a JavaScript challenge on a cold first visit and rewrites
the URL, which drops the `#station` fragment, so a deep link opened by someone
who has never visited the site lands on the page instead of the station. HTTPS
works, custom error pages work, mail() does not. Details in `docs/deployment.md`.

## Credits

Built by Nurmakhanbetov Arman with the AI coding assistant Qoder Desktop. The
prompts, the accepted findings, the corrected ones and the rejected ones are in
`docs/ai-workflow.md`. Code is MIT licensed, the personal content is not; see
`LICENSE` and `THIRD_PARTY_LICENSES.md`.
