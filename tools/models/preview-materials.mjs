import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Serve the same material code in both offline WebGL tools as in the game.
// Wait for the actual denim map before measuring pixels or saving a cover.
const source = readFileSync(new URL('../../lib/models/minionMaterials.ts', import.meta.url), 'utf8');
export const previewMaterials = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText + `
export async function finishModel(model, url) {
  if (!repairMinionMaterials(model, url)) return;
  let map;
  model.traverse(obj => {
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of materials) if (m?.name === 'lambert3') map = m.map;
  });
  if (!map) throw Error('Missing denim texture');
  if (map.image) return;
  const manager = THREE.DefaultLoadingManager;
  const { onLoad, onError } = manager;
  try {
    await new Promise((resolve, reject) => {
      manager.onLoad = resolve;
      manager.onError = reject;
    });
  } finally {
    manager.onLoad = onLoad;
    manager.onError = onError;
  }
}`;
