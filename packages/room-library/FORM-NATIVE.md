# Selected-form native query pilot

C6.6 adds the optional public `sewer-demons-revival/room-library/forms/nautilus`
entry. The original `/room-library/nautilus`, its single-vault profile, definitions,
saves, joining fixture and all earlier evidence are unchanged. This checkpoint
accepts only `dry-service-cell.sump-vaulted`; the other five forms explicitly
refuse with `ROOM_FORM_PILOT_SCOPE` pending this pilot's review.

```js
import {compileReviewedRoomFormNative, createRoomFormNativeProbe,
  encodeRoomFormNativeDefinition, decodeRoomFormNativeDefinition}
  from 'sewer-demons-revival/room-library/forms/nautilus';
const definition = compileReviewedRoomFormNative({
  archetypeId: 'dry-service-cell.sump-vaulted', quarterTurn: 0,
  translation: {x: 16, y: 16, h: 2}
});
const probe = createRoomFormNativeProbe(definition, definition.contextId);
const actor = probe.actorAt('standing.centre');
const result = probe.walk(actor, {direction: {x: 0, y: -1}, seconds: 0.25});
const complete = encodeRoomFormNativeDefinition(definition);
const restored = decodeRoomFormNativeDefinition(complete, definition.contextId);
```

## Identity and geometry

The new definition profile is `room-native-selected-form-disc-v1`. Its movement
identity is `room-form-native-disc-slide-square-v1`: public `disc-slide-v1`
contacts, exact square-foot support, actual retained solver segments, whole-step
unmated-port refusals and inputs at most .25 seconds. The standing human stays
1.75m high, radius .25m, speed 2.4m/s. No default world, player setup or hero runs.

The source record binds C6.5's exact six-form input/library/selection/source-index,
the original query byte hash/length, form digest/revision, source-ledger digest,
Artist `039e34279b46198ccece42509cb9c270e1414afe`, and separate visual-manifest
reference. `sourceForm` retains the complete original local form. Source ports
are scoped to the selected form's physical-root bindings: `port.return` here
retains only `TheSumpVault:exit:0`, never other rooms' identically named ports.
No visual file/mesh/image or Artist arrangement is imported by this API.

All local/query coordinates are metres `{x,y,h}`. Proper quarter turns and the
explicit translation transform the entire original finite support/blocker,
anchor, normal and lane geometry together. No mirror, resize, floor extension,
wall cutting, snapping or automatic geometry repair occurs. The transformed
geometry/full declared lanes pass the existing exact pure validator before SDK
compilation. Derived IDs stay within 96 characters and retain a reverse ledger
of original form/query/local/source mesh IDs without truncating canonical names.

Sump has one authored dry floor at local +0.6m. Under `{h:2}` the explicit
`floorMapping` gives `localSurfaceH:.6`, `elevationM:2.6`, a derived native ID and
SDK index 0. The narrative L4 identity supplies no native floor index, flood
floor, exterior landing or DeepHub support. Ten finite support panels and 165
blockers compile to 175 SDK surfaces. The input remains the unchanged selected
query, SHA256 `ec81b4e76cc8e4f727694397b1d67b3777cfe13531bf2f3d04cbd6992dbd2327`.

## Actual SDK checks and restore

The compiler opens the real public world/interactions, checks capability
requirements and `validateBindings`, validates the three standing/story anchor
views, and records actual encoded-world bytes/limits. Separate SDK default-box
measurement actors validate the full 1m-wide by 2.0m-high lane, its supported
inward landing and sweep to the exact own-side edge. Their larger body is not
accepted as the ordinary human by the probe. The port plane itself is not a
standing centre and supplies no outboard support.

`walk` is a stateless candidate query. It combines actual public disc contact
segments with exact square-foot union coverage and public SDK floor/body checks
for each segment. Outward crossing at an unmatched collar refuses the complete
step with `ROOM_PORT_UNBOUND`; no semantic refusal becomes a sliding fallback.
Success retains the actual contiguous bent solver path in `motion`, bound to
the definition and resulting actor revision. Refusals have no motion/events.
The query creates no source visit, rest, clock, loot, gate effect or story action.

`validateRoomFormNativeDefinition` reconstructs the complete expected definition
from fixed original inputs and its explicit request; a self-resealed hash cannot
replace geometry, source, body, capabilities, reverse IDs or limits. Constructor
text/object validation and the text decoder share that bounded path (8,000,000
UTF-8 bytes, depth 28, 250,000 nodes plus actual SDK limits). An optional external
`expectedContextId` refuses a different transform/source context. Actors retain
the derived context-specific ID/body/floor, so old-context actors also refuse.
Old single-vault and new per-form definition shapes reject each other's decoder.

This is not a game host, persistence transaction, save-receipt protocol or
connected campaign assembly. Retained checkpoints include the complete four
definitions plus actual actors, inputs/results, lane measurements and restore
evidence; restored near-edge actors came from admitted walking, never pose edits.
Negative roof-overlap poses are separately labelled contact-only measurements
at unsupported height; the ordinary probe refuses them as `ROOM_FORM_FLOOR`.

## Reproduction

Use the same reviewed core archive, SHA256
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`.
The offline installed-room proof packs from a separate owned snapshot and installs
outside source ancestry, verifies all 463 core payload hashes/metadata and every
game payload file, audits real reachable imports and refuses a private SDK path.
It runs the original vault/contact/joining cases unchanged before this pilot.
Its disposable staging, consumer and cache are removed on exit; archives,
hashed proof/restart sources and reports stay under an owned `tmp` directory.

```sh
npm run check
npm test
node tools/room-library/prove-installed.mjs --core-archive <reviewed-core.tgz>
npm run test:installed -- --core-archive <reviewed-core.tgz> --evidence-dir tmp/c66-legacy-installed
```

The Sump packet is `source/room-library/evidence/a5-sump-native/`. It distinguishes
24 directed path views (16 walked and 8 coincident/stationary), four actual full
lane sweeps with return travel, four complete definition/actor restores, actual
wall/corner/roof contacts and eight short/large unmatched-port refusals. Negative
tests cover resealed definition/context/source/profile/budget changes and the
public SDK's actual encoded-world byte limit. No new campaign instance, source
entry, special item, neighbour, bundle, renderer or Pages authority is provided.

Pilot validation: source check and 511/511 regular cases, no skips; extended
offline installed-room proof (463 core files, all 112 game payload files, 326
actual resolutions) and required legacy C3/C4/C5 installed suite. The new pilot
executes 96 human walking inputs/92 actual solver segments, 24 full-lane inputs,
16 wall/corner/roof cases, eight boundary refusals and 25 negative cases. The
maximum accepted comparison world reaches width 4096m/height 2048m without
clipping; over-limit requests and an actual oversized encoded SDK world refuse.
All earlier vault/contact/joining output bytes reproduce unchanged. One early
negative test expected a step error for NaN; its retained failure log records
the actual earlier `INVALID_NUMBER` refusal, and the corrected test preserves
that data-boundary behavior. No geometry or movement change addressed that test.
The task-created toy HTTP regression child exited 0 and released its port.
No server, renderer, browser or retained helper is used by this pilot.
