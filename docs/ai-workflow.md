# AI workflow and disclosure

Software Engineering, TSIS #01. Arman Nurmakhanbetov, KBTU.

Tool used: **Qoder Desktop** (the AI assistant in the desktop app), December 2026. It
wrote the site, the test scripts and these documents inside one long working session, and
I own the result: the decisions, the numbers, and anything that is wrong in here.

One honest warning about this file. What follows is not a chat transcript. It is a
reconstruction of the session keyed to artifacts: a commit, a file, a test case. Every row
can be checked against the repository, and nothing is quoted as "the AI said" unless the
change it describes exists in the history. The raw session log stays in Qoder Desktop if
the marker wants to see it.

## 1. The instruction I gave

Exactly as sent, spelling included:

> Я хочу самый классынй дизайн что была анимация как едят на метро, что бы это было как
> кскурсию целый мир а не просто сайт

Two attachments came with it: the assignment brief, and `bolt_prompts.md`, a plan I had
written earlier for generating the site with Bolt.new in five prompts. Everything below
happened between that sentence and the finished repository.

## 2. The planned route, and the one I actually took

`bolt_prompts.md` assumed Bolt.new would generate a React and Vite project that I would
then export. That plan was dropped during the work, and this is the first rejected AI
output in this report.

**Rejected:** generate the site with Bolt.new as a React/Vite app, connect a Supabase
backend for the contact form and the visitor state.
**Reason:** the deliverable is graded on my being able to explain every line, and it has to
live on free static hosting where the deployed artifact is literally the folder. A build
step means the marker either trusts a bundle they cannot read or runs `npm install` first.
A Supabase project also means a service key, which the same plan file told me never to put
in a chat.
**What replaced it:** plain HTML at the repository root, ES modules, hand-written CSS,
inline SVG, `mailto:` instead of a backend. Recorded as design decision D1 and D4 in
`docs/design.md`, and NFR-01, which gate check #8 keeps true on every run.

## 3. Exchanges

