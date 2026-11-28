# C5 fixed phone-build checkpoint

This checkpoint connects the accepted touch UI to a first-person rendering of
the accepted native Hellmouth. It also supplies the C5 session-capacity identity,
trusted in-memory candidate path, deliberate browser checkpoints and portable
installed-package build. Browser visual/input acceptance is still a separate
gate; the headless evidence does not claim a completed phone playtest.

The runtime baseline is Architect
`4203a9e8bc465c92ca585d8cd8295c559701432a`. This branch retains the reviewed
`f86558c35c634b77b70d0c6fa2ec453800574f23` sliding mechanics checkpoint, the
shared contracts, accepted U3 `ffe22b6144304836b4a8d3cfa464d65cb5ba7adb` and
A4 composition guide. No personal-work history is merged. Legacy C4 and C3
remain separate profiles and their previous evidence is retained.

## Behavior and authority

The public opt-in `createHellmouthSlidingHost` keeps the standing 1.75m body,
0.25m radius, 2.4m/s speed, conservative square support, authored stair validator,
source transactions and excluded lower destination edge. C5 receipts are now
bounded at 12,288 plus the unchanged 8MB complete-save guard, and that policy is
part of immutable binding
`0cdb4ca5b04f72fab4e0bf0f253bb9a3e740d791b525b5616ff88c5661060c58`.
The superseded f865 prototype binding and legacy C4 saves refuse this profile.
No receipt is dropped or silently rebased.

Accepted C5 walk results optionally expose frozen, detached `motion` with the
actual contiguous solver segments, full context, new revision and command ID.
Refusal and retry expose none. The renderer checks this identity and follows the
piecewise path; pause/load/new journey/disposal clear it. Stairs remain confirmed
poses. Source crossings and unavailable-boundary checks use the same accepted
segments before atomic commit. A semantic refusal never starts another slide.

The C5 host retains a checked accepted record, source host, source save, life,
serialization and exact canonical checksum. Its normal candidate path shares
private static data and checks the dynamic SDK result, receipt/revision delta,
source-place agreement, complete serialization and byte bound before persistence.
Source changes use a separate candidate. Full untrusted constructor/load checking
is unchanged, including round idle collision, square support and complete authored
route/geometry/interaction identity. A deliberately cold full-validation mode
is compared with the optimized path in tests. Legacy dispatch retains its prior
full-validation behavior.

`apps/hellmouth-playtest/` owns one renderer, first-person camera and input/session
clock. The shared public renderer Three namespace is selected from the unchanged
engine pin; there is no default world, rig or second physics authority. A narrow
static glTF adapter retains actual source positions, UVs, transforms and winding.
The one composed scene translates by Three `(8,4,8)`, and the camera uses query
`(x,h,y)` with eye 1.60m and vertical FOV 70 degrees. Screen-right and rightward
drag are checked against the actual selected Three camera basis at 15 yaw/pitch
combinations; looking along positive depth makes screen-right negative map X.
Source entry/hint/rest/learning
rules remain selected fragments without ambient encounters. Broader story effects
and L2/L6 geometry remain explicitly unavailable.

The accepted phone UI owns the touch pad, look gesture, contextual actions and
Story/Menu. The app owns WASD/arrows/mouse and merges deliberate input at bounded
0.1s steps, independently of rendering. All source actions pass through current
U2 offers. Story/Menu, focus loss, visibility, cancel and lifecycle resets stop
held input. The view does not advance campaign time.

IndexedDB stores a complete native checkpoint and bounded camera look on explicit
Save, successful story actions, route completion and practical pause checkpoints.
The accepted RAM session continues between these checkpoints. Failed writes keep
RAM and the earlier valid checkpoint. Native load checks the full untrusted save
before replacing the session. A fresh untouched page preserves an existing Continue
checkpoint. There is no per-step crash-durability claim.

## Reproduction and evidence

See [the app entry and commands](../../apps/hellmouth-playtest/README.md). Required
commands from the root are:

```text
npm run check
npm test
node --test tests/hellmouth/runtime-cases.mjs tests/hellmouth/sliding-cases.mjs tests/hellmouth/session-cases.mjs
npm run test:installed -- --core-archive CORE_TGZ --evidence-dir tmp/c5-current-evidence
npm run build:phone -- --core-archive CORE_TGZ --renderer-archive RENDERER_TGZ
npm run test:phone-closure -- --reference-dir tmp/c5-current-evidence
```

