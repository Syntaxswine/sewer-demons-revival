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

Keep labels crisp and readable over quieter areas within the dirty surfaces.
Concentrate the strongest texture at edges and seams. Distinguish focus,
selection, pressed and disabled states through shape or emphasis as well as
color. Decoration must preserve clear controls, stable hit areas and readable
feedback. Keep skin artwork separate from text and interaction behavior so
the presentation can adapt to the chosen input methods and display sizes.

Menus, pause/settings, save/load, gameplay controls, interaction prompts and
result/refusal feedback belong to the UI role as the game needs them. Additional
interfaces such as inventory, dialogue or a journal follow adopted gameplay;
this inventory does not decide which systems the game will contain.

## Current assignment: establish the UI workspace

| Item | Scope |
| --- | --- |
| Accountable builder | UI |
| Starting commit | `044c5b68eb783b1441e144ea974af0967578486b` |
| Working branch | `codex/ui`, in its own worktree |
| Bounded outcome | Record the role, painterly preference and review criteria |
| File ownership for this assignment | `docs/ui/**` |
| Acceptance | Brief matches the user's direction; branch/worktree isolation and `git diff --check` pass |

The project currently has no adopted runtime. This checkpoint supplies a brief;
it does not supply playable menus, approved skins or an engine dependency.
The next implementation assignment should name a screen or workflow, starting
commit, owned files and relevant runtime/input decisions.

The [Nautilus primer](../nautilus-primer.md) proposes a later first slice with
interaction controls, result/refusal feedback and save/reload. Its platform,
camera, source location and runtime selection remain with the Architect.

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
