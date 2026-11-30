import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';
import { makePinLabel } from '../labels.js';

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

function alignCyl(mesh, p1, p2) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = Math.max(0.01, dir.length());
  mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

/**
 * Multi-Region Musculoskeletal Biomechanics Lab:
 *  1) 'arm'      - Elbow Flexion/Extension (Biceps, Triceps, Humerus, Radius, Ulna — Class 3 Lever)
 *  2) 'knee'     - Knee Extension/Flexion (Quadriceps, Hamstrings, Patella, Femur, Tibia, Fibula)
 *  3) 'ankle'    - Ankle Plantarflexion (Gastrocnemius/Soleus, Achilles Tendon, Tibialis Anterior — Class 2 Lever)
 *  4) 'breathing'- Thoracic Breathing Mechanics (Ribcage, Sternum, Diaphragm, Lungs)
 * Every muscle, bone, and joint carries clickable 3D labels explaining its exact function!
 */
export function buildMuscleBoneLab(onLabelSelect = null) {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'MuscleBoneLabRoot';

  const state = {
    region: 'arm', // 'arm' | 'knee' | 'ankle' | 'breathing'
    flexionDeg: 50,
    autoAnimate: true,
    showVectors: true,
    animTime: 0,
  };

  const boneMat = new THREE.MeshStandardMaterial({ color: 0xf0e7d5, map: textures.bone, roughness: 0.44 });
  const tendonMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.35 });
  const cartMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.25, transparent: true, opacity: 0.72 });
  const makeMMat = (c) => new THREE.MeshStandardMaterial({ color: c, map: textures.muscle, roughness: 0.4 });

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // =========================================================================
  // REGION 1: ARM & ELBOW (Biceps + Triceps + Humerus + Radius/Ulna)
  // =========================================================================
  const armGroup = new THREE.Group();
  root.add(armGroup);

  const bicMat = makeMMat(0xc93b3b);
  const triMat = makeMMat(0x9e3535);
  const hum = makeShaft(1.36, 0.068, 0.115, boneMat);
  hum.position.set(0, 0.35, 0);
  const humHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), boneMat);
  humHead.position.set(0, 1.05, 0);
  const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.22, 16), cartMat);
  elbowJoint.rotation.x = Math.PI / 2;
  elbowJoint.position.set(0, -0.35, 0);
  armGroup.add(hum, humHead, elbowJoint);

  const forearmPivot = new THREE.Group();
  forearmPivot.position.set(0, -0.35, 0);
  armGroup.add(forearmPivot);

  const radius = makeShaft(1.22, 0.044, 0.07, boneMat);
  radius.rotation.z = Math.PI / 2;
  radius.position.set(0.64, 0.055, 0.05);
  const ulna = makeShaft(1.26, 0.045, 0.074, boneMat);
  ulna.rotation.z = Math.PI / 2;
  ulna.position.set(0.6, -0.055, -0.05);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.15), boneMat);
  hand.position.set(1.36, 0.01, 0);
  forearmPivot.add(radius, ulna, hand);

  const bicBelly = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 16), bicMat);
  const bicT1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1, 10), tendonMat);
  const bicT2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 1, 10), tendonMat);
  const triBelly = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), triMat);
  const triT1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.042, 1, 10), tendonMat);
  const triT2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.028, 1, 10), tendonMat);
  armGroup.add(bicBelly, bicT1, bicT2, triBelly, triT1, triT2);

  addPin(armGroup, 'Humerus (Upper Arm Bone)', [0, 0.65, 0.14], '#94a3b8', 'Upper arm long bone articulating with scapula at shoulder and radius/ulna at elbow.');
  addPin(armGroup, 'Biceps Brachii (Agonist)', [0.34, 0.42, 0.14], '#dc2626', 'Two-headed anterior muscle: flexes the elbow and supinates the forearm (inserts on Radial Tuberosity).');
  addPin(armGroup, 'Triceps Brachii (Antagonist)', [-0.34, 0.42, 0.14], '#b91c1c', 'Three-headed posterior muscle: extends the elbow (inserts on Ulna Olecranon; Radial nerve).');
  addPin(forearmPivot, 'Radius & Ulna', [0.72, 0.14, 0.12], '#94a3b8', 'Radius (thumb side) rotates for pronation/supination; Ulna (pinky side) forms the elbow hinge.');

  // =========================================================================
  // REGION 2: LEG & KNEE (Femur, Patella, Tibia/Fibula, Quadriceps, Hamstrings)
  // =========================================================================
  const kneeGroup = new THREE.Group();
  kneeGroup.visible = false;
  root.add(kneeGroup);

  const quadMat = makeMMat(0xd93838);
  const hamMat = makeMMat(0xa83232);
  const femur = makeShaft(1.38, 0.082, 0.135, boneMat);
  femur.position.set(0, 0.4, 0);
  const kneeCart = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.24, 16), cartMat);
  kneeCart.rotation.x = Math.PI / 2;
  kneeCart.position.set(0, -0.32, 0);
  kneeGroup.add(femur, kneeCart);

  const lowerLegPivot = new THREE.Group();
  lowerLegPivot.position.set(0, -0.32, 0);
  kneeGroup.add(lowerLegPivot);

  const tibia = makeShaft(1.28, 0.068, 0.105, boneMat);
  tibia.position.set(0, -0.68, 0.02);
  const fibula = makeShaft(1.22, 0.032, 0.048, boneMat);
  fibula.position.set(-0.08, -0.7, -0.07);
  const patella = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), boneMat);
  patella.scale.set(0.65, 1.05, 0.95);
  patella.position.set(0.16, 0.02, 0);
  const footBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.18), boneMat);
  footBox.position.set(0.14, -1.36, 0);
  lowerLegPivot.add(tibia, fibula, patella, footBox);

  const quadBelly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), quadMat);
  const quadTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 1, 10), tendonMat);
  const hamBelly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), hamMat);
  const hamTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 1, 10), tendonMat);
  kneeGroup.add(quadBelly, quadTendon, hamBelly, hamTendon);

  addPin(kneeGroup, 'Femur (Thigh Bone)', [0, 0.65, 0.15], '#94a3b8', 'Longest, strongest bone in the human body.');
  addPin(kneeGroup, 'Quadriceps Femoris (Extensor)', [0.38, 0.42, 0.12], '#dc2626', '4 anterior thigh muscles (Femoral nerve) that straighten/extend the knee via the Patella.');
  addPin(kneeGroup, 'Hamstrings (Flexor)', [-0.36, 0.35, 0.12], '#b91c1c', '3 posterior thigh muscles (Sciatic nerve) that bend/flex the knee and extend the hip.');
  addPin(lowerLegPivot, 'Patella (Kneecap)', [0.24, 0.06, 0.12], '#f59e0b', 'Largest sesamoid bone — boosts Quadriceps mechanical leverage across the knee joint.');
  addPin(lowerLegPivot, 'Tibia & Fibula', [0.12, -0.78, 0.14], '#94a3b8', 'Tibia bears ~88% of leg weight; Fibula stabilizes the lateral ankle.');

  // =========================================================================
  // REGION 3: ANKLE & FOOT (Gastrocnemius/Soleus + Achilles Tendon — Class 2 Lever!)
  // =========================================================================
  const ankleGroup = new THREE.Group();
  ankleGroup.visible = false;
  root.add(ankleGroup);

  const calfMat = makeMMat(0xc93b3b);
  const tibAntMat = makeMMat(0xb23a3a);
  const shinBone = makeShaft(1.45, 0.072, 0.11, boneMat);
  shinBone.position.set(0, 0.32, 0);
  const ankleJoint = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 14), cartMat);
  ankleJoint.position.set(0, -0.44, 0);
  ankleGroup.add(shinBone, ankleJoint);

  const footPivot = new THREE.Group();
  footPivot.position.set(0, -0.44, 0);
  ankleGroup.add(footPivot);

  const calcaneus = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.18), boneMat);
  calcaneus.position.set(-0.2, -0.1, 0);
  const forefoot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.22), boneMat);
  forefoot.position.set(0.32, -0.12, 0);
  footPivot.add(calcaneus, forefoot);

  const calfBelly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), calfMat);
  const achilles = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 1, 12), tendonMat);
  const tibAnt = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 14), tibAntMat);
  ankleGroup.add(calfBelly, achilles, tibAnt);

  addPin(ankleGroup, 'Gastrocnemius & Soleus (Calf)', [-0.34, 0.45, 0.14], '#dc2626', 'Plantarflexes the ankle (tiptoeing, jumping, walking push-off); also pumps leg venous blood upward.');
  addPin(ankleGroup, 'Achilles (Calcaneal) Tendon', [-0.28, -0.18, 0.14], '#f59e0b', 'Thickest, strongest tendon in the body connecting calf muscles to the Calcaneus heel bone.');
  addPin(ankleGroup, 'Tibialis Anterior', [0.26, 0.25, 0.14], '#b91c1c', 'Dorsiflexes the foot (lifts toes while walking). Deep fibular nerve injury causes "foot drop"!');
  addPin(footPivot, 'Calcaneus & Metatarsals (Class 2 Lever)', [0.35, -0.22, 0.14], '#94a3b8', 'Standing on tiptoes is a Class 2 Lever: Fulcrum = Toes, Load = Body Weight at Ankle, Effort = Achilles pulling Heel!');

  // =========================================================================
  // REGION 4: CHEST & BREATHING (Ribcage + Diaphragm + Lungs)
  // =========================================================================
  const breathGroup = new THREE.Group();
  breathGroup.visible = false;
  root.add(breathGroup);

  const ribContainer = new THREE.Group();
  const lungContainer = new THREE.Group();
  breathGroup.add(ribContainer, lungContainer);

  // 8 pairs of curved ribs + sternum
  const sternumB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.08), boneMat);
  sternumB.position.set(0, 0.25, 0.48);
  ribContainer.add(sternumB);
  for (let r = 0; r < 8; r++) {
    const y = 0.72 - r * 0.14;
    [-1, 1].forEach((s) => {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.08, y, -0.4),
        new THREE.Vector3(s * 0.68, y - 0.05, 0.05),
        new THREE.Vector3(s * 0.1, y - 0.12, 0.46),
      ]);
      ribContainer.add(new THREE.Mesh(new THREE.TubeGeometry(c, 22, 0.028, 8, false), boneMat));
    });
  }

  const lungM = new THREE.MeshStandardMaterial({ color: 0xf48ea3, roughness: 0.5, transparent: true, opacity: 0.78 });
  [-0.32, 0.32].forEach((x) => {
    const lg = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 18), lungM);
    lg.scale.set(0.85, 1.55, 0.92);
    lg.position.set(x, 0.28, 0);
    lungContainer.add(lg);
  });

  const diaphMat = makeMMat(0xd94646);
  diaphMat.side = THREE.DoubleSide;
  const diaphragm = new THREE.Mesh(new THREE.SphereGeometry(0.62, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.44), diaphMat);
  diaphragm.scale.set(1.12, 0.52, 0.8);
  diaphragm.position.set(0, -0.34, 0);
  breathGroup.add(diaphragm);

  addPin(breathGroup, 'External Intercostals & Ribs', [0.72, 0.45, 0.15], '#94a3b8', 'External intercostal muscles lift the ribcage up & outward ("bucket-handle motion") during inhalation.');
  addPin(breathGroup, 'Lungs (Alveolar Expansion)', [-0.42, 0.35, 0.32], '#ec4899', 'Passive elastic organs that expand when thoracic volume increases and intrathoracic pressure drops (Boyle\'s Law!).');
  addPin(breathGroup, 'Thoracic Diaphragm (Phrenic C3–C5)', [0, -0.32, 0.45], '#dc2626', 'Primary breathing muscle (~75% of quiet inspiration): contracts and flattens downward to suck air into the lungs!');

  // === APPLY ANIMATION ===
  const bOrigin = new THREE.Vector3(0.11, 1.0, 0.02);
  const tOrigin = new THREE.Vector3(-0.14, 0.96, -0.02);
  const bInsLoc = new THREE.Vector3(0.27, 0.085, 0.03);
  const tInsLoc = new THREE.Vector3(-0.11, -0.06, -0.02);

  const applyMotion = (valDeg) => {
    const ratio = THREE.MathUtils.clamp((valDeg - 5) / 127, 0, 1);

    if (state.region === 'arm') {
      forearmPivot.rotation.z = THREE.MathUtils.degToRad(valDeg - 90);
      forearmPivot.updateMatrixWorld(true);
      const bIns = bInsLoc.clone().applyMatrix4(forearmPivot.matrixWorld);
      const tIns = tInsLoc.clone().applyMatrix4(forearmPivot.matrixWorld);

      const bMid = bOrigin.clone().lerp(bIns, 0.5).add(new THREE.Vector3(0.12 + ratio * 0.08, 0, 0));
      bicBelly.position.copy(bMid);
      bicBelly.scale.set(0.8 + ratio * 0.5, (bOrigin.distanceTo(bIns) * 0.42) / 0.155, 0.8 + ratio * 0.45);
      alignCyl(bicT1, bOrigin, bMid.clone().lerp(bOrigin, 0.55));
      alignCyl(bicT2, bMid.clone().lerp(bIns, 0.55), bIns);

      const tMid = tOrigin.clone().lerp(tIns, 0.5).add(new THREE.Vector3(-0.1 - (1 - ratio) * 0.06, 0, 0));
      triBelly.position.copy(tMid);
      triBelly.scale.set(1.22 - ratio * 0.42, (tOrigin.distanceTo(tIns) * 0.44) / 0.145, 1.15 - ratio * 0.38);
      alignCyl(triT1, tOrigin, tMid.clone().lerp(tOrigin, 0.55));
      alignCyl(triT2, tMid.clone().lerp(tIns, 0.55), tIns);
    } else if (state.region === 'knee') {
      // 0 = straight (extended), 1 = bent backward 110°
      lowerLegPivot.rotation.z = -ratio * 1.85;
      quadBelly.position.set(0.18, 0.42, 0);
      quadBelly.scale.set(1.22 - ratio * 0.35, 1.9 + ratio * 0.25, 1.1 - ratio * 0.25);
      alignCyl(quadTendon, new THREE.Vector3(0.16, 0.12, 0), new THREE.Vector3(0.16, -0.32, 0));

      hamBelly.position.set(-0.18, 0.36, 0);
      hamBelly.scale.set(0.85 + ratio * 0.45, 2.0 - ratio * 0.35, 0.85 + ratio * 0.35);
      alignCyl(hamTendon, new THREE.Vector3(-0.15, 0.05, 0), new THREE.Vector3(-0.14, -0.48, 0));
    } else if (state.region === 'ankle') {
      // Plantarflexion: foot points downward as calf shortens & pulls heel upward!
      footPivot.rotation.z = -ratio * 0.65;
      footPivot.updateMatrixWorld(true);
      const heelWorld = new THREE.Vector3(-0.32, -0.05, 0).applyMatrix4(footPivot.matrixWorld);
      calfBelly.position.set(-0.2, 0.48 + ratio * 0.08, 0);
      calfBelly.scale.set(0.85 + ratio * 0.45, 1.65 - ratio * 0.32, 0.9 + ratio * 0.35);
      alignCyl(achilles, new THREE.Vector3(-0.2, 0.22, 0), heelWorld);
      tibAnt.position.set(0.16, 0.25, 0);
      tibAnt.scale.set(1.15 - ratio * 0.3, 2.1 + ratio * 0.2, 0.95);
    } else if (state.region === 'breathing') {
      // Inhalation: Diaphragm flattens downward, Ribs lift outward, Lungs inflate!
      diaphragm.position.y = -0.26 - ratio * 0.24;
      diaphragm.scale.y = 0.56 - ratio * 0.28;
      ribContainer.scale.set(1 + ratio * 0.09, 1 + ratio * 0.04, 1 + ratio * 0.12);
      lungContainer.scale.set(1 + ratio * 0.14, 1 + ratio * 0.12, 1 + ratio * 0.15);
    }
  };

  applyMotion(state.flexionDeg);

  const setParams = (params) => {
    if (params.region) {
      state.region = params.region;
      armGroup.visible = state.region === 'arm';
      kneeGroup.visible = state.region === 'knee';
      ankleGroup.visible = state.region === 'ankle';
      breathGroup.visible = state.region === 'breathing';
    }
    if (typeof params.flexionDeg === 'number') {
      state.flexionDeg = params.flexionDeg;
    }
    if (typeof params.autoAnimate === 'boolean') state.autoAnimate = params.autoAnimate;
    applyMotion(state.flexionDeg);
  };

  const update = (_time, dt) => {
    if (state.autoAnimate) {
      state.animTime += dt * 1.4;
      const wave = (Math.sin(state.animTime) + 1) * 0.5;
      state.flexionDeg = Math.round(10 + wave * 118);
      applyMotion(state.flexionDeg);
    }
  };

  const getTelemetry = () => {
    const r = state.flexionDeg;
    if (state.region === 'arm') return { flexionDeg: r, bicepsState: r > 65 ? 'Biceps Contracting (Flexion)' : 'Triceps Contracting (Extension)' };
    if (state.region === 'knee') return { flexionDeg: r, bicepsState: r > 65 ? 'Hamstrings Flexing Knee' : 'Quadriceps Extending Knee' };
    if (state.region === 'ankle') return { flexionDeg: r, bicepsState: r > 65 ? 'Calf Plantarflexing (Tiptoe)' : 'Tibialis Anterior Dorsiflexing' };
    return { flexionDeg: r, bicepsState: r > 65 ? 'Inhaling (Diaphragm Flattens)' : 'Exhaling (Diaphragm Relaxes)' };
  };

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.35, 0.15, 3.65], target: [0.18, 0.0, 0] },
  };
}