| # | What was asked or claimed | What the assistant produced | Verdict | Where to check it |
|---|---------------------------|-----------------------------|---------|-------------------|
| E1 | "the coolest design, a real metro animation, a whole world instead of a website" | The concept: six lines as six parts of my life, 26 stations, KBTU as the interchange hub, a street-to-concourse descent in place of a hero section, and a ride sequence instead of scrolling cards | **Accepted.** It became the site | `docs/design.md` section 1, commit `23e9188`, commit `8d8cae4` |
| E2 | Generate the whole site with Bolt.new plus React, Vite and Supabase (my own earlier plan) | Rejected in favour of static files with no build step, because of the hosting limit and the explainability rule | **Rejected**, with the reason written down instead of silently ignored | `docs/design.md` D1 and D4, `docs/requirements.md` NFR-01 |
| E3 | "Write the requirements and stories" | FR-01 to FR-16 and NFR-01 to NFR-10 with MoSCoW priorities, plus US-01 to US-11 in Given/When/Then, each carrying the test case that proves it | **Accepted after one round.** The first draft had requirements with no proof column, which is the exact thing the brief warns about | `docs/requirements.md`, `docs/stories.md` |
| E4 | "Build a quality gate so three-language drift cannot hide" | `tools/check.cjs`, eleven checks, Node only. Its first run reported 365 untranslated strings | **Corrected.** 365 were almost all false positives: proper nouns and loanwords such as `low-code` and `pull request`. The heuristic was rebuilt to derive its allowlist from the English dictionary instead of a word list typed by hand | `tools/check.cjs` check 3, `docs/testing.md` section 2 |
| E5 | Same gate: "catch markup that asks for a key that does not exist" | Reported `static.js asks for "privacy.list" which is missing` | **Corrected.** The site was right and the check was wrong: array keys are stored flat as `key[i]`, so `hasKey()` now accepts both forms | `tools/check.cjs` helper `hasKey`, checks 4 and 5 |
| E6 | "Now test the real behaviour in a browser, not the files" | `tools/verify.cjs`, 22 cases at that commit driven over the Chrome DevTools protocol against a local server, writing `docs/evidence/verify.json` | **Accepted.** It found five real defects that every static check had missed. The suite is 36 cases now | commit `32bf713`, `docs/evidence/verify.json` |
| E7 | TC-10 asserted that the last station of a line hands you to the next line | The control was disabled and still labelled "Transfers", so the tour ended on a dead button and the line-switch code was unreachable | **Corrected in code**, then the test was corrected too: my first version of the test expected `courses.html` where the correct destination is `experience.html` | commit `8b3f21b`, TC-10 in `docs/testing.md` |
| E8 | privacy.html and 404.html crashed on load with `Cannot read properties of null (reading 'id')` | Both pages still loaded `ride.js` although they have no `data-line`. The include was removed and the module now refuses to start with a console warning | **Corrected.** This is a defect no static check could see, because the file was syntactically perfect | commit `bd996dd` |
| E9 | The accessible name of the theme button was English on a Kazakh page, and ten icon buttons had no name at all | New dictionary keys `ui.themeDay`, `ui.themeNight`, `ui.rideControls`, `ui.entranceAria`, `ui.lineAria`; `title="theme"` and `aria-label="Language"` deleted from the markup; the language group and the theme button rebuild themselves on every `sm:lang` event | **Accepted.** TC-19, TC-25 and TC-21 now guard it | commits `1210f0d`, `5397188` |
| E10 | "A visitor should be able to keep their progress between devices" | Rejected: it needs an account and a server, which contradicts the privacy page and NFR-01. The record stays in localStorage on one device and the page says so | **Rejected** | `docs/design.md` D5, `docs/content-privacy.md` |
| E11 | "Add a counter of visitors, it looks alive" | Rejected: it needs a third party. The requirements document lists it under requirements I removed | **Rejected** | `docs/requirements.md`, removed-requirements section |
| E12 | The strip map scaled a fixed `viewBox="0 0 1000 78"` | At 390 px the station numbers became unreadable specks, so the drawing was changed to measured pixel width with a debounced redraw | **Corrected** | `docs/design.md` D3, TC-13 which asserts `0 0 324 78` at phone width |
| E13 | The suite was green at 25/25 while two pages carried a duplicated `</body></html>` tail | Found by reading `404.html` itself, not by any test: the browser folds the stray markup into the body, so the page had two elements with `id="ticket"` and the id lookup silently took the first. Gate check 11 was written for that class of bug, plus a new TC-26 | **Corrected.** The lesson is recorded in `docs/testing.md`: a green suite is not a proof of structure | `tools/check.cjs` check 11, TC-26 |
| E14 | I looked at the screenshots instead of at the test output | Two defects that 26 green cases could not see: the progress bar inside the ticket strip was filled with the text colour, so on the night palette it read as an unfinished white box, and the depth number in the gauge sat on top of the rail mark | **Corrected.** `--lc` fills the bar now, the gauge gap went from 10 px to 18 px, and both frames were re-shot and re-read | `assets/css/base.css`, `assets/css/home.css`, `docs/evidence/shots/` |
| E15 | The privacy frame showed the same word twice as the title of both columns | Both `<h2>` pointed at `privacy.headings`. The prose column got its own key, and the landing heading was taken off `ui.mapAria`, which is the accessible name of the map and should never have been display copy | **Corrected.** Gate check 12 and TC-27 now guard heading keys and the Kazakh text written into the markup | `tools/check.cjs` check 12, TC-27, `privacy.html`, `index.html`, three locale files |
| E16 | Four review agents sent at 11:55, one per area: requirements, bugs and security, three-language completeness, design from the frames | All four stopped with `fetch failed` in their own transcripts and returned no report | **Corrected as a method, not as code.** No findings were written from memory. The review was re-run as two agents with an explicit budget (15 tool calls, under 400 words, a named file list) and both finished | `docs/ai-evidence-notes.md` section 1, agent transcripts in the evidence pack |
| E17 | "Review these four files against five questions: untrusted text into the DOM, missing element dereference, uncleaned listeners, unhandled fetch failure, secrets" | One High, one Medium, three Low, with file and line for each. The High was real: a locale that cannot be fetched rejected the boot and left the page without its `ready` state | **Accepted.** Four of the findings became code, one was split, one rejected | `assets/js/i18n.js`, `assets/js/ride.js`, `assets/js/static.js`, NFR-11, TC-31, TC-33; the whole evaluation in `docs/ai-evidence-notes.md` section 2 |
| E18 | The same agent inferred that `contact.html` might never translate, and reported two listener leaks | `contact.js` calls `boot()` at line 59 and `i18n.init()` at line 60, so the page was never broken; and with one document per page there is no teardown for a leak to leak across | **Rejected,** both of them, with the reason written down instead of the finding deleted | `docs/ai-evidence-notes.md` rows 2 and 5 |
| E19 | "Audit the traceability table against the two test tools; report only where they disagree" | Nine tag mismatches, five citations weaker than the requirement they claimed to prove, two requirements with no test at all, and one claim that existed only in prose | **Accepted.** Six cases came out of it (TC-28 to TC-32 and a rewritten TC-16), plus `tools/serve.cjs` and gate check 13 | `docs/ai-evidence-notes.md` section 3, `docs/testing.md` sections 2, 3, 7 |
| E20 | I asked the new cases to prove themselves red rather than green | Two of them could not: TC-16 passed with the honeypot disabled because a cooldown returned first, TC-31 passed while a single missing language silently took the whole-release fallback. Pushing further found a defect no reviewer had reported | **Corrected.** TC-33, gate check 14 and NFR-11 came out of this, not out of E17 or E19 | `docs/testing.md` sections 4b and 2, `assets/js/i18n.js`, `assets/css/base.css` |
| E21 | "the site lags a bit, optimize it" | The first response was opinion dressed as work: several CSS rewrites and a comment in `home.css` stating a frames-per-second figure for the lamp layer that had never been measured on anything | **Corrected.** The comment was deleted, and `tools/perf.cjs` was written so that the next claim in this file would be a number from a run instead of an adjective | `tools/perf.cjs`, `docs/testing.md` section 3b, `docs/design.md` D7 |
| E22 | "make it more pleasant so it does not look AI-made, study what gives those sites away; the clouds are crooked too" | The tells were read up and then applied as a list of specific replacements: a brand name repeated in letterspaced capitals on a red bar became a six-colour mosaic, three centred plates in one column became a nameplate standing to one side of the stair mouth, a caption in wide capitals under the escalator became a board on the wall, a grid of soft glowing circles became lamp fittings with a wash under them, and the four clouds were re-timed so that all four are actually in the sky when the page is first painted | **Accepted.** Gate check 15 keeps the patterns out, and the frames in `docs/evidence/shots/` are what the list changed | `tools/check.cjs` check 15, `docs/design.md` D8, `assets/css/home.css` |
| E23 | The descent had been reported here at 86.6 fps and now measured around 20 | Bisected instead of argued: turning the lamp animation off moved it to 26.9, turning the tunnel tint off to 17.9, three repeats of the same build gave 17.7 to 20.4, so the CSS was not the cause. The earlier figure had come from a browser instance whose frame clock was not capped | **Corrected, twice.** The comparison rule is now one instance for both sides, with the previous commit checked out into a worktree. A later instance of the same build reported 240 fps, which proved the cap is a property of the instance and not of the machine, and the caveat is written down where the numbers are | `docs/testing.md` section 3b, `AGENTS.md` |
| E24 | The day-palette gauge labels disappeared on the black tunnel wall | The short CSS answer: write the same depth number onto the gauge every frame and let `color-mix()` follow it. It worked, and it was the slowest change in the whole round | **Corrected.** At four times CPU throttle the descent measured 124 fps without that line and 41 to 64 with it, so the gauge now gets a class that changes once, at twelve metres | `assets/js/home.js`, `assets/css/home.css`, `docs/design.md` D7 |
| E25 | "add a guard so the brand band cannot come back", after the band was deleted from the concourse | A rule in gate 15 matching a word repeated three times, tested by typing `SMESH METRO · SMESH METRO · SMESH METRO` into a copy of the page and watching it go red | **Corrected.** The test proved nothing, because the real markup was never that: `git show HEAD:index.html` line 204 writes the separators as `&#183;`, which the rule could not see, so the guard was blind to the exact defect it was written for. It now decodes entities and splits on separators before it compares tokens, and the control run in `docs/testing.md` section 4c uses the historical line rather than a paraphrase of it | `tools/check.cjs` check 15, `docs/testing.md` section 4c |
| E26 | The frame numbers in `docs/testing.md` section 3b were measurements, but nothing kept them true | Gate 17, which reads the two perf recordings and fails on a p95 above 16.7 ms, on more than two frames past 20 ms, or on more than 300 ms of layout. Along the way it exposed that the size gate counted six repository files that never get uploaded, so it disagreed with `tools/package.cjs` by 18 KB | **Accepted.** Running it against the pre-optimization recording turns it red on `7 frames over 20ms`, and the release size now reads the same figure in both tools (469 KB for 41 files on the tree of that round, 485 KB on the tree this pack ships from) | `tools/check.cjs` checks 10 and 17, `docs/testing.md` sections 3b and 4c, NFR-12 |
| E27 | The appendix said frame 05 and frame 24 were taken at −24 m, and they visibly were not | The picture was the evidence, so the picture was the thing argued about. The answer came from asking the page instead: the tool asked for `scrollTo(0, 4340)` and the document, still growing after load and under `html { scroll-behavior: smooth }`, arrived at scrollY 4090, where the gauge reads −22 m. The caption had been generated from the command line and never from the page, so nothing could have caught it | **Corrected.** `tools/shots.cjs` now walks the page to the bottom and back, scrolls with `behavior: "instant"`, exits non-zero if the pixels it asked for were not reached, and prints the depth the page reports. Every depth in `docs/evidence/frames.md` is now a reading, and the two frames were re-taken | `tools/shots.cjs`, `docs/evidence/frames.md` |

