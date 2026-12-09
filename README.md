# raxdev-apps.github.io

> Načrt nadgradenj: [ROADMAP.md](ROADMAP.md)

Glavna stran studia **RAXDEV**: izložba projektov in naročila po meri.
Čist HTML, CSS in JS (ES moduli), brez build koraka, za GitHub Pages.

**Faza:** v1.9.0 · digitalna 360° vizitka s kodo QR (`tools/make-qr.py`, `tools/check-qr.py`), mozaik v ozadju (v1.8) · podstrani izdelkov (`izdelki/<id>/`, ustvari jih `python3 tools/make-pages.py`), predstavitvena slika Ratescape (3D, `tools/keyart-ratescape.html`) · 4 barvne teme (temna, svetla, oranžna, zelena), tiha glasba v ozadju (Web Audio, brez datotek), preklop pogleda (računalnik/telefon), robna gumba pasice, ponovitev intra s klikom na RX · preklop pogleda (računalnik/telefon), robna gumba pasice, ponovitev intra s klikom na RX. Varnostni kopiji: `raxdev-f1.zip`, `raxdev-f2.zip` · **Verzija strani:** `catalog.json → site.version`

> Računa `raxdev-apps` in repozitorija `raxdev-apps.github.io` nikoli ne preimenujte: nanju so vezane vse povezave in QR kode. (Ime `raxdev` na GitHubu ni prosto.) Vse aplikacije v tem računu so samodejno na `raxdev-apps.github.io/<repozitorij>/`.

## Struktura

| Pot | Namen |
| --- | --- |
| `index.html` | glavna stran (11 sekcij) |
| `catalog.json` | kategorije, vrste, filtri in projekti (SL + EN): edini vir vsebine projektov |
| `i18n/sl.json`, `i18n/en.json` | besedila strani |
| `assets/css/main.css` | slogi (mobilna postavitev najprej) |
| `assets/js/main.js` | vstopna točka |
| `assets/js/config.js` | nastavitve (demo način, Supabase za F4, hitrost pasice) |
| `assets/js/i18n.js` | jezik: privzeto po brskalniku, izbira se zapomni |
| `assets/js/catalog.js` | branje kataloga, značke LIVE / KMALU / NOVO |
| `assets/js/render.js` | izris naprav, pasice, izpostavljenega projekta in kategorij |
| `assets/js/banner.js` | pasica produktov (pomikanje, ustavitev, vlečenje s prstom) |
| `assets/js/form.js` | obrazec za naročilo (demo; točka za Supabase v F4) |
| `assets/js/ui.js` | meni, okno za prijavo (demo), deljenje kode |
| `assets/js/intro.js` | F2: intro RX iz delcev (prvi obisk, ≤ 1,5 s, preskok s klikom/tipko) |
| `assets/js/wow.js` | F2: svetlobno polje, globina naprav, nagib kartic, RX prehod |
| `assets/js/page-lang.js` | SL/EN za podstrani |
| `assets/screens/` | posnetki zaslonov (F3) |
| `assets/icons/rx.svg` | začasni RX znak (zamenjajte z uradnim) |
| `zasebnost.html` | politika zasebnosti (SL + EN) |
| `404.html` | stran ni najdena |
| `.nojekyll` | izklop Jekyll obdelave |

## Lokalni zagon

Stran bere JSON z `fetch`, zato je ne odpirajte z dvoklikom (`file://`). V mapi repozitorija zaženite:

```bash
python3 -m http.server 8000
```

in odprite http://localhost:8000.

## Objava

1. V repozitorij `raxdev-apps/raxdev-apps.github.io` naložite vse datoteke in mape (tudi `.nojekyll`).
2. *Settings → Pages → Deploy from a branch → main / (root)*.
3. Stran je na https://raxdev-apps.github.io/ v 1–2 minutah.

## Nov projekt

V `catalog.json` dodajte vnos v `projects`:

