# Screenshots

Every frame in this folder was taken from the site itself, served locally at
`http://localhost:8123` and captured through the Chrome DevTools protocol with a
throwaway browser profile, so nothing of mine is in the background of any image.
The tool is `tools/shots.cjs` and the commands are `tools/frames.sh`, both part of
the repository: one line per frame, one viewport, one scroll position, one
navigation. Running `sh tools/frames.sh` re-takes the whole appendix. The 31 frames
above, numbered 01 to 32 with 06 left out, were re-taken on 2026-12-05 between 15:23Z and 15:26Z against the tree this pack is
submitted from, the same tree the suite, the gate, the audit and the two perf recordings
describe; the pass before this one was the same afternoon at 10:41Z, and the one before that
2026-12-04 at 21:23Z, after the descent was lengthened
from 460 vh to 680 vh and after the staircase and the escalator hall were rebuilt as scenes
rather than objects, so no frame in the appendix is older than the code it shows. Frame 32 is
the staircase beat on
the night palette, the set the descent is actually performed in. For every descent frame the
tool printed the depth it actually reached, and the readings are the ones in the
captions: `at 1156 px, p 4, -1 m`, `at 2304 px, p 25, -6 m`, `at 3222 px, p 42, -10 m`,
`at 4370 px, p 63, -15 m`, `at 4828 px, p 71, -17 m`, `at 6436 px, p 100, -24 m`. The
lengthening moved every one of those numbers, which is the check that the appendix followed
the code instead of being left beside it: the same four depths are now 1156, 2304, 4370 and
6436 px of scroll where they used to be 1063, 2059, 3058 and 4340.

The numbering has one gap: there is no frame 06. The number was skipped when the descent was
re-shot in the day palette, and no image was deleted. Every row below is a file that exists
in this folder, and every file in this folder has a row.