| E28 | "так проведи полную проверку / не которые элементы кривые, не которые анимаций слишком быстрые, не которые кнопки слишком близко к другим, анимация в не которых местах не много кривую / все это перепроверь и почини!" | A pass over every page that measures rather than looks: `tools/measure.cjs` written to print the box, the computed opacity and the overlapping pairs of named selectors at one scroll depth, then the audit, the browser suite, the gate and both perf recordings re-run. Six defects came out of it, all in `docs/testing.md` section 3d | **Accepted.** The escalator panels and handbelts now share the treads' rotation, the caption board left the rail, the wall board and the gauge stopped printing the same word, the phone gauge stopped painting across a sentence, the train chip stopped touching its dot, and the ticket strip stopped covering the first field of the contact form | `assets/css/home.css`, `assets/css/base.css`, `assets/js/home.js`, `assets/js/chrome.js`, `assets/js/ride.js`, `locales/*`, `tools/measure.cjs` |
| E29 | The same pass asked whether the motion still obeys its budget, and the budget said no | The rule itself was the defect. Gate 17 and `tools/perf.cjs` asked for a 95th-percentile frame under 16.7 ms, which is one frame on a 60 Hz panel; the instance had changed clocks between two runs of the same code, and four scenarios went red on a page that had missed nothing (p50 16.7, p95 16.8, worst 17.4, 0 frames over 20 ms, 0 ms of layout). A count of missed frames is the same trap from the other side: at 60 Hz one dropped frame is 33 ms, at 240 Hz five are still under 20 ms. The clock now comes from the run's own idle scenario and every rule is a multiple of it | **Corrected.** Rewritten once before this: the first replacement read each scenario's own median as its clock, which lets a page that is dropping frames define its own budget and pass. Verified against three recordings and one file from git: today green, the committed tree green, the pre-optimization recording red | `tools/perf.cjs`, `tools/check.cjs` check 17, NFR-12, `docs/testing.md` sections 2, 3b, 4c |
| E30 | The perf evidence file was written to `docs/evidence/docs/evidence/` | I passed `--out=docs/evidence/perf-cpu4.json` to a tool that already joins its `--out` onto `docs/evidence`. The stray folder was deleted; the parameter is meant to name a file, not a path | **Corrected.** The two recordings were re-taken with the default names | `tools/perf.cjs` |
| E31 | A zoomed crop of the escalator came back blank four times in a row | `Page.captureScreenshot` with a `clip` was being given document coordinates on a page whose visual viewport had moved, and the tool printed `x: null` in its own confirmation, which I read after the fact instead of before. The crops were abandoned: the computed-style and rect answer was already sufficient, and `measure.cjs` is what came out of the detour | **Corrected by giving up on the wrong tool.** Nothing was concluded from a blank picture | `tools/measure.cjs` |
| E32 | "у тебя на главной странице кнопку очень близко к другой стоит вроде проверь": the buttons on the home page sit very close to another one | Reproduced as three numbers: seven header pills at 8 px, three language chips at 3 px, two round switches at 9 px on a phone. The audit reported zero crowding on that row because its `close` floor was 8 px and the row was built at 8 px, so the threshold equalled the value it was supposed to judge. Raising the floor to 12 px exposed 39 distinct control pairs across ten pages | **Corrected.** Every group re-spaced and re-measured off the painted boxes, the floating ticket strip removed from pages that have nothing to scroll, which cleared the 14 `overlay` pairs the previous run had printed, and the whole row re-checked in three languages at five widths. `tools/gaplens.cjs` was written so a spacing claim in the report traces to pixels instead of to a CSS value | `assets/css/base.css`, `assets/css/ride.css`, `assets/js/chrome.js`, `tools/audit.cjs`, `tools/gaplens.cjs`, `docs/testing.md` section 3e, `docs/design.md` D9, NFR-13 |
| E33 | The new 12 px floor went green, which is exactly what the old one had done | A green column after a fix is not evidence that the column measures anything. So the same page was run against both thresholds on the fixed tree: at 8 px it prints zero, at 14 px it prints 30 pair-reads, which are the nav row and the hero buttons repeated at every depth and palette. The built value is 14, the floor is 12, so the row can now be broken and noticed | **Accepted as method.** The control belongs in the same section as the fix, not in a footnote, because E32 is the second time this project had a rule that could not fail | `docs/testing.md` sections 3e and 4c |
| E34 | The throttled motion recording went red three times after a CSS change that moves boxes and nothing else | Each run blamed the page: descent median 45.8, 41.7, 46 ms against an idle clock of 12.5 ms. I explained it: `RobloxPlayerBeta` was burning a core, and a `git stash` of the two stylesheets went green, so the machine looked proven. Six passes later, with the game quiet, a second Chrome instance launched on its own port reproduced the failure, and the same build read 16.7, 24.9, 29.2, 37.5, 37.6 and 45.8 ms of median frame with hitch shares from 0 to 28 % | **Corrected, and my explanation with it.** The variable was never the process list, it was the refresh rate the instance happened to be given: a scroll-driven page does a fixed amount of work per input event, so a 240 Hz bench on a quarter-speed CPU saturates in a way no visitor's laptop does | `tools/perf.cjs`, `docs/testing.md` section 3b |
| E35 | A budget that fails a page holding sixty frames a second is not a budget | One of the six passes read median 16.7 ms with 216 frames and not one past 50 ms, and the rule called it over budget because that instance's idle clock was 8.3 ms. Clamping the cap to 16.7 ms fixed that case and left the other five red, which is the answer: the throttled cadence is not a property of the page | **Corrected.** The throttled run now enforces only what it measures reliably (layout and style recalculation) and reports its cadence, while the enforced cadence lives in the unthrottled run. The pre-optimization recording still fails the surviving rule on its own numbers, p95 8.4 ms against a 5.3 ms cap, so the demotion cost the gate no teeth | `tools/perf.cjs`, `tools/check.cjs` check 17, NFR-12, `docs/testing.md` sections 2 and 3b, `docs/design.md` D7 |
| E36 | "это штука (M SMESH METRO Уровень улицы) поверх этой штуки (Войти на станцию ↓)": the nameplate is on top of the button | The `close` column had just been re-tuned to 12 px and it printed nothing here, and it was right about what it measures: the pair is a control and an `aria-hidden` plate, and the rule only compared controls with controls. Reading the boxes directly gave the complaint its number: the plate's top edge equalled the bottom edge of the button row, 0 px of air at 1500×950 and at 390×844, in both palettes and all three languages, on a plate that carries the same radius, the same 2 px border and the same shadow as the buttons beside it, which is why it reads as a third one | **Corrected.** `.hero__in .sign` stands 28 px below the row, chosen because 12 px is the floor for a thumb and this is a question for the eye: at or below the row's own 12 px rhythm the plate still belongs to the group. `tools/audit.cjs` gained a `plate` column that measures drawn decoration against real targets, with scenery excluded by area and containers excluded by containment, and it was proved the way E33 demanded: written back to 0 px it prints 6 reads on the landing page, at 28 px it prints nothing over all 104 reads | `assets/css/home.css`, `tools/audit.cjs`, `docs/testing.md` section 3f, `docs/design.md` D10, NFR-13 |
| E37 | "по лестнице спускаюсь слишком быстро, сделай дольше": the descent is a slide, make it a ride | One CSS number, `.descent { height: 460vh -> 680vh }`, plus the arithmetic it invalidated everywhere it had been written down: a metre went from 142 px of scroll to 229 px, the trip from about thirty-three mouse-wheel notches to about fifty-three, the escalator's full-ink plateau from 720 px to 1525 px and the staircase's from 331 px to 916 px. Both moving scenes were rebuilt while I was there: the staircase gained two lit stairwell walls and a landing that carries the light, the escalator hall gained converging walls, receding ceiling fittings and softer treads | **Accepted, and it exposed two stale instruments.** `tools/audit.cjs` and `tools/frames.sh` both held copied pixel depths from the 460 vh descent. The audit's phone read at a desktop pixel number landed past the concourse into the departures board and printed `close 28, plate 4, overlay 6` against scenery; the stops are now fractions of the travel the page reports for itself, which cannot go stale when the design does | `assets/css/home.css`, `index.html`, `assets/js/home.js`, `tools/audit.cjs`, `tools/frames.sh`, `docs/evidence/frames.md`, `docs/testing.md` section 3g |
| E38 | The escalator walls were turned with `rotateY(calc(-26deg + var(--p) * 8deg))` and the frame showed walls that did not move | First instinct was a stale build, then a specificity problem. Neither: a CDP probe that printed the computed `--p` of each node answered 0.6258 on the carrier and 0 on the wall, because `base.css` registers `--p` with `inherits: false` on purpose, so a scroll value used on a descendant is not overridden and not late, it is silently the initial value. The angle the browser produced, 17.7 degrees, was the static rule's 26 minus a term that never existed | **Corrected, and the rule written down where the next feature will read it.** Scroll-driven values belong on the ten carrier nodes and nowhere else; the walls are static angles again and the hall reads as a hall because of what was added around them. `AGENTS.md` gained the convention, with the reason and the probe that found it | `assets/css/base.css`, `assets/css/home.css`, `AGENTS.md`, `docs/testing.md` section 3g |
| E39 | The same page, measured an hour after it passed, failed its own motion budget twice over: `p95 8.3ms above the 5.3ms cap` and `1900ms of recalculation above 1500` | The page had not got slower. The descent scenario said "cover the whole travel in four seconds", so a 61 percent longer travel became 1378 px a second, about fourteen wheel notches every second, and the ceilings on layout and recalculation were totals from an era when every sample ran four seconds | **Corrected.** The scenario is now timed at a fixed 900 px a second and lets the trip take 5.8 seconds, and the two work ceilings are the same calibration stated as a rate, 75 ms and 375 ms per sampled second, implemented identically in `tools/perf.cjs` and in gate 17 of `tools/check.cjs`. Six consecutive runs of the shipped tree then read p95 4.3 to 4.5 ms, which is why the number in the report is quoted with its spread: an earlier bisect of the masks had returned 8.2 and 5.2 for identical CSS, and a single p95 from one run proved not to be a measurement | `tools/perf.cjs`, `tools/check.cjs`, `docs/evidence/perf.json`, `docs/evidence/perf-cpu4.json`, `docs/testing.md` sections 2, 3b and 3g |

