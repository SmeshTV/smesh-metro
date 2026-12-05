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
| 17 | Publish to free hosting over HTTPS and take screenshots | FR (deployment) | M | done | iterations 3 and 7, `docs/deployment.md` |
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
  report 469 KB for the same 41 files on that tree; the release this pack ships is 485 KB.

| 24 | The landing page costs about 80 ms of first layout and paint once, at 1.5 device pixels | NFR-12 | M | open | `docs/testing.md` section 3h |
| 25 | The descent costs 60 to 100 ms a frame when Chrome rasterises on the CPU | NFR-12 | M | won't fix, documented | `docs/testing.md` section 3h |
| 26 | The scene loops still run when JavaScript is off | NFR-05 | S | open, accepted | `assets/css/home.css` |
| 27 | The station card on the map: where it appears, and what showing it costs | FR-08, NFR-03, NFR-12 | M | done | iteration 6, `docs/testing.md` section 3i |

## Iteration 7, 2026-12-05 19:00 to 20:40 local

The instruction for this round was not a feature request: "сделай практически все сам, открой и
приготовь все что бы я просто из папки выгрузил и сообщение вставил и отправил". Everything that a
tool is allowed to do got done by the tool, and the two steps that are not delegatable, the panel
login with its captcha and the mail itself, stayed with me.

- Before touching the account, the thing that had to be proved was that a third domain would not
  damage the two sites already living there. The panel reports a separate directory per domain,
  `smesh-metro.infinityfreeapp.com/htdocs`, and both `family-budget` and `safe-campus` were
  fetched and confirmed to still answer their own content before anything was uploaded.
- The release went up as one archive rather than file by file: `tools/package.cjs` built
  `build/smesh-metro-htdocs.zip` from the repository, `--check` compared every byte of it against
  the tree, the file manager extracted 41 files into an empty `htdocs`, and only then was the
  address opened. That ordering satisfies the rule in `docs/deployment.md` section 2 by
  construction, because there was no half-built state for a visitor to land in.
- Verification happened inside a real browser tab, not with a command-line client, because the
  first visit to a cold domain on this plan is answered with a JavaScript challenge at status 200.
  All 41 release files were fetched with `cache: 'no-store'` and compared by byte length:
  **40 of 40 byte-exact**, 495174 bytes served. The 41st is `.htaccess`, which the server refuses
  to hand to a browser at all; its presence is the file-manager listing at 1.39 KB and nothing
  more. Console clean, my own 404 on a made-up address, the station hash kept on a warm deep link,
  no sideways scroll at 390 px.
- The same four commands were then pointed at the live base URL: 36 of 36 browser cases, 104
  geometry and motion reads with every failing column at zero, and the four perf scenarios on the
  deployed page. The live descent paints p95 8.2 ms with 0 of 1312 frames past 20 ms and none
  past 50 ms, and the tool still calls that run `OVER BUDGET`, because the cap is 5.3 ms derived
  from my own idle frame clock. `docs/deployment.md` says so instead of explaining it away.
- The afternoon's real defect was in the bench, not the site, and it is E47. The suite answered
  **30/36** against the local server with the site unchanged: six failures, and all six were cases
  that need an animation frame to have happened. Chrome throttles `requestAnimationFrame` in a tab
  it considers hidden, and the rig's browser still held four tabs on the evidence HTML from the PDF
  pass in front of the site tab. `tools/verify.cjs`, `tools/perf.cjs`, `tools/audit.cjs` and
  `tools/shots.cjs` now bring their tab forward, refuse to run on a tab that reports itself hidden,
  and no longer count a page under `/build/` as the site. The frame tool additionally refuses to
  write a depth frame whose descent reports `p` below 1, which is what a frozen-but-scrolled page
  looks like from the outside. The four tools that share the channel but not the evidence chain,
  `tools/measure.cjs`, `tools/gaplens.cjs`, `tools/lag.cjs` and `tools/shrink.cjs`, had the same
  "any page" line and got the same rule, and `tools/shrink.cjs` gained `--src=` so the eight live
  frames get PDF copies the way the 31 appendix frames always did.
