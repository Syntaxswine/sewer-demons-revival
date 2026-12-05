import {
  MeshRepairError, errorRecord, inspectMesh, planRepair, applyRepair,
  restoreRepair, type RepairMesh, type RepairRequest, type RepairResult,
} from 'sewer-demons-revival/mesh-repair';

const one = new MeshRepairError('SCHEMA');
const two = new MeshRepairError('SCHEMA', '/request');
const three = new MeshRepairError('SCHEMA', '/request', 'Selection required');
const defaults = new MeshRepairError('SCHEMA', undefined, undefined);
const standardError: Error = three;
const metadata: Readonly<{code: string; path: string; detail: string}> = errorRecord(three);
const strings: readonly string[] = [one.code, two.path, three.detail, defaults.path, metadata.code];

declare const mesh: RepairMesh;
declare const request: RepairRequest;
const inspection = inspectMesh(mesh);
const result: RepairResult = applyRepair(mesh, planRepair(mesh, request));
const restored: RepairMesh = restoreRepair(result, inspection.inputId);
const positions: readonly (readonly [number, number, number])[] = restored.positions;
void [standardError, strings, positions];
