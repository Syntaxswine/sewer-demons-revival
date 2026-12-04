# Reusable repair of selected mesh seams

Status: Artist and Coder consultations received and combined into the
[implementation work orders](../contracts/mesh-seam-fill-v1.md). Starting
project commit: `99c2df969f8778b286dda318f3ce7c731b682eb3`.

## The requested result

The user marked the narrow triangular slits in the upper-left and foreground-right
closed sacks in the [native room entry view](../art/room-archetypes/lime-vault-native-kit-v1/visual-v2/views/kit-entry-old-rig.png).
Repair those accidental openings. The deliberately open sacks in the
[cloth closeup](../art/room-archetypes/lime-vault-native-kit-v1/visual-v2/views/kit-weighted-cloth.png)
are approved and must remain unchanged. A reused prototype may account for both
marked examples; establish that from actual instance/component provenance.

The desired contribution is a reusable authoring tool, demonstrated on the real
defect and an independent non-bag example. A bag-specific redraw alone does not
meet the request. The user permits small point movements when they help a fill;
this is an explicit edit budget, not permission to flatten the whole bag.

Architect inspection of `weighted-closed.production.json` finds 2,354 vertices
and 4,226 triangles. Following the generator's four side-panel corner chains,
then measuring their float32-decoded positions, gives maximum separations of
0.049492960118104445 to 0.049492981189612935 m. Both ends of each paired chain
coincide exactly in that representation. This supports testing an added curved
strip with zero movement first. It does not justify pulling vertices across the
roughly 49.5 mm opening or infer a general repair from proximity. Artist must
confirm the actual instance/primitive mapping and selected boundary orientation.

## Proposed operation

1. Inspect an immutable indexed mesh and explicit selected boundary chains or a
   closed boundary loop. Record input identity, units, topology, attributes and
   protected openings. Report ambiguity before constructing a candidate.
2. Plan a fill without moving existing vertices first. Distinguish bridging two
   corresponding seam chains from capping one simple loop. A thin slit need not
   become a flat cap if a strip can preserve its existing shape.
3. Optionally plan bounded local nudges on explicitly unlocked vertices. Show
   each old/new coordinate and displacement, the largest displacement and why it
   was needed. Keep locked points, the remainder of the mesh and existing UV
   islands fixed. Reject a request that cannot fit its declared budget.
4. Validate the candidate and return an explicit patch. Application rechecks its
   input/selection so a stale plan cannot modify another mesh. Failure leaves
   the caller's input and last accepted output intact. Reversal restores the
   exact prior data; do not rely on subtracting floating-point deltas.
5. Export a separate candidate asset/version with a report. Preserve accepted
   meshes, manifests, native definitions and workshop locks until a reviewed
   adoption explicitly selects a new version.

Keep geometric connectivity distinct from render vertices duplicated for UV,
normal or material boundaries. An explicit correspondence can identify a seam;
proximity alone must not weld unrelated cloth layers. New faces need real UVs,
consistent winding and an explicit material/normal treatment. Double-sided
shading or an opaque overlapping plate does not establish a repaired opening.

Prefer one engine-independent CPU kernel with a deterministic JSON CLI that the
Artist's Python pipeline can invoke. Keep filesystem, renderer and Nautilus
adapters outside that kernel. Coder should recommend the smallest useful
cap/bridge and attribute contract before it becomes a shared interface.

## Review evidence

- Artist identifies the marked bag's actual component, primitive and boundary
  selection; classifies deliberate tears separately; and supplies the desired
  silhouette, crease/contact locks and a justified movement limit.
- Coder proposes the kernel/API, topology and predicate strategy, work limits,
  attribute handling, dependencies/notices and an independent validation method.
- Show the real bag before/after in identical camera/light, plus neutral clay,
  wireframe and a close view through the former slit. Check decoded exported
  coordinates, not just the procedural source. Preserve intentional mouths.
- Demonstrate a second shape without bag-specific coordinate rules. Exercise
  concavity, paired thin seams, limited nonplanarity, locks, zero-budget fill,
  excessive nudges, bad/self-intersecting topology, stale plans and repeated
  deterministic application. Include export-rounding failures where relevant.
- Measure moved vertices, maximum displacement, added faces/bytes, processing
  time on named inputs and refusal behavior. Do not infer runtime RAM/FPS gains.
