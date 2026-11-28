# Sewer Demons Revival

A revival of **Sewer Demons**, built on selected Nautilus Engine components.
The title is provisional. This repository begins a new project; the earlier
Twine game and 2D tactics adaptation remain independent source references.

Each new game will generate a complete campaign with a fresh overmap for all
nine levels. Source-linked places, routes and eligible encounters will be
arranged under declared story and progression constraints. The original layer
identities, meaningful landmarks and consequences remain the content foundation.
See the [nine-level migration brief](docs/projects/nine-level-migration.md).

The intended production sequence is:

1. Recover the existing location descriptions and their passage connections.
2. Give the artist source-linked briefs for those locations.
3. Review the artwork for fidelity, atmosphere and spatial clarity.
4. Build maps from the accepted artwork while preserving the text's important
   connections, landmarks and narrative requirements.
5. Connect game behavior and player controls through explicit Nautilus adapters.

## Team

The **Architect** owns the broad vision, shared decisions, finished-work review
and integration. The **Artist**, **Coder** and **UI** builders each use their own
branch and worktree. Builders choose implementation details within bounded
assignments and can ask the Architect for clarification or feedback.

Acceptance requires a concrete deliverable, relevant validation and any material
limitations. Artist work needs visual review; playable changes need an actual
workflow review. The Architect decides whether each deliverable is ready for
the finished project.

## Current checkpoint

The [Nautilus primer is received](docs/nautilus-primer.md), and the first migration
projects are assigned to the existing Coder, Artist and UI builders. The Coder
owns source/domain migration and constrained nine-level generation; Artist owns
the source-linked modular location atlas and first Hellmouth kit; UI owns the
headless overmap discovery/navigation projection and future interface design.

Behavioral test batches run in Node without a DOM or renderer. They cover
source/gates, real domain effects, commands/saves,
generation and an installed public engine consumer. Accepted artwork then
informs local physical maps; visual/input/playable review follows the relevant
headless gates. See the [shared overmap boundary](docs/contracts/run-overmap-v1.md).

C1 and C2 are accepted on the Architect branch: the headless Hellmouth/Arrivals
story-and-save proof and constrained seeded overmaps for all nine levels. The
catalogue classifies 245 passages into 187 places, preserving state variants and
reporting 42 unresolved exits. Placement varies on every level; eligible optional
corridors vary on eight levels, with the compact Hellmouth assembly kept intact.
Original directed routes, gate identities and inter-level endpoints are protected.
C3 is also accepted: the pinned installed Nautilus core supplies real headless
movement and door interactions around the retained story and generated world.
U1 is accepted as a pure headless overmap projection with host-validated travel
intents. A1 supplies the accepted nine-level art direction and measured Hellmouth
kit as input for native map construction.

The executable C1 policy covers selected source clock, hint/rest and inscription
effects without ambient encounters. Its saved profile is explicit; it is not a
complete original campaign or entry/RNG proof. See the
[component guide](packages/campaign/README.md) and
[C1 acceptance record](docs/reviews/2026-11-26-c1-headless.md). The
[C2 acceptance record](docs/reviews/2026-11-26-c2-overmaps.md) and
[concrete generated world](source/evidence/c2-world.json) document the current
overmap result. Structural and abstract dependency checks do not establish a
complete playable campaign, resource/clock viability or physical navigation.
Camera, combat conversion, final cast and release platforms remain open.

The [C3 acceptance record](docs/reviews/2026-11-26-c3-installed.md) documents the
installed public dependency proof, complete compound save, run-bound commands
and fixed scene validation. Its geometry is a semantic fixture. The native
binding described below consumes the accepted Hellmouth art.

The [U1 acceptance record](docs/reviews/2026-11-26-u1-overmap-ui.md) records the
discovery-safe projection and actual C2 host bridge. Import it through
`sewer-demons-revival/overmap-view`. Rust, mud and grime guide the
[future interface flow](docs/ui/overmap-flows.md); rendered skins and input
workflows remain a later tranche.

The [A1 acceptance record](docs/reviews/2026-11-26-a1-art.md),
[nine-level atlas](docs/art/nine-level-atlas.md) and
[Hellmouth handoff](docs/art/hellmouth-handoff.md) retain source-linked forms,
painterly skins, editable sculpture and measured connection points. The
[native assembly constraints](docs/contracts/native-assembly-v1.md) govern later
physical binding. A2 supplies their selected source-backed traversal data.

The active next round is the [walkable Hellmouth project](docs/projects/hellmouth-walkable.md):
Artist authors traversal data from the accepted kit, Coder binds actual headless
walking/story/saves, and UI builds the current-location/action projection. Its
[walking contract](docs/contracts/hellmouth-walk-v1.md) keeps the first tests
headless and records the physical/story boundary before native integration.
The [complete A2 packet](docs/reviews/2026-11-27-a2-complete.md) and
[C4 native host](docs/reviews/2026-11-27-c4-complete.md) are accepted. The real
Hellmouth hub, side Arrivals and rear Throat connect physical walking to selected
original story effects and complete saves. Both stair flights work in both
directions with mid-route restore through the installed public core.
The [current-location UI and complete host bridge](docs/reviews/2026-11-27-u2-complete.md)
are accepted at `sewer-demons-revival/location-view`, including signed traversal,
walking guards and mid-route reload/resume. The first headless workflow is
complete. A renderer/input workflow follows these gates.
The next assigned milestone is the [portrait phone playtest](docs/contracts/phone-playtest-v1.md):
first-person rendering, touch movement/look and deliberate wall sliding. Browser
and phone-workflow acceptance are pending implementation.
The accepted [phone composition recipe](docs/art/a4-phone-composition.md) records
the exact native scene and camera frame; actual runtime-frame review remains pending.

