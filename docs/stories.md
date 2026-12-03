# User stories

Written in the Given / When / Then form because each one has to be checkable. The
column at the end says how the story was actually verified: `TC-` is a case in
`tools/verify.cjs`, `check` is a case in `tools/check.cjs`, `manual` means a person
did it, which is recorded in `docs/testing.md`.

---

### US-01 - a visitor arrives (FR-01, FR-03)

**Given** I open the site for the first time on a laptop
**When** the landing page has loaded
**Then** I see a street-level station sign with my name, the language and theme
controls work, and the page below the fold is reachable by scrolling.

Verified: TC-01, manual first impression.

---

### US-02 - a visitor goes down into the network (FR-03)

**Given** I am on the landing page at the top
**When** I scroll to the bottom of the descent section
**Then** the depth gauge moves from `-0 m` to `-24 m`, the stage name changes from
street to concourse, and the network map appears at the end of the trip.

Verified: TC-02.

---

### US-03 - a visitor chooses a line (FR-04)

**Given** I am standing on the concourse of the landing page
**When** I look at the departures board
**Then** I see all six lines, each with its number of stations and its terminus,
and clicking a row opens that line.

Verified: TC-03, TC-06.

---

### US-04 - a visitor rides a line (FR-07, FR-08, FR-14)

**Given** I am on a line page at station one
**When** I press the right arrow, or click a station on the strip map, or swipe left
on a phone
**Then** the doors close, the tunnel moves, and I arrive at the next station with a
new announcement, while a swipe shorter than the threshold does nothing.

Verified: TC-07, TC-08, TC-23, TC-24.

---

### US-05 - a visitor shares one station (FR-09)

**Given** I am reading about a project at station `L3-04`
**When** I copy the address from the browser and open it in another window
**Then** the page opens directly at that station, not at the start of the line.

Verified: TC-09. Documented exception: the hosting challenge on a cold first visit
strips the fragment, see `docs/deployment.md`.

---

### US-06 - a visitor without a mouse (FR-08, NFR-07)

**Given** I navigate with a keyboard only
**When** I press Tab on a line page
**Then** the language buttons, theme, sound, both ride buttons, the list button and
every station on the strip map receive focus in a visible order, and Escape closes
the mobile menu.

Verified: TC-19, manual keyboard walk.

---

### US-07 - a visitor who cannot watch animation (FR-11, NFR-05)

**Given** my system asks for reduced motion
**When** I press the right arrow on a line page
**Then** the station changes immediately, with no door animation, and the same
content is shown.

Verified: TC-14.

---

### US-08 - a Kazakh, Russian or English visitor (FR-05, NFR-06)

**Given** I read Kazakh
**When** I switch the language button at any moment
**Then** the header, the map, the departures board, the station cards, the ticket
strip, the announcements and the form messages all change, and my choice is still
there when I come back tomorrow.

Verified: TC-04, TC-05, TC-21, TC-25, check.

---

### US-09 - a visitor wants to write to me (FR-12)

**Given** I am on the contact page
**When** I submit an empty form
**Then** I get three specific reasons written in my language, and when I fill the
form correctly the message is prepared in my mail client and copied to the clipboard
instead of vanishing.

Verified: TC-15, TC-16.

---

### US-10 - a visitor who returns (FR-06)

**Given** I have ridden four stations on two lines
**When** I come back to the landing page
**Then** the ticket strip names those stations, the map shows them as filled dots,
and one of them can be cleared with the reset chip.

Verified: TC-12, TC-22.

---

### US-11 - the honest unfinished line (FR-02, NFR-08)

**Given** line six is still under construction
**When** I open it
**Then** the page says so, shows the two stations that exist, and does not claim
work I have not done.

Verified: TC-20.

---

### US-12 - a visitor on a slower machine (NFR-12)

**Given** the tour is the point of the site and a frame that arrives late is a hole in it
**When** the descent runs on a CPU throttled to a quarter of this one
**Then** the trip still delivers its content inside one frame's worth of slack, nothing
that moves repaints the layout, and nobody has to take my word for it.

Verified: check 16 and check 17 against `docs/evidence/perf.json` and
`docs/evidence/perf-cpu4.json`, measured again on the previous commit in
`docs/testing.md` section 3b, and step 12 of the partner test on someone else's hardware.