| Frame | Page | Viewport | Theme | What it shows |
|-------|------|----------|-------|---------------|
| `01_street.png` | index.html | 1500×950 | night | Street level: the name, the tagline, `Алты сызық, 26 станция, үш тіл`, the two buttons, the entrance sign standing 28 px below them instead of on their bottom edge, four clouds in the sky, the skyline, the scroll plate. |
| `02_entrance.png` | index.html | 1500×950 | night | −1 m: the entrance pavilion, its glass canopy lit from inside, the `SMESH` nameplate on the arch and the stage card `Станция кіреберісі −1 м` standing to one side of the mouth, gauge reading `КӨШЕ ДЕҢГЕЙІ`. |
| `03_well.png` | index.html | 1500×950 | night | −6 m: the same pavilion seen from the stair side, the two canopy arcs closing over the mouth and the red chevron on the lip, gauge label `СТАНЦИЯ КІРЕБЕРІСІ`. |
| `04_escalator.png` | index.html | 1500×950 | night | −15 m: the escalator hall, not a grate. One flight with yellow safety edges and the handbelts rotated into the treads' own plane, two walls hinged away from the visitor with a lit cornice at their head, and ceiling fittings receding over the flight. |
| `05_concourse.png` | index.html | 1500×950 | night | −24 m: the concourse hall, lamp row, the six-colour mosaic band, `Вестибюль` on the page grid. |
| `07_board.png` | index.html | 1500×950 | night | Departures board: six lines, station counts, terminus tiles. |
| `08_cards.png` | index.html | 1500×950 | night | Six line cards with their strip previews, plus the two rooms off the network: contact and privacy. |
| `09_ride_open.png` | education.html | 1500×950 | day | Doors open after a trip: the strip reads `СІЗ ОСЫ ЖЕРДЕСІЗ ЕУРАЗИЯ ЛИЦЕЙІ`, the card shows station 2. |
| `10_ride_card.png` | projects.html | 1500×950 | night | Station 1 of line 3: `STUDY PLANNER` on the strip, card, status chip, first bullet. |
| `11_ride_deep_link.png` | projects.html#L3-04 | 1500×950 | night | The same page opened by its station address: it arrives at station 4, `BIS Family Budget`, without travelling. |
| `12_night_map.png` | index.html | 1500×950 | night | The network schema on the night palette. |
| `13_list_view.png` | projects.html | 1500×950 | day | List view: every station of the line with its full text, the current one marked. |
| `14_phone_hero.png` | index.html | 390×844 | day | Phone width: header collapsed to a menu button, hero intact, nothing scrolling sideways. |
| `15_phone_nav.png` | index.html | 390×844 | day | The same width with the menu open: nine destinations, each with its line colour and a word. |
| `16_contact_errors.png` | contact.html | 1500×950 | day | Three refusals in Kazakh under three red-bordered fields, and the honest note that the site has no server. |
| `17_privacy.png` | privacy.html | 1500×950 | day | The privacy page: what is not collected, and the short list beside it. |
| `18_404.png` | 404.html | 1500×950 | day | The site's own missing-page board, `Станция қате`, with one way back. |
| `19_en_line.png` | education.html | 1500×950 | day | The same line after one click on `EN`: heading, nav, card and controls all in English. |
| `20_ride_moving.png` | education.html | 1500×950 | day | Mid-travel: doors shut, tunnel ribs past the windows, strip announcing the next station. |
| `21_entrance_day.png` | index.html | 1500×950 | day | −3 m: the pavilion on the day palette, nameplate and stair mouth both readable. |
| `22_stairs_day.png` | index.html | 1500×950 | day | −10 m: the staircase on the day palette, the flight laid down in its own perspective, the two stairwell walls hinged away from the visitor with a lit cornice at their head, the lower landing carrying the light at the far edge of the last tread, and the gauge naming the stage `БАСПАЛДАҚ`. |
| `23_escalator_day.png` | index.html | 1500×950 | day | −17 m: the escalator hall on the day palette, the treads wide enough to read as steps rather than as a grate, the ceiling fittings receding over the flight, gauge labels light enough to read on the black wall, and the caption board clear of the handbelt it used to sit on. |
| `24_concourse_day.png` | index.html | 1500×950 | day | −24 m: the concourse on the day palette, the network section beginning under it. |
| `25_map_day.png` | index.html | 1500×950 | day | The network schema on the day palette with the ridden counter `Жүрілген: 5 / 26`. |
| `26_nodict_release.png` | index.html | 1500×950 | day | The same page with every locale file blocked at the network: the notice in Kazakh, the markup text intact, no dictionary key anywhere. TC-33. |
| `27_nodict_line.png` | projects.html | 1500×950 | day | A line page in the same state: heading, lead and controls from the markup, the parts that are built from keys switched off rather than left empty. |
| `28_phone_escalator.png` | index.html | 390×844 | day | The escalator at −15 m on a phone, taken with the last quality pass: the depth gauge's fixed rail is switched off below 700 px, so it no longer paints across the concourse sentence under it, and the label sits clear of the treads. |
| `29_phone_form.png` | contact.html | 390×844 | day | The contact form at the top of the page on a phone: the ticket strip is not there, because it arrives with the scroll. Before this frame the pill covered the `АТЫҢЫЗ` label and 11.5 px of the name field, and the page was already at the top, so nothing uncovered it. |
| `30_header_air.png` | index.html | 1500×250 | day | The header row alone, cropped by giving the browser a 250 px tall window instead of cutting the image afterwards. Seven destination pills, then the language tray, then the gong and the theme switch, each with 14 px of clear air. Before this pass the pills stood 8 px apart, which is the exact number the spacing rule accepted, so the audit was green on a row that reads as one button. |
| `31_header_phone.png` | index.html | 390×250 | day | The same row on a phone, where the seven pills become one menu button: the roundel, the menu, the tray and two round switches at 12 px. This is the frame that shows what the 9 px the phone rule used to set looks like under a thumb. |
| `32_stairs_night.png` | index.html | 1500×950 | night | −10 m on the night palette, the set the descent is actually performed in: the flight at full ink, which it holds from p 0.29 to p 0.46, that is 916 px of scroll, so the walk down is a beat a visitor sits in rather than a frame they pass through. The gauge reads `БАСПАЛДАҚ` and the caption board under the flight reads `Баспалдақпен түсеміз`, which is the Kazakh this pack ships with. |

## How each frame is taken

The whole appendix is one command: `sh tools/frames.sh`, with the site served on
`http://localhost:8123` and a throwaway Chrome listening on port 9222. It expands to one
line per frame, and those lines are the reason the captions above can be specific about
depth and about what was clicked.

