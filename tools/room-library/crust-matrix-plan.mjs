// Evidence frames, not a new provider policy or availability declaration.
export const CRUST_MATRIX_ROOT='TheCrust';
export const CRUST_MATRIX_FRAMES=Object.freeze([0,1,2,3].map(quarterTurn=>Object.freeze({
  quarterTurn,translation:Object.freeze({x:[24,40,48,56][quarterTurn],y:[24,40,48,56][quarterTurn],h:2+quarterTurn}),
})));
export const crustCaseId=q=>{if(![0,1,2,3].includes(q))throw Error('Unknown evidence frame');return 'Crust.q'+q;};
