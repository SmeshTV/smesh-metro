/* SMESH METRO - home.js
 * The street-to-concourse descent, the departures board and the interactive map.
 */

import { LINES, MAP_VIEW } from './data.js';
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
  /* Every element whose CSS reads var(--p). The depth number is written onto these
     ten nodes and not onto the sticky view: an inherited custom property makes the
     browser recompute the style of the whole subtree, which is a few hundred
     elements here, sixty times a second. */
  const carriers = [
    '.descent__pave', '.descent__well', '.descent__tunnel', '.descent__lights',
    '.descent__street', '.descent__facade', '.descent__stairs', '.descent__escalator',
    '.descent__concourse', '.descent__facade .plaque'
  ].map((sel) => view.querySelector(sel)).filter(Boolean);

  /* Geometry is measured once and kept. Asking the page for a bounding rectangle
     inside a scroll handler makes the browser finish a layout it was about to skip,
     and it is the single most common way a scroll animation makes itself janky. */
  let top = 0;
  let span = 1;
  let railH = 190;
  let onScreen = true;
  let lastPct = -1;
  let lastMetre = -1;
  let lastDeep = false;
  let queued = 0;

  function measure() {
    top = wrap.getBoundingClientRect().top + (window.scrollY || 0);
    span = Math.max(1, wrap.offsetHeight - view.offsetHeight);
    const rail = mark && mark.parentElement;
    if (rail) railH = rail.clientHeight || railH;
  }

  function update() {
    queued = 0;
    if (!onScreen) return;
    const raw = (window.scrollY - top) / span;
    let p = raw < 0 ? 0 : raw > 1 ? 1 : raw;
    /* Reduced motion still tells the story, it just does not slide: the scene
       changes in five steps instead of continuously. */
    if (reduced()) p = Math.round(p * 4) / 4;
    const s = p.toFixed(4);
    for (const el of carriers) el.style.setProperty('--p', s);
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
  measure();
  update();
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
function wireMap() {
  const svg = document.getElementById('network');
  const shell = document.querySelector('.map-shell');
  const card = document.getElementById('mapcard');
  if (!svg) return;

  const draw = () => {
    buildMap(svg, {
      showRidden: true,
      onHover: (st, line) => {
        if (!card || !shell) return;
        const vb = svg.getBoundingClientRect();
        const sx = vb.width / MAP_VIEW.w;
        const sy = vb.height / MAP_VIEW.h;
        card.innerHTML = '';
        const k = document.createElement('div');
        k.className = 'kicker';
        k.style.color = line.color;
        k.textContent = line.id + ' - ' + i18n.t('station.' + st.id + '.chip');
        const h = document.createElement('h3');
        h.textContent = i18n.t('station.' + st.id + '.name');
        const p = document.createElement('p');
        p.style.margin = '0 0 8px';
        p.textContent = i18n.t('station.' + st.id + '.body').slice(0, 130) + '...';
        const go = document.createElement('a');
        go.className = 'btn';
        go.style.padding = '7px 14px';
        go.style.fontSize = '13.5px';
        go.style.borderColor = line.color;
        go.style.color = line.color;
        go.href = line.page + '#' + st.id;
        go.textContent = i18n.t('ui.rideView');
        card.append(k, h, p, go);
        const left = Math.min(Math.max(8, st.x * sx - 150), shell.clientWidth - 300);
        const top = st.y * sy + 24;
        card.style.left = left + 'px';
        card.style.top = Math.max(8, top) + 'px';
        card.classList.add('on');
      },
      onLeave: () => card && card.classList.remove('on')
    });
  };

  draw();
  i18n.onLang(draw);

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
