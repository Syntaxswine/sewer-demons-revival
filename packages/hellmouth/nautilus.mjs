import {hellmouthDefinition} from './definition.mjs';
import {bindHellmouthDefinition} from './runtime.mjs';
export const createHellmouthHost=bindHellmouthDefinition(hellmouthDefinition);
