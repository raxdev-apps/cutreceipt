// Podstran izdelka: /izdelki/<id>/ . Vsebina pride iz catalog.json (projekt.page), manjkajoče se dopolni
// iz osnovnih podatkov projekta. Datoteke podstrani ustvari tools/make-pages.py.
import { detectLang, setLang, t, pick, getLang } from './i18n.js';
import { loadCatalog, catalog, byId, typeOf, badges, desc, appUrl } from './catalog.js';
import { h, bannerCard } from './render.js';
import { initMenu, initActions } from './ui.js';
import { initView } from './view.js';
import { initTheme } from './theme.js';
import { initMusic } from './music.js';

const $ = (id) => document.getElementById(id);

// V predogledu (okvir) odpremo aplikacijo v novem zavihku, ker okvir ne sme preskočiti na drugo domeno.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-project][href]');
  let framed = false; try { framed = window.self !== window.top; } catch (x) { framed = true; }
  if (a && framed && e.button === 0) { e.preventDefault(); window.open(a.href, '_blank', 'noopener'); }
});
const ICONS = {
  users: '<path d="M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1"/><circle cx="9" cy="7" r="4"/><path d="M22 19v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  flow: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  deal: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 6V4h8v2M3 12h18"/>',
  job: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
};
const icon = (name) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '22'); s.setAttribute('height', '22');
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS[name] || ICONS.star;   // samo vgrajene ikone, ne podatki iz kataloga
  return s;
};

const colors = (p) => { const ty = typeOf(p); return { '--accent': p.accent || ty.accent, '--tint': p.tint || ty.tint }; };

/** Pot slike v galeriji: niz ali { sl, en } (posnetek v jeziku strani). */
const srcOf = (g) => (typeof g.src === 'object' ? pick(g.src) : g.src);

/** Galerija: iz page.gallery ali iz osnovnih posnetkov projekta. */
function galleryOf(p) {
  if (p.page && p.page.gallery && p.page.gallery.length) return p.page.gallery;
  const s = p.screens || {};
  return [
    s.desktop && { src: s.desktop, device: 'desktop', cap: { sl: `${p.name} na računalniku`, en: `${p.name} on desktop` } },
    s.mobile && { src: s.mobile, device: 'mobile', cap: { sl: `${p.name} na telefonu`, en: `${p.name} on a phone` } }
  ].filter(Boolean);
}

