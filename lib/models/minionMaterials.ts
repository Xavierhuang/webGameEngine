import * as THREE from 'three';

/**
 * The Minion ships as a meshopt GLB (tools/minion/convert.mjs) at 0.9 MB,
 * down from a 6 MB FBX plus a 1.7 MB texture parsed in the browser. The FBX
 * stays in the repo as the source the converter reads.
 */
export const MINION_MODEL_URL = '/models/minion/minion.glb';
export const MINION_LEGACY_FBX_URL = '/models/minion/FBX/Minion_FBX.fbx';
/** The one texture the model uses (the overalls, material `lambert3`). */
export const MINION_JEANS_TEXTURE_URL = '/models/minion/FBX/jeans_texture4807.jpg';

let jeansTexture: THREE.Texture | null = null;

/**
 * GLTFExporter cannot embed images without a canvas, so the converted GLB
 * carries no texture and the runtime attaches it here. FBXLoader used to do
 * the same job by URL; the UV convention is unchanged, so the default flipY
 * matches. Browser only — the exporter and node tests never reach this.
 */
function loadJeansTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  if (!jeansTexture) {
    jeansTexture = new THREE.TextureLoader().load(MINION_JEANS_TEXTURE_URL);
    jeansTexture.colorSpace = THREE.SRGBColorSpace;
    jeansTexture.anisotropy = 4;
  }
  return jeansTexture;
}

const COLORS = {
  yellow: 0xf5d328,
  charcoal: 0x20242b,
  white: 0xf7f7f2,
  brown: 0x704214,
  black: 0x171717,
  silver: 0xb8bec7,
} as const;

type ColorMaterial = THREE.Material & { color?: THREE.Color; map?: THREE.Texture | null };

export function repairMinionMaterials(root: THREE.Object3D, modelUrl: string): boolean {
  if (modelUrl !== MINION_MODEL_URL && modelUrl !== MINION_LEGACY_FBX_URL) return false;

  root.traverse((object) => {
    if (!(object as THREE.Mesh).isMesh) return;

    const mesh = object as THREE.Mesh;
    const originals = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const repaired = originals.map((original) => repairMaterial(original));
    mesh.material = Array.isArray(mesh.material) ? repaired : repaired[0];
  });

  return true;
}

function repairMaterial(original: THREE.Material): THREE.Material {
  switch (original.name) {
    case 'VRayMtl1':
    case 'VRayMtl2':
      return cloneWithColor(original, COLORS.yellow);
    case 'VRayMtl4':
    case 'VRayMtl8':
    case 'VRayMtl9':
    case 'lambert2':
      return cloneWithColor(original, COLORS.charcoal);
    case 'VRayMtl3':
    case 'VRayMtl5':
      return cloneWithColor(original, COLORS.white);
    case 'lambert3': {
      const repaired = cloneWithColor(original, 0xffffff) as ColorMaterial;
      if (repaired instanceof THREE.MeshStandardMaterial) {
        repaired.roughness = 0.86;
        repaired.metalness = 0;
      }
      if (!repaired.map) {
        const texture = loadJeansTexture();
        if (texture) { repaired.map = texture; repaired.needsUpdate = true; }
      }
      return repaired;
    }
    case 'VRayMtl6':
      return cloneWithColor(original, COLORS.brown);
    case 'lambert9':
      return cloneWithColor(original, COLORS.black);
    case 'VRayMtl7':
      return createGoggleMaterial(original);
    default:
      return original.clone();
  }
}

function cloneWithColor(original: THREE.Material, color: number): THREE.Material {
  const repaired = original.clone() as ColorMaterial;
  repaired.color?.setHex(color);
  if (repaired instanceof THREE.MeshStandardMaterial) {
    const iris = color === COLORS.brown || color === COLORS.white || color === COLORS.black;
    repaired.metalness = 0;
    repaired.roughness = iris ? 0.25 : color === COLORS.yellow ? 0.51 : 0.68;
  }
  return repaired;
}

function createGoggleMaterial(original: THREE.Material): THREE.MeshStandardMaterial {
  const textured = original as ColorMaterial;
  const repaired = new THREE.MeshStandardMaterial({
    color: COLORS.silver,
    vertexColors: original.vertexColors,
    map: textured.map,
    side: original.side,
    transparent: original.transparent,
    opacity: original.opacity,
    alphaTest: original.alphaTest,
    depthTest: original.depthTest,
    depthWrite: original.depthWrite,
    metalness: 0.75,
    roughness: 0.3,
  });
  repaired.name = original.name;
  return repaired;
}
