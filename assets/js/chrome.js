/* SMESH METRO - chrome.js
 * Everything that is the same on every page: header behaviour, language buttons,
 * theme, sound switch, the ticket strip and the accent colour of the current line.
 */

import { LANGS, LINES, lineById, stationById } from './data.js';
import * as i18n from './i18n.js';

export function setAccent(lineId) {
  const line = lineById(lineId);
  const root = document.documentElement;
  if (!line) {
    root.style.setProperty('--lc', '#e2453c');
    root.style.setProperty('--lc-soft', 'rgba(226,69,60,0.14)');
    return;
  }
  root.style.setProperty('--lc', line.color);
  root.style.setProperty('--lc-soft', hexToRgba(line.color, 0.14));
  root.style.setProperty('--lcd', line.colorDark);
}

export function hexToRgba(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

export function reduced() {
  return document.documentElement.classList.contains('reduced') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ---------- language buttons ---------- */
function buildLangs(host) {
  /* The group is rebuilt after every language change, which is also what
     retranslates its labels: at boot time the dictionary is not loaded yet. */
  const hadFocus = host.contains(document.activeElement);
  host.innerHTML = '';
  LANGS.forEach((l) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.lang = l.code;
    b.textContent = l.short;
    b.title = l.label;
    b.setAttribute('aria-label', i18n.t('ui.language') + ': ' + l.label);
    b.setAttribute('aria-pressed', String(l.code === i18n.lang()));
    b.addEventListener('click', () => i18n.setLang(l.code));
    host.appendChild(b);
  });
  if (hadFocus) {
    const active = host.querySelector('button[aria-pressed="true"]');
    if (active) active.focus();
  }
}

/* ---------- theme ---------- */
const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

function buildTheme(btn) {
  const night = i18n.theme() === 'night';
  btn.innerHTML = night ? SUN : MOON;
  /* The button holds an icon only, so its whole name comes from these two
     attributes and both have to come from the dictionary. */
  const label = i18n.t(night ? 'ui.themeDay' : 'ui.themeNight');
  btn.setAttribute('aria-label', label);
  btn.setAttribute('aria-pressed', String(night));
  btn.title = label;
}

/* ---------- the ticket strip ---------- */
/* The strip is fixed over the bottom of the page, so at the top of a short phone
   page it covers the first field the visitor is asked to fill in. It appears once
   there is something to summarise, which is after the first screen.

   The version before this one also showed it at once on any page too short to
   reach that point, on the argument that only the footer is under it and the
   footer already carries the clearance. That argument was wrong in its facts: at
   390x844 on 404.html the whole page is barely taller than the screen, so the
   footer is on screen while the pill is still at the bottom of the viewport, and
   the audit measured the strip 20.9 px over the "KBTU Student Support" link with
   the visitor nowhere scrolled. A page without a descent has nothing for the strip
   to summarise at all, so it now stays hidden there too.
   The class is only touched when the answer changes: this runs on the same scroll
   stream as the descent, and a style recalculation for nothing is the kind of cost
   the perf harness was built to catch. */
function armTicketReveal(host) {
  if (host.dataset.reveal === 'on') return;
  host.dataset.reveal = 'on';
  let up = null;
  const sync = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    const want = room >= 200 && window.scrollY > Math.max(120, window.innerHeight * 0.6);
    if (want === up) return;
    up = want;
    host.classList.toggle('is-up', want);
  };
  sync();
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
}

export function renderTicket() {
  const host = document.getElementById('ticket');
  if (!host) return;
  const list = i18n.ridden();
  const label = host.querySelector('.ticket__label');
  if (label) label.textContent = i18n.t('ui.ticket');
  const stops = host.querySelector('.ticket__stops');
  stops.innerHTML = '';

  if (!list.length) {
    const empty = document.createElement('span');
    empty.className = 'note';
    empty.style.fontSize = '12.5px';
    empty.textContent = i18n.t('ui.ticketEmpty');
    stops.appendChild(empty);
  } else {
    list.slice(-9).forEach((id) => {
      const found = stationById(id);
      if (!found) return;
      const name = i18n.t('station.' + id + '.name');
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'ticket__stop';
      el.style.setProperty('--sc', found.line.color);
      const dot = document.createElement('b');
      el.appendChild(dot);
      el.appendChild(document.createTextNode(name));
      el.title = name;
      el.setAttribute('aria-label', i18n.t('ui.transfer') + ': ' + name);
      el.addEventListener('click', () => {
        window.location.href = found.line.page + '#' + id;
      });
      stops.appendChild(el);
    });
    const clear = document.createElement('button');
    clear.type = 'button';
    /* the same chip as a station, with a marker class so a stylesheet or a test
       can tell the reset control apart from a stop */
    clear.className = 'ticket__stop ticket__clear';
    clear.textContent = '\u00d7';
    clear.title = i18n.t('ui.ticketClear');
    clear.setAttribute('aria-label', i18n.t('ui.ticketClear'));
    clear.addEventListener('click', () => {
      i18n.clearRidden();
      renderTicket();
    });
    stops.appendChild(clear);
  }

  const bar = host.querySelector('.ticket__bar rect');
  if (bar) bar.setAttribute('width', String(Math.min(58, 6 + list.length * 4)));
  host.hidden = false;
  armTicketReveal(host);
}

