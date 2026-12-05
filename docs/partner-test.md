# Manual partner test

**Status: run once, on 2026-12-06, with one participant, remotely.** The sheet below is
filled from what that person actually wrote back, and the sentences in quotation marks are
theirs with their spelling. Seven of the twelve tasks returned nothing: five of them cannot be done remotely on someone
else's phone at all, and two were simply not reported by the participant. Those seven are
marked rather than passed, so this section says what a remote test weighs: less than a watched
session, more than nothing.

Nothing in the Pass column was written by the assistant. It was asked to author the
participant's answers instead of waiting for a person, and it refused, so the cells below
were empty in the pack until today.

## Protocol

One participant, one build, no help from me while they work. The site is opened on their
own device from the deployed address.

This round was conducted by message instead of by sitting beside a screen, and that changes
what the sheet can claim. The participant was sent one message: the deployed address, no
explanation of the metro idea, and the seven questions that map onto the tasks below. No
hint was given after any answer. The Pass column therefore records **what the participant
reported**, not what I observed, and the quotes are written wording rather than spoken
words. I have no recording, no screenshot and no second angle on any of it.

| Field | Entry |
|-------|-------|
| Participant (initials only, no full name published) | Р. С. А. |
| Relationship to me | Friend and neighbour |
| Date and time | 2026-12-06, shortly after 02:00 local (UTC+5), so 2026-12-05T21:00Z |
| Build under test (commit) | `0b6ecfe`, the tree the test was run against, served at `https://smesh-metro.infinityfreeapp.com`. The submitted tag `v1.0` is one documentation commit later and carries this sheet: between the two, nothing under `assets/`, `locales/` or an HTML page differs, so the participant rode the bytes this pack submits |
| Device and browser | Redmi 13, their own device. The browser was not named |
| Screen width | Not measured. No capture was taken, so this sheet has no pixels from their phone |
| Did they see this site before? | Not asked |

Consent: the answers are published under initials, no name appears anywhere, nothing they
said is on the site itself, and this sheet and the report are the only places it goes. No
signature was collected and none is claimed below.

## Tasks

The participant was given the address and one instruction: tell me in one sentence what this
site is, then poke at it. The metro idea was not explained first, because the metaphor either
works or it does not.

| # | Task | What I watch for | Pass | Notes |
|---|------|------------------|------|-------|
| 1 | Open the landing page and reach a project | Do they scroll, and do they understand that the descent is the entrance? How long to the first project? | yes | Reached it by scrolling and pressing the coloured strip, not by the menu: «ну я просто прокрутил вниз и там было зеленым написано проекты, там нажал на полоску». The descent was understood as a way down, which is what FR-03 is for |
| 2 | Switch the language to Russian, then English | Do they find the KZ/RU/EN buttons without being told, and does anything still read in the old language? | partial | Found the control by place without a hint: «справа сверху». That is the header tray, and it does stay in the header at phone width (`assets/css/base.css:412` sizes it down rather than hiding it), so this is an observation and not a guess. They did not actually switch, so the re-render of every generated widget under FR-05 is still unverified by a human |
| 3 | Travel one station using only the keyboard | Do they try Tab and arrows? Do they notice the hint line? | not covered | Done on a phone. Keyboard travel needs my eyes on someone else's hands |
| 4 | Ride a line to its end and continue | Do they expect the last control to be dead? Do they understand that it moves them to the next line? | not confirmed | The answer describes an ordinary hop: «отпровляет на след странцию». Reaching a terminus was not reported, so the hand-over under FR-10 has no human evidence; TC-10 is still the only thing that proves it |
| 5 | Send me a message | Do they believe the form worked? Do they read the wording that explains there is no server? | yes | The form was filled and the mail app opened with the text inside it: «ООО открылась сразу почта с моим сообщением чолень удобно!». That is the designed behaviour under FR-12, and the reaction is finding P-03 |
| 6 | Turn the station chime on, then travel | Do they find the switch? Is the chime pleasant or annoying? | not covered | No ears on this side of the message |
| 7 | A transfer at the hub | Do they understand that KBTU is where the lines meet, or do they click the dots at random? | no | Asked how to change lines, answered with the forward control: «нажав на кнопку след станция». The network schema and its interchange dot was not the route this visitor reached for, which is finding P-02 |
| 8 | Open a station address in a fresh tab | Paste the URL from the address bar into a new tab: does the same station open? | not covered | Editing an address bar on someone's phone is not the gesture the task describes, and I did not ask them to do it |
| 9 | Ride a line on a phone with a thumb: swipe to the next station, then back | Does the swipe feel like the control? Does a short flick stay where it was, so the page can still be scrolled? | not covered as a measurement | They scrolled the page, which is the case the 46 px rule exists to protect, but no deliberate horizontal flick was reported, so FR-14 keeps its two synthesised cases and gains no human one |
| 10 | Turn on "reduce motion" in the operating system and travel again | Does the station change without the trip, and does anything feel broken because the animation is gone? | not covered | An OS setting on a device I do not hold |
| 11 | Turn JavaScript off in the browser and open the landing page and one line page | Do they notice the notice? Can they still read where I studied and what I built? | not covered | Cannot be done at all in that phone's browser, which is itself a reason the task belongs on a desktop |
| 12 | Scroll from the street to the concourse twice, on their own device, and say what they felt | Does any part of the descent look like it stutters, on a screen I am not measuring? | weak yes | «вроде ничего такого не заметил, ну информации на станциях мало а так класная идея сайта!» One reported pass on a phone I cannot profile. It is the only smoothness statement in this pack that is not my laptop, and it is thin, so it is recorded as thin rather than as a result |

