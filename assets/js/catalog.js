// Katalog projektov: edini vir vsebine za pasico, izpostavljeni projekt, kategorije in naprave v naslovnem delu.
import { t, pick } from './i18n.js';

let data = null;

export async function loadCatalog() {
  const res = await fetch('catalog.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`catalog: ${res.status}`);
  data = await res.json();
  return data;
}

export const catalog = () => data;
export const byId = (id) => data.projects.find((p) => p.id === id);
export const typeOf = (p) => data.types[p.type] || { label: { sl: p.type, en: p.type }, accent: '#E0A35B', tint: '#221D19' };

/** Projekt je NOV, če je bil dodan pred manj kot `site.newDays` dnevi. */
export function isNew(p, now = Date.now()) {
  if (!p.added) return false;
  const added = Date.parse(p.added + 'T00:00:00');
  if (Number.isNaN(added)) return false;
  const days = (now - added) / 86400000;
  return days >= 0 && days < (data.site.newDays ?? 30);
}

export function badges(p) {
  const out = [];
  if (p.status === 'live') out.push({ cls: 'live', text: t(p.beta ? 'badge.beta' : 'badge.live') + (p.version ? ` v${p.version}` : '') });
  else out.push({ cls: 'soon', text: t('badge.soon') });
  if (isNew(p)) out.push({ cls: 'new', text: t('badge.new') });
  return out;
}

export function filterProjects(filterId) {
  const f = data.filters.find((x) => x.id === filterId) || data.filters[0];
  return f.types ? data.projects.filter((p) => f.types.includes(p.type)) : data.projects.slice();
}

export const desc = (p) => (p.desc ? pick(p.desc) : t('card.descSoon'));
