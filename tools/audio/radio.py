"""Radyonun parçaları; hepsi burada bestelenir ve üretilir. python radio.py <çıktı klasörü> [parça...]"""
import os
import sys
from functools import lru_cache
import numpy as np
from scipy.signal import butter, sosfilt
from synth import SR, loud, note, rain, times

rng = np.random.default_rng(884)


def wide(x, pan=0.0):
    return np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * 1.414


def cut(x, freq, kind='low', order=2):
    return sosfilt(butter(order, freq, kind, fs=SR, output='sos'), x, axis=0)


def shape(n, attack, decay, sustain, release):
    """Basılı süre `n` örnektir; bırakma onun ardına eklenir."""
    a, d, r = (max(1, int(v * SR)) for v in (attack, decay, release))
    t = np.arange(n)
    e = np.where(t < a, t / a, sustain + (1 - sustain) * np.exp(-(t - a) / d * 3))
    return np.concatenate([e, e[-1] * np.exp(-np.arange(r) / r * 5)])


@lru_cache(4096)
def saw(f, seconds, low, high, sweep, attack=0.005, decay=0.2, sustain=0.6, release=0.08, odd=False, voices=1, spread=0.09):
    """Süzgeci açılıp kapanan testere dişi; üst sesleri tek tek toplandığı için tiz cızırtı yapmaz."""
    e = shape(int(seconds * SR), attack, decay, sustain, release)
    t = np.arange(len(e)) / SR
    cutoff = low + (high - low) * np.exp(-t / sweep)
    out = np.zeros((len(t), 2))
    for v in range(voices):
        off = 0 if voices == 1 else (v / (voices - 1) * 2 - 1)
        g, phase, tone = f * 2 ** (off * spread / 12), rng.random() * 6.28 if voices > 1 else 0, np.zeros(len(t))
        for k in range(1, 40, 2 if odd else 1):
            if g * k > min(13000, high * 3.2):
                break
            tone += np.sin(2 * np.pi * g * k * t + phase * k) / k / (1 + (g * k / cutoff) ** 4)
        out += wide(tone, off * 0.8)
    return out * e[:, None] / voices ** 0.6 * 0.5


@lru_cache(1024)
def keys(f, seconds, bright=1.0):
    """Elektrikli piyano: iki FM çifti ve yavaş titreme."""
    e = shape(int(seconds * SR), 0.004, 1.6, 0.12, 0.35)
    t = np.arange(len(e)) / SR
    x = np.sin(2 * np.pi * f * t + 1.1 * bright * np.exp(-t * 2.2) * np.sin(2 * np.pi * f * t)) + 0.22 * np.exp(-t * 7) * np.sin(2 * np.pi * f * 4 * t + 0.5 * np.sin(2 * np.pi * f * 14 * t))
    sway = 0.16 * np.sin(2 * np.pi * 4.6 * t)
    return np.stack([x * (1 - sway), x * (1 + sway)], 1) * e[:, None] * 0.4


@lru_cache(512)
def warm(f, seconds, bright=900):
    return saw(f, seconds, bright, bright * 1.4, seconds, attack=min(1.2, seconds / 3), decay=9, sustain=0.9, release=1.6, voices=5, spread=0.14)


