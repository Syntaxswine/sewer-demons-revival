# C4 final Hellmouth walking and stairs

This delta follows accepted flat producer
`c86a866f8fb206f219b7f41a74326be72449a2b1` and selects final A2 authoring
`ea68a3ea93f01449a15c028f5927c68b853bf56b`. Architect should integrate this
task delta with that accepted A2 packet, skipping my duplicate art cherry-pick
`1bdcfe1` and personal-study branch/commit `e4b6c81`.

Both real stair flights now use the unchanged installed public SDK, descend and
ascend, restore mid-route, and retain exact story/campaign/native state. The
standing body remains 1.75 m high, radius .25 m, speed 2.4 m/s. The physical
flight remains 1.55 m wide, with an explicit centred 1.00 m query lane. Full
SDK `validateBindings` checks all four 1 m square endpoint footprints. There
is no actor-only substitute or body resize. The route clearances are 1.778 m
and 1.817 m; native walking still requires declared whole-footprint support.

The map has ten support rectangles and 1,881 source-linked blockers (1,891 SDK
surfaces), two 20-point stair paths and the original passage planes. The root
translation stays `{x:8,y:8,h:4}`, yaw 0/determinant +1. The accepted active
scene is `hellmouth-a2-layout-a.gltf`; source checks verify that
`gullet-shadow-shell` is inactive and `a2-gullet-clearance-shell` is active
exactly once. Its composition/suppression metadata is retained in the native
definition. Runtime does not decode/render glTF.

The SDK requires strictly monotonic routes. Two Float32 tread heights were
aligned to their explicit authored floor elevations in the adapter only:

| Route / point | Authored h | Query art-frame h | Change |
| --- | ---: | ---: | ---: |
| `stair.first` / 18 | -1.350000023841858 | -1.35 | +2.3841857821338408e-8 m |
| `stair.return` / 18 | -2.700000047683716 | -2.7 | +4.7683715642676816e-8 m |

Every snap is in `source.pathNormalization`, bounded by 1e-7 m. All original
sidecar, mesh, buffer and texture bytes are untouched. Both the original heights
and normalized paths remain traceable; the actual SDK independently checks the
normalized body sweeps, endpoints, motion and restore.

The original unbuilt destination remains local y=8.50. Its explicit standing
centre stop is y=8.80, derived from support min.y 8.52 + radius .25 + margin .03.
Preflight runs inside the public mover's walk callback on its actual from/to
points, including non-unit short vectors. Tiny and large outward steps return
`MAP_DESTINATION_UNSUPPORTED` before floor failure. Tangential/inward steps work.
Restoring a pose beyond that capability stop refuses before persistence. No
wall, extra support, source travel or L6 room is created.

The opt-in selected-fragment/no-ambient story profile and original first-slice
rules remain unchanged. The scripted run preserves Arrivals hint/rest, first
and later departures, inward primer eligibility and one mana grant. Stairs and
walking add no campaign-clock charge; the full route ends at 65 authored turns,
12 HP and four mana. Complete generated nine-level world/RNG/profile state,
body/support, static scene identity, progress, revisions and receipts share the
same atomic candidate. Failed source effects, persistence and invalid loads
publish nothing and preserve the accepted record.

Old C3 prototypes and the accepted earlier flat-map checkpoint are explicitly
refused with `SAVE_VERSION`; their bindings are not silently converted. Native
intent/snapshot fields and direction `1|-1` remain `hellmouth-walk-v1`. The
player-facing unavailable-stair reason is plain availability text; review status
stays in metadata. Engine authority text distinguishes the C3 fixture from
selected native bindings without changing engine/archive identity.

Current API: `createHellmouthHost` at
`sewer-demons-revival/hellmouth/nautilus`; pure definitions, selection and frame
conversion at `/hellmouth`. `inspect`, `snapshot`, `save`, `load`, `dispatch`
remain detached/quiet. Source declaration/type files are unchanged in shape.
Actions start stairs; only explicit bounded `advance-traversal` intents advance.

Real producer output for UI and review:

- [Snapshots](c4-final-snapshots.json), including all four mid-route directions
  and arrivals, plus the prior flat-story checkpoints.
- [Complete mid-stair save](c4-final-stair-save.json) and
  [complete final save](c4-final-save.json).
- [Literal command recipe](c4-final-commands.json), 162 accepted intents with
  seed/run/life and expected revisions/events. Replaying produces identical
  complete final save bytes.
- [Installed proof](c4-final-installed.json), exact archive hashes, all source
  identity/normalization metadata, native import audit and scenario results.

The accepted earlier `c4-flat-*` artifacts are preserved as historical output
and the negative compatibility fixture. They are not overwritten by this proof.

Checks:

```powershell
npm run check
npm test
npm run test:hellmouth-kernel
npm run test:installed -- --core-archive PATH/nautilus-engine-core-0.10.0.tgz
git diff --check
```

With that optional exact core already installed in a workspace:
`npm run test:hellmouth` runs the real-map scenario. Core SHA-256 remains
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`, commit
`5d19e6198b25e14ef98caf8dbad04ba739f96506`, tree
`4504277cc6576a7c425c1c6668aa82041403c4bc`, public core 0.10.0.

Results: check, **134/134** regular tests, **12/12** separate installed-core
kernel cases, unchanged C3 proof/**16 regressions**, and **23/23** real-map
installed scenarios with **162-command** replay. The empty offline consumer
uses only packaged game/core data and public imports; all **463** core file
hashes are verified, with **59** local module resolutions audited. Test geometry
is excluded from the game package. No DOM, Three, private/sibling import,
publication, consumer update, engine edit or retained helper/server is involved.

Source A2 byte/mesh/composition checks pass. Architect separately rebuilt all
twelve art outputs byte-identically and ran both art checkers; Coder inspected
the fixed clearance/correction views and changed no Artist files. Actual SDK
motion is headless; a renderer/camera/input/playability review is still separate.

Remaining limits: only the declared standing-body AABB/authored-route subset;
no mesh collider, implicit step solver, fall/fluid simulation, L2/L6 destination,
other eight physical levels, ambient encounters, voice, swallow/other endings
or Indenture work. No full campaign resource/combat/clock guarantee is claimed.
