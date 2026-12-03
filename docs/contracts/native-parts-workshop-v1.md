# Native parts workshop: first complete round trip

UI owns this bounded implementation in a fresh branch/worktree at the published
Architect brief commit. The user requested the next step after acceptance of the
native LimeVault kit: workshop selection, placement, editing, history, save/reopen
and actual mesh/material presentation. Preserve the completed kit and its fixed
review packets. Prior UI/Coder reports remain separate queued reviews.

Build a separate, portable **Nautilus parts workshop reference host** in Revival.
Use the implemented public engine contracts; keep the Nautilus checkout and
worker checkouts read-only. This host is concrete integration work that the
Nautilus Architect can later adopt through a reviewed full commit. It does not
add this collection to the inherited shared map workshop or change its formats.

## Fixed inputs and ownership

Select the accepted art producer `a2ead7cb6462c302731e15ca5e763fb390b16932`,
parent full kit `5440842ce8861acab618be8e8c291cec45a34b35`, integrated at
Architect `280c9582da1d31c72d1b249fcb50bc5e0580befd`. The selected
`assets/room-archetypes/lime-vault-native-kit-v1/kit-v2.manifest.json` supplies
twelve definitions, thirty visual entries, both recipes and the complete
resource references. The [current usage card](../art/room-archetypes/lime-vault-native-kit-v1/visual-v2/USAGE.md)
and [acceptance](../reviews/2026-12-02-a6-native-kit-complete.md) explain
coordinate conversion, versions, floors, costs and remaining limits.

