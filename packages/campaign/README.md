# Headless campaign boundary

C1 implements the Architect's run-overmap-v1 fields in `index.mjs` and
`index.d.ts`. `createSourceWorld({seed})` returns nine source-backed levels,
187 classified places and directed route records. The non-suffix victory lander
`TheCleanPoolWon` binds to TheCleanPool, retaining its passage effects without
creating a second room or physical return corridor. This C1 reference producer
retains source connectivity and a fixed drawing layout; it is not yet the C2
procedural generator. `layout` has no physical units. `seed` is a string;
canonical JSON sorts object keys, preserves array order and uses SHA-256.
`worldId` hashes the complete artifact body, excluding `worldId` itself.
`contentDigest` hashes the complete classified source catalogue.

```js
import {createSourceWorld} from './index.mjs';
import {createStoryHost} from '../story/index.mjs';
const world = createSourceWorld({seed: 'example'});
const host = createStoryHost({world, runId: 'example-run'});
const uiInput = {world, snapshot: host.snapshot()};
// A UI emits a travel intent. The host rechecks origin, revision and semantics.
const result = host.dispatch({kind: 'travel', commandId: 'visit-arrivals',
  runId: 'example-run', worldId: world.worldId, stateRevision: 0,
  fromPlaceId: 'place:Hellmouth', routeId: 'route:Hellmouth:exit:2'});
if (!result.ok) throw Error(result.code);
const checkpoint = host.save();
const restored = createStoryHost({saved: checkpoint});
```

World validation rejects missing/duplicate levels, reference errors, overlapping
drawing positions, invalid units/types/budgets and changed identity hashes.
Source validation additionally binds titles, content/passage IDs, tags and route
semantics to the current catalogue. Loading uses the saved complete world, not
regeneration from its seed. Snapshots expose discovery and current authoritative
route availability. Unknown routes are not authorizations.

## C1 behavior and validation

The named policy is
`sewer-hellmouth-arrivals-selected-fragments-no-ambient-v1`. The executable slice
is Hellmouth and TheArrivals with a fresh human body. It adopts selected clock,
hint/rest and inscription fragments, not complete original PassageHeader parity.
Original `encounterEligible()` / `random(1,100)` ambient encounter logic is not
adopted in this policy, and the saved story RNG therefore remains unchanged.
That omission cannot certify full entry/RNG or campaign clock feasibility.
Entering a real room books its authored depth (5). Arrivals grants its hint,
charges 20 additional belonging points only if injured, and heals HP. It does
not refill mana. The first departure marks `sneakedOut`. Inscription learning
requires the current hint or original passive perception, grants mana once and
never refills it on an already-known action. Inspections and loads are quiet.

`tests/story/oracle.mjs` executes actual original assigned functions and the
actual entry/action macro fragments from preserved Git blobs in a controlled
test VM. It is not a parallel balance simulator or a production interpreter.
The original-versus-adapted tests cover healthy/injured/near-seal/spent-mana
visits and both eligibility branches. Command tests cover stale/colliding IDs,
duplicate retries after reload, pre-commit failures, reentry and invalid loads.

The persistence hook receives a complete save and expected previous-envelope
digest. It must synchronously confirm an atomic compare-and-swap with `true`;
declines, promises and pre-commit errors leave live state unchanged. The default
is in-memory acceptance, not disk durability. A production store must implement
that definitive atomic contract; ambiguous write outcomes need reconciliation
before adoption. Committed events have stable IDs and retries return no events.

## Source and unsupported scope

`source/catalogue.json` inventories 245 passages, their classifications, source
conditions/effects and required exit ports. It distinguishes state variants,
endings, dynamic returns, physical shortcuts and work-contract story transfers.
42 unresolved exits are reported with expressions/spans; none are silently
converted into traversable rooms. Gate IDs bind source semantics; generic
source strings are not evaluated at runtime. Source snapshots have Git-blob
and SHA-256 records under `source/original`; `.gitattributes` preserves bytes.
The tactics reference's original engine code stays in ignored local evidence;
only its hash ledger is delivered. C1's reproducible oracle uses public Twine
source and does not need the private tactics snapshot. Re-reading that separate
reference requires authorized repository access; no private payload is exported.

Transformation, curses, combat, most actions and the rest of the campaign are
not executable in C1. Unsupported initial states and routes refuse explicitly.
The C1 world is a producer/UI contract proof, not an all-nine gameplay proof.
C3 proves an installed public Nautilus closure. No engine adoption is claimed
by source-only tests. Run `npm run check` and `npm test`.

## C2 constrained nine-level generation

`generateCampaign({seed})` prepares all nine together. Omitting the seed selects
a fresh random seed; supplying it reproduces the canonical artifact. The named
`constrained-nine-overmaps-v1` policy preserves every original directed route,
gate identity, condition/effect ledger and cross-level endpoint. Authored local
bundles in `source/generation-policy.json` retain their members and relative
layout. Seeded placement rearranges bundles independently. Hellmouth has four
real places: its side branch side and drawing spacing vary, while the throat
remains forward and the indenture stays beside Arrivals. No filler places or
physical measurement changes are introduced.

Optional new two-way corridors vary eligible connectivity on the other eight
levels. They have original Revival connector identities and a provenance ledger,
not borrowed source labels. Both endpoints must share one level and a strongly
connected component of original, base-passage, gate-free, effect-free travel.
Thus each added direction has an already-unconditional source route substitute
and cannot bridge a closed dependency region in the fixed-predicate abstraction.
Dynamic entry consequences still need actual rule execution; that property is
not a complete story-state equivalence proof. The original graph remains a
separate reference producer. New corridor labels must be generated by the host.

`analyzeCampaign(world)` validates protected semantics, all-nine reachability,
and seven source-backed prerequisite-provider order probes. Its typed predicate
grammar evaluates only declared scalar/item/mark/sigil operations; unknown
helpers and variant handlers remain unknown. Provider probes abstract other
gates and do not prove a complete satisfying playthrough. Its ordinary
rope/brand escape report is an optimistic movement-clock **lower bound**, using
original destination/variant depth charges and the original limit of 440.
It excludes combat, ambient rolls, forced detours, payment, lessons, rest and
other unadopted effects. A bound below 440 is not a full clock/resource guarantee.
Those unproved guarantees are explicitly false in the machine-readable report.

Placement attempts and feasibility steps are bounded with named refusals.
`host.newRun({seed,runId,profileMode:'fresh'|'carry'})` prepares and validates the
whole world/life/profile candidate before atomic acceptance. Failed generation
or persistence keeps the current run. Carry preserves supported cross-life
discovery while fresh clears it; C1's unsupported marks still refuse. Saved
worlds restore their exact artifact, without re-running the generator.

`npm run report:generation` records twelve seeded samples in
`source/evidence/c2.json`, a concrete producer world in `c2-world.json`, and
its connector ledger in `c2-connectors.json`. Tests check non-rigid distance
variation per level, optional-route variation, protected links, unsafe shortcut
rejection, bounded failure and complete generated-world/first-slice saves.
UI uses the same v1 fields and source IDs; there are now 187 physical places
after the reviewed CleanPool victory-lander correction. C3 adoption and the
broader executable story/cast/combat remain separate evidence.
