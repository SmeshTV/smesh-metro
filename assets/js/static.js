/* SMESH METRO - static.js
 * Shared boot for the pages that have no ride and no form: privacy and 404.
 * contact.html loads contact.js instead, which boots the same chrome and adds
 * the validation, and the six line pages load ride.js.
 */

import * as i18n from './i18n.js';
import { boot } from './chrome.js';

function list() {
  const host = document.getElementById('plist');
  if (!host) return;
  host.innerHTML = '';
  i18n.tlist('privacy.list').forEach((item) => {
    const li = document.createElement('li');
    const a = document.createElement('span');
    a.textContent = item;
    li.appendChild(a);
    host.appendChild(li);
  });
}

async function start() {
  boot({ page: document.body.dataset.page });
  await i18n.init();
  list();
  i18n.onLang(list);
  document.body.classList.add('ready');
}

start();
