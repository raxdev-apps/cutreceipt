#!/usr/bin/env python3
"""Ustvari podstrani izdelkov: izdelki/<id>/index.html za vsak projekt v catalog.json.

Uporaba (iz korena repozitorija):  python3 tools/make-pages.py
Zaženite ob vsakem novem projektu ali spremembi glave/noge v index.html.
Vsebina podstrani se izriše iz catalog.json (projekt.page), zato za spremembo besedil
ali slik ni treba znova zagnati skripte.
Podstran uporablja <base href="../../">, zato vse poti kažejo na koren strani.
"""
import json, os, re, html

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def main():
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    cat = json.load(open(os.path.join(ROOT, 'catalog.json'), encoding='utf-8'))
    head_end = src.index('</header>') + len('</header>')
    top = src[:head_end]
    tail = src[src.index('<!-- 11. Noga -->'):]

    # Glava: <base>, brez intra in modulepreload, drug vstopni skript.
    top = top.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../../">', 1)
    top = re.sub(r"try\{if\(!localStorage\.getItem\('rx_intro_seen'\).*?catch\(e\)\{\}", '', top, count=1, flags=re.S)
    top = top.replace('<link rel="modulepreload" href="assets/js/main.js">\n', '')
    top = top.replace('<script type="module" src="assets/js/main.js"></script>', '<script type="module" src="assets/js/product.js"></script>')
    top = re.sub(r'<link rel="canonical"[^>]*>', '<link rel="canonical" href="https://raxdev-apps.github.io/izdelki/{ID}/">', top)
    top = re.sub(r'<meta property="og:url"[^>]*>', '<meta property="og:url" content="https://raxdev-apps.github.io/izdelki/{ID}/">', top)
    top = re.sub(r'<title>.*?</title>', '<title>{NAME} · RAXDEV</title>', top, count=1, flags=re.S)
    top = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="{DESC}">', top, count=1)
    top = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="{NAME} · RAXDEV">', top, count=1)
    top = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="{DESC}">', top, count=1)
    top = top.replace('<body>', '<body data-product="{ID}">', 1)
    # V podstrani logotip vodi na glavno stran.
    top = top.replace('<a href="#vrh" class="brand"', '<a href="./" class="brand"', 1)

    tail = tail.replace('<a href="#vrh" data-i18n="footer.top">', '<a href="izdelki/{ID}/#vsebina" data-i18n="footer.top">', 1)
    body = '\n<main id="vsebina" class="product">\n  <noscript><section class="wrap section"><h1>{NAME}</h1><p>{DESC}</p></section></noscript>\n</main>\n\n'

    count = 0
    for p in cat['projects']:
        d = (p.get('desc') or {}).get('sl') or ''
        page = (top + body + tail)
        page = page.replace('{ID}', p['id']).replace('{NAME}', html.escape(p['name'])).replace('{DESC}', html.escape(d, quote=True))
        out = os.path.join(ROOT, 'izdelki', p['id'])
        os.makedirs(out, exist_ok=True)
        open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)
        count += 1
    print(f'Ustvarjenih podstrani: {count} (izdelki/<id>/index.html)')


if __name__ == '__main__':
    main()
