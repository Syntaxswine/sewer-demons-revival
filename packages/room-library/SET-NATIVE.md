# Fixed v3 per-form native queries

The opt-in `sewer-demons-revival/room-library/set/nautilus` entry now enables all
six forms of the accepted v3 input. Its profile, body, solver, decoder and set/
context/binding identities are the accepted C6.7 interface. Only availability
metadata changes: each entry is enabled with code `INSTALLED_PER_FORM`.
Availability remains outside immutable identities. There is no new runtime API.

These are six independent local query worlds. They are not a physical bundle,
campaign placement, source-entry host or adoption of the Artist's arrangement.
No story gate/effect, clock, item, renderer, Pages or v4/v5/L6 input is adopted.
The original single-vault and Sump-only APIs/profiles/definitions/saves, joining
fixture, pure input packets and all pre-C6.7 goldens remain unchanged. The old
Sump entry continues to refuse its five other form IDs.

## Public boundary

```js
import {compileReviewedRoomSetNative, createRoomSetNativeProbe,
  encodeRoomSetNativeDefinition, decodeRoomSetNativeDefinition}
  from 'sewer-demons-revival/room-library/set/nautilus';
const definition = compileReviewedRoomSetNative({
  archetypeId: 'dry-service-cell.sump-vaulted', quarterTurn: 1,
  translation: {x: 16, y: 16, h: 2}
});
const probe = createRoomSetNativeProbe(definition, definition.contextId);
const actor = probe.actorAt('standing.centre');
const result = probe.walk(actor, {direction: {x: 1, y: 0}, seconds: .1});
const saved = encodeRoomSetNativeDefinition(definition);
const restored = decodeRoomSetNativeDefinition(saved, definition.contextId);
```

Readonly declarations: [set.d.mts](set.d.mts) and
[set-nautilus.d.mts](set-nautilus.d.mts). The pure `/room-library/set` entry imports
no SDK. It exposes the six IDs, availability and `getRoomNativeSetIdentity`.
An SDK-free metadata import is not a native-motion proof.

The set ID stays
`room-native-set:835b54f7b4544bd8ed2b232bd98ba95e15caf705ec9637de5361845deb5d88f0`.
It binds the original selected input/library/source ledger, Artist commit,
original query/manifest identities, body/movement and exact core identity.
Per-form definitions retain their complete source/form/query/request context,
proper rigid transforms, explicit local/native floor mapping and reverse IDs
at most96 characters. The visual manifest is a reference identity only; query
adoption does not prove rendered geometry. The set's identity scope remains
`fixed-v3-input-identity-only`.

| Form | Local floor h | Full declared lane | Physical limit retained |
| --- | ---: | --- | --- |
| dry-masonry-vaulted-bay | 0 | 1m x 2.4m | Distinct return/far collars; both unmatched |
| dry-service-cell.gauge-flat | 0 | 1m x 2.0m | Back hatch is landmark/unresolved source route |
| dry-service-cell.sump-vaulted | .6 | 1m x 2.0m | Dry raised floor; exterior/flood support unbuilt |
| old-drain.choked-approach | 0 | 1m x 2.4m | Low squeeze is not a standing port |
| old-drain.counterweight-side | 0 | 1m x 2.4m | Empty machine/state reservation; no work execution |
| old-drain.dead-letter-terminal | 0 | 1m x 2.4m | Finite dry margin; closed terminal; Crawl/water unbuilt |

The standard human remains height1.75m/radius.25m/speed2.4m/s, with <=.25s inputs.
Movement is public `disc-slide-v1`, exact conservative square support and actual
public solver segments. All segment endpoints/continuity and retained actors
are checked. Refusals have no motion/events and preserve the caller's actor.
Full1m lane actors use box queries at each actual declared height; they are
separate measurements and are not admitted as the standard human.

Source contexts retain physical-root-scoped bindings, incoming/outgoing exits,
conditions, relevant original effects, dynamic states, relations and unresolved
records. Those records do not execute source entry. Gauge's unconditional hatch
and the conditional low-choke routes remain semantically present without typed
standing ports or invented locks. Drain's Lime/Cistern identities are distinct;
its unknown Crawl inlet has no invented native endpoint. Empty reservations
remain empty. Narrative layers never become SDK floor indices.

