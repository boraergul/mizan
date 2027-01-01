"""Videoların müzik ve ortam sesi. Konuşmalar ayrı dosyadır; burada yalnızca iki dilde ortak olan sesler var."""
import numpy as np
from synth import SR, boom, hat, hum, note, pad, place, pluck, rain, reverb, save

LENGTH = {'acilis': 75, 'songece': 34, 'imza': 25, 'dun': 40, 'satilik': 30, 'emir': 35, 'bekci': 45, 'finalsehir': 60, 'finaldeniz': 60, 'kapi': 26, 'teklif': 30}


def ch(*names):
    return [note(n) for n in names]


AM, F, DM, E = ch('A2', 'E3', 'A3', 'C4'), ch('F2', 'C3', 'A3', 'C4'), ch('D2', 'A2', 'F3', 'A3'), ch('E2', 'B2', 'G3', 'B3')
C, G = ch('C3', 'G3', 'C4', 'E4'), ch('G2', 'D3', 'B3', 'D4')
COLD = ch('A1', 'E2', 'A#2', 'E3')
# Deniz'in altı notası; aynı ezgi temada ve finallerde de duyulur.
MOTIF = [('E4', 0), ('A4', 1.1), ('C5', 2.2), ('B4', 3.3), ('G4', 4.4), ('A4', 5.5)]


