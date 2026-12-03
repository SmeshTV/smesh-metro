/* SMESH METRO - ride.js
 * The engine of a line page: the strip map, the doors that close, the tunnel that
 * rushes past, the platform card that is revealed, the list view, the keyboard,
 * the swipe and the shareable station address.
 */

import { LINES, lineById, stationIndex } from './data.js';
import * as i18n from './i18n.js';
import { boot, chime, reduced, setAccent, hexToRgba } from './chrome.js';

const LINE = lineById(document.body.dataset.line);
const D = { shut: 620, travel: 1000, open: 620 };

let idx = 0;
let busy = false;

const stage = document.getElementById('stage');
const ledV = document.getElementById('ledV');
const ledK = document.getElementById('ledK');
const card = document.getElementById('card');
const pos = document.getElementById('pos');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const hint = document.getElementById('hint');
const stripHost = document.getElementById('strip');
const lvHost = document.getElementById('lv');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- strip map ---------------- */
/* The strip is drawn in its own pixel width, not in a fixed 1000-unit viewBox.
   A fixed viewBox would be scaled down to fit a phone and the stations would
   turn into unreadable specks, so the drawing simply gets narrower instead. */
let stripW = 1000;

function stripPad() {
  return stripW < 560 ? 24 : 46;
}

function stripX(i, n) {
  const p = stripPad();
  return p + (i * (stripW - 2 * p)) / Math.max(1, n - 1);
}

function buildStrip() {
  const n = LINE.stations.length;
  /* .strip adds 16px of padding on both sides, so the drawing box is narrower
     than the element that holds it. */
  stripW = Math.max(300, Math.min(1000, (stripHost.clientWidth || 1032) - 32));
  const narrow = stripW < 560;
  const tw = narrow ? 34 : 52;
  const x = (i) => stripX(i, n);
  /* Every station owns a band exactly as wide as the distance to its neighbour,
     so the eight tap areas tile the line without touching twice. They used to be
     circles of radius 22, which on a phone, where the pitch falls to 40 px, made
     every pair of stations claim the same 4 px of screen: the audit measured that
     as seven overlapping controls on every line page. A band is also the shape a
     passenger actually aims at, because the number above or below the dot is part
     of the station, not decoration next to it. */
  const pitch = (stripW - 2 * stripPad()) / Math.max(1, n - 1);
  const band = Math.max(26, Math.min(pitch, 76));
  let svg = '<svg viewBox="0 0 ' + stripW + ' 78" width="' + stripW + '" height="78" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + LINE.id + '">';
  svg += '<path class="track" d="M' + x(0) + ' 46 H' + x(n - 1) + '"/>';
  svg += '<rect class="filled" id="filled" x="' + x(0) + '" y="43" height="6" rx="3" width="' + (stripW - 2 * stripPad()) + '"></rect>';
  LINE.stations.forEach((s, i) => {
    svg +=
      '<g class="hit" data-go="' + s.id + '" tabindex="0" role="button" aria-label="' + esc(i18n.t('station.' + s.id + '.name')) + '">' +
      '<rect class="band" x="' + (x(i) - band / 2).toFixed(1) + '" y="6" width="' + band.toFixed(1) + '" height="66" fill="transparent"></rect>' +
      '<circle class="dot" cx="' + x(i) + '" cy="46" r="' + (s.kind === 'hub' ? 10 : 7.5) + '"></circle>' +
      '<text class="cap" x="' + x(i) + '" y="' + (i % 2 ? 17 : 72) + '" text-anchor="middle">' + (i + 1) + '</text>' +
      '</g>';
  });
  svg +=
    '<g class="train" id="train" transform="translate(' + x(0) + ',0)">' +
    '<rect x="' + -tw / 2 + '" y="20" width="' + tw + '" height="15" rx="6"></rect>' +
    '<text x="0" y="31" text-anchor="middle">' + LINE.id + '</text>' +
    '</g>';
  svg += '</svg>';
  stripHost.innerHTML = svg;

  const filled = stripHost.querySelector('#filled');
  filled.style.transformBox = 'fill-box';
  filled.style.transformOrigin = 'left center';

  stripHost.querySelectorAll('[data-go]').forEach((g) => {
    const target = stationIndex(LINE, g.dataset.go);
    const jump = () => goTo(target);
    g.addEventListener('click', jump);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        jump();
      }
    });
  });
}

