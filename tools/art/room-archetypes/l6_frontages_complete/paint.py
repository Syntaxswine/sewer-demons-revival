"""Original vector brush-data reuse with explicit realm palettes; no image sampling."""
from pathlib import Path
import hashlib,json
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l6-frontages-complete-v1/materials';OUT=ROOT/'assets/room-archetypes/frontage-canopy-complete-v1/materials'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    source=ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json';old=json.loads(source.read_text());patterns={m['name']:m for m in old['materials']}
    palettes={
      'laf-customer-pad':('stone-floor',[(111,91,72),(153,119,81),(120,106,136),(113,128,96)],False),
      'laf-warm-timber':('stone-wall',[(112,64,45),(164,106,60),(120,90,133),(111,123,82)],False),
      'laf-worn-canvas':('stone-wall',[(117,48,43),(159,96,54),(119,79,130),(117,124,83)],False),
      'laf-counter-wood':('stone-floor',[(129,78,49),(185,130,77),(130,102,145),(132,137,93)],False)}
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
        # Long grain remains paint; no shutter slats on the open counter.
        if name in ['laf-customer-pad','laf-warm-timber','laf-counter-wood']:
            layer=Image.new('RGBA',image.size,(0,0,0,0));d=ImageDraw.Draw(layer);shadow=tuple(round(c*.5) for c in cols[0])
            for i,v in enumerate([35,107,181,267,339,425,493]):
                start=(i*73)%160;pp=[(start,v),(250,v+4),(512,v-3)] if name=='laf-counter-wood' else [(v,start),(v+4,250),(v-3,512)]
                d.line(pp,fill=(*shadow,85),width=2)
                svg.append('<path d="M'+' L'.join(f'{x},{y}' for x,y in pp)+'" fill="none" stroke="rgb'+str(shadow)+'" stroke-opacity="'+str(85/255)+'" stroke-width="2"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB')
        image.save(OUT/(name+'.png'));(SRC/(name+'.svg')).write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')
        records.append(dict(name=name,neutralGround=cols[0],palette=cols,vectorPatternId=pattern,marks=marks,pngSha256=sha(OUT/(name+'.png')),svgSha256=sha(SRC/(name+'.svg'))))
    record=dict(profile='original-realm-painterly-skins-v1',vectorPatternSource=dict(path=source.relative_to(ROOT).as_posix(),sha256=sha(source)),materials=records,
       note='Reuses exact authored broad asymmetric vector brush patterns with source-specific palettes; no original PNG/photo/A3 pixels are sampled. Broad weathering/patches are paint; no private/photo/source-image pixels or material from another level are copied as rasters. All earlier skins remain unchanged.',photographInputs=[],imageGenInputs=[],privateInputs=[])
    (SRC/'paint-source.json').write_text(json.dumps(record,indent=2)+'\n',encoding='utf-8',newline='\n')
if __name__=='__main__':build()
