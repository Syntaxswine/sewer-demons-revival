# C6.2 reviewed A5 input and local evidence

This is a separate headless input/evidence checkpoint from accepted C6.1. It
adopts the fixed **query data and design**, with a separate complete visual-manifest
reference. It does not add a campaign room, source transfer, SDK mover or renderer.
Existing C2/C4/C5, default Hellmouth saves, engine pins and Pages remain unchanged.

The baseline is Architect `bdcf628a5d6ae8becfe19f4715a8c7baba001973`.
Its [root selector](../../source/room-archetype-selection.json) authorizes Artist
`1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b`, actual tree
`cfaad504f77136d2a34cf2c7eed43f9972e2f8ae`. No worker or later service-cell
files are consumed. [Public types](index.d.mts) describe all additional records.

```text
node tools/room-library/reviewed-scenario.mjs --check
node tools/room-library/prove-pure-package.mjs --reviewed
npm run check
npm test
```

The [fixed packet](../../source/room-library/evidence/a5-first/report.json)
contains the complete input, library, retained C2 world, assembly and local-shell
evidence. It regenerates byte-for-byte. Removing `--check` writes only its six
named task-owned files. The old C6.1 scenario still reproduces unchanged.

## Exact intake and normalization

`getReviewedRoomInput()` reads four shipped original-byte snapshots, each checked
against the fixed [selection](../../source/room-library/a5-selection.json).
`createReviewedRoomInput(files)` is its pure byte-map counterpart: keys are the
original source paths in `reviewedRoomSelection.files`. Extra, missing, conflicting
or changed files refuse. `validateReviewedRoomInput` restores and compares the
complete retained artifact, including its original bytes and normalized library.
Neither path needs Git, image decoding, a sibling checkout or the SDK.

| Original bytes | SHA256 |
| --- | --- |
| Architect selector | `759053a66bcb4537378014af668859242e8102776a8c6c8f915606997f92bf3d` |
| Complete Artist design | `d601595c1edf96125363a682a97e940c652dca1df16ef103c8acbe5f84938c6f` |
| Strict query sidecar | `221bc127b09396dff75d33bfee25fd155be6cb7206080cb653977b670f086215` |
| Separate visual manifest | `29843c2c4b048f8ca29439fdf00265b5a8926aa2ac2fbb0db2011d88a3eba794` |

The original design has `evidence.authoringCommit:null`. After verifying the
selector/design/query bytes, the approved adapter fills **only the normalized
copy's** `evidence.authoringCommit` with the selector's exact Artist commit.
It retains the original null/bytes/hash, records that single field normalization,
and refuses a conflicting non-null declaration. The generic C6.1 authored-candidate
gate remains strict; no Artist file is edited. The report records the normalized
design digest separately from its original byte hash and semantic catalogue digest.

The selection is pinned as
`room-reviewed-selection:9be500c26cdfac726d0c028424ff76879c6ad0409fa121ad57fcb287ad5b729c`.
The input is
`room-input:61fa5ea55d4998c7df5f9918e1e3339d28683230ca9f3d6b7b31bd3ec2b2d704`;
its normalized library is
`room-library:d6fafcb7a82423102545c7b360e3590e4ef2a96f446a135d347105f68500f1db`.
The complete source ledger retains187 identities,245 dispositions,688 exits,
42 dynamic exits, all nine material profiles and all40 A5 relations.

## What the actual shell proves

```js
import {
  getReviewedRoomInput, inspectRoomPaths
} from 'sewer-demons-revival/room-library';

const input = getReviewedRoomInput();
const local = inspectRoomPaths(input.library, 'dry-masonry-vaulted-bay');
```

The query sidecar is76,117 UTF8 bytes, with five finite support panels and178
conservative blockers. All12 directed paths among the three standing anchors and
one story anchor pass actual square-body support/obstruction sweeps. These points
use **archetype-local x/y/h metres**; `localFloorId` is a shell-local identity.
They are not campaign coordinates, SDK solver segments or a source-entry trigger.
The checks use height1.75m/radius0.25m, keeping the conservative square footprint.

Both ports retain a1m usable lane with2.4m headroom, outward normals, their named
supports and distinct source associations. RETURN at y=-4 is separate from FAR
at y=+4; inward approaches are at y=+-3.45. Library validation checks the full
declared width/headroom through each shell-owned collar. `ownSideLaneReady:true`
does not supply the outboard half: both isolated mating-plane body tests fail,
as they should. `sourceEntryBound` stays false. Empty shelf/item reservations
remain empty and confer no items or rest behavior.

[actual-shell.mjs](../../tools/room-library/actual-shell.mjs) derives
four translated proper quarter-turn query placements and rechecks all48 paths,
standing envelopes and full declared port lanes. Their points use the declared
derived query-world frame and explicit local-to-evidence floor mappings at h=2.
They are **local evidence placements**, not new source rooms or actual SDK worlds.
Original sidecar bytes remain unchanged. The evidence does not create another
LimeVault, a ChokedArch/DeadLetterDrain counterpart, a connector or a source action.

## Why the campaign remains unbound

The only measured root retains the `prototype.first-only` and `native.floor-map`
unresolved records. Its `l3.choke-control` and `l3.lime-doors` ordering relations
also require neighbouring measured bundle witnesses. All40 relations and the
minimum source protected bundles remain in force.

The eight seeded campaign candidates therefore contain **zero physical instances,
zero chunks and zero bound source routes**. All nine levels,187 places and every
source/generated route remain explicitly accounted for. Changed seed-based
artifact IDs are not meaningful placement variation; the report marks it false.
No wall is cut, source gate changed, relation removed or generic rectangle
substituted to obtain a connection. Local standing readiness and a complete
campaign map are separate outcomes.

Complete input/library/world/assembly saves retain exact identities. The normal
decoder refuses context, geometry, original-byte, normalized-metadata or source
ledger tampering even with a resealed outer hash; declined persistence or invalid
candidates preserve the prior accepted artifact. Validation and inspection execute
no source clock/RNG, rest, action, encounter, combat, inventory or special item.

## Visual and provider limits

The exact visual manifest retains17 fixed file references and cross-references
the strict query hash plus original selected A3 art. The runtime package adds only
four original JSON snapshots and the small selection control; it does not pack
their glTF, binary, PNG, dense mesh, authoring source or187 illustration payloads.
Manifest identity is a **reference** to the complete visual handoff, not rendered
geometry adoption. A5 declares glTF(x,h,-y), once, which differs from the protected
Hellmouth kit; no renderer conversion is implemented or inferred here.

The offline `--reviewed` proof installs only the packed game outside source
ancestors, asserts the SDK is absent, revalidates the actual input, runs all12
local paths through its public exports and restores the complete saved candidate.
The default proof still covers the original C6.1 fixture. This is distinct from
the deferred installed Nautilus provider/motion gate: numeric chunk guards and
analytical query paths do not establish SDK byte budgets, solver behavior or
complete authored gameplay. No preview/server is retained.
