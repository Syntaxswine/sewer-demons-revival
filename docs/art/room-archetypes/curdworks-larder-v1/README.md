# Curdworks and Larder Toolbox assembly

The upper curing room uses the existing rack, bench and trough layout. Four
reusable spoiled-wheel parts add slumped shoulders, split rinds and mould.
Dark wet paving carries through to the lower delivery bay. The broken pallet,
burst shrink-wrap, cheese and crumbs share one solid footprint. The main aisle
passes to the left of it.

The Larder sits 0.48 m below the Curdworks door. The Toolbox binding identifies
the grade and its two supported landings. The playtest feeds the measured grade
to Nautilus supported walking so you can steer, stop and reverse using **WASD**,
the **arrow keys** or the **walking joystick**. Use **E** or the action buttons
for the door and nearby objects.

Painted colour skins supply the masonry joints, chipped edges and damp marks
on the walls and retaining faces. The vault, arched opening and grade retain
their structural forms.

## Editable resources

| Resource | Purpose |
| --- | --- |
| [Joined parts document](../../../../assets/room-archetypes/curdworks-larder-v1/joined.parts.json) | 254 instances, two native floor elevations, one shared door and a bidirectional grade |
| [Manifest](../../../../assets/room-archetypes/curdworks-larder-v1/joined.manifest.json) | Exact definitions, finishes, data and visual resources |
| [Recipe](../../../../art-source/room-archetypes/curdworks-larder-v1/joined.recipe.json) | Metre placements, finish selections, landings and source links |
| [glTF scene](../../../../assets/room-archetypes/curdworks-larder-v1/joined.gltf) | Static architecture and furnishings in the same placements |
| [Source records](../../../../art-source/room-archetypes/curdworks-larder-v1/source.json) | Original Larder, Curdworks and Culvert direction references |

Open the document with the manifest's 20 component definitions and its separate
door definition. The document uses `nautilus-functional-parts` version 1 and
`native-quarter-turn-parts-v1`. The published parts compiler supplies the door
frame, leaf and stair bindings. The preview renders the hinge pose from the
confirmed door state. The Culvert reference leads to the edge of this authored
area. The food and source actions are recorded as original story data.

The visual grade rises 0.48 m over 1.91 m and reaches into each landing. The
single pallet solid encloses the decoded mesh. Individual wheels on the old
racks retain their measured mount planes.

## Rebuild and verify

Run from the Revival checkout. The Python art environment supplies NumPy and
Pillow. The preview builder takes a read-only Nautilus checkout with the two
selected commits from the [playtest guide](../../../../apps/curdworks-playtest/README.md).

```powershell
python -B tools/art/room-archetypes/curdworks-larder-v1/build.py
python -B tools/art/room-archetypes/curdworks-larder-v1/check.py
python -B tools/art/room-archetypes/curdworks-play-v1/build.py --engine 'PATH TO NAUTILUS ENGINE' --output tmp/curdworks-larder-v1/local-preview
node tools/art/room-archetypes/curdworks-play-v1/verify.mjs tmp/curdworks-larder-v1/local-preview
python -B tools/art/room-archetypes/curdworks-larder-v1/pack.py output/art-review/curdworks-larder-toolbox-v1.zip
```

For the installed proof, copy `prove.mjs` into a separate Node consumer with
the exact Core archive installed. Invoke it with the room data root and a new
report path. The proof compiles, edits, saves and reopens the document, checks
the closed leaf from both sides, walks both ways, restores mid-grade and
measures contact with the single pallet solid.
