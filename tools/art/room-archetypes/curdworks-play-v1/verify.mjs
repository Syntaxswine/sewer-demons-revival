// Actual desktop and touch input through the published Nautilus player controls.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const site = resolve(process.argv[2]);
const reviewName = process.argv[3] ?? 'curdworks-controls-review';
const audit = JSON.parse(await readFile(site + '.audit.json', 'utf8'));
const { withArtReview } = await import(pathToFileURL(join(site, 'tools/art-review-browser.mjs')));
const joystickName = 'Walking joystick; drag to move, or use WASD and arrow keys';
const read = page => page.evaluate(() => window.curdworksReview.read());
const tick = (page, frames = 1, seconds = .05) => page.evaluate(({ frames, seconds }) => {
  for (let i = 0; i < frames; i++) window.curdworksReview.tick(seconds);
}, { frames, seconds });
async function step(page, keys, frames = 1, seconds = .05) {
  for (const key of keys) await page.keyboard.down(key);
  try { await tick(page, frames, seconds); }
  finally { for (const key of keys) await page.keyboard.up(key); }
  return read(page);
}
async function walkToLanding(page, key, target, sign) {
  await page.keyboard.down(key);
  try {
    return await page.evaluate(({ target, sign }) => {
      for (let i = 0; i < 24; i++) {
        window.curdworksReview.tick(.05);
        const current = window.curdworksReview.read();
        const { y, h } = current.actor.position;
        if (h === target.h && sign*(y-target.y) >= 0) return current;
      }
      throw new Error('Holding an ordinary walking direction must reach the other landing.');
    }, { target, sign });
  } finally { await page.keyboard.up(key); }
}
const action = (page, name) => page.getByRole('button', { name, exact: true });
const dispatch = (page, intent) => page.evaluate(intent => window.curdworksReview.dispatch(intent), intent);
const near = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const resume = async (page, base) => {
  await page.goto(base + '/?review=1');
  await page.waitForFunction(() => !!window.curdworksReview ||
    document.querySelector('#loading')?.textContent.startsWith('The rooms could not start.'));
  assert.ok(await page.evaluate(() => !!window.curdworksReview), await page.locator('#loading').textContent());
  await page.getByRole('application', { name: joystickName }).waitFor({ state: 'visible' });
};

