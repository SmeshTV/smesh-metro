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
| E6 | "Now test the real behaviour in a browser, not the files" | `tools/verify.cjs`, 22 cases at that commit driven over the Chrome DevTools protocol against a local server, writing `docs/evidence/verify.json` | **Accepted.** It found five real defects that every static check had missed. The suite is 33 cases now | commit `32bf713`, `docs/evidence/verify.json` |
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

That is twenty exchanges: six accepted, ten corrected after the assistant was wrong or the
code proved the assumption wrong, four rejected outright. Four of them (E16 to E19) came from
agents I delegated the reading to, and E16 is the round where four of those agents returned
nothing at all.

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
