# Reviewed vault: optional native query checkpoint

`sewer-demons-revival/room-library/nautilus` opts into the unchanged reviewed
`@nautilus-engine/core@0.10.0`. The pure `/room-library` export still needs no
SDK. This checkpoint compiles **only** the accepted C6.2 first LimeVault query
sidecar from Artist `1d9e9f8d8d4227a5c32fb0255e133c47fd417d3b`.
The [public types](nautilus.d.mts) describe the concrete interface.

```js
import {
  compileReviewedRoomNative, createRoomNativeProbe,
  encodeRoomNativeDefinition, decodeRoomNativeDefinition
} from 'sewer-demons-revival/room-library/nautilus';

const definition = compileReviewedRoomNative(); // q0, translate (8,8,2)m
const probe = createRoomNativeProbe(definition);
const actor = probe.actorAt('standing.centre');
const candidate = probe.walk(actor, {direction:{x:1,y:0}, seconds:.25});
// candidate is immutable. The caller owns any later acceptance/persistence.
const restored = decodeRoomNativeDefinition(encodeRoomNativeDefinition(definition));
```

This is a stateless geometric probe, not a game host. It executes no source
entry, action, clock, inventory or encounter. It creates no campaign instance,
neighbour or source trigger. C6.1/C6.2 artifacts and their guarantee fields stay
unchanged: the protected campaign assembly still has zero physical instances
and zero bound source routes. The current Hellmouth game and Pages are unchanged.

## Identity and compilation

The native definition binds the complete selected input/library/query identities,
separate **reference-only** visual manifest, exact core archive/source/payload,
body, movement policy, proper quarter turn, metre translation, mapped floors,
compiled world/interactions, reverse IDs and actual provider limits/evidence.
The raw Artist bytes remain untouched. No glTF/image is loaded or adopted.

All geometry uses `{x,y,h}` native query metres. A proper quarter turn followed
by translation moves bounds, supports, solids, anchors and normals together.
No schematic C2 coordinates or narrative layer numbers become native floors.
The caller must explicitly translate the selected shell into nonnegative native
x/y and ordinary floor elevations; unsupported transforms refuse.
Each shell-local floor maps to a named derived native floor. Native IDs use a
full SHA256 context digest and remain under the SDK's 96-character cap; their
reverse ledger retains complete local IDs and source-element references.

The public SDK opens/serializes the actual 183-surface world (five finite support
panels and 178 blockers), negotiates both world and interaction requirements,
runs `validateBindings`, and checks the four declared standing/story anchors.
Its encoded byte count and published count/extent/depth limits are recorded in
the binding. The interaction state is intentionally empty: an authored doorway
does not imply a new operational door or source gate.

## Movement and restoration

The named `room-native-disc-slide-square-v1` policy uses public `disc-slide-v1`
contacts with height1.75m, radius0.25m and speed2.4m/s. Inputs are bounded to
0 < seconds <= .25. Each real public contact-solver segment passes public SDK
walking checks and **exact** full-square swept support coverage. No gaps gain
support through numerical tolerance. Round collision is also used for idle
validation, so a round-admitted corner pose is not reinterpreted as a box.

Motion contains the detached/frozen actual contiguous segments, native binding
identity and resulting actor revision. It is a pure candidate, not a durable
commit receipt. Refusals return no motion and never mutate a supplied actor.
There is no alternate slide retry after support or unconnected-port refusal.
The collar's outer plane remains unsupported as a standing centre; a step whose
full foot would leave its unmated edge refuses wholly with `ROOM_PORT_UNBOUND`.
This geometric availability rule confers no source passage authority.

Full definition decoding re-compiles against the fixed reviewed selection and
compares the complete artifact. Resealed geometry/body/policy/floor/source/limit
changes refuse. The same bounded plain-data decoder is used for object and JSON
input. Dynamic actor inspection checks the exact body/identity/floor and real
round contact plus square support; no stored actor is silently accepted.

## Reproduction and current scope

```text
npm run check
npm test
npm run test:room-native -- --core-archive PATH/nautilus-engine-core-0.10.0.tgz
npm run test:installed -- --core-archive PATH/nautilus-engine-core-0.10.0.tgz --evidence-dir tmp/c6-legacy-installed
```

