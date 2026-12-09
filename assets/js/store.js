// Varna lokalna shramba: brskalnik jo lahko zavrne (zasebni način, blokirani piškotki).
const wrap = (area) => ({
  get(key, fallback = null) {
    try { const v = area.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  },
  set(key, value) {
    try { area.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }
  },
  remove(key) { try { area.removeItem(key); } catch { /* prezri */ } }
});

const safe = (name) => { try { return wrap(window[name]); } catch { return wrap({ getItem: () => null, setItem() { throw 0; }, removeItem() {} }); } };

export const local = safe('localStorage');
export const session = safe('sessionStorage');

// Ključi, ki jih stran uporablja (navedeni tudi v politiki zasebnosti).
export const KEYS = {
  lang: 'rx_lang',
  ref: 'rx_ref',
  lastOrder: 'rx_last_order',
  demoOrders: 'rx_demo_orders',
  introSeen: 'rx_intro_seen', // F2
  view: 'rx_view',           // pogled posnetkov: desktop | mobile
  theme: 'rx_theme',         // barvna tema: dark | light | orange | green
  music: 'rx_music',         // glasba v ozadju: true | false
  card: 'rx_card'            // slog vizitke: metal | glass | minimal
};
