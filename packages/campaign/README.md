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

## C3 installed public headless boundary

The optional `sewer-demons-revival/campaign/nautilus` entry imports only
`@nautilus-engine/core/world`, `/interactions` and `/capabilities`. The exact
commit, actual tree, offline core archive SHA-256 and payload hash are recorded
in `source/nautilus-selection.json`. The optional peer version is a package
resolution hint; only the recorded hashes identify the reviewed installation.
Root campaign/story modules continue to work without the optional engine.

Run on Node 24 (the proof uses synchronous import auditing):

```sh
npm run test:installed -- --engine-repo PATH_TO_READ_ONLY_NAUTILUS_CHECKOUT
# Subsequent adapter checks can reuse the exact, already verified archive:
npm run test:installed -- --core-archive PATH_TO_RETAINED_CORE_TGZ
```

The first command reads the assigned Git objects into a task-owned snapshot,
checks out the exact reviewed tree with local byte/long-path settings, runs the
engine's core packer there, and validates package provenance. It never changes
the donor. It packs Revival's explicitly whitelisted runtime and installs both
archives offline with lifecycle scripts disabled in an otherwise empty consumer.
The consumer verifies every installed core file hash and audits actual module
resolution: all non-builtin files must remain within that installation, no Three
or DOM is loaded, and private package imports refuse. The recorded manifest and
file provenance are in `source/evidence/nautilus-core-*.json`; actual resolved
imports and behavior results are in `source/evidence/c3-installed.json`.

`createInstalledHeadlessHost` owns a complete compound candidate containing the
generated nine-level campaign, selected-fragment story state, physical world,
interaction sidecar, actor, engine identity and durable receipt records. It
stages story operations on a separate candidate host, combines physical and story
state, and calls one whole-save persistence hook before replacing accepted state.
Failed queries, stale/duplicate commands, invalid loads and declined persistence
cannot grant effects again. Its default store remains memory; production disk
durability and ambiguous write reconciliation are separate work.

The physical test scene is explicitly a semantic conformance fixture, not an
artist-approved map. It proves a closed gate blocks movement, an opened gate
permits it, and reaching the test port lets the original Arrivals hint/rest
transaction commit. The return/inscription path grants mana once. The full
generated world, engine state and life/profile state survive save/reload; retries
are quiet. Broad campaign execution, ambient encounters, combat and full resource/
clock feasibility remain outside this profile. No engine/editor/donor application
is copied into Revival's source runtime. Disposable snapshots, installed packages
and caches are removed even on failure; exact small archives stay in ignored
task output for deliberate replay. No helper/server remains running.

### C3 binding correction: profile and save version 2

`revival-installed-semantic-fixture-v2` uses outer save version 2. Prototype v1
saves refuse with `INSTALLED_SAVE_VERSION`; no implicit migration is provided.
The inner story profile and shared v1 overmap/UI fields are unchanged.

Every outer physical or story command now includes `runId` and generated
`worldId` from `host.snapshot()`, alongside `commandId`, `revision`, `kind` and
`payload`. The host validates that context before receipt lookup or staging;
revision equality alone cannot authorize an input queued for another loaded run.
Saved receipts must carry the same retained story context. Context-free prototype
commands refuse explicitly. Physical presentation IDs hash the run/world/command/
event tuple; source story events keep C1's committed event IDs unchanged.

The fixed fixture pins its required actor identity/body/speed and all static
door definitions, counts, IDs and geometry, as well as the existing static world.
Supported actor position/revision and door open/locked state remain mutable.
Missing/redefined interactions or actors refuse before persistence; loading
cannot remove the gate or change the player's body. There is no stair/traversal
extension in this profile.

Constructor restoration and `load` use one decoder: an 8,000,000-byte UTF-8 limit
is checked before JSON parsing, followed by the same envelope, story, receipt,
scene and contact validation. Prepared live candidates have the same serialized
budget before acceptance. Invalid restores preserve the accepted record and do
not invoke persistence.

The installed proof now runs `installed-regressions.mjs` against the real packed
public consumer. Sixteen cases cover independently changed run/world context,
event separation and quiet retries, missing/changed/extra scene bindings, actor
identity/body, supported dynamic states, receipt context, legacy refusal, the
exact budget boundary and the review-sized oversized receipt. Historical
pre-correction failures are labelled in `source/evidence/c3-regressions-baseline.json`;
the current passing result is `c3-regressions.json` and is embedded in the
installed proof report. These are bounded C3 corrections, separate from the
self-directed experiment and the accepted C1/C2 behavior.
