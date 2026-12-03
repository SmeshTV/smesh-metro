/* SMESH METRO - home.js
 * The street-to-concourse descent, the departures board and the interactive map.
 */

import { LINES, MAP_VIEW } from './data.js';
import * as i18n from './i18n.js';
import { boot } from './chrome.js';
import { buildMap, shortName } from './map.js';

/* "Line 1 | Education" -> "Education" */
function lineTitle(page) {
  const full = i18n.t('page.' + page.replace('.html', '') + '.title');
  const parts = String(full).split('|');
  return (parts[1] || parts[0]).trim();
}

const STAGES = [
  [0.0, 'home.street'],
  [0.22, 'home.entrance'],
  [0.48, 'home.escalator'],
  [0.8, 'home.concourse']
];

function wireDescent() {
  const wrap = document.querySelector('.descent');
  const view = document.querySelector('.descent__view');
  if (!wrap || !view) return;
  const gauge = document.getElementById('gauge');
  const mark = gauge && gauge.querySelector('.gauge__mark');
  const num = gauge && gauge.querySelector('.gauge__num');
  const stage = gauge && gauge.querySelector('.gauge__stage');
  let queued = 0;

  function update() {
    queued = 0;
    const rect = wrap.getBoundingClientRect();
    const span = rect.height - window.innerHeight;
    const p = Math.max(0, Math.min(1, -rect.top / Math.max(1, span)));
    view.style.setProperty('--p', p.toFixed(4));

    const inside = rect.top <= 0 && rect.bottom > window.innerHeight * 0.4;
    if (gauge) gauge.classList.toggle('on', inside);
    if (mark) mark.style.top = (p * 100).toFixed(2) + '%';
    if (num) num.textContent = '-' + Math.round(p * 24) + ' m';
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
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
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
