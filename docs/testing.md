# Testing

Software Engineering, TSIS #01. Arman Nurmakhanbetov, KBTU.

Two automated layers plus one manual test with a real person. Nothing in this file is
projected or estimated: every number below was printed by a command I ran, the last full
pass on 2026-12-03T19:31Z to 19:38Z, and the browser evidence is stored in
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
                                # writes docs/evidence/audit.json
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
| Perf runs | same four scenarios, plain and with `Emulation.setCPUThrottlingRate` at 4, current tree and the previous commit in a worktree on `http://localhost:8124`. The four recordings in section 3b were made on two instances: the current pair at a 16.7 ms frame clock, the pre-optimization pair at 4.2 ms, and the comparison is only ever made inside a set or as a ratio to that set's own idle scenario |
| Recorded | suite 2026-12-03T19:37:24.189Z, gate 2026-12-03T19:53:11.963Z, perf 19:37:52Z plain and 19:38:15Z throttled, audit 19:31:34Z written 19:35:04Z, appendix re-taken 19:44Z to 19:50Z |
| Result | **35/35 cases passed**, 17/17 static checks passed, audit clean on all eight failing columns |
| Content size at that commit | 315 flattened keys in each of 3 dictionaries (271 top-level entries), 448 KB to upload |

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
| 10 | Size budget | Anything that pushes the folder past the free-hosting limit | 448 KB to upload |
| 11 | One document per page | A duplicated `</body></html>` tail, duplicate element ids, a missing `<h1>` or `<main>` | added last: 404.html and privacy.html each carried a second ticket strip and a second noscript block after `</html>`, which gave both pages two elements with `id="ticket"` |
| 12 | Headings say one thing each | Two headings on one page sharing a `data-i18n` key, and Kazakh fallback text that is not the dictionary value | added after it: the privacy page printed `Қысқаша` as the title of both columns because both `<h2>` pointed at `privacy.headings`, and the landing heading borrowed `ui.mapAria`, the accessible name of the map, with a fallback sentence cut in half |
| 13 | Every page speaks without JavaScript | A page with no `<noscript>` block, one that says less than a sentence, or one whose notice is in the wrong language | added after the review round: NFR-10 had been credited to check 7 for the whole project, and check 7 never looked at a `<noscript>` block. Writing it found one real defect: the landing page told its story in English inside a Kazakh document while the other nine pages were already honest about what scripts off costs |
| 14 | Every translated element has fallback text | `<h1 data-i18n="404.title"></h1>`: an element whose only words come from a dictionary, so it is blank until one is fetched | added after the same round, because the degraded-release test went red on a page whose heading was empty markup: eight such elements existed on two pages, the missing-page heading and the five privacy paragraphs |
| 15 | No AI design defaults | `backdrop-filter`, gradient clipped into text, `transition: all`, a gradient filling a surface, a coloured glow with 15 px or more of blur, a pseudo-element accent stripe 8 px wide or less, a display face from the templated list, an uppercase tracked kicker, fewer than three radius steps or none below 5 px, a brand band whose words repeat three times or more, an emoji in the navigation | added because the first version of the landing page was built from defaults rather than decisions: a red band carrying `SMESH METRO` over and over, three centred plates stacked in one column, a grid of soft glowing circles standing in for tunnel lighting, a subtitle in wide-tracked capitals under the heading, an all-caps micro-label under the nameplate. All six were replaced, and the recorded detail line now reads `3 radius steps, display face Unbounded` |
| 16 | Motion stays on the compositor | Any layout property (`background-position`, `top`, `left`, `right`, `bottom`, `width`, `height`, `margin`, `padding`) inside a `@keyframes` block, a `blur` or `drop-shadow` filter on an element that also animates, a fourth `will-change` declaration | added with the optimization round. The tunnel lamps were driven by `background-position`, which repaints the whole screen sixty times a second, and the rule that replaced it (`transform: translate3d`) is the thing this check now forbids undoing |
| 17 | Measured motion obeys its budget | Reads `docs/evidence/perf.json` and `perf-cpu4.json`. The frame clock is taken from the run's own idle scenario, the one where nothing moves but the clouds, and every other scenario is judged against it: on a plain machine its median frame delta times 1.25, on a machine four times slower its median times 2. Absolute ceilings stay on the two columns that measure work rather than the display: 300 ms of layout and 1500 ms of style recalculation. Also fails if a recording does not name its browser or has no idle scenario to read a clock from | added so that "the site lags a bit" becomes a number that can fail, and rewritten once because the first version of the rule was a rule about my monitor: it asked for p95 under 16.7 ms, which is one frame at 60 Hz, and failed all four scenarios on a run where the page had missed nothing at all (p50 16.7, p95 16.8, worst 17.4, 0 frames over 20 ms, 0 ms of layout). Against the pre-optimization recording the current rule is red: its descent median was 12.5 ms on a machine whose idle median was 4.2 ms, so the page needed three frames where it had one. Recorded detail: `perf.json descent 16.9ms against a 16.7ms idle clock (cap 20.9ms), 0/239 over 20ms \| perf-cpu4.json descent 16.7ms against a 16.7ms idle clock (cap 33.4ms), 23/205 over 20ms` |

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
every frame the page paints: how long it took, how many frames went over 20 ms, how much
layout and style recalculation the browser reported, how many long tasks. Four files hold
the recordings this section quotes: the current tree plain (`perf.json`,
2026-12-03T19:37:52Z) and throttled four times (`perf-cpu4.json`, 19:38:15Z), and both
again against the commit before the optimization, checked out into a worktree and served on
another port so that one browser measured both sides (`perf-head.json`, `perf-head-cpu4.json`,
2026-12-03T16:48Z).

