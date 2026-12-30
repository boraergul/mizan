"""Konuşmalar. Supertonic 3 (sherpa-onnx ile) söyler, Whisper her kaydı dinler ve en doğru anlaşılanı seçer.
python voices.py <metinler.json> <çıktı klasörü> <supertonic klasörü> <whisper klasörü> [yalnız bu kayıtlar...]"""
import json
import os
import re
import sys
import numpy as np
import sherpa_onnx as so
from faster_whisper import WhisperModel
from synth import SR, band, loud, reverb, rng

lines, out, model, whisper = json.load(open(sys.argv[1])), *sys.argv[2:5]
only = set(sys.argv[5:])
file = lambda name: os.path.join(model, name)
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, supertonic=so.OfflineTtsSupertonicModelConfig(
    duration_predictor=file('duration_predictor.onnx'), text_encoder=file('text_encoder.onnx'), vector_estimator=file('vector_estimator.onnx'),
    vocoder=file('vocoder.onnx'), tts_json=file('tts.json'), unicode_indexer=file('unicode_indexer.bin'), voice_style=file('voice.bin')))))
ears = WhisperModel(whisper, device='cpu', compute_type='int8', cpu_threads=2)

# Konuşan: ses numarası, hız ve ton. Deniz'in tonu hafifçe yükseltilir; hikâye cinsiyetini söylemez, sesi de belli etmesin.
WHO = {'deniz': (5, 0.93, 1.05), 'mizan': (4, 0.92, 1), 'baskan': (7, 0.86, 0.97), 'vapur': (2, 0.98, 1), 'sifir': (6, 1.06, 1), 'dip': (9, 0.88, 1)}


def words(text):
    # Whisper sayıları rakamla yazar.
    text = text.replace('9 y', 'nine y' if 'years' in text else 'dokuz y').replace('0 G', 'Sıfır G')
    return re.sub(r'[^\w]', '', text.replace('İ', 'i').replace('I', 'ı').lower().replace('â', 'a'))


def wrong(want, got):
    a, b = words(want), words(got)
    row = list(range(len(b) + 1))
    for i, c in enumerate(a, 1):
        new = [i]
        for j, d in enumerate(b, 1):
            new.append(min(row[j] + 1, new[-1] + 1, row[j - 1] + (c != d)))
        row = new
    return row[-1] / max(1, len(a))


def listen(x, locale, stamps=False):
    y = np.interp(np.arange(int(len(x) * 16000 / SR)) * SR / 16000, np.arange(len(x)), x).astype(np.float32)
    parts = list(ears.transcribe(y, language=locale, beam_size=5, temperature=0, word_timestamps=stamps)[0])
    return parts if stamps else ' '.join(p.text for p in parts)


def speak(text, who, locale):
    """Aynı cümleyi birkaç kez söyletir; en doğru anlaşılanı, eşitse doğal hıza en yakın olanı alır."""
    sid, pace, tone = WHO[who]
    takes = []
    for change in (1, 1, 1.04, 0.96, 1.08):
        want = so.GenerationConfig()
        want.sid, want.num_steps, want.speed, want.extra = sid, 24, pace * change / tone, {'lang': locale}
        got = tts.generate(text, want)
        rate = got.sample_rate * tone
        x = np.interp(np.arange(int(len(got.samples) * SR / rate)) * rate / SR, np.arange(len(got.samples)), got.samples)
        level = np.abs(x) > 0.01
        x = x[max(0, level.argmax() - 1500):len(x) - max(0, level[::-1].argmax() - 5000)]
        takes.append((wrong(text, listen(x, locale)), abs(change - 1), len(takes), x))
        if takes[-1][0] == 0:
            break
    best = min(takes, key=lambda t: t[:3])
    return best[3] / np.abs(best[3]).max(), best[0]


def telsiz(x):
    """El telsizi: dar bant ve hafif doyma; sözler net kalır."""
    quiet = np.zeros(int(0.14 * SR))
    x = np.concatenate([quiet, x, quiet])
    x = np.tanh(band(x, 280, 3600) * 2.6) * 0.6
    x += band(rng.standard_normal(len(x)), 500, 4200) * 0.012
    click = band(rng.standard_normal(int(0.04 * SR)), 900, 4000) * 0.22
    x[:len(click)] += click
    x[-len(click):] += click
    return np.stack([x, x], 1)


def oda(x):
    """Yanındaymış gibi: yakın mikrofon, küçük oda."""
    x = band(x, 70, 15000)
    return reverb(np.stack([x, x], 1), 0.45, 0.13)


def meydan(x):
    """Boş meydanda hoparlör: iki direkten az gecikmeli, uzun yankı."""
    x = band(x, 170, 6500)
    late = np.concatenate([np.zeros(int(0.034 * SR)), x])[:len(x)] * 0.45
    return reverb(np.stack([x + late, late + x * 0.8], 1), 2.4, 0.3)


def studyo(x):
    x = np.tanh(band(x, 90, 12000) * 1.8) * 0.6
    return reverb(np.stack([x, x], 1), 0.3, 0.07)


def broken(locale):
    """Defter takılıyor: söz iki kez başa döner, üçüncüde yavaşlayarak susar."""
    text, start = ('Defter sizi hatırlar.', 2) if locale == 'tr' else ('The Ledger remembers you.', 2)
    x, bad = speak(text, 'mizan', locale)
    cut = int([w for p in listen(x, locale, True) for w in p.words][start - 1].end * SR) + 900
    head, tail = x[:cut].copy(), x[cut - 900:]
    head[-600:] *= np.linspace(1, 0, 600)
    stutter = [head, np.zeros(int(0.5 * SR)), head, np.zeros(int(0.12 * SR)), head[-int(0.16 * SR):], head[-int(0.16 * SR):]]
    tail = tail[:int(len(tail) * 0.8)]
    at = np.cumsum(np.linspace(1, 0.35, int(len(tail) * 1.45)))
    at = at[at < len(tail) - 1]
    slow = np.interp(at, np.arange(len(tail)), tail) * np.linspace(1, 0, len(at)) ** 0.5
    return np.concatenate([*stutter, slow]), bad


ROOM = {'telsiz': telsiz, 'oda': oda, 'meydan': meydan, 'studyo': studyo}
for line in lines:
    if only and line['id'] not in only:
        continue
    for i, locale in enumerate(('tr', 'en')):
        os.makedirs(f'{out}/{locale}', exist_ok=True)
        x, bad = broken(locale) if line['id'] == 'sehir-1' else speak(line['text'][i], line['who'], locale)
        sound = ROOM[line['room']](x)
        length = len(sound) / SR
        print(locale, line['id'], f'hata %{bad * 100:.0f}', f'{length:.1f}/{line["seconds"]} sn', 'UZUN' if length > line['seconds'] + 1 else '', flush=True)
        loud(sound, f'{out}/{locale}/{line["id"]}.mp3', -16, 96)
