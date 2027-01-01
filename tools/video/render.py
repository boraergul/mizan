"""Çekimleri kare kare çizer: python render.py CIKTI [çekim...] [--kare N]

Kareler saniyede FPS ile çizilir, compose.py aradakileri üretir. Çizilmiş kare atlanır.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

import sets  # noqa: E402
from kit import camera, ease, look, mix, reset, simple  # noqa: E402


def move(cam, a, b, aim_a, aim_b, t):
    cam.location = mix(a, b, ease(t))
    aim = mix(aim_a, aim_b, ease(t))
    look(cam, aim)
    # Odak bakılan yerdedir; kamera yaklaşınca ekran bulanıklaşmaz.
    cam.data.dof.focus_distance = math.dist(cam.location, aim)


def net(a, b, aim_a, aim_b, mode, focus=None, lens=30):
    def build():
        n = sets.netroom()
        cam = camera(lens, focus, 2.8)
        if mode == 'gone':
            n['left'].location, n['left'].rotation_euler[2] = (-1.15, -0.5, 0), 1.9
            n['right'].location = (1.25, -0.35, 0)
        if mode == 'back':
            who = sets.person((-0.7, 0.0, 0), 0.12, simple('siluet', (0.03, 0.022, 0.02), 0.8))
            who.location[2] = 0.02

        def frame(t):
            move(cam, a, b, aim_a, aim_b, t)
            for i, (p, shift) in enumerate(n['screens']):
                shift.default_value = math.floor(t * 40 * (1 + i * 0.3))
                p.default_value = {'two': 1.6, 'gone': 0.5 if (i + int(t * 30)) % 3 else 0.15, 'back': 1.6, 'mugs': 0.4}[mode]
            n['led'].default_value = 60 if int(t * 24) % 2 else 1
            n['lamp'].data.energy = {'two': 28, 'gone': 5, 'back': 40, 'mugs': 14}[mode]
            n['back'].data.energy = {'two': 22, 'gone': 16, 'back': 14, 'mugs': 22}[mode]
        return frame
    return build


def room(a, b, aim_a, aim_b, focus, mode='type', lens=30):
    def build():
        r = sets.room()
        cam = camera(lens, focus, 4.0)

        def frame(t):
            move(cam, a, b, aim_a, aim_b, t)
            r['shift'].default_value = math.floor(t * 14)
            on = ease((t - 0.25) / 0.2) if mode == 'wake' else 1.0
            r['device'].default_value = 1.6 * on
            r['deviceShift'].default_value = math.floor(t * 6)
            r['power'].default_value = 0.0 if mode in ('wake', 'blank') else 1.5
            r['glow'].data.energy = 0.5 if mode == 'wake' else 3
            if mode == 'dawn':
                r['moon'].data.color = mix((0.35, 0.5, 1), (1, 0.6, 0.4), ease(t))
                r['moon'].data.energy = 60 + 120 * t
        return frame
    return build


def core(a, b, aim_a, aim_b, mode='', lens=32):
    def build():
        c = sets.core()
        cam = camera(lens)

        def frame(t):
            move(cam, a, b, aim_a, aim_b, t)
            for i, (p, shift) in enumerate(c['walls']):
                shift.default_value = math.floor(t * 30 * (1 + (i % 4) * 0.4))
                gone = mode == 'fall' and t * 1.3 > ((i * 7) % 15) / 15
                p.default_value = 0.0 if gone else 1.3
            c['strips'].default_value = 7 * (1 - ease(t * 1.2)) if mode == 'fall' else 7
            c['who'].hide_render = False
            for o in c['who'].children:
                o.hide_render = mode in ('empty', 'fall')
            if mode == 'turn':
                c['who'].rotation_euler[2] = c['seat'].rotation_euler[2] = ease((t - 0.3) / 0.6) * 2.4
        return frame
    return build


def door(a, b, aim_a, aim_b, opened, lens=32, focus=None):
    def build():
        d = sets.doorway(opened)
        cam = camera(lens, focus, 2.8)

        def frame(t):
            move(cam, a, b, aim_a, aim_b, t)
            # Lamba eskidir, arada bir titrer; kapı açılınca içerinin ışığı yerleşir.
            k = int(t * 60)
            d['lamp'].data.energy = 42 * (0.55 if k in (9, 11, 34) else 1)
            if d['inside']:
                d['inside'].data.energy = 150 * (0.35 + 0.65 * ease(t * 4))
        return frame
    return build


def board(a, b, aim_a, aim_b, focus=None, lens=30):
    def build():
        sets.boardroom()
        cam = camera(lens, focus, 2.0)
        return lambda t: move(cam, a, b, aim_a, aim_b, t)
    return build


def east(a, b, aim_a, aim_b, lights=False, lens=35):
    """Doğu hattındaki dam. `lights`: şehrin ışıkları sırayla gelir, telsizin ışığı söner."""
    def build():
        e = sets.eastline()
        cam = camera(lens, 1.0, 4.0)

        def frame(t):
            move(cam, a, b, aim_a, aim_b, t)
            on = ease((t - 0.3) / 0.4) if lights else 0
            for i, power in enumerate(e['city']):
                power.default_value = 7 * ease((t - 0.3 - i * 0.024) / 0.05) if lights else 0
            e['sky'].data.energy = 90 + 130 * on
            # Ses gelirken telsizin ışığı yanıp söner; ışıklar gelince telsiz susar.
            quiet = lights and t > 0.56
            e['led'].default_value = 0 if quiet else 60 if int(t * 24) % 2 else 2
            e['lcd'].default_value = 0.12 if lights and t > 0.6 else 1.5
            e['lamp'].data.energy = 2.6 * (0.92 if int(t * 37) % 3 else 1)
        return frame
    return build


def old(a, b, aim_a, aim_b, lens=35):
    def build():
        o = sets.oldcore()
        cam = camera(lens)

        def frame(t):
            move(cam, a, b, aim_a, aim_b, t)
            o['led'].default_value = 60 if int(t * 20) % 2 else 2
            # Elfeneri rafları tarar.
            o['beam'].location.x = -0.1 + 0.25 * math.sin(t * 5)
        return frame
    return build


SCREEN = ((0.1, -0.35, 1.3), (-0.05, 0.1, 1.16), (-0.1, 1.1, 1.0), (-0.1, 1.15, 0.99))
DEVICE = ((0.35, 0.05, 1.45), (0.47, 0.42, 1.12), (0.5, 0.8, 0.8), (0.5, 0.74, 0.8))
# ad: (saniye, kare/sn, kurulum)
SHOTS = {
    'a2': (15, 2, net((-0.9, -2.7, 1.5), (0.8, -2.4, 1.42), (0, 1, 0.95), (0, 1, 0.92), 'two')),
    'a3': (12, 2, net((0.75, -0.55, 1.25), (0.35, 0.02, 1.05), (-0.25, 0.8, 0.85), (-0.02, 0.75, 0.86), 'gone', 1.0, 38)),
    'a5': (13, 2, room((0.85, -0.9, 1.6), (0.05, -0.1, 1.2), (0, 1.1, 0.95), (-0.1, 1.15, 0.99), 1.7)),
    'a6': (10, 2, room(*DEVICE, 0.5, 'wake', 40)),
    'i1': (10, 2, room((1.1, -0.2, 1.25), (0.85, 0.15, 1.1), (0.5, 0.75, 0.8), (0.5, 0.74, 0.8), 0.75, 'blank', 45)),
    'i2': (15, 2, room((0.44, 0.35, 1.18), (0.48, 0.55, 1.0), (0.5, 0.74, 0.8), (0.5, 0.74, 0.8), 0.3, 'blank', 45)),
    'n1': (12, 2, east((1.0, -0.75, 1.5), (0.5, -0.12, 1.12), (-0.25, 1.4, 0.85), (0.1, 0.9, 0.84))),
    'n2': (9, 2, old((0.55, -0.5, 1.75), (0.3, 0.7, 1.6), (0, 3.2, 1.3), (0.05, 3.2, 1.35))),
    'n3': (13, 2, east((0.3, 0.0, 0.98), (0.34, -0.3, 1.16), (0.12, 0.86, 0.87), (0.12, 1.1, 0.93), True)),
    'd3': (12, 2, room(*SCREEN, 1.1)),
    's1': (14, 2, core((0.5, -3.6, 1.5), (-0.3, 1.5, 1.45), (0, 12, 1.2), (0, 14, 1.2), 'empty')),
    's2': (16, 2, room((-0.6, -0.3, 1.35), (-0.25, 0.1, 1.2), (-0.1, 1.1, 1.0), (-0.1, 1.15, 0.99), 1.15)),
    'e2': (20, 2, core((-0.7, 3.5, 1.7), (0.2, 7.5, 1.5), (0, 14, 1.2), (0, 14, 1.25))),
    'b1': (20, 2, core((0, 2, 1.5), (0, 9.6, 1.45), (0, 14, 1.25), (0, 14, 1.3))),
    'b2': (12, 2, core((0.6, 10.2, 1.35), (0.35, 10.7, 1.38), (0, 13, 1.25), (0, 13, 1.27), 'turn', 40)),
    'b3': (13, 2, net((0.5, -0.5, 1.2), (0.1, -0.1, 1.05), (-0.04, 0.66, 0.84), (-0.04, 0.66, 0.84), 'mugs', 0.95, 45)),
    'f1': (12, 2, core((0, 5, 1.5), (0, 8, 1.45), (0, 14, 1.25), (0, 14, 1.3), 'fall')),
    'g1': (15, 2, room((0.5, -0.8, 1.5), (-0.05, -0.05, 1.2), (0, 1.1, 1.0), (-0.1, 1.15, 0.99), 1.5)),
    'g2': (20, 2, net((0.9, -2.9, 1.6), (-0.1, -2.2, 1.45), (0, 1, 0.95), (-0.1, 1, 0.95), 'back')),
    'g4': (10, 2, room((0.9, -0.5, 1.5), (0.3, 0.0, 1.35), (0.2, 1.1, 0.95), (0.1, 1.3, 1.1), 1.3, 'dawn')),
    'h1': (14, 2, door((2.7, -4.1, 3.1), (2.2, -3.4, 2.7), (0.05, 0, 1.22), (0.1, 0, 1.25), False, 30)),
    'h2': (12, 2, door((-0.4, -2.35, 1.2), (0.0, -1.35, 1.2), (0, -0.2, 1.06), (0.02, -0.25, 1.1), True, 38, 3.0)),
    't1': (16, 2, board((1.5, -4.3, 1.75), (0.55, -3.0, 1.5), (-0.2, 2.2, 1.3), (-0.45, 2.3, 1.35))),
    't2': (14, 2, board((0.75, -1.75, 1.35), (0.42, -1.2, 1.08), (0.1, -0.5, 0.8), (0.1, -0.52, 0.78), 1.0, 42)),
}

if __name__ == '__main__':
    out, names, only = sys.argv[1], [], None
    args = sys.argv[2:]
    if '--kare' in args:
        i = args.index('--kare')
        only = float(args[i + 1])
        del args[i:i + 2]
    for name in args or SHOTS:
        seconds, fps, build = SHOTS[name]
        count = seconds * fps + 1
        todo = [round(only * (count - 1))] if only is not None else range(count)
        todo = [k for k in todo if not os.path.exists(f'{out}/{name}/{k:04d}.png')]
        if not todo:
            continue
        scene = reset(8 if only is None else 4)
        frame = build()
        for k in todo:
            frame(k / (count - 1))
            scene.render.filepath = f'{out}/{name}/{k:04d}.png'
            bpy.ops.render.render(write_still=True)
        print('bitti', name, flush=True)
