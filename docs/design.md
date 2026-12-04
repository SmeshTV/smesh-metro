# Design

## 1. The idea in one paragraph

A personal website is normally a list: here are my schools, here are my projects, here
is my e-mail. I wanted the opposite, a place where the structure *is* the argument. A
metro network is the map a city makes of itself, so my student life became one: six
lines, twenty-six stations, one hub where everything changes into everything else. You
do not read it, you ride it. The doors close, the tunnel moves, the announcement names
the next station, and the platform card tells you what happened there.

Three constraints made the design: it has to be honest about what I have actually done,
it has to work on free hosting without a build step, and it has to be complete in
Kazakh, Russian and English.

## 2. Sitemap

The editable version is `docs/diagrams/sitemap.mmd`.

```
                    index.html  (the descent: street -> pavilion -> staircase -> escalator hall -> concourse)
                        |
            +-----------+------------+
            |   the network map      |  departures board, line cards
            +-----------+------------+
     |     |      |      |      |      |
   L1     L2     L3     L4     L5     L6      one page per line, each a ride
education courses projects experience life future
     |     |      |      |      |      |
     +-----+------+--+---+------+------ +----> contact.html
                        |                        privacy.html
                     404.html  <---------------- any unknown address
```

KBTU is the hub: it is the only station that appears on the map with five interchanges,
and every line passes through x=620 where the two transfer walkways are drawn.

## 3. Wireframes

### 3.1 Landing page, one screen at a time

```
+--------------------------------------------------------------+
|  (M) SMESH METRO        HOME L1 L2 L3 L4 L5 L6  KZ RU EN  (n) |
|                                                                |
|          ST. ARMAN                          +----------------+ |
|          NURMAKHANBETOV                     | depth gauge    | |
|          [enter the station]                | 0 m            | |
|                                             | street         | |
|                 the pavilion glows          +----------------+ |
+--------------------------------------------------------------+
      (scroll)
+--------------------------------------------------------------+
|        entrance pavilion: canopy arcs, nameplate, mouth       |
|              -1 m   the well closes over it at -6 m          |
+--------------------------------------------------------------+
|      staircase: lit stairwell walls, treads walking down,     |
|      handrails in the plane of the flight, landing alight     |
|              -7 m to -11 m, the beat holds its ink            |
+--------------------------------------------------------------+
|   escalator hall: walls converge on the mouth, ceiling        |
|   fittings recede, treads with yellow edges, lamps breathing  |
|              -13 m to -20 m                                   |
+--------------------------------------------------------------+
|   concourse: tiled wall, lamp row, six-colour mosaic  -24 m   |
|  +--------------------------------------------------------+   |
|  |            THE NETWORK MAP  (26 stations, 6 lines)     |   |
|  +--------------------------------------------------------+   |
|  LINE  TERMINUS        STOPS   DESTINATION                    |
|   1    schools          4      [ed][uc][at][kb]               |
|   3    projects         8      [bu][ch][fo]                   |
|  +---- line cards, six of them, each with its rail ----+     |
+--------------------------------------------------------------+
```

### 3.2 A line page

```
+--------------------------------------------------------------+
| header                                                        |
+--------------------------------------------------------------+
|  L3 01  Study Planner            [KBTU]  next: Courses        |  LED strip
+--------------------------------------------------------------+
|            .                                      .          |
|         carriage window: tunnel rings, floor, rails           |
|                                                                |
|            +----------------------------------+  [][][][]  <- doors
|            |  01  Study Planner               |
|            |  (chip) live  (chip) in progress |
|            |  body text about the project     |
|            |  - bullet                         |
|            |  - bullet                         |
|            |  [open repository]  stack: ...    |
|            |  transfers: L1 L4                 |
|            +----------------------------------+              |
|                                                                |
|   1---2---3---(4)---5---6---7---8   <- strip map, train glyph |
|  [ <- prev ]   8 stations, 1st    [ next > ]                  |
|  hint: arrow keys travel the line                             |
+--------------------------------------------------------------+
      |  list view button
      v
+--------------------------------------------------------------+
| L3-01  Study Planner        body text...        [live]        |
| L3-02  ...                                                   |
+--------------------------------------------------------------+
```

Wireframes were drawn as boxes on paper first, then built directly in HTML. Nothing in
the final pages is a screenshot of a mockup: the box layout above is the layout.

## 4. Visual system

| Token | Day | Night | Used for |
|-------|-----|-------|----------|
| `--bg` | `#f3f0e9` | `#06080d` | page, concrete and paper |
| `--ink` | near black | near white | text |
| `--tile` | `#16202e` | `#16202e` | the platform wall |
| `--tunnel` | `#05070b` | `#05070b` | the well and the tunnel |
| `--lc` | line colour | lightened line colour | the accent of the current line |
| `--lc-soft` | 14% line colour | same | card borders, glows |

