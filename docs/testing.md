# Testing

Software Engineering, TSIS #01. Arman Nurmakhanbetov, KBTU.

Two automated layers plus one manual test with a real person. Nothing in this file is
projected or estimated: every number below was printed by a command I ran on
2026-12-03 and the browser evidence is stored in `docs/evidence/verify.json`.

## 1. How to reproduce

```
git clone <repository>
cd smesh-metro
node tools/check.cjs            # the static gate, 14 checks, exits 1 on failure
node tools/check.cjs --verbose  # same, but prints every problem instead of 14
                                # writes docs/evidence/check.json

# the browser suite needs a server that behaves like the host, and a debuggable Chrome
node tools/serve.cjs --port=8123 &
"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new ^
  --remote-debugging-port=9222 --user-data-dir="%TEMP%\smetro-test" about:blank
node tools/verify.cjs           # 33 cases, writes docs/evidence/verify.json
node tools/verify.cjs --only=TC-08   # one case while debugging
node tools/shots.cjs --out=01_street.png --page=index.html   # one evidence frame
node tools/trace.cjs --check  # the traceability table in section 7 still matches the evidence
```

`tools/serve.cjs` exists because a stock dev server cannot answer a missing path with
my own `404.html` at status 404, which is what `.htaccess ErrorDocument` does on the
host and what TC-32 has to prove. It also sends the content types a browser needs for
ES modules and woff2 fonts.

Environment of the recorded run:

| | Value |
|--|-------|
| Gate | Node v24.22.1, no dependencies |
| Browser | Chrome/158.0.8127.89, headless, throwaway profile |
| Transport | Chrome DevTools Protocol over WebSocket |
| Base URL | `http://localhost:8123` |
| Recorded | suite 2026-12-03T09:38:01.034Z, gate 2026-12-03T09:21:56.823Z |
| Result | **33/33 cases passed**, 14/14 static checks passed |
| Content size at that commit | 314 keys in each of 3 dictionaries, 431 KB to upload |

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
| 10 | Size budget | Anything that pushes the folder past the free-hosting limit | 431 KB to upload |
| 11 | One document per page | A duplicated `</body></html>` tail, duplicate element ids, a missing `<h1>` or `<main>` | added last: 404.html and privacy.html each carried a second ticket strip and a second noscript block after `</html>`, which gave both pages two elements with `id="ticket"` |
| 12 | Headings say one thing each | Two headings on one page sharing a `data-i18n` key, and Kazakh fallback text that is not the dictionary value | added after it: the privacy page printed `Қысқаша` as the title of both columns because both `<h2>` pointed at `privacy.headings`, and the landing heading borrowed `ui.mapAria`, the accessible name of the map, with a fallback sentence cut in half |
| 13 | Every page speaks without JavaScript | A page with no `<noscript>` block, one that says less than a sentence, or one whose notice is in the wrong language | added after the review round: NFR-10 had been credited to check 7 for the whole project, and check 7 never looked at a `<noscript>` block. Writing it found one real defect: the landing page told its story in English inside a Kazakh document while the other nine pages were already honest about what scripts off costs |
| 14 | Every translated element has fallback text | `<h1 data-i18n="404.title"></h1>`: an element whose only words come from a dictionary, so it is blank until one is fetched | added after the same round, because the degraded-release test went red on a page whose heading was empty markup: eight such elements existed on two pages, the missing-page heading and the five privacy paragraphs |

Check 11 is the lesson of this table. The browser suite passed 25/25 at that commit, when it
had 25 cases, while those two pages were still structurally wrong: a rendered page forgives
a duplicated tail, an id lookup silently picks the first match, and nothing on screen looks
broken. Only reading the file caught it. Check 12 was found the same way, but from the other
side: I looked at the screenshot of the privacy page, saw the same word twice, and only then
read the markup. Checks 13 and 14 are the two that a reviewer's question produced: the
requirement existed, the traceability table pointed at a check that could not see it, and the
check was wrong about its own subject.

## 3. The browser suite, `tools/verify.cjs`

33 cases driven through the DevTools protocol against the real pages. Each case sets the
viewport and the motion preference, navigates, runs a JavaScript probe inside the page,
and fails if the page logged any console error. The recorded probe return values are in
`docs/evidence/verify.json`; the important ones are quoted here.

| Case | Proves | What the page actually returned |
|------|--------|--------------------------------|
| TC-01 | FR-01, FR-02, NFR-01 | ready, lang `kk`, title `Smesh Metro \| Арман Нұрмаханбетов`, 9 nav links, 26 stations in data |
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
| TC-32 | FR-13 | a made-up address: HTTP `404`, the body is my own page (`mine`), it carries `href="index.html"` (`back`), and it is not a host error page (`notTheirs`) |

Two numbers are worth reading twice. TC-07 takes 3002 ms because the probe waits through
the full sequence: 620 ms doors + 1000 ms travel + 620 ms opening, plus the polling gap.
TC-14 takes 263 ms on the same interaction with reduced motion on, which is the same
content delivered without the trip. That difference is the requirement, measured.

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

## 5. Manual test with another person

The suite cannot tell me whether a stranger understands the metaphor, and it cannot hear
the chime. The brief asks for one manual test with a real participant, and I have not run
it yet: it needs a second person, so it is the one open item in this report. The protocol,
the eleven tasks and the signature block are written out in `docs/partner-test.md`. Nothing
is claimed there until someone has actually done it and I have recorded what they said.

## 6. What testing does *not* cover

- Visual comparison across browsers. Everything was run in Chrome. Safari and Firefox
  get no claim from me beyond standard CSS and SVG.
- Real touch hardware. TC-23 and TC-24 synthesise `TouchEvent` objects, which exercises
  my handler but not a finger, so the partner test includes the swipe step.
- Performance measurement. I assert the site loads under a budget and logs nothing; I do
  not have a Lighthouse number to publish.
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
| FR-03 the descent | TC-02 | screenshots |
| FR-04 departures board | TC-03 | screenshot |
| FR-05 language switch | TC-04, TC-25, TC-30 | partner test step 2 |
| FR-06 local state | TC-05, TC-12, TC-22 | privacy page inventory |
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
| NFR-05 reduced motion | TC-02, TC-07, TC-14 | partner test step 10 |
| NFR-06 complete translations | gate #2-#5, TC-04, TC-17, TC-21, TC-22 | copy review by a native reader |
| NFR-07 keyboard | TC-07, TC-10, TC-19, TC-29 | partner test step 3 |
| NFR-08 no private data | gate #9, TC-20 | content-privacy.md |
| NFR-09 accessible names | gate #7, TC-19, TC-25 | screenshot of the menu open |
| NFR-10 without JavaScript | gate #13, #14, TC-33 | partner test step 11 |
| NFR-11 graceful dictionary failure | gate #14, TC-31, TC-33 | frames 26 and 27 |

Sixteen functional and eleven non-functional requirements, thirty-three automated cases,
fourteen static checks, two control runs that turn the guards red on purpose, and one
manual sheet. Every requirement has at least one line above, NFR-02 is the only one no
browser case can see because it is a measurement of the folder rather than of a page, and
every screenshot named in the last column is listed in `docs/evidence/frames.md`.
