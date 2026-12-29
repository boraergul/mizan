"""Setler: şehir, ağ merkezi, oda, veri merkezi ve çarşı."""
import math
import random

import bpy

from kit import AMBER, COLD, FOG, Mat, ball, box, camera, light, simple, tube


def city(seed=7):
    """Döner: pencerelerin düğmeleri. `on` yanan pay, `cold` soğuk pay, `edge` sönmenin ilerlediği uzaklık."""
    rnd = random.Random(seed)
    m = Mat('bina')
    geo = m.n('NewGeometry')
    pos, nor = m.n('SeparateXYZ', {0: geo.outputs['Position']}), m.n('SeparateXYZ', {0: geo.outputs['Normal']})
    side = m.math('GREATER_THAN', m.math('ABSOLUTE', nor.outputs[1]), 0.5)
    u = m.math('ADD', m.math('MULTIPLY', pos.outputs[0], side), m.math('MULTIPLY', pos.outputs[1], m.math('SUBTRACT', 1.0, side)))
    u, v = m.math('DIVIDE', u, 2.3), m.math('DIVIDE', pos.outputs[2], 3.1)
    fu, fv = m.math('FRACT', u), m.math('FRACT', v)
    inside = lambda f, a, b: m.math('MULTIPLY', m.math('GREATER_THAN', f, a), m.math('LESS_THAN', f, b))
    pane = m.math('MULTIPLY', inside(fu, 0.2, 0.8), inside(fv, 0.28, 0.8))
    wall = m.math('LESS_THAN', m.math('ABSOLUTE', nor.outputs[2]), 0.5)
    cell = m.n('CombineXYZ', {0: m.math('FLOOR', u), 1: m.math('FLOOR', v), 2: m.math('MULTIPLY', m.n('ObjectInfo').outputs['Random'], 97.0)})
    noise = m.n('TexWhiteNoise', {'Vector': cell.outputs[0]}, noise_dimensions='3D')
    r = m.n('SeparateColor', {0: noise.outputs['Color']})
    on, cold, edge, power = (m.n('Value') for _ in range(4))
    far = m.math('ADD', m.n('VectorMath', {0: geo.outputs['Position']}, operation='LENGTH').outputs['Value'], m.math('MULTIPLY', r.outputs[1], 60.0))
    lit = m.math('MULTIPLY', m.math('LESS_THAN', noise.outputs['Value'], on.outputs[0]), m.math('GREATER_THAN', far, edge.outputs[0]))
    warm = m.n('MixRGB', {0: r.outputs[0], 1: (1.0, 0.42, 0.12), 2: (1.0, 0.66, 0.32)}).outputs[0]
    tint = m.n('MixRGB', {0: m.math('LESS_THAN', r.outputs[2], cold.outputs[0]), 1: warm, 2: COLD}).outputs[0]
    glow = m.math('MULTIPLY', m.math('MULTIPLY', pane, wall), m.math('MULTIPLY', lit, m.math('MULTIPLY', power.outputs[0], m.math('ADD', 0.35, r.outputs[1]))))
    mat = m.finish(m.pbr((0.018, 0.022, 0.035), 0.45, 0, tint, glow), 420)
    roof = simple('cati', (0.02, 0.025, 0.04), 0.7, fog=420)

    for i in range(-11, 12):
        for j in range(-11, 12):
            cx, cy = i * 34, j * 34
            d = math.hypot(cx, cy)
            if d < 40 or d > 380:
                continue
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                w, l = rnd.uniform(9, 13), rnd.uniform(9, 13)
                h = rnd.uniform(9, 26) + max(0, 1 - d / 190) * rnd.uniform(0, 46)
                x, y = cx + a * 6.7, cy + b * 6.7
                o = box('b', (x, y, 0), (w, l, h), mat)
                if rnd.random() < 0.6:
                    box('r', (x + rnd.uniform(-2, 2), y + rnd.uniform(-2, 2), h), (rnd.uniform(2, 5), rnd.uniform(2, 5), rnd.uniform(1, 4)), roof)
                if rnd.random() < 0.15:
                    box('a', (x, y, h), (0.25, 0.25, rnd.uniform(5, 12)), roof)

    g = Mat('yer')
    n = g.n('TexNoise', {'Scale': 0.35, 'Detail': 4.0})
    rough = g.math('MULTIPLY_ADD', n.outputs[0], 0.5, -0.02)
    ground = g.finish(g.pbr((0.012, 0.014, 0.022), rough, 0.0), 420)
    box('yer', (0, 0, -1), (1400, 1400, 1), ground)

    # Mizan kulesi: şehrin tek düz, soğuk ışıklı yapısı.
    t = Mat('kule')
    z = t.n('SeparateXYZ', {0: t.n('NewGeometry').outputs['Position']}).outputs[2]
    line = t.math('LESS_THAN', t.math('FRACT', t.math('DIVIDE', z, 9.0)), 0.06)
    tower_power = t.n('Value')
    body = t.finish(t.pbr((0.03, 0.035, 0.05), 0.2, 0.6, COLD, t.math('MULTIPLY', line, tower_power.outputs[0])), 900)
    tower = [tube('kule', (0, 0, 72), 10, 144, body, 5.5, sides=8)]
    crown = Mat('tac')
    crown_power = crown.n('Value')
    crown_mat = crown.finish(crown.pbr((0.1, 0.1, 0.1), 0.3, 0, COLD, crown_power.outputs[0]), 1200)
    tower += [tube('tac', (0, 0, 147), 9, 4, crown_mat, sides=8), box('anten', (0, 0, 149), (0.7, 0.7, 26), body)]

    lamp = simple('lamba', (0, 0, 0), glow=(1, 0.55, 0.2), power=22, fog=420)
    lamps = []
    for i in range(-7, 8):
        for j in range(-7, 8):
            for a, b in ((17, 5), (17, -5)):
                if math.hypot(i * 34, j * 34) < 240:
                    lamps.append(box('l', (i * 34 + a, j * 34 + b, 5), (0.5, 0.5, 0.3), lamp))
    strength = lamp.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']

    knobs = {'on': on, 'cold': cold, 'edge': edge, 'power': power, 'tower': tower_power, 'crown': crown_power}

    def set_(**kw):
        for k, val in kw.items():
            if k == 'shown':
                for o in tower:
                    o.hide_render = not val
            elif k == 'lamps':
                strength.default_value = val
            else:
                knobs[k].outputs[0].default_value = val

    set_(on=0.4, cold=0.0, edge=0.0, power=1.7, tower=1.4, crown=5.0)
    w = bpy.context.scene.world.node_tree.nodes['Background'].inputs
    w[0].default_value = (0.016, 0.024, 0.06, 1)
    return set_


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
    """Uzaktan okunan bir metin ekranı: satırlar gürültüden gelir."""
    m = Mat(name)
    uv = m.n('SeparateXYZ', {0: m.n('TexCoord').outputs['Generated']})
    row = m.math('FLOOR', m.math('MULTIPLY', uv.outputs[axis], rows))
    col = m.math('FLOOR', m.math('MULTIPLY', uv.outputs[0], rows * 2.4))
    line = m.math('LESS_THAN', m.math('FRACT', m.math('MULTIPLY', uv.outputs[axis], rows)), 0.55)
    shift = m.n('Value')
    key = m.n('CombineXYZ', {0: col, 1: m.math('ADD', row, shift.outputs[0]), 2: seed})
    ch = m.math('GREATER_THAN', m.n('TexWhiteNoise', {'Vector': key.outputs[0]}).outputs[0], 0.42)
    end = m.n('TexWhiteNoise', {'Vector': m.n('CombineXYZ', {0: 7.0, 1: m.math('ADD', row, shift.outputs[0]), 2: seed}).outputs[0]}).outputs[0]
    within = m.math('LESS_THAN', uv.outputs[0], m.math('MULTIPLY_ADD', end, 0.8, 0.08))
    text = m.math('MULTIPLY', m.math('MULTIPLY', line, ch), within)
    p = m.n('Value')
    p.outputs[0].default_value = power
    glow = m.math('MULTIPLY', m.math('ADD', text, 0.012), p.outputs[0])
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
    box('telsiz', (0.0, 0.72, 0.77), (0.075, 0.045, 0.19), simple('telsiz', (0.02, 0.02, 0.025), 0.5), 0.3, bevel=0.01)
    box('anten', (-0.022, 0.72, 0.96), (0.012, 0.012, 0.13), shell)
    led = simple('tled', (0, 0, 0), glow=(1, 0.1, 0.04), power=60)
    box('tled', (0.02, 0.695, 0.965), (0.014, 0.014, 0.012), led)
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
    s = box('cihazekran', (0.5, 0.735, 0.806), (0.22, 0.11, 0.002), small, -0.25)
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