def soundtrack(video, path):
    length = LENGTH[video]
    dry, wet = np.zeros((length * SR, 2)), np.zeros((length * SR, 2))

    def chords(start, names, each, gain=0.4, bright=700):
        for i, c in enumerate(names):
            place(wet, pad(c, each + 2, bright), start + i * each, gain)

    def motif(start, gain=0.3, count=6, slow=1.0):
        for name, at in MOTIF[:count]:
            place(wet, pluck(note(name), 4, 0.6), start + at * slow, gain)

    def wet_night(start, seconds, gain=0.5):
        r = rain(seconds)
        edge = int(0.6 * SR)
        r[:edge] *= np.linspace(0, 1, edge)[:, None]
        r[-edge:] *= np.linspace(1, 0, edge)[:, None]
        place(dry, r, start, gain)

    def clicks(start, count, step=0.09, gain=0.12):
        for i in range(count):
            place(dry, hat(0.03, 200), start + i * step, gain)

    if video == 'acilis':
        wet_night(0, 10); chords(0, [AM, F], 5); place(wet, boom(), 3, 0.9); place(wet, boom(), 6, 0.7)
        place(dry, hum(14), 10.5, 0.10); chords(10, [DM, AM], 7, 0.3); motif(12.2, 0.22)
        chords(25, [E], 11, 0.32); motif(28.5, 0.22, 4, 1.4)
        place(wet, boom(6), 36.6, 1.1); wet_night(37, 15, 0.35)
        for i in range(6):
            place(wet, boom(3), 38 + i * 1.6, 0.3)
        chords(37.5, [COLD, COLD], 7, 0.5, 1500)
        place(dry, hum(13), 52, 0.08); chords(52, [AM], 11, 0.3); clicks(56, 26); place(wet, boom(4), 60.5, 0.6)
        chords(64.5, [F, C], 5, 0.42, 1200); motif(66, 0.32, 6, 1.2); clicks(68.5, 40, 0.07)
    elif video == 'songece':
        # Karanlık şehirde tek fener; ezgi hiç tamamlanmaz. Işıklar gelince uyum açılır, telsiz kısa bir cızırtıyla susar.
        place(dry, hum(21), 0, 0.06); chords(0, [AM, F, DM], 7, 0.34); motif(1.2, 0.26, 4, 1.3); motif(13, 0.22, 3, 1.5)
        place(dry, hum(9, 60), 12, 0.1)
        for i in range(5):
            place(wet, boom(2.6), 24.9 + i * 0.85, 0.3)
        chords(21, [E], 4, 0.3); chords(24.8, [F, C], 4.6, 0.42, 1300)
        place(dry, hat(0.5, 900), 27.9, 0.16); place(dry, hat(0.12, 1400), 28.5, 0.14); motif(29.2, 0.3, 2, 1.5)
    elif video == 'imza':
        chords(0, [AM, F, DM], 7, 0.36); motif(1.5, 0.28); clicks(11, 60, 0.07, 0.08); motif(16.5, 0.34, 6, 1.1)
    elif video == 'dun':
        wet_night(0, 28, 0.55); chords(0, [COLD, DM, E], 9, 0.36, 1100)
        for i in range(9):
            place(wet, boom(1.6), 1 + i * 1.9, 0.28 + 0.03 * i)
        place(dry, hum(12), 28, 0.09); clicks(29.5, 70, 0.07, 0.09); place(wet, boom(5), 35.5, 0.9); motif(36, 0.3, 3)
    elif video == 'satilik':
        place(dry, hum(30, 60), 0, 0.12); chords(0, [DM, AM, F, E], 7.5, 0.34); motif(16.5, 0.26, 6, 1.6); clicks(16, 70, 0.07, 0.09)
        place(wet, boom(5), 24, 0.8)
    elif video == 'emir':
        wet_night(0, 15, 0.45); chords(0, [COLD, COLD], 7.5, 0.5, 1500); place(dry, hum(20, 60), 15, 0.13)
        chords(15, [E, COLD], 10, 0.36, 1100); clicks(17, 90, 0.07, 0.09)
        for i in range(8):
            place(wet, boom(2), 15 + i * 2.2, 0.35)
        place(wet, boom(6), 30.5, 1.1)
    elif video == 'bekci':
        place(dry, hum(32, 60), 0, 0.13); chords(0, [COLD, E, DM], 7.5, 0.34, 1000)
        for i in range(9):
            place(wet, boom(1.5), 1 + i * 2.1, 0.25)
        place(wet, boom(6), 20, 1.0); chords(21, [AM, F], 6, 0.4); motif(32, 0.36, 6, 1.4); chords(33, [C, F], 6, 0.4, 1100)
    elif video == 'finalsehir':
        place(dry, hum(11, 60), 0, 0.12); chords(0, [COLD], 11, 0.36, 1100)
        for i in range(6):
            place(wet, boom(4), 1 + i * 1.7, 0.7 - i * 0.08)
        wet_night(12, 34, 0.35); chords(12, [AM, F, C, G, F, C, G, C], 6, 0.46, 1300)
        motif(13, 0.34, 6, 1.3); motif(25, 0.34, 6, 1.1); motif(37, 0.38, 6, 1.1); motif(48, 0.36, 6, 1.4)
    elif video == 'finaldeniz':
        place(dry, hum(14), 0, 0.07); clicks(2, 60, 0.07, 0.09); chords(0, [DM, AM], 7.5, 0.32)
        chords(15, [F, C, G, AM, F, C, F, C], 5.6, 0.42, 1200)
        motif(16, 0.3, 6, 1.4); motif(29, 0.34, 6, 1.2); motif(42, 0.34, 6, 1.2); motif(51.5, 0.36, 6, 1.3)
    elif video == 'kapi':
        # Avluda yağmur ve tek lamba; kapı açılınca ezgi ilk kez sıcak uyumla tamamlanır.
        wet_night(0, 26, 0.5); place(dry, hum(13), 0, 0.05); chords(0, [AM, DM], 6.5, 0.3)
        motif(6, 0.2, 3, 1.4); place(wet, boom(3), 13.3, 0.5); chords(14, [F, C], 6, 0.44, 1200); motif(14.6, 0.36, 6, 1.4)
    elif video == 'teklif':
        place(dry, hum(30, 60), 0, 0.10); chords(0, [COLD, E, DM, COLD], 7.5, 0.34, 1000)
        for i in range(12):
            place(dry, hat(0.02, 300), 1 + i * 2.4, 0.1)
        place(wet, boom(5), 16, 0.8); place(wet, boom(6), 26, 1.0)
    n = int(0.8 * SR)
    mix = (dry + reverb(wet, 3.6, 0.5)[:len(dry)])
    mix[-n:] *= np.linspace(1, 0, n)[:, None]
    save(mix, path, 0.55)
