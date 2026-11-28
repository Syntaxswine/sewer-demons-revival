# Nine-level procedural migration

Authorized by the user on 2026-11-26: begin migration, hand bounded projects to
the existing Coder, Artist and UI builders, and generate a fresh overmap for each
of the nine levels each game. This advances the existing project and source pins.

The current follow-on tranche is [reusable room archetypes](reusable-rooms.md),
authorized on 2026-11-28 after completion of the source-linked illustration set.
The original C1-C3/A1/U1 assignments below remain the foundation history.

## Outcome and generation policy

A new run assembles one complete campaign containing nine level overmaps. An
overmap is the network and arrangement of places and connecting routes; accepted
source-linked artwork later supplies the local maps and physical assemblies.
The semantic generation and first behavioral tests run headlessly.

| Level | Identity | Register |
| --- | --- | --- |
| L1 | The Storm Drains | Sewer: rain, grates, daylight and escape |
| L2 | The Trunk Mains | Sewer: brick mains, machinery and contamination |
| L3 | The Old Drains | Sewer: old masonry and the supernatural hinge |
| L4 | The Drowned Galleries | Between: flooded halls and reflections |
| L5 | The Hellmouth / Throat | Between: the threshold and original starting location |
| L6 | The Shambles | Between: commerce, carnival and appetite |
| L7 | The Belly of the Beast | Hell: dense organic town and first sigil fragment |
| L8 | The Rendering Works | Hell: infernal industry and second sigil fragment |
| L9 | The Sulphur Deep | Hell: sulfur castle and third sigil fragment |

Use stable source identities with fresh placement, eligible route connections,
connectors and encounter/cache slots. Preserve level identity, original effects,
prerequisites and important local relationships. Keep tightly coupled landmarks
in authored bundles with declared ports; classify other connections as movable
or protected. Navigation labels can follow the generated routes. Changes to
source prose or explicit named relationships need a recorded adaptation.

Generate all nine together so inter-level endpoints, alternative exits and
progression agree. Do not assume a simple adjacent-level chain: the source has
shortcuts and nonphysical story transfers, including Hellmouth to Confluence.
Preserve their identity and classify their meaning before adapting them.
Passages also include endings, UI, combat returns and state variants; they are
not automatically separate physical rooms. Source code outranks stale headers,
baked display coordinates and old room-count or clock summaries.

For every level, demonstrate real placement or eligible connectivity variation
across selected seeds, beyond renaming labels. Record constrained bundles and
what can actually vary on the compact Hellmouth level. Do not manufacture filler
locations or claim unrestricted rewiring to satisfy a count.

## Ownership and first assignments

| Builder | Owned files | First bounded project |
| --- | --- | --- |
| Architect | This brief, `docs/contracts/**`, root project direction | Shared decisions, fixed assignment baseline, acceptance and integration |
| Coder | `packages/campaign/**`, `packages/story/**`, `tools/migration/**`, `tests/campaign/**`, `tests/story/**`, source/provenance ledgers, initial package/test configuration | Source-backed headless campaign foundation and constrained nine-level generator |
| Artist | `docs/art/**`, `art-source/**`, `assets/rooms/**`, `tools/art/**` | Nine-level source/visual/parts atlas and one bounded Hellmouth modular art kit |
| UI | `packages/overmap-view/**`, `tests/overmap-view/**`, `docs/ui/**` | Pure overmap discovery/navigation projection and UI workflow design |

Builders retain their existing worktrees, branches and user instructions. The
assignment commit adds only these coordination documents and can be cherry-picked
without replacing their lane work. Choose routine implementation details within
the scope; raise shared-contract changes early. Root package/build configuration
belongs to Coder for this tranche. Do not edit another builder's files/worktree.

**Coder checkpoint C1:** inventory the nine source layers, classify places,
variants, exits, effects, gates and unresolved constructs; prove the actual
Hellmouth/Arrivals story entry/action/save path headlessly with canonical IDs.
Publish a concrete public data/type implementation of the
[shared overmap boundary](../contracts/run-overmap-v1.md). Return a small working
checkpoint before broadening the implementation.

