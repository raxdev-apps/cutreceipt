#!/usr/bin/env python3
"""Preveri berljivost kode QR z ZXing (isti bralnik kot večina telefonov Android), v več velikostih,
zamegljeno in pod kotom.  Uporaba: python3 tools/check-qr.py assets/qr/raxdev-qr.png [URL]
Potrebuje: pip install zxing-cpp opencv-python-headless"""
import sys, cv2, numpy as np, zxingcpp
img = cv2.imread(sys.argv[1]); want = sys.argv[2] if len(sys.argv) > 2 else 'https://raxdev-apps.github.io/'
ok = True
def test(name, im):
    global ok
    hit = any(r.text == want for r in zxingcpp.read_barcodes(im)); ok &= hit
    print(f'{name:>14}: {"OK" if hit else "NAPAKA"}')
for px in (1200, 600, 300, 150, 100, 80):
    test(f'{px} px', cv2.copyMakeBorder(cv2.resize(img, (px, px), interpolation=cv2.INTER_AREA), 30, 30, 30, 30, cv2.BORDER_CONSTANT, value=(40, 30, 25)))
b = cv2.GaussianBlur(cv2.resize(img, (300, 300)), (5, 5), 0); h, w = b.shape[:2]
M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32([[30, 10], [w - 10, 40], [w - 40, h - 20], [10, h - 5]]))
test('zamegljeno+kot', cv2.warpPerspective(b, M, (w, h), borderValue=(40, 30, 25)))
sys.exit(0 if ok else 1)
