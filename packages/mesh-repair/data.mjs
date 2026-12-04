// Host data boundary, deliberately separate from geometric predicates.
import { types } from 'node:util';
import { LIMITS } from './constants.mjs';
import { need } from './errors.mjs';
function stringBytes(s) {
  let bytes = 2;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 34 || c === 92 || [8,9,10,12,13].includes(c)) bytes += 2;
    else if (c < 32) bytes += 6;
    else if (c < 128) bytes++;
    else if (c < 2048) bytes += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i+1 < s.length && s.charCodeAt(i+1) >= 0xdc00 && s.charCodeAt(i+1) <= 0xdfff) { bytes += 4; i++; }
    else if (c >= 0xd800 && c <= 0xdfff) bytes += 6;
    else bytes += 3;
  }
  return bytes;
}
export function detach(value, limits = LIMITS) {
  let nodes = 0, bytes = 0;
  const seen = new Set();
  function charge(n) { need(bytes + n <= limits.bytes, 'DATA_BUDGET'); bytes += n; }
  function copy(v, depth) {
    need(++nodes <= limits.nodes && depth <= limits.depth, 'DATA_BUDGET');
    if (v === null) { charge(4); return null; }
    if (typeof v === 'string') { need(v.length <= limits.bytes, 'DATA_BUDGET'); charge(stringBytes(v)); return v; }
    if (typeof v === 'boolean') { charge(v ? 4 : 5); return v; }
    if (typeof v === 'number') { need(Number.isFinite(v), 'FINITE_NUMBER'); charge(Object.is(v,-0) ? 2 : String(v).length); return v; }
    need(typeof v === 'object' && !types.isProxy(v), 'PLAIN_DATA');
    need(!seen.has(v), 'PLAIN_DATA', '/', 'Repeated object identity or cycle');
    seen.add(v);
    const proto = Object.getPrototypeOf(v), array = Array.isArray(v);
    need(array ? proto === Array.prototype : proto === Object.prototype || proto === null, 'PLAIN_DATA');
    if (array) { const length=Object.getOwnPropertyDescriptor(v,'length')?.value;need(Number.isSafeInteger(length)&&length>=0&&length<=limits.nodes-nodes,'DATA_BUDGET'); }
    const ds = Object.getOwnPropertyDescriptors(v), keys = Reflect.ownKeys(ds);
    need(keys.every(k => typeof k === 'string'), 'PLAIN_DATA');
    if (array) {
      const length = ds.length?.value;
      need(Number.isSafeInteger(length) && length >= 0 && length <= limits.nodes, 'DATA_BUDGET');
      need(keys.length === length + 1, 'PLAIN_DATA');
      charge(2 + Math.max(0,length-1));
      const out = [];
      for (let i=0;i<length;i++) { const d=ds[String(i)]; need(d && 'value' in d && d.enumerable, 'PLAIN_DATA'); out.push(copy(d.value, depth+1)); }
      seen.delete(v); return out;
    }
    charge(2 + Math.max(0, keys.length-1));
    const out = Object.create(proto);
    for (const key of keys) {
      const d = ds[key]; need('value' in d && d.enumerable, 'PLAIN_DATA');
      charge(stringBytes(key) + 1);
      Object.defineProperty(out, key, { value: copy(d.value,depth+1), writable:true, enumerable:true, configurable:true });
    }
    seen.delete(v); return out;
  }
  return copy(value,0);
}
// Canonical JSON preserves -0; no hash or IO is hidden in this serializer.
export function canonical(value, byteLimit = LIMITS.bytes) {
  const chunks=[]; let chunk='', bytes=0;
  function emit(s) { const n=Buffer.byteLength(s); need(bytes+n <= byteLimit,'DATA_BUDGET'); bytes+=n; chunk+=s; if(chunk.length>=4096){chunks.push(chunk);chunk='';} }
  function quoted(s) {
    emit('"');
    for(let i=0;i<s.length;) { let end=Math.min(i+4096,s.length);if(end<s.length&&s.charCodeAt(end-1)>=0xd800&&s.charCodeAt(end-1)<=0xdbff&&s.charCodeAt(end)>=0xdc00&&s.charCodeAt(end)<=0xdfff)end--;emit(JSON.stringify(s.slice(i,end)).slice(1,-1));i=end; }
    emit('"');
  }
  function go(v) {
    if(v===null){emit('null');return;}
    if(typeof v==='number'){need(Number.isFinite(v),'FINITE_NUMBER');emit(Object.is(v,-0)?'-0':String(v));return;}
    if(typeof v==='string'){quoted(v);return;}
    if(typeof v==='boolean'){emit(v?'true':'false');return;}
    if(Array.isArray(v)){emit('[');v.forEach((x,i)=>{if(i)emit(',');go(x);});emit(']');return;}
    emit('{');Object.keys(v).sort().forEach((k,i)=>{if(i)emit(',');quoted(k);emit(':');go(v[k]);});emit('}');
  }
  go(value); if(chunk)chunks.push(chunk); return chunks.join('');
}
export function freeze(value) { if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const v of Object.values(value))freeze(v);Object.freeze(value);}return value; }
export function decode(text) {
  need(typeof text==='string','PLAIN_DATA');need(Buffer.byteLength(text)<=LIMITS.bytes,'DATA_BUDGET');
  // Bound nesting before JSON.parse; quoted braces do not contribute.
  let depth=0,quoted=false,escape=false;
  for(const c of text){if(quoted){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quoted=false;}else if(c==='"')quoted=true;else if(c==='['||c==='{')need(++depth<=LIMITS.depth,'DATA_BUDGET');else if(c===']'||c==='}')depth--;}
  let value;try{value=JSON.parse(text);}catch{need(false,'INVALID_JSON');}
  return detach(value);
}