| E40 | "continue": the last thing outstanding was proof that `build/02_Source.zip` is usable rather than merely present, so the archive was extracted and the suite run from inside it | The extracted tree answered `29/35` with six failures, four of them ride cases and two of them descent cases, against a repository that had reported 35/35 twenty minutes earlier. The tree was not the variable. `tools/verify.cjs` chose a Chrome tab by the rule "a tab on this base URL, otherwise any tab", and a screenshot helper had spent that interval navigating the site tab into `build/01_Report.pdf`. The suite ran inside the PDF viewer: the six cases that need a real page failed, and the twenty-nine that assert text found the text of a document about the site | **Corrected.** The fallback is gone rather than narrowed, so the runner attaches only to a site tab, opens one when there is none, and exits instead of guessing. The guard was tested by recreating the trap: with the only site tab sent to the report PDF again, the hardened runner opened its own tab and read 35/35, where the line of code it replaced read 29/35. `AGENTS.md` now carries the rule, because this is the E27 shape again, a tool printing a confident number about something it was not looking at | `tools/verify.cjs`, `AGENTS.md`, `docs/testing.md` section 1, `docs/evidence/verify.json` |

| E41 | "а почему именно это место с метро лагает капец? зависает" and "не понимаю что лаг вызывает": the complaint names one place on one page, so the answer has to be about that place | The first answer given was a mechanism, not a measurement: layers being promoted and demoted as their `will-change` and opacity change, each crossing paying a rasterisation burst. It was plausible, it explained the symptom, and it had never been observed. So the instrument was written before the claim was repeated: `build/promote.cjs` records frames against the exact frames in which each carrier crosses into or out of a promoted state, on his resolution, in the GPU instance. Nothing happened at any of those crossings. The worst frame in the run was 16.7 ms | **Withdrawn, and replaced by the measured cause.** The freeze is paint, not code: the same page at the same input runs 8.2 ms a frame with the GPU rasterising and 62 to 96 ms with the CPU, while the browser charges the slow run 1.2 ms a second of layout and 4 ms of style, and hiding the section while the script runs untouched takes a frame from 70.8 ms to 4.2 ms. Recorded in `docs/testing.md` section 3h | `build/promote.cjs`, `build/ablate.cjs`, `docs/evidence/lag-G-panel-final.json`, `docs/evidence/lag-E-nogpu.json`, `docs/evidence/lag-H-nogpu-final.json`, `docs/testing.md` section 3h |

