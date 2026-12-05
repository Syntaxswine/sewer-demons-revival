# Selected mesh repair

This is an original, optional authoring tool. It uses no Nautilus, renderer,
Three, DOM or live worker. Geometry and exact-predicate modules contain no IO
or hashing. The Node data/hash adapter and JSON CLI are separate. No new license
has been selected; the dependency/original-code note is in
[NOTICE](../../packages/mesh-repair/NOTICE.md).

The historical first checkpoint is a numerical C30 dry run; its original scope
flags stay exact. The separate full numerical packet adds all selected seams,
dense and production carriers, an independent duct, adversarial checks and
rounded-construction evidence. Actual exported asset/appearance acceptance
remains an Artist/Architect gate. The tool creates no collision, support, game
or engine authority.

## Public API and data

Import `sewer-demons-revival/mesh-repair`. `inspectMesh(mesh)` lists raw boundary
halfedges and exact coincident-position candidates. `planRepair(mesh,request)`
builds a detached, immutable plan. `applyRepair(mesh,plan)` rechecks the complete
input, request, policy and reconstruction. `restoreRepair(result)` reconstructs
the exact old pools/values and replays the plan; it never subtracts floating
point deltas. `validateRepairResult(result,expectedInputId?)` checks a complete
result and optional external input pin. Data/context validation does not prove
where a mesh came from. `decodeRepairValue` is bounded plain-data decoding,
not semantic result validation.

A mesh has `schemaVersion:1`, `id`, `units:'m'`, and separate `positions`,
`normals`, `uvs`, `corners` and `triangles` pools. A render corner is
`{position,normal,uv}`; a triangle is `{corners:[i,j,k],material}`. Indices refer
to the appropriate pool. All old pool elements and triangles survive; approved
nudges alone may change selected positions. New patch corners/UVs/flat normals
are appended. Unsupported channels refuse rather than disappear.

A stitch request declares equal-length `selection.a`/`b` position-index arrays,
`winding:'a-forward'|'b-forward'`, and `endpoints:{start,end}` with each value
`'shared'|'open'`. An a-forward patch traverses A in array order and B backwards;
its edges must oppose the existing boundary. Open end rungs remain boundaries.
A cap declares one simple `selection.loop`, `loop-forward|loop-reverse`, and a
plane `{points:[i,j,k],maxWarpM}` using three noncollinear loop positions. Cap
triangulation does not flatten the original 3D boundary. Unequal correspondence
and multiple holes refuse. The cap requires a simple projection within the
caller's declared warp; it is not a general nonplanar filling solver.

Every request also supplies `aliases`, `lockedPositions`,
`nudges:{maxDistanceM,targets:[{position,point}]}`, `attributes`, and
`guards:{maxBridgeSpanM}` (`null` disables the span guard). Alias groups name
EXACT coincident positions at selected endpoints (or selected cap vertices),
including required surrounding copies. Their representative is the smallest
selected index in the group. They do not merge or edit original render corners.
Coincidence inspection never authorizes an alias automatically.

The explicit attribute policy is `{material,uvByPosition,normal}`. UV records are
`[position,[u,v]]` for every patch position representative. New normals either
use `{kind:'flat'}` or `{kind:'from-corners',byPosition:[[position,corner]]}`.
Existing UVs, normals and material/shading boundaries are not recomputed.
The C30 dry-run chart is test-only; Artist owns its actual visual chart.

Default movement in examples is zero. Explicit targets may move selected,
unlocked points by at most the caller limit, whose ceiling is 0.005 m. Locks,
exact squared distance and constructed output are checked; all old/new values
and exact rational squared distances are retained. The displayed Euclidean
maximum is a floating point measurement; the squared comparison is exact.

The readonly declarations are supplied in `index.d.mts`. A focused TypeScript
5.9.3 strict NodeNext/ES2023 public-entry proof checks the error constructor,
readonly metadata/shape controls and the inspect/plan/apply/restore type flow.
This is a development check, not compiler coverage of every declared operation.
Use `node tools/mesh-repair/prove-types.mjs --typescript-archive <typescript-5.9.3.tgz>
--game-archive <game.tgz>` with a raw-Git game archive from the full/FIRST proof.
The tool checks the pinned official compiler archive's SHA-256 and registry
integrity, installs it only in a disposable offline development consumer, and
retains diagnostics, payload hashes and cleanup records under `tmp/`. No
compiler dependency is added to the game package. `--expect-before` retains
the original TS2554 control when given the unchanged pre-fix game archive.

