"""Oyunun döngüleri: yağmur, tema, radyo ve bağlantı gerilimi. python loops.py <çıktı klasörü>"""
import sys
import numpy as np
from synth import SR, bass, boom, hat, kick, looped, note, pad, place, pluck, rain, reverb, rng, save, snare

out = sys.argv[1]


def empty(seconds):
    return np.zeros((int(seconds * SR), 2))


def chord(*names):
    return [note(n) for n in names]


# Yağmur: baş ve son birbirine karışır.
x = rain(27)
fade = int(3 * SR)
w = np.linspace(0, 1, fade)[:, None]
x[:fade] = x[:fade] * np.sqrt(w) + x[-fade:] * np.sqrt(1 - w)
save(x[:-fade], f'{out}/yagmur.mp3', 0.5, 80)

# Tema: Deniz'in motifi, altı nota ve bir eksik.
L = 48
t = empty(L)
bars = [chord('A2', 'E3', 'A3', 'C4'), chord('F2', 'C3', 'A3', 'C4'), chord('D2', 'A2', 'F3', 'A3'), chord('E2', 'B2', 'G3', 'B3')]
for i in range(8):
    place(t, pad(bars[i % 4], 8.5, 700), i * 6, 0.5)
motif = [('E4', 0), ('A4', 1.5), ('C5', 3), ('B4', 4.5), ('G4', 6), ('A4', 7.5)]
for start, gain in ((0, 0.34), (12, 0.34), (24, 0.4), (36, 0.3)):
    for name, at in motif:
        place(t, pluck(note(name), 4, 0.6), start + at, gain)
        if start == 24:
            place(t, pluck(note(name) * 2, 3), start + at + 0.38, 0.1)
save(looped(reverb(t, 4, 0.55), L), f'{out}/tema.mp3', 0.7, 112)

# Körfez FM: yavaş ritim, sıcak akorlar, plak cızırtısı.
beat = 60 / 76
L = 32 * beat
t = empty(L)
song = [chord('D3', 'A3', 'C4', 'F4'), chord('G2', 'B3', 'D4', 'F4'), chord('C3', 'G3', 'B3', 'E4'), chord('A2', 'G3', 'C4', 'E4')]
line = ['A4', None, 'C5', 'D5', None, 'F5', 'E5', None, 'D5', None, 'B4', 'D5', None, 'C5', 'A4', None]
for bar in range(8):
    at, notes = bar * 4 * beat, song[bar % 4]
    for hit in (0, 1.75):
        for i, f in enumerate(notes):
            place(t, pluck(f, 2.2, 0.8), at + hit * beat + i * 0.012, 0.16)
    place(t, bass(notes[0] / (2 if notes[0] > 120 else 1), beat * 1.4), at, 0.42)
    place(t, bass(notes[0] / (2 if notes[0] > 120 else 1), beat * 0.6), at + 2.5 * beat, 0.34)
    for k in (0, 2.5):
        place(t, kick(), at + k * beat, 0.55)
    for s in (1, 3):
        place(t, snare(), at + s * beat, 0.16)
    for h in range(8):
        place(t, hat(), at + (h * 0.5 + (0.07 if h % 2 else 0)) * beat, 0.07 if h % 2 else 0.1)
    if bar % 4 != 3:
        for i in range(4):
            name = line[(bar % 4) * 4 + i]
            if name:
                place(t, pluck(note(name), 2, 1.2), at + (i + (0.5 if bar > 3 else 0)) * beat, 0.17)
x = looped(reverb(t, 1.4, 0.22), L)
crackle = np.zeros(len(x))
crackle[rng.integers(0, len(x), int(L * 7))] = rng.uniform(-0.09, 0.09, int(L * 7))
save(x + crackle[:, None], f'{out}/radyo.mp3', 0.75, 112)

# Gerilim: nabız ve yarım ses sürtünen ped.
beat = 60 / 96
L = 32 * beat
t = empty(L)
for bar in range(8):
    at = bar * 4 * beat
    for i in range(8):
        f = note('A1') if bar % 4 < 3 else note('A#1')
        place(t, bass(f, beat * 0.34), at + i * beat / 2, 0.5 if i % 4 == 0 else 0.3)
    place(t, kick(), at, 0.5)
    for i in (3, 7, 11, 14):
        place(t, hat(0.06, 90), at + i * beat / 4, 0.09)
    if bar % 2 == 0:
        place(t, pad(chord('A3', 'A#3', 'E4') if bar % 4 else chord('A3', 'C4', 'E4'), 8 * beat, 1200, 1.5, 1.5), at, 0.3)
save(looped(reverb(t, 1.8, 0.3), L), f'{out}/gerilim.mp3', 0.7, 96)
