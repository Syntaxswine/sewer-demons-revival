"""Source-linked L3 feasibility proposal. No C6 geometry, state execution or mesh build."""
from pathlib import Path
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import copy,hashlib,json,math,re
import xml.etree.ElementTree as ET
from PIL import Image,ImageDraw,ImageFont

ROOT=Path(__file__).resolve().parents[4]
SRC=ROOT/'art-source/room-archetypes/l3-choke-bundle-v1'
DOC=ROOT/'docs/art/room-archetypes/l3-choke-bundle-v1'
OUT=ROOT/'assets/room-archetypes/proposals/l3-choke-bundle-v1.json'
ORIGINAL='0f3451fc69956d68219d75f6c40928527c88e0ae'
ORIGINAL_FILE=ROOT/f'source/original/twine/{ORIGINAL}/src/layer3-old-drains.twee'
UP='../../../../'


def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def dump(p,d):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')
def require(ok,message):
    if not ok:raise ValueError(message)


def rotate(p,q,t=None):
    x,y,h=(p[k] for k in ['x','y','h']);a,b=[(x,y),(-y,x),(-x,-y),(y,-x)][q]
    t=t or dict(x=0,y=0,h=0)
    return dict(x=round(a+t['x'],9),y=round(b+t['y'],9),h=round(h+t['h'],9))


def source_refs(design,catalogue,selection):
    selected={e['contentId']:e for e in selection['selected']};original=ORIGINAL_FILE.read_bytes()
    require(hashlib.sha256(original).hexdigest()==selected['TheLimeVault']['source']['fileSha256'],'Original full source file changed')
    headers=list(re.finditer(rb'^::\s+(\S+)[^\r\n]*',original,re.M));slices={}
    for i,header in enumerate(headers):
        end=headers[i+1].start() if i+1<len(headers) else len(original)
        slices[header.group(1).decode()]=(header.start(),end)
    result=[]
    for pid in design['primaryContentIds']+design['boundaryPassageIds']:
        passage=next(p for p in catalogue['passages'] if p['passageId']==pid);a,b=slices[pid];raw=original[a:b]
        item=dict(passage=passage,sourceCommit=ORIGINAL,originalPath=ORIGINAL_FILE.relative_to(ROOT).as_posix(),
                  originalFileSha256=sha(ORIGINAL_FILE),startLine=original[:a].count(b'\n')+1,endLine=original[:b].count(b'\n'),
                  exactPassageSliceSha256=hashlib.sha256(raw).hexdigest())
        if pid in design['primaryContentIds']:
            item['selectedArt']=selected[pid]
            ref=selected[pid]
            require(sha(ROOT/ref['image']['path'])==ref['image']['sha256'],'Selected image changed')
            require(sha(ROOT/ref['record']['path'])==ref['record']['sha256'],'Selected QA record changed')
            require(sha(ROOT/ref['source']['snapshotPath'])==ref['source']['passageSha256'],'Original passage snapshot changed')
            require((ROOT/ref['source']['snapshotPath']).read_bytes()==raw,'Snapshot no longer matches exact original slice')
        result.append(item)
    return result


