"""New dry industrial vector skins: broad neutral patches, shallow rivets in paint."""
from pathlib import Path
import hashlib,json
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l8-industrial-complete-v1/materials';OUT=ROOT/'assets/room-archetypes/industrial-store-complete-v1/materials'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    source=ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json';patterns={m['name']:m for m in json.loads(source.read_text())['materials']};palettes={
      'l8-cold-grey-stone':('stone-floor',[(119,122,119),(151,140,119),(118,111,134),(111,130,129)]),
      'l8-cold-oxide-iron':('stone-wall',[(83,88,87),(132,101,75),(88,94,118),(118,129,119)]),
      'l8-cold-store-lining':('stone-wall',[(77,83,84),(110,102,91),(87,84,105),(91,109,103)])}
    SRC.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);records=[]
    for name,(pattern,cols) in palettes.items():
        image=Image.new('RGB',(512,512),cols[0]);svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="rgb{cols[0]}"/>'];marks=[]
        for i,mark in enumerate(patterns[pattern]['broadAsymmetricalMarks']):
            colour=cols[1+i%3];layer=Image.new('RGBA',image.size,(0,0,0,0));draw=ImageDraw.Draw(layer)
            for dx in [-512,0,512]:
                for dy in [-512,0,512]:
                    points=[(x+dx,y+dy) for x,y in mark['points']];draw.polygon(points,fill=(*colour,round(mark['opacity']*255)));svg.append('<polygon points="'+' '.join(f'{x:.6f},{y:.6f}' for x,y in points)+'" fill="rgb'+str(colour)+'" opacity="'+str(mark['opacity'])+'"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB');layer=Image.new('RGBA',image.size,(0,0,0,0));draw=ImageDraw.Draw(layer)
            for groove in mark['groundRevealingBristleGaps']:
                for dx in [-512,0,512]:
                    for dy in [-512,0,512]:
                        points=[(x+dx,y+dy) for x,y in groove['points']];draw.line(points,fill=(*cols[0],round(groove['opacity']*255)),width=groove['widthPixels']);svg.append('<path d="M'+' L'.join(f'{x:.6f},{y:.6f}' for x,y in points)+'" fill="none" stroke="rgb'+str(cols[0])+'" stroke-opacity="'+str(groove['opacity'])+'" stroke-width="'+str(groove['widthPixels'])+'"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB');marks.append({**mark,'colour':colour})
        layer=Image.new('RGBA',image.size,(0,0,0,0));draw=ImageDraw.Draw(layer);painted=[]
        if name=='l8-cold-oxide-iron':
            for x in [36,476]:
                for y in [34,130,226,322,418]:
                    draw.ellipse((x-6,y-6,x+6,y+6),fill=(34,36,38,130));draw.ellipse((x-3,y-4,x+3,y+2),fill=(176,153,119,105));svg.append(f'<circle cx="{x}" cy="{y}" r="6" fill="#222426" opacity="{130/255}"/><circle cx="{x}" cy="{y-1}" r="3" fill="#b09977" opacity="{105/255}"/>');painted.append(dict(kind='shallow-rivet-paint',centre=[x,y],radiusPixels=6))
        if name=='l8-cold-grey-stone':
            for y in [0,171,341,511]:
                points=[(0,y),(120,y+2),(274,y-1),(512,y+1)];draw.line(points,fill=(62,62,61,95),width=4);svg.append('<polyline points="'+' '.join(f'{x},{h}' for x,h in points)+'" fill="none" stroke="#3e3e3d" stroke-opacity="'+str(95/255)+'" stroke-width="4"/>')
            for x in [0,256,511]:draw.line([(x,0),(x+2,171),(x-1,341),(x,512)],fill=(62,62,61,85),width=3);svg.append(f'<path d="M{x},0 L{x+2},171 L{x-1},341 L{x},512" fill="none" stroke="#3e3e3d" opacity="{85/255}" stroke-width="3"/>')
            painted.append(dict(kind='shallow-stone-joint-paint',newReliefGeometry=False))
        image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB');image.save(OUT/(name+'.png'));(SRC/(name+'.svg')).write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n');records.append(dict(name=name,neutralGround=cols[0],palette=cols,vectorPatternId=pattern,marks=marks,shallowDetails=painted,pngSha256=sha(OUT/(name+'.png')),svgSha256=sha(SRC/(name+'.svg'))))
    record=dict(profile='original-dry-industrial-painterly-skins-v1',vectorPatternSource=dict(path=source.relative_to(ROOT).as_posix(),sha256=sha(source)),materials=records,note='New iron/rust/worn-stone palettes over original broad asymmetric vector marks. Rivets and shallow stone joints are deliberate paint, not padded geometry. No earlier PNG/photo/private/A3 image pixels are used. All earlier skins remain fixed.',photographInputs=[],imageGenInputs=[],privateInputs=[]);(SRC/'paint-source.json').write_text(json.dumps(record,indent=2)+'\n',encoding='utf-8',newline='\n')
if __name__=='__main__':build()
