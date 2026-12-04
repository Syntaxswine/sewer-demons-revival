// Exact dyadic arithmetic for the actual finite IEEE inputs. No epsilon tests.
import { need } from './errors.mjs';
const buffer = new ArrayBuffer(8), view = new DataView(buffer);
const abs = n => n < 0n ? -n : n;
export const sign = n => n < 0n ? -1 : n > 0n ? 1 : 0;
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0n);
export const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
export function dyadic(value) {
  need(typeof value === 'number' && Number.isFinite(value), 'FINITE_NUMBER');
  if (value === 0) return { n: 0n, e: 0 };
  view.setFloat64(0, value, false);
  const bits = view.getBigUint64(0, false), exponent = Number((bits >> 52n) & 2047n);
  let n = (bits & ((1n << 52n)-1n)) | (exponent ? 1n << 52n : 0n);
  let e = exponent ? exponent - 1023 - 52 : -1074;
  if (bits >> 63n) n = -n;
  while (n !== 0n && n % 2n === 0n) { n /= 2n; e++; }
  return { n, e };
}
export function createWork(limits) {
  const counts = { intersectionTests: 0, broadPhasePairs: 0, predicateCalls: 0, predicateBitBound: 0 };
  return {
    limits, counts,
    charge(kind, amount = 1) {
      need(Number.isSafeInteger(amount) && amount >= 0, 'WORK_BUDGET', '/work');
      need(counts[kind] + amount <= limits[kind], 'WORK_BUDGET', '/work/' + kind);
      counts[kind] += amount;
    },
    bits(bound) {
      need(bound <= limits.predicateBits, 'PREDICATE_BUDGET', '/work/predicateBits');
      counts.predicateBitBound = Math.max(counts.predicateBitBound, bound);
    },
  };
}
export function space(points, scalars, work) {
  const values = points.flat().concat(scalars).map(dyadic);
  let e = 0;
  for (const value of values) if (value.n !== 0n) e = Math.min(e, value.e);
  const integer = value => {
    const d = dyadic(value);
    if (!d.n) return 0n;
    const bits = abs(d.n).toString(2).length + d.e - e;
    work.bits(bits);
    return d.n << BigInt(d.e - e);
  };
  const vertices = points.map(p => p.map(integer));
  const maxBits = vertices.reduce((n, p) => Math.max(n, ...p.map(v => abs(v).toString(2).length)), 1);
  return { vertices, scalar: integer, e, maxBits };
}
// Charge a conservative bit bound BEFORE composed scalar products. Vertex-only
// degree bounds do not cover an independently large caller policy scalar.
export function boundedProduct(work, ...factors) {
  if (factors.some(n => n === 0n)) return 0n;
  const bits = factors.reduce((sum, n) => sum + abs(n).toString(2).length, 0);
  work.bits(bits);
  return factors.reduce((product, n) => product * n, 1n);
}
export function orient2(a, b, c, work) {
  work.charge('predicateCalls');
  return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
}
export function orient3(a, b, c, d, work) {
  work.charge('predicateCalls');
  return dot(cross(sub(b,a), sub(c,a)), sub(d,a));
}
export function dominant(normal) {
  let index = 0;
  for (let i = 1; i < 3; i++) if (abs(normal[i]) > abs(normal[index])) index = i;
  need(normal[index] !== 0n, 'DEGENERATE_FACE');
  return index;
}
export const project = (p, axis) => p.filter((_, i) => i !== axis);
export function squared(a, b) { const v = sub(a,b); return dot(v,v); }
export function squaredRecord(n, e) {
  let d = 1n;
  if (e >= 0) n <<= BigInt(e * 2); else d <<= BigInt(-e * 2);
  while (n && d > 1n && n % 2n === 0n) { n /= 2n; d /= 2n; }
  if (!n) d = 1n;
  return { numerator: String(n), denominator: String(d) };
}
export function unitNormal(a, b, c) {
  const n = cross(sub(b,a), sub(c,a));
  const largest = n.reduce((m, v) => abs(v) > m ? abs(v) : m, 0n);
  need(largest !== 0n, 'DEGENERATE_FACE');
  const scaled = n.map(v => Number((v << 54n) / largest) / 2**54), length = Math.hypot(...scaled);
  return scaled.map(v => v / length);
}
