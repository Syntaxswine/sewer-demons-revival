"""Original broad vector skins for cold inert architecture; no reference-image pixels."""
from pathlib import Path
import hashlib,json
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l7-organic-complete-v1/materials';OUT=ROOT/'assets/room-archetypes/organic-rib-complete-v1/materials'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    source=ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json';data=json.loads(source.read_text());patterns={m['name']:m for m in data['materials']};palettes={
        'stillborn-cold-tallow':('stone-floor',[(116,118,123),(148,149,153),(119,111,134),(124,135,125)]),
        'stillborn-grey-bone':('stone-wall',[(137,137,140),(169,166,160),(125,116,139),(129,143,136)]),
        'stillborn-stalled-lining':('stone-wall',[(122,126,129),(157,155,151),(116,109,131),(125,136,126)])}
    SRC.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);records=[]
    for name,(pattern,cols) in palettes.items():
        image=Image.new('RGB',(512,512),cols[0]);svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="rgb{cols[0]}"/>'];marks=[]
        for i,mark in enumerate(patterns[pattern]['broadAsymmetricalMarks']):
            colour=cols[1+i%3];layer=Image.new('RGBA',image.size,(0,0,0,0));d=ImageDraw.Draw(layer)
            for dx in [-512,0,512]:
                for dy in [-512,0,512]:
                    pp=[(x+dx,y+dy) for x,y in mark['points']];d.polygon(pp,fill=(*colour,round(mark['opacity']*255)));svg.append('<polygon points="'+' '.join(f'{x:.6f},{y:.6f}' for x,y in pp)+'" fill="rgb'+str(colour)+'" opacity="'+str(mark['opacity'])+'"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB');layer=Image.new('RGBA',image.size,(0,0,0,0));d=ImageDraw.Draw(layer)
            for groove in mark['groundRevealingBristleGaps']:
                for dx in [-512,0,512]:
                    for dy in [-512,0,512]:
                        pp=[(x+dx,y+dy) for x,y in groove['points']];d.line(pp,fill=(*cols[0],round(groove['opacity']*255)),width=groove['widthPixels']);svg.append('<path d="M'+' L'.join(f'{x:.6f},{y:.6f}' for x,y in pp)+'" fill="none" stroke="rgb'+str(cols[0])+'" stroke-opacity="'+str(groove['opacity'])+'" stroke-width="'+str(groove['widthPixels'])+'"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB');marks.append({**mark,'colour':colour})
        # Floor remains cold tallow, with no copied Surgery tile-outline paint.
        image.save(OUT/(name+'.png'));(SRC/(name+'.svg')).write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n');records.append(dict(name=name,neutralGround=cols[0],palette=cols,vectorPatternId=pattern,marks=marks,pngSha256=sha(OUT/(name+'.png')),svgSha256=sha(SRC/(name+'.svg'))))
    record=dict(profile='original-cold-organic-painterly-skins-v1',vectorPatternSource=dict(path=source.relative_to(ROOT).as_posix(),sha256=sha(source)),materials=records,note='Original broad asymmetric brush-data with distinct low-chroma cold-grey palettes. Stillborn is inert; colours do not add dampness, movement or material physics. No earlier PNG/A3/private/photo pixel input, and all earlier skins remain fixed.',photographInputs=[],imageGenInputs=[],privateInputs=[])
    (SRC/'paint-source.json').write_text(json.dumps(record,indent=2)+'\n',encoding='utf-8',newline='\n')
if __name__=='__main__':build()