## CLI and complete consumer

The CLI reads one bounded JSON document from stdin and writes exactly one full
JSON response. It writes no files. Its envelope is one of:

~~~json
{"operation":"plan","mesh":{},"request":{}}
~~~

Replace the two illustrative empty objects with the concrete mesh/request above.
Other operations are `inspect` (mesh/options), `apply` (mesh/plan), `restore`
and `validate` (result/optional expectedInputId). Success is `{ok:true,value}`;
failure is `{ok:false,error:{code,path,detail}}` with exit status 1 and no partial
candidate. Run `node tools/mesh-repair/cli.mjs`.

For complete working non-game inputs and actual plan/apply/restore:

~~~text
node tools/mesh-repair/non-game.mjs
npm run test:mesh-repair
~~~

The bent metal-sheet split has seven samples, genuinely nonplanar rims and
protected open ends. The separate concave open-rim example exercises cap area.
Neither example creates game content. The independent Python Fraction oracle
checks exact incidence/area and original-element preservation; it is not a
second repair implementation.

## Numerical and refusal boundary

Exact dyadic BigInt predicates decide orientation, movement and contact for the
actual finite input numbers. Deterministic AABBs filter candidates without
inflating them. New/changed faces are checked against all original faces;
only declared shared incidence is allowed. Unrelated original-original overlaps
are not globally discovered; unchanged originals remain unchanged. Raw boundary
and nonmanifold counts are reported without a whole-mesh watertightness claim.

The limits are 8,000,000 JSON bytes, 2,000,000 nodes, depth32, 100,000 original
faces/positions, 300,000 corners, 256 selected/aliased positions, 512 added
faces, 8,192 boundary records, 1,000,000 exact contact tests, 8,000,000 broadphase
pairs, 5,000,000 predicate calls and an 8,192-bit conservative predicate bound.
Request limits can only decrease them. These are authoring-tool limits; no
existing game/engine budget is changed. CPU/RAM/runtime benefits are not inferred.

Refusals include `PLAIN_DATA`, `DATA_BUDGET`, `SCHEMA`, `INDEX`,
`UNSUPPORTED_ATTRIBUTE`, `UNEQUAL_SAMPLING`, `NOT_BOUNDARY`, `WINDING`,
`NONMANIFOLD_SELECTION`, `ALIAS_COINCIDENCE`, `ENDPOINT_ALIAS`, `BRIDGE_SPAN`,
`LOCKED_POSITION`, `NUDGE_LIMIT`, `CAP_WARP`, `CAP_NON_SIMPLE`,
`CAP_TRIANGULATION`, `CAP_COVERAGE`, `DEGENERATE_FACE`, `FACE_INTERSECTION`,
`PATCH_INCIDENCE`, `WORK_BUDGET`, `PREDICATE_BUDGET`, `ATTRIBUTE_POLICY`,
`STALE_INPUT`, `PLAN_TAMPER`, `RESULT_TAMPER`, and `CONTEXT`. Unknown hostile
throws become a generic coded CLI refusal without traversing the thrown value.
There is no filesystem output wrapper, persistence callback or engine binding.

The frozen numerical first packet can be reproduced with:

~~~text
node tools/mesh-repair/first-evidence.mjs --check
node tools/mesh-repair/prove-first.mjs
~~~

The second command packs the public game package, installs it offline outside
source ancestry without SDK/renderer/Three, audits every payload and reachable
import, runs the complete consumer and actual JSON CLI, and compares the
mandatory first packet exactly. It retains archive/restart records and removes
its finite consumers/cache. Timing and hardware measurements are separate from
the deterministic packet; they do not establish runtime benefits.

The later accepted unrepaired Artist fixture71885ba is a separate compatibility
record, not a replacement of the initial fb/C30 packet. The exact original
[compatibility receipt](compatibility/artist-71885ba.json) and
[diagnostic source](compatibility/adapter-source.mjs.txt) are retained. They are
historical measurements, including finite Git-read lifecycle metadata, not a
render/export acceptance. `tools/mesh-repair/fixture-request.mjs` provides the
explicit intent-carrier materialization: supplied UV values are copied, every
supplied lip normal must match an original corner exactly, alias/end rules are
retained, and the caller supplies the complete lock list. A nudge does not
silently unlock a point. Neither adapter contains a repair algorithm.

The [complete numerical packet](full/README.md) is a separate current tranche.
It retains the historical first packet and compatibility receipt unchanged.
