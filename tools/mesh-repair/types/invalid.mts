import {
  MeshRepairError, errorRecord, type RepairMesh, type RepairPlan, type RepairRequest,
} from 'sewer-demons-revival/mesh-repair';

// Each marker requires exactly the following line's diagnostic, with no others.
// TS2554
new MeshRepairError();
// TS2345
new MeshRepairError(42);
// TS2345
new MeshRepairError(undefined);
// TS2345
new MeshRepairError('SCHEMA', 42);
// TS2345
new MeshRepairError('SCHEMA', '/', false);
// TS2345
new MeshRepairError('SCHEMA', null);
// TS2345
new MeshRepairError('SCHEMA', '/', null);
// TS2554
new MeshRepairError('SCHEMA', '/', 'detail', 'extra');

const error = new MeshRepairError('SCHEMA');
// TS2540
error.code = 'OTHER';
// TS2540
error.path = '/other';
// TS2540
error.detail = 'other';
const record = errorRecord(error);
// TS2540
record.code = 'OTHER';
// TS2540
record.path = '/other';
// TS2540
record.detail = 'other';

declare const mesh: RepairMesh;
declare const plan: RepairPlan;
declare const request: RepairRequest;
// TS2540
mesh.positions = [];
// TS2339
mesh.positions.push([0, 0, 0]);
// TS2540
mesh.positions[0][0] = 1;
// TS2542
mesh.corners[0] = {position: 0, normal: 0, uv: 0};
// TS2339
plan.patch.positionChanges.push({});
// TS2542
request.lockedPositions[0] = 0;
