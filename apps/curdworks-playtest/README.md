# Curdworks playtest

The native Goat Worker wears Nautilus's `cloth-robe` art pilot and uses its
distance-driven gait. Drag the shared walking joystick or use **WASD** or the
**arrow keys**. **Enter** opens the shared setup menu. **Escape** closes it.

The published Nautilus player UI reads input and requests movement from the
published default player world. Curdworks uses the Farmyard standing-walk
default of 7.2 m/s at pace 1. The shared menu provides the walking pace and
Farmyard and Tinderbox skins. The player uses a 0.45 m visual-clearance radius
and 1.8 m standing height for this room. The camera follows inside the cellar.

The build reads the exact Curdworks parts document, definitions and glTF
resources. Browser compilation supplies the same 443 surfaces and native
floor to the movement host. The playable area ends at the finite floor inside
the room. The Larder passage remains a source association for map assembly.

## Build and exercise a local preview

From this checkout, with both selected Nautilus commits available in a
read-only Git checkout:

```powershell
python -B tools/art/room-archetypes/curdworks-play-v1/build.py --engine 'PATH TO NAUTILUS ENGINE' --output tmp/curdworks-play-v1/new-site
node tools/art/room-archetypes/curdworks-play-v1/verify.mjs tmp/curdworks-play-v1/new-site
```

The builder binds public runtime objects to Nautilus `f922c7cfd39c74c21bfb445a882fbb28f21d4c4a`,
the local robe art pilot to `9af3f18c57df05fa9fb565896361049552340b3a`, and
the room to Revival `c5084a21b30383b1aafed44422bb8e93e6ef3cb3`. The selected
runtime files and donor notices are copied exactly from Git objects. The build
keeps the local pilot resources outside the published game package.

The existing `tools/native-workshop/serve.py` can serve a verified build on
loopback. Pass its site directory with `--root`, a new empty run directory with
`--record`, and use `--port 0 --ttl 1800`. Its `start.json` records the local
port and expiry. Adding `stop.flag` to that run directory closes the preview.