Sump incoming toll/wading actions retain the original `TheSluiceFork:effect:1`
and `TheSluiceFork:effect:3` records, including their conditions, trigger and
source lines. Referenced action arguments resolve only within the same source
passage/path, preceding-exit line window and conditional branch. Missing or
ambiguous matches refuse rather than guessing; this is the bounded fixed-v3
association policy, not a general Twine interpreter. Source actions remain
unexecuted. Corrected Sump definitions have new context/binding identities; an
uncorrected C6.7 Sump definition refuses complete reconstruction. The separate
old Sump-only entry and all its retained artifacts are unchanged.

## Validation and bounded restore

The unchanged compiler validates the full transformed finite geometry, anchors,
body/whole-foot support and full declared lanes before public world/interaction/
capability/binding checks. No wall cutting, rescaling, mirroring or support repair
is performed. Every outward unmatched-port step is refused as a whole before
its full footprint crosses the outer collar. Finite unsupported margins remain
`NO_SUPPORT`; collision contacts are not permission to cross a semantic boundary.

Definition validation, text decode and probe construction share complete bounded
reconstruction. External context refuses a changed form/turn/translation. A
resealed world/source/floor/body/policy/limit/reverse-ID/claim cannot substitute
for the fixed original definition. The8,000,000-byte/depth28/250,000-node limit
and SDK limits are unchanged. Each retained per-form artifact is independently
bounded; there is no oversized combined runtime save and no state pruning.
A stateless query probe is not a durable campaign host or a persistence policy.

## Complete installed evidence

`source/room-library/evidence/native-set-full/` contains separate complete
checkpoints and reports per form, a shared-guard report, current Counterweight
compatibility report and the first-stage provenance ledger. Per-form checkpoints
retain all four proper-turn definitions, actual admitted path/port actors and
restores, box lane traces and real human solver traces. Reports retain encoded
world metrics/limits, reverse-mapped contacts, unmatched and finite-support
refusals, context/tamper refusals and source context. Common unchanged guards
are named `native-set-full-shared-v1` and exercised once for the shared runtime.

Ordinary body paths/contact/sliding, full declared lanes and supported restores
are separate evidence. Raised-height roof/header measurements are explicitly
unsupported contact-only queries. The distant Drain terminal is checked as a
solid by the public SDK, but no dry path to it is claimed: its intermediate
water region has no support. No saved pose is edited to claim a walked arrival.

```sh
npm run check
npm test
node tools/room-library/prove-installed.mjs --core-archive <reviewed-core.tgz> --set-full
npm run test:installed -- --core-archive <reviewed-core.tgz> --evidence-dir tmp/c67-full-legacy
node tools/room-library/prove-pure-package.mjs --reviewed
```

The unchanged core archive SHA256 is
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`.
The offline native proof packs from an owned snapshot, installs outside source
ancestry, verifies exact core/game payloads, audits reachable public imports and
executes real SDK movement. It replays every older golden against the current
package before the new matrix. The expanded full consumer has a finite five-
minute deadline; ordinary child commands retain the two-minute deadline.
All disposable consumers/staging/cache are removed in finally; restart sources,
archives, hashes and reports are retained. No preview/server is involved.

## Preserved first checkpoint

All THREE `source/room-library/evidence/native-set-interface/` artifacts stay
byte-identical. The old report's five `NATIVE_EVIDENCE_PENDING` negatives are
historical assertions about the early gate, not current availability.
`native-set-full/early-stage.json` pins that commit, original game archive
`5d28bfed9ab325098bc6fc14b9a5cb391bf44224a879b73e4c29aa407893de70`,
all eight original replay-source hashes and the three artifact hashes. Its
historical replay uses that exact archive/source stage, with no current/sibling
runtime substitution. It is never silently regenerated against this stage.

Current `--set-full` also repeats Counterweight's identical positive definition,
checkpoints and set identity. It writes `set-current-report.json`, which labels
its scope as positive compatibility and excludes the historical pending cases.
`--set-example` is the smaller current positive-compatibility proof. Without
either flag the old native proof path remains the default. Neither current
mode claims to replay the unchanged first historical report.

Complete checkpoint validation: source checks and522/522 regular tests, no skips.
The installed matrix retains24 proper-turn definitions,288 anchor views
(248 walking/40 stationary),1,420 human inputs and1,356 real solver segments,
40 declared full-height lanes/360 lane inputs,24 bent slides and76 contact
cases. There are80 whole-step unmatched-port refusals,40 exact one-nanometre
foot-overrun measurements,8 finite-Drain support refusals and40 admitted
port-actor restores. Per-form negatives total54, plus16 named shared guards.
The largest complete checkpoint file is3,178,026bytes, below the unchanged8MB
bound. Exact totals/file identities are in the manifest.
