# Fixed v3 native-set interface and first example

C6.7's first checkpoint supplies the concrete six-form identity/types and one
actual Counterweight SDK example. It does **not** supply complete-set native
evidence. The new entry enables only `old-drain.counterweight-side`; the other
five known v3 IDs refuse `ROOM_SET_NATIVE_EVIDENCE_PENDING` until this interface
and example are reviewed. No full six-form run has been made at this gate.

The original single-vault entry, Sump-only entry/profile, complete definitions,
saves and every earlier golden are unchanged. In particular the old Sump entry
still refuses all five of its other form IDs. Artist v4/eight-form and moving L6
inputs are not selected. No renderer, Pages or consumer pin changes are made.

## Pure identity and explicit availability

`sewer-demons-revival/room-library/set` imports no SDK. It exports the exact six
readonly `ROOM_SET_NATIVE_FORM_IDS`, `ROOM_SET_NATIVE_AVAILABILITY` and
`getRoomNativeSetIdentity(input?)`. The default uses the frozen reviewed v3
input; an explicit input is fully validated against all original selected bytes.
The returned `RoomNativeSetIdentity` is immutable and contains:

- Exact input/library/selection/source-index/Artist/source-ledger identities.
- The unchanged core commit/tree/archive/payload identities.
- The named native profile, standard human body and movement policy.
- Six separate form digests, original query/manifest references, source identity,
  local floors and declared port/lane metadata.

Its profile is `room-native-v3-set-identity-v1`, with scope
`fixed-v3-input-identity-only`. Local floors are authored query-metre floors;
they are not native indices, assembly floors or campaign positions. The set ID
is `room-native-set:835b54f7b4544bd8ed2b232bd98ba95e15caf705ec9637de5361845deb5d88f0`.
Availability is separate from that identity and from per-form binding identity.
Enabling later evidence need not change a frozen Counterweight definition.

## Opt-in SDK entry

`sewer-demons-revival/room-library/set/nautilus` exposes:

```js
import {compileReviewedRoomSetNative, createRoomSetNativeProbe,
  encodeRoomSetNativeDefinition, decodeRoomSetNativeDefinition}
  from 'sewer-demons-revival/room-library/set/nautilus';
const definition = compileReviewedRoomSetNative({
  archetypeId: 'old-drain.counterweight-side', quarterTurn: 0,
  translation: {x: 16, y: 16, h: 2}
});
const probe = createRoomSetNativeProbe(definition, definition.contextId);
const actor = probe.actorAt('standing.centre');
const result = probe.walk(actor, {direction: {x: 1, y: 0}, seconds: .1});
const save = encodeRoomSetNativeDefinition(definition);
const restored = decodeRoomSetNativeDefinition(save, definition.contextId);
```

The public readonly declarations are [set.d.mts](set.d.mts) and
[set-nautilus.d.mts](set-nautilus.d.mts). `RoomSetNativeFormId` names exactly the
six v3 forms; the current availability table is checked before SDK construction.
The new profile is `room-native-six-form-disc-v1`; movement identity is
`room-set-native-disc-slide-square-v1`. Human height1.75m/radius.25m/speed2.4m/s,
disc contacts, exact square support, actual solver segments and <=.25s inputs
remain fixed. No default-world/player setup starts on import.

Every per-form definition binds the complete set ID plus its exact source/form/
query context. `sourceContext` retains physical-root-scoped content bindings,
incoming and outgoing source exits, selected passage effects and any referenced
preceding action effects, dynamic exits, relations and unresolved records.
Conditions/effects are immutable data. They do not implement a gate or source
entry. The full original source ledger remains bound by its digest and the
unchanged pure input; these filtered records do not claim to execute that ledger.

