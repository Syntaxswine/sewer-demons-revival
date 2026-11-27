# U1 headless overmap UI acceptance

Accepted by Architect on 2026-11-26 at fixed UI commit
`237ac0dff5c4e65e0b7fd32a9948c9e1b561e4fa`, including implementation
`53785eb920b84159802b82409d59e7fb8463b84c`. The UI brief prerequisite and both
implementation commits were integrated as `eae7de6`, `a6cbe30` and `c4eadc8`.
Architect integration adds root test discovery, the public `./overmap-view`
export and package whitelist. The runtime module is unchanged from review.

## Accepted behavior

`projectOvermap` consumes the shared v1 world and host snapshot without changing
inputs, story, time, RNG or saves. It returns detached frozen data. Only discovered
places and routes with two discovered endpoints appear. Unknown levels disclose
their stable level ID without hidden titles, counts, extents or content. Missing
availability remains unknown. Directed and cross-level routes remain directed.

`createTravelIntent` produces one agreed intent for an open outgoing route.
It supplies no gate, cost or commit authority. The host revalidates the run,
world, revision, origin, direction and consequences. Endpoint labels come from
safe host presentation or generic fallbacks, including generated connectors;
source choice labels are not repurposed for new corridors.

Prior accepted views survive invalid, stale and foreign-context updates. Equal
revisions allow quiet label/selection redraws while conflicting visible host
state refuses. New-run context adoption is explicit. Host reasons are treated
as safe text; a future renderer must insert them as text rather than HTML.

## Independent evidence

A clean exact UI archive passed all **71 Node tests** on Node 24.15.0. Coverage
includes immutable inputs, hidden content invariance, all nine levels, directed
links, stale/equal revisions, context changes, refusals and all 28 generated
connector directions with open/blocked/unknown status.

Architect reran `capture-c2.mjs` against a separate exact accepted C2 archive,
commit `03e2d5f7f0b26da610ee650ef69328b4a4aa59b7`. The script authenticated twelve
producer files against Git objects before importing the isolated producer.
All three output byte hashes matched the builder's recorded evidence:

| Artifact | SHA-256 |
| --- | --- |
| World | `f194a4cd336407339d021b5fc1c1a6087096c9c6cfaf7a724cb9b0d280dfbdcc` |
| Connector ledger | `da819727ee8532b773d808bfed3d3e83891efe59d9bdcc19892ef1861a230d2b` |
| Host bridge | `516d1913aaa8618b819f83a615dd587b5cb2ccfaaf152f2f6f8e16d3ce060566` |

The live bridge proves quiet projection/intent creation, accepted Arrivals
travel, once-only retry, stale-command refusal, exact generated-world restore,
invalid-load preservation, failed generation preservation and explicit adoption
of a new run. Full-world discovery/status fixtures are explicitly test inputs;
the executable story remains the two-place selected-fragment profile.

Integrated `npm run check` and all **116 tests** passed, combining these tests
with the existing 45 campaign/story tests. Package/export checks ensure the UI entry and declarations
ship in the private game archive. No server or watcher is retained.

## Limits and direction

Accepted scope is the headless presentation/intent boundary and documented
future flow. No rendered painterly skins, browser/input workflow, accessibility
measurement or native physical navigation is certified. C3 remains the separate
installed engine fixture; this acceptance does not combine it into a playable UI.

The [wireframes](../ui/overmap-flows.md) preserve the user's rust/mud/grime menu
direction while leaving text legible and controls stable. Actual visuals and
focus/input behavior require a later rendered workflow review.
