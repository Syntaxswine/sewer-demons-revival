"""Offline evidence drawn from actual glTF buffers; never an ImageGen substitute."""
from pathlib import Path
import importlib.util,json,os,sys,textwrap
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from build import ROOT,SRC,LIB,CFG,dump,sha,rotation,vec
from handoff import read,rotate
from check import scene,old,transformed_box

DOC=ROOT/'docs/art/room-archetypes/l3-measured-v1';VIEW=DOC/'views'
service=ROOT/'tools/art/room-archetypes/service_cells';sys.path.append(str(service))
spec=importlib.util.spec_from_file_location('accepted_artist_cpu_review_renderer',service/'review.py')
renderer=importlib.util.module_from_spec(spec);spec.loader.exec_module(renderer)

def read_actual(path):
    if path.parent==LIB:return fixture_scene()
    if path.parent.name!='dry-masonry-vaulted-bay-v1':return scene.read_scene(path)
    doc=read(path);meshes=old.read_gltf(path)
    for n in doc['nodes']:
        if 'mesh' in n:meshes[n['name']]['materialIndex']=doc['meshes'][n['mesh']]['primitives'][0]['material']
    return doc,meshes

def fixture_scene():
    arr=read(LIB/'authoring-arrangement.json');doc=dict(images=[],textures=[],materials=[]);all_meshes={}
    for inst in arr['instances']:
        out=ROOT/'assets/room-archetypes'/inst['instanceId'];d,meshes=read_actual(out/'production.gltf');i0=len(doc['images']);t0=len(doc['textures']);m0=len(doc['materials'])
        doc['images'] += [dict(uri=os.path.relpath((out/im['uri']).resolve(),LIB).replace('\\','/')) for im in d['images']]
        doc['textures'] += [dict(source=t['source']+i0) for t in d['textures']]
        for mat in d['materials']:
            pbr=mat['pbrMetallicRoughness'];doc['materials'].append(dict(pbrMetallicRoughness={**pbr,'baseColorTexture':{'index':pbr['baseColorTexture']['index']+t0}}))
        r=rotation(inst['quarterTurns']);t=vec(inst['translation'])
        for name,m in meshes.items():all_meshes[inst['instanceId']+'::'+name]={**m,'vertices':m['vertices']@r.T+t,'normals':m['normals']@r.T,'materialIndex':m['materialIndex']+m0}
    return doc,all_meshes

renderer.read_scene=read_actual
def font(n):return ImageFont.load_default(size=n)
def caption(im,title,note,path):
    sheet=Image.new('RGB',(im.width,im.height+142),(26,31,31));sheet.paste(im,(0,142));d=ImageDraw.Draw(sheet)
    d.text((24,17),title,font=font(28),fill=(235,222,193))
    for i,line in enumerate(textwrap.wrap(note,112)):d.text((25,62+i*25),line,font=font(18),fill=(178,199,189))
    sheet.save(path)

