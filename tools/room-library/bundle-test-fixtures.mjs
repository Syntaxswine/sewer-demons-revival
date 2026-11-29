// TEST-ONLY changes for physical refusal probes. Never packed or adopted input.
export function addBundleTestBlocker(candidate,instanceId,bounds){
  const i=candidate.instances.find(i=>i.instanceId===instanceId),localId='test-only.barrier',id=instanceId+'.'+localId,sourceId=id+'.source';
  candidate.geometry.sourceElements.push({sourceId,kind:'construction'});candidate.geometry.blockers.push({id,bounds,sourceIds:[sourceId]});
  const ledger=new Map(candidate.reverseIds.map(r=>[r.bundleId,r]));
  for(const[kind,bundleId,local]of [['source-element',sourceId,localId+'.source'],['blocker',id,localId]])ledger.set(bundleId,{bundleId,kind,instanceId,archetypeId:i.archetypeId,localId:local,geometryRef:i.geometryRef});
  candidate.reverseIds=candidate.instances.flatMap(i=>[
    ...candidate.geometry.sourceElements.filter(s=>s.sourceId.startsWith(i.instanceId+'.')).map(s=>s.sourceId),
    ...candidate.geometry.supports.filter(s=>s.id.startsWith(i.instanceId+'.')).map(s=>s.id),
    ...candidate.geometry.blockers.filter(s=>s.id.startsWith(i.instanceId+'.')).map(s=>s.id),
    ...i.anchors.map(a=>a.anchorId),...i.ports.map(p=>p.portId),...i.reservedZones.map(z=>z.zoneId)
  ].map(id=>ledger.get(id)));
  return candidate;
}
