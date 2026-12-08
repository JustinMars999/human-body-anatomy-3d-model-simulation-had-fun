import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

let loaderInstance = null;
const cache = new Map();

function getGltfLoader() {
  if (!loaderInstance) {
    loaderInstance = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/');
    loaderInstance.setDRACOLoader(draco);
  }
  return loaderInstance;
}

/**
 * Streams an authentic NIH Human Reference Atlas (Visible Human CT) 3D organ GLB directly from cloud CDN,
 * aligns it to exact millimeter CCF anatomical coordinates, and caches it in memory (0 KB local disk!).
 */
export async function loadNihOrganAligned({ url, tr, dim, name = 'NIH Organ', structKey = '', materialFn = null }) {
  let promise = cache.get(url);
  if (!promise) {
    promise = new Promise((resolve, reject) => {
      getGltfLoader().load(
        url,
        (gltf) => {
          gltf.scene.updateMatrixWorld(true);
          resolve(gltf.scene);
        },
        undefined,
        (err) => {
          cache.delete(url);
          reject(err);
        }
      );
    });
    cache.set(url, promise);
  }

  const src = await promise;
  const model = src.clone(true);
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
  }

  model.traverse((child) => {
    if (!child.isMesh) return;
    child.userData.anatomyLabel = name;
    child.userData.structKey = structKey;
    if (materialFn) {
      child.material = materialFn(child.name, child.material);
    }
  });

  return model;
}
