# Deployment

Target: a free InfinityFree subdomain over HTTPS, plain static files, no build step, no
database, no paid service. Nothing here was bought.

| Field | Value |
|-------|-------|
| Host | InfinityFree, free tier |
| Account | mine, panel at `dash.infinityfree.com`, the same account that holds the two sites below. Its `if0_` username is deliberately not written here: this repository is public, and the account id is the half of a login that a stranger can use |
| Address | **https://smesh-metro.infinityfreeapp.com** |
| Release | git tag `v1.0` + `git archive` of the same commit |
| Status | **published 2026-12-05**, archive built 14:33Z, extracted 14:47Z, first live check 14:53Z |

The subdomain is the third one on that account, next to `family-budget.infinityfreeapp.com`
and `safe-campus.infinityfreeapp.com`. Adding a domain to an existing account was the plan
because the free plan caps how many accounts one e-mail may hold, and it turned out to also
give each domain its own directory: the panel reports the directory of this site as
`smesh-metro.infinityfreeapp.com/htdocs`, and the two older sites still answer with their own
content, checked before anything was uploaded.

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

What actually happened is one step shorter and safer than that list. The whole release went up
as `build/smesh-metro-htdocs.zip`, 47 entries, 41 files, built by `tools/package.cjs` from the
repository and checked byte-for-byte by `tools/package.cjs --check` before it left the machine.
The file manager extracted it into an empty `htdocs` of a domain that no visitor had reached yet,
answered `Extraction complete! 41 files extracted`, and only then was the address opened. The
ordering rule stays in this document because it is the rule for the case that matters, a rebuild
uploaded onto a live site file by file, and the next upload will follow it. For this one it was
satisfied by construction: there was no half-built state for anyone to land in, and the byte
comparison in section 3 is what proves the finished state.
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

Checks 9 and 10 run against `http://localhost:8123` for the recorded evidence, and check 10 is
repeated against the live domain with `--base=https://smesh-metro.infinityfreeapp.com`. Both
runs are kept, not one over the other: `docs/evidence/verify.json` is the local build at
15:28:12Z and `docs/evidence/live-verify.json` is the same 36 cases against the deployed files
at 14:53:32Z, and the live run answers **36/36**, TC-36 among them, so the card placement of
`docs/testing.md` section 3i is what the host actually serves. `docs/evidence/live-audit.json`
is the 104 geometry and motion reads against the same URL at 14:53:39Z with every failing
column at zero, and `docs/evidence/perf-live.json` is the descent, map-hover and ride scenarios
on the live page at 14:57:59Z. The local pair was recorded again after the upload, at 15:28Z and
15:32Z, so that the numbers in `docs/testing.md` name a run on the tree that was actually put on
the host rather than on the one immediately before it.

The byte comparison was done inside a real tab rather than from a command line, because of the
challenge page above. Each of the 41 release files was fetched with `cache: 'no-store'` and its
`arrayBuffer` byte length compared with the file in `build/htdocs`: **40 of 40 byte-exact**,
495174 bytes served, zero mismatches. The 41st is `.htaccess`, which the server refuses to hand
out to a browser at all; it is present in the file manager listing at 1.39 KB, which is the
presence check the checklist asks for and nothing more.

### What the live numbers do and do not say

`perf-live.json` records the descent at p95 8.2 ms with **0 of 1312 frames past 20 ms**, against
a local p95 of 4.4 ms. The budget line in that file calls the run `OVER BUDGET`, and the reason
is the shape of the cap: it is 5.3 ms, derived from the 4.2 ms frame clock the tool measured on
this machine while idle, so a live page that paints a quarter slower than my own monitor trips it
without dropping a single frame. What NFR-12 binds the unthrottled run to is a p95 within a quarter
of that machine's own idle clock and no frame past 50 ms, and the live page satisfies the second
clause with all 1312 of its frames, none over 50 ms and none over 20 ms either; it is the first
clause, measured against my monitor rather than against the visitor's, that reads red. The cadence
difference is written here rather than smoothed over, because the local recordings in
`docs/testing.md` section 3b are the ones the requirement is judged against.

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

After the site is verified live, the release is named:

```
git tag -a v1.0 -m "TSIS #01 submission build, published at https://smesh-metro.infinityfreeapp.com"
git archive --format=zip -o build/02_Source.zip HEAD
```

The tag points at the commit whose release tree is the set of bytes the host serves, which is the
claim the byte comparison in section 3 is the evidence for. The repository is public at
`https://github.com/SmeshTV/smesh-metro`, pushed on 2026-12-05 because I said to push it, and
`README.md` carries the same address and names the same tag so the report, the tag, the archive
and the live site name one version.

The archive is checked by using it, not by listing it. Extracted to a scratch folder it holds
150 files, and from inside that folder `node tools/check.cjs` answers `ALL CHECKS PASSED` and
`node tools/verify.cjs` answers 36/36 against a server started from the same extraction, TC-36
among them, which is the case only the card of section 3i can satisfy. That
is also the run that found the harness defect in `docs/testing.md` section 1: the first time,
the suite answered 29/35 because it had attached to a PDF tab, and the number was about the
bench rather than the build.

The archive goes into the submission folder together with the report. Nothing in this section is
reconstructed after the fact: the tag, the archive, the four attachments and the live address all
come from the same afternoon, and the tag is what `README.md`, the demo notes and the mail all
point at.

## 6. Who did what in the panel

The panel login is mine and nobody else's: the session had expired, and the assistant was told
to stop at the login screen rather than handle credentials. Once I was in, the assistant worked
the account through a browser tab I had opened: it created the subdomain on the existing account,
chose the name `smesh-metro` after I told it to put a third domain next to the two I already had
and left the naming to it, uploaded and extracted the archive, and then ran every check in
section 3 from inside that same browser. I did not click through the file manager by hand, and
this document says so rather than implying I did.

What is still mine, and cannot be delegated to a tool: opening the live address as a visitor and
deciding whether it feels right, and the mail with the four attachments. The partner test in
`docs/partner-test.md` happened on 2026-12-06 with a real person on their own phone, and it is
recorded there with the seven tasks it could not cover.