**Coder checkpoint C2:** assemble all nine overmaps from eligible source-backed
content, using explicit seeds/versions, constraints and bounded generation. Prove
repeatability, per-level variation, valid cross-links and the declared progression
profile; reject unsupported/unsatisfied cases with diagnostics. Preserve the
original topology as a provenance/parity reference. Separate structural or
abstract gate feasibility from combat, resource and clock feasibility actually
proved. Honor real source clock costs and budgets; do not silently inflate them.

**Coder checkpoint C3:** prove the selected installed public headless Nautilus
closure at the reference pin and a scripted campaign/story/action/save scenario.
Record package manifests, source/archive hashes and public-import evidence.
Source-only success does not establish an installed dependency closure.

**Artist checkpoint A1:** read the original descriptions, produce a source-linked
atlas for all nine levels, identify movable parts and protected local bundles,
then develop one Hellmouth kit with explicit room/landmark/port measurements and
painterly treatment. Supply editable sources and a concrete visual review packet.
Preserve native physical dimensions; the user's one-third simplification rule
concerns production complexity, supported by measured source/final counts. Keep
shallow detail in skins and geometry for silhouette/functional depth. Actual
collision/navigation remains a later explicit binding. Art can proceed in
parallel; it is not a dependency of the first behavioral test batches.

**UI checkpoint U1:** implement a Node-loadable pure projection of the shared
overmap boundary: nine-level identity, discovery, visited/current locations,
known routes and host-supplied availability/refusal feedback. Produce travel
intents for host validation. Cover spoiler hiding, stale snapshots, invalid
references, empty/unknown levels and quiet repeat inspection. Add wireframes for
the future map/generation/load flow using the user's painterly rust/mud/grime
direction. Runtime browser controls and skins follow the headless boundary.

## Initial testing and acceptance

1. Source identities, conditional/dynamic exits and unsupported constructs.
2. Original-versus-extracted state/effects with controlled randomness, including
   body/corruption/resources and room clocks where adopted. Use actual original
   logic, not a second balance simulation as the only oracle.
3. Commands, retries, stale state, failed commits, complete saves and separation
   of the current life from cross-life progress. Repeated rendering/inspection
   consumes no clock/RNG and grants no effects. A real authored rest or first
   learning grant remains a deliberate committed effect.
4. Seeded nine-level structural/progression checks and reproducible failure
   reports; distinguish the guarantees covered by each validation profile.
5. A scripted consumer through actual installed public headless engine entries.
   Visual, input, animation and playable review follow the relevant headless gates.

Save the exact generated campaign and durable state, including seed, generator,
content/profile versions and random streams. Loading resumes that world; it
does not generate a new one or refill resources. New-run generation prepares a
candidate and commits it with the correct life/profile transition atomically.
Rejected generation/load preserves the current run and profile.

Mandatory gates must remain effective; prerequisite sources must be reachable
before the gates they unlock. Preserve explicitly allowed alternative endings
and bypasses. A generic connected graph is insufficient evidence of a viable
campaign. Bound search/retries and expose unresolved semantics explicitly.

## Provisional design selection

Prefer constrained seeded assembly for the user's new-run goal. **Accuracy:**
source identities, authored bundles and declared dependencies preserve known
relationships; physical fidelity awaits accepted art and geometry bindings.
**Efficiency:** the original fixed graph is cheaper to load; generation adds
bounded search and validation work, with no measured processor-cost advantage.
**Narrative:** fresh arrangements add replay variation while retaining the nine
registers, meaningful landmarks and consequences. Preserve the fixed original as
a reference rather than silently treating its topology as the procedural policy.

The [received engine primer](https://github.com/Syntaxswine/sewer-demons-revival/blob/044c5b68eb783b1441e144ea974af0967578486b/docs/nautilus-primer.md)
supplies the reviewed Nautilus reference and boundaries. Camera, release
platforms, final cast and combat conversion remain separate decisions. No new
consumer pin, deployment or finished-game claim is created by this assignment.
