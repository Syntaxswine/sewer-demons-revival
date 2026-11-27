# C3 installed public engine acceptance

Accepted by Architect on 2026-11-26 from implementation
`c55a2c5f3ac440dedfc5b195fbee9ab557b85a0e`, verification adjustment
`336e669b9b018fe9d9fc03301111c00f8dc31bec` and correction
`b1190767a8a5be6dd1561184a1e9aa25872e7bc3`. Integrated individually as
`c9edabe`, `aa9d45a` and `924fa4d`; the intervening personal study was excluded.
C1/C2 game code and the reviewed engine pin remain unchanged.

## Accepted boundary

The optional `sewer-demons-revival/campaign/nautilus` entry imports only the
installed core's public world, interactions and capabilities entries. Selection
is Nautilus commit `5d19e6198b25e14ef98caf8dbad04ba739f96506`, tree
`4504277cc6576a7c425c1c6668aa82041403c4bc`, generated package
`@nautilus-engine/core` 0.10.0. The core archive SHA-256 is
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`.
The [selection](../../source/nautilus-selection.json) retains source and payload
identity; the optional peer version is only a resolution hint.

Real engine door and movement results gate a source-backed Arrivals transition.
The complete candidate retains generated world, selected-fragment story state,
engine world/interactions/actor and command receipts in one synchronous
whole-record compare-and-swap persistence hook. Refusal or failed persistence
leaves the accepted record intact. Story events retain their original C1 IDs;
physical event IDs include run, generated world, command and event index.

Outer commands require the current run and world before receipt lookup. Restores
pin the fixture's static world, door definitions and actor identity/body/speed,
while allowing supported door state and actor pose/revision changes. Constructor
and load use the same decoder with an 8,000,000-byte UTF-8 limit before parsing.
The explicit outer save version is 2 and profile is
`revival-installed-semantic-fixture-v2`. Prototype v1 saves and context-free
commands refuse; no silent conversion is provided.

## Independent evidence

Architect extracted the fixed corrected commit into a clean review directory.
On Node 24.15.0, `npm run check`, all **45 Node tests**, and
`npm run test:installed -- --core-archive PATH` passed. The cached archive hash
matched the reviewed selection. The proof installed offline with scripts
disabled into an empty consumer, checked all **463 core file hashes**, audited
**244 resolved module edges** inside the install, rejected private imports and
loaded no DOM or Three modules. Its **16 installed regressions passed**.

The scenario closes the gate, refuses blocked movement, opens and crosses it,
applies original selected Arrivals hint/rest effects, returns, learns the
inscription once, and restores the complete save with quiet retries. Invalid
saves and declined compound persistence preserve accepted state.

Architect also replayed the original independent failure probes against the
corrected installed game package. A queued run-A physical command after loading
run B refused with `INSTALLED_COMMAND_CONTEXT` without mutation. Removing the
required door refused with `UNSUPPORTED_SCENE_BINDINGS`; the retained closed
gate still blocked walking. Physical event IDs differed between runs. An
8,121,209-byte receipt save refused with `SAVE_BUDGET` at both restore entries.
The regression suite also covers independent run/world changes, mutable scene
round trips and the exact 8,000,000/8,000,001-byte boundary.

Integrated implementation paths match the reviewed corrected candidate. Logs,
exact archives and independent probe source/results are retained in the local
Architect review record; committed evidence is
[c3-installed.json](../../source/evidence/c3-installed.json) and
[c3-regressions.json](../../source/evidence/c3-regressions.json).
Disposable installed consumers and caches were removed; no helper server remains.

## Limits and decision

This proves an installed public dependency closure and one compound headless
workflow. The ten-metre fixture is semantic test geometry, not accepted artwork
or a native Hellmouth map. C1's selected-fragment/no-ambient story profile still
applies. Complete campaign gates, encounters, combat, resource/clock viability,
production disk durability and visual/input playability remain unproved.

The public headless closure is preferred because it preserves Revival's story
authority, uses a small explicit integration boundary and makes consequential
movement/actions testable before art and rendering adoption. No processor-cost
or full-game performance claim follows from this acceptance.