function esc(s) {
  /* & first, or the escapes below escape their own ampersands. Used for text
     nodes and for double-quoted attribute values inside a template string. */
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function updateStrip() {
  const n = LINE.stations.length;
  const progress = n > 1 ? idx / (n - 1) : 0;
  const filled = stripHost.querySelector('#filled');
  if (filled) filled.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
  const train = stripHost.querySelector('#train');
  if (train) train.setAttribute('transform', 'translate(' + stripX(idx, n) + ',0)');
  stripHost.querySelectorAll('.hit').forEach((g, i) => {
    const dot = g.querySelector('.dot');
    dot.classList.toggle('done', i < idx);
    dot.classList.toggle('now', i === idx);
    g.setAttribute('aria-current', i === idx ? 'true' : 'false');
  });
}

/* ---------------- the platform card ---------------- */
function stationCard(s) {
  const name = i18n.t('station.' + s.id + '.name');
  const wrap = document.createElement('div');
  wrap.className = 'arrive' + (s.ghost ? ' ghost' : '');

  const plate = document.createElement('div');
  plate.className = 'nameplate';
  plate.innerHTML =
    '<span class="nameplate__no">' + (idx + 1) + '</span><span class="nameplate__name">' + esc(name) + '</span>';
  wrap.appendChild(plate);

  if (s.ghost) {
    const haz = document.createElement('div');
    haz.className = 'hazard';
    haz.setAttribute('aria-hidden', 'true');
    wrap.appendChild(haz);
  }

  const chipRow = document.createElement('p');
  chipRow.style.marginTop = '18px';
  const chip = document.createElement('span');
  chip.className = 'chip';
  chip.innerHTML = '<span class="dot"></span>' + esc(i18n.t('station.' + s.id + '.chip'));
  chipRow.appendChild(chip);
  if (s.state) {
    const statusText = i18n.t('ui.status.' + s.state);
    /* Some stations carry the same words in their own chip; showing both twice
       looks like a bug, so the second chip only appears when it says more. */
    if (statusText !== i18n.t('station.' + s.id + '.chip')) {
      const st = document.createElement('span');
      st.className = 'chip chip--muted';
      st.style.marginLeft = '8px';
      st.textContent = statusText;
      chipRow.appendChild(st);
    }
  }
  wrap.appendChild(chipRow);

  const body = document.createElement('p');
  body.className = 'card__body';
  body.textContent = i18n.t('station.' + s.id + '.body');
  wrap.appendChild(body);

  const pts = i18n.tlist('station.' + s.id + '.points');
  if (pts.length && pts[0]) {
    const ul = document.createElement('ul');
    ul.className = 'points';
    pts.forEach((p) => {
      const li = document.createElement('li');
      li.textContent = p;
      ul.appendChild(li);
    });
    wrap.appendChild(ul);
  }

  const foot = document.createElement('div');
  foot.className = 'card__foot';
  if (s.repo) {
    const a = document.createElement('a');
    a.className = 'btn btn--solid';
    a.href = s.repo;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = i18n.t('ui.openRepo');
    foot.appendChild(a);
  } else if (s.kind === 'project') {
    const span = document.createElement('span');
    span.className = 'chip chip--muted';
    span.textContent = i18n.t('ui.status.private');
    foot.appendChild(span);
  }
  if (s.stack && s.stack.length) {
    const lab = document.createElement('span');
    lab.className = 'note';
    lab.textContent = i18n.t('ui.stack') + ': ' + s.stack.join(', ');
    foot.appendChild(lab);
  }
  wrap.appendChild(foot);

  /* interchanges */
  const transfers = s.transfers || (s.kind === 'hub' ? LINES.filter((l) => l.id !== LINE.id).map((l) => l.id) : null);
  if (transfers && transfers.length) {
    const box = document.createElement('div');
    box.className = 'transfers';
    const lab = document.createElement('span');
    lab.className = 'tlabel';
    lab.textContent = i18n.t('ui.transfers') + ':';
    box.appendChild(lab);
    transfers.forEach((tid) => {
      const l = lineById(tid);
      if (!l) return;
      const a = document.createElement('a');
      a.className = 'tchip';
      a.style.setProperty('--tc', l.color);
      a.href = l.page + '#';
      a.innerHTML = '<i></i>' + esc(l.id + ' - ' + lineLabel(l));
      a.setAttribute('aria-label', i18n.t('ui.transfer') + ': ' + lineLabel(l));
      box.appendChild(a);
    });
    wrap.appendChild(box);
  }

  if (s.ghost) {
    const note = document.createElement('p');
    note.className = 'note';
    note.style.marginTop = '16px';
    note.textContent = i18n.t('station.' + s.id + '.barrier');
    wrap.appendChild(note);
  }

  return wrap;
}

function lineLabel(line) {
  const full = i18n.t('page.' + line.page.replace('.html', '') + '.title');
  const parts = String(full).split('|');
  return (parts[1] || parts[0]).trim();
}

function renderCard() {
  const s = LINE.stations[idx];
  card.innerHTML = '';
  card.appendChild(stationCard(s));
  card.id = 'card';
  pos.textContent = i18n.t('ui.of', { a: idx + 1, b: LINE.stations.length });
  prevBtn.disabled = idx === 0;
  const last = idx === LINE.stations.length - 1;
  /* At the terminus the same button hands the visitor to the next line, so it
     stays enabled and says what it will do. Disabling it with a label that
     promises a transfer is how the tour used to end with a dead control. */
  nextBtn.disabled = false;
  nextBtn.querySelector('.lbl').textContent = last ? i18n.t('ui.nextLine') : i18n.t('ui.next');
  ledV.textContent = s.name || i18n.t('station.' + s.id + '.name');
  ledK.textContent = i18n.t('ui.here');
  updateStrip();
  i18n.markRidden(s.id);
}

/* ---------------- travel ---------------- */
async function goTo(target) {
  if (target === idx || target < 0 || target >= LINE.stations.length || busy) return;
  busy = true;
  const calm = reduced();
  const nextStation = LINE.stations[target];
  const forward = target > idx;

  if (calm) {
    idx = target;
    renderCard();
    setHash();
    busy = false;
    chime('arrive');
    return;
  }

  stage.dataset.doors = 'shutting';
  stage.dataset.move = 'no';
  await wait(D.shut);
  stage.dataset.doors = 'closed';
  ledV.textContent = i18n.t('station.' + nextStation.id + '.name');
  ledK.textContent = i18n.t('ui.next');
  ledV.classList.remove('flip');
  void ledV.offsetWidth;
  ledV.classList.add('flip');
  stage.dataset.move = 'yes';
  /* --speed is a registered property that does not inherit, so it has to be
     written onto the one element that reads it. Writing it on the stage, as the
     first version did, reached nothing once the property was declared. */
  const rings = stage.querySelector('.tunnel__rings');
  if (rings) rings.style.setProperty('--speed', forward ? '0.5' : '0.3');
  await wait(D.travel);
  stage.dataset.move = 'no';
  idx = target;
  renderCard();
  setHash();
  stage.dataset.doors = 'open';
  chime('arrive');
  await wait(D.open);
  stage.dataset.doors = 'idle';
  busy = false;
}

function setHash() {
  const id = LINE.stations[idx].id;
  if (window.history && history.replaceState) {
    history.replaceState(null, '', '#' + id);
  } else {
    location.hash = id;
  }
}

/* ---------------- list view ---------------- */
function buildList() {
  lvHost.innerHTML = '';
  LINE.stations.forEach((s, i) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'lv__row';
    row.setAttribute('aria-current', String(i === idx));
    const no = document.createElement('span');
    no.className = 'lv__no';
    no.textContent = LINE.id + '-' + String(i + 1).padStart(2, '0');
    const mid = document.createElement('span');
    const name = document.createElement('span');
    name.className = 'lv__name';
    name.textContent = i18n.t('station.' + s.id + '.name');
    const body = document.createElement('p');
    body.className = 'lv__body';
    body.textContent = i18n.t('station.' + s.id + '.body');
    mid.append(name, body);
    const tags = document.createElement('span');
    tags.className = 'lv__tags';
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = i18n.t('station.' + s.id + '.chip');
    tags.appendChild(chip);
    if (s.repo) {
      const out = document.createElement('a');
      out.className = 'chip chip--muted';
      out.href = s.repo;
      out.target = '_blank';
      out.rel = 'noopener noreferrer';
      out.textContent = i18n.t('ui.status.public');
      tags.appendChild(out);
    }
    row.append(no, mid, tags);
    row.addEventListener('click', () => {
      setView('ride');
      /* goTo is async and moves idx, so "was this already the current station"
         has to be decided before the trip starts, not after it commits */
      const wasCurrent = i === idx;
      goTo(i);
      if (wasCurrent) window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
    });
    lvHost.appendChild(row);
  });
}

