# Native masonry/storage kit: first bay

This fixed checkpoint supplies four definitions and eight instances, not the complete eight-family kit or a new source-location binding. The later 4 x 12 m room and 4 x 4 m neutral fixture remain pending here.

The native floor is 1 x 1 m with a 0.12 m slab. The wall is 1 x 2 m and 0.16 m thick. The custom shelf bay is 2 m wide with 3 m posts. Cloth and load keep their measured full native sizes. No geometry or instance is scaled or mirrored.

## Smallest working consumer

Use the exact 5d19e6198b25e14ef98caf8dbad04ba739f96506 core archive, SHA256 4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20. Install with npm --offline --ignore-scripts in a consumer outside source ancestry. Copy kit data and consume.mjs; only public /parts and /world imports are used, with no worker or Revival runtime dependency.

~~~text
node consume.mjs KIT_ROOT assets/room-archetypes/lime-vault-native-kit-v1/bay-v1.manifest.json OUTPUT
~~~

The consumer discovers/opens exact definitions, compiles, translates and quarter-turns a unit tile while retaining its footprint, serializes/reopens and recompiles. Versions, compiler locks, resources and floor meanings survive. This supported headless plain-document edit is not a live editor command or history demonstration.

## Frames, mounting and support

Native (x,y,h) maps to glTF (x,h,y). The axis swap reverses handedness; exported winding is reversed. Exact integer matrices express proper quarter turns. Authored UV scale belongs to each fixed mesh.

All functional parts stay bound to the one explicit ground floor. A raised instance without a matching world floor refuses MISSING_PART_FLOOR. Bounded mountH offsets the prop solids and its separate visual map without inventing a walking floor. Here it equals the actual decoded board top, 1.2000000476837158 m, distinct from nominal 1.2 m. Only real tile tops support standing. Loaded bases and the full lane are checked without a gap-bridging epsilon.

## Nautilus intake boundary

The selected public compiler produces conservative AABB solids and generic box bindings. Actual curved art is provided through a separate resource map; compiler boxes are not substituted for it in these pictures. A strict definition with a gltf field refuses. Nautilus Editor owns workshop selection/edit/history/save/reopen integration. Presentation/UI owns the curved mesh/material binding with the Artist map. These workshop/presenter steps remain unimplemented here.

The original LimeVault return/far associations and automatic rest/HP remain inert data outside generic definitions in lime-source.json. No source action, extra exterior floor, player movement, reward or campaign effect is executed.

## Reproduce

Use Python3.12 / NumPy2.3.5 / Pillow13.0.0 and the byte-pinned external Blender4.5.17 LTS tool in render-dependency.json. The renderer is not embedded in the kit.

~~~text
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/build_bay.py
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/prove_parts.py --core-archive CORE_TGZ
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/check_bay.py
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/render.py --blender BLENDER_EXE
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/report_bay.py
~~~

Selected editable meshes/material masters are self-contained. Full older-path preservation also requires the full fixed game archive. Offline views import actual glTF, with no geometry modifiers or extra ground receiver. The hidden worker has a real 15-minute timeout and retains no service. Every reachable buffer/texture and unused backing is charged; no memory, CPU, draw-call or FPS benefit is inferred.
