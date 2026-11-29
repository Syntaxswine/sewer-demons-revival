# U4 fixed C6.1 test-only review

This follow-up corrects the U4.1 seed-context defect and reports the unchanged,
accepted C6.1 **TEST-ONLY** producer. Two rectangular bays are query fixtures;
they do not substitute for Artist's accepted LimeVault shell. No A5 assembly,
installed SDK provider, rendered geometry or authored gameplay is adopted.

Start: Architect `bdcf628a5d6ae8becfe19f4715a8c7baba001973`. The two prior U4
commits remain intact on their original branch and are separately adopted here
as `2b57114` (original `f14827a`) and `21c5f41` (original `462d169`). C6 producer
`c81251909c8fbc0bf844540110127494f14d52c6` supplies the fixed
[world](../../../source/room-library/fixtures/test-only-c6-1/world.json),
[library](../../../source/room-library/fixtures/test-only-c6-1/library.json),
[assembly](../../../source/room-library/fixtures/test-only-c6-1/assembly.json)
and [producer evidence](../../../source/room-library/fixtures/test-only-c6-1/report.json).
Those input files, root exports/test scripts, runtime and other lanes are unchanged.

Open the self-contained [overview](c6-1-test-only/overview.html) or
[seed comparison](c6-1-test-only/seed-comparison.html). Each includes fixed input
provenance, all nine levels, form/reference/port/anchor/support data, physical
instance mappings, every route row and complete source ledgers. The
[provenance receipt](c6-1-test-only/provenance.json) records hashes, counts and
the separately generated comparison placement. These files contain escaped text
and inline style only: no pictures, scripts, network requests, forms or travel.
They can be read offline without a server. No browser-layout inspection is claimed.

## Seeds and query context

`projectAssemblyReview`, `compareAssemblyReviews` and `renderAssemblyReport`
retain their function signatures. `ReviewIdentity` replaces the ambiguous
`seed` field with `worldSeed` and `assemblySeed`. Context matching uses retained
`worldId`, with the existing library/source identity checks. It no longer
requires physical-layout seed equality with the retained world seed. The exact
fixture's `world.seed` remains `c6-fixture-world`; `assembly.seed` remains
`c6-fixture-assembly`. True foreign world/library refusals still return the
**exact** prior accepted review object. No source fixture was edited.

Route output now retains the producer's `bindingKind`, ordered `geometryPath`
and `physicalFloorId`. `queryEndpoints.from/to` retain the endpoint instance and
chunk IDs, the instance mappings for that common floor and the chunk's floor
record. Local floor, common physical floor and narrative level remain distinct.
Paths use transformed assembly query metres `{x,y,h}`, x/y horizontal and h up;
their first/last points are source/destination story anchors. No sorting,
coordinate conversion or walking is performed. Malformed path/floor records
refuse atomically; missing/mismatched declared references stay visible with
query diagnostics. Declared assembly work limits and protected source bundles
are also displayed.

These are conservative **query witnesses**, not movement traces, source-entry
triggers, gate permission or native/gameplay proof. The UI runtime checks shapes
and consumed identities/references; it does not recompute complete canonical
producer hashes, execute collision/path validation or import private helpers.
The offline capture separately invokes public C6 validation and the pure
assembler. That distinction is retained in the report. No time/RNG is consumed
by projection, comparison or rendering; the explicit offline producer call
uses its supplied layout seed to create the comparison input.

## Actual accounting

| Retained record set | Count |
| --- | ---: |
| Canonical campaign places / selected references | 187 / 187 |
| Source passage dispositions / source passage records | 245 / 245 |
| Passages included in campaign place records | 205 |
| Complete source exits / unresolved dynamic exits | 688 / 42 |
| Retained source effect records | 950 |
| C2 campaign routes / assembly route rows | 544 / 544 |
| Reusable test form / query files / query UTF-8 bytes | 1 / 1 / 4,372 |
| Physical test instances / chunks / directed query paths | 2 / 1 / 2 |
| Producer diagnostics / combined review diagnostics | 770 / 1,495 |

