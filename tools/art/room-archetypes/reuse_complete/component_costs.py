"""Read exact existing component/accessor costs. No geometry is built or transformed."""
from pathlib import Path
import hashlib,json,struct
from study import ROOT,read,need,ref,short
def accessor_range(g,index):
    a=g['accessors'][index];v=g['bufferViews'][a['bufferView']]
    sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};counts={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    element=sizes[a['componentType']]*counts[a['type']];start=v.get('byteOffset',0)+a.get('byteOffset',0);end=start+(a['count']-1)*v.get('byteStride',element)+element
    return(v['buffer'],start,end)
def component(candidate,design):
    a=next(a for a in design['archetypes'] if a['archetypeId']==candidate['donorForm'])
    module=next(m for m in read(candidate['moduleCatalogue'])['modules'] if m['moduleId']==candidate['moduleId'])
    manifest=read(str(Path(a['geometryRef']['path']).parent/'visual-manifest.json').replace('\\','/'))
    entry=ROOT/manifest.get('visualEntry',manifest.get('entry'));g=json.loads(entry.read_text())
    bufferpaths=[short.resolve_uri(entry,b['uri']) for b in g['buffers']];buffers=[p.read_bytes() for p in bufferpaths]
    pending=list(g['scenes'][g.get('scene',0)]['nodes']);active=set();meshes=set();uses=0
    while pending:
        i=pending.pop()
        if i in active:continue
        active.add(i);n=g['nodes'][i];pending.extend(n.get('children',[]))
        if n.get('extras',{}).get('moduleId')==candidate['moduleId']:
            need('mesh' in n,'MODULE_MESH');meshes.add(n['mesh']);uses+=1
    need(meshes,'MODULE_NOT_IN_ACTIVE_DONOR '+candidate['moduleId'])
    ids=set();points=[];primitives=0;triangles=0
    for index in sorted(meshes):
        for p in g['meshes'][index]['primitives']:
            primitives+=1;ids.add(p['indices']);ids.update(p['attributes'].values());triangles+=g['accessors'][p['indices']]['count']//3
            a0=g['accessors'][p['attributes']['POSITION']];v=g['bufferViews'][a0['bufferView']]
            need(a0['componentType']==5126 and a0['type']=='VEC3' and 'sparse' not in a0,'POSITION_READER')
            start=v.get('byteOffset',0)+a0.get('byteOffset',0);stride=v.get('byteStride',12)
            for i in range(a0['count']):
                x,h,minus_y=struct.unpack_from('<3f',buffers[v['buffer']],start+i*stride);points.append((x,-minus_y,h))
    ranges=[accessor_range(g,i) for i in sorted(ids)]
    for buffer,start,end in ranges:need(0<=start<end<=len(buffers[buffer]),'ACCESSOR_BOUNDS')
    touched=sorted({r[0] for r in ranges});selected=short.merge_ranges(ranges)
    backing=[dict(**ref(bufferpaths[i].relative_to(ROOT).as_posix()),bytes=len(buffers[i])) for i in touched]
    bounds=dict(min={k:min(p[i] for p in points) for i,k in enumerate(['x','y','h'])},max={k:max(p[i] for p in points) for i,k in enumerate(['x','y','h'])})
    size={k:bounds['max'][k]-bounds['min'][k] for k in ['x','y','h']}
    result=dict(**candidate,moduleCatalogueRef=ref(candidate['moduleCatalogue']),donorGeometry=a['geometryRef'],donorVisualManifest=ref(str(Path(a['geometryRef']['path']).parent/'visual-manifest.json').replace('\\','/')),
        visualEntry=ref(entry.relative_to(ROOT).as_posix()),moduleRecordSha256=hashlib.sha256(json.dumps(module,sort_keys=True,separators=(',',':')).encode()).hexdigest(),
        decodedFixedLocalBounds=bounds,decodedFixedSizeM=size,uniquePrimitiveRecords=primitives,uniqueTriangles=triangles,originalDonorNodeUses=uses,
        activeAccessorIds=sorted(ids),selectedAccessorStorageBytes=selected,completeBackingBuffers=backing,completeBackingBytes=sum(b['bytes'] for b in backing),
        backingBytesOutsideSelectedAccessors=sum(b['bytes'] for b in backing)-selected,
        accessorRanges=[dict(path=bufferpaths[i].relative_to(ROOT).as_posix(),start=start,end=end) for i,start,end in ranges],
        producedForCandidate=False,sourceGeometryReuseProved=False,materialsReusedProved=False,
        authority='Measured immutable module/reference bytes and decoded glTF-local component bounds. No new instance, fitting, support, skin, allocation, draw-call or performance claim.')
    return result
def group_cost(rows):
    buffers={b['path']:b for row in rows for b in row['completeBackingBuffers']};paths=sorted(buffers);index={p:i for i,p in enumerate(paths)}
    selected=short.merge_ranges([(index[r['path']],r['start'],r['end']) for row in rows for r in row['accessorRanges']]);total=sum(b['bytes'] for b in buffers.values())
    return dict(completeBackingBuffers=list(buffers.values()),selectedAccessorStorageBytes=selected,completeReachableBackingBufferBytes=total,backingBytesOutsideSelectedAccessors=total-selected,
        uniqueFutureEncodedGeometryBytes=None,newGeometryProducedBytes=0,
        authority='Union of selected component accessor ranges, with every touched original backing buffer charged completely. No GPU/CPU/FPS inference or new configured room cost.')
