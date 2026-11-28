# A4 — Hellmouth phone composition

Artist authoring handoff against assignment `04f3bbbf496866688fe5ea44c4eeb5c192e7db42`.
The [phone contract](../contracts/phone-playtest-v1.md) owns the runtime boundary.
**Recipe inspected; first five actual phone frames reviewed with a rear-lighting finding.** No renderer, camera/input
or playability acceptance follows from this document or the room illustrations.

## Load one accepted composition

Use [hellmouth-a2-layout-a.gltf](../../assets/rooms/hellmouth/hellmouth-a2-layout-a.gltf)
once. A1 is `5ca2cec37be46faf2aacde9bd4557094982454d4`; final A2 is
`ea68a3ea93f01449a15c028f5927c68b853bf56b`. Keep the original bytes, metre scale,
UVs, textures, materials and node transforms. The [A2 handoff](a2-handoff.md),
[correction recipe](../../art-source/hellmouth/a2/corrections.json) and
[native assembly boundary](../contracts/native-assembly-v1.md) retain authority.

Paths below are relative to `assets/rooms/hellmouth/`; hashes are SHA-256.
The seven asset hashes match `traversal-v1.json.sourceFiles` at this baseline.

| File | Exact identity |
| --- | --- |
| `hellmouth-production.gltf` | `e8917910e74534eed9c86f6ae078c8624534dce6746a6b5455fe1fcdca9f3797` |
| `hellmouth-production.bin` | `b2304d9fc9ca76dbd7adcf1fd5e4101e065d58a62e4f12afc536a2587571bda6` |
| `materials/painterly-atlas-v1.png` | `3b1d15587f3bd827f034cdc62f531b43418f4685351025eaf38dc351831defc6` |
| `materials/detail-skins.png` | `150de4c596a6ccf69d0b80b7b71c3880c8977b753c24f8ffd9c8034fa3b77c98` |
| `hellmouth-a2-correction.gltf` | `f3ca4a6da467f5342abbb8c0d6ac9104d38e1c29a11013c831c97142d80e5f8b` |
| `hellmouth-a2-correction.bin` | `c836846f9e9e280bea57db05eb81e087cd504c274bd3a1cd38c5540b12886cf9` |
| `hellmouth-a2-layout-a.gltf` | `dc4bd8de3238e52d377a7bbea306728d3ad34138d6e5df806fc123f9b5b10be2` |
| `traversal-v1.json` | `d5750d7f046d9cf6b3036dcaa114d81b86b15c54e6d3e8a4dfbbc9f4c0a013b8` |

The composed glTF resolves two buffers, `hellmouth-production.bin` (439,984 bytes)
and `hellmouth-a2-correction.bin` (10,904 bytes), and the two adjacent material
images above. Preserve these relative references when packaging.

| Fixed JSON node | Exported identity and required state |
| --- | --- |
| 0 | `hellmouth-a2-layout-a`, root; children1,2,3,4,5,6,7,333 |
| 1–7 | `inlet`, `jaw`, `throat`, `stairs`, `uvula`, `arrivals`, `collar`; retain each authored transform |
| 212 | `gullet-shadow-shell`: **no mesh binding**; `extras.a2Replacement = a2-gullet-clearance-shell` |
| 333 → 334 | Two nested nodes both named `a2-corrections`; one attached hierarchy, not two separate scene instances |
| 335–340 | `a2-primer-bone-cap.0` through `.5` |
| 341 | `a2-primer-name-band` |
| 342–347 | `a2-rear-endpoint-landing.0` through `.5` |
| 348 | `a2-gullet-clearance-shell`, mesh338; **one active replacement** |

The unused original gullet mesh declaration/buffer remains in the file. Its mere
presence in the resource table is not a draw. Traverse the selected scene graph:
338 active mesh primitives,13,310 triangles. Do not additionally instantiate the
independent A1 or correction scenes. Do not hide both correction wrapper nodes
because their names repeat. Node numbers refer to this exact JSON; preserve a
source association if a loader sanitises or disambiguates display names.

