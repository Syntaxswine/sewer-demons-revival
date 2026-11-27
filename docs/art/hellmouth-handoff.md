# Hellmouth A1: measured handoff

Prototype for Architect acceptance. Dense sculpture and production glTF are editable; this packet does not certify collision, navigation, support, liquids or a playable map.

![Hellmouth contact sheet](review/hellmouth-contact-sheet.png)

![Measured art plan](review/08-measured-plan.png)

![Two assembly variants](review/07-layout-variation.png)

**Complexity:** 39,852 source triangles -> 13,284 production triangles (33.333333%). 325 named mesh primitives; batching/instancing is a later optimization, not a measured performance win.

Dense parametric surfaces are constructed first. Production retains every third longitudinal sample row, with radial samples/endpoints preserved. This is sampled sculpt reduction, not a claimed quadric decimator. Shallow wear, incisions, woodcut, ledger marks, sack weave and seams use skins; teeth, bars, ledges and stairs retain real depth.

The geometry is authored in `{x,y,h}` metres, inward `+y`; glTF/Three uses `{x,h,y}` with Y up. The root datum is the lip. Narrative `L5` is independent of physical elevations and floor IDs. Metres are new artist proposals; the prose gives relations rather than a surveyed scale.

| Module | Origin x,y,h m | Footprint x × y m (AABB) | Height range m | Source / production tris | Largest AABB change m |
| --- | --- | --- | --- | --- | --- |
| inlet | 0.00, -6.00, 0.65 | 5.700 × 7.500 | -0.090 to 3.950 | 2,496 / 832 | 0.00000 |
| jaw | 0.00, 0.00, 0.00 | 8.052 × 3.100 | -0.350 to 5.455 | 16,068 / 5,356 | 0.00001 |
| throat | 0.00, 2.10, 0.00 | 5.808 × 9.900 | -0.250 to 4.484 | 11,268 / 3,756 | 0.00196 |
| stairs | 0.00, 9.60, 0.00 | 4.398 × 4.617 | -2.880 to 0.892 | 1,548 / 516 | 0.00000 |
| uvula | 0.00, 11.60, 0.00 | 3.300 × 3.208 | 0.350 to 4.020 | 2,808 / 936 | 0.00000 |
| arrivals | 3.50, 3.50, 0.00 | 6.500 × 6.200 | -0.320 to 2.750 | 5,520 / 1,840 | 0.00000 |
| collar | 3.10, 4.80, 0.00 | 1.350 × 2.240 | -0.130 to 2.760 | 144 / 48 | 0.00000 |

Bounds compare the exported sample sets. The separate per-module sample-to-retained-row interpolation error is in [measurements.json](../../assets/rooms/hellmouth/measurements.json); it is a conservative parameter-correspondence measure, not a Hausdorff distance or clearance test.

Five named route/design ports, two connector mating ports and seven interaction anchors are specified in [ports.json](../../assets/rooms/hellmouth/ports.json). Opposing normals and shared positions let a later adapter mate the side connector without guessing its origin. Port apertures are design intentions only.

## Source and semantic binding

The protected physical assembly is **Hellmouth -> TheThroat -> rear stairs**, with **TheArrivals aside**. The brick sewer is exterior and pours in. The register/woodcut face inward; its lower end can be inspected from the fused lip. Uvula touching, rest, coin sweeping, front releases and signing are host-owned actions.

The live `WriggleFree` passage at the original pin sends an unbound arrival to `TheArrivals`; its stale comment says hub. Existing work bindings can send the player to a posting. This art makes no change to entry, costs, flags, RNG, rest or save semantics.

[C1 correspondence](../../art-source/reference/c1-art-correspondence.json) retains all 14 L5 source exit IDs, including the 11 listed as required semantic ports in accepted catalogue `0c483f395ad3a5fc87c20c8caafda393b22ea358`. These IDs are semantic requirements, not metre coordinates. The byte-preserved catalogue snapshot and its blob/SHA256 identity make correspondence reproducible without another checkout.

