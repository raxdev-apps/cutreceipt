// F2 · Intro RX iz delcev: samo ob prvem obisku, največ 1,5 s, preskok s klikom ali tipko.
// Glavni skript v <head> doda razred .rx-intro le, če intro še ni bil viden in gibanje ni zmanjšano.
import { local, KEYS } from './store.js';

const TOTAL = 1500;   // ms skupaj
const GATHER = 750;   // delci priletijo
const FADE = 250;     // zadnji del: zbledi (vmes RX miruje ~500 ms)

export async function runIntro() {
  const root = document.documentElement;
  if (!root.classList.contains('rx-intro')) return;
  local.set(KEYS.introSeen, true);
  // Počakamo na pisavo največ 250 ms, nato rezervna pisava.
  try { await Promise.race([document.fonts.load('700 100px "Space Grotesk"'), new Promise((r) => setTimeout(r, 250))]); } catch { /* prezri */ }

  const canvas = document.createElement('canvas');
  canvas.className = 'intro-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return finish();

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = innerWidth, H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  // Ciljne točke: črke RX narisane izven zaslona.
  const size = Math.min(W * 0.42, 260);
  const off = document.createElement('canvas');
  const ow = Math.ceil(size * 1.6), oh = Math.ceil(size * 1.1);
  off.width = ow; off.height = oh;
  const o = off.getContext('2d');
  o.fillStyle = '#fff';
  o.font = `700 ${size}px "Space Grotesk", Arial, sans-serif`;
  o.textAlign = 'center'; o.textBaseline = 'middle';
  o.fillText('RX', ow / 2, oh / 2);
  const img = o.getImageData(0, 0, ow, oh).data;
  const step = Math.max(3, Math.round(size / 55));
  const targets = [];
  for (let y = 0; y < oh; y += step) for (let x = 0; x < ow; x += step) if (img[(y * ow + x) * 4 + 3] > 128) targets.push([x - ow / 2 + W / 2, y - oh / 2 + H / 2]);

  const cs = getComputedStyle(root);
  const v = (n, f) => cs.getPropertyValue(n).trim() || f;
  const cols = [v('--logo-a', '#F7F4EF'), v('--logo-b', '#B3ADA6'), v('--logo-c', '#E9E3DC'), v('--acc', '#E0A35B')];
  const parts = targets.map(([tx, ty]) => {
    const a = Math.random() * Math.PI * 2, r = Math.max(W, H) * (0.4 + Math.random() * 0.4);
    return { sx: W / 2 + Math.cos(a) * r, sy: H / 2 + Math.sin(a) * r, tx, ty, d: Math.random() * 250, c: cols[(Math.random() * (Math.random() < 0.15 ? 4 : 3)) | 0] };
  });

  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const t0 = performance.now();
  let raf = 0, done = false;

  function frame(now) {
    const t = now - t0;
    ctx.clearRect(0, 0, W, H);
    const fade = t > TOTAL - FADE ? Math.max(0, 1 - (t - (TOTAL - FADE)) / FADE) : 1;
    ctx.globalAlpha = fade;
    for (const p of parts) {
      const k = ease(Math.min(1, Math.max(0, (t - p.d) / (GATHER - p.d))));
      ctx.fillStyle = p.c;
      ctx.fillRect(p.sx + (p.tx - p.sx) * k, p.sy + (p.ty - p.sy) * k, step * 0.8, step * 0.8);
    }
    root.style.setProperty('--intro-bg', String(fade));
    if (t >= TOTAL) return finish();
    raf = requestAnimationFrame(frame);
  }

  function finish() {
    if (done) return; done = true;
    cancelAnimationFrame(raf);
    root.classList.remove('rx-intro');
    root.classList.add('rx-intro-out');
    canvas.remove();
    removeEventListener('pointerdown', finish);
    removeEventListener('keydown', finish);
    setTimeout(() => root.classList.remove('rx-intro-out'), 400);
  }

  addEventListener('pointerdown', finish, { once: true });
  addEventListener('keydown', finish, { once: true });
  raf = requestAnimationFrame(frame);
}

/** Ponovitev intra (klik na logotip RX). Ob »zmanjšaj gibanje« se ne predvaja. */
export function replayIntro() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const root = document.documentElement;
  if (root.classList.contains('rx-intro')) return true;
  root.classList.remove('rx-intro-out');
  root.style.setProperty('--intro-bg', '1');
  root.classList.add('rx-intro');
  runIntro();
  return true;
}
