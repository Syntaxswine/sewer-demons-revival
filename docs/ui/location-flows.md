# Current-location flow notes

U2 headless direction, before the renderer/camera/input tranche.
Labels below illustrate host-provided text; fixture words are not recovered
source prose. The UI consumes the current host snapshot, not a catalogue of
secret rooms or a physical scene it can teleport around.

## Surfaces and focus

Retain painterly rust, mud and grime across all menu surfaces: flaking iron
frames, mud in seams and stained quiet plates behind crisp labels. Follow the
accepted Artist palette when actual skins are assigned. These notes author no
new art asset. Focus uses a pointer plus an inset rim; disabled choices retain
readable labels and a written reason. Color alone never explains availability.

## Current passage

```text
+-------------------------------------------------------+
| HOST-PROVIDED CURRENT TITLE                            |
| Host-provided plain location description               |
|                                                       |
| [>] Inspect inscription                                |
| [ ] Another host-listed action                        |
|     Host-provided reason when unavailable              |
|                                                       |
| Movement controls           [ ] Open overmap           |
| Result / refusal feedback                              |
+-------------------------------------------------------+
```

Show the host's title and plain description, and only its current action list.
A missing label is a refused snapshot, not an invitation to display a passage,
action or route ID. Metadata remains available for command binding/debugging
outside product labels. Text is inserted literally; no Twee/HTML runs here.

Direction input asks for a bounded walk step; it never chooses a target place.
The host decides support, collision, authored crossings and story entry. Update
the position/passage/result only from accepted host state. A highlighted
interaction is a preview: the host rechecks physical reach and original
eligibility at commit. Nearby decorations do not automatically grant effects.

## Pending route

```text
+-------------------------------------------------------+
| HOST-PROVIDED CURRENT TITLE                            |
| Traversal in progress                                  |
| Progress from the host's saved distance                 |
|                                                       |
| [>] Continue traversal                                 |
| Walking unavailable until traversal finishes          |
| Result / refusal feedback                              |
+-------------------------------------------------------+
```

The final fixed C4 producer now supplies both real stair flights in both
directions, with mid-route restore/resume verified by the [headless bridge](u2-final-c4-review.md).
This panel remains a flow schematic for a later renderer.
A supported stair action is an interaction supplied by the host. Only a later
explicit advance-traversal request progresses it, in steps of at most .25 s.
Opening/reopening this panel, loading a save, focusing a button and reading the
progress indicator do not move the actor. Do not auto-fill progress or send an
advance from projection. Ordinary walking is guarded during traversal.

Use host motion/progress for feedback; never use an internal route/floor ID as
a product label. Direction is retained state (1 forward / -1 reverse), not a
direction choice added to an advance request. Distance is positive progress along
the current trip in either direction; do not negate it or turn the route ID into
a label. Restoring shows the saved progress and the Continue control, with no
automatic catch-up or movement from reopening the panel. Supported interactions
during a route still follow the host's action statuses.

## Refusal, restore and context changes

A blocked/unsupported action keeps its label and host-safe reason visible.
An unbound destination remains an unavailable capability; UI creates no wall,
new room, successful source transfer or invented narrative text.

On a stale/foreign/malformed update, preserve the last accepted view and display
safe feedback. Refresh from the host; do not replace the view with raw diagnostics.
After a host-accepted run/load context, deliberately adopt its full new identity.
Rejected loads/commits cannot cause local resource or story changes. Restore a
pending route exactly as reported; displaying it is quiet.

Focus returns to the triggering action after feedback, using action identity
internally. After an accepted list change, retain that identity if still present;
otherwise move focus to the passage heading. Guard duplicate activation while
a request is pending; retries reuse the same command ID and canonical payload.
Only authoritative accepted events are presented, once. Receipt storage and
event deduplication remain the host's responsibility.

These are flow schematics, not rendered skins, browser/input accessibility
measurements, camera choices or a playable workflow proof. Fixed flat and final
C4 producers now supply the real story/pose/action and stair/restore bridges.
Rendered skins and actual player input still need their own later review.
