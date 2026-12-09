#!/usr/bin/env python3
"""Pripravi posnetek zaslona za katalog (WebP, majhna datoteka).

Uporaba:
  python3 tools/make-screen.py posnetek.png casino-tycoon            -> namizni posnetek
  python3 tools/make-screen.py posnetek.png casino-tycoon --mobile   -> mobilni posnetek

Namizni:  16:10, 1280x800, obrezano od zgoraj (glava strani ostane vidna)
          -> assets/screens/<id>.webp            (catalog.json: screens.desktop)
Mobilni:  9:19.5, 420x910, obrezano od zgoraj; okvir telefona nariše CSS
          -> assets/screens/<id>-m.webp          (catalog.json: screens.mobile)
Možnost:  --fit  namizni posnetek vstavi celega na temno ozadje (brez obrezovanja)

Najboljši viri: namizni posnetek pri 1280x800 ali 1440x900,
mobilni pri 390x844 z gostoto 2 (Chrome DevTools -> Toggle device toolbar).
Potrebuje Pillow:  pip install pillow
"""
import sys, os
from PIL import Image

BG = (28, 24, 21)


def crop_top(im, ratio):
    w, h = im.size
    if w / h > ratio:
        nw = int(h * ratio)
        return im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    return im.crop((0, 0, w, int(w / ratio)))


def save(out, dest, limit):
    for q in (84, 76, 68, 60, 52):
        out.save(dest, 'WEBP', quality=q, method=6)
        if os.path.getsize(dest) <= limit:
            break
    print(f'{dest}  {os.path.getsize(dest) // 1024} KB  (kakovost {q})')


def main():
    argv = sys.argv[1:]
    args = [a for a in argv if not a.startswith('--')]
    if len(args) != 2:
        sys.exit(__doc__)
    src, name = args
    im = Image.open(src).convert('RGB')
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'screens')
    if '--mobile' in argv:
        out = crop_top(im, 420 / 910).resize((420, 910), Image.LANCZOS)
        save(out, os.path.join(base, name + '-m.webp'), 70_000)
        return
    W, H = 1280, 800
    if '--fit' in argv:
        im.thumbnail((W, H), Image.LANCZOS)
        out = Image.new('RGB', (W, H), BG)
        out.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    else:
        out = crop_top(im, W / H).resize((W, H), Image.LANCZOS)
    save(out, os.path.join(base, name + '.webp'), 120_000)


if __name__ == '__main__':
    main()
