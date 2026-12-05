/* SMESH METRO - map.js
 * Draws the network from assets/js/data.js into an inline <svg>. Used on the home
 * page. Every station is a real focusable link, so the map is usable with the
 * keyboard and with the animation switched off.
 */

import { LINES, WALKWAYS, MAP_VIEW } from './data.js';
import * as i18n from './i18n.js';

const NS = 'http://www.w3.org/2000/svg';

function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const k in attrs) {
    if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, attrs[k]);
  }
  if (parent) parent.appendChild(node);
  return node;
}

function pathD(points) {
  return points.map((p, i) => (i === 0 ? 'M' : 'L') + p.x + ' ' + p.y).join(' ');
}

/* Where the station name sits relative to its dot. */
const LABEL = {
  'L1-01': 'below', 'L1-02': 'below', 'L1-03': 'below', 'L1-04': 'hub',
  'L2-01': 'above', 'L2-02': 'above', 'L2-03': 'above', 'L2-04': 'above', 'L2-05': 'above', 'L2-06': 'above',
  'L3-01': 'below', 'L3-02': 'below', 'L3-03': 'below', 'L3-04': 'below', 'L3-05': 'below', 'L3-06': 'below', 'L3-07': 'below', 'L3-08': 'below',
  'L4-01': 'above', 'L4-02': 'above', 'L4-03': 'above', 'L4-04': 'right',
  'L5-01': 'below', 'L5-02': 'below',
  'L6-01': 'above', 'L6-02': 'above'
};

export function shortName(id) {
  const s = i18n.t('station.' + id + '.short');
  if (s && s !== 'station.' + id + '.short') return s;
  const name = i18n.t('station.' + id + '.name');
  return name.length > 18 ? name.slice(0, 17) + '\u2026' : name;
}

export function buildMap(svg, opts) {
  const o = opts || {};
  const ridden = o.showRidden ? i18n.ridden() : [];
  svg.setAttribute('viewBox', '0 0 ' + MAP_VIEW.w + ' ' + MAP_VIEW.h);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', i18n.t('ui.mapAria'));
  svg.innerHTML = '';

  const gLines = el('g', { class: 'lines' }, svg);
  const gWalk = el('g', { class: 'walks' }, svg);
  const gStations = el('g', { class: 'stations' }, svg);
  const gTags = el('g', { class: 'tags' }, svg);

  /* transfer walkways under everything */
  WALKWAYS.forEach((w) => {
    el('path', { class: 'walk', d: 'M' + w.x + ' ' + w.y1 + ' V' + w.y2 }, gWalk);
  });

  LINES.forEach((line) => {
    const g = el('g', { style: '--lnc:' + line.color }, gLines);
    const d = pathD(line.stations);
    el('path', { class: 'ln' + (line.building ? ' ln--build' : ''), d: d }, g);

    /* one ambient train crawling along each finished line */
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!line.building && o.animate !== false && !calm) {
      const dot = el('circle', { class: 'dot-move', r: 5.5 }, g);
      el('animateMotion', { dur: 9 + line.stations.length * 2 + 's', repeatCount: 'indefinite', path: d, rotate: 'auto' }, dot);
    }

    /* The little line tag sits on the track, just before the first station, so it
       never collides with a name written above or below the dot. */
    const left = line.stations.reduce((a, s) => (s.x < a.x ? s : a), line.stations[0]);
    const anchorX = left.x - 46;
    const anchorY = left.y + 4;
    const tag = el('g', { style: '--lnc:' + line.color }, gTags);
    el('rect', { x: anchorX, y: anchorY - 13, width: 34, height: 22, rx: 5, fill: line.color }, tag);
    el('text', { x: anchorX + 17, y: anchorY + 3, 'text-anchor': 'middle', fill: '#fff', 'font-size': '12', 'font-weight': '800' }, tag).textContent = line.id;
  });

  LINES.forEach((line) => {
    line.stations.forEach((st) => {
      const hub = st.kind === 'hub';
      const g = el('g', {
        class: 'hit' + (st.ghost ? ' ghost' : ''),
        tabindex: '0',
        role: 'link',
        style: '--lnc:' + line.color,
        'aria-label': shortName(st.id) + ' - ' + line.id,
        /* which station and which line this group is, for the page that wants to say
           something about it: the home card is written from these before the visitor
           ever arrives, so no hover has to build anything */
        'data-st': st.id,
        'data-line': line.id
      }, gStations);

      el('circle', { class: 'halo', cx: st.x, cy: st.y, r: hub ? 26 : 20 }, g);

      if (hub) {
        el('circle', { class: 'stg stg--hub', cx: st.x, cy: st.y, r: 13 }, g);
        el('circle', { cx: st.x, cy: st.y, r: 5, fill: 'var(--ink)' }, g);
      } else if (ridden.includes(st.id)) {
        el('circle', { class: 'stg', cx: st.x, cy: st.y, r: 8, fill: line.color }, g);
      } else {
        el('circle', { class: 'stg', cx: st.x, cy: st.y, r: st.transfers ? 9 : 7.5 }, g);
      }

      const place = LABEL[st.id] || 'below';
      const name = el('text', { class: 'stt', 'font-size': hub ? '19' : '15' }, g);
      if (place === 'below') {
        name.setAttribute('x', st.x);
        name.setAttribute('y', st.y + (hub ? 34 : 27));
        name.setAttribute('text-anchor', 'middle');
      } else if (place === 'above') {
        name.setAttribute('x', st.x);
        name.setAttribute('y', st.y - 20);
        name.setAttribute('text-anchor', 'middle');
      } else if (place === 'right') {
        name.setAttribute('x', st.x + 18);
        name.setAttribute('y', st.y + 5);
        name.setAttribute('text-anchor', 'start');
      } else {
        /* the hub: written over the interchange so it never lies on a track */
        name.setAttribute('x', st.x);
        name.setAttribute('y', st.y - 30);
        name.setAttribute('text-anchor', 'middle');
      }
      if (hub) name.setAttribute('font-weight', '800');
      name.textContent = shortName(st.id);

      if (hub) {
        const sub = el('text', { class: 'stk', x: st.x, y: st.y + 52, 'text-anchor': 'middle' }, g);
        sub.textContent = i18n.t('ui.transfers').toUpperCase();
      }

      const go = () => {
        window.location.href = line.page + '#' + st.id;
      };
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });
      if (o.onHover) {
        /* the pointer is handed over with the station: the page that shows a card has to
           know where the visitor is, or it will put the card under the cursor */
        g.addEventListener('mouseenter', (e) => o.onHover(st, line, g, e));
        g.addEventListener('focus', () => o.onHover(st, line, g, null));
        g.addEventListener('mouseleave', () => o.onLeave && o.onLeave());
        g.addEventListener('blur', () => o.onLeave && o.onLeave());
      }
    });
  });

  /* the construction barrier at the end of line 6 */
  const l6 = LINES.find((l) => l.id === 'L6');
  if (l6) {
    const end = l6.stations[l6.stations.length - 1];
    el('path', { class: 'barrier', d: 'M' + (end.x + 26) + ' ' + (end.y - 18) + ' V' + (end.y + 18) }, gStations);
    el('path', { class: 'barrier', d: 'M' + (end.x + 34) + ' ' + (end.y - 18) + ' V' + (end.y + 18) }, gStations);
  }
}
