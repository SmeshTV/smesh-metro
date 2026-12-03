# Screenshots

Every frame in this folder was taken from the site itself, served locally at
`http://localhost:8123` and captured through the Chrome DevTools protocol with a
throwaway browser profile, so nothing of mine is in the background of any image.
The tool is `tools/shots.cjs`, part of the repository, so any frame can be re-taken
with the command written in its caption row; each frame is one viewport, one scroll
position, one navigation.

The numbering has one gap: there is no frame 06. The number was skipped when the descent was
re-shot in the day palette, and no image was deleted. Every row below is a file that exists
in this folder, and every file in this folder has a row.

| Frame | Page | Viewport | Theme | What it shows |
|-------|------|----------|-------|---------------|
| `01_street.png` | index.html | 1500×950 | night | Street level: the name, the tagline, `Алты сызық, 26 станция, үш тіл`, the entrance sign, the skyline. |
| `02_entrance.png` | index.html | 1500×950 | night | The pavilion at −1 m, gauge reading `КӨШЕ ДЕҢГЕЙІ`. |
| `03_well.png` | index.html | 1500×950 | night | −8 m: the shaft closes over the entrance plate. |
| `04_escalator.png` | index.html | 1500×950 | night | −15 m: steps, glass balustrades, handrails, `ТӨМЕН ТҮСЕМІЗ`. |
| `05_concourse.png` | index.html | 1500×950 | night | −24 m: the concourse hall, lamps and frieze, `Вестибюль`. |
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
| `21_entrance_day.png` | index.html | 1500×950 | day | −3 m: the pavilion on the day palette, `Станция кіреберісі`. |
| `22_stairs_day.png` | index.html | 1500×950 | day | −10 m: stairs down, the entrance plate fading behind it. |
| `23_escalator_day.png` | index.html | 1500×950 | day | −17 m: the escalator on the day palette. |
| `24_concourse_day.png` | index.html | 1500×950 | day | −24 m: the concourse on the day palette, the network section beginning under it. |
| `25_map_day.png` | index.html | 1500×950 | day | The network schema on the day palette with the ridden counter `Жүрілген: 5 / 26`. |
| `26_nodict_release.png` | index.html | 1500×950 | day | The same page with every locale file blocked at the network: the notice in Kazakh, the markup text intact, no dictionary key anywhere. TC-33. |
| `27_nodict_line.png` | projects.html | 1500×950 | day | A line page in the same state: heading, lead and controls from the markup, the parts that are built from keys switched off rather than left empty. |

## What these frames are not

They are frames from my machine, not from the published site. The brief asks for
screenshots of the hosted pages too, and those come after the upload; when they exist
they go in `docs/evidence/live/` with the URL and the date in the caption.

A screenshot proves what a page looked like at one scroll position and one viewport.
It does not prove the ride works: that is what `docs/evidence/verify.json` records,
and the two are deliberately separate evidence.
