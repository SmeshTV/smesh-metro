# Testing

Software Engineering, TSIS #01. Arman Nurmakhanbetov, KBTU.

Two automated layers plus one manual test with a real person. Nothing in this file is
projected or estimated: every number below was printed by a command I ran. The last full pass
is 2026-12-04T13:24Z to 14:03Z; the spacing pass that followed it the same day runs to
19:48Z, and sections 3e and 3f are that pass. The browser evidence is stored in
`docs/evidence/verify.json`.

## 1. How to reproduce

```
git clone <repository>
cd smesh-metro
node tools/check.cjs            # the static gate, 17 checks, exits 1 on failure
node tools/check.cjs --verbose  # same, but prints every problem instead of 17
                                # writes docs/evidence/check.json

# the browser suite needs a server that behaves like the host, and a debuggable Chrome
node tools/serve.cjs --port=8123 &
"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new ^
  --remote-debugging-port=9222 --user-data-dir="%TEMP%\smetro-test" about:blank
node tools/verify.cjs           # 35 cases, writes docs/evidence/verify.json
node tools/verify.cjs --only=TC-08   # one case while debugging
node tools/perf.cjs             # what the animations cost, writes docs/evidence/perf.json
node tools/perf.cjs --cpu=4     # the same on a machine four times slower
node tools/audit.cjs            # geometry and motion over every page: 104 reads,
                                # writes docs/evidence/audit.json. Its `plate` column is the
                                # one that reads decoration: a bordered box that carries words
                                # is measured against the controls it touches, because a
                                # nameplate standing 0 px under a button is a false button
node tools/gaplens.cjs --page=index.html --min=20
                                # the same boxes with no verdict attached: every visible
                                # control and the air between neighbours, for the moment
                                # a spacing claim in the report has to be traced to pixels.
                                # Controls only, which is exactly what it missed in 3f
node tools/measure.cjs --page=/index.html --scroll=1200   # one question, one element:
                                # prints the rect and computed opacity of the named
                                # selectors and every pair that overlaps, for the
                                # moment a column in audit.cjs goes red and I need to
                                # know which box moved
node tools/shots.cjs --out=01_street.png --page=index.html   # one evidence frame
sh tools/frames.sh              # all of them, in one pass
node tools/trace.cjs --check  # the traceability table in section 7 still matches the evidence
```

`tools/serve.cjs` exists because a stock dev server cannot answer a missing path with
my own `404.html` at status 404, which is what `.htaccess ErrorDocument` does on the
host and what TC-32 has to prove. It also sends the content types a browser needs for
ES modules and woff2 fonts.

Environment of the recorded run:

| | Value |
|--|-------|
| Gate | Node v24.15.0, no dependencies |
| Browser | Chrome/158.0.8127.89, headless, throwaway profile |
| Transport | Chrome DevTools Protocol over WebSocket |
| Base URL | `http://localhost:8123` |
| Perf runs | same four scenarios, plain and with `Emulation.setCPUThrottlingRate` at 4, current tree and the previous commit in a worktree on `http://localhost:8124`. Six throttled passes of the current build are quoted in section 3b: five in one Chrome instance that presented at 4.2 and 8.4 ms, one in a second instance launched for the comparison on port 9333, which also presented at 4.2 ms and also failed, which is what proved the spread was structural rather than a busy laptop |
| Recorded | audit 2026-12-04T21:29:17.213Z, appendix re-taken 21:23Z to 21:26Z with `03_well.png` re-taken again at 21:45Z after a stylesheet cleanup, suite 22:24:52.225Z, perf 21:45:02.679Z plain and 21:45:37.482Z throttled, gate 22:27:07.641Z, every one of them against the
tree that carries the 680 vh descent from section 3g |
| Result | **35/35 cases passed**, 17/17 static checks passed, audit clean on all eight failing columns |
| Content size at that commit | 317 flattened keys in each of 3 dictionaries (273 top-level entries), 469 KB to upload |

One recorded run was wrong for a reason that had nothing to do with the site. To check that
`build/02_Source.zip` is usable rather than merely present, I extracted it and ran the suite
from the extracted copy: it answered 29/35, with six failures, four of them ride cases and two
of them descent cases. The tree was not the variable. `tools/verify.cjs` attaches to a Chrome
tab, and its rule was "a tab on this base URL, otherwise any tab" — and a tab holding
`build/01_Report.pdf` was open, because a screenshot helper had navigated the site tab into the
PDF a minute earlier. The suite therefore ran inside the PDF viewer and failed the six cases
that need a real page, while the twenty-nine that mostly assert text found the text of a
document about the site. The same tree then read 35/35 with the PDF tab closed, which is the
whole diagnosis.

The fallback is gone rather than narrowed: `tools/verify.cjs` now attaches only to a tab whose
URL starts with the base URL and, if there is none, opens one itself and refuses to run if
Chrome will not give it one. The guard was tested the way every guard here is tested, by
recreating the trap. With the only site tab navigated to the report PDF again, the hardened
runner opened its own tab and reported 35/35 at 22:24:52Z, the run quoted above, where the
previous version of the same line reported 29/35. Exchange E40 in `docs/ai-workflow.md`, and
the rule is written into `AGENTS.md` because the failure was invisible in exactly the way the
E27 caption was: the tool printed a confident number about something it was not looking at.

## 2. The static gate, `tools/check.cjs`

Node only, so it runs identically on my laptop and on the marker's machine. Most checks
exist because something real broke while building; the rest exist to keep a promise that
has held so far.

