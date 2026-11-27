# U2 flat C4 bridge checkpoint

This extends protocol commit `5dd93d2706833fcd33c849ee45259a30b4d99946`.
The reviewed pure APIs/types are unchanged. Fixed C4 producer:
**`c86a866f8fb206f219b7f41a74326be72449a2b1`**, now accepted by Architect for
the actual A2 flat map. Its art is accepted
`d1fc681f1b537e3cac7cac8d05bdea7dd18d1d0d`.
Final real stair traversal/restoration remains a separate required extension.

## Live proof and replay distinction

The isolated offline consumer installs the public C4 game/core packages and
loads exact UI API bytes from Git `5dd93d2`. Every one of the 31 packed game
files is checked against fixed C4 Git bytes before installation. All runtime
resolutions stay in that consumer; private SDK imports refuse, test geometry is
excluded and no DOM/Three/renderer participates.

The seven real snapshots project unchanged host text, pose and action statuses.
The native recipe contains 70 walks and two inscription requests. The first
**71 commands are UI-generated intents**: 70 walks plus the first eligible
inscription interaction. The real preview then says the Word is already known.
U2 correctly refuses the recipe's final interaction as `action_blocked`.

The **72nd command is explicitly a direct host no-op probe**, not a UI-generated
intent or a bypass in product code. Its fresh command ID commits revisions/
receipt but no new life effects. That probe completes the producer's golden
72-command replay to identical full save bytes. Retrying the same committed
command ID after restoration is separately quiet with no new events/state.

| Identity | SHA-256 / value |
| --- | --- |
| Core archive, unchanged | `4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20` |
| Clean-source game archive | `6baa8631be2186c62f1ddafcad7b15a84bbe49a65763d33301aec5229235ce78` |
| Captured bridge fixture | `73be04c49f211b4d2588d59ff1a7c113d58b356845ea33a11e62d9e6486aeec5` |
| Complete save, without file LF | `a3b328dcabcc440cd12ce5782a09d1603ea03dec6708c9d1338a4b6a1c8159c7` |
| Complete save size | 1,097,315 bytes |
| Verified core files / game payload files | 463 / 31 |

The core source is `5d19e6198b25e14ef98caf8dbad04ba739f96506`, tree
`4504277cc6576a7c425c1c6668aa82041403c4bc`. Package versions alone are not the
identity proof. The tested clean-source game archive has its own hash above;
the producer's earlier recorded pack hash remains separately in provenance.
The runtime payload checks use exact Git bytes rather than equating the packs.

## Behavior covered

- Current Hellmouth, Arrivals and rear Throat host snapshots; outer revisions
  diverge from inner story revisions and every emitted intent uses the outer one.
- Complete save equality across projection/intent creation, restoration and
  repeated inspection/retry; original source effects occur only in the host.
- Physical movement after a valid interaction preview makes its old command
  stale. A forged client availability preview is rejected by the host's actual
  reach check as `ANCHOR_NOT_REACHED`.
- Declined, thrown and promise-valued persistence roll back a real art-map
  passage attempt and preserve the full save and prior view.
- Invalid JSON loads preserve the full save. Foreign run/world/map/binding
  commands refuse before a reused receipt; all five UI context fields guard
  incoming views, including body profile.

At the actual rear-Throat pose the first stair action is unsupported; the return
flight is not offered there. U2 refuses both and cannot prepare an advance while
idle. Direct adversarial host attempts for both flights return
**`STAIRS_UNAVAILABLE`**, with unchanged saves. No active real route, traversal
distance or mid-stair restoration is claimed in this flat checkpoint.

## Validation on 2026-11-27

| Command / working tree | Result |
| --- | --- |
| `node --test tests/location-view/*.test.mjs`, UI | 53 passed, 0 failed, 0 skipped |
| `npm run check`, UI | Syntax/JSON and immutable source/inventory passed |
| `npm test`, UI | Existing root suite: 116 passed |
| `npm run test:installed -- --core-archive ...`, isolated exact C4 source | Public-core proof, 16 C3 regressions and 17 actual-map scenarios passed; 59 producer resolutions / 463 core hashes verified |
| `capture-c4-flat.mjs`, empty offline consumer | 71 UI intents + 1 explicit host probe; full save equal; 53 bridge resolutions audited |
| Independent recapture | Bridge fixture reproduced byte for byte |

Regular U2 tests use real captured inputs without loading the SDK. They do not
rerun native movement on each invocation; the live capture command does.
The fixture stores snapshots, command inputs, hashes and receipts, not the
megabyte save a second time. That exact save remains in fixed C4 Git evidence.
Lane-owned attributes preserve JSON fixture bytes across Windows checkouts.

## Reproduction

Run regular checks from the UI worktree with Node 24 (concrete runs used
`v24.15.0` and npm `11.12.1`):

```powershell
node --test tests/location-view/*.test.mjs
npm run check
npm test
```

Prepare the fixed producer without using a moving worker checkout:

```powershell
$producerPin = 'c86a866f8fb206f219b7f41a74326be72449a2b1'
$uiPin = '5dd93d2706833fcd33c849ee45259a30b4d99946'
$coreArchive = (Resolve-Path -LiteralPath 'PATH/nautilus-engine-core-0.10.0.tgz').Path
$proofRoot = Join-Path (Get-Location) 'tmp/u2-c4-reproduction'
$producerRoot = Join-Path $proofRoot 'producer'
New-Item -ItemType Directory -Path $producerRoot -Force | Out-Null
$producerTar = Join-Path $proofRoot 'producer.tar'
git -c core.autocrlf=false archive --format=tar --output=$producerTar $producerPin
tar -xf $producerTar -C $producerRoot
Push-Location $producerRoot
try {
  npm run test:installed -- --core-archive $coreArchive
} finally {
  Pop-Location
}
$archives = @(Get-ChildItem -LiteralPath (Join-Path $producerRoot 'tmp') -Directory -Filter 'installed-archives-*')
if ($archives.Count -ne 1) { throw 'Use a fresh isolated producer directory.' }
$gameArchive = Join-Path $archives[0].FullName 'sewer-demons-revival-0.1.0.tgz'
node tests/location-view/capture-c4-flat.mjs --producer-commit $producerPin --ui-commit $uiPin --core-archive $coreArchive --game-archive $gameArchive --output-dir tmp/u2-c4-recaptured
Get-FileHash -Algorithm SHA256 -LiteralPath tmp/u2-c4-recaptured/c4-flat-bridge.json
```

The bridge hash must match the table. The capture verifies both archive hashes
and every game payload byte, installs offline with scripts disabled, and removes
its own short-lived consumer/cache directory in a checked finally path.
The producer proof retains small archives under its own temporary source and
a named `sdr-proof-*` temp directory; clean only the paths created by your run
after preserving reports and checking exact ownership/resolved paths.

## Scope and next extension

Changed files stay in `tests/location-view/**`, `docs/ui/**` and the existing
module guide. Runtime APIs, shared contracts, root package/export/test settings,
art/engine data and all other lanes remain unchanged. No server or retained
background helper is needed. Root integration stays with Architect/Coder.

The final stair producer must add actual route sweeps, both signed directions,
walking guards while active, pause/restore/resume and changed-binding refusals
using the reviewed final A2 geometry. Protocol fixtures alone cannot certify it.
Painterly rust/mud/grime flow direction is retained; rendered skins, camera/input,
browser playability and nine-level physical completion remain later work.
