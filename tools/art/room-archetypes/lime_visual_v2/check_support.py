"""LV2-F1: reproduce fixed nominal overclaims, then delimit decoded support.

This is a local study check. Historical shared helpers and canonical inputs are
read-only. The two source associations and unavailable exteriors do not change.
"""
import copy
import json
import sys
from fractions import Fraction

import numpy as np

from common import ROOT, SRC, OUT, read, dump, sha
from decode import decode
from support_exact import full_support, uncovered_area, area_record


def need(ok, message):
    if not ok:
        raise ValueError(message)


def flat_floor(meshes):
    floor = next(m for m in meshes if m['id'] == 'floor.finite-study')
    triangles = []
    for indices in floor['triangles']:
        triangle = floor['vertices'][indices]
        if np.all(triangle[:, 2] == 0) and np.cross(triangle[1] - triangle[0], triangle[2] - triangle[0])[2] > 0:
            triangles.append(triangle[:, :2])
    need(len(triangles) == 10, 'Exactly ten actual h0 upward floor triangles')
    return floor, triangles


def rectangle_triangles(rect):
    x0, y0, x1, y1 = rect
    return [[(x0, y0), (x1, y0), (x1, y1)],
            [(x0, y0), (x1, y1), (x0, y1)]]


def regressions(floors, fixture):
    sys.path.insert(0, str(ROOT / 'tools/art/room-archetypes'))
    from check_authoring import full_support as historical_area_control
    # This import is used only to demonstrate the fixed failure. No current
    # support claim is admitted through the historical area-tolerance helper.
    old = fixture['sharedChecker']
    need(sha(ROOT / old['path']) == old['sha256'], 'Historical checker remains exact')
    rows = []
    for claim in fixture['nominalOwnedCorridors']:
        if claim['case'] != 'study.return':
            continue
        rect = claim['ownedCorridorRectangle']
        missing = uncovered_area(rect, floors)
        need(historical_area_control(rect, floors) and missing > 0,
             'Reproduce nominal return admission with a positive uncovered stripe')
        need(not full_support(rect, floors), 'Exact coverage must reject fixed nominal corridor')
        rows.append(dict(case='fixed-465-return-' + claim['envelope'], result='refused',
                         historicalAreaControlAccepted=True, rectangle=rect,
                         uncoveredArea=area_record(missing)))
    witness = fixture['independentReproducer']['witness']
    minimum_x = min(float(p[0]) for triangle in floors for p in triangle)
    need(witness[0] < minimum_x, 'Fixed witness lies outside every decoded floor triangle')
    need(fixture['nominalPorts'][0]['position'][0] < witness[0], 'Witness remains inside nominal stripe')

    unit = [0, 0, 1, 1]
    # Dyadic binary input: this positive interior gap cannot be rounded away
    # by the test fixture and is not merely an outer-bound AABB disagreement.
    gap = Fraction(1, 2 ** 40)
    split = Fraction(1, 2)
    thin = rectangle_triangles([0, 0, split, 1]) + rectangle_triangles([split + gap, 0, 1, 1])
    need(historical_area_control(unit, thin), 'Historical control admits thin interior gap')
    missing = uncovered_area(unit, thin)
    need(missing == gap and not full_support(unit, thin), 'Every positive thin gap must refuse')
    rows.append(dict(case='positive-interior-gap-2-to-minus-40', result='refused',
                     historicalAreaControlAccepted=True, uncoveredArea=area_record(missing)))
    repeated = rectangle_triangles([0, 0, .5, 1]) * 2
    need(historical_area_control(unit, repeated), 'Overlapping area can compensate for a hole in the old sum')
    need(uncovered_area(unit, repeated) == Fraction(1, 2), 'Union preserves compensated hole')
    rows.append(dict(case='overlap-cannot-compensate-for-hole', result='refused',
                     historicalAreaControlAccepted=True, uncoveredArea=area_record(Fraction(1, 2))))
    whole = rectangle_triangles(unit)
    need(full_support(unit, whole), 'Shared closed edge has complete support')
    need(full_support(unit, whole * 2), 'Complete overlapping union is supported')
    need(full_support(unit, [t[::-1] for t in whole]), 'Winding does not alter support')
    rows.append(dict(case='complete-shared-edge-overlap-and-reversed-winding', result='supported'))
    return rows