The painted `glyph`, `mural` and `ripple` materials use the detail skin and
`alphaMode: BLEND`; keep their shallow placement/alpha. The other materials use
the painterly atlas and their authored factors. Avoid opaque decal rectangles,
z-fighting, missing UVs or replacing the painterly skin with flat colours.

## Frame mapping once

The native sidecar is **art `{x,y,h}` metres**. The exporter has ALREADY converted
positions and module origins to glTF/Three **`(X,Y,Z)=(x,h,y)`**, and reversed
triangle winding for that permutation. See
[export_gltf](../../tools/art/build_hellmouth.py). No further axis swap, sign flip,
root rotation or scale is needed on a loaded glTF.

The Coder-owned immutable query translation is `+{x:8,y:8,h:4}`, yaw zero.
Use these equivalent presentation paths exactly once:

```text
art point A                 = (a.x, a.y, a.h)
confirmed query point Q    = (a.x+8, a.y+8, a.h+4)
Three world point          = (Q.x, Q.h, Q.y)
loaded native glTF offset  = Three(8, 4, 8), yaw0, scale(1,1,1)
```

The positive art-to-query translation is separate from the export's existing
axis convention. Do not add a customary -Z flip to make a default camera face
forward. Native +y is Three +Z; a camera looking inward along the throat looks
toward +Z. The local-right Arrivals label refers to authored native +x, not
initial screen-right. In the selected Three camera basis, looking toward +Z
makes screen-right native -x, so the +x Arrivals side initially projects left.
Turn the camera to inspect; do not reflect the scene to change this relationship.
Never apply the query translation to the already-translated camera/body a second time.

Camera uses **confirmed feet**, with eye1.60m above them and vertical FOV70deg.
This does not change the1.75m body,0.25m radius, square support footprint or
action reach origin. During stairs, use accepted route-progress height rather
than snapping to a floor or advancing the route from rendering.

| Authored standing/reference point | Native x,y,h | Three feet X,Y,Z | Eye Y |
| --- | --- | --- | --- |
| Primer standing point | -3.15,1.15,-0.10 | 4.85,3.90,9.15 | 5.50 |
| Stair top | -1.325,9.05,-0.10 | 6.675,3.90,17.05 | 5.50 |
| Turn left | -1.325,13.60,-1.35 | 6.675,2.65,21.60 | 4.25 |
| Turn right | 1.325,13.60,-1.35 | 9.325,2.65,21.60 | 4.25 |
| Lower landing | 1.325,9.05,-2.70 | 9.325,1.30,17.05 | 2.90 |
| Safe centre stop | 1.325,8.80,-2.70 | 9.325,1.30,16.80 | 2.90 |

These are comparison coordinates, not permission to bypass host pose validation.
The original unbuilt-Shambles point remains native(1.325,8.50,-2.70),
Three(9.325,1.30,16.50). Its safe-centre refusal adds no wall, floor or L6 scene.

## First-person light and readable landmarks

- Let the brick inlet opening and fused bone jaw establish the threshold.
  Keep dripstone teeth, worn lip and inward writing distinct; warm/coral colour
  alone never promises a route or safety.
- Use restrained neutral/cool fill with a soft warmer key/bounce to reveal the
  bone and coral skins. Preserve dark recesses while keeping the next tread,
  landing edge and close wall legible. Exact light intensities, exposure and fog
  need the selected renderer and actual phone frames; no numeric light calibration
  is asserted here.
- Give the inward primer's shallow dark marks readable light without an emissive
  glow or rewritten glyphs. A1 marks are invented unreadable script; learning is
  the host's source action. At the primer standing point the A2 contact is
  native(-3.3,0.604,2.16), Three(4.7,6.16,8.604). From the1.60m eye, centring it
  needs roughly49deg upward pitch. Keep the raised cap/name-band visible when
  looking up; do not move it to eye level. Camera eye is not the1.45m action origin.
- In local-right Arrivals distinguish `reckoning-counter.0..5`,
  `counter-ledge.0..5`, `open-ledger.0..5` and `ledger-same-register`.
  Preserve benches, sacks and the holding pen's existing open side; no new lock.
  Indenture stays a distinct story identity at this counter. This native prototype
  has no accepted Beadle character mesh/rig. The original prose and Beadle
  identity remain retained; conversation is unsupported in the selected C4
  profile. An illustration does not supply a runtime character or conversation.
