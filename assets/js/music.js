// Sproščujoča glasba v ozadju, sintetizirana v brskalniku (Web Audio, brez zvočnih datotek).
// Brskalniki ne dovolijo zvoka pred prvim dejanjem obiskovalca, zato se glasba začne ob prvem
// kliku, dotiku ali tipki. Gumb v zgornji vrstici jo izklopi; izbira se zapomni.
import { local, KEYS } from './store.js';
import { t } from './i18n.js';

const VOLUME = 0.055;          // tiho, v ozadju
const CHORD_SEC = 9;           // trajanje enega akorda
// Am9 · Fmaj7 · Cadd9 · G6 (frekvence v Hz), mehko in brez napetosti.
const CHORDS = [
  [110.0, 164.81, 196.0, 261.63, 246.94],
  [87.31, 130.81, 174.61, 220.0, 329.63],
  [65.41, 130.81, 196.0, 246.94, 293.66],
  [98.0, 146.83, 196.0, 246.94, 329.63]
];
const BELLS = [440, 523.25, 587.33, 659.25, 783.99, 880];   // A-mol pentatonika

let ctx = null, master = null, bus = null, timer = 0, next = 0, idx = 0, playing = false;

function setup() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.4;
  // Preprost »prostor«: dve zakasnitvi s povratno zanko.
  bus = ctx.createGain();
  const dry = ctx.createGain(); dry.gain.value = 0.8;
  const wet = ctx.createGain(); wet.gain.value = 0.35;
  [0.37, 0.53].forEach((d) => {
    const dl = ctx.createDelay(1); dl.delayTime.value = d;
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    bus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet);
  });
  bus.connect(dry); dry.connect(lp); wet.connect(lp); lp.connect(master); master.connect(ctx.destination);
  return true;
}

function pad(freq, at, dur) {
  [0, 4].forEach((cents, k) => {
    const o = ctx.createOscillator();
    o.type = k ? 'triangle' : 'sine';
    o.frequency.value = freq; o.detune.value = cents * (k ? -1 : 1);
    const g = ctx.createGain();
    const peak = (k ? 0.05 : 0.09) * (freq < 120 ? 1.2 : 1);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(peak, at + 3);
    g.gain.setValueAtTime(peak, at + dur - 1);
    g.gain.linearRampToValueAtTime(0, at + dur + 3);
    o.connect(g); g.connect(bus);
    o.start(at); o.stop(at + dur + 3.2);
  });
}

function bell(at) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.value = BELLS[(Math.random() * BELLS.length) | 0];
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.06, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 3.5);
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (pan) { pan.pan.value = Math.random() * 1.2 - 0.6; o.connect(g); g.connect(pan); pan.connect(bus); }
  else { o.connect(g); g.connect(bus); }
  o.start(at); o.stop(at + 3.6);
}

// Načrtujemo vnaprej (do 2 akorda naprej), da glasba teče gladko.
function schedule() {
  while (next < ctx.currentTime + CHORD_SEC * 1.5) {
    CHORDS[idx % CHORDS.length].forEach((f) => pad(f, next, CHORD_SEC));
    const bells = 2 + ((Math.random() * 3) | 0);
    for (let i = 0; i < bells; i++) bell(next + 1 + Math.random() * (CHORD_SEC - 2));
    next += CHORD_SEC; idx++;
  }
}

function start() {
  if (!ctx && !setup()) return false;
  ctx.resume();
  if (!next || next < ctx.currentTime) next = ctx.currentTime + 0.1;
  schedule();
  clearInterval(timer);
  timer = setInterval(schedule, 2000);
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + 4);
  playing = true;
  return true;
}

function stop() {
  playing = false;
  if (!ctx) return;
  clearInterval(timer);
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
  setTimeout(() => { if (!playing) ctx.suspend(); }, 900);
}

export function initMusic() {
  const btn = document.getElementById('music-btn');
  if (!btn) return;
  let wanted = local.get(KEYS.music, true) !== false;

  const sync = () => {
    btn.setAttribute('aria-pressed', String(playing));
    const key = playing ? 'music.off' : 'music.on';
    btn.dataset.i18nAttr = `aria-label:${key};title:music.title`;
    btn.setAttribute('aria-label', t(key));
  };

  // Prvo dejanje obiskovalca odklene zvok.
  const unlock = (e) => {
    if (e && btn.contains(e.target)) return;          // klik na gumb obravnava gumb sam
    removeEventListener('pointerdown', unlock, true);
    removeEventListener('keydown', unlock, true);
    if (wanted && !playing) { start(); sync(); }
  };
  addEventListener('pointerdown', unlock, true);
  addEventListener('keydown', unlock, true);

  btn.addEventListener('click', () => {
    if (playing) { stop(); wanted = false; } else { wanted = start(); }
    local.set(KEYS.music, wanted);
    sync();
  });

  // Skrit zavihek: tišina in brez porabe procesorja.
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !playing) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
  document.addEventListener('rx:lang', sync);
  sync();
}
