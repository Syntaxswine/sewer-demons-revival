# A5 early room-form checkpoint

This is the complete source/art classification and **one empty measured LimeVault shell** for early review. It precedes the broader three-to-six-form kit. The 187 illustrated canonical entries include co-located approaches and encounters; they are not 187 independent physical rooms.

[Open the small art review](index.html) · [187-entry catalogue](catalogue.md) · [full evidence ledger](../../../art-source/room-archetypes/source-art-catalogue.json) · [C6-shaped design](../../../assets/room-archetypes/catalogue-v1.json)

The starting commit is `6c90c34231118021d0c411e1bac9e2a34e33011f`, followed by the Architect's two shared identity/port addenda and the accepted C6 schema component. The schema is the fixed `64bf7b604477cab02cc2fc391df6005d0a1998e5` payload, integrated by Architect as `a73728937b05481b62558c75ac212ebfc8f0792c`. No Coder implementation was edited.

## What is accounted for

- All 187 canonical entries, exactly nine realm profiles and seven form families.
- All 245 original passage dispositions: 187 places, 18 state variants, 18 endings, 21 system/actions and one widget.
- All 15 direct physical aliases with retained declarations and checked transitive roots. `TheVentMouth → TheNineVents → TheVentField` stays one assembly.
- 40 protected source/art relations, including terminal faces, return-side approaches, control ordering and co-locations. Choir/Stair and the separate Chapel/DeepWell are distinct source-backed pairs.
- The existing unresolved dynamic exits, retained separately without invented routes.

Each design-ledger entry separates original source constraints, selected A3 image/QA interpretation and proposed native measurement. The C6-shaped index has one `archetype` proposal, 15 `co-located` entries, three `protected-native` entries and 168 `requires-special` entries. Here the last status includes compatible forms not yet measured, not only inherently unique landmarks. Indenture's existing A2 counter co-location remains protected; no generalized A5 native instance replaces it.

## First measured form

`dry-masonry-vaulted-bay`, revision 1, proposes only **TheLimeVault**. Reference selection is A3 commit `99a453321b27103f3a2c590e74ccb62502a57869`, [TheLimeVault v1](../../../assets/illustrations/rooms/L3/TheLimeVault-v1.png), SHA256 `aa729398801ca52325215cd166ee030886f9197bb0c1778930943d738463be0a`.

Original text is commit `0f3451fc69956d68219d75f6c40928527c88e0ae`, `src/layer3-old-drains.twee`, lines 239–266. The [unchanged passage snapshot](../../../art-source/room-illustrations/source-passages/L3-TheLimeVault.twee) and exact source/image/record hashes are retained in the ledger. Source rest behavior remains original and is not replaced by a new action or an optional item.

All dimensions below are **new artist-authored proposals**. They were not measured from the picture.

| Feature | Native measurement |
| --- | --- |
| Local frame / origin | right-handed x,y,h metres; +y toward far door; finished floor centre at 0,0,0 |
| Clear floor interior | 4m wide × 6m long; three 2m bays |
| Vault | spring 2.20m; main inner crown 3.40m; structural ribs project inward 0.06m |
| Real doorway aperture | 1.60m wide × 2.40m high |
| Guaranteed query lane | 1.00m wide; 2.40m headroom at thresholds |
| Floor | five non-overlapping finite panels; surface h=0; thickness 0.15m |
| Outer collar mating planes | y=-4m RETURN; y=+4m FAR; floor collars begin at y=±2.8m |
| Inward approach anchors | y=-3.45m / +3.45m; 0.55m setback; full 1×1m square on named support |
| Standard body | height 1.75m; radius 0.25m; conservative square footprint |
| Allowed transforms | translation and quarter turns 0–3, determinant +1; no mirror or scale |

`port.return` proposes association with `TheLimeVault:exit:1 → TheChokedArch`. `port.far` proposes `TheLimeVault:exit:0 → TheDeadLetterDrain`. These associations do not execute story travel. Their semantic source lines are 263 and 262 respectively; trigger planes remain separate from geometric seams.

Each shell owns its entire finite collar to its outer plane. Two compatible collars butt without positive-volume overlap or cap deletion. A full lane square at the seam requires the **assembled support union** and an explicit shared physical-floor mapping. An unmated port has no outboard landing and cannot authorize crossing. Inward anchors are suitable authoring evidence for later binding, not a waiver of public SDK validation.

The shell is empty. Two side shelf zones and their item-reserved positional markers contain no items, shelf objects, sacks, bones, occupants, machines, loot, gate effects or new actions. Source-specific contents come later.

## Editable source and simplification

[Construction parameters](../../../art-source/room-archetypes/lime-vault.json) drive [the editable builder](../../../tools/art/room-archetypes/build_shell.py). Dense native mesh JSON/OBJ are kept in `art-source/room-archetypes/`; production native mesh JSON, OBJ, glTF/binary and textures are in `assets/room-archetypes/dry-masonry-vaulted-bay-v1/`.

