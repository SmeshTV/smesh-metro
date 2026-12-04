# Backlog and iterations

## How this was ordered

The first rule was: nothing that makes a promise the site cannot keep. Content came
before decoration, and the quality gate came before the last visual pass, because a
broken translation in a beautiful interface is still a broken translation.

Time is quoted from `git log`, not remembered, except in iteration four, whose window is
the modification times of the files that round touched before it was committed. The
repository was created
2026-12-03 09:46 (Almaty) and the last commit of iteration two is 10:50. The concept,
the station list and the factual content were written beforehand by me in a prompt
file, which is described in `docs/ai-workflow.md`.

## Backlog

| # | Item | Type | Priority | State | Where |
|---|------|------|----------|-------|-------|
| 1 | Six lines, twenty-six stations, structure separate from text | FR-01, FR-02 | M | done | iteration 1 |
| 2 | Three-language dictionary and switch | FR-05, NFR-06 | M | done | iteration 1 |
| 3 | Ride engine: doors, travel, card swap, announcement | FR-07 | M | done | iteration 1 |
| 4 | Strip map in real pixels, keyboard and click targets | FR-08, NFR-03 | M | done | iteration 1 |
| 5 | Station deep links through the URL fragment | FR-09 | M | done | iteration 1 |
| 6 | Street-to-concourse descent with a depth gauge | FR-03 | M | done | iteration 1; lengthened to 680 vh and rebuilt as five scenes, 2026-12-04 |
| 7 | Departures board and line cards | FR-04 | S | done | iteration 1 |
| 8 | Contact, privacy and 404 pages | FR-12, FR-13, FR-15 | M | done | iteration 1 |
| 9 | Ticket strip remembering ridden stations | FR-06 | S | done | iteration 1 |
| 10 | Automated quality gate over files | NFR-01, NFR-06 | M | done | iteration 2 |
| 11 | Browser acceptance suite over live pages | all FR | M | done | iteration 2 |
| 12 | Translated accessible names for icon-only controls | NFR-09 | M | done | iteration 2 |
| 13 | Terminus hands the visitor to the next line | FR-10 | S | done | iteration 2 |
| 14 | Touch swipe with a threshold | FR-14 | S | done | iteration 2 |
| 15 | Reduced-motion behaviour | NFR-05 | M | done | iteration 2 |
| 16 | `.htaccess`, robots.txt, licence and repository documentation | NFR-01 | M | done | iteration 2 |
| 17 | Publish to free hosting over HTTPS and take screenshots | FR (deployment) | M | doing | iteration 3 |
| 18 | Partner test with one real visitor | NFR-04, NFR-07 | M | planned | iteration 3 |
| 19 | Copy review of the Kazakh and Russian station texts by me | NFR-06 | M | planned | iteration 3 |
| 20 | Reflection of 400-600 words | report | M | done | iteration 4, `docs/reflection.md`, 735 words |
| 21 | A printed ticket you can keep (share card as an image) | delight | C | cut | see below |
| 22 | Live visitor counter | feature | C | cut | NFR-01 |
| 23 | A seventh line for hobbies | content | C | cut | requirements |

## Iteration 1, 2026-12-03 09:46 to 10:27

Goal: a site that contains all the real content, in three languages, and where the
ride works end to end.

```
7865e60 Add the foundation every page stands on
23e9188 Open the site with a descent instead of a hero section
8d8cae4 Make every line a ride rather than a list of links
9cf7179 Add the two rooms off the network and a closed exit
```

What was learned: the first strip map was drawn in a fixed 1000-unit coordinate box,
which a phone scaled down until the station numbers were unreadable. That is why the
drawing was switched to measured pixels. The ticket strip also showed raw key names
on the first load, because the initial language detection deliberately did not fire
the change event that the widgets listen to.

## Iteration 2, 2026-12-03 10:27 to 10:50

Goal: prove it. Automated checks, then fix what they find, then look at every page in
a real browser at two widths and in two themes.

```
3effe93 Add the quality gate and the hosting rules
a57271e Explain the project to a reader and to the next AI session
bd996dd Keep the ride engine off the pages that have no line
1210f0d Give every control a name in the language being read
32bf713 Add the browser suite that the test report quotes
8b3f21b Let the terminus move you to the next line
5397188 Translate the landmarks a screen reader announces first
```