| Scenario | This tree, plain | This tree, 4x throttled | Before, plain | Before, throttled |
|----------|------------------|-------------------------|---------------|-------------------|
| the descent, street to concourse | p50 16.7, p95 16.9, worst 17.1, 0 of 239 frames over 20 ms, layout 345 (0 ms), recalc 722 (200 ms) | p50 16.7, p95 33.4, worst 83.4, 23 of 205 over 20 ms, layout 309 (100 ms), recalc 622 (1000 ms), 4 long tasks, 170 ms blocking | p50 4.2, p95 8.4, 0 of 779, layout 1561 | **p50 12.5, p95 16.7, worst 37.6, 7 of 340 over 20 ms**, layout 683 (300 ms), recalc 683 (1400 ms) |
| landing page, nothing but the sky | p50 16.7, p95 16.8, worst 17.3, 0 of 149 | p50 16.7, p95 16.8, worst 33.3, 1 of 148 | p50 4.2, p95 4.3 | p50 4.2, p95 4.3 |
| map, cursor over a station | p50 16.6, p95 16.9, 0 of 10 | p50 16.7, p95 16.8, 0 of 10 | p50 4.1, p95 4.3 | p50 4.2, p95 4.3 |
| one full ride between stations | p50 16.7, p95 16.9, worst 17.5, 0 of 289 | p50 16.7, p95 16.8, worst 33.3, 2 of 289 | p50 4.2, p95 4.3 | p50 4.2, p95 4.3 |

Three things are worth knowing about that table before it is believed.

**The frame clock is not stable, and it is not a property of the page.** A headless Chrome
presents at whatever refresh rate the machine happens to report to that instance: the four
columns above were recorded on two different instances, one at 16.7 ms per frame and one at
4.2 ms. So `avgFps` is a ceiling and not a measurement, and no millisecond figure may be
compared between the two sets. What is comparable is the ratio to the same run's own idle
scenario, which is why gate 17 is written as a ratio. The pre-optimization descent needed
three of its machine's frames at four times throttle (12.5 against an idle 4.2). The tree
committed after the optimization needed two (8.3 against 4.2, still readable with
`git show HEAD:docs/evidence/perf-cpu4.json`). Today's needs one (16.7 against 16.7).
The absolute per-frame cost behind those ratios is the number the two sets do share, because
it is main-thread work and not display time: 1000 ms of style recalculation over 205
throttled frames is 4.9 ms per frame, which is 1.2 ms at full speed, against 1400 ms over
340 frames and 1.0 ms for the same measurement on the pre-optimization commit. The geometry
round described in section 3c did not buy or cost frames; it moved boxes.

**Only the descent ever changed.** The three other scenarios move within noise in every
column, which is the evidence that the work went where the complaint was. Layout calls for
the same trip at full speed dropped from 1561 to 1065 on the optimization round: the depth
value is now written onto ten nodes that read it instead of once onto a sticky container
that a few hundred elements inherit.

**23 of 205 throttled frames over 20 ms is not 23 hitches the page caused.** The same run
reports four long tasks and 170 ms of blocking time; 23 frames at a two-frame cadence is
about 150 ms of lost time, which is the same money. The median, which is what the budget
reads, stayed at exactly one frame. On the plain run the same scenario reports zero long
tasks, zero milliseconds of layout and zero frames over 20 ms.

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
| `close` | clear air between the ink of two controls, on the axis they are nearest | 8 px |
| `overlay` | the same pair where one belongs to a floating layer, so it is a stacking decision and not a spacing decision. A pair here is a fact to be read, not an automatic pass: the ticket strip over the contact form was one of these, and it was a real defect |
| `out` | an element that says something or takes a click, reaching past the viewport | 0 px |
| `clipped` | a box whose own text does not fit it (`scrollWidth` past `clientWidth`) | 0 px |
| `small` | the tap area of a control, which is the group and not the printed dot | 24 px |
| `fastLoop` | a motion that repeats and finishes before the eye can follow one object | 1400 ms |
| `fastOnce` | a reveal that is over before it reads as movement | 260 ms |
| `snap` | a transition shorter than a deliberate cut | 120 ms |
| `sideways` | `scrollWidth` minus the viewport: a page with no horizontal content must be 0 | 2 px |

Final run, written 2026-12-03T19:35Z, over all 104 reads: `close 0, out 0, clipped 0, small 0,
fastLoop 0, fastOnce 0, snap 0, sideways 0`, with 12 `overlay` pairs printed as facts: the
ticket bar over a departure row on a phone, and the same bar over a footer link on the
short pages. Both are transient, both layers say different things, and the pair that was not
transient is fixed rather than excused; see the last rows of the table below.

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
| The icon buttons stood 7 px apart on a phone | 9 px, paid for by the two pills that left the header |

The tool was wrong three times before it was usable, and each mistake is in the rules above.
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
exemption stays in the evidence instead of inside a threshold nobody reads.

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

Sixteen functional and twelve non-functional requirements, thirty-five automated cases,
seventeen static checks, three control runs that turn the guards red on purpose, and one
manual sheet. Every requirement has at least one line above, NFR-02 and NFR-12 are the two
no browser case can see because they measure a folder and a machine rather than a page, and
every screenshot named in the last column is listed in `docs/evidence/frames.md`.