await withArtReview('Curdworks and Larder shared controls, descent and room actions', async ({ page, browser, baseURL, out }) => {
  await page.setViewportSize({ width: 1120, height: 720 });
  await resume(page, baseURL);
  const initial = await read(page);
  assert.equal(audit.roomManifest, 'assets/room-archetypes/curdworks-larder-v1/joined.manifest.json');
  assert.equal(initial.surfaces, 499);
  assert.equal(initial.sceneId, 'scene:146c9ac3e498699bfd23b70fdea3bf9d3584e4442fa19957c7ca110954959f9c');
  assert.equal(initial.triangles, 69344);
  assert.equal(initial.model, 'goat');
  assert.equal(initial.outfit, 'cloth-robe');
  assert.equal(initial.actor.speedMps, 7.2);
  assert.equal(initial.controls.context.mode, 'on-foot');
  assert.equal(initial.controls.inputOwner, null);
  assert.equal(initial.door.open, false);
  assert.equal(initial.actions.length, 0);
  assert.deepEqual(initial.actor.position, initial.recipe.spawn);
  assert.equal(initial.actor.position.h, .48);
  await page.screenshot({ path: join(out, 'curing-room.png') });

  await page.keyboard.down('w');
  await tick(page, 3);
  await page.keyboard.up('w');
  const forward = await read(page);
  near(initial.actor.position.y - forward.actor.position.y, 1.08);
  near(forward.native.distanceM, 1.08);
  assert.deepEqual(forward.native.last.position, forward.actor.position);
  await tick(page, 3);
  assert.deepEqual((await read(page)).actor, forward.actor);

  await page.keyboard.down('ArrowUp');
  await page.keyboard.down('ArrowRight');
  await tick(page);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.up('ArrowRight');
  const diagonal = await read(page);
  const dx = diagonal.actor.position.x - forward.actor.position.x;
  const dy = diagonal.actor.position.y - forward.actor.position.y;
  assert.ok(dx > 0 && dy < 0);
  near(Math.hypot(dx, dy), .36);

  await page.keyboard.down('d');
  await tick(page, 24);
  const fixtureContact = await read(page);
  await tick(page, 4);
  await page.keyboard.up('d');
  assert.ok(fixtureContact.actor.position.x < 9.5);
  near((await read(page)).actor.position.x, fixtureContact.actor.position.x, 1e-5);

  await resume(page, baseURL);
  const headOn = await step(page, ['s'], 13);
  assert.equal(headOn.movement.profile, 'disc-slide-v1');
  const rearWall = headOn.movement.contacts[0].id;
  assert.equal(Buffer.from(rearWall.split(':')[2], 'base64url').toString(), 'rear-stonework');
  const stopped = await step(page, ['s']);
  near(stopped.actor.position.y, headOn.actor.position.y);
  near(stopped.actor.position.x, headOn.actor.position.x);
  const slid = await step(page, ['s', 'd']);
  assert.ok(slid.movement.contacts.some(contact => contact.id === rearWall));
  near(slid.actor.position.y, stopped.actor.position.y, 1e-5);
  assert.ok(slid.actor.position.x - stopped.actor.position.x > .15);
  assert.deepEqual(slid.native.last.position, slid.actor.position);

  await resume(page, baseURL);
  await page.keyboard.down('w');
  await tick(page, 2);
  await page.locator('.pui-menu-button').click();
  const paused = await read(page);
  assert.equal(paused.controls.context.blocked, true);
  await tick(page, 3);
  assert.deepEqual((await read(page)).actor.position, paused.actor.position);
  await page.keyboard.up('w');
  await page.keyboard.press('Escape');
  await tick(page, 2);
  assert.deepEqual((await read(page)).actor.position, paused.actor.position);

  const closed = await step(page, ['ArrowUp'], 32);
  near(closed.actor.position.y, closed.door.closedBounds.max.y + initial.actor.radiusM, 1e-5);
  assert.ok(closed.movement.contacts.some(contact => contact.id === closed.door.id));
  const oldOffer = closed.actions.find(entry => entry.actionId === closed.door.id).intent;
  await page.screenshot({ path: join(out, 'door-closed.png') });
  await page.keyboard.press('e');
  await tick(page);
  const opened = await read(page);
  assert.equal(opened.door.open, true);
  near(Math.abs(opened.doorYaw - closed.doorYaw), Math.PI / 2);
  assert.deepEqual(opened.actor.position, closed.actor.position);
  assert.equal(opened.interactionRevision, closed.interactionRevision + 1);
  await page.screenshot({ path: join(out, 'door-open.png') });
  assert.equal((await dispatch(page, oldOffer)).code, 'STALE_ACTION');

  const occupied = await step(page, ['ArrowUp']);
  assert.equal(await action(page, 'Close Larder door').isDisabled(), true);
  const closeOffer = occupied.actions.find(entry => entry.actionId === occupied.door.id).intent;
  assert.equal((await dispatch(page, closeOffer)).code, 'DOOR_OCCUPIED');
  assert.deepEqual((await read(page)).door, occupied.door);
  const mid = await step(page, ['ArrowUp'], 5);
  assert.equal(mid.actor.traversal, null);
  assert.equal(mid.movement.profile, 'supported-surface-v1');
  assert.ok(!mid.actions.some(entry => entry.actionId === mid.grade.id));
  assert.ok(mid.actor.position.h > 0 && mid.actor.position.h < .48, JSON.stringify(mid.actor));
  assert.deepEqual(mid.native.last.position, mid.actor.position);
  await page.screenshot({ path: join(out, 'stone-descent.png') });
  await tick(page, 8);
  assert.deepEqual((await read(page)).actor, mid.actor);
  const reversed = await step(page, ['ArrowDown'], 1, .018);
  assert.ok(reversed.actor.position.y > mid.actor.position.y && reversed.actor.position.h > mid.actor.position.h);
  const sideways = await step(page, ['a'], 1, .025);
  assert.ok(sideways.actor.position.x < reversed.actor.position.x);
  near(sideways.actor.position.y, reversed.actor.position.y);
  near(sideways.actor.position.h, reversed.actor.position.h);
  await step(page, ['d'], 1, .025);

  const arrived = await walkToLanding(page, 'ArrowUp', mid.recipe.larderLowerPad, -1);
  assert.equal(arrived.actor.traversal, null);
  assert.equal(arrived.actor.floorId, arrived.grade.to.floorId);
  assert.deepEqual(arrived.actor.position, arrived.recipe.larderLowerPad);
  assert.ok(!arrived.actions.some(entry => entry.actionId === arrived.grade.id));

  await page.locator('canvas').focus();
  const approachPallet = await step(page, ['w'], 3);
  assert.ok(approachPallet.actor.position.y < 1.55 && approachPallet.actor.position.y > 1.3,
    JSON.stringify({ position: approachPallet.actor.position, lastWalk: approachPallet.lastWalk, actions: approachPallet.actions }));
  await action(page, 'Inspect spoiled pallet').click();
  await tick(page);
  assert.match(await page.locator('#inspection').textContent(), /torn wrap/);
  await page.screenshot({ path: join(out, 'larder-pallet.png') });
  await page.locator('canvas').focus();
  const pileContact = await step(page, ['d'], 4);
  assert.ok(pileContact.movement.contacts.some(contact =>
    Buffer.from(contact.id.split(':')[2], 'base64url').toString() === 'larder-pallet'));
  assert.ok(pileContact.actor.position.x >= 7 && pileContact.actor.position.x < 7.23);
  const farWall = await step(page, ['w'], 8);
  assert.ok(farWall.actor.position.y >= .45 && farWall.actor.position.y < 1);
  const upper = await walkToLanding(page, 's', arrived.recipe.larderUpperPad, 1);
  assert.equal(upper.actor.floorId, initial.actor.floorId);
  near(upper.actor.position.y, upper.recipe.larderUpperPad.y);
  near(upper.actor.position.h, upper.recipe.larderUpperPad.h);
  assert.equal(upper.actor.traversal, null);
  assert.ok(!upper.actions.some(entry => entry.actionId === upper.grade.id));
  await action(page, 'Close Larder door').click();
  await tick(page);
  const reclosed = await read(page);
  assert.equal(reclosed.door.open, false);
  near(reclosed.doorYaw, closed.doorYaw);
  await page.locator('canvas').focus();
  const outsideContact = await step(page, ['s'], 3);
  near(outsideContact.actor.position.y, outsideContact.door.closedBounds.min.y - initial.actor.radiusM, 1e-5);
  assert.ok(outsideContact.movement.contacts.some(contact => contact.id === outsideContact.door.id));
  await action(page, 'Open Larder door').click();
  await page.locator('canvas').focus();
  const returnInside = await step(page, ['s'], 4);
  assert.equal(returnInside.door.open, true);
  assert.ok(returnInside.actor.position.y > returnInside.door.position.y + .9);

  const inspections = [];
  for (const [label, description] of [
    ['Inspect wash trough', 'A metal spout hangs over the stone wash trough.'],
    ['Inspect cutting bench', 'The split rind has sagged onto the board. Grey-green mould runs through the exposed curd.'],
  ]) {
    const approach = await step(page, ['s'], 4);
    assert.equal(await action(page, label).isEnabled(), true);
    assert.equal(await page.locator('#inspection').textContent(), '');
    await page.keyboard.press('e');
    await tick(page);
    const inspected = await read(page);
    assert.deepEqual(inspected.actor, approach.actor);
    assert.equal(inspected.interactionRevision, approach.interactionRevision);
    assert.equal(await page.locator('#inspection').textContent(), description);
    inspections.push(label);
  }
  await page.screenshot({ path: join(out, 'inspection.png') });
  await page.evaluate(() => window.curdworksReview.close());

  await resume(page, baseURL);
  await page.locator('.pui-menu-button').click();
  await page.getByRole('button', { name: 'Tinderbox cab', exact: true }).click();
  await page.getByRole('button', { name: 'Apply & try', exact: true }).click();
  await page.locator('.nautilus-player-ui[data-skin="tinderbox"]').waitFor({ state: 'visible' });
  const tinderbox = await read(page);
  assert.equal(tinderbox.configuration.components.find(c => c.id === 'player.walking').settings.pace, .8);
  await page.keyboard.down('w');
  await tick(page);
  await page.keyboard.up('w');
  const tinderboxTravel = tinderbox.actor.position.y - (await read(page)).actor.position.y;
  near(tinderboxTravel, .288);
  await page.evaluate(() => window.curdworksReview.close());

  const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const touch = await touchContext.newPage();
  try {
    await resume(touch, baseURL);
    const box = await touch.getByRole('application', { name: joystickName }).boundingBox();
    const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const end = { x: centre.x, y: centre.y - box.width * .135 };
    const cdp = await touchContext.newCDPSession(touch);
    const before = await read(touch);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [centre] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] });
    await tick(touch, 4);
    const walking = await read(touch);
    const travel = before.actor.position.y - walking.actor.position.y;
    assert.ok(travel > .62 && travel < .83, `Half stick gave ${travel}m`);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await tick(touch, 4);
    assert.deepEqual((await read(touch)).actor.position, walking.actor.position);
    await touch.screenshot({ path: join(out, 'touch.png') });

    const full = { x: centre.x, y: centre.y - box.width * .35 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [centre] });
    try {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [full] });
      await tick(touch, 24);
    } finally { await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); }
    await action(touch, 'Open Larder door').tap();
    await tick(touch);
    const touchDoor = await read(touch);
    assert.equal(touchDoor.door.open, true);
    async function dragOnGrade(frames) {
      const stick = await touch.getByRole('application', { name: joystickName }).boundingBox();
      const nextTouch = { x: stick.x + stick.width/2, y: stick.y + stick.height/2 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [nextTouch] });
      try {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: nextTouch.x, y: nextTouch.y-stick.width*.35 }] });
        await tick(touch, frames);
        return await read(touch);
      } finally { await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); }
    }
    const touchMid = await dragOnGrade(8);
    assert.ok(touchMid.actor.position.h > 0 && touchMid.actor.position.h < .48);
    await tick(touch, 8);
    assert.deepEqual((await read(touch)).actor, touchMid.actor);
    const touchBottom = await dragOnGrade(6);
    assert.equal(touchBottom.actor.floorId, touchDoor.grade.to.floorId);
    assert.equal(touchBottom.actor.traversal, null);
    assert.ok(!touchBottom.actions.some(entry => entry.actionId === touchBottom.grade.id));
    await touch.evaluate(() => window.curdworksReview.close());
    await writeFile(join(out, 'proof.json'), JSON.stringify({
      sceneId: initial.sceneId, compiledSurfaces: initial.surfaces, sceneTriangles: initial.triangles,
      model: initial.model, outfit: initial.outfit,
      farmyardWalkingSpeedMps: initial.actor.speedMps, keyboardTravelM: initial.actor.position.y - forward.actor.position.y,
      diagonalTravelM: Math.hypot(dx, dy), halfStickTravelM: travel, tinderboxPresetTravelIn50MsM: tinderboxTravel,
      fixtureContact: fixtureContact.actor.position, wallSlide: { surfaceId: rearWall, before: stopped.actor.position, after: slid.actor.position },
      door: { id: initial.door.id, insideStop: closed.actor.position, outsideStop: outsideContact.actor.position,
        returnInside: returnInside.actor.position,
        occupiedRefusal: 'DOOR_OCCUPIED', staleRefusal: 'STALE_ACTION', openByKey: true, touchOpen: true },
      grade: { mid: mid.actor.position, lower: arrived.actor.position, upper: upper.actor.position,
        noAction: true, stopsOnRelease: true, reversesOnInput: true, lateralSteering: true, touchDescended: true, touchStopsOnRelease: true },
      pallet: { collision: pileContact.actor.position, contacts: pileContact.movement.contacts, farWall: farWall.actor.position }, inspections,
      keyboardRelease: true, touchCancel: true, menuPause: true, exactConfirmedNativePose: true,
    }, null, 2) + '\n');
  } finally { await touchContext.close(); }

  await page.bringToFront();
  await page.goto(baseURL);
  await page.getByRole('application', { name: joystickName }).waitFor({ state: 'visible' });
  const canvas = page.locator('canvas');
  await canvas.focus();
  await page.waitForFunction(() => document.hasFocus() && document.activeElement?.tagName === 'CANVAS');
  const firstPaint = await canvas.screenshot();
  let presentedMovement = false;
  await page.keyboard.down('w');
  try {
    for (let sample = 0; sample < 8 && !presentedMovement; sample++) {
      await page.waitForTimeout(125);
      presentedMovement = !(await canvas.screenshot()).equals(firstPaint);
    }
  } finally {
    await page.keyboard.up('w');
  }
  assert.ok(presentedMovement, 'The focused ordinary live clock must present movement.');
}, { source: true, owner: '01a21a6d-81eb-73d2-84cf-ff04c4914472', output: reviewName, timeoutMs: 200000 });
console.log('The joined rooms passed real keyboard, touch, wall-slide, door, ramp, pallet, pause and live-clock checks.');
