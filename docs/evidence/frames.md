# Screenshots

Every frame in this folder was taken from the site itself, served locally at
`http://localhost:8123` and captured through the Chrome DevTools protocol with a
throwaway browser profile, so nothing of mine is in the background of any image.
The tool is `tools/shots.cjs` and the commands are `tools/frames.sh`, both part of
the repository: one line per frame, one viewport, one scroll position, one
navigation. Running `sh tools/frames.sh` re-takes the whole appendix. The 30 frames
above were re-taken on 2026-12-04 between 19:41Z and 19:44Z against the tree this pack is
submitted from, after the spacing pass in `docs/testing.md` section 3e, after the motion
budget was re-scoped in section 3b, and after the hero nameplate was moved off the button row
in section 3f, so no frame in the appendix is older than the code it shows. For every descent
frame the tool printed the depth it actually reached, and the readings are the ones in the
captions: `at 1063 px, p 4, -1 m`, `at 3058 px, p 62, -15 m`, `at 4340 px, p 100, -24 m`. The
nameplate added 28 px to the hero column and moved nothing else: the same four scroll numbers
still print the same four depths, which is the check that the descent did not shift under the
appendix.

The numbering has one gap: there is no frame 06. The number was skipped when the descent was
re-shot in the day palette, and no image was deleted. Every row below is a file that exists
in this folder, and every file in this folder has a row.

| Frame | Page | Viewport | Theme | What it shows |
|-------|------|----------|-------|---------------|
| `01_street.png` | index.html | 1500×950 | night | Street level: the name, the tagline, `Алты сызық, 26 станция, үш тіл`, the two buttons, the entrance sign standing 28 px below them instead of on their bottom edge, four clouds in the sky, the skyline, the scroll plate. |
| `02_entrance.png` | index.html | 1500×950 | night | The pavilion at −1 m, its nameplate standing to one side of the stair mouth, gauge reading `КӨШЕ ДЕҢГЕЙІ`. |
| `03_well.png` | index.html | 1500×950 | night | −8 m: the shaft closes over the entrance plate, the first lamps not yet lit. |
| `04_escalator.png` | index.html | 1500×950 | night | −15 m: one escalator, not two objects. Steps with yellow safety edges, the glass panels and the handbelts rotated into the treads' own plane, the direction board on the wall above them. |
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
| `22_stairs_day.png` | index.html | 1500×950 | day | −10 m: stairs down, the entrance plate fading behind it. |
| `23_escalator_day.png` | index.html | 1500×950 | day | −17 m: the same escalator on the day palette, gauge labels light enough to read on the black wall, and the caption board clear of the handbelt it used to sit on. |
| `24_concourse_day.png` | index.html | 1500×950 | day | −24 m: the concourse on the day palette, the network section beginning under it. |
| `25_map_day.png` | index.html | 1500×950 | day | The network schema on the day palette with the ridden counter `Жүрілген: 5 / 26`. |
| `26_nodict_release.png` | index.html | 1500×950 | day | The same page with every locale file blocked at the network: the notice in Kazakh, the markup text intact, no dictionary key anywhere. TC-33. |
| `27_nodict_line.png` | projects.html | 1500×950 | day | A line page in the same state: heading, lead and controls from the markup, the parts that are built from keys switched off rather than left empty. |
| `28_phone_escalator.png` | index.html | 390×844 | day | The escalator at −15 m on a phone, taken with the last quality pass: the depth gauge's fixed rail is switched off below 700 px, so it no longer paints across the concourse sentence under it, and the label sits clear of the treads. |
| `29_phone_form.png` | contact.html | 390×844 | day | The contact form at the top of the page on a phone: the ticket strip is not there, because it arrives with the scroll. Before this frame the pill covered the `АТЫҢЫЗ` label and 11.5 px of the name field, and the page was already at the top, so nothing uncovered it. |
| `30_header_air.png` | index.html | 1500×250 | day | The header row alone, cropped by giving the browser a 250 px tall window instead of cutting the image afterwards. Seven destination pills, then the language tray, then the gong and the theme switch, each with 14 px of clear air. Before this pass the pills stood 8 px apart, which is the exact number the spacing rule accepted, so the audit was green on a row that reads as one button. |
| `31_header_phone.png` | index.html | 390×250 | day | The same row on a phone, where the seven pills become one menu button: the roundel, the menu, the tray and two round switches at 12 px. This is the frame that shows what the 9 px the phone rule used to set looks like under a thumb. |

