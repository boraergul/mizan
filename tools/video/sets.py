"""Setler: ağ merkezi, oda ve veri merkezi."""
import math
import random

import bpy

from kit import AMBER, COLD, Mat, ball, box, light, simple, tube


def chair(at, turn, mat, metal):
    parts = [
        box('otur', (0, 0, 0.45), (0.5, 0.5, 0.09), mat, bevel=0.035),
        box('sirt', (0, -0.24, 0.6), (0.46, 0.07, 0.55), mat, bevel=0.03),
        tube('ayak', (0, 0, 0.27), 0.03, 0.36, metal),
    ]
    for k in range(5):
        a = k * math.tau / 5
        parts.append(box('kol', (math.cos(a) * 0.15, math.sin(a) * 0.15, 0.06), (0.3, 0.04, 0.03), metal, a))
    root = bpy.data.objects.new('sandalye', None)
    bpy.context.collection.objects.link(root)
    for p in parts:
        p.parent = root
    root.location, root.rotation_euler[2] = at, turn
    return root


def mug(at, color):
    m = simple('kupa', color, 0.25)
    tube('kupa', (at[0], at[1], at[2] + 0.05), 0.04, 0.1, m)
    tube('cay', (at[0], at[1], at[2] + 0.099), 0.034, 0.004, simple('cay', (0.06, 0.015, 0.004), 0.1))
    bpy.ops.mesh.primitive_torus_add(location=(at[0] + 0.045, at[1], at[2] + 0.05), rotation=(math.pi / 2, 0, 0), major_radius=0.028, minor_radius=0.007)
    bpy.context.object.data.materials.append(m)


def screen_mat(name, color, power, rows=26.0, seed=0.0, axis=2):
    """Metin ekranı. Burada yalnız yazının çevreye verdiği ışık vardır; yazıyı compose.py çizer."""
    m = Mat(name)
    shift = m.n('Value')
    p = m.n('Value')
    p.label = 'guc'  # compose.py yazıyı bu parlaklıkla çizer
    p.outputs[0].default_value = power
    glow = m.math('MULTIPLY', p.outputs[0], 0.17)
    return m.finish(m.pbr((0.005, 0.005, 0.008), 0.15, 0, color, glow)), p.outputs[0], shift.outputs[0]


def monitor(at, turn, size, face, shell):
    w, h = size
    root = bpy.data.objects.new('ekran', None)
    bpy.context.collection.objects.link(root)
    parts = [
        box('kasa', (0, 0.05, 0.12), (w + 0.05, 0.07, h + 0.05), shell, bevel=0.012),
        box('cam', (0, 0.011, 0.145), (w, 0.01, h), face),
        box('boyun', (0, 0.08, 0.0), (0.06, 0.05, 0.2), shell),
        box('taban', (0, 0.08, 0.0), (0.26, 0.2, 0.02), shell, bevel=0.008),
    ]
    for p in parts:
        p.parent = root
    root.location, root.rotation_euler[2] = at, turn
    return root


def rack(at, turn, color, rnd, shell, leds):
    root = bpy.data.objects.new('kabin', None)
    bpy.context.collection.objects.link(root)
    parts = [box('kabin', (0, 0, 0), (0.62, 0.9, 2.1), shell, bevel=0.01)]
    for k in range(20):
        z = 0.1 + k * 0.098
        parts.append(box('birim', (0, -0.452, z), (0.54, 0.02, 0.085), leds['face']))
        for q in range(rnd.randint(1, 5)):
            parts.append(box('led', (-0.22 + q * 0.035 + rnd.random() * 0.01, -0.466, z + 0.035), (0.013, 0.006, 0.013), rnd.choice(leds['lamps'])))
    for p in parts:
        p.parent = root
    root.location, root.rotation_euler[2] = at, turn
    return root


def led_set(colors, power=30):
    lamps = [simple(f'led{i}', (0, 0, 0), glow=c, power=power) for i, c in enumerate(colors)]
    return {'face': simple('panel', (0.03, 0.033, 0.045), 0.35, 0.7), 'lamps': lamps}


