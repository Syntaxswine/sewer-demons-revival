# Overmap flow wireframes

U1 schematics for a later renderer. Text/room names below illustrate host-provided
presentation, not approved map content or connections. `[>]` marks keyboard or
controller focus; `[ ]` is another control. Display placement and supported input
devices await the Architect's platform/camera decision.

## Surfaces and legibility

Every menu surface carries painterly rust, mud and grime. Frames suggest flaking
iron; seams hold dried mud; rubbed centers keep dark stains and quieter brush
texture beneath crisp labels. Keep these materials consistent with the Artist's
accepted world palette. Local world geometry and the UI skin remain separate.

Use an inset light rim plus a pointer for focus, a pressed inset for activation,
and a slash plus words for unavailable choices. Color alone never carries state.
Keep silhouettes/hit areas stable as textures or focus accents change. Dirty
surfaces are visible behind disabled choices too, with readable reason text.

## 1. Title, continue and new game

A [first visual mockup](title-screen-mockup.md) shows the no-save state in
painterly rusted iron, mud and grime. Burlap stays with inventory and sacks.
The wireframes below continue to define the intended behavior.

```text
+-------------------------------------------------------+
|             SEWER DEMONS REVIVAL                      |
|                                                       |
| [>] Continue journey                                  |
|     Last saved: The Hellmouth                          |
| [ ] New journey                                       |
| [ ] Settings                                          |
+-------------------------------------------------------+
  rusted frame / mud in corner seams / quiet stained plate
```

Only show the saved location when a host-approved save summary permits it.
With no save, say `No saved journey` and focus `New journey`. Continue asks the
host to validate/restore the exact saved world; it does not regenerate an overmap.

```text
+-------------------------------------------------------+
| A NEW JOURNEY                                         |
| Explore a newly arranged descent.                     |
| Your current journey stays available until this       |
| one is ready.                                         |
|                                                       |
| [>] Begin new journey       [ ] Back                   |
+-------------------------------------------------------+
         -> Preparing your journey... [busy]
```

Show the impact on an existing journey using host-provided save/profile policy.
While preparing a candidate, suppress duplicate activation and preserve the
current run. Show a busy indicator rather than a fabricated percentage. Only a
host-accepted candidate/commit moves into the new world. Failure shows a useful
message with `Try again` and `Back to current journey`; it keeps current state.
No SDK, generator profile or internal module options appear in the product flow.

## 2. Level map and route detail

```text
+---------------------+---------------------------------+
| LEVELS              | THE HELLMOUTH                   |
| 1 Unexplored        |                                 |
| 2 Unexplored        |    @ Threshold ---- o Arrivals  |
| 3 Unexplored        |          \                      |
| 4 Drowned Galleries |           -/- o Side chamber    |
|[>5 The Hellmouth]   |                                 |
| 6 Unexplored        | @ Here   * Visited   o Known     |
| 7 Unexplored        | --- Open   -/- Blocked   ... ?  |
| 8 Unexplored        +---------------------------------+
| 9 Unexplored        | Arrivals                        |
|                     | Route open                      |
| [ ] Return to game  | [ ] Travel    [ ] Close detail   |
+---------------------+---------------------------------+
```

Draw only projected places and routes. The diagram's example is illustrative;
it does not assert that these named rooms are on the same narrative level.
A hidden/empty level instead says `You have not discovered this level` with
`Return to current location`. No silhouetted secret nodes, total room counts,
undiscovered level titles or hidden world extents appear.

The renderer reads routes from the projection, including directed and cross-level
destinations. A selected route panel uses the host's reason for blocked/unknown
availability. Its route label comes from the known destination's display name;
new Revival connectors do not reuse a recovered source choice label.
`Travel` is available only for an open route at the current place.
Activation sends one intent and waits for the host. A stale/refused command shows
feedback and refreshes from the accepted host state; it does not move a marker
optimistically or chain another route. Inspection and changing levels stay quiet.

Map focus follows a predictable sequence: level list, discovered places, route
detail, return. Preserve a focused discovered identity after refresh; if it
vanishes in an accepted context change, move focus to the current location.
Closing detail returns focus to its originating route. Provide a text list of
known places/routes so spatial drawing is not the sole navigation method.

## 3. Arrival and interaction

```text
+-------------------------------------------------------+
| CURRENT LOCATION                                      |
| Host-supplied location description                     |
|                                                       |
| [>] Inspect inscription                               |
| [ ] Known passage                                     |
| [ ] Open level map                                    |
|                                                       |
| Result: You cannot read this inscription yet.          |
+-------------------------------------------------------+
```

Location text and available actions come from the story host. Keep a readable
result/refusal area without covering the action that produced it. Pending action
activation is guarded; an authoritative result is presented once. Redraw, focus,
closing/reopening a panel and loading a save never replay rewards or costs.
Implementing these story action controls is a later host binding, outside U1.

## 4. Continue/load feedback

```text
+-------------------------------------------------------+
| RESTORING YOUR JOURNEY...                              |
| Your current journey remains available.               |
+-------------------------------------------------------+
             success -> accepted current location/map

+-------------------------------------------------------+
| THIS JOURNEY COULD NOT BE LOADED                       |
| Host-supplied safe explanation                         |
| Your current journey is unchanged.                    |
|                                                       |
| [>] Back to current journey    [ ] Choose another save |
+-------------------------------------------------------+
```

Restore the exact saved world and current life/profile state through the host.
No seed-only reconstruction, resource refill or new-run generation occurs in
Continue. On rejection, retain the accepted map and restore focus to the caller.
Never expose stack traces or raw content/generator identifiers in player feedback.

## Review boundary

These wireframes establish flow and visual intent. They are not rendered skin
assets, accessibility measurements or playable workflow evidence. The later
renderer tranche must review real layouts, long labels, scale/input choices,
focus/escape behavior, busy states and the host's transactional save/action flow.