Line colours: L1 `#e2453c`, L2 `#1f6feb`, L3 `#12a05a`, L4 `#e08a1e`, L5 `#7b52d8`,
L6 `#6b7684`. Every line page re-declares `--lc`, which is why one stylesheet serves
six pages.

Typography: Unbounded 700 for the display type and the nameplates, Manrope 400/600/800
for everything readable. Both carry Cyrillic and Cyrillic-Ext subsets, which is what
makes the Kazakh letters `ә ғ қ ң ө ұ ү һ` render from one font file instead of falling
back to a system font mid-word.

Motion: doors 620 ms, travel 1000 ms, opening 620 ms, the strip fill 700 ms, all easing
from one `--ease` variable. The descent is driven by a single `--p` number written once
per frame onto the ten nodes that read it, so every layer in it is a CSS expression of the
same progress instead of four scroll listeners. The lamps overhead run on one painted tile
translated by exactly one tile; the escalator treads and handrails, the staircase flight and
the two stairwell walls on the same trick. The descent is 680 vh of scroll for 24 metres of
depth, which at a 950 px viewport is 229 px per metre, about fifty-three notches of a mouse
wheel; that number is the design, not the `vh`, because the `vh` only decides how much scroll
a metre costs, and a metre that costs 142 px is a metre a visitor does not see.

## 5. Decisions and what they cost

### D1. Plain files instead of a framework build

**Chosen:** HTML at the repository root, ES modules, hand-written CSS, inline SVG.
**Rejected alternatives:** the original plan of generating the site with Bolt.new and
React plus Vite; Next.js; Astro.
**Why:** the site must be uploaded to free shared hosting where the deployed artifact is
literally this folder. A build step means the person grading it either trusts a bundle
they cannot read or has to run `npm install` first. It also means my own explanation of
the code is honest: every line in the repository is a line I can talk about.
**What it cost:** no component reuse, so the header is repeated in ten HTML files and a
change to the chrome has to be applied ten times with care. No router, so the "next line"
logic is a plain assignment to `location.href`. No CSS scoping, so class names carry a
prefix convention instead.

### D2. Three complete dictionaries as JSON, English as the fallback base

**Chosen:** `locales/{kk,ru,en}.json` with flat keys, fetched at runtime; English
doubles as the fallback so a missing Kazakh key shows English rather than a key name.
**Rejected alternatives:** three separate HTML files per page; a headless CMS; putting
the text in the markup with `data-` attributes.
**Why:** content and structure stay apart, which is what makes the parity checks
possible. A missing translation becomes a machine-detectable defect instead of a visual
one. Three separate page sets would have meant thirty files and guaranteed drift.
**What it cost:** the copy is not visible in the HTML, so the first paint needs a
synchronous script that restores the saved language before rendering, and the pages carry
a Kazakh fallback in the markup so a visitor without JavaScript still sees one language.
It also cost a real bug: the initial language detection did not fire the change event, so
widgets that build their own labels rendered raw keys until the visitor touched anything.

### D3. The strip map drawn in measured pixels

**Chosen:** measure the container, draw the SVG at that width, redraw on resize.
**Rejected alternative:** a fixed `viewBox="0 0 1000 78"` that scales.
**Why:** a scaled drawing keeps its proportions and loses its legibility. At 390 px the
station numbers became unreadable specks. Text should not scale with the geometry.
**What it cost:** the drawing depends on layout, so it needs a debounced resize handler
and cannot be built before the element has a width. That is one more state to keep
consistent, and it is why `updateStrip()` and `buildStrip()` are separate functions.

### D4. No backend for the contact form

**Chosen:** validate in the page, then compose a `mailto:` and copy the text.
**Rejected alternatives:** a PHP mail script, a third-party form endpoint, Supabase.
**Why:** free hosting blocks outbound mail, and a third-party endpoint would contradict
the privacy page. A form that says "sent" while nothing is sent is a lie in an interface.
**What it cost:** the visitor needs a configured mail client for the first path to work,
so the clipboard copy exists as the second one and a visible link as the third. There is
an 8 second cooldown but no real rate limiting, which is written plainly on the page
instead of being claimed as spam protection. The third path arrived late, when TC-16 had
to read back the composed address instead of watching a navigation the browser swallows:
the address now goes into a real `<a>` which the page clicks, so if the hand-off is
blocked the link simply stays on the page.

### D5. Visitor state in localStorage, no accounts

**Chosen:** four keys, no login.
**Rejected alternative:** a Supabase-backed "progress" of the network.
**Why:** a login for a portfolio site collects identifiers to solve a problem nobody has,
and it would make the privacy page untrue.
**What it cost:** the ridden-stations record cannot cross devices. That is acceptable and
documented.

