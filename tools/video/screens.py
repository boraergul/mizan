"""Videolardaki ekranların yazısı. Görüntü iki dilde ortak olduğu için yalnız kayıt, adres ve sayı yazar; hepsi kurgusaldır."""
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2')
AMBER, COLD, RED = (74, 174, 243), (255, 243, 232), (94, 107, 255)  # BGR
HOSTS = ['dogu-hatti', 'bati-hatti', 'cekirdek', 'liman', 'su-idaresi', 'hastane', 'tramvay', 'trafo-04', 'sinyal', 'belediye', 'korfez-fm']
NAMES = ['AKSOY N.', 'KOC S.', 'TEKIN S.', 'ASLAN D.', 'ARAS C.', 'UCAR K.', 'SONMEZ E.', 'ER H.', 'GUN M.', 'SEZER T.', 'AY P.', 'TAS A.']


def ip(r):
    return f"{r.choice(['192.0.2', '198.51.100', '203.0.113'])}.{r.randint(2, 254)}"


def network(r, n):
    if r.random() < 0.14:
        return f'--- {r.choice(HOSTS)} link state change'
    ms = r.randint(2, 48)
    return f"02:{14 + n // 60 % 40:02d}:{n % 60:02d}  {r.choice(HOSTS):<11}{ip(r):<16}{'DROP' if r.random() < 0.08 else 'ok':<5}{ms:>3} ms"


def tool(r, n):
    kind = n % 9
    if kind == 0:
        return f'$ tunel {ip(r)} 443'
    if kind in (1, 2, 3):
        return f"  {r.choice([22, 443, 514, 802, 990]):<4} open   {r.randbytes(6).hex(':')}"
    return f"{n * 16 % 65536:04x}  {r.randbytes(4).hex(' ')}  {r.randbytes(4).hex(' ')}  |{''.join(r.choice('abcdefD.K#.. ') for _ in range(8))}|"


def ledger(r, n):
    state = r.random()
    return f"{118204 + n}  {r.choice(NAMES):<10}{r.randbytes(4).hex()}  {'UY' if state < 0.22 else 'OK' if state < 0.95 else 'SILINDI'}"


def device(r, n):
    return f"{n:03d} {r.randbytes(5).hex(' ')}"


def style(name):
    """Döner: satır üreten, satır sayısı, saniyede satır, renk, grafik mi."""
    if name.startswith('w'):
        i = int(name[1]) * 3 + int(name[2])
        return ledger, 13, 2.2 + i % 4, COLD, i in (4, 7, 11)
    if name == 'kucuk':
        return device, 6, 1.5, AMBER, False
    return (network, 15, 3.0 + int(name[1]) * 0.7, AMBER, False) if name[0] == 's' else (tool, 15, 4.0, AMBER, False)


class Screen:
    def __init__(self, info):
        self.name, self.corners, self.power = info['name'], np.array(info['corners']), info['power']
        wide = np.linalg.norm(self.corners[1] - self.corners[0]) / np.linalg.norm(self.corners[3] - self.corners[0])
        self.h = 540
        self.w = int(self.h * wide)
        self.line, self.rows, self.speed, self.color, self.graph = style(self.name)
        self.font = ImageFont.truetype(FONT, int(self.h / (self.rows + 1) * 0.74))
        self.cache = (None, None)

    def text(self, n):
        return self.line(random.Random(f'{self.name}{n}'), n)

    def draw(self, second):
        """Yazı bir uç birimdeki gibi akar: son satır harf harf yazılır, dolunca hepsi bir satır yukarı kayar."""
        at = 40 + second * self.speed
        last, typed = int(at), at % 1
        if self.graph:
            return self.chart(second)
        key = (last, int(typed * 12))
        if self.cache[0] == key:
            return self.cache[1]
        img = Image.new('L', (self.w, self.h), 0)
        d, step = ImageDraw.Draw(img), self.h / (self.rows + 1)
        for k in range(self.rows):
            n = last - self.rows + 1 + k
            s = self.text(n)
            if n == last:
                s = s[:int(len(s) * min(1, typed * 1.6))]
                x = step * 0.6 + d.textlength(s, font=self.font)
                d.rectangle((x + 3, step * (k + 0.55), x + step * 0.45, step * (k + 1.3)), fill=230)
            strong = 'DROP' in s or 'UY' in s or s.startswith('$') or 'SILINDI' in s
            d.text((step * 0.6, step * (k + 0.45)), s, fill=255 if strong else 175, font=self.font)
        out = (np.asarray(img, np.float32) / 255)[..., None] * np.array(self.color, np.float32)
        self.cache = (key, out)
        return out

    def chart(self, second):
        img = Image.new('L', (self.w, self.h), 0)
        d = ImageDraw.Draw(img)
        r = random.Random(self.name)
        for k in range(1, 6):
            d.line((30, k * 90, self.w - 30, k * 90), fill=45, width=2)
        for row in range(3):
            a, b, c = r.uniform(0.5, 2), r.uniform(2, 5), r.uniform(0, 6)
            pts = [(30 + k * (self.w - 60) / 90, 120 + row * 150 - 38 * np.sin(a * (k / 14 + second * 0.5) + c) - 20 * np.sin(b * (k / 14 + second * 0.5))) for k in range(91)]
            d.line(pts, fill=(230, 150, 105)[row], width=5)
        d.text((40, 440), '03:12', fill=220, font=ImageFont.truetype(FONT, 70))
        return (np.asarray(img, np.float32) / 255)[..., None] * np.array(self.color, np.float32)
