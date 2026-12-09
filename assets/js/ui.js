// Meni, okno za prijavo (demo), deljenje kode priporočila, obvestila.
import { CONFIG } from './config.js';
import { t } from './i18n.js';

let toastTimer = 0;
export function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

export function initMenu() {
  const btn = document.getElementById('menu-btn');
  const nav = document.getElementById('nav');
  if (!btn || !nav) return;
  const set = (open) => {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.dataset.i18nAttr = `aria-label:${open ? 'nav.close' : 'nav.menu'}`;
    btn.setAttribute('aria-label', t(open ? 'nav.close' : 'nav.menu'));
  };
  btn.addEventListener('click', () => set(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); } });
  window.matchMedia('(min-width: 960px)').addEventListener?.('change', (m) => { if (m.matches) set(false); });
}

export function initActions() {
  const dialog = document.getElementById('login-dialog');

  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;

    if (action === 'login') {
      // F4: tukaj se sproži supabase.auth.signInWithOAuth({ provider: 'google' }).
      if (dialog?.showModal) dialog.showModal(); else toast(t('toast.demo'));
    }

    if (action === 'copy-ref') {
      const url = `${CONFIG.siteUrl}?ref=${encodeURIComponent(CONFIG.demoReferralCode)}#kontakt`;
      try { await navigator.clipboard.writeText(url); toast(t('ref.copied')); }
      catch { toast(url); }
    }

    if (action === 'demo') toast(t('toast.demo'));
  });

  // Klik na ozadje zapre okno.
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}
