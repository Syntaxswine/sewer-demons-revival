"""Small source-binding comparison plan; never a renderer or new physical map."""
from pathlib import Path
from html import escape
import hashlib,io,json,os
from PIL import Image,ImageDraw,ImageFont
from study import ROOT,SRC,ASSET,DOC,FORM,DESIGN,PREVIOUS,encode,dump,need,ref,sha
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review_page import check_html
def rel(p):return os.path.relpath(ROOT/p,DOC).replace('\\','/')
def render(model,design,experiment,write):
    width,height=1800,1380;commands=[]
    def rect(x0,y0,x1,y1,fill,stroke='#6e776d',line=1):commands.append(dict(kind='rect',box=[x0,y0,x1,y1],fill=fill,stroke=stroke,line=line))
    def line(points,colour='#50685f',size=2):commands.append(dict(kind='line',points=points,colour=colour,size=size))
    def text(x,y,message,size=23,colour='#303b37'):commands.append(dict(kind='text',at=[x,y],text=message,size=size,colour=colour))
    def dot(x,y,fill='#936e8c'):commands.append(dict(kind='circle',box=[x-7,y-7,x+7,y+7],fill=fill,stroke=fill,line=1))
    rect(0,0,width,height,'#e8e2d4','#e8e2d4',0)
    text(34,20,'ONE EMPTY TEMPLATE / TWO DISTINCT SOURCE PLACES',35)
    text(36,72,'Independent comparison panels. These are not adjacent rooms, campaign instances or a connected world floor.',23)
    a=next(a for a in design['archetypes'] if a['archetypeId']==FORM);g=json.loads((ROOT/a['geometryRef']['path']).read_text())
    def rotate(p,q):return [(p['x'],p['y']),(-p['y'],p['x']),(-p['x'],-p['y']),(p['y'],-p['x'])][q]
    for number,(group,t) in enumerate(zip(model['sourceBindingGroups'],experiment['placements'])):
        left=30+number*900
        rect(left,128,left+840,1198,'#f5f0e5','#a4a89d')
        text(left+22,148,group['contentId'],30)
        text(left+22,196,'Original physical root: '+group['physicalLocationId'],22)
        text(left+22,232,'Same template: industrial.dry-cooling-store',21)
        q=t['quarterTurn'];tx=t['translationM'];cx,cy=left+420,500;scale=55
        gb=g['bounds'];corners=[rotate(dict(x=x,y=y),q) for x in [gb['min']['x'],gb['max']['x']] for y in [gb['min']['y'],gb['max']['y']]]
        mx=(min(x for x,y in corners)+max(x for x,y in corners))/2;my=(min(y for x,y in corners)+max(y for x,y in corners))/2
        def point(p):
            x,y=rotate(p,q);return(cx+(x-mx)*scale,cy-(y-my)*scale)
        def shape(b,fill,stroke='#7a8276'):
            pts=[point(dict(x=x,y=y)) for x in [b['min']['x'],b['max']['x']] for y in [b['min']['y'],b['max']['y']]]
            rect(min(p[0] for p in pts),min(p[1] for p in pts),max(p[0] for p in pts),max(p[1] for p in pts),fill,stroke,1)
        for s in g['supports']:shape(s['bounds'],'#d5dfcf')
        for z in a['reservedZones']:shape(z['bounds'],'#e6d9c8','#b69677')
        for b in g['blockers']:
            if b['bounds']['min']['h']<2.4 and b['bounds']['max']['h']>0:shape(b['bounds'],'#797d78','#666d65')
        for p,tag in zip(a['ports'],['A','B']):
            x,y=point(p['position']);n=rotate(dict(**p['normal']),q)
            line([(x-16*n[1],y-16*n[0]),(x+16*n[1],y+16*n[0])],'#915f77',5)
            line([(x,y),(x+29*n[0],y-29*n[1])],'#915f77',3);text(x+12,y-30,tag,24,'#704f69')
            anchor=next(r for r in a['anchors'] if r['anchorId']==p['approachAnchorId']);px,py=point(anchor['position']);dot(px,py);line([(x,y),(px,py)],'#915f77',2)
        dot(*point(next(r for r in a['anchors'] if r['anchorId']=='story.centre')['position']),fill='#496c64')
        text(left+22,714,'Q'+str(q)+'; translation '+str((tx['x'],tx['y'],tx['h']))+' m; scale 1; determinant +1',21)
        text(left+22,751,'Template floor: floor.cooling.local; assembly/native: null',20)
        y=800
        for assoc,tag in zip(group['sourceScopedAssociations'],['A','B']):
            text(left+22,y,tag+' / '+assoc['portId'],23);y+=34
            text(left+22,y,assoc['sourceExitId']+' -> '+assoc['sourceTarget'],22);y+=50
        if group['contentId']=='TheCooling':
            text(left+22,1010,'Source mechanics: conditional REST_TIME, then hp=maxhp.',21)
            text(left+22,1044,'Original automatic entry behavior retained as data only.',21)
        else:
            text(left+22,1010,'Source mechanics: original goodfind fetch, 7..12 coins.',21)
            text(left+22,1044,'fresh:true; one-shot flag. Not automatic room-entry loot.',21)
        text(left+22,1102,'Green: finite support. Brown: empty original reserves.',20)
        text(left+22,1135,'Purple: outer seams / inward pads. Exteriors unbound.',20)
    text(36,1230,'Template lane: 1.0 x 2.4 m. Ordinary body: 1.75 m / r0.25 m. Same exact query, mesh, buffers, skins and ports.',23)
    text(36,1272,'Opposite openings and metre dimensions are authored interpretation. Shared-front alternative and cask/aisle fit remain open.',22)
    text(36,1312,'0 new geometry/material/query bytes. Local names are provenance, not source permission. No stock, source execution or native authority.',21)
    image=Image.new('RGB',(width,height));draw=ImageDraw.Draw(image)
    fontfile=Path('C:/Windows/Fonts/arial.ttf')
    def font(size):return ImageFont.truetype(str(fontfile),size)
    svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">']
    for c in commands:
        if c['kind']=='rect':
            draw.rectangle(c['box'],fill=c['fill'],outline=c['stroke'],width=c['line']);x,y,x1,y1=c['box'];svg.append(f'<rect x="{x}" y="{y}" width="{x1-x}" height="{y1-y}" fill="{c["fill"]}" stroke="{c["stroke"]}" stroke-width="{c["line"]}"/>')
        elif c['kind']=='circle':
            draw.ellipse(c['box'],fill=c['fill'],outline=c['stroke'],width=1);x,y,x1,y1=c['box'];svg.append(f'<ellipse cx="{(x+x1)/2}" cy="{(y+y1)/2}" rx="{(x1-x)/2}" ry="{(y1-y)/2}" fill="{c["fill"]}"/>')
        elif c['kind']=='line':
            draw.line(c['points'],fill=c['colour'],width=c['size']);svg.append('<polyline points="'+' '.join(str(x)+','+str(y) for x,y in c['points'])+'" fill="none" stroke="'+c['colour']+'" stroke-width="'+str(c['size'])+'"/>')
        else:
            draw.text(c['at'],c['text'],font=font(c['size']),fill=c['colour']);x,y=c['at'];svg.append(f'<text x="{x}" y="{y+c["size"]}" font-family="Arial,sans-serif" font-size="{c["size"]}" fill="{c["colour"]}">{escape(c["text"])}</text>')
    svg.append('</svg>');buffer=io.BytesIO();image.save(buffer,format='PNG',compress_level=9)
    outputs={DOC/'binding-comparison.png':buffer.getvalue(),DOC/'binding-comparison.svg':('\n'.join(svg)+'\n').encode()}
    provenance=dict(profile='artist-binding-comparison-plan-v1',generator=ref('tools/art/room-archetypes/tallow_template/presentation.py'),query=a['geometryRef'],design=ref(DESIGN),pixelDimensions=[width,height],font=dict(name='Arial',sha256=sha(fontfile.read_bytes())),drawingPolicy='Same commands for PNG/SVG. Mesh-backed existing support/blocker sidecar projection; no new native geometry/render. Independent panels are not a world arrangement.',sourceContentIds=experiment['sourceRootIds'])
    outputs[DOC/'diagram-provenance.json']=encode(provenance)
    def link(p,label):return '<a href="'+escape(rel(p),quote=True)+'">'+escape(label)+'</a>'
    page=['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One empty template / Cooling and TallowStore</title>',
    '<style>body{max-width:1500px;margin:auto;padding:24px;background:#e9e3d6;color:#303b37;font:19px/1.55 system-ui,sans-serif}h1,h2{line-height:1.2}img{max-width:100%;height:auto}pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:16px;background:#f4efe5;font:16px/1.5 ui-monospace,monospace}article{margin:36px 0;padding:22px;background:#f5f0e5}a{color:#485f61}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:25px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #b6baad;padding:10px;text-align:left}summary{cursor:pointer}@media print{body{font-size:11pt}article{break-before:page}details>*{display:block}}</style>',
    '<h1>One empty template, two source places</h1><p><strong>Artist authoring prototype — pending Architect review.</strong> Sixteen geometry templates now have seventeen distinct source-root bindings. Cooling and TallowStore share the unchanged empty industrial shell; their original identities, exits and effects stay separate.</p>',
    '<p>The opposite-aperture layout and all metres are authored interpretation. A shared-front alternative remains unmeasured. Casks, aisles, stock, labels, coin, cast and effects are unbuilt; no after-contents, exterior, source-entry, native or performance claim follows.</p>',
    '<figure>'+link('docs/art/room-archetypes/tallow-template-v1/binding-comparison.png','Open full-resolution plan')+'<img src="binding-comparison.png" alt="Two independent empty-template panels with source-scoped exits, finite pads and distinct evidence contexts"><figcaption>Source-binding comparison plan. The panels do not establish adjacency or a shared floor.</figcaption></figure>',
    '<p>'+link(DESIGN,'Raw v13 design')+' · '+link('art-source/room-archetypes/tallow-template-v1/metadata-diff.json','Complete metadata diff')+' · '+link('assets/room-archetypes/tallow-template-v1/public-query-check.json','Provisional public query evidence')+' · '+link('assets/room-archetypes/tallow-template-v1/costs.json','Costs')+'</p>',
    '<p>The committed design remains authored-candidate/null. The committed query report is explicitly a detached precommit test-only probe. The portable fixed-commit wrapper adds the separate actual-producer proof, with only authoringCommit normalized.</p>','<div class="grid">']
    for group in model['sourceBindingGroups']:
        art=group['source']['art'];page+=['<article><h2>'+escape(group['contentId'])+'</h2><p>Independent physical/source root: '+escape(group['physicalLocationId'])+'. Original art is a source reference, not the empty prototype or a contents-fit claim.</p>',
        '<a href="'+rel(art['image']['path'])+'"><img src="'+rel(art['image']['path'])+'" alt="'+escape(group['contentId'])+' selected original illustration"></a>',
        '<h3>Source-specific associations</h3><table><tr><th>Original exit</th><th>Original target</th><th>Template port</th></tr>']
        for m in group['sourceScopedAssociations']:page.append('<tr><td>'+escape(m['sourceExitId'])+'</td><td>'+escape(m['sourceTarget'])+'</td><td>'+escape(m['portId'])+'</td></tr>')
        page+=['</table><p>'+('Automatic conditional REST_TIME followed by hp=maxhp remains original unexecuted entry data.' if group['contentId']=='TheCooling' else 'The original CORE encounter goodfind fetch has 7..12 coins, fresh:true and tallowStoreLooted. It is not automatic room-entry collection. Original conditional prose remains exact.')+'</p>',
        '<details><summary>Complete original passage and source conditions</summary><pre>'+escape(group['source']['fullOriginalText'])+'</pre><pre>'+escape(json.dumps(group['source']['outgoing'],indent=2))+'</pre></details></article>']
    page+=['</div><h2>Unchanged donor geometry</h2><figure><a href="'+rel('docs/art/room-archetypes/l8-industrial-first-v1/views/cooling-front.png')+'"><img src="'+rel('docs/art/room-archetypes/l8-industrial-first-v1/views/cooling-front.png')+'" alt="Original accepted Cooling empty-shell export, unchanged"></a><figcaption>Original Cooling donor export, byte-identical. This is not a newly rendered TallowStore.</figcaption></figure>',
    '<details><summary>Source/CORE, raw identities, mechanics and local evidence</summary><p>'+link('art-source/room-archetypes/tallow-template-v1/source-binding-evidence.json','Full source-binding evidence')+' · '+link('art-source/room-archetypes/tallow-template-v1/experiment.json','Independent comparison transforms and explicit limits')+' · '+link('art-source/room-archetypes/tallow-template-v1/frozen-inputs.json','753 frozen paths')+' · '+link('docs/art/room-archetypes/tallow-template-v1/checks.json','Checks and refusals')+'</p></details>',
    '<p>Donor port/floor/construction names, historical limits and glTF sourceContentId extras remain provenance. They do not grant new place identity, a target, automatic source behavior, contents or floor authority.</p></html>']
    outputs[DOC/'index.html']=('\n'.join(page)+'\n').encode()
    for p,b in outputs.items():
        if write:p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
        else:need(p.read_bytes()==b,'PRESENTATION_BYTE_DRIFT '+str(p.relative_to(ROOT)))
    # checks.json is the next output, so allow that one known target before first write.
    future=DOC/'checks.json';temporary=write and not future.exists()
    if temporary:dump(future,{})
    links=check_html(DOC/'index.html',ROOT)
    return dict(links=links)