| # | Check | What it catches | What it actually reported on this project |
|---|-------|-----------------|-------------------------------------------|
| 1 | Locale key parity | A key present in English and missing in Kazakh or Russian | every key added late had to be written three times: `ui.nextLine`, `ui.themeDay`, `ui.themeNight`, `ui.rideControls`, `ui.entranceAria`, `ui.lineAria`, `meta.404.title`, `meta.404.desc` |
| 2 | List length parity | `privacy.list` having 4 items in one language, 3 in another | clean at the recorded run; proved itself in the control run in section 4 |
| 3 | Empty and untranslated copy | An empty value, CJK characters, or a sentence still in English inside kk/ru | the first version flagged 365 items and almost all were false: proper nouns and loanwords such as `low-code` and `pull request`. The heuristic was rebuilt around the English dictionary instead of a word list I typed by hand |
| 4 | `data-i18n` keys resolve | Markup pointing at a dictionary key that does not exist | `static.js asks for "privacy.list" which is missing`, which was the check being wrong rather than the site: array keys are stored flat as `key[i]`, so `hasKey()` now accepts both forms |
| 5 | `t()` keys resolve | JavaScript asking for a key nobody wrote | the same flattening false positive, then clean on every later run |
| 6 | Internal links and assets resolve | A `href` or `src` pointing at a file that is not in the folder | `assets/fonts/fonts.css` was a dead duplicate of the subset stylesheet; the file is gone and its link with it |
| 7 | Accessibility and metadata | Buttons with no accessible name, images without alt, missing viewport, description, lang | ten icon buttons that were false failures at first, because the old regex tested the opening tag for text that can only appear between the tags. Three real defects survived the fix: `title="theme"`, `title="sound"` and `aria-label="Language"` in the markup |
| 8 | No secrets, no external requests | API keys, and any runtime request to another host | nothing, on every run. The check stays precisely because NFR-01 is the kind of promise one careless line destroys |
| 9 | No private data published | Student ID, GPA, phone number, password text | one false positive: "student identifier" in the privacy page matched the `student id` pattern, so the rule now uses a word boundary |
| 10 | Size budget | Anything that pushes the folder past the free-hosting limit | 469 KB to upload |
| 11 | One document per page | A duplicated `</body></html>` tail, duplicate element ids, a missing `<h1>` or `<main>` | added last: 404.html and privacy.html each carried a second ticket strip and a second noscript block after `</html>`, which gave both pages two elements with `id="ticket"` |
| 12 | Headings say one thing each | Two headings on one page sharing a `data-i18n` key, and Kazakh fallback text that is not the dictionary value | added after it: the privacy page printed `Қысқаша` as the title of both columns because both `<h2>` pointed at `privacy.headings`, and the landing heading borrowed `ui.mapAria`, the accessible name of the map, with a fallback sentence cut in half |
| 13 | Every page speaks without JavaScript | A page with no `<noscript>` block, one that says less than a sentence, or one whose notice is in the wrong language | added after the review round: NFR-10 had been credited to check 7 for the whole project, and check 7 never looked at a `<noscript>` block. Writing it found one real defect: the landing page told its story in English inside a Kazakh document while the other nine pages were already honest about what scripts off costs |
| 14 | Every translated element has fallback text | `<h1 data-i18n="404.title"></h1>`: an element whose only words come from a dictionary, so it is blank until one is fetched | added after the same round, because the degraded-release test went red on a page whose heading was empty markup: eight such elements existed on two pages, the missing-page heading and the five privacy paragraphs |
| 15 | No AI design defaults | `backdrop-filter`, gradient clipped into text, `transition: all`, a gradient filling a surface, a coloured glow with 15 px or more of blur, a pseudo-element accent stripe 8 px wide or less, a display face from the templated list, an uppercase tracked kicker, fewer than three radius steps or none below 5 px, a brand band whose words repeat three times or more, an emoji in the navigation | added because the first version of the landing page was built from defaults rather than decisions: a red band carrying `SMESH METRO` over and over, three centred plates stacked in one column, a grid of soft glowing circles standing in for tunnel lighting, a subtitle in wide-tracked capitals under the heading, an all-caps micro-label under the nameplate. All six were replaced, and the recorded detail line now reads `3 radius steps, display face Unbounded` |
| 16 | Motion stays on the compositor | Any layout property (`background-position`, `top`, `left`, `right`, `bottom`, `width`, `height`, `margin`, `padding`) inside a `@keyframes` block, a `blur` or `drop-shadow` filter on an element that also animates, a fourth `will-change` declaration | added with the optimization round. The tunnel lamps were driven by `background-position`, which repaints the whole screen sixty times a second, and the rule that replaced it (`transform: translate3d`) is the thing this check now forbids undoing |
| 17 | Measured motion obeys its budget | Reads `docs/evidence/perf.json` and `perf-cpu4.json`. The frame clock is taken from the run's own idle scenario, the one where nothing moves but the clouds. On the unthrottled run that clock governs: the 95th percentile frame must sit within a quarter of it, no frame may pass 50 ms, and layout and style recalculation must stay under 75 ms and 375 ms per sampled second (the two ceilings were absolute totals, 300 and 1500 ms, until a longer sample proved that a ceiling on a total is a rate in disguise; section 3g). On the run throttled four times the two ceilings stay, the cadence is recorded and not judged, because seven passes of identical code read 16.7 to 45.8 ms of median descent frame depending on the refresh rate the instance happened to get, one of them held exactly one 60 Hz frame with zero hitches, and the seventh repeated the worst figure on a page whose work had not moved. Also fails if a recording does not name its browser or has no idle scenario to read a clock from | added so that "the site lags a bit" becomes a number that can fail, and rewritten three times. The first version asked for p95 under 16.7 ms, which is one frame at 60 Hz, and failed all four scenarios on a run where the page had missed nothing at all: a rule about my monitor (E29). The second version judged the throttled cadence too, which is what the six passes retired (E34). The teeth are in the unthrottled run and they are real: against `perf-head.json`, the commit before the optimization, the current rule is red on its own measurement, p95 8.4 ms against a 4.2 ms idle clock and a 5.3 ms cap, while that run's layout of 100 ms passes the work ceiling. Recorded detail: `perf descent 4.4ms against a 4.2ms idle clock (cap 5.3ms), p95 4.4ms, 0/1351 over 20ms, 0/1351 over 50ms, layout 100ms of 435, recalc 900ms of 2176 \| perf-cpu4 descent 45.8ms against a 12.5ms idle clock (cap 25ms, cadence reported only), p95 66.6ms, 120/137 over 20ms, 41/137 over 50ms, layout 200ms of 439, recalc 2100ms of 2196` |

Check 11 is the lesson of this table. The browser suite passed 25/25 at that commit, when it
had 25 cases, while those two pages were still structurally wrong: a rendered page forgives
a duplicated tail, an id lookup silently picks the first match, and nothing on screen looks
broken. Only reading the file caught it. Check 12 was found the same way, but from the other
side: I looked at the screenshot of the privacy page, saw the same word twice, and only then
read the markup. Checks 13 and 14 are the two that a reviewer's question produced: the
requirement existed, the traceability table pointed at a check that could not see it, and the
check was wrong about its own subject.

## 3. The browser suite, `tools/verify.cjs`

35 cases driven through the DevTools protocol against the real pages. Each case sets the
viewport and the motion preference, navigates, runs a JavaScript probe inside the page,
and fails if the page logged any console error. The recorded probe return values are in
`docs/evidence/verify.json`; the important ones are quoted here.

