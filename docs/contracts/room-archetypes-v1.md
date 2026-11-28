# Reusable room and campaign assembly boundary v1

Architect assignment, 2026-11-28. This is the next implementation boundary,
not a claim that all nine levels have physical maps. The existing
[overmap](run-overmap-v1.md), [native assembly](native-assembly-v1.md) and
[Hellmouth walking](hellmouth-walk-v1.md) contracts remain in force.

## Scope and identity

The unit of reuse is a measured room form, its compatible ports and its material
roles. A source location binds that form to its own passage identity and
protected relationships. Reusing a chamber does not reuse its story, occupants,
rewards or inventory. Room-specific special items are deferred. Reserve named
placement anchors or empty zones where useful; do not create items, loot tables,
new mechanics or item-dependent progression in this tranche.

The accepted reference set is Artist commit
`99a453321b27103f3a2c590e74ccb62502a57869`, selected in
[the input ledger](../../source/room-art-selection.json). It contains 187
illustrated canonical entries, 245 passage dispositions and 228 retained image
versions. Canonical entries include co-located scenes and approaches, not 187
independent physical rooms. Preserve source IDs, original bytes and the
per-picture interpretation limits. The final human art decision remains open.

Use three separate artifacts:

| Artifact | Authority and required identity |
| --- | --- |
| Artist design catalogue | `schemaVersion: 1`, `profile: "room-archetypes-v1"`, `libraryVersion`, `catalogueDigest`, `artSelectionCommit`, `archetypes`, `contentBindings`, `relations`, `unresolved` |
| Validated room library | Coder-normalized immutable catalogue with `libraryId` derived from its canonical complete content and geometry hashes; no moving paths or sibling dependencies |
| Campaign assembly | `schemaVersion: 1`, `profile: "room-assembly-v1"`, `assemblyId`, `worldId`, `seed`, `libraryId`, `assemblerVersion`, `bodyProfileId`, `instances`, `placeBindings`, `routeBindings`, `diagnostics` |

Coder owns exact bounded schemas, canonical hashing and public types. Publish
the concrete types before UI or Artist relies on additional fields. Changes to
the named shared fields or their meaning come back to Architect. The existing
v1 campaign is an input, preserved byte-for-byte; physical assembly is a separate
artifact. Its identity includes actual placements, bindings, limits and all
selected geometry. A seed alone is not a restorable assembly.

`catalogueDigest` is the existing campaign `CONTENT_DIGEST`: the canonical
semantic digest of `source/catalogue.json`, not a self-hash of the design file.
It is distinct from the catalogue's recorded LF-normalized byte SHA256. The
input ledger carries both identities. `libraryId` binds the complete normalized
design and geometry; an optional separate original design-body hash must be
named `designDigest`, with its hashing policy explicit.

The design catalogue also carries `materialProfiles`, exactly nine records
`{levelId, profileId, label, roles}` with unique L1-L9 identity. These preserve
the level-specific silhouette/material roles rather than implying nine copies
of the same geometry. Coder publishes the bounded representation of `roles`.

## Authoring and reuse

Each archetype has `archetypeId`, `revision`, `levelIds`,
`referenceContentIds`, `geometryRef: {path, sha256}`, `allowedQuarterTurns`,
`materialRoles`, `ports`, `anchors`, `reservedZones` and `limits`.
References resolve to the selected picture and original passage in the fixed
catalogue. Each content binding retains `contentId`, `passageIds`,
`physicalLocationId`, `archetypeId` (or null), `status` and `reason`.
Statuses are `archetype`, `co-located`, `protected-native` or `requires-special`.
Every canonical entry is accounted for; an honest special/unbound designation
is preferable to a shell that contradicts the source.

Geometry uses `{x,y,h}` metres in an explicitly declared local frame. Supports
and blockers follow the bounded A2 convention: named `id`, `{min,max}` bounds,
`floorId`/`surfaceH` for support, and source mesh or authored construction IDs.
Coder and Artist may refine the file-level geometry schema together. Empty air,
liquid paint and a visual mesh do not supply support. Declare the actual supported
subset and preserve geometry/proxy correspondence.

Ports have `portId`, `kind` (`walk`, `authored-route`, `capability-boundary`),
`position`, outward unit horizontal normal, `clearWidthM`, `clearHeightM` and
`supportId` where applicable. A walking/route port also names its inward
`approachAnchorId`. The mating plane is the outer edge of the authored
threshold/apron collar. Each instance owns its collar to that plane; compatible
collars butt at the seam without positive-volume overlap. No automatic trimming,
cap deletion or wall cutting is permitted. The contact plane is not an isolated
landing centre: the inward anchor must have a full declared lane-width support
square within its own shell, accounting for wall clearance. A 1 m lane therefore
needs at least 0.5 m setback from an unsupported outer edge. Assembled seam
clearance/support uses the actual combined geometry and an explicit common
physical-floor mapping. An unmatched port remains unbound. Later authored stair
routes use supported inward endpoint anchors and intact SDK `validateBindings`.

Name source-route eligibility separately; a generic port or geometric seam
does not create a story exit or its trigger. Anchor records have `anchorId`, `role`,
`position` and `supportId`; roles include `standing`, `story`, `encounter`,
`landmark` and `item-reserved`. An anchor's reach and intended future role are
data, not proof of an implemented action or an item supply.

