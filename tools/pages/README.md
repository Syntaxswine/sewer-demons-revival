# Public phone preview

The user authorized a GitHub Pages playtest. GitHub refused Pages on the private
game repository under the current plan. The separate public
[preview repository](https://github.com/Syntaxswine/sewer-demons-preview) receives
only the reviewed browser output. Its intended site is
<https://syntaxswine.github.io/sewer-demons-preview/>.

Coder owns the browser producer, mounted-prefix checks and runtime audit under
`tools/browser/`. Architect reviews its fixed commit and owns this publication
packet, preview branch and Pages settings. No engine archive, donor credential,
source snapshot, private photograph or review report belongs in the public site.
Keep required runtime notices. Publication does not make the source repository
public or select a new source license.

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

Publish only `site/` to the public preview repository's `main` branch, using a
normal commit whose parent is the current remote head. Recheck `packet.json`
against the explicit reviewed SHA-256 with `checkPacket` immediately before
staging. Never force-push. Configure native Pages branch publication from
`main`, path `/`; GitHub serves the prebuilt files without private build inputs.
Keep checks, manifests, Git metadata and logs outside that tree. After pushing,
verify the Pages build, its commit identity, project-prefix asset loads and the
actual phone workflow. A prepared packet alone is not a deployed playtest.
