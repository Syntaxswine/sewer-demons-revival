# Complete bounded pure placement matrix

This separate evidence packet completes the assigned pure seed matrix for the
[first placement API](PLACEMENTS.md). FIRST code, readonly types, transform
policy, context/save identity, historical stage and both first artifacts stay
unchanged. There is no new runtime entry or coverage export. Current coverage
is declared in the [matrix report](../../source/room-library/evidence/l3-placement-matrix/report.json),
while `L3_ROOM_PLACEMENT_STAGE.seedMatrixComplete` retains its historical false.

## Cases and actual variation

Three actual `generateCampaign` worlds are each paired with four explicit,
independent placement seeds. Every world is repeated exactly and checked with
public `validateSourceWorld`. All four proper whole-bundle turns are covered,
with positive common floor heights3,5,6metres. C2 abstract layout coordinates
are retained as data; they never determine these physical transforms.

| Actual C2 world seed | Actual routes | Generated connectors | Original source-backed routes |
| --- | ---: | ---: | ---: |
| `placement-world-0` | 542 | 34 | 508 |
| `placement-world-1` | 528 | 20 | 508 |
| `placement-world-27` | 544 | 36 | 508 |

| Placement seed | Whole turn | Translation `(x,y,h)` metres |
| --- | ---: | --- |
| `l3-matrix-2` | 0 | `(28,32,5)` |
| `l3-matrix-0` | 1 | `(36,32,5)` |
| `l3-matrix-1` | 2 | `(24,34,3)` |
| `l3-placement-0` | 3 | `(34,34,6)` |

Two additional cases use `l3-collision-7` and `l3-collision-32` on world0.
Both produce turn2/translation`(40,30,6)`. A bounded deterministic search finds
this collision after33 probes;1945 is the explicit bound for1944 possible
transforms. Different requests keep different placement/context identities even
when physical geometry is equal. Collisions are permitted by the FIRST policy.

The resulting14 complete candidates have14 contexts and five distinct physical
transforms. Nine same-world/different-placement comparisons hold world data
fixed. Eight different-world/same-placement comparisons hold physical geometry
fixed. The actual world layout, route and connector-provenance differences are
reported independently, including added/removed route IDs and changed-place
counts per level. World1 changes all levels' abstract layouts; world27 retains
world0's L5 layout while changing the other eight. This is selected finite
coverage, not an exhaustive or statistical statement about all possible seeds.

The protected bundle's four relative forms, internal placement and source wiring
do not vary. Moving that whole bundle is not evidence of new internal room
arrangements. All other campaign geometry remains unbuilt.

## Independent geometry and source evidence

A complete zero-transform pure bundle is retained as the mathematical reference.
The proof independently applies quarter-turn formulas and transformed box corners
to every original support/blocker, anchor, port normal/plane, reservation, mate,
reverse origin and local/reference/placement floor map. This includes61,698
coordinate and11,830 metadata comparisons. The largest literal coordinate
difference is3.552713678800501e-15m; the comparison allowance is1e-12m only for
arithmetic association. No coordinate is snapped, repaired or modified.

Support/clearance acceptance uses no epsilon. A separate exact two-dimensional
cell-partition audit checks closed finite support unions and strict positive
AABB obstruction. It performs1,428 segment/pad checks over2,618 partition cells,
covering ordinary1.75m/r.25 square-body paths, full1m by2.4m lane paths, actual
mate pads, inward approaches, Drain elbows and unavailable boundaries. All
reference polylines match their rigid transforms within the stated arithmetic
comparison bound. Literal query envelopes, cells, support flags and obstruction
IDs remain in each case report. Small unit fixtures test a1nm gap, thin wall,
headroom/tangency and audit-budget failure; they are test-only geometry.

Each case retains the complete exact C2 world and bundle source ledger:688
source exits,245 passage dispositions,950 effects,42 relations,187 canonical/
root-resolution records,15 direct alias declarations and172 physical roots.
Actual-world routes, gates, conditions, raw actions, owning passage effects,
generated provenance and transitive alias chains remain separate inventories.
Only six original directed route candidates per case reference the measured
mates:84 ordinary-body and84 full-lane witnesses across the matrix.

World27 deliberately covers a generated ChokedArch-to-DeadLetterDrain connector
and its reverse, whose endpoints already have geometry. Both remain null-source
and geometrically unbound in every placement. Existing source paths through Lime
do not authorize a new direct connector. Counterweight's gated entry/unconditional
return and Lime's distinct near/far doors remain intact. Low/wet/terminal/Crawl
and exterior counterparts stay unsupported/unbuilt; reservations remain empty.
No source permission, entry, effect, clock, rest, loot, machinery, actor or item
executes. Native/provider/rendered/player/full-campaign acceptance remains false.

## Complete saves and refusal

Every case repeats exactly, encodes the whole candidate, decodes with its pinned
context, and restores through the memory-only store constructor and load path.
Foreign-context loads preserve the accepted FIRST bytes and retain their literal
refusal results. The shared report records39 context/tamper/source/work/data
cases, including27 outer-resealed changes, structurally valid but source-invalid
worlds, smaller exhausted query budgets,8MB constructor/load parity,8MB+1/depth/
node refusal and an accessor that is never invoked. No guard or runtime limit
is widened, and no persistence callback is introduced.

The31 matrix files stream14 independent complete placements, one complete pure
reference bundle,14 case reports, shared refusals and a summary. Every artifact
is below the unchanged8MB limit. No oversized combined runtime save is supplied.
Canonical one-line JSON avoids checkout line-ending changes to fixed evidence.
All prior pure/native/default artifacts and RoomAssembly's unbound results remain
separate and unchanged.

```sh
node tools/room-library/prove-placement-matrix.mjs --full
node tools/room-library/prove-bundle-package.mjs --full
npm run check
npm test
```

The new proof first reproduces both historical FIRST artifacts byte for byte,
then runs the current matrix using public installed imports. It packs offline
from an owned byte snapshot, installs outside source ancestry, verifies every
payload and audits resolution with SDK/renderer/Three/DOM absence asserted.
The unchanged older pure bundle proof replays its original recipe/bundle goldens.
Archives, hashes and deliberate replay sources remain in the printed task
directory; owned consumers/caches exit and are removed in `finally`. No server,
browser, engine cycle, phone or Pages change is part of this pure matrix.
