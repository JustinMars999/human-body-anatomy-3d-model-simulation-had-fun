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

  const tibia = makeShaft(1.26, 0.068, 0.105, boneMat);
  tibia.position.set(0, -0.66, 0.02);
  const fibula = makeShaft(1.2, 0.032, 0.048, boneMat);
  fibula.position.set(-0.08, -0.68, -0.07);
  // Sculpted anatomical Foot pointing clearly FORWARD (+X = toes, -X = heel!)
  const kneeHeel = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), boneMat);
  kneeHeel.scale.set(1.15, 0.85, 0.9);
  kneeHeel.position.set(-0.04, -1.32, 0);
  const kneeFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.34, 8, 12), boneMat);
  kneeFoot.rotation.z = Math.PI / 2;
  kneeFoot.scale.set(0.82, 1.0, 1.15);
  kneeFoot.position.set(0.16, -1.34, 0);
  lowerLegPivot.add(tibia, fibula, kneeHeel, kneeFoot);

  // Patella sits on the ANTERIOR (+X) front of the knee joint (never rotates under the knee!)
  const patella = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), boneMat);
  patella.scale.set(0.62, 1.05, 0.92);
  patella.position.set(0.18, -0.26, 0);
  kneeGroup.add(patella);

  const quadBelly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), quadMat);
  const quadTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 1, 10), tendonMat);
  const patellarLig = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 1, 10), tendonMat);
  const hamBelly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), hamMat);
  const hamTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 1, 10), tendonMat);
  kneeGroup.add(quadBelly, quadTendon, patellarLig, hamBelly, hamTendon);

  addPin(kneeGroup, 'Femur (Thigh Bone)', [0, 0.65, 0.15], '#94a3b8', 'Longest, strongest bone in the human body.');
  addPin(kneeGroup, 'Quadriceps Femoris (Front Extensor)', [0.38, 0.42, 0.12], '#dc2626', '4 anterior thigh muscles (Femoral nerve) pulling the Patella to straighten/extend the knee forward.');
  addPin(kneeGroup, 'Hamstrings (Back Flexor)', [-0.36, 0.35, 0.12], '#b91c1c', '3 posterior thigh muscles (Sciatic nerve) pulling the shin backward to bend/flex the knee.');
  addPin(kneeGroup, 'Patella (Anterior Kneecap)', [0.28, -0.24, 0.12], '#f59e0b', 'Largest sesamoid bone sitting in front of the knee — boosts Quadriceps leverage via the Patellar Ligament.');
  addPin(lowerLegPivot, 'Tibia, Fibula & Foot (Toes Forward)', [0.16, -0.82, 0.14], '#94a3b8', 'Knee is a modified hinge joint: flexes smoothly backward (0°–135°) toward the Hamstrings while toes point forward!');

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
  // REGION 4: CHEST & BREATHING (Anatomical Ribcage, Trachea + Airflow, Conical Lungs, Diaphragm!)
  // =========================================================================
  const breathGroup = new THREE.Group();
  breathGroup.visible = false;
  root.add(breathGroup);

  const ribContainer = new THREE.Group();
  const lungContainer = new THREE.Group();
  const airflowDots = [];
  breathGroup.add(ribContainer, lungContainer);

  const costalCartMat = new THREE.MeshStandardMaterial({ color: 0xb6cadb, roughness: 0.42 });
  const intercostalMat = new THREE.MeshStandardMaterial({
    color: 0xc23f3f,
    map: textures.muscle,
    roughness: 0.46,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
  });

  // 1. Trachea (with C-shaped hyaline cartilage rings) & Left/Right Main Bronchi
  const trachMat = new THREE.MeshStandardMaterial({ color: 0xe2eaf2, roughness: 0.42 });
  const tracheaPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.088, 0.62, 18), trachMat);
  tracheaPipe.position.set(0, 1.02, -0.02);
  breathGroup.add(tracheaPipe);
  for (let i = 0; i < 8; i++) {
    const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 18), costalCartMat);
    cRing.rotation.x = Math.PI / 2;
    cRing.position.set(0, 1.26 - i * 0.072, -0.02);
    breathGroup.add(cRing);
  }
  const rBronchCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.72, -0.02), new THREE.Vector3(-0.28, 0.55, -0.02)]);
  const lBronchCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.72, -0.02), new THREE.Vector3(0.30, 0.52, -0.02)]);
  breathGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(rBronchCurve, 12, 0.056, 10, false), trachMat),
    new THREE.Mesh(new THREE.TubeGeometry(lBronchCurve, 12, 0.052, 10, false), trachMat)
  );

  // Animated Cyan Air Particles moving IN during inhalation & OUT during exhalation!
  const airMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const airGeo = new THREE.SphereGeometry(0.032, 10, 8);
  const airPathR = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.38, -0.02), new THREE.Vector3(0, 0.72, -0.02), new THREE.Vector3(-0.34, 0.42, 0.02)]);
  const airPathL = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.38, -0.02), new THREE.Vector3(0, 0.72, -0.02), new THREE.Vector3(0.36, 0.40, 0.02)]);
  for (let i = 0; i < 12; i++) {
    const dot = new THREE.Mesh(airGeo, airMat);
    breathGroup.add(dot);
    airflowDots.push({ mesh: dot, curve: i % 2 === 0 ? airPathR : airPathL, phase: (i % 6) / 6 });
  }

  // 2. Sculpted Sternum (Manubrium + Tapered Body + Xiphoid Process) & Thoracic Spine
  const manubrium = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.095, 0.19, 6), boneMat);
  manubrium.scale.set(1.0, 1.0, 0.36);
  manubrium.position.set(0, 0.74, 0.44);
  const sternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.56, 6), boneMat);
  sternBody.scale.set(1.0, 1.0, 0.32);
  sternBody.position.set(0, 0.36, 0.48);
  const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), costalCartMat);
  xiphoid.rotation.x = Math.PI;
  xiphoid.scale.set(1.0, 1.0, 0.35);
  xiphoid.position.set(0, 0.02, 0.46);
  ribContainer.add(manubrium, sternBody, xiphoid);

  // Posterior Thoracic Spine Vertebrae
  for (let v = 0; v < 10; v++) {
    const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.09, 12), boneMat);
    vert.position.set(0, 0.86 - v * 0.12, -0.44);
    ribContainer.add(vert);
  }

  // 3. 10 Pairs of Anatomically Tapered Curved Ribs + Costal Cartilage + Intercostal Muscles!
  for (let r = 0; r < 10; r++) {
    const t = r / 9; // 0 = Rib 1 (narrow apex), 1 = Rib 10 (sweeping upward costal arch)
    const yBack = 0.86 - t * 1.05;
    const width = 0.44 + Math.sin(t * Math.PI * 0.82 + 0.18) * 0.34;
    const depthFront = 0.36 + Math.sin(t * Math.PI * 0.8 + 0.2) * 0.14;
    const yFront = r < 7 ? 0.76 - r * 0.105 : 0.12 - (r - 6) * 0.04;

    [-1, 1].forEach((s) => {
      // Bony posterior-to-lateral rib arc
      const boneCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.08, yBack, -0.42),
        new THREE.Vector3(s * width * 0.86, yBack - 0.04, -0.22),
        new THREE.Vector3(s * width, (yBack + yFront) * 0.5, 0.08),
        new THREE.Vector3(s * width * 0.62, yFront - 0.04, depthFront * 0.88),
      ]);
      ribContainer.add(new THREE.Mesh(new THREE.TubeGeometry(boneCurve, 24, 0.024, 10, false), boneMat));

      // Pale-blue Costal Cartilage sweeping smoothly into the Sternum (Ribs 1–7) or upward into the Costal Margin (False Ribs 8–10)!
      const isTrueRib = r < 7;
      const endX = isTrueRib ? s * 0.075 : s * (0.11 + (r - 7) * 0.055);
      const endY = isTrueRib ? yFront : 0.12 - (r - 7) * 0.032;
      const midY = isTrueRib ? (yFront + endY) * 0.5 : Math.min(yFront, endY) - 0.04;
      const cartCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * width * 0.62, yFront - 0.04, depthFront * 0.88),
        new THREE.Vector3(s * width * 0.36, midY, depthFront * 0.98),
        new THREE.Vector3(endX, endY, 0.46),
      ]);
      ribContainer.add(new THREE.Mesh(new THREE.TubeGeometry(cartCurve, 14, 0.022, 8, false), costalCartMat));

      // Subtle External Intercostal Muscle sheet between upper ribs 2–6
      if (r >= 1 && r <= 5) {
        const ic = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.96, width * 0.99, 0.08, 16, 1, true, s > 0 ? 0.4 : Math.PI + 0.4, 1.3), intercostalMat);
        ic.scale.set(1, 1, 0.62);
        ic.position.set(0, (yBack + yFront) * 0.5 - 0.05, 0.02);
        ribContainer.add(ic);
      }
    });
  }

  // 4. Sculpted Conical Lobular Lungs (Narrow Apex, Concave Base hugging Diaphragm!)
  const lungMat = new THREE.MeshStandardMaterial({
    color: 0xe692a2,
    map: textures.lung,
    roughness: 0.48,
    transparent: true,
    opacity: 0.88,
  });
  const makeConicalLung = (isLeft) => {
    const pts = [
      new THREE.Vector2(0.01, 0.52), // rounded apex
      new THREE.Vector2(0.18, 0.42),
      new THREE.Vector2(0.28, 0.15),
      new THREE.Vector2(0.32, -0.22),
      new THREE.Vector2(0.30, -0.44), // broad lower lobe rim
      new THREE.Vector2(0.12, -0.36), // concave diaphragmatic base!
      new THREE.Vector2(0.01, -0.33),
    ];
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), lungMat);
    m.scale.set(isLeft ? 0.86 : 0.96, 1.0, 0.82);
    return m;
  };
  const rLung = makeConicalLung(false);
  rLung.position.set(-0.34, 0.34, 0.0);
  const lLung = makeConicalLung(true);
  lLung.position.set(0.35, 0.35, 0.0);
  lungContainer.add(rLung, lLung);

  // 5. Smooth Domed Thoracic Diaphragm (Crimson muscular rim + Pearly Central Tendon!)
  const diaphGroup = new THREE.Group();
  diaphGroup.position.set(0, -0.22, -0.02);
  const diaphMat = makeMMat(0xc93b3b);
  diaphMat.side = THREE.DoubleSide;
  const diaphragm = new THREE.Mesh(new THREE.SphereGeometry(0.66, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), diaphMat);
  diaphragm.scale.set(1.06, 0.48, 0.72);
  const centralTendonMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, side: THREE.DoubleSide });
  const centralTendon = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.36),
    centralTendonMat
  );
  centralTendon.scale.set(1.12, 0.36, 0.78);
  centralTendon.position.y = 0.175;
  diaphGroup.add(diaphragm, centralTendon);
  breathGroup.add(diaphGroup);

  addPin(breathGroup, 'Trachea & Airflow (Inhale / Exhale)', [0.08, 1.24, 0.12], '#0284c7', 'Cartilaginous windpipe delivering air down main bronchi as intrathoracic pressure drops during inspiration.');
  addPin(breathGroup, 'External Intercostals & Ribs', [0.78, 0.48, 0.15], '#94a3b8', 'External intercostal muscles lift the tapered ribcage up & outward ("bucket-handle motion") during inhalation.');
  addPin(breathGroup, 'Lungs (Right 3 Lobes · Left 2 Lobes)', [-0.48, 0.38, 0.34], '#ec4899', 'Elastic spongy lungs expand passively as chest volume grows (Boyle\'s Law: ↑Volume → ↓Pressure → Air rushes in!).');
  addPin(breathGroup, 'Thoracic Diaphragm (Phrenic C3–C5)', [0, -0.18, 0.46], '#dc2626', 'Primary breathing muscle (~75% of quiet inspiration): dome contracts & flattens downward during inhalation.');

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
      // 0 = straight (extended), 1 = naturally bent BACKWARD 105° toward the Hamstrings!
      lowerLegPivot.rotation.z = -ratio * 1.72;
      lowerLegPivot.updateMatrixWorld(true);
      const tibTubWorld = new THREE.Vector3(0.09, -0.24, 0).applyMatrix4(lowerLegPivot.matrixWorld);
      const hamInsWorld = new THREE.Vector3(-0.08, -0.22, 0).applyMatrix4(lowerLegPivot.matrixWorld);

      // Patella glides smoothly slightly downward/anterior over the femoral groove during flexion
      const patPos = new THREE.Vector3(0.18 - ratio * 0.03, -0.26 - ratio * 0.06, 0);
      patella.position.copy(patPos);

      quadBelly.position.set(0.18, 0.42, 0);
      quadBelly.scale.set(1.22 - ratio * 0.32, 1.85 + ratio * 0.22, 1.1 - ratio * 0.22);
      alignCyl(quadTendon, new THREE.Vector3(0.18, 0.14, 0), patPos);
      alignCyl(patellarLig, patPos, tibTubWorld);

      hamBelly.position.set(-0.18, 0.36, 0);
      hamBelly.scale.set(0.85 + ratio * 0.44, 1.95 - ratio * 0.35, 0.85 + ratio * 0.35);
      alignCyl(hamTendon, new THREE.Vector3(-0.18, 0.04, 0), hamInsWorld);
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
      // Inhalation: Diaphragm flattens downward, Ribs lift outward, Lungs inflate, Air rushes IN!
      diaphGroup.position.y = -0.18 - ratio * 0.22;
      diaphGroup.scale.y = 1.0 - ratio * 0.42;
      ribContainer.scale.set(1 + ratio * 0.08, 1 + ratio * 0.04, 1 + ratio * 0.1);
      lungContainer.scale.set(1 + ratio * 0.12, 1 + ratio * 0.1, 1 + ratio * 0.13);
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
    let dirAir = 1;
    if (state.autoAnimate) {
      const prevDeg = state.flexionDeg;
      state.animTime += dt * 1.4;
      const wave = (Math.sin(state.animTime) + 1) * 0.5;
      state.flexionDeg = Math.round(10 + wave * 118);
      dirAir = state.flexionDeg >= prevDeg ? 1 : -1;
      applyMotion(state.flexionDeg);
    }
    if (state.region === 'breathing') {
      for (let i = 0; i < airflowDots.length; i++) {
        const d = airflowDots[i];
        d.phase = (d.phase + dirAir * dt * 0.55 + 1) % 1;
        d.curve.getPointAt(d.phase, d.mesh.position);
      }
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
    defaultCamera: { pos: [0.68, 0.36, 4.35], target: [0.46, 0.28, 0] },
  };
}