The cumulative [room illustration gallery](docs/art/room-illustrations/index.html)
contains eighty-seven selected ImageGen views across L1, L2, L3, L4 and L5. Each picture has its
original description, full-resolution file, prompt and retained revisions.
Portable HTML/ZIP review packs are exported under `output/art-review/`; the
Artist continues through the nine-level queue. The
[first batch](docs/reviews/2026-11-27-a3-batch-001.md) covers Hellmouth and Arrivals;
[batch two](docs/reviews/2026-11-27-a3-batch-002.md) adds the storm drains and the
shared Maintenance/ExitShaft ascent.
[Batch three](docs/reviews/2026-11-27-a3-batch-003.md) adds the GaugeHouse refuge,
StreetCatch sediment, deep Gulley paste and Strainer trash wall.
[Batch four](docs/reviews/2026-11-27-a3-batch-004.md) adds the AreaGrate view,
underground Foamfall, occupied RatDrift and dry StormFront terraces.
[Batch five](docs/reviews/2026-11-27-a3-batch-005.md) adds RiverMouth's bars,
the drowned SubwayBreach, low CulvertRun and the Cantor's Larder.
[Batch six](docs/reviews/2026-11-27-a3-batch-006.md) adds the Curdworks,
top-hinged TideFlap, RainShaft and GalleryOfGrates.
[Batch seven](docs/reviews/2026-11-27-a3-batch-007.md) adds JunctionVault and
StreetStair, completing illustration coverage for all 22 L1 canonical entries,
including shared-location views.
[Batch eight](docs/reviews/2026-11-27-a3-batch-008.md) begins L2 with the
blocked Risers, descending Siphon, flooded BlackValve and dry PumpRoom.
[Batch nine](docs/reviews/2026-11-27-a3-batch-009.md) adds GritTrap,
LostConduit, ValvePuzzle and the conditional unoccupied view of StallRow.
[Batch ten](docs/reviews/2026-11-27-a3-batch-010.md) adds Backflow,
ScreeningHall, the new-state CleanPool and the unburned Fatberg.
[Batch eleven](docs/reviews/2026-11-27-a3-batch-011.md) adds DrumStore,
Weir, ManholeBase and the low RatRun crawl.
[Batch twelve](docs/reviews/2026-11-27-a3-batch-012.md) adds RatKing,
Sluice, the close Gut encounter and Confluence.
[Batch thirteen](docs/reviews/2026-11-27-a3-batch-013.md) adds GritChamber,
completing illustration coverage for all 21 L2 canonical entries and their
26 passage dispositions.
[Batch fourteen](docs/reviews/2026-11-27-a3-batch-014.md) begins L3 with
GreatSink, Corkscrew, the revised OlderStair descent and ChokedArch.
[Combined batches fifteen and sixteen](docs/reviews/2026-11-27-a3-batches-015-016.md)
add eight L3 views, including the corrected VotiveDrain window, WeepingGrate,
WarmSilt and the two initial creature encounters.
[Combined batches seventeen and eighteen](docs/reviews/2026-11-27-a3-batches-017-018.md)
add OldOutfall, Inscription, CisternOverflow, BrokenSiphon, TanneryDrain,
RootCellar, Dripstone and SumpGalleries, completing all 20 L3 entries and their
24 passage dispositions. L1, L2 and L3 are ready for review; the Artist continues L4.
[Batch nineteen](docs/reviews/2026-11-27-a3-batch-019.md) begins L4 with
DrownedHall, DeepHub, the corrected Bathhouse and ReflectingHall.
[Combined batches twenty and twenty-one](docs/reviews/2026-11-27-a3-batches-020-021.md)
add StillFont, Reliquary, the twelve SiltKings, TombIsland, Undertow, the beckoning
Reflection, DrownedChoir and the fully flooded SunkenStair. L4 now covers 12 of
its 23 canonical entries.
[Combined batches twenty-two and twenty-three](docs/reviews/2026-11-27-a3-batches-022-023.md)
add Cistern, Gallery, Catacomb, Colonnade, BellChamber, SunkenChapel, Archive
and WeepingArch, bringing L4 to 20 of 23 canonical entries.

## Sources

- [Original Twine game](https://github.com/Syntaxswine/sewer-demons)
- [2D tactics adaptation](https://github.com/Syntaxswine/sewer-demons-tactics)
- [Nautilus Engine](https://github.com/Syntaxswine/nautilus-engine)
- [Initial source observations](docs/source-intake.md)
- [Nautilus primer and first-adoption guidance](docs/nautilus-primer.md)

See [AGENTS.md](AGENTS.md) for contributor boundaries and delivery rules.

## Validation

Run `npm run check` and `npm test` for the current headless foundation. The check
verifies syntax, catalogue reproduction and immutable original source hashes;
the tests cover source classification, seeded generation, the world contract
and selected original story effects with command/save failure cases, plus the
discovery-safe UI projection and travel intents. Review task
scope and relevant documentation links before delivery. For changes to the
installed engine binding, also run `npm run test:installed -- --core-archive PATH`
with the byte-verified selected core archive, or use `--engine-repo PATH` to pack
the recorded exact source pin in a separate checkout. The component guide records
the selection and commands. Visual/input checks follow native art and UI adoption.
For art changes, run `python tools/art/check_art.py` with the documented Python
requirements and inspect the affected views.
