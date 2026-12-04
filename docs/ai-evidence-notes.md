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
| 10 | The recorded evidence file contains only browser results, so the gate count, the size and the key count in the report are unrecorded claims | **Accepted** | `tools/check.cjs` writes `docs/evidence/check.json` with its timestamp, its 17 rows and the measured strings `315 keys x 3 languages` and `449 KB to upload`. The 25/25 sentence in section 2 now names the commit it came from |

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