| E42 | The visibility gate was written to stop invisible loops, and the counter meant to prove it worked said nothing | `document.getAnimations()` reports 19 running animations on the paused build and 19 on the unpaused one, because that call counts animations that are paused. For two hours that number was the evidence that the gate "changed nothing". Asking the browser the actual question, `playState` per animation and computed opacity per scene, found that the pause rule had been dead CSS since the day it was added: every loop on the page is declared with the `animation` shorthand, which resets `animation-play-state` to `running`, and those declarations sit below the rule at the same specificity | **Corrected.** One universal rule with `!important`, and the probe in `build/paywall.cjs` now distinguishes it from four lookalikes: only the `!important` forms report `paused`, and the ones that only match without pausing are the expensive ones, 57 and 66 ms of style recalculation over 240 frames against 32 ms for having no rule at all | `assets/css/home.css`, `build/gatecheck.cjs`, `build/paywall.cjs`, `docs/testing.md` section 3h |

| E43 | The gate, once it finally worked, made a scene refuse to leave | A carrier that only receives a write while it is inside its window keeps whatever `--p` it was last given when a scroll jump skips the window over it, which is what an anchor link, a resize or a returning tab does. `build/gatecheck.cjs` measured the staircase sitting at opacity 0.32 on top of the escalator hall for the rest of the descent | **Corrected.** Each carrier now gets one final write on the way out of its window, and the same probe reads `0.00` with the class set at every depth past the staircase. The fault was mine, introduced by the optimization, and it is the second time in this project that a fix needed a guard before it was called a fix | `assets/js/home.js`, `build/gatecheck.cjs`, `docs/testing.md` section 3h |