def audit(meshes):
    fixture = read(SRC / 'support-claims-465.json')
    for ref in fixture['immutableInputs']:
        need(sha(ROOT / ref['path']) == ref['sha256'], 'F1 preserves fixed visual/authoring input ' + ref['path'])
    floor, floors = flat_floor(meshes)
    source = read(OUT / 'production-architecture.json')['meshes']['floor.finite-study']
    nominal = np.asarray(source['vertices'], float)
    actual = floor['vertices']
    need(nominal.shape == actual.shape and np.array_equal(floor['triangles'], source['triangles']),
         'Decoded floor/source vertex and index correspondence')

    def boundary(axis, value):
        matched = {float(a[axis]) for n, a in zip(nominal, actual) if n[axis] == value}
        need(len(matched) == 1, 'One decoded value for nominal floor boundary')
        return matched.pop()

    supports = []
    rows = []
    for old in fixture['nominalSupports']:
        new = copy.deepcopy(old)
        for end in ['min', 'max']:
            for axis, name in enumerate(['x', 'y']):
                new['bounds'][end][name] = boundary(axis, old['bounds'][end][name])
        def rect(s):
            b = s['bounds']
            return [b['min']['x'], b['min']['y'], b['max']['x'], b['max']['y']]
        nominal_rect, actual_rect = rect(old), rect(new)
        missing = uncovered_area(actual_rect, floors)
        need(missing == 0, 'Decoded support rectangle must have no positive uncovered area')
        supports.append(new)
        rows.append(dict(supportId=old['id'], nominalRectangle=nominal_rect, decodedRectangle=actual_rect,
                         nominalUncoveredArea=area_record(uncovered_area(nominal_rect, floors)),
                         decodedUncoveredArea=area_record(missing)))
    ports = []
    for old in fixture['nominalPorts']:
        position = list(old['position'])
        axes = [axis for axis in [0, 1] if old['outwardNormal'][axis] != 0]
        need(len(axes) == 1 and abs(old['outwardNormal'][axes[0]]) == 1, 'Cardinal outer face')
        axis = axes[0]
        position[axis] = boundary(axis, position[axis])
        ports.append(dict(portId=old['portId'], sourceExitId=old['sourceExitId'],
                          targetContentId=old['targetContentId'], nominalAuthoringPlane=old['position'],
                          decodedSupportedPlane=position, outwardNormal=old['outwardNormal'],
                          inwardApproach=old['approach'], externalSupport=None, crossingBound=False))
    outline = []
    for x, y in fixture['nominalFloorOutline']:
        points = {tuple(map(float, a[:2])) for n, a in zip(nominal, actual)
                  if n[0] == x and n[1] == y and n[2] == 0}
        need(len(points) == 1, 'Unique decoded top-outline vertex')
        outline.append(list(points.pop()))
    evidence = dict(result='pass', profile='lime-v2-exact-finite-support-v1',
                    correctedBaseline=fixture['producer'],
                    fixture=dict(path=(SRC / 'support-claims-465.json').relative_to(ROOT).as_posix(),
                                 sha256=sha(SRC / 'support-claims-465.json')),
                    immutableGeometry=fixture['immutableInputs'][:3],
                    arithmetic='Exact rational values of decoded/input binary floats; rectangle minus closed triangle union. No area/coordinate tolerance or sampled support admission.',
                    supportBoundaries=rows, measuredSupports=supports, measuredPlanes=ports,
                    decodedFloorOutline=outline, regressionCases=regressions(floors, fixture),
                    localFloorId='floor.lime-v2-local', assemblyFloorId=None, nativeFloorId=None,
                    limits=['Composition dimensions/port positions remain unchanged nominal authoring targets.',
                            'Current query rectangles and owned corridors are bounded by actual decoded finite support.',
                            'No new geometry, exterior landing, crossing, source entry, SDK or native authority.'])
    dump(OUT / 'support-boundary-evidence.json', evidence)
    return evidence, floors


def main():
    evidence, _ = audit(decode()[1])
    print(json.dumps(dict(result='pass', supportBoundaries=len(evidence['supportBoundaries']),
                          measuredPlanes=len(evidence['measuredPlanes']),
                          regressionCases=len(evidence['regressionCases']))))


if __name__ == '__main__':
    main()
