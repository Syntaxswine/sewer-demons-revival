# U2 final stair bridge

The unchanged pure U2 API now projects the accepted final A2/C4 snapshots and
prepares real stair-start/advance intents. No producer/contract incompatibility
was found. This is a bounded extension of the accepted
[flat bridge](u2-flat-c4-review.md), whose files and evidence remain historical
and unchanged. It adds no renderer, camera, input implementation or skin asset.

## Fixed boundary and evidence

- Producer: `f6a8ba3e45bea501c08f5a91b9caa68c4770b93d`, independently accepted by
  Architect; final A2 `ea68a3ea93f01449a15c028f5927c68b853bf56b`.
- UI runtime: exact `5dd93d2706833fcd33c849ee45259a30b4d99946` Git bytes,
  SHA-256 `52e3c09d4f2c462bec45f74aa8c07d4d69c746ad07199872722d167b1148e7d8`.
  `projectLocation`, `createWalkIntent`, `createInteractionIntent`,
  `createTraversalIntent` and their types are unchanged.
- Binding: `88c422368b2eada7b384a90e8166f732fe715ccc638b348506e636bd3ccbf6cf`.
  Sidecar SHA-256: `d5750d7f046d9cf6b3036dcaa114d81b86b15c54e6d3e8a4dfbbc9f4c0a013b8`.
- Core: commit `5d19e6198b25e14ef98caf8dbad04ba739f96506`, tree
  `4504277cc6576a7c425c1c6668aa82041403c4bc`; unchanged archive SHA-256
  `4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`.

| Artifact | SHA-256 | Bytes / scope |
| --- | --- | --- |
| Exact clean Git game pack | `48fbd143d21755e9eece43f2d9bcfa8ec2a47069693008529f435e52295a5454` | All 31 payload files compared directly with producer Git blobs |
| [Bridge fixture](../../tests/location-view/fixtures/c4-final-bridge.json) | `9f31f20f09fc9879c384fb829567e3cde90a6df8a4cb3cdc738b2b5a0c30d0fe` | Real inputs, hashes and checked receipts |
| Complete final save, without file LF | `6e59ae63d96796f85bbfaa31735d9d38bb4051e7abede318517d19bc05fe82a6` | 1,497,951 |
| Complete first mid-route save, without file LF | `b2cf65202375a4a923ea0d5e657f2a935526680668111889ac3b9dc1c25bfeac` | 1,474,452 |

The fixture also records hashes for all five exact producer input artifacts,
all 31 package payloads, the driver and the original producer-recorded pack
`5c99ba1a...`. That earlier pack is a separate hash, not the clean Git pack used
here. The first local export used Windows line-ending conversion and was refused
by the Git-byte guard before installation. Re-exporting with
`git -c core.autocrlf=false archive` produced the byte-exact pack above, also
independently reproduced by Architect. No guard was relaxed.

## Actual host/UI results

The literal 162-command recipe is **161 UI-generated intents**: 116 walks,
one inscription interaction, four stair starts and 40 explicit advances. At
recipe index 71 the real inscription preview says the Word is already known.
UI refuses `action_blocked`; one separately labeled **direct host no-op probe**
reproduces the historical source receipt without life effects. It is not a UI
intent. Four further raw walking refusal probes are also explicitly host-only.
No blocked preview is bypassed in a product flow.

All 16 producer snapshots project exact host text, actions, query-world pose
and motion. The stair sequence is first flight forward, return flight forward,
return flight reverse, first flight reverse: directions `1, 1, -1, -1`.
Every advance carries only `{seconds: 0.25}` and the **outer stateRevision**.
UI retains the signed direction and positive along-trip distance exactly; it
never derives route geometry, chooses direction or treats storyRevision as the
command revision. The complete final save matches the producer literal bytes.

For each of the four real mid-route checkpoints:

- A constructor restore and an explicit load each reproduce the complete save.
- Repeated projection and advance preparation leave that complete save unchanged.
- Replaying the last receipt emits no events and changes no progress or state.
- UI walking refuses `walking_unavailable`; a separate raw host walk refuses
  `IN_TRANSIT`, also without changing the save.
- Each restored host completes eight explicit UI advance intents. Both resulting
  saves match one another and the uninterrupted host at the same landing.

