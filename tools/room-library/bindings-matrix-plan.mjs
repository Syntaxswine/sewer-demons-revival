// Evidence plan only; no runtime/profile or FIRST coverage change.
export const BINDING_MATRIX_ROOTS=Object.freeze(['TheCooling','TheTallowStore']);
export const BINDING_MATRIX_FRAMES=Object.freeze([0,1,2,3].map(q=>Object.freeze({quarterTurn:q,translation:Object.freeze({x:[24,40,48,56][q],y:[24,40,48,56][q],h:2+q})})));
export const bindingCaseId=(root,q)=>(root==='TheCooling'?'Cooling':root==='TheTallowStore'?'Tallow':'invalid')+'.q'+q;
