# A2 early fixed feasibility checkpoint

Baseline: `77d7f8f7e101c73ca95041955866d7e8aa4c03ea`. Source art remains the
accepted A1 layout A, local-right only. This is measured authoring data for C4;
the SDK has not been run by the Artist.

- [Native traversal sidecar](../../assets/rooms/hellmouth/traversal-v1.json)
- [Flat-path and endpoint support evidence](a2-feasibility.json)
- [Separate A2 correction recipe](../../art-source/hellmouth/a2/corrections.json)
- [A2 production correction glTF](../../assets/rooms/hellmouth/hellmouth-a2-correction.gltf)

![Separate A2 correction review](review/a2-corrections.png)

## Draft sidecar schema

Top-level `schemaVersion: 1`, `profileId`, `mapId`, `layoutId`, `bodyProfile`,
`sourceFiles`, `supports`, `blockers`, `passages`, `anchors`, `stairRoutes` and
`boundaries`. Points are `{x,y,h}` metres. Boxes use `bounds: {min,max}` with
those points. Every geometry record has a stable `id` and `sourceMeshIds`.
Source hashes cover both glTF/binary inputs and their shared skin textures.
No art-to-query translation or height shift is applied. Coder owns one immutable
positive translation, including h, in the SDK binding identity.

`bodyProfile` is `human-standing-175-v1`: height 1.75 m, radius .25 m, conservative
.50 x .50 m footprint and 2.4 m/s. It is not shrunk to make a route pass.

`supports` carry `floorId`, `surfaceH` and a flat XY rectangle (min.h=max.h).
These are authoring surfaces, not volumetric engine boxes. Exact subtraction of
the named flat source triangles verifies the entire proxy rectangle is covered.
Seam rectangles cite both real overlapping floor faces. No stairwell/water hole
is filled by a room-sized support proxy.

`blockers` are local ring/cell AABBs for curved geometry and tight individual
solid-object bounds. `kind: support-volume` permits supporting top contact;
ordinary positive body penetration still collides. Thin source floors have a
2 mm downward query band. Non-floor proxy padding is 2 mm. C4 must normalize
these declarations deliberately to the installed public provider; artist
authoring is not an SDK collision result.

`passages` provide axis, plane coordinate, bounds, signed region identities,
positive source exit and conditional negative source exit IDs. Region bounds
classify story; they never grant physical support. Portal/region tie ownership
and atomic crossing must be consistent in C4's host decoder.

| Passage | Plane | Aperture in native metres | Source transitions |
| --- | --- | --- | --- |
| `passage.hub-arrivals` | x=3.75 | y=4.15..5.45 | +x: `Hellmouth:exit:2`; -x: first `TheArrivals:exit:0` or later `TheArrivals:exit:2` |
| `passage.hub-rear-throat` | y=6.65 | x=-1.9..1.9 | +y: `Hellmouth:exit:0`; -y: `TheThroat:exit:2` |

The jaw/front throat and side approach remain Hellmouth. The rear story boundary
is past the side branch; `jaw.throat` at y=2.1 is an art seam.

## Concrete flat feasibility

`a2-feasibility.json` contains three continuous routes: jaw to Arrivals, Arrivals
to rear approach, and hub to the inward primer standing point. Straight axial
segments have exact full-footprint swept support coverage and continuous
Minkowski-expanded AABB slab checks, rather than centre-point samples.

The primer route first returns to y=1.80 before going left. Crossing left at
y=2.08 would clip the front throat shell with the body's 0.25 m footprint.
The verified standing point is (-3.15,1.15,-0.1). The interaction origin is
1.45 m above feet; reach is explicitly 1.05 m, from the inward (+y) side.
Original source eligibility must still be recomputed at runtime commit.

## Explicit A2 geometry corrections

A1 files and its `jaw.primer` reference point remain unchanged. A1's reference
point is about 12.7 cm from the actual name-band mesh and behind the inside
plaque face. A2 adds a 0.24 m bone cap/register continuation to that plaque.
The new exposed contact point is (-3.3,.604,2.16), with the old reference and
its explicit delta recorded. This is a source-faithful contact correction for
review, not an undocumented relocation or a shortened actor.

A1's final tread is about .3778 m deep and its lower port has no complete
standing landing. A2 adds one 1.55 x 1.10 m lower landing at h=-2.70, preserving
the physical stair width and endpoint elevation. There is no L6 destination.

Both corrections are separate source/production glTF files, reusing the A1
UV/material atlas. New geometry is 78 source -> 26 production triangles,
exactly one third. The accepted A1 export bytes are unchanged.

## Stair endpoint data and limits

`stair.first` and `stair.return` expose all eighteen named original tread tops,
physical width 1.55 m, proposed centred query width 1.0 m, and endpoint query
radius .50 m. All four route endpoints have an exact full 1.0 x 1.0 m flat
support rectangle in the authoring evidence. This is wider than the actor's
.50 m footprint and addresses the provider's declared-width validation.

| Endpoint | Standing point x,y,h | Support / floor |
| --- | --- | --- |
| Top | -1.325,9.05,-.10 | `support.rear.top-landing` / `floor.hellmouth.flat` |
| Turn left/right | +/-1.325,13.6,-1.35 | `support.rear.turn-landing` / `floor.hellmouth.stair-turn` |
| Bottom | 1.325,9.05,-2.70 | `support.rear.lower-landing` / `floor.hellmouth.stair-bottom` |

The route records are explicitly draft: `points: []`, `headroomM: null` and
pending full clearance. Do not enable SDK stair traversal from this checkpoint.
The next Artist work is both-flight swept clearance, proxy/clearance drawing,
negative cases and any narrowly justified remaining correction. Coder separately
proves real SDK movement/binding validation and persistence.

The Arrivals way out stays open. Indenture remains at the counter. Swallow,
work postings and unbuilt L2/L6 destinations remain unsupported. Counter/rest/loot
decorations award no effects through proximity.

## Reproduction and checks

Use Python with `tools/art/requirements.txt` and run:

```text
python tools/art/run.py tools/art/author_traversal.py
python tools/art/check_art.py
npm run check
npm test
```

The early build verified 10 source-backed flat supports, 1,385 conservative
blockers, two story passage planes, three continuous flat paths and four 1.0 m
stair endpoint support queries. Repository check, 116 Node tests and accepted
A1 artifact checks pass. No installed SDK/renderer/playability claim is made.
