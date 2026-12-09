// Pasica produktov: počasno samodejno pomikanje, ustavi se ob prehodu z miško, fokusu ali dotiku,
// na telefonu se vleče s prstom (naravno drsenje), ustavi se izven zaslona, mirna pri »zmanjšaj gibanje«.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { filterProjects, catalog } from './catalog.js';
import { bannerCard, renderFilters, h } from './render.js';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initBanner({ viewport, track, filtersEl, toggle, msg, edgeL, edgeR }) {
  let filter = 'all';
  let stage = 'live';     // 'live' = objavljeni (privzeto) | 'dev' = v izdelavi
  let pos = 0;            // natančen odmik (float), scrollLeft zaokrožuje
  let half = 0;           // širina enega kompleta kartic
  let last = 0;
  let raf = 0;
  let visible = true;
  let hover = false, focus = false, touch = false, userPaused = false;
  let touchTimer = 0;
  let dir = 0;            // robni gumb pod miško: -1 levo, 1 desno
  let edgeV = 0;          // trenutna hitrost robnega pomikanja (pospeši in upočasni)
  let nudge = 0;          // preostanek pomika po kliku na robni gumb

  const running = () => !reduce.matches && !userPaused && !hover && !focus && !touch && visible && !document.hidden && half > 0;

  function build() {
    const items = filterProjects(filter).filter((p) => (stage === 'live') === (p.status === 'live'));
    msg.hidden = items.length > 0;
    msg.textContent = items.length ? '' : t(stage === 'live' ? 'banner.emptyLive' : 'banner.empty');
    if (!items.length) { track.replaceChildren(); half = 0; return; }

    // Komplet ponovimo, da je vsaj tako širok kot zaslon, nato ga podvojimo za neskončen trak.
    let set = items.slice();
    while (set.length < 8) set = set.concat(items);
    const a = set.map((p, i) => bannerCard(p, { clone: i >= items.length }));
    const b = set.map((p) => bannerCard(p, { clone: true }));
    track.replaceChildren(...a, ...b);

    requestAnimationFrame(() => {
      half = track.scrollWidth / 2;
      pos = 0;
      viewport.scrollLeft = 0;
    });
  }

  function wrapPos() {
    if (half <= 0) return;
    if (pos >= half) pos -= half;
    if (pos < 0) pos += half;
  }

  function tick(now) {
    const dt = Math.min(64, now - (last || now));
    last = now;
    const edgeSpeed = (catalog().banner && catalog().banner.edgeSpeed) || 720;
    edgeV += (dir * edgeSpeed - edgeV) * Math.min(1, dt / 160);
    if (Math.abs(edgeV) > 2 || nudge) {
      let step = (edgeV * dt) / 1000;
      if (nudge) { const n = nudge * Math.min(1, dt / 120); step += n; nudge -= n; if (Math.abs(nudge) < 0.5) nudge = 0; }
      pos += step;
      wrapPos();
      viewport.scrollLeft = pos;
    } else if (running()) {
      pos += (CONFIG.banner.speed * dt) / 1000;
      wrapPos();
      viewport.scrollLeft = pos;
    }
    raf = requestAnimationFrame(tick);
  }

  // Ročno drsenje (prst, sledilna ploščica): sledimo in zavijemo na začetek/konec.
  viewport.addEventListener('scroll', () => {
    if (running() || dir || nudge || Math.abs(edgeV) > 2 || half <= 0) return;
    let s = viewport.scrollLeft;
    if (s >= half) { s -= half; viewport.scrollLeft = s; }
    else if (s <= 0 && touch) { s += half; viewport.scrollLeft = s; }
    pos = s;
  }, { passive: true });

  viewport.addEventListener('mouseenter', () => { hover = true; });
  viewport.addEventListener('mouseleave', () => { hover = false; pos = viewport.scrollLeft; });
  viewport.addEventListener('focusin', () => { focus = true; });
  viewport.addEventListener('focusout', () => { focus = false; pos = viewport.scrollLeft; });
  const touchStart = () => { touch = true; clearTimeout(touchTimer); };
  const touchEnd = () => {
    clearTimeout(touchTimer);
    touchTimer = setTimeout(() => { touch = false; pos = viewport.scrollLeft; }, CONFIG.banner.resumeAfterTouchMs);
  };
  viewport.addEventListener('touchstart', touchStart, { passive: true });
  viewport.addEventListener('touchend', touchEnd, { passive: true });
  viewport.addEventListener('touchcancel', touchEnd, { passive: true });
  viewport.addEventListener('wheel', () => { touchStart(); touchEnd(); }, { passive: true });

  // Robna gumba: z miško nad robom se trak pomika v to smer, klik pomakne za eno kartico.
  const cardStep = () => { const c = track.firstElementChild; return c ? c.getBoundingClientRect().width + 16 : 280; };
  function edge(btn, d) {
    if (!btn) return;
    btn.addEventListener('mouseenter', () => { if (!reduce.matches) { pos = viewport.scrollLeft; dir = d; } });
    btn.addEventListener('mouseleave', () => { dir = 0; });
    btn.addEventListener('click', () => {
      if (reduce.matches || dir) { pos = viewport.scrollLeft + d * cardStep(); wrapPos(); viewport.scrollLeft = pos; return; }
      pos = viewport.scrollLeft; nudge += d * cardStep();
    });
  }
  edge(edgeL, -1);
  edge(edgeR, 1);

  // Gumb za ustavitev (dostopnost: gibljiva vsebina mora imeti možnost ustavitve).
  function syncToggle() {
    const paused = userPaused || reduce.matches;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', t(paused ? 'banner.play' : 'banner.pause'));
    toggle.hidden = reduce.matches;
  }
  toggle.addEventListener('click', () => { userPaused = !userPaused; pos = viewport.scrollLeft; syncToggle(); });
  reduce.addEventListener?.('change', syncToggle);

  // Izven zaslona ne porabljamo procesorja.
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
  }, { rootMargin: '100px' }).observe(viewport);

  window.addEventListener('resize', () => { half = track.scrollWidth / 2; wrapPos(); }, { passive: true });

  // Stikalo Objavljeno / V izdelavi (pred filtri po vrsti), s številom izdelkov.
  function renderStage() {
    const all = catalog().projects;
    const n = { live: all.filter((p) => p.status === 'live').length, dev: all.filter((p) => p.status !== 'live').length };
    const seg = h('div', { class: 'stage-seg', role: 'group', 'aria-label': t('banner.stage') },
      ...['live', 'dev'].map((id) => {
        const b = h('button', { type: 'button', class: `stage-btn stage-${id}`, 'aria-pressed': String(stage === id), 'data-stage': id },
          h('span', { class: 'stage-dot', 'aria-hidden': 'true' }), h('span', { text: t(`banner.${id}`) }), h('span', { class: 'stage-n', text: String(n[id]) }));
        b.addEventListener('click', () => { if (stage !== id) { stage = id; draw(); build(); } });
        return b;
      }));
    filtersEl.prepend(seg);
  }
  function draw() { renderFilters(filtersEl, filter, setFilter); renderStage(); }

  function setFilter(id) {
    filter = id;
    draw();
    build();
  }

  return {
    render() { draw(); build(); syncToggle(); }
  };
}
