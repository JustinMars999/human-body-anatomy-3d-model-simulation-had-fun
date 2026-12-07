import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { NIH_ORGANS, NIH_ORGAN_LIST, NIH_SYSTEMS } from '../../data/nihCatalog.js';
import { makePinLabel } from '../labels.js';
import { loadZAnatomyBody, buildZAnatomySubset } from '../zAnatomyLoader.js';

const FULL_RAD_BONES_RX =
  /^(Parietal|Frontal|Occipital|Sphenoid|Temporal|Ethmoid|Inferior nasal concha|Lacrimal|Nasal|Vomer|Maxilla|Palatine|Zygomatic|Mandible|Hyoid|Atlas \(C1\)|Axis \(C2\)|Vertebra [CTL]\d+|Sacrum|Coccyx|Hip bone|First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib|^(Parietal|Frontal|Occipital|Sphenoid|Temporal|Ethmoid|Inferior nasal concha|Lacrimal|Nasal|Vomer|Maxilla|Palatine|Zygomatic|Mandible|Hyoid|Atlas \(C1\)|Axis \(C2\)|Vertebra [CTL]\d+|Sacrum|Coccyx|Hip bone|Manubrium|Body of sternum|Xiphoid process|Clavicle|Scapula|Humerus|Radius|Ulna|Femur|Patella|Tibia|Fibula|Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum|Talus|Calcaneus|Navicular|Cuboid|Intermediate cuneiform|Lateral cuneiform|Medial cuneiform)|metacarpal bone|phalanx of .* finger|metatarsal bone|^Costal cartilage|^(Upper|Lower) .*(incisor|canine|premolar|molar)/i;
const RAD_NOT_BONE_RX = /muscle|artery|vein|nerve|fascia|ligament|gland|tendon|skin|fat/i;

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

  // Real 206-Bone Z-Anatomy Skeleton Overlay for 360° Real 3D X-Ray DRR & 3D Cinematic CT VRT Angiography!
  const radSkeletonHost = new THREE.Group();
  radSkeletonHost.visible = false;
  bodyContainer.add(radSkeletonHost);
  let radSkeletonLoaded = false;
  let radSkeletonLoading = false;

  const drrBoneMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const vrtBoneMat = new THREE.MeshPhysicalMaterial({
    color: 0xf3e1c2,
    emissive: 0x3a2610,
    emissiveIntensity: 0.28,
    roughness: 0.44,
    metalness: 0.04,
  });

  const ensureRadSkeletonLoaded = () => {
    if (radSkeletonLoaded || radSkeletonLoading) return;
    radSkeletonLoading = true;
    loadZAnatomyBody()
      .then((scene) => {
        const subset = buildZAnatomySubset(
          scene,
          (_raw, clean) => FULL_RAD_BONES_RX.test(clean) && !RAD_NOT_BONE_RX.test(clean),
          {
            targetHeight: 1.72,
            targetCenter: [0.0, 0.04, -0.02],
            materialFn: () => (state.cinematicVrt ? vrtBoneMat : drrBoneMat),
          }
        );
        radSkeletonHost.add(subset);
        radSkeletonLoaded = true;
        radSkeletonLoading = false;
        applyVisibilityAndMaterials();
        applyClipPlanesToAll();
      })
      .catch(() => {
        radSkeletonLoading = false;
      });
  };

  // Sub-structure pins group (shown when an organ like Liver / Heart / Brain is selected!)
  const subLabelGroup = new THREE.Group();
  root.add(subLabelGroup);

  // 3D Spatial Compare connector line & endpoint beacons (Gold A <-> Cyan B, always rendered crisp on top!)
  const compareLineGroup = new THREE.Group();
  compareLineGroup.visible = false;
  compareLineGroup.renderOrder = 999;
  const compareLineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0.2, 0)]);
  const compareLineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95, depthTest: false });
  const compareLine = new THREE.Line(compareLineGeo, compareLineMat);
  compareLine.renderOrder = 999;
  const compareDotA = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false }));
  const compareDotB = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), new THREE.MeshBasicMaterial({ color: 0x06b6d4, depthTest: false }));
  compareDotA.renderOrder = 1000;
  compareDotB.renderOrder = 1000;
  compareLineGroup.add(compareLine, compareDotA, compareDotB);
  root.add(compareLineGroup);

  const state = {
    sex: 'male',
    explode: 0,
    xray: false,
    cinematicVrt: false,
    ctContrast: false,
    showLabels: true,
    quizMode: false,
    loadedCount: 0,
    totalQueued: 0,
    systemVisible: {},
    systemMode: {}, // 'solid' | 'ghost' | 'hidden'
    hiddenOrgans: new Set(),
    isolatedOrgan: null,
    compareA: null,
    compareB: null,
    sliceEnabled: { axial: false, sagittal: false, coronal: false },
    slicePos: { axial: 0.42, sagittal: 0.0, coronal: 0.0 },
  };
  NIH_SYSTEMS.forEach((s) => {
    state.systemVisible[s.id] = s.defaultVisible;
    state.systemMode[s.id] = s.defaultVisible ? 'solid' : 'hidden';
  });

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
    drrBoneMat.clippingPlanes = active;
    vrtBoneMat.clippingPlanes = active;
    vrtBoneMat.side = active.length > 0 ? THREE.DoubleSide : THREE.FrontSide;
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
    const inCompare = Boolean(state.compareA && state.compareB);
    const useRadSkeleton = !inCompare && (state.xray || state.cinematicVrt) && radSkeletonLoaded;
    radSkeletonHost.visible = useRadSkeleton;
    if (useRadSkeleton) {
      const targetMat = state.cinematicVrt ? vrtBoneMat : drrBoneMat;
      radSkeletonHost.traverse((ch) => {
        if (ch.isMesh) ch.material = targetMat;
      });
    }

    activeOrganGroups.forEach((group, organId) => {
      const meta = NIH_ORGANS[organId];
      if (!meta) return;

      const sexMatch = meta.sex === 'both' || meta.sex === state.sex;
      const sysMode = state.systemMode[meta.system] || (state.systemVisible[meta.system] ? 'solid' : 'hidden');
      let vis = sexMatch && sysMode !== 'hidden' && !state.hiddenOrgans.has(organId);
      if (state.isolatedOrgan) vis = organId === state.isolatedOrgan;
      if (inCompare) vis = sexMatch && (organId === state.compareA || organId === state.compareB || meta.system !== 'integumentary');
      if (useRadSkeleton && meta.system === 'skeletal') vis = false; // Real 206-bone Z-Anatomy skeleton replaces partial NIH bones seamlessly!
      group.visible = vis;

      const pin = organPins.get(organId);
      if (pin) {
        const showPin = inCompare
          ? vis && (organId === state.compareA || organId === state.compareB)
          : vis && state.showLabels && !state.quizMode && meta.system !== 'integumentary' && !state.isolatedOrgan;
        pin.visible = showPin;
      }

      const isSkin = meta.system === 'integumentary';
      let targetOpacity = 1.0;
      if (inCompare) {
        targetOpacity = organId === state.compareA || organId === state.compareB ? 1.0 : 0.08;
      } else if (isSkin) {
        targetOpacity = 0.24;
      } else if (sysMode === 'ghost') {
        targetOpacity = 0.18;
      } else if (state.cinematicVrt && state.isolatedOrgan !== organId) {
        // 3D Cinematic CT Angiography (Volume Rendering VRT — Ivory Bones, Golden Contrast Arteries, Translucent Crimson Parenchyma!)
        const isVasc = organId === 'blood_vasculature' || organId === 'heart';
        const isSolid = organId === 'kidney_left' || organId === 'kidney_right' || organId === 'liver' || organId === 'spleen';
        targetOpacity = meta.system === 'skeletal' || isVasc ? 0.96 : isSolid ? 0.78 : 0.14;
      } else if (state.xray && state.isolatedOrgan !== organId) {
        // Authentic 3D Diagnostic X-Ray Attenuation: Bone = crisp glowing cortical white, Lungs = dark air, Soft organs = luminous translucent!
        targetOpacity = meta.system === 'skeletal' ? 0.96 : organId === 'lung' ? 0.16 : 0.32;
      }

      group.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            if (!m.userData._baseColor && m.color) m.userData._baseColor = m.color.clone();
            if (!m.userData._baseEmissive && m.emissive) m.userData._baseEmissive = m.emissive.clone();

            const nextTrans = targetOpacity < 0.99;
            if (m.transparent !== nextTrans) {
              m.transparent = nextTrans;
              m.needsUpdate = true;
            }
            m.opacity = targetOpacity;
            m.depthWrite = targetOpacity >= 0.9;
            child.renderOrder = inCompare && (organId === state.compareA || organId === state.compareB) ? 10 : 0;

            // 3D Compare Gold (A) vs. Cyan (B), Diagnostic X-Ray, or CT High-Contrast tinting!
            if (inCompare && organId === state.compareA) {
              if (m.color) m.color.setHex(0xf59e0b);
              if (m.emissive) {
                m.emissive.setHex(0xd97706);
                m.emissiveIntensity = 0.45;
              }
            } else if (inCompare && organId === state.compareB) {
              if (m.color) m.color.setHex(0x06b6d4);
              if (m.emissive) {
                m.emissive.setHex(0x0891b2);
                m.emissiveIntensity = 0.45;
              }
            } else if (state.cinematicVrt && !isSkin) {
              const isBone = meta.system === 'skeletal';
              const isVasc = organId === 'blood_vasculature' || organId === 'heart';
              const isSolid = organId === 'kidney_left' || organId === 'kidney_right' || organId === 'liver' || organId === 'spleen';
              if (m.color) m.color.setHex(isBone ? 0xf5e6cc : isVasc ? 0xfbbf24 : isSolid ? 0xc2410c : 0x7c2d12);
              if (m.emissive) {
                m.emissive.setHex(isBone ? 0xd6b98c : isVasc ? 0xd97706 : isSolid ? 0x991b1b : 0x450a0a);
                m.emissiveIntensity = isBone ? 0.32 : isVasc ? 0.56 : isSolid ? 0.34 : 0.12;
              }
            } else if (state.xray && !isSkin) {
              const isBone = meta.system === 'skeletal';
              const isAir = organId === 'lung' || organId === 'trachea';
              if (m.color) m.color.setHex(isBone ? 0xffffff : isAir ? 0x1e293b : 0xcce8ff);
              if (m.emissive) {
                m.emissive.setHex(isBone ? 0xe2e8f0 : isAir ? 0x0f172a : 0x38bdf8);
                m.emissiveIntensity = isBone ? 0.64 : isAir ? 0.08 : 0.34;
              }
            } else {
              if (m.color && m.userData._baseColor) {
                if (state.ctContrast && !isSkin) {
                  const lum = m.userData._baseColor.r * 0.3 + m.userData._baseColor.g * 0.59 + m.userData._baseColor.b * 0.11;
                  const boneBoost = meta.system === 'skeletal' ? 0.96 : Math.min(0.85, lum * 1.15 + 0.15);
                  m.color.setRGB(boneBoost, boneBoost, boneBoost);
                } else {
                  m.color.copy(m.userData._baseColor);
                }
              }
              if (m.emissive && m.userData._baseEmissive) {
                m.emissive.copy(m.userData._baseEmissive);
                m.emissiveIntensity = 1.0;
              }
            }
          });
        }
      });
    });

    if (inCompare) {
      const ca = getOrganCenter(state.compareA).center;
      const cb = getOrganCenter(state.compareB).center;
      compareLineGeo.setFromPoints([ca, cb]);
      compareDotA.position.copy(ca);
      compareDotB.position.copy(cb);
      compareLineGroup.visible = true;
    } else {
      compareLineGroup.visible = false;
    }

    subLabelGroup.visible = state.showLabels && !state.quizMode && !inCompare;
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

  const setSystemMode = (systemId, mode) => {
    // mode: 'solid' | 'ghost' | 'hidden'
    state.systemMode[systemId] = mode;
    state.systemVisible[systemId] = mode !== 'hidden';
    if (mode !== 'hidden') {
      NIH_ORGAN_LIST.filter((o) => o.system === systemId && (o.sex === 'both' || o.sex === state.sex)).forEach((o) => {
        if (!activeOrganGroups.has(o.id)) loadOrgan(o.id, true);
      });
    }
    applyVisibilityAndMaterials();
  };

  const setSystemVisible = (systemId, visible) => {
    setSystemMode(systemId, visible ? 'solid' : 'hidden');
  };

  const setCtContrast = (enabled) => {
    state.ctContrast = enabled;
    applyVisibilityAndMaterials();
  };

  const setCompare = async (organA, organB) => {
    state.compareA = organA || null;
    state.compareB = organB || null;
    if (organA && !activeOrganGroups.has(organA)) await loadOrgan(organA, true);
    if (organB && !activeOrganGroups.has(organB)) await loadOrgan(organB, true);
    applyVisibilityAndMaterials();
  };

  const getCompareMetrics = () => {
    if (!state.compareA || !state.compareB) return null;
    const metaA = NIH_ORGANS[state.compareA];
    const metaB = NIH_ORGANS[state.compareB];
    if (!metaA || !metaB) return null;
    const ca = getOrganCenter(state.compareA).center;
    const cb = getOrganCenter(state.compareB).center;
    const dxCm = +((ca.x - cb.x) * 100).toFixed(1);
    const dyCm = +((ca.y - cb.y) * 100).toFixed(1);
    const dzCm = +((ca.z - cb.z) * 100).toFixed(1);
    const distCm = +(ca.distanceTo(cb) * 100).toFixed(1);
    return {
      a: metaA,
      b: metaB,
      distCm,
      dyCm, // + = A is Superior to B
      dzCm, // + = A is Anterior to B
      dxCm, // + = A is Anatomical Left of B (in NIH CCF coords, +X is anatomical left!)
      supLabel: Math.abs(dyCm) < 1.2 ? 'Same vertical level' : dyCm > 0 ? `${Math.abs(dyCm)} cm Superior` : `${Math.abs(dyCm)} cm Inferior`,
      antLabel: Math.abs(dzCm) < 1.2 ? 'Same depth plane' : dzCm > 0 ? `${Math.abs(dzCm)} cm Anterior` : `${Math.abs(dzCm)} cm Posterior`,
      latLabel: Math.abs(dxCm) < 1.2 ? 'Same midline plane' : dxCm > 0 ? `${Math.abs(dxCm)} cm Left-Lateral` : `${Math.abs(dxCm)} cm Right-Lateral`,
    };
  };

  const getAxialAnatomicalLevel = (yPos) => {
    const heightCm = Math.round((yPos + 0.91) * 100);
    if (yPos > 0.72) return { heightCm, level: 'Cranium / Brain (Cerebral Hemispheres)' };
    if (yPos > 0.60) return { heightCm, level: 'C3–C7 · Neck (Larynx & Upper Trachea)' };
    if (yPos > 0.52) return { heightCm, level: 'T1–T4 · Superior Mediastinum (Trachea, Thymus & Lungs)' };
    if (yPos > 0.42) return { heightCm, level: 'T5–T8 · Mid-Thorax (4-Chamber Heart, Sternum & Lungs)' };
    if (yPos > 0.33) return { heightCm, level: 'T9–T12 · Upper Abdomen (Liver, Spleen & Pancreas)' };
    if (yPos > 0.22) return { heightCm, level: 'L1–L3 · Transpyloric (Bilateral Kidneys & Intestines)' };
    if (yPos > -0.05) return { heightCm, level: 'L4–S2 · Pelvis (Colon, Pelvis, Bladder / Prostate / Uterus)' };
    return { heightCm, level: 'Lower Limbs (Femur, Patella, Tibia & Fibula)' };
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
    if (enabled) {
      state.cinematicVrt = false;
      ensureRadSkeletonLoaded();
    }
    applyVisibilityAndMaterials();
  };

  const setCinematicVrt = (enabled) => {
    state.cinematicVrt = Boolean(enabled);
    if (enabled) {
      state.xray = false;
      ensureRadSkeletonLoaded();
      if (!activeOrganGroups.has('blood_vasculature')) loadOrgan('blood_vasculature', true);
    }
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
    state.compareA = null;
    state.compareB = null;
    state.explode = 0;
    state.xray = false;
    state.cinematicVrt = false;
    state.ctContrast = false;
    NIH_SYSTEMS.forEach((s) => {
      state.systemVisible[s.id] = s.defaultVisible;
      state.systemMode[s.id] = s.defaultVisible ? 'solid' : 'hidden';
    });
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
    setSystemMode,
    setCtContrast,
    setCompare,
    getCompareMetrics,
    getAxialAnatomicalLevel,
    setShowLabels,
    setQuizMode,
    setExplode,
    setXray,
    setCinematicVrt,
    setSlice,
    hideOrgan,
    isolateOrgan,
    resetAll,
    getOrganCenter,
    showSubLabelsForOrgan,
    update,
    defaultCamera: { pos: [0.12, 0.28, 2.75], target: [-0.02, 0.04, -0.02] },
  };
}
