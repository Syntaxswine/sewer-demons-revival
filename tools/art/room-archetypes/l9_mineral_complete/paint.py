"""Original broad canary-neutral skin and Hall-only phase skins for fixed old UVs."""
from pathlib import Path
import hashlib,json
import numpy as np
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[4];SRC=ROOT/'art-source/room-archetypes/l9-mineral-complete-v1/materials';OUT=ROOT/'assets/room-archetypes/mineral-grown-complete-v1/materials'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    source=ROOT/'art-source/room-archetypes/l3-measured-v1/materials/paint-source.json';pattern=next(m for m in json.loads(source.read_text(encoding='utf-8'))['materials'] if m['name']=='stone-floor');cols=[(194,172,81),(233,203,99),(146,141,155),(165,177,121)];SRC.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);im=Image.new('RGB',(512,512),cols[0]);body=[f'<rect width="512" height="512" fill="rgb{cols[0]}"/>'];marks=[]
    for i,mark in enumerate(pattern['broadAsymmetricalMarks']):
        colour=cols[1+i%3];layer=Image.new('RGBA',im.size,(0,0,0,0));draw=ImageDraw.Draw(layer)
        for dx in [-512,0,512]:
            for dy in [-512,0,512]:
                ps=[(x+dx,y+dy) for x,y in mark['points']];draw.polygon(ps,fill=(*colour,round(mark['opacity']*255)));body.append('<polygon points="'+' '.join(f'{x:.6f},{y:.6f}' for x,y in ps)+'" fill="rgb'+str(colour)+'" opacity="'+str(mark['opacity'])+'"/>')
        im=Image.alpha_composite(im.convert('RGBA'),layer).convert('RGB');layer=Image.new('RGBA',im.size,(0,0,0,0));draw=ImageDraw.Draw(layer)
        for gap in mark['groundRevealingBristleGaps']:
            for dx in [-512,0,512]:
                for dy in [-512,0,512]:
                    ps=[(x+dx,y+dy) for x,y in gap['points']];draw.line(ps,fill=(*cols[0],round(gap['opacity']*255)),width=gap['widthPixels']);body.append('<polyline points="'+' '.join(f'{x:.6f},{y:.6f}' for x,y in ps)+'" fill="none" stroke="rgb'+str(cols[0])+'" stroke-opacity="'+str(gap['opacity'])+'" stroke-width="'+str(gap['widthPixels'])+'"/>')
        im=Image.alpha_composite(im.convert('RGBA'),layer).convert('RGB');marks.append({**mark,'colour':colour})
    master=np.array(im);yy,xx=np.mgrid[0:512,0:512];uv=np.stack([(xx+.5)/512,(yy+.5)/512],axis=-1);phases=[('l9-hall-grown-master',[[1,0],[0,1]],[0,0]),('l9-hall-threshold-front',[[1,0],[0,1]],[.25,-.0625]),('l9-hall-threshold-back',[[-1,0],[0,-1]],[.75,2.0625]),('l9-hall-threshold-hoard',[[0,-1],[1,0]],[1.0625,.75])];records=[]
    for name,matrix,offset in phases:
        A=np.array(matrix);b=np.array(offset);coords=uv@A.T+b;pixels=master[np.floor((coords[:,:,1]%1)*512).astype(int)%512,np.floor((coords[:,:,0]%1)*512).astype(int)%512];Image.fromarray(pixels).save(OUT/(name+'.png'));inv=np.linalg.inv(A);t=-inv@b*512;matrix_svg=f'matrix({inv[0,0]} {inv[1,0]} {inv[0,1]} {inv[1,1]} {t[0]} {t[1]})';svg=['<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" overflow="hidden"><defs><clipPath id="tile"><rect width="512" height="512"/></clipPath><g id="master" clip-path="url(#tile)">',*body,'</g></defs><g transform="'+matrix_svg+'">']
        for dx in [-512,0,512,1024]:
            for dy in [-512,0,512,1024]:svg.append(f'<use href="#master" transform="translate({dx} {dy})"/>')
        svg+=['</g></svg>'];(SRC/(name+'.svg')).write_text('\n'.join(svg)+'\n',encoding='utf-8',newline='\n');records.append(dict(name=name,masterCoordinateFromFixedUv=dict(matrix=matrix,offset=offset),newHallOnlyMaterial=True,geometryAndAccessorUvUnchanged=True,pngSha256=sha(OUT/(name+'.png')),svgSha256=sha(SRC/(name+'.svg'))))
    result=dict(profile='original-continuous-grown-hall-skins-v1',paletteRgb=cols,vectorPatternSource=dict(path=source.relative_to(ROOT).as_posix(),sha256=sha(source)),broadAsymmetricalMarks=marks,materials=records,worldProjectionOnUniqueGrowth='u=(native.x+2.4)/4.8+.4*native.h/5.2; v=native.y/4.8+.9*native.h/5.2',phasePolicy='New Hall-only skins are regenerated from the original in-memory vector master at pixel centres. Shared POSITION/NORMAL/UV/index bytes remain exact. These are material-coordinate rotations/offsets, not geometry scaling/mirroring or edits to old skins.',rasterRule='512px nearest periodic master lookup; SVG wrappers retain editable original vector paint. Human tiling/filtering/render conformance open.',photographInputs=[],imageGenInputs=[],privateInputs=[],savedRasterInputs=[]);(SRC/'paint-source.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8',newline='\n')
if __name__=='__main__':build()
