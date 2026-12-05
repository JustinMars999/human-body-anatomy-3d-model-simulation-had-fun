import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

export const Z_ANATOMY_BODY_URL =
  'https://cdn.jsdelivr.net/gh/dohunjeon51-design/web-anatomy-3d@main/public/models/body.glb';

let sharedLoader = null;
let zAnatomyPromise = null;
const glbCache = new Map();

export function getSharedGltfLoader() {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/');
    sharedLoader.setDRACOLoader(draco);
  }
  return sharedLoader;
}

export function cleanZAnatomyName(raw) {
  if (!raw) return 'Anatomical Structure';
  return raw
    .replace(/\.\d+$/, '')
    .replace(/_/g, ' ')
    .trim();
}

export function loadCachedGlb(url) {
  if (glbCache.has(url)) return glbCache.get(url);
  const p = new Promise((resolve, reject) => {
    getSharedGltfLoader().load(
      url,
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        resolve(gltf.scene);
      },
      undefined,
      (err) => {
        glbCache.delete(url);
        reject(err);
      }
    );
  });
  glbCache.set(url, p);
  return p;
}

export function loadZAnatomyBody() {
  if (!zAnatomyPromise) {
    zAnatomyPromise = loadCachedGlb(Z_ANATOMY_BODY_URL);
  }
  return zAnatomyPromise;
}

/**
 * Extracts a clean anatomically-aligned subset of meshes from the cached Z-Anatomy body.glb,
 * bakes world matrices, applies realistic PBR bone/tissue materials, and normalizes to studio scale.
 */
export function buildZAnatomySubset(sourceScene, filterFn, options = {}) {
  const {
    targetHeight = 2.4,
    targetCenter = [0, 0, 0],
    rotateY = 0,
    rotateX = 0,
    rotateZ = 0,
    materialFn = null,
    sideFilter = null, // 'left' (x > 0) | 'right' (x < 0) | null
  } = options;

  sourceScene.updateMatrixWorld(true);
  const rawGroup = new THREE.Group();
  const tmpBox = new THREE.Box3();
  const tmpCenter = new THREE.Vector3();

  sourceScene.traverse((child) => {
    if (!child.isMesh) return;
    const rawName = child.name || '';
    const cleanName = cleanZAnatomyName(rawName);
    if (!filterFn(rawName, cleanName)) return;

    if (sideFilter) {
      tmpBox.setFromObject(child);
      tmpBox.getCenter(tmpCenter);
      if (sideFilter === 'left' && tmpCenter.x < 0) return;
      if (sideFilter === 'right' && tmpCenter.x > 0) return;
    }

    const cloned = new THREE.Mesh(child.geometry, child.material);
    cloned.applyMatrix4(child.matrixWorld);
    cloned.name = cleanName;
    cloned.userData.anatomyLabel = cleanName;
    cloned.userData.rawName = rawName;

    if (materialFn) {
      cloned.material = materialFn(cleanName, rawName, child.material);
    } else if (cloned.material) {
      const m = Array.isArray(cloned.material) ? cloned.material[0].clone() : cloned.material.clone();
      if (m.roughness !== undefined) m.roughness = Math.min(0.6, Math.max(0.32, m.roughness || 0.48));
      if (m.metalness !== undefined) m.metalness = 0.04;
      cloned.material = m;
    }

    rawGroup.add(cloned);
  });

  if (rawGroup.children.length === 0) return rawGroup;

  const pivot = new THREE.Group();
  rawGroup.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rawGroup);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Center at origin first so rotations happen cleanly around the anatomical center
  rawGroup.position.sub(center);

  const rotHolder = new THREE.Group();
  rotHolder.add(rawGroup);
  rotHolder.rotation.set(rotateX, rotateY, rotateZ);
  rotHolder.updateMatrixWorld(true);

  const postBox = new THREE.Box3().setFromObject(rotHolder);
  const postSize = new THREE.Vector3();
  const postCenter = new THREE.Vector3();
  postBox.getSize(postSize);
  postBox.getCenter(postCenter);

  const maxSpan = Math.max(postSize.y, postSize.x * 0.85, 0.001);
  const scale = targetHeight / maxSpan;
  rotHolder.scale.setScalar(scale);
  rotHolder.position.set(
    targetCenter[0] - postCenter.x * scale,
    targetCenter[1] - postCenter.y * scale,
    targetCenter[2] - postCenter.z * scale
  );

  pivot.add(rotHolder);
  pivot.userData.meshCount = rawGroup.children.length;
  return pivot;
}

/**
 * Loads an NIH HRA organ GLB, clones its scene graph, registers it to exact millimeter CCF coordinates
 * (or relative to a provided origin offset), and applies optional material styling.
 */
export async function loadNihAlignedOrgan({
  url,
  tr,
  dim,
  name = 'NIH Organ',
  materialFn = null,
}) {
  const source = await loadCachedGlb(url);
  const model = source.clone(true);
  model.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);

  const targetH = (dim?.[1] || 100) / 1000;
  let unitScale = 1.0;
  if (size.y > 0.0001) {
    const ratio = targetH / size.y;
    if (ratio < 0.05 || ratio > 20) unitScale = ratio;
  }
  model.scale.multiplyScalar(unitScale);
  model.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(model);
  if (tr) {
    const targetMin = new THREE.Vector3(tr[0] / 1000, tr[1] / 1000, tr[2] / 1000);
    model.position.sub(scaledBox.min).add(targetMin);
  } else {
    const c = new THREE.Vector3();
    scaledBox.getCenter(c);
    model.position.sub(c);
  }

  model.traverse((child) => {
    if (!child.isMesh) return;
    child.userData.anatomyLabel = name;
    if (materialFn) {
      child.material = materialFn(child.name, child.material);
    } else if (child.material) {
      const cloneMat = (m) => {
        const cm = m.clone();
        if (cm.roughness !== undefined) cm.roughness = Math.min(0.62, Math.max(0.28, cm.roughness || 0.44));
        if (cm.metalness !== undefined) cm.metalness = Math.min(0.12, cm.metalness || 0.04);
        return cm;
      };
      child.material = Array.isArray(child.material) ? child.material.map(cloneMat) : cloneMat(child.material);
    }
  });

  return model;
}
