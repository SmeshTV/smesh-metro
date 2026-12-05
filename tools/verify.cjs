/* SMESH METRO - tools/verify.cjs
 * The browser half of the testing. check.cjs reads the files; this one opens the
 * pages in Chrome over the DevTools protocol, clicks, presses keys, resizes the
 * window and asks the live page what happened. Node only, no packages.
 *
 *   1. start Chrome with a throwaway profile and an open debugging port:
 *      chrome.exe --headless=new --remote-debugging-port=9222 --user-data-dir=%TEMP%/smetro-test
 *   2. serve this folder:  node tools/serve.cjs
 *      (not a stock dev server: tools/serve.cjs answers a missing path with
 *      404.html at status 404 the way .htaccess ErrorDocument does, which is
 *      what TC-32 asserts)
 *   3. run the suite:      node tools/verify.cjs [--base=http://localhost:8123] [--port=9222] [--only=TC-08]
 *
 * It prints one line per case and writes the raw values to docs/evidence/verify.json,
 * which is the file docs/testing.md quotes. Exits 1 when a case fails.
 */

const fs = require('fs');
const path = require('path');

const argv = {};
process.argv.slice(2).forEach((a) => {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
});

const BASE = (argv.base || 'http://localhost:8123').replace(/\/$/, '');
const PORT = argv.port || '9222';
const ONLY = argv.only ? argv.only.split(',') : null;
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'evidence');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------------------------------------------------------- the cases
   probe is the body of an async function that runs inside the page and returns
   what the test measured; pass decides whether that measurement is correct.   */