That is eight restored hosts and 64 additional UI advance intents in isolated
resume probes, separate from the 161-intent primary replay. Merely reading a
pending route never advances it. All 40 primary in-flight snapshots also guard
ordinary walking. Both complete producer saves are checked literally; hashes in
the fixture avoid duplicating megabyte saves in the UI lane.

False, throwing and promise-valued persistence are refused atomically for room
entry, stair start and advance (nine command probes), and for mid-route load
(three load probes). Codes are `COMMIT_DECLINED`, `HELLMOUTH_REFUSED`,
`COMMIT_DECLINED`. Accepted complete saves/views remain unchanged. The host
rejects a stale preview, forged reach availability, foreign run/world/map/binding
identities even with a reused receipt ID, malformed JSON, and the historical flat
save (`SAVE_VERSION`). Static real-input cases additionally preserve accepted
views on malformed signs, stale revisions and equal-revision progress conflicts.

The empty offline consumer audits **53** local resolutions, verifies **463**
installed core file hashes, refuses private engine import and excludes test
geometry. It imports the public `/hellmouth/nautilus` host and fixed UI module
bytes; no moving builder checkout, DOM, renderer, Three or private SDK path is a
runtime dependency. The producer's broader installed scenario audits 59
resolutions; these are distinct counts.

## Checks and reproduction

| Check | Result |
| --- | --- |
| `node --test tests/location-view/*.test.mjs` | 64/64, including 11 new final-stair cases |
| `npm run check` | Passed syntax, JSON and immutable source/inventory checks |
| `npm test` in this UI branch | 116/116 baseline tests; direct U2 discovery remains explicit here |
| `npm run test:installed -- --core-archive ...`, isolated fixed C4 source | Public-core proof, 16 C3 regressions, 23 actual-map scenarios; 162-command replay, 463 core hashes |
| `capture-c4-final.mjs` in an empty offline consumer | Complete final/mid-route saves, four signed traversals, eight restores and atomic refusal probes passed |
| Independent UI recapture | Byte-identical bridge fixture |

Regular U2 tests use captured real inputs and do not load the SDK or execute
movement. The capture command runs the actual installed host. Node 24.15.0 and
npm 11.12.1 were used. From the UI worktree:

```powershell
node --test tests/location-view/*.test.mjs
npm run check
npm test

$producerPin = 'f6a8ba3e45bea501c08f5a91b9caa68c4770b93d'
$uiPin = '5dd93d2706833fcd33c849ee45259a30b4d99946'
$coreArchive = (Resolve-Path -LiteralPath 'PATH/nautilus-engine-core-0.10.0.tgz').Path
$proofRoot = Join-Path (Get-Location) 'tmp/u2-final-reproduction'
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
node tests/location-view/capture-c4-final.mjs --producer-commit $producerPin --ui-commit $uiPin --core-archive $coreArchive --game-archive $gameArchive --output-dir tmp/u2-final-recaptured
Get-FileHash -Algorithm SHA256 -LiteralPath tmp/u2-final-recaptured/c4-final-bridge.json
```

The last hash must match the bridge fixture above. The capture validates both
archive hashes and every producer package byte before installing offline with
scripts disabled. Its finally path removes its own checked temporary consumer
and cache. The producer proof deliberately preserves small archives in its own
temporary source and a named `sdr-proof-*` directory; preserve reports/restart
pins, then clean only paths created by your run after checking ownership and
resolved containment. No server or retained helper is required.

Changed files are lane-owned tests/fixtures, this packet, the module guide and
flow/brief notes. Root public export, whitelist and test discovery remain with
Architect/Coder; Architect has integrated the earlier U2/flat checkpoint. The
pure runtime/types, U1, historical flat proof, shared contracts, art and engine
are unchanged. Follow the [current-location flow](location-flows.md) for painterly
rust/mud/grime direction and safe progress/restore feedback.

Limits remain the selected Hellmouth standing-body AABB/authored-route subset,
selected original fragments without ambient encounters, and explicit host
capabilities. No nine-level physical completion, implicit step/fall/fluid solver,
rendered skin, browser workflow or input/accessibility/playability claim is made.