function setView(v) {
  document.body.dataset.view = v;
  const listSection = document.getElementById('listSection');
  const stageEl = document.getElementById('stage');
  const listBtn = document.getElementById('listBtn');
  const rideBtn = document.getElementById('rideBtn');
  const list = v === 'list';
  listSection.hidden = !list;
  stageEl.hidden = list;
  listBtn.hidden = list;
  rideBtn.hidden = !list;
  if (list) buildList();
}

/* ---------------- boot ---------------- */
async function start() {
  boot({ page: LINE.id, line: LINE.id });
  await i18n.init();
  setAccent(LINE.id);

  document.getElementById('lineKicker').textContent =
    i18n.t('ui.line') + ' ' + (LINES.indexOf(LINE) + 1) + ' - ' + lineLabel(LINE);
  document.documentElement.dataset.titleKey = 'meta.' + LINE.page.replace('.html', '') + '.title';
  document.documentElement.dataset.descKey = 'meta.' + LINE.page.replace('.html', '') + '.desc';
  document.documentElement.style.setProperty('--lc-soft', hexToRgba(LINE.color, 0.14));
  hint.textContent = i18n.t('ui.keyboard');
  /* the carriage is a landmark on the page, so its name follows the language */
  const nameTheStage = () => {
    if (i18n.degraded()) return;
    stage.setAttribute('aria-label', i18n.t('ui.lineAria', { a: LINES.indexOf(LINE) + 1 }) + ' - ' + lineLabel(LINE));
  };
  nameTheStage();

  /* where to start: #L3-04 in the address */
  const fromHash = (location.hash || '').replace('#', '');
  const requested = stationIndex(LINE, fromHash);
  idx = requested >= 0 ? requested : 0;

  buildStrip();
  renderCard();
  setView('ride');
  i18n.applyChrome();
  i18n.onLang(() => {
    buildStrip();
    renderCard();
    updateStrip();
    nameTheStage();
    if (document.body.dataset.view === 'list') buildList();
    hint.textContent = i18n.t('ui.keyboard');
    document.getElementById('lineKicker').textContent =
      i18n.t('ui.line') + ' ' + (LINES.indexOf(LINE) + 1) + ' - ' + lineLabel(LINE);
  });

  prevBtn.addEventListener('click', () => goTo(idx - 1));
  nextBtn.addEventListener('click', () => {
    if (idx === LINE.stations.length - 1) {
      const nxt = LINES[(LINES.indexOf(LINE) + 1) % LINES.length];
      window.location.href = nxt.page;
    } else {
      goTo(idx + 1);
    }
  });
  document.getElementById('listBtn').addEventListener('click', () => setView('list'));
  document.getElementById('rideBtn').addEventListener('click', () => setView('ride'));

  document.addEventListener('keydown', (e) => {
    /* The target is not always an element: a key pressed while the document has
       the focus arrives with document as its target, and document has no
       matches(). */
    const t = e.target;
    if (t && typeof t.matches === 'function' && t.matches('input, textarea, select')) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(idx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(idx - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goTo(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goTo(LINE.stations.length - 1);
    }
  });

  /* swipe on phones */
  let x0 = null;
  stage.addEventListener('touchstart', (e) => {
    /* a touch event with no changedTouches exists on some synthetic and
       accessibility input; reading [0].clientX there throws inside the handler */
    if (!e.changedTouches || !e.changedTouches.length) return;
    x0 = e.changedTouches[0].clientX;
  }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (x0 === null || !e.changedTouches || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 46) goTo(idx + (dx < 0 ? 1 : -1));
    x0 = null;
  }, { passive: true });

  window.addEventListener('hashchange', () => {
    const id = (location.hash || '').replace('#', '');
    const t = stationIndex(LINE, id);
    if (t >= 0) goTo(t);
  });

  /* The strip is drawn in real pixels, so a window resize or a phone rotation
     means it has to be measured and drawn again. */
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      buildStrip();
      updateStrip();
    }, 180);
  });

  document.body.classList.add('ready');
}

/* A page that loads this module without naming a line is a mistake somewhere in
   the markup. Warn and stop instead of throwing inside the boot sequence. */
if (LINE) {
  start();
} else {
  console.warn('ride.js loaded on a page without a data-line attribute');
}
