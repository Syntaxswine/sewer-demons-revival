# L3 protected local bundle: feasibility proposal

This proposes a compact arrangement for **TheChokedArch, TheCounterweight, TheLimeVault and TheDeadLetterDrain**. It is a planning target for the next measured-bundle contract. There are no new production meshes, supports, blockers, typed C6 ports or source-trigger bindings. All accepted A5 native/material/query/view bytes stay fixed.

[Open offline review](index.html) · [Assembly plan PNG](assembly-plan.png) · [Editable SVG](assembly-plan.svg) · [Small machine handoff](../../../../assets/room-archetypes/proposals/l3-choke-bundle-v1.json) · [Editable proposal](../../../../art-source/room-archetypes/l3-choke-bundle-v1/design.json)

Starting commit: `d7f2ac9292d9bdd1e27cc90eb382e5902420867d`. Original Twine: `0f3451fc69956d68219d75f6c40928527c88e0ae`. Selected pictures: A3 `99a453321b27103f3a2c590e74ccb62502a57869`. The [handoff](../../../../assets/room-archetypes/proposals/l3-choke-bundle-v1.json) retains exact original-file, passage-slice, image and QA-record hashes. Full source is preserved [here](../../../../source/original/twine/0f3451fc69956d68219d75f6c40928527c88e0ae/src/layer3-old-drains.twee).

## Proposed arrangement

The ChokedArch approach is the common hub. The mechanism-side room and the dry LimeVault branch both remain **before the low choke**. The former is upstream in the original system; no precise compass or fluid-flow axis is recovered from that prose. The plan chooses west/east branches for readability. This orientation, the new footprints and all surrounding elevations are authored proposals.

The accepted LimeVault is placed once with quarter-turn3 and translation `(6.5,0,0)` in native x,y,h metres. Its geometry is unchanged. The near return becomes x=2.5 and the far door x=10.5. The existing supported inward anchors become x=3.05 and9.95. The exact original IDs remain `port.return` / `approach.return` and `port.far` / `approach.far`; floor `floor.dry-bay` stays h0. No external floor mapping or seam support is certified by that placement.

DeadLetterDrain lies beyond the FAR door. Its stagnant pocket ends at an unbroken terminal face, proposed at x=16.5. A **new return-side turn**, proposed at `(11.25,-1.5,0)`, is the candidate for the separate through-silt CisternOverflow link. It stays before the terminal wet pocket and does not cut the end wall. The selected picture already leaves its off-camera routes near the approach, but this exact junction and its footing are new interpretation awaiting acceptance. If later measured firm support/clearance cannot be demonstrated there, refuse physical binding while retaining the original route.

The two Crawl source entries also arrive at this drain. Their exact physical arrival point remains unplaced. No reverse DeadLetterDrain-to-Crawl exit is invented. Neither the junction nor the approach hub becomes an extra canonical room.

| Region | Proposed target / authority |
| --- | --- |
| ChokedArch approach hub | 5×4.5m, height2.8m; unbuilt approach region of the existing passage |
| Counterweight side room | 3.5×2m, height5m; new tall-slot proposal, with an empty full-travel machine reservation |
| LimeVault | Existing4×6m clear shell; inner spring2.2/crown3.4m; outer measured crown3.65m; exact existing collars/pads |
| Low choke | 2.2m-wide×3m-long reservation, proposed upper envelope1.2m; **no standing port in either state** |
| DeadLetterDrain | 6×3m enclosure-outline target, height2.8m; no blanket floor; footing at doorway/silt margin remains unmeasured |
| Ordinary lane targets | 1m wide×2.4m high, with1m-square inward pads0.55m behind proposed seams; fit within drawn target bounds only |

Only the existing Lime support is measured. Every other outline, headroom and pad is a future authoring target. A drawn rectangle supplies no physical support, water floor, wall or certified body path. Native narrative L3 is not a physical floor number. Whole-bundle translation/quarter-turns remain proper transforms; no mirror, resizing or cap removal is proposed.

## Source states and direction

