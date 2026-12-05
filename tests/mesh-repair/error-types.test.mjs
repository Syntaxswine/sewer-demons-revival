import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshRepairError, errorRecord } from 'sewer-demons-revival/mesh-repair';

test('public error constructor and captured metadata agree for one, two and three arguments', () => {
  for (const [args, expected] of [
    [['SCHEMA'], {code:'SCHEMA', path:'/', detail:''}],
    [['SCHEMA','/request'], {code:'SCHEMA', path:'/request', detail:''}],
    [['SCHEMA','/request','Selection required'], {code:'SCHEMA', path:'/request', detail:'Selection required'}],
    [['SCHEMA',undefined,undefined], {code:'SCHEMA', path:'/', detail:''}],
  ]) {
    const error = new MeshRepairError(...args);
    assert.ok(error instanceof Error);
    assert.ok(error instanceof MeshRepairError);
    assert.equal(error.name, 'MeshRepairError');
    assert.equal(error.message, expected.code);
    assert.deepEqual({code:error.code, path:error.path, detail:error.detail}, expected);
    const record = errorRecord(error);
    assert.deepEqual(record, expected);
    assert.ok(Object.isFrozen(record));
    assert.throws(() => { record.code = 'changed'; }, TypeError);
    // Runtime fields are ordinary JS fields; errorRecord retains private originals.
    error.code = 'changed';
    assert.deepEqual(errorRecord(error), expected);
  }
  assert.deepEqual(errorRecord(new Error('foreign')), {code:'MESH_REPAIR_REFUSED', path:'/', detail:''});
});
