// Preklop pogleda posnetkov: računalnik ali telefon. Velja za pasico, izpostavljeni projekt in kategorije.
import { local, KEYS } from './store.js';

export function initView() {
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll('[data-setview]')];
  const sync = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setview === root.dataset.view)));
  buttons.forEach((b) => b.addEventListener('click', () => {
    if (root.dataset.view === b.dataset.setview) return;
    root.dataset.view = b.dataset.setview;
    local.set(KEYS.view, b.dataset.setview);
    sync();
    document.dispatchEvent(new CustomEvent('rx:view', { detail: b.dataset.setview }));
  }));
  sync();
}