def placed_lime(d):
    q=d['quarterTurns'];t=d['translation'];author=read(ROOT/d['authoringPath']);geo=read(ROOT/d['queryPath'])
    require(sha(ROOT/d['queryPath'])==d['querySha256'],'Accepted Lime query changed')
    ports=[];anchors=[]
    for p in author['ports']:
        ports.append(dict(portId=p['portId'],position=rotate(p['position'],q,t),outward=rotate(p['outwardNormal'],q),
            clearWidthM=p['clearWidthM'],clearHeightM=p['clearHeightM'],supportId=p['supportId'],approachAnchorId=p['approachAnchorId']))
    for a in author['anchors']:
        anchors.append(dict(anchorId=a['anchorId'],position=rotate(a['position'],q,t),supportId=a['supportId'],role=a['role']))
    corners=[rotate(dict(x=x,y=y,h=h),q,t) for x in [geo['bounds']['min']['x'],geo['bounds']['max']['x']]
        for y in [geo['bounds']['min']['y'],geo['bounds']['max']['y']] for h in [geo['bounds']['min']['h'],geo['bounds']['max']['h']]]
    supports=[]
    for support in geo['supports']:
        b=support['bounds'];pts=[rotate(dict(x=x,y=y,h=support['surfaceH']),q,t) for x,y in [(b['min']['x'],b['min']['y']),(b['max']['x'],b['min']['y']),(b['max']['x'],b['max']['y']),(b['min']['x'],b['max']['y'])]]
        supports.append(dict(sourceSupportId=support['id'],sourceFloorId=support['floorId'],corners=pts))
    return dict(queryGeometry=dict(path=d['queryPath'],sha256=sha(ROOT/d['queryPath'])),
        authoring=dict(path=d['authoringPath'],sha256=sha(ROOT/d['authoringPath'])),
        visualManifest=dict(path=d['visualManifestPath'],sha256=sha(ROOT/d['visualManifestPath'])),
        properRigidPlacement=dict(quarterTurns=q,translation=t,determinant=1),
        bounds={side:{k:f(p[k] for p in corners) for k in ['x','y','h']} for side,f in [('min',min),('max',max)]},
        originalFloors=geo['floors'],ports=ports,anchors=anchors,supportOutlinesForDiagram=supports,
        limits='Existing local support only. Proposed placement, external seam support/clearance, story triggers and floor mapping are not accepted assembly bindings.')


def state_evidence(ids):
    text=ORIGINAL_FILE.read_text(encoding='utf-8');headers=list(re.finditer(r'^::\s+(\S+)[^\r\n]*',text,re.M));result=[]
    for i,header in enumerate(headers):
        if header.group(1) not in ids:continue
        end=headers[i+1].start() if i+1<len(headers) else len(text);base=text[:header.start()].count('\n')+1
        for n,line in enumerate(text[header.start():end].splitlines()):
            if any(token in line for token in ['archCleared','<<corrupt','setup.passTime','deadLetterLooted','setup.gainCoins']):
                result.append(dict(passageId=header.group(1),source=dict(path='src/layer3-old-drains.twee',line=base+n),rawLine=line))
    return result


def associations(exits):
    regions={
      'TheChokedArch:exit:0':['choke.low-squeeze','choke.air-water-state'],
      'TheChokedArch:exit:1':['hub.counterweight','counterweight.return'],
      'TheChokedArch:exit:2':['choke.low-squeeze','choke.air-water-state'],
      'TheChokedArch:exit:3':['hub.lime-return','accepted-lime.port.return'],
      'TheChokedArch:exit:4':['hub.great-sink'],
      'TheCounterweight:exit:0':['counterweight.return','hub.counterweight'],
      'TheLimeVault:exit:0':['accepted-lime.port.far','drain.lime-far'],
      'TheLimeVault:exit:1':['accepted-lime.port.return','hub.lime-return'],
      'TheDeadLetterDrain:exit:0':['drain.cistern-turn'],
      'TheDeadLetterDrain:exit:1':['drain.lime-far','accepted-lime.port.far'],
      'TheGreatSink:exit:0':['hub.great-sink'],
      'TheCorkscrew:exit:1':['choke.low-squeeze'],
      'TheCisternOverflow:exit:1':['drain.cistern-turn'],
      'TheCrawl:exit:0':[], 'TheCrawlCleared:exit:0':[]}
    require(set(regions)=={e['exitId'] for e in exits},'Incident source exit set changed; review scope explicitly')
    return [dict(sourceExit=e,proposalRegionIds=regions[e['exitId']],physicalBindingStatus='unbound',sourceEffectsImplemented=False) for e in exits]


