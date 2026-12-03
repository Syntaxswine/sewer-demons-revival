import selection from '../../source/native-workshop/selection.json' with {type:'json'};
import {capture,freeze,canonical,sha256,requireThat} from './data.mjs';
const entries=new WeakSet();
export const workshopSelection=freeze(capture(selection));
export function requireRegistry(registry){requireThat(entries.has(registry),'WORKSHOP_REGISTRY','Use an opened exact workshop registry.');return registry;}
export function resolveResource(from,uri) {
  requireThat(typeof uri==='string'&&!/[\\:%?#]/.test(uri)&&!uri.startsWith('/'),'WORKSHOP_URI','Only selected relative asset URIs are supported.');
  const parts=from.split('/');parts.pop();for(const p of uri.split('/')){if(p==='..'){requireThat(parts.length>0,'WORKSHOP_URI','Asset path escapes its root.');parts.pop();}else if(p!=='.'&&p)parts.push(p);}
  return parts.join('/');
}
export async function openWorkshopRegistry({readResource}) {
  const {openPartDefinition}=await import('@nautilus-engine/core/parts');
  requireThat(typeof readResource==='function','WORKSHOP_RESOURCE_PROVIDER','Supply an explicit bounded resource reader.');
  const refs=new Map(selection.resources.map(r=>[r.path,r]));
  async function read(path,signal) {
    const ref=refs.get(path);requireThat(ref,'WORKSHOP_RESOURCE','The resource is outside the selected closure.');
    if(signal?.aborted)throw new DOMException('Aborted','AbortError');
    const raw=await readResource(path,{signal,maximumBytes:ref.bytes});
    requireThat(raw instanceof Uint8Array||raw instanceof ArrayBuffer,'WORKSHOP_RESOURCE','Resource reader must return bytes.');
    requireThat(raw.byteLength===ref.bytes,'WORKSHOP_RESOURCE_IDENTITY','Missing or oversized selected asset: '+path);
    const bytes=new Uint8Array(raw instanceof ArrayBuffer?raw:raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
    requireThat(bytes.byteLength===ref.bytes&&await sha256(bytes)===ref.sha256,'WORKSHOP_RESOURCE_IDENTITY','Missing, changed or mismatched selected asset: '+path);
    if(signal?.aborted)throw new DOMException('Aborted','AbortError');return bytes;
  }
  const json=async path=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await read(path)));
  const manifest=await json(selection.manifest),definitions=[];
  requireThat(manifest.components.length===12,'WORKSHOP_MANIFEST','The complete fixed twelve-definition manifest is required.');
  for(const c of selection.components){const d=openPartDefinition(await json(c.definition));requireThat(d.id===c.id&&d.contentVersion===c.version,'WORKSHOP_DEFINITION_IDENTITY','Definition content/version mismatch.');definitions.push(freeze(d));}
  const recipes=new Map();for(const a of selection.recipes)recipes.set(a.id,freeze(await json(a.path)));
  const reference=freeze({version:1,id:'workshop-registry:'+await sha256(canonical(selection)),artistCommit:selection.artistCommit,resources:selection.resources,definitions:selection.components.map(c=>({id:c.id,version:c.version,path:c.definition})),visuals:selection.components.flatMap(c=>c.variants.map(v=>({definitionId:c.id,...v})))});
  const catalogue=freeze(selection.components.map(c=>({...c,label:definitions.find(d=>d.id===c.id).label,parameters:definitions.find(d=>d.id===c.id).parameters})));
  const registry=Object.freeze({reference,definitions:freeze(definitions),catalogue,read,
    component(id){const c=catalogue.find(c=>c.id===id);requireThat(c,'WORKSHOP_DEFINITION','Choose a registered definition.');return c;},
    variant(id,finish){const c=this.component(id),v=c.variants.find(v=>v.id===finish);requireThat(v,'WORKSHOP_FINISH','Choose a declared finish for this definition.');return v;},
    recipe(id){requireThat(recipes.has(id),'WORKSHOP_RECIPE','Choose an original registered recipe.');return recipes.get(id);},
    recipeIds:freeze([...recipes.keys()]),manifest:freeze(capture(manifest))});
  entries.add(registry);return registry;
}
