# Selected mesh seam fill: Coder and Artist work orders

The user requests a reusable fill tool, permits small controlled point nudges,
and authorizes offering a satisfactory reviewed result to Nautilus. The user's
marked targets are only the narrow slits in otherwise closed bags. Deliberate
burst mouths and the approved first closeup are protected. The
[proposal and combined consultations](../proposals/mesh-seam-fill-v1.md) record
the alternatives and preferred approach.

Both builders start a fresh branch/worktree at the exact published Architect
brief commit supplied in their assignment. The prior accepted head is
`99c2df969f8778b286dda318f3ce7c731b682eb3`; accepted art producer is
`a2ead7cb6462c302731e15ca5e763fb390b16932`. Consume only fixed Git selections,
never a sibling checkout or moving runtime. Send concrete early checkpoints;
continue independent work within this scope while review proceeds. Raise an
actual shared-interface conflict before changing the agreed meaning.

## Coder order: reusable geometry kernel and CLI

Coder is accountable for new `packages/mesh-repair/`, `tools/mesh-repair/`,
`tests/mesh-repair/` and `docs/mesh-repair/`. Root `package.json` may gain only
the necessary additive optional export/whitelist/test command and meaningful
ordinary-test inclusion. No existing engine/workshop/art/provider path changes.

Implement one original CPU JavaScript ES-module geometry kernel and a Node JSON
stdin/stdout CLI callable from Python. Keep IO, hashing and environment adapters
outside geometry routines so reuse does not require a renderer or a second
kernel. Do not depend on an engine private module, Three, DOM, Blender or a live
worker. Concrete inspect/plan/apply types, documented refusal codes and one
complete runnable non-game consumer belong in the first checkpoint. If type
declarations are supplied, compile a representative consumer or state the
unchecked limitation explicitly.

The complete first scope has two explicit operations:

- Stitch two selected equal-count chains with declared correspondence and
  winding. Preserve their existing 3D shape, choose deterministic cell diagonals
  and handle explicitly aliased coincident endpoints without degenerate faces.
  Do not guess unequal sampling or automatically weld nearby vertices.
- Cap one selected simple concave loop with a declared planarity/warp policy.
  Use deterministic triangulation, followed by independent geometric validation.
  Multiple holes, arbitrary nonplanar filling and automatic all-hole repair are
  outside this scope. A cap is not the repair chosen for the bag seams.

Default movement is zero. Allow explicit target positions or an explicitly
requested bounded local nudge proposal on selected unlocked points. The pilot
profile permits at most 0.005 m Euclidean movement per point; callers may lower
that ceiling. Record each exact before/after value, moved-point count, squared
distance and measured maximum displacement. Locks and the limit must be checked
on the actual constructed output. No global smoothing, silent projection,
nearest-point welding or optimizer that raises its own budget. The real bag
must pass with movement zero; demonstrate the nudge feature separately.

Geometric position identity and render-corner UV/normal/material identity are
distinct. Preserve existing vertices, triangles and attribute elements, apart
from explicitly approved nudges; append real patch faces/corners with an
explicit attribute policy. Selected endpoint aliases require exact coincidence.
Preserve sharp/shading and UV boundaries rather than recomputing all normals.
Refuse unsupported skin/morph channels or incomplete attribute policies.

Validate selected topology, orientation, degeneracy, new/changed-face
self-intersections and intersections with surrounding originals, including
coplanar overlap. Permit only declared shared incidence. Preserve and report
unrelated pre-existing boundaries/overlaps; do not claim the entire original
mesh is manifold or watertight. Use robust sign decisions for finite input
coordinates and revalidate rounded constructions. An arbitrary epsilon must not
turn an intersection, positive opening or excessive movement into acceptance.

Plans bind the complete actual input/selection/policy. Apply refuses stale or
altered plans and never mutates the caller's input. A repeated plan on the same
fresh input is deterministic; reapplying it to an already changed mesh must not
append a duplicate repair. Return a patch and a complete candidate/report with
an exact restoration route. Failures emit no partial success or stale report.
CLI stdout avoids implicit overwrite/alias behavior; any file-writing wrapper
needs explicit ownership and atomic failure preservation.

Start with an 8,000,000-byte JSON input/output boundary, 100,000 original faces,
256 selected boundary vertices, 512 added faces and 1,000,000 exact intersection
tests, plus explicit predicate-bit/work bounds. Charge before expensive work or
output; calibrate on the selected dense and production meshes. These are tool
limits, not changes to an engine or game budget. Report any concrete inability
to fit instead of silently expanding them.

Use independent Python Fraction tests for predicate/area/incidence checks on
small fixtures, not a second repair implementation. Cover the real 17/29-sample
seams; a differently sampled non-bag split; concave caps; zero movement;
successful limited nudges; locked and over-limit refusals; wrong winding,
nonmanifold/self-intersecting/crossing selections; float32 collapse after export;
stale/tampered plans; work/data limits; deterministic replay; exact preservation
on refusal and restoration. Sampled rays alone do not prove patch closure.

