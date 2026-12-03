# Backlog and iterations

## How this was ordered

The first rule was: nothing that makes a promise the site cannot keep. Content came
before decoration, and the quality gate came before the last visual pass, because a
broken translation in a beautiful interface is still a broken translation.

Time is quoted from `git log`, not remembered. The repository was created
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
| 6 | Street-to-concourse descent with a depth gauge | FR-03 | M | done | iteration 1 |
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
| 20 | Reflection of 400-600 words | report | M | planned | iteration 3 |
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
  in `docs/evidence/frames.md`. Reading them found three more defects the suite was blind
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

## Items cut and why

**Printable ticket as an image.** Nice, but generating an image needs canvas work and
another test surface for very little content value.

**Visitor counter.** Needs a server or a third-party service. The privacy page says
nothing is collected; a counter would make that sentence false.

**Seventh line.** Six lines and one hub read as a network. A seventh would have needed a
seventh story, and I do not have one that is true; the map is also the one place where
density hurts legibility.