| E44 | A forced layout of 79 ms inside the boot script looked like the load hitch, so it was deferred | Three builds of the same read, same window, three runs each. Read in the boot task: 88.8, 85.4 and 69.1 ms of blocking script, 83.5, 82.9 and 66.5 ms of it forced layout; 170, 152 and 127 ms blocked in total. Read one animation frame later: the same 165 ms total with 79.2 and 73.9 ms still forced, because an animation frame runs before the browser's own layout pass. Not read at all: 0 to 7 ms of script, 76 to 83 ms of the browser's own style and layout, 135, 158 and 189 ms blocked | **Corrected, in the direction of less claimed.** The total did not move, so the change is not a speed-up and is not written as one. The read stays removed because measuring a section nobody can see yet is wrong, and the ~80 ms that is left is the landing page's first layout and paint, which is item 24 of the backlog rather than a fix in this file. The companion experiment, also removing the ticket strip's `scrollHeight` read, moved nothing (130 to 273 ms) and was reverted | `assets/js/home.js`, `build/boot.cjs`, `docs/testing.md` section 3h, `docs/backlog.md` item 24 |

| E45 | The cleanest possible experiment, "switch the JavaScript off and see if it still lags", produced 0.0 fps | `Emulation.setScriptExecutionDisabled` also stops the injected `requestAnimationFrame` counter from rescheduling itself, and Chrome's own `FrameCount` metric never advanced in that build, so there was no clock left to read. The number could not be told apart from "the compositor produced nothing" | **Kept as a dead end rather than deleted.** `build/nojs.cjs` carries its own refutation on its first lines, and the conclusion it was written to support is carried instead by two cases that leave the page's script untouched and differ only in what gets painted: 4.2 ms with the section hidden, 70.8 ms with no writes at all | `build/nojs.cjs`, `build/ablate.cjs`, `docs/testing.md` section 3h |
| E46 | "the cursor blinks between the ordinary state and the pressed-button state when I hover a line on the map", with a screenshot of the map | `build/cursorflicker.cjs` moved a browser-level pointer and read `document.elementFromPoint` and the computed `cursor` at that exact point: at 8 of 78 probes the station card was painted under the pointer, and there the cursor came back `[auto|pointer]` over four one-pixel moves. The cause was a coordinate space. The card lives in `.map-wrap`, whose top sits 98 px above the SVG drawing it is placed against, so every card landed on the cursor, and a card that is a pointer target takes the hover off the station that called it, which hides it, which gives the hover back. Fixed by passing the pointer to the placement, choosing among four sides that keep 10 px clear of it, and making the card a caption that is transparent to the pointer. The follow-up matters more than the fix: `tools/perf.cjs` drove its map scenario with `mouseover` while the card is bound to `mouseenter`, which a synthetic `mouseover` neither bubbles nor produces, so that scenario had never opened the card it claimed to measure. With the drive corrected the same scenario went over the layout budget, and the answer was to write all 26 cards once at page build and change which one is visible instead of rewriting words into one | **Corrected.** A person reported a symptom, the measurement named the cause, and the guard (TC-36) asserts the mechanism rather than the blink: red on the pre-fix tree with 26 of 26 boxes over the pointer and 70 of 676 dot hit-tests landing elsewhere, green now. The scenario that had been measuring nothing is the E27 shape again, a tool printing a confident number about something it was not looking at | `assets/js/home.js`, `assets/js/map.js`, `assets/css/home.css`, TC-36, `docs/testing.md` section 3i, `build/cursorflicker.cjs`, `build/cardcost.cjs`, `build/cardchurn.cjs`, `docs/evidence/perf.json`, `docs/evidence/perf-cpu4.json` |

