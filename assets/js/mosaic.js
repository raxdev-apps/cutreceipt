// v1.8 · Mozaik iz kock v ozadju naslovnega dela, iz istih kock kot intro RX.
// · Premik miške: mreža kock rahlo zasveti okoli kazalca (»odsev«).
// · Klik ali dotik: kocke se valovito zgradijo od točke navzven, za trenutek zasvetijo in se nato podrejo.
// Ena zanka rAF, riše samo aktivne kocke, ustavi se izven zaslona in pri skritem zavihku.
// Pri »zmanjšaj gibanje« je izklopljeno.

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

const CELL = 18;          // velikost polja mreže (px)
const GAP = 4;            // razmik med kockami
const HOVER_R = 150;      // polmer odseva okoli kazalca
const BURST_R = 230;      // polmer izgradnje ob kliku
const BUILD = 520;        // ms: val izgradnje od središča do roba
const HOLD = 260;         // ms: kocke stojijo
const FALL = 900;         // ms: podiranje

export function initMosaic(hero) {
  if (!hero) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'mosaic';
  canvas.setAttribute('aria-hidden', 'true');
  const bg = hero.querySelector('.hero-bg') || hero;
  bg.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let W = 0, H = 0, dpr = 1;
  let px = -9999, py = -9999, hoverA = 0, hoverOn = false;
  const bursts = [];
  let raf = 0, visible = true, cols = [];

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, f) => cs.getPropertyValue(n).trim() || f;
    cols = [v('--logo-a', '#F7F4EF'), v('--logo-b', '#B3ADA6'), v('--logo-c', '#E9E3DC'), v('--acc', '#E0A35B')];
  }

  function resize() {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Deterministična »naključna« barva in zamik za vsako polje (brez utripanja med sličicami).
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

  function local(e) { const r = hero.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    [px, py] = local(e); hoverOn = true; start();
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { hoverOn = false; });
  hero.addEventListener('pointerdown', (e) => {
    if (reduce.matches) return;
    const [x, y] = local(e);
    bursts.push({ x, y, t0: performance.now() });
    if (bursts.length > 6) bursts.shift();
    start();
  }, { passive: true });

  function drawCell(cx, cy, size, color, alpha, rot) {
    if (alpha <= 0.01 || size <= 0.5) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    if (rot) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.fillRect(-size / 2, -size / 2, size, size); ctx.restore();
    } else {
      ctx.fillRect(cx - size / 2, cy - size / 2, size, size);
    }
  }

  const ease = (t) => 1 - Math.pow(1 - t, 3);

  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    const S = CELL - GAP;

    // 1. Odsev okoli kazalca
    hoverA += ((hoverOn ? 1 : 0) - hoverA) * 0.08;
    if (hoverA > 0.01) {
      const i0 = Math.floor((px - HOVER_R) / CELL), i1 = Math.ceil((px + HOVER_R) / CELL);
      const j0 = Math.floor((py - HOVER_R) / CELL), j1 = Math.ceil((py + HOVER_R) / CELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const cx = i * CELL + CELL / 2, cy = j * CELL + CELL / 2;
        const d = Math.hypot(cx - px, cy - py);
        if (d > HOVER_R) continue;
        const k = 1 - d / HOVER_R;
        const n = hash(i, j);
        if (n > 0.55 + k * 0.4) continue;                 // redka mreža, gostejša ob kazalcu
        drawCell(cx, cy, S * (0.35 + k * 0.45), cols[n < 0.12 ? 3 : (n * 3) | 0], hoverA * k * k * 0.32, 0);
      }
    }

    // 2. Izgradnja in podiranje ob kliku
    for (let b = bursts.length - 1; b >= 0; b--) {
      const B = bursts[b];
      const t = now - B.t0;
      if (t > BUILD + HOLD + FALL + 200) { bursts.splice(b, 1); continue; }
      const i0 = Math.floor((B.x - BURST_R) / CELL), i1 = Math.ceil((B.x + BURST_R) / CELL);
      const j0 = Math.floor((B.y - BURST_R) / CELL), j1 = Math.ceil((B.y + BURST_R) / CELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const cx = i * CELL + CELL / 2, cy = j * CELL + CELL / 2;
        const d = Math.hypot(cx - B.x, cy - B.y);
        if (d > BURST_R) continue;
        const n = hash(i + 91, j + 37);
        const edge = d / BURST_R;
        if (n < edge * 0.75) continue;                    // rob mozaika je razgiban, ne krog
        const delay = edge * BUILD + n * 80;
        const lt = t - delay;
        if (lt < 0) continue;
        const color = cols[n < 0.15 ? 3 : (n * 3) | 0];
        if (lt < 220) {                                    // kocka prileti in zraste
          const k = ease(lt / 220);
          drawCell(cx, cy - (1 - k) * 10, S * k, color, 0.85 * k * (1 - edge * 0.5), 0);
        } else if (lt < 220 + HOLD + (1 - edge) * 120) {  // stoji, notranje kocke dlje
          drawCell(cx, cy, S, color, 0.85 * (1 - edge * 0.5), 0);
        } else {                                           // podre se: pade, se zasuka in zbledi
          const ft = Math.min(1, (lt - 220 - HOLD - (1 - edge) * 120) / FALL);
          const k = ft * ft;
          drawCell(cx + (n - 0.5) * 24 * k, cy + k * (40 + n * 60), S * (1 - ft * 0.6), color, 0.85 * (1 - edge * 0.5) * (1 - ft), (n - 0.5) * 3 * k);
        }
      }
    }
    ctx.globalAlpha = 1;

    if (hoverA > 0.01 || bursts.length) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, W, H); }
  }

  function start() {
    if (raf || !visible || document.hidden || reduce.matches) return;
    raf = requestAnimationFrame(frame);
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) { cancelAnimationFrame(raf); raf = 0; } }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('rx:theme', readColors);
  readColors(); resize();
}
