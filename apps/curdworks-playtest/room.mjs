import * as T from '@nautilus-engine/renderer/render-effects/three';
import { compileParts, openPartDefinition, openPartsDocument } from '@nautilus-engine/map-core/parts';
import { DEFAULT_WALK_SPEED_MPS } from '@nautilus-engine/map-core/interactions';
import { createDefaultWorld } from '@nautilus-engine/map-core/player-setup';
import { accessorData } from './packages/native-workshop/gltf.mjs';
import { buildVisualTemplate } from './packages/native-workshop/three.mjs';

const ROOM_PATH = 'assets/room-archetypes/finished-rooms-v1/curdworks-finished-v1.manifest.json';
export const ACTOR = 'robed-traveller';

export async function checkedBytes(url, ref) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('The selected resource could not be read: ' + url);
  const bytes = await response.arrayBuffer();
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
  if (bytes.byteLength !== ref.bytes || hash !== ref.sha256) throw new Error('The selected resource changed: ' + url);
  return bytes;
}

async function loadRoom() {
  const entry = await fetch(ROOM_PATH);
  if (!entry.ok) throw new Error('The Curdworks manifest could not be read.');
  const manifest = await entry.json();
  const arrangement = manifest.arrangements.find(a => a.id === 'curdworks-finished-v1');
  const cached = new Map();
  function bytes(ref) {
    if (!cached.has(ref.path)) cached.set(ref.path, checkedBytes(new URL(ref.path, document.baseURI), ref));
    return cached.get(ref.path);
  }
  const json = async ref => JSON.parse(new TextDecoder().decode(await bytes(ref)));
  const [partDocument, recipe, definitions, gltf] = await Promise.all([
    json(arrangement.document).then(openPartsDocument), json(arrangement.recipe),
    Promise.all(manifest.components.map(c => json(c.definition).then(openPartDefinition))), json(arrangement.scene),
  ]);
  const compiled = compileParts(partDocument, { definitions, bodyProfile: manifest.bodyProfile });
  if (!compiled.ok) throw new Error('Curdworks could not be compiled: ' + JSON.stringify(compiled.diagnostics));
  const { world, interactions } = compiled.scene;
  if (world.floors.length !== 1 || world.links.length || world.entities.length || interactions.doors.length || interactions.stairs.length) {
    throw new Error('The local Curdworks playtest requires the reviewed single-floor room.');
  }
  const identity = { id: 'curdworks-finished-v1', version: 1, sourcePin: 'c5084a21b30383b1aafed44422bb8e93e6ef3cb3' };
  const [rearX, rearY, floor] = recipe.ordinaryAndLaneRoute.at(-1);
  const position = { x: rearX, y: rearY - 2.4, h: floor };
  // This playtest keeps the standing mover and the Farmyard speed. Its native
  // goat needs a wider visual envelope than the earlier ordinary-body proof.
  const ownedWorld = createDefaultWorld({ kind: 'nautilus-player-content', version: 1, identity,
    world: { ...world.bounds, id: world.id, name: world.name, floorCount: 1,
      storyHeightM: manifest.standardFloorSpacingM, groundHeightM: world.floors[0].elevationM },
    surfaces: world.surfaces, interactions: { doors: [], stairs: [] },
    actors: [{ id: ACTOR, floorId: world.floors[0].id, position, radiusM: .45, heightM: 1.8,
      speedMps: DEFAULT_WALK_SPEED_MPS }], resources: { [ACTOR]: {} }, appearance: { ground: 0x2a2017, sky: 0x1c1714 },
  }, { actorId: ACTOR });
  if (JSON.stringify(ownedWorld.read().world.surfaces) !== JSON.stringify(world.surfaces)) {
    throw new Error('The player world altered the compiled room surfaces.');
  }
  const byURL = new Map(manifest.visualResources.map(ref => [new URL(ref.path, document.baseURI).href, ref]));
  const visualURL = new URL(arrangement.scene.path, document.baseURI);
  const visualBytes = uri => {
    const ref = byURL.get(new URL(uri, visualURL).href);
    if (!ref) throw new Error('The glTF uses an undeclared resource: ' + uri);
    return bytes(ref);
  };
  return { identity, ownedWorld, compiledSceneId: compiled.scene.id, gltf, visualBytes, surfaces: world.surfaces.length,
    start: position, bounds: { maxY: rearY + .8 } };
}

export async function openCurdworks() {
  const room = await loadRoom();
  const { gltf, visualBytes } = room;
  const textures = new Map(), bitmaps = [];
  let art;
  const disposeArt = () => {
    art?.dispose();
    for (const texture of textures.values()) texture.dispose();
    for (const bitmap of bitmaps) bitmap.close();
  };
  try {
    const buffers = await Promise.all(gltf.buffers.map(b => visualBytes(b.uri).then(bytes => new Uint8Array(bytes))));
    const geometry = gltf.meshes.map(mesh => mesh.primitives.map(p => ({
      position: accessorData(gltf, buffers, p.attributes.POSITION),
      normal: accessorData(gltf, buffers, p.attributes.NORMAL),
      uv: accessorData(gltf, buffers, p.attributes.TEXCOORD_0),
      indices: accessorData(gltf, buffers, p.indices), material: p.material,
    })));
    for (const material of gltf.materials) {
      for (const [role, ref] of [['colour', material.pbrMetallicRoughness?.baseColorTexture], ['normal', material.normalTexture]]) {
        if (!ref || textures.has(role + ':' + ref.index)) continue;
        const image = gltf.images[gltf.textures[ref.index].source];
        const bytes = await visualBytes(image.uri);
        const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }), { colorSpaceConversion: 'none' });
        bitmaps.push(bitmap);
        const texture = new T.Texture(bitmap);
        texture.flipY = false;
        texture.colorSpace = role === 'colour' ? T.SRGBColorSpace : T.NoColorSpace;
        texture.wrapS = texture.wrapT = T.RepeatWrapping;
        texture.needsUpdate = true;
        textures.set(role + ':' + ref.index, texture);
      }
    }
    art = buildVisualTemplate({ gltf, geometry, entryPath: ROOM_PATH }, textures);
    let triangles = 0;
    art.root.traverse(object => {
      if (!object.isMesh) return;
      triangles += object.geometry.index.count / 3;
      object.receiveShadow = /floor|deck/.test(object.name);
    });
    if (triangles !== 104490) throw new Error('The Curdworks mesh inventory differs.');
    return { ...room, art: art.root, triangles, dispose() { disposeArt(); room.ownedWorld.dispose(); } };
  } catch (error) {
    disposeArt();
    room.ownedWorld.dispose();
    throw error;
  }
}