That is forty-six exchanges, and the table's own verdict column is what the count is taken
from: eleven accepted, twenty-nine corrected after the assistant was wrong or the code proved
the assumption wrong, four rejected outright, one withdrawn and replaced by a different guard
(E41) and one kept as a dead end rather than deleted (E45). Four of them (E16 to
E19) came from agents I delegated the reading to, and E16 is the round where four of those
agents returned nothing at all. E21, E24, E25, E27, E29, E31, E32, E34, E35, E36, E37, E38,
E39, E40, E41, E42, E43, E44, E45 and E46 are the twenty where the assistant's own number, its own
test, its own caption, its own mechanism or its own tool turned out to
be the thing that needed fixing: a figure that had never been measured, an optimization that
was a regression, a guard written against a paraphrase of the defect instead of the defect, a
caption that came from the command that took the picture rather than from the picture, a
budget that measured my monitor instead of my page, a lens that returned nothing and was
nearly believed anyway, a spacing threshold set to the exact distance the layout used, a red
run I explained by a process I had not ruled out, the explanation's own successor rule, a
spacing rule that only compared controls and reported a clean sheet over a plate leaning on a
button, two instruments that had quietly memorised a design number, a custom property that
resolves to zero on a descendant without telling anybody, a motion test that scrolled the
page faster than anybody scrolls it, a browser suite that ran in whichever tab happened to
be on top, a cause invented before it was observed, a counter that cannot see the thing it was
measuring, a freeze my own gate introduced, a fix that turned out to move money between
columns, an experiment whose instrument was the thing it blocked, and a perf scenario that had
never once opened the card it was measuring.

Four of those twenty are the same mistake wearing different clothes, and it is worth naming
once instead of four times: **a rule that cannot fail.** A frame budget written as 16.7 ms
(E29), a crowding floor written as the distance the header happened to use (E32), a brand-band
guard written against a paraphrase of the markup rather than the markup (E25), and a crowding
floor whose scope was the class of element that was not in the complaint (E36). Each was green,
each was believed, and each was only tested by asking it to catch something it had already
decided to excuse. E34 is the mirror image, and the reason this file records it at length: a
rule that cannot pass, red on a page that was holding sixty frames a second, which is what a
threshold looks like when it has quietly started to measure the bench instead of the subject.
E39 is the same shape two days later and twice over: the descent got longer, so a scenario
that promised "the whole trip in four seconds" began scrolling it at fourteen wheel notches a
second, and a ceiling written as a total turned out to be a ceiling on a four-second sample.
Neither was the page, and both were only visible because the numbers were re-measured rather
than retyped. E40 is the same shape a third time and cheaper to fall into than either: a
browser suite that picks "any tab" when it cannot find its own tab measures whichever document
Chrome happens to be showing, and it measures it with the same confidence, in the same format,
on the same line of output as the run that was real.

## 4. What the AI did badly, in its own defence report

- It wrote checks that were confident and wrong. Two of the gates that existed at the time
  produced false failures (365 untranslated strings, a phantom missing key). A tool that
  cries wolf gets switched off, so both were fixed rather than muted.
- It wrote tests that were wrong about my own intent: TC-10 expected the wrong destination
  page, and an early probe assumed a keydown target is always an element with `matches`,
  which is not true of `document`.
- It wrote tests that passed for the wrong reason. TC-16 asserted a symptom of the submit
  cooldown instead of the honeypot, and TC-31 asserted key names that its own fallback also
  hid. Neither would have been caught by running them; both were caught by breaking the code
  on purpose and watching to see whether the case noticed.
- Four of the six review agents I delegated came back with `fetch failed` and no report. The
  transcripts show it, and nothing was written into this file on their behalf.
