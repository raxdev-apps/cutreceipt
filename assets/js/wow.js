// F2 · WOW: svetlobno polje, ki sledi miški (na telefonu nagibu), globina lebdečih naprav,
// nagib in sij kartic, RX prehod ob kliku na projekt.
// Pravila: brez knjižnic, ena zanka rAF, ustavi se izven zaslona, mirno pri »zmanjšaj gibanje«.

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

/* ---------- A + B: svetlobno polje in naprave ---------- */
export function initField(hero) {
  const field = hero.querySelector('.lightfield');
  const glow = hero.querySelector('.glow');
  if (!field || !glow) return;

  let tx = 0.6, ty = 0.35;     // cilj (0..1)
  let x = tx, y = ty;          // trenutno (zglajeno)
  let lastInput = 0;
  let raf = 0, visible = true;

  const devices = () => hero.querySelectorAll('.device');

  function input(nx, ny) { tx = nx; ty = ny; lastInput = performance.now(); }

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    input((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }, { passive: true });

  // Nagib telefona (Android brez dovoljenja; iOS zahteva dovoljenje, zato tam samodejno valovanje).
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || e.beta == null) return;
    const gx = Math.max(-30, Math.min(30, e.gamma)) / 60 + 0.5;
    const gy = Math.max(-30, Math.min(30, e.beta - 40)) / 60 + 0.5;
    input(gx, gy);
  }, { passive: true });

  function tick(now) {
    // Brez vnosa 2,5 s: počasno samodejno valovanje.
    if (now - lastInput > 2500) {
      const s = now / 1000;
      tx = 0.55 + Math.sin(s * 0.23) * 0.22;
      ty = 0.38 + Math.cos(s * 0.17) * 0.16;
    }
    x += (tx - x) * 0.05;
    y += (ty - y) * 0.05;

    glow.style.setProperty('--gx', (x * 100).toFixed(2) + '%');
    glow.style.setProperty('--gy', (y * 100).toFixed(2) + '%');
    const dx = x - 0.5, dy = y - 0.5;
    field.style.translate = `${(dx * 50).toFixed(1)}px ${(dy * 36).toFixed(1)}px`;
    devices().forEach((d, i) => {
      const depth = [18, 30, 12][i] || 16;
      d.style.translate = `${(-dx * depth).toFixed(1)}px ${(-dy * depth).toFixed(1)}px`;
    });
    raf = requestAnimationFrame(tick);
  }

  const start = () => { if (!raf && visible && !reduce.matches && !document.hidden) raf = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  reduce.addEventListener?.('change', () => {
    if (reduce.matches) { stop(); field.style.translate = ''; devices().forEach((d) => (d.style.translate = '')); }
    else start();
  });
  start();
}

/* ---------- Kartice: nagib + sij v barvi kategorije ---------- */
export function initTilt() {
  let active = null, frame = 0, ev = null;

  function apply() {
    frame = 0;
    if (!active || !ev) return;
    const r = active.getBoundingClientRect();
    const px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
    active.style.setProperty('--px', (px * 100).toFixed(1) + '%');
    active.style.setProperty('--py', (py * 100).toFixed(1) + '%');
    active.style.transform = `perspective(900px) translateY(-4px) rotateX(${((0.5 - py) * 7).toFixed(2)}deg) rotateY(${((px - 0.5) * 9).toFixed(2)}deg)`;
  }

  function reset(card) { if (card) { card.style.transform = ''; card.classList.remove('tilting'); } }

  document.addEventListener('pointermove', (e) => {
    if (reduce.matches || !finePointer.matches || e.pointerType !== 'mouse') return;
    const card = e.target.closest?.('.pcard, .ccard');
    if (card !== active) { reset(active); active = card; if (card) card.classList.add('tilting'); }
    if (!card) return;
    ev = e;
    if (!frame) frame = requestAnimationFrame(apply);
  }, { passive: true });

  document.addEventListener('pointerleave', () => { reset(active); active = null; });
}

/* ---------- RX prehod ob kliku na projekt ---------- */
export function initTransition() {
  const veil = document.createElement('div');
  veil.className = 'rx-veil';
  veil.setAttribute('aria-hidden', 'true');
  veil.innerHTML = '<svg width="120" height="80" viewBox="0 0 48 32"><use href="#rx-logo"/></svg>';
  document.body.append(veil);

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-project][href]');
    if (!a) return;
    // V predogledu (stran v okvirju, npr. artifact) brskalnik ne dovoli preskoka na drugo domeno v istem okviru:
    // aplikacijo zato odpremo v novem zavihku. Na pravi strani ostane prehod v istem zavihku.
    let framed = false; try { framed = window.self !== window.top; } catch (x) { framed = true; }
    if (framed && e.button === 0) { e.preventDefault(); window.open(a.href, '_blank', 'noopener'); return; }
    if (reduce.matches) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    e.preventDefault();
    const href = a.href;
    veil.classList.add('on');
    setTimeout(() => { location.href = href; }, 420);
  });

  // Ob vrnitvi z gumbom Nazaj (bfcache) skrij tančico.
  window.addEventListener('pageshow', () => veil.classList.remove('on'));
}
