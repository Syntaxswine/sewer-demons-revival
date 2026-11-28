# First hosted Hellmouth phone preview

The [phone preview](https://syntaxswine.github.io/sewer-demons-revival/) is live
from the public game's `codex/pages-preview` branch. Source remains on the
reviewed development branches; the Pages branch contains only the prebuilt site.
The repository homepage points to this URL. No private build credential or SDK
archive is deployed.

| Version | Source | Pages artifact |
| --- | --- | --- |
| Initial C5 | `dc1a3174713ef57fa13e120d62a5bd75174982d4` | `2888d098140ca12c8ff87580b90ba984e1f10bea` |
| Camera-checkpoint correction | `2656bcf1e9049144b704d19db18d5733e219a6ea` | `b1e1d871776eb4df85375d0243a4e29c1636dd16` |

Both Pages builds completed for those exact commits. The corrected site has90
files and7950786 bytes. Its external producer file-list identity is
`1224e14b1f79d56e503074c56ad2c7694be7addbe94e46ea8f7875c8b22be81a`;
Architect's checked publication-packet SHA-256 is
`3af9f10885e78c64ba8b9dace4e5ad19532ddf833d1379e53fd9aa003a80171a`.
All90 raw Git blobs were verified before the normal fast-forward update.
HTTP checking then verified89 hosted resources plus the root index, including
exact bytes and JavaScript/JSON module MIME types. `.nojekyll` is a build marker,
not a required browser resource.

## Independent headless acceptance

An isolated clean checkout of C5 passed `npm run check`,260 regular tests,
12 legacy kernel+15 sliding+7 session cases, the installed C3 regression16,
actual-map C4 scenario23 and the four C5 scenario groups. The latter replay162
inputs and four mid-route restores. The public package closure retained64
resolved local edges and verified463 core file hashes.

A fresh offline core/renderer/game build checked463 core and460 renderer hashes
and produced all90 files byte-identically to Coder's fixed handoff. Its48-module
portable replay reproduced the installed final save,16 milestone snapshots and
the sliding snapshots exactly, with15 actual Three-camera basis checks. The
production graph has no Node or sibling-source fallback. Native assets, body,
query frame, selected story profile and engine pins remain unchanged.

C5.1 changed one production file: the session controller. Independent checks
passed260 regular tests,10 actual-core session cases and the emitted closure
against the original native save/snapshot evidence. Deliberate look now marks
the checkpoint unsaved, an older asynchronous save cannot mark a newer camera
state saved, and a look-only pause saves without changing native story state.
Untouched initial Continue data stays preserved. The exact corrected artifact
was independently rebuilt and compared again before publication.

## Actual initial browser review

A hidden in-app browser rendered the real hosted game at390x844 and360x800 CSS
pixels. Visible controls measured at least52px high; the narrower story text
used16px. Keyboard walking, mouse look, Story/Menu pause and actual IndexedDB
Save→page reload→Load worked. An isolated320x300 scene crop matched byte-for-byte
after restoring the walked position. These are desktop browser viewport checks,
not physical-phone performance or trusted multi-touch evidence.

The initial view and narrower story sheet below are deliberately selected,
byte-identical copies of the actual JPEGs reviewed by Artist A4:

![Initial 390x844 Hellmouth view](images/c5-dc1a3174/hellmouth-start-390.jpg)

![Story sheet at 360x800](images/c5-dc1a3174/story-360.jpg)

The browser review found C5.1's camera-only saved-status issue; its correction
is the second artifact above. Artist's bounded five-frame review
`c962a681969304d6b71fec92090d6de9ac841a21` confirms readable prose and visible
paint/uvula while identifying a nearly-black rear region. Individual rear
treads, landing edges and void need targeted frames and restrained local light;
raising the already-bright foreground exposure is not accepted as the solution.

## Remaining browser gate and assignments

This is a review preview. Actual browser source crossings/primer reach, both
stair flights/directions, mid-route restoration, lower stop and simultaneous
pointer workflow remain open. Their native/portable headless counterparts pass;
that does not substitute for the remaining browser workflow.

Coder C5.2 starts at2656bcf with an isolated real-host QA harness, a visible
read-only inspector and complete replay-generated fixture saves loaded through
the common decoder, plus restrained rear lighting. QA fixtures and telemetry
stay outside the production site. Supplied checkpoint stores remain borrowed;
the normal IndexedDB store remains app-owned. No ad hoc pose/story edits or
geometry/body/FOV changes are authorized by this tranche.

UI U3.1 starts at the same fixed commit with a labelled real-browser synthetic
PointerEvent module, separate from trusted physical touch/native capture claims.
Artist A4 reviews the resulting fixed rear, primer, counter and route frames.
The independent source-ordered illustration queue continues separately.

All Architect build/proof processes exited, the temporary browser tab closed
and its viewport override reset. No local server or disposable helper is retained.
The requested GitHub Pages site remains published.
