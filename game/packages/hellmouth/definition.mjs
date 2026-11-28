import definition from './compiled-definition.json' with {type:'json'};
import selection from '../../source/hellmouth-selection.json' with {type:'json'};
import {digest,freeze,requireThat} from '../campaign/data.mjs';
requireThat(digest(definition)===selection.productionGeometry.definitionDigest,'COMPILED_DEFINITION_IDENTITY');
export const hellmouthDefinition=freeze(definition);
export const hellmouthSelection=freeze(selection);
