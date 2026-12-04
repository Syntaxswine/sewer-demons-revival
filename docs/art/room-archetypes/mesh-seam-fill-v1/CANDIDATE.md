# Selected closed-bag seam candidate

This is a separate candidate, built with reviewed tool
`31bdb9b2423d5118c8b02ca3c28e5babb2e8e98b` from joint starting commit
`711a36a9c79fa6dd88e330c718fc8c488c6ec13c`. The fixed unrepaired
`71885ba` packet and every previous source/asset/definition stay unchanged.

Open the [actual before/after gallery](candidate-v1/index.html) or the
[comparison sheet](candidate-v1/comparison.png). The component's external
identity is `lime-kit:weighted-closed@seam-candidate-1`; this does not register a
Nautilus definition, replace the accepted version or change a workshop lock.

The actual public API and reviewed intent adapter stitch C30 first, then
C01/C12/C23. Every old position, normal, UV, render corner and triangle stays
exact. Geometric endpoint aliases include the existing base/top copies without
merging render corners. The bag uses zero movement and a 55 mm span guard.
A narrow explicit metric UV chart covers the new strips; the B lip retains a
separate render UV boundary. No normals are globally recomputed.

| Carrier | Original faces | Added faces | Added corners | Moved points |
| --- | ---: | ---: | ---: | ---: |
| Actual decoded production float32 | 4,226 | 120 | 360 | 0 |
| Production authoring float64 | 4,226 | 120 | 360 | 0 |
| Dense authoring float64 | 12,434 | 216 | 648 | 0 |
| Independent eleven-sample bent duct | 260 | 18 | 54 | 0 |
| Separate declared duct-nudge example | 260 | 18 | 54 | 1 |

The original independent duct's ends remain open. Its requested source movement
is 0.0031622776601683824 m; the actual float32 movement is measured separately
in `export-validation.json`. Zero-budget, locked and over-limit requests refuse.
Two room instances of the closed bag are not independent reuse examples.

The production glTF retains the original external buffer and images and appends
a **12,960-byte** patch buffer. This is real exported geometry. The 21 closed
bag instances share that buffer and add 2,520 actual room triangles. The five
visual entry points have a complete union of **55 files / 3,575,604 bytes**;
per-entry, repeated result-JSON and source costs are separate in
[costs.json](../../../../assets/room-archetypes/mesh-seam-fill-v1/candidate-v1/costs.json).
These are file/geometry measurements, with no RAM/FPS benefit claim.

`application-v1/measured-processing.json` is one historical Node v24.15.0 / AMD
Ryzen 7 5800X measurement, not a deterministic benchmark output. Each seam's
plan+apply timing excludes additional validation/restoration and export work.

## Actual output checks and limits

The exported float32 patch positions are exactly old decoded positions, and
new normal/UV/index streams are compared to the explicitly rounded tool output.
The reviewed public kernel is rerun on that actual rounded geometry. Selected
production edges close with opposite incidence; the other 340 logical boundary
edges remain unchanged. This does not make the entire bag watertight: the
folded overlay and other deliberately separate render boundaries remain.

All old room geometry/attributes, protected burst mouth/fill, rags, hardened bag,
materials, instance placement and native definitions remain exact. The populated
scene is decoded again, including its new patch primitives. Exact finite slab
support, ordinary 1.75 m / r0.25 body, full 1 x 2.4 m lane, both directions,
inward pads, rest access, four proper turns at positive evidence height and
thin obstacle/exterior refusals are checked. No source rest/HP/action executes,
no shelf becomes a floor and no exterior crossing is granted.

The independent Fraction audit checks 443 broadphase-admitted triangle pairs
between new room patches and other actual meshes. It records 153 contacts with
exact rational and approximate native-coordinate points and original face IDs.
Some are exact declared board/floor contacts. Others are additional patch
contacts inside ten already interpenetrating object pairs (lime banks, loose
cloth and a packed hardened bag). The report retains an old intersection
witness per pair, **which does not establish old contact at each new location**.
This is packed-scene overlap evidence, not global intersection-free clearance,
structural capacity or permission for an arbitrary crossing. Protected props
and placements are not edited. Inspect `scene-intersections.json` alongside the
views. A new unwanted visible crossing or route/rest intrusion remains a defect.

Twenty-two actual Blender 4.5.17 LTS / Cycles CPU PNGs show room entry, both
marked examples in textured/clay/actual-edge wire modes, the independent duct,
its separate nudge and the approved intentional mouth. Each pair shares its
camera/light/resolution/aspect. These fresh pairs are **1200 x 900**, not pixel
replays of the accepted 1536 x 1024 PNG. The old rig and camera values are
retained. Wire shading displays actual triangle edges without mesh modifiers;
no retouch, double-sided cover, repair modifier or hidden geometry is used.
Indirect lighting can change when a real hole closes; protected mouth resource
bytes stay exact while both matching mouth views remain visibly open.

## Reproduce

From a complete fixed repository checkout, with the pinned art Python environment:

```text
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/candidate/build_candidate.py
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/candidate/verify_exports.py
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/candidate/check_candidate.py
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/candidate/scene_contacts.py
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/candidate/check_cli.py
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/candidate/report_candidate.py
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/candidate/closure_controls.py
npm run check
npm test
python -B tools/art/check_art.py
```

The small portable pack contains the byte-verified raw reviewed public entry,
CLI, explicit intent adapter, original fixtures and reachable assets. It can run
the computational commands above without Git ancestry, network, SDK or renderer.
The complete repository is required for the ordinary game suite. The separate
historical CPU measurement is retained instead of regenerated as a timing hash.

To regenerate actual views, supply the exact external Blender executable named
by the original `render-dependency.json`:

```text
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/candidate/render.py --blender PATH
```

Every render/proof worker is finite with an owner, exact lifetime record and
real timeout. No service or browser is retained. Non-render byte regeneration
preserves the fixed actual PNGs and their source-bound records; a fresh renderer
run is separate evidence. The Python/Node wrappers contain no filler, cap or
stitch construction algorithm. Input mutation and stale-plan CLI controls,
actual changed/missing patch-buffer controls, exact restoration and raw-Git
portable verification remain independently visible.

No engine pin, C6 input/save, catalogue, native movement/presenter, gameplay,
shared editor, licensing or publication change is included. Architect's final
candidate review and conditional Nautilus offer remain separate. The
[original work orders](../../../contracts/mesh-seam-fill-v1.md) still bound this
application; broader generic/adversarial tool evidence belongs to Coder.