Early deliverable: concrete API/CLI plus a real C30 stitch dry run and small
independent cases. Complete deliverable: fixed full commit, documentation,
tests, portable outside-ancestry consumer and measured processing/file/face
costs for the actual bag and non-bag example. Runtime dependencies should be
absent if practical. Record original code and any dependency notices; a new
license/publication decision is not assigned. Run source/regular/relevant
focused checks. Installed Nautilus tests are required only if an existing
installed binding/proof closure changes, which is not intended here.

## Artist order: selected fixtures and actual visual application

Artist is accountable for new task files only under:

- `art-source/room-archetypes/mesh-seam-fill-v1/`
- `assets/room-archetypes/mesh-seam-fill-v1/`
- `tools/art/room-archetypes/mesh-seam-fill-v1/`
- `docs/art/room-archetypes/mesh-seam-fill-v1/`

First supply a small fixed fixture/selection packet without changing accepted
geometry. Identify selected source/decoded streams, endpoint aliases, protected
geometry, attribute policy and contact/silhouette locks. Coordinate the JSON
contract with Coder through Architect; do not build another repair kernel.

Exact real target is
`assets/room-archetypes/lime-vault-native-kit-v1/visual-v2/components/weighted-closed-finish-0.gltf`,
mesh 0 / primitive 0 / POSITION accessor 0, material `lime-kit:sack-cloth`.
The original buffer SHA256 is
`a9faf6e3946c40a3eddbd327e780840c3b43b5b40c6875f7408462ed7ab60a61`.
The production mesh has 2,354 vertices and 4,226 triangles. With j=0..16 the
explicit side-chain pairs are:

| Seam | First chain | Second chain |
| --- | --- | --- |
| C01 | 449 + 25j | 850 + 25j |
| C12 | 874 + 25j | 1275 + 25j |
| C23 | 1299 + 25j | 1700 + 25j |
| C30 | 1724 + 25j | 425 + 25j |

Verify these selections against actual immutable streams and orientation before
use. The marked foreground slit is `load2/C30`; upper-left is `load50/C01`.
Start with C30, then explicitly select all four accidental corner seams of this
same closed-bag prototype. They are not four independent reuse examples.
Preserve every other boundary, including the folded overlay. Use a 0.055 m
maximum bridge span for this asset and zero movement. Dense-source selections
must be measured separately, not inferred by reusing production indices.

The weighted-burst hero cloth/fill, intentional mouths, empty rags, hardened
bag, shelf, floor, materials, source text/actions and all original resource
files stay byte-exact. A new candidate can reuse those fixed resources. Do not
replace an old manifest/definition/version/save or named review pack. No global
normal repair, opaque cover plate, double-sided-material workaround, texture
painting or camera change may substitute for actual seam closure.

For the second reuse case author a small bent sheet-metal duct/panel with a
longitudinal split, different sampling and protected open ends. No game source
identity, floor or doorway is implied. Demonstrate the generic stitch and a
separate successful limited-nudge case; retain zero-budget/lock/over-limit
controls. Concave cap testing remains a separate Coder example.

After Architect supplies a fixed reviewed Coder commit, consume it deliberately
from Git in a new candidate stage. Python may invoke the actual CLI; no copied
bag-specific filler or sibling dependency. Give the repaired component a new
candidate identity/version and retain original input/patch/policy/tool hashes.
Decode the actual exported float32 glTF and verify selected seam closure,
winding, patch intersections and unchanged existing attribute elements. Show
that other deliberate boundaries remain open. Recheck exact bounds, ground/
shelf contacts and affected body/full-lane clearance; inherited clearance alone
does not certify new geometry.

Deliver same-camera/light before/after views for the user's room entry, plus
clay, wireframe and textured closeups of both marked examples and the non-bag
fixture. The slit should close without changing weighted folds/silhouette or
grounded contacts, making spikes, exposing a new crossing, or stretching the
texture into a stripe. Keep the approved intentional burst mouth visibly and
byte-verifiably unchanged. No image retouch or hidden render-only repair.

Report actual added triangles/corners/bytes, all moved points, maximum movement,
tool timing on named hardware/input and limits. Separate measurements from
unmeasured memory/FPS benefits. Preserve editable inputs, exact rebuild commands,
negative controls and a small portable review closure. Run source/regular/art
checks and affected actual views; any changed installed binding requires its
normal exact-archive gate. Retire finite render/proof helpers and verify ports.

## Architect review and conditional Nautilus offer

Architect reviews both fixed commits and integrates only deliberately selected
full commits. Return reproducible defects to the accountable builder. The
acceptance gate is actual repair of the marked slits, preserved approved open
mouths, independent reuse/nudge evidence, bounded deterministic geometry and
unchanged prior resources/authoring contracts. Source, collision, support,
gameplay and arbitrary edited scenes gain no authority from a visual patch.

The user has authorized a conditional offer to the Nautilus Architect. If the
tool and actual output satisfy this gate, send the fixed reusable code, small
demonstrations, measurements, notices and explicit limitations for separately
owned engine intake. Do not edit the engine checkout, change consumer pins,
register it in the shared editor, publish, or fold in unrelated workshop work.