- In the rear keep `uvula-stem`, `bell-sized-uvula`, both flights and corrected
  gullet distinct. Graze the stair noses/turn rather than washing them into one
  bright coral ramp. The middle landing and stairwell void must remain separable.
  Preserve the small lower landing; fog/darkness may not masquerade as added support.
- Initial near-clip proposal:0.03m, subject to Coder's public renderer profile and
  actual close-wall/primer frames. Reject seeing through walls or clipping away
  the close reading target. Keep eye/FOV/body fixed while assessing these issues.

At full-canvas390x844 and360x800 CSS pixels, FOV70deg vertical gives only about
35.9deg and35.0deg horizontal. Record the actual drawable aspect if chrome insets
the viewport. A close phone view need not fit the whole jaw at once: turn to
inspect. Avoid shrinking the kit or widening FOV merely to reproduce the art
contact sheet. UI owns thumb controls/story chrome; test landmark visibility with
that real chrome present, including its expanded paused story sheet.

The hub includes jaw/front throat/side approach. The y=2.10 art seam stays within
it; the rear story plane is y=6.65, Arrivals plane x=3.75. Lighting changes do not
create a door or source boundary at the art seam. Native narrative L5 is not a
physical floor elevation.

## Review the fixed runtime frames

Request the Coder's fixed commit/build, public renderer identity, asset hashes,
composition inventory, viewport/drawable size, confirmed native/query feet,
camera eye/yaw/pitch/FOV/near plane and reproducible action sequence. Review
captures from the actual app, with the actual phone UI, at both portrait sizes.
No ImageGen frame or offline art render can fill this gate.

| Capture | Artist checks |
| --- | --- |
| Jaw arrival and look toward local-right collar | One correctly oriented composition; brick/bone silhouette, painterly skin, Arrivals on the authored side; no mirrored writing |
| Inward primer from supported approach, before/after learning | Raised register and plaque are visible/readable when looking up; alpha is clean; same physical marks; host learning feedback separate |
| Arrivals counter and pen | Ledger/register, benches and existing open pen side are recognisable; no extra clerk rig or invented lock |
| Rear approach and first flight | Uvula distinct, exactly one corrected gullet visible, next tread and overhead enclosure readable |
| Mid-first-flight and turn in both directions | Eye follows confirmed feet, treads/landing/void agree, no doubled shell or visual floor through the hole |
| Return flight and lower landing in both directions | Same scale, lighting and height correspondence; no invented lower destination or wall |
| Paused mid-route save, restored continuation | Comparable pose/camera framing; no visual teleport or floor snap; actual restore/motion proof remains Coder-owned |
| Lower safe stop with refusal feedback | Safe y=8.80 body centre and original y=8.50 point retained; unsupported way is legible without a physical blocker |

Log each finding with frame path/hash, build, pose, view size and precise observed
defect. Separate composition/material findings from Coder movement or UI findings;
send shared conflicts to Architect. A still image does not prove sliding,
crossings, stair sweeps, input lifecycle or persistence.

## Authoring checks and current review state

At this handoff the seven linked asset hashes and sidecar hash were checked,
the composed root/suppression/replacement were inspected, and the retained
[inward inscription](review/03-inward-inscription.png) and
[A2 correction plate](review/a2-corrections.png) were visually reviewed as art
references. Repository check, all198 headless tests and document links pass.
No native source asset or sidecar was changed. No helper/server is retained.
The first five supplied C5 frames have now been reviewed below. Primer,
Arrivals, rear flight/turn, restore and safe-stop frame gates remain pending.


## First actual phone-frame review

Review subset supplied by Architect, runtime source
`dc1a3174713ef57fa13e120d62a5bd75174982d4`, deployed artifact
`2888d098140ca12c8ff87580b90ba984e1f10bea`.
The five original JPEGs are retained in the Architect's review output at
`output/phone-review/c5-dc1a3174/`; they are not new native source assets.
These are actual integrated app captures, not ImageGen concepts or the
preparation fixture.

