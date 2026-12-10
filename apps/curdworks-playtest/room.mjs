import * as T from '@nautilus-engine/renderer/render-effects/three';
import { compileParts, openPartDefinition, openPartsDocument } from '@nautilus-engine/map-core/parts';
import { BODY, createCurdworksWorld } from './interactions.mjs';
import { accessorData } from './packages/native-workshop/gltf.mjs';
import { buildVisualTemplate } from './packages/native-workshop/three.mjs';

const ROOM_PATH = 'assets/room-archetypes/curdworks-larder-v1/joined.manifest.json';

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
  if (!entry.ok) throw new Error('The joined room manifest could not be read.');
  const manifest = await entry.json();
  const [arrangement] = manifest.arrangements;
  const cached = new Map();
  function bytes(ref) {
    if (!cached.has(ref.path)) cached.set(ref.path, checkedBytes(new URL(ref.path, document.baseURI), ref));
    return cached.get(ref.path);
  }
  const json = async ref => JSON.parse(new TextDecoder().decode(await bytes(ref)));
  const [partDocument, recipe, definitions, gltf] = await Promise.all([
    json(arrangement.document).then(openPartsDocument), json(arrangement.recipe),
    Promise.all([...manifest.components.map(c => c.definition), manifest.doorDefinition].map(ref => json(ref).then(openPartDefinition))),
    json(arrangement.scene),
  ]);
  const compiled = compileParts(partDocument, { definitions, bodyProfile: BODY });
  if (!compiled.ok) throw new Error('The joined rooms could not be compiled: ' + JSON.stringify(compiled.diagnostics));
  const { world, interactions, renderBindings } = compiled.scene;
  const doorBindings = renderBindings.filter(binding => binding.instanceId === 'larder-return');
  const leaf = doorBindings.find(binding => binding.type === 'door-leaf');
  if (world.floors.length !== 2 || interactions.stairs.length !== 1 || interactions.doors.length !== 1 || interactions.doors[0].id !== leaf?.doorId) {
    throw new Error('The preview requires two floors, one native descent and one native door.');
  }
  const identity = { id: manifest.id, version: 1, sourcePin: 'f98cef12057cec28227e98f1b3acc94d79bba343' };
  const ownedWorld = createCurdworksWorld({ identity, scene: compiled.scene, start: recipe.poses.spawn, curdworksOffset: recipe.curdworksOffset });
  const byURL = new Map(manifest.visualResources.map(ref => [new URL(ref.path, document.baseURI).href, ref]));
  const visualURL = new URL(arrangement.scene.path, document.baseURI);
  const visualBytes = uri => {
    const ref = byURL.get(new URL(uri, visualURL).href);
    if (!ref) throw new Error('The glTF uses an undeclared resource: ' + uri);
    return bytes(ref);
  };
  return { identity, ownedWorld, scene: compiled.scene, leaf, frame: doorBindings.filter(binding => binding.type === 'box'),
    gltf, visualBytes, recipe };
}

function addEntryArt(art, { frame, leaf }, ownedGeometry) {
  const group = new T.Group();
  group.name = 'Door to Curdworks';
  const oak = art.materials.find(material => material.name === leaf.material);
  const iron = art.materials.find(material => material.name === 'curdworks-kit:iron');
  if (!oak || !iron) throw new Error('The Curdworks entry materials are missing.');
  function box(parent, material, x, y, z, width, height, depth) {
    const geometry = new T.BoxGeometry(width, height, depth);
    ownedGeometry.push(geometry);
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  for (const { bounds: { min, max } } of frame) {
    box(group, oak, (min.x + max.x) / 2, (min.h + max.h) / 2, (min.y + max.y) / 2,
      max.x - min.x, max.h - min.h, max.y - min.y);
  }
  const pivot = new T.Group();
  pivot.position.set(leaf.hinge.x, leaf.hinge.h, leaf.hinge.y);
  const { widthM: width, heightM: height, thicknessM: depth, offsetM: offset, bottomM: bottom } = leaf.leaf;
  const boardWidth = width / 7;
  box(pivot, oak, offset + width / 2, bottom + height / 2, 0, width, height, depth - .014);
  for (let i = 0; i < 7; i++) {
    box(pivot, oak, offset + (i + .5) * boardWidth, bottom + height / 2, 0, boardWidth - .003, height, depth - .006);
  }
  for (const face of [-1, 1]) {
    for (const rail of [.27, .72]) {
      box(pivot, iron, offset + width / 2, bottom + height * rail, face * (depth / 2 - .003), width - .09, .075, .006);
    }
    box(pivot, iron, offset + width - .16, bottom + height * .46, face * (depth / 2 - .003), .13, .17, .006);
  }
  group.add(pivot);
  art.root.add(group);
  return open => {
    pivot.rotation.y = open ? leaf.openYawRadians : leaf.closedYawRadians;
    return pivot.rotation.y;
  };
}

export async function openCurdworks() {
  const room = await loadRoom();
  const { gltf, visualBytes } = room;
  const textures = new Map(), bitmaps = [];
  const entryGeometry = [];
  let art;
  const disposeArt = () => {
    art?.dispose();
    for (const geometry of entryGeometry) geometry.dispose();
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
    for (const [index, descriptor] of gltf.materials.entries()) {
      if (descriptor.alphaMode === 'BLEND') {
        art.materials[index].transparent = true;
        art.materials[index].depthWrite = false;
      }
    }
    let triangles = 0;
    art.root.traverse(object => {
      if (!object.isMesh) return;
      triangles += object.geometry.index.count / 3;
      object.receiveShadow = /floor|deck|grade.flag|pallet/.test(object.name);
    });
    const updateDoor = addEntryArt(art, room, entryGeometry);
    return { ...room, art: art.root, triangles, updateDoor, dispose() { disposeArt(); room.ownedWorld.dispose(); } };
  } catch (error) {
    disposeArt();
    room.ownedWorld.dispose();
    throw error;
  }
}
