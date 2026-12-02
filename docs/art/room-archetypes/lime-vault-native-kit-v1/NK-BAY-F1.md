# NK-BAY-F1: exact external visual closure

This separate correction preserves the original ef81ca44/d0dbd253 bay and its named packs. The reusable consumer previously checked definition/glTF JSON and copied material masters but omitted the external mesh payloads. Native scene identity cannot detect changed glTF buffer positions.

The corrected consumer loads the explicit `bay-v1.visual-closure.json`: the scene, four component glTF files, four external buffers and ten reachable images. Every reachable path must be declared, stay package-relative, exist, match its exact byte count/hash and agree with the glTF buffer length. Unreachable or undeclared resources refuse. The closed set uses the already recorded d0 visual resource identities; no mesh, texture or native definition changes.

`closure-controls.mjs` invokes the actual reusable consumer in the isolated installed package. It translates every floor POSITION x by +0.25 m without changing the native definition, glTF JSON or manifest; this now refuses VISUAL_RESOURCE_HASH. Removing floor.bin refuses VISUAL_RESOURCE_MISSING. A refused replay removes an existing success report before verification. Two restored controls retain the same scene ID and definition locks. All altered bytes are restored in finally paths.

Reproduce with the unchanged exact core archive:

~~~text
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/prove_parts.py --core-archive CORE_TGZ
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/check_bay.py
python -B tools/art/run.py tools/art/room-archetypes/lime-vault-native-kit-v1/report_bay.py
~~~

The native document, compiler locks, geometry, UVs, materials, query/body evidence and all three PNGs stay byte-identical to d0. The public report gains only the complete-closure result. The original bay cost inventory gains only the changed sizes of its two listed consumer/proof scripts; this correction's new tools and closure metadata are separately charged by the fixed portable pack. No workshop registration, live presenter, new capability or performance claim is added.
