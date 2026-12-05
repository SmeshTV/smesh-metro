/* SMESH METRO - tools/audit.cjs
 * Reads every page in a real browser and reports the four things a screenshot
 * pass cannot be trusted about: controls that sit too close to be told apart,
 * boxes that stick out of their viewport, text the box has clipped, and motion
 * that finishes before the eye has followed it.
 *
 *   node tools/audit.cjs                      # all pages, both widths, both themes
 *   node tools/audit.cjs --page=projects.html --w=390
 *   node tools/audit.cjs --gap=10 --fast=260  # retune the two thresholds
 *
 * Six rules keep the report worth reading, and each exists because an earlier
 * version of this tool cried wolf without it. Only an element that carries words
 * or takes a click is asked whether it reaches past the page, and an element
 * inside a clipping frame that is itself on screen is excused, so the rails that
 * run past the tunnel mouth and the doors that stand off stage are scenery again
 * rather than defects. A control on a map is measured by its ink and not by the
 * transparent band that makes it tappable, so stations 41 px apart stop
 * overlapping, while that same band is what the target-size column reads. A pair
 * is only a spacing case when both targets belong to the same layer, because the
 * ticket bar floats over the page by design: those pairs are counted separately
 * as `overlay` and do not fail a row. Three adjacent chips drawn inside one tray
 * are a segmented control and not three buttons, and are counted as `segments`.
 * A link with no background and no border at a desktop width is a piece of text,
 * which is what the fingertip floor of WCAG 2.5.8 excludes, and the excuse is
 * withdrawn below 700 px. And motion is read on ::before and ::after too, because
 * two of the ride's loops, the sleepers sliding under the train and the dashes on
 * the escalator handrail, live on a pseudo-element that a walk over real nodes
 * never reaches.
 *
 * A seventh read is not about controls at all. Any aria-hidden box that draws its
 * own border and carries words is compared with every real target and counted as
 * `plate`, because the complaint that started the spacing pass was the hero
 * nameplate standing 0 px under the enter button: rounded, bordered and shadowed,
 * it is read as a button by the eye whatever the stylesheet calls it. Those pairs
 * get no exemption for height, since a tall plate touching a target is exactly the
 * false button, and no pair is reported across layers, since the ticket bar floats
 * by design. Backdrops are excluded by area, so the sky is scenery.
 *
 * Two exceptions are named in the output rather than folded silently into a
 * threshold. `speed` lists the loops that run under the 1400 ms floor because
 * their cycle is the speed of a vehicle and the ink that moves is a 2 px stripe at
 * 6 % alpha, not an object the eye can lose. `driven` lists the depth mark's 100 ms
 * transition because home.js writes that element on every frame of the scroll, so
 * the transition is the filter between two writes and not a reveal. Both are
 * printed so a reader can disagree with them.
 *
 * It measures, it does not judge the design: a pair of controls 6 px apart is a
 * fact about the layout, and whether that fact is a defect is decided by the
 * person looking at the frame. Output goes to stdout and to
 * docs/evidence/audit.json so the numbers can be quoted and re-taken.
 */
const fs = require('fs');
const path = require('path');

const argv = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) argv[m[1]] = m[2] === undefined ? true : m[2];
}
const PORT = argv.port || '9222';
const BASE = (argv.base || 'http://localhost:8123').replace(/\/$/, '');
const ROOT = path.resolve(__dirname, '..');
/* Eight pixels used to be the bar, and the header nav sat at exactly eight, so the
   column came back clean on a row of seven pills that a person reads as one button.
   A threshold a page can touch without crossing is not a check. Twelve is the number
   this site is now built to, and it is measured against the painted box, not the
   layout box, so a background that bleeds out of a control still counts as crowding. */