### D6. A missing dictionary degrades instead of taking the page down

**Chosen:** one language that fails keeps the language already on screen; all three fail
keeps the Kazakh text that is written in the markup, hides the widgets built from
dictionary keys, and prints one Kazakh notice.
**Rejected alternatives:** letting the fetch reject, which was the original behaviour and
left the page without its `ready` state and with raw keys such as `home.count` at the
visitor; or a bundled English fallback, which contradicts the landing page being Kazakh by
default and doubles what every upload has to carry.
**Why:** the site is served from free hosting where a request can fail for reasons I do
control nothing about. A portfolio page that shows its internal key names looks broken even
when the whole network is readable, and a half-translated page is worse than a page that
says, in one language, what just happened.
**What it cost:** every dictionary-derived string now needs text in the markup as well as a
dictionary value, which the gate enforces as check 14, and `t()` has to answer something
other than the key when nothing loaded. It also added a hidden state that tests have to
reach deliberately, which is why TC-31 and TC-33 block URLs at the network rather than
pretending a failed request is easy to trigger. This is NFR-11.

### D7. Every moving thing in the descent is a transform, and the cost is measured

**Chosen:** one `--p` number per frame written onto the ten nodes that read it, motion
only through `transform` and `opacity`, loops paused while off screen, and
`tools/perf.cjs` recording what each scenario actually costs before and after.
**Rejected alternatives:** animating `background-position` for the tunnel lamps, which
repainted the whole screen sixty times a second; a second `mask-image` with
`mask-composite: intersect` to segment the lamp run, which turns its parent into a render
surface that is re-rasterised every frame the tile moves; `mix-blend-mode: screen` for the
same lamps, which makes the browser read back everything behind the layer; writing `--p`
once on the sticky view and letting it inherit, which restyles a few hundred elements per
frame; and a scroll listener that asks for `getBoundingClientRect()` on every event, which
forces a layout the browser was about to skip.
**Why:** the site is a scroll-driven tour, so the tour is the performance budget. Nothing
else on the page is heavy enough to matter.
**What it cost:** the geometry has to be measured once and kept, so a resize can make the
depth mapping wrong until `measure()` runs again, and the code has to say so. It also cost
an honest correction: an earlier note in this repository claimed 86 fps for the descent,
taken from a browser instance whose `requestAnimationFrame` was not capped. The cap is not a
property of the machine, it is a property of the instance: one instance on this laptop runs
at 60, another at 240, so the figure was not comparable to anything and a raw fps number
cannot be a claim on its own. The current figures are in `docs/testing.md` section 3b,
measured twice in the same instance, once against the pre-optimization commit checked out
into a worktree, and read through the columns that do not saturate: missed frames, p95,
layout calls. The budget itself is now gate 17: `tools/check.cjs` reads the two recordings,
takes the frame clock from the run's own idle scenario, and fails an unthrottled run if a
scenario's 95th percentile goes a quarter past that clock, if any frame passes 50 ms, or if a
scenario spends more than 75 ms in layout or 375 ms in style recalculation per sampled second.
Those two ceilings were absolute totals, 300 ms and 1500 ms, until the descent got longer and a
six-second sample failed on a page spending the same work per second as the four-second sample
that had passed, which is what telling a total from a rate means in practice (section 3g of
`docs/testing.md`). The throttled run
keeps the two work ceilings and records its cadence without judging it, and that retreat is
itself a result rather than a convenience. Six passes of one build, one command, one laptop, read
16.7, 24.9, 29.2, 37.5, 37.6 and 45.8 ms of median descent frame with hitch shares from 0
to 28 percent, and the passes were not separated by anything I could change: the game that had
been blamed for the earlier reds had gone quiet, a second Chrome instance on a second port
reproduced the same failure, and a `git stash` of the two stylesheets went green and then red
with the same CSS. A seventh pass, recorded after the plate fix in D10 and separated from the six
by nothing I could point at, read 45.8 ms of median again with 35 percent of its frames past
50 ms, a worse share than any of the six, while layout held at 200 ms and recalculation at
1200 ms: the ceilings caught it, the cadence said nothing. One of those passes held exactly one
frame at 60 Hz and not a single frame past 50 ms, which is a green page by any human reading and
a red one by my rule. The reason is
structural: a scroll-driven page spends a fixed amount of work per input event, so an instance
presenting at 240 Hz asks a CPU slowed to a quarter for four times the work per second that a
60 Hz machine asks for, and the pipeline saturates. No visitor is on a 240 Hz screen that is
also four times slower than mine, so the throttled cadence measures the test bench. The clock
is read from the run instead of being written into the rule because
16.7 ms, the figure the first version used, is one frame at 60 Hz: on an instance that had
dropped to 60 Hz it failed all four scenarios on a page that had missed nothing at all, which
made it a rule about the display rather than about the site. Running the same gate against the
pre-optimization recording turns it red on its own measurement, p95 8.4 ms against a 5.3 ms cap
drawn from that run's idle clock, while its layout of 100 ms passes every work ceiling: the rule
has teeth on real code, and the teeth are in the run that is stable. This is NFR-12.

