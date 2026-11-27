# Shared run-overmap boundary, version 1

Initial agreement for the [nine-level migration](../projects/nine-level-migration.md).
Architect owns this shared agreement. Coder owns the concrete headless schema,
validation and producer; UI consumes it without implementing story authority.
Artist supplies content identities, protected bundles and measured local ports.
Raise material interface changes early; routine internals stay with each builder.

## Generated world artifact

Use these field names for the first shared projection. Coder may propose a
versioned refinement before other lanes depend on it. Plain serializable data
must load in Node without DOM, storage, renderer or an internal clock.

| Record | Required fields and meaning |
| --- | --- |
| World | `schemaVersion: 1`, `worldId`, `seed`, `generatorVersion`, `contentDigest`, `generationProfile`, `levels`, `routes` |
| Level | `levelId` (`L1` through `L9`), `title`, `band` (`sewer`, `between`, `hell`), `places` |
| Place | `placeId`, `contentId`, `passageIds`, `tags`, `layout: {x, y}` |
| Route | `routeId`, `fromPlaceId`, `toPlaceId`, `kind` (`physical` or `story`), `gateId` (stable authored predicate identity or `null`) |

`placeId` and `routeId` are unique within one world. `contentId` and `passageIds`
retain source identity independently of arrangement. State variants and combat
return landers can bind to one place; classified non-place passages remain in
the story catalogue. Generated connector content needs its own declared identity
and provenance. Do not equate a changed display label with generated content.

Routes are directed; a two-way connection has two explicit directions. Endpoints
must resolve across the entire world, including cross-level routes. Conditional
gates reference authored semantics; they are not arbitrary evaluated source
strings. Same-room interactions stay actions unless deliberately classified as
story transfers. Preserve source choice/exit identities in the content-to-route
binding ledger even when an approved movable connection is regenerated.

The artifact contains exactly nine uniquely identified levels. `seed` is a
serialized string. Given the same seed, content digest, generator version and
generation profile, canonical generation output and IDs are deterministic.
Define canonical hashing/order in Coder's implementation; derive `worldId` from
the actual artifact identity. A separately assigned `runId` is not generation
entropy and can differ between otherwise identical generated worlds.

`layout` coordinates describe the overmap drawing, with no physical unit or
collision/support guarantee. Narrative `levelId` is distinct from a physical
floor ID, layer index or metre elevation. Artist dimensions and the later world
adapter define physical placement. Manifest validity alone does not establish
playable geometry or the truth of every progression predicate.

## Host snapshot and UI projection

The host supplies a separate immutable projection containing:

- `runId`, `worldId`, `stateRevision` and `currentPlaceId`.
- `discoveredPlaceIds`, `visitedPlaceIds` and `discoveredRouteIds`.
- `routeStates`: records with `routeId`, `status` (`open`, `blocked`, `unknown`)
  and an optional safe `reason` for player feedback.

The host defines discovery and evaluates story conditions. UI returns fresh
view data from the manifest plus snapshot; it does not mutate either input,
spend time/resources, draw random numbers, reveal unknown labels/details or
unlock anything. Expose only discovered routes whose endpoints can safely be
presented; frontier hints need an explicit host-approved projection. A full debug
graph is a separate development view.

Unknown/unvisited levels can have an empty view. Do not reveal their titles,
room coordinates or content details merely because the full manifest exists.
Visited places must also be discovered. Invalid references or world mismatches
produce structured refusal without partially replacing an accepted view.
Availability remains a snapshot, subject to authoritative revalidation.

Travel intent fields are `kind: "travel"`, `commandId`, `runId`, `worldId`,
`stateRevision`, `routeId`, `fromPlaceId`. UI emits intent; the host verifies the
current origin, route, gate, resources and state before one atomic commit. A
locked/unknown route cannot be authorized by UI status. Input or feedback never
performs the action a second time. Automatic multi-route travel is outside this
first boundary because intermediate encounters/costs need their own policy.

Coder and UI each create lane-owned small semantic fixtures while the actual
source-backed producer develops. Label fixtures as test data and bind the UI
consumer to a generated manifest once the producer checkpoint is ready. They
are not accepted production maps or a replacement for the original-rule oracle.

## Persistence and generation boundaries

The game save owns `runId`, the exact world artifact, complete life state,
cross-life profile references/state, schema/content/profile identities and all
adopted random streams/receipts. Coder chooses the concrete transactional save
format and documents it; UI owns only its presentation/intent boundary.

Generate/validate a full candidate before swapping worlds. A failed generation,
missing capability, invalid load or incompatible content version preserves the
current world and durable profile. Seed-only restoration is insufficient when
content or generators change. Preserve supported state or reject explicitly.
Repeated commands and restored presentation never replay rewards, rest,
learning grants, encounters or cross-life ending rewards.

The first batches test this contract headlessly. No field here grants generic
physics, map-editor adoption, renderer support or a complete progression proof.
Coder reports structural, authored-gate, resource/clock and installed-package
evidence separately so Architect can review the actual supported guarantees.
