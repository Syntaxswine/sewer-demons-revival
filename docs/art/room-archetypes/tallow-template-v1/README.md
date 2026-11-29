# Empty TallowStore template reuse

This is an authoring-only binding prototype: **16 geometry templates / 17 distinct
source-root bindings / zero new mesh, buffer, material or canonical query bytes**.
TheCooling and TheTallowStore both use industrial.dry-cooling-store; they are
independent original physical locations.

The exact starting commit is 1b0f5ba032286c125a2c238d82f4c1e0a629d129.
The old 753 Artist paths, all 16 geometry templates, old standalone form, v12,
skins, source records, packets and selectors stay byte-identical.

Only eleven fields differ in v13: library version/evidence label, Cooling-template
revision and referenceContentIds, Tallow binding fields and its pending metadata.
The complete before/after values are in [metadata-diff.json](../../../../art-source/room-archetypes/tallow-template-v1/metadata-diff.json).
All other fifteen form records, all physical fields of the shared template, all
other content bindings, nine material profiles, aliases and 42 relations are exact.

The opposite apertures/metres are a selected new authoring interpretation.
Two source exits do not prove two doors. The shared-front alternative is unmeasured;
cask/chock/slate/stock/aisle fit remains open. The old empty rack-stock reserves
are untouched and are not fitted casks or a selected stripped/looted state.
A later required roof/opening/geometry/skin change ends this exact-template claim.

Source mechanics remain original unexecuted data. Cooling has conditional
REST_TIME on hp < maxhp, then hp=maxhp. Tallow has the original CORE goodfind
encounter fetch with 7..12 coins, fresh:true and tallowStoreLooted; it is not
automatic room-entry collection. Source scope is (contentId, sourceExitId),
never a global donor-port-name lookup. All incoming/outgoing rows, conditions,
original bytes and original/core handlers are linked in the source evidence.

The generic public path report aggregates source-exit IDs from both content
bindings of the shared form. Its twenty ordinary body paths and two full
1 x 2.4 m own-side port lanes are template evidence. The two detached proper
comparison contexts retain their source groups and local floor labels; assembly
and native mappings remain null. They do not establish adjacency or a shared
floor. Isolated outer mating planes remain unsupported for a full body.

The raw v13 is authored-candidate/null. Before a producer exists the detached
probe changes evidence to explicitly test-only. After a fixed producer exists,
public_query.mjs --commit SHA reads its exact Git bytes, normalizes ONLY
authoringCommit to that real SHA, validates and fully restores the complete
public library. It writes no normalized design/query payload. The final portable
wrapper contains that separate actual-producer proof. No SDK/provider, stock,
after-contents, source-entry, campaign, renderer or performance claim is made.

Reproduce from the full repository with the recorded Python/Pillow requirements:

    python -B tools/art/run.py tools/art/room-archetypes/tallow_template/study.py --write
    python -B tools/art/run.py tools/art/room-archetypes/tallow_template/study.py --check-only
    node tools/art/room-archetypes/tallow_template/public_query.mjs --commit ACTUAL_FIXED_SHA
    npm run check
    npm test
    python -B tools/art/run.py tools/art/check_art.py

For an exact Git-free archive, run verify_rebuild.py. It regenerates the
new design/evidence/plan/checks without Git and verifies every archived tracked byte.
The portable tooling retains the corrected raw-Git export policy:

    python -B tools/art/run.py tools/art/room-archetypes/tallow_template/check_bundle_bytes.py --commit ACTUAL_FIXED_SHA --out output/art-review/NEW_NAME

This makes actual true/false ambient autocrlf exports, checks each raw Git blob
identity, selector/reference chains, actual-producer normalization, full library
restore, relative links and ZIP CRC/bytes, and requires identical ZIPs.
Use a new output name; old packets are never overwritten.

The offline [gallery](index.html) and its plan/source links need no account,
build, server or external CDN. Browser layout is unclaimed. Original Cooling
export captions remain donor captions, not a newly rendered TallowStore.
