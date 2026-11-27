# Title-screen mockup v1

![Painterly rust, mud and grime title-screen concept](mockups/title-screen-v1.png)

The user requested this visual mockup on 2026-11-27 and reserved burlap for
inventory panels and opened sacks. The screen uses battered iron plates,
flaking orange-brown rust, caked mud, blackened runoff and stained sewer brick.
Quieter dark centers keep lettering separate from the strongest surface wear.

The user approved this title-screen visual direction on 2026-11-27 ("perfect").
The generated image is unchanged.

This is the no-save state from the [title flow](overmap-flows.md):
Continue journey is unavailable with the written reason No saved journey.
New journey has focus through both a bone-colored pointer and an inset ochre
rim; Settings is available and unselected. The title reads SEWER DEMONS / REVIVAL.
No burlap or inventory imagery appears.

## Source and review

- Generated with built-in imagegen from the [exact prompt](mockups/title-screen-v1.prompt.txt);
  no reference image was supplied.
- The selected original PNG is copied unchanged into this UI lane. Its native
  size is 1672 x 941 pixels, 2,952,750 bytes, in a wide composition.
- SHA-256: `caf50af2cd8426d5ca132d8776f1e0309ae48bd5e01b0481f39d81ade578e970`.
- [Provenance](mockups/title-screen-v1.json) records the prompt hash, copy, state,
  material direction and visual checks. Folder-local attributes preserve the
  raster, prompt and provenance bytes across checkouts.
- Visual review at native size checked title/menu spelling, the written
  unavailable state, pointer plus rim focus, contained labels and no burlap.

The raster is a visual concept with baked lettering. A later interactive UI
must render text, focus and control states as separate elements, preserve the
host-owned save/continue behavior, and review legibility at its adopted sizes
and input methods. This mockup does not select a renderer or implement a menu.
It introduces no world/engine/art-packet change, runtime dependency or helper.

Validation: PNG/prompt hashes and native PNG dimensions match the provenance;
all 19 links in the affected notes resolve. `npm run check` and all 116 existing
root tests pass. Visual review covers the saved raster; runtime/input and
accessibility measurements await an interactive implementation. No new runtime
code or automated tests were added for this visual-only change.