Use the unchanged core and renderer selections in `source/nautilus-selection.json`
and `source/renderer-selection.json`: full engine commit
`5d19e6198b25e14ef98caf8dbad04ba739f96506`, core archive SHA256
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`,
renderer archive SHA256
`f77525b924661a3a58b404c31cbe04a9468945c119855fdb5d23d6920f77f02c`.
Import only the public `@nautilus-engine/core/parts` and required other public
core entries, plus the existing public renderer Three namespace. No private
engine implementation import, second Three instance, CDN, moving branch or
sibling-runtime dependency. Do not adopt the newer observed engine checkout.

Own new `apps/native-workshop/`, `packages/native-workshop/`,
`tools/native-workshop/`, `tests/native-workshop/`, `source/native-workshop/`
and `docs/native-workshop/`. Root `package.json` may gain only the needed additive
optional exports, explicit data whitelist and workshop build/test commands;
include meaningful workshop tests in the ordinary test command. Do not rewrite
existing browser/phone tools. Reuse their public utilities where useful, or
write isolated workshop tools. No prior art, source catalogue, selector, save,
API, provider, pin, engine source, Pages or publication change is assigned.

UI is accountable for the complete host, including its retained authoring service,
presenter and evidence. Choose routine internal module structure independently.
Raise a real public-contract or shared-meaning conflict early; do not multiply
unsupported adapters or silently expand this assignment.

## A real workshop workflow

Register the exact selected kit in this host's explicit asset registry. Present
searchable parts with readable names, native dimensions, versions and actual
mesh/material previews. All twelve definitions and their declared finish choices
must be available. The registry's asset/resource identity remains distinct from
an authored instance and from compiler-generated query IDs.

Provide a clear 3D workspace with the one-metre horizontal grid and explicit
ground floor. A user can select and place a part, select the placed instance,
translate it, apply a proper quarter turn, inspect/edit its declared bounded
parameters, change a supported visual finish, and delete it. Provide undo/redo
and a complete save/export and load/reopen path. Useful direct numeric placement
controls are sufficient; do not add a complex gizmo framework before this complete
round trip works. Routine editing must not require editing raw JSON.

Use the actual public parts document/compiler as authoring authority. Maintain
one retained command/history service for human controls and any programmatic
commands. Commit a staged candidate consistently across the document, compiled
identity, visual choices, selection and undo/redo state. Unknown/invalid edits,
failed resource loading, stale async preparation and declined saves preserve the
last accepted state. Preserve incomplete authored work with actionable diagnostics
instead of silently dropping geometry or replacing it with an old success label.

Definitions stay immutable and content-locked. Placing a part allocates a new
authored ID; deleting or loading never reuses a compiled ID as an authoring key.
There is no scale, mirror, arbitrary rotation, inferred upper floor or invented
source connection. The bounded `mountH` parameter can present a load on its
measured shelf while the instance still binds to the explicit ground floor.
Unsupported floor placement must produce the engine's real refusal.

Keep host visual selection outside strict engine definitions/documents. A save
must preserve the complete supported parts document, exact registry/definition
and visual resource identities, per-instance finish choices and relevant host
state. Reopen validates the complete bounded input and exact resources, recompiles
through the same public boundary and prepares presentation before adoption.
Never trust a serialized compiled scene as authority. Document whether history
is retained across reopen; do not imply that current-state persistence saves a
history it omits. Do not enlarge the engine's existing limits or silently evict
history to fit a candidate. Preserve the previous state on budget refusal.

Keep both original recipes available. An independently loaded neutral fixture
uses the same registry and resources without an original-game checkout, editable
model source or authoring-tool dependency. LimeVault source associations and rest
code remain inert provenance; neutral storage inherits none of them.

## Present the actual assets

Render the selected component glTF geometry, normals, UVs and materials using
the one borrowed public Three namespace. Respect the complete authored transforms,
native pivots, quarter turns and `mountH` exactly once. Preserve visible material
scale, base-colour/normal bindings, colour space and the selected PBR semantics.
Reject unsupported glTF features explicitly. The accepted static glTF subset is
sufficient; no animation, rig, generic importer or new engine renderer API is
required. A query-box overlay may aid inspection, but boxes are not the art.

Stage and verify the full reachable glTF/buffer/image closure before successful
installation. Changed or missing buffers, unknown finishes and mismatched content
versions must refuse without leaving a success report or replacing the active
workspace. Use cancellation/current-selection guards for async loads. Shared
geometry/material leases must have explicit ownership, disposal and context-loss
behavior. Dispose only host-owned resources and subscriptions.

Use clear editor lighting and a useful camera. Include a room view approaching
the accepted composition, plus a neutral/clay inspection mode if helpful. Do not
hide absent textures or distorted geometry behind lighting. Browser presentation
is assessed separately from the offline Blender renders.

Arbitrary user edits do not inherit the original populated-room clearance proof.
Label the original measured fixture limits accurately; a newly placed shelf or
sack creates no standing floor or guaranteed route. Source entry, player motion,
navigation, gameplay, performance and publication are outside this assignment.

## First checkpoint and completion evidence

First produce one fixed narrow vertical slice: discover/select the actual shelf
and weighted-burst@1.1.0, place them over real floor tiles, render their actual
materials, move/turn one instance, undo/redo, save and reopen the same content.
Include its runnable browser artifact and literal public compiler evidence.
Continue the bounded complete host after that local check; do not wait for
per-button or per-asset approval. Send the checkpoint for an early interface
review and raise any real blocker. No placeholder full-workshop API is needed.

For the complete delivery prove:

- All twelve exact definitions are selectable, both original fixtures load, and
  an independent neutral invocation uses the same kit. No visual/source data is
  silently substituted or copied from a worker checkout.
- An actual browser interaction sequence selects, places, moves, turns, changes
  a declared parameter/finish, undoes/redoes, saves, replaces the workspace and
  reopens it with exact authored IDs, versions, transforms and content locks.
- The viewport shows actual meshes and textures; verify representative decoded
  positions/UVs/indices and material bindings against the selected closure, not
  merely a screenshot or a count of boxes.
- Genuine failures preserve state: unsupported scale/rotation/floor, unknown or
  changed definition/finish, changed/missing visual buffer, invalid/oversize save,
  stale async selection and failed persistence. Include at least one late asset
  failure and one public compiler refusal through the real UI/service boundary.
- Repeated scene replacement and disposal leave no owned render loop, event
  listener, resource lease or temporary server behind. Borrowed providers survive.

Build from separate byte-verified offline public installs and immutable Git
asset inputs. Audit actual module/resource closure and retain a portable build,
complete restart inputs, notices, selected hashes and concise usage instructions.
Keep project-specific data, registry metadata, renderer code and resource costs
separate. The main game package does not acquire the whole art/source archive.

Run `npm run check`, `npm test`, focused workshop tests, its outside-ancestry
package/browser proof and the required unchanged `npm run test:installed` against
the exact core. Review the actual desktop workflow, history and reopen. Preserve
old outputs; name sandbox permission failures separately from final passing
proofs. Changes to accepted art are not assigned; run the accepted-art checker
if such a change becomes necessary and first raise the ownership conflict.

Track finite helper lifetimes and preserve restart records. Stop diagnostic
servers after review and verify exact PID/creation identity and released ports;
register any deliberately retained preview under the user's lifecycle policy.
Return scoped fixed commits with checks, actual views, reproducible limitations
and the complete source/intake card. Keep protected independent work separate.