| Case | Proves | What the page actually returned |
|------|--------|--------------------------------|
| TC-01 | FR-01, FR-02, NFR-01 | ready, lang `kk`, title `Smesh Metro \| Арман Нұрмаханбетов`, 7 nav links, 26 stations in data |
| TC-02 | FR-03, NFR-05 | progress 0.0000 → 1.0000, gauge `-0 m` → `-24 m`, stage `Көше деңгейі` → `Вестибюль` |
| TC-03 | FR-04 | 6 board rows, stop counts `4 6 8 4 2 2` in Kazakh, 4 flap cells |
| TC-04 | FR-05, NFR-06 | nav label `Жобалар` → `Projects`, stored language `en`, board heading becomes `Education` |
| TC-05 | FR-06, NFR-04 | background `rgb(243, 240, 233)` → `rgb(6, 8, 13)`, stored `night`, button relabels to `Күндізгі нақышқа ауысу` |
| TC-06 | FR-01, FR-02 | first station `Study Planner`, position `8 станцияның 1-сы`, back control disabled, 8 strip dots |
| TC-07 | FR-07, NFR-05 | after ArrowRight: 3002 ms elapsed, doors state `shutting` observed mid-trip, hash `#L3-02`, doors back to `idle` |
| TC-08 | FR-08 | clicking the 7th dot lands on `#L3-07`, 6 stations stamped on the ticket |
| TC-09 | FR-09 | opening `projects.html#L3-04` shows station 4, `BIS Family Budget` |
| TC-10 | FR-10 | at the terminus the control reads `Келесі сызық`, is enabled, and lands on `experience.html` station 1, `Сызық 4 - Тәжірибе` |
| TC-11 | FR-11 | list view: 8 rows, carriage hidden, exactly one row marked current, 8 numbers |
| TC-12 | FR-06, NFR-07 | 3 ridden ids survive a reload, ticket shows 3 |
| TC-13 | NFR-03 | at 390 px: horizontal overflow 0 px, strip redrawn as `0 0 324 78` instead of a scaled 1000, body does not scroll sideways |
| TC-14 | NFR-05 | with `prefers-reduced-motion: reduce` the whole trip completes in 263 ms and doors stay `idle` |
| TC-15 | FR-12 | three empty fields produce three Kazakh messages, 3 inputs marked `aria-invalid` |
| TC-16 | FR-12 | a bot field filled first composes nothing at all (`botSwallowed`, link still `#`); the same form without it produces `mailto:smeshtrend@gmail.com?subject=` whose decoded body contains the visitor's own sentence, and `leaked: false` proves the bot text never reached the address |
| TC-17 | FR-15, NFR-06 | privacy list renders 4 bullets, 0 empty, no leaked key names |
| TC-18 | FR-13 | the 404 page offers 12 links and 456 characters of explanation |
| TC-19 | NFR-09, NFR-07 | 0 unnamed controls, 0 unnamed images, 0 raw key labels, skip link points at `#main` |
| TC-20 | FR-02, NFR-08 | line 6 says `Сызық 6 - Болашақ`, has 2 stations, and states that it is under construction |
| TC-21 | NFR-06 | 0 raw dictionary keys visible on the landing page (0 hits out of every visible text node) |
| TC-22 | FR-06, NFR-06 | ticket strip shows `KBTU`, `Осы семестр`, strip bar width 14 |
| TC-23 | FR-14 | a 120 px swipe moves 1 → 2, the reverse swipe returns to 1 |
| TC-24 | FR-14 | a 20 px swipe is ignored: still station 1, hash unchanged |
| TC-25 | NFR-09, FR-05 | the carriage landmark renames itself: `2-сызық - Пәндер` → `Line 2 - Courses`, controls `Ride controls` |
| TC-26 | FR-13 | 404 page: one ticket, one noscript, one body, one main, nothing after `</html>`, title `Станция қате \| Smesh Metro` |
| TC-27 | FR-15 | privacy page headings returned `["Не жиналмайды", "Қысқаша"]`: two headings, two different sentences, no key name on screen |
| TC-28 | FR-16 | before any click `aria-pressed="false"` and nothing stored; on: `Станция гонгі қосулы` in the label and the title, `smetro.sound` = `on`; off again: `Станция гонгі өшірулі`, so the name changes with the state instead of the icon alone |
| TC-29 | FR-08 | the fifth strip station is `role="button"`, `tabindex="0"`, named `Smart Campus сериясы`; focused, Enter travels: station `5`, address `#L3-05` |
| TC-30 | FR-05 | kk → ru → en → kk: `Жобалар`, `Проекты`, `Projects` (three distinct words), Cyrillic in the Russian nav and board, Kazakh letters in the Kazakh nav, Latin in the English nav, no key name in any of them |
| TC-31 | NFR-11 | `ru.json` blocked at the network: the page stays ready, stays Kazakh, keeps its departures board visible (`boardShown`), does not fall into the whole-release fallback (`nodict: false`), and shows 0 key names |
| TC-33 | NFR-11, NFR-10 | all three dictionaries blocked: still ready, `lang="kk"`, nav reads `Жобалар` from the markup, the notice is present, and 0 key names reach the screen. `docs/evidence/shots/26_nodict_release.png` and `27_nodict_line.png` are this state |
| TC-34 | FR-03, NFR-05 | the shaft lights one stage at a time: at the top only the street layer (`street 1`, `concourse 0`), at −8 m only the escalator (`escalator 1`, marker at `translateY(114px)`), at −24 m only the concourse (`concourse 1`, marker at `translateY(190px)`) |
| TC-35 | FR-06, NFR-05 | the tunnel is `matrix(1, 0, 0, 1, 0, 0)` while the train stands still, and `--speed 0.5` with `matrix(1.5, 0, 0, 1.5, 0, 0)` while it moves, so the run goes with the direction of travel; the strip label follows it, `8 станцияның 1-сы` → `8 станцияның 2-сы` |
| TC-32 | FR-13 | a made-up address: HTTP `404`, the body is my own page (`mine`), it carries `href="index.html"` (`back`), and it is not a host error page (`notTheirs`) |

Two numbers are worth reading twice. TC-07 takes 3002 ms because the probe waits through
the full sequence: 620 ms doors + 1000 ms travel + 620 ms opening, plus the polling gap.
TC-14 takes 263 ms on the same interaction with reduced motion on, which is the same
content delivered without the trip. That difference is the requirement, measured.

## 3b. What the motion costs, `tools/perf.cjs`

"The site lags a bit" is not something a test can read, so the tool was written to turn it
into numbers. It opens each page in one Chrome instance, drives one scenario, and records
every frame the page paints: how long it took, how many frames went over 20 ms and over 50 ms,
how much layout and style recalculation the browser reported, how many long tasks. Four files
hold the recordings this section quotes: the current tree plain (`perf.json`,
2026-12-04T19:52:40Z) and throttled four times (`perf-cpu4.json`, 19:53:08Z), and both
again against the commit before the optimization, checked out into a worktree and served on
another port so that one browser measured both sides (`perf-head.json`, `perf-head-cpu4.json`,
2026-12-03T16:48Z). Those two are still in the folder and still quoted, because the numbers on
this laptop move with the display and the only honest comparison is the one that says so. Both
current-tree files were re-recorded after the descent was lengthened in section 3g, and after the
descent scenario stopped being timed on a wall clock, so the recordings describe the tree this
pack is submitted from rather than the one before it. The "before" columns are still four-second
samples; the "this tree" descent column is a 5.8 second one, because the scenario is now timed at
a fixed scroll rate rather than at a fixed clock, and that difference is the reason the work
ceilings below are stated per sampled second.

| Scenario | This tree, plain | This tree, 4x throttled | Before, plain | Before, throttled |
|----------|------------------|-------------------------|---------------|-------------------|
| the descent, street to concourse | p50 4.2, p95 4.4, worst 12.4, 0 of 1351 frames over 20 ms, 0 over 50 ms, layout 1459 calls (100 ms), recalc 4055 (900 ms) in a 5.8 s sample | p50 45.8, p95 66.6, worst 141.4, 120 of 137 over 20 ms, 41 over 50 ms, layout 244 (200 ms), recalc 416 (2100 ms), 9 long tasks, 1610 ms blocking | p50 4.2, p95 **8.4**, 0 of 779, layout 1561 (100 ms), recalc 1561 (600 ms) | p50 12.5, p95 16.7, worst 37.6, 7 of 340 over 20 ms, layout 683 (300 ms), recalc 683 (1400 ms) |
| landing page, nothing but the sky | p50 4.2, p95 4.3, worst 4.7, 0 of 600 | p50 12.5, p95 24.9, worst 29.2, 46 of 205 over 20 ms, 0 over 50 ms | p50 4.2, p95 4.3 | p50 4.2, p95 4.3 |
| map, cursor over a station | p50 4.1, p95 4.4, worst 4.4, 0 of 10 | p50 20.7, p95 33.3, 6 of 11 over 20 ms, 0 over 50 ms | p50 4.1, p95 4.3 | p50 4.2, p95 4.3 |
| one full ride between stations | p50 4.2, p95 4.3, worst 5.2, 0 of 1154 | p50 4.2, p95 12.4, worst 125, 7 of 870 over 20 ms, 2 over 50 ms | p50 4.2, p95 4.3 | p50 4.2, p95 4.3 |

Four things are worth knowing about that table before it is believed.

