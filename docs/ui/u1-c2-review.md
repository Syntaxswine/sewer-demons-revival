# U1 integration with the accepted C2 producer

Starting UI commit: `53785eb920b84159802b82409d59e7fb8463b84c`.
Fixed accepted producer: **`03e2d5f7f0b26da610ee650ef69328b4a4aa59b7`**.
The shared v1 world/snapshot/intent fields are unchanged. No other lane, root
package configuration, consumer pin or publication setting is edited.

## Behavior

The UI consumes the exact accepted `sewer-0` procedural artifact: **9 levels,
187 places, 536 directed routes, including 28 generated connector directions**.
All layout coordinates remain drawing data. The C1 reference fixture is retained
separately; its old world/content identities are deliberately rejected against
the C2 world rather than mixed into a live view.

`RouteView.label` is a new additive UI output field. It reads `To <destination
display label>` from an already discovered endpoint, using the host's existing
`placeLabels` lookup or readable generic fallback. Generated connectors receive
Revival endpoint-based presentation; neither source choice labels nor internal
route/content IDs are converted into display text. This adds no shared input
field or story authority. Label changes remain quiet at the same revision.

Unknown/missing availability stays unknown, including a generated corridor with
no gate. A discovered exit with a hidden endpoint yields no route, endpoint
details, coordinates, label or feedback. New-run adoption remains an explicit
host acceptance followed by a fresh UI context; previous view data is preserved
when old/new identities are mixed.

## Evidence on 2026-11-26

Node `v24.15.0`: **71 tests passed, 0 failed, 0 skipped**. The eight added C2
checks cover exact artifact identity, real initial/committed host snapshots,
all-nine drawing projection, all 28 connector directions with open/blocked/unknown
feedback, hidden endpoints, stale C1 identities and quiet endpoint-label changes.

The complete-graph and connector exercises use **explicit UI test snapshots**
to vary discovery/availability. They do not advance source discovery or make
those routes executable. The real `createStoryHost` supplies the separate
snapshots in `c2-bridge.json`, limited to its declared Hellmouth/Arrivals profile.
In that live fixed-producer bridge, assertions prove:

1. `generateCampaign({seed: "sewer-0"})` and `connectorLedger(world)` reproduce
   the accepted artifacts byte for byte.
2. Projection/intent creation leave the entire save unchanged; the host accepts
   the UI Hellmouth-to-Arrivals intent, advances once and retries quietly.
3. Stale commands and invalid loads preserve the save; restoration preserves the
   exact generated world and snapshot without regenerating from a seed.
4. A failed new-run generation preserves the current save. A successful seeded
   new run requires explicit UI context adoption; the previous run's intent
   refuses as `COMMAND_WORLD` without changing the new save.

The capture checks twelve producer runtime/source/evidence file hashes against
the full Git commit before importing its isolated archive. Only generated test
artifacts and bridge receipts enter the UI lane; no producer code is copied into
the game runtime or imported from a moving worker checkout.

| Lane-owned fixture | SHA-256 of exact bytes |
| --- | --- |
| `c2-world.json` | `f194a4cd336407339d021b5fc1c1a6087096c9c6cfaf7a724cb9b0d280dfbdcc` |
| `c2-connectors.json` | `da819727ee8532b773d808bfed3d3e83891efe59d9bdcc19892ef1861a230d2b` |
| `c2-bridge.json` | `516d1913aaa8618b819f83a615dd587b5cb2ccfaaf152f2f6f8e16d3ce060566` |

The first two fixtures preserve the original accepted Git bytes. Existing
lane-owned Git attributes disable CRLF conversion for JSON fixtures. Regular
tests replay these fixed artifacts; the live producer/host is rerun with the
capture command below, not on every normal suite execution.

## Reproduction

From the UI worktree root:

```powershell
node --test tests/overmap-view/*.test.mjs
git diff --check
```

For the live fixed-producer bridge and exact recapture:

```powershell
$producerPin = '03e2d5f7f0b26da610ee650ef69328b4a4aa59b7'
$producerSnapshot = Join-Path (Get-Location) 'tmp/ui-producer-03e2d5f'
$producerArchive = Join-Path (Get-Location) 'tmp/ui-producer-03e2d5f.tar'
New-Item -ItemType Directory -Path $producerSnapshot -Force | Out-Null
git -c core.autocrlf=false archive --format=tar --output=$producerArchive $producerPin
tar -xf $producerArchive -C $producerSnapshot
node tests/overmap-view/capture-c2.mjs --producer-root $producerSnapshot --producer-commit $producerPin --output-dir tmp/ui-c2-recapture
Get-ChildItem -LiteralPath tmp/ui-c2-recapture -File | Get-FileHash -Algorithm SHA256
```

Hashes must match the table. Remove only those task-owned temporary paths after
checking their resolved paths stay inside this worktree's `tmp` directory.
The existing C1 reproduction command remains valid at its own fixed pin.

## Limits

This establishes UI compatibility with an accepted procedural world, not a
playable nine-level campaign, complete gate/clock/resource/ambient execution,
physical navigation or installed-engine adoption. The full fixtures are
development evidence, not a player/debug view. C3 remains separate.

No renderer, production skin or browser workflow is adopted here. The
[existing rust/mud/grime wireframes](overmap-flows.md) still guide the later visual
tranche. Root test/export integration remains with Coder/Architect; the direct
Node command above exercises this lane independently. No retained server,
watcher or background helper is needed.