const CASES = [
  {
    id: 'TC-01', req: 'FR-01 FR-02 NFR-01', page: '/index.html', name: 'home boots, announces itself and logs nothing',
    probe: `return {
      ready: document.body.classList.contains('ready'),
      lang: document.documentElement.lang,
      title: document.title,
      lines: document.querySelectorAll('.nav a').length,
      stations: [...document.querySelectorAll('#network .stations .hit')].length
    };`,
    pass: (v) => v.ready && ['kk', 'ru', 'en'].includes(v.lang) && v.title.includes('Smesh Metro') && v.lines === 7 && v.stations === 26,
    clean: true
  },
  {
    id: 'TC-02', req: 'FR-03 NFR-05', page: '/index.html', name: 'scrolling drives the descent from 0 m to the concourse',
    /* The depth number lives on each layer now instead of on the sticky view, so
       the case reads both: the summary the view publishes for scripts, and the
       property the tunnel layer is actually drawing with. */
    probe: `const view = document.querySelector('.descent__view');
      const tunnel = document.querySelector('.descent__tunnel');
      const gauge = document.querySelector('.gauge__num');
      const read = () => ({ pct: Number(view.dataset.p || 0), layer: Number(tunnel.style.getPropertyValue('--p') || 0),
        depth: gauge ? gauge.textContent : '', stage: document.querySelector('.gauge__stage').textContent });
      window.scrollTo({ top: 0, behavior: 'instant' });
      await new Promise(r => setTimeout(r, 400));
      const top = read();
      const wrap = document.querySelector('.descent');
      const end = window.scrollY + wrap.getBoundingClientRect().top + wrap.offsetHeight - window.innerHeight + 60;
      /* the page scrolls smoothly, so the jump has to be instant or the rAF
         handler would be sampled while the animation is still running */
      window.scrollTo({ top: end, behavior: 'instant' });
      await new Promise(r => setTimeout(r, 700));
      const bottom = read();
      return { top, bottom };`,
    pass: (v) => v.top.pct <= 1 && Number(v.top.layer) < 0.02 && v.bottom.pct >= 99 &&
      Number(v.bottom.layer) > 0.9 && v.bottom.depth === '-24 m' && v.top.stage !== v.bottom.stage,
    clean: true
  },
  {
    id: 'TC-34', req: 'FR-03 NFR-05', page: '/index.html', name: 'the shaft reveals one stage at a time as the depth grows',
    /* The regression this guards is a silent one: a depth number written where the
       CSS cannot read it leaves every layer frozen at its first frame, and the page
       still looks alive because the map and the board below work perfectly. */
    probe: `const q = (s) => document.querySelector(s);
      const look = () => ({
        street: getComputedStyle(q('.descent__street')).opacity,
        concourse: getComputedStyle(q('.descent__concourse')).opacity,
        escalator: getComputedStyle(q('.descent__escalator')).opacity,
        pave: getComputedStyle(q('.descent__pave')).opacity,
        mark: q('.gauge__mark').style.transform
      });
      window.scrollTo({ top: 0, behavior: 'instant' });
      await new Promise(r => setTimeout(r, 500));
      const start = look();
      const wrap = q('.descent');
      const mid = window.scrollY + wrap.getBoundingClientRect().top + (wrap.offsetHeight - window.innerHeight) * 0.6;
      window.scrollTo({ top: mid, behavior: 'instant' });
      await new Promise(r => setTimeout(r, 500));
      const middle = look();
      window.scrollTo({ top: window.scrollY + wrap.offsetHeight, behavior: 'instant' });
      await new Promise(r => setTimeout(r, 500));
      const end = look();
      return { start, middle, end };`,
    pass: (v) => Number(v.start.street) > 0.9 && Number(v.start.concourse) < 0.05 &&
      Number(v.start.pave) > 0.5 && Number(v.middle.escalator) > 0.5 &&
      Number(v.middle.street) < 0.05 && Number(v.end.concourse) > 0.9 &&
      /translateY/.test(v.end.mark) && v.end.mark !== v.start.mark,
    clean: true
  },
  {
    id: 'TC-03', req: 'FR-04', page: '/index.html', name: 'departures board offers all six lines with their terminus',
    probe: `const rows = [...document.querySelectorAll('#board .board__row')];
      return { rows: rows.length, stops: rows.map(r => r.querySelector('.board__stops').textContent), flapCells: rows[0].querySelectorAll('.board__flap i').length };`,
    pass: (v) => v.rows === 6 && v.stops.every((s) => /^\d+ /.test(s)) && v.flapCells > 3,
    clean: true
  },
  {
    id: 'TC-04', req: 'FR-05 NFR-06', page: '/index.html', name: 'switching language re-renders the chrome and the board',
    probe: `const before = document.querySelector('.nav a[data-nav="L3"]').textContent.trim();
      const theme0 = document.documentElement.lang;
      document.querySelector('#langs button[data-lang="en"]').click();
      await new Promise(r => setTimeout(r, 900));
      const after = document.querySelector('.nav a[data-nav="L3"]').textContent.trim();
      const board = document.querySelector('#board .board__line').textContent.trim();
      return { before, after, lang: document.documentElement.lang, saved: localStorage.getItem('smetro.lang'), board, theme0 };`,
    pass: (v) => v.before !== v.after && v.lang === 'en' && v.saved === 'en' && /[A-Za-z]/.test(v.board),
    clean: true,
    finally: `localStorage.setItem('smetro.lang','kk');`
  },
  {
    id: 'TC-05', req: 'FR-06 NFR-04', page: '/index.html', name: 'theme toggle changes the palette and is remembered',
    probe: `const btn = document.getElementById('themeBtn');
      const startTheme = document.documentElement.getAttribute('data-theme');
      const startBg = getComputedStyle(document.body).backgroundColor;
      btn.click();
      await new Promise(r => setTimeout(r, 400));
      return { startTheme, startBg, theme: document.documentElement.getAttribute('data-theme'), bg: getComputedStyle(document.body).backgroundColor, saved: localStorage.getItem('smetro.theme'), label: btn.getAttribute('aria-label') };`,
    pass: (v) => v.startTheme !== v.theme && v.startBg !== v.bg && !!v.saved && v.label.length > 8 && !/^ui\./.test(v.label),
    clean: true
  },
  {
    id: 'TC-06', req: 'FR-01 FR-02', page: '/projects.html', name: 'a line page opens at the first station with the way back disabled',
    probe: `return {
      ready: document.body.classList.contains('ready'),
      no: document.querySelector('#card .nameplate__no').textContent,
      name: document.querySelector('#card .nameplate__name').textContent,
      led: document.getElementById('ledV').textContent,
      pos: document.getElementById('pos').textContent,
      prevDisabled: document.getElementById('prevBtn').disabled,
      dots: document.querySelectorAll('#strip .hit').length,
      viewBox: document.querySelector('#strip svg').getAttribute('viewBox')
    };`,
    pass: (v) => v.ready && v.no === '1' && v.name.length > 2 && v.dots === 8 && v.prevDisabled === true && /^0 0 \d{3,4} 78$/.test(v.viewBox),
    clean: true
  },
  {
    id: 'TC-07', req: 'FR-07 NFR-05 NFR-07', page: '/projects.html', name: 'the right arrow runs the doors and lands on the next station',
    probe: `const t0 = Date.now();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await new Promise(r => setTimeout(r, 400));
      const midDoors = document.getElementById('stage').dataset.doors;
      await new Promise(r => setTimeout(r, 2600));
      return {
        elapsed: Date.now() - t0,
        doorsSeen: midDoors,
        no: document.querySelector('#card .nameplate__no').textContent,
        hash: location.hash,
        doorsNow: document.getElementById('stage').dataset.doors
      };`,
    pass: (v) => v.doorsSeen === 'shutting' && v.no === '2' && v.hash === '#L3-02' && v.doorsNow === 'idle' && v.elapsed < 4200,
    clean: true
  },
  {
    id: 'TC-08', req: 'FR-08', page: '/projects.html', name: 'clicking a station on the strip map travels there',
    probe: `const g = document.querySelectorAll('#strip .hit')[6];
      /* an SVG group has no click() method, so the real event is dispatched */
      g.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 2600));
      return { no: document.querySelector('#card .nameplate__no').textContent, hash: location.hash, done: document.querySelectorAll('#strip .dot.done').length };`,
    pass: (v) => v.no === '7' && v.hash === '#L3-07' && v.done === 6,
    clean: true
  },
  {
    id: 'TC-09', req: 'FR-09', page: '/projects.html#L3-04', name: 'a station address opens that station directly',
    probe: `return { no: document.querySelector('#card .nameplate__no').textContent, name: document.querySelector('#card .nameplate__name').textContent, hash: location.hash };`,
    pass: (v) => v.no === '4' && v.hash === '#L3-04' && v.name.length > 2,
    clean: true
  },
  {
    id: 'TC-10', req: 'FR-10 NFR-07', page: '/projects.html', name: 'the terminus hands the visitor to the next line',
    /* the button navigates, which destroys the page the probe is running in, so
       the measurement is taken in a second evaluation after the arrival */
    probe: `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await new Promise(r => setTimeout(r, 2900));
      const next = document.getElementById('nextBtn');
      sessionStorage.setItem('tc10', JSON.stringify({
        no: document.querySelector('#card .nameplate__no').textContent,
        label: next.querySelector('.lbl').textContent,
        disabled: next.disabled
      }));
      next.click();
      return true;`,
    reload: true,
    then: `const before = JSON.parse(sessionStorage.getItem('tc10') || '{}');
      sessionStorage.removeItem('tc10');
      return Object.assign(before, {
        path: location.pathname.split('/').pop(),
        no2: document.querySelector('#card .nameplate__no').textContent,
        kicker: document.getElementById('lineKicker').textContent
      });`,
    pass: (v) => v.no === '8' && v.disabled === false && v.path === 'experience.html' && v.no2 === '1',
    clean: true
  },
  {
    id: 'TC-11', req: 'FR-11', page: '/projects.html', name: 'list view shows every station and marks the current one',
    probe: `document.getElementById('listBtn').click();
      await new Promise(r => setTimeout(r, 600));
      return {
        rows: document.querySelectorAll('#lv .lv__row').length,
        stageHidden: document.getElementById('stage').hidden,
        current: [...document.querySelectorAll('#lv .lv__row')].filter(r => r.getAttribute('aria-current') === 'true').length,
        numbered: [...document.querySelectorAll('#lv .lv__no')].filter(n => n.textContent.length === 5 && n.textContent.slice(0, 3) === 'L3-').length
      };`,
    pass: (v) => v.rows === 8 && v.stageHidden && v.current === 1 && v.numbered === 8,
    clean: true
  },
  {
    id: 'TC-12', req: 'FR-06', page: '/index.html', name: 'ridden stations survive a reload and appear on the ticket',
    probe: `localStorage.setItem('smetro.ridden', JSON.stringify(['L1-01','L1-02','L3-04']));
      location.reload();
      return true;`,
    reload: true,
    then: `return { stored: JSON.parse(localStorage.getItem('smetro.ridden')).length, ticket: document.getElementById('ticket') ? document.getElementById('ticket').hidden : null, filled: [...document.querySelectorAll('#network .stations circle.stg')].filter(c => c.getAttribute('fill')).length };`,
    pass: (v) => v.stored === 3 && v.ticket === false && v.filled >= 3,
    clean: true
  },
  {
    id: 'TC-13', req: 'NFR-03', page: '/projects.html', name: 'at phone width the header fits and the map keeps real pixels',
    width: 390, height: 844, mobile: true,
    probe: `const top = document.querySelector('.top__in');
      return { overflow: top.scrollWidth - top.clientWidth, viewBox: document.querySelector('#strip svg').getAttribute('viewBox'), dots: document.querySelectorAll('#strip .hit').length, bodyScroll: document.documentElement.scrollWidth - window.innerWidth };`,
    pass: (v) => v.overflow <= 0 && /^0 0 (3\d\d|2\d\d) 78$/.test(v.viewBox) && v.dots === 8 && v.bodyScroll <= 1,
    clean: true
  },
  {
    id: 'TC-14', req: 'FR-07 NFR-05', page: '/education.html', name: 'with reduced motion the trip jumps instead of animating',
    media: 'reduce',
    probe: `const t0 = Date.now();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await new Promise(r => setTimeout(r, 250));
      return { elapsed: Date.now() - t0, no: document.querySelector('#card .nameplate__no').textContent, doors: document.getElementById('stage').dataset.doors, reduced: document.documentElement.classList.contains('reduced') };`,
    pass: (v) => v.reduced && v.no === '2' && v.doors !== 'shutting' && v.elapsed < 400,
    clean: true
  },
  {
    id: 'TC-15', req: 'FR-12', page: '/contact.html', name: 'an empty message is refused with readable, translated reasons',
    probe: `document.getElementById('cform').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 300));
      const texts = ['e-name', 'e-mail', 'e-msg'].map(id => document.getElementById(id).textContent.trim());
      const invalid = ['f-name', 'f-mail', 'f-msg'].filter(id => document.getElementById(id).getAttribute('aria-invalid') === 'true').length;
      return { texts, invalid, lang: document.documentElement.lang };`,
    pass: (v) => v.texts.every((t) => t.length > 3) && v.invalid === 3,
    clean: true
  },
  {
    id: 'TC-16', req: 'FR-12', page: '/contact.html', name: 'a valid message is composed, a bot field is swallowed silently',
    probe: `const set = (id, val) => { const el = document.getElementById(id); el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); };
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const submit = () => document.getElementById('cform').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      const okBox = document.getElementById('formOk');
      const link = document.getElementById('mailtoLink');
      const row = document.getElementById('mailtoRow');
      set('f-name', 'Test Visitor'); set('f-mail', 'visitor@example.com'); set('f-msg', 'I rode line three and liked station four.');
      /* the hidden field is filled first, while no cooldown has run yet. If the
         honeypot test is ever removed, this submit composes a real message and
         the case goes red; doing it the other way round, the cooldown hid the
         bug behind an unchanged link. */
      set('f-org', 'spam bot');
      submit(); await wait(350);
      const bot = { href: link.getAttribute('href'), shown: !row.hidden };
      set('f-org', '');
      submit(); await wait(450);
      const href = link.getAttribute('href') || '';
      const all = decodeURIComponent(href);
      const body = (href.split('&body=')[1] || '').replace(/\\+/g, ' ');
      return {
        botSwallowed: bot.href === '#' && !bot.shown,
        composed: {
          to: href.startsWith('mailto:smeshtrend@gmail.com?subject='),
          shown: !row.hidden,
          quoted: decodeURIComponent(body).includes('I rode line three'),
          leaked: /spam bot/i.test(all)
        },
        okShown: !okBox.hidden && okBox.textContent.length > 5,
        page: location.href.startsWith('http')
      };`,
    pass: (v) => v.botSwallowed && v.composed.to && v.composed.shown && v.composed.quoted &&
      !v.composed.leaked && v.okShown && v.page,
    clean: false
  },
  {
    id: 'TC-17', req: 'FR-15 NFR-06', page: '/privacy.html', name: 'the privacy page renders its list and leaks no key names',
    probe: `const bullets = [...document.querySelectorAll('#plist li')].map(li => li.textContent.trim());
      const body = document.body.innerText;
      const leaked = (body.match(/\\b(ui|station|page|home|meta|nav|contact|privacy)\\.[a-zA-Z0-9.]+/g) || []);
      return { bullets: bullets.length, empty: bullets.filter(b => !b).length, leaked: leaked.slice(0, 4), lang: document.documentElement.lang };`,
    pass: (v) => v.bullets === 4 && v.empty === 0 && v.leaked.length === 0,
    clean: true
  },
  {
    id: 'TC-18', req: 'FR-13', page: '/404.html', name: 'the closed exit still offers the way back to the network',
    probe: `return { links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => h === 'index.html' || /\\.html$/.test(h)).length, text: document.body.innerText.length };`,
    pass: (v) => v.links >= 3 && v.text > 120,
    clean: true
  },
  {
    id: 'TC-19', req: 'NFR-09 NFR-07', page: '/education.html', name: 'every icon button and image carries a name in the current language',
    probe: `const bare = [...document.querySelectorAll('button')].filter(b => {
        const t = (b.textContent || '').replace(/[\\u2600-\\u27BF]|\\s/g, '').trim();
        return !t && !b.getAttribute('aria-label') && !b.title;
      }).length;
      const imgs = [...document.querySelectorAll('img')].filter(i => !i.getAttribute('alt')).length;
      const rawLabels = [...document.querySelectorAll('[aria-label]')].filter(e => /^ui\\.|^station\\./.test(e.getAttribute('aria-label'))).length;
      const skip = document.querySelector('.skip') ? document.querySelector('.skip').getAttribute('href') : '';
      return { bare, imgs, rawLabels, skip };`,
    pass: (v) => v.bare === 0 && v.imgs === 0 && v.rawLabels === 0 && v.skip === '#main',
    clean: true
  },
  {
    id: 'TC-20', req: 'FR-02 NFR-08', page: '/future.html', name: 'the unfinished line admits that it is under construction',
    probe: `const body = document.body.innerText;
      return {
        kicker: document.getElementById('lineKicker').textContent,
        stations: document.querySelectorAll('#strip .hit').length,
        card: document.querySelector('#card .nameplate__name').textContent,
        ghost: document.querySelectorAll('#card .ghost, #card .hazard').length,
        honest: /\\u2692|construction|салыны|строи|und|жоспар/i.test(body)
      };`,
    pass: (v) => v.stations >= 2 && v.card.length > 2 && v.honest,
    clean: true
  },
  {
    id: 'TC-21', req: 'NFR-06', page: '/index.html', name: 'no raw dictionary key is visible anywhere on the landing page',
    probe: `const texts = [document.title, ...[...document.querySelectorAll('body *')].map(e => e.textContent).filter(t => t && t.length < 400)];
      const hits = new Set();
      texts.forEach(t => (t.match(/\\b(ui|station|page|home|meta|nav|contact|privacy|404)\\.[a-zA-Z0-9_-]+(\\.[a-z]+)?/g) || []).forEach(h => hits.add(h)));
      return { hits: [...hits].slice(0, 6), total: hits.size };`,
    pass: (v) => v.total === 0,
    clean: true
  },
  {
    id: 'TC-22', req: 'FR-06 NFR-06', page: '/index.html', name: 'the ticket strip shows station names, not key names',
    probe: `localStorage.setItem('smetro.ridden', JSON.stringify(['L1-04','L2-06']));
      location.reload();
      return true;`,
    reload: true,
    then: `const stops = [...document.querySelectorAll('#ticket .ticket__stop:not(.ticket__clear)')].map(b => b.textContent.trim());
      return { stops, hidden: document.getElementById('ticket').hidden, bar: document.querySelector('#ticket .ticket__bar rect').getAttribute('width') };`,
    pass: (v) => v.hidden === false && v.stops.length === 2 && v.stops.every((s) => s.length > 2 && !/^station\./.test(s)) && Number(v.bar) > 10,
    clean: true
  },
  {
    id: 'TC-23', req: 'FR-14', page: '/projects.html', width: 390, height: 844, mobile: true, name: 'a swipe along the carriage moves one station',
    probe: `const stage = document.getElementById('stage');
      const touch = (x) => new Touch({ identifier: 1, target: stage, clientX: x, clientY: 400 });
      const before = document.querySelector('#card .nameplate__no').textContent;
      stage.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, changedTouches: [touch(300)] }));
      stage.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [touch(170)] }));
      await new Promise(r => setTimeout(r, 2700));
      const after = document.querySelector('#card .nameplate__no').textContent;
      const back = () => {
        stage.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, changedTouches: [touch(120)] }));
        stage.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [touch(290)] }));
      };
      back();
      await new Promise(r => setTimeout(r, 2700));
      return { before, after, back: document.querySelector('#card .nameplate__no').textContent };`,
    pass: (v) => v.before === '1' && v.after === '2' && v.back === '1',
    clean: true
  },
  {
    id: 'TC-24', req: 'FR-14', page: '/projects.html', name: 'a tiny swipe is ignored so scrolling still works',
    probe: `const stage = document.getElementById('stage');
      const touch = (x) => new Touch({ identifier: 2, target: stage, clientX: x, clientY: 400 });
      stage.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, changedTouches: [touch(300)] }));
      stage.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [touch(270)] }));
      await new Promise(r => setTimeout(r, 900));
      return { no: document.querySelector('#card .nameplate__no').textContent, hash: location.hash };`,
    pass: (v) => v.no === '1' && v.hash !== '#L3-02',
    clean: true
  },
  {
    id: 'TC-25', req: 'NFR-09 FR-05', page: '/courses.html', name: 'the carriage landmark is named in the language being read',
    probe: `const stage = document.getElementById('stage');
      const before = stage.getAttribute('aria-label');
      document.querySelector('#langs button[data-lang="en"]').click();
      await new Promise(r => setTimeout(r, 1100));
      const after = stage.getAttribute('aria-label');
      const ctl = document.querySelector('.ride__ctl').getAttribute('aria-label');
      return { before, after, ctl, changed: before !== after, raw: /ui\\./.test(before + after + ctl) };`,
    pass: (v) => v.changed && !v.raw && v.after.indexOf('2') >= 0 && v.ctl.length > 4,
    clean: true,
    finally: `localStorage.setItem('smetro.lang','kk');`
  },
  {
    id: 'TC-26', req: 'FR-13', page: '/404.html', name: 'the closed exit is one document with its own title',
    probe: `return {
        tickets: document.querySelectorAll('#ticket').length,
        noscript: document.querySelectorAll('noscript').length,
        bodies: document.querySelectorAll('body').length,
        mains: document.querySelectorAll('main').length,
        stray: !!document.querySelector('html > div'),
        title: document.title,
        h1: (document.querySelector('h1') || {}).textContent || ''
      };`,
    pass: (v) => v.tickets === 1 && v.noscript === 1 && v.bodies === 1 && v.mains === 1 &&
      !v.stray && v.title.indexOf('Smesh Metro') > 0 && !/Privacy|Приватность|Құпиялық/.test(v.title) && v.h1.length > 3,
    clean: true
  },
  {
    id: 'TC-27', req: 'FR-15', page: '/privacy.html', name: 'the privacy page titles its two sections apart and says an AI assistant was used',
    probe: `const main = document.querySelector('main');
      return {
        h2: [...main.querySelectorAll('h2')].map((h) => h.textContent.trim()),
        raw: /privacy\\.|ui\\.mapAria/.test(main.textContent),
        paras: main.querySelectorAll('article p').length,
        ai: /ЖИ|ИИ|AI/.test(main.innerText)
      };`,
    pass: (v) => v.h2.length === 2 && new Set(v.h2).size === 2 && v.h2.every((t) => t.length > 2) &&
      !v.raw && v.paras === 4 && v.ai,
    clean: true
  },
  {
    id: 'TC-28', req: 'FR-16', page: '/index.html', name: 'the chime is off by default and switches on with a name that changes',
    probe: `const btn = document.getElementById('soundBtn');
      const before = { pressed: btn.getAttribute('aria-pressed'), saved: localStorage.getItem('smetro.sound') };
      btn.click();
      await new Promise(r => setTimeout(r, 500));
      const on = { pressed: btn.getAttribute('aria-pressed'), saved: localStorage.getItem('smetro.sound'), label: btn.getAttribute('aria-label'), title: btn.title };
      btn.click();
      await new Promise(r => setTimeout(r, 400));
      const off = { pressed: btn.getAttribute('aria-pressed'), saved: localStorage.getItem('smetro.sound'), label: btn.getAttribute('aria-label') };
      return { before, on, off };`,
    pass: (v) => v.before.pressed === 'false' && v.on.pressed === 'true' && !!v.on.saved &&
      v.on.label.length > 8 && !/^ui\\./.test(v.on.label) && v.on.label === v.on.title &&
      v.off.pressed === 'false' && v.off.label !== v.on.label,
    clean: true,
    finally: `localStorage.removeItem('smetro.sound');`
  },
  {
    id: 'TC-29', req: 'FR-08 NFR-07', page: '/projects.html', name: 'a station reached from the keyboard travels like the one clicked',
    probe: `const g = [...document.querySelectorAll('#strip .hit')][4];
      const attrs = { role: g.getAttribute('role'), tab: g.getAttribute('tabindex'), label: g.getAttribute('aria-label') };
      g.focus();
      const focused = document.activeElement === g;
      g.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 2600));
      return { attrs, focused, no: document.querySelector('#card .nameplate__no').textContent, hash: location.hash };`,
    pass: (v) => v.attrs.role === 'button' && v.attrs.tab === '0' && v.attrs.label.length > 2 &&
      v.focused && v.no === '5' && v.hash === '#L3-05',
    clean: true
  },
  {
    id: 'TC-35', req: 'FR-06 NFR-05', page: '/projects.html', name: 'the tunnel rushes between stations and the carriage slows for the direction',
    /* --speed is a registered property that does not inherit, so the travel code
       has to write it onto the element that reads it. If it lands anywhere else the
       tunnel simply stops moving and nothing else about the ride looks wrong. */
    probe: `const stage = document.getElementById('stage');
      const rings = stage.querySelector('.tunnel__rings');
      const pos = document.getElementById('pos');
      const still = getComputedStyle(rings).transform;
      const before = pos.textContent;
      document.getElementById('nextBtn').click();
      await new Promise(r => setTimeout(r, 900));
      const moving = { move: stage.dataset.move, speed: rings.style.getPropertyValue('--speed'), transform: getComputedStyle(rings).transform };
      await new Promise(r => setTimeout(r, 1800));
      return { still, moving, settled: stage.dataset.doors, before, after: pos.textContent };`,
    /* the counter text is translated, so the case compares it with itself rather
       than with a number written in one language */
    pass: (v) => v.moving.move === 'yes' && Number(v.moving.speed) > 0 && v.moving.transform !== v.still &&
      v.settled === 'idle' && v.after !== v.before,
    clean: true
  },
  {
    id: 'TC-30', req: 'FR-05', page: '/index.html', name: 'all three languages switch in turn and the board follows',
    probe: `const read = () => ({
        lang: document.documentElement.lang,
        nav: document.querySelector('.nav a[data-nav="L3"]').textContent.trim(),
        board: document.querySelector('#board .board__line').textContent.trim(),
        title: document.title
      });
      const seen = {};
      for (const code of ['kk', 'ru', 'en', 'kk']) {
        document.querySelector('#langs button[data-lang="' + code + '"]').click();
        await new Promise(r => setTimeout(r, 1100));
        seen[code] = read();
      }
      const cyr = /[\\u0410-\\u044f]/.test(seen.ru.nav) && /[\\u0410-\\u044f]/.test(seen.ru.board);
      const kaz = /[\\u0400-\\u04FF]/.test(seen.kk.nav) && /Қ|ұ|ә|о/.test(seen.kk.nav);
      const lat = /^[A-Za-z]/.test(seen.en.nav);
      const distinct = new Set([seen.kk.nav, seen.ru.nav, seen.en.nav]).size;
      const leaked = Object.values(seen).some((s) => /\\b(nav|ui|home|station)\\.[a-z]/i.test(s.nav + s.board + s.title));
      return { cyr, kaz, lat, distinct, leaked, ru: seen.ru.nav, kk: seen.kk.nav, en: seen.en.nav };`,
    pass: (v) => v.cyr && v.kaz && v.lat && v.distinct === 3 && !v.leaked,
    clean: true,
    finally: `localStorage.setItem('smetro.lang','kk');`
  },
  {
    id: 'TC-31', req: 'NFR-11', page: '/index.html', block: ['*locales/ru.json*'],
    name: 'a locale that cannot be read degrades instead of printing key names',
    probe: `document.querySelector('#langs button[data-lang="ru"]').click();
      await new Promise(r => setTimeout(r, 1400));
      const body = document.body.innerText;
      const row = document.querySelector('#board .board__line');
      return {
        ready: document.body.classList.contains('ready'),
        lang: document.documentElement.lang,
        nodict: document.documentElement.hasAttribute('data-nodict'),
        boardShown: !!row && row.getBoundingClientRect().height > 0,
        nav: document.querySelector('.nav a[data-nav="L3"]').textContent.trim(),
        keys: (body.match(/\\b(nav|ui|home|station|meta)\\.[a-zA-Z0-9.]+/g) || []).slice(0, 3),
        title: document.title
      };`,
    /* ru.json is blocked at the network, so the switch cannot fetch it. One
       missing language is not a broken release: the page keeps the Kazakh it
       already shows, keeps its generated parts visible, says so once in the
       console, and never shows a dictionary key to the visitor. */
    pass: (v) => v.ready === true && v.keys.length === 0 && v.nav.length > 2 &&
      v.lang === 'kk' && v.nodict === false && v.boardShown && /Smesh Metro/.test(v.title),
    clean: false
  },
  {
    id: 'TC-33', req: 'NFR-11 NFR-10', page: '/index.html', block: ['*locales/*.json*'],
    name: 'with no dictionary at all the page still boots on the text in its markup',
    probe: `const body = document.body.innerText;
      return {
        ready: document.body.classList.contains('ready'),
        lang: document.documentElement.lang,
        nodict: document.documentElement.hasAttribute('data-nodict'),
        notice: !!document.getElementById('nodictNote'),
        nav: document.querySelector('.nav a[data-nav="L3"]').textContent.trim(),
        keys: (body.match(/\\b(nav|ui|home|station|meta)\\.[a-zA-Z0-9.]+/g) || []).slice(0, 4),
        title: document.title
      };`,
    /* the half-uploaded release: the locales folder never made it to the host.
       Nothing can be fetched, so the only words available are the ones written
       into the HTML. The page has to boot, stay in Kazakh, say what happened,
       and never print a key name where a label should be. */
    pass: (v) => v.ready === true && v.lang === 'kk' && v.nav === 'Жобалар' &&
      v.nodict === true && v.notice === true && v.keys.length === 0 &&
      /Smesh Metro/.test(v.title),
    clean: false
  },
  {
    id: 'TC-32', req: 'FR-13', page: '/index.html',
    name: 'an address that does not exist is answered by my own 404 page',
    probe: `const r = await fetch('/no-such-station-' + Date.now() + '.html', { cache: 'no-store' });
      const text = await r.text();
      return {
        status: r.status,
        mine: /SMESH METRO/.test(text) && /404/.test(text),
        back: /href="index\\.html"/.test(text),
        notTheirs: !/<title>.*(Index of|Error|Not Found)<\\/title>/i.test(text)
      };`,
    /* the server has to answer with the release's 404.html, which is what
       tools/serve.cjs reproduces locally and .htaccess ErrorDocument does on
       the host. A stock dev server would return its own text and prove nothing */
    pass: (v) => v.status === 404 && v.mine && v.back && v.notTheirs,
    /* the browser logs the failed resource by design: this case asks for a
       missing address, so a clean console would mean the test proved nothing */
    clean: false
  },
  {
    id: 'TC-36', req: 'FR-08 NFR-03', page: '/index.html',
    name: 'the station card sits neither under the pointer nor over another station',
    /* The card used to be placed from the map's own coordinate box while it lives in
       .map-wrap, whose top is 98 px above the drawing, so every card landed 74 px higher
       than the dot it describes, straight under the cursor. The cursor then blinked
       between the hand and the arrow: the card took the hover off the station, which hid
       the card, which gave the hover back. This asserts the mechanism and not the
       symptom. With one card open, every dot on the map must still be the thing a pointer
       finds there, and the open box must not contain the point that called it.
       The card is now a stack of 26 pre-written bodies and only one of them is visible, so
       three more things matter: the visible one is the one that was asked for, leaving a
       station hides all of them again, and the box is one size for every station, because
       home.js measures it once and places every card from that one measurement. */
    probe: `const svg = document.getElementById('network');
      document.querySelector('#network-section').scrollIntoView({ block: 'center', behavior: 'instant' });
      await new Promise(r => setTimeout(r, 300));
      const card = document.getElementById('mapcard');
      const hits = [...svg.querySelectorAll('g.hit')];
      const centre = (g) => { const r = g.querySelector('.stg').getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      const fire = (g, type, p) => g.dispatchEvent(new MouseEvent(type,
        { bubbles: false, cancelable: true, clientX: p.x, clientY: p.y }));
      const shownBody = () => [...card.querySelectorAll('.cardbody')]
        .filter((b) => getComputedStyle(b).visibility !== 'hidden');
      let notShown = 0, onPointer = 0, blocked = 0, wrong = 0, leaked = 0;
      const sizes = new Set();
      for (const g of hits) {
        const p = centre(g);
        fire(g, 'mouseenter', p);
        if (!card.classList.contains('on')) notShown++;
        const vis = shownBody();
        if (vis.length !== 1 || vis[0].getAttribute('data-st') !== g.getAttribute('data-st') ||
            vis[0].getAttribute('data-line') !== g.getAttribute('data-line')) wrong++;
        const cr = card.getBoundingClientRect();
        sizes.add(Math.round(cr.width) + 'x' + Math.round(cr.height));
        if (cr.left <= p.x && cr.right >= p.x && cr.top <= p.y && cr.bottom >= p.y) onPointer++;
        for (const h of hits) {
          const q = centre(h);
          const el = document.elementFromPoint(q.x, q.y);
          /* the ambient train crawls along the track and passes exactly over a dot once a
             cycle; it is not a target and must not count as a blocked station */
          if (!el || (!h.contains(el) && !el.classList.contains('dot-move'))) blocked++;
        }
        fire(g, 'mouseleave', p);
        if (shownBody().length) leaked++;
      }
      /* the same card has to open for a visitor who arrives by Tab, and that visitor has no
         pointer to keep clear of, so the placement is given a point nothing can contain */
      let focusBad = 0;
      for (const g of [hits[0], hits[Math.floor(hits.length / 2)], hits[hits.length - 1]]) {
        g.dispatchEvent(new FocusEvent('focus'));
        const vis = shownBody();
        if (!card.classList.contains('on') || vis.length !== 1 ||
            vis[0].getAttribute('data-st') !== g.getAttribute('data-st')) focusBad++;
        g.dispatchEvent(new FocusEvent('blur'));
      }
      return { stations: hits.length, notShown, onPointer, blocked, wrong, leaked, focusBad,
        sizes: sizes.size, closed: !card.classList.contains('on') };`,
    pass: (v) => v.stations === 26 && v.notShown === 0 && v.onPointer === 0 && v.blocked === 0 &&
      v.wrong === 0 && v.leaked === 0 && v.focusBad === 0 && v.sizes === 1 && v.closed,
    clean: true
  }
];

