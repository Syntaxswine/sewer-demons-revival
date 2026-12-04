# Native parts workshop · first headless candidate

This is a separate Revival reference host, starting at exact
`afc4f96ecaf6f5bf4e4b905c34376fe37dd598f3`. It does not install this kit into
the inherited shared Nautilus map workshop. Existing game/phone/room-review,
Artist files, source selectors and both engine pins remain unchanged.

**Full browser acceptance remains pending.** This UI chat's inventory returned
no browser providers and its explicit hidden in-app request returned
`Browser is not available: iab`. No visible desktop fallback, reset, server or
takeover was used here. The Architect independently exercised real rendering,
editing/history and IndexedDB Save/Reopen in its hidden browser; the literal
positives, remaining cases and bounded numeric correction are recorded in
[NW-F2.md](NW-F2.md). Headless tests do not establish those browser results.

## Implemented boundary

`sewer-demons-revival/native-workshop` exports `openWorkshopRegistry`,
`createWorkshopService`, `createStarterDocument`, `workshopSelection`,
`WORKSHOP_LIMITS` and `WorkshopError`. Concrete readonly declarations accompany
the optional installed-core entry. The browser entry is
`sewer-demons-revival/native-workshop/browser`, exporting `mountNativeWorkshop`.
There is no claim that declarations were checked by a TypeScript compiler.

`openWorkshopRegistry({readResource})` binds the exact reviewed manifest, twelve
strict public definitions and two recipes. The reader supplies actual bytes;
each requested file is checked against its exact length/SHA256 before use.
Opening verifies manifest/definitions/recipes. Visual preparation verifies the
entire reachable component glTF/buffer/image closure for that candidate; it
does not label unread files as runtime-verified. The offline build/proof and
finite server independently verify every file in the whole selected closure.

One retained `createWorkshopService({registry,prepare,persistence})` owns the
accepted document, actual public compiled scene, per-instance finish choices,
selection, monotonic authored-ID counter and undo/redo. Human controls call its
`dispatch` method; consumers/programmatic agents use that **same** service.
Commands require the current outer `expectedRevision`. They are `place`, `edit`,
`select`, `delete`, `undo`, `redo`, `clear-history`, `starter`, `recipe`, and `load`.
`save`, `reopen`, `exportSave`, `read`, `inspect`, `subscribe` and `dispose` are
implemented capabilities. Neither a source action dispatcher nor a generic
callback/script command exists. A browser mount exposes inspection controls,
not the presenter's private prepare/scene-installation capability.

The public `createPartsDocument`/`openPartsDocument`/`compileParts` boundary is
the authoring authority. Definitions stay immutable and content-locked. An
instance gets an `authored-N` identity, never a compiled query ID. A staged
candidate is compiled and its visual lease fully prepared before synchronous
activation. The accepted pointer/history changes only after activation succeeds.
Late failures, cancellation, superseded preparation and stale revisions retain
the exact prior accepted object. Failed candidates return a detached
`rejectedDraft` and diagnostics; the UI leaves unaccepted edit fields available
and reports refusal rather than silently dropping a part.

The host supports one explicit ground floor at h0. Editing an instance to an
unavailable h2.12 reaches the public compiler's `MISSING_PART_FLOOR` refusal.
An imported additional-floor context is separately refused by the host profile.
Scale, mirroring and arbitrary rotation are not silently normalized. No shelf,
bag, bank, mount parameter or preview creates a standing floor or route.

## Current-state persistence and history

`exportSave()` returns the whole supported strict parts document, exact registry
and resource ledger, per-instance finishes, selection, origin/modified flags,
authored counter and compiled identity/definition locks. Serialized compiled
geometry is never loaded as authority. Reopen captures/validates the whole save,
recompiles and verifies locks/identity, prepares assets, then adopts through the
same service. The current-state save **does not serialize undo/redo**. Reopening
is one undoable replacement in the current session; a fresh service has no
previous session history. Camera/clay inspection settings are temporary.

The browser's checkpoint uses one host-owned IndexedDB store. A declined or
superseded save does not mark the current state saved. File export/open is also
implemented. History has explicit separate limits: 32 total snapshots and4MB.
It is never silently evicted; a full history refuses until the user explicitly
clears it. Commands are separately32KB; complete saves8MB, current host data1MB,
and host copies100,000nodes/depth24. Public engine limits remain unchanged,
including256 instances/8MB parts input/1MB host budget.

## Actual mesh/material presenter

The presenter imports exactly the existing public
`@nautilus-engine/renderer/render-effects/three` namespace. It loads selected
component glTFs, not compiler boxes or assembled scene substitutes. All native
positions, normals, UV0, indices and glTF node transforms are retained. The
Artist already converted native(x,y,h) to glTF(x,h,y) with reversed winding.
The host adds native instance translation, negative Three-Y quarter turn and
the declared `mountH` once. Child transforms compose without treating a parent's
mount parameter as an extra authored floor/child translation.

