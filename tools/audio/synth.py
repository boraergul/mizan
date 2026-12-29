"""Oyunun bütün sesleri burada numpy ile üretilir; dışarıdan örnek ses kullanılmaz."""
import subprocess
import numpy as np

SR = 44100
rng = np.random.default_rng(4217)


def note(name):
    step = {'C': -9, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}[name[0]]
    sharp = name.count('#') - name.count('b')
    return 440 * 2 ** ((step + sharp) / 12 + int(name[-1]) - 4)


def times(seconds):
    return np.arange(int(seconds * SR)) / SR


def env(n, attack, release):
    a, r = int(attack * SR), int(release * SR)
    e = np.ones(n)
    a, r = min(a, n // 2), min(r, n // 2)
    e[:a] = np.linspace(0, 1, a) ** 2
    e[n - r:] = np.linspace(1, 0, r) ** 2
    return e


def band(x, low, high):
    """FFT ile yumuşak bant geçirgen süzgeç."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    gain = 1 / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * gain, len(x))


def pad(freqs, seconds, bright=900, attack=2.0, release=2.5):
    t = times(seconds)
    out = np.zeros((len(t), 2))
    for f in freqs:
        for side in (0, 1):
            for detune in (-0.13, 0.07, 0.17):
                g = f * 2 ** ((detune + side * 0.05) / 12)
                phase = rng.random() * 6.28
                for k in range(1, 7):
                    if g * k < 6000:
                        out[:, side] += np.sin(2 * np.pi * g * k * t + phase * k) / k / (1 + (g * k / bright) ** 2) / len(freqs) / 3
    return out * env(len(t), attack, release)[:, None]


def pluck(f, seconds=2.4, soft=1.0):
    t = times(seconds)
    x = sum(np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k * k)) * np.exp(-t * (1.6 + k * 1.5 * soft)) / k ** 1.3 for k in range(1, 7))
    x *= np.minimum(1, t / 0.004)
    return np.stack([x, x], 1) * 0.6


def bass(f, seconds):
    t = times(seconds)
    x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return np.stack([x, x], 1) * env(len(t), 0.02, 0.12)[:, None] * 0.6


def kick(seconds=0.4):
    t = times(seconds)
    x = np.sin(2 * np.pi * (45 * t + 6 * (1 - np.exp(-t * 28)))) * np.exp(-t * 9)
    return np.stack([x, x], 1)


def hat(seconds=0.12, decay=50):
    t = times(seconds)
    x = band(rng.standard_normal(len(t)), 6500, 14000) * np.exp(-t * decay)
    return np.stack([x, x * 0.8], 1)


def snare(seconds=0.35):
    t = times(seconds)
    x = band(rng.standard_normal(len(t)), 900, 6000) * np.exp(-t * 16) + 0.5 * np.sin(2 * np.pi * 180 * t) * np.exp(-t * 22)
    return np.stack([x, x], 1) * 0.6


def boom(seconds=5.0):
    """Derin vuruş: ışıkların gittiği an."""
    t = times(seconds)
    x = np.sin(2 * np.pi * (34 * t + 10 * (1 - np.exp(-t * 7)))) * np.exp(-t * 1.1)
    x += band(rng.standard_normal(len(t)), 40, 260) * np.exp(-t * 2.2) * 0.8
    return np.stack([x, x], 1)


def rain(seconds, level=1.0):
    """Pencereden duyulan yağmur: tek tek damlalar. Sürekli gürültü tabanı yoktur, yoksa hışırtı gibi duyulur."""
    n = int(seconds * SR)
    out = np.zeros((n + SR, 2))

    def fall(count, low, high, decay, gain, body=0.0):
        """Rastgele tonda, hızla sönen damla vuruşları; `body` vuruşun ardından gelen su sesidir."""
        for _ in range(int(count * seconds)):
            f, d = np.exp(rng.uniform(np.log(low), np.log(high))), decay * rng.uniform(0.6, 1.6)
            t = times(min(0.25, 6 / d))
            x = np.sin(2 * np.pi * f * t * (1 + body * t * 6) + rng.random() * 6.28) * np.exp(-t * d) * np.minimum(1, t / 0.0012)
            loud_, pan, at = gain * rng.random() ** 2.2, rng.uniform(0.15, 0.85), rng.integers(0, n)
            out[at:at + len(t), 0] += x * loud_ * np.sqrt(1 - pan)
            out[at:at + len(t), 1] += x * loud_ * np.sqrt(pan)

    fall(420, 260, 1500, 95, 0.10)            # uzak çatılar: alçak, kalabalık
    fall(60, 700, 2600, 150, 0.20)            # cam ve pervaz
    fall(3.2, 420, 980, 34, 0.55, 1.0)        # saçaktan düşen iri damlalar
    # Uzaktaki şehrin alçak uğultusu; yavaşça kabarır, tizi yoktur.
    t = np.arange(n + SR) / SR
    swell = 0.7 + 0.3 * np.sin(2 * np.pi * t / 9 + 1) * np.sin(2 * np.pi * t / 13)
    out += np.stack([band(rng.standard_normal(n + SR), 70, 260) for _ in range(2)], 1) * swell[:, None] * 0.05
    out = np.stack([band(out[:, c], 60, 3200) for c in (0, 1)], 1)
    return out[:n] * level


def hum(seconds, f=50):
    t = times(seconds)
    x = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 2, 3, 5)) * 0.2 + band(rng.standard_normal(len(t)), 150, 900) * 0.05
    return np.stack([x, x], 1) * env(len(t), 1, 1)[:, None]


def reverb(x, seconds=2.6, wet=0.35):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    out = np.zeros((len(x) + n, 2))
    out[:len(x)] = x * (1 - wet * 0.5)
    size = len(x) + n
    for c in (0, 1):
        ir = band(rng.standard_normal(n), 180, 4800) * np.exp(-t * 6.9 / seconds)
        ir /= np.sqrt((ir ** 2).sum())
        out[:, c] += np.fft.irfft(np.fft.rfft(x[:, c], size) * np.fft.rfft(ir, size), size) * wet
    return out


def place(track, sound, at, gain=1.0):
    a = int(at * SR)
    if a >= len(track):
        return
    b = min(len(track), a + len(sound))
    track[a:b] += sound[:b - a] * gain


def looped(x, seconds):
    """Kuyruğu başa ekler; parça kesintisiz döner."""
    n = int(seconds * SR)
    out = x[:n].copy()
    tail = x[n:2 * n]
    out[:len(tail)] += tail
    return out


def save(x, path, peak=0.8, kbps=112):
    x = np.tanh(x / max(1e-9, np.abs(x).max()) * 1.15) / np.tanh(1.15) * peak
    codec = ['-c:a', 'libmp3lame', '-b:a', f'{kbps}k'] if path.endswith('.mp3') else []
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', *codec, path],
                   input=x.astype(np.float32).tobytes(), check=True)


def loud(x, path, lufs=-16, kbps=128):
    """Bütün kayıtlar aynı yükseklikte duyulsun diye LUFS ölçüsüne göre kaydeder."""
    raw = ['-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-']
    x = (x / max(1e-9, np.abs(x).max()) * 0.9).astype(np.float32)
    seen = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *raw, '-af', 'ebur128', '-f', 'null', '-'], input=x.tobytes(), capture_output=True, check=True)
    now = float(seen.stderr.decode().rsplit('I:', 1)[1].split()[0])
    now = now if now > -70 else -20.0
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *raw, '-af', f'volume={lufs - now}dB,alimiter=limit=0.9:level=0',
                    '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', path], input=x.tobytes(), check=True)
