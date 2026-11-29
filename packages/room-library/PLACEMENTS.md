# First seeded L3 placement candidate

`sewer-demons-revival/room-library/placements` is an opt-in, SDK-free boundary
linking one complete accepted four-form L3 bundle to an actual C2 world. It
retains the complete world, transformed pure bundle, source ledgers and checked
geometry witnesses. The [readonly API](placements.d.mts) is implemented; the
broader placement-seed matrix remains pending this first checkpoint's review.

```js
import {generateCampaign} from 'sewer-demons-revival/campaign';
import {
  createL3RoomPlacement, encodeL3RoomPlacement, createL3RoomPlacementStore
} from 'sewer-demons-revival/room-library/placements';

const world = generateCampaign({seed: 'placement-world-0'});
const candidate = createL3RoomPlacement({world, placementSeed: 'l3-placement-0'});
const saved = encodeL3RoomPlacement(candidate, candidate.context.contextId);
const store = createL3RoomPlacementStore({
  saved, contextId: candidate.context.contextId
});
// A failed load/generate preserves the previously accepted immutable candidate.
const result = store.load(saved);
```

## Two seeds and three frames

The profile is `seeded-l3-room-placement-v1`. Context binds the exact complete
world digest/ID, its independent seed/content/generator/source identities, the
fixed-v3 library/input/selection and original Artist039 bundle evidence, placement
seed, query policy, body, transforms and limits. Changing an independently valid
world produces a new context even if its physical placement transform is equal.
Public `validateSourceWorld` checks detached data. A structurally valid resealed
world with altered source routes or gates refuses. Only the accepted procedural
C2 profile is supported here, not the older source-reference layout. Validation
enforces the public C2 source policy; it does not authenticate generation history
or prove that every valid policy-conforming layout is the unique seed replay.

The placement seed alone derives a SHA256 over the named transform policy and
seed. The first byte modulo4 chooses a proper whole-bundle turn; the next two
bytes modulo9 choose x/y in24,26,...,40metres; the fourth modulo6 gives height
1,...,6metres. One bounded candidate is constructed, with no retries. The finite
transform set permits collisions between different seeds. No abstract C2 layout
coordinate, narrative layer number, scale or reflection becomes a physical metre.

The included bundle is constructed once with that whole transform and is already
in placement query metres. Its original four relative placements, including
Lime's relative turn,20 finite supports,661 blockers, three mates, all reverse
origins, Drain elbows and closed/unbuilt boundaries are reconstructed and checked
by the accepted pure bundle validator. Do not translate that geometry again.

Four explicit floor mappings retain shell-local floor/height, the original
untransformed bundle floor at0m, a context-scoped placement floor at the derived
positive height, and `queryFloorId`/height inside the already-transformed bundle.
The placement floor is an explicit identity alias to that included query floor;
it adds no geometry or provider floor index. Query witnesses resolve by their
original IDs in `candidate.bundle.evidence.paths` and use this same placed frame.

## Source and world inventories

The complete first example has187 C2 places and542 actual world routes:
508 source-backed routes and34 generated connectors. The separate global source
inventory has688 exits. It also retains245 passage dispositions,950 effects,
42 protected relations,187 canonical/root-resolution records,15 direct alias
declarations and172 resolved physical roots. These counts describe different
inventories; a source action or same-place transfer need not be a C2 route.

Four original roots resolve to four context-scoped instances. Distinct content
views and passage IDs remain explicit. Transitive physical aliases retain their
chains and resolve to one physical root; a state variant does not spawn a room.
All other places remain unbuilt. Endings/actions/widgets remain nonroom source
dispositions rather than acquiring an invented world place or actor.

Each actual world route retains its endpoints, kind and gate, original exit ID
and conditions where present, raw preceding action text, and complete owning
passage-effect references. Those references mean passage context, not evaluated
action-flow semantics. Original source records/trigger/line data remain in the
complete bundle source ledger. The actual-world gate inventory is separate.

Only six original directed source exits reference measured mate/body/lane
witnesses. A geometric witness is still a candidate, with permission unevaluated.
Counterweight's `not ($archCleared)` entry and unconditional return remain
distinct, as do Lime's near and far exits. Every generated connector has
`sourceExitId: null`, retains public generator provenance and stays geometrically
unbound even if its endpoints already have instances. No connector is promoted
to an authored exit, shortcut, trigger or assumed direct geometric path.

Low-choke branches, water, closed Drain terminal, unknown Crawl arrivals and
GreatSink/Corkscrew/Cistern counterparts retain the bundle's unsupported/unbuilt
dispositions. Original dynamic exits, story transfers and co-located views stay
explicit. Geometry never authorizes source entry, gates, effects, clock, rest,
loot, machinery, items or actors. Reservations remain empty.

## Restore, bounded refusal and proof

Creation and validation rebuild the complete fixed candidate. Constructor and
store load share the same bounded decoder and optional external context check.
Every input is detached plain data; getters, cycles, custom prototypes, oversized
data and smaller exhausted query budgets refuse before acceptance. Resealing a
changed world link, mapping, alias, gate, source/route association, transform,
floor, witness, policy, limit or authority claim cannot authorize it. The
memory-only store replaces its accepted value only after complete validation.
It has no persistence callback, asynchronous acceptance or external write.

The artifact limit remains8,000,000bytes/250,000nodes/depth28; world input is
bounded separately at4,000,000bytes. Bundle geometry keeps its128m extent and
finite path/coverage limits, optionally narrowed by `queryLimits`. No partial
candidate, geometry repair, old assembler relaxation or new native profile is
introduced. Original RoomAssembly unbound results and all old artifacts remain
separate. This first offer is one seeded placement; it proves no internal layout
or wiring variation, complete campaign placement, native/rendered/player result.

```sh
node tools/room-library/prove-placement-package.mjs --first
node tools/room-library/prove-bundle-package.mjs --full
npm run check
npm test
```

The dedicated proof installs the packed game offline outside source ancestry,
verifies every payload hash and audits public import resolution. SDK, renderer,
Three and DOM absence are asserted. It reproduces the complete
[first candidate and report](../../source/room-library/evidence/l3-placement-first/)
and preserves hashed archive/replay sources. Disposable consumers/caches are
removed on completion; no preview, server or retained helper is needed. Broader
seed evidence follows this fixed interface/example review.
