# Third-party material

Everything here is either written for this project or comes from an open source
whose license allows exactly this kind of use. The site contacts no third party
at runtime: the two font families below are self-hosted as woff2 subsets, so a
visit never sends a request to another domain.

## Fonts

### Manrope

- Used for: body text, interface labels, station names.
- Weights in the repo: 400, 600, 800. Subsets: latin, cyrillic, cyrillic-ext.
- Files: `assets/fonts/Manrope-*.woff2`, declared in `assets/css/fonts.css`.
- Source: [Google Fonts](https://fonts.google.com/specimen/Manrope), upstream
  [google/fonts/ofl/manrope](https://github.com/google/fonts/tree/main/ofl/manrope).
- Copyright: `Copyright 2018 The Manrope Project Authors`
  (https://github.com/googlefonts/manrope).
- License: SIL Open Font License 1.1 — https://openfontlicense.org
- What the license requires here: the fonts may be bundled with the site, they
  may not be sold on their own, and the name "Manrope" may not be reused for a
  modified version. Neither rule is broken: the files are unmodified subsets and
  travel with this notice.

### Unbounded

- Used for: the display type, the station nameplates and the LED-style headers.
- Weight in the repo: 700. Subsets: latin, cyrillic, cyrillic-ext.
- Files: `assets/fonts/Unbounded-*.woff2`.
- Source: [Google Fonts](https://fonts.google.com/specimen/Unbounded), upstream
  [google/fonts/ofl/unbounded](https://github.com/google/fonts/tree/main/ofl/unbounded).
- Copyright: `Copyright 2022 The Unbounded Project Authors`
  (https://github.com/googlefonts/unbounded). Designed by Studio Koto and NaN.
- License: SIL Open Font License 1.1 — https://openfontlicense.org

The full OFL 1.1 text is published by the SIL at the link above; both projects
ship it in their repository.

## Everything else

- **Icons, the metro map, the roundel, the train glyph, the 404 artwork**:
  drawn as inline SVG for this project. No icon pack, no stock art.
- **CSS reset and animations**: written by hand, no framework.
- **JavaScript**: plain ES modules, no library, no build step. The only runtime
  APIs used are DOM, History, WebAudio and localStorage.
- **Text**: written by me. The Russian, Kazakh and English dictionaries in
  `locales/` were drafted by me and reviewed with an AI assistant, which is
  disclosed in `docs/ai-workflow.md` and on the privacy page of the site.
- **No photos of other people** and no screenshots containing private chats are
  published here.

## Linked, not bundled

Links to github.com, linkedin.com, t.me and the project repositories are plain
hyperlinks. Those sites have their own terms; nothing from them is downloaded
into this repository.
