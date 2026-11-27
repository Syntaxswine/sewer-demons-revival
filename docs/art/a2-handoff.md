# A2 native traversal handoff

Artist layout A now has source-linked flat supports, conservative obstacles,
both rear stair routes, full-width endpoint support, reachable inward primer
and an explicit stop before the unbuilt Shambles. This is native art authoring
evidence. Coder must independently prove installed SDK support, motion, binding
validation and restore before enabling the stairs.

Assignment: `77d7f8f7e101c73ca95041955866d7e8aa4c03ea`. The accepted flat checkpoint
is `d1fc681f1b537e3cac7cac8d05bdea7dd18d1d0d`. Its support IDs, floor heights,
passage planes, primer and lower landing are retained. The final delta completes
the stairs and adds one explicit gullet-shell replacement. All accepted A1 art,
paint and original source bytes remain unchanged.

- [Native traversal sidecar](../../assets/rooms/hellmouth/traversal-v1.json)
- [Active A2 scene](../../assets/rooms/hellmouth/hellmouth-a2-layout-a.gltf)
- [Editable correction recipe](../../art-source/hellmouth/a2/corrections.json)
- [Dense correction sculpture](../../art-source/hellmouth/a2/hellmouth-a2-correction-source.gltf)
- [Production correction export](../../assets/rooms/hellmouth/hellmouth-a2-correction.gltf)
- [Source support and continuous-clearance evidence](a2-feasibility.json)
- [Saved-file and refusal checks](a2-check-results.json), [negative geometry cases](a2-negative-cases.json)

![Native support and clearance drawing](review/a2-clearance-plan.png)

## Native schema and geometry correspondence

`schemaVersion: 1`, `profileId: hellmouth-authored-aabb-route-v1`,
`mapId: hellmouth-a2-layout-a-v1`, `layoutId: artist-layout-a`,
`authoringRevision: a2-complete-v1`. Coordinates are native A1 `{x,y,h}` metres;
boxes are `{min,max}` points. No art-to-query transform is applied. Coder owns
the one immutable positive translation, including h, in binding identity.
Narrative L5 is independent of the three physical floor elevations.

The body remains `human-standing-175-v1`: 1.75 m height, .25 m radius, conservative
.50 x .50 m square footprint, 2.4 m/s. Local-right Arrivals only. The sidecar's
seven `sourceFiles` entries record exact SHA-256 identities for A1 glTF/binary,
both existing painterly skins, A2 glTF/binary and the composed active glTF.

Every geometry record has a stable `id` and exported `sourceMeshIds`. Ten
`supports` carry `floorId`, `surfaceH` and a flat native XY rectangle. Exact
polygon subtraction verifies their whole area against named source triangles.
Seam rectangles cite both overlapping floor meshes. Water, exterior and the
stairwell do not acquire walking support through region bounds or room AABBs.

The 1,881 `blockers` cover all faces of 327 active physical mesh primitives.
Curved tubes use adjacent longitudinal rings; vaults use local surface cells.
The corrected gullet's 32 low edge triangles each use sixteen conservative
subtriangle boxes, with `sourceTriangleIndex` and `sourceSubtrianglePath`.
Every proxy encloses its named source piece with only the declared padding;
complete face/partition coverage is checked, including unused upper shell areas.
Four shallow painted skins are visual only. Seven inlet/exterior primitives
are outside the supported walking subset. No whole-vault interior is filled.

`kind: support-volume` allows supporting top contact, not positive body
penetration. Ordinary padding is 2 mm; supporting tops are not padded upward.
A zero-thickness source floor gets a 2 mm downward band. Coder must deliberately
normalize this convention to the public provider. Continuous artist sweeps use
the standard square body and a 1 micrometre contact tolerance.

## Story planes and approaches

| Passage | Plane | Aperture | Source exits |
| --- | --- | --- | --- |
| `passage.hub-arrivals` | x=3.75 | y=4.15..5.45 | +x `Hellmouth:exit:2`; -x first `TheArrivals:exit:0`, later `TheArrivals:exit:2` |
| `passage.hub-rear-throat` | y=6.65 | x=-1.9..1.9 | +y `Hellmouth:exit:0`; -y `TheThroat:exit:2` |

The hub includes jaw, front throat and side approach. The y=2.1 art seam is not
a story boundary. Region boxes classify story only. Coder owns consistent
plane ties, source gates, atomic entry and quiet repeat inspection. Indenture
stays at the Arrivals counter with its distinct source identity. The open pen
exit remains open; decorations do not grant effects by proximity.

Three original flat routes remain: jaw to Arrivals, Arrivals to rear approach,
and hub to the inward primer. Evidence also covers rear approach to the first
stair and the transverse middle-landing connection. All flat segments have
whole-footprint swept support and continuous body clearance, in both directions.

Primer standing point: (-3.15,1.15,-.10). The path moves forward to y=1.80
before going left to avoid the real throat shell. The exposed A2 contact is
(-3.3,.604,2.16), reached from inward +y. An explicit upper-body origin 1.45 m
above feet is .988289 m from the contact, within the authored 1.05 m reach.
The approach volume and original `jaw.primer` reference/delta are retained in
the sidecar. Runtime still rechecks support, inward side, reach and source
eligibility at commit.

## Both stair flights

| Route | Physical / query width | Segments / length | Conservative headroom |
| --- | --- | --- | --- |
| `stair.first` | 1.55 / 1.00 m | 19 / 5.634471 m | 1.778 m |
| `stair.return` | 1.55 / 1.00 m | 19 / 5.731947 m | 1.817 m |

