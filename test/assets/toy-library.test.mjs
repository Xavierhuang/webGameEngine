import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { getBounds, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { obstacles, pickups } from '../../tools/models/objects.mjs';
import { occlusion } from '../../tools/models/occlusion.mjs';
import { STARTER_MODEL_METADATA } from '../.build/lib/prefabs/generatedStarterModels.js';
import { listActiveWorldTemplates } from '../.build/lib/worlds/templates.js';
import { buildCharacterVisual } from '../.build/lib/prefabs/characterPayload.js';
import { PICKER_CHARACTERS } from '../.build/lib/prefabs/characters.js';
import { catalogCoverUrl, catalogModelUrl } from '../.build/lib/models/catalogUrls.js';

const starters = Object.values(STARTER_MODEL_METADATA);
const dragon = '/models/red-metal-dragon.glb';
const minion = '/models/minion/minion.glb';
const propUrl = id => '/models/props/' + id + '.glb';
const props = [...pickups, ...obstacles].map(propUrl);

test('baked contact shading is reproducible, directional and independent of scene scale', () => {
  // Two probes at the origin face opposite sides of a nearby square.
  const points = [0,0,0, 0,0,0, -1,-1,.1, 1,-1,.1, 1,1,.1, -1,1,.1];
  const normals = [0,0,1, 0,0,-1, 0,0,1, 0,0,1, 0,0,1, 0,0,1];
  const indices = [2,3,4, 2,4,5];
  const shadow = occlusion(points, normals, indices);
  assert.ok(shadow[0] > .65);
  assert.equal(shadow[1], 0);
  assert.ok(shadow.every(x => x >= 0 && x <= 1));
  assert.deepEqual(occlusion(points.map(v => v * 4), normals, indices), shadow);
});

test('the imported model keeps both its material slots and baked shading', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const root = (await io.read('public' + minion)).getRoot();
  const primitives = root.listMeshes().flatMap(mesh => mesh.listPrimitives());
  for (const slot of ['lambert3', 'VRayMtl7', 'VRayMtl1']) {
    const prim = primitives.find(p => p.getMaterial()?.getName() === slot);
    assert.ok(prim, slot);
    const paint = prim.getAttribute('COLOR_0');
    assert.equal(paint.getCount(), prim.getAttribute('POSITION').getCount());
    assert.ok(paint.getArray().some(v => v < 245), slot);
  }
});

test('every shipped model has a picker entry and a rendered cover', async () => {
  const expected = [...starters.map(s => s.model_url), dragon, minion];
  assert.deepEqual(PICKER_CHARACTERS.map(c => c.model_url).sort(), expected.sort());
  const urls = [...expected, ...props];
  assert.equal(new Set(urls).size, 80);
  for (const url of urls) {
    const cover = catalogCoverUrl(url);
    assert.ok(cover, url);
    assert.ok(catalogModelUrl(url).startsWith(url + '?v='), url);
    const bytes = await readFile('public' + cover.split('?')[0]);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', url);
    assert.ok(bytes.length > 512, url);
  }
  for (const url of ['/uploads/hero.glb', 'https://example.org/models/starters/hero.glb']) {
    assert.equal(catalogModelUrl(url), url);
    assert.equal(catalogCoverUrl(url), null);
  }
});

test('decoded geometry fits the existing scene bounds, including joint transforms', async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions([EXTMeshoptCompression])
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const vector = ({ x, y, z }) => [x, y, z];
  const models = new Map(starters.map(({ model_url, model_bounds: b }) => [
    model_url, { min: vector(b.min), max: vector(b.max) },
  ]));
  models.set(dragon, { min: [-2.982, -1.836, -1.983], max: [2.82, 2.362, 1.983] });
  for (const id of [...pickups, ...obstacles]) {
    const y = obstacles.includes(id) ? 0 : -.5;
    const height = id === 'cloud' ? .59 : 1;
    const halfDepth = ['coin', 'star', 'ring', 'ring-spike', 'treat'].includes(id) ? .12
      : id === 'finish-flag' ? .17 : id === 'cloud' ? .275 : .5;
    models.set(propUrl(id), { min: [-.5, y, -halfDepth], max: [.5, y + height, halfDepth] });
  }
  for (const [url, expected] of models) {
    const root = (await io.read('public' + url)).getRoot();
    const eyelids = root.listMeshes().filter(m => m.getExtras().targetNames?.includes('LingplayBlink'));
    if (url.endsWith('/hero.glb')) assert.ok(eyelids.length);
    for (const m of eyelids) {
      assert.deepEqual(m.getWeights(), [0]);
      const prim = m.listPrimitives()[0];
      const deltas = prim.listTargets()[0].getAttribute('POSITION');
      assert.equal(deltas.getCount(), prim.getAttribute('POSITION').getCount());
      assert.ok(deltas.getArray().every((v, i) => Number.isFinite(v) && (i % 3 === 1 || v === 0)));
      assert.ok(deltas.getArray().some(v => v !== 0));
    }
    const bounds = getBounds(root.listScenes()[0]);
    for (const side of ['min', 'max']) {
      for (let axis = 0; axis < 3; axis++) {
        assert.ok(Math.abs(bounds[side][axis] - expected[side][axis]) < .0005, url + ' ' + side + axis);
      }
    }
    const primitives = root.listMeshes().flatMap(mesh => mesh.listPrimitives());
    assert.ok(primitives.length > 0 && primitives.length <= 20, url);
    for (const mesh of primitives) {
      const vertices = mesh.getAttribute('POSITION').getCount();
      assert.ok(vertices > 0 && mesh.getIndices().getCount() % 3 === 0, url);
      assert.ok(mesh.getIndices().getArray().every(i => i < vertices), url);
      for (const attr of ['POSITION', 'NORMAL', 'COLOR_0']) {
        assert.equal(mesh.getAttribute(attr).getCount(), vertices, url);
        assert.ok(mesh.getAttribute(attr).getArray().every(Number.isFinite), url);
      }
    }
  }
});

test('starter worlds use packaged models for all characters, pickups and obstacles', () => {
  const available = new Set([...PICKER_CHARACTERS.map(c => c.model_url), ...props]);
  for (const template of listActiveWorldTemplates()) {
    for (const scene of template.scenes) {
      for (const object of scene.objects) {
        if (['platform', 'sound'].includes(object.type)) continue;
        assert.equal(object.shape, 'model', object.name);
        assert.ok(available.has(object.modelUrl), object.name);
      }
    }
  }
});

test('a newly placed butterfly shows its wings to the player', () => {
  const butterfly = PICKER_CHARACTERS.find(item => item.id === 'butterfly');
  assert.equal(buildCharacterVisual(butterfly).properties.rotation.y, -90);
});
