"""Optional read-only Python stdlib XML/HTML inspection; no browser or renderer."""
from pathlib import Path
from html.parser import HTMLParser
from hashlib import sha256
import xml.etree.ElementTree as ET
import json
import re
import math
import argparse

NS='{http://www.w3.org/2000/svg}'
ROOT=Path(__file__).resolve().parents[2]


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids=[]
        self.links=[]
        self.tables=0
        self.rows=0
        self.svgs=0
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        assert tag not in {'script','iframe','object','embed','img','form','button','input','audio','video'}
        assert not any(k.lower().startswith('on') for k in attrs)
        if 'id' in attrs:self.ids.append(attrs['id'])
        for key in ['href','src']:
            if key in attrs:self.links.append(attrs[key])
        self.tables+=tag=='table'
        self.rows+=tag=='tr'
        self.svgs+=tag=='svg'


def run():
    args=argparse.ArgumentParser()
    args.add_argument('--pack',type=Path,default=ROOT/'docs/ui/room-review/six-form-comparison')
    args.add_argument('--packet',type=Path,default=ROOT/'source/room-library/evidence/a5-six/packet.json')
    a=args.parse_args()
    pack=a.pack.resolve()
    packet_bytes=a.packet.read_bytes()
    assert len(packet_bytes)==2998588
    assert sha256(packet_bytes).hexdigest()=='7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8'
    original=json.loads(packet_bytes)
    provenance=json.loads((pack/'provenance.json').read_text(encoding='utf-8'))
    ledger=json.loads((pack/'source-ledger.json').read_text(encoding='utf-8'))
    geometry=json.loads((pack/'geometry.json').read_text(encoding='utf-8'))
    local=json.loads((pack/'local-evidence.json').read_text(encoding='utf-8'))
    assert ledger['sourceLedger']==original['input']['library']['sourceLedger']
    assert ledger['sourceCoverage']==original['sourceCoverage']
    assert local['guarantees']==original['guarantees']==provenance['guarantees']
    assert provenance['visualResources']==[]
    declared=provenance['portableClosure']
    expected={f['path'] for f in declared['outputs']}|{declared['self']}
    actual={str(p.relative_to(pack)).replace('\\','/') for p in pack.rglob('*') if p.is_file()}
    assert actual==expected and len(actual)==13
    for f in declared['outputs']:
        data=(pack/f['path']).read_bytes()
        assert len(data)==f['bytes'] and sha256(data).hexdigest()==f['sha256']
        assert not data.startswith(b'\xef\xbb\xbf') and b'\r' not in data
    html=(pack/'index.html').read_text(encoding='utf-8')
    page=Page();page.feed(html);page.close()
    assert len(page.ids)==len(set(page.ids)) and page.svgs==6
    links=0
    for link in page.links:
        if link.startswith('#'):
            assert link[1:] in page.ids
        else:
            assert not re.match(r'^[A-Za-z]+:|^[\\/]',link) and '..' not in Path(link).parts
            target=(pack/link).resolve()
            assert target.is_relative_to(pack) and target.is_file()
            links+=1
    inline=re.findall(r'<svg\b.*?</svg>',html,re.S)
    counts={'supports':0,'body_blockers':0,'ports':0,'anchors':0,'reservations':0,'local_paths':0,'placements':0,'comparison_paths':0,'lane_checks':0}
    original_forms={f['archetypeId']:f for f in original['forms']}
    geometry_files={f['path']:f['geometry'] for f in original['input']['library']['geometryFiles']}
    for i,entry in enumerate(geometry['forms']):
        svg_bytes=(pack/f'plans/form-{i+1:02d}.svg').read_bytes()
        assert svg_bytes==(inline[i]+'\n').encode('utf-8')
        assert b'<!DOCTYPE' not in svg_bytes and b'<!ENTITY' not in svg_bytes
        svg=ET.fromstring(svg_bytes)
        g=entry['geometry'];source=geometry_files[entry['geometryRef']['path']]
        assert g['bounds']==source['bounds']
        for key,id_key in [('floors','floorId'),('supports','id'),('blockers','id'),('sourceElements','sourceId')]:
            assert g[key]==sorted(source[key],key=lambda x:x[id_key])
        h=g['floors'][0]['surfaceH']
        assert float(svg.attrib['data-local-floor-h'])==h
        ox,oy,scale=(float(svg.attrib[k]) for k in ['data-origin-x','data-origin-y','data-pixels-per-metre'])
        assert scale>0
        for element in svg.iter():
            assert element.tag not in {NS+x for x in ['script','foreignObject','image','use']}
            for key,value in element.attrib.items():
                assert not key.lower().startswith('on')
                if key in {'x','y','x1','x2','y1','y2','width','height','cx','cy','r'}:
                    assert math.isfinite(float(value))
        rects=svg.findall('.//'+NS+'rect')
        panels=[r for r in rects if r.attrib.get('class')=='qp-support']
        blockers=[r for r in rects if r.attrib.get('class')=='qp-blocker']
        zones=[r for r in rects if r.attrib.get('class')=='qp-reserved']
        assert len(panels)==len(g['supports'])
        for r in panels:
            support=next(s for s in g['supports'] if s['id']==r.attrib['data-support-id'])
            b=support['bounds'];assert json.loads(r.attrib['data-local-bounds'])==b
            assert abs(float(r.attrib['x'])-(ox+scale*b['min']['x']))<1e-9
            assert abs(float(r.attrib['y'])-(oy-scale*b['max']['y']))<1e-9
            assert abs(float(r.attrib['width'])-scale*(b['max']['x']-b['min']['x']))<1e-9
        expected_blockers=[b for b in g['blockers'] if b['bounds']['max']['h']>h and b['bounds']['min']['h']<h+1.75]
        assert [r.attrib['data-blocker-id'] for r in blockers]==[b['id'] for b in expected_blockers]
        for r,b in zip(blockers,expected_blockers):
            assert json.loads(r.attrib['data-local-bounds'])==b['bounds']
            assert float(r.attrib['data-slice-min-h'])==max(h,b['bounds']['min']['h'])
            assert float(r.attrib['data-slice-max-h'])==min(h+1.75,b['bounds']['max']['h'])
        e=local['forms'][i];o=original_forms[e['archetypeId']]
        assert [{k:v for k,v in p.items() if k!='recordNumber'} for p in e['local']['paths']]==o['local']['paths']
        assert [p['recordNumber'] for p in e['local']['paths']]==list(range(1,len(o['local']['paths'])+1))
        expected_placements=[{**p,'floorMapping':sorted(p['floorMapping'],key=lambda m:m['localFloorId']),'lanes':sorted(p['lanes'],key=lambda q:q['portId'])} for p in o['placements']]
        assert e['comparison']['placements']==expected_placements
        path=svg.find('.//'+NS+'polyline');assert json.loads(path.attrib['data-local-points'])==o['local']['paths'][0]['points']
        groups=svg.findall('.//'+NS+'g')
        counts['supports']+=len(panels);counts['body_blockers']+=len(blockers)
        counts['ports']+=sum('data-port-id' in x.attrib for x in groups)
        counts['anchors']+=sum('data-anchor-id' in x.attrib for x in groups)
        counts['reservations']+=len(zones);counts['local_paths']+=len(e['local']['paths'])
        counts['placements']+=len(o['placements'])
        counts['comparison_paths']+=sum(len(p['paths']) for p in o['placements'])
        counts['lane_checks']+=sum(len(p['lanes']) for p in o['placements'])
    assert counts=={'supports':43,'body_blockers':242,'ports':10,'anchors':32,'reservations':7,'local_paths':72,'placements':24,'comparison_paths':288,'lane_checks':40}
    print(json.dumps({'scope':'headless XML/HTML/JSON inspection; no layout/native claim','files':13,'tables':page.tables,'rows':page.rows,'local_links':links,**counts},sort_keys=True))


if __name__=='__main__':
    run()
