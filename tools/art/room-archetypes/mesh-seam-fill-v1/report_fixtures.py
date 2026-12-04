"""Fixture documentation and an unrepaired non-bag wire diagram."""
import math,os
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from common import *
def main():
 m=read(OUT/'fixtures.manifest.json');checks=read(OUT/'fixture-checks.json');d=read(ROOT/m['nonBag']['mesh']['path']);s=read(ROOT/m['nonBag']['selection']['path'])
 p=np.asarray(d['positions']);eye=np.array([1.8,1.6,-2.]);f=-eye/np.linalg.norm(eye);right=np.cross(f,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,f);center=p.mean(0)
 xy=np.column_stack([(p-center)@right,(p-center)@up]);scale=600
 q=np.column_stack([600+xy[:,0]*scale,390-xy[:,1]*scale]);lines=[]
 unique={tuple(sorted([a,b])) for t in d['triangles'] for a,b in zip(t['corners'],t['corners'][1:]+t['corners'][:1])}
 for a,b in sorted(unique):lines.append((q[a],q[b],'#b3b5b1',1))
 for name,color in [('A','#ba5b45'),('B','#337d8a')]:
  chain=s['selected'][name]
  for a,b in zip(chain,chain[1:]):lines.append((q[a],q[b],color,3))
 for end in s['protectedOpenEnds']:
  for a,b in zip(end['positions'],end['positions'][1:]):lines.append((q[a],q[b],'#a9853b',2))
 image=Image.new('RGB',(1200,820),(234,228,213));draw=ImageDraw.Draw(image)
 svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="820"><rect width="1200" height="820" fill="#eae4d5"/>']
 for a,b,color,width in lines:
  draw.line([tuple(a),tuple(b)],fill=color,width=width);svg.append(f'<path d="M{a[0]:.4f},{a[1]:.4f} L{b[0]:.4f},{b[1]:.4f}" stroke="{color}" stroke-width="{width}"/>')
 labels=[(35,30,'Independent bent duct / original split fixture'),(35,72,'Actual triangle edges, orthographic X-ray diagram. No repair faces exist.'),(35,720,'Red / blue: explicit equal11-point chains, nonuniform longitudinal sampling.'),(35,760,'Gold: intentionally open ends, protected from capping. No floor or game identity.')]
 for x,y,label in labels:
  size=29 if y==30 else 20;draw.text((x,y),label,font=ImageFont.load_default(size=size),fill='#303b38');svg.append(f'<text x="{x}" y="{y+size}" font-family="sans-serif" font-size="{size}" fill="#303b38">{label}</text>')
 svg.append('</svg>');DOC.mkdir(parents=True,exist_ok=True);(DOC/'duct-wire.svg').write_text(''.join(svg),encoding='utf-8',newline='\n');image.save(DOC/'duct-wire.png')
 obj=['# Original unrepaired test-only duct. glTF-style XYZ, metres.']
 obj += ['v '+' '.join(format(x,'.17g') for x in row) for row in d['positions']]
 obj += ['vt '+' '.join(format(x,'.17g') for x in row) for row in d['uvs']]
 obj += ['vn '+' '.join(format(x,'.17g') for x in row) for row in d['normals']]
 obj += ['f '+' '.join(f'{i+1}/{i+1}/{i+1}' for i in t['corners']) for t in d['triangles']]
 (OUT/'fixtures/bent-duct-original.obj').write_text('\n'.join(obj)+'\n',encoding='utf-8',newline='\n')
 dump(OUT/'fixtures/bent-duct-material.json',dict(id='study:bare-metal',baseColorFactor=[.38,.43,.45,1],metallicFactor=.7,roughnessFactor=.55,authorship='Original Artist test fixture',texturesUsed=False,engineBinding=False))
 sizes=[(e['id'],e['mesh']['bytes'],e['vertices'],e['faces'],e['selectedIncludingEndpointAliases']) for e in m['bagVariants']]
 table='\n'.join('| '+' | '.join(str(v) for v in row)+' |' for row in sizes)
 text=f'''# Selected seam fixtures / first checkpoint

This packet selects immutable source streams and prepares the independent test fixture. No repair kernel, applied nudge, repaired asset/version or after-repair render exists here. Coder owns the single generic kernel. Application waits for Architect's fixed reviewed tool commit.

Brief: {BASE}. Accepted art: {ART}. The preview mesh JSON uses the provisional shape relayed by Architect: schemaVersion/id/units, positions/normals/uvs pools, separate position-normal-UV corners, and triangles with material strings. It is not an independently frozen API or a claimed validated kernel consumer. Final reviewed JSON/types remain authoritative.

All preview coordinates use the actual glTF basis (x,height,depth). Production float32 POSITION/NORMAL/UV/index accessors are read back independently; source-f64 data is preserved separately and converted only by the declared axis swap/winding reversal. Original raw snapshots remain exact.

| Variant | JSON bytes | Points | Original faces | Selected including aliases |
| --- | ---: | ---: | ---: | ---: |
{table}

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
'''.replace('\n+','\n')
 (DOC/'README.md').write_text(text,encoding='utf-8',newline='\n')
 (DOC/'NOTICE.md').write_text('Original Artist fixture/selection code and bent-duct geometry for Sewer Demons Revival. Bag data and reference views are exact deliberately selected existing Artist work; their original provenance/notices remain. No external photographs, engine code or third-party repair implementation is included. No new license decision is made.\n',encoding='utf-8',newline='\n')
 def link(path):return os.path.relpath(path,DOC).replace('\\','/')
 html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Selected mesh seam fixtures</title><style>body{max-width:1300px;margin:auto;padding:30px;background:#eae4d5;color:#303b38;font:18px/1.5 system-ui}img{width:100%}table{border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #baae96}a{color:#32717b}</style><h1>Selected seam fixtures</h1><p>First checkpoint: immutable bag selection and an independent unrepaired split duct. No kernel application or repaired image is claimed.</p>'
 for path,caption in [('docs/art/room-archetypes/lime-vault-native-kit-v1/visual-v2/views/kit-entry-old-rig.png','Existing accepted source frame: only load2/C30 and load50/C01 narrow closed-bag slits are the marked defect class.'),('docs/art/room-archetypes/lime-vault-native-kit-v1/visual-v2/views/kit-weighted-cloth.png','Existing approved intentional burst mouth. Protected and unchanged.')]:
  html+='<figure><img src="'+link(ROOT/path)+'" alt="'+caption+'"><figcaption>'+caption+'</figcaption></figure>'
 html+='<h2>Independent original fixture</h2><img src="duct-wire.png" alt="Original duct triangle diagram, selected longitudinal split and protected open ends"><p>Actual-source wire diagram, no repair faces.</p><h2>Data and policy</h2>'
 links=[('Usage / limits',DOC/'README.md'),('Fixture map',OUT/'fixtures.manifest.json'),('Fixture checks',OUT/'fixture-checks.json'),('Attribute policy',SRC/'attribute-policy.json'),('Acceptance plan',SRC/'review-plan.json'),('Original identities',SRC/'sources.json'),('Duct source OBJ',OUT/'fixtures/bent-duct-original.obj'),('Nudge request, not a result',SRC/'selections/bent-duct-nudge-request.json'),('Notices',DOC/'NOTICE.md')]
 for e in m['bagVariants']:links += [(e['id']+' input',ROOT/e['mesh']['path']),(e['id']+' selections',ROOT/e['selection']['path'])]
 html+='<p>'+' | '.join('<a href="'+link(p)+'">'+label+'</a>' for label,p in links)+'</p>'
 (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')
 print('Fixture guide, original duct OBJ and exact-edge diagram written; no repaired output')
if __name__=='__main__':main()
