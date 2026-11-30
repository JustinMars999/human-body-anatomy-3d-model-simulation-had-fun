import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';

function makeShaft(len, rMid, rEnd, mat) {
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const y = (t - 0.5) * len;
    const flare = Math.pow(Math.abs(t - 0.5) * 2, 2.5);
    pts.push(new THREE.Vector2(rMid + (rEnd - rMid) * flare, y));
  }
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mat);
}

export function buildMuscleBoneLab() {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'MuscleBoneLabRoot';

  const state = {
    flexionDeg: 45, // 5° (extended) to 132° (fully flexed)
    autoAnimate: true,
    showVectors: true,
    animTime: 0,
  };

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xf0e7d5,
    map: textures.bone,
    roughness: 0.44,
    metalness: 0.06,
  });

  const cartilageMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.25,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
  });

  const tendonMat = new THREE.MeshStandardMaterial({
    color: 0xe6e0d4,
    roughness: 0.35,
    metalness: 0.05,
  });

  const bicepsMat = new THREE.MeshStandardMaterial({
    color: 0xc93b3b,
    emissive: 0x3b0505,
    map: textures.muscle,
    roughness: 0.4,
  });

  const tricepsMat = new THREE.MeshStandardMaterial({
    color: 0x9e3535,
    emissive: 0x120404,
    map: textures.muscle,
    roughness: 0.46,
  });

  // === UPPER ARM (FIXED REFERENCE: Shoulder at y = +1.0, Elbow Fulcrum at y = -0.35) ===
  const shoulderY = 1.05;
  const elbowY = -0.35;

  // Scapula & Glenoid socket
  const scapula = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 3), boneMat);
  scapula.position.set(-0.22, shoulderY + 0.14, 0);
  scapula.rotation.set(0, 0, -0.55);
  scapula.scale.set(1, 1, 0.35);
  root.add(scapula);

  // Humerus Head + Shaft + Condyle
  const humHead = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), boneMat);
  humHead.position.set(0, shoulderY, 0);
  const humerus = makeShaft(1.36, 0.068, 0.115, boneMat);
  humerus.position.set(0, (shoulderY + elbowY) * 0.5, 0);
  const elbowCartilage = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.22, 18), cartilageMat);
  elbowCartilage.rotation.x = Math.PI / 2;
  elbowCartilage.position.set(0, elbowY, 0);
  root.add(humHead, humerus, elbowCartilage);

  // === FOREARM PIVOT GROUP (Rotates around Z at Elbow Fulcrum!) ===
  const forearmPivot = new THREE.Group();
  forearmPivot.position.set(0, elbowY, 0);
  root.add(forearmPivot);

  // Radius (Anterior/Upper bone in side view — Biceps inserts here!)
  const radius = makeShaft(1.22, 0.044, 0.072, boneMat);
  radius.rotation.z = Math.PI / 2;
  radius.position.set(0.64, 0.055, 0.05);

  // Ulna (Posterior/Lower bone with Olecranon hook — Triceps inserts here!)
  const ulna = makeShaft(1.26, 0.045, 0.076, boneMat);
  ulna.rotation.z = Math.PI / 2;
  ulna.position.set(0.60, -0.055, -0.05);

  const olecranon = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), boneMat);
  olecranon.position.set(-0.1, -0.045, -0.03);

  // Stylized Hand + Weight/Load Marker
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.16), boneMat);
  hand.position.set(1.38, 0.01, 0);

  // Load Dumbbell / Sphere at hand to visualize Class 3 Lever Load
  const loadWeight = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 18, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.35 })
  );
  loadWeight.position.set(1.48, 0.14, 0);

  // Anchor points in Forearm local coordinates
  const bicepsInsertLocal = new THREE.Vector3(0.27, 0.085, 0.03); // Radial tuberosity
  const tricepsInsertLocal = new THREE.Vector3(-0.11, -0.06, -0.02); // Olecranon process

  forearmPivot.add(radius, ulna, olecranon, hand, loadWeight);

  // === DYNAMIC DEFORMABLE MUSCLES (BICEPS & TRICEPS) ===
  const bicepsOrigin = new THREE.Vector3(0.11, shoulderY - 0.04, 0.02);
  const tricepsOrigin = new THREE.Vector3(-0.14, shoulderY - 0.08, -0.02);

  // Biceps Belly + 2 Tendons
  const bicepsBelly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 22, 18), bicepsMat);
  const bicepsTendonTop = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 1, 10), tendonMat);
  const bicepsTendonBot = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.026, 1, 10), tendonMat);

  // Triceps Belly + 2 Tendons
  const tricepsBelly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 18), tricepsMat);
  const tricepsTendonTop = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.048, 1, 10), tendonMat);
  const tricepsTendonBot = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.03, 1, 10), tendonMat);

  root.add(
    bicepsBelly,
    bicepsTendonTop,
    bicepsTendonBot,
    tricepsBelly,
    tricepsTendonTop,
    tricepsTendonBot
  );

  // === BIOMECHANICS FORCE VECTOR ARROWS (Class 3 Lever) ===
  const vectorsGroup = new THREE.Group();
  const effortArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.55, 0x22c55e, 0.14, 0.09);
  const loadArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 0.52, 0x38bdf8, 0.14, 0.09);
  const fulcrumRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.02, 10, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  fulcrumRing.position.set(0, elbowY, 0.14);
  vectorsGroup.add(effortArrow, loadArrow, fulcrumRing);
  root.add(vectorsGroup);

  // Helper to stretch a cylinder between two 3D points
  const alignCylinder = (mesh, p1, p2) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = Math.max(0.01, dir.length());
    mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  };

  const applyFlexion = (deg) => {
    // 0° = straight down (-90° in Z), 90° = horizontal (0°), 132° = sharply curled upward
    const rad = THREE.MathUtils.degToRad(deg - 90);
    forearmPivot.rotation.z = rad;
    forearmPivot.updateMatrixWorld(true);

    // Compute world positions of muscle insertions
    const bInsert = bicepsInsertLocal.clone().applyMatrix4(forearmPivot.matrixWorld);
    const tInsert = tricepsInsertLocal.clone().applyMatrix4(forearmPivot.matrixWorld);
    const loadPos = loadWeight.position.clone().applyMatrix4(forearmPivot.matrixWorld);

    // Flex ratio 0 (extended) -> 1 (fully flexed)
    const flexRatio = THREE.MathUtils.clamp((deg - 5) / 127, 0, 1);

    // --- BICEPS (Agonist during flexion: shortens, thickens/bulges, glows warm red!) ---
    const bDir = new THREE.Vector3().subVectors(bInsert, bicepsOrigin);
    const bLen = bDir.length();
    const bMid = new THREE.Vector3().addVectors(bicepsOrigin, bInsert).multiplyScalar(0.5);
    bMid.x += 0.1 + flexRatio * 0.08; // natural anterior belly bulge!

    bicepsBelly.position.copy(bMid);
    bicepsBelly.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bDir.clone().normalize());
    const bThick = 0.82 + flexRatio * 0.52; // bulges dramatically when flexed!
    bicepsBelly.scale.set(bThick, (bLen * 0.42) / 0.16, bThick * 0.92);
    bicepsMat.emissive.setRGB(0.15 + flexRatio * 0.42, 0.02, 0.02);

    const bBellyTop = bMid.clone().lerp(bicepsOrigin, 0.55);
    const bBellyBot = bMid.clone().lerp(bInsert, 0.55);
    alignCylinder(bicepsTendonTop, bicepsOrigin, bBellyTop);
    alignCylinder(bicepsTendonBot, bBellyBot, bInsert);

    // --- TRICEPS (Antagonist during flexion: lengthens, thins, cools down!) ---
    const tDir = new THREE.Vector3().subVectors(tInsert, tricepsOrigin);
    const tLen = tDir.length();
    const tMid = new THREE.Vector3().addVectors(tricepsOrigin, tInsert).multiplyScalar(0.5);
    tMid.x -= 0.08 + (1 - flexRatio) * 0.06;

    tricepsBelly.position.copy(tMid);
    tricepsBelly.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tDir.clone().normalize());
    const tThick = 1.24 - flexRatio * 0.42; // thick when arm extends, thin when flexing
    tricepsBelly.scale.set(tThick, (tLen * 0.44) / 0.15, tThick * 0.92);
    tricepsMat.emissive.setRGB(0.06 + (1 - flexRatio) * 0.34, 0.02, 0.02);

    const tBellyTop = tMid.clone().lerp(tricepsOrigin, 0.55);
    const tBellyBot = tMid.clone().lerp(tInsert, 0.55);
    alignCylinder(tricepsTendonTop, tricepsOrigin, tBellyTop);
    alignCylinder(tricepsTendonBot, tBellyBot, tInsert);

    // --- Update Force Vector Arrows ---
    vectorsGroup.visible = state.showVectors;
    if (state.showVectors) {
      const pullDir = new THREE.Vector3().subVectors(bicepsOrigin, bInsert).normalize();
      effortArrow.position.copy(bInsert).add(new THREE.Vector3(0, 0, 0.12));
      effortArrow.setDirection(pullDir);
      effortArrow.setLength(0.38 + flexRatio * 0.34, 0.14, 0.09);

      loadArrow.position.copy(loadPos).add(new THREE.Vector3(0, 0, 0.12));
      loadArrow.setDirection(new THREE.Vector3(0, -1, 0));
    }
  };

  applyFlexion(state.flexionDeg);

  const setParams = (params) => {
    if (typeof params.flexionDeg === 'number') {
      state.flexionDeg = params.flexionDeg;
      applyFlexion(state.flexionDeg);
    }
    if (typeof params.autoAnimate === 'boolean') state.autoAnimate = params.autoAnimate;
    if (typeof params.showVectors === 'boolean') {
      state.showVectors = params.showVectors;
      vectorsGroup.visible = state.showVectors;
    }
  };

  const update = (_time, dt) => {
    if (state.autoAnimate) {
      state.animTime += dt * 1.45;
      const wave = (Math.sin(state.animTime) + 1) * 0.5;
      state.flexionDeg = Math.round(12 + wave * 116);
      applyFlexion(state.flexionDeg);
    }
  };

  const getTelemetry = () => {
    const flex = state.flexionDeg;
    const isFlexing = flex > 65;
    return {
      flexionDeg: flex,
      bicepsState: isFlexing ? 'Contracting (Agonist)' : 'Lengthening',
      tricepsState: isFlexing ? 'Relaxing (Antagonist)' : 'Contracting (Extensor)',
      leverType: 'Class 3 Lever (Fulcrum → Effort → Load)',
    };
  };

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.45, 0.18, 3.6], target: [0.42, 0.05, 0] },
  };
}
