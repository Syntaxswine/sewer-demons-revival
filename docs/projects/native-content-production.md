# Native content production

New Revival content should preserve the approved appearance and become useful
creative material for other Nautilus projects. The user-approved
[LimeVault visual test](../reviews/2026-11-30-a5-lime-visual-v2.md) establishes the
visual target. Its bespoke scene is preserved as a reference while a separately
authored kit establishes native composition and reuse.

The production sequence is original text, accepted illustration, measured reusable
parts, an editable example assembly, independent reuse, then map and gameplay
adoption. An asset return is a reviewed contribution with editable sources,
identities, resources and a working example. Importing it into the shared engine
and publishing it remain separately owned integration steps.

## Spatial contract

The first Revival construction kit selects a **one-metre horizontal assembly
grid**. Use metres, explicit ground `x,y` and height `h`, named local floors, native
pivots and proper rigid placements. Record the complete conversion to glTF's
Y-up coordinates once. Props may have smaller native dimensions and measured
fractional placements; the assembly grid does not make every prop one metre wide.

Retain the inherited kit dimensions when a part is presented as that standard
part: a 1 m floor tile, 1 m-wide by 2 m-high wall panel, 0.16 m wall thickness,
0.12 m slab thickness and 2.12 m standard floor spacing. Distinct custom arches,
vaults, closures and props carry their own dimensions and identities. Do not
stretch old geometry or relabel a custom height as a standard panel. A floor
spacing is a convention for actual floor levels, not a requirement that every
point on a curved roof lie on that interval.

Nautilus has multiple declared authoring profiles, including a half-metre building
catalogue. The selected one-metre Revival kit is an explicit profile choice;
"Nautilus standard grid" must not imply that all engine content uses one universal
snapping rule. See the pinned [native wall kit](https://github.com/Syntaxswine/nautilus-engine/blob/5d19e6198b25e14ef98caf8dbad04ba739f96506/docs/wall-runs.md)
and [building dimensions](https://github.com/Syntaxswine/nautilus-engine/blob/5d19e6198b25e14ef98caf8dbad04ba739f96506/docs/building-catalog.md).

The Revival human remains 1.75 m high with radius 0.25 m. A declared full walking
lane remains a separate 1 m-square footprint with 2.4 m headroom. Some inherited
building apertures are too low for these requirements. Use a separately authored,
measured opening variant; never shrink the body or claim that an old default door
fits. A visual opening alone grants no source travel or exterior support.

## Editable parts and reuse

Give each part a stable ID, content version, native bounds/pivot, material and UV
scale, meaningful anchors and its support/obstruction treatment. Keep dense
editable sources separate from production meshes. Preserve silhouette and weight
when simplifying curves; flat geometry is not subdivided to manufacture a ratio.

Separate generic parts from Revival's source associations, story conditions,
effects, cast and item policy. A shelf can be shared without acquiring LimeVault's
rest behavior. Provide package-relative resources and a usage card with source,
notices, ownership, supported edits and actionable limits.

Use an implemented public authoring representation. The accepted engine selection
is [recorded here](../../source/nautilus-selection.json); the newcomer primer's
newer public snapshot does not update this game's pin. At the accepted selection,
the optional public `parts` facade supports strict definitions/documents and native
quarter-turn composition under a bounded AABB profile. Its declared limits and
candidate status still apply. See the [parts handoff](https://github.com/Syntaxswine/nautilus-engine/blob/5d19e6198b25e14ef98caf8dbad04ba739f96506/docs/functional-parts.md).

Curved art and conservative query solids remain distinct. Bind visual resources
through separate declared metadata rather than adding unsupported fields to strict
engine records. Never replace the art with the compiler's boxes and call that visual
conformance. An unavailable mesh presenter, editor tool or registry operation is a
named integration gap with an owner; a guide or glTF file does not implement it.

## Acceptance

Prove discoverable definitions, real placement/composition, supported edits,
save/reopen and export through the selected public boundary. Reuse the exact same
parts in a second, independently loaded arrangement without an authoring checkout
dependency. Distinguish a headless document round trip from an actual workshop
operation. A future engine intake must additionally prove its registry/editor
bindings before claiming that other workshop users can select the kit.

Review actual exported eye-height and clay views against the approved art. Check
finite support, substantial obstructions and full declared lanes after dressing.
Record complete reachable resources, unused buffers and geometry counts; memory,
draw-call and frame-rate benefits require their own measurements.

Preserve prior approved scenes, selectors, saves and engine pins. Deliver scoped
fixed commits with meaningful checks and finite helper cleanup. The
[first kit assignment](../contracts/lime-vault-native-kit-v1.md) starts this process
with one room and a small reusable component set.
