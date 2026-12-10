"""Skin the traveller, follow the recorded Nautilus poses, and render the Curdworks walk."""
from pathlib import Path
import shutil
import sys
import tempfile

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'finished-rooms-v1')]

import bpy
from mathutils import Vector
import numpy as np

from character import SIDES, STRIDE_M, build, pose
from render_scene import coords, stable_png
from toolbox import ROOT, SOURCE, read, reference, write


WORK = ROOT / 'tmp/curdworks-walk-v1'
TRACE = ROOT / 'art-source/room-archetypes/curdworks-walk-v1/trace.json'
FRAME_RATE = 24
CUT_FRAME = 78
RESOLUTION = {'EEVEE': (960, 600), 'CYCLES': (720, 450)}


def configure(scene, engine, samples):
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if engine == 'EEVEE' else 'CYCLES'
    scene.render.fps = FRAME_RATE
    scene.render.threads_mode, scene.render.threads = 'FIXED', 8
    scene.render.resolution_x, scene.render.resolution_y = RESOLUTION[engine]
    scene.render.resolution_percentage = 100
    if engine == 'EEVEE':
        scene.eevee.taa_render_samples = samples
    else:
        scene.cycles.device = 'CPU'
        scene.cycles.samples = samples
        scene.cycles.seed = 9382
        scene.cycles.use_adaptive_sampling = False
        scene.cycles.use_denoising = True
        scene.cycles.denoiser = 'OPENIMAGEDENOISE'
        scene.cycles.denoising_use_gpu = False
        scene.cycles.max_bounces = 5
        scene.cycles.diffuse_bounces = 2
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'


def render_png(scene, path):
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    stable_png(path)


def probe(engine):
    scene = bpy.context.scene
    configure(scene, engine, 2)
    scene.render.resolution_percentage = 20
    render_png(scene, WORK / f'probe-{engine}.png')
    print(f'{engine} rendered a test image.', flush=True)


def export_character(scene, rig, binds):
    for step in range(FRAME_RATE + 1):
        pose(rig, binds, STRIDE_M * step / FRAME_RATE, step + 1)
    scene.frame_start, scene.frame_end = 1, FRAME_RATE + 1
    scene.frame_set(1)
    rig.animation_data.action.name = 'Traveller walk in place'
    bpy.ops.object.select_all(action='DESELECT')
    for obj in [rig, *rig.children]:
        obj.select_set(True)
    path = WORK / 'robed-traveller.glb'
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True,
                             export_animations=True, export_animation_mode='ACTIVE_ACTIONS',
                             export_force_sampling=True, export_frame_range=True,
                             export_materials='EXPORT')
    rig.animation_data_clear()
    return path


