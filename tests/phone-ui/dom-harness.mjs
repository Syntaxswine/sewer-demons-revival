/** A minimal event/ownership harness, not a layout engine or browser proof. */
class Target {
  listeners = new Map();
  addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type,new Set());this.listeners.get(type).add(fn); }
  removeEventListener(type, fn) { this.listeners.get(type)?.delete(fn); }
  get listenerCount() { return [...this.listeners.values()].reduce((n,set)=>n+set.size,0); }
}
class Element extends Target {
  children=[];parentNode=null;attributes=new Map();style={};disabled=false;hidden=false;className='';captures=new Set();moves=0;_text='';
  constructor(doc,tag) { super();this.ownerDocument=doc;this.tagName=tag.toUpperCase();this.rect={left:210,top:600,width:160,height:64};doc.nodes.push(this); }
  setAttribute(name,value){this.attributes.set(name,String(value));}
  getAttribute(name){return this.attributes.get(name)??null;}
  append(...nodes){for(const node of nodes)this.insertBefore(node,null);}
  insertBefore(node,before){if(node===before)return;if(node.parentNode){node.moves++;node.remove();}const i=before?this.children.indexOf(before):-1;if(i<0)this.children.push(node);else this.children.splice(i,0,node);node.parentNode=this;}
  remove(){if(this.parentNode){const i=this.parentNode.children.indexOf(this);if(i>=0)this.parentNode.children.splice(i,1);this.parentNode=null;}}
  contains(node){for(let p=node;p;p=p.parentNode)if(p===this)return true;return false;}
  get isConnected(){for(let p=this;p;p=p.parentNode)if(p===this.ownerDocument)return true;return false;}
  set textContent(value){this._text=String(value);for(const child of this.children)child.parentNode=null;this.children=[];}
  get textContent(){return this._text+this.children.map(child=>child.textContent).join('');}
  set innerHTML(_){throw Error('HTML execution is forbidden in phone chrome');}
  getBoundingClientRect(){const r=this.rect;return {...r,x:r.left,y:r.top,right:r.left+r.width,bottom:r.top+r.height};}
  setPointerCapture(id){this.captures.add(id);}
  hasPointerCapture(id){return this.captures.has(id);}
  releasePointerCapture(id){this.captures.delete(id);}
  focus(){this.ownerDocument.activeElement=this;}
}
export function dom(width=390,height=844){
  const win=new Target(),doc=new Target();doc.nodes=[];doc.defaultView=win;doc.hidden=false;doc.visibilityState='visible';doc.children=[];doc.activeElement=null;
  doc.createElement=tag=>new Element(doc,tag);
  const root=doc.createElement('main');root.parentNode=doc;doc.children.push(root);
  const viewport=doc.createElement('canvas');viewport.rect={left:0,top:0,width,height};viewport.style.touchAction='none';
  const sentinel=doc.createElement('aside');sentinel.textContent='Borrowed app content';root.append(viewport,sentinel);
  return {win,doc,root,viewport,sentinel};
}
export function emit(target,type,fields={}){
  if(type==='lostpointercapture')target.captures?.delete(fields.pointerId ?? 1);
  const event={type,target,button:0,buttons:1,pointerType:'touch',pointerId:1,isPrimary:(fields.pointerId??1)===1,clientX:0,clientY:0,detail:1,defaultPrevented:false,
    preventDefault(){this.defaultPrevented=true;},...fields};
  for(let node=target;node;node=node.parentNode){event.currentTarget=node;for(const fn of [...(node.listeners.get(type)??[])])fn(event);}
  return event;
}
export function find(root,attribute,value){
  if(root.getAttribute?.(attribute)===value)return root;
  for(const node of root.children??[]){const result=find(node,attribute,value);if(result)return result;}
  return null;
}
export function tap(node,id=5){const b=node.getBoundingClientRect(),point={pointerId:id,clientX:b.left+b.width/2,clientY:b.top+b.height/2};emit(node,'pointerdown',point);emit(node,'pointerup',point);emit(node,'click',{...point,detail:1});}
