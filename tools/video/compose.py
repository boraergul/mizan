"""Blender karelerinden video: ara kareleri optik akışla üretir, ışıma, yağmur ve gren ekler, sesi bindirir.
python compose.py <kare klasörü> <public/video> <video adı...>"""
import os
import subprocess
import sys
import cv2
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../audio'))
from render_times import FPS, SECONDS  # noqa: E402
from score import soundtrack  # noqa: E402

W, H, OUT = 1280, 720, 24
VIDEOS = {
    'acilis': 'a1 a2 a3 a4 a5 a6', 'imza': 'i1 i2', 'dun': 'd1 d2 d3', 'satilik': 's1 s2', 'emir': 'e1 e2',
    'bekci': 'b1 b2 b3', 'finalsehir': 'f1 f2 f3 f4', 'finaldeniz': 'g1 g2 g3 g4',
}
OUTDOOR = {'a1', 'a4', 'd1', 'd2', 'e1', 'f2', 'f3', 'f4', 'g3'}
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


def finish(img, k, outdoor, light):
    img = cv2.resize(img, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)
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


def shot(folder, name):
    seconds, fps = SECONDS[name], FPS[name]
    frames = [cv2.imread(f'{folder}/{name}/{k:04d}.png') for k in range(seconds * fps + 1)]
    gray = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in frames]
    total, at, pair = seconds * OUT, -1, None
    for k in range(total):
        p = k / OUT * fps
        i = min(int(p), len(frames) - 2)
        if i != at:
            at, pair = i, (flow.calc(gray[i], gray[i + 1], None), flow.calc(gray[i + 1], gray[i], None))
        # Her çekim kısa bir kararma ile açılır ve kapanır.
        edge = min(1, (k + 1) / (OUT * 0.5), (total - k) / (OUT * 0.5))
        yield finish(between(frames[i], frames[i + 1], *pair, p - i), k, name in OUTDOOR, edge)


if __name__ == '__main__':
    cv2.setNumThreads(2)
    folder, out = sys.argv[1:3]
    for video in sys.argv[3:]:
        shots = VIDEOS[video].split()
        sound = f'/tmp/ses-{video}.wav'
        soundtrack(video, sound)
        encode = subprocess.Popen([
            'ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(OUT), '-i', '-', '-i', sound,
            '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', '-tile-columns', '2', '-threads', '4', '-deadline', 'good', '-cpu-used', '4',
            '-pix_fmt', 'yuv420p', '-c:a', 'libopus', '-b:a', '96k', '-shortest', f'{out}/{video}.webm'], stdin=subprocess.PIPE)
        n = 0
        for name in shots:
            for frame in shot(folder, name):
                encode.stdin.write(frame.tobytes())
                if n == POSTER[video] * OUT:
                    cv2.imwrite(f'{out}/{video}.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 82])
                if video == 'acilis' and n == OUT:
                    cv2.imwrite(f'{out}/baslik.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 86])
                n += 1
        encode.stdin.close()
        encode.wait()
        print('hazır', video, n / OUT, flush=True)
