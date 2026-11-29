# A5 service-cell module set

Two separately measured profiles propose **TheGaugeHouse** and **TheSumpVault**. They share seven fixed-size construction module types through the same production buffer, while retaining different roofs, openings, lengths, materials and floor datums. These are empty architectural candidates, not completed rooms or certified movement providers.

[Open review gallery](index.html) · [Combined three-form design](../../../../assets/room-archetypes/catalogue-v2.json) · [187-entry source/art ledger](../../../../art-source/room-archetypes/service-cells-v1/source-art-catalogue.json) · [Shared module evidence](../../../../assets/room-archetypes/service-cell-modules-v1/reuse.json)

Starting commit: `fd0f39b624e6e867fb1d356c68c971c7a9c0dcbc`. The accepted first-shell commit `1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b` remains unchanged, including all 48 task files. Its accepted integration and receipt are recorded in [the frozen-file ledger](../../../../art-source/room-archetypes/service-cells-v1/accepted-first-shell-files.json). The prior branch, gallery and personal work are preserved.

## Proposed native measurements

All dimensions are newly authored interpretations. They are not measurements recovered from the illustrations.

| Feature | GaugeHouse | SumpVault |
| --- | --- | --- |
| Clear floor | 3×4m | 3×3m |
| Enclosure | flat ceiling at 2.60m above floor | barrel vault, spring2.20m / inner crown3.00m above floor; blind back |
| Physical floor height | local h=0 | local h=+0.60m above unbuilt comparison datum0 |
| Ordinary return | TheCatchbasin; `TheGaugeHouse:exit:1` | DeepHub; `TheSumpVault:exit:0` |
| Return seam | front outer wall face y=-2.20m | front outer wall face y=-1.70m |
| Supported inward pad | y=-1.65m, 0.55m setback | y=-1.15m, 0.55m setback |
| Shared arch | 1.40m physical width / 2.20m centre crown | same fixed-size module |
| Guaranteed rectangular lane | **1.00m wide ×2.00m high** | **1.00m wide ×2.00m high** |
| Other openings | high daylight slot; provisional back hatch/recess | no second opening or back hatch |

Native coordinates are right-handed x,y,h metres, horizontal origin at the room centre, +y toward the back. Gauge h=0 is its dry floor; Sump h=0 is only a proposed comparison datum below its dry floor. Narrative L1/L4 are not floor numbers or world elevations. The glTF adapter is `(x,h,-y)`, determinant+1, exactly once. Instance transforms are translations and declared quarter turns; no scaling or reflection occurs.

The finite collar is 1.40×1.10m and sits **inside the dry structure and wall opening**. Its outer edge is the front wall face. The inward 1×1m pad has 0.05m edge margin. No support extends beyond that face, into an unbuilt neighbor or across water. The entry pictures show the slab's vertical end face, not an exterior apron. A free review camera outside the structure is not a supported player pose.

The arch's highest point does not define the usable lane height. Actual exported geometry and conservative construction boxes verify the full 1m-wide envelope at 2m height. The standing body remains height1.75m/radius0.25m. Approach-to-seam and interior sweeps check the declared full width and height separately from the ordinary body.

## Source relationships

GaugeHouse is the dry brick cell off the Catchbasin, with a high slot admitting daylight and a distinct back hatch to JunctionVault. Its selected A3 picture has a flat ceiling. The new high slot is a **nonroute visual opening**: no travel port or support plane is invented there.

The back hatch is a measured **provisional blind recess and landmark**, with no typed standing walk port or `portBinding`. Its original unconditional `TheGaugeHouse:exit:0 → TheJunctionVault` survives in source associations and `UNSUPPORTED_STANDING_HATCH`. The cap is provisional authoring geometry, not a source lock, new prerequisite or permission to remove a wall. Traversal and the neighbor's support remain unbuilt.

SumpVault is the small dry stone cell above the waterline, with a **single original return to DeepHub**. Its raised approach remains `UNBUILT_RAISED_DRY_APPROACH`. No DeepHub floor, water surface, liquid volume, bridge or outside platform is supplied. The +0.60/0 comparison is local and proposed; it does not assign an elevation to L4.

The exact references are the original Twine commit `0f3451fc69956d68219d75f6c40928527c88e0ae` and A3 selection `99a453321b27103f3a2c590e74ccb62502a57869`:

- [GaugeHouse original snapshot](../../../../art-source/room-illustrations/source-passages/L1-TheGaugeHouse.twee), original `src/layer1-storm-drains.twee` lines161–187; [selected v1 picture](../../../../assets/illustrations/rooms/L1/TheGaugeHouse-v1.png).
- [SumpVault original snapshot](../../../../art-source/room-illustrations/source-passages/L4-TheSumpVault.twee), original `src/layer4-drowned-galleries.twee` lines966–995; [selected v2 picture](../../../../assets/illustrations/rooms/L4/TheSumpVault-v2.png).

