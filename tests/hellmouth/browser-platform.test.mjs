import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash as nodeHash} from 'node:crypto';
import {sha256,createHash,byteLength,randomUUID} from '../../apps/hellmouth-playtest/platform.mjs';
test('browser synchronous content identity and UTF8 budgets exactly match Node at padding/Unicode/large-save boundaries',()=>{
  const cases=['','abc','\u0000','The Word / 魔 / 🜏','\ud800','\udc00',...'x'.repeat(130).split('').map((_,i)=>'x'.repeat(i)),'a'.repeat(1_000_000),'é'.repeat(4_000_000)];
  for(const text of cases) {assert.equal(sha256(text),nodeHash('sha256').update(text).digest('hex'));assert.equal(byteLength(text),Buffer.byteLength(text));}
  assert.throws(()=>sha256('é'.repeat(4_000_001)),/BROWSER_HASH_BUDGET/);
});
test('browser hash adapter preserves the used synchronous API and refuses unsupported encodings/input',()=>{
  assert.equal(createHash('sha256').update('a').update('bc').digest('hex'),nodeHash('sha256').update('abc').digest('hex'));
  assert.throws(()=>createHash('md5'));assert.throws(()=>createHash('sha256').update(new Uint8Array(3)));assert.throws(()=>byteLength(undefined));
  const closed=createHash('sha256');closed.digest('hex');assert.throws(()=>closed.update('x'));assert.throws(()=>closed.digest('hex'));
  assert.match(randomUUID(),/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
