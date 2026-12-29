"""Video sahnelerinin ortak parçaları: malzeme, ışık, kamera ve çizim ayarları."""
import math
import random

import bpy

FOG = (0.012, 0.018, 0.045)
AMBER = (1.0, 0.48, 0.09)
COLD = (0.72, 0.87, 1.0)


def reset(samples=12, size=(960, 540)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = False
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 3
    s.cycles.diffuse_bounces = 1
    s.cycles.glossy_bounces = 2
    s.cycles.transmission_bounces = 0
    s.cycles.caustics_reflective = False
    s.cycles.sample_clamp_indirect = 3
    s.render.resolution_x, s.render.resolution_y = size
    s.render.use_persistent_data = True
    s.render.image_settings.file_format = 'PNG'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*FOG, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    return s


class Mat:
    """Düğüm kurmayı kısaltır; `fog` uzaklaştıkça sis rengine karıştırır."""

    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new('ShaderNodeOutputMaterial')

    def n(self, kind, inputs=None, **props):
        node = self.t.nodes.new('ShaderNode' + kind)
        for k, v in props.items():
            setattr(node, k, v)
        for k, v in (inputs or {}).items():
            self.put(node.inputs[k], v)
        return node

    def put(self, socket, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, socket)
        else:
            socket.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and socket.type == 'RGBA' else v

    def math(self, op, a, b=0.0, c=0.0):
        return self.n('Math', {0: a, 1: b, 2: c}, operation=op).outputs[0]

    def pbr(self, color, rough=0.6, metal=0.0, glow=None, power=0.0):
        b = self.n('BsdfPrincipled', {'Base Color': color, 'Roughness': rough, 'Metallic': metal})
        if glow is not None:
            self.put(b.inputs['Emission Color'], glow)
            self.put(b.inputs['Emission Strength'], power)
        return b.outputs[0]

    def finish(self, shader, fog=0.0, color=FOG):
        if fog:
            d = self.n('CameraData').outputs['View Distance']
            f = self.math('SUBTRACT', 1.0, self.math('EXPONENT', self.math('DIVIDE', d, -fog)))
            seen = self.n('LightPath').outputs['Is Camera Ray']
            haze = self.n('Emission', {'Color': color, 'Strength': 1.0}, label='haze').outputs[0]
            mix = self.n('MixShader', {0: self.math('MULTIPLY', f, seen), 1: shader, 2: haze})
            shader = mix.outputs[0]
        self.t.links.new(shader, self.out.inputs[0])
        return self.m


def simple(name, color, rough=0.6, metal=0.0, glow=None, power=0.0, fog=0.0):
    m = Mat(name)
    return m.finish(m.pbr(color, rough, metal, glow, power), fog)


def box(name, at, size, mat, turn=0.0, bevel=0.0):
    """`at` tabanın ortasıdır."""
    x, y, z = (s / 2 for s in size)
    verts = [(a * x, b * y, c) for c in (0, 2 * z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    o.location, o.rotation_euler[2] = at, turn
    me.materials.append(mat)
    bpy.context.collection.objects.link(o)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = bevel, 3
    return o


def tube(name, at, r, h, mat, r2=None, turn=(0, 0, 0), sides=32):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r if r2 is None else r2, depth=h, location=at, rotation=turn)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o


def ball(name, at, size, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=at)
    o = bpy.context.object
    o.name, o.scale = name, size
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def light(kind, at, color, power, size=1.0, aim=None):
    d = bpy.data.lights.new('l', kind)
    d.color, d.energy = color, power
    if kind == 'AREA':
        d.size = size
    elif kind != 'SUN':
        d.shadow_soft_size = size
    o = bpy.data.objects.new('l', d)
    o.location = at
    bpy.context.collection.objects.link(o)
    if aim:
        look(o, aim)
    return o


def look(o, at):
    from mathutils import Vector
    o.rotation_euler = (Vector(at) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()


def camera(lens=35, focus=None, fstop=2.0):
    d = bpy.data.cameras.new('c')
    d.lens = lens
    d.clip_end = 5000
    if focus:
        d.dof.use_dof = True
        d.dof.focus_distance, d.dof.aperture_fstop = focus, fstop
    o = bpy.data.objects.new('c', d)
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o


def sky(color, sun=0.0):
    """Gökyüzünü ve sisi aynı renge getirir."""
    bg = bpy.context.scene.world.node_tree.nodes['Background'].inputs
    bg[0].default_value = (*color, 1)
    bg[1].default_value = 1.0
    for m in bpy.data.materials:
        if m.use_nodes:
            for n in m.node_tree.nodes:
                if n.label == 'haze':
                    n.inputs[0].default_value = (*color, 1)


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    if isinstance(a, (tuple, list)):
        return tuple(x + (y - x) * t for x, y in zip(a, b))
    return a + (b - a) * t
