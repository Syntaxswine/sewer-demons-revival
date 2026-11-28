# Phone controls and Pages preparation

Accepted UI producer: `ffe22b6144304836b4a8d3cfa464d65cb5ba7adb`.
Architect integration: `a57ab02`.

The fixed Git archive was independently inspected and tested. All 46 actual
input-state/DOM-event cases, `npm run check` and all 198 existing tests pass.
Simultaneous move/look, secondary action taps, latest-view activation, paused
story reading, checkpoint callbacks, context/rewind retirement, capture loss,
visibility changes and owned-resource cleanup are covered. The borrowed canvas
and Coder's keyboard/camera/host ownership remain intact. No root package edit
was included. Coder was given the exact accepted checkpoint for integration.

This accepts a headless producer, not a measured phone layout. Actual portrait
frames, hit targets, scene agreement and full story/stair workflow remain the
C5/U3/A4 browser gate.

The user explicitly requested GitHub Pages. The private game repository's API
returned 422 (`Your current plan does not support GitHub Pages for this
repository.`). The separate public
[preview repository](https://github.com/Syntaxswine/sewer-demons-preview) was
created and its visibility/admin access verified. The game repository was
independently verified still private. No site has been deployed at this point.

`tools/pages/prepare.mjs` verifies an external reviewed file/hash allowlist,
captures those exact bytes, adds `.nojekyll` and writes a publication receipt
outside the site. `verify.mjs` requires its explicit reviewed SHA-256 and
rechecks destination, exact file set, lengths and hashes. Eighteen headless
cases pass, including content/addition/removal drift, malformed identities,
path escape, excluded payloads, receipt tampering and output containment. The
new tools do not push or change GitHub settings by themselves. Runtime/license
review and the installed browser dependency audit remain separate required
checks. The producer artifact and actual Pages build are still pending.