def validate(h):
    d=h['design'];require(d['profile']=='artist-l3-bundle-feasibility-v1','Not a C6 schema extension')
    require(d['bodyIntent']==dict(bodyProfileId='human-standing-175-v1',heightM=1.75,radiusM=.25,laneWidthM=1.,laneHeightM=2.4,certifiesMotion=False),'Keep the accepted standing body and unproved lane target separate')
    catalogue=read(ROOT/'source/catalogue.json');ids=set(d['primaryContentIds'])
    expected=[e for e in catalogue['exits'] if e['fromContentId'] in ids or e['toContentId'] in ids]
    require([a['sourceExit'] for a in h['sourceAssociations']]==expected,'Exact source conditions/effects/direction were changed')
    require(h['sourceStateEvidence']==state_evidence(d['primaryContentIds']),'Original counterweight/choke/rest/loot state evidence changed')
    require(len(expected)==15 and sum(e['fromContentId'] in ids for e in expected)==10,'Source route coverage mismatch')
    require(all(a['physicalBindingStatus']=='unbound' and not a['sourceEffectsImplemented'] for a in h['sourceAssociations']),'Proposal cannot claim adopted source traversal')
    require(d['acceptedLimeVault']['quarterTurns'] in [0,1,2,3] and 'scale' not in d['acceptedLimeVault'] and 'matrix' not in d['acceptedLimeVault'],'Only proper quarter turns/translation')
    lime=placed_lime(d['acceptedLimeVault']);require(lime==h['placedLimeVault'],'Accepted placement identity drift')
    require(d['acceptedLimeVault']['nearReturn']['sourceExitId']=='TheLimeVault:exit:1' and d['acceptedLimeVault']['nearReturn']['portId']=='port.return','Near return identity swapped')
    require(d['acceptedLimeVault']['farDoor']['sourceExitId']=='TheLimeVault:exit:0' and d['acceptedLimeVault']['farDoor']['portId']=='port.far','Far door identity swapped')
    require(d['acceptedLimeVault']['sourceTriggersBound'] is False and d['acceptedLimeVault']['neighborSeamsMated'] is False,'Unbuilt source triggers/seams cannot be bound')
    zones={z['id']:z for z in d['reservedVolumes']};low=zones['choke.low-squeeze'];require(low['bounds']['max']['h']-low['bounds']['min']['h']<d['bodyIntent']['heightM'],'Choke cannot be standing clear')
    require(not any(z['standingAllowed'] or z['supportSurface'] or z['contents'] for z in zones.values()),'Reserved volume cannot supply support, clearance or contents')
    require(all(not r['standingClearanceProved'] and r['supportStatus']!='measured' for r in d['regions']),'Only existing Lime has measured support')
    require(all(not s['runtimeImplemented'] for s in d['stateViews']),'Art must not execute state or source actions')
    terminal=d['terminalFace'];require(terminal['continuousBlockedEndIntent'] and not terminal['throughPorts'],'Terminal wall cannot be opened')
    ports={p['id']:p for p in d['candidatePortRegions']};regions={r['id']:r for r in d['regions']}
    for p in ports.values():
        require(p['laneWidthM']==1 and p['laneHeightM']==2.4 and p['status']!='bound','New lane must remain an unproved target')
        n=p['outward'];require((n['x'],n['y']) in [(1,0),(-1,0),(0,1),(0,-1)],'Invalid candidate normal')
        a=p['inwardAnchor'];pos=p['position'];require(abs((pos['x']-a['x'])*n['x']+(pos['y']-a['y'])*n['y']-.55)<1e-8,'Inward anchor/setback drift')
        b=regions[p['regionId']]['bounds'];require(all(b['min'][k]-1e-8<=a[k]-.5 and a[k]+.5<=b['max'][k]+1e-8 for k in ['x','y']),'Candidate full-width square exceeds proposed region; not a support proof')
        require(pos['x']<terminal['coordinate'],'No port through/behind terminal face')
    for known,candidate in [('port.return','hub.lime-return'),('port.far','drain.lime-far')]:
        measured=next(p for p in lime['ports'] if p['portId']==known);planned=ports[candidate]
        require(measured['position']==planned['position'],'Proposed mate fails to meet unchanged Lime seam')
        require(all(measured['outward'][k]==-planned['outward'][k] for k in ['x','y']),'Mate normals must oppose')
    require(ports['hub.counterweight']['position']['y']<low['bounds']['min']['y'] and ports['hub.lime-return']['position']['y']<low['bounds']['min']['y'],'Side approaches cannot move behind the choke')
    require(ports['drain.cistern-turn']['position']['x']<zones['drain.stagnant-water-silt']['bounds']['min']['x'],'Proposed overflow turn must stay return-side')
    require('UNACCEPTED_RETURN_SIDE_JUNCTION' in ports['drain.cistern-turn']['status'],'New junction interpretation needs honest status')
    crawl=next(x for x in d['externalBoundaries'] if x['id']=='crawl');require(crawl['position'] is None and crawl['portRegionId'] is None,'Crawl inlet cannot gain invented placement')
    require(not d['materialIntent']['acceptedMaterialBytesChanged'] and not d['materialIntent']['newMaterialAssetsProduced'],'Proposal cannot recolour accepted art')
    frozen=read(SRC/'frozen-inputs.json')
    for ref in frozen['files']:require(sha(ROOT/ref['path'])==ref['sha256'],'Accepted first-shell/service file changed')


