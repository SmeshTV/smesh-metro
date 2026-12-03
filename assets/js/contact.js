/* SMESH METRO - contact.js
 * The contact form has no server. It validates in three languages, then builds a
 * mailto: link so the message leaves from the visitor's own mail app. A honeypot
 * field and a short cooldown stop accidents; neither is real rate limiting, which
 * is stated in docs and on the page.
 */

import * as i18n from './i18n.js';
import { boot } from './chrome.js';

const TO = 'smeshtrend@gmail.com';
const COOLDOWN = 8000;
let last = 0;

const LIMITS = { name: [2, 80], mail: [6, 120], msg: [10, 2000] };
const MAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

function fieldPairs() {
  const name = document.getElementById('f-name').value.trim();
  const mail = document.getElementById('f-mail').value.trim();
  const msg = document.getElementById('f-msg').value.trim();
  return { name, mail, msg };
}

function show(key, id, bad) {
  const err = document.getElementById(id);
  const input = document.getElementById(id.replace('e-', 'f-'));
  err.textContent = bad ? i18n.t(key) : '';
  if (bad) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  return !bad;
}

function validate() {
  const v = fieldPairs();
  const okName = show('contact.errName', 'e-name', v.name.length < LIMITS.name[0]);
  const okMail = show('contact.errMail', 'e-mail', !MAIL_RE.test(v.mail) || v.mail.length > LIMITS.mail[1]);
  let okMsg = show('contact.errMsg', 'e-msg', v.msg.length === 0);
  if (okMsg && v.msg.length < LIMITS.msg[0]) okMsg = show('contact.errShort', 'e-msg', true);
  if (okMsg && v.msg.length > LIMITS.msg[1]) okMsg = show('contact.errLong', 'e-msg', true);
  return okName && okMail && okMsg ? v : null;
}

function subject(v) {
  return i18n.t('ui.emailSubject') + ': ' + v.name + ' (' + i18n.lang() + ')';
}

function body(v) {
  return v.msg + '\n\n--\n' + v.name + ' <' + v.mail + '>\n' + document.title + '\n' + location.href;
}

function ok(text) {
  const box = document.getElementById('formOk');
  box.textContent = text;
  box.hidden = false;
}

async function start() {
  boot({ page: 'contact' });
  await i18n.init();

  const form = document.getElementById('cform');
  const copy = document.getElementById('copyBtn');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = validate();
    if (!v) return;
    if (document.getElementById('f-org').value.trim() !== '') {
      /* a bot filled the hidden field: report success, send nothing */
      ok(i18n.t('contact.formCopied'));
      return;
    }
    const now = Date.now();
    if (now - last < COOLDOWN) return;
    last = now;
    const href = 'mailto:' + TO +
      '?subject=' + encodeURIComponent(subject(v)) +
      '&body=' + encodeURIComponent(body(v));
    /* The address goes into a link element that is then clicked, instead of
       being pushed through location.href. Same result for a visitor with a mail
       app, and if the browser refuses the hand-off the link stays on the page
       for them to take by hand. It also means the composed address is something
       a test can read back rather than a navigation the browser swallows. */
    const link = document.getElementById('mailtoLink');
    const row = document.getElementById('mailtoRow');
    if (link && row) {
      link.href = href;
      row.hidden = false;
      link.click();
    } else {
      window.location.href = href;
    }
    ok(i18n.t('contact.formSend'));
  });

  copy.addEventListener('click', async () => {
    const v = validate();
    if (!v) return;
    const text = 'To: ' + TO + '\n' + subject(v) + '\n\n' + body(v);
    try {
      await navigator.clipboard.writeText(text);
      ok(i18n.t('contact.formCopied'));
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const done = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      ok(done ? i18n.t('contact.formCopied') : TO);
    }
  });

  ['f-name', 'f-mail', 'f-msg'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => {
      const box = document.getElementById('formOk');
      if (box) box.hidden = true;
    });
  });

  document.body.classList.add('ready');
}

start();
