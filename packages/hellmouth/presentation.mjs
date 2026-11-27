// Selected original prose, not a Twee renderer. See source/hellmouth-selection.json.
const prose = {
  Hellmouth:{passageId:'Hellmouth',title:'Hellmouth',description:'The sewer does not end. It arrives. The brick throat you came down by widens, and loses its brick, and opens — all at once you understand it — into a mouth: a vault of fused bone for a jaw, dripstone for teeth, and pouring out of it the warm wet wind that is breath.'},
  TheArrivals:{passageId:'TheArrivals',title:'The Arrivals',description:'To one side of the throat the mouth does its bookkeeping, and holds what it has not yet sorted. It is a waiting-room — and that is the horror of it: a cold bone lobby with worn benches and bad light, a clerkish thing with too many eyes turning the pages of a ledger, and a holding-pen of the newly-taken.'},
  TheThroat:{passageId:'TheThroat',title:'The Throat',description:'The mouth narrows, at its back, into throat. The floor tilts; the bone underfoot goes soft and wet and unmistakably red, faintly moving, warm through your boots. A flight of stairs has been cut into the throat-stone, switchbacking down past the last of the teeth into firelight and smoke.'}
};
export function describePlace(placeId) {return prose[placeId.replace(/^place:/,'')];}
export const unsupportedActions={
  'place:Hellmouth':[{actionId:'Hellmouth:exit:1',label:'Back into the mortal sewer',status:'unsupported',reason:'The passage beyond this map is not yet connected.'}],
  'place:TheArrivals':[{actionId:'TheIndenture:work-bargains',label:'Speak at the counter',status:'unsupported',reason:'The work bargains are not yet available.'}],
  'place:TheThroat':[
    {actionId:'TheThroat:listen',label:'Listen to the voice in the red dark',status:'unsupported',reason:'This conversation is not yet available.'},
    {actionId:'TheThroat:exit:1',label:'Touch the uvula',status:'unsupported',reason:'The swallow is not yet available.'}
  ]
};
