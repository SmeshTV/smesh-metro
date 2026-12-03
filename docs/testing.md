# Testing

Software Engineering, TSIS #01. Arman Nurmakhanbetov, KBTU.

Two automated layers plus one manual test with a real person. Nothing in this file is
projected or estimated: every number below was printed by a command I ran on
2026-12-03 and the browser evidence is stored in `docs/evidence/verify.json`.

## 1. How to reproduce

```
git clone <repository>
cd smesh-metro
node tools/check.cjs            # the static gate, 12 checks, exits 1 on failure
node tools/check.cjs --verbose  # same, but prints every problem instead of 12

# the browser suite needs a local server and a debuggable Chrome
node -e "require('http')" && npx --yes http-server -p 8123 -c-1 .   # or any static server
"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new ^
  --remote-debugging-port=9222 --user-data-dir="%TEMP%\smetro-test" about:blank
node tools/verify.cjs           # 27 cases, writes docs/evidence/verify.json
node tools/verify.cjs --only=TC-08   # one case while debugging
```

Environment of the recorded run:

| | Value |
|--|-------|
| Gate | Node v24.22.1, no dependencies |
| Browser | Chrome/158.0.8127.89, headless, throwaway profile |
| Transport | Chrome DevTools Protocol over WebSocket |
| Base URL | `http://localhost:8123` |
| Recorded | 2026-12-03T06:29:10.346Z |
| Result | **27/27 cases passed**, 12/12 static checks passed |
| Content size at that commit | 314 keys in each of 3 dictionaries, 423 KB to upload |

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
| 10 | Size budget | Anything that pushes the folder past the free-hosting limit | 423 KB to upload |
| 11 | One document per page | A duplicated `</body></html>` tail, duplicate element ids, a missing `<h1>` or `<main>` | added last: 404.html and privacy.html each carried a second ticket strip and a second noscript block after `</html>`, which gave both pages two elements with `id="ticket"` |
| 12 | Headings say one thing each | Two headings on one page sharing a `data-i18n` key, and Kazakh fallback text that is not the dictionary value | added after it: the privacy page printed `Қысқаша` as the title of both columns because both `<h2>` pointed at `privacy.headings`, and the landing heading borrowed `ui.mapAria`, the accessible name of the map, with a fallback sentence cut in half |

Check 11 is the lesson of this table. The browser suite passed 25/25 while those two
pages were still structurally wrong: a rendered page forgives a duplicated tail, an id
lookup silently picks the first match, and nothing on screen looks broken. Only reading
the file caught it. Check 12 was found the same way, but from the other side: I looked at
the screenshot of the privacy page, saw the same word twice, and only then read the markup.

## 3. The browser suite, `tools/verify.cjs`

27 cases driven through the DevTools protocol against the real pages. Each case sets the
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
| TC-06 | FR-01, NFR-02 | first station `Study Planner`, position `8 станцияның 1-сы`, back control disabled, 8 strip dots |
| TC-07 | FR-07, NFR-05 | after ArrowRight: 3002 ms elapsed, doors state `shutting` observed mid-trip, hash `#L3-02`, doors back to `idle` |
| TC-08 | FR-08 | clicking the 7th dot lands on `#L3-07`, 6 stations stamped on the ticket |
| TC-09 | FR-09 | opening `projects.html#L3-04` shows station 4, `BIS Family Budget` |
| TC-10 | FR-10 | at the terminus the control reads `Келесі сызық`, is enabled, and lands on `experience.html` station 1, `Сызық 4 - Тәжірибе` |
| TC-11 | FR-11 | list view: 8 rows, carriage hidden, exactly one row marked current, 8 numbers |
| TC-12 | FR-06, NFR-07 | 3 ridden ids survive a reload, ticket shows 3 |
| TC-13 | NFR-03 | at 390 px: horizontal overflow 0 px, strip redrawn as `0 0 324 78` instead of a scaled 1000, body does not scroll sideways |
| TC-14 | NFR-05 | with `prefers-reduced-motion: reduce` the whole trip completes in 263 ms and doors stay `idle` |
| TC-15 | FR-12 | three empty fields produce three Kazakh messages, 3 inputs marked `aria-invalid` |
| TC-16 | FR-12 | valid input composes a `mailto:` with the address in the URL, hidden bot field produces a success message and no link |
| TC-17 | FR-05, NFR-06 | privacy list renders 4 bullets, 0 empty, no leaked key names |
| TC-18 | FR-13 | the 404 page offers 12 links and 456 characters of explanation |
| TC-19 | NFR-09 | 0 unnamed controls, 0 unnamed images, 0 raw key labels, skip link points at `#main` |
| TC-20 | FR-02, NFR-08 | line 6 says `Сызық 6 - Болашақ`, has 2 stations, and states that it is under construction |
| TC-21 | NFR-06 | 0 raw dictionary keys visible on the landing page (0 hits out of every visible text node) |
| TC-22 | FR-06, NFR-06 | ticket strip shows `KBTU`, `Осы семестр`, strip bar width 14 |
| TC-23 | FR-14 | a 120 px swipe moves 1 → 2, the reverse swipe returns to 1 |
| TC-24 | FR-14 | a 20 px swipe is ignored: still station 1, hash unchanged |
| TC-25 | NFR-06 | the carriage landmark renames itself: `2-сызық - Пәндер` → `Line 2 - Courses`, controls `Ride controls` |
| TC-26 | FR-13 | 404 page: one ticket, one noscript, one body, one main, nothing after `</html>`, title `Станция қате \| Smesh Metro` |
| TC-27 | FR-15 | privacy page headings returned `["Не жиналмайды", "Қысқаша"]`: two headings, two different sentences, no key name on screen |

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

