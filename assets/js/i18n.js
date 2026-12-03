/* SMESH METRO - i18n.js
 * Loads /locales/{kk,ru,en}.json, swaps every label on the page, remembers the
 * choice, and keeps <html lang> plus the page title and description in sync.
 * Nothing is fetched from a third party: the locale files are part of the site.
 */

import { LANGS } from './data.js';

export const LS = {
  lang: 'smetro.lang',
  theme: 'smetro.theme',
  ridden: 'smetro.ridden',
  sound: 'smetro.sound'
};

const FALLBACK = 'en';
let dict = {};
let base = {};
let current = 'en';
const subs = [];

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    /* Private mode: the site still works, the choice is just not remembered. */
  }
}

export function localeUrl(code) {
  /* this file lives in assets/js/, the locale files sit two levels up */
  return new URL('../../locales/' + code + '.json', import.meta.url);
}

async function fetchDict(code) {
  const res = await fetch(localeUrl(code), { cache: 'force-cache' });
  if (!res.ok) throw new Error('locale ' + code + ' -> HTTP ' + res.status);
  return res.json();
}

export function detect() {
  const saved = read(LS.lang, null);
  if (saved && LANGS.some((l) => l.code === saved)) return saved;
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return LANGS.some((l) => l.code === nav) ? nav : FALLBACK;
}

export function lang() {
  return current;
}

/* Interpolate {name} placeholders. */
export function t(key, params) {
  let s = dict[key];
  if (s === undefined) s = base[key];
  if (s === undefined) return key;
  if (Array.isArray(s)) return s;
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (params[k] === undefined ? m : String(params[k])));
}

/* A string or an array of strings, always normalised. */
export function tlist(key) {
  const v = t(key);
  return Array.isArray(v) ? v : [v];
}

export function has(key) {
  return dict[key] !== undefined || base[key] !== undefined;
}

function translateNode(root) {
  const scope = root || document;
  scope.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = t(el.dataset.i18n);
    if (typeof v === 'string') el.textContent = v;
  });
  scope.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const v = t(el.dataset.i18nAria);
    if (typeof v === 'string') el.setAttribute('aria-label', v);
  });
  scope.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    const v = t(el.dataset.i18nPh);
    if (typeof v === 'string') el.placeholder = v;
  });
  scope.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const v = t(el.dataset.i18nTitle);
    if (typeof v === 'string') el.title = v;
  });
}

export function applyChrome() {
  const root = document.documentElement;
  const titleKey = root.dataset.titleKey || 'meta.home.title';
  const descKey = root.dataset.descKey || 'meta.home.desc';
  const title = t(titleKey);
  if (typeof title === 'string') document.title = title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) {
    const v = t(descKey);
    if (typeof v === 'string') desc.setAttribute('content', v);
  }
  root.setAttribute('lang', current === 'kk' ? 'kk' : current);
  const og = document.querySelector('meta[property="og:locale"]');
  if (og) og.setAttribute('content', current);
  translateNode(document);
}

export async function setLang(code, opts) {
  const next = LANGS.some((l) => l.code === code) ? code : FALLBACK;
  if (next !== 'en') {
    base = base && Object.keys(base).length ? base : await fetchDict(FALLBACK);
  }
  dict = await fetchDict(next);
  current = next;
  write(LS.lang, next);
  applyChrome();
  subs.forEach((fn) => {
    try {
      fn(next);
    } catch (e) {
      console.error('i18n subscriber failed', e);
    }
  });
  if (!opts || opts.silent !== true) {
    document.dispatchEvent(new CustomEvent('sm:lang', { detail: { lang: next } }));
  }
  return next;
}

export function onLang(fn) {
  subs.push(fn);
}

/* ---------- ridden stations (the ticket) ---------- */
export function ridden() {
  const raw = read(LS.ridden, '[]');
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

export function markRidden(id) {
  const list = ridden();
  if (!list.includes(id)) {
    list.push(id);
    write(LS.ridden, JSON.stringify(list.slice(-60)));
  }
  document.dispatchEvent(new CustomEvent('sm:ridden', { detail: { list: ridden() } }));
  return list;
}

export function clearRidden() {
  write(LS.ridden, '[]');
  document.dispatchEvent(new CustomEvent('sm:ridden', { detail: { list: [] } }));
}

/* ---------- theme ---------- */
export function theme() {
  return read(LS.theme, null) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day');
}

export function setTheme(value) {
  const v = value === 'night' ? 'night' : 'day';
  document.documentElement.setAttribute('data-theme', v);
  write(LS.theme, v);
  return v;
}

export function toggleTheme() {
  return setTheme(theme() === 'night' ? 'day' : 'night');
}

export function soundWanted() {
  return read(LS.sound, 'off') === 'on';
}

export function setSound(on) {
  write(LS.sound, on ? 'on' : 'off');
}

export async function init() {
  const initial = detect();
  /* The first load fires sm:lang exactly like a manual switch, so widgets that
     build their own labels (the ticket strip) are rendered translated, not with
     raw key names. */
  await setLang(initial);
  return initial;
}
