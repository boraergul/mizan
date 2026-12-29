"""Şehir ve sokak çekimleri: tools/city/film.py'nin ana kareleri arasında geometriyle gezer, ışığı ve trafiği boyar."""
import json
import math
import cv2
import numpy as np
import OpenEXR

W, H, FAR = 1280, 720, 6000.0
grid = np.stack(np.meshgrid(np.arange(W), np.arange(H)), 2).astype(np.float32)


def ease(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


class View:
    """Bir sahnenin ana kareleri; istenen kamera için görüntü ve her noktanın dünya konumu."""

    def __init__(self, folder, label, info):
        self.folder, self.label, self.info = folder, label, info
        self.f = info['lens'] / 36 * W
        rays = np.dstack([(grid[..., 0] + 0.5 - W / 2) / self.f, -(grid[..., 1] + 0.5 - H / 2) / self.f, -np.ones((H, W), np.float32)])
        self.rays = rays / np.linalg.norm(rays, axis=2, keepdims=True)
        self.keys = {}

    def world(self, m, d):
        return (self.rays * d[..., None]) @ m[:3, :3].T.astype(np.float32) + m[:3, 3].astype(np.float32)

    def key(self, i):
        if i not in self.keys:
            for old in [k for k in self.keys if k < i - 1]:
                del self.keys[old]
            path = f'{self.folder}/{self.label}{i:02d}'
            with OpenEXR.File(f'{path}.exr', separate_channels=True) as f:
                d = np.minimum(next(iter(f.channels().values())).pixels.astype(np.float32), FAR)
            m = np.array(self.info['keys'][i])
            self.keys[i] = cv2.imread(f'{path}.png'), d, m, self.world(m, d)
        return self.keys[i]

    def project(self, m, points):
        local = (points - m[:3, 3].astype(np.float32)) @ m[:3, :3].astype(np.float32)
        z = local[..., 2]
        safe = np.minimum(z, -1e-3)
        return local[..., 0] / -safe * self.f + W / 2 - 0.5, -local[..., 1] / -safe * self.f + H / 2 - 0.5, np.linalg.norm(local, axis=-1), z

    def depth(self, m, pair):
        """Ana karelerin noktalarını yeni kameraya döker; önde olan kalır."""
        flat = np.full(W * H, np.inf, np.float32)
        for i in pair:
            u, v, far, z = (a.ravel() for a in self.project(m, self.key(i)[3]))
            for du, dv in ((0, 0), (1, 0), (0, 1), (1, 1)):
                x, y = np.floor(u).astype(np.int32) + du, np.floor(v).astype(np.int32) + dv
                ok = (z < 0) & (x >= 0) & (x < W) & (y >= 0) & (y < H)
                np.minimum.at(flat, y[ok] * W + x[ok], far[ok])
        d = flat.reshape(H, W)
        hole = ~np.isfinite(d)
        d[hole] = 0
        for _ in range(40):
            if not hole.any():
                break
            grown = cv2.dilate(d, np.ones((3, 3), np.uint8))
            d[hole] = grown[hole]
            hole = d == 0
        d[hole] = FAR
        return cv2.medianBlur(d, 3)

    def at(self, k):
        m, t = np.array(self.info['path'][k]), k / (self.info['seconds'] * 24)
        times = self.info['times']
        i = min(int(np.searchsorted(times, t, 'right')) - 1, len(times) - 2)
        # Ana kareler eşit aralıklı kameralar değildir; pay, kameranın gittiği yola göredir.
        a, b = (np.array(self.info['keys'][j])[:3, 3] for j in (i, i + 1))
        part = float(np.clip(np.linalg.norm(m[:3, 3] - a) / max(np.linalg.norm(b - a), 1e-6), 0, 1))
        d = self.depth(m, (i, i + 1))
        world = self.world(m, d)
        total, img = 0, 0
        for j, share in ((i, 1 - part), (i + 1, part)):
            color, seen, km, _ = self.key(j)
            u, v, far, z = self.project(km, world)
            u, v = u.astype(np.float32), v.astype(np.float32)
            there = cv2.remap(seen, u, v, cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
            same = np.exp(-((there - far) / (0.02 * far + 0.02)) ** 2).astype(np.float32) * (z < 0)
            w = (cv2.GaussianBlur(same, (0, 0), 1.0) * share + 0.002 * share + 1e-6)[..., None]
            img = img + cv2.remap(color, u, v, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) * w
            total = total + w
        return np.clip(img / total, 0, 255), world, d, m


def lights(img):
    peak = img.max(axis=2)
    return np.clip((peak - 62) / 50, 0, 1)[..., None], peak[..., None]


def dark(img):
    lit, _ = lights(img)
    return np.minimum(img, 62) * (1 - 0.55 * lit) * np.array([0.80, 0.60, 0.46], np.float32)


def cold(img):
    lit, peak = lights(img)
    grey = img.mean(axis=2, keepdims=True)
    calm = (0.45 * img + 0.55 * grey) * np.array([1.12, 0.96, 0.82], np.float32)
    return calm * (1 - lit) + np.clip(peak * 1.25, 0, 255) * np.array([1.0, 0.95, 0.88], np.float32) * lit


def block(world):
    """Mahallelerin sırası: aynı blok birlikte söner ve yanar."""
    x, y, z = world[..., 0], world[..., 1], world[..., 2]
    # Cadde tabelaları iki mahalleye bölünmesin.
    x = np.where((np.abs(x) > 14) & (np.abs(x) < 19), np.sign(x) * 20, x)
    i, j = np.floor(x / 38 + 0.5), np.floor(y / 40 + 0.5)
    order = np.modf(np.abs(np.sin(i * 12.9898 + j * 78.233) * 43758.5453))[0].astype(np.float32)
    # Dev panolar tek parça yanar ve söner.
    front = (y > 86) & (y < 110) & (z > 26) & (z < 96)
    for a, b, at in ((-64, -16, 0.92), (17, 52, 0.55), (52, 104, 0.78)):
        order[front & (x > a) & (x < b)] = at
    return order


class CityShot:
    def __init__(self, folder, name):
        self.name, self.folder = name, f'{folder}/{name}'
        with open(f'{self.folder}/sehir.json') as f:
            self.info = json.load(f)
        self.street = self.info['kind'] == 'street'
        self.views = [View(self.folder, label, self.info) for label in ('ak' if self.street else 'a')]
        r = np.random.default_rng(3)
        self.cars = [(x, r.uniform(-120, 900), r.uniform(15, 26) * (1 if x < 0 else -1)) for x in r.choice([-7.0, -4.0, 4.0, 7.0], 170)]
        self.flying = [(r.uniform(-90, 90), r.uniform(60, 560), r.uniform(56, 150), r.uniform(-16, 16), k % 2) for k in range(22)]

    def frame(self, k):
        t = k / (self.info['seconds'] * 24)
        img, world, d, m = self.views[0].at(k)
        if self.street:
            return self.shutters(img, k, t)
        img = getattr(self, self.name)(img, world, d, t)
        return img + self.traffic(m, d, k / 24)

    # Kuleden yayılan dalga: ulaştığı mahalleler değişir.
    def wave(self, world, d, front, soft=26, origin=(0, 610)):
        away = np.minimum(np.hypot(world[..., 0] - origin[0], world[..., 1] - origin[1]), 720)
        away[d > FAR * 0.9] = 560
        # Binalar blok blok, yol ve sis yumuşakça değişir.
        ground = (world[..., 2] < 6) | (d > FAR * 0.9)
        away = np.where(ground, np.minimum(away, 600) + 65, away + block(world) * 130)
        m = np.clip((front - away) / np.where(ground, 200, soft) + np.where(ground, 0.5, 0), 0, 1)
        return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.8)[..., None]

    @staticmethod
    def tower(world):
        x, y, z = world[..., 0], world[..., 1], world[..., 2]
        return ((np.abs(x) < 46) & (y > 560) & (y < 660) & (z > 8)).astype(np.float32)[..., None]

    @staticmethod
    def board(world):
        """Caddenin solundaki dev pano."""
        x, y, z = world[..., 0], world[..., 1], world[..., 2]
        return ((x > -60) & (x < -18) & (y > 88) & (y < 108) & (z > 41) & (z < 93)).astype(np.float32)[..., None]

    def a1(self, img, world, d, t):
        m = self.wave(world, d, 980 * float(np.clip((t - 0.2) / 0.66, 0, 1)))
        return img * (1 - m) + dark(img) * m

    def a4(self, img, world, d, t):
        # Önce kule yanar, sonra soğuk ışık mahalle mahalle geri gelir, en son pano.
        up = float(ease((t - 0.08) / 0.1)) * (0.75 + 0.25 * math.cos(t * 260) if t < 0.2 else 1)
        m = self.wave(world, d, 980 * float(np.clip((t - 0.15) / 0.62, 0, 1)))
        m = np.maximum(m * (1 - self.tower(world)), self.tower(world) * up)
        board = self.board(world)
        m = m * (1 - board) + board * float(ease((t - 0.8) / 0.05))
        return dark(img) * (1 - m) + (cold(img) * (1 - board) + img * board) * m

    def d2(self, img, world, d, t):
        return img * 0.2 + cold(img) * 0.8

    e1 = d2

    def f2(self, img, world, d, t):
        m = self.wave(world, d, 980 * float(np.clip((t - 0.06) / 0.62, 0, 1)), origin=(0, -60))
        out = (img * 0.15 + cold(img) * 0.85) * (1 - m) + img * m
        gone = (self.tower(world) + self.board(world)) * float(ease((t - 0.62) / 0.05)) * (1 if t > 0.7 or math.sin(t * 700) > -0.2 else 0.3)
        return out * (1 - gone) + dark(img) * gone

    def f4(self, img, world, d, t):
        lit, _ = lights(img)
        lit = lit * (d < FAR * 0.9)[..., None] * np.where(world[..., 2] < 6, 0.25 + 0.75 * t, block(world) < 0.25 + 0.75 * t)[..., None]
        glow = np.array([0.94, 1.02, 1.12], np.float32) * (0.82 + 0.4 * float(ease(t)))
        return img * (1 - 0.68 * lit) * glow

    def g3(self, img, world, d, t):
        keep = np.maximum(self.tower(world), self.board(world))
        return self.f4(img, world, d, t) * (1 - keep) + img * keep

    def traffic(self, m, d, seconds):
        """Caddedeki farlar ve uçan araçlar; binanın arkasında kalan görünmez."""
        layer = np.zeros((H, W, 3), np.float32)
        view = self.views[0]

        def spot(a, b, color, size):
            u, v, far, z = view.project(m, np.array([a, b], np.float32))
            if z.max() > -1 or not (0 <= u[0] < W and 0 <= v[0] < H) or far[0] > d[int(v[0]), int(u[0])] + 4:
                return
            wide = size * view.f / far[0]
            fade = min(1.0, wide / 1.0 + 0.25) * math.exp(-far[0] / 600)
            cv2.line(layer, (int(u[0] * 8), int(v[0] * 8)), (int(u[1] * 8), int(v[1] * 8)), [float(c * fade) for c in color], max(1, round(wide)), cv2.LINE_AA, 3)
        for x, y, speed in self.cars:
            y = (y + 120 + speed * seconds) % 1020 - 120
            white = speed < 0
            for side in (-0.7, 0.7):
                spot((x + side, y, 0.9), (x + side, y + (3.2 if white else 1.2), 0.9), (150, 205, 255) if white else (30, 40, 235), 0.55)
        for x, y, z, speed, white in self.flying:
            y = (y - 40 + speed * seconds) % 540 + 40
            spot((x - 0.8, y, z), (x + 0.8, y, z), (255, 235, 215) if white else (60, 60, 255), 0.7)
        return layer

    def shutters(self, open_, k, t):
        shut, world, _, _ = self.views[1].at(k)
        opening = self.name == 'f3'
        x, y, z = world[..., 0], world[..., 1], world[..., 2]
        sides = []
        for side in (-1, 1):
            shops = [s for s in self.info['shops'] if s[0] == side]
            level = np.zeros((H, W), np.float32)
            for i, (_, a, b) in enumerate(shops):
                turn = (i if not opening else len(shops) - 1 - i) + (0.5 if side > 0 else 0)
                down = float(ease((t - 0.05 - 0.052 * turn) / 0.17))
                level[(y >= a) & (y < b)] = 1 - down if opening else down
            sides.append(level)
        near = np.clip(x / 3 * 0.5 + 0.5, 0, 1)
        level = sides[0] * (1 - near) + sides[1] * near
        soft = cv2.GaussianBlur(level, (0, 0), 3)
        front = (np.abs(x) > 4.5) & (np.abs(x) < 5.15) & (z > 0.2) & (z < 3.4)
        mask = np.where(front, np.clip((z - (3.35 - 3.15 * level)) / 0.03, 0, 1), soft).astype(np.float32)[..., None]
        return open_ * (1 - mask) + shut * mask
