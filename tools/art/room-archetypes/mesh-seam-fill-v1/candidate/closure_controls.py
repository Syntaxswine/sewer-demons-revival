"""Altered and absent real patch payloads must refuse before a success claim."""
from candidate_lib import *
import shutil
from report_candidate import validate_resources

def main():
 manifest=read(OUT/'visual-manifest.json');target=ROOT/'tmp/candidate-visual-closure-control';need(not target.exists(),'New disposable control copy')
 for row in manifest['completeReachableResources']:
  p=target/row['path'];p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/row['path'],p)
 count=validate_resources(target,manifest);original=(OUT/'bag-decoded.patch.bin').read_bytes();p=target/(OUT/'bag-decoded.patch.bin').relative_to(ROOT);rows=[]
 try:
  b=bytearray(original);struct.pack_into('<f',b,0,struct.unpack_from('<f',b,0)[0]+.25);p.write_bytes(b)
  try:validate_resources(target,manifest)
  except ValueError as e:need(str(e).startswith('VISUAL_RESOURCE_HASH'),'Correct changed-geometry refusal');rows.append(dict(case='actual-patch-POSITION-x-plus-.25m',code='VISUAL_RESOURCE_HASH',successfulPassReport=False))
  else:raise ValueError('Changed mesh accepted')
  p.unlink()
  try:validate_resources(target,manifest)
  except ValueError as e:need(str(e).startswith('VISUAL_RESOURCE_MISSING'),'Correct missing-geometry refusal');rows.append(dict(case='missing-patch-buffer',code='VISUAL_RESOURCE_MISSING',successfulPassReport=False))
  else:raise ValueError('Missing mesh accepted')
 finally:p.write_bytes(original)
 need(validate_resources(target,manifest)==count and (OUT/'bag-decoded.patch.bin').read_bytes()==original,'Restored control and original input exact')
 dump(OUT/'visual-closure-controls.json',dict(result='pass',resourcesChecked=count,negativeCases=rows,originalBuffersMutated=False,restoredCopyExact=True))
 need(target.resolve().is_relative_to((ROOT/'tmp').resolve()),'Only owned control copy removed');shutil.rmtree(target);print('Complete visual closure and two actual buffer refusals pass')
if __name__=='__main__':main()