The query lane is centred within the unchanged physical flight. All four
endpoints pass exact 1.00 x 1.00 m support queries (radius .50 m), separately
from actor-size queries. The middle landing does not support an endpoint query
of the full 1.55 m physical width: that refusal is demonstrated in the checker.

| Endpoint | Native standing x,y,h | Support ID / floor ID |
| --- | --- | --- |
| Top | -1.325,9.05,-.10 | `support.rear.top-landing` / `floor.hellmouth.flat` |
| Turn left | -1.325,13.6,-1.35 | `support.rear.turn-landing` / `floor.hellmouth.stair-turn` |
| Turn right | 1.325,13.6,-1.35 | `support.rear.turn-landing` / `floor.hellmouth.stair-turn` |
| Bottom | 1.325,9.05,-2.70 | `support.rear.lower-landing` / `floor.hellmouth.stair-bottom` |

All eighteen tread tops cite the original `rear-stair-first-N.1` and
`rear-stair-return-N.1` mesh identities. Each route has twenty `points`, nineteen
`segmentPhases`, a measured `lengthM` and `headroomM`. Paths leave each higher
panel by the full .25 m body radius plus 6 mm before descending, use 20 mm
horizontal riser runs, then arrive flat at the lower landing. Reversing a route
raises the body before re-entering a higher panel. Direct endpoint diagonals
are demonstrated to collide and must not replace these paths.

Both directions pass continuous square-body sweeps over every segment. Minimum
headroom is found by height bisection and rounded down to a millimetre;
limiting segment/proxy IDs are recorded in the evidence. These are conservative
route-centre body clearances, not a claim that a 1 m wide body can traverse every
lane point. Actual installed SDK route validation and body motion remain Coder's
separate required proof.

`boundary.unbuilt-shambles.position` remains (1.325,8.50,-2.70), outward -y.
`safeCenterStop` declares y=8.80 for the standing profile, from support min.y
8.52 + .25 m radius + .03 m margin. It references
`support.rear.lower-landing`. Refuse outward body-centre movement beyond that
line as an unsupported destination. This capability refusal adds no wall,
support or L6 room, and does not move the physical/source point.

## Three explicit A2 corrections and rendering semantics

![Native correction comparison](review/a2-corrections.png)

The first two corrections were reviewed in the early fixed checkpoint. The
third is the final stair delta, separately inspectable in the recipe and views.

| Correction | Exact active mesh identities | Physical change |
| --- | --- | --- |
| Primer continuation | `a2-primer-bone-cap.0` through `.5`, `a2-primer-name-band` | .24 m bone cap with a shallow painted register; exposed target, original A1 reference unchanged |
| Lower landing | `a2-rear-endpoint-landing.0` through `.5` | 1.55 x 1.10 m landing; top h=-2.70; no destination room |
| Gullet clearance | suppress `gullet-shadow-shell`; activate `a2-gullet-clearance-shell` | Local h relief 0..42 cm beside last descending treads, tapering to 12 cm at turn/back; x/y, body and all floors/stairs unchanged |

Load `hellmouth-a2-layout-a.gltf` once for the A2 assembly. It borrows the exact
unchanged A1 buffer/skins plus the correction buffer. The original gullet node
has its mesh binding removed and an `a2Replacement` marker; its old mesh/buffer
declaration remains unused. The correction root is attached once. Do not load
the independent A1 and correction scenes on top of this composition, which
would display the old lower shell and duplicate additions. `sceneComposition`,
glTF extras and recipe `renderAssembly` record the same replacement identities.

The dense editable correction sculpture has 942 triangles; production has 314,
exactly one third, using retained source rows with the existing UV/material
work. No actor, texture or physical model dimension is shrunk. The active
composed scene draws 13,310 triangles across 338 mesh primitives; batching is
not part of this headless tranche. The old A1 files are retained byte for byte.

## Checks, reproduction and limits

Use Python with [the art requirements](../../tools/art/requirements.txt):

```text
python tools/art/run.py tools/art/author_traversal.py
python tools/art/run.py tools/art/check_traversal.py
python tools/art/run.py tools/art/draw_traversal.py
python tools/art/run.py tools/art/verify_traversal_packet.py
python tools/art/check_art.py
npm run check
npm test
```

Saved-file checks reproduce the evidence and verify all required source hashes,
mesh/triangle correspondence, exact flat support, widths, endpoints, routes,
body size and safe stop. Ten negative geometry cases cover wall, pen bars/gaps,
counter, bench, overhead probes, unsupported edge/water/stairwell and the wrong
primer side. Thirteen refusal/unsupported checks include source tampering,
missing curved-shell coverage, body shrinking, a stairwell-bridging support,
moving the story boundary to the art seam, an unsafe lower stop, full-flight
endpoint width and direct stair diagonals. A positive open-pen path also passes.
Hole subtraction and a thin between-endpoint obstacle exercise the geometry
algorithms without centre-point shortcuts.

The [isolated rebuild](a2-reproduction-check.json) reproduced all twelve outputs
byte for byte without Git metadata, donor checkouts, network or game runtime.
The repository check, all 116 Node tests and the unchanged A1 artifact checker
pass. Both affected review images were inspected. The
[checkout receipt](a2-checkout-check.json) checks staged bytes with Windows line
ending conversion enabled.

All art helpers are foreground one-shot commands with local process/restart
records, no ports or retained service. The [cleanup receipt](a2-helper-cleanup.json)
records natural exits and removal of disposable verification copies after their
restart records were preserved. Personal work stays outside this packet.

No Artist claim is made for installed SDK motion/binding, save/restore, story
effects, rendering integration or playability. Swallow, work bargains and
unbuilt L2/L6 destinations remain unsupported. Layout B, mirroring, other bodies,
fall/fluid simulation and the other eight physical levels are outside A2.