## How each frame is taken

The whole appendix is one command: `sh tools/frames.sh`, with the site served on
`http://localhost:8123` and a throwaway Chrome listening on port 9222. It expands to one
line per frame, and those lines are the reason the captions above can be specific about
depth and about what was clicked.

```sh
node tools/shots.cjs --out=01_street.png --theme=night --scroll=0
node tools/shots.cjs --out=02_entrance.png --theme=night --scroll=1063
node tools/shots.cjs --out=03_well.png --theme=night --scroll=2059
node tools/shots.cjs --out=04_escalator.png --theme=night --scroll=3058
node tools/shots.cjs --out=05_concourse.png --theme=night --scroll=4340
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
node tools/shots.cjs --out=21_entrance_day.png --theme=day --scroll=1348
node tools/shots.cjs --out=22_stairs_day.png --theme=day --scroll=2346
node tools/shots.cjs --out=23_escalator_day.png --theme=day --scroll=3342
node tools/shots.cjs --out=24_concourse_day.png --theme=day --scroll=4340
node tools/shots.cjs --out=25_map_day.png --theme=day --script='document.querySelector("#network").scrollIntoView({block:"center",behavior:"instant"})' --after=700
node tools/shots.cjs --out=26_nodict_release.png --theme=day --block='*/locales/*'
node tools/shots.cjs --page=projects.html --out=27_nodict_line.png --theme=day --block='*/locales/*'
node tools/shots.cjs --out=28_phone_escalator.png --w=390 --h=844 --theme=day --script='const w=document.querySelector(".descent");const s=window.scrollY+w.getBoundingClientRect().top;window.scrollTo({top:s+(w.offsetHeight-window.innerHeight)*0.62,behavior:"instant"})' --after=900
node tools/shots.cjs --page=contact.html --out=29_phone_form.png --w=390 --h=844 --theme=day --scroll=0
node tools/shots.cjs --out=30_header_air.png --w=1500 --h=250 --theme=day --scroll=0
node tools/shots.cjs --out=31_header_phone.png --w=390 --h=250 --theme=day --scroll=0
```

Four things in those lines are not decoration.

The scroll numbers are arithmetic, not trial and error. The descent is 3420 px of travel
at a 950 px viewport and begins 922 px down the page, so a depth of `m` metres is
`922 + (m / 24) * 3420`. That is how −1 m, −8 m, −15 m and −24 m became 1063, 2059, 3058
and 4340, and why the caption can name a depth it did not choose by eye.

The arithmetic was right and the frames were not, which took a probe to find out. Two
things stand between a number and the shutter. The page is taller after it has been looked
at than when it is first asked: the descent reveals its stages and the network section is
built once the dictionary arrives, so at 2.6 s the document cannot yet be scrolled to 4340.
And `html { scroll-behavior: smooth }` in `base.css` turns a programmatic scroll into an
animation, so `scrollTo(0, 4340)` is a request that takes time to arrive rather than a
position. Put together, a frame captioned −24 m was being written at scrollY 4090, where
the gauge reads −22 m, and nothing in the pipeline noticed, because the caption came from
the command line and not from the page. `tools/shots.cjs` now walks the page to the bottom
and back before it asks for a shutter position, asks for `behavior: "instant"`, refuses to
write a frame whose pixels it did not reach, and prints the depth the page itself reports:
`at 4340 px, p 100, -24 m`. The depths in the captions above are those readings.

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
screenshots of the hosted pages too, and those come after the upload; when they exist
they go in `docs/evidence/live/` with the URL and the date in the caption.

A screenshot proves what a page looked like at one scroll position and one viewport.
It does not prove the ride works: that is what `docs/evidence/verify.json` records,
and the two are deliberately separate evidence.
