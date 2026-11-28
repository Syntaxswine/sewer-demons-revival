# Public phone preview

The user authorized a GitHub Pages playtest and subsequently requested that
the whole game repository be public. Publish the reviewed browser output on
`Syntaxswine/sewer-demons-revival`, branch `codex/pages-preview`. Its intended
site is <https://syntaxswine.github.io/sewer-demons-revival/>. The earlier
separate-repository workaround for private-plan limits is superseded.

Coder owns the browser producer, mounted-prefix checks and runtime audit under
`tools/browser/`. Architect reviews its fixed commit and owns this publication
packet, preview branch and Pages settings. No engine archive, donor credential,
source snapshot, private photograph or review report belongs in the public site.
Keep required runtime notices. The explicit repository-visibility instruction
is separate from selecting a source license; no new license is inferred.

The external reviewed allowlist has this shape (hashes and lengths are actual
bytes; `sourceCommit` is a fixed full Git commit):

```json
{
  "version": 1,
  "sourceCommit": "40 lowercase hexadecimal characters",
  "files": [{"path": "index.html", "bytes": 123, "sha256": "64 lowercase hexadecimal characters"}],
  "totalBytes": 123
}
```

Prepare a new immutable packet after the browser artifact is reviewed:

```text
node tools/pages/prepare.mjs --site PATH --allowlist PATH --out NEW_DIRECTORY
node tools/pages/verify.mjs --packet NEW_DIRECTORY --sha256 PRINTED_PACKET_SHA256
```

The check rejects unlisted, changed, linked and non-runtime files, local paths,
source-map references and recognizable credentials. It checks case collisions
and exact file/byte totals. This is an additional publication check; it does not
replace source/license review or Coder's actual installed runtime-closure audit.
It adds an empty `.nojekyll` and stores its receipt outside `site/`. The output's
parent must already exist; the new packet directory must be outside the input.

Publish only `site/` to the public game's `codex/pages-preview` branch, using a
normal commit whose parent is the current remote head. Recheck `packet.json`
against the explicit reviewed SHA-256 with `checkPacket` immediately before
staging. Never force-push. Configure native Pages branch publication from
`codex/pages-preview`, path `/`; GitHub serves the prebuilt files without private build inputs.
Keep checks, manifests, Git metadata and logs outside that tree. After pushing,
verify the Pages build, its commit identity, project-prefix asset loads and the
actual phone workflow. A prepared packet alone is not a deployed playtest.

Preserve the reviewed bytes through Git staging too. Windows line-ending filters
must not change the packet. The first publications wrote raw blobs with
`git hash-object --stdin` and an explicit index, then re-read every blob from
the completed Git tree and compared its length/SHA-256 before pushing. Keep a
normal parent for subsequent artifact commits and verify the expected remote
head; the initial artifact branch alone has no parent. Publication receipts and
restart sources remain outside the hosted tree.
