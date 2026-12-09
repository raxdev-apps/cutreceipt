// RAXDEV · glavna stran · vstopna točka (ES moduli, brez build koraka).
import { detectLang, setLang, t } from './i18n.js';
import { loadCatalog, catalog } from './catalog.js';
import { renderHero, renderFeatured, renderCategories } from './render.js';
import { initBanner } from './banner.js';
import { initForm } from './form.js';
import { initMenu, initActions } from './ui.js';
import { runIntro, replayIntro } from './intro.js';
import { initView } from './view.js';
import { initTheme } from './theme.js';
import { initMusic } from './music.js';
import { initField, initTilt, initTransition } from './wow.js';
import { initMosaic } from './mosaic.js';
import { initVcard } from './vcard.js';

const $ = (id) => document.getElementById(id);

async function boot() {
  runIntro();
  initMenu();
  initActions();
  initView();
  initVcard();
  initTheme();
  // Klik na logotip RX: na vrh in ponovno predvajanje intra.
  document.querySelector('.brand')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'instant' });
    history.replaceState(null, '', location.pathname + location.search);
    replayIntro();
  });
  $('year').textContent = new Date().getFullYear();

  // Jezik in katalog nalagamo vzporedno.
  const [langResult, catResult] = await Promise.allSettled([setLang(detectLang()), loadCatalog()]);
  if (langResult.status === 'rejected') console.error(langResult.reason);
  initMusic();

  initForm({
    form: $('order-form'),
    status: $('form-status'),
    submit: $('form-submit'),
    thanks: $('form-thanks'),
    again: $('form-again'),
    mail: $('form-mail'),
    phoneHint: $('phone-hint')
  });

  document.querySelectorAll('[data-lang]').forEach((b) =>
    b.addEventListener('click', () => setLang(b.dataset.lang, { remember: true }).catch(console.error))
  );

  if (catResult.status === 'rejected') {
    console.error(catResult.reason);
    const msg = $('banner-msg');
    msg.hidden = false;
    msg.textContent = t('error.catalog');
    return;
  }

  $('site-version').textContent = catalog().site.version;

  const banner = initBanner({
    viewport: $('banner-viewport'),
    track: $('banner-track'),
    filtersEl: $('filters'),
    toggle: $('banner-toggle'),
    edgeL: $('banner-left'),
    edgeR: $('banner-right'),
    msg: $('banner-msg')
  });

  const renderAll = () => {
    renderHero($('hero-devices'));
    banner.render();
    renderFeatured($('featured'));
    renderCategories($('categories'));
  };
  renderAll();
  document.addEventListener('rx:lang', renderAll);

  // Ustavi animacije naslovnega dela, ko ni na zaslonu.
  const hero = $('vrh');
  new IntersectionObserver(([e]) => hero.classList.toggle('paused', !e.isIntersecting)).observe(hero);

  // F2 · WOW
  initField(hero); initMosaic(hero);
  initTilt();
  initTransition();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
