# L6 open service frontage / two measured profiles

Lost-and-Found now has an empty measured counter frontage, independent of the
fixed Quiet Booth. The three genuinely shared fixed-size components are the
0.9 × 1.4 m step tile, 0.16 m square post and 0.9 m curved awning bay. Quiet keeps
its closed boards and 3.6 m beam; Lost-and-Found has a new 2.7 m beam, solid
counter, deeper hood and partial end screens. Neither complete form is reused
as the other. All dimensions are new authored interpretation.

Independent Architect review of this full checkpoint is pending. Quiet's first
checkpoint remains accepted as measured authoring input at
`81e69f348498d0a5e394973b472175c325729533`; acceptance
`aac1f8661388b386e5edc26991691e78f096a751`, receipt
`ba90b5befee65448e7af247cff63d3879936cab681cc530d4d5339850033dfec`.
All 350 files frozen at that producer stay byte-identical. Its historical
first-only gallery/proposal is preserved rather than rewritten to claim that
two-source reuse was already established then.

## Review entry points

- [Offline gallery](index.html), [separate local plans](views/two-local-profiles-plan.png)
  and [editable plan](views/two-local-profiles-plan.svg).
- [Same-scale actual export comparison](views/same-scale-comparison.png).
- [New measured handoff](../../../../assets/room-archetypes/lost-found-frontage-v1/authoring.json),
  [query geometry](../../../../assets/room-archetypes/lost-found-frontage-v1/geometry.json)
  and [complete visual manifest](../../../../assets/room-archetypes/lost-found-frontage-v1/visual-manifest.json).
- [Two-source choices](../../../../assets/room-archetypes/frontage-canopy-complete-v1/source-choice.json),
  [reuse input](../../../../assets/room-archetypes/frontage-canopy-complete-v1/reuse.json),
  [headless evidence](headless-evidence.json) and
  [public query evidence](../../../../assets/room-archetypes/frontage-canopy-complete-v1/public-query-check.json).
- [Artist visual QA](artist-visual-review.json) records the inspected full images,
  source distinctions and open material questions; it does not grant independent
  or final human approval.

## Source and geometry boundaries

Original Twine is pinned to `0f3451fc69956d68219d75f6c40928527c88e0ae`;
selected pictures/records to `99a453321b27103f3a2c590e74ccb62502a57869`.
The complete original L6 passage spans and exact selected images are linked in
the gallery and handoff. All 187 entries, 245 passage dispositions, aliases,
protected relations and prior nine form records remain unchanged. Only the
Lost-and-Found measurement/binding is added in the new versioned v6 catalogue.

The Lost-and-Found customer pad is 2.7 × 1.4 m, local top h=0, thickness 0.18 m.
Overall covered depth is 2.9 m. The counter is 0.97 m high; its 0.66 m top runs
from y=-0.06 m to y=0.60 m, including the front overhang. There is no standing
floor behind it. The partial screens and rear
wood boundary do not authorize a staff entrance. The roof's highest point is
3.10 m; the shared canopy's lowest hem is 2.47 m. Source and production outer
bounds are identical.

The ordinary standing body is 1.75 m tall with 0.25 m square radius. Each full
declared lane is 1 × 2.4 m, checked independently of that body. The supported
customer/story centre is (0,-0.65,0); lateral centres are (±0.65,-0.65,0).
The front seam is (0,-1.4,0), outward -y. Its inward anchor (0,-0.85,0) is
0.55 m inside the outer edge and has a full-width support square. The seam
itself has no isolated full square; it cannot authorize an outside crossing.
Both fronts use local h=0, without implying a common world floor or elevation.

`TheLostAndFound:exit:0` to `TheTill` and `:exit:1` to `TheWheel` are retained
separately, including original direction labels, unconditional conditions,
source lines and action context. They may share the generic geometric front
association. Neither counterpart, public aisle, source trigger nor external
support is built. There is no Quiet–Lost-and-Found shortcut or new source lock.

