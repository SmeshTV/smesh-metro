# Deployment

Target: a free InfinityFree subdomain over HTTPS, plain static files, no build step, no
database, no paid service. Nothing here was bought.

| Field | Value |
|-------|-------|
| Host | InfinityFree, free tier |
| Account | mine, panel at `dash.infinityfree.com` |
| Address | filled in by the deployment commit below |
| Release | git tag + archive of the same commit |
| Status | **not published yet** |

## 1. What gets uploaded

Everything in the repository except `.git`, `docs/`, `tools/` and the dot-files that the
host ignores. Measured by gate check 10: **485 KB** for the whole site in 41 files: 10 HTML pages,
8 JavaScript modules, 5 stylesheets, 3 locale JSON files, 12 woff2 font subsets, the favicon,
`robots.txt` and `.htaccess`.

The server needs these paths present:

```
htdocs/
  index.html  education.html  courses.html  projects.html
  experience.html  life.html  future.html
  contact.html  privacy.html  404.html
  robots.txt  .htaccess
  assets/css/{base,home,ride,pages,fonts}.css
  assets/js/{data,i18n,chrome,map,ride,home,contact,static}.js
  assets/fonts/*.woff2
  assets/img/favicon.svg
```

`docs/` and `tools/` stay out of `htdocs/`. They are part of the submission, not of the
running site, and a public folder holding my own test scripts and process documents is
information I chose not to publish. The repository keeps them.

## 2. Upload order, and why it matters

The pages import ES modules by relative path. If `index.html` arrives before `assets/`
exists, the first visitor gets a page that loads but has no behaviour. So:

1. Create the subdomain on an existing hosting account. Adding a subdomain is cheaper than
   creating an account, and the free plan caps how many accounts one e-mail may hold.
2. Open the file manager through the single-sign-on link on the account page. The raw
   file-manager URL asks for a username and password that the panel does not show me.
3. Upload `assets/` first, as one archive, extracted inside `htdocs/assets` so the folder
   structure survives. Then `locales/`. Then the HTML files, then `.htaccess` and
   `robots.txt`.
4. Nothing is edited in the hosting editor afterwards. If a file needs a change, the change
   goes into the repository and the file is re-uploaded from there, so the deployed bytes
   always match a commit.

## 3. Verification after publishing

The order of these checks is not decoration. On the free plan, the **first** request to a
new domain is answered with a JavaScript challenge page, and the client is then redirected
to the same path with `?i=1` appended. Two consequences:

- A plain HTTP client without the cookie sees the challenge at status 200, so "curl says
  200" proves nothing about my files. The site has to be verified from a real browser tab.
- That redirect drops the URL fragment. A deep link such as
  `.../projects.html#L3-04` opened by someone who has never visited the domain lands on
  `projects.html` at the first station instead of at station four.

Checklist, run in a browser:

| # | Check | Expected |
|---|-------|----------|
| 1 | Open the domain over `https://` | padlock, no mixed-content warning |
| 2 | Console on the landing page | no errors, no 404 for a font or a module |
| 3 | Each of the 10 pages in each of the 3 languages | text present, no raw key names |
| 4 | A station address in a fresh tab, after the domain is warm | opens that station |
| 5 | Unknown URL, e.g. `/no-such-station.html` | my `404.html`, not the host's default page |
| 6 | Contact form submit | the mail client opens with a prefilled message, and if the browser refuses the hand-off the composed `mailto:` link is still on the page to take by hand |
| 7 | Phone at 390 px | no sideways scroll, header fits |
| 8 | `robots.txt` and `.htaccess` reachable as files, not served as text | presence only |
| 9 | `node tools/check.cjs` against the repository | 17/17 |
| 10 | `node tools/verify.cjs` against the live base URL | 36/36 |

Checks 9 and 10 run against `http://localhost:8123` for the recorded evidence, and check 10
is repeated against the live domain with `--base=https://<address>` once the site is up. The
domain still serves the build from before the station card of `docs/testing.md` section 3i, so
the live repeat of check 10 belongs to the next upload rather than to this one: TC-36 asserts
the placement this tree makes, and against the files that are up there it would go red.

## 4. Hosting limits I accept and write down

| Limit | Effect on this site | Where a visitor sees it |
|-------|---------------------|-------------------------|
| First-visit JS challenge rewrites the URL and drops the fragment | a cold deep link opens the line, not the station | `privacy.html` and this document; the line page always shows a working station, so nothing breaks |
| `mail()` and outbound PHP mail are disabled | the contact form cannot send from the server | the form composes a `mailto:` and copies the text instead; the page states there is no server |
| Free HTTPS with automatic certificates | none, this is what I wanted | the address bar |
| Shared hosting, no Node runtime, no build step | the site is plain files by design | `README.md` |
| Free tier may sleep or throttle a busy site | a first load can be slower than the 485 KB suggests | reflection in the report |
| Disk and bandwidth caps on the free plan | 485 KB is well inside them; no photographs or video are hosted | gate check 10 |
| The host may inject its own ads or notices on some plans | checked after publishing; none observed on my existing two sites | noted here if it changes |

## 5. Tag and archive

The upload artifact is built by a tool, not by hand, so the bytes the host receives are a
function of the repository:

```
node tools/package.cjs           # build/htdocs/ + build/smesh-metro-htdocs.zip
node tools/package.cjs --check   # re-reads the archive and compares every byte
```

`tools/package.cjs` copies exactly the 41 release files in the upload order of section 2,
writes them into a zip whose entry names use forward slashes, and refuses to run if a file
listed in section 1 is missing. The reason it is hand-written: PowerShell's `Compress-Archive`
puts backslashes into the entry names on this machine, and the hosting extractor then creates a
file called `assets\css\base.css` instead of a folder called `assets`. Verified two ways after
building: the packager's own reader, and a fresh extraction with `Expand-Archive`, which
returned 41 files whose bytes match the repository, `.htaccess` included.

After the site is verified live:

```
git tag -a v1.0-submission -m "TSIS #01 submission build, published at <address>"
git archive --format=zip -o ../SmeshMetro_v1.0.zip HEAD
```

The archive is checked by using it, not by listing it. Extracted to a scratch folder it holds
139 files, and from inside that folder `node tools/check.cjs` answers `ALL CHECKS PASSED` and
`node tools/verify.cjs` answers 36/36 against a server started from the same extraction, TC-36
among them, which is the case only the card of section 3i can satisfy. That
is also the run that found the harness defect in `docs/testing.md` section 1: the first time,
the suite answered 29/35 because it had attached to a PDF tab, and the number was about the
bench rather than the build.

The archive goes into the submission folder together with the report. The repository is
pushed to GitHub only after I approve it, and the commit hash of the published build is
written into `README.md` here so the report, the tag and the live site name the same
version.

## 6. What remains for me to do

Logging into the hosting panel, choosing the subdomain name, and solving the captcha are
mine; the assistant does not touch the account. After that the table at the top of this
file gets its address and date, the tag is created, and the screenshots are taken from the
live site rather than from my laptop.