class Canvas:
    def __init__(self):
        self.im=Image.new('RGB',(1800,1100),'#eee9dc');self.d=ImageDraw.Draw(self.im);self.svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1100" viewBox="0 0 1800 1100"><rect width="1800" height="1100" fill="#eee9dc"/>']
    def dash(self,pts,fill,width):
        for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
            length=math.hypot(x1-x0,y1-y0)
            for start in range(0,math.ceil(length),15):
                a=start/length;b=min(start+9,length)/length
                self.d.line([(x0+(x1-x0)*a,y0+(y1-y0)*a),(x0+(x1-x0)*b,y0+(y1-y0)*b)],fill=fill,width=width)
    def line(self,pts,fill='#63726a',width=2,dash=False):
        if dash:self.dash(pts,fill,width)
        else:self.d.line(pts,fill=fill,width=width)
        self.svg.append('<polyline points="'+' '.join(f'{x:.3f},{y:.3f}' for x,y in pts)+'" fill="none" stroke="'+fill+'" stroke-width="'+str(width)+'"'+(' stroke-dasharray="9 6"' if dash else '')+'/>')
    def box(self,b,fill=None,outline='#63726a',width=2,dash=False):
        x0,y0,x1,y1=b
        if dash:
            if fill:self.d.rectangle(b,fill=fill)
            self.dash([(x0,y0),(x1,y0),(x1,y1),(x0,y1),(x0,y0)],outline,width)
        else:self.d.rectangle(b,fill=fill,outline=outline,width=width)
        self.svg.append(f'<rect x="{x0:.3f}" y="{y0:.3f}" width="{x1-x0:.3f}" height="{y1-y0:.3f}" fill="{fill or "none"}" stroke="{outline}" stroke-width="{width}"'+(' stroke-dasharray="9 6"' if dash else '')+'/>')
    def text(self,p,text,size=20,fill='#293a35'):
        self.d.text(p,text,font=ImageFont.load_default(size=size),fill=fill,spacing=5)
        x,y=p
        for i,line in enumerate(text.split('\n')):self.svg.append(f'<text x="{x}" y="{y+size+i*(size+5)}" font-family="sans-serif" font-size="{size}" fill="{fill}">{escape(line)}</text>')
    def save(self):
        DOC.mkdir(parents=True,exist_ok=True);self.im.save(DOC/'assembly-plan.png')
        (DOC/'assembly-plan.svg').write_text('\n'.join(self.svg+['</svg>'])+'\n',encoding='utf-8',newline='\n')


