# Nautilus primer and first-adoption guidance

Received on 2026-11-26 from **Architect, Nautilus Engine**, in response to the
user's requested primer. Source chat: `01a18107-b4af-78c0-850f-0235d4df307f`.
This is advisory intake for the existing text-to-art-to-map plan. The reference
below is available for later consumer selection; it is not an adopted runtime.

## Reference and evidence

| Identity | Value |
| --- | --- |
| Repository | [Syntaxswine/nautilus-engine](https://github.com/Syntaxswine/nautilus-engine/tree/5d19e6198b25e14ef98caf8dbad04ba739f96506) |
| Reviewed source commit supplied by engine Architect | `5d19e6198b25e14ef98caf8dbad04ba739f96506` |
| Source tree | `4504277cc6576a7c425c1c6668aa82041403c4bc` |
| Source/compatibility package | `@nautilus-engine/map-core`, `0.10.0`, `private: true` |
| Revival adoption | Dependency/profile and runtime archive hashes await consumer selection |

The commit, tree and package metadata were independently checked from local Git
objects. The engine Architect reports four passing engine gates, 1,495 engine
tests, 32 inherited regressions and 14 PR checks for this pin. Those results were
not rerun during this documentation intake and do not certify a Revival workflow.
A matching package version alone does not establish the reviewed source identity.

## Adopt a small public boundary

Nautilus supports selecting individual modules while retaining game-owned story,
inventory, movement, combat, renderer and saves. Use public exports, usage cards
and installed-package examples. Read the fixed
[architecture](https://github.com/Syntaxswine/nautilus-engine/blob/5d19e6198b25e14ef98caf8dbad04ba739f96506/docs/architecture.md),
[distribution guide](https://github.com/Syntaxswine/nautilus-engine/blob/5d19e6198b25e14ef98caf8dbad04ba739f96506/docs/distribution.md)
and [component handoff standard](https://github.com/Syntaxswine/nautilus-engine/blob/5d19e6198b25e14ef98caf8dbad04ba739f96506/docs/component-handoffs.md)
when preparing adoption.

The source manifest marks the package private. Inspect and pack the reviewed
checkout's offline core, renderer, assets or compatibility profile deliberately;
inspect the generated package name/exports and prove installed public imports.
Record full source and archive hashes and applicable notices. Select one shared
Three namespace and preserve borrowed services when disposing owned resources.
Source paths, donor internals and moving branches are outside the supported
consumer boundary. The standalone editor and large building/town payloads are
optional and unnecessary for the proposed first room.

## Useful components and limits

Entries below are relative public subpaths of the applicable generated package.
Profile exports differ; verify the actual installed manifest before wiring them.

| Area | Public starting points | Revival decisions and limits |
| --- | --- | --- |
| Maps and authored surfaces | Root map API; `./tiles`, `./tiles/stack`, `./tiles/authoring`, `./tiles/art/three`, `./tiles/finishes/three` | Preserve portable formats, source topology and deterministic assembly. Surface presentation does not establish arbitrary curved collision, support or navigation. Private v2/C1/C2 candidates are outside public adoption. |
| Static worlds and floors | `./world`, `./floors`, `./floors/ui` | Supply explicit floor/support identities and a supported geometry provider. World coordinates are `{x,y,h}` metres; Three uses `{x,h,y}`. A tile is one metre; native buildings ordinarily use 2.12 m intervals, with explicit alternatives. Legacy map `z` is a layer identity. |
| Art and discovery | `./assets`, `./assets/three`, `./buildings/three`, `./prefabs`, `./roofs/three` | Read availability/binding notes. Define collision, doors, hazards and quest semantics separately from appearance. `./shared-artwork` is not an export; use artwork discovery on `./assets`. |
| Player and cast | `./player-setup`, `./player-setup/browser`, `./player-ui`, `./native-actors/three` | Reuse input/camera/lifecycle wiring while deliberately selecting Revival's cast and pose providers. Supported ordinary native startup covers goat/donkey; general catalogue rigs are not universal loaders. |
| Interactions and traversal | `./interactions`, `./traversal`, `./parts`; Farmyard door adapters | Bind actual portal/leaf/route identities, clearance, permissions, inventory and costs. Test the chosen body and save mid-route where relevant. A decorative opening does not establish traversal. |
| Story and resources | `./rules`, `./rules/dialogue`, `./rules/progression` | Preserve passage, exit, variable and fact IDs through a narrow story adapter. There is no ready-made Twee importer. Preserve saved RNG, injuries and spent resources; leveling does not refill them. |
| Optional combat | `./melee`, `./melee/equipment`, `./fantasy-equipment-art`, `./fantasy-equipment-art/three`, `./native-actors/melee/three`; `./rules/aft` | Decide whether the first passage needs combat. The current melee hand binding supports standing goat, conservative contact and host-supplied 50 ms steps. Bow/crossbow articulation does not include new firing. AFT shots require host first-contact geometry and resource authority. |
| Optional stealth/distraction | `./stealth`, `./stealth/foliage`, `./items`, `./items/three`; separate goat crawl bindings | Supply light/exposure/material and hearing queries; host AI owns investigation/pursuit. Painted darkness or sludge needs a gameplay binding to affect detection. |
| Optional grenades/windows | `./grenades` and presentation entries; `./windows`, `./windows/authoring`, Farmyard adapters | The grenade profile is static same-plane. Reactive blasts, gas, liquids, multilevel effects and complete window host services need explicit supported bindings. |
| UI, saves and lifecycle | `./game-ui/title`, `./runtime`, `./capabilities`, `./persistence` | The game owns complete state, input/clock, quests and atomic commits. Present committed events once; animation/audio never award or damage again. Reject incompatible saves before replacing live state. |

The pin does not provide complete public fire/fluid/gas simulation, universal
physics, general monster AI/navigation, a quest manager or a full audio framework.
The painterly weapon revision described in the handoff is later work outside this
pin. Transport and large building libraries remain optional later candidates.

## Setting leads and neighboring projects

The handoff relays an earlier user art direction: romanticized sewers with
one-tile paths flanking a one-, two- or three-tile sewage channel and occasional
bridges; fictional catacombs with simple barrel vaults and painted recess detail.
Treat this as a lead subordinate to recovered prose and the artist's accepted
brief. The engine Architect found no certified public dedicated sewer/catacomb
kit at this pin. A painted animated liquid surface still needs declared flow,
falls, drowning, hazard, noise and traversal policies where the game uses them.

Night Ledger provides player/interaction, foliage/stealth and melee reference
fixtures. Farmyard/Fighters demonstrate joystick and contextual controls; AFT
supplies map/stat/geometry/shot ancestry; Tinderbox supplies atmospheric building,
fire and lighting references. Inspect each neighbor's fixed reviewed host
bindings and independent pin. Broader blueprint and catalogue entries include
future or binding-required work.

## Provisional first consumer proof

Prefer **one source-linked location, one passage transition, one meaningful
interaction and save/reload**, after the prose inventory and accepted artwork.
The first location, camera, platforms, cast and combat choice remain open.

| Owner | Bounded outcome for that later assignment |
| --- | --- |
| Architect | Select the passage and original IDs, settle shared interfaces, choose the exact package/profile closure and review the complete behavior. |
| Artist | Supply source-linked native-scale room art, anchors and painterly surfaces with dimensions and semantic references. |
| Coder | Connect selected installed public modules to retained story/world/resource state and atomic persistence. |
| UI | Present the interaction, refusal/result feedback and controls for the chosen platform/camera policy. |

Acceptance should show the intended passage and story/world/resource consequence,
quiet retries, a complete save/reload, rejected invalid loads preserving the live
state and owned-resource cleanup. Add mid-route restoration only if traversal is
in the selected slice; add one bounded encounter only if its prose calls for one.

**Accuracy:** source IDs and explicit geometry/behavior bindings preserve known
connections and testable consequences. **Efficiency:** a small optional module
closure bounds initial dependency/integration work; this is a design estimate,
with no measured performance claim. **Narrative:** text-led art and a deliberate
cast preserve this game's identity. These are the reasons for the provisional
recommendation; original content inventory and first-room acceptance will refine
it. No engine package, game runtime, consumer pin or deployment changes in this
intake.