The curved source has 72 arch samples; production retains every third, 24. Flat faces are not subdivided to improve the ratio. **6,228 source triangles → 2,196 production triangles, 35.26% retained**, close to the user's one-third target. Both retain floor dimensions, origin, extrema, collar seams and door apertures. The measured curve/chord deviation and vertex/bounds counts are in [complexity.json](../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/complexity.json).

Mortar, dry scumble and shallow lime detail are original painterly skins, supplied as editable SVG brush shapes, procedural source and three PNG materials. They use no A3 image pixels, supplied photographs or new ImageGen input. UVs and normals are exported. The explicit glTF conversion is `(x,h,-y)`, determinant +1, applied once. Coder owns any separate query-world translation.

Individual construction components are closed and outward-facing; the assembly is not a boolean-unioned fabrication solid. Proxy blockers are conservative per-component boxes, not one filled vault box. Only the actual five flat panel surfaces supply support. No floor spans a hole, water or empty exterior.

## Evidence and reproducibility

```text
python -B tools/art/run.py tools/art/room-archetypes/build_all.py
node tools/art/room-archetypes/check_c6.mjs
npm run check
npm test
```

Python requirements remain [tools/art/requirements.txt](../../../tools/art/requirements.txt): NumPy 2.3.5, Pillow 13.0.0. Node is already a project requirement. The rebuild needs the complete fixed source checkout; the small portable picture pack is a review artifact.

[Authoring check](../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/authoring-check.json) compares actual glTF positions, triangles, normals and UVs to native exports, checks individual closed components, finite triangle-backed support, continuous expanded-body/lane sweeps both ways, supported anchors and all four proper rotations. Ordinary-body checks use height1.75m/radius0.25m; the full declared lane independently uses height2.40m/radius0.50m, including approach-to-seam segments. Its two-copy self-mate is explicitly a geometry fixture, not two LimeVaults or source rewiring. Negative cases retain missing support, false support height, thin blockers, inadequate headroom, invalid aliases, mirror/scale, mismatched ports and the unsupported unmated seam, plus a ceiling above the body but below the declared lane height.

Source-backed guards also read the unchanged original SunkenStair/Chapel/DeepWell/Wheel snapshots and cross-check their actual directed catalogue exits. They refuse valid-ID conflations of Choir/Stair with Chapel/Well and refuse classifying the Wheel-of-fortune station as a vertical link. The Wheel remains a frontage/game-space site with its original Games/LostAndFound links and distinct source actions; no wheel item or gambling implementation is added.

[Public schema check](../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/c6-schema-check.json) imports only C6's published `validateRoomGeometry` and canonical helpers through the public package entry. It records reviewed C6 code hashes under the explicit `reviewed-c6-code-crlf-to-lf-v1` policy, the exact geometry byte hash and five public shape refusals. This code policy matches the fixed Git source under Windows checkout conversion; it never normalizes original Twine/media/prompt bytes. Full C6 library validation, campaign assembly and installed provider motion are separate gates; no private envelope helper is imported.

Generated catalogue identity uses the established `generated-catalogue-crlf-to-lf-v1` policy. Actual LF/CRLF inputs are accepted and a real canonical-ID mutation refuses. Original Twine, image, prompt and selected-record hashes remain exact bytes. A5-owned artifact directories declare `-text` locally so measured JSON/glTF/material identities survive Git checkout line-ending settings. The source catalogue's canonical semantic `catalogueDigest` is `b34435d16eba2b86e72f1a1f1254374429d81f23c6a6ef4d9e94222b03cecf42`, distinct from its LF byte SHA256 and from a design digest or future `libraryId`.

The [visual manifest](../../../assets/room-archetypes/dry-masonry-vaulted-bay-v1/visual-manifest.json) separately binds actual mesh/glTF/binary/UV/material bytes, every reachable glTF buffer/image, the query geometry hash and the selected original art/source IDs. The strict C6 geometry hash alone is a query-sidecar identity. A later library/renderer claiming exact visual reproduction must deliberately bind this complete visual handoff.

The [view provenance](view-provenance.json) names actual exported buffers and the cutaway's hidden mesh IDs. The complete glTF is unchanged by viewing. These are offline CPU art/geometry views, not runtime frames or phone-performance evidence. No helper or server is needed to open the pictures.

## Remaining scope

This early checkpoint has not demonstrated one measured form at multiple genuine source locations. GaugeHouse needs a flat roof/high slot/utility hatch; SumpVault needs a single-ended raised dry approach; PumpRoom needs larger industrial scale and a separate far-door basin. The next forms/variants should prove compatible reuse without forcing those differences into one box.

All proposed new routes remain unavailable until independently accepted and bound. No A2 geometry, A3 original, source effect, item/cast/rig, game runtime, camera, engine pin, package proof or publication setting is changed by the Artist's task files.
