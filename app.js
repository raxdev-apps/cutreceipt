/* CutReceipt v2.0 – UI. Vanilla JS, no build step. Needs core.js, dict.js, i18n.js, vendor/qrcode.js. */
{
const APP = 'CutReceipt', APP_SLUG = 'cutreceipt', VERSION = '2.0';
const RAX_URL = 'https://raxdev-apps.github.io/?utm_source=' + APP_SLUG + '&utm_medium=banner&utm_campaign=v2#kontakt';
const { T, ITEMS, ITEMS_NOM, META, DEMO, LANGS } = window.RZ_I18N;
const seedIdx = RZ.buildIndex(window.RZ_DICT);
const COLORS = [['#7c5cff', '#c86bff'], ['#1e88ff', '#36d1dc'], ['#10b26c', '#7be495'], ['#ff7a00', '#ffc837'], ['#ff3d71', '#ff8fa3'], ['#e0a800', '#ffe259'], ['#8d6e63', '#d7a86e'], ['#334155', '#94a3b8']];
const DOTS = ['🟣', '🔵', '🟢', '🟠', '🔴', '🟡', '🟤', '⚫'];
const CURRENCIES = ['EUR', 'CHF', 'GBP', 'USD', 'HUF', 'CZK', 'PLN', 'RSD', 'BAM', 'DKK', 'SEK', 'NOK'];
const CAT_ORDER = ['hrana', 'pijaca', 'trgovina', 'skupno'];
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const $ = s => document.querySelector(s);

// ---------- state ----------
const fresh = () => ({ v: 2, step: 1, receipt: { store: '', date: today(), currency: 'EUR', items: [], expected: null }, people: [], assign: {}, tip: { mode: 'pct', pct: 0, amount: 0 }, payerId: null });
let lang = LS.get('rz2_lang', null);
if (!LANGS.includes(lang)) { const b = (navigator.language || 'sl').slice(0, 2).toLowerCase(); lang = LANGS.includes(b) ? b : 'sl'; }
let S = (() => { const s = LS.get('rz2_state', null); return s && s.v === 2 ? Object.assign(fresh(), s) : fresh(); })();
if (S.step === 4) S.step = 3;
let pay = Object.assign({ name: '', iban: '', flik: '' }, LS.get('rz2_pay', {}));
let friends = LS.get('rz2_friends', null);
let learned = LS.get('rz2_dict', {});
let view = 'home', scan = { status: 'idle' }, slipIdx = 0, modal = null, toastTimer = null, cutting = false;
const save = () => LS.set('rz2_state', S);

// ---------- i18n helpers ----------
const L = () => T[lang] || T.sl;
const t = (k, v) => { let s = L()[k] != null ? L()[k] : (T.sl[k] != null ? T.sl[k] : k); if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
const pr = new Map();
function plural(n, nom) {
  const tbl = (nom && ITEMS_NOM[lang]) || ITEMS[lang] || ITEMS.en;
  let r = 'other'; try { if (!pr.has(lang)) pr.set(lang, new Intl.PluralRules(META[lang].locale)); r = pr.get(lang).select(n); } catch (e) { }
  return tbl[r] || tbl.other;
}
function fmt(c, cur) {
  cur = cur || S.receipt.currency || 'EUR';
  try { return new Intl.NumberFormat(META[lang].locale, { style: 'currency', currency: cur }).format(c / 100); }
  catch (e) { return (c / 100).toFixed(2) + ' ' + cur; }
}
const fmtNum = v => { if (!v) return ''; return String(Math.round(v * 1000) / 1000).replace('.', lang === 'en' ? '.' : ','); };
const fmtDate = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return d || ''; try { return new Intl.DateTimeFormat(META[lang].locale, { day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(+m[1], +m[2] - 1, +m[3])); } catch (e) { return d; } };
const num = s => { if (typeof s === 'number') return isFinite(s) ? s : 0; let x = String(s || '').replace(/[^\d,.\-]/g, ''); if (x.includes(',') && x.includes('.')) x = x.replace(/\./g, ''); const v = parseFloat(x.replace(',', '.')); return isFinite(v) ? v : 0; };

// ---------- icons ----------
const ICON = {
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>', star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>', pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  split: '<path d="M16 3h5v5M8 3H3v5M12 22v-8.3a4 4 0 0 0-1.17-2.83L3 3M15 9l6-6"/>', receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 17.5v-11"/>',
  fork: '<path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7M2.1 21.8l6.4-6.3M19 5l-7 7"/>',
  basket: '<path d="m15 11-1 9M19 11l-4-7M2 11h20M3.5 11l1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4M4.5 15.5h15M5 11l4-7M9 11l1 9"/>',
  sparkle: '<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0L14.06 8.5A2 2 0 0 0 15.5 9.94l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>', bank: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2 20 7H4z"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>', globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>', share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>', download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>'
};
const ic = (n, s = 20, extra = '') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${n === 'star' && extra === 'fill' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none">${ICON[n] || ''}</svg>`;
const avatar = (p, size = 40, on = false) => { const c = COLORS[p.c % COLORS.length]; return `<span class="av" style="width:${size}px;height:${size}px;font-size:${size * 0.42}px;background:linear-gradient(135deg,${c[0]},${c[1]});box-shadow:${on ? `0 0 0 3px var(--bg),0 0 0 5px ${c[0]}` : 'none'};transform:${on ? 'scale(1.04)' : 'none'}">${esc((p.name || '?').slice(0, 1).toUpperCase())}${on ? `<span class="ck pop">${ic('check', 12)}</span>` : ''}</span>`; };

// ---------- computed ----------
const R = () => RZ.compute(S.receipt, S.people, S.assign, S.tip);
const ready = () => ({ 1: S.receipt.items.length > 0 && S.receipt.items.every(i => String(i.name).trim()), 2: S.people.length >= 2, 3: (() => { const r = R(); return r.count > 0 && r.assignedN === r.count; })() });
const canGo = n => { const r = ready(); return n <= S.step || (n === 2 && r[1]) || (n === 3 && r[1] && r[2]) || (n === 4 && r[1] && r[2] && r[3]); };

// ---------- render ----------
function render() {
  document.documentElement.lang = lang;
  document.body.classList.toggle('on-home', view === 'home');
  const dark = document.documentElement.classList.contains('dark');
  const steps = [t('s1'), t('s2'), t('s3'), t('s4')].map((s, i) => { const n = i + 1; return `<button type="button" data-act="go" data-n="${n}" ${canGo(n) ? '' : 'disabled'} class="${n === S.step ? 'cur' : ''}" ${n === S.step ? 'aria-current="step"' : ''}><i class="${n <= S.step ? 'on' : ''}"></i><span>${n}. ${esc(s)}</span></button>`; }).join('');
  const W = view === 'home' ? 'wrap wide' : 'wrap';
  $('#app').innerHTML = `
  <header class="top"><div class="${W}">
    <div class="bar"><button type="button" class="home-btn" data-act="home" aria-label="${esc(t('home'))}"><span class="logo">${ic('scissors', 17)}</span><span class="brand">${APP.replace('Receipt', '<b>Receipt</b>')}</span></button>
      <button type="button" class="chip" data-act="modal" data-m="lang" aria-label="${esc(t('lang'))}">${lang.toUpperCase()}</button>
      <button type="button" class="ib" data-act="theme" aria-label="${esc(dark ? t('themeLight') : t('themeDark'))}">${ic(dark ? 'sun' : 'moon', 19)}</button>
      <button type="button" class="ib" data-act="modal" data-m="settings" aria-label="${esc(t('settings'))}">${ic('gear', 19)}</button><span data-rx-slot></span></div>
    ${view === 'app' ? `<nav class="steps" aria-label="steps">${steps}</nav>` : ''}</div></header>
  ${view === 'home' ? `<main class="page home">${home()}</main>` : `<main class="wrap page">${[step1, step2, step3, step4][S.step - 1]()}</main>`}
  <div class="bot"><div class="${W}">${view === 'home' ? homeBottom() : bottom()}</div></div>
  ${cutting ? cutOverlay() : ''}${modal ? modalHtml() : ''}<div id="toast"></div>`;
  if (view === 'app' && S.step === 4) initSnap();
  if (ctaObs) { ctaObs.disconnect(); ctaObs = null; }
  document.body.classList.remove('cta-out');
  const hb = view === 'home' && document.querySelector('.hbtns');
  if (hb && 'IntersectionObserver' in window) { ctaObs = new IntersectionObserver(es => document.body.classList.toggle('cta-out', !es[0].isIntersecting)); ctaObs.observe(hb); }
}
let ctaObs = null;

function banner() {
  return `<a class="rax rise" href="${RAX_URL}" target="_blank" rel="noopener"><div class="shadowed"><div class="paper"><span class="ic">${ic('scissors', 20)}</span><span class="grow"><b>${esc(t('bannerT'))}</b><span class="s">${esc(t('bannerS'))}</span></span><span class="go">${esc(t('bannerB'))}&nbsp;${ic('arrow', 15)}</span></div></div></a>
  <p class="foot">${APP} v${VERSION} · ${esc(t('about').replace(/^[^·]*·\s*/, ''))}</p>`;
}

// ----- landing page -----
function qrMini(text) { const m = qrMatrix(text); if (!m) return ''; let d = ''; m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c} ${r}h1v1h-1z`; })); return `<svg class="hs-qr" viewBox="-1 -1 ${m.length + 2} ${m.length + 2}"><path d="${d}" fill="#111214"/></svg>`; }
function home() {
  const names = { sl: ['Ana', 'Marko', 'Luka'], en: ['Anna', 'Mark', 'Luke'], hr: ['Ana', 'Marko', 'Luka'], de: ['Anna', 'Max', 'Lukas'], it: ['Giulia', 'Marco', 'Luca'], es: ['Lucía', 'Pablo', 'Sara'], fr: ['Léa', 'Hugo', 'Chloé'] }[lang];
  const amounts = [4279, 2985, 3416];
  const d = (DEMO[lang] || DEMO.sl).rest, dec = lang === 'en' ? '.' : ',';
  const rows = d[1].slice(0, 5).map(([n, q, u]) => `<div class="rl"><span>${q > 1 ? q + '× ' : ''}${esc(n)}</span><span>${(q * u).toFixed(2).replace('.', dec)}</span></div>`).join('');
  const slipsHtml = names.map((n, i) => { const c = COLORS[[1, 2, 4][i]]; return `<div class="hs hs${i}"><div class="paper"><i style="background:linear-gradient(90deg,${c[0]},${c[1]})"></i><div class="hs-b"><span class="av" style="width:30px;height:30px;font-size:13px;background:linear-gradient(135deg,${c[0]},${c[1]})">${esc(n[0])}</span><b>${esc(n)}</b></div><p class="mono tiny muted">${esc(t('toPay'))}</p><p class="hs-amt">${fmt(amounts[i], 'EUR')}</p>${qrMini('CutReceipt ' + n)}</div></div>`; }).join('');
  const has = S.receipt.items.length > 0;
  const how = [['camera', 'how1t', 'how1s'], ['users', 'how2t', 'how2s'], ['receipt', 'how3t', 'how3s']];
  const feats = [['sparkle', 'f1t', 'f1s'], ['check', 'f2t', 'f2s'], ['bank', 'f3t', 'f3s'], ['globe', 'f4t', 'f4s']];
  return `
  <section class="hero2"><div class="wrap wide hgrid">
    <div class="htxt"><h1 class="hh">${esc(t('homeH1a'))} <em>${esc(t('homeH1b'))}</em></h1><p class="hsub">${esc(t('homeSub'))}</p></div>
    <div class="hvis" aria-hidden="true">
      <div class="hr-wrap"><div class="shadowed hr-rec"><div class="paper"><p class="rs">${esc(d[0].toUpperCase())}</p><p class="rd mono">${esc(fmtDate(today()))}</p><div class="rdash"></div>${rows}<div class="rdash"></div><div class="rl rt"><span>${esc(t('total').toUpperCase())}</span><span>${(d[1].reduce((a, [, q, u]) => a + q * u, 0)).toFixed(2).replace('.', dec)}</span></div></div></div>
      <div class="hcut"><span class="hsc">${ic('scissors', 26)}</span></div></div>
      <div class="hslips">${slipsHtml}</div>
    </div>
    <div class="hact">
      <div class="hbtns"><button type="button" class="btn cut big" data-act="startcam">${ic('camera')} ${esc(t('homeCta'))}</button><button type="button" class="btn out big" data-act="startdemo">${ic('sparkle', 18)} ${esc(t('homeDemo'))}</button></div>
      <button type="button" class="linkb" style="color:var(--mute)" data-act="start">${ic('pencil', 16)} ${esc(t('homeManual'))}</button>
      <ul class="trust">${['trust1', 'trust2', 'trust3'].map(k => `<li>${ic('check', 15)} ${esc(t(k))}</li>`).join('')}</ul>
      ${has ? `<button type="button" class="cont rise" data-act="continue"><span class="cont-ic">${ic('receipt', 20)}</span><span class="grow" style="text-align:left"><b>${esc(t('contT'))}</b><span class="small muted" style="display:block">${esc(t('contS', { store: S.receipt.store || t('receipt'), n: S.receipt.items.length, items: plural(S.receipt.items.length, true), s: S.step }))}</span></span>${ic('right')}</button>` : ''}
    </div>
  </div></section>
  <section class="wrap wide sec"><h2 class="h2">${esc(t('howT'))}</h2>
    <ol class="how">${how.map(([i, a, b], k) => `<li><span class="hn mono">0${k + 1}</span><span class="hic">${ic(i, 22)}</span><h3>${esc(t(a))}</h3><p>${esc(t(b))}</p></li>`).join('')}</ol></section>
  <section class="wrap wide sec"><h2 class="h2">${esc(t('featT'))}</h2>
    <div class="feats">${feats.map(([i, a, b]) => `<div class="feat"><span class="fic">${ic(i, 20)}</span><div><h3>${esc(t(a))}</h3><p>${esc(t(b))}</p></div></div>`).join('')}</div></section>
  <section class="wrap wide sec"><div class="band"><div><h2>${esc(t('bandT'))}</h2><p>${esc(t('bandS'))}</p></div><button type="button" class="btn big" style="background:#fff;color:#111214" data-act="startcam">${ic('camera')} ${esc(t('bandB'))}</button></div>
    <div style="max-width:576px;margin:0 auto">${banner()}</div></section>`;
}
function homeBottom() {
  return `<div class="row">${S.receipt.items.length ? `<button type="button" class="btn ghost grow" data-act="continue">${ic('receipt', 17)} ${esc(t('contT'))}</button>` : ''}<button type="button" class="btn cut grow" style="font-size:16px" data-act="startcam">${ic('camera', 18)} ${esc(t('homeCta'))}</button></div>`;
}

// ----- step 1: receipt -----
function step1() {
  const r = S.receipt, cur = r.currency, loading = scan.status === 'loading';
  const sum = r.items.reduce((a, i) => a + RZ.cents(i.total), 0);
  const exp = r.expected != null ? RZ.cents(r.expected) : null;
  const mismatch = exp != null && r.items.length && Math.abs(exp - sum) > 2;
  const dictN = r.items.filter(i => i.via).length, flagged = r.items.some(i => isFlag(i));
  const hero = `<div class="hero">
    ${scan.preview ? `<div class="prev" aria-hidden="true"><img src="${scan.preview}" alt="">${loading ? '<div class="scanline"></div>' : ''}</div>` :
      `<div class="mini shadowed" aria-hidden="true"><div class="paper">GOSTILNA PRI LIPI<br>- - - - - - - -<br>Zrezek ... 18,50<br>Brancin .. 21,00<br>3× Pivo .. 12,60<br>- - - - - - - -<br><b>SKUPAJ .. 52,10</b></div><div class="cutl"></div><span class="sc">✂</span></div>`}
    <div class="txt"><span class="badge">${ic('sparkle', 13)} ${esc(t('badge'))}</span>
      <h2>${esc(loading ? t('scanReading') : t('scanTitle'))}</h2>
      <p>${esc(loading ? (scan.msg || t('loading')) : t('scanSub'))}</p>
      ${loading ? `<div class="pbar" role="progressbar" aria-valuenow="${scan.p || 0}" aria-valuemin="0" aria-valuemax="100"><i style="width:${scan.p || 3}%"></i></div>${scan.first ? `<p class="tiny" style="margin-top:8px">${esc(t('stFirst'))}</p>` : ''}` :
      `<div class="btns"><button type="button" class="btn b1" data-act="pick" data-src="cam">${ic('camera')} ${esc(t('photo'))}</button><button type="button" class="btn b2" data-act="pick" data-src="gal">${ic('image')} ${esc(t('gallery'))}</button></div>`}
    </div>
    <input id="fcam" type="file" accept="image/*" capture="environment" hidden><input id="fgal" type="file" accept="image/*" hidden></div>`;
  let status = '';
  if (scan.status === 'error') status = `<div class="note warn rise" role="alert"><span style="color:var(--warn)">${ic('alert')}</span><div class="grow"><p style="font-weight:600">${esc(scan.msg)}</p><div class="row" style="flex-wrap:wrap;margin-top:12px"><button type="button" class="btn ghost sm" data-act="pick" data-src="cam">${ic('camera', 18)} ${esc(t('retry'))}</button><button type="button" class="btn ghost sm" data-act="additem">${ic('pencil', 18)} ${esc(t('manual'))}</button></div></div></div>`;
  else if (scan.status === 'done') status = `<div class="note ok rise"><span style="color:var(--ok)">${ic('check', 18)}</span><span>${esc(t('done', { n: r.items.length, items: plural(r.items.length), k: dictN }))}${flagged ? ' ' + esc(t('lowConf')) : ''}</span></div>`;
  const list = r.items.length ? `<ul class="items" id="items">${r.items.map(itemRow).join('')}</ul>` :
    `<div class="empty" style="border:0;padding:24px 8px">${ill('receipt')}<p style="font-weight:600">${esc(t('noItems'))}</p><p class="small">${esc(t('noItemsSub'))}</p></div>`;
  return `<div class="stack">
    <div><h1 class="h1">${esc(t('h1a'))} <em>${esc(t('h1b'))}</em></h1><p class="lead">${esc(t('sub1'))}</p></div>
    ${hero}
    <p class="small muted" style="margin-top:8px;padding:0 4px">${esc(t('tipPhoto'))}</p>
    ${status}
    <div><p class="small muted" style="font-weight:600;margin-bottom:8px">${esc(t('tryT'))}</p>
      <div class="demos"><button type="button" class="btn out" data-act="demo" data-d="rest">${ic('fork', 18)} ${esc(t('demoRest'))}</button><button type="button" class="btn out" data-act="demo" data-d="shop">${ic('basket', 18)} ${esc(t('demoShop'))}</button>
      <button type="button" class="btn out full" data-act="testphoto" ${loading ? 'disabled' : ''}>${ic('camera', 18)} ${esc(t('demoPhoto'))}</button></div></div>
    <div class="card"><div class="ihead">${ic('receipt')}<h3>${esc(t('itemsT'))}</h3><span class="mono" id="sum" style="font-weight:600;white-space:nowrap">${fmt(sum)}</span></div>
      <div class="meta"><input class="inp" style="font-weight:600" data-f="store" value="${esc(r.store)}" placeholder="${esc(t('storePh'))}" aria-label="${esc(t('storePh'))}">
        <input class="inp dt" type="date" data-f="date" value="${esc(r.date)}" aria-label="${esc(t('date'))}">
        <select class="inp" data-f="currency" aria-label="${esc(t('currency'))}">${CURRENCIES.map(c => `<option ${c === cur ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div id="chk">${exp != null && r.items.length ? `<p class="small" style="margin-bottom:12px;border-radius:12px;padding:8px 12px;background:${mismatch ? 'color-mix(in srgb,var(--warn) 14%,transparent)' : 'color-mix(in srgb,var(--ok) 12%,transparent)'}">${esc(mismatch ? t('mismatch', { a: fmt(sum), b: fmt(exp) }) : t('match'))}${mismatch && exp > sum ? `<br><button type="button" class="linkb" data-act="addmissing" data-c="${exp - sum}">${ic('plus', 16)} ${esc(t('addMissing', { x: fmt(exp - sum) }))}</button>` : ''}</p>` : ''}</div>
      ${list}
      <button type="button" class="btn ghost w" style="margin-top:12px" data-act="additem">${ic('plus', 18)} ${esc(t('addItem'))}</button>
      ${r.items.some(i => i.raw) ? `<p class="tiny muted" style="margin-top:10px;display:flex;gap:6px;align-items:center">${ic('book', 14)} ${esc(t('learnedNote'))}</p>` : ''}
    </div>
    ${banner()}</div>`;
}
const isFlag = i => (i.missing && !i.total) || (i.raw && !i.via && i.conf != null && i.conf < 70);
function itemRow(i) {
  const cur = S.receipt.currency;
  return `<li class="it ${isFlag(i) ? 'flag' : ''}" data-id="${i.id}">
    <div class="row" style="gap:4px"><input class="nm" data-i="name" value="${esc(i.name)}" placeholder="${esc(t('itemName'))}" aria-label="${esc(t('itemName'))}">
      ${i.via ? `<span class="tag" title="${esc(i.raw || '')}">${ic('book', 12)} ${esc(t('fromDict'))}</span>` : isFlag(i) ? `<span class="tag q">?</span>` : ''}
      <button type="button" class="ib" data-act="delitem" aria-label="${esc(t('remove'))}" style="color:var(--mute)">${ic('trash', 18)}</button></div>
    <div class="g"><input class="inp num" inputmode="decimal" data-i="qty" value="${esc(fmtNum(i.qty))}" placeholder="1" aria-label="${esc(t('qty'))}">
      <input class="inp num" inputmode="decimal" data-i="unit" value="${esc(fmtNum(i.unit))}" placeholder="0" aria-label="${esc(t('unit'))}">
      <select class="inp" data-i="cat" aria-label="${esc(t('cat'))}">${CAT_ORDER.map(c => `<option value="${c}" ${c === i.cat ? 'selected' : ''}>${esc(t(c))}</option>`).join('')}</select></div>
    <div class="eq">${esc(fmtNum(i.qty) || '0')} × ${fmt(RZ.cents(i.unit), cur)} = <b data-total>${fmt(RZ.cents(i.total), cur)}</b></div></li>`;
}
function ill(kind) {
  if (kind === 'people') return `<svg class="ill" width="120" height="74" viewBox="0 0 120 74" aria-hidden="true"><circle cx="38" cy="30" r="16" fill="#7c5cff" opacity=".85"/><circle cx="62" cy="26" r="18" fill="#ff5a36"/><circle cx="86" cy="32" r="14" fill="#10b26c" opacity=".85"/><rect x="18" y="56" width="84" height="6" rx="3" fill="currentColor" opacity=".15"/></svg>`;
  return `<svg class="ill" width="120" height="84" viewBox="0 0 120 84" aria-hidden="true"><path d="M34 6h52v70l-6.5-4-6.5 4-6.5-4-6.5 4-6.5-4-6.5 4-6.5-4L34 76z" fill="var(--paper)" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/><path d="M44 22h32M44 32h24M44 42h28" stroke="currentColor" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/><path d="M18 52h84" stroke="#ff5a36" stroke-width="2.5" stroke-dasharray="5 5"/><text x="8" y="58" font-size="16" fill="#ff5a36">✂</text></svg>`;
}

// ----- step 2: people -----
function step2() {
  if (!friends) friends = [t('me')];
  const avail = friends.filter(f => !S.people.some(p => p.name.toLowerCase() === f.toLowerCase()));
  const isFav = n => friends.some(f => f.toLowerCase() === n.toLowerCase());
  return `<div class="stack"><div><h1 class="h1">${esc(t('h2'))}</h1><p class="lead">${esc(t('sub2'))}</p></div>
    <div class="card"><form class="row" data-form="person"><input class="inp grow" style="height:48px;border-radius:16px;padding:0 16px;font-weight:600" id="pname" placeholder="${esc(t('namePh'))}" aria-label="${esc(t('namePh'))}" enterkeyhint="done" maxlength="20" autocomplete="off">
      <button class="btn pri" type="submit">${ic('userplus', 18)} ${esc(t('add'))}</button></form>
      ${avail.length ? `<div style="margin-top:16px"><p class="tiny muted" style="font-weight:600;margin-bottom:8px;font-size:13px">${esc(t('frequent'))}</p><div class="pills">${avail.map(f => `<span class="pill pop"><button type="button" data-act="addfriend" data-n="${esc(f)}">${ic('plus', 15)} ${esc(f)}</button><button type="button" data-act="unfav" data-n="${esc(f)}" aria-label="${esc(t('unfav'))}">${ic('x', 14)}</button></span>`).join('')}</div></div>` : ''}
    </div>
    ${S.people.length ? `<ul class="plist">${S.people.map(p => `<li class="rise">${avatar(p, 44)}<span class="grow" style="font-weight:700;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.name)}</span>
      <button type="button" class="ib" data-act="fav" data-n="${esc(p.name)}" aria-label="${esc(isFav(p.name) ? t('unfav') : t('fav'))}" style="color:${isFav(p.name) ? '#e0a800' : 'var(--mute)'}">${ic('star', 20, isFav(p.name) ? 'fill' : '')}</button>
      <button type="button" class="ib" data-act="delperson" data-id="${p.id}" aria-label="${esc(t('removeP', { n: p.name }))}" style="color:var(--mute)">${ic('x', 18)}</button></li>`).join('')}</ul>` :
      `<div class="empty">${ill('people')}<p style="font-weight:600">${esc(t('empty2'))}</p><p class="small">${esc(t('empty2s'))}</p></div>`}
    ${S.people.length === 1 ? `<p class="small muted" style="text-align:center">${esc(t('needOne'))}</p>` : ''}</div>`;
}

// ----- step 3: split -----
function step3() {
  const r = S.receipt, Rr = R(), cur = r.currency;
  const groups = CAT_ORDER.map(k => ({ k, items: r.items.filter(i => i.cat === k) })).filter(g => g.items.length);
  const bub = html => `<div class="bub rise"><span class="who">${ic('scissors', 17)}</span><div class="say">${html}</div></div>`;
  const allDone = Rr.count > 0 && Rr.assignedN === Rr.count;
  const q = g => {
    if (g.k === 'skupno') { const names = g.items.slice(0, 4).map(i => '<b>' + esc(i.name) + '</b>').join(', ') + (g.items.length > 4 ? ' …' : ''); return t('qShared', { list: names }) + `<div style="margin-top:12px"><button type="button" class="btn pri sm" data-act="allcat" data-k="skupno">${ic('users', 17)} ${esc(t('yesAll'))}</button></div>`; }
    return esc(t(g.k === 'hrana' ? 'qFood' : g.k === 'pijaca' ? 'qDrink' : 'qShop'));
  };
  return `<div class="stack"><h1 class="h1">${esc(t('h3'))}</h1>
    ${bub(esc(t('intro3', { store: '\u0001' + (r.store || t('receipt')) + '\u0002', n: r.items.length, items: plural(r.items.length, true), sum: '\u0001' + fmt(Rr.totalC) + '\u0002' })).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>'))}
    ${groups.map(g => `<div class="grp">${bub(q(g))}${g.items.map(itemCard).join('')}</div>`).join('')}
    ${allDone ? bub(`${esc(t('tipQ'))}<div class="row" style="flex-wrap:wrap;margin-top:12px">${[0, 5, 10, 15].map(p => `<button type="button" class="tipb ${S.tip.mode === 'pct' && S.tip.pct === p ? 'on' : ''}" data-act="tip" data-p="${p}" aria-pressed="${S.tip.mode === 'pct' && S.tip.pct === p}">${p} %</button>`).join('')}<button type="button" class="tipb ${S.tip.mode === 'amt' ? 'on' : ''}" data-act="tip" data-p="amt">${esc(t('custom'))}</button></div>
      ${S.tip.mode === 'amt' ? `<label class="row" style="margin-top:12px"><span class="small">${esc(t('amount'))}</span><input class="inp num" style="width:112px;text-align:right;font-family:'IBM Plex Mono',monospace" inputmode="decimal" data-f="tipamt" value="${esc(fmtNum(S.tip.amount))}" placeholder="0" aria-label="${esc(t('tip'))}"><span>${esc(cur)}</span></label>` : ''}
      ${Rr.tipC > 0 ? `<p class="small muted" style="margin-top:8px">${esc(t('tipShow', { x: fmt(Rr.tipC) }))}</p>` : ''}`) : ''}</div>`;
}
function itemCard(it) {
  const who = (S.assign[it.id] || []).filter(id => S.people.some(p => p.id === id)), n = who.length, cur = S.receipt.currency;
  const share = n ? RZ.evenSplit(RZ.cents(it.total), n)[0] : 0, all = n === S.people.length;
  const names = S.people.filter(p => who.includes(p.id)).map(p => p.name);
  const sub = !n ? t('unassigned') : n === 1 ? names[0] + ' · ' + fmt(RZ.cents(it.total), cur) : all ? t('allEq', { x: fmt(share, cur) }) : names.join(', ') + ' · ' + t('each', { x: fmt(share, cur) });
  const pieces = it.qty > 1 && Math.abs(it.qty - Math.round(it.qty)) < 1e-9 && it.qty <= 24;
  return `<div class="icard ${n ? '' : 'open'}" data-id="${it.id}"><div class="t"><div class="grow"><p>${pieces ? Math.round(it.qty) + '× ' : ''}${esc(it.name)}</p><p class="s">${esc(sub)}</p></div><span class="mono" style="font-weight:600;white-space:nowrap">${fmt(RZ.cents(it.total), cur)}</span></div>
    <div class="picks">${S.people.map(p => `<button type="button" class="pick ${who.includes(p.id) ? 'on' : ''}" data-act="assign" data-p="${p.id}" aria-pressed="${who.includes(p.id)}" aria-label="${esc(t(who.includes(p.id) ? 'unassign' : 'assign', { n: p.name }))}">${avatar(p, 40, who.includes(p.id))}<span class="n">${esc(p.name)}</span></button>`).join('')}
      <button type="button" class="pick ${all ? 'on' : ''}" data-act="assignall" aria-pressed="${all}"><span class="allc ${all ? 'on' : ''}">${ic('users', 18)}</span><span class="n">${esc(t('all'))}</span></button></div>
    ${pieces ? `<button type="button" class="linkb" data-act="pieces">${ic('split', 16)} ${esc(t('split', { q: Math.round(it.qty), u: fmt(RZ.cents(it.unit), cur) }))}</button>` : ''}</div>`;
}

// ----- step 4: slips -----
function payer() { return S.people.find(p => p.id === S.payerId) || null; }
function step4() {
  const Rr = R(), P = payer(), totalAll = S.people.reduce((a, p) => a + Rr.per[p.id].total, 0);
  const others = P ? S.people.filter(p => p.id !== P.id).reduce((a, p) => a + Rr.per[p.id].total, 0) : 0;
  const ibanOk = !pay.iban || RZ.ibanValid(pay.iban);
  return `<div class="stack"><div><h1 class="h1">${esc(t('h4'))}</h1><p class="lead">${esc(t('sub4', { sum: fmt(totalAll) }))}</p></div>
    <div><div class="snap" id="snap" role="region" aria-label="${esc(t('s4'))}">${S.people.map((p, i) => slip(p, Rr.per[p.id], P, others, i)).join('')}</div>
      ${S.people.length > 1 ? `<div class="dots"><button type="button" class="round" data-act="slip" data-d="-1" aria-label="${esc(t('prevS'))}">${ic('left')}</button><div id="dots">${S.people.map((p, i) => `<i data-c="${COLORS[p.c % COLORS.length][0]}"></i>`).join('')}</div><button type="button" class="round" data-act="slip" data-d="1" aria-label="${esc(t('nextS'))}">${ic('right')}</button></div>` : ''}</div>
    <button type="button" class="btn cut w" data-act="summary">${ic('copy', 18)} ${esc(t('sumCopy'))}</button>
    <div class="card"><h3 style="font-size:18px;font-weight:800;display:flex;gap:8px;align-items:center">${ic('bank')} ${esc(t('payT'))}</h3><p class="small muted" style="margin-top:4px">${esc(t('paySub'))}</p>
      <div class="picks">${S.people.map(p => `<button type="button" class="pick ${S.payerId === p.id ? 'on' : ''}" data-act="payer" data-p="${p.id}" aria-pressed="${S.payerId === p.id}" aria-label="${esc(t('paidBy', { n: p.name }))}">${avatar(p, 40, S.payerId === p.id)}<span class="n">${esc(p.name)}</span></button>`).join('')}</div>
      ${P ? `<div style="display:grid;gap:12px;margin-top:12px">
        <label><span class="lbl">${esc(t('payee'))}</span><input class="inp" data-f="payname" value="${esc(pay.name)}" placeholder="${esc(P.name)}" autocomplete="name" maxlength="70"></label>
        <label><span class="lbl">${esc(t('iban'))}</span><input class="inp mono" data-f="iban" value="${esc(pay.iban)}" placeholder="SI56 0000 0000 0000 000" autocomplete="off" spellcheck="false"><span id="ibanmsg" class="tiny" style="color:var(--cut-ink);display:${ibanOk ? 'none' : 'block'};margin-top:4px">${esc(t('ibanBad'))}</span></label>
        <label><span class="lbl">${esc(t('flik'))}</span><input class="inp mono" type="tel" inputmode="tel" data-f="flik" value="${esc(pay.flik)}" placeholder="041 123 456" maxlength="20"></label>
        <p class="small muted">${esc(t('payLocal'))}${META[lang].siRef ? ` ${esc(t('ref'))}: <span class="mono">${esc(RZ.siRef(S.receipt.date))}</span>` : ''}</p></div>` : ''}
    </div>${banner()}</div>`;
}
function remit(p) { return (APP + ': ' + (S.receipt.store || t('receipt')) + ' ' + fmtDate(S.receipt.date) + ' - ' + p.name).slice(0, 140); }
function epcFor(p, d) { const P = payer(); if (!P || P.id === p.id) return null; return RZ.epcPayload({ name: pay.name || '', iban: pay.iban, amountC: d.total, currency: S.receipt.currency, text: remit(p) }); }
function qrMatrix(text) { try { const q = window.qrcode(0, 'M'); q.addData(text, 'Byte'); q.make(); const n = q.getModuleCount(), m = []; for (let r = 0; r < n; r++) { m.push([]); for (let c = 0; c < n; c++) m[r].push(q.isDark(r, c)); } return m; } catch (e) { return null; } }
function qrSvg(text) { const m = qrMatrix(text); if (!m) return ''; const n = m.length; let d = ''; m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c} ${r}h1v1h-1z`; })); return `<svg class="qr" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="QR"><path d="${d}" fill="#111214"/></svg>`; }
function slip(p, d, P, others, idx) {
  const c = COLORS[p.c % COLORS.length], cur = S.receipt.currency, epc = epcFor(p, d);
  const lines = d.lines.length ? d.lines.map(l => `<li><div class="ln"><span>${l.qty > 1 && l.n === 1 && Math.abs(l.qty - Math.round(l.qty)) < 1e-9 ? Math.round(l.qty) + '× ' : ''}${esc(l.name)}</span><span style="font-weight:600;white-space:nowrap">${fmt(l.c, cur)}</span></div>${l.n > 1 ? `<div class="tiny muted mono" style="padding-left:12px">${l.all ? esc(t('allSame')) + ' · ' : ''}${esc(t('partOf', { n: l.n, x: fmt(l.full, cur) }))}</div>` : ''}</li>`).join('') : `<li class="muted mono small">${esc(t('noLines'))}</li>`;
  const amt = (d.total / 100).toFixed(2).replace('.', lang === 'en' ? '.' : ',');
  let payBox = '';
  if (P) payBox = `<div class="dash"></div>` + (P.id === p.id ? `<p class="small" style="padding:0 20px;text-align:center">${esc(t('paidYou', { x: fmt(others, cur) }))}</p>` :
    `<div style="padding:0 20px;display:grid;gap:6px"><p class="small" style="font-weight:700">${esc(t('payTo', { n: pay.name || P.name }))}</p>
      ${epc ? `${qrSvg(epc)}<p class="tiny muted" style="text-align:center">${esc(t('qrHint'))}</p>` : `<p class="tiny muted">${esc(t('qrNeed'))}</p>`}
      ${pay.iban ? `<button type="button" class="cp" data-act="copy" data-v="${esc(pay.iban.replace(/\s/g, ''))}" data-l="IBAN">${ic('bank', 16)}<span>${esc(pay.iban)}</span>${ic('copy', 15)}</button>` : ''}
      ${pay.flik ? `<button type="button" class="cp" data-act="copy" data-v="${esc(pay.flik.replace(/\s/g, ''))}" data-l="${esc(t('flik'))}">${ic('phone', 16)}<span>${esc(pay.flik)}</span>${ic('copy', 15)}</button>` : ''}
      <div style="display:grid;grid-template-columns:${META[lang].siRef ? '1fr 1fr' : '1fr'};gap:6px"><button type="button" class="cp" data-act="copy" data-v="${esc(amt)}" data-l="${esc(t('amount'))}">${ic('copy', 14)}<span>${esc(amt)}</span></button>${META[lang].siRef ? `<button type="button" class="cp" data-act="copy" data-v="${esc(RZ.siRef(S.receipt.date))}" data-l="${esc(t('ref'))}">${ic('copy', 14)}<span>${esc(RZ.siRef(S.receipt.date))}</span></button>` : ''}</div></div>`);
  return `<div class="slip rise" style="animation-delay:${idx * 90}ms" data-pid="${p.id}"><div class="shadowed"><div class="paper">
    <div class="top" style="background:linear-gradient(90deg,${c[0]},${c[1]})"></div>
    <div style="padding:16px 20px 0;text-align:center"><p style="font-weight:800;font-size:19px;text-transform:uppercase;letter-spacing:-.025em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(S.receipt.store || t('receipt'))}</p><p class="mono small muted">${esc(fmtDate(S.receipt.date))}</p></div>
    <div class="dash"></div><div class="row" style="padding:0 20px;gap:12px">${avatar(p, 38)}<p style="font-weight:800;font-size:22px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.name)}</p></div>
    <div class="dash"></div><ul style="list-style:none;padding:0 20px;display:grid;gap:6px">${lines}</ul>
    <div class="dash"></div><div class="mono small muted" style="padding:0 20px;display:grid;gap:4px"><div class="row" style="justify-content:space-between"><span>${esc(t('subtotal'))}</span><span>${fmt(d.sub, cur)}</span></div>${d.tip > 0 ? `<div class="row" style="justify-content:space-between"><span>${esc(t('tip'))}${S.tip.mode === 'pct' ? ' ' + S.tip.pct + ' %' : ''}</span><span>${fmt(d.tip, cur)}</span></div>` : ''}</div>
    <div style="padding:16px 20px 0;text-align:center"><p class="mono tiny muted">${esc(t('toPay'))}</p><p class="big">${fmt(d.total, cur)}</p></div>
    ${payBox}<p class="mono muted" style="margin-top:16px;text-align:center;font-size:11px">${APP_SLUG} ✂</p></div></div>
    <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" class="btn pri sm" data-act="png" data-pid="${p.id}">${ic('image', 17)} ${esc(t('image'))}</button><button type="button" class="btn ghost sm" data-act="copytext" data-pid="${p.id}">${ic('copy', 17)} ${esc(t('copy'))}</button></div></div>`;
}

// ----- bottom bar -----
function bottom() {
  const r = ready(), Rr = S.step === 3 ? R() : null;
  let prog = '';
  if (Rr) { const pct = Rr.totalC ? 100 * (Rr.totalC - Rr.leftC) / Rr.totalC : 0; prog = `<div style="margin-bottom:10px" aria-live="polite"><div class="row small" style="justify-content:space-between;font-weight:600"><span>${esc(t('progress', { a: Rr.assignedN, b: Rr.count }))}</span><span class="mono" style="white-space:nowrap;color:${Rr.leftC ? 'var(--cut-ink)' : 'var(--ok-ink)'}">${esc(Rr.leftC ? t('left', { x: fmt(Rr.leftC) }) : t('allDone'))}</span></div><div class="prog"><i style="width:${pct}%;background:${Rr.leftC ? 'var(--cut)' : 'var(--ok)'}"></i></div></div>`; }
  const back = S.step > 1 && S.step < 4 ? `<button type="button" class="btn ghost" style="width:56px;padding:0" data-act="go" data-n="${S.step - 1}" aria-label="${esc(t('back'))}">${ic('left')}</button>` : '';
  let main = '';
  if (S.step === 1) main = `<button type="button" class="btn pri grow" style="font-size:16px" data-act="go" data-n="2" ${r[1] ? '' : 'disabled'}>${esc(t('next1'))} ${ic('right', 18)}</button>`;
  if (S.step === 2) main = `<button type="button" class="btn pri grow" style="font-size:16px" data-act="go" data-n="3" ${r[2] ? '' : 'disabled'}>${esc(t('next2'))} ${ic('right', 18)}</button>`;
  if (S.step === 3) main = `<button type="button" class="btn cut grow" style="font-size:17px" data-act="go" data-n="4" ${r[3] ? '' : 'disabled'}>${esc(t('cut'))}</button>`;
  if (S.step === 4) main = `<button type="button" class="btn ghost grow" data-act="go" data-n="3">${ic('pencil', 17)} ${esc(t('edit'))}</button><button type="button" class="btn pri grow" data-act="reset">${ic('plus', 17)} ${esc(t('newBill'))}</button>`;
  return prog + `<div class="row">${back}${main}</div>`;
}
const cutOverlay = () => `<div class="cutov" aria-live="polite"><div class="r"><div class="shadowed"><div class="half a">${esc((S.receipt.store || 'CUTRECEIPT').toUpperCase().slice(0, 22))}<br>${S.receipt.items.slice(0, 2).map(i => esc(i.name.slice(0, 14)) + ' … ' + fmt(RZ.cents(i.total))).join('<br>')}</div></div><div class="line"><span class="sc">✂</span></div><div class="shadowed"><div class="half b">${S.receipt.items.slice(2, 4).map(i => esc(i.name.slice(0, 14)) + ' … ' + fmt(RZ.cents(i.total))).join('<br>')}<br>${esc(t('total').toUpperCase())} … ${fmt(R().totalC)}</div></div><p style="text-align:center;font-weight:800;margin-top:48px;font-size:18px">${esc(t('cutting'))}</p></div></div>`;

// ----- modals -----
function modalHtml() {
  const head = title => `<div class="row"><h2>${esc(title)}</h2><button type="button" class="ib" style="background:var(--soft)" data-act="close" aria-label="${esc(t('close'))}">${ic('x')}</button></div>`;
  let body = '';
  if (modal.type === 'lang' || modal.type === 'settings') {
    const langs = `<div class="langs">${LANGS.map(l => `<button type="button" class="${l === lang ? 'on' : ''}" data-act="setlang" data-l="${l}">${esc(T[l].langName)}</button>`).join('')}</div>`;
    body = modal.type === 'lang' ? head(t('lang')) + langs :
      head(t('settingsT')) + `<p class="lbl" style="margin-top:16px;display:flex;gap:6px;align-items:center">${ic('globe', 15)} ${esc(t('lang'))}</p>${langs}
      <div style="margin-top:20px"><p style="font-weight:700;display:flex;gap:8px;align-items:center">${ic('book', 18)} ${esc(t('dictT'))}</p><p class="small muted" style="margin-top:4px">${esc(t('dictSub'))}</p>
      <div class="row" style="margin-top:10px"><span class="small grow mono">${esc(t('dictN', { n: Object.keys(learned).length }))}</span><button type="button" class="btn ghost sm" data-act="clearDict" ${Object.keys(learned).length ? '' : 'disabled'}>${esc(t('dictClear'))}</button></div></div>
      <button type="button" class="btn w" style="margin-top:20px;color:var(--mute);font-size:14px;min-height:44px" data-act="reset">${esc(t('reset'))}</button><p class="tiny muted" style="text-align:center;margin-top:4px">${esc(APP + ' v' + VERSION)}</p>`;
  }
  if (modal.type === 'img') body = head(t('imgT')) + `<div class="imgbox" style="margin-top:12px">${modal.url ? `<img src="${modal.url}" alt="${esc(t('imgT'))}">` : `<p class="muted" style="padding:32px;text-align:center">${esc(t('preparing'))}</p>`}</div><p class="small muted" style="margin-top:10px">${esc(t('imgHelp'))}</p>
    ${modal.url ? `<div class="row" style="margin-top:12px"><a class="btn pri grow" href="${modal.url}" download="${esc(modal.file)}" style="text-decoration:none">${ic('download', 17)} ${esc(t('download'))}</a>${canShareFiles() ? `<button type="button" class="btn ghost grow" data-act="sharepng">${ic('share', 17)} ${esc(t('share'))}</button>` : ''}</div>` : ''}`;
  return `<div class="ov" data-act="close"><div class="sheet rise" role="dialog" aria-modal="true" data-stop>${body}</div></div>`;
}
const framed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
function canShareFiles() { try { return !framed && !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] }); } catch (e) { return false; } }

