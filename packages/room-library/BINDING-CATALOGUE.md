# Seventeen source bindings over sixteen templates

The opt-in `sewer-demons-revival/room-library/bindings/catalogue` entry exposes
complete **pure source-root views** for the accepted c383/e871 v13 input. It
reuses `getRoomTemplateBindingInput()` from the older public `/bindings` entry.
No original bytes, input/context IDs, first artifacts, first availability or
first completeness flags change. PumpRoom/v14 is not selected.

```js
import {
  getRoomBindingCatalogue, createRoomBindingSourceView,
  createRoomBindingTemplateEvidence, encodeRoomBindingCatalogueArtifact,
  decodeRoomBindingCatalogueArtifact, createRoomBindingCatalogueStore,
} from 'sewer-demons-revival/room-library/bindings/catalogue';

const descriptor = getRoomBindingCatalogue();
const sump = createRoomBindingSourceView('TheSumpVault');
const report = createRoomBindingTemplateEvidence(sump.rootBinding.archetypeId);
const saved = encodeRoomBindingCatalogueArtifact(sump);
const restored = decodeRoomBindingCatalogueArtifact(saved, sump.context);
const store = createRoomBindingCatalogueStore({saved, context: sump.context});
```

All returned objects are detached from caller input and deeply frozen. The
common decoder reconstructs the complete expected descriptor, template report
or root view from the pinned public input; matching a resealed caller hash is
insufficient. A context pins a source root or the global descriptor/template
context. An explicitly unpinned store accepts any valid current artifact.
Memory replacement is atomic; no persistence callback is accepted. Caller
objects are not frozen or mutated. Outer Proxy options are refused before
traps, checked option values are captured once, and hostile thrown values are
contained without prototype/message/diagnostic traversal. Genuine own public
error codes survive safe normalization. These checks do not authenticate save
history or sandbox arbitrary host code/process-wide intrinsic replacement.

## Three bounded artifact kinds

`RoomBindingCatalogue` references the original complete input, its exact byte
identity, sixteen template shards and seventeen root-view shards. It retains
all source inventory IDs/resolutions and the complete source ledger digest.
The unchanged input contains the full original ledger and original query UTF8
once. The current descriptor/shards carry no query UTF8 copies or new meshes.

`RoomBindingTemplateEvidence` contains the complete form, exact query/manifest
references and **unchanged public `inspectRoomPaths` report**. Aggregate port
associations remain aggregate. Cooling/Tallow reuse one cached template report.
Ordinary paths use the fixed 1.75m/.25m human square-foot query profile.
Own-side lanes and inward pads retain their declared 1m width and actual
1.90/2.0/2.4m height, validated by the complete public library. The outer mating
plane is not an isolated landing. Full-width internal anchor-to-anchor paths
are explicitly **not measured** in this boundary; ordinary paths do not prove
them. No unproved path is labelled impossible. Counts are local query work,
not source routes, native motion, transformed proof or campaign variation.

`RoomBindingSourceView` projects bindings through the selected physical root.
Co-located source views and alias chains remain distinct inside that root;
AreaGrate is retained at `story.area-grate`, not constructed as another room.
Related ending/action passages retain separate unbound dispositions/effects.
Incoming/outgoing source rows keep their original IDs, conditions and targets.
Preceding action arguments are resolved uniquely inside the same passage,
source file, condition branch and previous-exit line window, never by global
text matching. Owned effects, unbound narrative effects and incoming action
effects are separately named. This includes both SluiceFork toll/filth branches.

Counterweight's gated entry and unconditional return remain different rows;
LAF has two source exit IDs at one public-front port; Lime has near/far ports.
Cooling rest and Tallow's CORE fetch/action/reset source evidence stay separate.
Raw macros/CORE snippets are data, not a general interpreter. Query floor names
do not grant assembly/native floors or adjacency. Sump's raised local floor is
retained. Crust's low physical visual mesh and empty-air query envelope remain
separate authorities through the original limits and manifest identity. No
rendered geometry is certified by a query hash.

Hatch/low choke, staff/countertop, overhead, wet/Crawl/terminal and external
counterparts remain unbuilt or explicitly unbound. Ports only associate source
rows with an own-side approach; they do not evaluate permission, emit source
events or provide destination support. All reserves remain empty. There is no
SDK, source execution, item, mechanics, native floor, campaign or renderer grant.

## Reproduction and limits

Run `node tools/room-library/prove-binding-catalogue.mjs --complete` from an
exact Git snapshot. It packs a deliberately sanitized game payload, installs
offline outside source ancestry, checks every payload hash and reachable
public import, asserts SDK/renderer/Three/DOM absence, and regenerates every
current shard/descriptor/report plus all six historical first artifacts.
All references must exist and match exactly. Replay sources, archive, outputs,
finite child deadlines and cleanup records are retained. No server is needed.

Every saved artifact uses the unchanged 8,000,000-byte / 250,000-node / depth28
boundary; constructors and load share it. Template public path work retains
its 8,192-check bound. The reports record actual bytes, nodes, depth and work;
their cross-file sum is storage, not an oversized runtime save. Neither query
text duplication nor an enlarged budget is used. Older public APIs and native
proof closures are untouched.
