#!/usr/bin/env python3
"""Ustvari kodo QR RAXDEV v slogu strani: kvadratni »mozaik« moduli, zaobljena očesa, RX iz kock v sredini.

Uporaba:  python3 tools/make-qr.py [URL]
Privzeti URL: https://raxdev-apps.github.io/
Rezultat: assets/qr/raxdev-qr.svg (za stran) in assets/qr/raxdev-qr.png (2000 px, za tisk)

Berljivost za vsako kamero: popravljanje napak H (30 %), temni moduli na svetli podlagi (brez obrnjenih barv),
mirna cona 4 moduli, logotip zavzema manj kot 8 % površine. Po vsaki spremembi preverite z dekoderjem
(tools/check-qr.py) ali s kamero telefona.
Potrebuje: pip install segno
"""
import os, sys
import segno

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://raxdev-apps.github.io/'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'assets', 'qr')

INK = '#14110F'      # moduli
EYE = '#14110F'      # zunanji okvir očesa
PUPIL = '#8A4A12'    # notranjost očesa: temna različica poudarjene barve (dovolj kontrasta)
PAPER = '#FBF8F3'    # podlaga
ACC = '#C9782A'      # X v logotipu
QUIET = 4
RX = float(os.environ.get('QR_RX', '0.16'))     # zaobljenost kock
LOGO = os.environ.get('QR_LOGO', 'm')               # velikost logotipa: s, m
GAP = float(os.environ.get('QR_GAP', '0.0'))   # razmik med kockami (mozaik); večji kvari branje

# RX iz kock (5 x 7 na črko)
R = ['1111.', '1...1', '1...1', '1111.', '1.1..', '1..1.', '1...1']
X = ['1...1', '1...1', '.1.1.', '..1..', '.1.1.', '1...1', '1...1']


def build():
    qr = segno.make(URL, error='h', micro=False, boost_error=False)
    m = [[bool(v) for v in row] for row in qr.matrix]
    n = len(m)
    size = n + QUIET * 2

    # Območje logotipa v sredini (v modulih), poravnano na mrežo
    lw, lh = (7, 5) if LOGO == 's' else ((9, 7) if n < 30 else (11, 8))
    lx0, ly0 = (n - lw) // 2, (n - lh) // 2

    def in_eye(r, c):
        return (r < 7 and c < 7) or (r < 7 and c >= n - 7) or (r >= n - 7 and c < 7)

    def in_logo(r, c):
        return lx0 <= c < lx0 + lw and ly0 <= r < ly0 + lh

    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" shape-rendering="geometricPrecision" role="img" aria-label="QR: {URL}">',
           f'<rect width="{size}" height="{size}" rx="2.2" fill="{PAPER}"/>', f'<g fill="{INK}">']
    G = GAP   # majhen razmik med kockami (mozaik), moduli ostanejo skoraj polni
    for r in range(n):
        for c in range(n):
            if not m[r][c] or in_eye(r, c) or in_logo(r, c):
                continue
            x, y = c + QUIET + G, r + QUIET + G
            out.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{1 - 2 * G:.2f}" height="{1 - 2 * G:.2f}" rx="{RX}"/>')
    out.append('</g>')

    # Očesa: rahlo zaobljen okvir 7x7 (močnejše zaobljanje kvari branje pri nekaterih kamerah) in notranji kvadrat 3x3
    for (r0, c0) in [(0, 0), (0, n - 7), (n - 7, 0)]:
        x, y = c0 + QUIET, r0 + QUIET
        out.append(f'<path fill="{EYE}" fill-rule="evenodd" d="M{x+0.7},{y} h5.6 a0.7,0.7 0 0 1 0.7,0.7 v5.6 a0.7,0.7 0 0 1 -0.7,0.7 h-5.6 a0.7,0.7 0 0 1 -0.7,-0.7 v-5.6 a0.7,0.7 0 0 1 0.7,-0.7 z '
                   f'M{x+1.35},{y+1} h4.3 a0.35,0.35 0 0 1 0.35,0.35 v4.3 a0.35,0.35 0 0 1 -0.35,0.35 h-4.3 a0.35,0.35 0 0 1 -0.35,-0.35 v-4.3 a0.35,0.35 0 0 1 0.35,-0.35 z"/>')
        out.append(f'<rect x="{x+2}" y="{y+2}" width="3" height="3" rx="0.45" fill="{PUPIL}"/>')

    # Logotip: svetla ploščica z RX iz kock
    tx, ty = lx0 + QUIET, ly0 + QUIET
    out.append(f'<rect x="{tx+0.15}" y="{ty+0.15}" width="{lw-0.3}" height="{lh-0.3}" rx="1.1" fill="{PAPER}" stroke="{INK}" stroke-width="0.22"/>')
    px = min((lw - 1.6) / 11, (lh - 1.6) / 7)
    ox = tx + (lw - 11 * px) / 2
    oy = ty + (lh - 7 * px) / 2
    for letter, dx, col in ((R, 0, INK), (X, 6, ACC)):
        for j, row in enumerate(letter):
            for i, ch in enumerate(row):
                if ch == '1':
                    out.append(f'<rect x="{ox+(dx+i)*px+0.04:.3f}" y="{oy+j*px+0.04:.3f}" width="{px-0.08:.3f}" height="{px-0.08:.3f}" rx="{px*0.18:.3f}" fill="{col}"/>')
    out.append('</svg>')
    return '\n'.join(out), n


def main():
    os.makedirs(OUT, exist_ok=True)
    svg, n = build()
    open(os.path.join(OUT, 'raxdev-qr.svg'), 'w').write(svg)
    print(f'QR {n}x{n} modulov za {URL} -> assets/qr/raxdev-qr.svg')


if __name__ == '__main__':
    main()
