"""Original skinned traveller. Local forward is -Y and the standing sole plane is Z=0."""
from math import cos, pi, sin, sqrt, tau

import bpy
from mathutils import Matrix, Quaternion, Vector


STRIDE_M = 1.18
HIP = .875
ANKLE = .073
UPPER_LEG = .453
LOWER_LEG = .441
SIDES = (('L', -1), ('R', 1))


def material(name, color, roughness, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    surface = mat.node_tree.nodes.get('Principled BSDF')
    surface.inputs['Base Color'].default_value = (*color, 1)
    surface.inputs['Roughness'].default_value = roughness
    surface.inputs['Metallic'].default_value = metallic
    return mat


def rings(rig, name, loops, weights, materials, bands=None, caps=(True, True)):
    count = len(loops[0])
    vertices = [vertex for loop in loops for vertex in loop]
    faces = [(level * count + edge, level * count + (edge + 1) % count,
              (level + 1) * count + (edge + 1) % count, (level + 1) * count + edge)
             for level in range(len(loops) - 1) for edge in range(count)]
    if caps[0]:
        faces.append(tuple(reversed(range(count))))
    if caps[1]:
        faces.append(tuple((len(loops) - 1) * count + i for i in range(count)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = rig
    for mat in materials:
        mesh.materials.append(mat)
    wool = materials[0]
    if wool.name == 'Faded blue-green wool':
        color = mesh.color_attributes.new(name='Wool tint', type='BYTE_COLOR', domain='POINT')
        for vertex in mesh.vertices:
            x, y, z = vertex.co
            tint = 1 + .16 * sin(45 * x + 11 * z) * cos(26 * y - 7 * z) + .09 * sin(17 * x - 22 * z)
            color.data[vertex.index].color = tuple(min(1, channel * tint) for channel in wool.diffuse_color[:3]) + (1,)
    for poly in mesh.polygons:
        poly.use_smooth = len(poly.vertices) == 4
        if bands and poly.index < (len(loops) - 1) * count:
            poly.material_index = bands[poly.index // count]
    groups = {}
    for j, vertex_weights in enumerate(weights):
        for bone, weight in vertex_weights.items():
            if weight <= 0:
                continue
            if bone not in groups:
                groups[bone] = obj.vertex_groups.new(name=bone)
            groups[bone].add([j], weight, 'REPLACE')
    modifier = obj.modifiers.new('Traveller skin', 'ARMATURE')
    modifier.object = rig
    return obj


def ellipse(radii, center, count=32):
    x, y, z = center
    rx, ry = radii
    angles = (tau * i / count for i in range(count))
    return [(x + rx * cos(t), y + ry * sin(t), z) for t in angles]


def tube(rig, name, cross_sections, materials, bands=None):
    axis = (cross_sections[-1][0] - cross_sections[0][0]).normalized()
    right = Vector((1, 0, 0))
    right = (right - right.dot(axis) * axis).normalized()
    forward = axis.cross(right)
    loops = []
    weights = []
    for point, radius_x, radius_y, binds in cross_sections:
        loop = []
        for i in range(16):
            angle = tau * i / 16
            loop.append(point + cos(angle) * radius_x * right + sin(angle) * radius_y * forward)
        loops.append(loop)
        weights.extend([binds] * len(loop))
    return rings(rig, name, loops, weights, materials, bands)


def knee(hip, ankle):
    delta = ankle - hip
    distance = delta.length
    assert abs(UPPER_LEG - LOWER_LEG) < distance < UPPER_LEG + LOWER_LEG
    axis = delta.normalized()
    forward = Vector((0, -1, 0))
    bend = (forward - axis.dot(forward) * axis).normalized()
    along = (UPPER_LEG ** 2 - LOWER_LEG ** 2 + distance ** 2) / (2 * distance)
    return hip + along * axis + sqrt(UPPER_LEG ** 2 - along ** 2) * bend


def robe(rig, cloth, dark, edge):
    levels = [(.185, .230, .233), (.208, .231, .228), (.229, .229, .226),
              (.266, .226, .218), (.34, .222, .208), (.43, .215, .198),
              (.53, .207, .184), (.63, .198, .167), (.73, .184, .147),
              (.84, .170, .129), (.94, .155, .112), (1.03, .152, .109),
              (1.12, .168, .11), (1.21, .187, .119), (1.30, .193, .113),
              (1.348, .163, .103), (1.375, .088, .077)]
    loops, weights = [], []
    for h, rx, ry in levels:
        loop = []
        skirt = max(0, min(1, (.86 - h) / .64))
        chest = max(0, min(1, (h - .91) / .42))
        for i in range(64):
            a = tau * i / 64
            pleat = 1 + (.018 + .062 * skirt) * cos(11 * a + .65 * h) + .023 * sin(17 * a - 2 * h)
            wave = skirt ** 4 * (.016 * sin(a) + .010 * sin(5 * a + .2))
            loop.append((rx * pleat * cos(a), ry * pleat * sin(a), h + wave))
            left = (1 - cos(a)) / 2
            hem = .82 * skirt ** 1.2
            weights.append({'Hem.L': hem * left, 'Hem.R': hem * (1 - left),
                            'Hips': (1 - hem) * (1 - chest), 'Chest': (1 - hem) * chest})
        loops.append(loop)
    rings(rig, 'Full robe', loops, weights, [cloth, dark, edge], [1, 2, 1] + [0] * (len(loops) - 4))


def shoulders_and_hood(rig, cloth, dark, edge, skin):
    loops, weights = [], []
    for h, rx, ry in [(1.267, .241, .139), (1.281, .246, .141), (1.308, .238, .138),
                      (1.351, .201, .123), (1.386, .146, .097), (1.413, .108, .081)]:
        loop = []
        for x, y, z in ellipse((rx, ry), (0, .007, h), 48):
            front_drop = .10 * max(0, -y / ry) ** 3 * min(1, (1.415 - h) * 8)
            loop.append((x, y, z - front_drop + .012 * sin(35 * x)))
        loops.append(loop)
        weights.extend([{'Chest': 1}] * len(loop))
    rings(rig, 'Draped shoulders', loops, weights, [cloth, dark, edge], [1, 2, 0, 0, 0])

    # The rolled front opening exposes the face. The shell closes around the back.
    hood = []
    for y, z, rx, rz in [(-.138, 1.523, .086, .111), (-.150, 1.524, .095, .121),
                         (-.142, 1.526, .107, .130), (-.118, 1.528, .117, .143),
                         (-.054, 1.538, .130, .152), (.017, 1.545, .128, .151),
                         (.078, 1.538, .111, .143), (.119, 1.520, .075, .110),
                         (.137, 1.508, .017, .045)]:
        loop = []
        for i in range(48):
            a = -tau * i / 48
            crown = sin(a)
            point = max(0, crown) ** 4
            loop.append((rx * cos(a) * (1 - .25 * max(0, crown)), y - .054 * point,
                         z + rz * crown + .010 * point))
        hood.append(loop)
    # In this basis the hood cross-sections face -Y, like the rest of the traveller.
    rings(rig, 'Rolled hood', hood, [{'Head': 1}] * (48 * len(hood)), [cloth, dark],
          [1, 1, 0, 0, 0, 0, 0, 0], caps=(False, True))

    face = [ellipse((rx, ry), (0, -.067 + inset, h), 28)
            for h, rx, ry, inset in [(1.422, .029, .028, .006), (1.442, .048, .043, -.005),
                                    (1.474, .066, .062, -.009), (1.506, .073, .071, -.002),
                                    (1.545, .076, .071, .008), (1.58, .062, .052, .012),
                                    (1.607, .026, .023, .021)]]
    # Profile changes are real geometry so the shadowed face reads in three-quarter view.
    for loop, extension in ((face[2], .022), (face[3], .015)):
        for i, (x, y, z) in enumerate(loop):
            if y < -.11:
                loop[i] = (x, y - extension * max(0, 1 - abs(x) / .031) ** 2, z)
    rings(rig, 'Face', face, [{'Head': 1}] * (28 * len(face)), [skin])
    for side, sign in SIDES:
        eyelid = [ellipse((.013, .005), (sign * .031, -.133, z), 12)
                 for z in (1.528, 1.535)]
        rings(rig, f'Shadowed eye {side}', eyelid, [{'Head': 1}] * 24, [dark])


def belt(rig, leather, metal):
    loops = [ellipse((rx, ry), (0, 0, z), 48) for z, rx, ry in
             [(.946, .156, .116), (.954, .165, .126), (.993, .162, .125), (1.000, .154, .117)]]
    rings(rig, 'Worn leather belt', loops, [{'Hips': 1}] * (48 * len(loops)), [leather], caps=(False, False))
    clasp = [ellipse((rx, ry), (.019, -.122, z), 16) for z, rx, ry in
             [(.947, .021, .010), (.954, .032, .014), (.991, .032, .014), (.999, .021, .010)]]
    rings(rig, 'Brass clasp', clasp, [{'Hips': 1}] * (16 * len(clasp)), [metal])


def limbs(rig, binds, cloth, dark, edge, skin, leather):
    for side, sign in SIDES:
        arm, fore, shin, foot = (f'{part}.{side}' for part in ('Arm', 'Fore', 'Shin', 'Foot'))
        shoulder, elbow = binds[arm]
        wrist = binds[fore][1]
        tube(rig, f'Sleeve {side}', [
            (shoulder, .076, .074, {arm: 1}),
            (shoulder.lerp(elbow, .45), .070, .065, {arm: 1}),
            (shoulder.lerp(elbow, .88), .063, .058, {arm: .75, fore: .25}),
            (elbow, .060, .057, {arm: .45, fore: .55}),
            (elbow.lerp(wrist, .5), .053, .050, {fore: 1}),
            (elbow.lerp(wrist, .89), .047, .043, {fore: 1}),
            (elbow.lerp(wrist, .96), .047, .044, {fore: 1}),
            (wrist, .043, .039, {fore: 1}),
        ], [cloth, dark, edge], [0, 0, 0, 0, 0, 2, 1])
        hand = [ellipse((rx, ry), (wrist.x + sign * offset, wrist.y + offset, wrist.z + h), 20)
                for h, rx, ry, offset in [(-.073, .013, .014, .002), (-.060, .023, .019, 0),
                                          (-.030, .030, .022, -.003), (0, .028, .022, 0),
                                          (.022, .019, .018, .001)]]
        rings(rig, f'Hand {side}', hand, [{fore: 1}] * (20 * len(hand)), [skin])
        ankle = binds[shin][1]
        # The closed ankle-length robe supplies the leg silhouette above the boots.
        boot = [ellipse((rx, ry), (ankle.x, offset, h), 28) for h, rx, ry, offset in
                [(.004, .047, .103, -.045), (.012, .051, .109, -.045),
                 (.035, .052, .107, -.046), (.060, .051, .101, -.042),
                 (.082, .047, .084, -.028), (.111, .045, .049, -.007),
                 (.162, .046, .044, 0)]]
        rings(rig, f'Leather boot {side}', boot, [{foot: 1}] * (28 * len(boot)), [leather, dark],
              [1, 1, 0, 0, 0, 0])


def build():
    binds = {
        'Root': (Vector((0, 0, 0)), Vector((0, 0, .12))),
        'Hips': (Vector((0, 0, .885)), Vector((0, 0, 1.018))),
        'Chest': (Vector((0, 0, 1.069)), Vector((0, 0, 1.36))),
        'Head': (Vector((0, 0, 1.362)), Vector((0, 0, 1.59))),
    }
    for side, sign in SIDES:
        hip = Vector((sign * .098, 0, HIP))
        ankle = Vector((sign * .10, 0, ANKLE))
        leg_knee = knee(hip, ankle)
        shoulder = Vector((sign * .167, .003, 1.321))
        elbow = Vector((sign * .221, .002, 1.062))
        wrist = Vector((sign * .221, -.018, .842))
        binds[f'Hem.{side}'] = (Vector((sign * .114, 0, .27)), Vector((sign * .114, 0, .60)))
        binds[f'Arm.{side}'] = shoulder, elbow
        binds[f'Fore.{side}'] = elbow, wrist
        binds[f'Thigh.{side}'] = hip, leg_knee
        binds[f'Shin.{side}'] = leg_knee, ankle
        binds[f'Foot.{side}'] = ankle, ankle + Vector((0, -.16, 0))

    armature = bpy.data.armatures.new('Traveller skeleton')
    rig = bpy.data.objects.new('Robed traveller', armature)
    bpy.context.collection.objects.link(rig)
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for name, (start, end) in binds.items():
        joint = armature.edit_bones.new(name)
        joint.head, joint.tail = start, end
        if name != 'Root':
            joint.parent = armature.edit_bones['Root']
    bpy.ops.object.mode_set(mode='OBJECT')
    cloth = material('Faded blue-green wool', (.026, .076, .072), .89)
    tint = cloth.node_tree.nodes.new('ShaderNodeVertexColor')
    tint.layer_name = 'Wool tint'
    cloth.node_tree.links.new(tint.outputs['Color'], cloth.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    dark = material('Charcoal cloth edging', (.024, .033, .029), .93)
    edge = material('Muted flax braid', (.157, .097, .037), .88)
    leather = material('Dark oiled leather', (.071, .035, .019), .69)
    metal = material('Worn brass', (.255, .140, .049), .44, .60)
    skin = material('Warm shaded skin', (.34, .177, .112), .69)
    robe(rig, cloth, dark, edge)
    shoulders_and_hood(rig, cloth, dark, edge, skin)
    belt(rig, leather, metal)
    limbs(rig, binds, cloth, dark, edge, skin, leather)
    return rig, binds


def foot_pose(travel, offset):
    phase = (travel / STRIDE_M + offset) % 1
    duty = .60
    extent = STRIDE_M * duty / 2
    if phase < duty:
        return extent - STRIDE_M * phase, 0, 0, True
    t = (phase - duty) / (1 - duty)
    lift = sin(pi * t) ** 2
    # Hermite interpolation leaves and reaches the ground at the same speed as the plant.
    forward = (-extent + 2 * extent * (3 * t ** 2 - 2 * t ** 3)
               - STRIDE_M * (1 - duty) * (2 * t ** 3 - 3 * t ** 2 + t))
    return forward, .142 * lift, .31 * lift * sin(tau * t), False


def pose(rig, binds, travel, frame):
    phase = tau * travel / STRIDE_M
    bob = -.015 * cos(2 * phase)
    sway = .016 * sin(phase)
    fixed = Vector((0, 0, 1))
    targets = {}
    feet = {}
    for bone, turn in [('Hips', .045), ('Chest', -.075), ('Head', -.041)]:
        targets[bone] = (binds[bone][0] + Vector((sway, 0, bob)), Quaternion(fixed, turn * cos(phase)))
    for index, (side, sign) in enumerate(SIDES):
        forward, lift, pitch, planted = foot_pose(travel, .5 * index)
        hip = Vector((sign * .098 + sway, 0, HIP + bob))
        ankle = Vector((sign * .10, -forward, ANKLE + lift))
        leg_knee = knee(hip, ankle)
        feet[side] = {'forward': forward, 'lift': lift, 'planted': planted}
        for name, start, end in [('Thigh', hip, leg_knee), ('Shin', leg_knee, ankle)]:
            bone = f'{name}.{side}'
            targets[bone] = (start, (binds[bone][1] - binds[bone][0]).rotation_difference(end - start))
        targets[f'Foot.{side}'] = (ankle, Quaternion((1, 0, 0), pitch))
        hem = f'Hem.{side}'
        targets[hem] = (binds[hem][0] + Vector((.5 * sway, -.42 * forward, .25 * lift)),
                        Quaternion((1, 0, 0), .11 * sign * sin(phase)))

        arm, fore = f'Arm.{side}', f'Fore.{side}'
        arm_angle = -.28 * sign * cos(phase)
        turn = Quaternion((1, 0, 0), arm_angle)
        shoulder = binds[arm][0] + Vector((sway, sign * .015 * cos(phase), bob))
        elbow = shoulder + turn @ (binds[arm][1] - binds[arm][0])
        targets[arm] = shoulder, turn
        targets[fore] = elbow, Quaternion((1, 0, 0), arm_angle - .10 - .10 * max(0, -arm_angle))

    for name, (point, rotation) in targets.items():
        joint = rig.pose.bones[name]
        rest = joint.bone.matrix_local
        target = Matrix.Translation(point) @ rotation.to_matrix().to_4x4() @ rest.to_quaternion().to_matrix().to_4x4()
        joint.rotation_mode = 'QUATERNION'
        joint.location, joint.rotation_quaternion, _ = (rest.inverted() @ target).decompose()
        joint.keyframe_insert(data_path='location', frame=frame, group=name)
        joint.keyframe_insert(data_path='rotation_quaternion', frame=frame, group=name)
    return feet