```sh
node tools/shots.cjs --out=01_street.png --theme=night --scroll=0
node tools/shots.cjs --out=02_entrance.png --theme=night --scroll=1156
node tools/shots.cjs --out=03_well.png --theme=night --scroll=2304
node tools/shots.cjs --out=04_escalator.png --theme=night --scroll=4370
node tools/shots.cjs --out=05_concourse.png --theme=night --scroll=6436
node tools/shots.cjs --out=07_board.png --theme=night --script='document.querySelector("#board").scrollIntoView({block:"center",behavior:"instant"})' --after=700
node tools/shots.cjs --out=08_cards.png --theme=night --script='document.querySelector("#lines").closest("section").scrollIntoView({block:"start",behavior:"instant"})' --after=700
node tools/shots.cjs --page=education.html --out=09_ride_open.png --theme=day --script='document.getElementById("nextBtn").click()' --after=4600
node tools/shots.cjs --page=projects.html --out=10_ride_card.png --theme=night
node tools/shots.cjs --page='projects.html#L3-04' --out=11_ride_deep_link.png --theme=night
node tools/shots.cjs --out=12_night_map.png --theme=night --script='document.querySelector("#network").scrollIntoView({block:"center",behavior:"instant"})' --after=700
node tools/shots.cjs --page=projects.html --out=13_list_view.png --theme=day --script='document.getElementById("listBtn").click()' --after=700
node tools/shots.cjs --out=14_phone_hero.png --w=390 --h=844 --theme=day
node tools/shots.cjs --out=15_phone_nav.png --w=390 --h=844 --theme=day --script='document.getElementById("menuBtn").click()' --after=500
node tools/shots.cjs --page=contact.html --out=16_contact_errors.png --theme=day --script='document.querySelector("#cform button[type=submit]").click()' --after=600
node tools/shots.cjs --page=privacy.html --out=17_privacy.png --theme=day
node tools/shots.cjs --page=404.html --out=18_404.png --theme=day
node tools/shots.cjs --page=education.html --out=19_en_line.png --theme=day --lang=en --script='document.querySelector("#langs [data-lang=en]").click()' --after=900
node tools/shots.cjs --page=education.html --out=20_ride_moving.png --theme=day --script='document.getElementById("nextBtn").click()' --after=1400
node tools/shots.cjs --out=21_entrance_day.png --theme=day --scroll=1615
node tools/shots.cjs --out=22_stairs_day.png --theme=day --scroll=3222
node tools/shots.cjs --out=23_escalator_day.png --theme=day --scroll=4828
node tools/shots.cjs --out=24_concourse_day.png --theme=day --scroll=6436
node tools/shots.cjs --out=25_map_day.png --theme=day --script='document.querySelector("#network").scrollIntoView({block:"center",behavior:"instant"})' --after=700
node tools/shots.cjs --out=26_nodict_release.png --theme=day --block='*/locales/*'
node tools/shots.cjs --page=projects.html --out=27_nodict_line.png --theme=day --block='*/locales/*'
node tools/shots.cjs --out=28_phone_escalator.png --w=390 --h=844 --theme=day --script='const w=document.querySelector(".descent");const s=window.scrollY+w.getBoundingClientRect().top;window.scrollTo({top:s+(w.offsetHeight-window.innerHeight)*0.62,behavior:"instant"})' --after=900
node tools/shots.cjs --page=contact.html --out=29_phone_form.png --w=390 --h=844 --theme=day --scroll=0
node tools/shots.cjs --out=30_header_air.png --w=1500 --h=250 --theme=day --scroll=0
node tools/shots.cjs --out=31_header_phone.png --w=390 --h=250 --theme=day --scroll=0
node tools/shots.cjs --out=32_stairs_night.png --theme=night --scroll=3222
```

Four things in those lines are not decoration.

The scroll numbers are arithmetic, not trial and error. The descent is 5510 px of travel
at a 950 px viewport and begins 926 px down the page, so a depth of `m` metres is
`926 + (m / 24) * 5510`. That is how −1 m, −6 m, −10 m, −15 m, −17 m and −24 m became
1156, 2304, 3222, 4370, 4828 and 6436, and why the caption can name a depth it did not
choose by eye. Those two numbers are the whole appendix's dependence on one CSS line: the
travel is the descent's 680 vh minus the viewport, and the start is where the sticky wrap
begins. When the descent was lengthened from 460 vh to 680 vh every one of the six numbers
moved, which is why `tools/frames.sh` prints the formula in its own header and why the
depths below are readings rather than constants.

The arithmetic was right and the frames were not, which took a probe to find out. Two
things stand between a number and the shutter. The page is taller after it has been looked
at than when it is first asked: the descent reveals its stages and the network section is
built once the dictionary arrives, so at 2.6 s the document cannot yet be scrolled to the
bottom of the descent. And `html { scroll-behavior: smooth }` in `base.css` turns a
programmatic scroll into an animation, so `scrollTo(0, 6436)` is a request that takes time
to arrive rather than a position. Put together, on the build before this one a frame
captioned −24 m was being written at scrollY 4090, where the gauge read −22 m, and nothing
in the pipeline noticed, because the caption came from the command line and not from the
page. `tools/shots.cjs` now walks the page to the bottom
and back before it asks for a shutter position, asks for `behavior: "instant"`, refuses to
write a frame whose pixels it did not reach, and prints the depth the page itself reports:
`at 6436 px, p 100, -24 m`. The depths in the captions above are those readings.