Proper quarter turns and the explicit translation move the full finite geometry,
normals, anchors, reservations and ports together. Original local floor heights
map explicitly to derived SDK floor IDs/elevations/indices. Reverse IDs retain
original form/query/local/source mesh identity and remain within96 characters.
No mirror, rescale, wall cut, geometry repair or narrative-layer floor inference
is accepted. Pure whole-foot/lane checks precede real SDK world/interactions/
capability/binding/body validation. Full-width lane actors are separate SDK box
measurements at their actual declared2.0m or2.4m height.

The probe is stateless. `walk` returns actual contiguous public solver segments,
and refuses a whole step at an unmatched port before unsupported footprint
travel. Refusals have no motion/events. `validateRoomSetNativeDefinition`, its
text decoder and the probe constructor share bounded full reconstruction from
the fixed inputs. An external `expectedContextId` refuses swapped contexts;
resealing a changed set/source/world/body/policy/limit claim cannot make it valid.
Complete artifacts keep the8,000,000-byte/depth28/250,000-node data bound plus
actual SDK limits. Future full evidence must use per-form saves if combining
them would exceed this bound; the runtime budget is not expanded.

## The actual first example

Counterweight's original query is
`cce5cb6936dd1e0d18d75e83fafcd489e4f75eb01de735578d70ef9b77f3479f`.
Its four finite support panels and146 blockers produce150 SDK surfaces. The
authored local dry floor0 maps to native elevation2/index0 under the example's
translation. Its only ordinary port retains `TheCounterweight:exit:0`, not other
forms' identically named return ports. The inward approach at local x1.2 is
separate from the outer mating plane x1.75.

The example preserves conditional incoming `TheChokedArch:exit:1`
(`not ($archCleared)`), unconditional return, three original source effects and
the empty machine-state reservation. There is no mechanism, arch-clearing work,
clock, reward or special item execution. The measured form is not an adopted
L3 arrangement, campaign instance, neighbour or source trigger.

The installed example retains a complete definition and admitted actor restore,
six directed anchor views (four walking/two stationary), separate1m×2.4m lane
travel in both directions, an actual bent north-wall slide and short/large
unmatched-port refusals. Its report explicitly records
`completeSetNativeEvidence:false`. Five other new-entry forms remain deferred.
Their eventual proof must preserve Gauge's unsupported hatch, low choke and
Drain's finite dry margin/closed terminal/unknown Crawl and exterior endpoints.

## Replay and remaining gate

```sh
npm run check
npm test
node tools/room-library/prove-installed.mjs --core-archive <reviewed-core.tgz> --set-example
npm run test:installed -- --core-archive <reviewed-core.tgz> --evidence-dir tmp/c67-legacy-installed
node tools/room-library/prove-pure-package.mjs --reviewed
```

The exact core archive stays
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`.
The offline proof packs from an owned snapshot, installs outside source ancestry,
hashes all core/game files and audits actual public imports. `--set-example`
adds only this Counterweight case after all unchanged vault/contact/join/Sump
goldens. Without the flag the prior proof path remains the default. Reports,
archives and hashed restart sources remain in owned `tmp` output; disposable
staging/consumers/caches are removed on exit. No server or browser is involved.

The new fixed example is under
`source/room-library/evidence/native-set-interface/`. Its interface/example must
be reviewed before enabling or gathering full six-form installed evidence. No
production bundle/campaign/source gate/clock/item/renderer/Pages authority is
provided by either entry.

First-checkpoint validation: source check and516/516 regular tests, no skips;
SDK-absent packed pure metadata import; installed example with all463 core and
119 game payload files/345 real resolutions verified; every earlier vault,
contact, joining and Sump golden reproduced unchanged. The unchanged required
legacy suite passes C3/16, C4/23 with162 commands, and C5/four groups/four mid-route
restores. The example has nine human inputs (seven accepted, two boundary
refusals), eight actual solver segments, two separate full-lane inputs and17
negative cases. Its three retained artifacts are11,715-byte set identity,
293,239-byte complete checkpoints and9,179-byte report. No full six-form native
evidence was run. The toy HTTP regression helper exited0 and released its port;
all disposable package consumers/cache are removed. No preview/helper remains.