## 5. Manual test with another person

The suite cannot tell me whether a stranger understands the metaphor, and it cannot hear
the chime. The brief asks for one manual test with a real participant, and I have not run
it yet: it needs a second person, so it is the one open item in this report. The protocol,
the eight steps and the signature block are written out in `docs/partner-test.md`. Nothing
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

| Requirement | Automated | Manual or documentary |
|-------------|-----------|-----------------------|
| FR-01 network of six lines | TC-01, TC-06 | sitemap diagram |
| FR-02 line page | TC-06, TC-20 | wireframe in design.md |
| FR-03 the descent | TC-02 | screenshots |
| FR-04 departures board | TC-03 | screenshot |
| FR-05 language switch | TC-04, TC-17, TC-25 | partner test step 2 |
| FR-06 local state | TC-05, TC-12, TC-22 | privacy page inventory |
| FR-07 the ride sequence | TC-07, TC-14 | screen recording of a trip |
| FR-08 clickable map | TC-08 | partner test step 3 |
| FR-09 station addresses | TC-09, TC-26 | README link table |
| FR-10 terminus hands over | TC-10 | partner test step 4 |
| FR-11 list view | TC-11 | reduced-motion screenshots |
| FR-12 contact form | TC-15, TC-16 | partner test step 5 |
| FR-13 own 404 page | TC-18, TC-26 | hosting note |
| FR-14 swipe | TC-23, TC-24 | partner test step 3 |
| FR-15 privacy page | TC-17, TC-27 | content-privacy.md |
| FR-16 station chime | gate + switch state in TC-05 | partner test step 6, ears |
| NFR-01 no dependencies | gate #1, #8, TC-01 | THIRD_PARTY_LICENSES.md |
| NFR-02 size | gate #10 | deployment.md |
| NFR-03 small screens | TC-13 | phone screenshots |
| NFR-04 two themes | TC-05 | screenshots of both |
| NFR-05 reduced motion | TC-02, TC-07, TC-14 | partner test step 7 |
| NFR-06 complete translations | gate #2-#5, TC-04, TC-17, TC-21, TC-22, TC-25 | copy review by a native reader |
| NFR-07 keyboard | TC-07, TC-10, TC-19 | partner test step 3 |
| NFR-08 no private data | gate #9, TC-20 | content-privacy.md |
| NFR-09 accessible names | TC-19, TC-25 | gate #7 |
| NFR-10 without JavaScript | gate #7 (noscript present) | partner test step 8 |

Sixteen functional and ten non-functional requirements, twenty-seven automated cases,
twelve static checks, one control run that turns the suite red on purpose, and one
manual sheet. Every requirement has at least one line in the table above, and every
screenshot named in that column is listed in `docs/evidence/frames.md`.
