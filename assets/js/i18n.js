// SL + EN. Privzeto po jeziku brskalnika, izbira se zapomni.
import { local, KEYS } from './store.js';

const SUPPORTED = ['sl', 'en'];
let dict = {};
let current = 'sl';

export function detectLang() {
  const saved = local.get(KEYS.lang);
  if (SUPPORTED.includes(saved)) return saved;
  const first = (navigator.languages && navigator.languages[0]) || navigator.language || 'sl';
  return /^sl\b/i.test(first) ? 'sl' : 'en';
}

export const getLang = () => current;

export function t(key) {
  const v = key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), dict);
  return typeof v === 'string' ? v : key;
}

/** Iz objekta { sl, en } vrne besedilo v trenutnem jeziku. */
export const pick = (obj) => (obj && typeof obj === 'object' ? obj[current] ?? obj.sl ?? '' : obj ?? '');

export async function setLang(lang, { remember = false } = {}) {
  if (!SUPPORTED.includes(lang)) lang = 'sl';
  const res = await fetch(`i18n/${lang}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`i18n ${lang}: ${res.status}`);
  dict = await res.json();
  current = lang;
  if (remember) local.set(KEYS.lang, lang);
  apply(document);
  document.dispatchEvent(new CustomEvent('rx:lang', { detail: { lang } }));
}

export function apply(root) {
  document.documentElement.lang = current;
  const title = t('meta.title');
  if (title !== 'meta.title') document.title = title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc && t('meta.description') !== 'meta.description') desc.content = t('meta.description');

  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  // Samo naša lastna besedila iz i18n/*.json (zaupanja vredna vsebina).
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === current)));
}