def plan():
    arr=read(LIB/'authoring-arrangement.json');w,h=1600,1060;im=Image.new('RGB',(w,h),(238,231,210));d=ImageDraw.Draw(im);ink=(40,51,48);s=64;ox,oy=430,500
    def xy(x,y):return ox+x*s,oy-y*s
    def rect(b):return [*xy(b['min']['x'],b['max']['y']),*xy(b['max']['x'],b['min']['y'])]
    d.text((28,23),'L3 / MEASURED EMPTY AUTHORING FIXTURE',font=font(34),fill=ink)
    d.text((29,77),'Native metres. Three internal mates / full 1m x 2.4m lane. All external endpoints remain unbound.',font=font(22),fill=ink)
    for x in range(-6,18):d.line([xy(x,-3.2),xy(x,3.2)],fill=(219,211,191));d.text(xy(x,-3.5),str(x),font=font(14),fill=(112,112,96))
    for y in range(-3,4):d.line([xy(-6,y),xy(17,y)],fill=(219,211,191))
    for inst in arr['instances']:
        out=ROOT/'assets/room-archetypes'/inst['instanceId'];g=read(out/'geometry.json')
        a=read(out/'archetype.json') if (out/'archetype.json').exists() else read(ROOT/'assets/room-archetypes/catalogue-v2.json')['archetypes'][0]
        q,t=inst['quarterTurns'],inst['translation'];b=transformed_box(g['bounds'],q,t);d.rectangle(rect(b),outline=(150,146,129),width=1)
        for sup in g['supports']:d.rectangle(rect(transformed_box(sup['bounds'],q,t)),fill=(208,215,180),outline=(129,144,110),width=1)
        for blocker in g['blockers']:
            if blocker['bounds']['min']['h']<1.75:d.rectangle(rect(transformed_box(blocker['bounds'],q,t)),fill=(101,99,83))
        for z in a['reservedZones']:d.rectangle(rect(transformed_box(z['bounds'],q,t)),outline=(171,123,64),width=3)
        for port in a['ports']:
            pos=rotate(port['position'],q,t);n=rotate(dict(**port['normal'],h=0),q);x,y=pos['x'],pos['y'];tx,ty=-n['y']*.7,n['x']*.7
            d.line([xy(x-tx,y-ty),xy(x+tx,y+ty)],fill=(177,79,54),width=5)
            anchor=next(v for v in a['anchors'] if v['anchorId']==port['approachAnchorId']);p=rotate(anchor['position'],q,t)
            d.rectangle([*xy(p['x']-.5,p['y']+.5),*xy(p['x']+.5,p['y']-.5)],outline=(38,108,81),width=3)
        p=rotate(dict(x=0,y=0,h=0),q,t);d.text((xy(p['x'],2.9)[0]-55,xy(p['x'],2.9)[1]),inst['contentId'],font=font(18),fill=ink)
    d.text((28,155),'External GreatSink and Corkscrew: no supplied geometry or standing route.',font=font(20),fill=ink)
    d.text((28,190),'Low fall is below standing clearance in BOTH source states; original gates/corruption remain intact.',font=font(20),fill=(125,75,56))
    d.text((28,745),'Green = actual finite flat triangles. Dark = body-height mesh-backed blockers. Ochre = EMPTY reserved volumes.',font=font(21),fill=ink)
    d.text((28,790),'Red line = outer collar mating plane. Green square = inward full-width standing pad, not the seam.',font=font(21),fill=ink)
    d.text((28,835),'Drain: support only x10.5..12 / y-1.5..1.0. Beyond it is unbuilt stagnant volume; the far wall is closed.',font=font(21),fill=ink)
    d.text((28,880),'Return-side Cistern aperture centre x11.35: +0.10m approved refinement. External endpoint / Crawl inlet unbound.',font=font(20),fill=ink)
    d.text((28,925),'Evidence floor h0 is shared only for this authoring fixture. Local floors stay named; assembly/native mappings are null.',font=font(20),fill=ink)
    d.text((28,980),'No story triggers, source actions, water physics, actors, items, campaign placement or installed SDK motion are supplied.',font=font(20),fill=ink)
    im.save(VIEW/'fixture-plan.png')

