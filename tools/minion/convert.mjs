#!/usr/bin/env node
/**
 * Convert the Minion FBX to a GLB the player can load in one request.
 *
 * The FBX is 6 MB of geometry plus a 1.7 MB texture, parsed in the browser by
 * FBXLoader — the single heaviest asset in the product, ten times any starter.
 * This parses it here with the same loader (and the same tiny DOM shim
 * test/prefabs/minion-assets.test.mjs uses), keeps every material *name* so
 * lib/models/minionMaterials.ts can still repair colours by name, drops the
 * texture maps (GLTFExporter needs a canvas to embed images; the one texture
 * is re-attached at runtime by URL), and writes a binary glTF that
 * tools/models/compress.mjs then meshopt-compresses.
 *
 *   node tools/minion/convert.mjs
 */

import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { occlusion } from '../models/occlusion.mjs';

// FBXLoader hands external images to ImageLoader, which wants a DOM element.
globalThis.document = {
  createElementNS() {
    return { addEventListener() {}, removeEventListener() {}, set src(value) { this.currentSrc = value; } };
  },
};
globalThis.self = globalThis;
globalThis.window = globalThis;
// GLTFExporter reads its own Blob back through FileReader, which Node lacks.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((result) => { this.result = result; this.onloadend?.({ target: this }); this.onload?.({ target: this }); });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((result) => {
      this.result = `data:${blob.type};base64,${Buffer.from(result).toString('base64')}`;
      this.onloadend?.({ target: this }); this.onload?.({ target: this });
    });
  }
};

const THREE = await import('three');
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FBX = path.join(ROOT, 'public/models/minion/FBX/Minion_FBX.fbx');
const OUT = path.join(ROOT, 'public/models/minion/minion.glb');

const bytes = fs.readFileSync(FBX);
const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const model = new FBXLoader(new THREE.LoadingManager()).parse(buffer, '/models/minion/FBX/');

const materials = new Map();
model.traverse((object) => {
  if (!object.isMesh) return;
  const list = Array.isArray(object.material) ? object.material : [object.material];
  for (const material of list) {
    const hadMap = Boolean(material.map);
    materials.set(material.name, { hadMap, type: material.type });
    // No canvas here to encode images with; the runtime re-attaches the one
    // texture by material name.
    material.map = null;
    material.needsUpdate = true;
  }
});
console.log('materials:', [...materials.entries()].map(([name, m]) => `${name}${m.hadMap ? ' (had texture)' : ''}`).join(', '));

const exporter = new GLTFExporter();
const glb = await exporter.parseAsync(model, { binary: true, onlyVisible: false, embedImages: false });
const RAW = OUT.replace(/\.glb$/, '.raw.glb');
fs.writeFileSync(RAW, Buffer.from(glb));
console.log(`exported ${(fs.statSync(RAW).size / 1024 / 1024).toFixed(1)} MB of raw geometry from a ${(bytes.length / 1024 / 1024).toFixed(1)} MB FBX`);

// 706k vertices for a cartoon character is render-farm detail. A quarter of
// them, welded, then meshopt-compressed, is visually the same Minion at under
// a megabyte. The error bound is relative to the mesh extent.
const CLI = path.join(ROOT, 'node_modules/.bin/gltf-transform');
const SIMPLIFIED = OUT.replace(/\.glb$/, '.simplified.glb');
const WELDED = OUT.replace(/\.glb$/, '.welded.glb');
execFileSync(CLI, ['simplify', RAW, SIMPLIFIED, '--ratio', '0.25', '--error', '0.0005'], { stdio: 'inherit' });
execFileSync(CLI, ['weld', SIMPLIFIED, WELDED], { stdio: 'inherit' });
// Shade the supplied geometry after simplification. The material repair
// multiplies these neutral vertex colors by the original palette and denim.
const io = new NodeIO();
const doc = await io.read(WELDED);
const points = [], normals = [], triangles = [], parts = [];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const world = new THREE.Matrix4().fromArray(node.getWorldMatrix());
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(world);
  for (const part of mesh.listPrimitives()) {
    const pos = part.getAttribute('POSITION');
    const normal = part.getAttribute('NORMAL');
    const offset = points.length / 3;
    parts.push({ part, offset, count: pos.getCount() });
    for (let i = 0; i < pos.getCount(); i++) {
      points.push(...new THREE.Vector3(...pos.getElement(i, [])).applyMatrix4(world).toArray());
      normals.push(...new THREE.Vector3(...normal.getElement(i, [])).applyNormalMatrix(normalMatrix).toArray());
    }
    for (const index of part.getIndices().getArray()) triangles.push(offset + index);
  }
}
const ao = occlusion(points, normals, triangles);
for (const { part, offset, count } of parts) {
  const rgba = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    const darkness = Math.min(1, ao[offset + i] * 1.45);
    const level = Math.round(255 - 143 * darkness);
    rgba.set([level, level, level + Math.round(22 * darkness), 255], i * 4);
  }
  part.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4')
    .setArray(rgba).setNormalized(true).setBuffer(part.getAttribute('POSITION').getBuffer()));
}
await io.write(WELDED, doc);
execFileSync(CLI, ['meshopt', WELDED, OUT, '--level', 'medium', '--quantize-position', '16'], { stdio: 'inherit' });
for (const tmp of [RAW, SIMPLIFIED, WELDED]) fs.rmSync(tmp, { force: true });
console.log(`wrote ${path.relative(ROOT, OUT)} (${(fs.statSync(OUT).size / 1024).toFixed(0)}K)`);