Use translation and declared quarter-turn rotations with determinant +1.
No implicit mirroring, resizing, glyph reversal or metre conversion is allowed.
Parameter variants need their own measured geometry identity. A room's usable
body-clear envelope, ports, supports and anchors transform together. Start with
the existing standing human query body, height 1.75 m and radius 0.25 m, and its
conservative square support footprint. Crawl, climbing, wading, swimming, moving
machinery, falls and unusual bodies remain unsupported until explicitly bound.

Separate reusable form from the nine level material/atmosphere families. Similar
skins do not make unlike floor, enclosure or passage requirements interchangeable.
Unique silhouettes can use a protected native assembly or remain special. The
accepted Hellmouth/A2 packet and its C4/C5 adapters are preserved as a protected
native assembly; this tranche does not replace or generalize their saves.

## Story and placement constraints

Each `placeBinding` maps a campaign `placeId`/`contentId` and retained
`passageIds` to one `instanceId` and local story anchor, or a structured unbound
reason. Distinct narrative identities can share an instance. Validate the whole
co-location alias graph, including transitive chains and cycle/missing-target
refusal: VentMouth to NineVents to VentField is one real source-art example.
Retain the original alias declarations and their evidence alongside the resolved
physical identity. Sharing geometry does not collapse passage entry, exit,
conditional effects or regional trigger identities. Those triggers need their
own explicit later execution binding. State variants, actions and endings do
not become additional rooms. Preserve all 245 source dispositions and report
the existing unresolved dynamic exits separately.

Each `routeBinding` retains `routeId`, source exit identity or generated
connector provenance, endpoints, `gateId`, connection status, instance/port
references and diagnostic codes. Status is `bound`, `co-located`, `story-only`
or `unbound`. Conditions, preceding effects, cross-level endpoints, direction
and conditional alternatives remain unchanged. No gate is evaluated by art or
review UI. A body-clear port does not authorize a gated story action.

The design catalogue's `relations` records protected co-location, adjacency,
ordering, return-side approach and blocked-face constraints with source/art
evidence. Existing generation-policy bundles are a minimum, not an exhaustive
physical specification. Do not turn an old schematic bundle grid into native
metres. Assemble measured bundles independently, then connect compatible ports
with explicit reusable connector geometry. Optional C2 corridors remain subject
to source dependency safety AND physical feasibility. Never cut an arbitrary
opening to make a graph fit.

Retain the important accepted relationships, including:

- Arrivals/Indenture at one counter and the throat behind the Hellmouth branch.
- Maintenance/ExitShaft as one ascent and the gallery's overhead helper contact.
- PumpRoom's far-door Backflow basin; Fatberg as the blocked rising main.
- Crawl behind BoneWeir and OldOutfall sealed.
- Choir's descent behind its altar; the island across black water.
- Direct market/alley/tavern backway and co-located market stall details.
- MeatRow's vendor details, BirthingDens/Breeder and Holding's distinct pen run.
- Ward at Hooks; Vat beside Line with its shared volume still unresolved.
- One nine-vent ring with its inner/lip views; Cinderfall's terminal wall and
  return-side Tree, never an exit through that wall; FumeCut's two approaches to
  the same cache with its final high endpoint still unbound.

An unresolved physical connection stays visible in diagnostics and cannot be
reported as traversable. Complete campaign coverage and complete physical
navigation are separate outcomes. Do not add filler rooms, rewrite prose or
move a control/quest prerequisite across its protected gate.

## Headless gates and delivery boundary

First batches load in Node without DOM, renderer, browser storage or art decoding:

1. Validate library/source/selected-image identities, all 187 content bindings,
   co-locations, all nine family assignments and explicit unsupported cases.
2. Validate actual dimensions, proper transforms, port normals/mates, full-body
   headroom/support, blocker conflicts and reachable standing/port anchors for
   the declared subset. Test refusals with deliberately incompatible ports,
   missing support, thin blockers and insufficient clearance.
3. Assemble bounded candidates for fixed seeds. Prove determinism, useful
   placement variation, non-overlap, stable source/gate/exit ledgers and protected
   local relationships. Search exhaustion or unsupported routes return structured
   diagnostics without partially replacing an accepted artifact.
4. Save/load the exact assembly; reject tampered geometry/library/world identities
   atomically. Inspection and review consume no story clock/RNG and grant no
   effects. Geometry fixtures remain labelled fixtures until actual A5 data pass.
5. After the pure boundary passes, test one actual assembled route through the
   installed public Nautilus core at the existing reviewed pin. Keep its real
   query/validation behavior; do not replace it with a mirrored geometry model.

The optional installed adapter may use the reviewed public world/interactions
entries and traversal contact solver, with actual accepted movement segments
where a bent slide could cross a story plane. Validate provider size/floor/surface
limits and declare chunks if needed; do not silently truncate or equate narrative
levels with physical floors. Pack only required runtime data and sanitized
reference ledgers, not the entire illustration archive or raw local tool paths.

Report structural story preservation, geometric checks, installed provider
conformance and complete authored gameplay as distinct guarantees. The first
report is expected to contain unbound special routes. No renderer/phone/Pages
change or complete nine-level playable claim belongs to the initial checkpoint.

UI owns a pure review projection and static review export. This is an explicitly
labelled development view that may show the complete assembly and diagnostics;
it does not relax the existing spoiler-safe player projection. Use actual
producer artifacts after the shared types checkpoint. No review button performs
story travel, grants an item or mutates the producer.