def draw(h):
    c=Canvas();d=h['design'];xy=lambda x,y:(420+x*50,600-y*50)
    def box(b,**kwargs):c.box([*xy(b['min']['x'],b['max']['y']),*xy(b['max']['x'],b['min']['y'])],**kwargs)
    c.text((40,25),'L3 / A CHOKE, TWO SIDE APPROACHES, A TERMINAL DRAIN',36)
    c.text((42,83),'FEASIBILITY PROPOSAL / fixed LimeVault + newly proposed metres / no new production geometry or walkable assembly',23)
    c.text((42,124),'Native x,y horizontal; h up. Diagram orientation is proposed. L3 is a narrative identity, not a floor index.',20)
    for x in range(-7,19):c.line([xy(x,-6),xy(x,7)],'#dad8ca',1)
    for y in range(-6,8):c.line([xy(-7,y),xy(18,y)],'#dad8ca',1)
    for r in d['regions']:box(r['bounds'],outline='#8d8b7f',width=2,dash=True)
    box(h['placedLimeVault']['bounds'],outline='#35634c',width=4)
    for s in h['placedLimeVault']['supportOutlinesForDiagram']:
        pts=s['corners'];box(dict(min={k:min(p[k] for p in pts) for k in ['x','y']},max={k:max(p[k] for p in pts) for k in ['x','y']}),fill='#d5e0ca',outline='#7f967a',width=1)
    for z in d['reservedVolumes']:
        b=z['bounds'];colour='#d8c3ac' if z['id']=='choke.low-squeeze' else '#ced6d2' if z['id']=='drain.stagnant-water-silt' else None
        box(b,fill=colour,outline='#a36f54' if 'choke' in z['id'] else '#788982',width=2,dash=True)
    for p in d['candidatePortRegions']:
        x,y,_=(p['position'][k] for k in ['x','y','h']);nx,ny=p['outward'].values();colour='#a56d3a' if p['id']=='drain.cistern-turn' else '#7b8075'
        c.line([xy(x-.8*ny,y+.8*nx),xy(x+.8*ny,y-.8*nx)],colour,4,True)
        a=p['inwardAnchor'];box(dict(min=dict(x=a['x']-.5,y=a['y']-.5),max=dict(x=a['x']+.5,y=a['y']+.5)),outline=colour,width=2,dash=True)
    for p in h['placedLimeVault']['ports']:
        x,y=p['position']['x'],p['position']['y'];c.line([xy(x,y-.8),xy(x,y+.8)],'#35634c',5)
        a=next(a for a in h['placedLimeVault']['anchors'] if a['anchorId']==p['approachAnchorId'])['position']
        box(dict(min=dict(x=a['x']-.5,y=a['y']-.5),max=dict(x=a['x']+.5,y=a['y']+.5)),outline='#35634c',width=3)
    end=d['terminalFace']['coordinate'];c.line([xy(end,-1.5),xy(end,1.5)],'#9c4f43',8)
    c.text((1090,460),'UNBROKEN END',21,'#8e4b3e')
    c.text((610,425),'TheLimeVault / unchanged shell',22,'#35634c')
    c.text((610,462),'4 x 6m / lane1 x 2.4m / outer crown3.65m',17,'#35634c')
    c.text((542,736),'RETURN\nto ChokedArch',18,'#35634c');c.text((775,736),'FAR door\nto DeadLetterDrain',18,'#35634c')
    c.text((90,465),'TheCounterweight\n3.5 x 2m / tall 5m proposal',21)
    c.text((112,678),'Empty machine-travel\nreservation; no mechanism',18)
    c.text((315,512),'TheChokedArch\napproach hub',20)
    c.text((95,316),'LOW SQUEEZE\n1.2m proposed envelope\nNO STANDING PORT',18,'#8e4b3e')
    c.line([(330,365),(358,395)],'#a36f54',2)
    c.line([xy(0,5.2),xy(0,6.1)],'#9c4f43',3,True)
    c.text((493,235),'Corkscrew\nendpoint unbuilt',21)
    c.line([xy(0,-2.5),xy(0,-4.2)],'#7b8075',3,True)
    c.text((300,835),'GreatSink / basin-rim approach unbuilt',20)
    c.text((1016,558),'STILL WATER\nNO FLOOR',21,'#496661')
    c.text((1000,487),'TheDeadLetterDrain',21)
    c.line([xy(11.25,-1.5),xy(11.25,-3.6)],'#a56d3a',3,True)
    c.text((1000,820),'CisternOverflow\nreturn-side turn PROPOSED\nsilt/rim approach unbuilt',19,'#8a5f34')
    c.text((70,956),'1m grid / outlined room regions are space reservations, not new floor support. New pad squares show targets only.',21)
    c.text((70,997),'Green: actual existing Lime support and pads, placed once. No external seam, story trigger or source route is physically bound.',21)
    c.text((1390,237),'AUTHORITY',24)
    c.text((1390,286),'Green / measured Lime bytes\nGrey / new metre proposals\nOchre / unaccepted junction\nRed / unsupported or terminal',19)
    c.text((1390,423),'SOURCE STATES',23)
    c.text((1390,471),'archCleared: vent + water rise\nForced: head / filth / 12\nBoth keep a low choke.\nNo crawl/float/water proof.',18)
    c.text((1390,603),'ADDITIONAL SOURCE INLETS',21)
    c.text((1390,649),'TheCrawl / TheCrawlCleared\nenter the drain. Their physical\narrival remains unplaced.\nNo reverse exit is invented.',18)
    c.text((1390,782),'LATER MUD / SLIME SKINS',21)
    c.text((1390,828),'Broad split-complementary\nneutral patches carry emphasis.\nHue family can vary.\nKeep LimeVault dry.',18)
    c.save()


