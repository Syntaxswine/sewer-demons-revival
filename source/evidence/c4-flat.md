# C4 actual A2 flat-map checkpoint

This follows foundation `82bb129292e6f5047cd294a7114a210cb225c080` and adopts the
Architect-accepted flat artifact `d1fc681f1b537e3cac7cac8d05bdea7dd18d1d0d`.
Its equivalent art import on this branch is `f3e5765`; Architect already has the
accepted art and need not duplicate that cherry-pick.

The public `createHellmouthHost` now walks the real A2 layout A through the
unchanged reviewed installed Nautilus core. Ten source-backed support rectangles
and 1,385 local conservative blockers compile to 1,395 SDK surfaces. Every
declaration retains its source mesh references. Exact sidecar/source file hashes,
original art commit/tree, normalized definition digest and transform are recorded
in [the selection](../hellmouth-selection.json). `npm run check` verifies them.
No original A1/A2 mesh, source byte, donor engine or other builder file is edited.

The root transform is translation `{x:8,y:8,h:4}`, yaw 0, determinant +1.
`toQueryPoint`/`toArtPoint` expose that fixed metre frame. The body stays 1.75 m
high, radius .25 m, speed 2.4 m/s, with conservative square support/sweeps. Only
explicit supports grant ground; a support-volume obstruction grants none.
The source region tie window and portal crossing both use 1e-7 m, including
exact-plane and restored tie ownership. The art seam at y=2.1 has no story effect.

The declared local x=3.75 and y=6.65 crossings commit the original entry with the
native feet/support/receipt candidate. The actual walkthrough enters Arrivals
injured (hint, HP rest, 25 authored turns), takes first departure, visits rear
Throat, returns and uses the later Arrivals departure. Walking seconds add no
campaign time. It reaches the corrected inward primer at local feet
(-3.15,1.15,-.1), using an origin 1.45 m above feet and reach 1.05 m, then rechecks
the original source eligibility and grants four mana once. An unhinted visit to
the same physical standing point refuses the action.

Public entries:

```js
import {createHellmouthHost} from 'sewer-demons-revival/hellmouth/nautilus';
import {toArtPoint, hellmouthDefinition} from 'sewer-demons-revival/hellmouth';
const host = createHellmouthHost({seed:'my-new-game', runId:'my-run'});
const view = host.snapshot();
const {runId,worldId,mapId,bindingDigest} = view.context;
host.dispatch({commandId:'walk-1',runId,worldId,mapId,bindingDigest,
  stateRevision:view.stateRevision,kind:'walk',
  payload:{direction:{x:0,y:1},seconds:.25}});
```

Options: `world` or `seed`, `runId`, `life`, `saved`, synchronous `persist`.
Methods: `inspect`, `snapshot`, `save`, `load`, `dispatch`. Native intents and
snapshots match `hellmouth-walk-v1.md`; declarations are in
`packages/hellmouth/index.d.mts` and `nautilus.d.mts`. Pure definition imports
need no engine/DOM/Three. Engine imports occur only in the optional native entry.
The default constructor generates a fresh nine-level campaign; full saves retain
that exact campaign with all native, story, RNG, resource and receipt state.

UI deliverables are actual producer output, not fabricated protocol fixtures:

- [Snapshots](c4-flat-snapshots.json): initial, first Arrivals entry, departure,
  rear Throat, eligible primer, learned primer and restored final state.
- [Native command recipe](c4-flat-commands.json): 72 commands from the initial
  injured run, expected revisions/events and explicit seed/run/life.
- [Complete final save](c4-flat-save.json): load with
  `createHellmouthHost({saved:readFileSync(path,'utf8')})`; loading is quiet.
- [Installed proof](c4-flat-installed.json): scenario evidence, public imports,
  all installed core file hashes and exact archive identities.

Validation:

```powershell
npm run check
npm test
npm run test:hellmouth-kernel
npm run test:installed -- --core-archive PATH/nautilus-engine-core-0.10.0.tgz
git diff --check
```

For a workspace run with the exact optional core already installed:
`npm run test:hellmouth-flat`. The core archive remains SHA-256
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`, engine
commit `5d19e6198b25e14ef98caf8dbad04ba739f96506`, tree
`4504277cc6576a7c425c1c6668aa82041403c4bc`. The installed proof packs the game,
installs both archives offline into an empty consumer with scripts disabled,
and executes the actual A2 map through public package entries. Import hooks
refuse filesystem imports outside that consumer. All 463 core file hashes are
verified; no test fixture, DOM, Three, private engine or sibling path is used.

Results: check and **130/130** regular tests; **11/11** separate installed-core
kernel cases; unchanged C3 proof and **16/16** C3 regressions; **17/17** actual-map
installed scenarios, including literal replay of all 72 commands to identical
complete final save bytes. The native import closure has 59 local resolutions.
No helper process or server is retained after these short-lived commands.

The actual-map tests cover real reachable pen/counter/bench obstruction,
whole-footprint failure over the unbound channel, wall/headroom SDK queries,
source/persistence rollback, foreign context, fixed-geometry/body tampering,
constructor/load budget parity, exact portal/load quietness and original effects.
Tall-body data is refused by the host; a separate direct SDK probe demonstrates
that the real collar lintel obstructs a 2.8 m body. This does not add tall-body
support. The wall query is separate from the earlier conservative support edge.

**Both stair routes remain unavailable.** Empty draft points and missing
headroom cannot enable movement. `stairs:stair.first` and `stairs:stair.return`
return `STAIRS_UNAVAILABLE` in rear Throat. The Artist is finishing actual stair
clearance; the earlier kernel flights remain test-only. C4 is incomplete until
the final accepted A2 stairs, both directions and mid-route restore are proven.

Other limits: selected source fragments without ambient encounters; voice,
swallow/other endings, Indenture work and L2/L6 destinations remain unsupported.
No mesh collider, implicit stepping, fall/fluid simulation, full campaign
combat/resource/clock guarantee or renderer/input playability is claimed. C3 v2
is separate and refuses conversion. Later changed A2 bindings must explicitly
refuse these earlier map saves/commands through their binding identity.