PBR base factors are linear; base-colour textures use sRGB, normal textures use
no colour conversion. `flipY=false`, glTF repeat/default filtering, roughness,
metalness, double-sided flags and normal-map scales are preserved. Only the
selected static indexed-triangle subset is supported; extensions, animations,
skins, unsupported samplers/materials and invalid accessor ranges refuse.

Templates share owned geometry/materials by exact definition/finish. Textures
share explicit reference-counted leases by image identity/colour role. Staged
and active scenes each hold leases. Failure/cancellation/replacement releases
only their own leases. Palette/finish changes cancel pending previews.
`dispose` cancels the owned RAF, detaches listeners/observer, releases bitmap/
texture/geometry/material leases and closes the checkpoint. Borrowed renderer
and canvas survive with their size, tone mapping, colour space, parent and
accessibility attributes restored. Context loss retains accepted authored work
and pauses new installations; restoration resumes the owned render loop. The
context-loss/disposal case is a headless renderer/DOM double, not a GPU test.

## Build and inspect

From this exact Git checkout, with the two byte-verified offline archives:

```text
npm run check
npm test
npm run test:native-workshop
python -B tests/native-workshop/portable_cases.py
node tools/native-workshop/build.mjs --commit FULL_TASK_SHA --out tmp/workshop-fixed --core-archive CORE_TGZ --renderer-archive RENDERER_TGZ
python -B tools/native-workshop/portable.py --site tmp/workshop-fixed --out tmp/workshop-first-portable.zip
```

Build uses fresh offline installs outside every Git ancestry, hashes all game
payloads and core/renderer provenance, audits actual public module resolutions,
replays the shelf/burst edit/history/reopen and a real compiler refusal, loads
both recipes, and verifies all94 selected resources. Browser modules are copied
without changing engine bytes. Art is read only from the selected fixed Artist
Git object, never a moving worker checkout. Archive/source/restart/proof/failure
records survive removal of the exact disposable consumer/stage/cache. Every
foreground child has a finite timeout. Existing named output packets are never
overwritten or deleted to make a later build pass.

The portable ZIP includes `site/`, its external hash receipt, the finite server
source and a usage card. With a hidden browser available, create an empty run
record directory and run the included GET/HEAD-only loopback server in the
foreground with a maximum30-minute deadline. It verifies all artifact hashes
before binding and serves immutable verified bytes from memory. A retained
background use must be hidden, have exact PID/creation/port/restart ownership,
be registered under the user's helper policy, and stop immediately after review.
No server was started for this blocked candidate.

The preserved first ZIP attempt exposed Python's ordinary Windows path limit
on a deep, existing vendor notice. The task-owned path helper uses the extended
Windows namespace and checks each component/regular-file identity before reading;
it keeps containment, alias and hash guards. It does not omit the long notice.
The focused Python regression covers that path, escape refusal and hardlinks.
The packager also extracts every actual ZIP member into a verified outside-ancestry
temporary directory and checks all bytes before cleanup. Python extraction to
a deep Windows location should likewise use its extended `\\?\` namespace;
the included server/path helper preserves the deep original notice names.

The required unchanged legacy proof is:

```text
npm run test:installed -- --core-archive CORE_TGZ --evidence-dir tmp/native-installed-01
```

Its original selector serializer may run; the before bytes are preserved and
the selector meanings/bytes checked after the proof. Diagnostic evidence stays
under ignored task paths, not the existing source evidence directory.

## Pending actual browser sequence

1. In the real starter, find/select Shelf, preview its actual mesh/material,
   and place it at x4.3/y4.5/h0/turn0 over the actual native floor tiles.
2. Select weighted-burst@1.1.0, set x4.8/y4.9/h0/mountH0.2, preview/place it.
3. Select a placed instance, translate it and use Turn+90°. Undo and redo.
   Edit mountH within its declared range. Select a wall/floor finish and apply.
4. Save checkpoint/export. Replace with Starter or Neutral, then reopen. Check
   exact authored IDs, versions, transforms, finishes, locks and compiled ID.
5. Exercise h2.12 refusal through Apply edit, retaining the prior accepted view.
   Inspect a loaded asset failure without installing a false success state.
6. Load the207-instance LimeVault and independent60-instance Neutral recipes;
   inspect all twelve parts/finishes, room-entry view, actual curved vault and
   cloth, neutral/clay inspection and resource counters.
7. Review repeated replacements, preview cancellation, unmount/reopen and
   native context behavior. Capture real views before a risky operation; close
   only owned tabs and exact helpers/ports afterward.

No browser readability, actual IndexedDB/UI completion, physical touch, native
motion, new source/rest/CORE effects, player/campaign, FPS or publication claim
is inferred from the headless evidence. Other rooms and newer engine inputs
remain outside this host.
