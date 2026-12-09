// Izris vsebine iz kataloga. Brez innerHTML za podatke iz kataloga.
import { t, pick } from './i18n.js';
import { catalog, byId, typeOf, badges, desc } from './catalog.js';

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') Object.entries(v).forEach(([p, val]) => el.style.setProperty(p, val));
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

const colors = (p) => {
  const ty = typeOf(p);
  return { '--accent': p.accent || ty.accent, '--tint': p.tint || ty.tint };
};

/** Posnetek zaslona: namizni in mobilni. Kateri je viden, določa html[data-view]; skriti se ne naloži (lazy). */
function shot(p, cls = 'shot', alt = true) {
  const box = h('div', { class: cls });
  const s = p.screens || {};
  const both = !!(s.desktop && s.mobile);
  const label = alt ? `${t('card.screen')}: ${p.name}` : '';
  const ini = () => h('span', { class: 'ini', 'aria-hidden': 'true', text: p.initials });
  const img = (src, w, ht) => {
    const i = h('img', { src, alt: label, loading: 'lazy', decoding: 'async', width: w, height: ht });
    i.addEventListener('error', () => i.replaceWith(ini()), { once: true });
    return i;
  };
  // Predstavitvena slika (cover) ima prednost pred namiznim posnetkom; lahko je { sl, en }.
  const dsk = p.cover ? pick(p.cover) : s.desktop;
  if (dsk) box.append(h('div', { class: both || (p.cover && s.mobile) ? 'v-d' : 'v-d v-any' }, img(dsk, 1280, 800)));
  if (s.mobile) box.append(h('div', { class: both ? 'v-m' : 'v-m v-any' }, h('div', { class: 'ph' }, img(s.mobile, 420, 910))));
  if (!s.desktop && !s.mobile) box.append(ini(), h('span', { class: 'wip', text: t('card.building') }));
  // Neobjavljeno: posnetek je zatemnjen in zamegljen, čez njega je oznaka »Kmalu«.
  if (p.status !== 'live' && box.querySelector('img')) box.classList.add('soon'), box.append(h('span', { class: 'veil', 'aria-hidden': 'true', text: t('badge.soon') }));
  return box;
}

const badgeEls = (p) => h('span', { class: 'badges' }, badges(p).map((b) => h('span', { class: `badge ${b.cls}`, text: b.text })));

/* Naprave v naslovnem delu (statično lebdenje; polni WOW pride v F2). */
export function renderHero(el) {
  const list = catalog().hero || [];
  el.replaceChildren(...list.slice(0, 3).map((item, i) => {
    const p = byId(item.project);
    if (!p) return '';
    // device: browser (okno brskalnika na računalniku), tablet, phone, art (slika brez okvirja).
    // Tablica in »art« pokažeta predstavitveno sliko (cover), če obstaja, sicer namizni posnetek.
    const kind = ['phone', 'tablet', 'art'].includes(item.device) ? item.device : 'browser';
    const dev = h('div', { class: `device ${kind} d${i + 1}`, style: colors(p) });
    if (kind === 'browser') dev.append(h('div', { class: 'chrome' }, h('i'), h('i'), h('i'), h('span', { class: 'url', text: `raxdev-apps.github.io/${p.id}` })));
    const scr = h('div', { class: 'scr' });
    const src = (kind === 'art' || kind === 'tablet') && p.cover ? pick(p.cover)
      : p.screens && (kind === 'phone' ? p.screens.mobile : p.screens.desktop);
    if (src) scr.append(h('img', { src, alt: '', decoding: 'async', fetchpriority: i === 0 ? 'high' : null }));
    else scr.append(h('span', { class: 'ini', text: p.initials }), h('span', { class: 'lbl', text: p.name + (p.version ? ` ${p.version}` : '') }));
    dev.append(scr);
    return dev;
  }));
}

export const pageUrl = (p) => `izdelki/${p.id}/`;

/* Kartica za pasico: vsaka vodi na podstran izdelka (tam je gumb za igro ali aplikacijo). */
export function bannerCard(p, { clone = false } = {}) {
  const card = h('a', {
    class: 'pcard',
    href: pageUrl(p),
    style: colors(p),
    'aria-hidden': clone ? 'true' : null,
    tabindex: clone ? '-1' : null,
    'data-page': p.id
  });
  const sh = shot(p, 'shot', !clone);
  if (p.desc) sh.append(h('span', { class: 'over', 'aria-hidden': 'true', text: desc(p) }));
  card.append(
    sh,
    h('div', { class: 'meta' },
      h('span', {}, h('span', { class: 'name', text: p.name }), h('span', { class: 'kind', text: pick(typeOf(p).label) })),
      badgeEls(p)
    )
  );
  return card;
}

export function renderFilters(el, active, onPick) {
  el.replaceChildren(...catalog().filters.map((f) => {
    const b = h('button', { type: 'button', class: 'filter', 'aria-pressed': String(f.id === active), 'data-filter': f.id, text: pick(f.label) });
    b.addEventListener('click', () => onPick(f.id));
    return b;
  }));
}

export function renderFeatured(el) {
  const p = catalog().projects.find((x) => x.featured);
  if (!p) { el.hidden = true; return; }
  const live = p.status === 'live' && p.path;
  const box = h('div', { class: 'featured', style: colors(p) },
    h('div', { class: 'featured-copy' },
      h('div', { class: 'tags' }, h('span', { class: 'lab', text: t('featured.label') }), ...badges(p).map((b) => h('span', { class: `badge ${b.cls}`, text: b.text }))),
      h('h2', { text: p.name }),
      h('p', { text: pick(p.long || p.desc) }),
      h('div', { class: 'featured-cta' },
        live ? h('a', { class: 'btn btn-lg', href: p.path, 'data-project': p.id, text: t('featured.play') }) : null,
        h('a', { class: 'btn btn-lg btn-outline', href: pageUrl(p), text: t('featured.more') }))
    ),
    h('div', { class: 'featured-shot' },
      h('div', { class: 'chrome', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      shot(p, 'scr')
    )
  );
  el.replaceChildren(box);
  el.hidden = false;
}

export function renderCategories(el) {
  const { categories, projects } = catalog();
  el.replaceChildren(...categories.map((c) => {
    const items = projects.filter((p) => p.category === c.id);
    if (!items.length) return '';
    return h('section', { id: c.id, class: 'wrap cat', 'aria-labelledby': `cat-${c.id}` },
      h('div', { class: 'cat-head' },
        h('div', { class: 'cat-title', style: { '--accent': c.accent } }, h('i', { 'aria-hidden': 'true' }), h('h2', { class: 'h2', id: `cat-${c.id}`, text: pick(c.title) })),
        h('p', { text: pick(c.desc) })
      ),
      h('div', { class: 'grid' }, items.map((p) => {
        const live = p.status === 'live' && p.path;
        return h('article', { class: 'ccard', style: { '--accent': c.accent, '--tint': c.tint } },
          shot(p),
          h('div', { class: 'body' },
            h('div', { class: 'top' }, h('h3', { text: p.name }), badgeEls(p)),
            h('p', { class: 'desc', text: desc(p) }),
            h('div', { class: 'go-row' },
              live ? h('a', { class: 'btn btn-light go', href: p.path, 'data-project': p.id, text: t('card.open') }) : null,
              h('a', { class: `btn go ${live ? 'btn-ghost' : 'btn-outline'}`, href: pageUrl(p), text: t(live ? 'card.details' : 'card.more') }))
          )
        );
      }))
    );
  }));
}
