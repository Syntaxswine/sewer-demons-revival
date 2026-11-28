# Isolated actual-browser QA

This entry is test tooling, outside the production Pages payload. It mounts the
real phone app, actual C5 host and accepted A2 geometry. The inspector is visible
and read-only: current source place/passage, context, native pose/floor/motion,
camera look, revisions, drawable dimensions, scene counts and lighting profile.
No mutable host handle or global test controller is installed on the page.

Production still creates its own IndexedDB store. QA supplies an isolated memory
store through the explicit app boundary. The app borrows that store's read/write
capabilities and leaves its lifetime alone; the harness owns closing its store.
Visible fixture-load buttons call the app's guarded `loadCheckpoint()` method,
which uses the common native decoder. Default game and saved binding identities
are unchanged. QA opens the real Menu to pause before exposing its own controls;
Back to real controls resumes only Menu opened by QA.

## Build and restart

Use Node 24 for the resolver hooks. From the repository root:

```text
npm run check
npm test
npm run test:phone-host
npm run build:phone -- --core-archive CORE_TGZ --renderer-archive RENDERER_TGZ
npm run test:phone-closure -- --reference-dir tmp/c5-fixed-evidence
npm run build:phone-qa
```

The selected archive identities and exact-pin packing instructions are in
[the app README](../../apps/hellmouth-playtest/README.md). The optional reference
directory comes from the accepted installed proof. It can be omitted for the
portable replay when that local comparison packet is unavailable.

`build-qa.mjs` verifies the production allowlist and executes those emitted public
browser modules to generate the replay starts. `tmp/c5-qa/` is a separate packet;
`tmp/c5-qa.qa.json` is its external allowlist, bound to the production packet SHA.
It cannot be an ancestor, child or alias of the production folder. The public
build still emits 90 files and rejects QA/tests/tools/fixtures/reports. Neither QA
packet nor its 20 complete saves belongs in the Pages deployment tree.

Both builders check every existing output/marker ancestor before mutation and
refuse junctions, symlinks, hard-linked marker files and nested output aliases.
They require an owned sibling marker before replacing nonempty output. The QA
output and its marker must be disjoint from the production folder and its audit;
production output must also be disjoint from its input archives. Bare `tmp/` and
`dist/` are never output targets. These are local task-directory checks, not a
concurrent untrusted-writer filesystem sandbox.

Start a short-lived loopback server with a fresh helper directory for each lifetime:

```text
node tools/browser/serve.mjs --port 0 --ttl-seconds 900 --base-path /sewer-demons-revival/ --qa-root tmp/c5-qa --stop-file tmp/qa-session-N/stop --record tmp/qa-session-N/record.json
node tools/browser/register-helper.mjs --record tmp/qa-session-N/record.json --owner ROOT_CHAT_UUID --utility HELPER_LIFECYCLE_CLEANUP_PY
```

The first command prints its actual port, PID, deadline and QA URL ending in
`/sewer-demons-revival/__qa/`. Run the second command immediately after launch;
it checks live health against that record and enrolls the exact process through
the configured helper lifecycle utility. It preserves server source, manifests,
both packets, runtime requirements and restart arguments. Registration JSON and
the authoritative process creation identity stay in the ignored helper directory.
Windows extended path notation preserves the two deeply nested license files.

Before listening or writing a helper record, the server validates normalized
portable audit paths, packet digests/totals, exact on-disk file sets and every
listed byte count/hash on both mounts. Aliases, extra files, missing files and
changed bytes refuse startup. It retains the verified bytes in memory and serves
only those entries, so later disk changes cannot enter a running preview. Restart
deliberately after a rebuild. Private record/stop paths must also be separate from
the packets and audits.

The server serves GET/HEAD from the fixed file whitelists only. It enforces its
deadline and supports the registered private stop file plus SIGINT/SIGTERM.
Create the recorded stop file to end QA, then verify process identity/exited state,
the shutdown receipt and released port. A restart is deliberate, with a fresh
directory/marker, fresh deadline and new registration; no command is automatically
replayed. Keep the browser hidden unless a user asks to watch. Respect any browser
stop/takeover boundary; this page does not bypass it.

`node --test tests/hellmouth/browser-packets.test.mjs` exercises the actual CLIs
against disposable toy packets. Its one HTTP helper belongs to that test's exact
child-process handle, has a 15-second deadline, receives its private stop file in
`finally`, and checks exit plus port release. Inputs and nonsecret receipts stay
under ignored `tmp/browser-packets-test-*` for diagnosis; test junctions are removed.
Windows execution requires permission to create junctions/hard links and connect
to loopback. A sandbox denial is a failed run, never a silently skipped case.

## Authentic fixture starts

`starts.json` records source recipe hashes, run/seed, initial life, accepted command
prefix count, native save hash, context, revision and pose for every start. The run
is `c4-final-a2`, initially injured at HP2. It is explicitly a source replay, not
proof that the browser inputs walked from spawn to each fixture. All 162 original
recipe inputs are replayed under C5 and compared with the accepted producer. Each
captured complete save is restored through the same decoder and compared exactly.

Starts cover initial source, Arrivals, first departure, rear Throat, eligible and
learned primer, first top landing, both flights in both directions, turning/bottom
landings and the lower safe stop. The lower stop branches from accepted prefix124
with one declared real SDK walk to local y8.80001; no native state is edited.
The inward lower-stop view uses that identical save with a different camera preset.

