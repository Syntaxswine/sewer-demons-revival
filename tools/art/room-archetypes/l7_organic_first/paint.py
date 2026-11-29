"""Original vector brush-data reuse with explicit realm palettes; no image sampling."""
from pathlib import Path
import hashlib,json
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l7-organic-first-v1/materials';OUT=ROOT/'assets/room-archetypes/organic-rib-kit-v1/materials'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    source=ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json';old=json.loads(source.read_text());patterns={m['name']:m for m in old['materials']}
    palettes={
      'l7-surgery-floor':('stone-floor',[(223,211,190),(244,233,213),(193,187,205),(206,215,192)],False),
      'l7-grown-rib':('stone-wall',[(222,202,181),(246,228,203),(192,178,196),(211,215,184)],False),
      'l7-pale-lining':('stone-wall',[(212,187,173),(238,218,195),(185,171,190),(197,205,179)],False)}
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
        # Shallow grown-bone tile boundaries stay in paint, not added mesh relief.
        if name=='l7-surgery-floor':
            layer=Image.new('RGBA',image.size,(0,0,0,0));d=ImageDraw.Draw(layer)
            paths=[[(2,3),(145,7),(300,3),(509,2)],[(509,2),(505,189),(511,354),(509,510)],[(509,510),(319,505),(171,511),(2,510)],[(2,510),(6,324),(2,162),(2,3)]]
            for pp in paths:
                d.line(pp,fill=(135,128,143,90),width=5);svg.append('<path d="M'+' L'.join(f'{x},{y}' for x,y in pp)+'" fill="none" stroke="rgb(135,128,143)" stroke-opacity="'+str(90/255)+'" stroke-width="5"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB')
        if name=='l7-pale-lining':
            # Broad shallow fork gestures are painted, with no extra relief or biology.
            layer=Image.new('RGBA',image.size,(0,0,0,0));d=ImageDraw.Draw(layer)
            forks=[[(32,512),(35,401),(70,325),(92,244),(86,150),(119,55),(130,-10),(146,-10),(137,88),(112,164),(116,252),(93,339),(68,401),(62,512)],[(92,256),(148,203),(196,170),(235,99),(249,78),(244,109),(216,183),(163,223),(111,285)],[(448,0),(446,133),(401,205),(390,287),(416,347),(424,452),(409,512),(395,512),(401,456),(393,355),(368,285),(382,197),(421,124),(422,0)]]
            for pp in forks:
                d.polygon(pp,fill=(244,227,205,60));svg.append('<polygon points="'+' '.join(f'{x},{y}' for x,y in pp)+'" fill="rgb(244,227,205)" opacity="'+str(60/255)+'"/>')
            image=Image.alpha_composite(image.convert('RGBA'),layer).convert('RGB')
        image.save(OUT/(name+'.png'));(SRC/(name+'.svg')).write_text('\n'.join(svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')
        records.append(dict(name=name,neutralGround=cols[0],palette=cols,vectorPatternId=pattern,marks=marks,pngSha256=sha(OUT/(name+'.png')),svgSha256=sha(SRC/(name+'.svg'))))
    record=dict(profile='original-realm-painterly-skins-v1',vectorPatternSource=dict(path=source.relative_to(ROOT).as_posix(),sha256=sha(source)),materials=records,
       note='Reuses exact original broad asymmetric vector brush patterns with new pale grown-bone palettes for Surgery; no original PNG/photo/A3 pixels are sampled. Broad weathering/patches are paint; no private/photo/source-image pixels or material from another level are copied as rasters. All earlier skins remain unchanged.',photographInputs=[],imageGenInputs=[],privateInputs=[])
    (SRC/'paint-source.json').write_text(json.dumps(record,indent=2)+'\n',encoding='utf-8',newline='\n')
if __name__=='__main__':build()