def animate(scene, trace, rig, binds):
    first = trace['samples'][0]['position']['y']
    previous = {}
    stance = {}
    planted_checks = 0
    max_drift = 0
    for sample in trace['samples']:
        frame = sample['frame']
        x, y, h = (sample['position'][key] for key in ('x', 'y', 'h'))
        rig.location = coords((x, y, h))
        rig.keyframe_insert(data_path='location', frame=frame)
        feet = pose(rig, binds, y - first, frame)
        stance[frame] = feet
        for side, _ in SIDES:
            foot = feet[side]
            world_foot = y + foot['forward']
            last = previous.get(side)
            if foot['planted'] and last and last[0]:
                max_drift = max(max_drift, abs(world_foot - last[1]))
                planted_checks += 1
            previous[side] = foot['planted'], world_foot
    assert planted_checks > 150 and max_drift < 1e-12
    scene.frame_start, scene.frame_end = 1, len(trace['samples'])
    rig.animation_data.action.name = 'Recorded Curdworks aisle walk'

    low = float('inf')
    high = -float('inf')
    lateral = 0
    root_error = 0
    rendered_plant_drift = 0
    prior_ankles = {}
    for sample in trace['samples']:
        frame = sample['frame']
        scene.frame_set(frame)
        point = sample['position']
        expected = (point['x'], -point['y'], point['h'])
        root_error = max(root_error, max(abs(got - want) for got, want in zip(rig.location, expected)))
        for side, _ in SIDES:
            ankle = rig.matrix_world @ rig.pose.bones[f'Foot.{side}'].matrix.translation
            on_ground = stance[frame][side]['planted']
            if on_ground and side in prior_ankles and prior_ankles[side][0]:
                rendered_plant_drift = max(rendered_plant_drift, (ankle - prior_ankles[side][1]).length)
            prior_ankles[side] = on_ground, ankle
        matrix = rig.matrix_world.inverted()
        depsgraph = bpy.context.evaluated_depsgraph_get()
        for obj in rig.children:
            evaluated = obj.evaluated_get(depsgraph)
            transform = matrix @ evaluated.matrix_world
            vertices = np.empty(len(evaluated.data.vertices) * 3, np.float32)
            evaluated.data.vertices.foreach_get('co', vertices)
            positions = vertices.reshape(-1, 3) @ np.asarray(transform.to_3x3()).T + np.asarray(transform.translation)
            low = min(low, float(positions[:, 2].min()))
            high = max(high, float(positions[:, 2].max()))
            lateral = max(lateral, float(np.abs(positions[:, 0]).max()))
    assert root_error < 2e-6
    assert rendered_plant_drift < 3e-6
    assert 0 <= low < .01 and high < trace['bodyProfile']['heightM'] and lateral < .5, (low, high, lateral)
    return {'frames': len(trace['samples']), 'plantedAdjacentFrameChecks': planted_checks,
            'maximumPlantedDriftM': max_drift, 'maximumRenderedRootDeltaM': root_error,
            'maximumRenderedPlantedAnkleDriftM': rendered_plant_drift,
            'minimumSoleHeightM': low, 'maximumHeightM': high, 'maximumLateralDistanceM': lateral}


