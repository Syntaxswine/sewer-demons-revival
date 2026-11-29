import test from 'node:test';
import {bindingStoreRegressionCases} from '../../tools/room-library/bindings-store-regressions.mjs';
for(const [name,run]of Object.entries(bindingStoreRegressionCases))test(name,run);