def street():
    """Çarşı: sıcak vitrinler, inen kepenkler."""
    rnd = random.Random(11)
    wall = simple('cephe', (0.06, 0.05, 0.055), 0.8, fog=60)
    metal = simple('kepenk', (0.09, 0.1, 0.12), 0.45, 0.5, fog=60)
    box('yol', (0, 10, -0.1), (30, 60, 0.1), simple('yol', (0.02, 0.022, 0.03), 0.1))
    shops = []
    colors = [(1, 0.5, 0.18), (1, 0.62, 0.28), (1, 0.4, 0.2), (0.95, 0.7, 0.4)]
    for k in range(9):
        for s in (-1, 1):
            y = k * 4.2
            box('ust', (s * 5, y, 3.1), (2.5, 4.2, 6 + rnd.random() * 4), wall)
            box('kolon', (s * 5, y - 2, 0), (2.5, 0.35, 3.1), wall)
            glow = simple(f'v{k}{s}', (0.02, 0.02, 0.02), glow=colors[(k + (s > 0)) % 4], power=0.9, fog=60)
            box('vitrin', (s * 5.2, y + 0.1, 0.2), (1.9, 3.7, 2.6), glow)
            for q in range(5):
                box('raf', (s * 4.22, y - 1.3 + q * 0.7, 0.2), (0.06, 0.45, 0.5 + rnd.random() * 1.5), wall)
            sign = simple(f't{k}{s}', (0, 0, 0), glow=colors[(k * 2 + (s > 0)) % 4], power=2.0, fog=60)
            box('tabela', (s * 3.68, y + 0.1, 3.0), (0.08, 2.6, 0.42), sign)
            shut = box('kepenk', (s * 3.95, y + 0.1, 2.85), (0.06, 3.75, 2.75), metal)
            for q in range(18):
                b = box('dilim', (s * 3.915, y + 0.1, q * 0.15), (0.04, 3.75, 0.02), metal)
                b.location = (-s * 0.035, 0, q * 0.15)
                b.parent = shut
            shops.append({'shut': shut, 'glow': glow.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'sign': sign.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'order': k + rnd.random() * 1.5})
    return shops
