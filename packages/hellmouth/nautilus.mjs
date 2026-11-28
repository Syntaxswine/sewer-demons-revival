import {hellmouthDefinition} from './definition.mjs';
import {bindHellmouthDefinition} from './runtime.mjs';
export const createHellmouthHost=bindHellmouthDefinition(hellmouthDefinition);
export const createHellmouthSlidingHost=bindHellmouthDefinition(hellmouthDefinition,{movementProfile:'disc-slide-v1'});
