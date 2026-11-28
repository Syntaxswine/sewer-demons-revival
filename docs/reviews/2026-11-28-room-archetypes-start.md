# Complete art input and reusable-room assignments

The next map tranche starts from the complete reviewed illustration selection at
Artist `99a453321b27103f3a2c590e74ccb62502a57869`, on Architect parent
`5abc046b05354d0d4aee57249a0e4279375541c8`. Only the illustration assets,
source-linked art records/gallery and art-only completion audit are selected
from that commit. The existing native Hellmouth, source games, engine pins,
runtime, installed proof and publication settings are unchanged.

The [input ledger](../../source/room-art-selection.json) records the fixed
selection and all 187 selected image/source/record references. Its file hashes
identify exact Git blob bytes at the Artist commit, independent of checkout line
ending conversion. The coverage manifest SHA256 is
`6efb228d4e0169d667f797696d3cf816b66d8cccd6a348c98d0c87589fce80c0`.
There are 228 retained image versions and 245 source passage dispositions across
nine levels. Canonical entries include co-located scenes and approaches; no
independent physical-room count is asserted. Final human art approval stays open.

The [assignment brief](../projects/reusable-rooms.md) and
[shared boundary](../contracts/room-archetypes-v1.md) give A5 to Artist, C6 to
Coder and U4 to UI, in separate branches/worktrees at the published starting
commit. Initial checks are headless. Special room items are deferred; empty
anchors and source requirements can be retained without creating new supplies.

Validation for this coordination/input change:

- `npm run check`: passed, including original source/catalogue and accepted A2
  native-byte checks.
- `npm test`: 277 passed, zero failed/skipped. The first restricted run could not
  create Windows junctions or access its loopback test child; the permitted full
  rerun passed those actual safety cases. No test was skipped or weakened.
- `python tools/art/check_art.py` with repository-pinned NumPy 2.3.5/Pillow 13.0.0:
  passed original bytes, native mesh/ports and source relationships.
- `python tools/art/room_illustrations.py check`: passed all 187 selections,
  245 dispositions, 5,028 links, LF/CRLF catalogue equivalence, real-content
  refusal and seven negative cases.
- `python tools/art/check_room_completion.py`: all nine levels complete,
  187 ready for feedback, zero pending/queued, 228 versions retained.
- Selected-input identity, task-only staged scope, whitespace and affected
  documentation links checked before commit.

Earlier fixed reviews cover all selected images and retained corrections. This
import changes no image bytes and needs no repeated ImageGen or native views.
No installed binding/package implementation changed, so no new installed proof
is claimed or required here. The new archetype validator, assembly tests and
review exporter are assigned work, not implemented by this coordination commit.
Disposable test children stopped through their own cleanup and verified their
ports released; no preview/server is retained.