function heroArt(p) {
  const page = p.page || {};
  const art = h('div', { class: 'p-art' });
  if (page.keyart) {
    art.classList.add('has-key');
    art.append(h('img', { src: pick(page.keyart), alt: `${p.name}: ${t('card.screen')}`, width: 1600, height: 1000, decoding: 'async', fetchpriority: 'high' }));
  } else if (p.screens && p.screens.desktop) {
    art.append(h('div', { class: 'p-browser' }, h('div', { class: 'chrome', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('img', { src: p.screens.desktop, alt: `${t('card.screen')}: ${p.name}`, width: 1280, height: 800, decoding: 'async' })));
    if (p.screens.mobile) art.append(h('div', { class: 'p-phone' }, h('img', { src: p.screens.mobile, alt: '', width: 420, height: 910, decoding: 'async' })));
  } else {
    art.append(h('div', { class: 'p-ini' }, h('span', { text: p.initials }), h('small', { class: 'wip', text: t('card.building') })));
  }
  return art;
}

function render(p) {
  const page = p.page || {};
  const live = p.status === 'live' && p.path;
  const ty = typeOf(p);
  document.title = `${p.name} · RAXDEV`;
  const md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute('content', `${p.name}: ${desc(p)}`);

  const main = $('vsebina');
  const facts = [
    { k: t('product.kind'), v: pick(ty.label) },
    { k: t('product.status'), v: live ? t('product.statusLive') : t('product.statusSoon') },
    p.version ? { k: t('product.version'), v: p.version } : null,
    ...(page.facts || []).map((f) => ({ k: pick(f.k), v: pick(f.v) }))
  ].filter(Boolean).filter((f, i, a) => a.findIndex((x) => x.k === f.k) === i);

  const gal = galleryOf(p);
  const kinds = new Set(gal.map((g) => g.device));
  const mixed = kinds.size > 1;

  const about = (page.about ? pick(page.about) : null) || [desc(p)];
  const others = [...new Map(catalog().projects.filter((x) => x.id !== p.id && x.status === 'live').map((x) => [x.id, x])).values()].sort((a, b) => (b.category === p.category) - (a.category === p.category));

  main.replaceChildren(
    // 1. Naslovni del
    h('section', { class: 'p-hero', style: colors(p) },
      h('div', { class: 'p-hero-bg', 'aria-hidden': 'true' }),
      h('div', { class: 'wrap p-hero-in' },
        h('div', { class: 'p-copy' },
          h('nav', { class: 'crumbs', 'aria-label': 'breadcrumb' },
            h('a', { href: './', text: 'RAXDEV' }), h('span', { 'aria-hidden': 'true', text: '/' }),
            h('a', { href: './#projekti', text: t('product.crumbs') }), h('span', { 'aria-hidden': 'true', text: '/' }),
            h('span', { 'aria-current': 'page', text: p.name })),
          h('div', { class: 'p-tags' }, h('span', { class: 'p-kind', text: pick(ty.label) }), h('span', { class: 'badges' }, badges(p).map((b) => h('span', { class: `badge ${b.cls}`, text: b.text })))),
          h('h1', { class: 'p-title', text: p.name }),
          h('p', { class: 'p-tagline', text: page.tagline ? pick(page.tagline) : desc(p) }),
          page.tagline ? h('p', { class: 'p-desc', text: desc(p) }) : null,
          h('div', { class: 'p-cta' },
            live ? h('a', { class: 'btn btn-lg p-play', href: appUrl(p), 'data-project': p.id, text: p.type === 'game' ? t('product.play') : t('product.openApp') })
                 : h('span', { class: 'btn btn-lg p-soon', 'aria-disabled': 'true', text: t('product.soonBtn') }),
            h('a', { class: 'btn btn-outline btn-lg', href: './#kontakt', text: t('product.similar') }))
        ),
        heroArt(p)
      )
    ),
    // 2. Na kratko
    h('section', { class: 'wrap p-facts', 'aria-label': t('product.facts') },
      h('dl', {}, facts.map((f) => h('div', {}, h('dt', { text: f.k }), h('dd', { text: f.v }))))
    ),
    // 3. O projektu + funkcije
    h('section', { class: 'wrap section-tight p-about', style: colors(p) },
      h('div', { class: 'p-about-copy' },
        h('p', { class: 'eyebrow', text: t('product.about').toUpperCase() }),
        ...about.map((txt) => h('p', { class: 'lead', text: txt }))),
      page.features && page.features.length
        ? h('div', { class: 'p-feats' },
            h('h2', { class: 'h3', text: t('product.features') }),
            h('ul', {}, page.features.map((f) => h('li', {}, h('span', { class: 'p-ico' }, icon(f.icon)), h('div', {}, h('h3', { text: pick(f.t) }), h('p', { text: pick(f.d) }))))))
        : null
    ),
    // 4. Galerija
    h('section', { class: 'wrap section-tight p-gallery', style: colors(p), 'aria-labelledby': 'p-gal-t' },
      h('div', { class: 'p-gal-head' },
        h('div', {}, h('h2', { class: 'h2', id: 'p-gal-t', text: t('product.gallery') }), gal.length ? h('p', { class: 'muted small', text: t('product.galleryHint') }) : null),
        mixed ? h('div', { class: 'viewsw', role: 'group', 'aria-label': t('view.label') },
          h('button', { type: 'button', 'data-setview': 'desktop', 'aria-pressed': 'false' }, icon('monitor'), h('span', { text: t('view.desktop') })),
          h('button', { type: 'button', 'data-setview': 'mobile', 'aria-pressed': 'false' }, icon('phone'), h('span', { text: t('view.mobile') }))) : null
      ),
      gal.length
        ? h('div', { class: `p-grid${mixed ? '' : ' single'}${!mixed && kinds.has('mobile') ? ' only-m' : ''}` }, gal.map((g, i) =>
            h('button', { type: 'button', class: `p-shot ${g.device === 'mobile' ? 'g-m' : 'g-d'}`, 'data-i': i },
              h('span', { class: 'p-frame' }, h('img', { src: srcOf(g), alt: pick(g.cap), loading: 'lazy', decoding: 'async' })),
              h('span', { class: 'p-cap', text: pick(g.cap) }))))
        : h('p', { class: 'muted', text: t('product.noGallery') })
    ),
    // 5. Še več
    others.length ? h('section', { class: 'p-more section-tight' },
      h('div', { class: 'wrap' }, h('h2', { class: 'h2', text: t('product.more') })),
      h('div', { class: 'wrap p-more-row' }, others.map((o) => bannerCard(o)))) : null,
    // 6. Poziv
    h('section', { class: 'wrap section-tight' },
      h('div', { class: 'p-final', style: colors(p) },
        h('div', {}, h('h2', { class: 'h2', text: t('product.ctaTitle') }), h('p', { class: 'muted', text: t('product.ctaText') })),
        h('a', { class: 'btn btn-primary btn-lg', href: './#kontakt', text: t('product.similar') })))
  );

  initView();
  initLightbox(gal);
}

/* Povečava slike: tipke ← → in Esc, gumbi, klik na ozadje zapre. */
function initLightbox(gal) {
  let dlg = $('p-lightbox');
  if (!dlg) {
    dlg = h('dialog', { class: 'p-lb', id: 'p-lightbox', 'aria-label': t('product.gallery') },
      h('img', { alt: '' }),
      h('p', { class: 'p-lb-cap' }),
      h('button', { type: 'button', class: 'icon-btn p-lb-prev', 'aria-label': t('product.prev'), text: '‹' }),
      h('button', { type: 'button', class: 'icon-btn p-lb-next', 'aria-label': t('product.next'), text: '›' }),
      h('button', { type: 'button', class: 'icon-btn p-lb-close', 'aria-label': t('product.close'), text: '×' }));
    document.body.append(dlg);
  }
  const img = dlg.querySelector('img'), cap = dlg.querySelector('.p-lb-cap');
  let list = [], at = 0;
  const visible = () => [...document.querySelectorAll('.p-shot')].filter((b) => b.offsetParent !== null).map((b) => +b.dataset.i);
  const show = (i) => { at = (i + list.length) % list.length; const g = gal[list[at]]; img.src = srcOf(g); img.alt = pick(g.cap); cap.textContent = pick(g.cap); dlg.classList.toggle('m', g.device === 'mobile'); };
  document.querySelectorAll('.p-shot').forEach((b) => b.addEventListener('click', () => {
    list = visible(); show(list.indexOf(+b.dataset.i)); dlg.showModal();
  }));
  dlg.querySelector('.p-lb-prev').onclick = () => show(at - 1);
  dlg.querySelector('.p-lb-next').onclick = () => show(at + 1);
  dlg.querySelector('.p-lb-close').onclick = () => dlg.close();
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  dlg.onkeydown = (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); };
}

async function boot() {
  initMenu(); initActions(); initTheme();
  const yr = $('year'); if (yr) yr.textContent = new Date().getFullYear();
  const id = document.body.dataset.product;
  const [lang, cat] = await Promise.allSettled([setLang(detectLang()), loadCatalog()]);
  if (lang.status === 'rejected') console.error(lang.reason);
  initMusic();
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang, { remember: true }).catch(console.error)));
  const sv = $('site-version');
  if (cat.status === 'rejected' || !byId(id)) {
    $('vsebina').replaceChildren(h('section', { class: 'wrap section' }, h('h1', { class: 'h2', text: t('product.notFound') }), h('p', {}, h('a', { class: 'btn btn-primary', href: './', text: t('product.home') }))));
    return;
  }
  if (sv) sv.textContent = catalog().site.version;
  const p = byId(id);
  render(p);
  document.addEventListener('rx:lang', () => render(p));
}

boot();