def walkie(at, turn):
    """El telsizi: kauçuk gövde, kısa anten, iki düğme, ekran, hoparlör ızgarası, tuş takımı ve yanda konuşma tuşu."""
    root = bpy.data.objects.new('telsiz', None)
    bpy.context.collection.objects.link(root)
    body = simple('tgovde', (0.035, 0.037, 0.034), 0.55)
    rubber = simple('tkaucuk', (0.012, 0.012, 0.013), 0.8)
    face = simple('tyuz', (0.07, 0.072, 0.066), 0.42)
    metal = simple('tmetal', (0.35, 0.35, 0.36), 0.35, 0.9)
    keys = simple('ttus', (0.17, 0.17, 0.16), 0.5)
    lcd = simple('tlcd', (0.02, 0.02, 0.01), glow=(1.0, 0.55, 0.12), power=1.5)
    ink = simple('tyazi', (0.02, 0.01, 0.0), 0.6)
    orange = simple('tturuncu', (0.75, 0.16, 0.02), 0.5)
    led = simple('tled', (0, 0, 0), glow=(1, 0.1, 0.04), power=60)
    parts = [
        box('batarya', (0, 0.006, 0), (0.064, 0.036, 0.075), rubber, bevel=0.006),
        box('govde', (0, 0, 0.012), (0.062, 0.034, 0.128), body, bevel=0.007),
        box('omuz', (0, 0, 0.128), (0.056, 0.03, 0.016), body, bevel=0.005),
        box('yuz', (0, -0.0165, 0.02), (0.05, 0.003, 0.112), face, bevel=0.0014),
        # Anten: kalın dip, incelen kauçuk, yuvarlak uç.
        tube('antendip', (-0.018, 0.002, 0.151), 0.0085, 0.014, metal),
        tube('anten', (-0.018, 0.002, 0.215), 0.0078, 0.118, rubber, 0.0052),
        ball('antenuc', (-0.018, 0.002, 0.274), (0.0053, 0.0053, 0.006), rubber),
        # Ses ve kanal düğmeleri.
        tube('dugme1', (0.004, 0.0, 0.151), 0.0068, 0.016, rubber, 0.006, sides=14),
        tube('dugme2', (0.02, 0.0, 0.149), 0.0062, 0.012, rubber, 0.0055, sides=14),
        box('cizgi', (0.004, -0.0055, 0.1595), (0.0014, 0.006, 0.001), metal),
        box('tled', (-0.001, -0.0135, 0.1435), (0.007, 0.005, 0.0035), led, bevel=0.001),
        box('lcdcerceve', (0, -0.0186, 0.098), (0.042, 0.002, 0.024), rubber, bevel=0.0008),
        box('lcd', (0, -0.0198, 0.1005), (0.036, 0.0012, 0.019), lcd),
        box('ptt', (-0.0325, 0, 0.075), (0.005, 0.017, 0.036), orange, bevel=0.0022),
        box('yantus', (-0.0322, 0, 0.056), (0.004, 0.014, 0.012), rubber, bevel=0.0015),
        box('klips', (0, 0.027, 0.045), (0.022, 0.004, 0.07), metal, bevel=0.0015),
        box('etiket', (0, -0.0184, 0.0235), (0.022, 0.0008, 0.004), metal),
    ]
    for k in range(7):  # hoparlör ızgarası
        w = 0.034 if 0 < k < 6 else 0.026
        parts.append(box('izgara', (0, -0.0184, 0.0665 + k * 0.0042), (w, 0.0012, 0.0019), ink))
    for i in range(4):
        for j in range(4):
            parts.append(box('tus', ((i - 1.5) * 0.0108, -0.0186, 0.031 + j * 0.0082), (0.0086, 0.0028, 0.0055), keys, bevel=0.001))
    # Ekrandaki frekans: 146.520 ve sinyal çubukları.
    segments = {'0': 'abcdef', '1': 'bc', '2': 'abged', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc'}
    spot = {'a': (0, 2, 1), 'g': (0, 1, 1), 'd': (0, 0, 1), 'f': (-1, 1.5, 0), 'b': (1, 1.5, 0), 'e': (-1, 0.5, 0), 'c': (1, 0.5, 0)}
    x = -0.0135
    for ch in '146.520':
        if ch == '.':
            parts.append(box('n', (x - 0.0012, -0.0206, 0.1035), (0.001, 0.0006, 0.001), ink))
            x += 0.0014
            continue
        for seg in segments[ch]:
            dx, dz, wide = spot[seg]
            parts.append(box('s', (x + dx * 0.0015, -0.0206, 0.1037 + dz * 0.0036 - (0 if wide else 0.0016)), (0.0028, 0.0006, 0.0008) if wide else (0.0008, 0.0006, 0.0032), ink))
        x += 0.0052
    for k in range(5):
        parts.append(box('sinyal', (0.004 + k * 0.0028, -0.0206, 0.1143), (0.0016, 0.0006, 0.0008 + k * 0.0007), ink))
    for p in parts:
        p.parent = root
    root.location, root.rotation_euler[2] = at, turn
    # Kadrajda okunması için gerçeğinden bir çeyrek büyüktür.
    root.scale = (1.25, 1.25, 1.25)
    return led


def netroom():
    """Ağ merkezi: iki sandalye, iki kupa, telsiz."""
    rnd = random.Random(3)
    shell = simple('metal', (0.045, 0.05, 0.065), 0.4, 0.6)
    floor = simple('zemin', (0.05, 0.05, 0.06), 0.22)
    wall = simple('duvar', (0.06, 0.065, 0.085), 0.8)
    wood = simple('ahsap', (0.09, 0.045, 0.025), 0.35)
    cloth = simple('kumas', (0.05, 0.06, 0.1), 0.85)
    box('zemin', (0, 0, -0.1), (12, 12, 0.1), floor)
    box('duvar', (0, 3.2, 0), (12, 0.2, 4), wall)
    leds = led_set([AMBER, (0.2, 1, 0.45), AMBER])
    for k in range(9):
        rack((-3.0 + k * 0.72, 2.6, 0), 0, None, rnd, shell, leds)
    box('masa', (0, 0.9, 0.72), (3.0, 0.8, 0.05), wood, bevel=0.01)
    for x in (-1.4, 1.4):
        box('ayak', (x, 0.9, 0), (0.06, 0.7, 0.72), shell)
    screens = []
    for i, x in enumerate((-1.0, -0.42, 0.42, 1.0)):
        face, p, shift = screen_mat(f's{i}', AMBER, 1.6, seed=float(i))
        monitor((x, 1.05, 0.77), (-0.18, -0.06, 0.06, 0.18)[i] * -1, (0.52, 0.32), face, shell)
        screens.append((p, shift))
    left = chair((-0.7, -0.05, 0), 0.15, cloth, shell)
    right = chair((0.7, -0.05, 0), -0.2, cloth, shell)
    mug((-0.28, 0.66, 0.77), (0.5, 0.12, 0.05))
    mug((0.2, 0.66, 0.77), (0.08, 0.2, 0.35))
    led = walkie((0.0, 0.7, 0.77), 0.32)
    # Telsizin biçimini masanın karanlığından ayıran küçük ışık.
    light('AREA', (0.25, 0.25, 1.25), (1, 0.8, 0.58), 1.1, 0.18, aim=(0, 0.7, 0.86))
    light('AREA', (-0.3, 0.98, 1.1), (0.45, 0.65, 1), 0.7, 0.12, aim=(0, 0.7, 0.88))
    lamp = light('AREA', (0, 0.3, 3.2), (1, 0.72, 0.42), 28, 1.2, aim=(0, 0.6, 0))
    back = light('AREA', (0, 2.0, 3.0), (0.35, 0.5, 1), 22, 3, aim=(0, 2.8, 1))
    return {'screens': screens, 'left': left, 'right': right, 'lamp': lamp, 'back': back, 'led': led.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']}


def room():
    """Oyuncunun odası: masa, eski cihaz, yağmurlu pencere."""
    shell = simple('metal', (0.04, 0.04, 0.05), 0.4, 0.4)
    wall = simple('duvar', (0.07, 0.06, 0.07), 0.9)
    wood = simple('ahsap', (0.11, 0.052, 0.026), 0.4)
    box('zemin', (0, 0, -0.1), (8, 8, 0.1), simple('zemin', (0.05, 0.03, 0.02), 0.45))
    for at, size in (((-2.45, 1.9, 0), (2.7, 0.15, 3)), ((2.45, 1.9, 0), (2.7, 0.15, 3)), ((0, 1.9, 0), (2.3, 0.15, 1.0)), ((0, 1.9, 2.3), (2.3, 0.15, 0.7))):
        box('duvar', at, size, wall)
    frame = simple('cerceve', (0.03, 0.03, 0.035), 0.5)
    for x in (-1.1, 0, 1.1):
        box('c', (x, 1.88, 1.0), (0.05, 0.08, 1.3), frame)
    # Pencerenin ardındaki şehir: bulanık ışıklar.
    rnd = random.Random(5)
    glows = [simple(f'g{i}', (0, 0, 0), glow=c, power=6) for i, c in enumerate([(1, 0.5, 0.16), (1, 0.66, 0.32), COLD, COLD])]
    dark = simple('uzak', (0.01, 0.014, 0.03), 0.8, glow=(0.02, 0.03, 0.08), power=0.4)
    for i in range(46):
        x, y, h = rnd.uniform(-16, 16), rnd.uniform(14, 30), rnd.uniform(2, 11)
        box('bina', (x, y, -6), (rnd.uniform(1.4, 3), 1.5, 6 + h), dark)
        for _ in range(16):
            box('p', (x + rnd.uniform(-0.8, 0.8), y - 0.8, rnd.uniform(-4, h - 0.5)), (0.13, 0.02, 0.18), rnd.choice(glows))
    box('masa', (0, 0.95, 0.72), (2.6, 0.95, 0.05), wood, bevel=0.01)
    box('cekmece', (0.95, 0.9, 0.42), (0.55, 0.8, 0.3), wood, bevel=0.01)
    face, power, shift = screen_mat('ana', AMBER, 1.5, 22.0)
    monitor((-0.1, 1.15, 0.77), 0.0, (0.72, 0.42), face, shell)
    keys = simple('tus', (0.06, 0.06, 0.075), 0.5)
    box('klavye', (-0.1, 0.72, 0.77), (0.46, 0.16, 0.018), shell, bevel=0.006)
    for r in range(4):
        for c in range(13):
            box('t', (-0.3 + c * 0.033, 0.665 + r * 0.035, 0.788), (0.027, 0.029, 0.008), keys)
    mug((-0.62, 0.82, 0.77), (0.5, 0.12, 0.05))
    # Deniz'in cihazı.
    old = simple('eski', (0.16, 0.13, 0.09), 0.55)
    box('cihaz', (0.52, 0.72, 0.77), (0.3, 0.2, 0.035), old, -0.25, bevel=0.012)
    small, spower, sshift = screen_mat('kucuk', AMBER, 1.6, 9.0, 4.0, axis=1)
    box('cihazekran', (0.5, 0.735, 0.806), (0.22, 0.11, 0.002), small, -0.25)
    lamp = light('AREA', (0.9, 1.2, 1.7), (1, 0.55, 0.2), 6, 0.3, aim=(0.4, 0.7, 0.75))
    moon = light('AREA', (0, 3.4, 2.4), (0.35, 0.5, 1), 60, 2.5, aim=(0, 0.5, 0.7))
    glow = light('AREA', (-0.1, 1.08, 1.0), AMBER, 3, 0.5, aim=(-0.1, 0.0, 0.9))
    return {'power': power, 'shift': shift, 'device': spower, 'deviceShift': sshift, 'lamp': lamp, 'moon': moon, 'glow': glow}


def person(at, turn, mat, sitting=True):
    """Yüzü görünmeyen siluet."""
    root = bpy.data.objects.new('kisi', None)
    bpy.context.collection.objects.link(root)
    base = 0.5 if sitting else 0.95
    parts = [
        ball('govde', (0, 0, base + 0.32), (0.2, 0.13, 0.34), mat),
        ball('omuz', (0, 0, base + 0.52), (0.245, 0.11, 0.11), mat),
        tube('boyun', (0, 0, base + 0.66), 0.055, 0.14, mat),
        ball('bas', (0, 0.015, base + 0.82), (0.095, 0.115, 0.135), mat),
        ball('sac', (0, -0.02, base + 0.85), (0.108, 0.118, 0.125), mat),
    ]
    if not sitting:
        for x in (-0.09, 0.09):
            parts.append(tube('bacak', (x, 0, 0.48), 0.07, 0.98, mat, 0.1))
    for x in (-1, 1):
        parts.append(tube('kol', (x * 0.24, 0.05, base + 0.32), 0.05, 0.42, mat, 0.06, (0.25, x * -0.12, 0)))
    for p in parts:
        p.parent = root
    root.location, root.rotation_euler[2] = at, turn
    return root


def core():
    """Mizan veri merkezi: soğuk ışıklı uzun koridor, sonunda Bekçi'nin ekran duvarı."""
    rnd = random.Random(9)
    shell = simple('metal', (0.05, 0.055, 0.07), 0.3, 0.7)
    leds = led_set([COLD, COLD, (0.5, 0.7, 1)], 36)
    box('zemin', (0, 8, -0.1), (12, 34, 0.1), simple('zemin', (0.05, 0.055, 0.07), 0.12))
    box('tavan', (0, 8, 3), (12, 34, 0.1), simple('tavan', (0.04, 0.04, 0.05), 0.8))
    for k in range(24):
        for s in (-1, 1):
            rack((s * 1.55, -4 + k * 0.66, 0), s * -math.pi / 2, None, rnd, shell, leds)
    strip = simple('serit', (0, 0, 0), glow=COLD, power=7)
    strips = strip.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    for k in range(8):
        box('serit', (0, -3 + k * 2.1, 2.93), (0.16, 1.4, 0.03), strip)
    walls = []
    for i in range(5):
        for j in range(3):
            face, p, shift = screen_mat(f'w{i}{j}', COLD, 1.3, 18.0, float(i * 3 + j))
            monitor(((i - 2) * 0.92, 15.2 - abs(i - 2) * 0.16, 0.62 + j * 0.6), -(i - 2) * 0.18, (0.84, 0.5), face, shell)
            walls.append((p, shift))
    box('masa', (0, 13.9, 0.72), (2.4, 0.7, 0.04), shell, bevel=0.01)
    black = simple('siluet', (0.012, 0.012, 0.018), 0.7)
    light('AREA', (0, 12.2, 2.6), COLD, 14, 1.0, aim=(0, 13, 1))
    who = person((0, 13.0, 0), 0, black)
    seat = chair((0, 12.95, 0), 0, black, shell)
    return {'strips': strips, 'walls': walls, 'who': who, 'seat': seat}


def doorway(opened):
    """Eski merkezin kapısı: ıslak avlu, demir kapı, üstünde tek lamba. `opened`: içeriden sıcak ışık vurur, eşikte iki kişi durur."""
    rnd = random.Random(11)
    metal = simple('metal', (0.06, 0.065, 0.075), 0.45, 0.7)
    rust = simple('kapi', (0.07, 0.05, 0.045), 0.5, 0.5)
    brick = simple('tugla', (0.055, 0.045, 0.045), 0.9)
    dark = simple('derz', (0.022, 0.02, 0.024), 0.95)
    coat = simple('siluet', (0.022, 0.024, 0.032), 0.85)
    box('zemin', (0, -4, -0.1), (16, 9, 0.1), simple('zemin', (0.03, 0.033, 0.042), 0.16))
    # Kapı boşluğunun iki yanı ve üstü ayrı duvardır.
    for at, size in (((-4.55, 0.62, 0), (7.9, 0.2, 4.2)), ((4.55, 0.62, 0), (7.9, 0.2, 4.2)), ((0, 0.62, 2.2), (1.2, 0.2, 2.0))):
        box('duvar', at, size, dark)
    for row in range(38):
        z = 0.02 + row * 0.11
        for k in range(-16, 17):
            x = k * 0.25 + (0.125 if row % 2 else 0)
            if abs(x) < 0.76 and z < 2.24:
                continue
            box('tugla', (x, 0.51 + rnd.random() * 0.008, z), (0.236, 0.03, 0.098), brick)
    for x in (-0.64, 0.64):
        box('pervaz', (x, 0.47, 0), (0.09, 0.14, 2.24), metal, bevel=0.008)
    box('pervaz', (0, 0.47, 2.2), (1.37, 0.14, 0.09), metal, bevel=0.008)
    box('esik', (0, 0.3, 0), (1.5, 0.5, 0.05), metal, bevel=0.01)
    leaf = bpy.data.objects.new('kanat', None)
    bpy.context.collection.objects.link(leaf)
    for p in [box('kanat', (0.59, 0, 0.05), (1.17, 0.05, 2.14), rust, bevel=0.006), box('kol', (1.05, -0.06, 1.02), (0.16, 0.03, 0.025), metal, bevel=0.006),
              *[box('kusak', (0.59, -0.032, z), (1.05, 0.02, 0.06), metal, bevel=0.004) for z in (0.25, 1.35, 1.95)]]:
        p.parent = leaf
    leaf.location, leaf.rotation_euler[2] = (-0.59, 0.5, 0), 1.75 if opened else 0
    box('boru', (1.5, 0.44, 0), (0.09, 0.09, 4.2), metal)
    box('tabela', (1.05, 0.47, 1.55), (0.42, 0.03, 0.26), simple('tabela', (0.32, 0.3, 0.24), 0.6), bevel=0.004)
    bpy.ops.object.text_add(location=(1.05, 0.452, 1.68), rotation=(math.pi / 2, 0, 0))
    sign = bpy.context.object
    sign.data.body, sign.data.align_x, sign.data.align_y, sign.data.size = 'KÖRFEZ\nAĞ MERKEZİ', 'CENTER', 'CENTER', 0.062
    sign.data.materials.append(simple('harf', (0.03, 0.03, 0.035), 0.6))
    sign.location.z = 1.7
    box('siperlik', (0, 0.22, 2.42), (0.36, 0.44, 0.03), metal, bevel=0.006)
    box('ampul', (0, 0.2, 2.37), (0.2, 0.07, 0.035), simple('ampul', (0, 0, 0), glow=(1, 0.62, 0.28), power=26))
    lamp = light('AREA', (0, 0.12, 2.34), (1, 0.62, 0.3), 42, 0.22, aim=(0, -0.55, 0))
    light('AREA', (-3.2, -4.6, 4.2), (0.35, 0.55, 1), 210, 1.6, aim=(0, 0, 0.8))
    light('AREA', (3.6, -2.2, 3.2), (0.3, 0.75, 0.95), 60, 0.8, aim=(0.3, 0.2, 0.9))
    steam = None
    if opened:
        # Eşikte iki kişi: biri içeride, biri dışarıda, aralarında iki kupa.
        figure((-0.37, -0.2, 0), -1.35, coat, [(-0.1, -0.3, 1.15)])
        figure((0.42, -0.12, 0), 1.4, coat, [(0.135, -0.27, 1.17)])
        mug((-0.06, -0.31, 1.11), (0.5, 0.12, 0.05))
        mug((0.095, -0.27, 1.13), (0.08, 0.2, 0.35))
        inside = simple('ic', (0.3, 0.2, 0.12), 0.9)
        box('ic', (0, 3.4, 0), (4, 0.1, 3), inside)
        box('iczemin', (0, 2.1, -0.1), (4, 2.8, 0.1), inside)
        steam = light('AREA', (0.1, 2.6, 1.6), (1, 0.6, 0.27), 150, 1.1, aim=(0, -0.6, 0.9))
    else:
        figure((0.02, -0.5, 0), -0.25, coat, [(0.07, -0.15, 1.15), (0.33, -0.3, 1.12)])
        mug((0.09, -0.11, 1.1), (0.5, 0.12, 0.05))
        mug((0.37, -0.28, 1.07), (0.08, 0.2, 0.35))
    return {'lamp': lamp, 'inside': steam}


def figure(at, turn, mat, hands=(), hood=True):
    """Ayakta, uzun paltolu siluet, `hood`: kapüşonu başında. Parçalar tek kumaş gibi kaynaştırılır; `hands`: kolların uzandığı dünya noktaları."""
    from mathutils import Matrix, Vector
    parts = [
        ball('govde', (0, 0, 1.2), (0.185, 0.125, 0.3), mat),
        ball('omuz', (0, -0.005, 1.4), (0.225, 0.1, 0.085), mat),
        tube('palto', (0, 0, 0.83), 0.225, 0.86, mat, 0.16, sides=40),
        ball('yaka', (0, -0.02, 1.49), (0.115, 0.11, 0.075), mat),
        ball('bas', (0, 0.02, 1.645), (0.09, 0.108, 0.125), mat),
        ball('kapuson', (0, -0.025, 1.635), (0.112, 0.118, 0.138) if hood else (0.093, 0.1, 0.122), mat),
    ]
    if hood:
        parts.append(ball('sirtkap', (0, -0.09, 1.47), (0.1, 0.07, 0.09), mat))
    parts[2].scale[1] = 0.68
    for x in (-0.085, 0.085):
        parts.append(tube('bacak', (x, 0, 0.24), 0.062, 0.48, mat, 0.07))
        parts.append(ball('ayakkabi', (x, 0.05, 0.045), (0.055, 0.13, 0.05), mat))
    place = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z')
    ends = [place.inverted() @ Vector(h) for h in hands] or [Vector((-0.25, 0.04, 0.82)), Vector((0.25, 0.04, 0.82))]
    for end in ends:
        side = -1 if end.x < 0 else 1
        shoulder = Vector((side * 0.2, 0, 1.4))
        # Dirsek, omuzla elin ortasından aşağıda ve dışarıdadır.
        elbow = (shoulder + end) / 2 + (Vector((side * 0.06, -0.05, -0.13)) if hands else Vector((side * 0.03, -0.03, 0)))
        for a, b, r1, r2 in ((shoulder, elbow, 0.062, 0.05), (elbow, end, 0.052, 0.036)):
            go = b - a
            o = tube('kol', (0, 0, 0), r1, go.length, mat, r2)
            o.location, o.rotation_euler = (a + b) / 2, go.to_track_quat('Z', 'Y').to_euler()
            parts.append(o)
        parts += [ball('dirsek', elbow, (0.052, 0.052, 0.052), mat), ball('el', end, (0.04, 0.045, 0.045), mat)]
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    body = parts[0]
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    m = body.modifiers.new('kumas', 'REMESH')
    m.mode, m.voxel_size, m.use_smooth_shade = 'VOXEL', 0.011, True
    k = body.modifiers.new('yumusat', 'SMOOTH')
    k.factor, k.iterations = 0.6, 9
    body.matrix_world = place
    return body


def boardroom():
    """Kulenin son katı: uzun masa, dokuz boş sandalye, şehre bakan cam ve sırtı dönük biri."""
    shell = simple('metal', (0.05, 0.055, 0.07), 0.3, 0.7)
    top = simple('masa', (0.02, 0.022, 0.028), 0.08, 0.1)
    cloth = simple('kumas', (0.028, 0.03, 0.038), 0.6)
    suit = simple('siluet', (0.014, 0.015, 0.02), 0.75)
    box('zemin', (0, -1, -0.1), (12, 8, 0.1), simple('zemin', (0.03, 0.034, 0.045), 0.14))
    box('tavan', (0, -1, 3.2), (12, 8, 0.1), simple('tavan', (0.03, 0.03, 0.038), 0.8))
    for x in (-4.6, 4.6):
        box('yan', (x, -1, 0), (0.2, 8, 3.2), simple('yan', (0.04, 0.044, 0.056), 0.7))
    # Camın ardındaki şehri compose.py çizer; burada yalnız çerçeve vardır.
    for k in range(-3, 4):
        box('cita', (k * 1.45, 2.8, 0), (0.05, 0.08, 3.2), shell)
    for z in (0.0, 3.05):
        box('cita', (0, 2.8, z), (9.2, 0.08, 0.14), shell)
    box('masa', (0, -0.7, 0.72), (1.35, 4.6, 0.05), top, bevel=0.012)
    for y in (-2.4, 1.0):
        box('ayak', (0, y, 0), (0.5, 0.12, 0.72), shell)
    for k in range(4):
        for s in (-1, 1):
            chair((s * 1.05, -2.3 + k * 1.05, 0), s * math.pi / 2, cloth, shell)
    chair((0.55, 2.0, 0), 2.6, cloth, shell)
    # Masadaki not, kalem ve hiç içilmemiş su.
    box('not', (0.12, -0.55, 0.771), (0.21, 0.297, 0.0012), simple('kagit', (0.75, 0.74, 0.7), 0.85), 0.16)
    for r in range(7):
        box('satir', (0.12 - 0.02 * (r % 3) - (0.11 - r * 0.028) * 0.16, -0.55 + 0.11 - r * 0.028, 0.7728), (0.15 - 0.04 * (r % 3 == 2), 0.004, 0.0004), simple('murekkep', (0.03, 0.04, 0.09), 0.7), 0.16)
    tube('kalem', (0.3, -0.5, 0.777), 0.0055, 0.14, simple('kalem', (0.01, 0.01, 0.012), 0.2, 0.6), turn=(math.pi / 2, 0, 0.5), sides=16)
    tube('bardak', (-0.18, -0.35, 0.83), 0.034, 0.12, simple('cam', (0.25, 0.3, 0.34), 0.05))
    who = figure((-0.62, 2.25, 0), 0.0, suit, hood=False)
    lamp = light('AREA', (0, -0.6, 3.0), COLD, 60, 0.5, aim=(0.1, -0.6, 0.77))
    rim = light('AREA', (0.8, 3.6, 2.6), (0.5, 0.68, 1), 150, 2.2, aim=(-0.4, 1.2, 0.9))
    rim.visible_glossy = False
    return {'lamp': lamp, 'rim': rim, 'who': who}


def eastline():
    """Doğu hattı: karanlık şehre bakan bir dam, açık hat dolabı, sandığın üstünde el telsizi ve fener. `city`: pencere öbekleri, sırayla yanar."""
    rnd = random.Random(21)
    shell = simple('metal', (0.05, 0.055, 0.065), 0.45, 0.6)
    wood = simple('ahsap', (0.1, 0.055, 0.03), 0.6)
    wet = simple('zemin', (0.03, 0.033, 0.04), 0.14)
    box('dam', (0, 0.4, -0.1), (9, 4.4, 0.1), wet)
    box('korkuluk', (0, 2.45, 0), (9, 0.16, 0.5), simple('beton', (0.055, 0.057, 0.065), 0.85), bevel=0.01)
    box('korkulukust', (0, 2.45, 0.5), (9, 0.24, 0.05), shell, bevel=0.008)
    # Hat dolabı: kapağı açık, içinde yanıp sönen birkaç ışık.
    box('dolap', (-1.5, 1.5, 0), (0.95, 0.5, 1.65), shell, 0.35, bevel=0.01)
    leds = led_set([AMBER, AMBER, (1, 0.12, 0.05)], 22)
    face = bpy.data.objects.new('yuz', None)
    bpy.context.collection.objects.link(face)
    parts = [box('ic', (0, -0.253, 0.12), (0.82, 0.01, 1.42), leds['face'])]
    for r in range(9):
        parts.append(box('raf', (0, -0.262, 0.2 + r * 0.145), (0.76, 0.02, 0.1), shell, bevel=0.003))
        for q in range(9):
            if rnd.random() < 0.55:
                parts.append(box('led', (-0.33 + q * 0.08, -0.276, 0.245 + r * 0.145), (0.014, 0.006, 0.014), rnd.choice(leds['lamps'])))
    cables = [simple(f'kablo{i}', c, 0.5) for i, c in enumerate([(0.3, 0.12, 0.03), (0.04, 0.12, 0.2), (0.12, 0.12, 0.12)])]
    for q in range(8):
        parts.append(tube('kablo', (-0.3 + q * 0.085, -0.3, rnd.uniform(0.5, 1.1)), 0.008, rnd.uniform(0.3, 0.8), cables[q % 3], turn=(0, rnd.uniform(-0.3, 0.3), 0), sides=10))
    for p in parts:
        p.parent = face
    face.location, face.rotation_euler[2] = (-1.5, 1.5, 0), 0.35
    box('kapak', (-0.86, 1.42, 0.1), (0.04, 0.42, 1.45), shell, -0.75, bevel=0.006)
    box('sandik', (0.15, 0.95, 0), (0.95, 0.6, 0.72), wood, 0.05, bevel=0.01)
    for z in (0.18, 0.42, 0.62):
        box('cita', (0.15, 0.64, z), (0.95, 0.02, 0.05), shell, 0.05)
    led = walkie((0.12, 0.84, 0.72), 0.16)
    lcd = bpy.data.materials['tlcd'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    mug((0.42, 0.9, 0.72), (0.08, 0.2, 0.35))
    # Fener: cam gövde ve içindeki sıcak ışık.
    tube('fenerdip', (-0.2, 1.0, 0.745), 0.055, 0.05, shell)
    tube('fener', (-0.2, 1.0, 0.82), 0.032, 0.1, simple('alev', (0, 0, 0), glow=(1, 0.5, 0.16), power=7))
    tube('fenerust', (-0.2, 1.0, 0.895), 0.058, 0.04, shell, 0.03)
    for a in range(4):
        tube('tel', (-0.2 + math.cos(a * 1.57 + 0.4) * 0.05, 1.0 + math.sin(a * 1.57 + 0.4) * 0.05, 0.82), 0.003, 0.12, shell, sides=8)
    lamp = light('AREA', (-0.25, 0.62, 1.12), (1, 0.55, 0.22), 2.6, 0.16, aim=(0.12, 0.86, 0.82))
    sky = light('AREA', (2.4, 3.2, 3.6), (0.35, 0.5, 1), 90, 2.4, aim=(0, 1, 0.6))
    light('AREA', (1.3, 1.9, 1.5), (0.5, 0.68, 1), 7, 0.5, aim=(0.12, 0.84, 0.85))
    # Karanlık şehir: her pencere bir öbeğe bağlıdır, öbekler videonun sonunda sırayla yanar.
    dark = simple('uzak', (0.012, 0.016, 0.03), 0.8, glow=(0.016, 0.026, 0.065), power=0.5)
    city = []
    groups = []
    for i in range(14):
        m = simple(f'sehir{i}', (0, 0, 0), glow=[(1, 0.55, 0.2), (1, 0.72, 0.4), COLD, (1, 0.62, 0.3)][i % 4], power=0)
        groups.append(m)
        city.append(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'])
    glass = [[] for _ in groups]
    for i in range(110):
        y = rnd.uniform(20, 70)
        x = rnd.uniform(-0.75, 0.75) * y
        w, top = rnd.uniform(2, 4.5), rnd.uniform(-6, 0.5) + y * 0.1 * rnd.random()
        box('bina', (x, y, -22), (w, 2, 22 + top), dark)
        # Işık mahalle mahalle gelir: soldan sağa, komşu binalar yakın anlarda yanar.
        group = min(13, max(0, int((x / y + 0.75) / 1.5 * 14 + rnd.uniform(-1.2, 1.2))))
        lit = rnd.uniform(0.25, 0.7)
        for r in range(int((top + 10) / 0.55)):
            for q in range(int((w - 0.3) / 0.36)):
                if rnd.random() < lit:
                    glass[group].append((x - w / 2 + 0.3 + q * 0.36, y - 1.02, top - 0.6 - r * 0.55))
    for m, spots in zip(groups, glass):
        # Bir öbeğin bütün pencereleri tek nesnedir.
        me = bpy.data.meshes.new('pencere')
        me.from_pydata([(x + a, y, z + b) for x, y, z in spots for a, b in ((-0.09, 0), (0.09, 0), (0.09, 0.26), (-0.09, 0.26))], [],
                       [tuple(range(k * 4, k * 4 + 4)) for k in range(len(spots))])
        me.materials.append(m)
        bpy.context.collection.objects.link(bpy.data.objects.new('pencere', me))
    return {'led': led.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'lcd': lcd, 'city': city, 'lamp': lamp, 'sky': sky}


def oldcore():
    """Kesinti gecesi eski çekirdek: yarısı sönük iki kabin sırası, aralarında elinde telsizle sırtı dönük biri."""
    rnd = random.Random(17)
    shell = simple('metal', (0.05, 0.05, 0.055), 0.4, 0.6)
    coat = simple('siluet', (0.03, 0.028, 0.03), 0.85)
    leds = led_set([AMBER, AMBER, (1, 0.12, 0.05)], 26)
    off = {'face': leds['face'], 'lamps': [simple('sonuk', (0.03, 0.02, 0.015), 0.5)]}
    box('zemin', (0, 3, -0.1), (8, 14, 0.1), simple('zemin', (0.045, 0.042, 0.045), 0.2))
    box('tavan', (0, 3, 2.9), (8, 14, 0.1), simple('tavan', (0.03, 0.03, 0.033), 0.9))
    box('duvar', (0, 7.4, 0), (8, 0.2, 3), simple('duvar', (0.05, 0.05, 0.058), 0.8))
    for k in range(10):
        for s in (-1, 1):
            rack((s * 1.35, -0.8 + k * 0.8, 0), s * -math.pi / 2, None, rnd, shell, leds if rnd.random() < 0.6 else off)
    for k in range(5):
        tube('kablo', (-0.6 + k * 0.3, 3 + k * 0.2, 2.82), 0.02, 9, simple('boru', (0.02, 0.02, 0.022), 0.6), turn=(math.pi / 2, 0, 0), sides=10)
    who = figure((0.05, 3.1, 0), 0.0, coat, [(0.2, 3.22, 1.56), (-0.26, 3.16, 0.84)], hood=False)
    led = walkie((0.215, 3.2, 1.47), 0.5)
    # Elfeneri arka duvarı aydınlatır, siluet onun önünde okunur.
    torch = light('AREA', (-0.2, 4.6, 1.5), (1, 0.66, 0.34), 6, 0.5, aim=(0.05, 3.1, 1.4))
    beam = light('AREA', (-0.1, 3.9, 1.5), (1, 0.72, 0.42), 110, 0.2, aim=(0.1, 7.2, 1.3))
    torch.data.spread = 1.0
    light('AREA', (0.9, 0.4, 2.6), (0.35, 0.5, 1), 22, 1.2, aim=(0.1, 3.1, 1.2))
    return {'who': who, 'led': led.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'torch': torch, 'beam': beam}
