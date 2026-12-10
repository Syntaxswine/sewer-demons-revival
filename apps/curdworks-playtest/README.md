# Curdworks playtest

The native Goat Worker wears Nautilus's `cloth-robe` art pilot and uses its
distance-driven gait. Drag the shared walking joystick or use **WASD** or the
**arrow keys**. Use **E** when one action is available, or choose its action
button. **Enter** opens setup and **Escape** closes it.

The published Nautilus player UI routes input to `walkActor` with the
`disc-slide-v1` query profile. A glancing hit retains movement along the wall,
while a straight hit stops at contact. Curdworks keeps the Farmyard standing
speed of 7.2 m/s at pace 1 and the Farmyard and Tinderbox control presets.
The robed goat uses a 0.45 m radius and a 1.8 m standing height.

The build reads the exact Curdworks parts document, definitions and glTF. A
playtest assembly adds a native hinged door at the Larder return and a two-tile
landing using the same floor module. The compiler retains all 443 original
surfaces and adds the frame and landing. The rendered leaf follows the
confirmed door state and its collision bounds. A closed leaf blocks walking on
both sides. The engine refuses closing while the doorway is occupied, and
walking beyond the finite landing refuses for lack of support.

Inspect the wash trough and cutting bench from the central aisle. The landing
is the end of the playable route. The Larder source association is recorded
for later map assembly.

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