```json
{
  "id": "moj-projekt",
  "name": "Moj projekt",
  "initials": "MP",
  "category": "igre",
  "type": "game",
  "status": "soon",
  "path": "/moj-projekt/",
  "screens": { "desktop": "assets/screens/moj-projekt.webp", "mobile": "assets/screens/moj-projekt-m.webp" },
  "added": "2026-12-08",
  "desc": { "sl": "Kratek opis.", "en": "Short description." }
}
```

- `category`: `programi` · `igre` · `zabava` (sekcija na strani)
- `type`: `game` · `app` · `program` · `fun` (oznaka in barva v pasici; filtri: Igre = game, Aplikacije = app + fun, Programi = program)
- `status`: `live` (kartica postane povezava, dodajte `version`) ali `soon`
- `added`: 30 dni po tem datumu ima projekt značko **NOVO** (`site.newDays`)
- `screens`: `null`, dokler ni posnetkov; takrat se prikažeta začetnici. Če obstaja samo en posnetek, se pokaže v obeh pogledih.
- `desc`: `null` prikaže »Opis projekta pripravljamo.«
- `featured: true` pri enem projektu ga postavi v sekcijo Izpostavljeno (`long` je daljši opis)
- `hero` na vrhu datoteke določa tri lebdeče naprave v naslovnem delu

Posnetki zaslonov (dva na projekt): namizni `python3 tools/make-screen.py namizni.png <id>` (1280x800) in mobilni `python3 tools/make-screen.py telefon.png <id> --mobile` (420x910, okvir telefona nariše CSS). Obiskovalec med njima preklaplja z gumbom Računalnik/Telefon nad pasico.

## Kaj je demo

- **Obrazec** shrani naročilo samo v brskalnik (`localStorage: rx_demo_orders`). Zaščita: skrito polje + omejitev 60 s.
- **Prijava z Google** odpre obvestilo »kmalu«.
- **Koda priporočila** iz povezave `?ref=RX-XXXX` se sama vpiše v obrazec.
- **Kontakti** in omrežja so demo, brez povezav.

## Naslednje faze

- ~~**F2 WOW**~~ narejeno. Intro znova vidite tako, da v konzoli brskalnika zaženete `localStorage.removeItem('rx_intro_seen')` in osvežite stran.
- **F3 Vsebina:** posnetki zaslonov, opisi (Recovr, Life Simulator, RAKAGAME, LooLoot), besedila O nas.
- **F4 Supabase:** `CONFIG.demo = false`, Google prijava, tabele `profiles`, `app_saves`, `orders`, `referrals`, `coupons`, pravi kontakti, RAXDEV Core na `/core/v1/`.
- **F5:** poti `/go/<ime>/`, QR kode, reference in mnenja strank s soglasjem.

## Podstrani izdelkov (v1.6)

Vsak projekt ima podstran `https://raxdev-apps.github.io/izdelki/<id>/`. Datoteke ustvari `python3 tools/make-pages.py`
(zaženite ob novem projektu ali ko spremenite glavo/nogo v `index.html`). Vsebina se izriše iz `catalog.json`:

```json
"accent": "#3DCB8F", "tint": "#12241B",            // neobvezno: lastna barva projekta
"cover": { "sl": "...keyart-sl.webp", "en": "..." }, // neobvezno: predstavitvena slika na kartici
"page": {
  "keyart":  { "sl": "...", "en": "..." },
  "tagline": { "sl": "...", "en": "..." },
  "about":   { "sl": ["odstavek", "..."], "en": ["..."] },
  "features": [ { "icon": "users|flow|deal|job|eye|globe|star", "t": {...}, "d": {...} } ],
  "facts":    [ { "k": {...}, "v": {...} } ],
  "gallery":  [ { "src": "assets/products/<id>/g1.webp" ali { "sl": "...", "en": "..." }, "device": "desktop|mobile", "cap": {...} } ]
}
```
Brez `page` podstran pokaže opis in oba posnetka projekta. Slike za podstrani: `assets/products/<id>/`.
Mape `izdelki/` ne poimenujte enako kot repozitorij katere od aplikacij.
