import { createSupportedWalkPolicy, walkSupportedActor } from '@nautilus-engine/map-core/interactions';

// The Toolbox stair binding gives other hosts the authored end supports. The
// playtest uses its measured grade with the SDK's input-driven supported walker.
export function bindGradeWalking(scene, queries) {
  const [grade] = scene.interactions.stairs;
  const [upperPad, top, bottom, lowerPad] = grade.path;
  const rails = ['grade.guard.0', 'grade.guard.1'].map(partId => scene.renderBindings.find(binding =>
    binding.instanceId === 'larder-grade' && binding.partId === partId && binding.type === 'box'));
  const [left, right] = rails;
  if (!left || !right) throw new Error('The walked grade needs its compiled stone rails.');
  const planes = [lowerPad.y, bottom.y, top.y, upperPad.y];
  const policy = createSupportedWalkPolicy();
  const geometryKey = `${scene.id}/larder-grade`;
  const noSupport = { ok: false, code: 'NO_SUPPORT', reason: 'Stay on the stone run between its rails.' };
  const limits = radius => [left.bounds.max.x + radius, right.bounds.min.x - radius];
  const height = y => y <= bottom.y ? bottom.h : y >= top.y ? top.h :
    bottom.h + (top.h - bottom.h) * (y - bottom.y) / (top.y - bottom.y);
  const point = (x, y) => ({ x, y, h: height(y) });
  const flat = (from, to) => Math.max(from.y, to.y) <= lowerPad.y || Math.min(from.y, to.y) >= upperPad.y;
  const floor = y => y <= bottom.y ? grade.to.floorId : grade.from.floorId;
  const node = (position, floorId = floor(position.y)) => ({ position, floorId, supportId: grade.id });

  function planSupportedWalk({ actor, from, to, direction }) {
    const [minX, maxX] = limits(actor.radiusM);
    let { x, y } = direction;
    if (from.x <= minX && x < 0 || from.x >= maxX && x > 0) x = 0;
    const factor = Math.hypot(x, y);
    let budget = Math.hypot(to.x - from.x, to.y - from.y) * factor;
    if (factor) { x /= factor; y /= factor; }
    const side = x ? ((x > 0 ? maxX : minX) - from.x) / x : Infinity;
    const end = y ? ((y > 0 ? upperPad.y : lowerPad.y) - from.y) / y : Infinity;
    const limit = Math.max(0, Math.min(budget, side, end));
    const marks = y ? planes.map(plane => ({ distance: (plane-from.y)/y, plane }))
      .filter(mark => mark.distance > 0 && mark.distance < limit) : [];
    marks.sort((a, b) => a.distance - b.distance);
    const endPlane = end === limit ? y > 0 ? upperPad.y : lowerPad.y : null;
    marks.push({ distance: limit, plane: endPlane });

    const path = [node(from, actor.floorId)], segments = [];
    let at = 0;
    for (const mark of marks) {
      const start = path.at(-1).position;
      const horizontal = mark.distance - at;
      if (horizontal <= 1e-9 || budget <= 1e-9) continue;
      const farY = mark.plane ?? from.y + mark.distance * y;
      const length = Math.hypot(horizontal, height(farY) - start.h);
      const fraction = Math.min(1, budget / length);
      const along = at + horizontal * fraction;
      const next = point(Math.max(minX, Math.min(maxX, from.x + along * x)),
        fraction === 1 ? farY : from.y + along * y);
      const rise = Math.abs(next.h - start.h);
      const count = Math.max(1, Math.ceil(rise / policy.upM));
      for (let i = 1; i <= count; i++) {
        const station = i / count;
        const end = i === count ? next : point(start.x + (next.x - start.x)*station, start.y + (next.y - start.y)*station);
        segments.push(end.h === path.at(-1).position.h ? 'surface' : 'step');
        path.push(node(end));
      }
      budget -= length * fraction;
      at = along;
    }
    return { ok: true, path, segments, stopAtEnd: true };
  }

  function validateSupportedWalk({ state, actor, position }) {
    const [minX, maxX] = limits(actor.radiusM);
    const start = actor.position;
    const valid = p => p.x >= minX && p.x <= maxX && Math.abs(p.h - height(p.y)) < 1e-8;
    if (!valid(start) || !valid(position)) return noSupport;
    const dy = position.y - start.y;
    // Check the physical sweep on each piece of the actual grade, including
    // level support on the outside faces of the two handoffs.
    const crossed = dy ? planes.map(y => ({ t: (y-start.y)/dy, y })).filter(cut => cut.t > 0 && cut.t < 1) : [];
    crossed.sort((a, b) => a.t - b.t);
    const points = crossed.map(({ t, y }) => point(start.x + (position.x-start.x)*t, y));
    points.push(position);
    let from = start;
    for (const to of points) {
      const result = flat(from, to)
        ? queries.walk({ state, actor: { ...actor, position: from, floorId: floor(from.y) }, from, to })
        : queries.sweep({ state, actor, from, to });
      if (!result.ok) return result;
      from = to;
    }
    return { ok: true, geometryKey };
  }

  const bindings = { worldId: scene.world.id, geometryKey, supportPolicy: policy, planSupportedWalk, validateSupportedWalk };
  return function walkGrade(state, actor, options) {
    const { position: from, radiusM, heightM, speedMps } = actor;
    const { direction, seconds } = options;
    if (radiusM*2 > grade.widthM || heightM > grade.clearanceM || !direction ||
        !Number.isFinite(direction.x) || !Number.isFinite(direction.y) || !Number.isFinite(seconds)) return null;
    const [minX, maxX] = limits(radiusM);
    if (from.x < minX || from.x > maxX) return null;
    const goalY = from.y + direction.y * speedMps * seconds / Math.max(1, Math.hypot(direction.x, direction.y));
    const onRun = from.y > lowerPad.y && from.y < upperPad.y;
    const entering = from.y <= lowerPad.y && goalY > lowerPad.y || from.y >= upperPad.y && goalY < upperPad.y;
    return onRun || entering ? walkSupportedActor(state, actor, options, bindings) : null;
  };
}