Exact source, image and record hashes live in each profile's `authoring.json` and `visual-manifest.json`. Source automatic rest/loot and all passage actions remain original; these shells execute none of them. There are no benches, instruments, shelves, cots, stock, actors, new actions or rewards. Reserved zones contain `[]` and positional markers remain empty.

## Genuine construction reuse

The shared module catalogue contains full floor tiles, front side/centre panels, inward collar, lower wall panel, corner and curved entrance panel. Both glTFs reference the **same buffer ranges**, positions, normals, UVs and triangle indices for these seven types. The proof checks all 32 primitive ranges and each actual transformed node. Unique Gauge roof/window/recess pieces and Sump vault/blind closures are separately measured.

| Profile | Dense triangles | Production triangles | Retained |
| --- | --- | --- | --- |
| GaugeHouse | 2,580 | 852 | 33.02% |
| SumpVault | 6,692 | 2,084 | 31.14% |

The dense curved source is retained as editable module/mesh JSON and per-profile native OBJ, with UVs, normals and MTL. Production retains every seventh entrance-curve sample and every third Sump roof sample. Flat solids are not subdivided to manufacture a ratio. [Measured complexity files](../../../../assets/room-archetypes/gauge-house-service-cell-v1/complexity.json) and [Sump measurements](../../../../assets/room-archetypes/sump-vault-service-cell-v1/complexity.json) preserve counts and bounds.

The common production buffer is 29,184 raw bytes; its cross-profile reuse avoids a second copy. The exact unique/profile buffer totals are in `reuse.json`. This measures raw geometry storage, not phone performance or delivery time. Native review JSON/OBJ and editable source are not a proposed runtime package.

Painterly brick, plaster, dry stone, floor and shallow hatch detail come from original editable SVG brush shapes and code. No supplied photograph, A3 pixel sample or ImageGen scene is used. A later renderer must bind the full visual manifest and every reachable glTF buffer/image. The strict `geometryRef` identifies query JSON, not visual geometry. `runtimeVisualFiles` distinguishes the small rendering closure from editable-source evidence.

## Headless and review evidence

[Authoring checks](../../../../assets/room-archetypes/service-cell-modules-v1/authoring-check.json) cover actual multi-buffer glTF decode, proper node transforms, query/source-element agreement, outward closed individual components, UVs, finite triangle-backed supports, full-body and full-lane sweeps, inward pads, four proper quarter turns and empty reservations. Per-profile exports agree within a declared 1e-6m float-export tolerance; planar area checks use 1e-5m² tolerance.

The mixed-profile mate is explicitly a **geometry compatibility fixture**, not a GaugeHouse/SumpVault story connection. It maps their local floors to one declared fixture floor, rotates the second profile properly, proves the combined seam support and checks the full1×2m lane both ways without positive-volume blocker overlap. No source travel, clock or RNG is consumed.

Negative cases include unsupported slot/hatch ports, a second Sump exit, a missing collar, an unsupported unmated seam, thin blockers, a ceiling above1.75m but below the declared2m lane, a false flood-floor claim, incompatible clearances, missing floor alignment, an inward boundary normal, mirror and scale. Public C6 schema checks use only the pinned published entry and canonical helpers; full later C6 library/assembly/installed-provider adoption remains separate.

The combined v2 index retains all 187 canonical entries, all 245 original dispositions, nine realm profiles, 15 direct aliases and the accepted source guards. It adds two measured profiles to the unchanged LimeVault and two service-specific relations, for 42 protected relations. This demonstrates shared construction in two real source locations; the complete profiles remain distinct. It does not claim one identical whole-room profile fits both, or that all nine physical maps exist.

```text
python -B tools/art/run.py tools/art/room-archetypes/service_cells/pipeline.py
npm run check
npm test
```

Python dependencies remain [the existing NumPy/Pillow requirements](../../../../tools/art/requirements.txt). The exact archive test runs the service pipeline without `.git` and verifies every archived file remains unchanged, including all 48 accepted first-shell files. New artifact hashes retain exact UTF-8/binary bytes. Only the already declared generated-catalogue and reviewed-C6-code CRLF→LF policies normalize their respective text identities; original Twine, images, prompts and selected records remain exact.

The eight [review pictures](view-provenance.json) are rendered from actual exports. Cutaway hides are named and review-only; the complete scene is retained. This is not a game renderer, physical navigation, installed SDK, gameplay or phone-performance claim. The gallery is static and needs no account, build, CDN or server. Browser layout remains unclaimed.