Two kinds of evidence drove this iteration. The gate and the browser suite found
four defects that a glance at a page cannot see: `privacy.html` and `404.html` still
carried the script tag of a line page and threw an exception on every visit; the
language buttons exposed the raw key `ui.language` as their accessible name; the
forward button at a terminus was disabled while its label promised transfers; and the
theme button announced hardcoded English that no dictionary replaced. Looking at
screenshots at 390 px found two more, which were fixed in the same pass: the header
overflowed its row, and the strip map drawn in a fixed coordinate box was unreadable
on a phone.

## Iteration 3, before the deadline

Deployment to the free host over HTTPS, screenshots of the published pages, the
partner test sheet in `docs/testing.md`, my own reading of the Kazakh and Russian
copy, and the reflection. Nothing structural is planned in this iteration; if
something structural appears, it is a bug and gets its own commit.

What this iteration has produced so far, in order:

- The evidence pack: `docs/requirements.md`, `docs/stories.md`, `docs/backlog.md`,
  `docs/content-privacy.md`, `docs/design.md`, five diagrams in `docs/diagrams/`,
  `docs/testing.md`, `docs/partner-test.md`, `docs/ai-workflow.md`, `docs/deployment.md`.
- Writing `docs/testing.md` against the recorded output exposed a defect the suite could
  not see, so the "own commit" rule was used immediately: 404.html and privacy.html each
  carried a duplicated tail after `</html>`, which gave both pages two elements with
  `id="ticket"`. Commit `10b506c` removed them, gave the exit page its own title and
  description in three languages, added gate check 11 for that class of bug and TC-26 for
  the page itself. The suite went from 25 cases to 26 and still reports 26/26.
- The screenshot pass produced 26 frames in `docs/evidence/shots/`, listed with captions
  in `docs/evidence/frames.md`; the appendix is 31 frames now, after the spacing pass added
  the two header crops and the descent pass added the staircase on the night palette.
  Reading them found three more defects the suite was blind
  to: the ticket progress bar filled with the text colour, which looked like an unfinished
  box on the night palette; the depth number in the gauge sitting on the rail mark; and
  both columns of the privacy page titled `Қысқаша` because they shared one dictionary
  key. The first two are CSS fixes, the third got its own key plus gate check 12 and
  TC-27, so the suite is now 27 cases and the gate 12 checks.
- Two review agents read the finished source. One reviewed it for bugs and security
  against the four surfaces I asked about (untrusted text into `innerHTML`, missing
  element dereference, uncleaned listeners, unhandled fetch failure, secrets); the other
  audited whether the traceability table in `docs/testing.md` said what the code actually
  proves. My evaluation of every finding, accepted or rejected, is in
  `docs/ai-workflow.md`; what they were worth is measured here.
- Five defects from the first review were real and are fixed: a locale file that cannot
  be fetched rejected the boot and left the page without its `ready` state; `esc()`
  escaped `"` and `<` but neither `&` nor `>`, which is survivable in the two places it
  was used and a trap in the next one; the list view only ever scrolled on the row you
  were already on, because it compared `i` with `idx` before the awaited travel
  committed; a touch gesture arriving without `changedTouches` threw; and a comment in
  `static.js` described a boot sequence that no longer exists. That last one is also the
  finding I rejected: the reviewer inferred from it that `contact.html` might never
  translate, and reading `contact.js` showed it calls `boot()` at line 59 and
  `i18n.init()` at line 60 itself. The comment was wrong, the page was not.
  The other rejection is the two listener leaks it reported: `i18n.onLang()` has no
  unsubscribe and the resize timer is not cancelled on teardown, which on a site with one
  document per page and no in-page routing retains references exactly as long as the page
  lives anyway.
- The traceability audit found nine places where the table and the code disagreed, and
  five citations weaker than the requirement they claimed to prove: `FR-12` promised a
  `mailto:` that no case ever read, `FR-15` promised the AI-assistant sentence that no
  case asserted, `FR-08` promised keyboard access that only a click tested, `FR-05`
  promised three languages while only two were switched, and `FR-13` promised a missing
  address while no case ever requested one. Six cases came out of that list (TC-28 to
  TC-32 and a rewritten TC-16), `tools/serve.cjs` came out of the last one because a
  stock dev server cannot answer 404 with my own page, and the table is now generated
  from `docs/evidence/verify.json` instead of retyped.
