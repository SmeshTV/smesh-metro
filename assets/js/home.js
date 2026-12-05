/* SMESH METRO - home.js
 * The street-to-concourse descent, the departures board and the interactive map.
 */

import { LINES } from './data.js';
import * as i18n from './i18n.js';
import { boot, reduced } from './chrome.js';
import { buildMap, shortName } from './map.js';

/* "Line 1 | Education" -> "Education" */
function lineTitle(page) {
  const full = i18n.t('page.' + page.replace('.html', '') + '.title');
  const parts = String(full).split('|');
  return (parts[1] || parts[0]).trim();
}

const STAGES = [
  [0.0, 'home.street'],
  [0.12, 'home.entrance'],
  [0.30, 'home.stairsStage'],
  [0.54, 'home.escalatorStage'],
  [0.90, 'home.concourse']
];

function wireDescent() {
  const wrap = document.querySelector('.descent');
  const view = document.querySelector('.descent__view');
  if (!wrap || !view) return;
  const gauge = document.getElementById('gauge');
  const mark = gauge && gauge.querySelector('.gauge__mark');
  const num = gauge && gauge.querySelector('.gauge__num');
  const stage = gauge && gauge.querySelector('.gauge__stage');
  /* The carriers AGENTS.md talks about: every element whose CSS reads var(--p), each
     with the part of the descent in which it has any ink on it at all. The depth number
     is written onto these nodes and not onto the sticky view, because an inherited
     custom property makes the browser recompute the style of the whole subtree, which is
     a few hundred elements here.
     The windows are each layer's own opacity ramp in home.css widened by 0.03: at both
     edges its opacity is already 0, so writing nothing further there changes no pixel a
     visitor can see, and resuming 0.03 early means the first visible pixel already
     carries the right depth. `loops` marks the scenes that animate painted surfaces on
     their own; those also take .paused outside their window.
     What it is worth, measured. Writing to fewer nodes per frame cuts the style work of
     the shaft: recalculation inside the descent run falls from 155 to 103 ms per sampled
     second unthrottled, and from 359 to 258 at 4x CPU throttle, both against a ceiling of
     375. The cadence of the throttled pair, 45.8 ms of median before the gate and 8.4 ms
     after, is the refresh rate each instance happened to get rather than a result of this
     rule, which is why section 3b reports it instead of judging it. All four files
     were re-recorded on this build (docs/evidence/perf-before-gate.json and
     perf-cpu4-before-gate.json against perf.json and perf-cpu4.json). It does not touch
     the freeze anyone sees when Chrome rasterises on the CPU: there the same page holds 75
     to 83 ms a frame whatever this gate does, because the cost is repainting several full
     screen gradient layers as they move, and build/ablate.cjs shows that hiding the section
     while the script runs untouched takes the frame time to 4.2 ms. */
  const SCENES = [
    ['.descent__pave', -1, 0.19, false],
    ['.descent__well', 0.05, 0.97, false],
    ['.descent__tunnel', 0.09, 2, false],
    ['.descent__lights', 0.15, 2, true],
    ['.descent__street', -1, 0.215, false],
    ['.descent__facade', -1, 0.341, false],
    ['.descent__stairs', 0.19, 0.55, true],
    ['.descent__escalator', 0.43, 0.95, true],
    ['.descent__concourse', 0.85, 2, true],
    ['.descent__facade .plaque', -1, 0.21, false]
  ];
  const carriers = SCENES.map(([sel, from, to, loops]) => ({
    el: view.querySelector(sel), from, to, loops, last: null, live: null
  })).filter((c) => c.el);

  /* Geometry is measured once and kept. Asking the page for a bounding rectangle
     inside a scroll handler makes the browser finish a layout it was about to skip,
     and it is the single most common way a scroll animation makes itself janky. */
  let top = 0;
  let span = 1;
  let railH = 190;
  let onScreen = true;
  let measured = false;
  let lastPct = -1;
  let lastMetre = -1;
  let lastDeep = false;
  let queued = 0;

  function measure() {
    measured = true;
    top = wrap.getBoundingClientRect().top + (window.scrollY || 0);
    span = Math.max(1, wrap.offsetHeight - view.offsetHeight);
    const rail = mark && mark.parentElement;
    if (rail) railH = rail.clientHeight || railH;
  }

  function update() {
    queued = 0;
    if (!onScreen) return;
    /* The geometry is read on the first frame the shaft is actually near, not at boot.
       Reading it in the task that has just written the board, the cards and the map drags
       the document's first layout into that task: 83.5, 82.9 and 66.5 ms of forced style
       and layout in three runs of build/boot.cjs. The note at the end of this function
       holds the comparison and says plainly what it does not buy. */
    if (!measured) measure();
    const raw = (window.scrollY - top) / span;
    let p = raw < 0 ? 0 : raw > 1 ? 1 : raw;
    /* Reduced motion still tells the story, it just does not slide: the scene
       changes in five steps instead of continuously. */
    if (reduced()) p = Math.round(p * 4) / 4;
    const s = p.toFixed(4);
    for (const c of carriers) {
      const live = p >= c.from && p <= c.to;
      if (live !== c.live) {
        c.live = live;
        if (c.loops) c.el.classList.toggle('paused', !live);
      }
      /* One last write on the way out. Without it a layer whose window a jump skips
         over - an anchor link, a flick, a resize, a tab coming back - keeps whatever
         --p it was last given, and a layer that was left mid-ramp stays half visible
         for the rest of the descent: the staircase measured opacity 0.32 over the
         escalator hall until the closing write was added. */
      if (!live && c.last !== null) {
        c.last = null;
        c.el.style.setProperty('--p', s);
        continue;
      }
      if (!live) continue;
      if (s !== c.last) {
        c.last = s;
        c.el.style.setProperty('--p', s);
      }
    }
    /* The gauge floats over whatever the visitor has reached: cream sky at the top,
       near-black wall at the bottom, in both themes, so its grey labels have to turn
       light down there. The depth number would express that in one CSS line, and it
       was the first thing I tried. It cost more than the rest of the descent put
       together: at four times CPU throttle the same page measured 124 fps without it
       and 41 to 64 with it, because a custom property written every frame onto a fixed
       element invalidates its subtree and repaints it sixty or two hundred times a
       second. The gauge gets a class instead, and only when it changes. */
    const deep = p > 0.42;
    if (gauge && deep !== lastDeep) {
      lastDeep = deep;
      gauge.classList.toggle('deep', deep);
    }
    /* the state a script can read back, and what verify.cjs case TC-02 asserts */
    const pct = Math.round(p * 100);
    if (pct !== lastPct) {
      lastPct = pct;
      view.dataset.p = String(pct);
      if (num) num.textContent = '-' + Math.round(p * 24) + ' m';
    }
    if (gauge) gauge.classList.toggle('on', window.scrollY >= top - 1 && window.scrollY < top + span + 1);
    if (mark) mark.style.transform = 'translateY(' + (p * railH).toFixed(1) + 'px)';
    if (stage) {
      let key = STAGES[0][1];
      STAGES.forEach(([from, k]) => {
        if (p >= from) key = k;
      });
      const label = i18n.t(key);
      if (stage.textContent !== label) stage.textContent = label;
    }
  }

  const onScroll = () => {
    if (!queued) queued = requestAnimationFrame(update);
  };

  /* The loops in the shaft and in the sky are stopped while nobody can see them.
     The same observer decides when a layer is worth promoting and when the depth
     gauge may show itself. */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        en.target.classList.toggle('paused', !en.isIntersecting);
        if (en.target === wrap) {
          onScreen = en.isIntersecting;
          wrap.classList.toggle('live', en.isIntersecting);
          if (onScreen) update();
        }
      });
    }, { rootMargin: '20% 0px' });
    io.observe(wrap);
    const hero = document.querySelector('.hero');
    if (hero) io.observe(hero);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    measure();
    update();
  });
  /* No first read here, and the reason is worth writing down because the obvious guess
     about it was wrong. Reading the shaft's geometry in the task that has just written the
     board, the cards and the map drags the document's whole first layout into that task.
     build/boot.cjs measured three builds of this line on the same window, same page,
     1707x1067@1.5, three runs each:
       read in the boot task    first long frame 94.7, 90.3, 74.7 ms, of which 88.8, 85.4,
                                69.1 ms sits in blocking script and 83.5, 82.9, 66.5 ms of
                                that is forced style+layout; 170, 152, 127 ms blocked total
       read one rAF later       the same 165 ms total with 79.2 and 73.9 ms still forced: an
                                animation frame runs before the browser's layout pass, so
                                deferring re-bills the work instead of saving it
       no read at boot (now)    first long frame 81.2, 85.5, 130.8 ms with 5.1, 0, 5.7 ms of
                                script and 75.8, 82.7, 82.7 ms done by the browser's own
                                frame pass; 135, 158, 189 ms blocked total
     The totals are one noisy distribution either way, so this is not a speed-up and is not
     written up as one: the home document costs about 80 ms of first layout and paint at
     1.5 device pixels, and somebody pays it. The read is gone because a section nobody can
     see yet should not be measured at load, which also keeps a forced layout out of the
     boot script column. Dropping the other boot-time read on this page, the ticket strip's
     scrollHeight test in chrome.js, moved nothing (130 to 273 ms blocked across three runs)
     and was reverted; the load hitch is written up as its own item in docs/backlog.md
     rather than claimed fixed here. The shaft measures itself on the first frame it is
     approached, through the observer above or through a scroll, and where
     IntersectionObserver does not exist nothing would call update() before a scroll, so
     that one case keeps a deferred read. */
  if (!('IntersectionObserver' in window)) {
    requestAnimationFrame(() => {
      measure();
      update();
    });
  }
}

