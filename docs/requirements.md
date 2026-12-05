# Requirements

Software Engineering, TSIS #01. Arman Nurmakhanbetov, KBTU.
Written before the code was finished, then corrected four times: twice when the
build proved some of them wrong, once when two review agents read the finished
source and found requirements the code had grown but the list had not, and once at
the end, when the complaint "the site lags" was turned into a measurement and
became NFR-12. Every
requirement carries a priority and the test case in `docs/testing.md` that proves
it, so nothing here is a wish without a check.

Priority scale: **M** must, **S** should, **C** could.

## Functional requirements

| ID | Priority | Requirement | Proof |
|----|----------|-------------|-------|
| FR-01 | M | The site presents the six lines and their twenty-six stations as one navigable network, reachable from every page. | TC-01, TC-06 |
| FR-02 | M | Each line opens as its own page holding a strip map, a station card and an announcement strip. | TC-06, TC-20 |
| FR-03 | M | The landing page moves the visitor from street level down to the concourse while scrolling, with a depth gauge that names the current stage. | TC-02 |
| FR-04 | S | A departures board on the landing page lists every line with its station count and its terminus. | TC-03 |
| FR-05 | M | The interface language can be switched between Kazakh, Russian and English at any moment, and the whole interface, including generated widgets, changes. | TC-04, TC-25, TC-30 |
| FR-06 | M | The site remembers the visitor's own state locally: language, theme, ridden stations, sound switch. Nothing is sent to a server. | TC-05, TC-12, TC-22 |
| FR-07 | M | Travelling between two stations plays a sequence: doors close, the tunnel moves, the card is replaced, doors open. | TC-07, TC-14 |
| FR-08 | S | Every station on the strip map is clickable and reachable from the keyboard as a button. | TC-08, TC-29 |
| FR-09 | M | Each station has a stable address of the form `page.html#L3-04` that opens that station for the next visitor. | TC-09 |
| FR-10 | S | At the terminus the forward control carries the visitor to the next line instead of ending disabled. | TC-10 |
| FR-11 | M | A list view shows all stations of a line with their full text, so the content is reachable without the animation. | TC-11 |
| FR-12 | M | The contact form validates name, e-mail and message in the current language, refuses a hidden bot field, and produces a `mailto:` plus a clipboard copy instead of a fake success. | TC-15, TC-16 |
| FR-13 | M | A missing address returns the site's own 404 page, which offers the way back into the network. | TC-18, TC-26, TC-32 |
| FR-14 | S | On a touch device a horizontal swipe of more than 46 px moves exactly one station; a smaller gesture is ignored so vertical scrolling stays normal. | TC-23, TC-24 |
| FR-15 | M | A privacy page states what the site stores, what it never publishes, and that an AI assistant was used. | TC-17, TC-27 |
| FR-16 | C | An optional station chime can be switched on; it is off by default. | TC-28 |

## Non-functional requirements

| ID | Priority | Requirement | Proof |
|----|----------|-------------|-------|
| NFR-01 | M | No dependency, no build step and no runtime request leaves the host: fonts are self-hosted subsets, all artwork is inline SVG. | check.cjs #1 and #8, TC-01 |
| NFR-02 | M | The whole site stays below 2 MB and uploads as plain files. Measured: 485 KB in 41 files. | check.cjs #10 |
| NFR-03 | M | Usable from 320 px up: the header never overflows and the page never scrolls sideways. | TC-13 |
| NFR-04 | S | Both themes are readable, and colour alone never carries the only meaning of a control. | TC-05, manual review |
| NFR-05 | M | `prefers-reduced-motion` is honoured: the descent and the ride deliver the same content without travelling. | TC-02 (control), TC-14 |
| NFR-06 | M | All three dictionaries are complete and equal. No key name, empty string or leftover English sentence may appear on screen. | check.cjs #2-#5, TC-04, TC-17, TC-21, TC-22 |
| NFR-07 | M | Everything a mouse can do, a keyboard can do: Tab between controls, arrows to travel, Home and End for the ends of a line, Escape to close the menu. | TC-07, TC-10, TC-12, TC-19, TC-29 |
| NFR-08 | M | No third-party personal data and no private data of mine is published: no student ID, no grades, no phone number, no chat screenshots. | check.cjs #9, TC-20 |
| NFR-09 | S | Accessible names exist for every control and landmark, and change with the language. | TC-19, TC-25 |
| NFR-10 | C | Without JavaScript the pages still identify themselves and say what is missing; the interactive map is not available. | check.cjs #13, #14, TC-33 |
| NFR-11 | M | A dictionary that cannot be read never puts a key name in front of a visitor: one missing language keeps the language already on screen, and a release with no readable language file at all keeps the words written into its own markup and says what is unavailable. | TC-31, TC-33 |
| NFR-12 | M | The animation is measured, not admired: on an unthrottled run every scenario's frame stays within a quarter of the machine's own idle frame period at the 95th percentile and no frame passes 50 ms, which is twenty frames a second whatever the display can do; under 75 ms of layout and under 375 ms of style recalculation per sampled second in either run, and nothing animates a layout property. The four-times-throttled run states its cadence instead of being judged by it, because nine passes of one build spread from 16.7 to 45.8 ms of median frame with the refresh rate the instance happened to get, and the worst of them was reproduced on a page whose work had not changed; two later passes read 8.4 and 8.3 ms of median, and the twelfth read 29.1 ms in the same Chrome instance eleven minutes after the 8.3, which is the strongest form of the same argument. What the evidence says a visitor feels is the unthrottled run: a 4.2 ms median descent frame, one of its 1352 frames past 20 ms, at 20.8 ms, and none past 50 ms, on a machine four times slower than the one being tested. The same descent on an instance with no GPU at all runs 62 to 96 ms a frame while charging 1.2 ms a second of layout and 4 ms of style, which is why this requirement is written against a named run rather than against a promise: `docs/testing.md` section 3h. | check.cjs #16 and #17, `docs/evidence/perf.json`, `docs/evidence/perf-cpu4.json`, `docs/evidence/perf-nogpu-final.json`, partner test step 12 |
| NFR-13 | S | No two controls sit closer than 12 px of clear air, measured between the ink of their boxes rather than their layout boxes. A segmented control counts as one control, and a floating layer may not lie on a control that belongs to the page. A decorative plate that draws its own border counts as a control for this purpose, because a rounded bordered box touching a button is read as a button. | `tools/audit.cjs` `close`, `overlay` and `plate` columns, appendix frames 30 and 31 |

## Requirements I removed while building

- **A counter of visitors.** It needs a server or a third party, which contradicts
  NFR-01 and the privacy page.
- **Sending the contact form from the site.** The free hosting plan does not allow
  mail, and a form that pretends to send is worse than an honest `mailto:`.
- **An animated train that moves on the map continuously during the ride.** It
  looked good for ten seconds and cost the frame budget on a phone. The strip map
  keeps one ambient train on the landing page only.
- **A seventh line for hobbies.** Six lines already cover the story and the map got
  unreadable when a seventh was tried.

## Constraints that shaped the requirements

The coursework is graded on the site being public on free hosting, complete in
Kazakh, Russian and English, and explainable line by line. The site also has to be
mine in content: no template portfolio text. That is why the requirements are about
navigation, language and honesty rather than about a dashboard or a login.