def check_html(path):
    class Links(HTMLParser):
        def __init__(self):super().__init__();self.links=[]
        def handle_starttag(self,tag,attrs):self.links += [v for k,v in attrs if k in ['href','src']]
    parser=Links();parser.feed(path.read_text(encoding='utf-8'));count=0
    for value in parser.links:
        u=urlsplit(value)
        if u.scheme or u.netloc or not u.path:continue
        target=(path.parent/unquote(u.path)).resolve();require(target.is_relative_to(ROOT) and target.is_file(),'Missing/outside HTML resource '+value);count+=1
    return count


def review(h):
    d=h['design'];link=lambda path,label:'<a href="'+UP+escape(path,quote=True)+'">'+escape(label)+'</a>'
    rows=[]
    for a in h['sourceAssociations']:
        e=a['sourceExit'];rows.append('<tr><td>'+escape(e['exitId'])+'</td><td>'+escape(e['fromContentId']+' → '+e['toContentId'])+'</td><td>'+escape(' ; '.join(e['conditions']) or 'unconditional')+'</td><td>'+escape(' ; '.join(e['precedingActionEffects']) or 'none on exit')+'</td><td>'+escape(' ; '.join(a['proposalRegionIds']) or 'unplaced inbound')+'</td></tr>')
    cards=[]
    for ref in h['sourceReferences']:
        if 'selectedArt' not in ref:continue
        art=ref['selectedArt'];source=(ROOT/art['source']['snapshotPath']).read_text(encoding='utf-8')
        initial=source.split('\n',1)[1].split('<<if',1)[0].strip()
        paragraphs=''.join('<p>'+escape(' '.join(p.split()))+'</p>' for p in initial.split('\n\n'))
        cards.append('<article id="'+art['contentId']+'"><h2>'+escape(art['contentId'])+'</h2><p>L3 · source illustration v1 · A3 ready for user feedback; native proposal pending Architect review.</p><a href="'+UP+art['image']['path']+'"><img loading="lazy" src="'+UP+art['image']['path']+'" alt="Unchanged selected '+art['contentId']+' illustration"></a>'+paragraphs+'<p>'+link(art['record']['path'],'Exact original image/request/QA record')+' · '+link(art['source']['snapshotPath'],'Exact full original passage snapshot')+'</p><details><summary>Full preserved source, including state/action code</summary><pre>'+escape(source)+'</pre></details></article>')
    html='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>L3 / protected bundle feasibility proposal</title><style>
