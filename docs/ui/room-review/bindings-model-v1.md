# First shared-template source-root models

This is an SDK-free, Node-loadable **development review model**, starting at
`053f3d4ccdc351542353fab95a2c005d68b81f56`. It consumes the accepted fixed-v13
C6.16 input and complete C6.17 public catalogue. It leaves all older models,
types, reports and 169 literal resources unchanged. No HTML/report or browser
layout is introduced.

The producer has **sixteen template reports and seventeen source-root views**.
This UI checkpoint implements one overview, the one shared
`industrial.dry-cooling-store` template model, and the distinct `TheCooling`
and `TheTallowStore` root models. The other fifteen UI root models remain
explicitly pending; the producer's own complete coverage stays true.

## Public interface

```js
import {getRoomTemplateBindingInput} from 'sewer-demons-revival/room-library/bindings';
import {
  getRoomBindingCatalogue, createRoomBindingTemplateEvidence,
  createRoomBindingSourceView,
} from 'sewer-demons-revival/room-library/bindings/catalogue';
import {
  projectBindingOverview, projectBindingTemplate, projectBindingSource,
  BINDING_REVIEW_LIMITS,
} from 'sewer-demons-revival/room-review/bindings';

const input = getRoomTemplateBindingInput();
const catalogue = getRoomBindingCatalogue();
const overview = projectBindingOverview(input, catalogue);
const template = projectBindingTemplate(input, catalogue,
  createRoomBindingTemplateEvidence('industrial.dry-cooling-store'));
const coolingArtifact = createRoomBindingSourceView('TheCooling');
const cooling = projectBindingSource(input, catalogue, 'TheCooling',
  coolingArtifact, {context: coolingArtifact.context});
const tallow = projectBindingSource(input, catalogue, 'TheTallowStore',
  createRoomBindingSourceView('TheTallowStore'));
```

Concrete readonly declarations are in
[`bindings.d.mts`](../../../../packages/room-review/bindings.d.mts).
Each result is `{ok:true, view}` or `{ok:false, error, view:acceptedView ?? null}`.
`acceptedView` is an opaque fallback of the same model kind. A refusal returns
that exact object without traversing/freezing its children. It is not an
authentication source or a history guarantee. `context` pins the catalogue
context for overview/template or the selected source context for a root.
The explicit `contentId` argument also rejects a valid Tallow artifact passed
for Cooling (and vice versa). Pending roots/templates refuse with
`binding_review_model_pending`; they return no placeholder model.

Each raw producer input/catalogue/template/root artifact is passed once to its
public validator. Public constructors/validators retain source intake, alias
resolution, action association, mechanics evidence and geometry query ownership.
UI does not repeat those adapters or query paths. A projection authenticates the
complete input and catalogue independently, then binds the selected artifact's
exact ID/byte count/SHA-256/context/template reference. Swapped, incomplete,
foreign or resealed candidates refuse atomically. Options are plain data;
unknown/callback/accessor/Proxy options refuse. Error formatting does not inspect
arbitrary thrown objects.

## What the models retain

The overview retains the full original source ledger, global dispositions,
content bindings, 187 alias resolutions/172 physical roots, 245 dispositions,
688 exits, 950 effects, 42 dynamic exits, 42 protected relations and nine material
profiles. Gallery/AreaGrate, transitive aliases, unbound outcomes and unresolved
water/low/hatch/staff/exterior cases remain data with exact producer order/IDs.
Template/root bodies are independent shards; overview references do not imply
that all referenced UI root models are implemented.

The current evidence is **252 ordinary template paths, 27 full declared OWN-SIDE
template lanes/pads and 30 source-to-port associations**. Full-width INTERNAL
anchor-to-anchor paths are **not measured** here. The shared industrial template
has twenty ordinary paths and two own-side lanes, each displayed once. Reusing
its reference for Tallow creates no path or room. Original body height 1.75 m
and radius 0.25 m remain separate from lane heights (the selected template's
lanes are 2.4 m). Outer mating planes and inward approaches retain their exact
points and distinct purposes. The one finite query body lives in the template
model; query UTF-8 remains once in the producer input, never in UI models.

Both source views reference that exact template artifact. Their source
contexts, physical roots and artifact IDs differ. In particular:

| Root | Original exit | Source target | Template port |
| --- | --- | --- | --- |
| TheCooling | TheCooling:exit:0 | TheTallowStore | port.tallow-store |
| TheCooling | TheCooling:exit:1 | TheKillingFloor | port.floor-return |
| TheTallowStore | TheTallowStore:exit:0 | TheCandleWorks | port.tallow-store |
| TheTallowStore | TheTallowStore:exit:1 | TheCooling | port.floor-return |

Root-scoped associations and template-aggregate associations remain separate.
Shared `floor.cooling.local` is a donor name, not co-location, assembly/native
floor mapping or adjacency. Both floor mapping arrays remain empty.

Cooling preserves its conditional automatic `REST_TIME` and HP/maxhp entry
records. Tallow preserves the separately pinned original CORE 7..12 coin find,
fresh gate, loot reset flag, eligibility/pick/take functions and goodfind branch
as strings/data. They are not transferred between roots or invoked. Raw source
text/conditions/effects/snippets stay exact plain data: **any later HTML consumer
must escape them**. This module produces no HTML and invokes no source macro,
function, callback, item, rest, storage, clock or RNG. Stock/reservations/events
stay empty; permission, effects, source entry, adjacency, campaign, native and
render guarantees stay false.

Design revision 2 and the original visual manifest's revision 1/profile remain
separate references. Mineral null revisions/profile differences also remain
metadata. No illustration, manifest visual closure, mesh, material, generation
record or optional native evidence is adopted. The fixed-v10 wider-path report
is unchanged and supplies no substitute authority to this boundary.

## Bounds and reproduction

Every producer artifact retains 8,000,000 bytes / 250,000 nodes / depth 28 and
the existing 8,192 path-check limit. UI caps overview at 4,000,000 bytes,
template/source models at 256,000 bytes each, and each catalogue reference or
option context at 16,000 bytes. Key text counts toward these budgets. The public
canonical data boundary also applies its unchanged node/depth limits to every
model. Outputs are detached/deeply frozen; caller objects remain mutable.
No oversized combined input/model save or collection is constructed.

[`bindings-model-v1/example.json`](bindings-model-v1/example.json) is a compact,
sanitized actual-example receipt. It records four independent model hashes,
source/template references, scoped associations and limitations, without copying
the full query/source bodies. Reproduce it or export the independent models:

```powershell
node --test tests/room-review/bindings.test.mjs
node tools/room-review/bindings-model-example.mjs --check
node tools/room-review/bindings-model-example.mjs --out tmp/u49-models
node tools/room-review/check-bindings-model-compat.mjs
npm run check
npm test
node tools/room-review/prove-bindings-model.mjs --commit FULL_TASK_SHA
```

The last command uses only exact Git payload/replay bytes, installs offline
outside source ancestry and verifies every package payload and actual public
import resolution. It regenerates the four model hashes/receipt and exercises
swapped/resealed/context/pending refusals, opaque prior preservation and quiet
repetition. SDK, renderer, Three and DOM are absent; declarations are present
without a compiler-conformance claim. `npm run test:binding-review` runs a
working-tree preflight instead. Foreground children have finite deadlines;
archive, replay/restart inputs, reports and cleanup receipts survive under
ignored `tmp/u49-bindings-public-*`, while disposable stage/consumer/cache are
removed. No preview/server/browser helper is created or retained.
