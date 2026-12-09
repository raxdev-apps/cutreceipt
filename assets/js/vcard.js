// v1.9 · Digitalna 360° vizitka: vlečenje (miška ali prst) jo zavrti okoli navpične osi, ob spustu se
// poravna na sprednjo ali zadnjo stran. Nagib sledi miški (na telefonu nagibu naprave). Trije slogi.
// Koda QR je vedno temna na svetli podlagi, da jo prebere vsaka kamera.
import { local } from './store.js';
import { t } from './i18n.js';
import { toast } from './ui.js';
import { CONFIG } from './config.js';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const STYLES = ['metal', 'glass', 'minimal'];
const KEY = 'rx_card';

export function initVcard() {
  const stage = document.getElementById('vc-stage');
  const card = document.getElementById('vc-card');
  if (!stage || !card) return;

  /* ---------- slog ---------- */
  const styleBtns = [...document.querySelectorAll('[data-vc-style]')];
  function setStyle(s, save) {
    if (!STYLES.includes(s)) s = 'metal';
    card.dataset.style = s;
    styleBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vcStyle === s)));
    if (save) local.set(KEY, s);
  }
  styleBtns.forEach((b) => b.addEventListener('click', () => setStyle(b.dataset.vcStyle, true)));
  setStyle(local.get(KEY, 'metal'), false);

  /* ---------- vrtenje ---------- */
  let ry = 0, rx = 0;          // trenutno
  let target = 0;              // cilj za ry (večkratnik 180)
  let tiltX = 0, tiltY = 0;    // nagib od miške ali naprave
  let drag = null, raf = 0, vel = 0;

  const front = card.querySelector('.vc-front'), back = card.querySelector('.vc-back');
  function apply() {
    card.style.transform = `rotateX(${(rx + tiltX).toFixed(2)}deg) rotateY(${(ry + tiltY).toFixed(2)}deg)`;
    const showingBack = Math.cos((ry * Math.PI) / 180) < 0;
    front.setAttribute('aria-hidden', String(showingBack));
    back.setAttribute('aria-hidden', String(!showingBack));
  }
  function loop() {
    if (!drag) {
      ry += (target - ry) * (reduce.matches ? 1 : 0.12);
      rx += (0 - rx) * 0.12;
    }
    apply();
    if (drag || Math.abs(target - ry) > 0.05 || Math.abs(rx) > 0.05) raf = requestAnimationFrame(loop);
    else { ry = target; rx = 0; apply(); raf = 0; }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const snap = (v) => Math.round(v / 180) * 180;

  card.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, ry, t: performance.now(), moved: false };
    vel = 0;
    card.setPointerCapture(e.pointerId);
    card.classList.add('dragging');
    kick();
  });
  card.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) > 4) drag.moved = true;
    const now = performance.now();
    const nry = drag.ry + dx * 0.6;
    vel = (nry - ry) / Math.max(1, now - drag.t); drag.t = now;
    ry = nry;
    rx = Math.max(-18, Math.min(18, -dy * 0.15));
  });
  const end = () => {
    if (!drag) return;
    // Hiter potisk zavrti naprej, sicer se poravna na najbližjo stran.
    target = snap(ry + vel * 220);
    drag = null;
    card.classList.remove('dragging');
    kick();
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);

  // Nagib in sij sledita miški nad odrom
  stage.addEventListener('pointermove', (e) => {
    if (drag || e.pointerType !== 'mouse' || reduce.matches) return;
    const r = stage.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    tiltY = nx * 14; tiltX = -ny * 10;
    card.style.setProperty('--sx', `${(nx + 0.5) * 100}%`);
    card.style.setProperty('--sy', `${(ny + 0.5) * 100}%`);
    apply();
  });
  stage.addEventListener('pointerleave', () => { tiltX = tiltY = 0; kick(); apply(); });
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || drag || reduce.matches) return;
    tiltY = Math.max(-12, Math.min(12, e.gamma / 3));
    tiltX = Math.max(-8, Math.min(8, (e.beta - 45) / 5));
    apply();
  }, { passive: true });

  const flip = () => { target = snap(target) + 180; kick(); };
  document.getElementById('vc-flip')?.addEventListener('click', flip);
  card.tabIndex = 0;
  card.setAttribute('role', 'group');
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
    if (e.key === 'ArrowLeft') { target -= 180; kick(); }
    if (e.key === 'ArrowRight') { target += 180; kick(); }
  });

  /* ---------- deljenje ---------- */
  document.getElementById('vc-share')?.addEventListener('click', async () => {
    const url = CONFIG.siteUrl;
    try {
      if (navigator.share) { await navigator.share({ title: t('vcard.shareTitle'), url }); return; }
    } catch (err) { if (err && err.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast(t('vcard.copied')); }
    catch { toast(url); }
  });

  apply();
}