@lru_cache(64)
def drum(kind):
    if kind == 'kick':
        t = times(0.42)
        x = np.sin(2 * np.pi * (47 * t + 7.5 * (1 - np.exp(-t * 32)))) * np.exp(-t * 8) + rng.standard_normal(len(t)) * np.exp(-t * 500) * 0.25
        return wide(np.tanh(x * 1.8) * 0.8)
    if kind == 'soft':
        t = times(0.35)
        return wide(np.sin(2 * np.pi * (52 * t + 3.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 10))
    if kind == 'snare':
        t = times(0.5)
        return wide(cut(rng.standard_normal(len(t)), (700, 9000), 'band') * np.exp(-t * 13) * 0.8 + np.sin(2 * np.pi * (190 * t + 2 * (1 - np.exp(-t * 60)))) * np.exp(-t * 20) * 0.7)
    if kind == 'clap':
        t = times(0.4)
        x = cut(rng.standard_normal(len(t)), (900, 5200), 'band')
        return wide(x * (sum(np.exp(-np.maximum(0, t - d) * 160) * (t >= d) for d in (0, 0.011, 0.023)) * 0.6 + np.exp(-t * 15) * 0.5))
    if kind == 'rim':
        t = times(0.09)
        return wide((np.sin(2 * np.pi * 1720 * t) + np.sin(2 * np.pi * 820 * t)) * np.exp(-t * 85) * 0.6 + rng.standard_normal(len(t)) * np.exp(-t * 300) * 0.2, 0.25)
    if kind == 'brush':
        t = times(0.3)
        return wide(cut(rng.standard_normal(len(t)), (1100, 6500), 'band') * np.exp(-t * 17) * 0.7 + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 26) * 0.4)
    if kind in ('hat', 'open'):
        t = times(0.4 if kind == 'open' else 0.09)
        metal = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (3170, 4210, 5330, 6470, 7890)) / 5
        return wide(cut(metal * 0.5 + rng.standard_normal(len(t)) * 0.6, 7200, 'high') * np.exp(-t * (9 if kind == 'open' else 60)), 0.2)
    if kind == 'boom':
        t = times(4)
        return wide(np.sin(2 * np.pi * (33 * t + 9 * (1 - np.exp(-t * 6)))) * np.exp(-t * 1.3) + cut(rng.standard_normal(len(t)), 240) * np.exp(-t * 2.4))
    if kind == 'riser':
        t = times(4)
        x = rng.standard_normal(len(t))
        out = sum(cut(x, (c, c * 1.5), 'band') * np.exp(-((t / 4 - i / 11) * 7) ** 2) for i, c in enumerate(np.geomspace(300, 7000, 12)))
        return wide(out * (t / 4) ** 1.5)
    t = times(0.06)
    return wide(np.sin(2 * np.pi * (2400 if kind == 'tick' else 900) * t) * np.exp(-t * 110), -0.4)


class Song:
    def __init__(self, bpm, bars, swing=0.0, tail=5):
        self.step, self.bars, self.swing = 60 / bpm / 4, bars, swing
        self.length = int((bars * 16 * self.step + tail) * SR)
        self.bus = {}

    def put(self, bus, sound, bar, step=0.0, gain=1.0):
        track = self.bus.setdefault(bus, np.zeros((self.length, 2), np.float32))
        late = self.swing * self.step if step % 2 == 1 else 0
        a = int(((bar * 16 + step) * self.step + late) * SR)
        b = min(self.length, a + len(sound))
        if a < b:
            track[a:b] += sound[:b - a] * gain

    def beat(self, bar, kind, pattern, gain):
        """'x...x...' gibi 16 adım; büyük harf vurgulu, nokta sus."""
        for i, c in enumerate(pattern):
            if c != '.':
                self.put('drums', drum(kind), bar, i, gain * (1.25 if c == 'X' else 0.5 if c == '-' else 1) * rng.uniform(0.92, 1.05))

    def duck(self, names, bars, hits, depth=0.65, back=0.16):
        """Davul vurdukça diğer sesler kısa süre çekilir."""
        t = np.arange(int(back * 3 * SR)) / SR
        dip = 1 - depth * np.exp(-t / back) * np.minimum(1, t / 0.004)
        g = np.ones(self.length, np.float32)
        for bar in bars:
            for h in hits:
                a = int((bar * 16 + h) * self.step * SR)
                b = min(self.length, a + len(dip))
                g[a:b] = np.minimum(g[a:b], dip[:b - a])
        for n in names:
            if n in self.bus:
                self.bus[n] *= g[:, None]

    def echo(self, name, steps=3, back=0.38, times_=5, tone=3200):
        """Sağa sola seken yankı."""
        x = self.bus[name]
        d, wave, out = int(steps * self.step * SR), cut(x, tone), x.copy()
        for i in range(1, times_ + 1):
            wave = wave[:, ::-1]
            out[d * i:] += wave[:-d * i] * back ** i * 1.3
        self.bus[name] = out

    def mix(self, levels, rooms, size=2.2):
        dry = sum(self.bus[n] * levels.get(n, 1) for n in self.bus)
        send = sum(self.bus[n] * levels.get(n, 1) * rooms.get(n, 0) for n in self.bus)
        n = int(size * SR)
        t, total = np.arange(n) / SR, self.length + n
        for c in (0, 1):
            ir = cut(rng.standard_normal(n), (220, 6000), 'band') * np.exp(-t * 6.9 / size) * np.minimum(1, t / 0.012)
            ir /= np.sqrt((ir ** 2).sum())
            dry[:, c] += np.fft.irfft(np.fft.rfft(send[:, c], total) * np.fft.rfft(ir, total), total)[:self.length]
        return dry


