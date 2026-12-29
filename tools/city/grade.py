"""Çizilen şehirden oyunun iki resmi: sicak.webp olağan gece, soguk.webp Mizan'ın ışığı altındaki aynı şehir.
python grade.py <kaynak.png> <public/city>"""
import os
import sys
import cv2
import numpy as np

src, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
a = cv2.imread(src).astype(np.float32)
W = a.shape[1]
# Çatıdaki iki neon yazı.
ROOFS = ((715, 165, 955, 255), (1030, 165, 1365, 250))


def finish(img):
    # Işıma iki resimde aynıdır; yoksa pencere pencere geçişte karolar görünür.
    hot = np.clip(a - 105, 0, 255)
    for w, s in ((.55, 5), (.5, 18), (.45, 60)):
        img = img + .62 * w * cv2.GaussianBlur(hot, (0, 0), s * W / 1600)
    return np.clip(img, 0, 255).astype(np.uint8)


# Yalnız ışık veren yerler soğur; sis ve beton aynı kalır, geçişte dikiş görünmez.
peak = a.max(axis=2)
lit = np.clip((peak - 62) / 50, 0, 1)[..., None]
# İlan panoları ve cadde kendi renginde kalır: soldan, üstten, sağdan, alttan.
for x1, y1, x2, y2 in ((430, 380, 750, 830), (1150, 520, 1355, 805), (1390, 545, 1815, 715), (890, 580, 1060, 1080), *ROOFS):
    lit[y1:y2, x1:x2] = 0
cold = np.clip(peak * 1.5, 0, 255)[..., None] * np.array([1.0, .95, .88], np.float32)
cv2.imwrite(f'{out}/sicak.webp', finish(a), [cv2.IMWRITE_WEBP_QUALITY, 84])
cv2.imwrite(f'{out}/soguk.webp', finish(a * (1 - lit) + cold * lit), [cv2.IMWRITE_WEBP_QUALITY, 84])
