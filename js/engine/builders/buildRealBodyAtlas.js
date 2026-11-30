import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { NIH_ORGANS, NIH_ORGAN_LIST, NIH_SYSTEMS } from '../../data/nihCatalog.js';
import { makePinLabel } from '../labels.js';

export function formatNihSubmeshName(raw) {
  if (!raw) return null;
  const cleaned = raw
    .replace(/^(VH_[MF]_|Allen_|SBU_[MF]_|NIH_[MF]_|3d-vh-[mf]-)/i, '')
    .replace(/_\d+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length < 2) return null;
  return cleaned.replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Real Medical-Grade NIH Visible Human 3D Atlas (Male & Female exact millimeter alignment!)
 * Includes live clickable 3D Pin Labels on every organ + sub-structure pins when focused!
 */
export function buildRealBodyAtlas(callbacks = {}) {
  const root = new THREE.Group();
  root.name = 'RealBodyAtlasRoot';

  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/');
  loader.setDRACOLoader(draco);

  const clipPlanes = {
    axial: new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.0),
    sagittal: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 2.0),
    coronal: new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.0),
  };

  const sliceGlassMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sliceBorderMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });

  const makeSliceVis = (w, h) => {
    const g = new THREE.Group();
    g.add(
      new THREE.Mesh(new THREE.PlaneGeometry(w, h), sliceGlassMat),
      new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), sliceBorderMat)
    );
    g.visible = false;
    return g;
  };

  const sliceVisuals = {
    axial: makeSliceVis(0.95, 0.65),
    sagittal: makeSliceVis(0.65, 1.95),
    coronal: makeSliceVis(0.95, 1.95),
  };
  sliceVisuals.axial.rotation.x = Math.PI / 2;
  sliceVisuals.sagittal.rotation.y = Math.PI / 2;
  root.add(sliceVisuals.axial, sliceVisuals.sagittal, sliceVisuals.coronal);

  const bodyContainer = new THREE.Group();
  root.add(bodyContainer);

  // Sub-structure pins group (shown when an organ like Liver / Heart / Brain is selected!)
  const subLabelGroup = new THREE.Group();
  root.add(subLabelGroup);

  const state = {
    sex: 'male',
    explode: 0,
    xray: false,
    showLabels: true,
    quizMode: false,
    loadedCount: 0,
    totalQueued: 0,
    systemVisible: {},
    hiddenOrgans: new Set(),
    isolatedOrgan: null,
    sliceEnabled: { axial: false, sagittal: false, coronal: false },
    slicePos: { axial: 0.55, sagittal: 0.02, coronal: 0.02 },
  };
  NIH_SYSTEMS.forEach((s) => (state.systemVisible[s.id] = s.defaultVisible));

  const loadedCache = new Map();
  const activeOrganGroups = new Map();
  const organPins = new Map(); // organId -> CSS2DObject

  const sysColorMap = Object.fromEntries(NIH_SYSTEMS.map((s) => [s.id, s.color]));

  const getActiveClipPlanes = () => {
    const arr = [];
    if (state.sliceEnabled.axial) arr.push(clipPlanes.axial);
    if (state.sliceEnabled.sagittal) arr.push(clipPlanes.sagittal);
    if (state.sliceEnabled.coronal) arr.push(clipPlanes.coronal);
    return arr;
  };

  const applyClipPlanesToAll = () => {
    const active = getActiveClipPlanes();
    activeOrganGroups.forEach((group) => {
      group.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            m.clippingPlanes = active;
            m.clipShadows = true;
            m.side = active.length > 0 ? THREE.DoubleSide : THREE.FrontSide;
          });
        }
      });
    });
  };

  const applyVisibilityAndMaterials = () => {
    activeOrganGroups.forEach((group, organId) => {
      const meta = NIH_ORGANS[organId];
      if (!meta) return;

      const sexMatch = meta.sex === 'both' || meta.sex === state.sex;
      let vis = sexMatch && state.systemVisible[meta.system] && !state.hiddenOrgans.has(organId);
      if (state.isolatedOrgan) vis = organId === state.isolatedOrgan;
      group.visible = vis;

      const pin = organPins.get(organId);
      if (pin) {
        const showPin = vis && state.showLabels && !state.quizMode && meta.system !== 'integumentary' && !state.isolatedOrgan;
        pin.visible = showPin;
      }

      const isSkin = meta.system === 'integumentary';
      const targetOpacity = isSkin ? 0.24 : state.xray && state.isolatedOrgan !== organId ? 0.32 : 1.0;

      group.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            m.transparent = targetOpacity < 0.99;
            m.opacity = targetOpacity;
            m.depthWrite = targetOpacity >= 0.9;
          });
        }
      });
    });

    subLabelGroup.visible = state.showLabels && !state.quizMode;
  };

  const notifyLoadStatus = (loadingName = '') => {
    if (callbacks.onLoadProgress) {
      callbacks.onLoadProgress({
        loaded: state.loadedCount,
        total: state.totalQueued,
        currentName: loadingName,
      });
    }
  };

  const loadOrgan = (organId, forceShow = false) => {
    const meta = NIH_ORGANS[organId];
    if (!meta) return Promise.resolve(null);

    const isFemale = state.sex === 'female';
    const url = isFemale && meta.urlFemale ? meta.urlFemale : meta.url;
    const tr = isFemale && meta.trFemale ? meta.trFemale : meta.tr;
    const dim = isFemale && meta.dimFemale ? meta.dimFemale : meta.dim;
    const cacheKey = `${organId}_${state.sex}_${url}`;

    if (activeOrganGroups.has(organId)) {
      const existing = activeOrganGroups.get(organId);
      if (existing.userData.cacheKey === cacheKey) {
        if (forceShow) {
          state.systemVisible[meta.system] = true;
          state.hiddenOrgans.delete(organId);
          applyVisibilityAndMaterials();
        }
        return Promise.resolve(existing);
      }
      bodyContainer.remove(existing);
      activeOrganGroups.delete(organId);
    }

    if (loadedCache.has(cacheKey)) {
      const cached = loadedCache.get(cacheKey);
      bodyContainer.add(cached);
      activeOrganGroups.set(organId, cached);
      organPins.set(organId, cached.userData.pinObj);
      applyVisibilityAndMaterials();
      applyClipPlanesToAll();
      return Promise.resolve(cached);
    }

    state.totalQueued += 1;
    notifyLoadStatus(meta.name);

    return new Promise((resolve) => {
      loader.load(
        url,
        (gltf) => {
          const model = gltf.scene;
          const wrapper = new THREE.Group();
          wrapper.name = `nih_${organId}`;
          wrapper.userData.organId = organId;
          wrapper.userData.cacheKey = cacheKey;
          wrapper.userData.explodeOffset = new THREE.Vector3(...(meta.explode || [0, 0, 0]));

          // Exact NIH CCF millimeter registration for Male AND Female!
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
          const targetMin = new THREE.Vector3(tr[0] / 1000, tr[1] / 1000, tr[2] / 1000);
          model.position.sub(scaledBox.min).add(targetMin);

          // Center Female body smoothly in Z so Male & Female sit on the exact same studio pedestal!
          if (isFemale) {
            model.position.z += 0.052;
            model.position.y += 0.04;
          }

          model.traverse((child) => {
            if (child.isMesh) {
              child.userData.organId = organId;
              child.userData.systemId = meta.system;
              child.userData.submeshName = formatNihSubmeshName(child.name) || meta.name;
              if (child.material) {
                const cloneMat = (m) => {
                  const cm = m.clone();
                  if (cm.roughness !== undefined) cm.roughness = Math.min(0.66, Math.max(0.28, cm.roughness || 0.45));
                  if (cm.metalness !== undefined) cm.metalness = Math.min(0.15, cm.metalness || 0.04);
                  if (meta.system === 'integumentary') {
                    cm.color = new THREE.Color(0xdcb59a);
                    cm.transparent = true;
                    cm.opacity = 0.24;
                    cm.depthWrite = false;
                  }
                  return cm;
                };
                child.material = Array.isArray(child.material) ? child.material.map(cloneMat) : cloneMat(child.material);
              }
            }
          });

          wrapper.add(model);

          // Attach clickable 3D anatomical pin label directly at the organ's world center!
          if (meta.system !== 'integumentary') {
            const finalBox = new THREE.Box3().setFromObject(model);
            const c = new THREE.Vector3();
            finalBox.getCenter(c);
            const pin = makePinLabel(meta.name, {
              color: sysColorMap[meta.system] || '#0284c7',
              onClick: () => {
                if (callbacks.onPinClick) callbacks.onPinClick(organId, null);
              },
            });
            pin.position.copy(c);
            wrapper.add(pin);
            wrapper.userData.pinObj = pin;
            organPins.set(organId, pin);
          }

          wrapper.userData.basePosition = wrapper.position.clone();
          wrapper.position.copy(wrapper.userData.basePosition).addScaledVector(wrapper.userData.explodeOffset, state.explode);

          loadedCache.set(cacheKey, wrapper);
          bodyContainer.add(wrapper);
          activeOrganGroups.set(organId, wrapper);

          state.loadedCount += 1;
          applyVisibilityAndMaterials();
          applyClipPlanesToAll();
          notifyLoadStatus(meta.name);
          resolve(wrapper);
        },
        undefined,
        () => {
          state.loadedCount += 1;
          notifyLoadStatus('');
          resolve(null);
        }
      );
    });
  };

  /**
   * Shows detailed sub-part 3D callout labels (like Liver's Right Lobe, Left Lobe,
   * Falciform Ligament, Gallbladder, Bile Duct, IVC!) when an organ is selected!
   */
  const showSubLabelsForOrgan = (organId) => {
    while (subLabelGroup.children.length > 0) {
      const c = subLabelGroup.children[0];
      if (c.element && c.element.parentNode) c.element.parentNode.removeChild(c.element);
      subLabelGroup.remove(c);
    }
    if (!organId) return;
    const meta = NIH_ORGANS[organId];
    if (!meta || !meta.subLabels) return;

    const { center } = getOrganCenter(organId);
    meta.subLabels.forEach((sl) => {
      const pin = makePinLabel(sl.name, {
        color: '#f59e0b',
        sub: true,
        title: sl.fn,
        onClick: () => {
          if (callbacks.onSubLabelClick) callbacks.onSubLabelClick(organId, sl.name, sl.fn);
        },
      });
      pin.position.set(center.x + sl.offset[0], center.y + sl.offset[1], center.z + sl.offset[2]);
      subLabelGroup.add(pin);
    });
    subLabelGroup.visible = state.showLabels && !state.quizMode;
  };

  const loadForCurrentSex = async () => {
    const core = NIH_ORGAN_LIST.filter((o) => o.autoLoad && !o.deferred && (o.sex === 'both' || o.sex === state.sex));
    const deferred = NIH_ORGAN_LIST.filter((o) => o.autoLoad && o.deferred && (o.sex === 'both' || o.sex === state.sex));
    await Promise.all(core.map((o) => loadOrgan(o.id)));
    for (const o of deferred) await loadOrgan(o.id);
    applyVisibilityAndMaterials();
  };

  loadForCurrentSex();

  const setSex = (sex) => {
    if (sex === state.sex) return;
    state.sex = sex;
    // Remove all previous sex meshes cleanly so Female/Male NEVER mix coordinates!
    Array.from(activeOrganGroups.keys()).forEach((oid) => {
      const g = activeOrganGroups.get(oid);
      if (g) {
        if (g.userData.pinObj?.element?.parentNode) {
          g.userData.pinObj.element.parentNode.removeChild(g.userData.pinObj.element);
        }
        bodyContainer.remove(g);
      }
      activeOrganGroups.delete(oid);
      organPins.delete(oid);
    });
    showSubLabelsForOrgan(null);
    loadForCurrentSex();
    if (state.systemVisible.integumentary) loadOrgan('skin_shell', true);
    if (state.systemVisible.cardiovascular && loadedCache.has(`blood_vasculature_male_${NIH_ORGANS.blood_vasculature.url}`)) {
      loadOrgan('blood_vasculature', true);
    }
  };

  const setSystemVisible = (systemId, visible) => {
    state.systemVisible[systemId] = visible;
    if (visible) {
      NIH_ORGAN_LIST.filter((o) => o.system === systemId && (o.sex === 'both' || o.sex === state.sex)).forEach((o) => {
        if (!activeOrganGroups.has(o.id)) loadOrgan(o.id, true);
      });
    }
    applyVisibilityAndMaterials();
  };

  const setShowLabels = (show) => {
    state.showLabels = show;
    applyVisibilityAndMaterials();
  };

  const setQuizMode = (isQuiz) => {
    state.quizMode = isQuiz;
    applyVisibilityAndMaterials();
  };

  const setExplode = (amount) => {
    state.explode = amount;
    activeOrganGroups.forEach((group) => {
      const base = group.userData.basePosition;
      const off = group.userData.explodeOffset;
      if (base && off) group.position.copy(base).addScaledVector(off, amount);
    });
  };

  const setXray = (enabled) => {
    state.xray = enabled;
    applyVisibilityAndMaterials();
  };

  const setSlice = (axis, enabled, pos) => {
    if (typeof enabled === 'boolean') state.sliceEnabled[axis] = enabled;
    if (typeof pos === 'number') state.slicePos[axis] = pos;
    if (axis === 'axial') {
      clipPlanes.axial.constant = state.slicePos.axial;
      sliceVisuals.axial.position.set(0, state.slicePos.axial, 0);
      sliceVisuals.axial.visible = state.sliceEnabled.axial;
    } else if (axis === 'sagittal') {
      clipPlanes.sagittal.constant = state.slicePos.sagittal;
      sliceVisuals.sagittal.position.set(state.slicePos.sagittal, 0.1, 0);
      sliceVisuals.sagittal.visible = state.sliceEnabled.sagittal;
    } else if (axis === 'coronal') {
      clipPlanes.coronal.constant = state.slicePos.coronal;
      sliceVisuals.coronal.position.set(0, 0.1, state.slicePos.coronal);
      sliceVisuals.coronal.visible = state.sliceEnabled.coronal;
    }
    applyClipPlanesToAll();
  };

  const hideOrgan = (organId) => {
    state.hiddenOrgans.add(organId);
    if (state.isolatedOrgan === organId) state.isolatedOrgan = null;
    showSubLabelsForOrgan(null);
    applyVisibilityAndMaterials();
  };

  const isolateOrgan = (organId) => {
    state.isolatedOrgan = state.isolatedOrgan === organId ? null : organId;
    applyVisibilityAndMaterials();
  };

  const resetAll = () => {
    state.hiddenOrgans.clear();
    state.isolatedOrgan = null;
    state.explode = 0;
    state.xray = false;
    NIH_SYSTEMS.forEach((s) => (state.systemVisible[s.id] = s.defaultVisible));
    ['axial', 'sagittal', 'coronal'].forEach((ax) => setSlice(ax, false, state.slicePos[ax]));
    setExplode(0);
    showSubLabelsForOrgan(null);
    applyVisibilityAndMaterials();
  };

  const getOrganCenter = (organId) => {
    const group = activeOrganGroups.get(organId);
    if (group) {
      const box = new THREE.Box3().setFromObject(group);
      if (!box.isEmpty()) {
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);
        return { center, radius: Math.max(0.14, size.length() * 0.65) };
      }
    }
    const meta = NIH_ORGANS[organId];
    if (!meta) return { center: new THREE.Vector3(0, 0.35, 0), radius: 0.45 };
    const tr = state.sex === 'female' && meta.trFemale ? meta.trFemale : meta.tr;
    const dim = state.sex === 'female' && meta.dimFemale ? meta.dimFemale : meta.dim;
    return {
      center: new THREE.Vector3((tr[0] + dim[0] * 0.5) / 1000, (tr[1] + dim[1] * 0.5) / 1000, (tr[2] + dim[2] * 0.5) / 1000),
      radius: Math.max(0.18, (Math.max(...dim) / 1000) * 1.4),
    };
  };

  const update = (time) => {
    const heart = activeOrganGroups.get('heart');
    if (heart && heart.visible) {
      const beatPhase = (time * 1.2) % 1.0;
      const pulse = Math.exp(-Math.pow((beatPhase - 0.16) / 0.07, 2)) * 0.025;
      heart.scale.setScalar(1 + pulse);
    }
  };

  return {
    root,
    bodyContainer,
    activeOrganGroups,
    state,
    loadOrgan,
    setSex,
    setSystemVisible,
    setShowLabels,
    setQuizMode,
    setExplode,
    setXray,
    setSlice,
    hideOrgan,
    isolateOrgan,
    resetAll,
    getOrganCenter,
    showSubLabelsForOrgan,
    update,
    defaultCamera: { pos: [0.12, 0.3, 1.85], target: [-0.02, 0.16, -0.02] },
  };
}
