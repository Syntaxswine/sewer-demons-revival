# Six individual query forms

The additive C6.5 selection is `reviewedRoomSetSelection` on the public
`sewer-demons-revival/room-library` entry. It pins the accepted Artist commit
`039e34279b46198ccece42509cb9c270e1414afe` and the root v3 selector at
`3f953fd4d6f2ab5b181a3916200206447f52b1d9`. `files` identifies fourteen
original UTF-8 files by role, original Git commit/path/hash, byte length and
sanitized snapshot path. `expected` retains the normalized design/library
identity and source coverage counts. Only the separate normalized design copy
may fill null `evidence.authoringCommit`; the original stays untouched.

The fixed early interface provides `getReviewedRoomSetExample()`: the
actual Counterweight form, its original query bytes/parsed geometry, source
binding and unresolved records. Its `completeSetValidated:false` flag describes
that example's deliberately limited scope. Complete input and local evidence now
have separate APIs described below; the frozen example is unchanged.

Positions use local query metres `{x,y,h}`, with horizontal x/y and h up.
`floor.counterweight-side` is a shell-local floor, not L3 or an SDK floor index.
The return port's mating plane is x=1.75; its inward approach is x=1.2. The
declared 1m-wide by 2.4m-high lane is checked against the original finite support
and blockers. An isolated mating plane supplies no outboard landing. Quarter
turns are proper rotations, never mirrors or rescaling. Empty reservations
create no machinery, item or source state.

The complete selection includes two service forms with 2.0m port headroom and
four vault/L3 forms with 2.4m port headroom. Query and visual-manifest hashes are
distinct. Manifests reference a separate visual closure; no mesh/image import
or rendered-geometry proof follows from this boundary. The Artist arrangement
is not consumed. Existing reviewed single-vault/native APIs and fixtures remain
unchanged. No campaign placement, source entry, SDK, renderer or gameplay is
provided here.

Reproduce the early selection from immutable Git objects:

```sh
node tools/room-library/select-reviewed-set.mjs --check
node --test tests/room-library/reviewed-set-example.test.mjs
```

Early checkpoint validation: source check; 489/489 regular tests, no skips;
offline `node tools/room-library/prove-pure-package.mjs --reviewed`, including
the actual example self-import and SDK absence. The toy HTTP regression helper
exited 0 and released its port; the offline consumer/cache were removed.

## Complete opt-in packet

`getReviewedRoomSetInput()` reads fourteen shipped original files. The explicit
`createReviewedRoomSetInput(files)` accepts exactly those source-path keys and
UTF-8 strings/byte arrays. Both validate every byte length/hash, retain original
text, fill only the normalized authoring commit, validate the complete library
and bind the separate visual manifests. `validateReviewedRoomSetInput(value)`
rebuilds from the original bytes rather than trusting a self-resealed digest.
All returned data is detached and deeply frozen. The normalized design digest
is `76837da48881120940c320b49ee1446117d8ed459aba2ed0580a8f48967bc22b`;
library ID ends `97e2bc45973feec580fae06bfde1ba68d5515f52b16a8c132aa22b0e1881a295`.

`createReviewedRoomSetPacket(input, {pathCheckLimit?})` produces the complete
input plus six `forms`. Each form retains its local paths, anchor/port readiness
and four independent proper-turn comparison placements. Each placement names
the translation, determinant, transformed geometry digest, explicit local-to-
evidence floor map, path endpoints, and full shell-owned port lane envelope.
Coordinates in `local` use the original shell frame. Placement points use
transformed query metres; `evidenceFloorId` is a comparison identifier only.
There is no common connected assembly or native floor assignment. Sump's local
floor remains +0.6m; its comparison floor is +2.6m after the declared +2m offset.

The packet proves 72 local directed paths and 288 rotated path witnesses in
24 comparison placements. Forty lane checks use full 1m width and the declared
2.0m or 2.4m height, independently of the 1.75m actor. The work count is 508;
the default path-check limit is 8192. An explicitly lower limit is included in
packet identity: 508 succeeds and 507 refuses. These are conservative rectangle-
union and swept square-body queries, not SDK movement or a navigation mesh.

`sourceCoverage` and the complete input library preserve all nine levels, 187
art/source identities, 245 passage dispositions, 15 direct aliases, 42 protected
relations, 688 exits, 950 effects and 42 dynamic exits. `sourceRoutes` accounts
for each original exit: 9 story-only, 54 co-located and 625 unbound; every entry
has `sourceEntryBound:false`. Original conditions/actions/effects remain in the
source ledger. No source handler, reward, clock, gate or ending executes.

