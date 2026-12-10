"""Render actual exported room assemblies with the declared review camera and lighting."""
import hashlib
import math
from pathlib import Path
import struct
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy
from mathutils import Vector
import numpy as np
from toolbox import ASSETS, DOCS, SOURCE, KIT_SOURCE, read, reference, write
from visual import decoded


def coords(point):
    return Vector((point[0], -point[1], point[2]))


def stable_png(path):
    raw = path.read_bytes()
    assert raw[:8] == b'\x89PNG\r\n\x1a\n'
    result = bytearray(raw[:8])
    offset = 8
    while offset < len(raw):
        length = struct.unpack_from('>I', raw, offset)[0]
        end = offset + length + 12
        chunk = raw[offset:end]
        if chunk[4:8] not in (b'tEXt', b'zTXt', b'iTXt', b'eXIf'):
            result.extend(chunk)
        offset = end
    path.write_bytes(result)


def lime_views():
    plan = read(KIT_SOURCE / 'visual-v2/render-plan.json')
    mapping = {
        'kit-entry-eye': ('lime-vault', 'lime-vault-finished-v1'),
        'neutral-storage-eye': ('storage-eye', 'neutral-storage-finished-v1'),
        'neutral-storage-cutaway': ('storage', 'neutral-storage-finished-v1'),
    }
    views = {}
    for item in plan['views']:
        if item['id'] not in mapping:
            continue
        key, room = mapping[item['id']]
        view = dict(item, room=room, lights=plan['lights'] if key == 'lime-vault' else plan['neutralLights'],
                    environment=plan['environment'])
        if key == 'storage':
            view['hidePrefixes'] = ['roofs', 'roof', 'wr', 'ur', 'cap-near']
            view['orthoScale'] *= 1.15
            view['lights'] = [*view['lights'], {
                'id': 'open-side-review-fill', 'position': [10, 3.9, 5.4], 'target': [6.4, 6.1, 1.4],
                'energy': 220, 'color': [.92, .88, .81], 'size': 3,
            }]
        views[key] = view
    return views


def render(name, view):
    assert bpy.app.version == (4, 5, 17) and bpy.app.build_hash == b'2f5ec98689b8'
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    exported = ASSETS / (view['room'] + '.gltf')
    expected = decoded(exported)
    bpy.ops.import_scene.gltf(filepath=str(exported))
    scene = bpy.context.scene
    meshes = [o for o in scene.objects if o.type == 'MESH']
    # Blender imports several primitives into one mesh. Verify the full triangle inventory.
    triangles = sum(len(o.data.polygons) for o in meshes)
    assert triangles == sum(len(m['triangles']) for m in expected)
    assert all(len(o.modifiers) == 0 and all(len(p.vertices) == 3 for p in o.data.polygons) for o in meshes)
    bounds = np.concatenate([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in meshes])
    unconverted = np.concatenate([m['vertices'] for m in expected])
    unconverted[:, 1] *= -1
    error = max(float(np.abs(bounds.min(0) - unconverted.min(0)).max()),
                float(np.abs(bounds.max(0) - unconverted.max(0)).max()))
    assert error < 2e-5
    hidden = []
    for obj in meshes:
        if obj.name.startswith(tuple(view.get('hidePrefixes', ()))):
            obj.hide_render = True
            hidden.append(obj.name)
    if view.get('hidePrefixes'):
        assert hidden

    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = view.get('samples', 28)
    scene.cycles.seed = 871009
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPENIMAGEDENOISE'
    scene.cycles.denoising_use_gpu = False
    scene.cycles.max_bounces = 7
    scene.cycles.diffuse_bounces = 4
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 4
    scene.render.resolution_x, scene.render.resolution_y = view.get('resolution', [1280, 900])
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = view.get('exposure', 0)
    world = bpy.data.worlds.new('Workshop room review')
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes['Background']
    background.inputs['Color'].default_value = (*view['environment']['color'], 1)
    background.inputs['Strength'].default_value = view['environment']['strength']
    for light in view['lights']:
        lamp = bpy.data.lights.new(light['id'], 'AREA')
        lamp.energy, lamp.color, lamp.size = light['energy'], light['color'], light['size']
        lamp.shape = 'DISK'
        obj = bpy.data.objects.new(light['id'], lamp)
        scene.collection.objects.link(obj)
        obj.location = coords(light['position'])
        obj.rotation_euler = (coords(light['target']) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    camera = bpy.data.cameras.new('Measured review camera')
    eye = bpy.data.objects.new('Measured review camera', camera)
    scene.collection.objects.link(eye)
    scene.camera = eye
    eye.location = coords(view['position'])
    eye.rotation_euler = (coords(view['target']) - eye.location).to_track_quat('-Z', 'Y').to_euler()
    camera.clip_start, camera.clip_end = .025, 100
    if 'orthoScale' in view:
        camera.type, camera.ortho_scale = 'ORTHO', view['orthoScale']
    else:
        camera.lens_unit, camera.angle = 'FOV', math.radians(view['fovDeg'])
    output = DOCS / 'views' / f'{name}.png'
    output.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)
    stable_png(output)
    write(DOCS / 'views' / f'{name}.json', {
        'view': view, 'scene': reference(exported), 'image': reference(output),
        'triangleCount': triangles, 'hiddenForCutaway': sorted(hidden), 'maximumImportBoundsDeltaM': error,
        'renderer': 'Blender 4.5.17 LTS / Cycles CPU',
        'imageId': hashlib.sha256(output.read_bytes()).hexdigest(),
    })


if __name__ == '__main__':
    (name,) = sys.argv[sys.argv.index('--') + 1:]
    views = lime_views()
    if name not in views:
        views.update(read(SOURCE / 'curdworks-views.json'))
    render(name, views[name])