**Only the unthrottled run decides whether the motion is smooth, and that is a decision the
rule had to make late.** The budget is: p95 within a quarter of the run's own idle clock, no
frame past 50 ms, at most 75 ms of layout and 375 ms of style recalculation per sampled second.
The work ceilings used to be written as absolute totals, 300 ms and 1500 ms, which was only ever
a rate in disguise: it was the rate of a four-second sample, and it went red on the descent the
day the sample became 5.8 seconds long without the page spending a millisecond more per second
than it had before (section 3g). The
clock comes from the run itself, from the idle scenario where nothing moves but the clouds,
because the same page has been recorded at 4.2, 8.3, 12.4 and 16.7 ms per frame on this laptop
depending on which Chrome instance asked the display, and a fixed 16.7 ms threshold was a rule
about my monitor rather than about the site. It caught the E24 regression and it catches the
pre-optimization commit: `perf-head.json` gives a descent p95 of 8.4 ms against a 4.2 ms clock,
so the cap is 5.3 ms and the scenario is over budget by its own measurement, while its layout
of 100 ms sits comfortably inside the ceiling for a sample of that length. That is the pairing the rule is for:
the cadence clause catches a page that cannot keep the clock, the work clauses catch one that
spends time it does not need, and today's tree passes both. Only the descent ever changed
between the two trees: the other three scenarios move within noise in every column, which is
the evidence that the work went where the complaint was. Layout calls for the same trip at full
speed fell from 1561 to 1055 on the optimization round, and the milliseconds from 100 to 0,
because the depth value is now written onto ten nodes that read it instead of once onto a
sticky container that a few hundred elements inherit; the run recorded after the spacing pass in
section 3f reads 1026 calls and the same 0 ms, which is what makes 1055 a property of the page
rather than of one lucky afternoon. The pass in section 3g made the trip 61 percent longer
without touching how a frame is produced: the same column now reads 1459 calls and 100 ms of
layout in a 5.8 second sample, which is 17 ms of layout per sampled second against a ceiling of
75, and 900 ms of recalculation, which is 155 against 375. The count grew with the distance, as
it had to, and the work per second did not move.

**The throttled run reports a cadence and enforces none, and six passes of it are why.** The
same build, the same command, the same laptop with the same background programs: 16.7, 24.9,
29.2, 37.5, 37.6 and 45.8 ms of median descent frame, with hitch shares from 0 to 28 percent.
Two of those passes were green and one of them held exactly one 60 Hz frame with not a single
frame past 50 ms, which no budget should call a failure. The mechanism is
structural, not a mystery: a scroll-driven page does a fixed amount of work per input event,
so an instance presenting at 240 Hz asks a CPU slowed to a quarter for four times the work per
second of a 60 Hz one, and the pipeline saturates. Two attempts to explain the reds away failed
before that conclusion was accepted: the game which had been blamed earlier had gone quiet, and a
second Chrome instance launched on its own port for the comparison reproduced the failure
anyway. A machine four times slower than this one would present at 60 Hz, so the combination
being measured is a test-bench artefact and not a visitor. What
the throttled run *is* trustworthy for is work: across all six passes the descent stayed between
100 and 200 ms of layout and between 600 and 1200 ms of recalculation, and those two ceilings
are enforced. A seventh pass, recorded after the hero change in section 3f, is the point the
rule was made for: it read 45.8 ms of median and 34 of 97 frames past 50 ms, the same spread the
worst of the six had shown, with layout at 200 ms and recalculation at 1200 ms, and the gate
printed the cadence and stayed green because the only thing that run can decide is work. An
eighth pass, recorded after section 3g, is the one that had to be checked twice rather than
quoted: 45.8 ms of median again, 41 of 137 frames past 50 ms, layout 200 ms and recalculation
2100 ms. That last figure is 356 ms per sampled second against a ceiling of 375, so it passes,
and it passes with 5 percent of the ceiling left, which is not the same as saying the throttled
descent is cheap. It is what a four-times-slower CPU asked to scroll 5510 px at 900 px a second
while presenting at 240 Hz costs. The throttled numbers in the table above are that run
(21:45:37Z), and the honest reading of it is: on a machine four times slower, on an instance
presenting at 240 Hz, the descent averages about 23 frames a second and three in ten of its
frames pass 50 ms.

**The frame clock is not stable, and it is not a property of the page.** A headless Chrome
presents at whatever refresh rate the machine happens to report to that instance, so `avgFps`
is a ceiling and not a measurement, and no millisecond figure may be compared between two runs
with different clocks. The plain pair above ran at 4.2 ms; the 2026-12-03 pair ran at 16.7 ms.
What is comparable inside one run is the ratio to that run's own idle scenario, which is why the
cap is a multiple of a measured number rather than a number. The absolute per-frame cost behind
the ratios is the figure the sets do share, because it is main-thread work and not display time:
500 ms of style recalculation over 918 descent frames is 0.54 ms per frame, against 600 ms over
779 frames on the pre-optimization commit and 1400 ms over 340 throttled frames. The number the
3g recording gives for the same ratio is 900 ms over 1351 frames, 0.67 ms per frame, which is
the figure to compare with the 0.54 rather than the totals: the descent got longer, so its total
went up, and the work inside one frame moved by 0.13 ms.

**72 of 97 throttled frames over 20 ms is not 72 hitches the page caused.** Twenty ms is
below this instance's own idle median of 12.5 plus its vsync step, so on a throttled 120 Hz
instance a frame is "late" for being one clock tick behind. The count that means something is
frames past 50 ms: 34 of 97 on that run, and it reports 12 long tasks. The pass in section 3g
re-measured the same claim on the longer descent, 120 of 137 over 20 ms and 41 of 137 past 50 ms
with 9 long tasks, which is the same proportion of a sample that is half again as long; on the
plain run the same scenario reports two long tasks, 100 ms of layout, not one frame over 20 ms
and none over 50.

The optimization round itself produced one regression, and the tool caught it. Making the
depth gauge readable on a black wall in the day palette was first solved by writing the depth
number onto the gauge every frame. That is one custom property on one element, and at four
times throttle the descent went from 124 fps to between 41 and 64: a fixed-position
element whose style changes every frame invalidates and repaints its whole subtree. The fix
is a class that toggles once, at twelve metres (`assets/js/home.js`, `assets/css/home.css`),
which is why the recorded figure on that instance was 124.8 and not 55. The row in
`docs/ai-workflow.md` is E24.

## 3c. What the geometry costs, `tools/audit.cjs`

The complaint this tool exists for was also not testable by the two above: some elements
look crooked, some controls sit too close to each other, some animations finish before you
see them. Those are measurements, not opinions, so `tools/audit.cjs` opens every page in a
real browser and reads the boxes and the clocks. It runs the landing page at five scroll
positions and the six line pages at three ride states, in both palettes, at a desktop and a
phone viewport: 104 reads, written to `docs/evidence/audit.json` with the thresholds it used.

| Column | The fact it measures | Floor |
|--------|----------------------|-------|
| `close` | clear air between the ink of two controls, on the axis they are nearest | 12 px |
| `plate` | the same air between a control and a decorative box that draws its own border and carries words: not a missable target, but a false one. Scenery is excluded by area, and a plate that contains a control is its container, not its neighbour | 12 px |
| `overlay` | the same pair where one belongs to a floating layer, so it is a stacking decision and not a spacing decision. A pair here is a fact to be read, not an automatic pass: the ticket strip over the contact form was one of these, and it was a real defect |
| `out` | an element that says something or takes a click, reaching past the viewport | 0 px |
| `clipped` | a box whose own text does not fit it (`scrollWidth` past `clientWidth`) | 0 px |
| `small` | the tap area of a control, which is the group and not the printed dot | 24 px |
| `fastLoop` | a motion that repeats and finishes before the eye can follow one object | 1400 ms |
| `fastOnce` | a reveal that is over before it reads as movement | 260 ms |
| `snap` | a transition shorter than a deliberate cut | 120 ms |
| `sideways` | `scrollWidth` minus the viewport: a page with no horizontal content must be 0 | 2 px |