function toast(msg) { const el = $('#toast'); if (!el) return; el.innerHTML = `<div class="toast pop" role="status">${esc(msg)}</div>`; clearTimeout(toastTimer); toastTimer = setTimeout(() => { const e = $('#toast'); if (e) e.innerHTML = ''; }, 2800); }
async function copyText(s) { try { await navigator.clipboard.writeText(s); return true; } catch (e) { } try { const ta = document.createElement('textarea'); ta.value = s; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; } }

// ---------- actions ----------
function go(n) {
  n = +n; if (!canGo(n)) return;
  view = 'app';
  if (n > 1 && !S.receipt.store.trim()) S.receipt.store = t('receipt');
  if (n >= 3 && !S.payerId && S.people[0]) S.payerId = S.people[0].id;
  if (n === 4 && S.step !== 4) { cutting = true; setTimeout(() => { cutting = false; render(); }, 1550); }
  S.step = n; slipIdx = 0; save(); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
}
function nextColor() { const used = new Set(S.people.map(p => p.c)); for (let i = 0; i < COLORS.length; i++) if (!used.has(i)) return i; return S.people.length % COLORS.length; }
function addPerson(name) {
  name = String(name || '').trim().slice(0, 20); if (!name) return;
  if (S.people.some(p => p.name.toLowerCase() === name.toLowerCase())) { toast(t('already', { n: name })); return; }
  S.people.push({ id: RZ.uid(), name, c: nextColor() }); save(); render();
  const i = $('#pname'); if (i) i.focus();
}
function toggleFav(name) { const has = friends.some(f => f.toLowerCase() === name.toLowerCase()); friends = has ? friends.filter(f => f.toLowerCase() !== name.toLowerCase()) : [...friends, name]; LS.set('rz2_friends', friends); render(); }
function loadDemo(kind) {
  const d = (DEMO[lang] || DEMO.sl)[kind];
  S.receipt = { store: d[0], date: today(), currency: 'EUR', expected: null, items: d[1].map(([n, q, u, c]) => ({ id: RZ.uid(), name: n, raw: null, qty: q, unit: u, total: Math.round(q * u * 100) / 100, cat: c, conf: 100, via: null })) };
  S.assign = {}; S.tip = { mode: 'pct', pct: 0, amount: 0 }; scan = { status: 'idle' };
  if (S.people.length < 2) { const names = { sl: ['Jaz', 'Ana', 'Marko', 'Luka'], en: ['Me', 'Anna', 'Mark', 'Luke'], hr: ['Ja', 'Ana', 'Marko', 'Luka'], de: ['Ich', 'Anna', 'Max', 'Lukas'], it: ['Io', 'Giulia', 'Marco', 'Luca'], es: ['Yo', 'Lucía', 'Pablo', 'Sara'], fr: ['Moi', 'Léa', 'Hugo', 'Chloé'] }[lang]; S.people = names.slice(0, kind === 'rest' ? 4 : 3).map((n, i) => ({ id: RZ.uid(), name: n, c: i })); }
  save(); render(); toast(t('demoLoaded'));
}
function splitPieces(id) {
  const k = S.receipt.items.findIndex(i => i.id === id); if (k < 0) return;
  S.receipt.items.splice(k, 1, ...RZ.splitPieces(S.receipt.items[k])); delete S.assign[id]; save(); render();
}
function resetAll() { S = fresh(); scan = { status: 'idle' }; modal = null; save(); render(); window.scrollTo({ top: 0 }); }
function learn(it) {
  if (!it.raw) return;
  const key = RZ.normName(it.raw); if (!key || key.length < 3) return;
  const cur = learned[key];
  learned[key] = { n: String(it.name).trim().slice(0, 60), c: it.cat, k: (cur && cur.k || 0) + 1 };
  const keys = Object.keys(learned); if (keys.length > 800) delete learned[keys[0]];
  LS.set('rz2_dict', learned);
}

