/* Razreži v2.0 – core logic (no DOM): parsing OCR text, dictionary matching, split math, EPC QR, IBAN.
   Works in the browser (window.RZ) and in Node (module.exports) for tests. */
(function (root) {
  'use strict';

  // ---------- text helpers ----------
  const strip = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/ß/g, 'ss');
  const norm = s => strip(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const normName = s => norm(s).replace(/\b\d+([ ,.]\d+)?\s*(l|dl|cl|ml|g|kg|kos|x)?\b/g, ' ').replace(/\s+/g, ' ').trim();
  const bigrams = s => { const t = ' ' + s + ' ', out = []; for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2)); return out; };
  function dice(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const A = bigrams(a), B = bigrams(b), m = new Map();
    A.forEach(g => m.set(g, (m.get(g) || 0) + 1));
    let hit = 0;
    B.forEach(g => { const c = m.get(g); if (c) { hit++; m.set(g, c - 1); } });
    return 2 * hit / (A.length + B.length);
  }
  const money = s => { const v = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return isFinite(v) ? v : 0; };
  const cents = v => Math.round(Number(v || 0) * 100);
  const uid = () => Math.random().toString(36).slice(2, 9);

  // ---------- keyword lists (normalized, matched as whole words) ----------
  const W = arr => new RegExp('\\b(' + arr.join('|') + ')\\b');
  const TOTAL = W(['skupaj', 'za placilo', 'za placati', 'total', 'totale', 'ukupno', 'za platiti', 'za uplatu', 'gesamt', 'gesamtbetrag', 'summe', 'zu zahlen', 'importe total', 'total ttc', 'montant', 'a pagar', 'da pagare', 'amount due', 'grand total', 'sum']);
  const SKIP = W(['ddv', 'osnova', 'gotovina', 'kartica', 'vrnjeno', 'vracilo', 'racun st', 'st racuna', 'zoi', 'eor', 'blagajnik', 'blagajna', 'prodajalec', 'davcna', 'id za ddv', 'subtotal', 'sub total', 'vmesni', 'vat', 'tax', 'cash', 'change', 'card', 'visa', 'mastercard', 'maestro', 'pdv', 'porez', 'oib', 'jir', 'zki', 'iznos', 'mwst', 'ust', 'netto', 'brutto', 'ruckgeld', 'iva', 'contanti', 'resto', 'imponibile', 'efectivo', 'cambio', 'tarjeta', 'tva', 'especes', 'rendu', 'carte', 'ht', 'ttc', 'tel', 'www', 'hvala', 'thank', 'danke', 'grazie', 'gracias', 'merci', 'datum', 'date', 'ura', 'time', 'miza', 'table', 'stol', 'natakar', 'konobar', 'kellner', 'cameriere', 'camarero', 'serveur', 'operater', 'kasa', 'kassa', 'cassa', 'caja', 'caisse', 'nacin placila', 'payment', 'zahlung', 'pagamento', 'pago', 'paiement', 'trr', 'iban', 'swift', 'ddv a', 'ddv b', 'stopnja', 'rabat skupaj', 'popust skupaj', 'tip', 'napitnina']);
  const DISCOUNT = W(['popust', 'discount', 'rabatt', 'sconto', 'descuento', 'remise', 'rabat', 'akcija', 'ugodnost']);
  const DRINK = W(['pivo', 'piva', 'beer', 'bier', 'birra', 'cerveza', 'cana', 'biere', 'radler', 'lasko', 'union', 'ozujsko', 'karlovacko', 'heineken', 'stella', 'kava', 'kave', 'coffee', 'kaffee', 'caffe', 'cafe', 'espresso', 'macchiato', 'cappuccino', 'latte', 'cortado', 'capuccino', 'kapucino', 'caj', 'tea', 'tee', 'te', 'the', 'voda', 'water', 'wasser', 'acqua', 'agua', 'eau', 'mineralna', 'mineral', 'radenska', 'jamnica', 'vino', 'vina', 'wine', 'wein', 'vin', 'spricer', 'gemist', 'spritz', 'sok', 'juice', 'saft', 'succo', 'zumo', 'jus', 'cola', 'coca', 'pepsi', 'fanta', 'sprite', 'schweppes', 'tonic', 'limonada', 'limonade', 'lemonade', 'cockta', 'ice tea', 'icetea', 'rakija', 'zganje', 'schnaps', 'grappa', 'liker', 'amaro', 'gin', 'vodka', 'whisky', 'rum', 'jager', 'pelinkovac', 'travarica', 'prosecco', 'sangria', 'tinto', 'blanco', 'rose', 'shot', 'aperol', 'campari', 'sok jabolko', 'smoothie', 'milkshake', 'kakav', 'cocoa', 'kakao', 'cioccolata', 'chocolat chaud', 'refosk', 'teran', 'malvazija', 'cvicek', 'plavac', 'posip', 'grasevina']);
  const SHARED = W(['kruh', 'bread', 'brot', 'pane', 'pan', 'pain', 'pogrinjek', 'pogrinjki', 'coperto', 'couvert', 'cubierto', 'gedeck', 'kuver', 'vrecka', 'bag', 'tute', 'sacchetto', 'bolsa', 'sac', 'predjed za mizo', 'plosca', 'platter', 'platte', 'tagliere', 'tabla', 'plateau', 'servis', 'service', 'servizio', 'servicio', 'bedienung', 'voda za mizo', 'oglje', 'charcoal', 'kohle', 'carbone', 'carbon', 'charbon', 'led', 'ice']);
  const SHOP = W(['market', 'trgovina', 'supermarket', 'hipermarket', 'spar', 'interspar', 'mercator', 'lidl', 'hofer', 'aldi', 'tus', 'konzum', 'plodine', 'tommy', 'studenac', 'kaufland', 'billa', 'rewe', 'edeka', 'penny', 'netto', 'coop', 'conad', 'esselunga', 'carrefour', 'mercadona', 'eroski', 'dia', 'auchan', 'leclerc', 'intermarche', 'monoprix', 'dm', 'muller', 'bipa', 'eurospin', 'despar', 'tesco', 'sainsbury', 'asda', 'drogerie', 'farmacia', 'lekarna', 'ljekarna', 'apotheke', 'pharmacie']);

  function classify(name, shop) {
    const n = norm(name);
    if (SHARED.test(n)) return 'skupno';
    if (DRINK.test(n)) return 'pijaca';
    return shop ? 'trgovina' : 'hrana';
  }

  // ---------- dictionary ----------
  // seed: [category, ...spellings]; first spelling is shown when matched by an alias
  function buildIndex(seed) {
    const idx = [];
    (seed || []).forEach(e => {
      const cat = e[0];
      for (let i = 1; i < e.length; i++) idx.push({ key: normName(e[i]), name: e[i], cat });
    });
    return idx.filter(x => x.key.length >= 3);
  }
  // learned: { [normalized raw]: {n, c, k} }
  function matchDict(raw, learned, seedIdx) {
    const key = normName(raw);
    if (!key || key.length < 3) return null;
    if (learned && learned[key]) return { name: learned[key].n, cat: learned[key].c, via: 'learned', score: 1 };
    let best = null;
    if (learned) for (const k in learned) {
      const s = dice(key, k);
      if (s >= 0.86 && (!best || s > best.score)) best = { name: learned[k].n, cat: learned[k].c, via: 'learned', score: s };
    }
    if (best) return best;
    for (const e of seedIdx || []) {
      let s = dice(key, e.key), part = false;
      // a dictionary phrase contained in a longer OCR name gives the category, but the longer name is kept
      if (s < 0.8 && e.key.length >= 4 && (' ' + key + ' ').includes(' ' + e.key + ' ')) { s = 0.8; part = true; }
      if (s >= 0.8 && (!best || s > best.score)) best = { name: e.name, cat: e.cat, via: 'seed', score: s, part };
    }
    return best;
  }

  // ---------- OCR text -> receipt ----------
  const MONEY_RE = /-?\d{1,5}(?:[.\s]\d{3})*[.,]\s?\d{2}(?!\d)/g;
  const DATE_RE = /\b(\d{1,2})\s?[.\/-]\s?(\d{1,2})\s?[.\/-]\s?(20\d{2}|\d{2})\b/;

  function cleanLine(s) {
    return String(s || '')
      .replace(/[|_~^`"“”«»]+/g, ' ')
      .replace(/(\d)\s*[oO](?=\d)/g, '$10')       // 1o0 -> 100
      .replace(/(\d)[,.]\s+(\d{2})(?!\d)/g, '$1,$2') // 4, 20 -> 4,20
      .replace(/\s+/g, ' ').trim();
  }
  function cleanName(s) {
    return String(s || '')
      .replace(/^[\s\-*.:#•·]+|[\s\-*.:#•·=]+$/g, '')
      .replace(/\s*(€|eur|kn|chf)\s*$/i, '')
      .replace(/\.{2,}/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** lines: [{text, conf}] ; opts: {learned, seedIdx}
   *  returns {store, date, expected, items:[{id,name,raw,qty,unit,total,cat,conf,via}]} */
  function parseReceipt(lines, opts) {
    opts = opts || {};
    const L = (lines || []).map(l => typeof l === 'string' ? { text: l, conf: 80 } : l)
      .map(l => ({ text: cleanLine(l.text), conf: l.conf == null ? 80 : l.conf }))
      .filter(l => l.text);
    let store = '', date = null, expected = null, pending = null;
    const items = [];
    const head = L.slice(0, 6).map(l => l.text);
    const shop = SHOP.test(norm(head.join(' ')));

    for (let i = 0; i < Math.min(5, L.length) && !store; i++) {
      const t = L[i].text, n = norm(t);
      const letters = (t.match(/[A-Za-zÀ-ž]/g) || []).length;
      if (letters >= 4 && letters / t.length > 0.5 && !SKIP.test(n) && !TOTAL.test(n) && !(t.match(MONEY_RE))) store = cleanName(t).slice(0, 40);
    }

    for (const l of L) {
      const t = l.text, n = norm(t);
      if (!date) { const d = DATE_RE.exec(t); if (d) { let y = +d[3]; if (y < 100) y += 2000; const mo = +d[2], da = +d[1]; if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) date = y + '-' + String(mo).padStart(2, '0') + '-' + String(da).padStart(2, '0'); } }
      // dates, times and phone/ID numbers are not prices
      const tm = t.replace(DATE_RE, ' ').replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' ').replace(/\b\d{5,}\b/g, ' ');
      const ms = tm.match(MONEY_RE) || [];
      if (TOTAL.test(n)) { if (ms.length) expected = Math.abs(money(ms[ms.length - 1])); pending = null; continue; }
      if (SKIP.test(n)) { pending = null; continue; }
      if (!ms.length) {
        if (DATE_RE.test(t) || /\d{1,2}:\d{2}/.test(t)) { pending = null; continue; }
        const letters = (t.match(/[A-Za-zÀ-ž]/g) || []).length;
        // readable name + unreadable price (wide gap, low confidence): keep the item without a price, flagged
        const parts = t.split(/\s{3,}/);
        if (parts.length >= 2 && l.conf < 75 && /\d/.test(parts.slice(1).join(' '))) {
          const nm = cleanName(parts[0]), hit = matchDict(nm, opts.learned, opts.seedIdx);
          if (hit && hit.score >= 0.8) { items.push({ id: uid(), raw: nm, name: hit.part ? nm : hit.name, qty: 1, unit: 0, total: 0, cat: hit.cat, conf: Math.round(l.conf), via: hit.via, missing: true }); pending = null; continue; }
        }
        pending = letters >= 3 && letters / t.length > 0.45 ? t : null;
        continue;
      }
      const first = tm.indexOf(ms[0]);
      let name = tm.slice(0, first);
      let qty = 1, unit = null, total = money(ms[ms.length - 1]);
      // quantity patterns: "3x Pivo", "3 x", "Pivo 3x", "x3", "3 kos"
      let m = /^\s*(\d{1,2})\s*[xX×*]\s+/.exec(name);
      if (m) { qty = +m[1]; name = name.slice(m[0].length); }
      else if ((m = /\s(\d{1,2})\s*(?:[xX×*]|kos|kom|pcs|stk|pz|uds)\.?\s*$/.exec(name))) { qty = +m[1]; name = name.slice(0, m.index); }
      else if ((m = /\s[xX×*]\s*(\d{1,2})\s*$/.exec(name))) { qty = +m[1]; name = name.slice(0, m.index); }
      if (ms.length >= 2) {
        const u = money(ms[ms.length - 2]);
        if (u > 0 && total > 0 && Math.abs(total - u) > 0.001) {
          const q = total / u;
          if (Math.abs(q - Math.round(q)) < 0.02 && Math.round(q) >= 2 && Math.round(q) <= 50) { qty = Math.round(q); unit = u; }
        } else if (u > 0 && Math.abs(total - u) <= 0.001) unit = u;
      }
      name = cleanName(name);
      if ((name.replace(/[^A-Za-zÀ-ž]/g, '').length < 2) && pending) name = cleanName(pending);
      pending = null;
      const isDisc = DISCOUNT.test(norm(name)) || total < 0;
      if (isDisc) total = -Math.abs(total);
      if (!name || name.replace(/[^A-Za-zÀ-ž]/g, '').length < 2) continue;
      if (Math.abs(total) > 5000 || total === 0) continue;
      if (unit == null) unit = qty > 1 ? Math.round(total / qty * 100) / 100 : total;
      const hit = isDisc ? null : matchDict(name, opts.learned, opts.seedIdx);
      items.push({
        id: uid(), raw: name, name: hit && !hit.part ? hit.name : name, qty, unit: Math.round(unit * 100) / 100,
        total: Math.round(total * 100) / 100, cat: hit ? hit.cat : (isDisc ? 'skupno' : classify(name, shop)),
        conf: Math.round(l.conf), via: hit ? hit.via : null
      });
    }
    return { store, date, expected, shop, items };
  }

  // ---------- split math (all in cents) ----------
  function evenSplit(total, n) { const a = Math.floor(total / n), r = total - a * n; return Array.from({ length: n }, (_, i) => a + (i < r ? 1 : 0)); }
  function propSplit(total, weights) {
    const w = weights.map(x => Math.max(0, x)), sum = w.reduce((a, b) => a + b, 0);
    if (!sum) return evenSplit(total, weights.length);
    const raw = w.map(x => total * x / sum), fl = raw.map(Math.floor);
    let left = total - fl.reduce((a, b) => a + b, 0);
    raw.map((x, i) => [x - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { fl[i]++; left--; } });
    return fl;
  }
  function compute(receipt, people, assign, tip) {
    const per = {};
    people.forEach(p => per[p.id] = { lines: [], sub: 0, tip: 0, total: 0 });
    let totalC = 0, assignedN = 0, leftC = 0;
    receipt.items.forEach(it => {
      const c = cents(it.total);
      totalC += c;
      const who = (assign[it.id] || []).filter(id => per[id]);
      if (!who.length) { leftC += c; return; }
      assignedN++;
      const parts = evenSplit(c, who.length);
      who.forEach((id, k) => {
        per[id].lines.push({ name: it.name, qty: it.qty, c: parts[k], full: c, n: who.length, all: who.length === people.length && people.length > 1 });
        per[id].sub += parts[k];
      });
    });
    const tipC = tip.mode === 'pct' ? Math.round(totalC * (tip.pct || 0) / 100) : Math.max(0, cents(tip.amount));
    const ids = people.map(p => p.id), tips = propSplit(tipC, ids.map(id => per[id].sub));
    ids.forEach((id, i) => { per[id].tip = tips[i]; per[id].total = per[id].sub + tips[i]; });
    return { per, totalC, tipC, assignedN, leftC, count: receipt.items.length };
  }
  function splitPieces(item) {
    const q = Math.round(item.qty), parts = evenSplit(cents(item.total), q);
    return parts.map((c, i) => ({ id: uid(), name: item.name + ' (' + (i + 1) + '/' + q + ')', raw: null, qty: 1, unit: c / 100, total: c / 100, cat: item.cat, conf: 100, via: item.via }));
  }

  // ---------- IBAN + EPC QR ----------
  function ibanValid(iban) {
    const s = String(iban || '').replace(/\s/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
    const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, ch => String(ch.charCodeAt(0) - 55));
    let mod = 0;
    for (let i = 0; i < r.length; i += 7) mod = parseInt(String(mod) + r.slice(i, i + 7), 10) % 97;
    return mod === 1;
  }
  // EPC069-12 v002, UTF-8, SEPA credit transfer, EUR only
  function epcPayload(o) {
    const iban = String(o.iban || '').replace(/\s/g, '').toUpperCase();
    if (!o.name || !ibanValid(iban) || !(o.amountC > 0) || o.currency !== 'EUR' || o.amountC > 99999999999) return null;
    const amt = 'EUR' + (o.amountC / 100).toFixed(2);
    const name = String(o.name).replace(/[\r\n]+/g, ' ').slice(0, 70);
    const text = String(o.text || '').replace(/[\r\n]+/g, ' ').slice(0, 140);
    return ['BCD', '002', '1', 'SCT', '', name, iban, amt, '', '', text].join('\n');
  }
  const siRef = dateStr => 'SI00 ' + String(dateStr || '').replace(/-/g, '');

  const api = { strip, norm, normName, dice, money, cents, uid, classify, buildIndex, matchDict, parseReceipt, evenSplit, propSplit, compute, splitPieces, ibanValid, epcPayload, siRef };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RZ = api;
})(typeof window !== 'undefined' ? window : globalThis);
