# Selected seam fixtures / first checkpoint

This packet selects immutable source streams and prepares the independent test fixture. No repair kernel, applied nudge, repaired asset/version or after-repair render exists here. Coder owns the single generic kernel. Application waits for Architect's fixed reviewed tool commit.

Brief: fb1571a7bcfc21e5b131322f32f01f6d0720ac83. Accepted art: a2ead7cb6462c302731e15ca5e763fb390b16932. The preview mesh JSON uses the provisional shape relayed by Architect: schemaVersion/id/units, positions/normals/uvs pools, separate position-normal-UV corners, and triangles with material strings. It is not an independently frozen API or a claimed validated kernel consumer. Final reviewed JSON/types remain authoritative.

All preview coordinates use the actual glTF basis (x,height,depth). Production float32 POSITION/NORMAL/UV/index accessors are read back independently; source-f64 data is preserved separately and converted only by the declared axis swap/winding reversal. Original raw snapshots remain exact.

| Variant | JSON bytes | Points | Original faces | Selected including aliases |
| --- | ---: | ---: | ---: | ---: |
| bag-production-decoded | 691693 | 2354 | 4226 | 144 |
| bag-production-authoring | 684904 | 2354 | 4226 | 144 |
| bag-dense-authoring | 2092708 | 6626 | 12434 | 240 |

Each file is below8,000,000 bytes; dense original faces12,434 and selected positions240 fit100,000/256. A naive estimate of216 added faces against all originals gives2,685,744 pairs, above the1,000,000 test budget. An inclusive seam-AABB prefilter bounds the new/original estimate at31,212 for this zero-move fixture. These are preparation bounds, not a completed repair/intersection result or permission to expand a limit.

## Exact selection and locks

Start C30, then explicitly C01/C12/C23 of the same prototype. They are not independent reuse locations. All original positions, contacts, normals, UVs and triangles stay locked. Other boundaries, including the folded overlay, are protected. A55mm span allowance is separate from the real bag's zero movement.

Production C30 uses A=1724+25j and B=425+25j, j0..16. Original directions are A-1/B+1, so new patch intent is a-forward. Exact endpoint groups are [425,1724,2125] at the base and [0,825,2124] at the top. Separate render corners are retained. The other pairs and independently measured29-sample dense selections, complete endpoint incidence, contact locks and original half-edges are in selections/.

The marked foreground-right instance is load2/C30; upper-left is load50/C01. The marked screenshot is identified by SHA25675ac6898c5dac7d00ac0420d5c46dae59f02c15e2e71403859486f89f842abf3 and stays with Architect; no private annotated copy is published here. The existing public entry image is the visual base. The approved intentional burst mouth/fill, rags, hardened bag and all old resource files stay untouched.

## Attribute policy and review

Keep original raw buffer/attribute values. Append patch streams/corners separately. Exact geometric endpoint aliases do not merge UV/normal identities. Supplied scaffold normals come from the original lips; new UV corners use a narrow metric chart rather than mapping an entire cloth image across5cm. This deliberately introduces a render UV boundary at B; visual continuity/stripe quality is still unproved and must be judged after actual application. No material or texture cover-up is authorized.

review-plan.json retains the literal old-rig entry camera/lights/environment. Require fixed room before/after, matching clay/wireframe/textured closeups of both targets, and a visibly/byte-exact unchanged burst control. Only real exported geometry counts. Recheck rounded output closure/intersections/attributes/bounds/contacts and ordinary/full-lane clearance; the earlier empty/populated proof is not inherited authority.

## Independent fixture

The authored bent duct has154 positions/260 original faces. Its two equal11-point chains use different, nonuniform sampling from the bag. Red/blue chains are selected; the gold open end rings remain protected. It carries no game source identity, floor or doorway. The separately recorded request moves one unlocked mid-rim point by3mm horizontally and1mm vertically, within5mm Euclidean distance. No movement has been applied. Zero-budget, locked and over-limit requests are retained for the real tool's later tests.

## Reproduce this stage

~~~text
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/build_fixtures.py
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/check_fixtures.py
python -B tools/art/run.py tools/art/room-archetypes/mesh-seam-fill-v1/report_fixtures.py
~~~

Use tools/art/requirements.txt. No engine install, new dependency, runtime pin, catalogue, workshop, collision authority or publication step is supplied. The builder reads fixed Git inputs (or byte-verified original paths in a Git-free exact archive); no sibling checkout/runtime is used. Original glTF JSON snapshots are provenance inputs, not new render entries.