// ---------- OCR ----------
let tw = null, twKey = null, progCb = null;
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); }); }
async function getWorker() {
  const o = META[lang].ocr, langs = o === 'eng' ? ['eng'] : [o, 'eng'], key = langs.join('+');
  if (tw && twKey === key) return tw;
  if (tw) { try { await tw.terminate(); } catch (e) { } tw = null; }
  if (!window.Tesseract) await loadScript('vendor/tesseract.min.js');
  for (const [i, l] of langs.entries()) await ensureLang(l, i, langs.length);
  const base = new URL('vendor/', location.href).href;
  scan.first = !LS.get('rz2_ocr_ready', false);
  tw = await Tesseract.createWorker(langs, 1, { workerPath: base + 'worker.min.js', corePath: base + 'core/', langPath: base + 'lang', gzip: true, workerBlobURL: false, logger: m => progCb && progCb(m) });
  await tw.setParameters({ tessedit_pageseg_mode: String(window.__psm || '6'), preserve_interword_spaces: '1' });
  twKey = key; LS.set('rz2_ocr_ready', true); return tw;
}
// Language data goes into the same IndexedDB cache the OCR worker reads (idb-keyval: db 'keyval-store', store 'keyval', key './<lang>.traineddata').
// GitHub Pages serves the .gz files; hosts that cannot serve .gz get the same bytes from a base64 .js file.
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('keyval-store'); r.onupgradeneeded = () => r.result.createObjectStore('keyval'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbGet(k) { const db = await idb(); return new Promise((res, rej) => { const q = db.transaction('keyval', 'readonly').objectStore('keyval').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function idbSet(k, v) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('keyval', 'readwrite'); tx.objectStore('keyval').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); }
async function ensureLang(l, i, n) {
  const key = './' + l + '.traineddata';
  try { if (await idbGet(key)) return; } catch (e) { return; }
  scan.first = true; progCb && progCb({ status: 'loading language traineddata', progress: (i + 0.1) / n });
  let gz = null;
  try { const r = await fetch('vendor/lang/' + l + '.traineddata.gz'); if (r.ok) { const b = new Uint8Array(await r.arrayBuffer()); if (b[0] === 31 && b[1] === 139) gz = b; } } catch (e) { }
  if (!gz) {
    await loadScript('vendor/lang/' + l + '.traineddata.js');
    const s = window.RZ_LANGDATA[l], bin = atob(s);
    gz = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) gz[k] = bin.charCodeAt(k);
    delete window.RZ_LANGDATA[l];
  }
  progCb && progCb({ status: 'loading language traineddata', progress: (i + 0.6) / n });
  const raw = new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  await idbSet(key, raw);
}
function loadImage(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej({ kind: 'format' }); im.src = src; }); }
function preprocess(src) {
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
  let s = Math.min(1, 2200 / Math.max(w0, h0)); if (w0 * s < 1000) s = Math.min(2.5, 1000 / w0);
  const c = document.createElement('canvas'); c.width = Math.round(w0 * s); c.height = Math.round(h0 * s);
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, c.width, c.height);
  const img = x.getImageData(0, 0, c.width, c.height), d = img.data, hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) { const g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0; d[i] = g; hist[g]++; }
  const tot = d.length / 4; let lo = 0, hi = 255, acc = 0;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > tot * 0.02) { lo = i; break; } }
  acc = 0; for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > tot * 0.02) { hi = i; break; } }
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) { let g = (d[i] - lo) * 255 / span; g = g < 0 ? 0 : g > 255 ? 255 : g; d[i] = d[i + 1] = d[i + 2] = g; }
  x.putImageData(img, 0, 0); return c;
}
async function doScan(input) {
  let preview, src;
  try {
    if (input instanceof HTMLCanvasElement) { src = input; preview = input.toDataURL('image/jpeg', 0.7); }
    else { preview = URL.createObjectURL(input); src = await loadImage(preview); }
  } catch (e) { scan = { status: 'error', msg: t('errFormat') }; render(); return; }
  scan = { status: 'loading', preview, p: 2, msg: t('stLoad', { p: 0 }) }; render();
  const upd = () => { const h = document.querySelector('.hero'); if (!h) return; const p = h.querySelector('.txt p'); const b = h.querySelector('.pbar i'); if (p) p.textContent = scan.msg; if (b) b.style.width = Math.max(3, scan.p) + '%'; };
  progCb = m => {
    if (m.status === 'recognizing text') { scan.p = 30 + Math.round(m.progress * 70); scan.msg = t('stRead', { p: Math.round(m.progress * 100) }); }
    else if (typeof m.progress === 'number') { scan.p = Math.min(29, 2 + Math.round(m.progress * 27)); scan.msg = t('stLoad', { p: Math.round(m.progress * 100) }); }
    upd();
  };
  try {
    const w = await getWorker();
    const canvas = preprocess(src);
    const { data } = await w.recognize(canvas, {}, { text: true, blocks: true });
    let lines = [];
    (data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => lines.push({ text: l.text, conf: l.confidence }))));
    if (!lines.length) lines = String(data.text || '').split('\n').map(text => ({ text, conf: data.confidence || 60 }));
    window.__ocrLines = lines;
    const res = RZ.parseReceipt(lines, { learned, seedIdx });
    if (!res.items.length) { scan = { status: 'error', msg: t('errNone'), preview }; render(); return; }
    S.receipt = { store: res.store || S.receipt.store || '', date: res.date || today(), currency: S.receipt.currency || 'EUR', expected: res.expected, items: res.items };
    S.assign = {}; S.tip = { mode: 'pct', pct: 0, amount: 0 };
    scan = { status: 'done', preview }; save(); render();
    const el = $('#items'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  } catch (e) {
    console.error(e);
    scan = { status: 'error', msg: e && e.kind === 'format' ? t('errFormat') : t('errOcr'), preview }; render();
  }
}
// a photographed-looking test receipt drawn on canvas, so the whole reading pipeline can be tried without a real bill
function testReceipt() {
  const d = (DEMO[lang] || DEMO.sl).rest, dec = lang === 'en' ? '.' : ',', f = v => v.toFixed(2).replace('.', dec);
  const lines = [], W = 760;
  lines.push(['c', d[0].toUpperCase(), 34, 700]);
  lines.push(['c', 'Glavni trg 5', 22, 400]);
  lines.push(['c', fmtDate(today()).replace(/\s/g, '') + '  19:42', 22, 400]);
  lines.push(['r', '', 30]);
  let tot = 0;
  d[1].forEach(([n, q, u]) => { const s = Math.round(q * u * 100) / 100; tot += s; lines.push(['lr', (q > 1 ? q + ' x ' : '') + n, (q > 1 ? f(u) + '   ' : '') + f(s), 26, 500]); });
  lines.push(['r', '', 30]);
  lines.push(['lr', ({ sl: 'SKUPAJ EUR', hr: 'UKUPNO EUR', de: 'SUMME EUR', it: 'TOTALE EUR', es: 'TOTAL EUR', fr: 'TOTAL EUR', en: 'TOTAL EUR' })[lang], f(tot), 30, 700]);
  lines.push(['lr', ({ sl: 'DDV 22%', hr: 'PDV 25%', de: 'MwSt 19%', it: 'IVA 10%', es: 'IVA 10%', fr: 'TVA 10%', en: 'VAT 20%' })[lang], f(tot * 0.18), 22, 400]);
  const sz = l => (l[0] === 'lr' ? l[3] : l[2]) || 26, wt = l => (l[0] === 'lr' ? l[4] : l[3]) || 400;
  const H = 120 + lines.reduce((a, l) => a + sz(l) * 1.7, 0);
  const c = document.createElement('canvas'); c.width = W + 120; c.height = H + 120; const x = c.getContext('2d');
  x.fillStyle = '#8a8378'; x.fillRect(0, 0, c.width, c.height);
  x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-0.012); x.translate(-W / 2, -H / 2);
  x.fillStyle = '#fbf8f1'; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 24; x.fillRect(0, 0, W, H); x.shadowBlur = 0;
  let y = 70; x.fillStyle = '#26231f';
  lines.forEach(l => { const size = sz(l), w8 = wt(l); x.font = `${w8} ${size}px "IBM Plex Mono", "Courier New", monospace`;
    if (l[0] === 'c') { x.textAlign = 'center'; x.fillText(l[1], W / 2, y); }
    else if (l[0] === 'lr') { x.textAlign = 'left'; x.fillText(l[1], 40, y); x.textAlign = 'right'; x.fillText(l[2], W - 40, y); }
    else if (l[0] === 'r') { x.strokeStyle = '#9b958a'; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(40, y - size * 0.55); x.lineTo(W - 40, y - size * 0.55); x.stroke(); x.setLineDash([]); }
    y += size * 1.7; });
  x.restore();
  const g = x.getImageData(0, 0, c.width, c.height), p = g.data; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < p.length; i += 4) { const n = (rnd() - 0.5) * 26; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  x.putImageData(g, 0, 0); return c;
}

