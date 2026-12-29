"""Blender karelerinden video: ara kareleri üretir, ekranlara yazıyı yazar, ışıma, yağmur ve gren ekler, sesi bindirir.
python compose.py <kare klasörü> <derinlik klasörü> <public/video> <video adı...>

Derinliği çizilmiş çekimlerde ara kare geometriyle kurulur: her nokta iki komşu kareye izdüşürülür, görüntü bükülmez.
Derinliği olmayan çekimler (şehir, sokak) optik akışa düşer."""
import json
import os
import subprocess
import sys
import cv2
import numpy as np
import OpenEXR

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../audio'))
from render_times import FPS, SECONDS  # noqa: E402
from score import soundtrack  # noqa: E402
from cityshot import CityShot  # noqa: E402
from screens import Screen  # noqa: E402

W, H, OUT = 1280, 720, 24
VIDEOS = {
    'acilis': 'a1 a2 a3 a4 a5 a6', 'imza': 'i1 i2', 'dun': 'd1 d2 d3', 'satilik': 's1 s2', 'emir': 'e1 e2',
    'bekci': 'b1 b2 b3', 'finalsehir': 'f1 f2 f3 f4', 'finaldeniz': 'g1 g2 g3 g4',
}
OUTDOOR = {'a1', 'a4', 'd1', 'd2', 'e1', 'f2', 'f3'}
ROOMS = {'a5', 'a6', 'd3', 's2', 'i1', 'i2', 'g1', 'g4'}
POSTER = {'acilis': 5, 'imza': 20, 'dun': 9, 'satilik': 7, 'emir': 12, 'bekci': 27, 'finalsehir': 22, 'finaldeniz': 27}
grid = np.stack(np.meshgrid(np.arange(960), np.arange(540)), 2).astype(np.float32)
flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
rng = np.random.default_rng(7)
grain = [rng.normal(0, 2.6, (H, W, 1)).astype(np.float32) for _ in range(6)]
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
vignette = (1 - 0.42 * np.clip(((x / W - 0.5) ** 2 * 1.5 + (y / H - 0.5) ** 2 * 1.7) * 1.6, 0, 1))[..., None]
drops = [(rng.uniform(0, W * 1.1), rng.uniform(0, H), rng.uniform(0.6, 1.4)) for _ in range(150)]


