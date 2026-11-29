# Six individual query forms

The additive C6.5 selection is `reviewedRoomSetSelection` on the public
`sewer-demons-revival/room-library` entry. It pins the accepted Artist commit
`039e34279b46198ccece42509cb9c270e1414afe` and the root v3 selector at
`3f953fd4d6f2ab5b181a3916200206447f52b1d9`. `files` identifies fourteen
original UTF-8 files by role, original Git commit/path/hash, byte length and
sanitized snapshot path. `expected` retains the normalized design/library
identity and source coverage counts. Only the separate normalized design copy
may fill null `evidence.authoringCommit`; the original stays untouched.

The early interface checkpoint provides `getReviewedRoomSetExample()`: the
actual Counterweight form, its original query bytes/parsed geometry, source
binding and unresolved records. Its `completeSetValidated:false` flag describes
this checkpoint. The complete six-form input/restore/local-evidence API is still
in progress. No callable placeholder API is exported.

Positions use local query metres `{x,y,h}`, with horizontal x/y and h up.
`floor.counterweight-side` is a shell-local floor, not L3 or an SDK floor index.
The return port's mating plane is x=1.75; its inward approach is x=1.2. The
declared 1m-wide by 2.4m-high lane is checked against the original finite support
and blockers. An isolated mating plane supplies no outboard landing. Quarter
turns are proper rotations, never mirrors or rescaling. Empty reservations
create no machinery, item or source state.

The complete selection includes two service forms with 2.0m port headroom and
four vault/L3 forms with 2.4m port headroom. Query and visual-manifest hashes are
distinct. Manifests reference a separate visual closure; no mesh/image import
or rendered-geometry proof follows from this boundary. The Artist arrangement
is not consumed. Existing reviewed single-vault/native APIs and fixtures remain
unchanged. No campaign placement, source entry, SDK, renderer or gameplay is
provided here.

Reproduce the early selection from immutable Git objects:

```sh
node tools/room-library/select-reviewed-set.mjs --check
node --test tests/room-library/reviewed-set-example.test.mjs
```

Early checkpoint validation: source check; 489/489 regular tests, no skips;
offline `node tools/room-library/prove-pure-package.mjs --reviewed`, including
the actual example self-import and SDK absence. The toy HTTP regression helper
exited 0 and released its port; the offline consumer/cache were removed.
