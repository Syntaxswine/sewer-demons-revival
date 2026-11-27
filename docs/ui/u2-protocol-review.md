# U2 initial protocol checkpoint

This delivers the pure current-location boundary before C4/A2 production
integration. Its fixtures are explicit UI protocol inputs, not accepted map
geometry, original prose, actual engine movement or story/save parity evidence.
The later [flat C4 bridge](u2-flat-c4-review.md) supplies real installed-producer
evidence; full real stair traversal remains a later extension.

## Fixed basis and ownership

- Starting commit: `77d7f8f7e101c73ca95041955866d7e8aa4c03ea`.
- Fresh branch: `codex/ui-u2`, in the existing UI worktree. Prior `codex/ui`
  at `237ac0dff5c4e65e0b7fd32a9948c9e1b561e4fa` is preserved.
- Traversal direction clarification:
  `af3f3913cd3386b7cd84792fc1164c380f970fbf`, inspected through fixed Git
  objects. Direction is exactly 1 or -1; advance payload contains seconds only.
- Changed files stay in `packages/location-view/**`, `tests/location-view/**`
  and `docs/ui/**`. No root configuration, U1 implementation, story authority,
  geometry, installed engine proof or other builder checkout is changed.

## Public functions and behavior

The [module guide](../../packages/location-view/README.md) specifies
`projectLocation`, `createWalkIntent`, `createInteractionIntent` and
`createTraversalIntent`, including options and detached/frozen result types.

Projection consumes the current host passage/title/plain description, query-world
pose/motion and action availability with safe reasons. It forwards no unrelated
resource/debug data and creates no ID-based product labels. Full run/world/map/
binding/body context guards and outer-revision comparisons preserve the prior
view on malformed, stale, foreign or conflicting equal-revision updates.

Intents have exactly the walking-v1 command fields, caller-supplied bounded ASCII
command IDs and the **outer stateRevision**, never the inner storyRevision.
Walk direction is nonzero and unit-or-shorter; walk/advance seconds are positive
and at most .25. Walking is unavailable during traversal; an advance requires a
host-reported route and never changes its stored distance by itself. Interactions
use listed available actions; host reach/gates/eligibility remain authoritative
at commit. Unsupported/missing/blocked choices refuse with safe feedback.

The [flow notes](location-flows.md) preserve painterly rust/mud/grime and readable
focus/labels. They contain no renderer, camera or production skin dependency.

## Validation on 2026-11-27

Executed with Node `v24.15.0`:

| Command | Result |
| --- | --- |
| `node --test tests/location-view/*.test.mjs` | 46 passed, 0 failed, 0 skipped |
| `npm run check` | Passed syntax/JSON, immutable source and inventory checks |
| `npm test` | Existing root suite: 116 passed, 0 failed, 0 skipped |

The direct U2 tests cover context identities, outer/inner revision separation,
equal-revision pose/story/action conflicts, invalid poses/progress/references,
strict route directions, missing/blocked/unsupported actions, step/vector/ID
bounds, no map teleport, immutability, plain-text round trip and quiet repeat
inspection with clock/RNG disabled. They assert full command shape and preserve
caller-owned prior views without freezing them on refusal.

Root test discovery does not yet include `tests/location-view/*.test.mjs`;
its owner can add it with the package's eventual location-view export/whitelist.
Direct imports work now. Type declarations have not been checked by a TypeScript
compiler; no TypeScript toolchain was adopted.

No installed binding/package-proof or accepted art data is modified, so installed
SDK/art gates are outside this initial change. All commands are foreground and
short-lived. No retained helper/server was found or started.

## Next evidence, after a fixed C4 delivery

Bind the actual host in an isolated exact-producer proof using its adopted SDK/
A2 identity. Capture real current snapshots, then dispatch UI-created walk,
interaction and advance requests through that host. Verify quiet inspection,
full-save identity, retries, stale/foreign/declined commands, source eligibility
rechecks, passage commits and pending-route restoration without replay.

Those checks must use C4's real movement/story/range/transaction implementation;
a second UI simulator or these protocol fixtures cannot replace it. No live
physics, collision, first passage walk, primer learning or stair/save claim is
made by this initial checkpoint. Preserve the accepted U1 overmap boundary.