// ---------- slip image (PNG) ----------
async function slipPng(p) {
  try { await Promise.all(['400 19px "IBM Plex Mono"', '600 19px "IBM Plex Mono"', '800 52px Manrope', '700 28px Manrope'].map(f => document.fonts.load(f))); } catch (e) { }
  const Rr = R(), d = Rr.per[p.id], P = payer(), cur = S.receipt.currency, col = COLORS[p.c % COLORS.length], epc = epcFor(p, d), qm = epc ? qrMatrix(epc) : null;
  const others = P ? S.people.filter(q => q.id !== P.id).reduce((a, q) => a + Rr.per[q.id].total, 0) : 0;
  const Wd = 640, pad = 28, inner = Wd - 2 * pad, tooth = 12, L0 = pad + 38, R0 = Wd - pad - 38, ink = '#16171a', mute = '#7a7c83';
  const meas = document.createElement('canvas').getContext('2d');
  const fit = (s, w, font) => { meas.font = font; if (meas.measureText(s).width <= w) return s; while (s.length > 1 && meas.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; };
  const mono = (w, s) => `${w} ${s}px "IBM Plex Mono", monospace`, sans = (w, s) => `${w} ${s}px Manrope, sans-serif`;
  const ops = []; let y = pad + tooth + 18 + 46;
  const text = (s, x, yy, font, color, align = 'left') => ops.push(c => { c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, yy); });
  const rule = yy => ops.push(c => { c.strokeStyle = '#d9d6cf'; c.lineWidth = 2; c.setLineDash([7, 7]); c.beginPath(); c.moveTo(L0, yy); c.lineTo(R0, yy); c.stroke(); c.setLineDash([]); });
  text(fit((S.receipt.store || t('receipt')).toUpperCase(), R0 - L0, sans(800, 26)), Wd / 2, y, sans(800, 26), ink, 'center'); y += 30;
  text(fmtDate(S.receipt.date), Wd / 2, y, mono(400, 17), mute, 'center'); y += 30; rule(y); y += 52;
  const ay = y; ops.push(c => { const g = c.createLinearGradient(L0, ay - 34, L0 + 44, ay + 10); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); c.fillStyle = g; c.beginPath(); c.arc(L0 + 22, ay - 12, 22, 0, 7); c.fill(); c.font = sans(800, 20); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(p.name.slice(0, 1).toUpperCase(), L0 + 22, ay - 5); });
  text(fit(p.name, R0 - L0 - 60, sans(700, 28)), L0 + 58, y - 2, sans(700, 28), ink); y += 34; rule(y); y += 40;
  d.lines.forEach(l => { const nm = (l.qty > 1 && l.n === 1 && Math.abs(l.qty - Math.round(l.qty)) < 1e-9 ? Math.round(l.qty) + '× ' : '') + l.name; text(fit(nm, R0 - L0 - 150, mono(500, 19)), L0, y, mono(500, 19), ink); text(fmt(l.c, cur), R0, y, mono(600, 19), ink, 'right'); y += 26; if (l.n > 1) { text((l.all ? t('allSame') + ' · ' : '') + t('partOf', { n: l.n, x: fmt(l.full, cur) }), L0 + 18, y, mono(400, 15), mute); y += 26; } else y += 6; });
  y += 4; rule(y); y += 36;
  text(t('subtotal'), L0, y, mono(400, 18), mute); text(fmt(d.sub, cur), R0, y, mono(500, 18), ink, 'right'); y += 30;
  if (d.tip) { text(t('tip') + (S.tip.mode === 'pct' ? ' ' + S.tip.pct + ' %' : ''), L0, y, mono(400, 18), mute); text(fmt(d.tip, cur), R0, y, mono(500, 18), ink, 'right'); y += 30; }
  y += 8; text(t('toPay'), Wd / 2, y, mono(600, 16), mute, 'center'); y += 58; text(fmt(d.total, cur), Wd / 2, y, sans(800, 54), ink, 'center'); y += 34;
  if (P) {
    rule(y); y += 40;
    if (P.id === p.id) { text(fit(t('paidYou', { x: fmt(others, cur) }), R0 - L0, mono(500, 17)), Wd / 2, y, mono(500, 17), ink, 'center'); y += 30; }
    else {
      text(fit(t('payTo', { n: pay.name || P.name }), R0 - L0, mono(600, 17)), L0, y, mono(600, 17), ink); y += 20;
      if (qm) { const n = qm.length, cell = Math.floor(220 / n), size = cell * n, qx = (Wd - size) / 2, qy = y + 10; ops.push(c => { c.fillStyle = '#fff'; c.fillRect(qx - 12, qy - 12, size + 24, size + 24); c.fillStyle = ink; qm.forEach((row, r) => row.forEach((on, k) => { if (on) c.fillRect(qx + k * cell, qy + r * cell, cell, cell); })); }); y += size + 40; text(t('qrHint'), Wd / 2, y, mono(400, 14), mute, 'center'); y += 30; }
      else y += 10;
      if (pay.iban) { text('IBAN', L0, y, mono(400, 16), mute); text(fit(pay.iban, R0 - L0 - 80, mono(500, 16)), R0, y, mono(500, 16), ink, 'right'); y += 26; }
      if (pay.flik) { text(META[lang].flik ? 'Flik' : 'Tel', L0, y, mono(400, 16), mute); text(pay.flik, R0, y, mono(500, 16), ink, 'right'); y += 26; }
      if (META[lang].siRef) { text(t('ref'), L0, y, mono(400, 16), mute); text(RZ.siRef(S.receipt.date), R0, y, mono(500, 16), ink, 'right'); y += 26; }
    }
  }
  y += 18; text(APP_SLUG + ' ✂', Wd / 2, y, mono(500, 15), mute, 'center');
  const Ht = y + 30 + tooth + pad, cv = document.createElement('canvas'), k = 2; cv.width = Wd * k; cv.height = Ht * k;
  const c = cv.getContext('2d'); c.scale(k, k);
  const shape = () => { c.beginPath(); const n = Math.round(inner / 18), st = inner / n, top = pad, h = Ht - 2 * pad; c.moveTo(pad, top + tooth); for (let i = 0; i < n; i++) { c.lineTo(pad + i * st + st / 2, top); c.lineTo(pad + (i + 1) * st, top + tooth); } c.lineTo(pad + inner, top + h - tooth); for (let i = n; i > 0; i--) { c.lineTo(pad + (i - 1) * st + st / 2, top + h); c.lineTo(pad + (i - 1) * st, top + h - tooth); } c.closePath(); };
  c.save(); c.shadowColor = 'rgba(0,0,0,.18)'; c.shadowBlur = 24; c.shadowOffsetY = 8; shape(); c.fillStyle = '#fffdf8'; c.fill(); c.restore();
  c.save(); shape(); c.clip(); const g = c.createLinearGradient(pad, 0, pad + inner, 0); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); c.fillStyle = g; c.fillRect(pad, pad, inner, tooth + 18); c.restore();
  ops.forEach(o => o(c));
  return await new Promise(res => cv.toBlob(res, 'image/png'));
}
function personText(p) {
  const d = R().per[p.id], cur = S.receipt.currency, P = payer();
  const ls = d.lines.map(l => '• ' + (l.qty > 1 && l.n === 1 ? Math.round(l.qty) + '× ' : '') + l.name + (l.n > 1 ? ' (1/' + l.n + ')' : '') + ' – ' + fmt(l.c, cur)).join('\n');
  let s = '✂️ ' + (S.receipt.store || t('receipt')) + ' · ' + fmtDate(S.receipt.date) + '\n' + DOTS[p.c % DOTS.length] + ' ' + p.name + ': ' + fmt(d.total, cur) + '\n' + ls + (d.tip ? '\n• ' + t('tip') + ' – ' + fmt(d.tip, cur) : '');
  return s + payInfo(P, p);
}
function payInfo(P, p) {
  if (!P || (p && P.id === p.id)) return '';
  const x = []; if (pay.iban) x.push('IBAN ' + pay.iban); if (pay.flik) x.push((META[lang].flik ? 'Flik ' : 'Tel ') + pay.flik); if (META[lang].siRef) x.push(t('ref') + ' ' + RZ.siRef(S.receipt.date));
  return '\n\n📲 ' + t('sendTo', { n: pay.name || P.name }) + (x.length ? ' · ' + x.join(' · ') : '');
}
function summaryText() {
  const Rr = R(), cur = S.receipt.currency, P = payer();
  const head = '✂️ ' + APP + ' — ' + (S.receipt.store || t('receipt')) + ' (' + fmtDate(S.receipt.date) + ')\n💶 ' + t('total') + ': ' + fmt(Rr.totalC + Rr.tipC, cur) + (Rr.tipC ? ' (' + t('withTip', { x: fmt(Rr.tipC, cur) }) + ')' : '') + '\n━━━━━━━━━━━━';
  const rows = S.people.map(p => DOTS[p.c % DOTS.length] + ' ' + p.name + ': *' + fmt(Rr.per[p.id].total, cur) + '*' + (P && P.id === p.id ? ' (' + t('paidMark') + ')' : '')).join('\n');
  return head + '\n' + rows + payInfo(P, null);
}

