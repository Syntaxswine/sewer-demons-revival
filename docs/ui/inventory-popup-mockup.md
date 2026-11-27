# Inventory popup mockup v1

![Burlap inventory popup with stitched item slots](mockups/inventory-popup-v1.png)

The user requested an inventory popup with item slots, using the burlap material
reserved for inventory panels and opened sacks. This concept expands the
bottom-right swatch of the [material atlas](../../assets/rooms/hellmouth/materials/painterly-atlas-v1.png)
into a coarse cloth interior, with folded/frayed edges, muddy seams and a narrow
corroded iron frame consistent with the [approved title direction](title-screen-mockup.md).
A dimmed, defocused sewer illustration remains visible outside the popup.

## Layout and visual state

The grid contains five columns by four rows: twenty stitched square slots.
Four illustrative icons occupy slots: a rusted key, an amber bottle, frayed
cord and an iron hook. Sixteen slots show empty burlap. The selected key has
both a bone-colored pointer and an inset ochre rim; its name appears below
the grid. Inventory and Close remain readable above the cloth.

The slot count and items are visual placeholders for review. The image does
not establish inventory capacity, source item identities, item effects or a
host data contract. It implements no inventory state or actions.

## Source and review

- Built-in imagegen used the atlas's bottom-right burlap as a material reference,
  guided by the [exact prompt](mockups/inventory-popup-v1.prompt.txt). This is a
  generated reinterpretation of that swatch, not pixel-preserving asset reuse.
- The generated PNG is copied unchanged here: 1672 x 941 pixels,
  2553687 bytes. SHA-256: `886b36b237157e18f97f2fa12755bff69038398174fb2767b090616d6a951e84`.
- [Provenance](mockups/inventory-popup-v1.json) records the prompt/reference hashes,
  grid, illustrative contents and visual checks. Existing folder attributes
  preserve PNG, prompt and JSON bytes across checkouts.
- Native-size visual review counted all twenty slots and checked the three
  labels, four icons, focus marker plus rim, Close button, visible burlap and
  distinct popup boundary. The background is part of the illustration.

A later interactive implementation needs separate text/icon layers, actual
modal focus and slot navigation, Close/cancel behavior and focus return to the
invoking control. The host supplies accepted contents and action eligibility.
This raster does not adopt a renderer, certify accessibility/input behavior or
change the accepted art packet. No server or retained helper is needed.

Validation: saved PNG, prompt and source-atlas hashes match the provenance;
native PNG dimensions and the declared grid totals agree; all 20 links in the
affected notes resolve. The approved title PNG is unchanged. `npm run check`
and all 116 existing root tests pass. No runtime code or automated tests were
added for this visual-only change.