const GAP = Number(argv.gap || 12);          /* px of clear air a target should have */
const FAST = Number(argv.fast || 260);      /* ms below which a motion is a flash */
const PAGES = argv.page ? [argv.page] : [
  'index.html', 'courses.html', 'projects.html', 'education.html', 'experience.html',
  'future.html', 'life.html', 'contact.html', 'privacy.html', '404.html'
];
const VIEWS = argv.w ? [[Number(argv.w), Number(argv.h || 950)]] : [[1500, 950], [390, 844]];
const THEMES = argv.theme ? [argv.theme] : ['day', 'night'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* Everything below runs inside the page. It only reads geometry and computed
   style, so it never changes what it is measuring. */
const PROBE = `(() => {
  const W = innerWidth, H = innerHeight;
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    if (r.width < 1 || r.height < 1) return null;
    if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return null;
    if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) return null;
    return r;
  };
  const label = (el) => (el.id ? '#' + el.id : el.tagName.toLowerCase() +
    (typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : ''));
  const text = (el) => (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 28);
  /* Two different boxes matter for a control and they are not the same question.
     What you can hit is the whole group, transparent band included. What looks
     cramped is the ink: a station on a strip is a 15 px dot printed 40 px from
     the next one, and the invisible band that makes it tappable on a phone is
     allowed to touch its neighbour because nothing about it is visible. The
     first version measured the band and reported every station pair on every
     line as overlapping, which is why the spacing column now asks the ink and
     the target-size column asks the band. */
  /* getComputedStyle answers a transparent paint with rgba(0, 0, 0, 0), not with
     the word, so the alpha has to be read out of the string. Two columns need it:
     the ink of an SVG shape and the box of an HTML control. */
  const solid = (v) => {
    if (!v || v === 'none' || v === 'transparent') return false;
    const m = /rgba?\\(([^)]+)\\)/.exec(v);
    if (!m) return true;
    const parts = m[1].split(',');
    return +(parts.length > 3 ? parts[3] : 1) > 0;
  };
  const shapes = (el) => {
    let b = null;
    for (const c of el.querySelectorAll('circle, rect, path, text')) {
      const s = getComputedStyle(c);
      const inked = (solid(s.fill) && +s.opacity !== 0) ||
        (solid(s.stroke) && parseFloat(s.strokeWidth) > 0);
      if (!inked) continue;
      const r = c.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      b = b ? { left: Math.min(b.left, r.left), top: Math.min(b.top, r.top),
        right: Math.max(b.right, r.right), bottom: Math.max(b.bottom, r.bottom) } : r;
    }
    return b;
  };
  const box = (b) => ({ left: b.left, top: b.top, right: b.right, bottom: b.bottom,
    width: b.right - b.left, height: b.bottom - b.top });
  const hit = (el) => {
    if (el.tagName.toLowerCase() !== 'g') return el.getBoundingClientRect();
    let b = null;
    for (const c of el.querySelectorAll('circle, rect, path')) {
      const r = c.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      b = b ? { left: Math.min(b.left, r.left), top: Math.min(b.top, r.top),
        right: Math.max(b.right, r.right), bottom: Math.max(b.bottom, r.bottom) } : r;
    }
    return b || el.getBoundingClientRect();
  };
  const underFixed = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (getComputedStyle(n).position === 'fixed') return true;
    }
    return false;
  };
  /* Three languages in one tray are not three buttons standing near each other,
     they are one control with three states, and the tray's own border is what
     separates it from the sound switch beside it. Measuring the air between two
     segments of the same control reported a defect on every page of a site that
     has no such defect. A pair is therefore treated as one control when both
     belong to the same parent, that parent is drawn as a container (it has a
     border or a background of its own), and the two are the same kind of
     element. The segments still have to be big enough to hit, which is what the
     target-size column asks. */
  const tray = (el) => {
    const p = el.parentElement;
    if (!p || p === document.body) return null;
    const s = getComputedStyle(p);
    const drawn = (s.backgroundImage && s.backgroundImage !== 'none') ||
      (s.backgroundColor && s.backgroundColor !== 'rgba(0, 0, 0, 0)') ||
      (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none');
    if (!drawn) return null;
    return [...p.children].every((c) => c.tagName === el.tagName) ? p : null;
  };
  const controls = [...document.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [tabindex]')]
    .map((el) => {
      const r = vis(el);
      if (!r) return null;
      const isGroup = el.tagName.toLowerCase() === 'g';
      const ink = isGroup ? (shapes(el) || r) : r;
      return { el, r, paint: box(ink), hit: box(hit(el)), float: underFixed(el) };
    }).filter(Boolean);

  /* pairs of controls with too little air between them */
  const close = [];
  const overlay = [];
  let segments = 0;
  for (let i = 0; i < controls.length; i++) {
    for (let j = i + 1; j < controls.length; j++) {
      const a = controls[i].paint, b = controls[j].paint;
      /* The ticket bar and the gauge float over the page, so they always sit on
         top of whatever the visitor has reached. That is a stacking decision, not
         a spacing decision: only compare a pair when both belong to the flow or
         both belong to the same floating layer. */
      const cross = controls[i].float !== controls[j].float;
      if (tray(controls[i].el) && tray(controls[i].el) === tray(controls[j].el)) { segments++; continue; }
      const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      let gap = null, axis = null;
      if (overlapX > 4 && overlapY > 4) { gap = -Math.min(overlapX, overlapY); axis = 'overlap'; }
      else if (overlapX > 4) { gap = Math.max(a.top - b.bottom, b.top - a.bottom); axis = 'stacked'; }
      else if (overlapY > 4) { gap = Math.max(a.left - b.right, b.left - a.right); axis = 'beside'; }
      else continue;
      /* Two targets stacked one under the other only need air between them when
         one of them is short. A 105 px departure row is not missable because the
         next row starts where it ends, and a table whose cells touch is a table,
         not a crowd. */
      if (axis === 'stacked' && Math.min(a.height, b.height) >= 44) continue;
      if (gap >= ${GAP}) continue;
      const row = { a: label(controls[i].el), b: label(controls[j].el), axis,
        gap: +gap.toFixed(1), aw: Math.round(a.width), ah: Math.round(a.height),
        bw: Math.round(b.width), bh: Math.round(b.height),
        ta: text(controls[i].el), tb: text(controls[j].el) };
      (cross ? overlay : close).push(row);
    }
  }

  /* A drawn plate is not a control, so the loop above is blind to it, and it was
     blind to the defect that started this whole section: the street nameplate in
     the hero sat with 0 px of air under the enter button. That pair is not two
     targets the thumb might miss, it is two objects the eye reads as one, because
     the plate is rounded, bordered and shadowed like a button. So the rule here is
     about ink, not about hit areas: any aria-hidden box that draws its own border
     and carries text may not come closer to a real control than the air floor, and
     unlike the control pairs above it gets no exemption for being tall, because a
     tall plate touching a button is exactly the false button this is meant to catch. */
  const plateSet = [...document.querySelectorAll('[aria-hidden="true"]')].filter((el) => {
    if (el.querySelector('a[href], button, input, select, textarea, [tabindex]')) return false;
    if (el.tagName.indexOf('SVG') === 0 || el.tagName === 'G') return false;
    const s = getComputedStyle(el);
    if (!(parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none')) return false;
    if (!(el.textContent || '').trim()) return false;
    const r = vis(el);
    if (!r) return false;
    /* a box this wide is a backdrop, not an object standing next to something */
    return r.width * r.height < window.innerWidth * window.innerHeight * 0.25;
  }).map((el) => ({ el, paint: box(el.getBoundingClientRect()), float: underFixed(el) }));

  const plate = [];
  for (const c of controls) {
    for (const p of plateSet) {
      if (p.el.contains(c.el) || c.el.contains(p.el) || p.float !== c.float) continue;
      const a = c.paint, b = p.paint;
      const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      let gap = null, axis = null;
      if (overlapX > 4 && overlapY > 4) { gap = -Math.min(overlapX, overlapY); axis = 'overlap'; }
      else if (overlapX > 4) { gap = Math.max(a.top - b.bottom, b.top - a.bottom); axis = 'stacked'; }
      else if (overlapY > 4) { gap = Math.max(a.left - b.right, b.left - a.right); axis = 'beside'; }
      else continue;
      if (gap >= ${GAP}) continue;
      plate.push({ a: label(c.el), b: 'plate ' + (p.el.className || p.el.tagName).toString().split(' ')[0],
        axis, gap: +gap.toFixed(1), aw: Math.round(a.width), ah: Math.round(a.height),
        bw: Math.round(b.width), bh: Math.round(b.height), ta: text(c.el), tb: text(p.el).slice(0, 24) });
    }
  }

  /* Boxes that stick out of the page. The first version measured every layout
     box and reported 707 defects, of which almost all were scenery: the rails
     run past the tunnel mouth on purpose, the doors stand a whole width off
     stage until they close, the sky is wider than the sky. Two facts separate
     that from a real problem, and both are now in the rule. Only an element that
     says something or can be clicked is asked, because a decorated rectangle
     reaching past the edge is the drawing, not a broken layout. And an element
     framed by a clipping container that is itself inside the viewport cannot
     reach the edge at all, so it is the frame doing the cutting, which is the
     point of a frame. What is left is a word or a button the visitor cannot
     get to, which is the defect the screenshots were hiding. */
  const out = [];
  const isCtl = (el) => el.matches('a[href], button, input, select, textarea, [role="button"], [tabindex]');
  for (const el of document.querySelectorAll('body *')) {
    const r = vis(el);
    if (!r) continue;
    const s = getComputedStyle(el);
    if (s.position === 'fixed') continue;
    const says = el.childElementCount === 0 && !!(el.textContent || '').trim();
    if (!says && !isCtl(el)) continue;
    let framed = false;
    for (let n = el.parentElement; n; n = n.parentElement) {
      const ns = getComputedStyle(n);
      if (ns.overflowX === 'visible' && ns.overflowY === 'visible') continue;
      const p = n.getBoundingClientRect();
      if (p.left > 2 && p.right < W - 2) { framed = true; break; }
    }
    if (framed) continue;
    const over = Math.round(Math.max(0, r.right - W) + Math.max(0, 0 - r.left));
    if (over > 2) out.push({ el: label(el), right: Math.round(r.right), left: Math.round(r.left),
      over, text: text(el) });
  }

  /* text its own box had to clip. Only leaves are asked: a section that clips is
     usually reporting a child that clips, and the child is the useful line. */
  const clippedText = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = vis(el);
    if (!r) continue;
    if (el.childElementCount > 0) continue;
    if (!(el.textContent || '').trim()) continue;
    if (el.scrollWidth - el.clientWidth > 2 && getComputedStyle(el).overflow !== 'visible') {
      clippedText.push({ el: label(el), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, text: text(el) });
    }
  }

  /* Motion: every animation and transition the page actually applies. The first
     version walked real nodes only, which meant it never saw the four loops that
     carry the ride: the tunnel floor and the carriage rush are painted on
     ::before and ::after, and so are the escalator handrail and the gate flap. A
     page whose fastest flicker lives on a pseudo-element is a page this tool
     would have certified clean without reading. */
  const motions = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el)) continue;
    for (const pseudo of [null, '::before', '::after']) {
      const s = getComputedStyle(el, pseudo);
      const who = label(el) + (pseudo || '');
      const list = (prop, name) => {
        const v = s[prop];
        if (!v || v === 'none' || v === '0s') return;
        v.split(',').forEach((d, i) => {
          const ms = Math.round(parseFloat(d) * (d.includes('ms') ? 1 : 1000));
          if (!ms) return;
          const delayRaw = (s[name] || '0s').split(',')[i] || '0s';
          const delay = Math.round(parseFloat(delayRaw) * (delayRaw.includes('ms') ? 1 : 1000)) || 0;
          const loop = prop === 'animationDuration'
            ? ((s.animationIterationCount || '1').split(',')[i] || '1').trim() : '1';
          motions.push({ el: who, ms, delay, loop, name: prop === 'animationDuration' ? 'animation' : 'transition',
            fn: (s.animationTimingFunction || s.transitionTimingFunction || '').split(',')[i] || '',
            prop: prop === 'animationDuration' ? (s.animationName || '').split(',')[i] : '' });
        });
      };
      list('animationDuration', 'animationDelay');
      list('transitionDuration', 'transitionDelay');
    }
  }
  /* A short transition is a snap on a control the visitor touches, but it is the
     right answer on an element the scroll handler drives every frame: there the
     transition is the smoothing filter between two writes, not a response to a
     click. The gauge mark is rewritten by home.js on each frame of the descent, so
     it is listed under "driven" instead of counted as a defect. */
  const DRIVEN = ['.gauge__mark'];
  const isDriven = (m) => DRIVEN.some((s) => m.el.indexOf(s) >= 0);
  const driven = motions.filter((m) => m.name === 'transition' && isDriven(m));
  const fast = motions.filter((m) => m.name === 'transition' && m.ms < 120 && !isDriven(m));
  /* A loop shorter than 1400 ms is normally a flicker: one object appearing and
     vanishing faster than the eye can follow it. Two loops here are not that. The
     sleepers under the train (rushfloor, 1100 ms) and the dashes on the escalator
     handrail (handrail, 1200 ms) are textures whose cycle is the speed of the
     vehicle, and the ink that moves is a 2 px stripe at 6 % alpha and a 10 px dash
     at 34 %: there is no object for the eye to lose. Slowing them to the floor
     would make the train crawl. They are listed under "speed" so the exception
     stays in the evidence instead of in a threshold nobody reads. */
  const SPEED = ['rushfloor', 'handrail'];
  const speedLoops = motions.filter((m) => m.loop === 'infinite' && m.ms < 1400 && SPEED.indexOf(m.prop) >= 0);
  const fastLoop = motions.filter((m) => m.loop === 'infinite' && m.ms < 1400 && SPEED.indexOf(m.prop) < 0);
  const fastOnce = motions.filter((m) => m.name === 'animation' && m.loop !== 'infinite' && m.ms < ${FAST});

  /* controls whose box is smaller than the 24 px a fingertip needs. A link inside
     a sentence is excused: its line is the target, not its own box. */
  const inProse = (el) => {
    let n = el;
    while (n && n !== document.body) {
      const d = getComputedStyle(n).display;
      if (d === 'inline' || d === 'inline-block') return true;
      n = n.parentElement;
    }
    return false;
  };
  /* The second half of the same exception. A footer list is display:flex, so its
     links are not "inline" in the CSS sense, but a link that carries no box of its
     own is still a piece of text: nothing about the page asks a finger to land on
     a 23 px tall rectangle, the words are the target and the line above and below
     belong to the same list. Only a control that paints a background or draws a
     border is claiming to be a button, and those are measured. On a phone the
     excuse is withdrawn, because there the finger rule was written for. */
  const bareText = (el) => {
    if (W < 700) return false;
    if (el.tagName !== 'A' || el.childElementCount > 1) return false;
    if (!(el.textContent || '').trim()) return false;
    const s = getComputedStyle(el);
    /* A border colour is not a border. getComputedStyle answers border-color with
       the text colour on an element that draws nothing, so the style and the width
       have to be asked as well or every plain link looks painted. */
    const drawn = s.borderStyle !== 'none' && parseFloat(s.borderTopWidth) > 0 && solid(s.borderColor);
    const painted = solid(s.backgroundColor) || drawn;
    return !painted && s.display !== 'flex' && s.display !== 'grid';
  };
  const small = controls.filter((c) => (c.hit.width < 24 || c.hit.height < 24) && !inProse(c.el) && !bareText(c.el))
    .map((c) => ({ el: label(c.el), w: Math.round(c.hit.width), h: Math.round(c.hit.height), text: text(c.el) }));

  return JSON.stringify({
    viewport: W + 'x' + H,
    horizontalScroll: document.documentElement.scrollWidth - W,
    close: close.sort((x, y) => x.gap - y.gap).slice(0, 40),
    plate: plate.sort((x, y) => x.gap - y.gap).slice(0, 20),
    overlay: overlay.sort((x, y) => x.gap - y.gap).slice(0, 10),
    segments,
    out: out.sort((x, y) => y.over - x.over).slice(0, 20),
    clipped: clippedText.slice(0, 20),
    fast: fast.sort((x, y) => x.ms - y.ms).slice(0, 25),
    driven: driven.map((m) => ({ el: m.el, ms: m.ms })),
    fastLoop: fastLoop.sort((x, y) => x.ms - y.ms).slice(0, 25),
    speed: speedLoops.map((m) => ({ el: m.el, name: m.prop, ms: m.ms })),
    fastOnce: fastOnce.sort((x, y) => x.ms - y.ms).slice(0, 25),
    loops: motions.filter((m) => m.loop === 'infinite').sort((x, y) => y.ms - x.ms).slice(0, 10),
    small: small.slice(0, 20),
    counts: { controls: controls.length, motions: motions.length }
  });
})()`;

async function main() {
  const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
  /* A tab of this site or a tab of our own making, never whichever tab the browser
     happens to have open: this tool navigates whatever it picks, and on 2026-12-04 the
     suite beside it ran 104 reads inside a PDF of the report and printed numbers about
     the wrong document. Same rule as E40 in docs/ai-workflow.md, and the /build/ pages
     are excluded because the same local server happens to serve them. */
  let target = list.find((t) => t.type === 'page' && t.url.startsWith(BASE) && !t.url.includes('/build/'));
  if (!target) {
    target = await (await fetch('http://127.0.0.1:' + PORT + '/json/new?' + BASE + '/index.html', { method: 'PUT' })).json();
    await sleep(1500);
  }
  if (!target || !target.webSocketDebuggerUrl) {
    console.log('NO TARGET: no tab on ' + BASE + ' and Chrome refused a new one');
    process.exit(1);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pend = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const n = ++id;
    pend.set(n, (m) => res(m.result || m.error || {}));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.exceptionDetails) {
      throw new Error('probe: ' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) ||
        r.exceptionDetails.text));
    }
    return r.result && r.result.value;
  };

  await send('Page.enable');
  await send('Network.setBlockedURLs', { urls: [] });
  /* Chrome throttles requestAnimationFrame in a tab it considers hidden, and this
     audit reads opacity and transform at three depths per page. A frozen layer does not
     look like a failure, it looks like a layer that never moves, so the tab is brought
     forward and asked whether it is visible. (E47) */
  await send('Page.bringToFront').catch(() => {});
  await sleep(400);
  if (await ev('document.visibilityState') !== 'visible') {
    console.log('NO FOREGROUND TAB: the attached tab is hidden, so its frames would be ' +
      'throttled and every motion column would read zero movement. Close the other tabs.');
    ws.close();
    process.exit(2);
  }
  const report = { ran: new Date().toISOString(), gap: GAP, fast: FAST, rows: [] };

  for (const [w, h] of VIEWS) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
    for (const theme of THEMES) {
      for (const page of PAGES) {
        await send('Page.addScriptToEvaluateOnNewDocument', {
          source: "try{localStorage.setItem('smetro.lang','kk');localStorage.setItem('smetro.theme','" + theme + "')}catch(e){}"
        });
        await send('Page.navigate', { url: BASE + '/' + page });
        await sleep(2200);
        /* The descent only exists where the visitor has scrolled to it, so the
           geometry is read at four depths as well as at the top. The depths are
           fractions of the descent's own travel, not pixels: the travel is 5510 px
           at a 950 px viewport and 3714 px at 844, so a fixed pixel list that
           samples the escalator on a desktop lands a phone in the departures board
           instead - which is exactly what an earlier version of this file did, and
           the read it produced was filed as fourteen overlaps. */
        const stops = page === 'index.html' ? [0, 0.04, 0.33, 0.63, 1] : [0];
        /* the ride only moves when the visitor has asked it to, so the line pages
           are read once more with a trip running */
        const moving = /projects|education|experience|future|life|courses/.test(page);
        for (const f of stops) {
          let y = 0;
          if (f) {
            y = await ev('(function(){var w=document.querySelector(".descent"),' +
              'v=document.querySelector(".descent__view");return Math.round(' +
              'w.getBoundingClientRect().top + (window.scrollY || 0) + ' +
              '(w.offsetHeight - v.offsetHeight) * ' + f + ');})()');
            await ev('window.scrollTo({top: ' + y + ', behavior: "instant"})');
            await sleep(450);
          }
          const reads = [{ tag: f ? ' at p' + Math.round(f * 100) : '', probe: await ev(PROBE) }];
          if (moving && !f) {
            await ev('document.getElementById("nextBtn") && document.getElementById("nextBtn").click()');
            await sleep(500);
            reads.push({ tag: ' travelling', probe: await ev(PROBE) });
            await sleep(4200);
            reads.push({ tag: ' arrived', probe: await ev(PROBE) });
          }
          for (const r of reads) {
          const row = JSON.parse(r.probe);
          row.page = page; row.theme = theme; row.scroll = y; row.state = r.tag.trim() || 'top';
          report.rows.push(row);
          const bad = row.horizontalScroll > 2 || row.close.length || row.plate.length || row.out.length ||
            row.clipped.length || row.fastLoop.length || row.fastOnce.length || row.small.length;
          console.log([
            page, w + 'x' + h, theme, r.tag, y ? 'at ' + y : '',
            'sideways ' + row.horizontalScroll,
            'close ' + row.close.length, 'plate ' + row.plate.length, 'out ' + row.out.length,
            'clipped ' + row.clipped.length,
            'fastLoop ' + row.fastLoop.length, 'fastOnce ' + row.fastOnce.length,
            'small ' + row.small.length, 'overlay ' + row.overlay.length,
            'controls ' + row.counts.controls, row.segments ? 'segments ' + row.segments : ''
          ].filter(Boolean).join('  ') + (bad ? '' : '   clean'));
          for (const c of row.close.slice(0, 8)) {
            console.log('    gap ' + c.gap + 'px ' + c.axis + ': ' + c.a + ' "' + c.ta + '"  /  ' +
              c.b + ' "' + c.tb + '"  [' + c.aw + 'x' + c.ah + ' vs ' + c.bw + 'x' + c.bh + ']');
          }
          for (const c of row.plate.slice(0, 6)) {
            console.log('    plate ' + c.gap + 'px ' + c.axis + ': ' + c.a + ' "' + c.ta + '"  /  ' +
              c.b + ' "' + c.tb + '"  [' + c.aw + 'x' + c.ah + ' vs ' + c.bw + 'x' + c.bh + ']');
          }
          for (const c of row.overlay.slice(0, 2)) {
            console.log('    float ' + c.gap + 'px ' + c.axis + ': ' + c.a + ' "' + c.ta + '"  /  ' + c.b + ' "' + c.tb + '"');
          }
          for (const o of row.out.slice(0, 4)) console.log('    out ' + o.over + 'px: ' + o.el + ' "' + o.text + '"');
          for (const c of row.clipped.slice(0, 4)) console.log('    clipped ' + c.clientWidth + '/' + c.scrollWidth + ': ' + c.el + ' "' + c.text + '"');
          for (const f of row.fastLoop.slice(0, 6)) console.log('    loop ' + f.ms + 'ms ' + f.prop + ' on ' + f.el);
          for (const f of row.fastOnce.slice(0, 6)) console.log('    once ' + f.ms + 'ms ' + f.prop + ' on ' + f.el);
          for (const f of row.fast.slice(0, 4)) console.log('    snap ' + f.ms + 'ms transition on ' + f.el);
          for (const s of row.small.slice(0, 6)) console.log('    small ' + s.w + 'x' + s.h + ': ' + s.el + ' "' + s.text + '"');
          }
        }
      }
    }
  }
  fs.mkdirSync(path.join(ROOT, 'docs', 'evidence'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs', 'evidence', 'audit.json'), JSON.stringify(report, null, 1));
  const sum = report.rows.reduce((a, r) => ({
    close: a.close + r.close.length, plate: a.plate + r.plate.length, out: a.out + r.out.length,
    clipped: a.clipped + r.clipped.length,
    fastLoop: a.fastLoop + r.fastLoop.length, fastOnce: a.fastOnce + r.fastOnce.length,
    snap: a.snap + r.fast.length, small: a.small + r.small.length, overlay: a.overlay + r.overlay.length,
    sideways: a.sideways + (r.horizontalScroll > 2 ? 1 : 0)
  }), { close: 0, plate: 0, out: 0, clipped: 0, fastLoop: 0, fastOnce: 0, snap: 0, small: 0, overlay: 0, sideways: 0 });
  console.log('\nTOTAL over ' + report.rows.length + ' page/viewport/theme/depth reads:', JSON.stringify(sum));
  console.log('written to docs/evidence/audit.json');
  await send('Emulation.clearDeviceMetricsOverride');
  ws.close();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