function refreshSlips() {
  const el = $('#snap'); if (!el || S.step !== 4) return;
  const Rr = R(), P = payer(), others = P ? S.people.filter(p => p.id !== P.id).reduce((a, p) => a + Rr.per[p.id].total, 0) : 0, x = el.scrollLeft;
  el.innerHTML = S.people.map((p, i) => slip(p, Rr.per[p.id], P, others, i)).join(''); el.scrollLeft = x;
  [...el.querySelectorAll('.rise')].forEach(n => n.classList.remove('rise'));
  const m = $('#ibanmsg'); if (m) m.style.display = !pay.iban || RZ.ibanValid(pay.iban) ? 'none' : 'block';
}
// ----- slip carousel -----
function initSnap() {
  const el = $('#snap'); if (!el) return;
  const mark = () => { const dots = document.querySelectorAll('#dots i'); dots.forEach((d, i) => { d.style.width = i === slipIdx ? '22px' : '8px'; d.style.background = i === slipIdx ? d.dataset.c : 'var(--line)'; }); const b = document.querySelectorAll('.dots .round'); if (b.length) { b[0].disabled = slipIdx === 0; b[1].disabled = slipIdx === S.people.length - 1; } };
  el.onscroll = () => { const mid = el.scrollLeft + el.clientWidth / 2; let best = 0, bd = 1e9;[...el.children].forEach((c, i) => { const dd = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (dd < bd) { bd = dd; best = i; } }); if (best !== slipIdx) { slipIdx = best; mark(); } };
  mark();
}
function moveSlip(dir) { const el = $('#snap'); if (!el) return; slipIdx = Math.max(0, Math.min(S.people.length - 1, slipIdx + dir)); const c = el.children[slipIdx]; if (c) el.scrollTo({ left: c.offsetLeft - (el.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); el.onscroll && setTimeout(() => el.onscroll(), 400); }

// ---------- events ----------
document.addEventListener('click', async e => {
  const stop = e.target.closest('[data-stop]'), a = e.target.closest('[data-act]');
  if (!a || (stop && !stop.contains(a)) || (stop && a.classList.contains('ov'))) return;
  const act = a.dataset.act, card = a.closest('[data-id]'), id = card && card.dataset.id;
  switch (act) {
    case 'go': go(a.dataset.n); break;
    case 'home': view = 'home'; modal = null; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    case 'start': case 'continue': view = 'app'; if (act === 'start') S.step = 1; render(); window.scrollTo({ top: 0 }); if (act === 'start' && !S.receipt.items.length) setTimeout(() => { const b = document.querySelector('[data-act=additem]'); if (b) b.click(); }, 60); break;
    case 'startcam': { view = 'app'; S.step = 1; render(); window.scrollTo({ top: 0 }); const inp = $('#fcam'); if (inp) inp.click(); break; }
    case 'startdemo': view = 'app'; S.step = 1; loadDemo('rest'); window.scrollTo({ top: 0 }); break;
    case 'theme': { const d = !document.documentElement.classList.contains('dark'); document.documentElement.classList.toggle('dark', d); LS.set('rz_theme', d ? 'dark' : 'light'); render(); break; }
    case 'modal': modal = { type: a.dataset.m }; render(); break;
    case 'close': if (modal && modal.url) URL.revokeObjectURL(modal.url); modal = null; render(); break;
    case 'setlang': lang = a.dataset.l; LS.set('rz2_lang', lang); if (friends && friends.length === 1 && Object.values(T).some(x => x.me === friends[0])) { friends = [t('me')]; LS.set('rz2_friends', friends); } modal = null; render(); break;
    case 'clearDict': learned = {}; LS.set('rz2_dict', learned); render(); toast(t('dictCleared')); break;
    case 'reset': resetAll(); break;
    case 'pick': { const inp = $(a.dataset.src === 'cam' ? '#fcam' : '#fgal'); if (inp) inp.click(); break; }
    case 'testphoto': { try { await document.fonts.load('500 26px "IBM Plex Mono"'); } catch (x) { } doScan(testReceipt()); break; }
    case 'demo': loadDemo(a.dataset.d); break;
    case 'additem': S.receipt.items.push({ id: RZ.uid(), name: '', raw: null, qty: 1, unit: 0, total: 0, cat: 'hrana', conf: 100, via: null }); if (scan.status === 'error') scan = { status: 'idle' }; save(); render(); setTimeout(() => { const n = document.querySelectorAll('#items .nm'); if (n.length) { n[n.length - 1].focus(); n[n.length - 1].scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, 50); break;
    case 'addmissing': { const z = S.receipt.items.find(i => !i.total); if (z) { z.unit = +a.dataset.c / 100; z.total = z.unit * (z.qty || 1); if (z.qty > 1) z.unit = Math.round(z.total / z.qty * 100) / 100; z.missing = false; save(); render(); break; } } S.receipt.items.push({ id: RZ.uid(), name: '', raw: null, qty: 1, unit: +a.dataset.c / 100, total: +a.dataset.c / 100, cat: 'hrana', conf: 100, via: null }); save(); render(); setTimeout(() => { const n = document.querySelectorAll('#items .nm'); if (n.length) { n[n.length - 1].focus(); n[n.length - 1].scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, 50); break;
    case 'delitem': S.receipt.items = S.receipt.items.filter(i => i.id !== id); delete S.assign[id]; save(); render(); break;
    case 'addfriend': addPerson(a.dataset.n); break;
    case 'unfav': case 'fav': toggleFav(a.dataset.n); break;
    case 'delperson': S.people = S.people.filter(p => p.id !== a.dataset.id); if (S.payerId === a.dataset.id) S.payerId = null; save(); render(); break;
    case 'assign': { const cur = S.assign[id] || [], p = a.dataset.p; S.assign[id] = cur.includes(p) ? cur.filter(x => x !== p) : [...cur, p]; save(); render(); break; }
    case 'assignall': { const cur = (S.assign[id] || []).filter(x => S.people.some(p => p.id === x)); S.assign[id] = cur.length === S.people.length ? [] : S.people.map(p => p.id); save(); render(); break; }
    case 'allcat': S.receipt.items.filter(i => i.cat === a.dataset.k).forEach(i => S.assign[i.id] = S.people.map(p => p.id)); save(); render(); break;
    case 'pieces': splitPieces(id); break;
    case 'tip': S.tip = a.dataset.p === 'amt' ? { ...S.tip, mode: 'amt' } : { ...S.tip, mode: 'pct', pct: +a.dataset.p }; save(); render(); break;
    case 'payer': S.payerId = S.payerId === a.dataset.p ? null : a.dataset.p; save(); render(); break;
    case 'slip': moveSlip(+a.dataset.d); break;
    case 'copy': toast(await copyText(a.dataset.v) ? t('copied', { x: a.dataset.l }) : t('copyFail')); break;
    case 'copytext': { const p = S.people.find(x => x.id === a.dataset.pid); if (p) toast(await copyText(personText(p)) ? t('copied', { x: p.name }) : t('copyFail')); break; }
    case 'summary': toast(await copyText(summaryText()) ? t('sumCopied') : t('copyFail')); break;
    case 'png': { const p = S.people.find(x => x.id === a.dataset.pid); if (!p) break; modal = { type: 'img', file: APP_SLUG + '-' + (p.name.replace(/[^\p{L}\d]+/gu, '-').toLowerCase() || 'slip') + '.png', pid: p.id }; render(); const blob = await slipPng(p); if (modal && modal.pid === p.id) { modal.blob = blob; modal.url = URL.createObjectURL(blob); render(); } break; }
    case 'sharepng': { try { const p = S.people.find(x => x.id === modal.pid); await navigator.share({ files: [new File([modal.blob], modal.file, { type: 'image/png' })], text: personText(p) }); } catch (x) { } break; }
  }
});
document.addEventListener('submit', e => { const f = e.target.closest('[data-form="person"]'); if (!f) return; e.preventDefault(); const i = $('#pname'); addPerson(i.value); });
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'fcam' || el.id === 'fgal') { const f = el.files && el.files[0]; el.value = ''; if (f) doScan(f); return; }
  const li = el.closest('li[data-id]');
  if (li && el.dataset.i) { const it = S.receipt.items.find(i => i.id === li.dataset.id); if (it && (el.dataset.i === 'name' || el.dataset.i === 'cat') && it.raw) learn(it); save(); if (el.dataset.i === 'cat') render(); return; }
  if (el.dataset.f === 'currency') { S.receipt.currency = el.value; save(); render(); }
  if (el.dataset.f === 'iban' || el.dataset.f === 'payname' || el.dataset.f === 'flik') refreshSlips();
});
document.addEventListener('input', e => {
  const el = e.target, li = el.closest('li[data-id]');
  if (li && el.dataset.i) {
    const it = S.receipt.items.find(i => i.id === li.dataset.id); if (!it) return;
    const k = el.dataset.i;
    if (k === 'name') it.name = el.value.slice(0, 60);
    else if (k === 'cat') it.cat = el.value;
    else { it[k] = num(el.value) || (k === 'qty' ? 0 : 0); it.total = Math.round(it.qty * it.unit * 100) / 100; const eq = li.querySelector('.eq'); if (eq) eq.innerHTML = `${esc(fmtNum(it.qty) || '0')} × ${fmt(RZ.cents(it.unit))} = <b>${fmt(RZ.cents(it.total))}</b>`; }
    const sum = S.receipt.items.reduce((a, i) => a + RZ.cents(i.total), 0), sEl = $('#sum'); if (sEl) sEl.textContent = fmt(sum);
    const flag = li.classList.contains('flag'); if (flag && k === 'name') li.classList.remove('flag');
    save(); updateBottom(); return;
  }
  const f = el.dataset.f;
  if (f === 'store') S.receipt.store = el.value.slice(0, 50);
  else if (f === 'date') S.receipt.date = el.value;
  else if (f === 'tipamt') { S.tip.amount = num(el.value); }
  else if (f === 'payname') pay.name = el.value.slice(0, 70);
  else if (f === 'flik') pay.flik = el.value.slice(0, 20);
  else if (f === 'iban') { const v = el.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 34); pay.iban = v.replace(/(.{4})/g, '$1 ').trim(); if (el.value !== pay.iban) { el.value = pay.iban; } }
  else return;
  if (f === 'payname' || f === 'flik' || f === 'iban') LS.set('rz2_pay', pay);
  save(); if (f === 'tipamt') updateBottom();
});
function updateBottom() { const b = document.querySelector('.bot .wrap'); if (b) b.innerHTML = bottom(); const n = document.querySelector('nav.steps'); if (n) [...n.children].forEach((btn, i) => btn.disabled = !canGo(i + 1)); }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modal) { modal = null; render(); return; }
  if (S.step === 4 && !modal && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'ArrowRight') moveSlip(1); if (e.key === 'ArrowLeft') moveSlip(-1); }
});

if (window.qrcode) window.qrcode.stringToBytes = s => Array.from(new TextEncoder().encode(s));
render();
}