def build():
    VIEW.mkdir(parents=True,exist_ok=True);records=[]
    cameras=[
      (CFG['profiles'][0],[0,-1.6,1.6],[0,1.9,1.2],[7,-8,7],[0,0,1.2],lambda m:m.startswith(('roof.','gable.south.','wall.east.','header.east.'))),
      (CFG['profiles'][1],[.9,0,1.6],[-1.,0,2.6],[6,-5,7],[0,0,2.1],lambda m:m.startswith(('roof.','gable.return.','wall.south.'))),
      (CFG['profiles'][2],[.9,.5,1.6],[4.5,0,1.1],[-4,-7,5],[2.6,0,1.1],lambda m:m.startswith(('roof.','gable.lime-far.','wall.south.','header.south.')))]
    for p,eye,target,ceye,ctarget,hide in cameras:
        prefix={'TheChokedArch':'choke','TheCounterweight':'counter','TheDeadLetterDrain':'drain'}[p['contentId']]
        im,_=renderer.render(p,eye,target);caption(im,p['contentId']+' / EMPTY MEASURED INTERIOR',
            'Actual exported glTF. Eye1.60m / FOV70deg. Artist offline evidence; no game renderer or SDK claim.',VIEW/(prefix+'-interior.png'))
        im,removed=renderer.render(p,ceye,ctarget,hidden=hide,ortho=8.5 if prefix!='counter' else 7.5)
        caption(im,p['contentId']+' / ACTUAL-EXPORT CUTAWAY',
            'Only the recorded mesh IDs are hidden in this review view. All production geometry and finite supports remain intact.',VIEW/(prefix+'-cutaway.png'))
        records.append(dict(contentId=p['contentId'],profileId=p['profileId'],gltfSha256=sha(ROOT/'assets/room-archetypes'/p['profileId']/'production.gltf'),
            interiorCamera=dict(eyeNative=eye,targetNative=target,eyeAboveFloorM=1.6,verticalFovDegrees=70.,supportedBodyCentre=True),
            cutawayCamera=dict(eyeNative=ceye,targetNative=ctarget,orthographicHeightM=8.5 if prefix!='counter' else 7.5,standingPoseProved=False),cutawayHiddenMeshIds=removed,
            views=[dict(path=(VIEW/(prefix+'-'+suffix+'.png')).relative_to(ROOT).as_posix(),sha256=sha(VIEW/(prefix+'-'+suffix+'.png'))) for suffix in ['interior','cutaway']]))
    # A fine actual corner view from supported drain footing. No prop or point relocation.
    p=CFG['profiles'][2];eye=[.9,.45,1.6];target=[.85,-1.5,1.35]
    im,_=renderer.render(p,eye,target);caption(im,'DEAD LETTER / RETURN-SIDE CORNER + CISTERN SEAM',
        'Supported interior eye. The small real jamb remains between front return and side aperture; outside support stays unbuilt.',VIEW/'drain-corner.png')
    virtual=dict(profileId='l3-measured-v1',levelId='L3');eye=[5.2,-19,16];target=[5.2,0,1.1]
    def hide(mid):
        pid,name=mid.split('::',1)
        return name.startswith('roof.') or (pid=='choked-arch-approach-v1' and name.startswith('gable.south.')) or (pid=='counterweight-side-room-v1' and name.startswith('wall.south.')) or (pid=='dead-letter-drain-v1' and name.startswith(('wall.south.','header.south.')))
    im,removed=renderer.render(virtual,eye,target,hidden=hide,ortho=17.5)
    caption(im,'L3 / FOUR ACTUAL EXPORTS, THREE BUTTED COLLARS',
        'New empty profiles + unchanged LimeVault, proper rigid poses. Free review camera; recorded cutaway hides only. Not a campaign map.',VIEW/'fixture-cutaway.png')
    plan()
    tiles=Image.new('RGB',(1024,1130),(26,31,31));d=ImageDraw.Draw(tiles)
    for i,n in enumerate(['brick-wall','stone-wall','mud-floor','stone-floor']):
        x,y=(i%2)*512,70+(i//2)*530;tiles.paste(Image.open(LIB/'materials'/(n+'.png')),(x,y));d.text((x+12,y+478),n,font=font(22),fill=(235,222,193))
    d.text((22,20),'ORIGINAL PAINT / BROAD ASYMMETRICAL NEUTRAL PATCHES',font=font(25),fill=(235,222,193));tiles.save(VIEW/'paint-contact.png')
    dump(DOC/'view-provenance.json',dict(schemaVersion=1,profile='artist-l3-actual-export-views-v1',profiles=records,
        corner=dict(eyeNative=[.9,.45,1.6],targetNative=[.85,-1.5,1.35],verticalFovDegrees=70.,supportedBodyCentre=True),
        fixture=dict(camera=dict(eyeNative=eye,targetNative=target,orthographicHeightM=17.5,standingPoseProved=False),cutawayHiddenMeshIds=removed,
            arrangementSha256=sha(LIB/'authoring-arrangement.json')),
        renderer=dict(path='tools/art/room-archetypes/service_cells/review.py',sha256=sha(service/'review.py'),scope='Frozen accepted offline CPU rasterizer; own adapter reads actual new and original Lime buffers, proper poses once'),
        views=[dict(path=x.relative_to(ROOT).as_posix(),sha256=sha(x)) for x in sorted(VIEW.glob('*.png'))],
        limits=['No native renderer/camera/input/SDK/performance claim. Perspective and cutaway are separate.',
                'Black unmeshed drain volume is not a rendered water surface or a floor. Only source interpretation is reserved.',
                'Skins are original procedural paint. No private pictures/crops, A3 pixels or new ImageGen inputs.']))
    print(json.dumps(dict(actualExportViews=8,measuredPlan=1,paintContact=1,allViewFiles=len(list(VIEW.glob('*.png'))),noGameRenderer=True)))

if __name__=='__main__':build()
