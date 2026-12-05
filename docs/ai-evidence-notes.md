# What I did with each piece of AI output

Software Engineering, TSIS #01. Arman Nurmakhanbetov, KBTU.

This file is the evaluation half of `03_AI_Evidence.pdf`. The prompts and the answers are
quoted verbatim out of the session files by `tools/evidence.cjs`; everything written here is
mine, because deciding whether a finding is real is not something a log can show.

Every line below was checked against the repository before it changed anything. Where I
could reproduce a finding I reproduced it; where I could not, I said so instead of fixing it.

## 1. The round that produced nothing

Four review agents went out first, at 11:55 (Almaty), one per area: requirements
traceability, bugs and security, three-language completeness, and design judged from the
captured frames. All four stopped mid-work. Their transcripts end with the same two words:

```
fetch failed
```

No report existed for any of them. What I did with that is the honest part: I did not write
the findings I had expected to receive. I re-ran the review as two agents with an explicit
budget (15 tool calls, under 400 words, a named file list, "if a category is clean, say so in
one line"), because the likely cause was scope, not the model. Both of those finished.

**Recorded as E16 in `docs/ai-workflow.md`.** A delegation is not a result until its output
has been read.

Accessibility and translation coverage never got an agent report at all, because the two
agents assigned to them were in the failed round. Those two areas are covered by my own tools
instead: gate checks #1 to #5 for the dictionaries, TC-19, TC-21, TC-30, TC-31 and TC-33 for
names, key leaks and language switching. That is stated here so nobody reads the two real
reports as a complete four-way review.

## 2. The code review, finding by finding

The agent was given four files and five questions. It returned **High 1, Medium 1, Low 3**.

| # | Finding as it was reported | How I checked it | Verdict | What changed |
|---|----------------------------|------------------|---------|--------------|
| 1 | **High**, unhandled fetch failure: `i18n.js:46` throws on `!res.ok` and `:123` awaits it, while `ride.js:459` and `static.js:29` call `start()` bare, so a locale that cannot load rejects the boot and `ready` is never set | Blocked `*locales/*.json*` at the network in a real browser and watched the landing page print `home.count`, `ui.visited`, `station.L1` | **Accepted.** It was the most serious thing either agent found | `setLang` now catches; one dead language keeps the working one; no dictionary at all keeps the markup text, hides the key-built widgets and prints one Kazakh notice. Written down as **NFR-11**, guarded by TC-31 and TC-33 |
| 2 | **Medium**, `static.js:2` says it boots "contact, privacy, 404" while `contact.html:134` loads `contact.js`, "if contact.js does not call boot/i18n.init, contact.html never translates" | Read `contact.js`. It calls `boot(` at line 59 and `await i18n.init();` at line 60 | **Split.** The comment was wrong and is fixed. The conclusion is **rejected**: the page translated correctly the whole time, and the reviewer had inferred a bug from a stale comment rather than from the file it named | `assets/js/static.js` header comment, corrected to describe the three modules as they are |
| 3 | **Low**, `ride.js:427` reads `e.changedTouches[0].clientX` unguarded | Read the handler, then made sure the guard costs nothing: TC-23 and TC-24 build their own `TouchEvent` objects and still pass | **Accepted.** A finger rarely sends an empty list, synthetic and accessibility input can, and the guard is one clause | Both touch handlers return early when `changedTouches` is empty |
| 4 | `esc()` escapes `"` and `<` but neither `&` nor `>` | Read the function at the commit before the fix. The reviewer's own caveat was correct: survivable in the two places it was used | **Accepted.** Not an exploit here, a trap for the next call site | `esc()` now escapes `&` first, then `<`, `>`, `"`. Order matters and is written in the comment |
| 5 | **Low**, two listener leaks: `i18n.js:141 subs.push(fn)` has no unsubscribe, and the resize timer at `ride.js:447` is not cancelled on teardown | Counted the pages: one document per page, no in-page routing, no view that is created and destroyed | **Rejected.** With no navigation inside a document, a listener retained by that document is retained exactly as long as the page lives anyway. Adding an unsubscribe path would be code that never runs, which is its own cost | Nothing. The rejection is recorded here rather than quietly dropped |
| 6 | Logic bug: `ride.js:334 if (i === idx)` reads `idx` after the awaited `goTo(i)`, so the list row only scrolls when it was already the current station | Read the order of operations: `idx` has already moved by the time the comparison runs, so the branch can only be taken for the row you were on | **Accepted.** This one I had used and never noticed | `const wasCurrent = i === idx;` is captured before the trip starts |
| 7 | Categories A (visitor text into `innerHTML`) and E (secrets, external requests) reported clean, with the reason | Re-read both categories myself. The only `innerHTML` writes carry dictionary strings; the only cross-origin strings are the deliberate public links on the contact page | **Accepted as a confirmation, not a change.** Clean on reading is not clean forever | Gate check #8 already fails the build on an external request or a secret; TC-16 now proves the honeypot text never reaches the composed address |

## 3. The traceability audit, finding by finding

The second agent was asked whether `docs/testing.md` says what the code actually proves. It
found nine places where the table and the tools disagreed, five citations weaker than the
requirement behind them, two requirements with no test at all, and one evidence gap.

| # | Finding | Verdict | What changed |
|---|---------|---------|--------------|
| 1 | Nine requirement tags in the table do not match the `req` field in `tools/verify.cjs` (TC-19 tagged `FR-14` in code but listed under NFR-09/NFR-07, TC-24 tagged `NFR-08`, TC-06 tagged `NFR-02`, and so on) | **Accepted.** Both sides were wrong in different places | Cases retagged in the code, and the table in `docs/testing.md` section 7 is now *generated* from `docs/evidence/verify.json`. A claim that drifts from the evidence can no longer be typed in by hand |
| 2 | FR-12 promises a `mailto:`; the cited case asserts `location.href.startsWith('http')`, which is true on every page load, and `honeypot` duplicated another field | **Accepted.** Worse than a weak test: a test that cannot fail | TC-16 rewritten. It now fills the bot field *before* anything else, asserts the bot message is swallowed (`link === '#'`), then reads the composed `mailto:` off a real anchor and checks the visitor's own sentence survives URL-decoding while the bot text does not |
| 3 | FR-15 promises the sentence that an AI assistant was used; no case asserts it | **Accepted.** Half true: TC-27 already required four prose paragraphs and a disclosure word on screen, but nothing tied those paragraphs to the dictionary keys the requirement names | TC-27 now also asserts the two privacy headings differ and that no raw key is readable, and TC-17 proves the four bullets render. `privacy.p4`, the sentence itself, is Kazakh in the markup as well as in all three dictionaries, so the disclosure survives a missing locale |
| 4 | FR-08 promises keyboard reach; only a click was tested | **Accepted** | TC-29: the fifth strip station is `role="button"`, `tabindex="0"`, has a name, and Enter travels to `#L3-05` |
| 5 | FR-05 promises three languages; the case switched Kazakh to English and called it done | **Accepted** | TC-30 walks kk → ru → en → kk and asserts three *different* words, the right script per language, and no key name in any of them |
| 6 | FR-13 promises a missing address returns my 404 page; no case ever requested one | **Accepted** | `tools/serve.cjs` was written for exactly this, because a stock dev server answers 404 with its own page. TC-32 asserts HTTP 404, my body, a `href="index.html"`, and that it is not the host's error page |
| 7 | TC-06 probes `prevDisabled` but its `pass` predicate ignores it | **Accepted** | The predicate now requires `prevDisabled === true`. Measured in the recorded run: `"prevDisabled":true` |
| 8 | FR-16, the station chime, has no test anywhere; the case it was credited to reads theme, background and label only | **Accepted.** A requirement I had written and then not proved | TC-28: off by default with nothing stored, on shows `Станция гонгі қосулы` in both the label and the title and writes `smetro.sound`, off again renames itself. The audible part stays in the partner test, where ears are the instrument |
| 9 | NFR-10 is credited to gate check #7, and check #7 never looks at a `<noscript>` block | **Accepted.** This is the same failure class as row 1: a citation pointing at a tool that cannot see the thing | Gate check #13 written. It found a real defect immediately: the landing page's notice was English inside a Kazakh document while the other nine pages were already honest |
| 10 | The recorded evidence file contains only browser results, so the gate count, the size and the key count in the report are unrecorded claims | **Accepted** | `tools/check.cjs` writes `docs/evidence/check.json` with its timestamp, its 17 rows and the measured strings `317 keys x 3 languages` and `485 KB to upload`. The 25/25 sentence in section 2 now names the commit it came from |

## 4. What neither agent found

The last two guards and one of the worst defects are mine, and they came from trying to prove
the new tests red rather than green.

I copied the site to a throwaway folder, switched a guard off, and ran the case that was
supposed to notice. Two of them did not:

- TC-16 stayed green with the honeypot check replaced by `if (false)`, because the eight
  second submit cooldown returned early and left the composed link untouched. The test had
  been reading a symptom of a different guard.
- TC-31 stayed green while a single missing language silently triggered the whole-release
  fallback, because its probe only looked for key names, which the fallback hides too.

Pushing the same question one level further found the real one: a release with no locale
folder at all still printed key names at the visitor, and eight elements on two pages carried
no text of their own. That produced gate check #14, the fallback text in `404.html` and
`privacy.html`, and TC-33. NFR-11 exists because the code now keeps that promise.

Nine injected faults, nine guards that went red, one row each. The table is section 4b of
`docs/testing.md`.

## 5. Against what the brief asks

The brief wants at least three accepted suggestions, one corrected and one rejected, with
every important finding verified by me. From the two reports that came back: **fourteen
findings accepted** and acted on (rows 1, 3, 4 and 6 of section 2, all ten rows of section 3),
**one rejected outright** (the two listener leaks), **one split** where the reviewer's premise
was right and its conclusion wrong (the `static.js` comment versus a "broken" contact page),
and row 7 of section 2 kept as a confirmation that asked for no change.
The four-agent round in section 1 is recorded as a failure rather than tidied away, and the
three things no agent saw are credited to the red-proofing runs in section 4. Neither report
covers section 6: that round came after both, with no agent in it, and seven exchanges of
which four were about the assistant's own evidence rather than about the site.

## 6. The round where the claims were the defect

Then I said three things about the site: that it lags a bit, that it looks generated, that
the clouds are crooked. Seven exchanges came out of that round, E21 to E27 in
`docs/ai-workflow.md`, and four of them are here because what needed fixing was not a line of
code but a sentence about one.

| Exchange | The claim | How I checked it | What it cost |
|---|---|---|---|
| E21 | A comment in `home.css` stated a frames-per-second figure for the lamp layer | There was no recording behind the number and no way to make one | The comment was deleted, and `tools/perf.cjs` was written before any further optimization sentence was accepted. Every frame figure in this pack now names a file in `docs/evidence/` |
| E23 | "the descent was 86.6 fps and now measures around 20" | Bisected in one browser instance against the previous commit checked out into a worktree: the lamp animation off gave 26.9, the tunnel tint off 17.9, three repeats of one build 17.7 to 20.4. A later instance of the same build reported 240 | The comparison rule changed. Never two instances, never an adjective, and the frame clock is now named as a property of the instance wherever a figure is printed |
| E24 | The fix for the day-palette gauge labels, which were unreadable on the black wall | Measured rather than admired: writing the depth onto a fixed element every frame took the descent from 124 fps to 41 to 64 at four times CPU throttle | The assistant's own fix was a regression. It was replaced by a class that changes once, at twelve metres |
| E25 | "gate check 15 now forbids the brand band" | The control run typed the band with a literal middle dot and watched the gate go red. The real markup, `git show HEAD:index.html` line 204, writes the separators as `&#183;`, which the rule could not see | The guard was rewritten to decode entities and split on separators before it compares tokens, and the control run uses the historical line instead of a paraphrase of it |
| E27 | "frame 05 and frame 24 are taken at −24 m" | A probe asked the page where it actually was. It had reached scrollY 4090, where the gauge reads −22 m, because the document is still growing 2.6 s after load and `html { scroll-behavior: smooth }` turns a programmatic scroll into an animation | `tools/shots.cjs` now walks the page, scrolls with `behavior: "instant"`, refuses pixels it cannot reach and prints the depth the page reports. The appendix was re-taken and the captions are those readings |

The pattern is worth naming for whoever reads this next. A green gate, a passing suite and a
captioned screenshot are all claims about the software rather than the software, and three of
the five above were false while every automated signal stayed green. The check that caught
them was the same each time: run the command against the previous commit, or ask the page,
instead of reading the sentence written about it.

Nothing in this file is a quotation. The quotations are in the pages before it.

## 7. The round where the picture was the defect

Then I said four things: some elements are crooked, some animations are too fast, some
buttons sit too close to others, the animation in some places is a bit wrong. That is E28 to
E31, and this round is in this file because the interesting result was not what the checks
found. All nine geometry columns were green before I touched anything and green after, and
the escalator was wrong the whole time.

| Claim | How it was checked | What it cost |
|---|---|---|
| "the escalator is crooked" | `tools/measure.cjs`, written for the question: the rect and the computed transform of the panels, the rails and the treads at one scroll depth. The panels were flat quads beside boxes rotated 62 degrees, 25 px away from the step edge, with their bottom 20 px nearer the eye than the last tread | The panels and the handbelts now carry the treads' rotation and origin. No test changed, because no test could have seen this |
| "some buttons sit too close" | The same lens on the pairs the audit calls `overlay`, which it had been printing as facts and I had been reading as noise: the caption board 94 x 9 px into the handrail, the train chip 15 x 1 px onto its own dot, the ticket strip 11.5 px onto the first field of the contact form | Three fixes, one of them a rule change: the strip now arrives with the scroll instead of covering the form at the top of a page that cannot scroll up |
| "some animations are too fast" | Measured against the floors that already existed: 260 ms for a reveal, 1400 ms for a loop, over all 104 reads | Zero hits, before and after. What felt fast was the escalator assembling itself out of two objects, so the claim was true and its diagnosis was not mine |
| "the animation in some places is a bit wrong" | A probe asked the page for the computed opacity of the wall board at the depth where it looked ghosted: 0.06 | Not a defect. A fade-out at a third of the descent, over 850 px of scroll. The window was shortened so it is solid to 0.25 and gone by 0.34, which is a taste change and is written up as one |
| "so the motion still obeys its budget?" | It did not: gate 17 went red on four scenarios | The rule was the defect, twice over. First it was a rule about the display; then the replacement I wrote was a rule that let a dropping page set its own budget. Both were tested against three recordings and one file from git before the current one was kept |

The honest summary of this round, for whoever reads it next: six defects were fixed, four of
them invisible to every automated signal in the repository, and the one signal that did go
red was wrong. A tool that measures boxes cannot tell whether the boxes were meant to be one
object. That is why the appendix frames are in the pack and not only the tables.

## 8. The round where the test was the bug

The next message named one thing instead of four: the buttons on the home page sit very close
to another one, check it. That is E32 to E35, and the message that came after the fix, the
nameplate is on top of the button, is E36. The fix was two lines of CSS per group, and the
interesting part is that the site already had a test for exactly this complaint, running on
exactly this row, on every pass for weeks.

| What happened | Why it matters more than the pixels |
|---|---|
| The audit's `close` floor was 8 px. The header row was built at 8 px. The column printed zero, and I read the zero as a clean sheet | A threshold set to the value the layout already uses cannot fail. It is not a weak test, it is a test that is never run. Nothing else about the column was wrong: it measured the right boxes in the right way |
| The complaint was made from looking, not from a table. My own eyes saw what 104 green reads said was fine | The visitor is the instrument here. Every rule in the harness was written by me, which means every rule encodes what I had already noticed, and crowding that had not yet bothered me was invisible by construction |
| Raising the floor to 12 px found 39 distinct pairs and 467 pair-reads. Fourteen of them were the floating ticket strip lying on a footer link on a page nobody scrolls | Loosening a rule is not the same as fixing a defect. Half of what a stricter rule reports is real, and the way to tell is to fix the group rather than to lower the bar back down |
| After the fixes the new floor went green, so both thresholds were run again on the fixed tree: at 8 px the page prints zero, at 14 px it prints 30 | A fix needs the same proof as a fault. If the column cannot go red at one pixel above the built value, the green means nothing, which is the second time in this project I had to ask a passing test to fail on purpose |
| The throttled motion recording went red three times after CSS edits that move boxes and nothing else, and I blamed a game for it | The blame did not survive six passes. With the game quiet and a second Chrome instance launched on a second port for the comparison, the same build read 16.7, 24.9, 29.2, 37.5, 37.6 and 45.8 ms of median descent frame, and one of the passes held exactly one frame at 60 Hz with not one frame past 50 ms while the rule still called it a failure. A 240 Hz bench on a quarter-speed CPU is a machine nobody visits, so the cadence half of the throttled budget is now reported rather than enforced, and the pre-optimization recording still goes red under what is left of the rule (E34, E35) |
| The next message was the same screen again: the nameplate with the roundel is on top of the `Войти на станцию` button. `close` was green, and it was right, because the plate is decoration and not a control | A rule about roles cannot catch a defect about appearance. The eye compares a rounded, bordered, shadowed box with the button above it and sees one object; the markup had no opinion about that, so the test had none either. The plate's top edge equalled the button row's bottom edge at 1500 px and at 390 px, 0 px of air, on every palette and in every language (E36) |
| The gap chosen was 28 px where the floor is 12 | Sizing the fix to the threshold rather than to the perception would have left the plate inside the group: at the row's own 12 px rhythm it still reads as a third button. The new `plate` column was then run at both values, 6 red reads with the margin written back to 0 and nothing at 28 over all 104 reads, so the rule that replaced the blind spot is testable in the same way the last one had to be |

What changed in the code, in one line each: the header row, the tool cluster, the card footer,
the ride tools, the ticket chips, the footer links and both phone rows were re-spaced; the
ticket strip stopped appearing on pages with nothing to travel; `tools/audit.cjs` got a 12 px
floor and `tools/gaplens.cjs` got written so the numbers in the report can be re-read from the
screen; two appendix frames were taken as a 250 px window because a full frame shrinks a 14 px
gap into noise. Then the same file got a second column: `plate` measures a bordered decorative
box against the controls it touches, and `assets/css/home.css` moved the hero nameplate 28 px
below the button row, which is the fix that column now guards. Requirements grew NFR-13, twice,
and design grew D9 and D10.

## 9. The round where the instruments remembered the design

The next message was about feel, not about boxes: I go down the stairs too fast, make the
descent longer so a person can actually see the animation. The fix is one number, `.descent`
from `460vh` to `680vh`, which buys 229 px of scroll per metre of depth instead of 142, about
fifty-three mouse-wheel notches for the whole trip instead of thirty-three. The interesting
part is what broke afterwards, and none of it was the page.

| What happened | Why it matters more than the CSS |
|---|---|
| The appendix captions and the audit stops were pixel numbers copied from the old descent | `tools/frames.sh` asked for scroll 1063 to photograph −1 m, and after the change −1 m is 1156 px down. Nothing failed. The frames would have gone quietly wrong, caption and picture disagreeing, which is the E27 defect returning through a different door | Both tools now derive their stops from the page: `frames.sh` prints `scroll = 926 + (metres / 24) * 5510` in its own header and the tool prints the depth it actually reached, and `tools/audit.cjs` visits fractions of the travel rather than depths in pixels. The six appendix readings moved with the design (1063→1156, 2059→2304, 3058→4370, 4340→6436), which is the proof that the appendix followed the code instead of being left beside it |
| The phone audit read `close 28, plate 4, overlay 6` after the change, on a page that had no new crowding | One copied stop had landed past the concourse, into the departures board, where 28 pairs of board cells are close together and are meant to be | Fixed by the same change as the row above. A tool can be right about a scroll position it was never told correctly |
| Two escalator walls were written as `rotateY(calc(-26deg + var(--p) * 8deg))` and did not turn | The first two guesses were a stale build and a specificity fight. A probe that printed the computed `--p` per node answered `0.6258` on the carrier and `0` on the wall: `base.css` registers `--p` with `inherits: false` on purpose, so a scroll value on a descendant is not late and not overridden, it is silently the initial value. The browser's 17.7° was the static 26° minus a term that had never existed | The cheapest kind of bug to write and the most expensive to see, because the page still looks like a page. The walls went back to static angles, and the convention is written into `AGENTS.md` with the probe that found it, so the next feature reads it before it inherits nothing (E38) |
| The descent then failed its own motion budget: `p95 8.3ms above the 5.3ms cap`, and on the throttled pass `1900ms of recalculation above 1500` | The page had not got slower. The scenario promised "the whole trip in four seconds", so a 61 percent longer travel became 1378 px a second, about fourteen wheel notches every second, and the second failure was a ceiling written as a total for a sample that had grown | The scenario is now timed at a fixed 900 px a second and lets the trip take 5.8 s, and both work ceilings are the same calibration stated as a rate: 75 ms of layout and 375 ms of recalculation per sampled second, in `tools/perf.cjs` and in gate 17 identically (E39). A budget written as a total is a budget on the length of the test |
| Six consecutive runs of the finished tree read p95 4.3, 4.4, 4.4, 4.4, 4.5 and 4.5 ms. An earlier bisect of one mask had returned 8.2 and 5.2 for CSS that was byte-identical | A single p95 is a sample, not a measurement. The mask story is in the pack because it is the honest version of it: the effect was real enough to measure twice and unstable enough that I stopped believing one run | The bisect was re-run repeatedly before any conclusion, and every frame figure in the report now carries its spread. The masks stayed: a `mask-image` on a box whose child animates does make the parent a render surface that is re-rasterised every frame, which is worth knowing and was not worth losing the fade for |

| The archive I built for the submission reported `29/35` when the repository had reported `35/35` twenty minutes earlier | I ran the suite from inside the extracted `02_Source.zip` to prove the archive is usable rather than merely present. The tree was not the variable: the runner chose a tab by "a tab on this base URL, otherwise any tab", and a screenshot helper had navigated that tab into `build/01_Report.pdf`, so the six cases that need a real page failed inside a PDF about the site while twenty-nine text assertions passed against it | The fallback is deleted, not narrowed: the runner attaches only to a site tab, opens one when there is none, and exits rather than guessing. Then the trap was rebuilt on purpose, and the hardened line read 35/35 where the old one read 29/35 (E40) |

What changed in the code, in one line each: the descent got longer; the staircase was rebuilt
as a scene rather than an object, with two stairwell walls hinged away from the visitor, a lit
cornice and a landing that carries the light, and its full-ink plateau went from 331 px of
scroll to 916; the escalator hall got converging walls, receding ceiling fittings and treads
wide enough to read as steps, with its plateau from 720 px to 1525; both beat windows were
re-timed so the visitor sits in each scene instead of passing through a frame of it. The
instruments were repaired as above: `tools/audit.cjs`, `tools/frames.sh`, `tools/perf.cjs`,
`tools/check.cjs` and `tools/verify.cjs`. `AGENTS.md` gained the `--p` convention and the rule
about which tab a browser harness is allowed to drive, and the appendix gained frame 32: the
staircase on the night palette, at the depth where the walk down actually happens.


## 10. The round where the cause was not in the code

The complaint named one place: the metro section freezes. What follows is the part of that
exchange where the assistant was the defect, kept because it is the clearest example in this
repository of a confident explanation that had never been observed.

| What happened | Why it matters more than the fix |
|---|---|
| The first answer was a mechanism: layers get promoted and demoted as their `will-change` changes, and each crossing costs a rasterisation burst | It fitted the symptom perfectly and nobody had measured it. `build/promote.cjs` was written to look at exactly those frames, and found nothing: worst frame 16.7 ms, on his resolution, in the instance with a working GPU. A cause that has not been observed is a story (E41) |
| The frame numbers for the two instances differ by twenty times, and the slow one charges 1.2 ms a second of layout and 4 ms of style | That pairing is the finding. A page taking 96 ms a frame while its style and layout counters sit near zero is not doing too much work in code, and no amount of reading the JavaScript would have said so. Hiding the section while the script runs untouched takes the frame from 70.8 ms to 4.2 ms (E41) |
| The gate's own success metric was blind for two hours | `document.getAnimations()` returns paused animations too, so it read 19 running both with and without the pause rule, which looked like proof that the gate did nothing. The rule really was doing nothing, for a different reason: the `animation` shorthand resets `animation-play-state`, and the shorthand declarations sit below the rule. The number that could see it was `playState` (E42) |
| The optimization introduced a visible fault that no test covered | A carrier written only inside its own visibility window keeps its last `--p` when a jump skips the window, so the staircase stayed at opacity 0.32 over the escalator hall. `build/gatecheck.cjs` now reads computed opacity per scene at seven depths and asserts the exit write (E43) |
| A 79 ms forced layout inside the boot script was removed, and the page took exactly as long | Three builds of one line, three runs each: 170, 152 and 127 ms blocked with the read, 135, 158 and 189 ms without it. The money moved from the blocking-script column into the browser's own frame pass. The honest result is a non-result, and it is written up that way rather than as a win (E44) |
| The decisive experiment could not be run | Blocking the page's scripts also blocks the frame counter that measures the frames, so `build/nojs.cjs` reported 0.0 fps, which is indistinguishable from nothing being painted. The file stays in `build/` with its own refutation on its first lines (E45) |

## 11. The round where the symptom was a cursor

After the submission was mailed, the site got used, and using it reported something no test had
ever claimed to cover: the pointer blinks between the arrow and the hand while sweeping a line on
the map. This round is written up because the fix was small and the two things it exposed were
not.

| What happened | Why it matters more than the fix |
|---|---|
| The question was answered by asking the browser, not by reading the code | A cursor changes only when the element under it changes, so the probe had to move a pointer the browser itself routes and read `elementFromPoint` with the computed `cursor` at that point, then jitter it, because a still cursor cannot blink. Eight of 78 probes had the station card painted under the pointer, and there the cursor came back `[auto|pointer]` (E46) |
| The card was placed in the wrong coordinate space, which is not visible in a screenshot of a still frame | `.map-wrap` is the box the card's `left` and `top` are measured against, and its top sits 98 px above the SVG drawing inside it. Every card therefore appeared about 74 px above its dot, which is exactly where the cursor is. The blink was the loop: the card steals the hover, hides, gives it back |
| A perf scenario had been reporting on a card it never opened | `tools/perf.cjs` drove the map with `mouseover`, and the card is bound to `mouseenter`, which does not bubble and which a dispatched `mouseover` does not produce. The scenario's numbers were about a halo. The moment the drive was honest the same scenario went over the layout budget it had been passing for two days (E46) |
| The budget breach was attributed before it was optimized | `build/cardcost.cjs` measured four variants of the same twelve hovers: a fade costs 0 layouts, moving the box 12 layouts and 1.6 ms, writing new words 12 layouts and 6.7 to 28 ms, flipping `visibility` between boxes that are already laid out 0 layouts. That is why the 26 cards are now written at page build and only one of them is ever visible |
| The fix itself was wrong and a probe built for another question said so | `position: absolute; inset: 0` makes each stacked body as high as the slot, and the slot's height comes from the tallest body, so all 26 measured 0 px and their text was clipped. `build/cardchurn.cjs`, written to find where ~200 layouts a second come from, printed `slotHeight "0px"` and a 300 x 30 card. The same probe settled its own original question without answering it: the ~200 layouts a second it went looking for are on the page whether or not the card exists, and they cost no measurable time, which is why `hero-idle` reports 602 layouts for 0 ms. What produces them is still unknown and is not what the round turned on (E46) |

## 12. The round where the bench was the defect

The site went to a real host on 2026-12-05, and the two faults that round produced were both in
the instruments. Neither would have shown up if I had believed the first number I was given.

| What happened | Why it matters more than the fix |
|---|---|
| The suite answered `30/36` against an unchanged site, on the afternoon it went live | The six failures were precisely the six that need an animation frame to have happened: the descent reading `0 m` at the bottom, the shaft reading the street layer at all three depths, a ride taking 3739 ms instead of 3002, a station address opening the wrong station, a swipe moving nothing, a tunnel transform staying `matrix(1, 0, 0, 1, 0, 0)`. The tree had not changed, so the change was in the rig (E47) |
| The E40 fix is what let this one through | Narrowing tab selection to "a tab of this site" was correct and incomplete. Four tabs left open on `build/evidence.html` stopped qualifying, so the runner took a legitimate site tab and drove it in the background, where Chrome runs no animation frames at all. Choosing the right document was half of the fix; the other half was knowing that a hidden tab answers every text assertion and no motion case (E47) |
| The claim was then measured rather than repeated | `build/visprobe.cjs` runs one `requestAnimationFrame` counter on the home page and reads it back twice: **265 frames in 1101 ms** while the tab holds the foreground, **1 frame in 1105 ms** after a second tab of the same site takes it, with `visibilityState` going `visible` to `hidden` between the readings. The probe's first version is part of the story: it awaited the frame loop inside the page, so on a hidden tab the promise never resolved and the probe hung on the thing it was measuring (E45 again, E47) |
| The fix is a refusal, not a re-run | Closing the stale tabs restored 36/36 on the same code, which proves the cause and fixes nothing. All four browser tools now bring their tab forward and exit rather than run if the page still reports itself hidden, no longer count a page under `/build/` as the site, and `tools/shots.cjs` refuses to write a depth frame whose descent reports `p` below 1, because a frozen-but-scrolled page does not look broken: it looks like the street captioned as minus ten metres |
| My own deployment sweep called ten files missing on the day the release had to be proved | The rule was "an asset answered as `text/html` is not there", which is a rule about assets. Every page on this host answers as `text/html`, so the ten most important files in the release came back as absent and a perfect deployment would have failed it. The replacement compares served bytes against the archive, which is slower and much stronger: 40 of 40 byte-exact, and the 41st file is `.htaccess`, which the host will not hand to a browser at all, so its evidence is the file-manager listing and nothing more (E48) |
| A shell argument became a Windows path and produced 13 KB of nothing | Git Bash rewrites an argument that begins with `/` into a filesystem path before the tool ever sees it. The appendix is therefore taken by `sh tools/frames.sh`, and `tools/shots.cjs` adds the leading slash itself instead of trusting the shell to pass one through (E48) |