def between(a, b, ab, ba, t):
    if t == 0:
        return a
    left = cv2.remap(a, grid - ab * t, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    right = cv2.remap(b, grid - ba * (1 - t), None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(left, 1 - t, right, t, 0)


class Space:
    """Bir çekimin geometrisi: kamera yolu, derinlik ve ekranlar."""

    def __init__(self, folder, seconds):
        self.folder, self.seconds = folder, seconds
        with open(f'{folder}/bilgi.json') as f:
            self.info = json.load(f)
        self.screens = [Screen(s) for s in self.info['screens']]
        f = self.info['lens'] / 36 * 960
        self.f = f
        rays = np.dstack([(grid[..., 0] + 0.5 - 480) / f, -(grid[..., 1] + 0.5 - 270) / f, -np.ones((540, 960), np.float32)])
        self.rays = rays / np.linalg.norm(rays, axis=2, keepdims=True)

    def depth(self, label):
        with OpenEXR.File(f'{self.folder}/{label}.exr', separate_channels=True) as f:
            return next(iter(f.channels().values())).pixels.astype(np.float32)

    def matrix(self, label):
        return np.array(self.info['cameras'][label])

    def project(self, label, points):
        """Dünya noktalarının karedeki yeri ve uzaklığı."""
        m = self.matrix(label)
        local = (points - m[:3, 3]) @ m[:3, :3]
        z = np.minimum(local[..., 2], -1e-4)
        return local[..., 0] / -z * self.f + 479.5, -local[..., 1] / -z * self.f + 269.5, np.linalg.norm(local, axis=-1)

    def view(self, k, i, t, images, depths):
        """24 karelik zamanda `k` anı: iki komşu Blender karesi bu ana göre yeniden dizilir."""
        label = f'{k:04d}'
        m, d = self.matrix(label), self.depth(label)
        world = (self.rays * d[..., None]) @ m[:3, :3].T + m[:3, 3]
        colors, weights = [], []
        for j, part in ((i, 1 - t), (i + 1, t)):
            u, v, far = self.project(f'k{j:04d}', world)
            u, v = u.astype(np.float32), v.astype(np.float32)
            colors.append(cv2.remap(images[j], u, v, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32))
            seen = cv2.remap(depths(j), u, v, cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
            same = np.exp(-((seen - far) / (0.015 * far + 0.01)) ** 2).astype(np.float32)
            weights.append(cv2.GaussianBlur(same, (0, 0), 1.2) * part + 0.002 * part + 1e-6)
        total = weights[0] + weights[1]
        return (colors[0] * weights[0][..., None] + colors[1] * weights[1][..., None]) / total[..., None], world, d, m

    def outside(self, img, world, m, view):
        """Odanın penceresinden görünen şehir: sonsuz uzakta sayılır, odak dışı olduğu için yumuşaktır."""
        go = world - m[:3, 3]
        ahead = np.maximum(go[..., 1], 1e-3)
        f = view.shape[1] * 31 / 36 * 0.82
        u = view.shape[1] / 2 + f * (go[..., 0] / ahead + 0.02)
        v = view.shape[0] / 2 - f * (go[..., 2] / ahead - 0.13)
        seen = cv2.remap(view, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        mask = cv2.GaussianBlur((world[..., 1] > 3).astype(np.float32), (0, 0), 0.8)[..., None]
        return img * (1 - mask) + seen * mask

    def write(self, img, k, world, d, m):
        """Ekran yüzeylerine okunan yazıyı koyar; önünden geçen eşya yazıyı örter."""
        for s in self.screens:
            c = s.corners
            if np.dot(np.cross(c[3] - c[0], c[1] - c[0]), m[:3, 3] - c[0]) <= 0 or np.all(((c - m[:3, 3]) @ m[:3, 2]) > -0.05):
                continue
            right, down = c[1] - c[0], c[3] - c[0]
            normal = np.cross(right, down)
            normal /= np.linalg.norm(normal)
            # Camın önünde duran her şey yazıyı örter; ekranın kenarı ise köşelerden, pürüzsüz çizilir.
            height = (world - c[0]) @ normal
            height *= np.sign((m[:3, 3] - c[0]) @ normal)
            front = cv2.medianBlur((height > 0.004 + 0.002 * d).astype(np.uint8), 3).astype(np.float32)
            u, v, _ = self.project(f'{k:04d}', c)
            scale = W / 960
            quad = np.stack([(u + 0.5) * scale - 0.5, (v + 0.5) * scale - 0.5], 1).astype(np.float32)
            if np.any(((c - m[:3, 3]) @ m[:3, 2]) > -0.05):
                continue
            h = cv2.getPerspectiveTransform(np.array([[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]], np.float32), quad)
            # Küçük görünen ekranda yazı önce küçültülür, yoksa titrer.
            shown = max(np.linalg.norm(quad[1] - quad[0]), 1)
            page = s.draw(k / OUT)
            if s.w / shown > 1.3:
                page = cv2.GaussianBlur(page, (0, 0), 0.42 * s.w / shown)
            text = cv2.warpPerspective(page, h, (W, H), flags=cv2.INTER_LINEAR)
            mask = np.zeros((H, W), np.uint8)
            cv2.fillConvexPoly(mask, np.round(np.clip(quad, -4000, 4000) * 16).astype(np.int32), 255, cv2.LINE_AA, 4)
            mask = mask.astype(np.float32) / 255 * (1 - cv2.GaussianBlur(cv2.resize(front, (W, H), interpolation=cv2.INTER_LINEAR), (0, 0), 0.7))
            if mask.sum() < 20:
                continue
            focus = self.info['focus'] and self.info['focus'][f'{k:04d}']
            if focus:
                # Odak dışında kalan ekran, Blender'ın mercek ayarıyla aynı ölçüde bulanır.
                far, lens = np.linalg.norm(c.mean(0) - m[:3, 3]), self.info['lens'] / 1000
                spot = lens ** 2 / self.info['fstop'] / (focus - lens) * abs(far - focus) / far / 0.036 * W
                if spot > 1:
                    text, mask = (cv2.GaussianBlur(x, (0, 0), spot / 3.2) for x in (text, mask))
            tint = np.array(s.color, np.float32)
            power = s.power[k]
            glass = tint * 0.06 * min(1, power)
            img = img * (1 - mask[..., None]) + (glass + text * 1.7 * min(1, power / 0.5)) * mask[..., None]
        return img


def finish(img, k, outdoor, light):
    small = cv2.resize(np.clip(img - 120, 0, 255), (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    glow = cv2.GaussianBlur(small, (0, 0), 5) + 0.7 * cv2.GaussianBlur(small, (0, 0), 18)
    img += cv2.resize(glow, (W, H)) * 0.75
    if outdoor:
        streaks = np.zeros((H, W), np.uint8)
        for px, py, z in drops:
            yy = (py + k * 30 * z) % (H + 60) - 30
            xx = (px - k * 2.4 * z) % (W * 1.1)
            cv2.line(streaks, (int(xx), int(yy)), (int(xx - 3 * z), int(yy + 34 * z)), int(46 * z), 1, cv2.LINE_AA)
        img += streaks[..., None] * np.array([1.0, 0.92, 0.82], np.float32)
    img = img * vignette + grain[k % 6]
    return np.clip(img * light, 0, 255).astype(np.uint8)


def large(img):
    return cv2.resize(img, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)


def shot(folder, depth, name, only=None):
    seconds, fps = SECONDS[name], FPS[name]
    if os.path.exists(f'{folder}/{name}/sehir.json'):
        city, total = CityShot(folder, name), seconds * OUT
        for k in only or range(total):
            yield finish(city.frame(k), k, name in OUTDOOR, min(1, (k + 1) / (OUT * 0.5), (total - k) / (OUT * 0.5)))
        return
    frames = [cv2.imread(f'{folder}/{name}/{k:04d}.png') for k in range(seconds * fps + 1)]
    if os.path.exists(f'{depth}/{name}/bilgi.json'):
        space, cache = Space(f'{depth}/{name}', seconds), {}
        window = None
        if name in ROOMS:
            window = cv2.imread(f"{folder}/{'pencere-gun' if name == 'g4' else 'pencere'}.png").astype(np.float32)
            bright = np.clip(window - 130, 0, 255) * 1.7
            window = cv2.GaussianBlur(window, (0, 0), 5 * window.shape[1] / 1920) * 0.7 + cv2.GaussianBlur(bright, (0, 0), 6 * window.shape[1] / 1920)

        def depths(j):
            if j not in cache:
                cache.clear() if len(cache) > 3 else None
                cache[j] = space.depth(f'k{j:04d}')
            return cache[j]
        total = seconds * OUT
        for k in only or range(total):
            p = k / OUT * fps
            i = min(int(p), len(frames) - 2)
            img, world, d, m = space.view(k, i, p - i, frames, depths)
            if window is not None:
                img = space.outside(img, world, m, window)
            edge = min(1, (k + 1) / (OUT * 0.5), (total - k) / (OUT * 0.5))
            yield finish(space.write(large(img), k, world, d, m), k, name in OUTDOOR, edge)
        return
    gray = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]
    total, at, pair = seconds * OUT, -1, None
    for k in range(total):
        p = k / OUT * fps
        i = min(int(p), len(frames) - 2)
        if i != at:
            at, pair = i, (flow.calc(gray[i], gray[i + 1], None), flow.calc(gray[i + 1], gray[i], None))
        # Her çekim kısa bir kararma ile açılır ve kapanır.
        edge = min(1, (k + 1) / (OUT * 0.5), (total - k) / (OUT * 0.5))
        yield finish(large(between(frames[i], frames[i + 1], *pair, p - i)), k, name in OUTDOOR, edge)


if __name__ == '__main__':
    cv2.setNumThreads(2)
    folder, depth, out = sys.argv[1:4]
    for video in sys.argv[4:]:
        shots = VIDEOS[video].split()
        sound = f'/tmp/ses-{video}.wav'
        soundtrack(video, sound)
        encode = subprocess.Popen([
            'ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(OUT), '-i', '-', '-i', sound,
            '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', '-tile-columns', '2', '-threads', '4', '-deadline', 'good', '-cpu-used', '4',
            '-pix_fmt', 'yuv420p', '-c:a', 'libopus', '-b:a', '96k', '-shortest', f'{out}/{video}.webm'], stdin=subprocess.PIPE)
        n = 0
        for name in shots:
            for frame in shot(folder, depth, name):
                encode.stdin.write(frame.tobytes())
                if n == POSTER[video] * OUT:
                    cv2.imwrite(f'{out}/{video}.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 82])
                n += 1
        encode.stdin.close()
        encode.wait()
        print('hazır', video, n / OUT, flush=True)
