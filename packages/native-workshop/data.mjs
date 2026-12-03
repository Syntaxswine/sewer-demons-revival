// Host envelopes only. Parts definitions/documents remain behind the public core.
export const WORKSHOP_LIMITS = Object.freeze({saveBytes:8_000_000, hostBytes:1_000_000, history:32, historyBytes:4_000_000, commandBytes:32_000, nodes:100_000, depth:24});
export class WorkshopError extends Error {
  constructor(code,message,details={}) {super(message);this.name='WorkshopError';this.code=code;this.details=details;}
}
export function requireThat(ok,code,message,details) {if(!ok)throw new WorkshopError(code,message,details);}
export const byteLength=s=>new TextEncoder().encode(s).length;
export function capture(input,limit=WORKSHOP_LIMITS.saveBytes) {
  if(typeof input==='string') {requireThat(byteLength(input)<=limit,'WORKSHOP_BUDGET','The complete input exceeds its byte budget.');try{input=JSON.parse(input);}catch{throw new WorkshopError('WORKSHOP_JSON','Supply complete valid JSON.');}}
  let count=0,characters=0;const active=new Set();
  function visit(v,depth) {
    requireThat(depth<=WORKSHOP_LIMITS.depth&&++count<=WORKSHOP_LIMITS.nodes,'WORKSHOP_BUDGET','The input exceeds its structural budget.');
    if(v===null||typeof v==='boolean')return v;
    if(typeof v==='number'){requireThat(Number.isFinite(v),'WORKSHOP_DATA','Only finite numbers are supported.');return v;}
    if(typeof v==='string'){characters+=v.length;requireThat(characters<=limit&&!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(v),'WORKSHOP_DATA','Use bounded valid Unicode data.');return v;}
    requireThat(v&&typeof v==='object'&&!active.has(v),'WORKSHOP_DATA','Supply acyclic plain data without functions.');
    const array=Array.isArray(v),prototype=Object.getPrototypeOf(v);
    requireThat(array||prototype===Object.prototype||prototype===null,'WORKSHOP_DATA','Supply plain records and arrays.');
    active.add(v);const out=array?[]:Object.create(null),keys=Reflect.ownKeys(v);
    for(const key of keys) {
      if(array&&key==='length')continue;
      requireThat(typeof key==='string','WORKSHOP_DATA','Symbol properties are unsupported.');characters+=key.length;
      requireThat(characters<=limit,'WORKSHOP_BUDGET','Property names exceed the input budget.');
      const d=Object.getOwnPropertyDescriptor(v,key);requireThat(d&&d.enumerable&&Object.hasOwn(d,'value'),'WORKSHOP_DATA','Getters and hidden fields are unsupported.');
      if(array)requireThat(/^(0|[1-9][0-9]*)$/.test(key)&&Number(key)===out.length,'WORKSHOP_DATA','Use dense ordered arrays.');
      out[key]=visit(d.value,depth+1);
    }
    if(array)requireThat(Object.getOwnPropertyDescriptor(v,'length')?.value===out.length,'WORKSHOP_DATA','Sparse arrays are unsupported.');
    active.delete(v);return out;
  }
  const value=visit(input,0);requireThat(byteLength(JSON.stringify(value))<=limit,'WORKSHOP_BUDGET','The serialized input exceeds its byte budget.');return value;
}
export function fields(value,allowed,required=allowed) {requireThat(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>allowed.includes(k))&&required.every(k=>Object.hasOwn(value,k)),'WORKSHOP_FIELDS','Supply only the declared complete fields.');}
export function freeze(value) {if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
export function canonical(value) {const order=v=>Array.isArray(v)?v.map(order):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,order(v[k])])):v;return JSON.stringify(order(value));}
export async function sha256(value) {const bytes=typeof value==='string'?new TextEncoder().encode(value):value;return [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');}
export function failure(error) {
  // Inspect own data only; a provider may throw an arbitrary hostile value.
  const own=k=>{try{const d=Object.getOwnPropertyDescriptor(error,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;}catch{return undefined;}};
  const code=own('code'),message=own('message');let diagnostics=[];
  try{diagnostics=capture(own('diagnostics')??[],32_000);}catch{/* no untrusted error traversal */}
  return freeze({code:typeof code==='string'&&/^[A-Z0-9_]{1,96}$/.test(code)?code:'WORKSHOP_REFUSED',message:typeof message==='string'&&message.length<=2048?message:'The candidate was refused. The accepted workspace is unchanged.',diagnostics});
}
