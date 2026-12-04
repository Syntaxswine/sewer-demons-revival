// Error metadata is captured privately; refusal never inspects a hostile throw.
const metadata = new WeakMap();
export class MeshRepairError extends Error {
  constructor(code, path = '/', detail = '') {
    super(code);
    this.name = 'MeshRepairError';
    this.code = code;
    this.path = path;
    this.detail = detail;
    metadata.set(this, Object.freeze({ code, path, detail }));
  }
}
export function need(condition, code, path = '/', detail = '') {
  if (!condition) throw new MeshRepairError(code, path, detail);
}
export function errorRecord(value) {
  return metadata.get(value) ?? Object.freeze({ code: 'MESH_REPAIR_REFUSED', path: '/', detail: '' });
}
