# Room illustration review

Open [index.html](index.html) by double-clicking it in the complete project tree.
For a portable copy, extract the supplied review ZIP and double-click its top-level
`index.html`. No account, network, web server, CDN, JavaScript or build is required
to review the prepared files. Keep its folders together.

The master gallery groups all nine levels and features selected pictures near the
top. Click a thumbnail for the original description beside the picture, stable
room ID, level, image version, review status, retained drafts, exact prompts,
spatial references and incidental interpretation. Click the large image for its
full-resolution file. Room pages have previous/next navigation. Browser printing
uses a separate readable print style.

Give feedback by stable room ID, for example `Hellmouth` or `TheIndenture`, plus
the version. Artist selection is not Architect acceptance. Failed drafts and
queued entries are explicitly labelled and are not presented as finished work.

## Coverage and source

[The machine-readable queue](../../../art-source/room-illustrations/coverage.json)
covers all **187 canonical places**, with a separate disposition for all **245
catalogued passages**. The original source commit is
`0f3451fc69956d68219d75f6c40928527c88e0ae`; the fixed A3 assignment is
`dabd1eed94409a02de012f4f13ac131fd68ff7a3`.

The first batch has **four selected pictures**: `Hellmouth` v2, `TheThroat` v2,
`TheArrivals` v1 and `TheIndenture` v1. The latter is a counter vignette within
Arrivals, preserving its separate source identity; it is not a fourth physical
room. At that checkpoint **183 canonical places remained queued**. Current counts
are in the gallery and manifest. Queued physical-room/scene status is honestly
pending individual source reading. A canonical-place count is not
a claim that the source has 187 separate physical rooms.

Eighteen state passages share their canonical place and remain candidates for
supplemental state detail. Eighteen endings, twenty-one system/action passages
and one widget have explicit non-room dispositions. They do not create invented
rooms. Co-located canonical scene identities will be reconciled as their sources
are read, with a detail/vignette where useful.

The initial order is the four Hellmouth scenes, then L1 through L9 in source
order, skipping completed L5 entries. Work continues in groups of roughly four.
The human gallery and coverage manifest are cumulative; each fixed ZIP is a
stable review snapshot of its committed batch.

## First-batch art QA

All six retained generated versions were visually inspected. The first Hellmouth
draft made the rear stair read as ascending and added an unsupported side-arch
plaque; v2 corrects both. The first Throat draft copied front-jaw landmarks and
the beadle into the rear view; v2 removes them while retaining the separate
downward stair, fleshy uvula and half-swallowed voice. These failures remain
available for comparison and are not selected.

Arrivals retains the open pen and ordinary lobby horror. Indenture uses the
same counter/clerk, two register contracts, blank name slots, ink-wet claw nib,
second clerk and rough work rags. The wedding band is a very small background
cue, not a jewellery/portrait accuracy claim. The Architect accepted the first
review delivery at `c6152b1838a3a296b17cf80601a02d13166f430a`, including independent
source-image and archive checks. Those four pictures are **ready for user
feedback**. Later picture statuses are recorded individually in the gallery.

Style, lighting, exact camera, creature anatomy, lamp/rail designs, wear and
alien mark shapes are artist interpretation. Protected source relations follow
original prose and accepted A2 references. Illustrations do not replace native
meshes, certify physical dimensions or adopt maps/collision/playability.

The built-in `image_gen` tool was used once per asset/revision. Exact prompts,
source file/span/commit, available output metadata, normalized reference paths,
file hashes and QA notes are retained in
[art-source/room-illustrations](../../../art-source/room-illustrations).
No model identifier or seed was returned; neither is invented. All project
images are copied into `assets/illustrations/rooms`, not left only in CODEX_HOME.

## Authoring and portable bundling

These commands are for the Artist, not required to open a prepared gallery:

```text
python tools/art/run.py tools/art/room_illustrations.py sync
python tools/art/run.py tools/art/room_illustrations.py check
python tools/art/run.py tools/art/room_illustrations.py bundle --commit FULL_FIXED_SHA --out output/art-review/a3-batch01-FIXED_SHA
```

Python dependencies are the existing
[art requirements](../../../tools/art/requirements.txt). `sync` reads the original
Twine through fixed Git objects, verifies the preserved source bytes, captures
passage snapshots, updates coverage and creates only review thumbnails. It never
calls an image provider or changes canonical game sources. `bundle` reads images,
prompts, references and source from a full immutable Git commit, writes a
self-contained gallery, and checks ZIP CRC and resource bytes against that commit.
It uses no retained server/helper.

[Artifact checks](check-results.json) verify source/image/prompt/reference hashes,
all canonical/passages dispositions, local HTML links and absence of external
gallery dependencies. They also refuse a missing place, a state variant invented
as a new room, a failed draft marked selected, and Indenture made a fourth room.

The [Git-free gallery rebuild](reproduction-check.json) reproduces derived
coverage/metadata, source snapshots, thumbnails and static HTML byte for byte
from the saved images and source. It does not replay ImageGen. The original
source byte captures are verified against recorded SHA-256 and Git blob identities.

Generated catalogue identity uses the explicit policy
`generated-catalogue-crlf-to-lf-v1`: convert CRLF pairs to LF before SHA-256,
matching the existing C1 inventory check. Other bytes, formatting and content
remain significant. Twine, images, prompts and reference hashes remain exact
byte identities. The [portability proof](catalogue-portability-check.json)
reproduces the original Git-archive failure, accepts both actual LF and CRLF
catalogue files, and refuses a real catalogue title change.

The in-app browser rejected `file://` navigation under its URL security policy.
Automated browser visual review is therefore **pending**. No alternate browser
or serving workaround was used. The individual images were visually reviewed;
gallery links and source/image files are checked programmatically. The Architect
can open the delivered offline ZIP for the remaining visual layout review.

Personal creative studies are kept separately and excluded from this packet.


## Exact state excerpts

When a room starts inside a story condition, its selected image record may name
an exact `sourceDescriptionSelection` (original line span and illustrated-state
label). The gallery preserves that prose, records the raw source-slice hash and
keeps the full untouched passage beside it. It refuses out-of-passage spans and
control macros inside prose excerpts. TheCleanPool's new/unwon picture uses
original lines381–392; its won/fouled/used states remain the same place and are
not silently combined into that description. Ordinary opening prose is unchanged.