- One of my own checks was wrong first: the asset sweep called all ten HTML pages missing, because
  the rule it used, "an asset answered as `text/html` is not there", is a rule about assets. It was
  replaced by the byte comparison above. A Git Bash argument also became a filesystem path and
  produced a 13 KB frame of nothing, which is why the appendix is taken by `sh tools/frames.sh`
  rather than by hand.
- The open wording call from iteration 6 is closed: the staircase stage is `Баспалдақ`, the
  sentence is `Баспалдақпен түсеміз`, and the instrumental ending was checked against the shape of
  the word rather than guessed.
- The chain was re-run on the tree that ships: 17 static checks, 36 of 36 browser cases, the audit
  clean over 104 reads, four scenarios inside every budget plain and throttled, and all 31
  appendix frames re-taken between 15:23Z and 15:26Z, so the Kazakh in the pictures matches the
  Kazakh on the host.
- What this round did not do and cannot: my own look at the live site as a visitor rather than
  as a test harness, and the mail with the four attachments. The partner test did happen on
  2026-12-06, remotely, with one participant on their own phone: `docs/partner-test.md` holds
  their words, three findings, and the seven tasks a message cannot cover.

| 28 | Any change to a release file means the byte sweep and the live rig have to be re-run | FR-13, NFR-12 | S | open, documented | `docs/deployment.md` section 3 |
| 29 | The station card reads thin next to the descent: «информации на станциях мало» | FR-11 | M | open, from the partner test | `docs/partner-test.md` P-01 |
| 30 | A visitor crosses lines with the forward control and never reaches the interchange dot | FR-08, FR-10 | S | open, from the partner test | `docs/partner-test.md` P-02 |

## Iteration 6, 2026-12-05 14:25 to 15:45 local

The site had already been mailed, so this round came from using it rather than from the brief:
"when I hover a line on the map the cursor starts blinking between the ordinary state and the
state that means a button". A symptom reported by the only person who can see it, and the first
rule again was to measure it before believing an explanation.

- Reproduced with a pointer the browser itself routes. `build/cursorflicker.cjs` dispatches
  `Input.dispatchMouseEvent`, then at that point reads `document.elementFromPoint` and the
  computed `cursor`, and jitters the pointer one pixel four times, because a still cursor cannot
  blink. Before the fix: the card painted directly under the pointer at 8 of 78 probes, and at
  those points the cursor came back `[auto|pointer]`. The card is positioned against `.map-wrap`
  and was being placed with coordinates read from the SVG drawing, whose top sits 98 px below it,
  so every card landed on the cursor and stole the hover from the station that called it.
- Three changes, all needed: the hover event now carries the pointer and `cardSpot()` in
  `assets/js/home.js` chooses among four sides that fit the map and keep 10 px clear of the
  cursor; the card is a caption that is transparent to the pointer at every moment, with its
  duplicate "Ride view" link removed because the dot already is that link; and the card has one
  size for every station.
- Correcting a perf drive found a second defect. `tools/perf.cjs` fired `mouseover` at the map
  while the card listens for `mouseenter`, which a synthetic `mouseover` does not produce, so the
  scenario had never opened the thing it reported on. With the drive honest, the same scenario
  went over the NFR-12 layout ceiling, 100 ms of layout in the half second it samples at four
  times CPU throttle. `build/cardcost.cjs` attributed it: a fade costs 0 layouts, moving the box
  12 layouts and 1.6 ms, writing new words into it 12 layouts and 6.7 to 28 ms, and flipping
  `visibility` between boxes that are already laid out 0 layouts. So all 26 cards are written
  once when the map is drawn and stacked in one slot, and showing a station changes only which is
  visible. Map-hover now records 26 layouts totalling 0 ms throttled and 23 totalling 0 ms plain,
  and both runs pass every budget.
- One of my own fixes was wrong and an instrument for another question caught it: the stacked
  bodies were first written `position: absolute; inset: 0`, which makes each as high as the slot
  whose height is taken from the tallest of them, so all 26 measured 0 px and their text was
  clipped. `build/cardchurn.cjs` printed `slotHeight "0px"` and a 300 x 30 card while looking for
  the source of a layout count of about 200 a second that turns out to cost no measurable time and
  whose source I did not establish.