The required core archive SHA256 is
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`.
The dedicated tool takes an owned packing snapshot, installs offline outside
source ancestry, verifies all core payload/metadata and game payload hashes,
checks exact installed file sets and audits reachable imports. It runs actual
public SDK walking in Node, with no DOM, Three, private SDK import or sibling
runtime. Its consumer/cache/snapshot exit and are removed; exact archives and
reports remain in its printed ignored task directory. No server is started.

The frozen early scenario proves all twelve directed local paths in all four
proper rotations, a real two-segment sidewall slide per rotation with direct
public SDK parity, exact definition round trips and both unmated-port refusals.
The complete definition and early results live in
[a5-native](../../source/room-library/evidence/a5-native/early-query.json).
The dedicated proof reproduces those bytes and the separate
[contact evidence](../../source/room-library/evidence/a5-native/contacts.json).

The follow-up uses108 further native walking inputs. It checks all eight actual
own-side port lanes at their full1m square footprint and2.4m headroom, including
centre-to-approach sweeps. The SDK's legacy box query is deliberately used for
these **square lane-clearance checks**; actual player movement stays round with
square support. Both isolated outer planes refuse lane landing. Wall head-on,
tangent, closed-corner and actual0.25m doorway-strip tests run in all four turns.
Tiny non-unit and full outward vectors refuse wholly near both unsupported
collars, while tangent motion retains full support. A round-clear jamb pose
whose square foot overhangs the finite panels is explicitly refused.

The selected flat floor has sufficient standing headroom. The separate real-roof
overlap test raises a **contact-only geometric probe** into an actual roof box;
the public SDK blocks that overlap, and the native adapter refuses the unsupported
height. This does not claim a supported elevated stance, jump, new floor or
ordinary standing head strike that the authored shell does not contain.

Twenty-three negative cases cover resealed geometry/source/floor/policy/body/
capability/limit/reverse-ID/port-authority changes, bounded JSON/object decode,
invalid transforms/step times, wrong static world binding and the public SDK's
actual encoded-world byte refusal. Extra actor body/floor/context checks retain
the same round idle contact policy. An extreme valid translation reaches the
SDK4096m/2048m extent ceilings without rescaling; larger requests refuse.

That single-vault proof introduces no self-mated copy fixture or seam. No service-v2 input, stairs,
campaign placement, source travel, full authored gameplay or renderer proof is
claimed. The local native evidence does not upgrade the pure library/assembly's
`nativeProviderProved:false` envelope for arbitrary campaign chunks.

## C6.4: two-vault joining fixture, test tools only

The separate `tools/room-library/joining-fixture.mjs` composes two **unchanged
reviewed query copies**. It is not a public runtime export or a production bundle
schema. `/room-library/nautilus`, its validator, body and movement identity stay
unchanged; that public validator explicitly refuses this test fixture profile.
The source, game, renderer and current phone preview are unaffected.

Copy `a` mates its far outer collar to copy `b`'s return outer collar. For each
proper turn `q`, `a` uses translation(16,16,2)m and `b` adds the rotated(0,8,0)m
offset. Both full original native definitions, their source/query/library/core
identities and transforms are retained. There is no mirroring, rescaling, cap
removal, wall cutting, support filling or geometry repair. These are two geometry
test instances referencing the **same** original form, with zero new canonical
places, campaign instances, source-entry triggers, items or gameplay behavior.

Each joined world has366 original surfaces: ten finite flat supports and356
blockers. Both source-local `floor.dry-bay` identities map through their distinct
original native floor IDs to **one declared common physical floor** at2m. No
narrative layer becomes a floor. Derived native/instance IDs have full reverse
source mappings and fit the SDK96-character limit. The complete world, encoded
world string, empty interactions, both definitions, floor mappings, ports,
matched seam, unmatched ends and exact guard policy are immutable identity fields.

Mating checks exact coincident planes, opposite normals, equal1m lanes and2.4m
headroom. The seam's entire approach-to-approach square swept envelope must have
exact support union and no positive-volume obstruction at the full declared
height. Public SDK **box** queries independently check both lane directions and
all three1m-square landings (two approaches and seam). Ordinary movement retains
the1.75m/radius0.25m/speed2.4m/s disc-slide policy, conservative square support,
actual public solver segments and0.25s input bound. Box lane measurement does
not replace the player's round contact policy.

The installed scenario walks centre-to-centre in both directions under all four
proper turns. It reaches the **exact seam** by actual SDK movement, saves the
complete fixture/world and actor, restores quietly, and continues. Four complete
forward seam checkpoints are retained in
[checkpoints.json](../../source/room-library/evidence/a5-join-fixture/checkpoints.json);
eight forward/backward seam restores execute in the proof. The
[report](../../source/room-library/evidence/a5-join-fixture/report.json) retains
the real movement segments, reverse mappings, full-lane results, bends and raw
negative-query outcomes. Both unmatched outer ends remain unavailable.

Restoration independently validates **both original single-vault definitions**,
rechecks the seam and compares the entire retained fixture against its exact
composition. An attacker cannot replace an original, weaken a guard, rename a
floor, remove a distant surface, narrow the saved lane, connect an outer end or
reseal a modified world. Validation returns the checked saved artifact; a turn
alone is not a save or a reconstruction fallback. The complete encoded-world
string must also match public SDK serialization exactly. Checkpoints additionally
bind fixture/world/actor/body/floor and validate real idle support/contact.

The negative worlds are explicit **unaccepted fault injections**. They include
mispositioned copies, same-facing ports, lane mismatches, seam gaps, thin blockers
and headroom deficits. Raw pinned SDK results are reported separately: its
reference query admits the tested1nm support gap and1nm headroom deficit, while
the fixture's exact support/positive-volume guards refuse both. A1cm gap/deficit
is also tested. No tolerance is changed in the engine, and no defect is repaired
or accepted into a fixture. These observations describe the recorded probes,
not a general claim that the SDK accepts every gap of a given size.

Run the same offline `npm run test:room-native -- --core-archive PATH/core.tgz`.
It executes the existing C6.3 scenarios unchanged, then the joining fixture.
Game packing still excludes all test tools and evidence; the task-owned consumer
receives the explicitly selected test driver separately. All core/game payload
hashes, installed file sets and reachable public imports are checked. A replay
source manifest is retained with the proof archives before disposable consumers
are removed. No helper/server, new production route, service-v2/L3 input,
renderer or publication work is introduced by this packet.