- TC-33 and gate checks 13 and 14 were not the reviewers' findings. They came from trying
  to prove the new cases red: the injected pre-fix fault still left TC-31 green, which
  showed the case was reading a symptom rather than the branch, and pushing the same
  question one level further showed that a release with no locale folder at all still
  printed key names at the visitor and that eight elements carried no fallback text of
  their own. NFR-11 was written because the code now keeps that promise, and the trace
  of it is section 4b of `docs/testing.md`.
- The suite went from 27 cases to 33 and the gate from 12 checks to 14. Both are recorded
  green in `docs/evidence/`, and every new guard is shown going red on an injected fault.

## Iteration 4, 2026-12-03 18:30 to 22:20

The input was one sentence with three complaints in it: the site lags a bit, it looks
generated, and the clouds are crooked.

- The clouds were the easy one. Four of them were timed so that the sky was partly empty
  when the page first painted; they are now all four in the sky at once, re-spaced and
  re-shaped, and the street view reads as weather rather than as decoration.
- "It looks generated" was answered by reading the published lists of what gives those
  pages away and then treating my own screen as the patient: the red band repeating the
  brand became a mosaic in the six line colours, the nameplate moved off the centre line so
  the stair mouth stays visible, the caption under the escalator became a board fixed to the
  wall, the grid of soft glowing circles became lamp fittings with a wash under them, the
  concourse text moved onto the page grid instead of standing centred in the middle of the
  frame, and the street sign stopped putting its two lines on one baseline. Gate check 15
  now forbids the patterns it knows about, including the brand band, in the markup form the
  band actually used (`&#183;` separators, not literal dots).
- "It lags" could not be answered by opinion, so `tools/perf.cjs` was written to record
  frames, layout calls and long tasks per scenario. Measured against the previous commit in
  a worktree, in one browser instance: the descent went from 84.9 to 124.8 fps at four
  times CPU throttle, its worst frame from 37.6 ms to 20.9 ms, and the frames a visitor
  would feel from seven to one. The other three scenarios did not move, which is the
  evidence that the work went where the complaint was.
- Two numbers in this repository turned out to be the problem rather than the proof. One
  claimed frame rate had never been measured on anything, and one fix for a readability bug
  was itself a regression: writing the depth value onto the fixed gauge every frame cost
  more than the rest of the descent put together, 124 fps down to 41 to 64. Both are recorded
  as E21, E23 and E24 in `docs/ai-workflow.md`, and the gauge now changes once, at twelve
  metres.
- The budget became a requirement. NFR-12 states the frame limits, gate check 16 forbids
  animating a layout property, gate check 17 reads the two perf recordings and fails if a
  scenario goes over, and partner test step 12 asks a person on their own hardware what they
  felt. Running gate 17 against the pre-optimization recording is red, so the guard was
  tested on real code rather than on a made-up defect.
- Re-taking the appendix against the optimized CSS found a defect in the evidence rather
  than in the site: two frames captioned −24 m had been written at scrollY 4090, where the
  gauge reads −22 m, because the document is still growing when the tool asks for a position
  and `scroll-behavior: smooth` turns that ask into an animation. `tools/shots.cjs` now walks
  the page before it scrolls, scrolls instantly, refuses pixels it cannot reach and prints the
  depth the page reports, so every depth in `docs/evidence/frames.md` is a reading. Exchange
  E27 in `docs/ai-workflow.md`.
- The suite went from 33 cases to 35 (TC-34 proves the shaft reveals one stage at a time,
  TC-35 proves the tunnel rushes and slows for the direction of travel) and the gate from 14
  checks to 17. The size gate was also corrected: it had been counting six repository files
  that never get uploaded, so it disagreed with `tools/package.cjs` by 18 KB. Both now
  report 469 KB for the same 41 files.

## Items cut and why

**Printable ticket as an image.** Nice, but generating an image needs canvas work and
another test surface for very little content value.

**Visitor counter.** Needs a server or a third-party service. The privacy page says
nothing is collected; a counter would make that sentence false.

**Seventh line.** Six lines and one hub read as a network. A seventh would have needed a
seventh story, and I do not have one that is true; the map is also the one place where
density hurts legibility.