def finish(x, path, tail=5, drive=1.3, lufs=-15):
    x = cut(x, 28, 'high')
    x = x + cut(x, 2400, 'high') * 0.8
    x = np.tanh(x / np.percentile(np.abs(x), 99.7) * 0.75 * drive) / drive
    fade = int(tail * SR)
    x[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.6
    loud(x, path, lufs, 112)


def tape(x, depth=0.0014, tone=8500):
    """Eski kasetin dalgalanan hızı ve boğuk tizleri."""
    n = np.arange(len(x))
    at = np.clip(n + SR * depth * (np.sin(2 * np.pi * 0.55 * n / SR) + 0.35 * np.sin(2 * np.pi * 6.1 * n / SR)), 0, len(x) - 1)
    return cut(np.stack([np.interp(at, n, x[:, c]) for c in (0, 1)], 1), tone)


def crackle(x, amount=0.012):
    out = np.zeros(len(x))
    hits = rng.integers(0, len(x), int(len(x) / SR * 9))
    out[hits] = rng.normal(0, 1, len(hits)) * rng.random(len(hits)) ** 3
    peak = np.percentile(np.abs(x), 99)
    hiss = cut(rng.standard_normal((len(x), 2)), (900, 7000), 'band') * 0.12
    return x + (cut(out, 5200)[:, None] * 26 + hiss) * amount * peak


def parse(text):
    """'A4 . C5- E5' → (nota, başlangıç, uzunluk); nokta sus, tire bir adım uzatır."""
    out, at = [], 0
    for word in text.split():
        size = 1 + word.count('-')
        if word[0] != '.':
            out.append((note(word.rstrip('-')), at, size))
        at += size
    return out


ch = lambda text: [note(n) for n in text.split()]


# ---------------------------------------------------------------- Körfez FM
def lofi(path, bpm, swing, chords, roots, melodies, kick, extra, tone=8500, seaside=0.0):
    bars = 64
    s = Song(bpm, bars, swing)
    for bar in range(bars):
        c, part = bar % len(chords), bar // 8
        notes, root = chords[c], roots[c]
        length = 16 * s.step
        for i, f in enumerate(notes):
            s.put('keys', keys(f, length * 0.62), bar, 0 + i * 0.09, 0.5)
            if bar >= 2:
                s.put('keys', keys(f, length * 0.2, 0.7), bar, 10 + i * 0.05, 0.27)
        if bar >= 4:
            s.put('bass', saw(root, length * 0.36, 260, 700, 0.1, decay=0.5, sustain=0.5, release=0.1), bar, 0, 0.9)
            s.put('bass', saw(root, s.step * 2, 260, 600, 0.08, sustain=0.4), bar, 7, 0.5)
            s.put('bass', saw(root * (1.5 if bar % 2 else 1), s.step * 4, 260, 650, 0.1, sustain=0.5), bar, 10, 0.7)
        if 2 <= bar < 4 or 60 <= bar < 62:
            s.beat(bar, 'hat', 'x.x-x.x.x-x.x.x-', 0.13)
        if 4 <= bar < 32 or 40 <= bar < 60:
            s.beat(bar, 'soft', kick[bar % 2], 0.95)
            s.beat(bar, 'brush', '....x.......x..-' if bar % 4 == 3 else '....x.......x...', 0.5)
            s.beat(bar, 'hat', 'x.x-x.x.x-x.x.x-', 0.17)
        if part == 4 or part == 7:
            s.beat(bar, 'rim', '....x.......x...', 0.25)
        if part in (2, 3, 5, 6) or (part == 4 and extra):
            tune = melodies[(part // 1 + bar // 2) % len(melodies)] if bar % 4 < 2 else melodies[(part + 1) % len(melodies)]
            if bar % 2 == 0:
                for f, at, size in parse(tune):
                    s.put('lead', keys(f, size * s.step * 0.95, 1.7), bar, at, 0.42)
        if part in (0, 3, 4, 6, 7):
            for f in notes[:3]:
                if bar % 2 == 0 or part in (0, 7):
                    s.put('pad', warm(f, length * 0.98, 700), bar, 0, 0.16)
    s.echo('lead', 3, 0.33)
    s.duck(['keys', 'pad', 'bass'], range(4, 60), (0, 10), 0.28, 0.12)
    x = s.mix({'drums': 0.85, 'bass': 0.6}, {'keys': 0.16, 'lead': 0.35, 'pad': 0.5, 'drums': 0.07}, 1.7)
    x = crackle(tape(x, tone=tone))
    if seaside:
        r = rain(31)
        r = np.concatenate([r] * (len(x) // len(r) + 1))[:len(x)]
        x = x + r * seaside * np.percentile(np.abs(x), 99)
    finish(x, path, drive=1.1, lufs=-16)


def son_vapur(p):
    lofi(p, 74, 0.32, [ch('F3 A3 C4 E4'), ch('E3 G3 B3 D4'), ch('D3 F3 A3 C4 E4'), ch('G3 B3 D4 F4')], ch('F2 E2 D2 G2'),
         ['E5-- . C5- A4--- . G4- A4- C5--- E5- D5- C5- . . A4---', '. . A4- C5- E5--- D5- C5- . . G4--- A4------ . .', 'G5--- E5- . C5- D5--- . . E5- C5- A4- . G4- A4-----'],
         ['x.....-...x.....', 'x......x..x.....'], True, seaside=0.10)


def islak_kaldirim(p):
    lofi(p, 82, 0.28, [ch('D3 F3 A3 C4'), ch('G3 A#3 D4 F4'), ch('A#2 D3 F3 A3'), ch('A2 E3 G3 C#4')], ch('D2 G2 A#1 A1'),
         ['A4- . D5- . F5- E5- D5--- . . C5- A4----- . . G4- A4---', 'F5--- D5- . A4- A#4--- . A4- G4- F4- . . A4-----'],
         ['x..x....x.x.....', 'x..x......x..x..'], False, 7600)


def cam_bugusu(p):
    lofi(p, 68, 0.36, [ch('A2 E3 G3 B3 C4'), ch('D3 F#3 A3 C4 E4'), ch('G2 D3 F#3 B3'), ch('C3 E3 G3 B3')], ch('A1 D2 G1 C2'),
         ['B4----- D5- E5------- . . B4- A4- G4--- . . E4- G4---', 'E5- . D5- . B4------- A4- . G4- . A4- B4---------', '. . . . G4- B4- D5--- F#5- E5----- . . D5- B4-----'],
         ['x.........x.....', 'x.....x...x.....'], True, 7000, 0.14)


def iki_kupa(p):
    lofi(p, 88, 0.24, [ch('C3 E3 G3 B3'), ch('A2 E3 G3 C4'), ch('F3 A3 C4 E4'), ch('G3 A3 C4 D4')], ch('C2 A1 F1 G1'),
         ['G4- C5- E5- D5- . C5- . . A4- C5- . . G4------- . . . .', 'E5- E5- . D5- C5- . A4- . G4- A4- C5- . D5-------', 'A4- C5- . E5--- . D5- C5- . A4- . G4- E4- G4-----'],
         ['x..-..x...x.....', 'x.....x..x....-.'], True, 9500)


# ---------------------------------------------------------------- Sıfır Gün
def synthwave(path, bpm, chords, roots, hook, second, bass, arp, half=False, bright=2600, crunch=1.5):
    bars = 72
    s = Song(bpm, bars)
    drops = [b for b in range(bars) if 8 <= b < 32 or 40 <= b < 68]
    for bar in range(bars):
        c = (bar // 2) % len(chords) if half else bar % len(chords)
        notes, root = chords[c], roots[c]
        full, quiet = bar in drops, 32 <= bar < 40
        build = min(1, (bar % 40) / 8) if bar < 8 or quiet else 1
        if bar < 68:
            for i, on in enumerate(bass):
                if on != '.' and (full or (4 <= bar < 8 and i % 2 == 0)):
                    f = root * (2 if on == 'o' else 1.5 if on == '5' else 1)
                    s.put('bass', saw(f, s.step * 0.85, 240, 1500 if full else 600, 0.07, decay=0.1, sustain=0.5, release=0.04), bar, i, 0.75 if on != '-' else 0.45)
        if bar < 70:
            for i, k in enumerate(arp):
                if k != '.' and (bar < 8 or quiet or bar >= 16):
                    n = notes[int(k) % len(notes)] * (2 if int(k) >= len(notes) else 1) * 2
                    s.put('arp', saw(round(n, 3), s.step * 0.7, 300, 700 + int(6 * build) * 500, 0.06, decay=0.12, sustain=0.25, release=0.1, odd=True), bar, i, 0.24)
        if not half or bar % 2 == 0:
            size = (2 if half else 1) * 16 * s.step
            for f in notes:
                s.put('pad', warm(f, size * 0.98, 1500 if full else 800), bar, 0, 0.2)
        if full:
            s.beat(bar, 'kick', 'x...x...x...x...' if bar % 8 != 7 else 'x...x...x.x.x.x.', 0.95)
            s.beat(bar, 'clap', '....x.......x...', 0.42)
            s.beat(bar, 'snare', '....x.......x...' if bar % 8 != 7 else '....x.......xxxx', 0.38)
            s.beat(bar, 'hat', 'x-x-x-x-x-x-x-x-', 0.16)
            if bar >= 16:
                s.beat(bar, 'open', '..x...x...x...x.', 0.13)
        tune = hook if 16 <= bar < 32 or 48 <= bar < 68 else second if quiet or 40 <= bar < 48 else None
        if tune and bar % len(tune) < len(tune):
            for f, at, size in parse(tune[bar % len(tune)]):
                s.put('lead', saw(f, size * s.step * 0.92, bright, bright * 2, 0.25, attack=0.012, decay=0.6, sustain=0.7, release=0.16, voices=3, spread=0.1), bar, at, 0.36 if not quiet else 0.24)
        if bar in (6, 38):
            s.put('fx', drum('riser')[:int(32 * s.step * SR)], bar, 0, 0.5)
        if bar in (8, 16, 40, 48, 68):
            s.put('fx', drum('boom'), bar, 0, 0.5)
            s.put('fx', drum('open'), bar, 0, 0.35)
    s.echo('arp', 3, 0.42)
    s.echo('lead', 6, 0.32, 4)
    s.duck(['pad', 'bass', 'arp', 'lead'], drops, (0, 4, 8, 12), 0.55, 0.11)
    x = s.mix({'pad': 0.75, 'bass': 0.72}, {'pad': 0.45, 'lead': 0.4, 'arp': 0.25, 'fx': 0.5, 'drums': 0.09}, 2.6)
    finish(x, path, drive=crunch, lufs=-15)


def acik_port(p):
    synthwave(p, 104, [ch('A3 C4 E4'), ch('F3 A3 C4'), ch('C4 E4 G4'), ch('G3 B3 D4')], ch('A1 F1 C2 G1'),
              ['A4--- C5- E5----- D5- C5-', 'A4------- . . C5- D5---', 'E5----- G5- E5- D5- C5---', 'D5------- B4- . . G4---'],
              ['E5-------------- .', 'C5-------------- .', 'G4------- E4-------', 'D5------- B4-------'], 'x-o-x-o-x-o-x-o-', '0123210301232103')


def kok_yetkisi(p):
    synthwave(p, 122, [ch('E3 G3 B3'), ch('E3 G3 C4'), ch('D3 F#3 A3'), ch('B2 D#3 F#3')], ch('E1 C2 D2 B1'),
              ['E4- . E4- G4- . B4- . . A4- G4-', 'C5----- B4- . G4- . . E4---', 'F#4- . F#4- A4- . D5- . . C5- A4-', 'B4----- A4- . F#4- . . D#4---'],
              ['B4------- . . . . G4---', 'E5------- . . . . C5---', 'A4------- . . . . F#4---', 'B4------- D#5-------'], 'xx.xx.xoxx.xx.o5', '0.12.01.0.12.012', bright=2000, crunch=2.1)


def neon_gecit(p):
    synthwave(p, 92, [ch('F#3 A3 C#4 E4'), ch('D3 F#3 A3 C#4'), ch('A3 C#4 E4'), ch('E3 G#3 B3')], ch('F#1 D2 A1 E1'),
              ['C#5----- E5- F#5------- . .', 'E5- D5- C#5- A4--------- .', '. . A4- C#5- E5----- C#5- B4-', 'B4--------- G#4- . . E4-'],
              ['F#4------- A4-------', 'F#4------- D4-------', 'E4------- A4-------', 'G#4------- B4-------'], 'x..x..o.x..x..5.', '0.2.1.3.2.4.3.1.', half=False, bright=1900)


def paket_firtinasi(path):
    """Kırık davul: hızlı ritim, yarı hızda bas."""
    bars = 96
    s = Song(168, bars)
    chords, roots = [ch('D3 F3 A3 C4'), ch('A#2 D3 F3 A3'), ch('G2 A#2 D3 F3'), ch('A2 C#3 E3 G3')], ch('D1 A#1 G1 A1')
    kicks, snares = ['x.........x.....', 'x..x......x.....'], ['....x..-.-..x...', '....x..-.-..x.-x']
    tune = ['A4--- D5--- F5-------', 'E5--- D5- C5- . . A4-----', 'A#4--- D5--- G5-------', 'E5--- C#5--- A4-------']
    drops = [b for b in range(bars) if 16 <= b < 48 or 60 <= b < 90]
    for bar in range(bars):
        c, full, quiet = (bar // 2) % 4, bar in drops, 48 <= bar < 60
        if bar % 2 == 0:
            for f in chords[c]:
                s.put('pad', warm(f * 2, 31 * s.step, 1300 if full else 700), bar, 0, 0.2)
        if full:
            s.beat(bar, 'kick', kicks[bar % 2], 1)
            s.beat(bar, 'snare', snares[bar % 2] if bar % 8 != 7 else '....x..xx.x.xxxx', 0.6)
            s.beat(bar, 'hat', 'x-xxx-x-x-xxx-x-', 0.17)
            if bar % 2 == 0:
                for at, size, up in ((0, 10, 1), (10, 5, 1), (16, 7, 1), (24, 4, 1.5), (28, 3, 2)):
                    s.put('bass', saw(roots[c] * up * 2, size * s.step * 0.95, 180, 900, 0.18, decay=0.6, sustain=0.75, release=0.05, voices=2, spread=0.12), bar, at, 0.8)
        elif bar >= 8:
            s.beat(bar, 'hat', 'x.-.x.-.x.-.x.-.', 0.12)
            s.beat(bar, 'rim', '....x.......x...', 0.2)
        for i, k in enumerate('0213021302130213'):
            if bar < 90 and (i % 2 == 0 or bar % 4 == 3):
                s.put('arp', saw(chords[c][int(k)] * 4, s.step * 0.6, 400, 1600 if full else 900, 0.05, decay=0.08, sustain=0.2, release=0.12, odd=True), bar, i, 0.16)
        if 32 <= bar < 48 or quiet or 76 <= bar < 90:
            if bar % 2 == 0:
                for f, at, size in parse(tune[c]):
                    s.put('lead', keys(f * (2 if full else 1), size * 2 * s.step, 1.8), bar, at * 2, 0.4)
        if bar in (12, 56):
            s.put('fx', drum('riser'), bar, 5, 0.55)
        if bar in (16, 32, 60, 76, 90):
            s.put('fx', drum('boom'), bar, 0, 0.45)
    s.echo('arp', 3, 0.45)
    s.echo('lead', 6, 0.4)
    s.duck(['pad', 'bass', 'arp'], drops, (0, 4, 10, 12), 0.45, 0.07)
    finish(s.mix({'bass': 0.62, 'pad': 0.8}, {'pad': 0.5, 'lead': 0.6, 'arp': 0.35, 'fx': 0.5, 'drums': 0.07}, 3), path, drive=1.6, lufs=-15)


# ---------------------------------------------------------------- Dip Akıntı
def deep(path, bpm, bars, root, tones, pulse, kick, stab, hats, drone_bright=420):
    s = Song(bpm, bars, tail=7)
    size = 16 * s.step
    for bar in range(bars):
        part = bar / bars
        if bar % 4 == 0:
            for i, f in enumerate(tones[(bar // 8) % len(tones)]):
                s.put('drone', warm(f, size * 4, drone_bright * (1 + 0.8 * np.sin(np.pi * part))), bar, 0, 0.26)
            s.put('drone', saw(root, size * 3.9, 110, 240, 3, attack=1.5, decay=9, sustain=0.9, release=1.5), bar, 0, 0.6)
        if part > 0.1 and part < 0.93:
            opened = 500 + 2600 * np.sin(np.pi * min(1, (part - 0.1) / 0.83)) ** 2
            for i, k in enumerate(pulse[(bar // 4) % len(pulse)]):
                if k != '.':
                    f = root * 2 * 2 ** (int(k, 16) / 12)
                    s.put('pulse', saw(round(f, 3), s.step * 0.8, 170, round(opened, -2), 0.08, decay=0.1, sustain=0.35, release=0.06), bar, i, 0.5 * (1.2 if i % 4 == 0 else 0.85))
        if kick and 0.17 < part < 0.88 and not 0.5 < part < 0.58:
            s.beat(bar, 'kick', kick, 0.8)
        if hats and 0.28 < part < 0.85:
            s.beat(bar, 'hat', hats, 0.12)
            s.beat(bar, 'tick', '..........x....-' if bar % 2 else '......-.........', 0.1)
        if stab and bar % 4 == 2 and part > 0.2:
            for f in tones[(bar // 8) % len(tones)]:
                s.put('stab', saw(f * 2, s.step * 1.5, 500, 1900, 0.12, decay=0.25, sustain=0.3, release=0.3, voices=3), bar, stab[(bar // 4) % len(stab)], 0.2)
        if bar % 16 == 8:
            s.put('stab', drum('boom'), bar, 0, 0.4)
    if 'stab' in s.bus:
        s.echo('stab', 3, 0.62, 9, 1800)
    s.echo('pulse', 3, 0.25, 3, 2000)
    if kick:
        s.duck(['drone', 'pulse', 'stab'], [b for b in range(bars) if 0.17 < b / bars < 0.88], [i for i, c in enumerate(kick) if c != '.'], 0.5, 0.13)
    x = s.mix({'drone': 0.42, 'pulse': 1.15, 'stab': 1.7, 'drums': 1.3}, {'drone': 0.5, 'stab': 0.8, 'pulse': 0.25, 'drums': 0.12}, 4.5)
    air = cut(rng.standard_normal((len(x), 2)), (120, 900), 'band')
    sway = 1 + 0.5 * np.sin(2 * np.pi * np.arange(len(x)) / SR / 17)
    finish(x + air * sway[:, None] * 0.09 * np.percentile(np.abs(x), 99), path, 7, 1.4, -16)


def soguk_oda(p):
    deep(p, 60, 36, note('A1'), [ch('A2 E3 B3 C4'), ch('F2 C3 G3 B3'), ch('D3 A3 E4 F4')], ['0.....7.....c...', '0.....3.....7...', '0.....a.....7...'], None, [4, 0, 8], None, 520)


def cekirdek(p):
    deep(p, 118, 72, note('E1'), [ch('E3 G3 B3 F#4'), ch('E3 A3 C4 G4'), ch('E3 G3 A#3 D4')], ['0.0c.0.30.0c.0.7', '0.0c.0.30.0a.0.5', '0.0c.0.60.0c.0.3'], 'x...x...x...x...', [3, 6, 11], '..x...x...x...x-')


def golge_trafik(p):
    deep(p, 96, 60, note('C2') / 1, [ch('C3 G3 A#3 D#4'), ch('G#2 D#3 G3 C4'), ch('F2 C3 G#3 D#4')], ['0..0..7.0..3..a.', '0..0..7.0..5..3.', '0..0..8.0..7..3.'], 'x.....x...x.....', [4, 12, 7], 'x-..x.-.x-..x.-.')


SONGS = {'son-vapur': son_vapur, 'islak-kaldirim': islak_kaldirim, 'cam-bugusu': cam_bugusu, 'iki-kupa': iki_kupa, 'acik-port': acik_port, 'kok-yetkisi': kok_yetkisi,
         'neon-gecit': neon_gecit, 'paket-firtinasi': paket_firtinasi, 'soguk-oda': soguk_oda, 'cekirdek': cekirdek, 'golge-trafik': golge_trafik}
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for name in sys.argv[2:] or SONGS:
        SONGS[name](f'{sys.argv[1]}/{name}.mp3')
        print('hazır', name, flush=True)
