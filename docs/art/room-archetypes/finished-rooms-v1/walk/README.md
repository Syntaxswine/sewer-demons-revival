# Curdworks robed walk

The traveller walks 10.42 m from the inward Larder doorway pad to the rear
work pad in the Curdworks assembly. Each rendered frame uses one of 193 poses
recorded by the pinned public Nautilus movement API. The original rig adds the
stride, planted boots, arm swing and cloth movement. The camera shows the
approach and then follows at eye height.

The [character GLB](../../../../../assets/room-archetypes/curdworks-walk-v1/robed-traveller.glb)
contains a sixteen-joint skin and a one-second in-place walk that faces glTF
`+Z`. The room remains a Toolbox parts document. An animation-capable glTF
presenter can use the character separately and place it with Nautilus poses.
The gallery shows a rendered walkthrough with playback controls.

The [walk manifest](../../../../../assets/room-archetypes/curdworks-walk-v1/manifest.json)
binds the reviewed scene, trace, character and media by hash. This walkthrough
uses the Curdworks aisle and its inward pads.

For a headless replay copy `trace.mjs` from
`tools/art/room-archetypes/curdworks-walk-v1` into a disposable Node consumer
with the byte-verified Nautilus Core archive installed. Run `node trace.mjs
CHECKOUT OUTPUT_JSON` and compare it with the manifest's trace. Then use the
same directory's `launch.py` in the checkout with the verified Blender 4.5.17
executable and the `clip` and `verify` modes. The launcher records each finite
render process and places its logs and output in `tmp/curdworks-walk-v1`.