- Recheck affected bounds, real base contacts and populated clearance if a
  candidate changes them. A visual repair creates no floor or travel authority.

## Ownership and subsequent handoff

Architect combines both consultations into separate bounded work orders. Coder
owns the generic kernel/CLI/tests. Artist owns the selected real fixtures,
integration into a new candidate asset and visual assessment. Each works from
fixed Git commits in its own branch/worktree, without a sibling runtime import.

No engine source, dependency pin, old asset, catalogue, workshop save, gameplay
or publication change is part of this proposal. After implementation, Architect
reviews actual output and independent checks. The user explicitly authorizes
sending a satisfactory reviewed contribution to the Nautilus Architect for
separately owned engine intake; that is conditional on a good result.

## Consultation and Architect decisions

Coder independently traced a 24-file fixed-Git selection and agrees with a
zero-nudge paired-rim stitch. Each production corner has two 17-point chains;
the dense source has 29-point chains. Source-f64 and decoded-float32 measurements
are retained separately. The hardened bag is already closed; its raw boundary
count is zero. Coder recommends one CPU JavaScript ES module plus a JSON CLI,
with Python Fraction arithmetic used only as an independent test oracle. This
has a direct JS reuse path and avoids maintaining two repair kernels; no
JS-versus-Python timing advantage has been measured.

The proposed first stitch requires an explicit equal-count correspondence,
deterministic cell diagonals, and explicit aliases for exact coincident selected
endpoints. It adds real faces without collapsing the slit. A separate cap mode
can handle a simple concave near-planar loop. Unequal automatic matching,
arbitrary nonplanar hole filling and automatic repair of every boundary are
outside this first scope. Existing unrelated seams/overlaps remain reported
limitations rather than a global watertightness claim.

Architect agrees with this split and with independent intersection validation
of new or changed faces against the surrounding originals. Exact decisions are
needed near degeneracy, where rounded determinant signs can be wrong; see
[Shewchuk's robust predicates](https://www.cs.cmu.edu/~quake/robust.html).
Topology alone does not exclude geometric self-intersections, which are checked
separately in the [CGAL polygon mesh manual](https://doc.cgal.org/latest/Polygon_mesh_processing/index.html#title2).
These are technical references, not selected dependencies or copied code.

The tool should have its own explicit data/work limits, preserve all existing
game/engine limits, and refuse before partially emitting a result. Coder's
initial 16 MiB suggestion is a proposal, not an adopted budget. Start with a
bounded 8,000,000-byte JSON input/output target for selected meshes and measure
the real fixtures before settling the remaining work limits. License selection
and publication remain separate from the original-code/provenance record.

Artist independently identifies the marked foreground-right slit as
`load2/C30` and the upper-left slit as `load50/C01`. Both use the unchanged
`weighted-closed-finish-0.gltf`, mesh 0 / primitive 0 / POSITION accessor 0.
Its four side corners are the defect class; the remaining render boundaries
include UV seams and an intentional folded overlay. Blindly filling all seven
raw boundary components would damage the asset.

Artist measures about 14.8 mm deviation from a best-fit plane, reinforcing the
choice of a curved strip rather than a projected cap. Artist recommends a
55 mm maximum bridge span for this asset, zero movement, explicit geometric
endpoint aliases, and preservation of all existing attribute values. Optional
5 mm nudges can be tested separately; that is a movement ceiling, not permission
to collapse this roughly 49.5 mm slit. Architect adopts the zero-move real-bag
repair, the separate 55 mm span guard, and a distinct locked/limited-nudge
non-bag demonstration.

Both builders propose a genuinely separate bent sheet-metal duct or panel
split for reuse, with intentionally open ends protected. Two instances of one
bag are not two reuse fixtures. Artist's visual gate is a closed slit without
new spikes, intersections or stretched texture stripes, preserving the folds,
silhouette, contact and deliberate burst mouth in matching clay/wireframe/lit
views. Architect adopts these as acceptance criteria, alongside numerical
validation of the exported result and unchanged original resources.

The preferred option is an additive strip: it preserves the measured cloth
shape and source appearance, avoids the at-least-24.747 mm per-side displacement
needed for midpoint welding, and has a small measurable added-face cost. Those
are geometric and appearance reasons; CPU, encoded bytes and final visual
quality must still be measured on the actual implementation.
