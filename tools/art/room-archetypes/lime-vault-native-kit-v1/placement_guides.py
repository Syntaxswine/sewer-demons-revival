"""External Artist placement card, not an extension of any engine schema."""
import numpy as np
from common import *
from visual import decoded
from geom import bounds

def main():
 manifest=read(OUT/'kit-v1.manifest.json');rows=[]
 for component in manifest['components']:
  key=component['id'].split(':',1)[1];meshes=decoded(ROOT/component['visual']['path']);guides=[]
  def guide(id,p,role,**extra):guides.append(dict(id=id,nativePoint=p,role=role,standingPermission=False,**extra))
  guide('native-origin',[0,0,0],'Unscaled template placement datum; proper quarter-turns only')
  if key=='floor':
   for id,p in [('corner-00',[0,0,0]),('corner-10',[1,0,0]),('corner-01',[0,1,0]),('corner-11',[1,1,0])]:guide(id,p,'Actual unit-tile top corner',surface='Real flat support when the tile is placed; complete body support still requires the assembled union')
  elif key=='wall':
   guide('run-start',[0,0,0],'Ground-level run centreline start');guide('run-end',[1,0,0],'Ground-level run centreline end');guide('top-centre',[.5,0,2],'Standard 2m panel top')
  elif key=='wall-upper':
   guide('course-bottom',[.5,0,2],'Custom upper course underside');guide('course-top',[.5,0,3],'Custom upper course top; not a new floor')
  elif key in ['shelf','shelf-tall']:
   for mesh in meshes:
    if '.board.' not in mesh['id']:continue
    b=bounds(mesh['vertices']);h=b['max']['h'];guide(mesh['id'].split('.',1)[1]+'-load-datum',[1,.425,h],'Measured board loading plane',decodedSurfaceH=h,projectedBoardBounds=dict(min=[b['min']['x'],b['min']['y']],max=[b['max']['x'],b['max']['y']]),mountOperation='Set the prop mountH parameter and its visual translation to this actual decoded height. Check the entire projected footprint.',supportsStandingFloor=False)
  elif key=='vault-span4':
   guide('left-spring',[0,.5,3],'Four-metre inner spring-span endpoint');guide('right-spring',[4,.5,3],'Four-metre inner spring-span endpoint')
   pts=sorted({tuple(p[[0,2]]) for m in meshes for p in m['vertices'][:4]});h=float(np.interp(2,[p[0] for p in pts],[p[1] for p in pts]));guide('centre-inner-chord',[2,.5,h],'Actual decoded inner ceiling chord at the centre',analyticCrownH=4.4,collisionProof='This point is a placement guide, not a complete body/headroom certificate')
  elif key=='closure-span4':
   guide('opening-centreline',[2,0,0],'Static opening centreline; actual floor must be supplied separately',nominalPlaneY=0,clearRectangularWidthM=1.5,decodedClearRectangularHeightM=float(np.float32(2.6)),nativeTravelPort=False,sourceExitBinding=False)
  elif key in ['weighted-burst','weighted-closed','hardened-bag','empty-cloth']:
   guide('mount-datum',[0,0,0],'Native bottom mounting datum; not necessarily a contact vertex',requiresActualBacking=True,mountParameter='mountH')
   for m in meshes:
    minimum=float(m['vertices'][:,2].min());points=m['vertices'][m['vertices'][:,2]==minimum];guide(m['id']+'-lowest',points[0].tolist(),'One actual lowest vertex; full projected backing checked separately',actualLowestH=minimum,lowestVertexCount=len(points))
  elif key=='connected-deposit':
   guide('ground-datum',[0,0,0],'Seat at the real floor surface',nominalBaseH=-.002,decodedBaseH=float(np.float32(-.002)),standingSupport=False,requiresFiniteFloorUnderWholeFootprint=True)
  rows.append(dict(definitionId=component['id'],contentVersion=component['contentVersion'],visual=component['visual'],nativePivot=component['nativePivot'],actualBounds=component['decodedVisualBounds'],guides=guides))
 result=dict(kind='artist-native-placement-guides-v1',schemaOwner='Artist documentation only',units='metres',frame='Native x,y,h; exact proper quarter turns and translations; no scale/mirror',scope='External placement/load guides for the twelve fixed component definitions. This file is not a nautilus-part-definition field, engine Anchor record, registered editor command, travel port or source-entry grant.',coreConsumesThisDocument=False,standingSupport='Only actual floor tiles. Shelf, roof and prop guides do not create walking floors.',materialUvPolicy=dict(instanceUvScale=False,unitTileShelfAndWallBacking='Authored metric planar UVs, 0.5 repeats per metre',customClosure='Authored projected UVs, 0.4 repeats per metre',archEndFaces='Authored projected UVs, 0.33 repeats per metre',chippedStone='Authored 0.65 repeats per metre projected faces',vault='Authored longitudinal y*0.33 and angular t*0.55 charts, retained per fixed component',cloth='Original full-native-size sewn-sheet charts; literal UV streams retained',nativeSizePreserved=True),components=rows,unboundConnections=True,sourceSemanticsOutsideGenericParts=True)
 dump(DOC/'kit-v1.placement-guides.json',result)
 print('External placement guides written for twelve unchanged definitions')
if __name__=='__main__':main()
