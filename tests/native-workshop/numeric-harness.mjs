// Test-only DOM/number-constraint model and visual lease double. No layout,
// native browser constraint-validation, IndexedDB, material or GPU claim.
class Element {
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.parentNode=null;this.listeners=new Map();this.attrs=new Map();this.dataset={};this._value=null;this._text='';this.disabled=false;this.hidden=false;}
  appendChild(node){node.remove();this.children.push(node);node.parentNode=this;return node;}
  remove(){if(this.parentNode){const a=this.parentNode.children;a.splice(a.indexOf(this),1);this.parentNode=null;}}
  replaceChildren(...nodes){for(const node of this.children)node.parentNode=null;this.children=[];this._value=null;for(const node of nodes)this.appendChild(node);}
  set textContent(value){this.replaceChildren();this._text=String(value);}
  get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
  set value(value){this._value=String(value);}
  get value(){return this._value??(this.tagName==='SELECT'?this.children[0]?.value??'':'');}
  setAttribute(k,v){this.attrs.set(k,String(v));}
  getAttribute(k){return this.attrs.get(k)??null;}
  removeAttribute(k){this.attrs.delete(k);}
  addEventListener(type,fn){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn);}
  removeEventListener(type,fn){this.listeners.get(type)?.delete(fn);}
  contains(node){for(let n=node;n;n=n.parentNode)if(n===this)return true;return false;}
  closest(selector){for(let n=this;n;n=n.parentNode)if(selector==='button[data-part-id]'&&n.tagName==='BUTTON'&&n.dataset.partId)return n;return null;}
  get validity(){
    const n=Number(this.value),number=this.tagName==='INPUT'&&this.type==='number'&&this.value!=='';
    const badInput=number&&!Number.isFinite(n),rangeUnderflow=number&&this.min!==undefined&&n<Number(this.min),rangeOverflow=number&&this.max!==undefined&&n>Number(this.max);
    const step=Number(this.step??1),base=Number(this.min??0),q=(n-base)/step;
    const stepMismatch=number&&!badInput&&this.step!=='any'&&Number.isFinite(q)&&Math.abs(q-Math.round(q))>1e-8;
    return {badInput,rangeUnderflow,rangeOverflow,stepMismatch,valid:!(badInput||rangeUnderflow||rangeOverflow||stepMismatch)};
  }
  checkValidity(){return this.tagName==='FORM'?descendants(this).every(n=>n.checkValidity()):this.validity.valid;}
}
export function descendants(root){return root.children.flatMap(n=>[n,...descendants(n)]);}
export function emit(target,type){const event={target,preventDefault(){}};for(let n=target;n;n=n.parentNode)for(const fn of n.listeners.get(type)??[])fn(event);}
export function formSubmit(form){if(!form.checkValidity())return false;emit(form,'submit');return true;}
export function byLabel(root,label){const row=descendants(root).find(n=>n.tagName==='LABEL'&&n._text===label);if(!row)throw Error('Missing label: '+label);return row.children[0];}
export function installDom(){
  const saved=new Map(),set=(key,value)=>{saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});};
  const root=new Element('div'),events=new Element('window');set('document',{createElement:tag=>new Element(tag)});set('addEventListener',events.addEventListener.bind(events));set('removeEventListener',events.removeEventListener.bind(events));
  return {root,restore(){for(const [key,value] of saved){if(value)Object.defineProperty(globalThis,key,value);else delete globalThis[key];}}};
}
export async function settled(root){for(let i=0;i<200;i++){if(!descendants(root).some(n=>n.getAttribute('aria-busy')==='true'))return;await new Promise(r=>setTimeout(r,5));}throw Error('Bounded mounted-form submission did not settle.');}
// Only this visual boundary is replaced by the test loader. Registry, service,
// selected bytes and public compiler are the actual installed implementations.
export function createWorkshopPresenter(){return {prepare:async()=>({activate(){},deactivate(){},dispose(){}}),inspect:()=>({headlessVisualDouble:true}),workspace(){},roomView(){},fit(){},setClay(){},cancelPreview(){},showPreview:async()=>({ok:true}),dispose(){}};}