**Decision for Architect/Coder:** the catalogue lists `TheIndenture` separately. Art retains the content identity at the Arrivals counter, with no fourth physical room. Its cage/vats postings are story transfers. This is a proposed art binding, not an edit to the shared contract or Coder's catalogue.

## Review and limitations

Review the close inward view for readable incisions and reachable lower register, Arrivals for its ordinary waiting-room contrast, and rear view for the stair/uvula relationship. Cutaway renders hide roof shell meshes explicitly; assembled and editable exports keep them. Human figures in review images are 1.75 m schematic guides only.

The two artist layout samples change whole-bundle yaw/translation, shorten the inlet 6 -> 4 m and extend the side connector 1.35 -> 3.35 m. They keep local jaw/throat/rear-stair relations. They are concrete geometric assembly examples, not seed variation or generator tests. Independent room permutation, mirrored inscriptions and filler rooms are excluded.

The base-color atlas is a built-in image_gen result, copied unchanged; its exact prompt and provenance are in [materials](../../art-source/hellmouth/materials/paint-source.json). The original 1254 × 1254 raster has no recovered paint layers. Editable glyph/mural/ripple work is supplied as SVG plus its generated alpha texture; UVs are in both glTF exports. Textures are shared by 10 materials, use no external URLs and are not a PBR/normal bake from the high mesh.

The offline CPU renderer verifies these exported buffers with simple two-sided diffuse lighting and alpha skins. It does not prove an installed Nautilus/Three renderer closure. Open surfaces, cutaway-friendly shells, no L2/L6 destination geometry, no final NPC cast and many editing primitives make this an acceptance prototype. Body clearance, collision, support, routes, stair traversal, fluids/hazards, lighting/animation and production batching need explicit later bindings.

UI palette/semantics: [paint source](../../art-source/hellmouth/materials/paint-source.json) supplies shared bone, rust, coral and rain colors. Bone lightness does not mean safe; coral warmth does not mean walkable. Route status needs readable host-supplied labels/shapes as well as color. Grime should frame text rather than consume its contrast.

## Files and reproduction

- Production: [hellmouth-production.gltf](../../assets/rooms/hellmouth/hellmouth-production.gltf), adjacent binary/materials, [layout B](../../assets/rooms/hellmouth/hellmouth-layout-b.gltf).
- Source: [sculpt.json](../../art-source/hellmouth/sculpt.json), [dense glTF](../../art-source/hellmouth/hellmouth-source.gltf), material/UV recipes and the editable builder.
- Atlas: [nine-level direction](nine-level-atlas.md), [passage art index](passage-parts-index.md), [machine-readable atlas](../../art-source/nine-level-atlas.json).
- Personal project: [After the Tide](https://github.com/Syntaxswine/sewer-demons-revival/tree/5ca2cec37be46faf2aacde9bd4557094982454d4/art-source/studies/after-the-tide), retained on the Artist branch and excluded from this game import.

Use Python 3.12+ with `tools/art/requirements.txt` (tested with bundled numpy 2.3.5 / Pillow 13.0.0). Run from the artist worktree:

```powershell
python tools/art/run.py tools/art/build_hellmouth.py
python tools/art/run.py tools/art/atlas.py
python tools/art/run.py tools/art/render_kit.py
python tools/art/run.py tools/art/handoff.py
python tools/art/run.py tools/art/check_art.py
```

Initial source intake needs the exact original commit in Git objects, not a sibling checkout. Subsequent atlas builds use the preserved original references and accepted C1 snapshot; all build/review commands above work offline without Git metadata or a donor checkout. No root package files, runtime dependencies, consumer pins or deployment settings are changed.

Build/review helpers run one foreground command and exit. `tools/art/run.py` records exact PID/creation FILETIME, executable, owner, purpose, no ports, an end condition and restart arguments in ignored `tmp/art-helper-records/`. No retained services or browser sessions are required. There is no background cleanup daemon.
