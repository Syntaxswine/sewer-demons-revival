# Native assembly boundary v1

Architect decision on 2026-11-26, following C2 and A1 review. This is a constraint
for later native map adapters, not an implemented geometry/provider contract.
C2's overmap schema, generated artifacts and structural acceptance are unchanged.

## Drawing data and physical evidence

Overmap coordinates are unitless schematic positions. They do not certify metre
spacing, handedness, clearance, floor/support identity or a traversable corridor.
A native adapter must use accepted art, preserve source relationships and report
unsupported bindings explicitly. It must not infer a physical capability from
the presence of a source route or a mesh alone.

A1 Hellmouth is selected from Artist commit
`5ca2cec37be46faf2aacde9bd4557094982454d4`. Its
[ports](../../assets/rooms/hellmouth/ports.json) and
[measurements](../../assets/rooms/hellmouth/measurements.json) use `{x,y,h}` metres,
mapped to glTF/Three `{x,h,y}`. The lip is the datum. Narrative L5 and source
cross-level links are independent of native floor IDs and height. In particular,
the rear art endpoint at h=-2.7 m does not imply a default engine storey or a
complete L6 destination.

## Required bindings

| Source relationship | Native requirement |
| --- | --- |
| Exterior sewer → Hellmouth → TheThroat | The brick sewer remains outside, pouring into the jaw. The throat follows the jaw. Descent begins at its back. |
| Side Arrivals | A1 certifies local-right geometry only. Whole-bundle yaw/translation and demonstrated inlet/connector length variants are available. A local-left kit needs its own geometry, port and UV evidence; mirroring glyphs is prohibited. Schematic side variation grants no native mirror capability. |
| TheIndenture | Preserve its distinct source/content identity and effects, while locating its art at the Arrivals counter. A logical overmap place need not become another physical room. Postings to cage/vats remain story transfers until separately bound. |
| Primer, woodcut and front releases | Writing faces inward, with the retained lower inspection anchor. Preserve the source's conditional learning/release rules. Decoration cannot grant magic or unlock an ending. |
| Uvula and rear stairs | The uvula is a touch snare above the rear approach. Swallow/endings are actions rather than extra room connectors. Stairs require explicit landing/support/body/traversal and restore evidence. |
| TheCinderfall ↔ TheNineVents optional C2 connector | The terminal cinder wall stays intact. A future physical connector needs accepted return-side/shared-approach junction geometry. No opening through the terminal wall or prose rewrite is approved. Until demonstrated, refuse the unsupported physical route explicitly. |
| TheDrownedChoir / TheSunkenStair | Keep the warm descent behind the altar; separate drawing bundles do not authorize physical separation. |
| TheReflectingHall / TheTombIsland | Keep the dry island across black water; paint supplies neither safe passage nor a hazard model. |
| HellMarket / TheBackAlleys / HellTavern | Keep the direct local market-to-tavern backway. Do not reroute it through the Hellmouth. |

The [atlas](../art/nine-level-atlas.md) records further source-linked bundle
proposals across all nine levels. Those are direction for the relevant art/map
tranche, not evidence of completed physical kits. Source prose and authored
gate/effect identities remain authoritative. Native generation must check local
relations in its actual assembled world rather than rely solely on graph reachability.

## Acceptance of a later native map

Bind actual support, collision, route/door clearance, permissions, host effects
and saved state deliberately. Verify reaching the source-linked anchor or port,
committing one intended action, its world/story/resource consequence, and quiet
restore/retry. Refuse unsupported bodies, surfaces, routes or physical profiles.
Do not silently omit a required route while presenting it as open.

Liquid, breath, light, painted grime and warmth are presentation until a declared
game provider binds their effects. A1's measured bounds and design apertures are
not certified body clearance; its 325 editing primitives are not a batching or
performance result. The C3 semantic fixture remains separate until an accepted
native map deliberately replaces it.