The keeperTalked action, conditional lostFoundLooted text and fire-tree/rope
story remain exact unexecuted source data. The core room-thought loot-table
entry at `src/sewer-demons.twee:2671–2674` is preserved with its original
5–9 coins / lostFoundLooted flag and raw file/span/Git identity. This packet
does not substitute a new pickup mechanism. No stock, actor, rope, clue,
reward, rest or source action is implemented. Empty reserved geometry does
not assert a looted or absent-keeper state. Quiet's automatic conditional
REST_TIME followed by hp=maxhp is preserved in its unchanged input.

## Construction, skins and measured reuse

Lost-and-Found source is 13,080 triangles; production is 4,440 (33.944954%).
Quiet remains 8,772 → 3,012. Curved cloth and hood/back-top use 36 → 12 across
samples, retaining every third source point and four genuine depth spans.
Flat beams, counter, posts and step panels are not subdivided to inflate the
reduction denominator. Editable native mesh JSON, OBJ/MTL, vector SVG skins,
UVs, material records and construction parameters are supplied.

Both actual glTF exports address the same 62 common primitive records / 248
POSITION, NORMAL, UV and index accessors. Their raw bytes and shared prefix
are checked. There are ten common-module placements in Quiet and eight in
Lost-and-Found. The old 81,408-byte buffer is still referenced in full, including
unused old beam/board data; it is never trimmed, scaled or repacked. A separate
new buffer holds Lost-and-Found's unique geometry. `headless-evidence.json`
records exact common byte count and new-buffer size. These are geometry-data
metrics, not whole-form reuse, draw-call reduction or phone performance.

The timber, canvas and counter use newly authored palette assignments over
the earlier original vector brush marks. Large asymmetric warm/cool neutral
patches carry shallow surface variation; no private photos, reference crops,
A3 raster pixels or external artwork are sampled. Human skin/tiling approval
remains open. No original or earlier accepted material/view bytes change.

## Reproduce and check

Use the repository's Python art requirements and Node runtime. From a complete
checkout at this fixed producer:

```text
python -B tools/art/run.py tools/art/room-archetypes/l6_frontages_complete/build_all.py
npm run check
npm test
```

The pipeline verifies all 350 frozen paths, exact source records, actual glTF
vertices/normals/UV/indices, closed positive solids, proxy bounds, finite flat
support, all 26 directed named local paths, both body and full-lane envelopes,
the own-side approach/seam envelopes and four proper quarter turns with
translation. Refusals cover the above-body/full-height blocker, counter,
unsupported staff/countertop/exterior, overheight canopy, closed Quiet face,
mirror/scale, real source mutation and changed common accessors. The public
individual API independently checks both forms in a detached **test-only**
copy and exercises six refusals. No private C6 helpers are imported.

For a Git-free full archive, with dependencies available:

```text
python -B tools/art/run.py tools/art/room-archetypes/l6_frontages_complete/verify_rebuild.py
```

Raw authored-candidate/null bytes remain unchanged. After fixing the producer,
external verification may normalize **only** authoringCommit from that exact
identity; original raw hash, normalized design digest and library identity
must be recorded separately. Query `geometryRef` identifies the sidecar only;
the visual manifest binds both buffers, all image dependencies and editable
construction separately.

For the portable review pack, always use a new output name:

```text
python -B tools/art/run.py tools/art/room-archetypes/l6_frontages_complete/check_bundle_bytes.py --commit FIXED_SHA --out output/art-review/l6-complete-FIXED_SHA
```

The exporter enforces `git -c core.autocrlf=false archive`, independently reads
the selected tree/raw blobs, and checks all resource bytes and IDs before
extracting. The regression exercises actual true/false ambient autocrlf
settings, unchanged repository config, reference hash chains, identical ZIPs,
CRC and mixed-EOL/binary mutation refusals. Original blob bytes are preserved;
files are not indiscriminately normalized to LF. Earlier named packs remain
fixed. Double-click the resulting index.html; no account, server or CDN is
required. This compact review pack is not a full reproducible repository.

Actual export inspection images are offline CPU renders, with specified
camera poses; browser layout is unclaimed. No installed SDK motion, source
execution, connected bundle, campaign map, native renderer, playability or
final human art approval follows. No server/helper is retained.
