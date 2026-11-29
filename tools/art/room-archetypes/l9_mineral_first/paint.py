"""Original grown-sulphur skins, large asymmetric neutral patches and shallow scuffs."""
from pathlib import Path
import hashlib,json
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l9-mineral-first-v1/materials';OUT=ROOT/'assets/room-archetypes/mineral-crust-kit-v1/materials'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    source=ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json';patterns={m['name']:m for m in json.loads(source.read_text())['materials']};palettes={
      'l9-cold-worn-sulphur':('stone-floor',[(185,174,119),(222,203,135),(151,146,164),(171,185,161)]),
      'l9-ochre-violet-growth':('stone-wall',[(167,148,80),(209,178,85),(127,127,157),(160,170,125)]),
      'l9-cool-broken-rind':('stone-wall',[(133,131,111),(185,161,101),(121,119,151),(148,163,145)])}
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
        details=[]
        if name=='l9-cold-worn-sulphur':
            # Worn paint traces, no cut/trough displacement or modular mortar grid.
            scuffs=[([(46,156),(98,134),(147,137),(193,128)],7),([(180,293),(227,272),(290,278)],5),([(319,373),(365,361),(418,365),(452,354)],8),([(61,425),(111,407),(154,409)],4),([(293,65),(340,49),(389,55)],6)]
            layer=Image.new('RGBA',image.size,(0,0,0,0));draw=ImageDraw.Draw(layer)
            for points,width in scuffs:
                for dx in [-512,0,512]:
                    for dy in [-512,0,512]:
                        ps=[(x+dx,y+dy) for x,y in points];draw.line(ps,fill=(239,224,172,72),width=width);svg.append('<polyline points="'+' '.join(f'{x},{y}' for x,y in ps)+'" fill="none" stroke="#efe0ac" stroke-opacity="'+str(72/255)+'" stroke-width="'+str(width)+'"/>')
                details.append(dict(kind='shallow-worn-scuff-paint',points=points,widthPixels=width,reliefGeometry=False))
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB')
        image.save(OUT/(name+'.png'));(SRC/(name+'.svg')).write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n');records.append(dict(name=name,neutralGround=cols[0],palette=cols,vectorPatternId=pattern,marks=marks,shallowDetails=details,pngSha256=sha(OUT/(name+'.png')),svgSha256=sha(SRC/(name+'.svg'))))
    (SRC/'paint-source.json').write_text(json.dumps(dict(profile='original-mineral-painterly-skins-v1',vectorPatternSource=dict(path=source.relative_to(ROOT).as_posix(),sha256=sha(source)),materials=records,note='Broad asymmetric split-complementary neutral families over original vector grounds. New palette and scuff marks; no source-image, photograph, private-work or ImageGen pixels. No visible construction grid. Human material/tiling approval remains open.',photographInputs=[],imageGenInputs=[],privateInputs=[]),indent=2)+'\n',encoding='utf-8',newline='\n')
if __name__=='__main__':build()
