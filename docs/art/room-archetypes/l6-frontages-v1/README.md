# L6 frontage: first measured example

This checkpoint proposes two independent locations, TheQuietBooth and TheLostAndFound. Only the Quiet Booth is measured. Lost-and-Found remains a source/art proposal, with no second native profile or two-location reuse proof. The starting commit is `50ac37d5ecbb6245c0b94f1732a0782cbb6ad125`; all 298 earlier Artist paths remain byte-identical. [Open the offline review](index.html).

The original passages are at Twine commit `0f3451fc69956d68219d75f6c40928527c88e0ae`, `src/layer6-shambles.twee`: Quiet Booth lines 1125–1149 and Lost-and-Found lines 1055–1093. Exact selected v1 images, full passages, source exits and original QA records are linked in the review. Their physical identities are independent; Smith/Trinket/tavern details do not supply extra reuse locations.

Quiet Booth is a closed board/shutter face behind an open, shaded frontage. Its finite step is newly authored at 3.6 × 1.4m, with the top at **local h0** and 0.18m solid thickness. That thickness does not establish an exterior ground elevation or a step-down capability. The front and sides remain open; no floor extends into the unbuilt Midway. There is no modeled closed interior or back travel port.

The fixed standing body is 1.75m high with 0.25m radius. The separate guaranteed lane is a full 1 × 2.4m envelope, checked against all actual cloth, hem, posts, beam and shutter solids. The outer front plane is `y=-1.40`, outward `-y`; its named inward pad is at `y=-0.85`, a 0.55m setback. Its entire 1m square lies on the named centre support, backed by two actual step tiles. The full unmatched seam square lacks outside support and is not a standing landing. Assembly/native floor IDs remain null.

The authored cloth is 6mm thick vertically at the roof and horizontally at the hem; the lowest hem is 2.47m above the local step. These are proposed construction dimensions, not recovered image scale or a fabric-physics model. Dense curved cloth/hem source uses 36 across samples; production retains every third sample, with the four genuine depth-curve spans unchanged. Flat frame/step pieces are not subdivided for a quota. Source 8,772 → production 3,012 triangles (34.34%), with equal source/production bounds. Editable OBJ, UV/normal/index data, construction, skins and separate visual/query manifests are retained.

Five fixed-size component types instantiate within the first example: step tile, post, front beam, closed back panel and curved awning bay. Fifteen rigid module placements use one 81,408-byte geometry buffer, 64 primitive signatures / 256 accessor signatures and 251 expanded mesh nodes. The stored 768 primitive triangles expand to 3,012; raw unshared geometry would use 321,072 bytes. These narrow figures exclude scene/JSON/material/review/editable-source overhead and prove no phone performance benefit. This proves within-profile instancing only. The proposed 2.7m Lost-and-Found frontage could use three unchanged 0.9m step/awning bays and the same posts, while its open counter, deeper reservation, end treatment and shorter beam require their own measurement. Do not scale the Quiet beam or call the two whole forms interchangeable.

Four new painterly skins carry broad asymmetric neutral patches, faded timber, dusty step and oxblood canvas. Shallow shutter slats and long grain are paint, not cuts, handles or added topology. Original authored vector marks are reused with new palettes; no A3 pixels, private photographs or external artwork are sampled. Earlier skins remain fixed. Material/tiling and final human art approval are open.

The Quiet source's automatic entry fragment is preserved exactly: conditional `setup.passTime(setup.REST_TIME)` when `hp < maxhp`, followed by `hp=maxhp`. It is not implemented or recast as an optional rest. Its sole Midway return remains unmatched. Lost-and-Found retains its Till/Wheel exits, conditional keeper/loot text and fire-tree story; there is no supplied keeper, stock, rope, clue, loot or action. A proposed shared family does not create a direct Quiet/Lost-and-Found shortcut.

Headless checks preserve all 187 canonical entries, 245 dispositions, 15 aliases and 42 protected relations. They compare actual glTF/native vertices, normals, UVs, indices and conservative per-solid blockers, closed outward solids, finite flat supports, both-direction body/full-lane envelopes and four proper transformed frames. Eight Artist refusals cover overhead lane obstruction, closed back face, absent exterior support, excessive height, mirror/scale and real catalogue mutation. The public individual C6 boundary checks nine forms, six first-example local paths and five refusal cases. No private C6 helper or shared schema extension is used. New measurements are raw authored-candidate/null; fixed-producer normalization belongs to a separate external proof.

Rebuild from the full fixed repository:

```text
python -B tools/art/run.py tools/art/room-archetypes/l6_frontages/build_all.py
npm run check
npm test
```

In an exact Git-free archive, `python -B tools/art/room-archetypes/l6_frontages/verify_rebuild.py` refuses any tracked-byte drift. The compact portable review is not a full reproduction checkout. Export from a fixed commit with `python -B tools/art/run.py tools/art/room-archetypes/l6_frontages/bundle.py --commit FIXED_SHA --out output/art-review/NEW_NAME`.

The corrected export policy is retained: archive `core.autocrlf=false`, then compare every resource against raw fixed-tree blob bytes before extraction; record blob IDs and SHA256. Run `check_bundle_bytes.py` with the same arguments for independent object-ID / selector-hash checks under true/false process-local settings, identical ZIP bytes and EOL/binary mutation refusals. Old named outputs and repository config remain fixed.

The three glTF images and plan are offline authoring evidence, with camera/support and renderer hashes recorded. They do not establish installed SDK movement, source entry/rest, a connected campaign, game rendering or playability. Browser layout is unclaimed. No server or retained helper is needed. Personal work remains separate.