`primer-eligible` remains the unchanged canonical r70 checkpoint for stationary
learning and frames; `primer-learned` remains its learned counterpart. They default
to Inspect/manual mode, which sends no synthetic events. Return to real controls
and tap the actual offered action for stationary learning.

For moving Action checks choose **primer moving action**. It branches from the
same prefix70 using two declared real SDK walks: -0.065m in query x, then +0.045m
in query y, ending around (4.785,9.195,3.9) at r72. Its visible camera-relative
vector is (0.25,0.05), with the unchanged primer camera preset. The generated
`movingActionProbe` executes the actual emitted input model, session and public SDK:
the driver's48px offset with the real52px stick radius, three0.1s movement ticks,
and a pending action released against the latest offer. All three current offers
remain available, including the spare tick beyond the driver's two updates.
The stale initial offer refuses without mutation; the current release learns once
at r76, grants4mana, and restores exactly through the common decoder. This is a
headless fixture suitability check, not a new real-DOM result or unlimited reach.

Camera presets are labelled presentation choices. Top and mid-flight presets aim
at the actual supported destination pose in the accepted producer, using the
unchanged 1.60m eye. The top downward angle is about32 degrees; mid-flight angles
are recomputed from their actual confirmed pose. This is QA framing, not automatic
stair look or a visibility acceptance claim.

Load selected replay start checks both the fixture file hash and the complete
restored native save hash. Ordinary app Save/Load can then test pause/restore in
memory. An available primer action remains governed by the current source gate
and physical reach; a fixture cannot bypass either.

## Labelled DOM input checks

The fixed UI-owned [driver](../../tests/phone-ui/browser-live.mjs) is inert on import.
Only Run labelled synthetic DOM checks invokes it, with the actual root/canvas and
`app.read()` capability. The real controls are uncovered during the bounded run;
Open QA requests cancellation. Results retain failures, measurements and limitations
in a visible read-only JSON record, with a standard JSON-download button.

Use an idle clear-footing start for Walk, a genuine mid-route start for Traversal,
and the separately labelled moving-action primer for Action. The loader offers
those mode/vector defaults visibly. Run at both390x844 and360x800 CSS viewports.
These are untrusted synthetic PointerEvents in a real browser, not physical touch,
trusted native pointer capture, hit testing, device safe areas or phone-speed proof.

The initial driver `c181c1b` has a known reverse-progress expectation finding:
it multiplies active-path distance change by authored direction. Public C5 path
distance increases in both directions, with direction retained separately. The
generator records a real reverse advance probe, and the preliminary failed browser
result is preserved. Do not suppress that failure or change native traversal to
fit the test. The separately accepted UI correction
`d69a6303508b6aa0c476107742cea413787e352b` is now adopted. Its six focused
headless cases check active-path increase with unchanged route/direction for both
flights and directions, and refuse stalls/decreases/identity changes. The historical
reverse failure remains intact; subsequent390x844 root runs pass Walk6/6 and all
four flight/direction fixtures5/5 each.

## Lighting and current limits

The candidate adds three finite-range neutral point fills near the rear/turn/lower
flight. Original hemisphere/key intensities, exposure1.2, eye/FOV/near plane, metre
scale, body, asset bytes and scene translation remain fixed. The comparison checkbox
reloads the exact complete state and camera with the original lighting or local fill.
It never creates a light-bearing world object or additional supporting surface.

The [preliminary results](../../source/evidence/c5-2-browser-results.json) record
390x844 Walk6/6, forward Traversal5/5 and reverse Traversal2passed/1failed with
cleanup passing. They are development observations, not final fixed-build acceptance.
The [view-ray evidence](../../source/evidence/c5-2-view-rays.json) and
`node tools/browser/inspect-views.mjs` classify the central dark regions as empty
visual rays in the sampled views, including a diagnostic two-sided comparison.
Ray tests do not certify pixels, lighting or physical support. Artist's interpretation
is consistent with the unclosed prototype void; retain that darkness.

The [root390x844 record](../../source/evidence/c5-2-root-390-synthetic.json)
preserves all six returned runs as original JSON bytes (SHA256
`35b2cf6782eab9191b9bbc0041679d77e84565a52097b6f5905b00cecde82680`).
Alongside the passed Walk and four route cases, canonical primer Action2passed/
1failed before activation because two ordinary movement updates left the narrow
approach area. Cleanup passed. The separate moving start fixes the fixture choice;
it does not widen native reach or change the UI driver.

Actual new32-degree top and recomputed mid-flight views,360x800 checks, stationary
primer learning, the new moving-start DOM replay and final A4 lighting acceptance
remain open. The QA launcher now sits mid-left and hides while actual Story/Menu
panels are visible; close those panels normally before opening QA again. That keeps
the Story title/prose free of test chrome. Its caption identifies fixedd69a630.
Preliminary actual browser frames showed a modest sidewall improvement, with no
invented geometry. Browser screenshot export stalled despite API timeouts; its
attempted transfer UI was removed. No capture file, modified image or fake scene is
claimed. The current public preview stays at accepted C5.1 until reviewed adoption.