All **15 incident exit records** are copied unchanged from the accepted source catalogue, including exact conditions, preceding action effects, passage identity and source line. Ten originate in the four primary views; five enter from outside, including both Crawl states. These are not15 geometry connections or15 new rooms.

- ChokedArch exit0 requires `$archCleared` and leads to Corkscrew. The source vents dead air and raises standing water to float over the fall. It supplies no demonstrated standing, crawling, floating or wading implementation here.
- ChokedArch exit2 is the distinct `not ($archCleared)` forced alternative. It retains the original `head / filth / 12` corruption payload and the same Corkscrew destination. Both alternatives stay physically unbound.
- The Counterweight side-room link is offered only before `archCleared`. Its return to ChokedArch stays unconditional, as does Corkscrew's reverse return. Art must not add a new lock or rewrite that directional asymmetry.
- Counterweight's inline action remains original source: staged block drop, sluice lift, `archCleared`, random coin behavior. An empty state/clearance volume reserves space; no mechanism, operating sequence, action, reward or RNG is implemented.
- LimeVault exit1 is near RETURN to ChokedArch; exit0 is the FAR DeadLetterDrain door. Its original automatic rest remains untouched and unimplemented.
- DeadLetterDrain stays terminal and stagnant. Its original looted/unlooted descriptions stay at the same place. The CisternOverflow exit and Lime return remain distinct and unconditional; no new pickup or water-flow behavior is introduced.
- Crawl's conditional passage and `TheCrawlCleared` state variant retain separate incoming exit IDs and the same canonical Crawl identity. GreatSink/Corkscrew/Cistern rim and stair support remain unbuilt.

The four complete original passages were read together with their selected pictures and QA. Boundary context includes GreatSink, Corkscrew, Crawl, CrawlCleared and CisternOverflow. The machine handoff retains those nine passage identities and exact source slices. No original passage, image, prompt, catalogue, shared type or gameplay file changes.

## Reservations and future materials

The low choke, possible air/water state change, counterweight travel and terminal wet silt each have an explicitly named empty reservation. `contents=[]`, `supportSurface=false` and `standingAllowed=false`. The bounds do not instantiate liquid, a hazard, machinery, actors, unique props or collision. Story regions/planes need a later independent binding.

The human's new art direction applies to a later mud/slime skin pass: use **large split-complementary neutral patches** to carry emphasis; vary the hue group with the setting and keep fine marks subordinate. This is a colour relationship, not one fixed copper-and-blue palette. LimeVault remains source-dry, caustic and free of wet/soft growth. No accepted image/material is recoloured by this planning checkpoint.

## Evidence and next gate

```text
python -B tools/art/run.py tools/art/room-archetypes/l3_bundle/proposal.py
npm run check
npm test
```

The planning checker verifies exact source/art identities, all incident conditions/effects/directions, original counterweight/choke/rest/loot macro-line evidence, unchanged accepted files, the rigid Lime seam positions/opposing proposed normals and full-width pad containment **within proposed bounds only**. Thirteen negative cases refuse a standing choke, removed corruption/gates or control-state evidence, added reverse gate, swapped near/far identity, end-wall cut, water floor, unique contents, scale, invented Crawl arrival, falsely accepted junction or overflow beyond the terminal end. This is headless source/planning evidence, not a mesh clearance test or SDK proof.

Architect review should settle the proposed footprints, return-side silt junction and the standing-target subset before any additional native expansion. Later geometry must prove actual finite footing, complete collar support/headroom, state clearances and unsupported-body boundaries. Low-route/body capabilities, machinery and special items stay separate work.

The offline gallery includes the explicit plan, all15 source exits and four unchanged full-resolution reference pictures with complete original passages. It uses relative links and no account/build/CDN/server. The PNG was visually reviewed; the editable SVG preserves the same generated plan and passes XML parsing. Browser layout remains unclaimed. A fixed-Git bundle receipt records the commit, ZIP SHA256, resources and links. Personal Studio work and supplied photographs remain separate.
