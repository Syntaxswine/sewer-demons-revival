import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleReferences} from '../../tools/browser/modules.mjs';
test('browser graph reads real ESM bindings across lines and ignores shader/prose/comment/regex lookalikes',()=>{
  const text="/* import bad from 'comment'; */ import {x,\n y} from '@sdk/world'; export {x} from './next.js'; export * from './more.js';\nconst p='process.env and import fake from bad';const pattern=()=>/[\"']/g; const shader=`export * from 'not-a-module'`; // Buffer.byteLength(fake)\nimport './style.css'; import data from './data.json' with {type:'json'};import('./optional.js');some.import('not-an-esm-import');";
  assert.deepEqual(moduleReferences(text),{references:['@sdk/world','./next.js','./more.js','./style.css','./data.json','./optional.js'],nodeGlobals:[]});
});
test('browser graph refuses computed imports and identifies actual Node globals, preserving source input',()=>{
  assert.throws(()=>moduleReferences("import('./'+name)"),/COMPUTED_BROWSER_IMPORT_UNSUPPORTED/);
  assert.deepEqual(moduleReferences('process.env.MODE;Buffer.byteLength(value);require("x");').nodeGlobals,['process','Buffer','require']);
});