The core archive is byte-pinned at
`4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20`;
the renderer archive at
`f77525b924661a3a58b404c31cbe04a9468945c119855fdb5d23d6920f77f02c`.
Both selections use engine commit `5d19e6198b25e14ef98caf8dbad04ba739f96506`,
tree `4504277cc6576a7c425c1c6668aa82041403c4bc`.

The regular suite covers the portable SHA/UTF8 behavior through the exact 8MB
boundary, camera axes, real static mesh decoding, module graph audit, checkpoint
envelope, accepted-path presentation, keyboard lifecycle and U3's 46 input/event
cases. The optional actual-core suites have 12 legacy kernel, 15 sliding and seven
session cases. The offline installed proof retains C3's 16 regressions and C4's
23 actual-map scenarios, then replays all 162 C4 inputs under final C5 with four
mid-route restores, actual bench contact parity and five lower-edge refusals.
All 463 core source payload hashes and the installed public imports are checked.

[The producer capture](../../source/evidence/c5-phone-producer.json) contains the
16 actual C5 milestone snapshots for UI/render review. [The installed report](../../source/evidence/c5-sliding-installed.json)
and [sliding snapshots](../../source/evidence/c5-sliding-snapshots.json) retain the
real-map evidence. The emitted browser module replay reproduces its complete
final save and captures byte for byte against that independent installed run;
its resolver refuses Node runtime and source/sibling fallbacks. The test harness
uses Node outside the site and is not shipped.

[The capacity evidence](../../source/evidence/c5-phone-capacity.json) executes
12,288 actual commands against the authored bench after an explicitly labelled
valid-pose setup. The complete final save is 6,626,458 bytes; the next command
refuses unchanged and the oldest retry stays quiet before and after restore.
A separate 192-character-ID decoder fixture reaches 7,999,756 bytes before the
next complete-save refusal. This is a capacity/decoder proof, not a phone speed
benchmark. The live desktop run took about 184 seconds.

A small-save desktop timing sample (20 steps) changed from about 212ms median /
283ms p95 in the cold earlier host to about 6.6ms median / 9.3ms p95 in the cached
candidate prototype. Those measurements are directional engineering evidence,
not physical-phone FPS or long-save latency guarantees. Rendering and complete
receipt serialization still have device-dependent costs.

## Deployment and remaining gate

The production build verifies all 463 core and 460 renderer payload hashes in
fresh offline installs, then emits only the reachable runtime modules, five
accepted art files and required notices. It precompiles the validated fixed query
definition and ports only the owned game SHA/UTF8/UUID edges. Engine bytes stay
unchanged. URLs are relative and intended for `/sewer-demons-revival/`.

The sibling external `.audit.json` carries the full source commit, every payload
path/byte count/SHA256, total bytes and packet SHA. It is outside the public output,
along with all fixtures, source snapshots, package inventories, test tools and SDK
archives. Source maps and machine/session paths are rejected in production output.
Architect owns settings, publication tools and the final Pages deployment.

A preparation fixture has rendered the actual composed scene at 390x844, with
338 active primitives, one clearance-shell replacement and no old gullet mesh.
That observation does not establish the integrated touch layout. Both phone sizes,
two-pointer movement/look, browser IndexedDB round trips, actual interaction reach,
camera framing and browser stair/pause/restore still require live review. Physical
phone hardware remains an additional practical check. No preview server is retained
by this checkpoint.

## C5.1 camera checkpoint correction

After the fixed C5 browser review, camera-only changes now mark the checkpoint
unsaved, notify the UI and count as input for pause checkpoints. Completion of a
pending save and initial checkpoint discovery compare both the complete native
save and camera look before claiming that the current state is saved. Completion
of an earlier camera save explicitly reports that newer changes remain unsaved.
Read-only inspection, zero/invalid look and an untouched initial page still leave
existing Continue data alone. Native authority, binding, geometry and engine pins
are unchanged.

Three focused actual-core session regressions cover look-only status/notification,
look during a pending save, and pause saving without overwriting untouched Continue
data (ten session cases total). The emitted portable browser closure also checks a
look-only pause checkpoint with unchanged native state. The correction requires
source checks, regular tests, affected session tests, production build and portable
closure; the unchanged full engine replay need not be repeated.