Final run, written 2026-12-04T19:37Z with `gap: 12` recorded in the file itself, over all 104
reads: `close 0, plate 0, out 0, clipped 0, small 0, fastLoop 0, fastOnce 0, snap 0,
sideways 0, overlay 0`. The 14 `overlay` pairs that the previous run printed are gone rather
than excused: every one of them was the ticket strip lying on a footer link on 404.html at
390 px, which section 3e explains. The `plate` column did not exist in that run; section 3f
is the complaint that made it.

What the round found, in the audit's numbers, in the frames it forced me to look at, and in
the code itself, and what was fixed rather than re-tuned:

| Finding, as measured | Fix |
|----------------------|-----|
| The header row needed 1319 px in English, 1343 in Kazakh and 1384 in Russian, and the content column is 1180 px. A flex row shrinks its container before its labels, so the last two pills were painted 26 to 34 px over the language tray at every desktop width | Home left the row (the roundel is the home link) and Privacy went to the footer with the copyright line it belongs to: 1106 to 1144 px, which fits, and 940 px below 1366 px |
| Between 941 px and 1366 px the document scrolled sideways by 295 px at 1024 px on a page with no horizontal content | The same fix plus a real drawer threshold at 1150 px, measured at 360, 390, 430, 560, 700, 820, 941, 1024, 1152, 1280, 1366, 1440 and 1500 |
| On a phone the network map rendered 336 px wide: scale 0.24, station dots 3 px, labels 5 px tall, the tightest pair of tap targets 4.9 px apart, and the swipe tray had nothing to swipe, because `svg { max-width: 100% }` from the reset clamped a `width: max(760px, 96%)` that was already too small | The map keeps one scale everywhere, 1050 px, the same drawing a desktop shows, and the tray scrolls it sideways with a fade at the card edge. `ui.mapHint` now says so in all three languages |
| Seven station targets on the ride strip overlapped by up to 32 px on every line page, because the hit area was a 22 px circle drawn on top of its own label | Exclusive bands: one rectangle per station, as wide as the pitch allows and never under 26 px, transparent to the eye and generous to the finger |
| The ticket strip hung 55 px outside a 390 px viewport with no way to reach the last chip | `min-width: 0` on the tray, which lets a flex item shrink below its content, plus a fade that promises more to swipe |
| The direction sign and the nameplate ran 51 px and 15 px past the left edge at 390 px; the scroll hint sentence ran 49 px past the right edge; the LED truncated station names; the concourse frieze showed 2.5 of the six line colours | Repositioned, re-scaled and re-laid out at the phone width, each with the measured number in the comment that explains it |
| The skip link animated `top`, a layout property, on every frame of its reveal | It animates a transform, which is the same movement without the reflow |
| Footer content was unreachable behind the fixed ticket bar at the end of the document | The footer carries the clearance |
| A 500 ms loop of hard-edged stripes on the door glass | Deleted. It was proved dead: the ride clears `data-move` before the doors shut, so the only frames that rule applied to were frames nobody could see |
| The icon buttons stood 7 px apart on a phone | 9 px, paid for by the two pills that left the header, and 12 px in the pass below |

The tool was wrong five times before it was usable, and each mistake is in the rules above.
Its first pass reported 707 elements sticking out of the page, which was the rails running
past the tunnel mouth and the doors standing off stage; that is why only elements carrying
words or clicks are asked, and why a clipping frame on screen excuses what it clips. It
measured a station by the group box that also contains its label, which made adjacent
stations overlap; that is why ink and tap area are two different columns. It counted the
three language chips as three buttons 0 px apart until the segmented-control rule was added.
And it read motion on real nodes only, so it could not see its own fastest loop: the
sleepers under the train and the dashes on the handrail live on `::after`, and a whole audit
came back green before the probe learned to ask pseudo-elements. Those two loops, 1100 ms
and 1200 ms, are below the `fastLoop` floor and are deliberately kept there: the cycle is the
speed of the vehicle, and the ink that moves is a 2 px stripe at 6 percent alpha. They are
printed under `speed`, together with the depth mark's 100 ms transition under `driven`, so an
exemption stays in the evidence instead of inside a threshold nobody reads. The fourth
mistake is the one a visitor found first: the `close` floor was set to 8 px, the header row
happened to be built at 8 px, and the column reported a clean sheet on the exact crowding that
was later measured and fixed. A threshold equal to the value it is judging is the failure mode
this section keeps arriving at, and section 3e is what it looks like from the other side. The
fifth mistake is of a different kind: the `close` column compared controls with controls only,
so it printed a clean sheet over a nameplate standing 0 px under a button, because that plate
is decoration as far as the markup is concerned and an object as far as the eye is concerned.
Section 3f is what it took to see it.

## 3d. The pass that closed the submission, and what a screenshot hides

The complaint after the round above was not a number: *some elements look crooked, some
animations are too fast, some buttons sit too close to other buttons, the animation in some
places is a bit wrong.* Every one of those is measurable, but none of them was caught by the
nine columns, because a column reports a rule and a crooked escalator breaks no rule. So the
pass was run differently: `tools/measure.cjs` printed the box and the computed opacity of the
named selectors of one page at one scroll depth, and the frames were looked at, one by one,
in a real browser window. Six things came out of it.

| What was wrong, as measured | What it looked like, and the fix |
|-----------------------------|----------------------------------|
| The escalator's side panels stood 25 px away from the edge of the steps and their bottom edge hung 20 px nearer the eye than the last tread. The panels were flat quads and the treads were boxes rotated 62 degrees, so the drawing was two objects, not one | Two grey slabs floating beside a staircase. The panels and the handbelts now carry the same `rotateX(62deg)` about the same origin as the treads, so they lie in the treads' plane and the whole thing reads as one escalator |
| The caption board on the wall overlapped the top of the handrail by 94 x 9 px | A sign with a belt running through it. The board moved to `top: -21%`, which is above the rail's own top edge |
| The wall board and the depth gauge printed the same word at the same moment | The station name twice on one screen. A new key, `home.escalatorStage`, in all three dictionaries: the wall says which stage of the trip you are on, the gauge says how deep you are |
| On a phone the gauge's fixed rail was painted across the concourse sentence, and the gauge label sat over the treads with 83 px of rail left visible | Text with a line through it. The rail is hidden below 700 px and the concourse column narrowed to `calc(92vw - 96px)` |
| The train marker on a line page touched its own station dot by 15 x 1 px, and the alternating station numbers sat 22 px off the baseline on one side | A carriage standing on the platform edge. The marker moved to `y=20` with its label at `y=31`, the odd numbers to 17 |
| The ticket strip covered the "АТЫҢЫЗ" label and 11.5 px of the name field at the top of the contact page on a phone, and scrolling up uncovers nothing because the page is already at the top | The first thing you are asked to fill in, under a pill. The strip now arrives with the scroll (`assets/js/chrome.js`, `armTicketReveal`), shows at once on a page too short to scroll, and uses `visibility` rather than only `opacity` so a hidden strip is also out of the tab order and out of the audit |

Two of the six were not defects at all, and saying so is part of the record. The wall board
looked "ghosted" around 33 percent of the descent; its computed opacity there is 0.06, which
is what a fade-out looks like, and the only change made was to shorten the window from 850 px
of scroll to a third of it so the card is solid until 0.25 and gone by 0.34. And the animation
that felt "too fast" measured against the `fastOnce` floor of 260 ms and the `fastLoop` floor
of 1400 ms with zero hits on all 104 reads: nothing in the site finishes before it reads as
movement. What felt fast was the escalator assembling itself out of two objects, which is the
first row of this table.

Worth naming as a gap in the harness rather than as a win: the audit was green while the
escalator was crooked. Every one of the six rows above came out of a measurement I asked for
afterwards, not out of a column that went red, and the reason is that `close`, `out` and
`small` ask whether controls are reachable and `clipped` asks whether text fits its box. None
of them asks whether two boxes that do not overlap were meant to be one object. That is why
`tools/measure.cjs` exists as a separate tool, and why the appendix frames, not these tables,
are the evidence a reader should check.