- The guard is TC-36, and it asserts the mechanism rather than the blink: for each of the 26
  station groups the card opens, exactly one pre-written body is visible and it is the one for
  that station and line, the open box excludes the point that called it, every dot still hit-tests
  to its own group with a card open, leaving hides all of them, the box is one size, and three
  stations open the card from focus. Run against the pre-fix tree it is red two ways at once, 26
  of 26 boxes over the pointer and 70 of 676 hit-tests elsewhere.
- The suite went from 35 cases to 36. Exchange E46 in `docs/ai-workflow.md`, and the write-up is
  `docs/testing.md` section 3i.
- What this did not touch: item 25 above. The section's paint cost is the same as it was, and the
  freeze reported in iteration 5 is still a rasterisation question rather than a code one.
- The whole chain was re-run on the final tree: 17 static checks, 36 of 36 browser cases, the
  audit clean over 104 page/viewport/theme/depth reads, and the four perf scenarios inside every
  budget on both the plain and the four-times-throttled run, with the evidence files and all 31
  appendix frames written between 10:30Z and 10:43Z so the numbers quoted in
  `assets/js/home.js`, `assets/css/home.css` and `docs/testing.md` describe the code that ships.

## Iteration 5, 2026-12-04 22:30 to 2026-12-05 14:25 local

The question was not a complaint about the site in general but about one place: "why does it
freeze exactly at the metro". Two things had to be separated before anything could be fixed, the
descent versus the load hitch, and the code versus the paint, and both separations needed a new
instrument rather than an opinion.

- Measured, not guessed, and corrected once on the way: the first mechanism I offered was a
  promotion burst as layers change state. `build/promote.cjs` looked for it at the exact frames
  where a layer crosses into or out of a promoted state and found nothing, worst frame 16.7 ms,
  so the theory was withdrawn. Exchange E41 in `docs/ai-workflow.md`.
- The cause is the paint. Same page, same input, two instances: 8.2 ms frame median at the worst
  slice with the GPU rasterising (`lag-G-panel-final.json`) against 62 to 96 ms with the CPU
  rasterising (`lag-E-nogpu.json`, `lag-H-nogpu-final.json`), while the browser charges that
  run 1.2 ms a second of layout and 4 ms a second of style. Hiding the section with the script
  untouched takes a software-rasterised frame from 70.8 ms to 4.2 ms (`build/ablate.cjs`). This
  is written up in `docs/testing.md` section 3h and it is item 25 above, not a code defect.
- Two real bugs came out of writing the visibility gate that was meant to save the battery. The
  pause rule had been dead CSS since it was added, because the `animation` shorthand resets
  `animation-play-state` and my rule lost to the declarations below it; and the gate itself
  froze the staircase at opacity 0.32 over the escalator hall when a scroll jump skipped its
  window. Both were found by asking the browser the right question (`playState` rather than
  `getAnimations().length`, and computed opacity per scene in `build/gatecheck.cjs`), and both
  are guarded by re-reads of that probe rather than by new CSS. E42 and E43.
- The boot hitch was tested and did not move. Removing the descent's geometry read from the boot
  task takes 83.5, 82.9 and 66.5 ms of forced layout out of the blocking-script column and
  changes the total by nothing (170, 152, 127 ms before against 135, 158, 189 after, same
  window, three runs each). The read is gone because measuring an unseen section is wrong, and
  what is left is item 24 above. E44.
- One instrument could not answer its question and is kept with that written on it:
  `build/nojs.cjs` blocks the page's scripts, which also blocks the frame counter that the
  measurement runs on, so it reports 0.0 fps instead of a result. E45.
- The gate and the suite were re-run on that round's tree: 17 static checks, 35 of 35 browser cases,
  four perf scenarios, with `perf.json` and `perf-cpu4.json` re-recorded at 09:14Z so the
  numbers in `assets/js/home.js`, `assets/css/home.css` and `docs/testing.md` describe the code
  that ships.

## Items cut and why

**Printable ticket as an image.** Nice, but generating an image needs canvas work and
another test surface for very little content value.

**Visitor counter.** Needs a server or a third-party service. The privacy page says
nothing is collected; a counter would make that sentence false.

**Seventh line.** Six lines and one hub read as a network. A seventh would have needed a
seventh story, and I do not have one that is true; the map is also the one place where
density hurts legibility.
