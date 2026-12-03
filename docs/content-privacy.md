# Content, privacy and ethics

Two questions this file answers for every piece of the site: does the site have the
right to show this, and what happens if it is wrong.

## 1. Where the data goes

There is no database, no server code and no analytics. The only writes are to
`localStorage` in the visitor's own browser:

| Key | Written when | Contains | Leaves the device |
|-----|--------------|----------|-------------------|
| `smetro.lang` | the language button is used | `kk`, `ru` or `en` | never |
| `smetro.theme` | the theme button is used | `day` or `night` | never |
| `smetro.ridden` | a station card is shown | a list of station ids | never |
| `smetro.sound` | the sound button is used | on or off | never |

A contact attempt is not stored either. The form composes a `mailto:` link and copies
text to the clipboard, so the message exists only in the visitor's own mail client.
The hidden honeypot field `f-org` is never read for any purpose except deciding to
drop the submission.

No cookie is set. No fingerprinting: the page reads `prefers-color-scheme` and
`prefers-reduced-motion`, which is a media query, not an identifier.

## 2. Content inventory

| Item on the site | Source | Right to publish | Risk if wrong | Mitigation |
|------------------|--------|------------------|---------------|------------|
| My name, and the site title | me | mine | impersonation | the name also appears in the coursework submission |
| Schools I attended (№130 gymnasium, Eurasia Lyceum, Dostyq school, KBTU) | my own history | public institutions, factual mention of attendance | a claim about an institution | only "I studied here", nothing attributed to them |
| Courses I have taken, with KBTU course titles | my transcript, not published | course names are public catalogue titles | misrepresenting the curriculum | course list kept to what the transcript holds; grades never appear |
| Projects, with stack lists | my own repositories | mine, code is MIT | overclaiming what a project does | public repositories are linked only where they are actually public; private ones say "private" and show no link |
| Public repository links | github.com/SmeshTV | mine | dead link | checked by `tools/check.cjs` and by TC-06/TC-08 |
| Mastercard competition, ORTAQ 2026 | my own participation | naming the organiser in a factual sentence | implying an award I did not win | the wording says "selected" and "submitted", not "winner" |
| My Discord server, Telegram, Reddit, LinkedIn, e-mail | my accounts | mine | spam or impersonation | linked with `rel="me"`, no other person's handle is published |
| Walking as a hobby | me | mine | none | one line, no photograph |
| Teammates on the Smart Campus practice | not named | they did not consent to appear | privacy of third parties | no names, no roles tied to a person; only "a team with pull requests and review" |
| Screenshots of chats, documents, dashboards | not present | would need consent of everyone visible | personal data of others | none published, and `check.cjs` has a rule against a student ID, GPA or phone pattern |
| Fonts Manrope and Unbounded | Google Fonts, OFL 1.1 | license allows bundling | license breach | `THIRD_PARTY_LICENSES.md`, self-hosted subsets, names unchanged |
| Every drawing (map, roundel, train, 404 art) | drawn for this site | mine | copyright claim | no icon pack or stock art is used |

## 3. Risk assessment

Scale: likelihood and impact are 1 (low) to 5 (high). Risk is the product.

| ID | Risk | Likelihood | Impact | Score | Treatment |
|----|------|-----------|--------|-------|-----------|
| R-01 | A future edit publishes a grade, a student ID or a phone number | 2 | 5 | 10 | reduced by `check.cjs` rule #9, which fails the build on those patterns |
| R-02 | A translation is added to one language only, so a visitor sees a raw key | 3 | 3 | 9 | reduced by key parity checks #1-#5 and TC-21 |
| R-03 | A claim about a project is stronger than the repository supports | 2 | 4 | 8 | reduced by linking only public repositories, and by the "private" chip |
| R-04 | A third party appears in a screenshot or text without consent | 1 | 5 | 5 | avoided entirely: no photographs, no names of other people |
| R-05 | A CDN font or script is added later, quietly breaking the privacy promise | 2 | 4 | 8 | reduced by `check.cjs` rule #8, which fails on any external `src` or `href` outside a short allowlist |
| R-06 | The free host injects its own advertising or challenge page, so the site is not what I promised | 4 | 2 | 8 | accepted and documented in `docs/deployment.md`; a paid host is not an option for a coursework project |
| R-07 | Deep links break because the host strips the URL fragment on a cold visit | 4 | 2 | 8 | accepted; the ride works from the page itself, and the limitation is written down |
| R-08 | The animation makes a visitor ill (motion sensitivity) | 2 | 4 | 8 | reduced by `prefers-reduced-motion`, the list view, and keyboard navigation |
| R-09 | AI-written text in three languages says something I cannot defend | 3 | 4 | 12 | reduced by me reviewing every locale line, and by the disclosure on the privacy page and in the report |
| R-10 | The site is copied and presented as someone else's portfolio | 2 | 2 | 4 | accepted; the license separates my code from my personal content |

The highest score, R-09, is the one that touches the grading directly, which is why
`docs/ai-workflow.md` records what the assistant was told and what I refused.

## 4. Ethics statements

**Disclosure.** The site was built with an AI coding assistant, Qoder Desktop. That is
stated on the privacy page in three languages, in the report, and in `AGENTS.md` for
any future session. Nothing on the site claims the work was done without help.

**Truthfulness.** No project is described beyond what its repository shows. Line six
is marked as under construction instead of being presented as finished. Where a project
is private, the site says so instead of inventing a link.

**Minimality.** The visitor's browser stores four values and the site does not learn
anything about them. The depth of the interaction (which stations were ridden) stays on
their device.

**Access.** Three languages, both light and dark themes, keyboard-only operation, a
non-animated list view of the same content, and reduced-motion support. The interface
was tested at 390 px because that is what a student actually uses.

**No dark patterns.** The sound is off until asked for. The form does not prefill
anything. There is no newsletter, no popup, no share coercion, no "others are viewing
this".

## 5. Rules for future changes

Anything added later must satisfy these before it is committed:

1. No new personal data about anyone except me.
2. No name of a teammate, classmate or employer without their written permission.
3. No photograph of a screen that shows a chat.
4. No claim about a project that its own repository does not support.
5. No third-party request at runtime.
6. Every new string in all three dictionaries, checked by `node tools/check.cjs`.
