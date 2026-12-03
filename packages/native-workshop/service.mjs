import {createWorld} from '@nautilus-engine/core/world';
import {createPartsDocument,openPartsDocument,serializePartsDocument,compileParts,PARTS_LIMITS} from '@nautilus-engine/core/parts';
import {WORKSHOP_LIMITS,WorkshopError,capture,freeze,fields,canonical,byteLength,requireThat as need,failure} from './data.mjs';
import {requireRegistry} from './registry.mjs';

export function allInstances(document) {const rows=[];const visit=xs=>{for(const i of xs){rows.push(i);visit(i.children);}};visit(document.instances);return rows;}
const draftOf=s=>({document:s.document,choices:s.choices,selection:s.selection,nextId:s.nextId,origin:s.origin,modified:s.modified});
export function createStarterDocument() {
  const instances=[];for(let x=4;x<8;x++)for(let y=4;y<8;y++)instances.push({id:`tile${x}-${y}`,definition:{id:'lime-kit:floor',version:'1.0.0'},transform:{x,y,h:0,quarterTurns:0},parameters:{},initial:[],mode:'functional',children:[]});
  return createPartsDocument({world:createWorld({id:'native-workshop',name:'Native parts workshop',widthM:16,depthM:24,floorCount:1,storyHeightM:2.12,groundHeightM:0,heightM:7,minHeightM:-.12}),instances,connections:[]});
}
export async function createWorkshopService({registry,prepare,persistence=null}) {
  requireRegistry(registry);need(typeof prepare==='function','WORKSHOP_PREPARER','Supply the staged presenter capability.');
  need(persistence===null||typeof persistence.save==='function'&&typeof persistence.load==='function','WORKSHOP_PERSISTENCE','Supply both persistence capabilities, or neither.');
  let state=null,activeLease=null,undo=[],redo=[],ticket=0,controller=null,disposed=false,highWater=1,savedRevision=null;
  const listeners=new Set();
  const emit=()=>{for(const fn of listeners)try{fn(state);}catch{/* UI observers cannot roll back accepted state. */}};
  const release=lease=>{if(lease)try{lease.dispose();}catch{/* A trusted disposer cannot replace accepted authored state. */}};
  function compile(draft) {
    const document=openPartsDocument(draft.document),instances=allInstances(document),choices=capture(draft.choices,WORKSHOP_LIMITS.hostBytes);
    need(document.world.floors.length===1&&document.world.floors[0].elevationM===0,'WORKSHOP_GROUND_PROFILE','This reference workshop requires one explicit ground floor at h0; additional floor contexts are unsupported.');
    need(Object.keys(choices).length===instances.length,'WORKSHOP_VISUAL_BINDINGS','Every authored instance needs exactly one declared finish.');
    for(const i of instances){const c=registry.component(i.definition.id);need(i.definition.version===c.version,'WORKSHOP_DEFINITION_IDENTITY','The instance content version does not match the locked registry.');registry.variant(c.id,choices[i.id]);}
    need(draft.selection===null||instances.some(i=>i.id===draft.selection),'WORKSHOP_SELECTION','Selection must name an authored instance.');
    need(Number.isSafeInteger(draft.nextId)&&draft.nextId>=1&&draft.nextId<=1e9,'WORKSHOP_IDS','Invalid authored ID counter.');
    const result=compileParts(document,{definitions:registry.definitions,bodyProfile:{radiusM:.25,heightM:1.75}});
    if(!result.ok){const error=new WorkshopError('WORKSHOP_COMPILE','Public parts compiler refused this candidate; the accepted workspace is unchanged.');error.diagnostics=result.diagnostics;throw error;}
    return {document:freeze(document),scene:result.scene,choices:freeze(choices),selection:draft.selection,nextId:draft.nextId,origin:draft.origin,modified:draft.modified};
  }
  function historyBudget(u,r){need(u.length+r.length<=WORKSHOP_LIMITS.history&&byteLength(canonical([...u,...r]))<=WORKSHOP_LIMITS.historyBytes,'WORKSHOP_HISTORY_BUDGET','History is full. Export your work or explicitly clear history before making another edit.');}
  async function adopt(draft,{expectedRevision,kind='edit',savedIdentity=null}={}) {
    let prepared=null;
    const before=state;
    try {
      need(!disposed,'WORKSHOP_DISPOSED','This workshop is closed.');
      need(expectedRevision===(before?.revision??-1),'WORKSHOP_STALE','The workspace changed. Inspect the current revision before retrying.');
      const candidate=compile(draft);
      if(savedIdentity){need(savedIdentity.sceneId===candidate.scene.id&&canonical(savedIdentity.definitionLocks)===canonical(candidate.scene.definitionLocks),'WORKSHOP_SAVE_IDENTITY','Recompiled content does not match the saved identity/definition locks.');}
      let nextUndo=undo,nextRedo=redo;
      if(kind==='undo'){need(undo.length,'WORKSHOP_HISTORY','Nothing to undo.');nextUndo=undo.slice(0,-1);nextRedo=[...redo,draftOf(before)];}
      else if(kind==='redo'){need(redo.length,'WORKSHOP_HISTORY','Nothing to redo.');nextRedo=redo.slice(0,-1);nextUndo=[...undo,draftOf(before)];}
      else if(kind==='clear-history'){nextUndo=[];nextRedo=[];}
      else if(kind==='edit'&&before){nextUndo=[...undo,draftOf(before)];nextRedo=[];}
      historyBudget(nextUndo,nextRedo);
      const ownTicket=++ticket;controller?.abort();const ownController=new AbortController();controller=ownController;
      prepared=await prepare(freeze({...candidate,revision:(before?.revision??-1)+1}),{signal:ownController.signal});
      need(prepared&&typeof prepared.activate==='function'&&typeof prepared.deactivate==='function'&&typeof prepared.dispose==='function','WORKSHOP_LEASE','Preparation must return an owned reversible presentation lease.');
      need(!disposed&&ownTicket===ticket&&state===before&&!ownController.signal.aborted,'WORKSHOP_STALE_PREPARATION','A newer edit superseded this prepared candidate.');
      try{prepared.activate();}catch(error){try{prepared.deactivate();}catch{/* retained old presenter remains responsible */}throw error;}
      const oldLease=activeLease;activeLease=prepared;prepared=null;undo=nextUndo;redo=nextRedo;
      highWater=Math.max(highWater,candidate.nextId);
      state=freeze({...candidate,nextId:highWater,revision:(before?.revision??-1)+1,undoDepth:undo.length,redoDepth:redo.length});
      release(oldLease);emit();return Object.freeze({ok:true,state});
    }catch(error){release(prepared);return Object.freeze({ok:false,error:failure(error),state,rejectedDraft:draft?freeze(capture(draft)):null});}
  }
  const document=createStarterDocument(),choices=Object.fromEntries(document.instances.map(i=>[i.id,registry.component(i.definition.id).variants[0].id]));
  const initial=await adopt({document,choices,selection:null,nextId:1,origin:'workshop-starter',modified:false},{expectedRevision:-1,kind:'initial'});
  if(!initial.ok)throw new WorkshopError(initial.error.code,initial.error.message);
  async function dispatch(raw) {
    let draft=null;
    try {
      need(!disposed,'WORKSHOP_DISPOSED','This workshop is closed.');
      const c=capture(raw,WORKSHOP_LIMITS.saveBytes);if(c.type!=='load')need(byteLength(canonical(c))<=WORKSHOP_LIMITS.commandBytes,'WORKSHOP_BUDGET','The command exceeds its separate budget.');
      need(c.expectedRevision===state.revision,'WORKSHOP_STALE','The workspace changed. Inspect the current revision before retrying.');
      const expectedRevision=state.revision;
      if(c.type==='undo'||c.type==='redo'||c.type==='clear-history'){
        fields(c,['type','expectedRevision']);const stack=c.type==='undo'?undo:redo;
        need(c.type==='clear-history'||stack.length,'WORKSHOP_HISTORY','There is no matching history entry.');
        draft=c.type==='clear-history'?draftOf(state):stack.at(-1);return await adopt(draft,{expectedRevision,kind:c.type});
      }
      if(c.type==='recipe'){
        fields(c,['type','expectedRevision','recipeId']);const recipe=registry.recipe(c.recipeId);
        draft={document:createPartsDocument({world:createWorld(recipe.world),instances:recipe.instances,connections:recipe.connections}),choices:recipe.visualSelections,selection:null,nextId:highWater,origin:c.recipeId,modified:false};
        return await adopt(draft,{expectedRevision});
      }
      if(c.type==='starter'){
        fields(c,['type','expectedRevision']);const document=createStarterDocument();draft={document,choices:Object.fromEntries(document.instances.map(i=>[i.id,registry.component(i.definition.id).variants[0].id])),selection:null,nextId:highWater,origin:'workshop-starter',modified:false};return await adopt(draft,{expectedRevision});
      }
      if(c.type==='load'){
        fields(c,['type','expectedRevision','text']);const save=capture(c.text,WORKSHOP_LIMITS.saveBytes);
        fields(save,['kind','version','registry','document','host','compiledIdentity']);
        need(save.kind==='revival-native-workshop-save'&&save.version===1&&canonical(save.registry)===canonical(registry.reference),'WORKSHOP_SAVE_REGISTRY','This save needs its exact registered kit and resource identities.');
        need(byteLength(canonical(save.host))<=PARTS_LIMITS.hostBytes,'WORKSHOP_BUDGET','Saved host data exceeds the unchanged public host budget.');
        fields(save.host,['choices','selection','nextId','origin','modified','history']);
        need(save.host.history==='not-serialized'&&typeof save.host.origin==='string'&&['workshop-starter',...registry.recipeIds].includes(save.host.origin)&&typeof save.host.modified==='boolean','WORKSHOP_SAVE_HOST','Unsupported host context/history semantics.');
        fields(save.compiledIdentity,['sceneId','definitionLocks']);
        need(Number.isSafeInteger(save.host.nextId)&&save.host.nextId>=1&&save.host.nextId<=1e9,'WORKSHOP_IDS','Invalid saved authored ID counter.');
        draft={document:save.document,...save.host};delete draft.history;draft.nextId=Math.max(highWater,draft.nextId);
        return await adopt(draft,{expectedRevision,savedIdentity:save.compiledIdentity});
      }
      draft=capture(draftOf(state));const rows=allInstances(draft.document);
      if(c.type==='select'){
        fields(c,['type','expectedRevision','instanceId']);draft.selection=c.instanceId;return await adopt(draft,{expectedRevision,kind:'selection'});
      }
      if(c.type==='place'){
        fields(c,['type','expectedRevision','definitionId','transform','parameters','finish'],['type','expectedRevision','definitionId','transform']);const component=registry.component(c.definitionId);
        let number=highWater,id;do{id='authored-'+number++;}while(rows.some(i=>i.id===id));need(number<=1e9,'WORKSHOP_IDS','Authored identity budget exhausted.');
        draft.document.instances.push({id,definition:{id:component.id,version:component.version},transform:c.transform,parameters:c.parameters??{},initial:[],mode:'functional',children:[]});draft.choices[id]=c.finish??component.variants[0].id;draft.selection=id;draft.nextId=number;
      }else if(c.type==='edit'){
        fields(c,['type','expectedRevision','instanceId','transform','parameters','finish'],['type','expectedRevision','instanceId']);const i=rows.find(i=>i.id===c.instanceId);need(i,'WORKSHOP_INSTANCE','Select an existing authored instance.');
        need(['transform','parameters','finish'].some(k=>Object.hasOwn(c,k)),'WORKSHOP_FIELDS','Supply an explicit supported edit.');
        if(Object.hasOwn(c,'transform'))i.transform=c.transform;if(Object.hasOwn(c,'parameters'))i.parameters=c.parameters;if(Object.hasOwn(c,'finish'))draft.choices[i.id]=c.finish;
      }else if(c.type==='delete'){
        fields(c,['type','expectedRevision','instanceId']);const removed=[];const remove=xs=>{const index=xs.findIndex(i=>i.id===c.instanceId);if(index>=0){const [item]=xs.splice(index,1);removed.push(item,...allInstances({instances:item.children}));return true;}return xs.some(i=>remove(i.children));};
        need(remove(draft.document.instances),'WORKSHOP_INSTANCE','Select an existing authored instance.');const ids=new Set(removed.map(i=>i.id));
        need(!draft.document.connections.some(c=>ids.has(c.from.instanceId)||ids.has(c.to?.instanceId)),'WORKSHOP_CONNECTION','This instance has authored connections; preserve them and edit the complete document explicitly.');
        for(const id of ids)delete draft.choices[id];if(ids.has(draft.selection))draft.selection=null;
      }else throw new WorkshopError('WORKSHOP_COMMAND','Choose a supported workshop command.');
      draft.document.revision++;draft.modified=true;return await adopt(draft,{expectedRevision});
    }catch(error){return Object.freeze({ok:false,error:failure(error),state,rejectedDraft:draft?freeze(capture(draft)):null});}
  }
  function exportSave(){need(!disposed,'WORKSHOP_DISPOSED','This workshop is closed.');const host={choices:state.choices,selection:state.selection,nextId:highWater,origin:state.origin,modified:state.modified,history:'not-serialized'};
    need(byteLength(canonical(host))<=PARTS_LIMITS.hostBytes,'WORKSHOP_BUDGET','Host save budget exceeded.');
    const save={kind:'revival-native-workshop-save',version:1,registry:registry.reference,document:JSON.parse(serializePartsDocument(state.document)),host,compiledIdentity:{sceneId:state.scene.id,definitionLocks:state.scene.definitionLocks}};
    return canonical(capture(save,WORKSHOP_LIMITS.saveBytes));
  }
  return Object.freeze({dispatch,exportSave,read:()=>state,
    inspect:()=>freeze({disposed,revision:state.revision,savedRevision,undoDepth:undo.length,redoDepth:redo.length,subscribers:listeners.size,historySerialized:false,registryId:registry.reference.id}),
    subscribe(fn){need(!disposed&&typeof fn==='function','WORKSHOP_SUBSCRIPTION','Supply a live observer.');listeners.add(fn);return()=>listeners.delete(fn);},
    async save(){const before=state;try{need(persistence&&!disposed,'WORKSHOP_PERSISTENCE','No live checkpoint store is available.');const text=exportSave();need(await persistence.save(text)===true,'WORKSHOP_SAVE_DECLINED','Checkpoint storage declined the save.');need(!disposed&&state===before,'WORKSHOP_STALE_SAVE','The saved snapshot was superseded; the current workspace is not marked saved.');savedRevision=state.revision;return Object.freeze({ok:true,state,text});}catch(error){return Object.freeze({ok:false,state,error:failure(error)});}},
    async reopen(){const before=state;try{need(persistence&&!disposed,'WORKSHOP_PERSISTENCE','No live checkpoint store is available.');const text=await persistence.load();return await dispatch({type:'load',expectedRevision:before.revision,text});}catch(error){return Object.freeze({ok:false,state,error:failure(error)});}},
    dispose(){if(disposed)return;disposed=true;++ticket;controller?.abort();listeners.clear();release(activeLease);activeLease=null;undo=[];redo=[];}
  });
}
