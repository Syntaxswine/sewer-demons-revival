# A4 — Hellmouth phone composition

Artist authoring handoff against assignment `04f3bbbf496866688fe5ea44c4eeb5c192e7db42`.
The [phone contract](../contracts/phone-playtest-v1.md) owns the runtime boundary.
**Reviewed phone views support a bounded prototype preview with finite neutral fill. Actual walking/look input now frames the counter/register and lower lip; full art/runtime completion remains separate.** No renderer, camera/input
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

Camera uses **confirmed feet**, with eye 1.60m above them and vertical FOV70deg.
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
The first C5 subset and the bounded C5.2 follow-up are reviewed below.
Paired lighting and 360px views are now covered in the phase-two review.
Counter/register and near lower-edge views are covered by the final follow-up.
Pen/bench, upward/turn and matched restore images remain further visual scope.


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


## Second fixed frame review — C5.2 phase one

The Architect supplied nine actual browser JPEGs in the fixed review packet
`output/phone-review/c52-6a485a7f/`, source
`6a485a7f3904c56c231a45b36063935e10439966`, production packet SHA-256
`65b3d7c7442b2224fccee262e40dd2c94f012001158c13defea4d2239d7cb832`.
All nine were visually inspected and independently matched to their supplied
inventory hashes, byte lengths and 390x844 image dimensions. `frames.json`, as first supplied,
bound eight to common-decoded replay metadata; the ninth, Arrivals story, has
the supplied actual keyboard-walk record. This review did not rebuild the
90-file browser package or repeat the Coder's public-SDK motion proof.

The eight canonical captures report drawable/viewport 390x844, DPR 1, eye 1.60m,
vertical FOV 70deg, near 0.04m, one Three(8,4,8) scene translation, 338 meshes,
349 nodes, zero drawn old-gullet meshes and one clearance-shell instance.
Their binding digest is
`0cdb4ca5b04f72fab4e0bf0f253bb9a3e740d791b525b5616ff88c5661060c58`.
The seven native asset hashes and sidecar hash also match the exact source
commit through Git objects. Per-frame draw/triangle counts are frustum-dependent;
they are not replacements for the full authored composition inventory above.

