import {createHash} from 'node:crypto';

export const ROOM_LIMITS=Object.freeze({bytes:8_000_000,nodes:250_000,depth:28,archetypes:128,geometryFiles:128,supports:2048,blockers:4096,ports:64,anchors:128,relations:2048,diagnostics:8192,attempts:32,pathChecks:8192,coverageWork:5_000_000});
export const ROOM_BODY_PROFILE=Object.freeze({bodyProfileId:'human-standing-175-v1',heightM:1.75,radiusM:.25,speedMps:2.4,footprintM:Object.freeze({x:.5,y:.5})});
export class RoomLibraryError extends TypeError {
  constructor(code,path,message=code){super(message);this.name='RoomLibraryError';this.code=code;this.path=path;this.diagnostics=Object.freeze([Object.freeze({code,path,message})]);}
}
export const need=(condition,code,path,message)=>{if(!condition)throw new RoomLibraryError(code,path,message);};
export function freeze(value){if(value&&typeof value==='object'){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value;}

// Refuse cycles, accessors, custom prototypes and sparse/exotic arrays before
// canonicalization can call a getter or walk an unbounded object graph.
export function data(input,{maxBytes=ROOM_LIMITS.bytes}={}) {
  if(typeof input==='string'){
    need(Buffer.byteLength(input)<=maxBytes,'DATA_BUDGET','/');
    try{input=JSON.parse(input);}catch{throw new RoomLibraryError('INVALID_JSON','/','Expected a complete JSON artifact.');}
  }
  let nodes=0,rawBytes=0;const active=new Set();
  const count=value=>{rawBytes+=Buffer.byteLength(value);need(rawBytes<=maxBytes,'DATA_BUDGET','/');};
  function visit(value,path,depth){
    need(++nodes<=ROOM_LIMITS.nodes&&depth<=ROOM_LIMITS.depth,'DATA_BUDGET',path);
    if(typeof value==='string'){count(value);return value;}
    if(value===null||typeof value==='boolean')return value;
    if(typeof value==='number'){need(Number.isFinite(value),'INVALID_NUMBER',path);return value===0?0:value;}
    need(value&&typeof value==='object','PLAIN_DATA_REQUIRED',path);
    need(!active.has(value),'CYCLIC_DATA',path);active.add(value);
    const array=Array.isArray(value),keys=Reflect.ownKeys(value);
    need(array||[Object.prototype,null].includes(Object.getPrototypeOf(value)),'PLAIN_DATA_REQUIRED',path);
    need(keys.every(k=>typeof k==='string'),'PLAIN_DATA_REQUIRED',path);
    if(array)need(value.length<=ROOM_LIMITS.nodes&&keys.length===value.length+1&&keys.includes('length'),'DENSE_ARRAY_REQUIRED',path);
    const output=array?[]:{};
    for(const key of keys){
      if(array&&key==='length')continue;
      count(key);
      if(array)need(/^(?:0|[1-9][0-9]*)$/.test(key)&&Number(key)<value.length,'DENSE_ARRAY_REQUIRED',path);
      const property=Object.getOwnPropertyDescriptor(value,key);
      need(property.enumerable&&Object.hasOwn(property,'value'),'PLAIN_DATA_REQUIRED',path+'/'+key);
      Object.defineProperty(output,key,{value:visit(property.value,path+'/'+key,depth+1),enumerable:true,writable:true,configurable:true});
    }
    active.delete(value);return output;
  }
  const result=visit(input,'',0);need(Buffer.byteLength(canonical(result))<=maxBytes,'DATA_BUDGET','/');return result;
}
export function canonical(value){
  if(value===null||typeof value!=='object')return JSON.stringify(value);
  if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
  return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+canonical(value[key])).join(',')+'}';
}
export const hashBytes=value=>createHash('sha256').update(value).digest('hex');
export const hashData=value=>hashBytes(canonical(value));
export const canonicalRoomData=value=>canonical(data(value));
export const digestRoomData=value=>hashData(data(value));
export const copy=value=>data(value);
export function fields(value,required,path,optional=[]){
  need(value&&typeof value==='object'&&!Array.isArray(value),'OBJECT_REQUIRED',path);
  need(Object.keys(value).every(k=>required.includes(k)||optional.includes(k))&&required.every(k=>Object.hasOwn(value,k)),'RECORD_FIELDS',path);
}
export function array(value,max,path){need(Array.isArray(value)&&value.length<=max,'ARRAY_BUDGET',path);return value;}
export function text(value,path,max=2048){need(typeof value==='string'&&value.length>0&&value.length<=max,'TEXT_REQUIRED',path);return value;}
export function id(value,path){need(typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,191}$/.test(value),'IDENTIFIER_REQUIRED',path);return value;}
export function number(value,path,min=-4096,max=4096){need(Number.isFinite(value)&&value>=min&&value<=max,'INVALID_NUMBER',path);return value;}
export function ids(value,path,{max=128,empty=true}={}){array(value,max,path);need(empty||value.length>0,'EMPTY_IDS',path);value.forEach((v,i)=>id(v,path+'/'+i));need(new Set(value).size===value.length,'DUPLICATE_ID',path);return value;}
export function unique(records,key,path){const seen=new Set();records.forEach((r,i)=>{need(r&&typeof r==='object'&&!Array.isArray(r),'OBJECT_REQUIRED',path+'/'+i);id(r[key],path+'/'+i+'/'+key);need(!seen.has(r[key]),'DUPLICATE_ID',path+'/'+i+'/'+key);seen.add(r[key]);});return new Map(records.map(r=>[r[key],r]));}
export function point(p,path){fields(p,['x','y','h'],path);for(const axis of ['x','y','h'])number(p[axis],path+'/'+axis);return p;}
export function box(b,path,{flat=false}={}){fields(b,['min','max'],path);point(b.min,path+'/min');point(b.max,path+'/max');need(b.min.x<b.max.x&&b.min.y<b.max.y&&(flat?b.min.h<=b.max.h:b.min.h<b.max.h),'INVALID_BOUNDS',path);return b;}
export const inside=(p,b)=>['x','y','h'].every(a=>p[a]>=b.min[a]&&p[a]<=b.max[a]);
export const overlap=(a,b)=>['x','y','h'].every(k=>a.min[k]<b.max[k]&&a.max[k]>b.min[k]);
export function relativePath(value,path){text(value,path,256);need(value.split('/').every(p=>p&&p!=='.'&&p!=='..'&&/^[A-Za-z0-9._-]+$/.test(p)&&!p.endsWith('.')),'RELATIVE_PATH_REQUIRED',path);return value;}
export function fileRef(value,path){fields(value,['path','sha256'],path);relativePath(value.path,path+'/path');need(/^[a-f0-9]{64}$/.test(value.sha256),'HASH_REQUIRED',path+'/sha256');return value;}
export const order=(a,b)=>a<b?-1:a>b?1:0;