/* ------------------------------------------------------------------ runner */
async function main() {
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  /* Attach only to a tab that is actually serving this site. The fallback used
     to be "any page tab", and on 2026-12-04 that meant a tab another tool had
     just navigated to build/01_Report.pdf: the suite ran inside the PDF viewer,
     reported 29/35, and every one of the six failures was a case that needs a
     real page. A green run and a red run from the same tree, decided by which
     tab happened to be open, is not a result, so there is no fallback any more:
     if no tab holds the site, the runner opens one. A tab under /build/ is the
     report or the evidence HTML that the same local server happens to serve, so it
     does not count as the site either. */
  let target = list.find((t) => t.type === 'page' && t.url.startsWith(BASE) && !t.url.includes('/build/'));
  if (!target) {
    const opened = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${BASE}/index.html`,
      { method: 'PUT' })).json();
    target = opened;
    await new Promise((r) => setTimeout(r, 1200));
  }
  if (!target || !target.webSocketDebuggerUrl) {
    console.log('NO TARGET: no tab on ' + BASE + ' and Chrome refused a new one');
    process.exit(1);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 0;
  const pending = new Map();
  let errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === 'Log.entryAdded' && ['error'].includes(m.params.entry.level)) {
      errors.push('console: ' + m.params.entry.text.slice(0, 140));
    }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      errors.push('exception: ' + ((d.exception && d.exception.description) || d.text).split('\n')[0]);
    }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const id = ++seq;
    pending.set(id, (m) => res(m.result || m.error || {}));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalIn = async (body) => {
    const r = await send('Runtime.evaluate', { expression: '(async()=>{' + body + '})()', awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || 'probe failed');
    return r.result && r.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');

  /* The tab has to be the front tab. Chrome throttles requestAnimationFrame to
     roughly one frame a second in a tab it considers hidden, and most of this
     suite measures things that only exist inside a frame: the scroll-driven
     descent, the door timing, the tunnel transform. On 2026-12-05 the suite
     answered 30/36 against a browser that still held four evidence tabs from an
     earlier print, stacked in front of the site tab. The site was fine, the run
     was not, and a score that depends on which tab happens to be on top is not a
     result, so the tab is brought forward and its visibility is asserted before
     any case runs. A hidden tab stops the harness instead of failing the site. */
  await send('Page.bringToFront').catch(() => {});
  await sleep(400);
  const visible = await evalIn('return document.visibilityState;').catch(() => 'unknown');
  if (visible !== 'visible') {
    console.log('NO FOREGROUND TAB: the attached tab reports visibilityState "' + visible +
      '". Chrome would throttle its animation frames, so every timing number would describe ' +
      'the bench rather than the site. Close the other tabs or start a clean Chrome and run again.');
    ws.close();
    process.exit(2);
  }

  const results = [];
  const chosen = ONLY ? CASES.filter((c) => ONLY.some((o) => c.id.toLowerCase().includes(o.toLowerCase()))) : CASES;

  for (const c of chosen) {
    errors = [];
    await send('Emulation.setDeviceMetricsOverride', {
      width: c.width || 1440, height: c.height || 900, deviceScaleFactor: 1, mobile: !!c.mobile
    });
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: c.media === 'reduce' ? 'reduce' : 'no-preference' }]
    });
    /* a case may name URL patterns to deny at the network, which is how the
       graceful-failure requirement is tested without breaking the release */
    if (c.block) await send('Network.setBlockedURLs', { urls: c.block });
    await send('Page.navigate', { url: BASE + c.page });
    await sleep(c.reload ? 500 : 2600);
    if (c.reload) await sleep(2200);
    let value;
    let why = '';
    let ok = false;
    try {
      value = await evalIn(c.probe);
      if (c.reload) {
        await sleep(2400);
        value = await evalIn(c.then);
      }
      ok = !!c.pass(value);
      if (c.clean && errors.length) {
        ok = false;
        why = 'console: ' + errors[0];
      }
    } catch (e) {
      why = e.message;
    }
    if (c.block) await send('Network.setBlockedURLs', { urls: [] });
    if (c.finally) await evalIn(c.finally).catch(() => {});
    results.push({ id: c.id, req: c.req, name: c.name, page: c.page, ok, value, why, errors: errors.slice(0, 3) });
    console.log((ok ? 'PASS ' : 'FAIL ') + c.id.padEnd(7) + c.name + (ok ? '' : '\n       reason: ' + (why || JSON.stringify(value)).slice(0, 220)));
  }

  await send('Emulation.clearDeviceMetricsOverride').catch(() => {});
  ws.close();

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'verify.json'), JSON.stringify({
    ran: new Date().toISOString(), base: BASE, browser: 'Chrome over CDP',
    passed: results.filter((r) => r.ok).length, total: results.length, results
  }, null, 2));

  const passed = results.filter((r) => r.ok).length;
  console.log('\n' + passed + '/' + results.length + ' browser cases passed   (docs/evidence/verify.json)');
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((e) => { console.log('cannot run the suite: ' + e.message); process.exit(2); });
