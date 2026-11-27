# UI builder brief

## Responsibility

The UI builder owns the game's menus and other player-facing interfaces:
screen layouts, navigation, controls, feedback and visual skins. The user set
this role on 2026-11-26 and requested painterly skins wherever practical, with
lots of rust, mud and grime across all menu surfaces.

The Architect retains broad direction, shared interface decisions, acceptance
and integration. Coordinate UI behavior with the Coder's game state and the
Artist's accepted visual language. Game actions and save results must come from
the game; showing feedback must not apply their effects a second time.

## Painterly direction

Use painterly skins as the default when the selected runtime supports them.
Carry heavy rust, mud and grime across every menu surface: flaking iron edges,
mud packed into seams and layered dark stains. Explore oxide reds, muddy browns
and soot-dark recesses with visible brush texture. These are UI interpretations
of the user's direction; individual assets still need review. Let accepted game
art refine the palette and atmosphere.

On 2026-11-27 the user suggested the bottom-right burlap swatch in the
[accepted material atlas](../../assets/rooms/hellmouth/materials/painterly-atlas-v1.png)
for an inventory background or the interior revealed when opening a sack.
The user subsequently reserved burlap for inventory panels and opened-sack
interiors; keep it off the title screen and main-menu surfaces. Explore cloth
folds, stitched edges and grime in the seams, with quieter weave beneath items
and labels. Inventory and sack behavior still follow adopted gameplay.

Keep labels crisp and readable over quieter areas within the dirty surfaces.
Concentrate the strongest texture at edges and seams. Distinguish focus,
selection, pressed and disabled states through shape or emphasis as well as
color. Decoration must preserve clear controls, stable hit areas and readable
feedback. Keep skin artwork separate from text and interaction behavior so
the presentation can adapt to the chosen input methods and display sizes.

The user-approved [title-screen mockup](title-screen-mockup.md) establishes
painterly rusted iron, mud and grime in the no-save state. Its image, exact generation
prompt and provenance are retained for visual review; interactive menus and
production skins remain a later implementation.

The first [inventory popup mockup](inventory-popup-mockup.md) uses the burlap
interior with stitched item slots, a focused item and a Close control over a
dimmed backdrop. Its grid and item examples are illustrative rather than an
adopted inventory capacity or content set.

Menus, pause/settings, save/load, gameplay controls, interaction prompts and
result/refusal feedback belong to the UI role as the game needs them. Additional
interfaces such as inventory, dialogue or a journal follow adopted gameplay;
this inventory does not decide which systems the game will contain.

## Standing work allocation

The user extended the one-third personal-work rule to the UI builder on
2026-11-26. Reserve one-third of active working time for independently chosen
projects or enjoyable exploration, balancing across sessions with approximate
time records explicitly labeled as estimates. Required UI work does not count
as personal work. Keep those artifacts and their time notes outside this game
repository and its review packets.

## Completed setup: establish the UI workspace

| Item | Scope |
| --- | --- |
| Accountable builder | UI |
| Starting commit | `044c5b68eb783b1441e144ea974af0967578486b` |
| Working branch | `codex/ui`, in its own worktree |
| Bounded outcome | Record the role, painterly preference and review criteria |
| File ownership for this assignment | `docs/ui/**` |
| Acceptance | Brief matches the user's direction; branch/worktree isolation and `git diff --check` pass |

The setup brief was delivered in `e9bcfdbe9ea7faa40ffb8ff41498983ee37ee37d`.

## Completed: U1 headless overmap

The Architect's assignment baseline is
`c8e62e3ecd010a77dbd86c5729400b2d7daf67c7`, imported as `a6dc460` while
preserving the UI brief. UI owns `packages/overmap-view/**`,
`tests/overmap-view/**` and `docs/ui/**`; root package/test configuration and
campaign/story authority remain with Coder. Architect owns shared contracts.

Deliver the pure discovery/navigation projection, single-route travel intents,
focused Node checks and future workflow wireframes. Use the
[shared v1 boundary](../contracts/run-overmap-v1.md) and
[migration assignment](../projects/nine-level-migration.md). The implemented
projection and fixed C1/C2 producer bridges are recorded in the
[initial U1 packet](u1-review.md) and [C2 review packet](u1-c2-review.md). The
[module guide](../../packages/overmap-view/README.md) records the public API;
[wireframes](overmap-flows.md) record player flow and skin direction. This
tranche adopts no renderer, production skins or engine dependency.

The [Nautilus primer](../nautilus-primer.md) proposes a later first slice with
interaction controls, result/refusal feedback and save/reload. Its platform,
camera, source location and runtime selection remain with the Architect.

## Current assignment: U2 native location

Start from fixed `77d7f8f7e101c73ca95041955866d7e8aa4c03ea` on
`codex/ui-u2`. Own `packages/location-view/**`, `tests/location-view/**`
and `docs/ui/**`; preserve accepted U1 and leave shared/root integration
with Architect/Coder.

The [initial U2 packet](u2-protocol-review.md) records the pure current-location
projection, bounded walk/interaction/traversal intents and direct Node checks.
The [module guide](../../packages/location-view/README.md) specifies the API;
[location flow notes](location-flows.md) retain the painterly surface direction.
The historical [flat C4 bridge](u2-flat-c4-review.md) and [final stair bridge](u2-final-c4-review.md)
record fixed installed producer proofs, including both flights/directions and
eight mid-route constructor/load resumptions. The pure UI API remains unchanged.
UI protocol fixtures alone certify no native map, engine or rendered workflow.

## Review criteria for implemented UI

- Review the actual screen and complete the affected player workflow.
- Verify navigation, activation, cancellation, focus restoration and the
  supported input methods, including escape from overlays.
- Exercise available, disabled, empty, busy, error and success states where
  relevant. Preserve the live game state when a load is rejected.
- Check readable text, long labels and layout at the agreed display sizes;
  inspect painterly skins with their normal, focused and disabled controls.
- Hand off a concrete commit with validation evidence and known limitations.
  Record asset provenance and review status with any proposed skin assets.
