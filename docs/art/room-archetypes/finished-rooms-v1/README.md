# Finished rooms for the Nautilus Toolbox

The finished LimeVault and its independent storage demo use the reviewed
stitched closed sack. The four selected corners of the shared sack are bridged
without moving an old vertex. Intentional torn mouths are still visible in both
assemblies. The new closed sack is `lime-kit:weighted-closed@1.1.0`.

Curdworks is a new 6 × 12 m furnished cheese cellar. An original six-metre vault
and arched return frame enclose eight stocked racks, a cutting bench, a brine
trough and curing casks. The reuse comes from five native LimeVault floor, wall
and shelf definitions, each at its original size. Curdworks supplies its own
flagstone atlas, finishes, cheese wheels and work fixtures. Its room composition
and part sources can be edited independently.

Browse the [actual room renders](index.html).

| Editable assembly | Footprint | Room manifest |
| --- | ---: | --- |
| [LimeVault](../../../../assets/room-archetypes/finished-rooms-v1/lime-vault-finished-v1.parts.json) | 4 × 12 m | [LimeVault and storage kit](../../../../assets/room-archetypes/finished-rooms-v1/lime-vault-finished-v1.manifest.json) |
| [Storage demo](../../../../assets/room-archetypes/finished-rooms-v1/neutral-storage-finished-v1.parts.json) | 4 × 4 m | Same LimeVault kit |
| [Curdworks](../../../../assets/room-archetypes/finished-rooms-v1/curdworks-finished-v1.parts.json) | 6 × 12 m | [Curdworks kit](../../../../assets/room-archetypes/finished-rooms-v1/curdworks-finished-v1.manifest.json) |

## Toolbox format

The documents are `nautilus-functional-parts` version 1 with
`native-quarter-turn-parts-v1`. Every instance selects an exact version of a
`nautilus-part-definition` under `native-aabb-parts-v1`. The construction uses the
Revival one-metre grid with a single explicit ground floor. Stock mounts to the
measured board height through `mountH`. All instance transforms use metres and
proper quarter turns.

Supply the manifest's selected definitions with the room document. The room
recipe maps each instance to its glTF finish. The manifest gives the complete
relative resource inventory and its SHA-256 hashes. The static glTF scenes use
those same transforms and are useful for previewing the assembled art. Keep the
native definition separate from curved visual geometry and its material files.
The Curdworks return association to TheLarder lives in the recipe. Its doorway
leads to the edge of the authored room.

The portable archive keeps the relative paths above. Compatible Toolbox hosts
can load the strict documents and definitions through the public parts API.
The proof uses the reviewed Core commit
`5d19e6198b25e14ef98caf8dbad04ba739f96506` and 1,927,595-byte SDK archive with
SHA-256 `4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`.

## Checks and reproduction

An installed headless consumer compiles each complete assembly, walks its main
aisle both ways and saves and reopens a quarter-turn tile edit with the same
definition locks. The actual glTF checks cover finite floor support, the full
1 × 2.4 m lane and both pads, the ordinary 1.75 m body, 52 Curdworks loads, and
all 26 repaired sack instances. The existing workshop static decoder checks
each component finish. Renders use the exported geometry with the view and light
records next to each PNG. The cutaways list the meshes hidden for review.

Build the data from the repository root with the art Python environment.

```text
python -B tools/art/room-archetypes/finished-rooms-v1/lime.py
python -B tools/art/room-archetypes/finished-rooms-v1/curdworks.py
python -B tools/art/room-archetypes/finished-rooms-v1/verify.py
python -B tools/art/room-archetypes/finished-rooms-v1/render.py --blender VERIFIED_EXE lime-vault storage storage-eye curdworks curdworks-detail curdworks-cutaway
python -B tools/art/room-archetypes/finished-rooms-v1/pack.py output/art-review/finished-rooms-toolbox-v1.zip
```

For public-package replay, run the included `prove-toolbox.mjs` in an isolated
Node consumer with the verified Core archive installed. Pass the extracted kit
root, a report path and the two manifest paths shown above relative to that root.
The headless proof uses explicitly selected source associations as data.