## 3e. The buttons on the home page, and a threshold that equalled the value

The complaint after the six rows above was one sentence: *the buttons on your home page sit
very close to another one, check it.* It was reproducible in three reads: the seven destination
pills in the header stood 8 px apart, the language chips stood 3 px apart inside their tray, and
the two round switches on a phone stood 9 px apart. The header row was the worst of them because
it is the one thing every page shows, and the reason the audit never said so is the part worth
writing down: **the `close` floor was 8 px and the row was built at 8 px.** A threshold a layout
can touch without crossing is not a test. The column was not blind, it was set to the exact
number the design had chosen by accident, so it printed zero on the one row the visitor
complained about, and printed zero happily for the weeks before it.

The floor went to 12 px, in `tools/audit.cjs`, measured between painted boxes rather than
layout boxes, with the reasoning in `docs/design.md` D9. Raising it exposed what it had been
excusing: **467 pair-reads across 39 distinct control pairs** on the ten pages. Every group
was then re-spaced, and each number below was re-read from the page after the change, with
`tools/gaplens.cjs`, not copied from the CSS.

| Group | Before | After, measured |
|-------|--------|-----------------|
| header: roundel to first destination, and between the seven destinations | 8 px | 14 px, eight pairs |
| header: language chips inside their tray | 3 px | 5 px, kept inside one bordered tray, so the tray is the control and not its three segments |
| header: language tray to the gong, gong to theme switch | 16 px / 8 px | 16 px / 12 px |
| phone header: roundel to menu, gong to theme | 9 px | 12 px |
| platform card footer (repository link, stack line, transfers) | 10 px | 12 px |
| ride tools (list, previous, next, hint) | 10 px | 12 px |
| ticket strip chips | 10 px | 12 px |
| footer links | 10 px between lines | 14 px between lines, 18 px between columns |
| hero buttons | 12 px | 12 px, unchanged, both boxes 50 px tall |

The 467 reads were not all crowding. Thirty-nine pairs is the honest list, and four of them
were the same pair counted at four scroll depths. Two of them were not a spacing problem at
all but a stacking one: the floating ticket strip lay on a footer link on `404.html` at 390 px,
20.9 px of overlap, on a page where the visitor had scrolled nowhere, because the strip was
built for the landing page's descent and copied to every page. That is the 14 `overlay` pairs
of the previous section, and it was fixed in `assets/js/chrome.js` by asking the page whether
there is anything to travel: the strip appears after 60 percent of a viewport of scrolling on
a document with at least 200 px of room, and a page with no room shows no strip.

Two checks say the column is alive rather than merely satisfied. Running the landing page
against a 14 px floor turns it red, 30 pair-reads in 12 reads, which is the nav row and the
hero buttons again and again at every depth and palette: the built value is 14, so a floor at
14 catches it, and a floor at 12 has two pixels of room under it to notice a regression.
Running the same page against the old 8 px floor on the fixed tree prints zero, which is the
demonstration that eight was never going to report anything a person could see.

Worth recording as a limitation rather than a pass: the widening costs 36 px across the nav
row, so it had to be re-measured at every width that still shows the row inline. At 1151,
1200, 1366 and 1500 px, in Kazakh, Russian and English, the header holds one row with
`scrollWidth` below the viewport, and the narrowest case is Kazakh at 1151 px with 54 px of air
before the language tray. Below 1150 px the row becomes the drawer, so the cost is paid by the
phone header instead, and the phone header is where the round switches went from 9 px to 12.
Appendix frames 30 and 31 are the visual half of this section, taken as a 250 px tall window
rather than a crop, because a full-height frame is downscaled into the report and 14 px of air
disappears at that size.

One limit of this section is that it only ever asks about controls. The next complaint from
the same screen was about something that is not a control, and section 3f is what that blind
spot cost.

## 3f. The nameplate that was a third button

The spacing pass above had just gone green when the next message arrived: the block with the
roundel, `SMESH METRO` and `Уровень улицы` sits on top of the `Войти на станцию` button. So
the question was not whether the visitor was right, he was looking at his own screen, but
which of the tools was blind and why.

`tools/gaplens.cjs` walks controls, and the nameplate is `aria-hidden` decoration, so it was
not in the lens at all. Reading the hero directly answered it in one run at both widths:

| The boxes as painted | 1500×950 | 390×844 |
|----------------------|----------|-----------|
| bottom edge of the button row | 559 | 583 |
| top edge of the nameplate | 559 | 583 |
| clear air between them | 0 px | 0 px |

Zero, at every depth, in both palettes, in all three languages. The plate has a 14 px radius,
a 2 px border and its own drop shadow, which are the three properties the buttons beside it
also have, so the row of two controls and the plate under them read as one object with writing
in it. The `close` column could not see this because it compares controls with controls, and
nothing about the plate is interactive; the markup was right and the eye was right and the
green sheet was between them.

The fix is one line, `.hero__in .sign { margin-top: 28px }`, and the number is not the floor.
Twelve pixels is what two targets need so a thumb can choose between them; a plate needs
enough air to stop belonging to the group above it, and the group's own internal rhythm is
12 px, so anything at or below 12 would still have read as one stack. Twenty-eight is the step
the row itself uses to leave the line above it (`.hero__cta` carries 26 px), which puts the
plate one level below the group instead of inside it. Measured after the change: 28 px at
1500×950 and 28 px at 390×844. The descent did not move: the hero section has its own height,
`document.scrollHeight` is still 8098 px at that viewport, and the frames re-taken afterwards
still print `at 1063 px, p 4, -1 m`, `at 2059 px, p 33, -8 m`, `at 3058 px, p 62, -15 m` and
`at 4340 px, p 100, -24 m`, so no depth arithmetic in this document had to be rewritten. That
was true of that pass and of no later one: the four pixel numbers above belong to the 460 vh
descent and section 3g replaced them with 1156, 2304, 4370 and 6436 for the 680 vh one. They are
kept here because the point of the sentence is that a hero change did not disturb the descent,
and the only way to keep that point is to keep the numbers it was checked with.

Then the rule, because a fix without a rule is a fix that comes back. The audit now compares
every control with every decorative box that draws its own border and carries words, and
reports the pairs under `plate`. The first version of it compared every `aria-hidden` box and
answered with the sky, the tunnel wall and the mosaic band lying on controls, so three
exclusions were added and each is a fact rather than a preference: the box must draw a border,
because a plate is a thing with an edge; it may not contain a control, because then it is that
control's container; and it must be smaller than a quarter of the viewport, because anything
wider is scenery. Pairs across layers are dropped for the same reason the control rule drops
them, and the height exemption the control rule uses for stacked targets is deliberately not
applied here, because a tall plate touching a button is exactly the false button the column
exists to catch.

| The same command, `node tools/audit.cjs --page=index.html` | `plate` reads |
|------------------------------------------------------------|---------------|
| margin written back to 0 px, the tree the previous commit shipped | 6 over the 20 reads: `plate 0px stacked: #enterBtn "Станцияға кіру ↓" / plate sign [178x50 vs 256x72]` twice on desktop, once on the phone, in each palette |
| margin at 28 px, the shipped tree | 0 over the 20 reads |
| every page, both widths, both palettes, every ride state | 0 over all 104 reads |

So the column can go red, and it went red on the exact layout the complaint was about. Frames
`01_street.png` and `14_phone_hero.png` were re-taken after the change, at 19:41Z to 19:44Z,
and both show the plate standing below the row rather than leaning on it.

