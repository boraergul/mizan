"""Videolardaki şehir ve sokak çekimleri: iki saniyede bir ana kare ve uzaklığı çizilir.
python film.py <kare klasörü> [çekim...]     aradakileri ../video/compose.py, aynı klasörden kurar.

Işığın değişmesi (kararma, soğuma, kepenk) çizilmez; compose.py uzaklıktan bulduğu dünya konumuna göre boyar."""
import json
import math
import os
import sys

sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '../video')]
import bpy  # noqa: E402

import city  # noqa: E402
from depth import FAR, flat  # noqa: E402
from kit import ease, look, mix  # noqa: E402

SIZE, EVERY = (1280, 720), 2
# ad: (saniye, set, ayar, mercek, kamera başı, sonu, bakış başı, sonu)
SHOTS = {
    'a1': (10, 'aerial', {'era': 'once'}, 30, (34, -170, 104), (6, -92, 74), (-10, 300, 70), (-2, 300, 84)),
    'a4': (15, 'aerial', {}, 30, (-22, -130, 92), (4, -70, 72), (6, 300, 86), (0, 400, 118)),
    'd2': (8, 'aerial', {}, 28, (3, 322, 30), (2, 338, 42), (0, 600, 150), (0, 600, 178)),
    'e1': (15, 'aerial', {}, 30, (-14, 250, 62), (12, 385, 168), (0, 610, 120), (0, 610, 208)),
    'f2': (20, 'aerial', {}, 30, (16, -60, 150), (-6, -112, 82), (0, 330, 70), (-2, 300, 84)),
    'f4': (14, 'aerial', {'era': 'bitti', 'dawn': True}, 30, (6, -84, 60), (18, -120, 118), (-2, 300, 84), (0, 400, 92)),
    'g3': (15, 'aerial', {'dawn': True}, 30, (20, -140, 74), (-6, -96, 96), (0, 300, 84), (0, 420, 104)),
    'd1': (20, 'street', {}, 27, (.5, -3.4, 1.55), (-.2, 2.2, 1.65), (.1, 20, 4.0), (0, 24, 4.3)),
    'f3': (14, 'street', {'era': 'bitti'}, 27, (-.6, -2.6, 1.5), (.3, 2.0, 1.75), (0, 20, 3.8), (0, 24, 4.6)),
}


def keys(name):
    return [min(1, k * EVERY / SHOTS[name][0]) for k in range(math.ceil(SHOTS[name][0] / EVERY) + 1)]


def aim(cam, name, t):
    a, b, p, q = SHOTS[name][4:]
    cam.location = mix(a, b, ease(t))
    look(cam, mix(p, q, ease(t)))


def shoot(folder, name, label, samples, scene):
    s = scene
    s.render.resolution_x, s.render.resolution_y = SIZE
    cam = s.camera
    cam.data.lens, cam.data.dof.use_dof = SHOTS[name][3], False
    for i, t in enumerate(keys(name)):
        path = f'{folder}/{name}/{label}{i:02d}.png'
        if not os.path.exists(path):
            aim(cam, name, t)
            s.render.filepath = path
            bpy.ops.render.render(write_still=True)
    # Aynı sahnenin uzaklığı.
    s.cycles.samples, s.cycles.use_denoising, s.cycles.max_bounces, s.cycles.filter_width = 1, False, 0, 0.01
    s.view_settings.view_transform, s.view_settings.look = 'Raw', 'None'
    i = s.render.image_settings
    i.file_format, i.color_mode, i.color_depth, i.exr_codec = 'OPEN_EXR', 'BW', '32', 'PIZ'
    bpy.context.view_layer.material_override = flat()
    w = bpy.data.worlds.new('uzak')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background'].inputs
    bg[0].default_value, bg[1].default_value = (1, 1, 1, 1), FAR
    s.world = w
    for i, t in enumerate(keys(name)):
        aim(cam, name, t)
        s.render.filepath = f'{folder}/{name}/{label}{i:02d}.exr'
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    folder, samples = sys.argv[1], 16
    for name in sys.argv[2:] or SHOTS:
        if os.path.exists(f'{folder}/{name}/sehir.json'):
            continue
        seconds, kind, options, lens, *_ = SHOTS[name]
        shops = []
        if kind == 'aerial':
            shoot(folder, name, 'a', samples, city.aerial(samples, cars=False, **options))
        else:
            shoot(folder, name, 'a', samples, city.street(samples, people=False, shut_all=False, **options))
            shoot(folder, name, 'k', samples, city.street(samples, people=False, shut_all=True, **options))
            shops = city.SHOPS
        cam = bpy.context.scene.camera
        path = []
        for k in range(seconds * 24):
            aim(cam, name, k / (seconds * 24))
            bpy.context.view_layer.update()
            path.append([list(r) for r in cam.matrix_world])
        at = []
        for t in keys(name):
            aim(cam, name, t)
            bpy.context.view_layer.update()
            at.append([list(r) for r in cam.matrix_world])
        with open(f'{folder}/{name}/sehir.json', 'w') as f:
            json.dump({'kind': kind, 'lens': lens, 'seconds': seconds, 'times': keys(name), 'keys': at, 'path': path, 'shops': shops}, f)
        print('bitti', name, flush=True)
    # Odanın penceresinden görünen şehir: gece ve gün doğumu.
    # Kulenin son katından bakınca kule görünmez.
    for name, options in (('pencere', {}), ('pencere-gun', {'dawn': True}), ('pencere-kule', {'era': 'once'})):
        if not os.path.exists(f'{folder}/{name}.png'):
            s = city.aerial(20, **options)
            s.render.filepath = f'{folder}/{name}.png'
            bpy.ops.render.render(write_still=True)