The fixed [camera](https://github.com/Syntaxswine/sewer-demons-revival/blob/6a485a7f3904c56c231a45b36063935e10439966/apps/hellmouth-playtest/camera-math.mjs)
and [renderer](https://github.com/Syntaxswine/sewer-demons-revival/blob/6a485a7f3904c56c231a45b36063935e10439966/apps/hellmouth-playtest/renderer.mjs)
were read through that fixed Git object. The renderer adds three finite-range
neutral fills without changing the original exposure/key/hemisphere values.
The phase-one packet had no matched fill-off/fill-on pair. The phase-two
pairs below extend the lighting assessment without changing these input images.

All following hashes refer to the original supplied JPEG bytes:

| Capture, all 390x844 | SHA-256 |
| --- | --- |
| arrivals-first-entry-390.jpg | `4434af61090f940795d8b0c40232ca78e0f5df33490d520db56bc27bb3464e68` |
| arrivals-story-390.jpg | `6d62dec56d60032a6a7a811a04a76a215615277e2242a43f4333508a9db3f958` |
| first-down-mid-route-390.jpg | `9809665f9c81171d0218f4cfa789775ae227d495cee5595c1085674c03b620c0` |
| lower-safe-stop-390.jpg | `59c1558d9332d2f236b2c49f7f41a03a2f9c778c4a1fd978386e35513c95f39c` |
| lower-safe-stop-inward-390.jpg | `be162cf949f1d9c4333b4e6d49e999e11d062b8a3c45d67b8aa99a35cedb7c5d` |
| primer-eligible-390.jpg | `989cae9d49c129c9fff04fe3cdc69f431a623ab0940b9724593585e7523b7378` |
| return-down-arrived-390.jpg | `0dd66663603058e3384cb0f1fee4afc10549d9a3af4077c2312d821f7f6f8b65` |
| return-down-mid-route-390.jpg | `5631d6744a582cc15f39cd6f6eb46d8a89aeac154c260f015b197e18e5625bbd` |
| top-landing-390.jpg | `5445edd8fbdec221f0fcd94e055d6ddb5e80f99607f4a154079b7cc49a1f0911` |

The field called `nativePose.position` in the supplied browser metadata is the
confirmed **SDK/query-world** position, already translated from authoring space.
For comparison only, art feet = reported feet minus (8,8,4). Do not apply another
translation to the runtime actor/camera. Positive yaw faces toward +query-x from
the +query-y reference; positive pitch looks upward.

| Capture | Revision | Reported SDK/query feet x,y,h | Yaw,pitch degrees | Floor / route |
| --- | --- | --- | --- | --- |
| top-landing | 97 | 6.675000, 17.050000, 3.900000 | 0.000, -32.062 | flat |
| first-down-mid-route | 100 | 6.675000, 18.216148, 3.850000 | 0.000, -39.606 | flat; stair.first +1, 1.20 m |
| arrivals-first-entry | 14 | 13.100000, 12.800000, 3.900000 | 90.000, -5.730 | flat |
| primer-eligible | 70 | 4.850000, 9.150000, 3.900000 | -164.638, 49.000 | flat |
| return-down-mid-route | 116 | 9.325000, 20.531327, 2.500000 | 180.000, -38.809 | stair-turn; stair.return +1, 1.20 m |
| return-down-arrived | 124 | 9.325000, 17.050000, 1.300000 | 180.000, -22.918 | stair-bottom |
| lower-safe-stop | 125 | 9.325000, 16.800010, 1.300000 | 180.000, -25.783 | stair-bottom |
| lower-safe-stop-inward | 125 | 9.325000, 16.800010, 1.300000 | 0.000, -34.377 | stair-bottom |

The two files named mid-route are each 1.20m along their positive-direction
route, about 21% of that route, rather than its mathematical halfway point.
Their reported route heights remain authoritative; do not snap them to the
nominal starting floor height. All eight were captured paused with QA controls
closed. The small Open QA button remains a QA overlay, not production chrome.

### What the current pictures establish

- At the supplied 32.062deg downward top view and 39.606deg downward first-flight
  view, the warm floor/flight outline, side step silhouettes, dark cut-out and
  landing are distinguishable. The forward upper region remains dark. The
  shared busy warm skin makes the individual tread noses less distinct than
  the outside staircase silhouette; this is bounded route/void legibility,
  not a claim of uniformly clear riser shading at every step or viewing angle.
- The return-flight view at 38.809deg down similarly separates the descending
  staircase outline and small far landing from the dark region around it.
  These are two descending flights, not opposite-direction views of each
  flight. The supplied ray investigation reported no mesh on central dark
  rays. These empty sightlines are consistent with looking above a descending
  flight or out of the open authored visual volume. Leave them dark. No extra
  floor, wall, destination, reflected root or lower ceiling is requested.
- `primer-eligible` shows the raised name band/cap and dark painted marks at
  the supplied 49deg upward pitch. The Trace the script action is visible.
  The phone crop does not need to fit all the writing at once. No obvious
  opaque decal rectangle is seen. This still does not demonstrate action
  eligibility, successful learning, unchanged marks after learning or alpha
  stability while moving.
- `arrivals-first-entry` shows mainly the wall, one counter end and a ledger
  sliver. It is insufficient to review the full counter/register, benches or
  open pen side. This is an end-on view, not evidence that those props moved
  or are missing. The visible unsupported work-bargain action remains honest;
  no Beadle rig or conversation is supplied by the story text.
- `arrivals-story` retains the full supplied Arrivals paragraph and Back to
  walking button without a clipped final line. Its record describes actual
  keyboard walking from the authentic initial replay: w 1100ms, then a 1800ms,
  ending at query (12.32,12.72,3.90), art (4.32,4.72,-0.10), yaw/pitch 0. The
  source text is readable; Open QA covers part of the secondary title. That
  known overlay and the old QA caption are Coder-owned QA corrections, not a
  production-story defect inferred here.
- The outward `return-down-arrived` and `lower-safe-stop` views show dark
  unsupported space and the explicit unavailable Shambles action. The
  inward view from the SAME safe-stop pose shows the skinned stairs instead.
  The outward black is not evidence of a missing lower landing. These frames
  do not yet show its near outward edge or an attempted-stop refusal receipt:
  their feedback reads Checkpoint continued, not a fresh refusal result.

### Two framing follow-ups with the existing kit

**Counter:** the authored ledger-register centre is approximately
art (8.50,4.20,1.295). At the already validated Arrivals entry feet
art (5.10,4.80,-0.10), eye at art h=1.50, centre it with yaw 100.008deg and pitch -3.398deg
instead of yaw 90deg. This changes only the viewing direction; it will still
be an end-on, shallow view of the page.

For a more useful front-of-counter picture, a proposed actual walk is
art (5.10,4.80,-0.10) -> (5.10,5.30,-0.10) -> (8.50,5.30,-0.10),
then yaw 180deg, pitch -10.557deg toward the same ledger. Final query feet would
be (16.50,13.30,3.90). These are authoring-space view/waypoint proposals on the
existing Arrivals slab, not an accepted new replay fixture or an SDK-certified
walk. Coder should take the actual host walk and record its accepted poses;
do not teleport a test body or move the counter. The whole broad counter may
remain cropped at the fixed portrait FOV. Use another turn/view for benches
and the pen's open side, rather than trying to fit every landmark in one frame.

**Lower edge:** art safe-stop y8.80001 is 0.28001m inside the conservative
support bound y8.52. The actual flat correction top `a2-rear-endpoint-landing.1`
extends another 0.02m to its visible edge y8.50, so the visible lip is 0.30001m
in front of the eye's vertical projection. Keep these support and visual bounds
distinct. With the eye 1.60m above it, that visual lip is about 79.380deg down;
the conservative support bound is about 80.073deg down. The current 25.783deg-down
view reaches only 60.783deg down at its lower image boundary, so neither near
edge is included. A proposed SAME-pose outward view at yaw 180deg, pitch -70deg
is inside the existing 75deg pitch limit and should put the visible lip around
image y522, leaving part clear of the lower controls. This is a geometric
framing prediction, not a new observed screenshot or lighting acceptance.
Preserve the safe body-centre stop, original y8.50 point, floor heights, body,
eye, FOV and missing destination. Add no wall or support.

### Bounded disposition and remaining gates

Current downward flight outlines, retained skinned surfaces, raised primer and
the source paragraph are readable at this 390px viewport. Counter/pen and the
near lower-edge framing still need the proposed actual follow-ups. At this phase-one checkpoint a matched same-pose fill-off/on pair and
current 360px frames were absent; phase two below supplies them. Upward travel and turn
views, primer before/after learning, and a matched mid-route save/restore/
continuation picture pair remain open for visual review. The Coder's reported
four-direction synthetic passes and moving-action range work are separate
runtime evidence; this document neither replaces nor waives that proof.

The review changes this document only. Native source, traversal data, geometry,
body, renderer, camera and UI are unchanged. Source checks, all 198 branch
tests, eight native hashes, composition identities and local document links
passed for this handoff. Original JPEGs and metadata remain in the supplied
review output; no copied game image or helper/server is retained by this update.


## C5.2 phase two — paired light and 360px review

The same source/production identity now has nine additional 360x800 JPEGs:
two matched original/fill pairs, primer before/after learning, the counter
entry, lower landing and production-restored Arrivals story. All were visually
inspected, measured and hashed; the earlier nine 390px originals remain
byte-identical. The supplied image inventory still lists those original nine;
the added image identities are recorded here. The phase-two review checks 15 relevant records, with seven 360px poses
in addition to the first eight. The preserved input was extended to 18 total
records as the final follow-up arrived; those three later views are reviewed below.
The two extra event/persistence pictures have their separate supplied records.

| Added capture, all 360x800 | SHA-256 |
| --- | --- |
| top-landing-original-360.jpg | `5a95483fbddf1ad846c6a43fc952aa3cdd8136064cb13a2f5e3a113f4e21d60e` |
| top-landing-fill-360.jpg | `0c36d6bd3cb47cda614215183b4c5c865e0ac3a7ccaac4f41baafbddc9ba5d79` |
| first-mid-original-360.jpg | `999faa61885e82e8f702c89f662093a2eed66d90cc5c4282b44403900535e93e` |
| first-mid-fill-360.jpg | `134daebd0bcbc116321961491ebdbd42f1ff2ddc9c29cf5ecb85069e04d532bc` |
| primer-eligible-360.jpg | `012545600198221197e60f4d1889ebac2d72e2423ba259435c55fce1be0b7f4e` |
| primer-learned-360.jpg | `ab29c479e03c1f87f83678b46c2a7718c31deee5776af42af4a19c738083cf3f` |
| arrivals-first-entry-360.jpg | `d93fa83810a0b7368aa78c04be27a4c680149c0e9edd6e7e0e4946617c493644` |
| lower-landing-360.jpg | `2c481231d95d6c4e974c27baee6e01609989f67d8021855401605c57aa1d9d07` |
| production-restored-arrivals-story-360.jpg | `96a9ebba0b10805196bdf4a58abdbcbdc27eb6077b4ae3d1ebcc41d66fa73390` |

**Paired-lighting verdict: prefer the finite neutral fill for this bounded
preview.** Both pairs keep the exact body pose, route, context, binding,
camera look/projection, drawable and resource set. In the first-mid pair the
request-completion list order differs; sorting those URI lists for comparison
leaves only rearFill/rearLights different. Exposure, key and hemisphere values
remain equal. Original JSON/JPEG bytes are preserved; this comparison does not
rewrite their identities.

At both top and first-flight views, fill lifts the already-present hanging/
side surfaces and the floor's value while retaining the painterly red/ivory
variation. The staircase outline stays readable at 360px as at 390px. It does
not create a visible surface in the dark empty region. In the same decoded
image rectangles, mean absolute RGB-code difference in the floor was about
8.72(top) and 10.87(first-mid), while a clear background rectangle was 0 in
both. These JPEG-code observations support the modest change seen by eye;
they are not calibrated light/contrast or phone-display measurements.
Individual tread noses are still less distinct than the outside silhouette.
Do not increase global exposure, flatten the paint, change FOV/scale or add
geometry to brighten the void.

The 360px primer pair shows the same raised band, dark marks and camera framing.
The first image offers Trace the script; the later image disables it with
You already know the Word. The supplied stationary activation record changes
r70 to 71 with unchanged pose/look/context. That is now useful visual feedback
for the once-only action while keeping the physical marks unchanged. It does
not resolve the separately retained moving-fixture test issue or certify
alpha behaviour during motion.

The 360px counter preset repeats the 390px end-on wall/counter-end/ledger-sliver
composition. Use the actual-walk/turn proposals above for a useful front view;
there is no prop or scale correction. The 360px lower-landing picture likewise
keeps its unsupported outward view dark. The separate actual outward-W record
at safe-stop r125 preserves pose/revision and reports the unconnected passage,
which supplies the refusal feedback missing from the earlier static subset.
It does not replace the proposed steep-down picture of the near physical lip.

The production-restored Arrivals story at 360px has its complete heading,
original paragraph and Back to walking button readable without clipping or
the QA overlay. The supplied before/reload accessibility records name the
Arrivals and show saved/continued story feedback after the cold reload/load.
This is visible persistence/presentation evidence, not an exact whole-save
inspector or a new native persistence proof by Artist.

The separate manual mid-route record preserves r100, look and the pending
route exactly across QA-memory save/load. The Coder's four actual completed
flight records and synthetic checks are runtime evidence, not newly observed
upward/turn frames. A matched screenshot pair for restore/continuation and
upward/turn views remain useful visual follow-ups. Physical multitouch, device
FPS and full campaign behaviour are outside this review.

Artist disposition: the current filled lighting/material presentation is not
an art blocker to the bounded preview. Retain it with the authored geometry,
body, eye and camera profile fixed. Counter/pen and the near lower-edge view
remain explicitly unaccepted framing items; use the existing-space proposals
instead of moving assets. Overall preview/runtime acceptance remains with
Architect, including the pending moving-action DOM rerun. This update changes
the same art document only, with no geometry, camera, renderer, UI or source
asset edits. The phase-two findings are extended by the final follow-up below.
No retained helper or server.


## C5.2 final framing follow-up

The final four 390x844 JPEGs use corrected test source
`83890135984b5a21cd0fdda186453f130e7691d2`. The per-frame metadata retains the
same production packet SHA-256 above; native assets, camera and renderer also
match 6a485a7f byte-for-byte through ten fixed Git-object comparisons. The
corrected QA packet is
`047cdcc89ab535c55f6dc3dae50b65c49f212bd8259d5df1bbd4f0f9b9b6c399`.
`frames.json` now binds 18 poses; this C5.2 review has inspected 22 JPEGs in total.
The original 18 remain byte-identical. The added identities are:

| Added capture, all 390x844 | SHA-256 |
| --- | --- |
| counter-native-walk-look-390.jpg | `f0519570cc3103ec6a14e968cabcfc59efa600f9a80be7175359847802446c94` |
| counter-native-down-look-390.jpg | `fa0d284793d9493e94a51ad7a71ef90101dbba746263b3a91904f9a007b54106` |
| lower-stop-native-down-look-390.jpg | `16fbeae7f1f7ab2dbe6cf3f8c46f12e7feac9df9942b0a8fc84a5d5a31612a24` |
| story-clear-qa-launcher-390.jpg | `cc930c0bb9a334980103bfa1982a661ddb1af858bd6becbb21a4d52756e059ed` |

The actual keyboard approach from accepted Arrivals r14 used D 210ms then
W 1400ms. It ended at r31, query (16.46,13.52,3.90),
art (8.46,5.52,-0.10), with idle flat-floor footing. The two counter pictures
share those feet and yaw 178.350deg; native look changed pitch from -2.636deg
to -8.824deg. In the closer downward view the ledger/register is centred,
raised above the ledge and recognisable as a marked painterly surface. It is
now a useful counter detail rather than the earlier end sliver. The shallow
accepted book prototype is not a page-turn animation or a new Beadle rig.
The QA launcher partly overlaps its left area; the central surface remains
visible. No prop, actor scale, camera eye/FOV or source asset was moved for
this framing. Counter/register framing is accepted for the bounded prototype;
the pen's open side and benches have not gained a new view by this turn.

The lower-stop follow-up keeps the SAME r125 pose,
query (9.325,16.80001,1.30), art (1.325,8.80001,-2.70), yaw 180deg.
The actual look pitch is -69.958deg. The red landing lip now crosses the image
near y522: left of the action cards it clearly separates the skinned support
from black unsupported space. This agrees with the source-mesh framing
prediction and resolves the near-edge visual question. It does not move the
safe body centre, identify the conservative support inset as a physical wall,
or supply a destination beyond y8.50. No native correction is requested for this view.

The 390px clear-story capture shows the complete Throat heading, original
paragraph and Back to walking button, with the test launcher hidden. Together
with the restored production Arrivals story at 360px, this resolves the earlier
QA-overlay title obstruction in the supplied views. UI/input acceptance remains
with its owner.

The supplied final browser record reports corrected moving-action 3/3 at both
360 and 390px; the known invalid fixture is retained separately. These are
Coder-owned actual-browser results, not a new motion rerun by Artist. A JPEG
cannot certify physical multitouch, device FPS, all native-body behaviour,
full art completion or the remaining campaign.

**Final bounded Artist verdict:** use the finite neutral fill and current
authored composition for the prototype preview. The reviewed downward flights,
primer, counter/register, lower lip and source story sheets are legible at
their supplied supported poses. No native geometry, scale, body, camera or
skin revision is requested. Pen/bench coverage, upward/turn and matched
restore/continuation images remain further visual review, rather than claims
made from these frames. Overall preview release and runtime gates stay with
Architect. This handoff changes only the art document. Required branch tests and
native/hash/scene/link checks passed; no retained helper
or server.
