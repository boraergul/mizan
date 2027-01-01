"""Oyunun döngüleri: yağmur, tema ve bağlantı gerilimi. python loops.py <çıktı klasörü>"""
import sys
import numpy as np
from synth import SR, bass, hat, kick, looped, loud, note, pad, place, pluck, rain, reverb, save

out = sys.argv[1]


def empty(seconds):
    return np.zeros((int(seconds * SR), 2))


def chord(*names):
    return [note(n) for n in names]


# Yağmur: baş ve son birbirine karışır.
x = rain(51)
fade = int(3 * SR)
w = np.linspace(0, 1, fade)[:, None]
x[:fade] = x[:fade] * np.sqrt(w) + x[-fade:] * np.sqrt(1 - w)
loud(x[:-fade], f'{out}/yagmur.mp3', -27, 112)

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
