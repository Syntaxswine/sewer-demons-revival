# C4 independent foundation

Baseline: `77d7f8f7e101c73ca95041955866d7e8aa4c03ea`. This is a bounded early
review checkpoint. **All physical fixtures in this checkpoint are test-only.**
It selects no A2 geometry and makes no claim that the art map is walkable.

The internal `packages/hellmouth/runtime.mjs` factory stages public SDK actor,
interaction, original story entry/action, revisions and receipts as one complete
save. Persistence must synchronously return `true`; refused/throwing/asynchronous
acceptance publishes no events and leaves the accepted save unchanged. Caller
commands include run/world/map/binding identity, checked before receipt lookup.
Retries are quiet and full-command-bound. Save loading and constructor restore
share one 8,000,000-byte decoder and pin the fixed world, actor body and static
interaction definitions. Mid-stair restore checks the original authored path,
progress, endpoint support, complete path sweep and next public SDK advance.

The story extension is opt-in, named
`sewer-hellmouth-arrivals-throat-selected-fragments-no-ambient-v1`. It retains the
accepted two-place behavior and adds only the original entry clock for TheThroat.
Tests execute the actual pinned source clock fragment with controlled RNG. This
does not adopt ambient eligibility/rolls, voice, endings, work or unbuilt maps.
Walking/traversal seconds do not charge extra campaign time. C3 remains on its
original default story/save profile and its v2 semantic fixture.

`sewer-demons-revival/hellmouth` currently exports pure body/profile constants and
the snapshot/intent TypeScript shapes. The internal runtime factory is exercised
only by fixtures in `tests/hellmouth/`. **The production
`/hellmouth/nautilus` export and `createHellmouthHost` await accepted A2 adoption.**
No caller-selectable test geometry becomes a public production profile.

Validation commands:

```powershell
npm run check
npm test
npm run test:hellmouth-kernel
npm run test:installed -- --core-archive ./tmp/installed-archives-sdr-proof-XWGBdW/nautilus-engine-core-0.10.0.tgz
git diff --check
```

For `test:hellmouth-kernel`, install the same exact archive first when running
from a fresh archive (the optional peer is intentionally not fetched by tests):

```powershell
npm install --offline --ignore-scripts --no-save --package-lock=false --no-audit --no-fund ./PATH/nautilus-engine-core-0.10.0.tgz
```

Expected archive SHA-256:
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`.
This is the unchanged reviewed core from engine commit
`5d19e6198b25e14ef98caf8dbad04ba739f96506`, tree
`4504277cc6576a7c425c1c6668aa82041403c4bc`, version 0.10.0. Kernel tests execute
that installed public package with the game workspace source. They are not yet
an installed-package proof of the production Hellmouth host. The existing C3
offline proof still installs the packed game/core in an empty consumer and
runs its unchanged 16 regressions.

Results: regular suite **122/122**, optional installed-core kernel **11/11**,
existing C3 offline installed proof **16/16 regressions**. Syntax, immutable
source/inventory and whitespace checks pass. The kernel covers actual movement
and source effects, failed source/persistence rollback, once-only learning,
foreign context, geometry/body tampering, bounded restore, square-footprint
support/overhead obstruction and four stair traversals with mid-route restore.
No renderer, Three, network, donor edit or retained helper/server is needed.

Pending: fixed A2 intake, source-mesh correspondence/translation, art-derived
passages/reach/stairs, closed-world geometry validation, production package
export, actual-map saved snapshots for UI and actual-map installed proof.
The final production definition will have a different binding digest and will
refuse test-fixture saves/commands rather than convert them.
