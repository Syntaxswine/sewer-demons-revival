"""Count-control regression: actual HTML rows, model arrays and inspector output.

Direct Python check keeps the existing Node-only regular suite dependencies fixed.
No producer/model/table/layout/SVG/resource is written or reconstructed.
"""
from pathlib import Path
from html.parser import HTMLParser
import json,subprocess,sys

root=Path(__file__).resolve().parents[2]
pack=root/'docs/ui/room-review/catalogue-report-complete-v1'

class Rows(HTMLParser):
 def __init__(self,text):
  super().__init__(convert_charrefs=True)
  self.records=0;self.points=0
  self.feed(text)
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs)
  if tag=='tr' and 'data-record-id' in attrs:self.records+=1
  if tag=='div' and 'data-point-index' in attrs:self.points+=1

html_records=html_points=model_records=model_points=0
ordinary=checked_lane=unbound_lane=0
for path in sorted((pack/'models').glob('form-*.json')):
 model=json.loads(path.read_text(encoding='utf-8'))
 body=model['local']['ordinaryPaths'];lane=model['local']['fullLanePaths']
 ordinary+=len(body)
 checked_lane+=sum(row['status']=='checked' for row in lane)
 unbound_lane+=sum(row['status']=='unbound' for row in lane)
 model_records+=len(body)+len(lane)
 model_points+=sum(len(row['points']) for row in body+lane)
 html=Rows((pack/'forms'/path.with_suffix('.html').name).read_text(encoding='utf-8'))
 html_records+=html.records;html_points+=html.points

inspected=subprocess.run([sys.executable,'-B',str(root/'tools/room-review/inspect-catalogue-complete.py')],cwd=root,check=True,text=True,encoding='utf-8',capture_output=True)
reported=json.loads(inspected.stdout)
assert (ordinary,checked_lane,unbound_lane)==(202,196,6)
assert html_records==model_records==ordinary+checked_lane+unbound_lane==404
assert html_points==model_points==832
assert reported['orderedRecords']==html_records
assert reported['orderedPoints']==html_points
print(json.dumps({'ok':True,'htmlRecords':html_records,'modelRecords':model_records,'inspectorRecords':reported['orderedRecords'],'ordinary':ordinary,'checkedLane':checked_lane,'unboundLane':unbound_lane,'orderedPoints':html_points,'writes':False},sort_keys=True))