| Capture | Image pixels | SHA-256 |
| --- | --- | --- |
| hellmouth-start-390.jpg | 390x844 | `06d32c352a956f88de7051aa271687d3d02d948967c8703378e8a278f71a515a` |
| story-390.jpg | 390x844 | `bd6c090e2c2e1721da06fc7b3394861cdb466352fd6fcea0a709064443a02c0a` |
| story-360.jpg | 360x800 | `f3c42c10d51fa59a2008b6acc675a497084cd5bea647bd0dffcc09bf44851b31` |
| settled-360.jpg | 360x800 | `a46d9f72669b55dbcc2775cda64df3bd3046cc473696658e9f623e6b4c9c9477` |
| look-360.jpg | 360x800 | `45027ef6bd57fa7adb4f4c89348113522ccaee3f322c363c2b466c403db637c8` |

Observed in these exact frames:

- `hellmouth-start-390`: nested throat arches, the hanging uvula and textured
  foreground floor read as one enclosed scene. Painterly colour variation is
  visible; the portrait camera crops the full opening as expected. The outer
  brick threshold, inward primer, Arrivals and individual rear stair treads
  are outside or unresolved in this view, so they are not accepted from it.
- `story-390` and `story-360`: the supplied original Hellmouth paragraph and
  Back to walking button fit and are readable without a clipped final line.
  The scene remains behind the expanded dark reading sheet. This is a static
  composition/readability observation, not an input, pause or accessibility proof.
- `settled-360`: the uvula and repeated arches remain recognizable with the
  checkpoint feedback and real phone chrome present. The lower controls cover
  parts of the foreground while a central approach is still visible.
- `look-360`: the changed framing makes the nearby arch/ceiling legible and
  moves the uvula left. It supplies no close primer, collar or stair view and
  does not independently prove the look gesture or a particular host pose.

**Lighting finding requiring a targeted rear-frame follow-up:** in
`hellmouth-start-390`, `settled-360` and `look-360`, the region behind/below
the uvula is nearly uniform black. The next tread, landing edge, enclosing
surface and open void cannot be distinguished there. This is not evidence of
a missing floor or wrong mesh. The foreground is already bright and strongly
warm; raising global exposure would not be my first choice. Preserve its
painterly variation and test restrained neutral/cool fill or a local rear graze
from the supported rear approach, first flight and turn in both directions.
Keep the recess dark while making actual tread noses and the support/void
boundary distinguishable. Renderer/light tuning belongs to Coder; native
geometry, floor heights, body and FOV stay fixed.

The fixed [camera source](https://github.com/Syntaxswine/sewer-demons-revival/blob/dc1a3174713ef57fa13e120d62a5bd75174982d4/apps/hellmouth-playtest/camera-math.mjs)
selects eye1.60m, vertical FOV70deg and near0.04m. The 0.03m value above remains
the earlier authoring proposal, not a demand to change the selected near plane
without close-wall evidence. The fixed
[renderer source](https://github.com/Syntaxswine/sewer-demons-revival/blob/dc1a3174713ef57fa13e120d62a5bd75174982d4/apps/hellmouth-playtest/renderer.mjs)
retains the single scene translation and already converted native frame.
The known camera basis explains the native-versus-screen-right distinction;
no mirrored root or extra axis conversion is requested.

Individual capture feet, yaw/pitch, drawable CSS rectangle and device pixel
ratio were not supplied with this subset. Image pixel dimensions above do not
prove physical-phone performance or CSS scale. The documented source defaults
and Architect's build evidence provide context; these static pictures alone
cannot verify the metre scale, sole active replacement, contact support,
source crossings, stairs, restore continuity or native motion.

Artist disposition: story-sheet presentation and visible texture/uvula are
readable in this subset; rear lighting needs the targeted follow-up. The full
frame checklist remains open for the missing primer, Arrivals, flights/turn,
mid-route restore and lower-stop evidence. No source asset, sidecar, renderer,
UI or camera implementation was changed for this review. Repository check,
all198 headless tests and the eight-hash/native-composition/document-link check
passed for this document update. No helper/server is retained.
