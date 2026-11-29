"""Original vector brush-data reuse with explicit realm palettes; no image sampling."""
from pathlib import Path
import hashlib,json
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/passage-runs-v1/materials';OUT=ROOT/'assets/room-archetypes/passage-run-kit-v1/materials'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    source=ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json';old=json.loads(source.read_text());patterns={m['name']:m for m in old['materials']}
    palettes={
      'l1-municipal-wall':('brick-wall',[(110,108,99),(136,128,107),(120,111,129),(112,128,121)],True),
      'l1-wet-floor':('stone-floor',[(91,99,96),(122,113,93),(111,101,121),(95,118,110)],False),
      'l1-rust-iron':('stone-wall',[(74,80,76),(126,89,62),(91,85,106),(86,108,97)],False),
      'l2-oxblood-wall':('brick-wall',[(101,67,57),(144,89,64),(92,85,111),(99,107,87)],True),
      'l2-silt-floor':('stone-floor',[(121,118,103),(154,131,103),(132,120,141),(126,140,115)],False)}
    SRC.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);records=[]
    for name,(pattern,cols,joints) in palettes.items():
        image=Image.new('RGB',(512,512),cols[0]);svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="rgb{cols[0]}"/>'];marks=[]
        for i,mark in enumerate(patterns[pattern]['broadAsymmetricalMarks']):
            colour=cols[1+i%3];layer=Image.new('RGBA',image.size,(0,0,0,0));d=ImageDraw.Draw(layer)
            for dx in [-512,0,512]:
                for dy in [-512,0,512]:
                    pp=[(x+dx,y+dy) for x,y in mark['points']];d.polygon(pp,fill=(*colour,round(mark['opacity']*255)))
                    svg.append('<polygon points="'+' '.join(f'{x:.6f},{y:.6f}' for x,y in pp)+'" fill="rgb'+str(colour)+'" opacity="'+str(mark['opacity'])+'"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB');layer=Image.new('RGBA',image.size,(0,0,0,0));d=ImageDraw.Draw(layer)
            for groove in mark['groundRevealingBristleGaps']:
                for dx in [-512,0,512]:
                    for dy in [-512,0,512]:
                        pp=[(x+dx,y+dy) for x,y in groove['points']];d.line(pp,fill=(*cols[0],round(groove['opacity']*255)),width=groove['widthPixels'])
                        svg.append('<path d="M'+' L'.join(f'{x:.6f},{y:.6f}' for x,y in pp)+'" fill="none" stroke="rgb'+str(cols[0])+'" stroke-opacity="'+str(groove['opacity'])+'" stroke-width="'+str(groove['widthPixels'])+'"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB');marks.append({**mark,'colour':colour})
        if joints:
            layer=Image.new('RGBA',image.size,(0,0,0,0));d=ImageDraw.Draw(layer);shadow=tuple(round(c*.63) for c in cols[0])
            for row in range(5):
                y=row*102;lines=[([(0,y),(512,y+2)],3,165)]
                for col in range(5):
                    x=(col*128+(row%2)*64)%512;lines.append(([(x,y),(x+2,min(y+102,512))],2,145))
                for pp,width,alpha in lines:
                    d.line(pp,fill=(*shadow,alpha),width=width);svg.append('<path d="M'+' L'.join(f'{x},{y}' for x,y in pp)+'" fill="none" stroke="rgb'+str(shadow)+'" stroke-opacity="'+str(alpha/255)+'" stroke-width="'+str(width)+'"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB')
        image.save(OUT/(name+'.png'));(SRC/(name+'.svg')).write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')
        records.append(dict(name=name,neutralGround=cols[0],palette=cols,vectorPatternId=pattern,marks=marks,pngSha256=sha(OUT/(name+'.png')),svgSha256=sha(SRC/(name+'.svg'))))
    record=dict(profile='original-realm-painterly-skins-v1',vectorPatternSource=dict(path=source.relative_to(ROOT).as_posix(),sha256=sha(source)),materials=records,
       note='Reuses exact authored broad asymmetric vector brush patterns with source-specific palettes; no original PNG/photo/A3 pixels are sampled. Shallow joints remain paint. Early prototype skins are retained as revisions.',photographInputs=[],imageGenInputs=[],privateInputs=[])
    (SRC/'paint-source.json').write_text(json.dumps(record,indent=2)+'\n',encoding='utf-8',newline='\n')
if __name__=='__main__':build()