- It wrote a comment that described a boot sequence the code no longer had, and a reviewer
  reasoned from that comment to a page it claimed never translated. A stale comment is a
  defect, and it is still not evidence.
- It left a duplicated HTML tail in two files and the whole test suite passed over it.
  Structure needs a reader, not only a runner.
- It wrote a guard against the defect as it remembered it. The brand band it was meant to
  forbid is written in the markup with `&#183;` entities, and the rule matched a literal dot,
  so the control run passed while the real case was invisible. Recording the historical line
  into the control table is what found it (E25).
- It wrote a rule about its own monitor and called it a budget. Gate 17 asked for a
  95th-percentile frame under 16.7 ms for the whole project, which is one frame at 60 Hz, so
  it failed four scenarios on a page that had missed nothing (E29). The replacement I wrote
  first was also wrong: it read each scenario's own median as its clock, which lets a page
  that is dropping frames set its own budget and pass. Both versions were checked against
  three recordings before the rule was believed.
- It explained a measurement instead of testing the explanation. Three red throttled runs were
  attributed to a game using a core, and the attribution survived a `git stash` that made the
  next run green. It took six more passes, a second browser instance on a second port, and a
  pass that was red while holding exactly 60 fps to find out that the story had been a
  comfortable one rather than a checked one (E34), and the rule was then rewritten around what
  the two runs can actually decide (E35).
- Its geometry columns were green while the escalator looked crooked. Nothing in
  `close`, `out`, `small` or `clipped` asks whether two boxes that do not overlap were meant
  to be one object, so the complaint that produced this round could only be answered by
  writing a new lens and looking at the picture (E28, `docs/testing.md` section 3d).
- It set a spacing floor to the distance the layout already used. `close` asked for 8 px of
  air and the header was built at 8 px, so the audit reported a clean page while the row was
  one visual object, and it did that on every run until the complaint came from a person
  looking at the screen (E32). The floor is now 12 px against a built value of 14, and both
  thresholds were run again on the fixed tree so the new green means something (E33).
- It then wrote that rule about controls and never asked what else the eye compares them to.
  The next crowding complaint was a decorative nameplate standing on the bottom edge of the
  enter button, and every column stayed green because a plate is not a control: the tool was
  correct about its scope and blind about the page. `plate` now measures ink rather than
  roles, and the fix was sized for the eye rather than for the threshold, 28 px where the floor
  is 12, because at the row's own rhythm the plate still reads as part of the row (E36,
  `docs/testing.md` section 3f).
- It wrote an evidence file into `docs/evidence/docs/evidence/` by passing a path to a
  parameter that wants a file name, and the tool printed the doubled path at the end as if
  that were the normal result (E30).
- It attached its browser suite to whichever Chrome tab was on top and reported `29/35` from
  inside a PDF of its own report, in the same format and with the same confidence as the run
  that was looking at the site. The number looked like a regression in the code, and the code
  had not changed (E40).
- It spent four blank screenshots on a crop that printed `x: null` in its own confirmation
  before admitting the crop was the wrong tool (E31). The measured answer was already
  available and was what the fix actually used.
- It cannot decide what is true about me. Every factual claim about the Mastercard
  competition, ORTAQ 2026, the projects and the courses came from my own notes, and the
  rule the assistant worked under was: if a claim cannot be checked in my repositories or
  in `docs/`, it does not go on the site.

## 5. Who did what

| Work | Assistant | Me |
|------|-----------|----|
| Concept and visual system | Proposed, and wrote the CSS | Chose the metro idea from the brief, picked the colours, rejected the parts that looked busy |
| Requirements, stories, backlog | Drafted and structured | Read them, corrected what was not true about my own history |
| HTML, CSS, JavaScript | Wrote all of it | Reviewed in a browser at 1440 px and 390 px, ran every page |
| Quality gate and browser suite | Wrote both, ran both | Read the failures, judged which ones were real |
| Review of the finished source | Four agents returned nothing, two returned findings with file and line | Verified each one myself, accepted fourteen, rejected the two listener leaks and the inferred contact bug, then broke the code on purpose to check the new guards could actually fail |
| Kazakh and Russian copy | Drafted from the dictionaries | Has to be proofread by a native reader before submission, still open |
| Deployment to free hosting | Scripted the upload order | Logs into the panel and solves the captcha, because that is mine to do |
| The manual partner test | Wrote the sheet | Must actually run it with a person |
| These documents | Wrote them | Owns them, and the reflection in the report |

## 6. Disclosure

Tool: **Qoder Desktop**. The model names the log actually carries are routing labels, not
vendor names: the main session records `auto`, `qfmodel` and `efficient` across its 9050
assistant turns, and all six review agents I delegated ran on the tier the log labels
`efficient`. That is everything the transcript can be read for; I will not attach a vendor
model name to it that the file does not contain.

An AI assistant (Qoder Desktop) generated the code and the first drafts of the documents
in this repository during the build, and the fact is stated on the site itself in
`privacy.html` and in `README.md`. No conversation was invented for this report, no
transcript was reconstructed from memory and then presented as verbatim, and no claim about
the site's quality is written here without a command behind it that produced a number.
When a delegated agent returned nothing, this file says so rather than filling the gap.