/* ---------- sound ---------- */
let ctx = null;
export function chime(kind) {
  if (!i18n.soundWanted()) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const notes = kind === 'arrive' ? [880, 1174] : [659, 523];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.value = 0;
      o.connect(g).connect(ctx.destination);
      const t0 = ctx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.12, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.5);
      o.start(t0);
      o.stop(t0 + 0.55);
    });
  } catch (e) {
    /* Audio is a bonus; a blocked AudioContext must never break the trip. */
  }
}

/* ---------- boot ---------- */
export function boot(opts) {
  const line = opts && opts.line ? opts.line : null;
  setAccent(line);

  document.documentElement.setAttribute('data-theme', i18n.theme());
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('reduced');
  }

  const langs = document.getElementById('langs');
  if (langs) buildLangs(langs);

  const themeBtn = document.getElementById('themeBtn');
  if (themeBtn) {
    buildTheme(themeBtn);
    themeBtn.addEventListener('click', () => {
      i18n.toggleTheme();
      buildTheme(themeBtn);
    });
  }

  const soundBtn = document.getElementById('soundBtn');
  if (soundBtn) {
    const sync = () => {
      const on = i18n.soundWanted();
      soundBtn.setAttribute('aria-pressed', String(on));
      soundBtn.textContent = on ? '\u266a' : '\u266a\u0338';
      soundBtn.title = on ? i18n.t('ui.soundOn') : i18n.t('ui.soundOff');
      soundBtn.setAttribute('aria-label', on ? i18n.t('ui.soundOn') : i18n.t('ui.soundOff'));
    };
    sync();
    soundBtn.addEventListener('click', () => {
      i18n.setSound(!i18n.soundWanted());
      sync();
      if (i18n.soundWanted()) chime('arrive');
    });
  }

  const menu = document.getElementById('menuBtn');
  if (menu) {
    menu.addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      menu.setAttribute('aria-expanded', String(open));
    });
    document.querySelectorAll('.nav a').forEach((a) =>
      a.addEventListener('click', () => {
        document.body.classList.remove('nav-open');
        menu.setAttribute('aria-expanded', 'false');
      })
    );
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        document.body.classList.remove('nav-open');
        menu.setAttribute('aria-expanded', 'false');
        menu.focus();
      }
    });
  }

  /* Current page in the nav, plus the line colour on each dot. */
  const here = (opts && opts.page) || document.body.dataset.page || 'home';
  document.querySelectorAll('.nav a').forEach((a) => {
    const id = a.dataset.nav;
    const l = lineById(id);
    if (l) a.querySelector('.dot').style.background = l.color;
    if (id === here) a.setAttribute('aria-current', 'page');
  });

  /* The header has no home pill. The roundel is the home link, the way every
     underground system puts the name of the network in the corner of the app bar,
     so on the landing page it is the element that says "you are here". */
  if (here === 'home') {
    const ro = document.querySelector('.roundel');
    if (ro) ro.setAttribute('aria-current', 'page');
  }

  /* A note for people whose system asks for less motion. */
  if (reduced()) {
    const bar = document.getElementById('reducedNote');
    if (bar) {
      bar.textContent = i18n.t('ui.reduced');
      bar.hidden = false;
    }
  }

  renderTicket();
  document.addEventListener('sm:lang', () => {
    renderTicket();
    const lh = document.getElementById('langs');
    if (lh) buildLangs(lh);
    if (reduced()) {
      const bar = document.getElementById('reducedNote');
      if (bar) bar.textContent = i18n.t('ui.reduced');
    }
    const sb = document.getElementById('soundBtn');
    if (sb) {
      const on = i18n.soundWanted();
      sb.setAttribute('aria-label', on ? i18n.t('ui.soundOn') : i18n.t('ui.soundOff'));
      sb.title = on ? i18n.t('ui.soundOn') : i18n.t('ui.soundOff');
    }
    /* Both icon buttons take their whole name from these attributes, so a
       language change has to rewrite them instead of leaving English behind. */
    const tb = document.getElementById('themeBtn');
    if (tb) buildTheme(tb);
  });
  document.addEventListener('sm:ridden', renderTicket);
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function lineStationName(id) {
  return i18n.t('station.' + id + '.name');
}

export const ALL_LINES = LINES;
