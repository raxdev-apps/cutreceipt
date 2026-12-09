# RAXDEV · načrt nadgradenj

Stanje: **v1.9.3** (9. 12. 2026) · stran: https://raxdev-apps.github.io/

## ✅ v1.8 · Mozaik iz kock v ozadju (narejeno, testiramo)
- Ob premikanju miške mreža kock rahlo zasveti okoli kazalca (»odsev«), močnejši svetlobni sij.
- Ob kliku ali dotiku se iz točke valovito zgradijo kocke, iste kot pri intru RX (srebrne + poudarjena barva teme),
  za trenutek stojijo in se nato podrejo (padejo, se zasukajo, zbledijo).
- Barve sledijo temi (temna, svetla, oranžna, zelena). Pri »zmanjšaj gibanje« izklopljeno.
- Nastavitve so na vrhu `assets/js/mosaic.js`: velikost kocke `CELL`, polmer `HOVER_R` / `BURST_R`, časi `BUILD`, `HOLD`, `FALL`.
- **Za test:** moč odseva, velikost kock, hitrost podiranja; po želji še gradnja črk RX ob dvojnem kliku.

## ✅ v1.9 · Digitalna 360° vizitka (narejeno, testiramo)
- Razdelek »Digitalna vizitka« pred obrazcem za naročilo. Trije slogi za izbiro: **Kovina**, **Steklo**, **Minimal**
  (izbira se zapomni; ko izberemo najboljšega, ostale lahko skrijemo z enim CSS pravilom).
- Vrtenje za 360°: vlečenje z miško ali prstom (hiter potisk zavrti naprej), gumb »Obrnite«, tipke ← →, Enter.
  Nagib in sij sledita miški, na telefonu nagibu naprave. Pri »zmanjšaj gibanje« brez animacije.
- **Koda QR** za `https://raxdev-apps.github.io/` v slogu strani: kvadratni moduli kot mozaik, rahlo zaobljena očesa,
  RX iz kock v sredini. Popravljanje napak H (30 %), temno na svetlem, mirna cona 4 moduli.
  Preverjeno z ZXing (bralnik večine telefonov Android) od 1200 do 80 px, zamegljeno in pod kotom, ter neposredno
  z zaslona vizitke na telefonu v temni in svetli temi.
- Gumbi: »Shranite stik« (`assets/qr/raxdev.vcf`), »Delite« (sistemsko deljenje ali kopiranje povezave),
  »Koda QR za tisk« (`assets/qr/raxdev-qr.png`, 2000 px).
- Orodji: `python3 tools/make-qr.py [URL]` ustvari kodo, `python3 tools/check-qr.py assets/qr/raxdev-qr.png` jo preveri.
- **Za test:** skeniranje s kamero iPhone in Android, izbira sloga, obračanje na telefonu.

## ✅ v1.9.1 · CleanScan 4.0
- CleanScan (prej CleanScan Studio) v4.0.0, LIVE (brez oznake BETA), lastna zelena barva.
- Predstavitvena slika (SL in EN): trije telefoni z novimi posnetki, ikona, slogan; na kartici in na vrhu podstrani.
  Predloga: `tools/keyart-cleanscan.html`.
- Podstran: opis z opozorilom za alergije, 6 funkcij, podatki (filtri, jeziki, cena), galerija 6 posnetkov
  (temna in svetla tema), ki se zamenjajo z jezikom strani.

## ✅ v1.9.2 · Razreži.si 2.0, Ratescape 2.0, zatemnitev neobjavljenega
- Razreži.si **2.0** (LIVE): predstavitvena slika SL/EN (`tools/keyart-razrezi.html`), podstran z opisom, 6 funkcijami in galerijo 6 posnetkov
  (svetla in temna tema). Opomba: prejšnja »4.3.3« je bila verzija knjižnice Tailwind v datoteki, ne aplikacije.
- Ratescape **2.0** (LIVE): oznaka različice in status.
- Neobjavljeni izdelki (Alpine Tycoon, Life Simulator, RAKAGAME, Recovr, Breath, LooLoot): posnetek je zamegljen in zatemnjen,
  čez njega oznaka »KMALU« in fin vzorec kock iz logotipa. Slog `.soon` / `.veil` na koncu `main.css`; deluje v vseh štirih temah.
  Ko izdelek dobi `status: live`, se zatemnitev sama odstrani.
- Pravilo za vse nadgradnje: ohranimo zasnovo, teme (temna, svetla, oranžna, zelena) in animacije kock iz logotipa.

## ✅ v1.9.3 · CutReceipt 2.0, filter Objavljeno / V izdelavi
- Razreži.si se zdaj imenuje **CutReceipt** (v2.0, LIVE, pot `/cutreceipt/`, podstran `izdelki/cutreceipt/`).
  Nova predstavitvena slika SL/EN (`tools/keyart-cutreceipt.html`) in galerija 6 posnetkov v SL in EN (svetla + temna tema).
  Stara podstran `izdelki/razrezi-si/` samo preusmeri na novo.
- Pasica »Vse, kar smo ustvarili«: stikalo **Objavljeno** (privzeto, samo live) / **V izdelavi** (vsi ostali), s številom izdelkov;
  deluje skupaj s filtri Igre / Aplikacije / Programi.
- **Alpine Tycoon** odstranjen s strani (vnos v katalogu in podstran; stara povezava preusmeri na domačo stran).
  Ko bo igralen, ga vrnemo kot nov vnos v `catalog.json`.

## ⏭ v1.10 · Dodelava po testu
- Ostane izbrani slog vizitke (ali vsi trije kot izbira za obiskovalca).
- Natisljiva vizitka in nalepka (PDF 85 × 55 mm, s kodo QR) za tisk.
- Fino nastavljanje mozaika v ozadju (velikost kock, moč, hitrost) po vaših opažanjih.
- Kratka povezava za kodo QR na stojalih in letakih (npr. `?ref=qr`), da vidimo, koliko obiskov pride s kode.

## ⏭ v2.0 · Predstavitvene slike za vse izdelke
- Za vsak izdelek 3D predstavitvena slika (kot Ratescape): `tools/keyart-ratescape.html` je predloga.
- Ko so slike pripravljene: `cover` v `catalog.json` (kartice + tablica na prvem zaslonu) in `page` (podstran z galerijo).
- Najprej: Casino Tycoon, Razreži.si (+ angleško ime), Life Simulator, RAKAGAME.
- Pogoj: nove zaslonske slike iz končnih verzij aplikacij (Janez pripravi).

## Kasneje
- **F4 · Supabase:** prijava z Google, shranjevanje napredka, naročila, priporočila, kuponi. Ko bo več aplikacij pripravljenih, za vse naenkrat.
- **Znamke:** Ratescape (SIPO, razredi 9, 28, 41; v 6 mesecih odločitev o EU), angleško ime za Razreži.si.
- **Domena:** po želji `raxdev.si` za glavno stran in vse aplikacije.
- **Ostalo:** GOLDENLEAVES (18+ ali izpustimo), Vodič & Pot (lasten projekt ali stranka), besedilo »O nas«.
