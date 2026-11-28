import {createHash} from "../../apps/hellmouth-playtest/platform.mjs";
import catalogueJSON from '../../source/catalogue.json' with {type: 'json'};
export function canonical(value) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  throw Error('Expected bounded plain JSON data');
}
export const digest = value => createHash('sha256').update(canonical(value)).digest('hex');
export const copy = value => JSON.parse(canonical(value));
export function freeze(value) {if (value && typeof value === 'object') {Object.values(value).forEach(freeze); Object.freeze(value);} return value;}
export function fail(code, message = code) {const error = new Error(message); error.code = code; throw error;}
export function requireThat(condition, code, message) {if (!condition) fail(code, message);}
export const catalogue = freeze(catalogueJSON);
export const CONTENT_DIGEST = digest(catalogue);
export const placeIdFor = contentId => `place:${contentId}`;
export const routeIdFor = exitId => `route:${exitId}`;
export const sourceExits = new Map(catalogue.exits.map(exit => [routeIdFor(exit.exitId), exit]));
export const gateIdFor = exit => exit.conditions.length || exit.passageId !== exit.fromContentId ? `gate:${exit.exitId}` : null;
export function randomStream(seed) {
  let state = Number.parseInt(createHash('sha256').update(String(seed)).digest('hex').slice(0, 8), 16) >>> 0;
  return {next() {state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296;}, get state() {return state;}};
}
export function shuffled(values, random) {
  const result = values.slice();
  for (let i = result.length - 1; i > 0; i--) {const j = Math.floor(random.next() * (i + 1)); [result[i], result[j]] = [result[j], result[i]];}
  return result;
}
