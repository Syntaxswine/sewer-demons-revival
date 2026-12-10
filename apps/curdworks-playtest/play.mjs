import * as T from '@nautilus-engine/renderer/render-effects/three';
import { mountPlayerUI, createPlayerConfiguration, PLAYER_PORTS, providerPort } from '@nautilus-engine/map-core/player-ui';
import { prepareNativeActor } from '@nautilus-engine/map-core/native-actors/three';
import { bindGoatMedievalOutfit, goatOutfitResourceURL } from './packages/goat-medieval-outfit-art/three.js';
import { ACTOR } from './interactions.mjs';
import { checkedBytes, openCurdworks } from './room.mjs';

const MODEL = 'goat';
const ROBE = 'cloth-robe';
const PAINT = { bytes: 733866, sha256: 'd6c5e837999b03fa0e6eb96d8ffad627f3bf350d2580a1f6ae32bc5d69c816ad' };
const loading = document.querySelector('#loading');
const viewport = document.querySelector('#view');
const inspection = document.querySelector('#inspection');

async function mount() {
  const renderer = new T.WebGLRenderer({ antialias: true });
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Curdworks and Larder. Use WASD, arrow keys or the walking joystick. Use E or an action button to interact.');
  viewport.append(canvas);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .77;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color('#171612');
  const camera = new T.PerspectiveCamera(52, 1, .035, 50);
  scene.add(new T.HemisphereLight(0xcbbca5, 0x4c3830, .42));
  const key = new T.DirectionalLight(0xffe1b1, .52);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, bottom: -1.8, top: 1.8, near: .03, far: 9 });
  key.shadow.bias = -.0004;
  key.shadow.normalBias = .012;
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key, key.target);

  let room, native, texture, garment, ui, raf, retired = false;
  async function dispose() {
    if (retired) return;
    retired = true;
    cancelAnimationFrame(raf);
    try { await ui?.dispose(); }
    finally {
      garment?.dispose();
      texture?.dispose();
      native?.dispose();
      room?.dispose();
      key.shadow.dispose();
      renderer.dispose();
      canvas.remove();
    }
  }

  try {
    const planResponse = await fetch('./art-source/room-archetypes/finished-rooms-v1/curdworks-views.json');
    if (!planResponse.ok) throw new Error('The Curdworks lights could not be loaded.');
    const plan = (await planResponse.json()).curdworks;
    room = await openCurdworks();
    const offset = room.recipe.curdworksOffset;
    const lights = [...plan.lights.map(({ position: [x,y,h], color, energy }) =>
      ({ position: [x+offset.x,y+offset.y,h+offset.h], color, energy: energy*.25 })),
      { position: [8.56,2.46,2.56], color: [1,.66,.36], energy: 32 },
      { position: [4.86,1.6,1.94], color: [.66,.73,.77], energy: 24 },
      { position: [7.05,4.51,2.98], color: [1,.74,.47], energy: 29 },
    ];
    for (const { position: [x, y, h], color, energy } of lights) {
      const light = new T.PointLight(new T.Color().fromArray(color), energy, 5.5, 2);
      light.position.set(x, h, y);
      scene.add(light);
    }
    const world = room.ownedWorld;
    scene.add(room.art);
    const first = world.readPose(ACTOR);
    native = await prepareNativeActor({ renderer, actorId: ACTOR, model: MODEL, motion: 'native-gait',
      checkpoint: { kind: 'nautilus-native-pose', version: 1, model: MODEL, actorId: ACTOR, motion: 'native-gait',
        last: first, heading: -90, distanceM: 0, blend: 0 },
    });
    const paint = await checkedBytes(goatOutfitResourceURL(ROBE), PAINT);
    const paintURL = URL.createObjectURL(new Blob([paint], { type: 'image/png' }));
    try { texture = await new T.TextureLoader().loadAsync(paintURL); }
    finally { URL.revokeObjectURL(paintURL); }
    texture.colorSpace = T.SRGBColorSpace;
    garment = bindGoatMedievalOutfit(T, { native, id: ROBE, texture });
    scene.add(native.root);
    native.setActive(true);

    let hudSafe, lastWalk;
    const pauseOwners = new Set();
    const pause = { acquire(owner) {
      return { setBlocked(value) { if (value) pauseOwners.add(owner); else pauseOwners.delete(owner); },
        dispose() { pauseOwners.delete(owner); } };
    } };
    const provider = {
      descriptor: { id: 'curdworks.confirmed-room', version: 1,
        ports: ['scene', 'walking', 'pause', 'bounds'].map(name => providerPort(PLAYER_PORTS[name])) },
      services: {
        [PLAYER_PORTS.scene.id]: { ...world.scene, inputElement: canvas },
        [PLAYER_PORTS.walking.id]: { request(intent) { lastWalk = world.walking.request(intent); return lastWalk; } },
        [PLAYER_PORTS.pause.id]: pause,
        [PLAYER_PORTS.bounds.id]: { publish(bounds) { hudSafe = bounds.safe; } },
      },
    };
    const configuration = createPlayerConfiguration({ content: room.identity, actorId: ACTOR });
    configuration.components = configuration.components.filter(c => c.id !== 'player.trains');
    ui = await mountPlayerUI(document.querySelector('#controls'), { configuration, providers: [provider], actionProviders: [world.actions] });

    let doorYaw;
    function draw() {
      const pose = world.readPose(ACTOR);
      native.updateConfirmed(pose, { settle: !pauseOwners.size });
      doorYaw = room.updateDoor(world.readOpen());
      const description = pauseOwners.size ? '' : world.readInspection();
      if (inspection.textContent !== description) inspection.textContent = description;
      const { x, y, h } = pose.position;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const ratio = renderer.getPixelRatio();
      if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
        renderer.setSize(width, height, false);
      }
      camera.aspect = width / height;
      camera.clearViewOffset();
      if (hudSafe?.width > 0 && hudSafe.height > 0) {
        const cx = hudSafe.x + hudSafe.width / 2 - rect.x;
        const cy = hudSafe.y + hudSafe.height / 2 - rect.y;
        camera.setViewOffset(width, height, width / 2 - cx, height / 2 - cy, width, height);
      }
      const { minX, maxX, maxY, joinY } = room.recipe.roomEnvelope;
      const insideBackRoom = y >= joinY;
      const eyeX = T.MathUtils.clamp(x + .24, minX + .45, maxX - .45);
      camera.position.set(eyeX, h + 1.92, Math.min(y + 2.56, (insideBackRoom ? maxY : joinY) - .19));
      camera.lookAt(x, h + .88, y - .5);
      camera.updateProjectionMatrix();
      key.position.set(x + .8, h + 3.1, y - .6);
      key.target.position.set(x, h + .35, y);
      renderer.render(scene, camera);
    }

    function tick(seconds) {
      if (retired) return;
      ui.advanceInput(seconds);
      if (!pauseOwners.size) world.advance(seconds);
      draw();
    }
    let previous;
    const manual = new URLSearchParams(location.search).has('review');
    function frame(now) {
      if (retired) return;
      tick(previous === undefined ? 0 : Math.min(.05, Math.max(0, (now - previous) / 1000)));
      previous = now;
      raf = requestAnimationFrame(frame);
    }
    loading.hidden = true;
    canvas.focus();
    draw();
    if (!manual) raf = requestAnimationFrame(frame);
    if (manual) window.curdworksReview = {
      tick, close: dispose, dispatch: ui.dispatch, read: () => ({ ...world.readReview(), native: native.checkpoint(),
        model: native.spec.id, outfit: garment.spec.id, surfaces: room.scene.world.surfaces.length,
        triangles: room.triangles, sceneId: room.scene.id, doorYaw, recipe: room.recipe.poses,
        lastWalk, actions: ui.readActions().actions, controls: ui.readControls(), configuration: ui.readConfiguration() }),
    };
    addEventListener('pagehide', () => { void dispose(); }, { once: true });
    addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  } catch (error) {
    await dispose();
    throw error;
  }
}

mount().catch(error => {
  loading.hidden = false;
  loading.textContent = 'The rooms could not start. ' + error.message;
  console.error(error);
});