function wireEnter() {
  const btn = document.getElementById('enterBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const d = document.querySelector('.descent');
    if (d) d.scrollIntoView({ behavior: i18n.lang && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
}

function totalStations() {
  return LINES.reduce((n, l) => n + l.stations.length, 0);
}

function wireHero() {
  const el = document.getElementById('heroCount');
  if (el) el.textContent = i18n.t('home.count').replace('{stations}', String(totalStations()));
}

/* ---------- departures board ---------- */
function flap(text) {
  const host = document.createElement('span');
  host.className = 'board__flap';
  Array.from(text.slice(0, 13)).forEach((ch, i) => {
    const cell = document.createElement('i');
    cell.textContent = ch === ' ' ? '\u00a0' : ch;
    cell.style.animationDelay = (i * 55) + 'ms';
    host.appendChild(cell);
  });
  return host;
}

function buildBoard() {
  const host = document.getElementById('board');
  if (!host) return;
  host.innerHTML = '';
  LINES.forEach((line, idx) => {
    const last = line.stations[line.stations.length - 1];
    const a = document.createElement('a');
    a.className = 'board__row';
    a.href = line.page;
    a.style.setProperty('--bc', line.color);
    const no = document.createElement('span');
    no.className = 'board__no';
    no.textContent = String(idx + 1);
    const name = document.createElement('span');
    name.className = 'board__line';
    name.textContent = lineTitle(line.page);
    const stops = document.createElement('span');
    stops.className = 'board__stops';
    stops.textContent = line.stations.length + ' ' + i18n.t('ui.stations');
    const to = document.createElement('span');
    to.className = 'board__to';
    to.textContent = i18n.t('home.terminal') + ': ';
    to.appendChild(flap(shortName(last.id)));
    const arrow = document.createElement('span');
    arrow.className = 'board__arrow';
    arrow.textContent = line.building ? '\u2692' : '\u2192';
    a.append(no, name, stops, to, arrow);
    a.setAttribute('aria-label', i18n.t('ui.line') + ' ' + (idx + 1) + ' -> ' + line.page);
    host.appendChild(a);
  });
}

/* ---------- line cards ---------- */
function buildCards() {
  const host = document.getElementById('lines');
  if (!host) return;
  host.innerHTML = '';
  LINES.forEach((line, idx) => {
    const a = document.createElement('a');
    a.className = 'linecard' + (line.building ? ' linecard--build' : '');
    a.href = line.page;
    a.style.setProperty('--lc', line.color);
    a.style.setProperty('--lc-soft', 'rgba(0,0,0,0)');
    const no = document.createElement('div');
    no.className = 'linecard__no';
    no.textContent = i18n.t('ui.line') + ' ' + (idx + 1) + ' - ' + line.id;
    const h = document.createElement('h3');
    h.textContent = lineTitle(line.page);
    const p = document.createElement('p');
    p.textContent = i18n.t('page.' + line.page.replace('.html', '') + '.lead');
    const rail = document.createElement('div');
    rail.className = 'linecard__rail';
    line.stations.forEach((s, i) => {
      if (i) rail.appendChild(document.createElement('s'));
      const dot = document.createElement('i');
      if (s.kind === 'hub') dot.style.background = line.color;
      rail.appendChild(dot);
    });
    const em = document.createElement('em');
    em.textContent = line.stations.length + ' ' + i18n.t('ui.stations');
    rail.appendChild(em);
    a.append(no, h, p, rail);
    host.appendChild(a);
  });
}

/* ---------- the map ---------- */
const CARD_GAP = 12;
const CARD_EDGE = 8;

/* The four places a card can go, in the order they suit the drawing: under the dot, over
   it, then to either side of it. A place is taken only when its box fits the card's own
   offset parent and does not hold the pointer, with a ten pixel cushion, because a card
   painted under the cursor takes the hover away from the station that called it, which
   hides the card, which gives the hover back. That loop was the reported symptom: the
   pointer blinked between the hand and the arrow while a visitor swept the line colours.
   Measured here before the change, the card box covered the pointer at 8 of the 26
   stations and four one-pixel moves alternated `pointer` and `auto`
   (build/cursorflicker.cjs); TC-36 counts it as 26 of 26 stations with the card over the
   point that called them and 70 of 676 dot hit-tests landing on the card instead of on a
   station. The old code placed the card from the map's own coordinate box while the card
   lives in `.map-wrap`, whose top sits 98 px above the drawing, so every card came out 74
   px higher than the dot it describes, straight under the cursor.
   This function reads nothing from the page: the dot, the box and the size arrive as
   numbers from the cache below, because measuring them inside a hover cost 100 ms of
   layout in half a second of a sweep at four times CPU throttle, over the NFR-12 ceiling,
   which is what `node tools/perf.cjs --cpu=4` reports for the map-hover scenario. */
function cardSpot(dot, hb, W, H, px, py) {
  const cx = dot.cx - hb.left;
  const cy = dot.cy - hb.top;
  /* the horizontal choice is clamped before it is judged, so a station near the edge of
     the drawing gets its card under it and shifted sideways rather than sent to the side
     of the dot for no reason */
  const clampX = (v) => Math.min(Math.max(CARD_EDGE, v), Math.max(CARD_EDGE, hb.width - W - CARD_EDGE));
  const CAND = [
    { left: clampX(cx - W / 2), top: dot.bottom - hb.top + CARD_GAP },
    { left: clampX(cx - W / 2), top: dot.top - hb.top - H - CARD_GAP },
    { left: clampX(dot.right - hb.left + CARD_GAP), top: cy - H / 2 },
    { left: clampX(dot.left - hb.left - W - CARD_GAP), top: cy - H / 2 }
  ];
  const fits = (c) => c.top >= CARD_EDGE && c.top + H <= hb.height - CARD_EDGE;
  /* a keyboard visit has no pointer, and -10000 is a point nothing can contain */
  const clear = (c) => px < c.left - 10 || px > c.left + W + 10 ||
    py < c.top - 10 || py > c.top + H + 10;
  const pick = CAND.find((c) => fits(c) && clear(c)) || CAND.find(fits) || CAND[0];
  return {
    left: pick.left,
    top: Math.min(Math.max(CARD_EDGE, pick.top), Math.max(CARD_EDGE, hb.height - H - CARD_EDGE))
  };
}

function wireMap() {
  const svg = document.getElementById('network');
  const card = document.getElementById('mapcard');
  if (!svg) return;

  /* The card is a caption, not a control: it stays transparent to the pointer, so it takes
     no hover away from the station that called it or from any station it happens to lie
     over. Its own link went with that, because the dot already is that link and a drawn
     button nobody can press is worse than no button. */
  let shown = null;
  const hideCard = () => {
    if (!card) return;
    card.classList.remove('on');
    if (shown) shown.style.visibility = 'hidden';
    shown = null;
  };

  /* Every card the map can show is written once, here, and all of them are stacked in one
     slot. Showing a station then only changes which of them is visible. That is the whole
     reason for the stack: putting new words into a box makes the browser lay the page out
     again, and a sweep of twelve stations cost 100 ms of layout inside half a second at four
     times CPU throttle, which is over the NFR-12 budget the site sets itself. A visibility
     flip over boxes that are already laid out measured 0 layouts (build/cardcost.cjs). The
     slot is as tall as the tallest of them, so the card keeps one size for every station and
     stops jumping as you sweep the map. */
  let bodies = null;
  const buildBodies = () => {
    const m = new Map();
    const slot = document.createElement('div');
    slot.className = 'cardslot';
    svg.querySelectorAll('g.hit').forEach((g) => {
      const id = g.getAttribute('data-st');
      const line = LINES.find((l) => l.id === g.getAttribute('data-line'));
      if (!id || !line) return;
      const b = document.createElement('div');
      b.className = 'cardbody';
      b.style.visibility = 'hidden';
      /* which station this written card belongs to, so a test can ask whether the map
         showed the card the pointer asked for */
      b.setAttribute('data-st', id);
      b.setAttribute('data-line', line.id);
      const k = document.createElement('div');
      k.className = 'kicker';
      k.style.color = line.color;
      k.textContent = line.id + ' - ' + i18n.t('station.' + id + '.chip');
      const h3 = document.createElement('h3');
      h3.textContent = i18n.t('station.' + id + '.name');
      const p = document.createElement('p');
      p.textContent = i18n.t('station.' + id + '.body').slice(0, 130) + '...';
      b.append(k, h3, p);
      slot.append(b);
      m.set(g, b);
    });
    card.innerHTML = '';
    card.append(slot);
    let h = 0;
    m.forEach((b) => { if (b.offsetHeight > h) h = b.offsetHeight; });
    slot.style.height = h + 'px';
    return m;
  };

  /* Geometry is read once per view of the map and kept. The drawing does not move between
     one hover and the next, and the three things that do move it, a scroll, a resize and a
     language change, all drop the cache. */
  let cache = null;
  const drop = () => { cache = null; };
  const geometry = () => {
    if (cache) return cache;
    const host = card && card.offsetParent;
    if (!host) return null;
    const dots = new Map();
    svg.querySelectorAll('g.hit').forEach((g) => {
      const r = g.querySelector('.stg').getBoundingClientRect();
      dots.set(g, { cx: r.left + r.width / 2, cy: r.top + r.height / 2,
        top: r.top, bottom: r.bottom, left: r.left, right: r.right });
    });
    cache = { hb: host.getBoundingClientRect(), dots, W: card.offsetWidth, H: card.offsetHeight };
    return cache;
  };

  const draw = () => {
    buildMap(svg, {
      showRidden: true,
      /* the station and the line are what the card above was written from, so this handler
         needs neither of them: only which group called it, and where the pointer is */
      onHover: (st, line, g, e) => {
        const b = bodies && bodies.get(g);
        if (!b) return;
        if (shown && shown !== b) shown.style.visibility = 'hidden';
        b.style.visibility = 'visible';
        shown = b;
        const geo = geometry();
        const dot = geo && geo.dots.get(g);
        if (!dot) return;
        const spot = cardSpot(dot, geo.hb, geo.W, geo.H,
          e ? e.clientX - geo.hb.left : -1e4, e ? e.clientY - geo.hb.top : -1e4);
        card.style.left = spot.left + 'px';
        card.style.top = spot.top + 'px';
        card.classList.add('on');
      },
      onLeave: hideCard
    });
    bodies = card ? buildBodies() : null;
    /* the map was just rebuilt, so every rectangle kept about it is stale */
    drop();
  };

  draw();
  i18n.onLang(draw);
  /* a wheel over the map moves the station out from under the pointer, and the card does
     not follow the drawing on its own, so it closes */
  window.addEventListener('scroll', () => { hideCard(); drop(); }, { passive: true });
  window.addEventListener('resize', () => { hideCard(); drop(); });

  /* ride counter */
  const badge = document.getElementById('riddenCount');
  const sync = () => {
    if (!badge) return;
    const n = i18n.ridden().length;
    badge.textContent = i18n.t('ui.visited') + ': ' + n + ' / ' + totalStations();
    badge.hidden = n === 0;
  };
  sync();
  document.addEventListener('sm:ridden', sync);
  i18n.onLang(sync);
}

async function start() {
  boot({ page: 'home' });
  await i18n.init();
  wireHero();
  wireEnter();
  buildBoard();
  buildCards();
  wireMap();
  wireDescent();
  document.body.classList.add('ready');
  i18n.onLang(() => {
    buildBoard();
    buildCards();
    wireHero();
  });
}

start();
