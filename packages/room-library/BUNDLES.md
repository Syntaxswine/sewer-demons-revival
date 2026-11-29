# Selected L3 bundle recipe

This first C6.8 checkpoint publishes a concrete SDK-free recipe/types and actual
example through `sewer-demons-revival/room-library/bundles`. It selects the fixed
v3 six-form input and reviewed Artist039 L3 arrangement/proposal. It checks
source associations, proper placements, explicit floor maps and opposing named
port planes. It does not yet prove assembled seam support, headroom or paths.

```js
import {createL3BundleRecipe, encodeL3BundleRecipe, decodeL3BundleRecipe}
  from 'sewer-demons-revival/room-library/bundles';
const recipe = createL3BundleRecipe({
  quarterTurn: 0, translation: {x: 16, y: 16, h: 2}
});
const saved = encodeL3BundleRecipe(recipe);
const restored = decodeL3BundleRecipe(saved, recipe.recipeId);
```

The readonly records are in [bundles.d.mts](bundles.d.mts). Recipe-only guarantees
remain false for geometry/native/rendered/campaign/story authority, even after
a later full bundle artifact has its own evidence. This keeps the first recipe
example reproducible. No unimplemented constructor is exposed as a placeholder.

Four instances retain the actual ChokedArch, Counterweight, unchanged LimeVault
and DeadLetterDrain source forms. The three named mates remain hub-counterweight,
hub-lime-return and lime-far-drain. A whole-recipe proper turn/translation composes
with the original instance placement; Lime keeps its original quarter-turn3
relative to the bundle. No reflection, scale, trim, filler or C2 layout mapping
is performed.

`position` on each mate endpoint is its outer mating plane. `approachPosition`
is the separate supported inward pad, expressed in the same bundle query-metre
frame. Each original local floor ID maps explicitly to `bundle.l3-dry-floor` at
the translated height. It is neither narrative L3 nor a provider floor index.
The raw Artist arrangement retains its null assembly/native mapping fields.

The complete950-effect/688-exit source ledger,245 dispositions,187 art references,
all physical aliases and42 protected design relations are retained. All15
incident directed exits of the four roots remain verbatim, including external
inbound passages and nine original source contexts. `passageEffectIds` lists
the original effects of that passage; it does not claim an evaluated action flow.
Counterweight entry keeps not(archCleared), with an unconditional return. The
near/far Lime links differ. Both low-choke branches stay unsupported; external
Corkscrew/GreatSink/Cistern/Crawl counterparts stay unbuilt. No record evaluates
conditions or grants effects, clocks, machinery, items, rest or entry events.

The two selected original JSON files are retained byte-for-byte under
`source/room-library/bundles/l3-v1/`. Their Artist039 Git identities and source
hashes are in the separate selection. They contain source/design evidence,
not image or raw generation payloads. Query and visual-manifest identities
remain distinct; the recipe references visuals without adopting their closure.

Bounded plain-data reconstruction protects source, maps, mates, limits and
authority claims even after resealing a digest. Optional `expectedRecipeId`
pins the complete transform/request context. The8MB/depth28/250000-node boundary
is unchanged. Outputs are detached/frozen; failed construction or decode cannot
alter a previously accepted recipe. Full store/geometry witnesses belong to
the subsequent implementation in this same pure project.

```sh
node tools/room-library/select-l3-bundle.mjs --check
node tools/room-library/bundle-recipe-example.mjs --check
node tools/room-library/prove-bundle-package.mjs --recipe
npm run check
npm test
```

The example is in `source/room-library/evidence/l3-bundle-interface/`. The dedicated
offline proof installs only the packed game outside source ancestry, verifies
every payload and reachable public import, asserts SDK/renderer/Three absence
and restores the complete recipe. No native proof tool, engine pin, old save,
Artist/UI lane, campaign assembler, renderer or Pages publication is changed.

First-checkpoint validation: source check and564/564 regular tests/no skips;
selected original bytes and example repeat exactly. The offline public recipe
proof verifies128 game payload files and29 actual module resolutions, with
SDK/renderer/Three absent. Default complete recipe is1,153,234bytes and round
trips exactly. No assembled geometric witness has been supplied at this gate.
