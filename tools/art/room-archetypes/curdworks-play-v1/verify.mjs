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
const tick = (page, frames = 1) => page.evaluate(frames => {
  for (let i = 0; i < frames; i++) window.curdworksReview.tick(.05);
}, frames);
const near = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const resume = async (page, base) => {
  await page.goto(base + '/?review=1');
  await page.waitForFunction(() => !!window.curdworksReview ||
    document.querySelector('#loading')?.textContent.startsWith('Curdworks could not start.'));
  assert.ok(await page.evaluate(() => !!window.curdworksReview), await page.locator('#loading').textContent());
  await page.getByRole('application', { name: joystickName }).waitFor({ state: 'visible' });
};

await withArtReview('Curdworks shared walking, collision, pause and real touch joystick', async ({ page, browser, baseURL, out }) => {
  await page.setViewportSize({ width: 1120, height: 720 });
  await resume(page, baseURL);
  const initial = await read(page);
  assert.equal(initial.sceneId, audit.roomSceneId);
  assert.equal(initial.surfaces, 443);
  assert.equal(initial.triangles, 104490);
  assert.equal(initial.model, 'goat');
  assert.equal(initial.outfit, 'cloth-robe');
  assert.equal(initial.actor.speedMps, 7.2);
  assert.equal(initial.controls.context.mode, 'on-foot');
  assert.equal(initial.controls.inputOwner, null);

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

  await page.keyboard.down('ArrowUp');
  await tick(page, 32);
  await page.keyboard.up('ArrowUp');
  const edge = await read(page);
  assert.ok(edge.actor.position.y >= 4.45 - 1e-6 && edge.actor.position.y < 4.9);
  assert.equal(edge.actor.floorId, initial.actor.floorId);
  await page.screenshot({ path: join(out, 'desktop.png') });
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
    await touch.evaluate(() => window.curdworksReview.close());
    await writeFile(join(out, 'proof.json'), JSON.stringify({
      exactSceneId: initial.sceneId, compiledSurfaces: initial.surfaces, model: initial.model, outfit: initial.outfit,
      farmyardWalkingSpeedMps: initial.actor.speedMps, keyboardTravelM: initial.actor.position.y - forward.actor.position.y,
      diagonalTravelM: Math.hypot(dx, dy), halfStickTravelM: travel, tinderboxPresetTravelIn50MsM: tinderboxTravel,
      fixtureContact: fixtureContact.actor.position, unsupportedEdge: edge.actor.position,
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
console.log('Curdworks passed the real keyboard, touch, pause and live-clock checks.');
