import { projectLocation } from '../../packages/location-view/index.mjs';
import { locationFixture, traversalFixture } from '../location-view/fixtures/protocol-snapshot.mjs';
export function view(change = () => {}, traversing = false) {
  const snapshot = traversing ? traversalFixture() : locationFixture();
  change(snapshot);
  const result = projectLocation(snapshot);
  if (!result.ok) throw Error(JSON.stringify(result.error));
  return result.view;
}
export const pointer = (pointerId, clientX = 0, clientY = 0, pointerType = 'touch') => ({ pointerId, clientX, clientY, pointerType, button: 0, buttons: 1, isPrimary: pointerId === 1 });
