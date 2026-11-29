"""Source-to-component planning pictures, never native room/support diagrams."""
from pathlib import Path
from html import escape
import io,json,os,textwrap
from PIL import Image,ImageDraw,ImageFont
from study import ROOT,SRC,ASSET,DOC,IDS,ref,encode,need,sha
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review_page import check_html
def rel(p):return os.path.relpath(ROOT/p,DOC).replace('\\','/')
def render(model,write):
    output={};plans=[]
    for c in model['comparisons']:
        W,H=1800,1250;cmd=[]
        def rect(a,b,x,y,fill='#f4efe4',stroke='#9caa9c',width=1):cmd.append(dict(kind='rect',box=[a,b,x,y],fill=fill,stroke=stroke,width=width))
        def line(points,colour='#627a70',width=3):cmd.append(dict(kind='line',points=points,colour=colour,width=width))
        def text(x,y,value,size=24,colour='#303b37'):cmd.append(dict(kind='text',at=[x,y],text=value,size=size,colour=colour))
        def para(x,y,value,chars=53,size=23):
            lines=textwrap.wrap(value,width=chars,break_long_words=False)
            for i,t in enumerate(lines):text(x,y+i*31,t,size)
            return y+len(lines)*31+15
        rect(0,0,W,H,'#e8e2d4','#e8e2d4',0);text(34,20,c['contentId']+' / '+c['decision'].upper(),34)
        text(36,74,'SOURCE-TO-COMPONENT PROPOSAL / actual donor costs, unbuilt configuration and capabilities',23)
        rect(28,128,867,1152);rect(922,128,1772,1152)
        text(52,151,'Original source / accepted picture',27)
        y=para(52,206,c['sourceFit'],57)
        text(52,y+12,'Exact source witnesses',25);y+=58
        for witness in c['sourceWitnesses'][:2]:y=para(52,y,'"'+witness+'"',57,22)
        text(52,y+12,'Original directed source identities',25);y+=60
        for e in c['source']['outgoing']:
            text(52,y,e['exitId'],22);text(52,y+31,'-> '+str(e['targetPassageId']),23);y+=84
        if c['contentId']=='ThePumpRoom':mechanic='Conditional REST_TIME, then hp=maxhp: original automatic entry data. FAR Backflow is separate from the Confluence return.'
        elif c['contentId']=='TheFortuneTeller':mechanic='Keep setup.isDim / fortuneClue branches, automatic clue setting and optional head/pig4 corruption. All effects stay unexecuted.'
        elif c['contentId']=='TheSulphurHoard':mechanic='CORE goodfind fetch:8..13 coins; fresh field absent. Original flags/eligibility/reset/action stay data, not automatic entry.'
        elif c['contentId']=='TheWarmSilt':mechanic='Same-place optional lie-down -> torso/filth28. Initial depression remains empty; no ordinary safe-rest substitution.'
        else:mechanic='Four source directions and Larder SIDE-BAY are retained. Repeated overhead light/grit mouths are not new routes.'
        para(52,min(1020,y+12),mechanic,58,22)
        text(947,151,'Preferred: '+c['preferredDonor'],25)
        y=para(947,205,c['options'][0]['reuse'],58)
        total=c['componentMeasurements']['total']
        text(947,y+8,'Measured existing component references',25);y+=56
        for m in c['componentMeasurements']['modules']:
            text(947,y,m['moduleId'],23);y+=32
            size=m['decodedFixedSizeM'];text(947,y,'Fixed local size '+str(tuple(round(size[k],4) for k in ['x','y','h']))+' m',21);y+=40
        if not c['componentMeasurements']['modules']:text(947,y,'No usable current support/capability component selected.',22);y+=42
        text(947,y,'Selected accessor bytes: '+format(total['selectedAccessorStorageBytes'],','),22);y+=32
        text(947,y,'Complete backing buffers charged: '+format(total['completeReachableBackingBufferBytes'],','),22);y+=32
        text(947,y,'Outside selected accessors: '+format(total['backingBytesOutsideSelectedAccessors'],','),22)
        top=max(y+65,590)
        if c['proposedMeasure']:
            p=c['proposedMeasure'];text(947,top,'NEW HYPOTHESIS / NO SUPPORT OR HEADROOM PROOF',22);top+=52
            x0,y0,x1,y1=1110,top,1640,min(top+260,1000)
            rect(x0,y0,x1,y1,'#f4efe4','#8b7187',2)
            if c['contentId']!='TheFortuneTeller':line([(x0+(x1-x0)*.5,y0-15),(x0+(x1-x0)*.5,y0+15)],'#8b7187',4)
            line([(x0+(x1-x0)*.5,y1-15),(x0+(x1-x0)*.5,y1+15)],'#8b7187',4)
            if c['contentId']=='TheFortuneTeller':
                text(x0+45,y0+80,'Heavy enclosure + public flap',21)
                text(x0+35,y0+118,'Both source directions; exterior unbound',20)
            elif c['contentId']=='ThePumpRoom':
                text(x0+32,y0+52,'FAR Backflow region',21);text(x0+32,y0+112,'Empty machine/plinth reserve',21);text(x0+32,y0+175,'Confluence return region',21)
            else:
                text(x0+28,y0+52,'Court region / angles unmeasured',21);text(x0+28,y0+112,'Empty growth/shard reserves',21);text(x0+28,y0+175,'YellowHall return region',21)
            text(947,min(1054,y1+20),'Proposed footprint '+str(p['widthM'])+' x '+str(p['lengthM'])+' m; future encoded bytes: null',21)
            text(947,1100,'Unscaled source-region schematic; no floor, lane or path proof.',21)
        else:
            text(947,top,'PROTECTED CAPABILITY NO-FIT',26);top+=60
            if c['contentId']=='TheCulvertRun':
                para(947,top,'Measured Gallery lane:1.90m. Fixed ordinary body:1.75m/r0.25. Source requires stooping; source roof height and future low-body contract remain unknown.',58)
                para(947,top+180,'No raised roof, body shrink, automatic crouch or side-bay bypass.',58)
            else:
                para(947,top,'Current donor floors are rigid. Source silt yields under the boot and holds a body-length depression. Any firm margin/soft-volume evidence remains unknown.',58)
                para(947,top+180,'No hard floor over the silt, ordinary rest, grate lock or invented water/support.',58)
        text(36,1191,'PROPOSAL ONLY: no new geometry/material/query/binding, no items/cast/effects, no source entry or native/CPU/FPS claim.',22)
        image=Image.new('RGB',(W,H));draw=ImageDraw.Draw(image);fontfile=Path('C:/Windows/Fonts/arial.ttf')
        svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">']
        for p in cmd:
            if p['kind']=='rect':
                draw.rectangle(p['box'],fill=p['fill'],outline=p['stroke'],width=p['width']);x,y,x1,y1=p['box'];svg.append(f'<rect x="{x}" y="{y}" width="{x1-x}" height="{y1-y}" fill="{p["fill"]}" stroke="{p["stroke"]}" stroke-width="{p["width"]}"/>')
            elif p['kind']=='line':
                draw.line(p['points'],fill=p['colour'],width=p['width']);svg.append('<polyline points="'+' '.join(str(x)+','+str(y) for x,y in p['points'])+'" fill="none" stroke="'+p['colour']+'" stroke-width="'+str(p['width'])+'"/>')
            else:
                draw.text(p['at'],p['text'],font=ImageFont.truetype(str(fontfile),p['size']),fill=p['colour']);x,y=p['at'];svg.append(f'<text x="{x}" y="{y+p["size"]}" font-family="Arial,sans-serif" font-size="{p["size"]}" fill="{p["colour"]}">{escape(p["text"])}</text>')
        svg.append('</svg>');buffer=io.BytesIO();image.save(buffer,format='PNG',compress_level=9)
        png=DOC/'plans'/(c['contentId']+'.png');sv=png.with_suffix('.svg')
        output[png]=buffer.getvalue();output[sv]=('\n'.join(svg)+'\n').encode();plans.append(dict(contentId=c['contentId'],png=dict(path=png.relative_to(ROOT).as_posix(),sha256=sha(output[png])),svg=dict(path=sv.relative_to(ROOT).as_posix(),sha256=sha(output[sv]))))
    provenance=dict(profile='artist-proposal-comparison-pictures-v1',generator=ref('tools/art/room-archetypes/reuse_complete/presentation.py'),choices=ref('art-source/room-archetypes/reuse-complete-v1/choices.json'),font=dict(name='Arial',sha256=sha(Path('C:/Windows/Fonts/arial.ttf').read_bytes())),plans=plans,limits='Source/component comparison pictures, not native mesh exports, support/headroom certificates or source maps.')
    output[DOC/'diagram-provenance.json']=encode(provenance)
    def link(path,label):return '<a href="'+rel(path)+'">'+escape(label)+'</a>'
    page=['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Six complete source-fit comparisons</title>',
    '<style>body{max-width:1500px;margin:auto;padding:26px;background:#e8e2d4;color:#303b37;font:19px/1.55 system-ui,sans-serif}h1,h2{line-height:1.2}img{display:block;max-width:100%;height:auto}a{color:#4e6866}article{padding:22px;margin:30px 0;background:#f5f0e6}table{border-collapse:collapse;width:100%}td,th{padding:10px;border:1px solid #b3b9ad;text-align:left;vertical-align:top}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.5 ui-monospace,monospace;background:#eee6d8;padding:15px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:22px}summary{cursor:pointer}@media print{body{font-size:11pt}article{break-before:page}details>*{display:block}}</style>',
    '<h1>Six complete source-fit comparisons</h1><p><strong>Proposal-only Artist handoff â€” pending Architect review.</strong> Five held comparisons are detailed here, with the fixed TallowStore case linked as the sixth. The 16 templates, 17 accepted empty bindings, all 774 earlier Artist paths and every old packet remain unchanged.</p>',
    '<p>Three new configuration proposals and two protected capability no-fits. Proposed dimensions are hypotheses; there are no new meshes, materials, query geometry, bindings, contents, effects or native paths. Future unique encoded bytes remain unproduced/null.</p>',
    '<p>'+link('art-source/room-archetypes/reuse-complete-v1/comparisons.json','Complete machine-readable comparison')+' Â· '+link('assets/room-archetypes/reuse-complete-v1/module-costs.json','Exact component/backing-buffer costs')+' Â· '+link('docs/art/room-archetypes/reuse-complete-v1/checks.json','Checks/refusals')+'</p>',
    '<h2>Fixed sixth case / TallowStore</h2><p>'+link('docs/art/room-archetypes/tallow-template-v1/index.html','Accepted empty-template binding prototype')+' Â· '+link('art-source/room-archetypes/reuse-shortlist-v1/detailed-tallow-store.json','Original detailed comparison')+' Â· '+link('source/room-archetype-selection-v13.json','Accepted v13 selection')+'</p><p>Unchanged Cooling shell for two distinct source roots. The selected opposite-port hypothesis remains authored interpretation. Shared-front alternative, stocked cask/aisle fit and source/native/campaign authority remain unresolved. This proposal makes no new Tallow binding or normalization.</p>']
    for c in model['comparisons']:
        cid=c['contentId'];source=c['source'];cost=c['componentMeasurements']['total']
        page+=['<article id="'+cid+'"><h2>'+escape(cid)+' â€” '+escape(c['decision'])+'</h2><p>'+escape(c['sourceFit'])+'</p>',
        '<div class="grid"><figure><a href="'+rel(source['art']['image']['path'])+'"><img src="'+rel(source['art']['image']['path'])+'" alt="'+cid+' selected original room illustration"></a><figcaption>Exact selected original picture; dimensions/cast/contents/effects are not adopted by this comparison.</figcaption></figure>',
        '<figure><a href="plans/'+cid+'.png"><img src="plans/'+cid+'.png" alt="'+cid+' source-to-component proposal and capability limits"></a><figcaption>New proposal diagram. '+link('docs/art/room-archetypes/reuse-complete-v1/plans/'+cid+'.svg','Editable SVG')+'.</figcaption></figure></div>',
        '<p>'+escape(c['artAppearanceReading'])+'</p><h3>Preferred option</h3><p>'+escape(c['preferredOption'])+'</p><table><tr><th>Existing form</th><th>Source accuracy / decision</th><th>Useful reuse and limits</th><th>Measured full reference costs</th></tr>']
        for o in c['options']:
            d=o['referenceCost'];page.append('<tr><td>'+escape(o['archetypeId'])+'</td><td><strong>'+escape(o['decision'])+'</strong><br>'+escape(o['accuracy'])+'</td><td>'+escape(o['reuse'])+'</td><td>Buffers '+format(d['declaredGeometryBufferBytes'],',')+'B; active accessors '+format(d['activeSceneAccessorStorageBytes'],',')+'B; unused '+format(d['declaredBufferBytesOutsideActiveAccessors'],',')+'B.<br>Complete visual resources '+format(d['runtimeResourceBytes'],',')+'B.</td></tr>')
        page+=['</table><h3>Fixed components considered</h3>']
        for m in c['componentMeasurements']['modules']:page.append('<p><strong>'+escape(m['moduleId'])+'</strong>: '+escape(m['purpose'])+' Fixed decoded local dimensions '+escape(str(m['decodedFixedSizeM']))+'. Selected accessor bytes '+str(m['selectedAccessorStorageBytes'])+'; backing '+str(m['completeBackingBytes'])+'B including '+str(m['backingBytesOutsideSelectedAccessors'])+'B outside those accessors.</p>')
        if not c['componentMeasurements']['modules']:page.append('<p>No current support/capability component is selected. The donor enclosure comparisons do not create a firm surface.</p>')
        page+=['<p>Combined referenced component backing '+format(cost['completeReachableBackingBufferBytes'],',')+'B; selected accessors '+format(cost['selectedAccessorStorageBytes'],',')+'B; unused '+format(cost['backingBytesOutsideSelectedAccessors'],',')+'B. Future unique encoded geometry: <strong>null / unproduced</strong>. These are file/accessor costs, not memory, draw-call or CPU/FPS measurements.</p>',
        '<p>'+escape(c['costConclusion'])+'</p><details><summary>Original source, exits/conditions/actions and future evidence</summary><pre>'+escape(source['fullOriginalText'])+'</pre><pre>'+escape(json.dumps(dict(outgoing=source['outgoing'],incoming=source['incoming'],indexedEffects=source['effects']),indent=2))+'</pre><h3>New measurement hypothesis</h3><pre>'+escape(json.dumps(c['proposedMeasure'],indent=2))+'</pre><h3>Required later evidence</h3><ul>'+''.join('<li>'+escape(t)+'</li>' for t in c['futureEvidence'])+'</ul><p>Source doorway count is unknown. All proposed floor/assembly/native mappings are null; query witnesses are empty. Empty reservations: '+escape('; '.join(c['emptyReservations']))+'.</p></details></article>']
    page+=['<details><summary>Exact original CORE find/reset/eligibility/action evidence</summary><pre>'+escape(json.dumps(model['coreFinds'],indent=2))+'</pre></details>',
    '<p>'+link('art-source/room-archetypes/reuse-complete-v1/source-contexts.json','Full original context/goto witnesses')+' Â· '+link('art-source/room-archetypes/reuse-complete-v1/frozen-inputs.json','774 frozen earlier paths')+' Â· '+link('assets/room-archetypes/reuse-complete-v1/reference-costs.json','All 16 immutable form reference costs')+' Â· '+link('docs/art/room-archetypes/reuse-complete-v1/README.md','Reproduction guide')+'</p>',
    '<p>All source behavior remains unexecuted data. No source routes, content bindings, renderer, runtime, native SDK/provider or publication changes are supplied. Browser layout is unclaimed.</p></html>']
    output[DOC/'index.html']=('\n'.join(page)+'\n').encode()
    for p,b in output.items():
        if write:p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
        else:need(p.read_bytes()==b,'PRESENTATION_BYTE_DRIFT '+str(p.relative_to(ROOT)))
    if write and not (DOC/'checks.json').exists():(DOC/'checks.json').write_bytes(b'{}\n')
    return check_html(DOC/'index.html',ROOT)