*{box-sizing:border-box}body{margin:0;background:#eee9dc;color:#293a35;font:17px/1.6 Georgia,serif}main{max-width:1460px;margin:auto;padding:30px 24px}h1{font-size:38px;line-height:1.2}h2{font-size:27px}a{color:#355f66}img{display:block;width:100%;height:auto}.status{padding:7px 12px;background:#f2e1bd;border:1px solid #a0804d;font:15px system-ui,sans-serif;display:inline-block}nav{display:flex;gap:22px;flex-wrap:wrap}figure{margin:26px 0;background:white;padding:12px;border:1px solid #c6bca7}figcaption{font:15px/1.5 system-ui,sans-serif;margin-top:10px}.cards{display:grid;grid-template-columns:1fr 1fr;gap:25px}article{background:#f7f1e5;border:1px solid #c6bca7;padding:20px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.5 monospace}table{border-collapse:collapse;width:100%;font:14px/1.5 system-ui,sans-serif}th,td{vertical-align:top;text-align:left;padding:9px;border-bottom:1px solid #c6bca7;overflow-wrap:anywhere}summary{cursor:pointer;font-weight:bold}.table{overflow:auto}details{margin-top:20px}@media(max-width:820px){.cards{display:block}article{margin-bottom:22px}}@media print{body{background:white}main{padding:0}nav{display:none}article,figure{break-inside:avoid}.cards{display:block}a{color:inherit}}
</style><main><span class="status">FEASIBILITY PROPOSAL / NO NEW PRODUCTION ROOMS</span><h1>A low choke, two side approaches and a drain where the water stops</h1><p>Four source views remain distinct. The measured LimeVault stays byte-identical; surrounding dimensions, pads and junction placement are proposals for the next contract. Source conditions and effects are preserved without being executed.</p><nav><a href="#plan">Assembly proposal</a><a href="#routes">All15 incident exits</a><a href="#references">Four source pictures</a><a href="README.md">Human handoff</a></nav>
<figure id="plan"><a href="assembly-plan.png"><img src="assembly-plan.png" alt="Explicit proposed native-metre bundle with measured LimeVault, low choke, side-room reservation and return-side overflow junction"></a><figcaption><a href="assembly-plan.svg">Editable vector plan</a>. Green is unchanged measured local Lime support; all surrounding regions/pads are unbuilt targets. The separate overflow turn is a new interpretation. No floor spans the stagnant water or terminal face.</figcaption></figure>
<p>'''+link(OUT.relative_to(ROOT).as_posix(),'Machine-readable source/placement/route handoff')+' · '+link((SRC/'design.json').relative_to(ROOT).as_posix(),'Editable proposal measurements')+' · '+link((SRC/'frozen-inputs.json').relative_to(ROOT).as_posix(),'Frozen accepted input hashes')+'''</p><p>The same low choke carries both the cleared and forced source alternatives. The latter retains head/filth12 corruption. Clearing vents dead air and raises water in the source; it does not supply a standing body route here. Counterweight machinery, loot, rest and source actions remain deferred.</p>
<section id="routes"><h2>All incident source exits, preserved exactly</h2><p>Ten exits originate in the four primary views; five arrive from existing outside views, including both Crawl passage states. Every physical binding remains unbound. A diagram association is not a story trigger, supported crossing or evaluated gate.</p><div class="table"><table><tr><th>Exit ID</th><th>Source → target</th><th>Conditions</th><th>Preceding action effects</th><th>Proposal association</th></tr>'''+''.join(rows)+'''</table></div></section><section id="references"><h2>Original selected pictures and full source</h2><p>Exact camera positions, incidental props and dimensions in the pictures are not measurement authority. No original image or prompt changes in this proposal.</p><div class="cards">'''+''.join(cards)+'''</div></section><p>Source: original Twine0f3451f / selected A3 art99a4533. Future mud/slime skins use broad split-complementary neutral patches as the human requested; the hue group can vary. LimeVault stays dry. No skin or native file is changed here.</p><p>Offline review: no build/account/CDN/server. Browser layout remains unclaimed. Source, scope and negative checks are in <a href="checks.json">checks.json</a>; the portable pack supplies its fixed commit/resource receipt separately.</p></main></html>'''
    # Write the deterministic report first so its ordinary gallery link resolves on a fresh build.
    (DOC/'index.html').write_text(html,encoding='utf-8',newline='\n')


def build():
    d=read(SRC/'design.json');catalogue=read(ROOT/'source/catalogue.json');selection=read(ROOT/'source/room-art-selection.json')
    lf=hashlib.sha256((ROOT/'source/catalogue.json').read_bytes().replace(b'\r\n',b'\n')).hexdigest()
    require(lf==selection['catalogue']['sha256'],'Generated catalogue identity changed')
    ids=set(d['primaryContentIds']);exits=[e for e in catalogue['exits'] if e['fromContentId'] in ids or e['toContentId'] in ids]
    h=dict(schemaVersion=1,profile='artist-l3-bundle-proposal-handoff-v1',status='proposal-for-architect-review',design=d,
        catalogue=dict(contentDigest=selection['catalogue']['contentDigest'],lfByteSha256=lf,normalization='generated-catalogue-crlf-to-lf-v1'),
        sourceReferences=source_refs(d,catalogue,selection),sourceStateEvidence=state_evidence(d['primaryContentIds']),sourceAssociations=associations(exits),placedLimeVault=placed_lime(d['acceptedLimeVault']),
        sourceCodePolicy='Source records/conditions/action text are retained as data; no Twine evaluation, state change, clock, RNG, loot or rest.',
        counts=dict(primaryViews=4,contextPassages=9,incidentExits=15,primaryOutgoingExits=10,externalInboundExits=5,newProductionMeshes=0))
    validate(h);negative=[]
    mutations=[('standing-clear-choke',lambda x:x['design']['reservedVolumes'][0].update(standingAllowed=True)),
      ('strip-forced-corruption',lambda x:next(a for a in x['sourceAssociations'] if a['sourceExit']['exitId']=='TheChokedArch:exit:2')['sourceExit'].update(precedingActionEffects=[])),
      ('unlock-counter-entry',lambda x:next(a for a in x['sourceAssociations'] if a['sourceExit']['exitId']=='TheChokedArch:exit:1')['sourceExit'].update(conditions=[])),
      ('gate-unconditional-corkscrew-return',lambda x:next(a for a in x['sourceAssociations'] if a['sourceExit']['exitId']=='TheCorkscrew:exit:1')['sourceExit'].update(conditions=['$archCleared'])),
      ('swap-lime-near-far',lambda x:x['design']['acceptedLimeVault']['nearReturn'].update(portId='port.far')),
      ('cut-terminal-wall',lambda x:x['design']['terminalFace'].update(throughPorts=['invented-exit'])),
      ('water-as-floor',lambda x:x['design']['reservedVolumes'][-1].update(supportSurface=True)),
      ('add-unique-content',lambda x:x['design']['reservedVolumes'][2].update(contents=['counterweight-mesh'])),
      ('rescale-lime',lambda x:x['design']['acceptedLimeVault'].update(scale=2)),
      ('place-crawl-inlet',lambda x:x['design']['externalBoundaries'][-1].update(position=dict(x=14,y=1.5,h=0))),
      ('claim-cistern-junction-accepted',lambda x:x['design']['candidatePortRegions'][-1].update(status='bound')),
      ('move-overflow-behind-terminal',lambda x:x['design']['candidatePortRegions'][-1]['position'].update(x=17)),
      ('drop-counterweight-state-evidence',lambda x:x.update(sourceStateEvidence=[e for e in x['sourceStateEvidence'] if e['passageId']!='TheCounterweight']))]
    for name,mutate in mutations:
        bad=copy.deepcopy(h);mutate(bad)
        try:validate(bad)
        except ValueError:negative.append(dict(case=name,result='refused'))
        else:raise ValueError('Negative case accepted: '+name)
    dump(OUT,h);draw(h);ET.parse(DOC/'assembly-plan.svg')
    report=dict(result='pass',counts=h['counts'],frozenAcceptedInputFiles=len(read(SRC/'frozen-inputs.json')['files']),
        exactOriginalFileAndPrimarySnapshotHashes=True,sourceConditionsEffectsAndDirectionsUnchanged=True,
        measuredLimeSeamsAndProposedOppositeNormalsAgree=True,candidateInwardSquaresFitOnlyProposedBounds=True,
        negativeCases=negative,diagram=dict(pngSha256=sha(DOC/'assembly-plan.png'),svgSha256=sha(DOC/'assembly-plan.svg')),
        bodyOrSdkMovementProved=False,newProductionGeometry=False,browserLayoutReviewed=False,retainedHelpers=[])
    dump(DOC/'checks.json',report);review(h);report['relativeHtmlLinksChecked']=check_html(DOC/'index.html');dump(DOC/'checks.json',report)
    print(json.dumps({k:v for k,v in report.items() if k not in ['negativeCases','diagram']}))


if __name__=='__main__':build()