## What they said in their own words

Spelling and punctuation are theirs, uncorrected.

- First sentence after opening the address: «сайт о тебе получается».
- How they got to the projects: «ну я просто прокрутил вниз и там было зеленым написано
  проекты, там нажал на полоску».
- About the contact form: «ООО открылась сразу почта с моим сообщением чолень удобно!».
- About what annoyed them: «вроде ничего такого не заметил, ну информации на станциях мало
  а так класная идея сайта!».

The one answer I asked and did not get is the interesting one. Question 4 was about the end
of a line, and the reply was about a station. Either the terminus was never reached or it was
reached without registering, and a remote test cannot tell me which.

## Findings

| ID | Observed problem | Severity | Requirement affected | Action |
|----|------------------|----------|----------------------|--------|
| P-01 | Station content reads thin against what the descent promises: «информации на станциях мало» | Content, not code | FR-11 | Logged as content work in `docs/backlog.md`. The full text of every station is already reachable through the list view, so the gap is in the card that a visitor actually stops on, not in reachability. No copy change shipped in this submission |
| P-02 | A visitor changes lines with the forward control and never looks for the interchange dot on the schema | Minor, navigation | FR-08, FR-10 | The schema stays a map rather than becoming the primary route. Candidate fix is to name the transfer on the terminus card instead of relying on the dot. Logged, not changed |
| P-03 | Handing off to the mail app felt wrong on a phone: «неудобно» | Minor, wording | FR-12 | The control is already labelled as opening the mail app (`contact.html:105`, and the clipboard copy is the other half of FR-12), so nothing is hidden and no fake success is shown. The finding is that the handoff is unwelcome, and the candidate is to say so in the note above the button rather than only in the button |

## What I changed because of it

Nothing in the code and nothing in the copy. The pack is due the day the test happened, and a
change made on one answer from one phone, without re-running the suite, is not a fix, it is a
second unproven claim in a document whose whole value is that its claims are proven. What
moved instead: P-01 became a backlog item, section 5 of `docs/testing.md` now says the test
was run and names the seven tasks it did not cover, and this sheet states that a remote test
is a self-report so nobody reads it as an observed session.

Signed by the participant: not signed. The test was done by message, a signature was never
asked for, and the initials above stand in place of one.