Gauge's back hatch and Choked's low squeeze are landmarks/unresolved boundaries,
not standing ports. Sump supplies no outside/flood support. Drain supplies only
the finite dry return margin, with neither water floor nor a Crawl inlet. Great
Sink/Cistern/Catchbasin/DeepHub counterparts are unbuilt. Even the individually
measured L3 forms have no adopted bundle/common floor or source trigger here.
`campaignInstances` and `sourceRouteBindings` are empty. Rotations are comparison
evidence, not procedural or seed variation.

## Complete restore and failed candidates

`encodeReviewedRoomSetPacket` / `decodeReviewedRoomSetPacket` validate the full
original input, recompute local evidence and compare the complete artifact.
The optional context is exactly `{selectionId,libraryId}`, defaulting to this
fixed v3 selection. Wrong context, source bytes, geometry, visual references,
paths, body, limits or claims refuse even if their digest is resealed. The
shared data boundary limits complete saves to 8,000,000 UTF-8 bytes, depth 28
and 250,000 data nodes, with the existing geometry/path budgets unchanged.

`createReviewedRoomSetStore({saved?,context?,persist?})` uses that same decoder
for constructor restore and `load(text)`. `generate(options)` builds the fixed
packet; it never generates a campaign. A synchronous persistence callback must
return literal `true` for the complete candidate save before acceptance. A
refusal, exception, Promise, malformed/oversized candidate or reentrant request
keeps the prior accepted complete artifact. No automatic disk service is
created, and no per-step durability is claimed.

Real Promise results receive value-discarding fulfillment/rejection observers
before refusal, so a later rejected write does not escape as an unhandled
rejection. The store never awaits or adopts asynchronous acceptance. Arbitrary
thenables are refused without reading their `then` property; Promise instance
overrides of `then`/`catch` are not invoked. The process-wide rejection policy is
unchanged. Isolated children under Node's strict rejection mode cover resolved,
rejected, async/deferred-rejected and shadowed-observer Promise results, plus a
throwing thenable getter, including later event-loop continuation and exact save
preservation.

```js
import {getReviewedRoomSetInput, createReviewedRoomSetPacket,
  encodeReviewedRoomSetPacket, createReviewedRoomSetStore}
  from 'sewer-demons-revival/room-library';
const packet = createReviewedRoomSetPacket(getReviewedRoomSetInput());
const completeSave = encodeReviewedRoomSetPacket(packet);
const store = createReviewedRoomSetStore({saved: completeSave});
console.log(store.snapshot().forms.map(form => form.archetypeId));
```

Reproduce selected original bytes, complete evidence and offline public package:

```sh
node tools/room-library/select-reviewed-set.mjs --complete --check
node tools/room-library/reviewed-set-scenario.mjs --check
node tools/room-library/prove-pure-package.mjs --six
npm run check
npm test
```

The proof packs/installs only the game, offline, outside source ancestry; it
asserts core/renderer/Three absence, hashes every installed game payload file
and audits the actual reachable public pure import closure. No optional native
module is reached. New room payload is restricted to the selected query,
manifest, design/selector and sanitized example/source metadata. No new room
image, raw generation record, Artist arrangement, test/evidence/tooling file or
machine path is packed. Existing game payload/art is unchanged. The proof
retains its archive/report under an owned `tmp/c6-pure-package-*` directory and
removes the disposable consumer/cache on exit. It runs no server.

Original complete checkpoint validation: `npm run check`, 500/500 regular tests with no
skips, exact 16-file Git selection reproduction, exact scenario reproduction,
and the offline `--six` proof (108 installed game files). The committed complete
packet is 2,998,588 UTF-8 bytes, SHA256
`7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8`.
Both task-created toy HTTP test lifetimes exited 0 and released their ports.
No preview/server or disposable package consumer/cache remains running.
The optional native tools, definitions, input selection, body/movement profile,
pins and all previous evidence remain unchanged; their installed cycles were
not repeated for this pure input/local-query addition.

Promise-refusal correction validation: source check and 506/506 regular tests,
including six isolated strict-rejection children; the Architect's async-reject
reproducer continues to the next event-loop turn and exits 0. The offline pure
`--six` proof passes with the same complete packet hash/bytes and source/input
identities. All temporary child processes exit; the latest toy HTTP helper
exited 0 and released its port.
