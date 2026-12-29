"""Çekimleri kare kare çizer: python render.py CIKTI [çekim...] [--kare N]

Kareler saniyede FPS ile çizilir, compose.py aradakileri üretir. Çizilmiş kare atlanır.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

import sets  # noqa: E402
from kit import AMBER, COLD, FOG, camera, ease, light, look, mix, reset, simple, sky  # noqa: E402

NIGHT, DAWN = (0.010, 0.015, 0.04), (0.30, 0.17, 0.13)


def move(cam, a, b, aim_a, aim_b, t):
    cam.location = mix(a, b, ease(t))
    aim = mix(aim_a, aim_b, ease(t))
    look(cam, aim)
    # Odak bakılan yerdedir; kamera yaklaşınca ekran bulanıklaşmaz.
    cam.data.dof.focus_distance = math.dist(cam.location, aim)


def city(a, b, aim_a, aim_b, act, lens=32):
    def build():
        s = sets.city()
        cam = camera(lens)
        sky(NIGHT)

        def frame(t):
            move(cam, a, b, aim_a, aim_b, t)
            act(s, t)
        return frame
    return build


def blackout(s, t):
    k = ease((t - 0.3) / 0.6)
    s(shown=False, edge=k * 480, lamps=22 * (1 - k))


def cold_return(s, t):
    k = ease((t - 0.1) / 0.6)
    s(edge=(1 - k) * 480, cold=1.0, on=0.62, power=1.5, lamps=0, tower=1.6 * k, crown=6 * ease(t * 4))


def cold_city(s, t):
    s(cold=0.85, on=0.5, lamps=5, crown=5 + 2 * math.sin(t * 40))


def warm_wave(s, t):
    s(cold=1 - ease(t / 0.7), on=0.55, lamps=22 * ease(t / 0.7), tower=1.6 * (1 - ease((t - 0.3) / 0.3)), crown=6 * (1 - ease((t - 0.5) / 0.2)))


def dawn(s, t):
    k = 0.25 + 0.75 * ease(t)
    sky(mix(NIGHT, DAWN, k))
    s(cold=0.1, on=0.4 - 0.15 * t, lamps=10 * (1 - t), tower=0.2, crown=0)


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


def street(a, b, aim_a, aim_b, opening=False):
    def build():
        shops = sets.street()
        cam = camera(26)
        sky(NIGHT)

        def frame(t):
            move(cam, a, b, aim_a, aim_b, t)
            for s in shops:
                k = ease((t * 13 - s['order']) / 2.2)
                if opening:
                    k = 1 - k
                s['shut'].location[2] = 2.85 - 2.7 * k
                s['sign'].default_value = 2.0 * (1 - k)
                s['glow'].default_value = 0.9 * (1 - 0.9 * k)
        return frame
    return build


SCREEN = ((0.1, -0.35, 1.3), (-0.05, 0.1, 1.16), (-0.1, 1.1, 1.0), (-0.1, 1.15, 0.99))
DEVICE = ((0.35, 0.05, 1.45), (0.47, 0.42, 1.12), (0.5, 0.8, 0.8), (0.5, 0.74, 0.8))
HIGH = ((150, -190, 74), (118, -150, 62), (-10, 20, 34), (0, 10, 44))

# ad: (saniye, kare/sn, kurulum)
SHOTS = {
    'a1': (10, 4, city((120, -170, 58), (88, -128, 50), (0, 0, 22), (0, 10, 20), blackout)),
    'a2': (15, 2, net((-0.9, -2.7, 1.5), (0.8, -2.4, 1.42), (0, 1, 0.95), (0, 1, 0.92), 'two')),
    'a3': (12, 2, net((0.75, -0.55, 1.25), (0.35, 0.02, 1.05), (-0.25, 0.8, 0.85), (-0.02, 0.75, 0.86), 'gone', 1.0, 38)),
    'a4': (15, 3, city(*HIGH, cold_return)),
    'a5': (13, 2, room((0.85, -0.9, 1.6), (0.05, -0.1, 1.2), (0, 1.1, 0.95), (-0.1, 1.15, 0.99), 1.7)),
    'a6': (10, 2, room(*DEVICE, 0.5, 'wake', 40)),
    'i1': (10, 2, room((1.1, -0.2, 1.25), (0.85, 0.15, 1.1), (0.5, 0.75, 0.8), (0.5, 0.74, 0.8), 0.75, 'blank', 45)),
    'i2': (15, 2, room((0.44, 0.35, 1.18), (0.48, 0.55, 1.0), (0.5, 0.74, 0.8), (0.5, 0.74, 0.8), 0.3, 'blank', 45)),
    'd1': (20, 3, street((-0.8, -5, 1.6), (0.5, 0.5, 1.7), (0.3, 14, 2.3), (0, 16, 2.0))),
    'd2': (8, 2, city((17, -150, 4), (17, -122, 9), (4, 0, 52), (2, 0, 62), cold_city, 26)),
    'd3': (12, 2, room(*SCREEN, 1.1)),
    's1': (14, 5, core((0.5, -3.6, 1.5), (-0.3, 1.5, 1.45), (0, 12, 1.2), (0, 14, 1.2), 'empty')),
    's2': (16, 2, room((-0.6, -0.3, 1.35), (-0.25, 0.1, 1.2), (-0.1, 1.1, 1.0), (-0.1, 1.15, 0.99), 1.15)),
    'e1': (15, 2, city((-130, -120, 40), (-62, -58, 78), (0, 0, 70), (0, 0, 112), cold_city, 30)),
    'e2': (20, 2, core((-0.7, 3.5, 1.7), (0.2, 7.5, 1.5), (0, 14, 1.2), (0, 14, 1.25))),
    'b1': (20, 5, core((0, 2, 1.5), (0, 9.6, 1.45), (0, 14, 1.25), (0, 14, 1.3))),
    'b2': (12, 2, core((0.6, 10.2, 1.35), (0.35, 10.7, 1.38), (0, 13, 1.25), (0, 13, 1.27), 'turn', 40)),
    'b3': (13, 2, net((0.5, -0.5, 1.2), (0.1, -0.1, 1.05), (-0.04, 0.66, 0.84), (-0.04, 0.66, 0.84), 'mugs', 0.95, 45)),
    'f1': (12, 2, core((0, 5, 1.5), (0, 8, 1.45), (0, 14, 1.25), (0, 14, 1.3), 'fall')),
    'f2': (20, 3, city((-150, -170, 80), (-110, -140, 60), (10, 20, 34), (0, 10, 40), warm_wave)),
    'f3': (14, 2, street((0.9, -3, 1.5), (0, 2, 1.7), (-0.4, 14, 2.2), (0, 16, 2.0), True)),
    'f4': (14, 2, city((150, -150, 60), (120, -160, 70), (0, 0, 40), (0, 20, 46), dawn)),
    'g1': (15, 2, room((0.5, -0.8, 1.5), (-0.05, -0.05, 1.2), (0, 1.1, 1.0), (-0.1, 1.15, 0.99), 1.5)),
    'g2': (20, 2, net((0.9, -2.9, 1.6), (-0.1, -2.2, 1.45), (0, 1, 0.95), (-0.1, 1, 0.95), 'back')),
    'g3': (15, 2, city((20, -210, 46), (-14, -180, 54), (0, 0, 40), (0, 0, 48), dawn)),
    'g4': (10, 2, room((0.9, -0.5, 1.5), (0.3, 0.0, 1.35), (0.2, 1.1, 0.95), (0.1, 1.3, 1.1), 1.3, 'dawn')),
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