def light(scene, name, pos, target, energy, color, size):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy, data.color, data.shape, data.size = energy, color, 'DISK', size
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = coords(pos)
    obj.rotation_euler = (coords(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def stage(scene, trace):
    exported = ROOT / trace['visual']['path']
    assert reference(exported) == trace['visual']
    existing = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(exported))
    architecture = [obj for obj in scene.objects if obj not in existing and obj.type == 'MESH']
    triangles = sum(len(obj.data.polygons) for obj in architecture)
    assert triangles == 104490
    assert all(not obj.modifiers and all(len(p.vertices) == 3 for p in obj.data.polygons) for obj in architecture)
    view = read(SOURCE / 'curdworks-views.json')['curdworks']
    scene.world = bpy.data.worlds.new('Curdworks reflected light')
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes['Background']
    background.inputs['Color'].default_value = (*view['environment']['color'], 1)
    background.inputs['Strength'].default_value = view['environment']['strength']
    for entry in view['lights']:
        light(scene, entry['id'], entry['position'], entry['target'], entry['energy'], entry['color'], entry['size'])
    light(scene, 'Cloth bounce', (7.2, 9.1, 2.76), (6.9, 7.4, 1.12), 110, (.74, .84, 1), 1.6)
    light(scene, 'Rear aisle bounce', (6.54, 13.65, 2.88), (7.15, 13.9, 1.07), 95, (1, .75, .52), 1.6)
    for title, start, end, lift, side, distance, focus, lens in (
        ('Approach', 1, CUT_FRAME - 1, 1.31, -.43, 2.82, -.23, 29),
        ('Follow into the cellar', CUT_FRAME, scene.frame_end, 1.41, .42, -2.63, .56, 28),
    ):
        camera = bpy.data.cameras.new(title)
        camera.lens = lens
        camera.clip_start, camera.clip_end = .035, 60
        eye = bpy.data.objects.new(title, camera)
        scene.collection.objects.link(eye)
        scene.timeline_markers.new(title, frame=start).camera = eye
        for frame in (start, end):
            point = trace['samples'][frame - 1]['position']
            eye.location = coords((point['x'] + side, point['y'] + distance, lift))
            target = coords((point['x'] - side * .18, point['y'] + focus, .91))
            eye.rotation_euler = (target - eye.location).to_track_quat('-Z', 'Y').to_euler()
            eye.keyframe_insert(data_path='location', frame=frame)
            eye.keyframe_insert(data_path='rotation_euler', frame=frame)
        for curve in eye.animation_data.action.fcurves:
            for key in curve.keyframe_points:
                key.interpolation = 'LINEAR'
        if start == 1:
            scene.camera = eye
    return triangles


def capture(mode, engine):
    scene = bpy.context.scene
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    trace = read(TRACE)
    assert trace['fps'] == FRAME_RATE and trace['sourceEvents'] == []
    configure(scene, engine, 32 if engine == 'EEVEE' else 6)
    rig, binds = build()
    model = export_character(scene, rig, binds)
    measurement = animate(scene, trace, rig, binds)
    triangles = stage(scene, trace)
    outputs = [reference(model)]
    for name, index in [('curdworks-walk', 39), ('curdworks-walk-rear', 125)]:
        scene.frame_set(index)
        path = WORK / f'{name}.png'
        render_png(scene, path)
        outputs.append(reference(path))
    if mode == 'clip':
        destination = Path(tempfile.mkdtemp(prefix='video-', dir=WORK))
        scene.render.image_settings.file_format = 'FFMPEG'
        scene.render.ffmpeg.format = 'MPEG4'
        scene.render.ffmpeg.codec = 'H264'
        scene.render.ffmpeg.constant_rate_factor = 'HIGH'
        scene.render.ffmpeg.audio_codec = 'NONE'
        scene.render.filepath = str(destination / 'curdworks-walk-')
        scene.frame_set(1)
        bpy.ops.render.render(animation=True)
        encoded, = destination.glob('*.mp4')
        video = WORK / 'curdworks-walk.mp4'
        shutil.copyfile(encoded, video)
        outputs.append(reference(video))
    write(WORK / f'{mode}-report.json', {
        'trace': reference(TRACE), 'roomVisual': trace['visual'], 'roomTriangles': triangles,
        'characterPoseCheck': measurement, 'renderer': f'Blender 4.5.17 LTS / {engine}',
        'resolution': list(RESOLUTION[engine]), 'fps': FRAME_RATE, 'cameraCutFrame': CUT_FRAME,
        'outputs': outputs,
    })


def verify():
    video_path = WORK / 'curdworks-walk.mp4'
    clip = bpy.data.movieclips.load(str(video_path))
    report = read(WORK / 'clip-report.json')
    decoded_frames = clip.frame_duration
    assert decoded_frames == report['characterPoseCheck']['frames']
    assert list(clip.size) == report['resolution']
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = report['resolution']
    scene.render.resolution_percentage = 100
    scene.render.fps = report['fps']
    scene.view_settings.view_transform = 'Standard'
    scene.sequence_editor_create().strips.new_movie('Encoded walk', str(video_path), channel=1, frame_start=1)
    scene.render.use_sequencer = True
    decoded_frames_checked = [39, report['cameraCutFrame'], 125, decoded_frames]
    for frame in decoded_frames_checked:
        scene.frame_set(frame)
        render_png(scene, WORK / f'decoded-{frame:03}.png')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(WORK / 'robed-traveller.glb'))
    skeleton, = [obj for obj in bpy.context.scene.objects if obj.type == 'ARMATURE']
    skinned = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH'
               and any(mod.type == 'ARMATURE' for mod in obj.modifiers)]
    assert len(skinned) == 14 and len(skeleton.data.bones) == 16
    bpy.context.scene.frame_set(1)
    start = skeleton.pose.bones['Foot.L'].matrix.translation.copy()
    bpy.context.scene.frame_set(11)
    later = skeleton.pose.bones['Foot.L'].matrix.translation.copy()
    assert (later - start).length > .15
    write(WORK / 'media-verification.json', {
        'decodedVideoFrames': decoded_frames, 'resolution': report['resolution'],
        'decodedFramesChecked': decoded_frames_checked,
        'glbMeshesBoundToSkin': len(skinned), 'glbJoints': len(skeleton.data.bones),
        'leftFootPoseChangeM': (later - start).length,
    })
    print('Encoded video and reimported animated GLB verified.', flush=True)


if __name__ == '__main__':
    assert bpy.app.version == (4, 5, 17) and bpy.app.build_hash == b'2f5ec98689b8'
    mode, renderer = sys.argv[sys.argv.index('--') + 1:]
    if mode == 'probe':
        probe(renderer)
    elif mode == 'verify':
        verify()
    else:
        capture(mode, renderer)