The arithmetic was right at a 950 px viewport and wrong at 844, because the descent's
travel is measured from the sticky wrap and the viewport is subtracted from it: the same
24 metres is a different number of pixels on a phone. Frame 28 therefore does not carry a
copied pixel figure. Its script asks the page for the top of the descent, asks it for its
own height, and scrolls to 62 percent of the travel that is left once the viewport is
subtracted, which is where −15 m lives at that width.

`--lang` exists because a frame once came out in English. The throwaway profile remembers
the last language clicked, so the run that took the English test left every later frame in
English. The tool now writes `smetro.lang` before the page boots, with Kazakh as its own
default rather than the profile's.

`--theme` took a bug to get right. `Page.addScriptToEvaluateOnNewDocument` is refused
until the Page domain is enabled, and the command wrapper used to resolve with `undefined`
when Chrome answered with an error, so the refusal was swallowed and the night frames were
written from a page that never got the instruction. The wrapper rejects now, and the tool
enables the domain first.

Frames 30 and 31 are cropped by asking for a short window, `--h=250`, not by cutting a
1500×950 image afterwards. The reason is that the complaint they answer is 6 px of air
between two pills: at full height the appendix image is downscaled into the report and a
gap that size becomes invisible, while a 250 px window keeps the header at one to one and
shows the row the way a person scrolling into it sees it. The page is not asked to pretend:
the header is `position: fixed`, so the same bar is drawn at any viewport height, and the
descent under it simply is not in the picture.

## What these frames are not

They are frames from my machine, not from the published site. The brief asks for
screenshots of the hosted pages too, and those exist now: eight frames in
`docs/evidence/live/`, taken on 2026-12-05 between 14:59Z and 15:01Z against
`https://smesh-metro.infinityfreeapp.com` in a real browser tab, which is the only way to
get a picture of this site from this host, because a command-line client is answered with the
plan's JavaScript challenge instead of with my files. They are not in the appendix above and
they are not re-taken by `tools/frames.sh`: that tool drives the local server, and these prove
the same states on the deployed bytes.

| Frame | Address | Viewport | Palette | What it shows |
|-------|---------|----------|---------|---------------|
| `01_live_street.png` | `/` | 1500×950 | night | The street level as the host serves it: nameplate, tagline, the two buttons, the entrance sign, the skyline, Kazakh as the default. |
| `02_live_stair_kk.png` | `/` scrolled to −10 m | 1500×950 | night | The staircase beat on the live page with the gauge reading `БАСПАЛДАҚ` and the board under the flight reading `Баспалдақпен түсеміз`, which is the proof that the deployed dictionary is the one from the last commit and not the one before it. |
| `03_live_concourse.png` | `/` at the bottom of the descent | 1500×950 | night | The concourse beat, `Вестибюль`, with the six-colour line ribbon beginning under it, painted by the host rather than by my laptop. |
| `04_live_map_card.png` | `/` | 1500×950 | night | The station card open beside the KBTU dot that called it, on the deployed build, with the ridden counter at `Жүрілген: 16 / 26`. This is the state the live suite's TC-36 asserts. |
| `05_live_ride.png` | `/education.html` | 1500×950 | day | Line 1 arrived at station 2, `Еуразия лицейі`: the tunnel behind the carriage glass, the strip map with the train at 2 of 4, and the station card carrying its own sentence. |
| `06_live_english.png` | `/` with EN selected | 1500×950 | day | The landing page in English on the deployed build, nav, tagline, the two buttons and the `STREET LEVEL` sign, which is the dictionary fetch working over the host's HTTPS rather than over localhost. |
| `07_live_phone.png` | `/` | 390×844 | night | The phone layout from the checklist: the header collapsed into one menu button, no sideways scroll, the whole street inside 390 px. |
| `08_live_404.png` | `/no-such-station.html` | 1500×950 | night | My `404.html`, `Станция қате` with one way back, rather than the hosting default page, which is the `.htaccess ErrorDocument` working on the real server. |

A screenshot proves what a page looked like at one scroll position and one viewport.
It does not prove the ride works: that is what `docs/evidence/verify.json` records,
and the two are deliberately separate evidence.
