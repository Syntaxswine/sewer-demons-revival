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
const action = (page, name) => page.getByRole('button', { name, exact: true });
const dispatch = (page, intent) => page.evaluate(intent => window.curdworksReview.dispatch(intent), intent);
const near = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const resume = async (page, base) => {
  await page.goto(base + '/?review=1');
  await page.waitForFunction(() => !!window.curdworksReview ||
    document.querySelector('#loading')?.textContent.startsWith('Curdworks could not start.'));
  assert.ok(await page.evaluate(() => !!window.curdworksReview), await page.locator('#loading').textContent());
  await page.getByRole('application', { name: joystickName }).waitFor({ state: 'visible' });
};

await withArtReview('Curdworks shared walking, wall sliding and room actions', async ({ page, browser, baseURL, out }) => {
  await page.setViewportSize({ width: 1120, height: 720 });
  await resume(page, baseURL);
  const initial = await read(page);
  assert.equal(initial.baseSceneId, audit.roomSceneId);
  assert.notEqual(initial.sceneId, initial.baseSceneId);
  assert.equal(initial.surfaces, 450);
  assert.equal(initial.triangles, 104490);
  assert.equal(initial.model, 'goat');
  assert.equal(initial.outfit, 'cloth-robe');
  assert.equal(initial.actor.speedMps, 7.2);
  assert.equal(initial.controls.context.mode, 'on-foot');
  assert.equal(initial.controls.inputOwner, null);
  assert.equal(initial.door.open, false);
  assert.equal(initial.actions.length, 0);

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
  await step(page, ['ArrowUp']);
  const landing = await step(page, ['ArrowUp'], 1, .035);
  assert.ok(landing.actor.position.y < 3.55 && landing.actor.position.y > 3.45);
  assert.equal(landing.actor.floorId, initial.actor.floorId);
  const edge = await step(page, ['ArrowUp']);
  assert.equal(edge.lastWalk.code, 'NO_SUPPORT');
  assert.deepEqual(edge.actor, landing.actor);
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
  assert.ok(returnInside.actor.position.y > 4.9);

  const inspections = [];
  for (const [label, description] of [
    ['Inspect wash trough', 'A metal spout hangs over the stone wash trough.'],
    ['Inspect cutting bench', 'A cut wheel and an intact wheel sit on the board.'],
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
    assert.equal((await read(touch)).door.open, true);
    await touch.evaluate(() => window.curdworksReview.close());
    await writeFile(join(out, 'proof.json'), JSON.stringify({
      baseSceneId: initial.baseSceneId, sceneId: initial.sceneId, compiledSurfaces: initial.surfaces,
      model: initial.model, outfit: initial.outfit,
      farmyardWalkingSpeedMps: initial.actor.speedMps, keyboardTravelM: initial.actor.position.y - forward.actor.position.y,
      diagonalTravelM: Math.hypot(dx, dy), halfStickTravelM: travel, tinderboxPresetTravelIn50MsM: tinderboxTravel,
      fixtureContact: fixtureContact.actor.position, wallSlide: { surfaceId: rearWall, before: stopped.actor.position, after: slid.actor.position },
      door: { id: initial.door.id, insideStop: closed.actor.position, outsideStop: outsideContact.actor.position,
        unsupportedEdge: edge.actor.position, returnInside: returnInside.actor.position,
        occupiedRefusal: 'DOOR_OCCUPIED', staleRefusal: 'STALE_ACTION', openByKey: true, touchOpen: true },
      inspections,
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
}, { source: true, owner: '01a21a6d-81eb-73d2-84cf-ff04c4914472', output: reviewName, timeoutMs: 150000 });
console.log('Curdworks passed real keyboard, touch, wall-slide, door, inspection, pause and live-clock checks.');