The 688 source exits include variants, actions, conditions and unresolved dynamic
choices. They are not 688 doors. The two query paths are reciprocal retained
source routes between TheDeadLetterDrain and TheLimeVault. Both use the test bay;
no actual LimeVault geometry is bound. Of 544 campaign routes, 2 are bound,
2 are story-only and 540 remain unbound. The review retains their supplied
reasons and all 770 producer diagnostics.

| Level | Canonical places | Bound places | Bound / story-only / unbound outgoing routes |
| --- | ---: | ---: | --- |
| L1 | 22 | 0 | 0 / 0 / 63 |
| L2 | 21 | 0 | 0 / 0 / 60 |
| L3 | 20 | 2 | 2 / 0 / 58 |
| L4 | 23 | 0 | 0 / 0 / 70 |
| L5 | 4 | 0 | 0 / 2 / 9 |
| L6 | 27 | 0 | 0 / 0 / 74 |
| L7 | 25 | 0 | 0 / 0 / 74 |
| L8 | 23 | 0 | 0 / 0 / 68 |
| L9 | 22 | 0 | 0 / 0 / 64 |

The same-world comparison calls accepted public `assembleCampaignRooms` with
layout seed `variation-0`, yielding
`assembly:c77af24259c59b4975517e5e8b7f81a76511f705abfdfa7c5ca001a6c2a2de8f`.
The two placements match the fixed producer report's first seed variation.
Both assemblies validate against the same retained world/library. Comparison
reports **10 changes: 2 place placements and 8 route-context rows, 0 retained
source-identity changes**. Six changed route rows remain unbound; differing
endpoint metadata does not add six connections. Inspection and comparison do
not call the assembler or alter either artifact.

## Reproduction

From this branch/worktree, with Node 22 or later:

```powershell
node --test tests/room-review/*.test.mjs
node --check tools/room-review/capture-c6-fixture.mjs
node tools/room-review/capture-c6-fixture.mjs --check
npm run check
npm test
git diff --check
```

To deliberately regenerate the three UI-owned report files, run
`node tools/room-review/capture-c6-fixture.mjs` without `--check`. The fixed reader
verifies four known SHA256 values before parsing. Hashes use the exact UTF-8/LF
Git representation, allowing only Git's Windows-checkout CRLF normalization.
No JSON reserialization or seed substitution is used to verify input identity.
Capture computes/validates all output before writing and creates no server,
watcher, port or background helper. `--check` writes nothing.

The actual-producer regression batch covers the distinct seeds, public C6
validation, source accounting, real alias chains, ordered reciprocal paths,
endpoint floor/chunk references, level filtering, same-world seed variation,
repeatability, true context refusal, malformed path records, missing references,
escaped seed/floor text and quiet immutable inspection. Deliberately altered
negative-review inputs are labelled and are not claimed as producer-accepted
assemblies. Root test discovery/public export remains Coder-owned.

Validation results are recorded below after the final checks. No native adapter,
art packet, renderer, browser, phone, Pages or dependency pin changed. No helper
is retained. Actual accepted A5/C6.2 reporting awaits its own fixed reviewed input.

Final validation: **96/96** focused U4 cases pass (14 actual fixed-producer cases;
the earlier incorrect seed-mismatch refusal assertion is removed). Required
`npm run check` and the unchanged root **315/315** suite pass. Fixed capture
`--check` reproduces both reports and their provenance exactly. Seventeen local
documentation targets resolve. A foreground static HTML parser verified balanced
markup, 27/54 tables and 4,863/9,712 rows in the overview/comparison, with no
active resource/link/event attributes. This is structural inspection, not a
browser-render or visual acceptance claim. Declaration compilation was not run.

Retained UTF-8/LF report SHA256 values:

- Overview: `ce61c4946585c64b84d0981a5c587ae8affbb6f15408b5aff1c54964201bbf81`.
- Comparison: `06dac8853242f8d05e1e254d26b572069344d2efb27d48edca04b65e826cd8ae`.

The delivery changes only the four assigned UI roots. Producer/source/root
package bytes remain identical to the accepted baseline. The foreground root
suite and CLI children exited successfully; no server/browser/background helper
was started or retained by this follow-up. Prior UI, personal and other builders'
worktrees remain preserved.
