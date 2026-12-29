"""Video sesleri: espeak-ng söyler, Deniz bozuk bir telsizden, Mizan bir meydan hoparlöründen duyulur.
python voices.py <videolar.json> <çıktı klasörü> [tr|en]"""
import json
import os
import subprocess
import sys
import tempfile
import wave
import numpy as np
from synth import SR, band, reverb, rng, save

videos, out = json.load(open(sys.argv[1])), sys.argv[2]
SAY = {'deniz': {'tr': ('tr', 46, 128), 'en': ('en-gb', 52, 138)}, 'mizan': {'tr': ('tr+f2', 40, 126), 'en': ('en-gb+f2', 40, 130)}}


def speak(text, voice, pitch, speed):
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        subprocess.run(['espeak-ng', '-v', voice, '-p', str(pitch), '-s', str(speed), '-g', '3', '-w', f.name, text], check=True)
        with wave.open(f.name) as w:
            rate = w.getframerate()
            x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    x = np.trim_zeros(x)
    return np.interp(np.arange(int(len(x) * SR / rate)) * rate / SR, np.arange(len(x)), x)


def deniz(x):
    quiet = np.zeros(int(0.16 * SR))
    x = np.concatenate([quiet, x, quiet])
    x = np.tanh(band(x, 420, 2700) * 7) * 0.55
    # Telsizin taşıyıcısı hafifçe kayar, arada kısa kopmalar olur.
    t = np.arange(len(x)) / SR
    x = x * (0.86 + 0.14 * np.sin(2 * np.pi * 31 * t))
    for _ in range(int(len(x) / SR * 0.7)):
        a = rng.integers(0, len(x) - 3000)
        x[a:a + rng.integers(600, 2200)] *= 0.25
    x += band(rng.standard_normal(len(x)), 700, 3400) * 0.05
    click = band(rng.standard_normal(int(0.05 * SR)), 900, 4000) * 0.5
    x[:len(click)] += click
    x[-len(click):] += click
    return np.stack([x, x], 1)


def mizan(x):
    late = np.concatenate([np.zeros(int(0.023 * SR)), x])[:len(x)]
    x = band(x + late * 0.7, 180, 3800)
    x = np.stack([x, np.concatenate([np.zeros(int(0.011 * SR)), x])[:len(x)]], 1)
    return reverb(x, 2.2, 0.5)


for v in videos:
    for cue in v['cues']:
        if 'voice' not in cue:
            continue
        for i, locale in enumerate(('tr', 'en')):
            if locale not in (sys.argv[3:] or ['tr', 'en']):
                continue
            os.makedirs(f'{out}/{locale}', exist_ok=True)
            sound = {'deniz': deniz, 'mizan': mizan}[cue['who']](speak(cue['text'][i], *SAY[cue['who']][locale]))
            room = cue['to'] - cue['from']
            print(locale, cue['voice'], f'{len(sound) / SR:.1f}/{room}', '' if len(sound) / SR < room + 2 else 'UZUN')
            save(sound, f'{out}/{locale}/{cue["voice"]}.mp3', 0.85, 64)