## 3g. The descent was a slide, so it became a ride

The message was about time, not about looks: "по лестнице спускаюсь слишком быстро, сделай
дольше, чтобы анимацию человек успел заценить". He was right about the number before I measured
anything. At 460 vh the descent was 3420 px of scroll for 24 metres of depth, so one metre cost
142 px, which is thirteen centimetres of a mouse wheel: the whole escalator scene carried full
ink for 720 px of that, meaning five notches of the wheel, and the staircase before it was
readable for 331 px, two notches. Nobody appreciates an animation across two notches.

The length is one CSS number, `.descent { height: 680vh }`, and the rest is arithmetic that had
to be redone everywhere it was written down. At 680 vh the travel at a 950 px viewport is 5510
px, so a metre costs 229 px, the descent is about fifty-three notches instead of thirty-three,
and the two moving scenes hold their ink for 1525 px and 916 px, which is fifteen notches and
nine. The window functions are what decide those plateau lengths, not the height: the escalator
is `min(clamp(0, (p-0.46)*12, 1), clamp(0, (0.92-p)*10, 1))` and the staircase
`min(clamp(0, (p-0.22)*14, 1), clamp(0, (0.52-p)*16, 1))`. Writing the new numbers into the
documents is the boring half of this pass; the interesting half is that three of my own
instruments were quietly holding the old arithmetic.

**A copied pixel number is a claim about a viewport.** `tools/audit.cjs` used to scroll to fixed
depths, 1063, 2059, 3058, 4340, and `tools/frames.sh` repeated them in comments. Both were
written for a 950 px viewport and both broke the moment the descent moved, but the audit broke
in a way that produced a green sheet: at 390×844 the descent is a different number of pixels
because the sticky travel subtracts the viewport, so the "−24 m" read on a phone landed past the
concourse into the departures board and reported `close 28, plate 4, overlay 6` against scenery
that had nothing to do with the descent. The stops are now fractions of the travel the page
reports for itself, `[0, 0.04, 0.33, 0.63, 1]`, resolved in-page from
`wrap.getBoundingClientRect().top + scrollY + (wrap.offsetHeight - view.offsetHeight) * f`. The
same change makes the audit survive the next time the height changes, which is the point: a
stop expressed as a fraction of the thing being measured cannot go stale, and a stop expressed in
pixels goes stale the moment the design does. The current read is 104 page/viewport/theme/depth
combinations, all finding columns zero.

**A scroll value written where it cannot reach is invisible, not wrong.** The escalator walls
were turned with `rotateY(calc(-26deg + var(--p) * 8deg))` so the hall would open as the visitor
descends. The frame showed walls that did not move. `assets/css/base.css:14` registers
`@property --p` with `inherits: false`, deliberately, because that registration is what keeps
style invalidation cheap and is the reason the descent runs at 124 fps instead of the 41 to 64
fps the same page measured with the value inherited down a few hundred elements. A non-inherited
custom property resolves to its initial value on every descendant of the node that carries it,
so `var(--p)` inside `.esc__wall i` was not stale and not overridden, it was 0. A CDP probe that
printed the computed `--p` per node answered 0.6258 on the carrier and 0 on the wall, and the
transform it produced was 17.7 degrees rather than the 26 the static rule asked for. The rule
this leaves behind is short: scroll-driven values belong on the ten carrier nodes and nowhere
else. The walls are static angles again and the hall reads as a hall because of what was added
around them, not because of a number the browser was never given.

**A test that scrolls faster than a person can fail a page that got better.** After the
lengthening, the unthrottled descent went from green to `p95 8.3ms above the 5.3ms cap` with two
frames past 50 ms, and the throttled run went red on 1900 ms of recalculation against a ceiling
of 1500. Neither was the page. The descent scenario said "cover the whole travel in four
seconds", which was 855 px a second at 3420 px of travel and 1378 px a second at 5510 px, about
fourteen wheel notches every second, a speed nobody descends a station at. The scenario now
holds the rate at 900 px a second and lets the trip take as long as it needs, which is 5.8
seconds and 1351 frames instead of 4 seconds and 918. That change also broke the work ceilings,
because a ceiling on a *total* is secretly a ceiling on the total divided by the length of the
sample: 1500 ms was written when every scenario ran about four seconds. The ceilings are now the
same calibration stated as a rate, 75 ms of layout and 375 ms of style recalculation per sampled
second, applied in `tools/perf.cjs` and re-implemented identically in gate 17 of
`tools/check.cjs`, and the descent's 900 ms of recalculation in 5.8 seconds is 155 ms per second
against that ceiling.

**Six repeats before believing one p95.** With the rate fixed, the descent read 8.3 ms in one
run and 4.9 ms in the next, which is the difference between a failure and a pass. Rather than
quote whichever number arrived, I bisected it: masks were the only suspicious thing left, so
`mask-image` was switched off one box at a time and the scenario re-measured. Every
configuration that kept any mask read 8.2 to 8.4 ms, and the configuration with all six off read
4.5, 4.6, 4.6. Then the same configuration measured twice in a row disagreed with itself, 8.2 and
5.2 with identical CSS, and six consecutive runs of the shipped tree came back 4.3, 4.4, 4.4,
4.4, 4.5, 4.5. So the bisect pointed at the masks and could not pin them to a box, which is the
honest result of the whole exercise and it is two sentences: a `mask-image` on a box whose child
animates makes the parent a render surface that is re-rasterised every frame the child moves,
which is the mechanism `tools/perf.cjs` already records for the light row, and a single p95 from
a main-thread-bound page on a 240 Hz instance is a sample, not a measurement. The masks stay,
because the alternative is painting the page's own background colour over the edges of a
staircase to fake a fade, and the shipped number is now quoted with its spread instead of as a
constant.

**One case that could never pass.** `TC-34` asserts the concourse is fully opaque at the bottom
of the descent. Its window was `clamp(0, (p-0.90)*8, 1)`, which reaches 0.8 at p 1 and never
more: the last ten percent of the scroll was asked to do the whole fade, so the assertion was
wrong about the design rather than the design being wrong about the frame. The window is
`clamp(0, (p-0.88)*8.5, 1)` now, which lands on exactly 1 at p 1, and the lift that carries the
gauge down with it is `min(1, (p-0.88)*9)`. 35 of 35 browser cases pass.

The frames say the rest. All 31 were re-taken at 21:23Z on 2026-12-04 and every descent caption
is the depth the page printed, not the depth the command line asked for: `at 1156 px, p 4, -1 m`,
`at 2304 px, p 25, -6 m`, `at 3222 px, p 42, -10 m`, `at 4370 px, p 63, -15 m`,
`at 4828 px, p 71, -17 m`, `at 6436 px, p 100, -24 m`. Frame `32_stairs_night.png` is new and is
the staircase on the night palette, the set the descent is performed in; frame `03_well.png`
moved from −8 m to −6 m because the pavilion now has a beat of its own before the stairs begin.

## 4. Did the gate actually work? A control run


A green test suite is only evidence if it can go red. I copied the site to a temporary
folder, injected five deliberate faults, and ran the same command.

| Injected fault | Expected | Printed |
|----------------|----------|---------|
| deleted `ui.nextLine` from the Russian dictionary | parity failure | `ru is missing: ui.nextLine` |
| shortened `privacy.list` in Russian by one item | list failure | `ru privacy.list has 3 items, en has 4` |
| changed a link to `privaci.html` in contact.html | dead link | `contact.html links to a missing file: privaci.html` |
| added an unnamed button to index.html | a11y failure | `index.html: empty button iconbtn` |
| appended a duplicated tail to 404.html | structure failure | `404.html: 2 closing </html>`, `markup after </html>`, `duplicate id ticket` |