### D8. The page was checked against the list of things that mark a generated site

**Chosen:** the visual decisions in the descent and in the hero were re-taken against the
published tells for AI-generated pages, and each one that applied was replaced with
something that only this subject would have.
**Rejected alternative:** leaving it, because the layout was already mine and the story was
already specific.
**Why:** the tells are not taste, they are statistics. A brand name repeated in
letterspaced capitals on a coloured bar, three centred plates stacked in one column, a
grid of soft glowing circles standing in for lighting, a subtitle in wide-tracked capitals
under a centred heading, an all-caps micro-label under a nameplate: each of them is
something a model reaches for when it has to fill a slot, and each of them told the visitor
the page had been generated rather than built.
**What it cost:** the frieze became a mosaic in the six line colours instead of one red
bar, the entrance nameplate moved off the centre line so the stair mouth stays visible, the
escalator direction sign became a board on the wall rather than a caption under the steps,
the tunnel lamps became fittings with a wash under them spaced three times further apart,
the street sign stacks its two lines, and the depth gauge had to learn the depth so its
labels stay readable on a black wall in the day palette. Gate 15 in `tools/check.cjs` keeps
the list from creeping back, but it can only catch the patterns it knows.

### D9. Controls keep twelve pixels of clear air, and the rule was raised to meet it

**Chosen:** the minimum air between two controls is twelve pixels measured between what
they paint, not between their layout boxes, and the header row, the language tray, the
ticket chips, the ride tools and the footer links were all rebuilt to that number.
**Rejected alternative:** keeping eight, which is what the audit asked for until now and
what the navigation row happened to be built at, so the column could never go red.
**Why:** a row of rounded pills eight pixels apart is one visual object. The visitor does
not read seven destinations, they read a bar with writing in it, and the fact that a number
was passing is exactly the problem: a threshold a layout can touch without crossing is not
a test. Twelve pixels is the point at which the air between two pills is wider than the
hairline that draws each of them, so the eye sees edges instead of a strip.
**What it cost:** thirty-six pixels across the navigation row, which had to be measured
again at every width that still shows it: one row at 1151, 1200, 1366, 1500 and 1920, no
wrap and no sideways scroll at any of them, and the drawer takes the row below 1150 anyway.
The phone header paid three pixels more between the round switches, and the language tray
went from three to five inside its own border. Raising the floor also exposed thirty-nine
pairs across the rest of the site that had been passing at eight to eleven, which is the
table in `docs/testing.md` section 3e; the ticket strip turned out to be lying on a footer
link on the 404 page at 390 pixels, and a page with nothing to travel now shows no strip at
all. This is NFR-13.

### D10. The spacing rule reads ink, not roles

**Chosen:** the audit compares every real control with every decorative box that draws its
own border and carries words, and reports those pairs in a `plate` column with no exemption
for height.
**Rejected alternatives:** leaving the rule to interactive elements, which is what it did and
what made it blind to the defect; and taking the border off the nameplate, which would have
changed the page to satisfy the tool instead of changing the thing the visitor complained
about.
**Why:** the next crowding complaint was the street nameplate in the hero, `aria-hidden`
decoration, standing with 0 px of air under the enter button. No control pair was too close
there, so the green column was honest and useless: the pair is not two targets a thumb might
miss, it is two objects an eye reads as one, because the plate carries the same radius, the
same 2 px border and the same shadow as the button above it. A rule about roles cannot catch
a defect about appearance.
**What it cost:** twenty-eight pixels in the hero column, a re-taken appendix, and a
definition of "plate" that has to exclude scenery. A box is asked about only when it draws a
border, contains words, contains no control, is not a backdrop larger than a quarter of the
viewport, and belongs to the same layer as the target it is measured against; otherwise the
sky and the tunnel wall start reporting defects. The rule was proved the way the last one
was: with the margin written back to zero the same command prints `plate 6` on the home page
at both widths and both palettes, and at twenty-eight pixels it prints nothing anywhere, over
all 104 reads. This is NFR-13 again, one class wider.

## 6. Open questions

The depth gauge ends at `-24 m`, which is invented for the feeling of the descent rather
than a real station depth. If I keep the site after grading, either the number becomes
defensible or the label stops pretending to be a measurement. The station count is also a
content decision I want to revisit: twenty-six stations is honest, but line two carries
course groups rather than individual courses, and a future version could give each real
course its own stop.
