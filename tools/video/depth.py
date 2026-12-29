"""Çekimin 24 karelik derinliği, kamerası ve ekranları. compose.py ara kareleri ve ekran yazılarını bunlarla kurar.
python depth.py <çıktı klasörü> [çekim...]"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

from kit import Mat, reset  # noqa: E402
from render import SHOTS  # noqa: E402

FAR = 1e5


def flat():
    """Bütün yüzeyleri kameraya uzaklığıyla boyayan malzeme."""
    m = Mat('derinlik')
    return m.finish(m.n('Emission', {'Color': (1.0, 1.0, 1.0), 'Strength': m.n('CameraData').outputs['View Distance']}).outputs[0])


def screens():
    """Yazı taşıyan yüzeyler: sol üst, sağ üst, sağ alt, sol alt köşe ve parlaklık düğmesi."""
    out = []
    for o in bpy.data.objects:
        knob = next((n for m in getattr(o.data, 'materials', []) or [] for n in m.node_tree.nodes if n.label == 'guc'), None)
        if not knob:
            continue
        v = [tuple(p.co) for p in o.data.vertices]
        x, y, z = (sorted({round(p[i], 6) for p in v}) for i in range(3))
        if o.name.startswith('cam'):
            corners = [(x[0], y[0], z[-1]), (x[-1], y[0], z[-1]), (x[-1], y[0], z[0]), (x[0], y[0], z[0])]
        else:
            corners = [(x[0], y[-1], z[-1]), (x[-1], y[-1], z[-1]), (x[-1], y[0], z[-1]), (x[0], y[0], z[-1])]
        out.append((o, o.data.materials[0].name, corners, knob))
    return out


if __name__ == '__main__':
    from mathutils import Vector
    out = sys.argv[1]
    for name in sys.argv[2:] or SHOTS:
        seconds, fps, build = SHOTS[name]
        if os.path.exists(f'{out}/{name}/bilgi.json'):
            continue
        s = reset(1)
        frame = build()
        s.cycles.use_denoising = False
        s.cycles.max_bounces = 0
        s.render.filter_size = 0.01
        s.cycles.filter_width = 0.01
        s.view_settings.view_transform = 'Raw'
        s.view_settings.look = 'None'
        s.render.image_settings.file_format = 'OPEN_EXR'
        s.render.image_settings.color_mode = 'BW'
        s.render.image_settings.color_depth = '32'
        s.render.image_settings.exr_codec = 'PIZ'
        bpy.context.view_layer.material_override = flat()
        s.camera.data.dof.use_dof, focus = False, s.camera.data.dof.use_dof
        cam, faces = s.camera, screens()
        info = {'lens': cam.data.lens, 'focus': {}, 'fstop': cam.data.dof.aperture_fstop, 'cameras': {}, 'screens': []}

        def shoot(label, t):
            frame(t)
            bg = s.world.node_tree.nodes['Background'].inputs
            bg[0].default_value, bg[1].default_value = (1, 1, 1, 1), FAR
            s.render.filepath = f'{out}/{name}/{label}.exr'
            bpy.ops.render.render(write_still=True)
            info['cameras'][label] = [list(r) for r in cam.matrix_world]
            info['focus'][label] = cam.data.dof.focus_distance if focus else 0

        for k in range(seconds * fps + 1):
            shoot(f'k{k:04d}', k / (seconds * fps))
        power = []
        for k in range(seconds * 24):
            shoot(f'{k:04d}', k / (seconds * 24))
            power.append([knob.outputs[0].default_value for *_, knob in faces])
        for i, (o, material, corners, _) in enumerate(faces):
            info['screens'].append({'name': material, 'corners': [list(o.matrix_world @ Vector(c)) for c in corners], 'power': [p[i] for p in power]})
        with open(f'{out}/{name}/bilgi.json', 'w') as f:
            json.dump(info, f)
        print('derinlik', name, flush=True)