The gate reported `6 CHECK(S) FAILED` and exited with status 1. The temporary copy was
deleted afterwards. One injected fault triggered two checks, which is why six rows are
red for five faults: the missing key was also caught from the `t()` scan.

## 4b. A second control run, after the reviews

The cases added later had to earn their place the same way. Nine faults, one throwaway
copy of the site, one command each:

| Injected fault | Guard that must go red | Printed |
|----------------|------------------------|---------|
| the landing `<noscript>` text replaced by `JavaScript is required` | gate #13 | `every page speaks without JavaScript FAIL 2` |
| the 404 heading emptied: `<h1 data-i18n="404.title"></h1>` | gate #14 | `every translated element has fallback text FAIL 1` |
| the honeypot test in contact.js replaced by `if (false)` | TC-16 | `FAIL TC-16` |
| the chime default flipped from `off` to `on` | TC-28 | `FAIL TC-28` |
| Enter dropped from the strip keyboard handler | TC-29 | `FAIL TC-29` |
| the Russian `nav.L3` set to the Kazakh word `Жобалар` | TC-30 | `FAIL TC-30` |
| the "stay in the language that works" branch disabled | TC-31 | `FAIL TC-31` |
| the `data-nodict` flag never set | TC-33 | `FAIL TC-33` |
| every `href="index.html"` in 404.html pointed at another page | TC-32 | `FAIL TC-32` |

Two of those runs taught me more than the rest. TC-16 had been passing while the honeypot
was switched off, because the submit cooldown returned early and left the composed link
untouched: the test was reading a symptom of a different guard. Filling the bot field
first, before any cooldown exists, made the assertion load-bearing. TC-31 had been passing
while a single missing language triggered the whole-release fallback, because its probe
only looked for key names, which the fallback also hides; asserting `nodict: false` and
that the departures board is still on screen is what made the distinction testable.

## 4c. A third control run, for the optimization guards

The three gates written during the performance and design round were tested the same way,
each against a throwaway copy of the site:

| Injected fault | Guard that must go red | Printed |
|----------------|------------------------|---------|
| the brand band written back into the concourse, exactly as it stood in the earlier commit: `<div class="hall__frieze">SMESH METRO &#183; SMESH METRO &#183; SMESH METRO &#183; SMESH METRO</div>` | gate #15 | `index.html: "SMESH METRO" repeated 4 times in one band` |
| two more `will-change: transform` rules parked on permanently animating elements | gate #16 | `home.css: 4 will-change declarations, count them` |
| `perf-cpu4.json` replaced by the recording taken from the pre-optimization commit | gate #17 | `measured motion obeys its budget  FAIL  1`, printing `perf-cpu4.json descent: p50ms 12.5ms is above 8.4ms, 2x the 4.2ms clock this machine showed while idle`. Re-run after restoring the file: PASS. Both recordings are in `docs/evidence/`, so the swap is reproducible |

The first and third rows are the useful ones, because neither faulty input was invented.
The band is the markup that was in the file until this round, and the throttled recording is
the same browser, the same machine and the same command run against the previous commit. So
the gate is red on code I actually shipped a week earlier rather than on a hand-made defect.

## 5. Manual test with another person

The suite cannot tell me whether a stranger understands the metaphor, it cannot hear the
chime, and section 3b measures frames on my machine rather than on anyone else's. The brief
asks for one manual test with a real participant, and I have not run
it yet: it needs a second person, so it is the one open item in this report. The protocol,
the twelve tasks and the signature block are written out in `docs/partner-test.md`. Nothing
is claimed there until someone has actually done it and I have recorded what they said.

## 6. What testing does *not* cover

- Visual comparison across browsers. Everything was run in Chrome. Safari and Firefox
  get no claim from me beyond standard CSS and SVG.
- Real touch hardware. TC-23 and TC-24 synthesise `TouchEvent` objects, which exercises
  my handler but not a finger, so the partner test includes the swipe step.
- Performance measurement. Section 3b records frame timings, layout counts and long tasks
  for four scenarios in one browser instance. What it is not: a Lighthouse score, a field
  measurement from a real visitor, or a number from any device other than this laptop. The
  throttle is a multiplier on this CPU, not a phone.
- Mail delivery. The `mailto:` path ends in the visitor's own client, which is outside
  anything I can test.
- Kazakh wording quality. A native reader has to judge that; a test can only prove a
  string is not empty and not English.

## 7. Traceability

The case column is not typed by hand. `node tools/trace.cjs` prints this table by reading
the `req` field out of `docs/evidence/verify.json`, and `node tools/trace.cjs --check` exits
1 when the table in this file no longer matches the evidence. A case that stops carrying a
requirement therefore shows up here as a gap instead of as a claim.

| Requirement | Automated | Manual or documentary |
|-------------|-----------|-----------------------|
| FR-01 network of six lines | TC-01, TC-06 | sitemap diagram |
| FR-02 line page | TC-01, TC-06, TC-20 | wireframe in design.md |
| FR-03 the descent | TC-02, TC-34 | screenshots |
| FR-04 departures board | TC-03 | screenshot |
| FR-05 language switch | TC-04, TC-25, TC-30 | partner test step 2 |
| FR-06 local state | TC-05, TC-12, TC-22, TC-35 | privacy page inventory |
| FR-07 the ride sequence | TC-07, TC-14 | frames 09 and 20, taken mid-ride |
| FR-08 clickable map | TC-08, TC-29 | partner test step 3 |
| FR-09 station addresses | TC-09 | README link table |
| FR-10 terminus hands over | TC-10 | partner test step 4 |
| FR-11 list view | TC-11 | frame 13 |
| FR-12 contact form | TC-15, TC-16 | partner test step 5 |
| FR-13 own 404 page | TC-18, TC-26, TC-32 | hosting note in deployment.md |
| FR-14 swipe | TC-23, TC-24 | partner test step 9, a thumb |
| FR-15 privacy page | TC-17, TC-27 | content-privacy.md |
| FR-16 station chime | TC-28 | partner test step 6, ears |
| NFR-01 no dependencies | gate #1, #8, TC-01 | THIRD_PARTY_LICENSES.md |
| NFR-02 size | gate #10 | deployment.md |
| NFR-03 small screens | gate #11, TC-13 | phone screenshots |
| NFR-04 two themes | TC-05 | screenshots of both |
| NFR-05 reduced motion | TC-02, TC-34, TC-07, TC-14, TC-35 | partner test step 10 |
| NFR-06 complete translations | gate #2-#5, TC-04, TC-17, TC-21, TC-22 | copy review by a native reader |
| NFR-07 keyboard | TC-07, TC-10, TC-19, TC-29 | partner test step 3 |
| NFR-08 no private data | gate #9, TC-20 | content-privacy.md |
| NFR-09 accessible names | gate #7, TC-19, TC-25 | screenshot of the menu open |
| NFR-10 without JavaScript | gate #13, #14, TC-33 | partner test step 11 |
| NFR-11 graceful dictionary failure | gate #14, TC-31, TC-33 | frames 26 and 27 |
| NFR-12 motion measured, not admired | gate #16, #17 | perf evidence, partner test step 12 |
| NFR-13 controls and drawn plates have air between them | `tools/audit.cjs` `close`, `overlay` and `plate` columns | frames 30 and 31, partner test step 4, section 3f |

Sixteen functional and thirteen non-functional requirements, thirty-five automated cases,
seventeen static checks, three control runs that turn the guards red on purpose, and one
manual sheet. Every requirement has at least one line above, NFR-02 and NFR-12 are the two
no browser case can see because they measure a folder and a machine rather than a page, and
every screenshot named in the last column is listed in `docs/evidence/frames.md`.
