import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';
import { makePinLabel } from '../labels.js';
import { loadZAnatomyBody, cleanZAnatomyName, loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

const HAND_BONES_RX =
  /^(Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum)|metacarpal bone|phalanx of .* finger of hand/i;
const FOOT_BONES_RX =
  /^(Talus|Calcaneus|Navicular|Cuboid|Intermediate cuneiform|Lateral cuneiform|Medial cuneiform)|metatarsal bone|phalanx of .* finger of foot|^Sesamoid bones of foot/i;
const RIBCAGE_RX =
  /^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib|^Costal cartilage|^(Manubrium|Body of sternum|Xiphoid process|Clavicle|Scapula)|^Vertebra T\d+/i;
const CRANIUM_RX =
  /^(Frontal bone|Parietal bone|Occipital bone|Temporal bone|Sphenoid bone|Ethmoid bone|Zygomatic bone|Maxilla|Nasal bone|Lacrimal bone|Palatine bone|Vomer|Inferior nasal concha)|^(Upper|Maxillary).*tooth/i;
const NOT_BONE_RX = /muscle|artery|vein|nerve|fascia|ligament|gland|cartilage|tendon|skin|fat/i;
const PELVIS_RX =
  /^(Hip bone|Ilium|Ischium|Pubis|Sacrum|Coccyx|Vertebra L[345])/i;

/**
 * Creates an organic, tapered fusiform anatomical muscle belly (LatheGeometry)
 * with realistic striated muscle texture — never a plain sphere!
 */
function makeFusiformMuscle(mat, maxR = 0.12, len = 0.68) {
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const y = (t - 0.5) * len;
    // Asymmetric organic tear-drop/fusiform contour (fuller proximally, tapers cleanly into tendon)
    const r = Math.max(0.014, maxR * Math.sin(t * Math.PI) * (0.85 + 0.25 * Math.sin(t * Math.PI * 0.85)));
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 20);
  return new THREE.Mesh(geo, mat);
}

/**
 * Aligns a unit-height mesh (like a tendon or fusiform muscle) cleanly between two 3D points p1 and p2
 * with dynamic radial bulging factor (bulgeX, bulgeZ) for physiologically accurate contraction!
 */
function spanBetween(mesh, p1, p2, baseLen = 1.0, bulgeX = 1.0, bulgeZ = 1.0) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = Math.max(0.02, dir.length());
  mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
  mesh.scale.set(bulgeX, len / baseLen, bulgeZ);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

/**
 * Extracts raw baked meshes from Z-Anatomy body.glb (Left side, world-baked, rotated for Sagittal view)
 * WITHOUT normalizing individually so proximal & distal bones keep 100% exact joint contact!
 */
function extractBakedMeshes(sourceScene, filterFn, sideFilter = 'left', matFn = null) {
  sourceScene.updateMatrixWorld(true);
  const meshes = [];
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
    if (matFn) cloned.material = matFn(cleanName, rawName);
    meshes.push(cloned);
  });
  return meshes;
}

/**
 * REAL Z-Anatomy & NIH Multi-Region Musculoskeletal Biomechanics Lab (4 Clinical Regions!):
 *  1) 'arm'       — Real Z-Anatomy Humerus, Radius, Ulna & 27-Bone Hand + Multi-head Biceps & Triceps (Class 3 Lever)
 *  2) 'knee'      — Real Z-Anatomy Femur, Patella, Tibia, Fibula & 26-Bone Foot + Quadriceps & Hamstrings
 *  3) 'ankle'     — Real Z-Anatomy Tibia, Fibula & 26-Bone Foot + Gastrocnemius/Soleus, Achilles Tendon & Tibialis Anterior (Class 2 Lever)
 *  4) 'breathing' — Real Z-Anatomy Ribcage & Sternum + Real NIH CT Lungs & Trachea + Thoracic Diaphragm + Live Airflow!
 */
export function buildMuscleBoneLab(onLabelSelect = null) {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'MuscleBoneLabRoot';

  const state = {
    region: 'arm', // 'arm' | 'knee' | 'ankle' | 'breathing' | 'jaw' | 'hip'
    flexionDeg: 50,
    autoAnimate: true,
    showVectors: true,
    animTime: 0,
    zLoaded: false,
    gaitMode: 'cycle',
    achillesLayer: 'all', // 'all' | 'deep' | 'skeleton'
    achillesRupture: false, // Positive Thompson Test!
  };

  const boneMat = new THREE.MeshStandardMaterial({ color: 0xeee4cc, map: textures.bone, roughness: 0.46, metalness: 0.04 });
  const tendonMat = new THREE.MeshPhysicalMaterial({ color: 0xebe6dc, roughness: 0.32, clearcoat: 0.14 });
  const cartMat = new THREE.MeshPhysicalMaterial({ color: 0x9ec5df, roughness: 0.26, clearcoat: 0.16, transparent: true, opacity: 0.85 });
  const makeMMat = (c) =>
    new THREE.MeshPhysicalMaterial({ color: c, map: textures.muscle, roughness: 0.42, clearcoat: 0.12, clearcoatRoughness: 0.55 });

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // Loading beacon while Z-Anatomy streams once (instant if already cached from Skeleton tab!)
  const loadRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.014, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.72 })
  );
  root.add(loadRing);

  // =========================================================================
  // REGION 1: ARM & ELBOW (REAL Z-Anatomy Humerus, Radius, Ulna & 27-Bone Hand!)
  // Sagittal View: +X = Anterior (Biceps), -X = Posterior (Triceps), +Y = Superior
  // =========================================================================
  const armGroup = new THREE.Group();
  root.add(armGroup);

  const armUpperHolder = new THREE.Group();
  const forearmPivot = new THREE.Group();
  forearmPivot.position.set(0, -0.32, 0);
  armGroup.add(armUpperHolder, forearmPivot);

  const bicMat = makeMMat(0xc43636);
  const brachMat = makeMMat(0xb02e2e);
  const triMat = makeMMat(0x9b2c2c);

  // Multi-head sculpted striated muscles: Biceps (Long & Short Heads) + Brachialis + Triceps (Long & Lateral Heads)
  const bicLong = makeFusiformMuscle(bicMat, 0.095, 1.0);
  const bicShort = makeFusiformMuscle(bicMat, 0.088, 1.0);
  const brachialis = makeFusiformMuscle(brachMat, 0.082, 1.0);
  const bicDistTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 1.0, 10), tendonMat);
  const bicProxTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.034, 1.0, 10), tendonMat);

  const triLong = makeFusiformMuscle(triMat, 0.095, 1.0);
  const triLat = makeFusiformMuscle(triMat, 0.082, 1.0);
  const triDistTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 1.0, 10), tendonMat);

  bicLong.userData.anatomyLabel = 'Biceps Brachii — Long Head (Elbow Flexor & Supinator)';
  bicShort.userData.anatomyLabel = 'Biceps Brachii — Short Head';
  brachialis.userData.anatomyLabel = 'Brachialis (Primary Pure Elbow Flexor)';
  bicDistTendon.userData.anatomyLabel = 'Distal Biceps Tendon (Inserts on Radial Tuberosity)';
  triLong.userData.anatomyLabel = 'Triceps Brachii — Long Head (Elbow Extensor)';
  triLat.userData.anatomyLabel = 'Triceps Brachii — Lateral Head';
  triDistTendon.userData.anatomyLabel = 'Triceps Tendon (Inserts on Ulnar Olecranon)';

  const elbowCapsule = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), cartMat);
  elbowCapsule.scale.set(0.9, 0.8, 1.15);
  elbowCapsule.position.set(0, -0.32, 0);
  elbowCapsule.userData.anatomyLabel = 'Elbow Synovial Hinge Joint (Humero-Ulnar & Radio-Capitellar)';

  armGroup.add(bicLong, bicShort, brachialis, bicDistTendon, bicProxTendon, triLong, triLat, triDistTendon, elbowCapsule);

  // Anchor coordinates updated dynamically once real Z-Anatomy Humerus/Radius/Ulna load!
  const armAnchors = {
    bOriginL: new THREE.Vector3(0.05, 0.88, -0.045),
    bOriginS: new THREE.Vector3(0.08, 0.84, 0.045),
    brachOrig: new THREE.Vector3(0.06, 0.24, 0.0),
    tOriginL: new THREE.Vector3(-0.08, 0.84, 0.03),
    tOriginLat: new THREE.Vector3(-0.06, 0.62, -0.05),
    bInsLoc: new THREE.Vector3(0.07, -0.22, 0.01), // Radial tuberosity in forearmPivot local space (straight down = 0°)
    brachInsLoc: new THREE.Vector3(0.05, -0.16, 0.02), // Ulnar coronoid process
    tInsLoc: new THREE.Vector3(-0.09, 0.03, 0.0), // Ulnar olecranon process
  };

  addPin(armGroup, 'Humerus (Real Z-Anatomy CT)', [0.02, 0.68, 0.16], '#94a3b8', 'Upper arm long bone articulating with the Scapula glenoid at the shoulder and Radius/Ulna at the elbow trochlea.');
  addPin(armGroup, 'Biceps Brachii & Brachialis (Agonist)', [0.36, 0.34, 0.14], '#dc2626', 'Biceps (Musculocutaneous nerve) flexes the elbow AND powerfully supinates the forearm via the Radial Tuberosity; Brachialis is the strongest pure flexor!');
  addPin(armGroup, 'Triceps Brachii (Antagonist)', [-0.34, 0.36, 0.14], '#b91c1c', 'Three-headed posterior muscle (Radial nerve!) extending the elbow by pulling the Ulnar Olecranon.');
  addPin(forearmPivot, 'Radius, Ulna & 27-Bone Hand', [0.08, -0.64, 0.16], '#94a3b8', 'Real CT forearm & hand bones! Class 3 Lever: Fulcrum = Elbow, Effort = Biceps (close to elbow), Load = Hand (fast wide range of motion!).');

  // =========================================================================
  // REGION 2: LEG & KNEE (REAL Z-Anatomy Femur, Patella, Tibia, Fibula & 26-Bone Foot!)
  // Sagittal View: +X = Anterior (Quadriceps & Patella), -X = Posterior (Hamstrings)
  // =========================================================================
  const kneeGroup = new THREE.Group();
  kneeGroup.visible = false;
  root.add(kneeGroup);

  const kneeFemurHolder = new THREE.Group();
  const kneePatellaHolder = new THREE.Group();
  const lowerLegPivot = new THREE.Group();
  lowerLegPivot.position.set(0, -0.08, 0);
  kneeGroup.add(kneeFemurHolder, kneePatellaHolder, lowerLegPivot);

  const quadMat = makeMMat(0xcf3838);
  const hamMat = makeMMat(0x9e2d2d);

  const rectusFem = makeFusiformMuscle(quadMat, 0.105, 1.0);
  const vastusLat = makeFusiformMuscle(quadMat, 0.092, 1.0);
  const quadTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 1.0, 10), tendonMat);
  const patellarLig = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.030, 1.0, 10), tendonMat);

  const bicepsFem = makeFusiformMuscle(hamMat, 0.095, 1.0);
  const semitend = makeFusiformMuscle(hamMat, 0.085, 1.0);
  const hamTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 1.0, 10), tendonMat);

  rectusFem.userData.anatomyLabel = 'Rectus Femoris (Quadriceps — Anterior Knee Extensor)';
  vastusLat.userData.anatomyLabel = 'Vastus Lateralis / Medialis (Quadriceps)';
  quadTendon.userData.anatomyLabel = 'Quadriceps Tendon';
  patellarLig.userData.anatomyLabel = 'Patellar Ligament (Inserts on Tibial Tuberosity)';
  bicepsFem.userData.anatomyLabel = 'Biceps Femoris (Lateral Hamstring — Knee Flexor)';
  semitend.userData.anatomyLabel = 'Semitendinosus (Medial Hamstring)';
  hamTendon.userData.anatomyLabel = 'Hamstring Insertion Tendon';

  kneeGroup.add(rectusFem, vastusLat, quadTendon, patellarLig, bicepsFem, semitend, hamTendon);

  const kneeAnchors = {
    qOrig: new THREE.Vector3(0.09, 0.96, 0.0),
    qOrigLat: new THREE.Vector3(0.06, 0.86, -0.07),
    hOrig: new THREE.Vector3(-0.10, 0.92, -0.03),
    hOrigMed: new THREE.Vector3(-0.10, 0.90, 0.045),
    patBase: new THREE.Vector3(0.145, -0.05, 0.0),
    tibTubLoc: new THREE.Vector3(0.095, -0.22, 0.0),
    hamInsLoc: new THREE.Vector3(-0.075, -0.20, -0.03),
  };

  addPin(kneeGroup, 'Femur (Real Z-Anatomy CT)', [0.0, 0.72, 0.18], '#94a3b8', 'Longest, strongest human bone — supports bodyweight and forms the upper hinge condyles of the knee.');
  addPin(kneeGroup, 'Quadriceps Femoris (Anterior Extensor)', [0.38, 0.44, 0.14], '#dc2626', '4 anterior thigh muscles (Femoral nerve L2–L4) pulling via the Patella & Patellar Ligament to straighten/extend the knee!');
  addPin(kneeGroup, 'Hamstrings (Posterior Flexor)', [-0.36, 0.36, 0.14], '#b91c1c', '3 posterior thigh muscles (Sciatic nerve) flexing the knee backward & extending the hip.');
  addPin(kneeGroup, 'Patella (Real CT Sesamoid Bone)', [0.30, -0.06, 0.14], '#f59e0b', 'Largest sesamoid bone — increases Quadriceps mechanical leverage by ~30% as it glides in the femoral trochlear groove!');
  addPin(lowerLegPivot, 'Tibia, Fibula & 26-Bone Foot', [0.16, -0.68, 0.16], '#94a3b8', 'Modified hinge joint flexing smoothly 0°–135° posteriorly while ACL/PCL/MCL/LCL stabilize the joint!');

  // =========================================================================
  // REGION 3: ANKLE & FOOT (REAL Z-Anatomy Tibia, Fibula & 26-Bone Foot — Class 2 Lever!)
  // Sagittal View: +X = Anterior (Toes & Tibialis Anterior), -X = Posterior (Calf & Achilles!)
  // =========================================================================
  const ankleGroup = new THREE.Group();
  ankleGroup.visible = false;
  root.add(ankleGroup);

  const ankleShinHolder = new THREE.Group();
  const footPivot = new THREE.Group();
  footPivot.position.set(0, -0.58, 0);
  ankleGroup.add(ankleShinHolder, footPivot);

  const calfMat = makeMMat(0xc43636);
  const soleusMat = makeMMat(0xa82e2e);
  const tibAntMat = makeMMat(0xb53939);
  const achillesMat = new THREE.MeshPhysicalMaterial({
    color: 0xece8df,
    emissive: 0xd97706,
    emissiveIntensity: 0.08,
    roughness: 0.28,
    clearcoat: 0.25,
  });
  const fasciaMat = new THREE.MeshPhysicalMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.14,
    roughness: 0.34,
    clearcoat: 0.2,
  });

  const gastrocMed = makeFusiformMuscle(calfMat, 0.115, 1.0);
  const gastrocLat = makeFusiformMuscle(calfMat, 0.105, 1.0);
  const soleus = makeFusiformMuscle(soleusMat, 0.095, 1.0);
  const achilles = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.030, 1.0, 14), achillesMat);
  const achillesDistStump = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.030, 1.0, 12), achillesMat);
  achillesDistStump.visible = false;
  const achillesRuptureMarker = new THREE.Mesh(
    new THREE.TorusGeometry(0.056, 0.011, 10, 22),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.9 })
  );
  achillesRuptureMarker.rotation.x = Math.PI / 2;
  achillesRuptureMarker.visible = false;
  const tibAnt = makeFusiformMuscle(tibAntMat, 0.072, 1.0);
  const tibAntTendon = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 1.0, 10), tendonMat);

  // Plantar Fascia (Windlass Arch Band beneath the 26-bone foot — glows bright amber under toe-off tension!)
  const fasciaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, -0.27, 0.02),
    new THREE.Vector3(0.05, -0.24, 0.03),
    new THREE.Vector3(0.32, -0.28, 0.02),
    new THREE.Vector3(0.50, -0.29, 0.01),
  ]);
  const plantarFascia = new THREE.Mesh(new THREE.TubeGeometry(fasciaCurve, 24, 0.022, 10, false), fasciaMat);
  plantarFascia.scale.set(1.0, 0.55, 1.8);
  plantarFascia.userData.anatomyLabel = 'Plantar Fascia (Windlass Mechanism — Lights Up Under Arch Tension!)';
  footPivot.add(plantarFascia);

  gastrocMed.userData.anatomyLabel = 'Gastrocnemius — Medial Head (Powerful Plantarflexor)';
  gastrocLat.userData.anatomyLabel = 'Gastrocnemius — Lateral Head';
  soleus.userData.anatomyLabel = 'Soleus (Deep Posture & Venous Muscle Pump)';
  achilles.userData.anatomyLabel = 'Achilles (Calcaneal) Tendon — Thickest Human Tendon!';
  achillesDistStump.userData.anatomyLabel = 'Distal Achilles Rupture Stump (4–6 cm Watershed Zone — Positive Thompson Test!)';
  achillesRuptureMarker.userData.anatomyLabel = 'Complete Achilles Tendon Rupture Gap (Palpable Defect — Urgent Ortho!)';
  tibAnt.userData.anatomyLabel = 'Tibialis Anterior (Ankle Dorsiflexor — Deep Fibular Nerve)';
  tibAntTendon.userData.anatomyLabel = 'Tibialis Anterior Tendon';

  ankleGroup.add(gastrocMed, gastrocLat, soleus, achilles, achillesDistStump, achillesRuptureMarker, tibAnt, tibAntTendon);

  const ankleAnchors = {
    gOrigM: new THREE.Vector3(-0.10, 0.92, 0.045),
    gOrigL: new THREE.Vector3(-0.10, 0.90, -0.055),
    sOrig: new THREE.Vector3(-0.08, 0.66, 0.0),
    taOrig: new THREE.Vector3(0.09, 0.72, -0.02),
    heelLoc: new THREE.Vector3(-0.24, -0.14, 0.0), // Calcaneal tuberosity in footPivot space
    midfootLoc: new THREE.Vector3(0.24, -0.16, 0.04), // Medial cuneiform / 1st MT base
  };

  addPin(ankleGroup, 'Gastrocnemius & Soleus (Calf)', [-0.36, 0.56, 0.16], '#dc2626', 'Triceps Surae (Tibial nerve S1–S2): plantarflexes ankle for push-off, shortens & swells as Achilles lifts the heel!');
  addPin(ankleGroup, 'Achilles (Calcaneal) Tendon', [-0.32, -0.18, 0.16], '#f59e0b', 'Thickest human tendon inserting onto Calcaneus; sustains up to 3–6× bodyweight load during Push-Off (Thompson test for rupture!).');
  addPin(ankleGroup, 'Tibialis Anterior (Dorsiflexor)', [0.30, 0.34, 0.16], '#b91c1c', 'Lifts toes & forefoot upward during Heel Strike & Swing phase — Deep Fibular Nerve injury causes "Foot Drop"!');
  addPin(footPivot, 'Plantar Fascia (Windlass Arch)', [0.16, -0.38, 0.18], '#d97706', 'Hicks’ Windlass Mechanism: toe extension during Push-Off / Heel-Raise tightens the plantar fascia to lock & elevate the medial arch!');

  // =========================================================================
  // REGION 4: CHEST & BREATHING (REAL Z-Anatomy Ribcage + REAL NIH CT Lungs & Trachea + Diaphragm!)
  // =========================================================================
  const breathGroup = new THREE.Group();
  breathGroup.visible = false;
  root.add(breathGroup);

  const ribContainer = new THREE.Group();
  const lungContainer = new THREE.Group();
  const tracheaHolder = new THREE.Group();
  breathGroup.add(ribContainer, lungContainer, tracheaHolder);

  // Animated Cyan Airflow Particles moving IN during inhalation & OUT during exhalation!
  const airflowDots = [];
  const airMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const airGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const airPathR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.24, 0.02),
    new THREE.Vector3(0, 0.58, 0.02),
    new THREE.Vector3(-0.34, 0.24, 0.04),
  ]);
  const airPathL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.24, 0.02),
    new THREE.Vector3(0, 0.58, 0.02),
    new THREE.Vector3(0.36, 0.22, 0.04),
  ]);
  for (let i = 0; i < 14; i++) {
    const dot = new THREE.Mesh(airGeo, airMat);
    breathGroup.add(dot);
    airflowDots.push({ mesh: dot, curve: i % 2 === 0 ? airPathR : airPathL, phase: (i % 7) / 7 });
  }

  // Smooth Domed Thoracic Diaphragm (Crimson Muscular Rim + Pearly Central Tendon right beneath real lungs!)
  const diaphGroup = new THREE.Group();
  diaphGroup.position.set(0, -0.26, -0.02);
  const diaphMat = makeMMat(0xc43636);
  diaphMat.side = THREE.DoubleSide;
  const diaphragm = new THREE.Mesh(new THREE.SphereGeometry(0.68, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.42), diaphMat);
  diaphragm.scale.set(1.08, 0.46, 0.76);
  diaphragm.userData.anatomyLabel = 'Thoracic Diaphragm — Muscular Dome (Phrenic Nerve C3–C5)';
  const centralTendon = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.36),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, side: THREE.DoubleSide })
  );
  centralTendon.scale.set(1.12, 0.34, 0.78);
  centralTendon.position.y = 0.165;
  centralTendon.userData.anatomyLabel = 'Central Tendon of Diaphragm (Caval Hiatus at T8)';
  diaphGroup.add(diaphragm, centralTendon);
  breathGroup.add(diaphGroup);

  addPin(breathGroup, 'Real NIH CT Trachea & Airflow', [0.08, 1.12, 0.14], '#0284c7', 'Cartilaginous windpipe (16–20 C-shaped rings) delivering O₂ down the main bronchi as intrathoracic pressure drops during inspiration.');
  addPin(breathGroup, 'Real Z-Anatomy Ribcage & Intercostals', [0.82, 0.44, 0.18], '#94a3b8', 'External intercostal muscles lift the ribcage up & outward ("bucket-handle & pump-handle motion") during inhalation.');
  addPin(breathGroup, 'Real NIH CT Lungs (Right 3 · Left 2 Lobes)', [-0.56, 0.32, 0.36], '#ec4899', 'Real Visible Human CT lungs expanding passively as chest volume grows (Boyle\'s Law: ↑Volume → ↓Pressure → Air rushes in!).');
  addPin(breathGroup, 'Thoracic Diaphragm (Phrenic C3–C5)', [0.02, -0.24, 0.46], '#dc2626', 'Primary muscle of respiration (~75% of quiet breathing): dome contracts & flattens downward during inhalation ("C3, 4, 5 keeps the diaphragm alive!").');

  // =========================================================================
  // REGION 5: CHEWING & TMJ MASTICATION (REAL Z-Anatomy Skull + Articulated Mandible!)
  // Sagittal View: +X = Anterior (Face/Chin), -X = Posterior (Occiput/TMJ), +Z = Lateral Left!
  // =========================================================================
  const jawGroup = new THREE.Group();
  jawGroup.visible = false;
  root.add(jawGroup);

  const craniumHolder = new THREE.Group();
  const mandiblePivot = new THREE.Group();
  mandiblePivot.position.set(0.0, -0.05, 0.0);
  jawGroup.add(craniumHolder, mandiblePivot);

  // Subtle glowing TMJ Articular Disc cushion right at the condylar hinge!
  const tmjDisc = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.32, roughness: 0.22, transparent: true, opacity: 0.72 })
  );
  tmjDisc.scale.set(1.2, 0.45, 1.0);
  tmjDisc.position.set(0.0, -0.04, 0.36);
  tmjDisc.userData.anatomyLabel = 'TMJ Articular Disc (Fibrocartilage Cushion — Hinge & Glide Joint!)';
  jawGroup.add(tmjDisc);

  const masseterMat = makeMMat(0xc43636);
  const tempMat = makeMMat(0xb93434);
  const pteryMat = makeMMat(0xd97706);

  const masseterSup = makeFusiformMuscle(masseterMat, 0.115, 1.0);
  const masseterDeep = makeFusiformMuscle(masseterMat, 0.088, 1.0);
  // 3-band Fan-Shaped Temporalis spreading across the Temporal Fossa -> Coronoid Process!
  const tempAnt = makeFusiformMuscle(tempMat, 0.082, 1.0);
  const tempMid = makeFusiformMuscle(tempMat, 0.088, 1.0);
  const tempPost = makeFusiformMuscle(tempMat, 0.075, 1.0);
  // Lateral Pterygoid (ONLY muscle that OPENS/depresses & protrudes jaw!)
  const latPterygoid = makeFusiformMuscle(pteryMat, 0.062, 1.0);

  masseterSup.userData.anatomyLabel = 'Masseter Muscle (Prime Jaw Closer — CN V3 · ~200 lb Bite Force!)';
  masseterDeep.userData.anatomyLabel = 'Masseter — Deep Head (Zygomatic Arch -> Mandibular Ramus)';
  tempAnt.userData.anatomyLabel = 'Temporalis — Anterior Fan (Elevates Mandible — CN V3)';
  tempMid.userData.anatomyLabel = 'Temporalis — Middle Fan (Inserts on Coronoid Process)';
  tempPost.userData.anatomyLabel = 'Temporalis — Posterior Fibers (Retracts Mandible)';
  latPterygoid.userData.anatomyLabel = 'Lateral Pterygoid (ONLY Muscle that OPENS & Protrudes Jaw — CN V3!)';
  jawGroup.add(masseterSup, masseterDeep, tempAnt, tempMid, tempPost, latPterygoid);

  const jawAnchors = {
    zygAnt: new THREE.Vector3(0.32, 0.04, 0.48),
    zygPost: new THREE.Vector3(0.14, 0.05, 0.46),
    tempOrigAnt: new THREE.Vector3(0.26, 0.62, 0.42),
    tempOrigMid: new THREE.Vector3(-0.04, 0.68, 0.43),
    tempOrigPost: new THREE.Vector3(-0.34, 0.48, 0.42),
    pteryOrig: new THREE.Vector3(0.34, -0.02, 0.24),
    angleLoc: new THREE.Vector3(0.08, -0.44, 0.46),     // Mandibular Angle in mandiblePivot space
    coronoidLoc: new THREE.Vector3(0.24, -0.06, 0.42),  // Coronoid Process in mandiblePivot space
    condyleLoc: new THREE.Vector3(0.02, -0.04, 0.36),   // Neck of Condyle in mandiblePivot space
  };

  addPin(jawGroup, 'Temporalis Fan (CN V3 · Elevates/Retracts)', [-0.14, 0.72, 0.50], '#dc2626', 'Fan-shaped muscle on Temporal Fossa inserting onto Coronoid Process; closes & retracts the mandible.');
  addPin(jawGroup, 'Masseter (CN V3 · Prime Bite Closer)', [0.22, -0.26, 0.58], '#b91c1c', 'Thick quadrilateral muscle from Zygomatic Arch to Angle of Mandible — generates peak bite closure force!');
  addPin(jawGroup, 'TMJ Joint & Articular Disc', [-0.04, 0.02, 0.52], '#0284c7', 'Temporomandibular Joint (ginglymoarthrodial): hinges AND glides forward as Lateral Pterygoid opens the jaw.');
  addPin(jawGroup, 'Lateral Pterygoid (ONLY Jaw Opener!)', [0.42, -0.02, 0.30], '#d97706', 'ONLY muscle of mastication that DEPRESSES (opens) & protrudes the mandible; CN V3 lesion deviates chin TOWARD lesion!');

  // =========================================================================
  // REGION 6: HIP FLEXION & TRENDELENBURG (REAL Z-Anatomy Pelvis + Hinged Femur!)
  // Sagittal View: +X = Anterior (Iliopsoas & Forward Hip Flexion!), -X = Posterior (Gluteus Maximus!)
  // =========================================================================
  const hipGroup = new THREE.Group();
  hipGroup.visible = false;
  root.add(hipGroup);

  const pelvisHolder = new THREE.Group();
  const femurPivot = new THREE.Group();
  femurPivot.position.set(0.0, 0.14, 0.0);
  hipGroup.add(pelvisHolder, femurPivot);

  const psoasMat = makeMMat(0xdc2626);
  const glutMaxMat = makeMMat(0x991b1b);
  const glutMedMat = makeMMat(0xd97706);

  const psoasMajor = makeFusiformMuscle(psoasMat, 0.095, 1.0);
  const iliacus = makeFusiformMuscle(psoasMat, 0.088, 1.0);
  const glutMax = makeFusiformMuscle(glutMaxMat, 0.145, 1.0);
  const glutMed = makeFusiformMuscle(glutMedMat, 0.095, 1.0);

  psoasMajor.userData.anatomyLabel = 'Psoas Major (Iliopsoas — Prime Hip Flexor · L1–L3!)';
  iliacus.userData.anatomyLabel = 'Iliacus Muscle (Iliac Fossa -> Lesser Trochanter · Femoral Nerve)';
  glutMax.userData.anatomyLabel = 'Gluteus Maximus (Prime Hip Extensor · Inferior Gluteal Nerve)';
  glutMed.userData.anatomyLabel = 'Gluteus Medius (Hip Abductor · Prevents Trendelenburg Drop · Sup. Gluteal N.)';
  hipGroup.add(psoasMajor, iliacus, glutMax, glutMed);

  const hipAnchors = {
    psoasOrig: new THREE.Vector3(-0.04, 0.94, 0.08),
    iliacusOrig: new THREE.Vector3(0.06, 0.62, 0.12),
    gMaxOrig: new THREE.Vector3(-0.30, 0.56, -0.02),
    gMedOrig: new THREE.Vector3(-0.10, 0.66, 0.18),
    lesserTrochLoc: new THREE.Vector3(0.08, -0.26, 0.06),
    glutTubLoc: new THREE.Vector3(-0.10, -0.44, -0.02),
    greaterTrochLoc: new THREE.Vector3(-0.08, -0.10, 0.18),
  };

  addPin(hipGroup, 'Iliopsoas (Prime Hip Flexor · L1–L3)', [0.22, 0.54, 0.20], '#dc2626', 'Psoas Major + Iliacus insert on Lesser Trochanter — strongest hip flexor; irritated in retrocecal appendicitis (Psoas sign!).');
  addPin(hipGroup, 'Gluteus Maximus (Hip Extensor · Inf. Gluteal)', [-0.42, 0.28, 0.12], '#991b1b', 'Largest muscle in the body; extends hip for climbing stairs & rising from a chair (Inferior Gluteal Nerve L5–S2).');
  addPin(hipGroup, 'Gluteus Medius (Trendelenburg Stabilizer)', [-0.14, 0.70, 0.28], '#d97706', 'Inserts on Greater Trochanter (Superior Gluteal Nerve L4–S1): keeps pelvis level during single-leg stance!');
  addPin(hipGroup, 'Acetabular Hip Joint (Ball & Socket)', [0.04, 0.14, 0.24], '#0284c7', 'Deep synovial ball-and-socket joint; femoral head nourished by Medial Femoral Circumflex Artery (AVN risk in NOF fractures!).');

  // =========================================================================
  // STREAM REAL Z-ANATOMY BONES & NIH CT LUNGS/TRACHEA ONCE ON FIRST OPEN!
  // =========================================================================
  let loadStarted = false;
  const ensureModelsLoaded = () => {
    if (loadStarted) return;
    loadStarted = true;

    loadZAnatomyBody()
      .then((scene) => {
        const makeBoneClone = () => boneMat.clone();

        // --- 1. ARM & ELBOW REAL ARTICULATED ASSEMBLY ---
        const humMeshes = extractBakedMeshes(scene, (_r, c) => /^Humerus/i.test(c), 'left', makeBoneClone);
        const foreMeshes = extractBakedMeshes(
          scene,
          (_r, c) => /^(Radius|Ulna)/i.test(c) || HAND_BONES_RX.test(c),
          'left',
          makeBoneClone
        );

        if (humMeshes.length > 0 && foreMeshes.length > 0) {
          const allArm = new THREE.Group();
          const humGrp = new THREE.Group();
          const foreGrp = new THREE.Group();
          humMeshes.forEach((m) => humGrp.add(m));
          foreMeshes.forEach((m) => foreGrp.add(m));
          allArm.add(humGrp, foreGrp);

          // Rotate +90° around Y so Anterior (+Z) faces +X (Sagittal lateral view!)
          allArm.rotation.y = Math.PI / 2;
          allArm.updateMatrixWorld(true);

          const humBox = new THREE.Box3().setFromObject(humGrp);
          const foreBox = new THREE.Box3().setFromObject(foreGrp);
          const fullBox = new THREE.Box3().setFromObject(allArm);
          const fullSize = new THREE.Vector3();
          fullBox.getSize(fullSize);
          const sc = 2.45 / Math.max(fullSize.y, 0.001);

          // Exact elbow trochlea center in world-rotated coordinates:
          const elbowCenter = new THREE.Vector3(
            (humBox.min.x + humBox.max.x) * 0.5,
            humBox.min.y + (humBox.max.y - humBox.min.y) * 0.045,
            (humBox.min.z + humBox.max.z) * 0.5
          );
          const elbowTarget = new THREE.Vector3(0, -0.32, 0);

          // Mount Humerus into armUpperHolder cleanly aligned so its trochlea lands at elbowTarget!
          const humMount = new THREE.Group();
          humMount.rotation.y = Math.PI / 2;
          humMeshes.forEach((m) => humMount.add(m));
          const humWrap = new THREE.Group();
          humWrap.add(humMount);
          humWrap.scale.setScalar(sc);
          humWrap.position.copy(elbowTarget).sub(elbowCenter.clone().multiplyScalar(sc));
          armUpperHolder.add(humWrap);

          // Mount Radius + Ulna + 27-Bone Hand into forearmPivot so proximal elbow sits AT (0,0,0) of forearmPivot!
          const foreMount = new THREE.Group();
          foreMount.rotation.y = Math.PI / 2;
          foreMeshes.forEach((m) => foreMount.add(m));
          const foreWrap = new THREE.Group();
          foreWrap.add(foreMount);
          foreWrap.scale.setScalar(sc);
          foreWrap.position.copy(elbowCenter.clone().multiplyScalar(-sc));
          forearmPivot.add(foreWrap);

          // Measure exact scaled Humerus top for Biceps/Triceps shoulder origins!
          armUpperHolder.updateMatrixWorld(true);
          const hFinal = new THREE.Box3().setFromObject(armUpperHolder);
          const hTopY = hFinal.max.y - 0.14;
          const hMidY = (hFinal.max.y + elbowTarget.y) * 0.5;
          armAnchors.bOriginL.set(0.05, hTopY, -0.045);
          armAnchors.bOriginS.set(0.08, hTopY - 0.04, 0.045);
          armAnchors.brachOrig.set(0.05, hMidY, 0.0);
          armAnchors.tOriginL.set(-0.075, hTopY - 0.04, 0.03);
          armAnchors.tOriginLat.set(-0.06, hTopY - 0.24, -0.05);
        }

        // --- 2. LEG & KNEE REAL ARTICULATED ASSEMBLY ---
        const femMeshes = extractBakedMeshes(scene, (_r, c) => /^Femur/i.test(c), 'left', makeBoneClone);
        const patMeshes = extractBakedMeshes(scene, (_r, c) => /^Patella/i.test(c), 'left', makeBoneClone);
        const shinFootMeshes = extractBakedMeshes(
          scene,
          (_r, c) => /^(Tibia|Fibula)/i.test(c) || FOOT_BONES_RX.test(c),
          'left',
          makeBoneClone
        );

        if (femMeshes.length > 0 && shinFootMeshes.length > 0) {
          const allLeg = new THREE.Group();
          const fG = new THREE.Group();
          const pG = new THREE.Group();
          const sfG = new THREE.Group();
          femMeshes.forEach((m) => fG.add(m));
          patMeshes.forEach((m) => pG.add(m));
          shinFootMeshes.forEach((m) => sfG.add(m));
          allLeg.add(fG, pG, sfG);
          allLeg.rotation.y = Math.PI / 2;
          allLeg.updateMatrixWorld(true);

          const femBox = new THREE.Box3().setFromObject(fG);
          const fullBox = new THREE.Box3().setFromObject(allLeg);
          const fullSize = new THREE.Vector3();
          fullBox.getSize(fullSize);
          const sc = 2.62 / Math.max(fullSize.y, 0.001);

          // Exact femoral condyle hinge axis
          const kneeCenter = new THREE.Vector3(
            (femBox.min.x + femBox.max.x) * 0.5,
            femBox.min.y + (femBox.max.y - femBox.min.y) * 0.055,
            (femBox.min.z + femBox.max.z) * 0.5
          );
          const kneeTarget = new THREE.Vector3(0, -0.08, 0);

          const femMount = new THREE.Group();
          femMount.rotation.y = Math.PI / 2;
          femMeshes.forEach((m) => femMount.add(m));
          const femWrap = new THREE.Group();
          femWrap.add(femMount);
          femWrap.scale.setScalar(sc);
          femWrap.position.copy(kneeTarget).sub(kneeCenter.clone().multiplyScalar(sc));
          kneeFemurHolder.add(femWrap);

          if (patMeshes.length > 0) {
            const patMount = new THREE.Group();
            patMount.rotation.y = Math.PI / 2;
            patMeshes.forEach((m) => patMount.add(m));
            const patWrap = new THREE.Group();
            patWrap.add(patMount);
            patWrap.scale.setScalar(sc);
            patWrap.position.copy(kneeTarget).sub(kneeCenter.clone().multiplyScalar(sc));
            kneePatellaHolder.add(patWrap);
            kneePatellaHolder.updateMatrixWorld(true);
            const pBox = new THREE.Box3().setFromObject(kneePatellaHolder);
            pBox.getCenter(kneeAnchors.patBase);
          }

          const sfMount = new THREE.Group();
          sfMount.rotation.y = Math.PI / 2;
          shinFootMeshes.forEach((m) => sfMount.add(m));
          const sfWrap = new THREE.Group();
          sfWrap.add(sfMount);
          sfWrap.scale.setScalar(sc);
          sfWrap.position.copy(kneeCenter.clone().multiplyScalar(-sc));
          lowerLegPivot.add(sfWrap);

          kneeFemurHolder.updateMatrixWorld(true);
          const fFinal = new THREE.Box3().setFromObject(kneeFemurHolder);
          kneeAnchors.qOrig.set(0.08, fFinal.max.y - 0.16, 0.0);
          kneeAnchors.qOrigLat.set(0.05, fFinal.max.y - 0.24, -0.07);
          kneeAnchors.hOrig.set(-0.09, fFinal.max.y - 0.18, -0.03);
          kneeAnchors.hOrigMed.set(-0.09, fFinal.max.y - 0.20, 0.045);
        }

        // --- 3. ANKLE & FOOT REAL ARTICULATED ASSEMBLY ---
        const shinMeshes = extractBakedMeshes(scene, (_r, c) => /^(Tibia|Fibula)/i.test(c), 'left', makeBoneClone);
        const footMeshes = extractBakedMeshes(scene, (_r, c) => FOOT_BONES_RX.test(c), 'left', makeBoneClone);

        if (shinMeshes.length > 0 && footMeshes.length > 0) {
          const allAnkle = new THREE.Group();
          const sG = new THREE.Group();
          const ftG = new THREE.Group();
          shinMeshes.forEach((m) => sG.add(m));
          footMeshes.forEach((m) => ftG.add(m));
          allAnkle.add(sG, ftG);
          allAnkle.rotation.y = Math.PI / 2;
          allAnkle.updateMatrixWorld(true);

          const shinBox = new THREE.Box3().setFromObject(sG);
          const fullBox = new THREE.Box3().setFromObject(allAnkle);
          const fullSize = new THREE.Vector3();
          fullBox.getSize(fullSize);
          const sc = 2.25 / Math.max(fullSize.y, 0.001);

          // Exact tibiotalar mortise hinge at distal Tibia / Talus dome!
          const talusMesh = footMeshes.find((m) => /^Talus/i.test(m.name));
          let ankleCenter = new THREE.Vector3(
            (shinBox.min.x + shinBox.max.x) * 0.5,
            shinBox.min.y + 0.015,
            (shinBox.min.z + shinBox.max.z) * 0.5
          );
          if (talusMesh) {
            const tBox = new THREE.Box3().setFromObject(talusMesh);
            tBox.getCenter(ankleCenter);
          }
          const ankleTarget = new THREE.Vector3(0, -0.58, 0);

          const shinMount = new THREE.Group();
          shinMount.rotation.y = Math.PI / 2;
          shinMeshes.forEach((m) => shinMount.add(m));
          const shinWrap = new THREE.Group();
          shinWrap.add(shinMount);
          shinWrap.scale.setScalar(sc);
          shinWrap.position.copy(ankleTarget).sub(ankleCenter.clone().multiplyScalar(sc));
          ankleShinHolder.add(shinWrap);

          const ftMount = new THREE.Group();
          ftMount.rotation.y = Math.PI / 2;
          footMeshes.forEach((m) => ftMount.add(m));
          const ftWrap = new THREE.Group();
          ftWrap.add(ftMount);
          ftWrap.scale.setScalar(sc);
          ftWrap.position.copy(ankleCenter.clone().multiplyScalar(-sc));
          footPivot.add(ftWrap);

          // Measure real Calcaneus posterior heel tuberosity & plantar arch in neutral (0°) footPivot local space!
          const savedFootRot = footPivot.rotation.z;
          footPivot.rotation.z = 0;
          footPivot.updateMatrixWorld(true);
          const calcMesh = footMeshes.find((m) => /^Calcaneus/i.test(m.name));
          if (calcMesh) {
            const cBox = new THREE.Box3().setFromObject(calcMesh);
            const heelPtWorld = new THREE.Vector3(
              cBox.min.x + (cBox.max.x - cBox.min.x) * 0.14,
              cBox.min.y + (cBox.max.y - cBox.min.y) * 0.56,
              (cBox.min.z + cBox.max.z) * 0.5
            );
            ankleAnchors.heelLoc.copy(footPivot.worldToLocal(heelPtWorld));

            // Refit Plantar Fascia curve directly onto the real Calcaneus-to-Metatarsal underside arch!
            const ftBox = new THREE.Box3().setFromObject(ftWrap);
            const p0 = footPivot.worldToLocal(new THREE.Vector3(cBox.min.x + 0.05, cBox.min.y + 0.012, (cBox.min.z + cBox.max.z) * 0.5));
            const p1 = footPivot.worldToLocal(new THREE.Vector3((cBox.max.x + ftBox.max.x) * 0.42, ftBox.min.y + 0.036, (ftBox.min.z + ftBox.max.z) * 0.5));
            const p2 = footPivot.worldToLocal(new THREE.Vector3(ftBox.max.x - 0.14, ftBox.min.y + 0.018, (ftBox.min.z + ftBox.max.z) * 0.5));
            const newCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
            if (plantarFascia.geometry) plantarFascia.geometry.dispose();
            plantarFascia.geometry = new THREE.TubeGeometry(newCurve, 24, 0.019, 10, false);
            plantarFascia.scale.set(1.0, 0.65, 1.65);
          }
          footPivot.rotation.z = savedFootRot;
          footPivot.updateMatrixWorld(true);
          ankleShinHolder.updateMatrixWorld(true);
          const sFinal = new THREE.Box3().setFromObject(ankleShinHolder);
          ankleAnchors.gOrigM.set(-0.08, sFinal.max.y - 0.10, 0.045);
          ankleAnchors.gOrigL.set(-0.08, sFinal.max.y - 0.12, -0.055);
          ankleAnchors.sOrig.set(-0.06, sFinal.max.y - 0.36, 0.0);
          ankleAnchors.taOrig.set(0.085, sFinal.max.y - 0.24, -0.02);
        }

        // --- 4. BREATHING REAL Z-ANATOMY RIBCAGE & STERNUM ---
        const ribMeshes = extractBakedMeshes(scene, (_r, c) => RIBCAGE_RX.test(c), null, (clean) => {
          if (/costal cartilage/i.test(clean)) return cartMat.clone();
          const m = boneMat.clone();
          m.transparent = true;
          m.opacity = 0.84;
          return m;
        });
        if (ribMeshes.length > 0) {
          const rGrp = new THREE.Group();
          ribMeshes.forEach((m) => rGrp.add(m));
          const rBox = new THREE.Box3().setFromObject(rGrp);
          const rSize = new THREE.Vector3();
          const rCenter = new THREE.Vector3();
          rBox.getSize(rSize);
          rBox.getCenter(rCenter);
          const sc = 1.92 / Math.max(rSize.y, 0.001);
          rGrp.scale.setScalar(sc);
          rGrp.position.set(-rCenter.x * sc, 0.30 - rCenter.y * sc, -rCenter.z * sc);
          ribContainer.add(rGrp);
        }

        // --- 5. CHEWING / TMJ REAL Z-ANATOMY SKULL + ARTICULATED MANDIBLE ---
        const cranMeshes = extractBakedMeshes(scene, (_r, c) => CRANIUM_RX.test(c) && !NOT_BONE_RX.test(c), null, makeBoneClone);
        const mandMeshes = extractBakedMeshes(scene, (_r, c) => (/^Mandible|^(Lower|Mandibular).*tooth/i.test(c)) && !NOT_BONE_RX.test(c), null, makeBoneClone);
        if (cranMeshes.length > 0 && mandMeshes.length > 0) {
          const allHead = new THREE.Group();
          const cG = new THREE.Group();
          const mG = new THREE.Group();
          cranMeshes.forEach((m) => cG.add(m));
          mandMeshes.forEach((m) => mG.add(m));
          allHead.add(cG, mG);
          allHead.rotation.y = Math.PI / 2; // Sagittal view: +X = Anterior (Face/Chin), +Z = Left Lateral!
          allHead.updateMatrixWorld(true);

          const headBox = new THREE.Box3().setFromObject(allHead);
          const mandBox = new THREE.Box3().setFromObject(mG);
          const headSize = new THREE.Vector3();
          headBox.getSize(headSize);
          const sc = 1.72 / Math.max(headSize.y, 0.001);

          // Exact TMJ Condyle hinge at posterior-superior Mandible!
          const tmjCenter = new THREE.Vector3(
            mandBox.min.x + (mandBox.max.x - mandBox.min.x) * 0.14,
            mandBox.max.y - (mandBox.max.y - mandBox.min.y) * 0.10,
            (mandBox.min.z + mandBox.max.z) * 0.5
          );
          const tmjTarget = new THREE.Vector3(-0.04, -0.06, 0.0);
          mandiblePivot.position.copy(tmjTarget);

          const cMount = new THREE.Group();
          cMount.rotation.y = Math.PI / 2;
          cranMeshes.forEach((m) => cMount.add(m));
          const cWrap = new THREE.Group();
          cWrap.add(cMount);
          cWrap.scale.setScalar(sc);
          cWrap.position.copy(tmjTarget).sub(tmjCenter.clone().multiplyScalar(sc));
          craniumHolder.add(cWrap);

          const mMount = new THREE.Group();
          mMount.rotation.y = Math.PI / 2;
          mandMeshes.forEach((m) => mMount.add(m));
          const mWrap = new THREE.Group();
          mWrap.add(mMount);
          mWrap.scale.setScalar(sc);
          mWrap.position.copy(tmjCenter.clone().multiplyScalar(-sc));
          mandiblePivot.add(mWrap);

          // Measure exact Zygomatic, Temporal Fossa, Angle & Coronoid anchors from real BONY Skull & Mandible!
          mandiblePivot.rotation.z = 0;
          jawGroup.updateMatrixWorld(true);
          const cFinal = new THREE.Box3().setFromObject(craniumHolder);
          const mFinal = new THREE.Box3().setFromObject(mandiblePivot);
          const latZ = Math.max(0.36, mFinal.max.z * 0.96);
          const cranLatZ = Math.max(cFinal.max.z * 0.96, latZ + 0.06);

          tmjDisc.position.set(tmjTarget.x + 0.02, tmjTarget.y + 0.02, latZ * 0.98);
          jawAnchors.zygAnt.set(tmjTarget.x + (mFinal.max.x - tmjTarget.x) * 0.44, tmjTarget.y + 0.06, latZ + 0.04);
          jawAnchors.zygPost.set(tmjTarget.x + (mFinal.max.x - tmjTarget.x) * 0.18, tmjTarget.y + 0.06, latZ + 0.02);
          jawAnchors.tempOrigAnt.set(tmjTarget.x + 0.24, cFinal.max.y - 0.34, cranLatZ);
          jawAnchors.tempOrigMid.set(tmjTarget.x - 0.06, cFinal.max.y - 0.28, cranLatZ + 0.02);
          jawAnchors.tempOrigPost.set(tmjTarget.x - 0.34, cFinal.max.y - 0.46, cranLatZ - 0.01);
          jawAnchors.pteryOrig.set(tmjTarget.x + 0.26, tmjTarget.y + 0.01, latZ * 0.86);

          jawAnchors.angleLoc.copy(mandiblePivot.worldToLocal(new THREE.Vector3(mFinal.min.x + (mFinal.max.x - mFinal.min.x) * 0.22, mFinal.min.y + 0.16, latZ + 0.03)));
          jawAnchors.coronoidLoc.copy(mandiblePivot.worldToLocal(new THREE.Vector3(tmjTarget.x + (mFinal.max.x - tmjTarget.x) * 0.30, tmjTarget.y - 0.01, latZ + 0.01)));
          jawAnchors.condyleLoc.copy(mandiblePivot.worldToLocal(new THREE.Vector3(tmjTarget.x + 0.02, tmjTarget.y - 0.02, latZ * 0.92)));
        }

        // --- 6. HIP FLEXION REAL Z-ANATOMY PELVIS + ARTICULATED FEMUR ---
        const pelvMeshes = extractBakedMeshes(scene, (_r, c) => PELVIS_RX.test(c) && !NOT_BONE_RX.test(c), null, makeBoneClone);
        const hipFemMeshes = extractBakedMeshes(scene, (_r, c) => /^Femur/i.test(c) && !NOT_BONE_RX.test(c), 'left', makeBoneClone);
        if (pelvMeshes.length > 0 && hipFemMeshes.length > 0) {
          const allHip = new THREE.Group();
          const pG = new THREE.Group();
          const fG = new THREE.Group();
          pelvMeshes.forEach((m) => pG.add(m));
          hipFemMeshes.forEach((m) => fG.add(m));
          allHip.add(pG, fG);
          allHip.rotation.y = Math.PI / 2; // Sagittal view: +X = Anterior (thigh flexes forward!), -X = Posterior (Gluteus!)
          allHip.updateMatrixWorld(true);

          const hipFullBox = new THREE.Box3().setFromObject(allHip);
          const femBox = new THREE.Box3().setFromObject(fG);
          const hipSize = new THREE.Vector3();
          hipFullBox.getSize(hipSize);
          const sc = 2.35 / Math.max(hipSize.y, 0.001);

          // Exact Acetabular Hip Joint center at top femoral head!
          const hipJoint = new THREE.Vector3(
            (femBox.min.x + femBox.max.x) * 0.5,
            femBox.max.y - (femBox.max.y - femBox.min.y) * 0.055,
            (femBox.min.z + femBox.max.z) * 0.5
          );
          const hipTarget = new THREE.Vector3(0.0, 0.14, 0.0);
          femurPivot.position.copy(hipTarget);

          const pMount = new THREE.Group();
          pMount.rotation.y = Math.PI / 2;
          pelvMeshes.forEach((m) => pMount.add(m));
          const pWrap = new THREE.Group();
          pWrap.add(pMount);
          pWrap.scale.setScalar(sc);
          pWrap.position.copy(hipTarget).sub(hipJoint.clone().multiplyScalar(sc));
          pelvisHolder.add(pWrap);

          const fMount = new THREE.Group();
          fMount.rotation.y = Math.PI / 2;
          hipFemMeshes.forEach((m) => fMount.add(m));
          const fWrap = new THREE.Group();
          fWrap.add(fMount);
          fWrap.scale.setScalar(sc);
          fWrap.position.copy(hipJoint.clone().multiplyScalar(-sc));
          femurPivot.add(fWrap);

          femurPivot.rotation.z = 0;
          hipGroup.updateMatrixWorld(true);
          const pFinal = new THREE.Box3().setFromObject(pelvisHolder);
          const fFinal = new THREE.Box3().setFromObject(femurPivot);
          const pelvLatZ = Math.max(pFinal.max.z, fFinal.max.z);

          hipAnchors.psoasOrig.set(0.04, pFinal.max.y - 0.05, pelvLatZ * 0.52);
          hipAnchors.iliacusOrig.set(0.14, pFinal.max.y - 0.28, pelvLatZ * 0.78);
          hipAnchors.gMaxOrig.set(pFinal.min.x - 0.02, pFinal.max.y - 0.24, pelvLatZ * 0.78);
          hipAnchors.gMedOrig.set(-0.08, pFinal.max.y - 0.18, pelvLatZ * 1.02);

          hipAnchors.lesserTrochLoc.copy(femurPivot.worldToLocal(new THREE.Vector3(0.09, hipTarget.y - 0.26, pelvLatZ * 0.76)));
          hipAnchors.glutTubLoc.copy(femurPivot.worldToLocal(new THREE.Vector3(-0.12, hipTarget.y - 0.44, pelvLatZ * 0.88)));
          hipAnchors.greaterTrochLoc.copy(femurPivot.worldToLocal(new THREE.Vector3(-0.06, hipTarget.y - 0.08, pelvLatZ * 1.08)));
        }

        loadRing.visible = false;
        state.zLoaded = true;
        applyMotion(state.flexionDeg);
      })
      .catch(() => {
        loadRing.visible = false;
      });

    // Stream REAL NIH CT Lungs & Trachea for Breathing Region!
    loadNihAlignedOrgan({
      url: NIH_ORGANS.lung.url,
      tr: null,
      dim: NIH_ORGANS.lung.dim,
      name: 'Lungs — Real NIH Visible Human CT',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xe6889d,
          map: textures.lung,
          roughness: 0.44,
          clearcoat: 0.12,
          transparent: true,
          opacity: 0.88,
        }),
    })
      .then((lungModel) => {
        lungModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(lungModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        const sc = 1.24 / Math.max(size.y, 0.001);
        lungModel.scale.multiplyScalar(sc);
        lungModel.updateMatrixWorld(true);
        const postBox = new THREE.Box3().setFromObject(lungModel);
        const postCenter = new THREE.Vector3();
        postBox.getCenter(postCenter);
        lungModel.position.sub(postCenter);
        lungModel.position.y += 0.30;
        lungModel.position.z -= 0.02;
        lungContainer.add(lungModel);
      })
      .catch(() => {});

    loadNihAlignedOrgan({
      url: NIH_ORGANS.trachea.url,
      tr: null,
      dim: NIH_ORGANS.trachea.dim,
      name: 'Trachea & Main Bronchi — Real NIH CT',
      materialFn: () =>
        new THREE.MeshStandardMaterial({
          color: 0xdbeafe,
          roughness: 0.36,
          metalness: 0.04,
        }),
    })
      .then((trachModel) => {
        trachModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(trachModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        const sc = 0.72 / Math.max(size.y, 0.001);
        trachModel.scale.multiplyScalar(sc);
        trachModel.updateMatrixWorld(true);
        const postBox = new THREE.Box3().setFromObject(trachModel);
        const postCenter = new THREE.Vector3();
        postBox.getCenter(postCenter);
        trachModel.position.sub(postCenter);
        trachModel.position.y += 0.84;
        trachModel.position.z -= 0.01;
        tracheaHolder.add(trachModel);
      })
      .catch(() => {});
  };

  // === DYNAMIC BIOMECHANICAL ARTICULATION ===
  const applyMotion = (valDeg) => {
    const ratio = THREE.MathUtils.clamp((valDeg - 5) / 127, 0, 1);

    if (state.region === 'arm') {
      // Anatomical 0° (straight down) -> +128° (full elbow flexion forward toward +X!)
      forearmPivot.rotation.z = THREE.MathUtils.degToRad(valDeg);
      forearmPivot.updateMatrixWorld(true);

      const bIns = armAnchors.bInsLoc.clone().applyMatrix4(forearmPivot.matrixWorld);
      const brachIns = armAnchors.brachInsLoc.clone().applyMatrix4(forearmPivot.matrixWorld);
      const tIns = armAnchors.tInsLoc.clone().applyMatrix4(forearmPivot.matrixWorld);

      // Biceps contracts (shortens & bulges radially!) during flexion
      const bBulge = 0.84 + ratio * 0.44;
      const bMidL = armAnchors.bOriginL.clone().lerp(bIns, 0.52).add(new THREE.Vector3(0.08 + ratio * 0.06, 0, -0.025));
      const bMidS = armAnchors.bOriginS.clone().lerp(bIns, 0.52).add(new THREE.Vector3(0.08 + ratio * 0.06, 0, 0.025));
      const bProxEnd = armAnchors.bOriginL.clone().lerp(bMidL, 0.42);
      const bDistStart = bMidL.clone().lerp(bIns, 0.58);

      spanBetween(bicProxTendon, armAnchors.bOriginL, bProxEnd, 1.0, 1, 1);
      spanBetween(bicLong, bProxEnd, bDistStart, 1.0, bBulge, bBulge);
      spanBetween(bicShort, armAnchors.bOriginS.clone().lerp(bMidS, 0.35), bDistStart.clone().setZ(0.02), 1.0, bBulge * 0.94, bBulge * 0.94);
      spanBetween(bicDistTendon, bDistStart, bIns, 1.0, 1, 1);
      spanBetween(brachialis, armAnchors.brachOrig, brachIns, 1.0, 0.85 + ratio * 0.32, 0.9 + ratio * 0.25);

      // Triceps stretches during flexion & contracts during extension!
      const tBulge = 1.24 - ratio * 0.38;
      const tDistStart = armAnchors.tOriginL.clone().lerp(tIns, 0.72).add(new THREE.Vector3(-0.075, 0, 0));
      spanBetween(triLong, armAnchors.tOriginL, tDistStart, 1.0, tBulge, tBulge);
      spanBetween(triLat, armAnchors.tOriginLat, tDistStart.clone().setZ(-0.03), 1.0, tBulge * 0.9, tBulge * 0.9);
      spanBetween(triDistTendon, tDistStart, tIns, 1.0, 1, 1);
    } else if (state.region === 'knee') {
      // 0° (straight extended) -> -112° (natural backward flexion toward Hamstrings!)
      lowerLegPivot.rotation.z = -ratio * 1.85;
      lowerLegPivot.updateMatrixWorld(true);

      const tibTub = kneeAnchors.tibTubLoc.clone().applyMatrix4(lowerLegPivot.matrixWorld);
      const hamIns = kneeAnchors.hamInsLoc.clone().applyMatrix4(lowerLegPivot.matrixWorld);

      // Real Z-Anatomy Patella glides smoothly slightly inferior & posterior in the femoral trochlea
      const patShiftX = -ratio * 0.035;
      const patShiftY = -ratio * 0.075;
      kneePatellaHolder.position.set(patShiftX, patShiftY, 0);
      const patCenter = kneeAnchors.patBase.clone().add(new THREE.Vector3(patShiftX, patShiftY, 0));

      const qBulge = 1.22 - ratio * 0.32;
      const qEnd = kneeAnchors.qOrig.clone().lerp(patCenter, 0.78).add(new THREE.Vector3(0.05, 0, 0));
      spanBetween(rectusFem, kneeAnchors.qOrig, qEnd, 1.0, qBulge, qBulge);
      spanBetween(vastusLat, kneeAnchors.qOrigLat, qEnd.clone().setZ(-0.05), 1.0, qBulge * 0.92, qBulge * 0.92);
      spanBetween(quadTendon, qEnd, patCenter, 1.0, 1, 1);
      spanBetween(patellarLig, patCenter, tibTub, 1.0, 1, 1);

      const hBulge = 0.85 + ratio * 0.42;
      const hEnd = kneeAnchors.hOrig.clone().lerp(hamIns, 0.72).add(new THREE.Vector3(-0.05, 0, 0));
      spanBetween(bicepsFem, kneeAnchors.hOrig, hEnd, 1.0, hBulge, hBulge);
      spanBetween(semitend, kneeAnchors.hOrigMed, hEnd.clone().setZ(0.035), 1.0, hBulge * 0.92, hBulge * 0.92);
      spanBetween(hamTendon, hEnd, hamIns, 1.0, 1, 1);
    } else if (state.region === 'ankle') {
      // 5-Phase Gait Cycle + Heel-Raise (32°) OR Positive Thompson Test (Achilles Rupture: foot fails to plantarflex!)
      const isRupt = state.achillesRupture;
      const ankleDeg = isRupt ? Math.round(6 - ratio * 4) : Math.round(12 - ratio * 44);
      footPivot.rotation.z = THREE.MathUtils.degToRad(ankleDeg);
      footPivot.updateMatrixWorld(true);
      ankleGroup.updateMatrixWorld(true);

      const heelWorld = ankleGroup.worldToLocal(footPivot.localToWorld(ankleAnchors.heelLoc.clone()));
      const midFootWorld = ankleGroup.worldToLocal(footPivot.localToWorld(ankleAnchors.midfootLoc.clone()));

      // Tissue Layer Cutaway ('all' | 'deep' | 'skeleton')
      const lay = state.achillesLayer || 'all';
      gastrocMed.visible = lay === 'all';
      gastrocLat.visible = lay === 'all';
      soleus.visible = lay === 'all' || lay === 'deep';
      tibAnt.visible = lay === 'all';
      tibAntTendon.visible = lay === 'all' || lay === 'deep';
      achilles.visible = lay !== 'skeleton';
      plantarFascia.visible = lay !== 'skeleton';

      const plantarStrain = THREE.MathUtils.clamp((ratio - 0.25) / 0.75, 0, 1);
      const cBulge = 0.84 + plantarStrain * (isRupt ? 0.68 : 0.56);
      const achTop = ankleAnchors.gOrigM
        .clone()
        .lerp(heelWorld, isRupt ? 0.44 : 0.52)
        .add(new THREE.Vector3(-0.072, (isRupt ? 0.14 : 0.05) * plantarStrain + (isRupt ? 0.08 : 0), 0));
      spanBetween(gastrocMed, ankleAnchors.gOrigM, achTop.clone().setZ(0.03), 1.0, cBulge, cBulge);
      spanBetween(gastrocLat, ankleAnchors.gOrigL, achTop.clone().setZ(-0.035), 1.0, cBulge * 0.94, cBulge * 0.94);
      spanBetween(soleus, ankleAnchors.sOrig, achTop.clone().add(new THREE.Vector3(0.03, -0.14, 0)), 1.0, cBulge * 0.92, cBulge * 0.92);

      if (isRupt && lay !== 'skeleton') {
        const proxEnd = achTop.clone().lerp(heelWorld, 0.34);
        const distStart = achTop.clone().lerp(heelWorld, 0.64);
        spanBetween(achilles, achTop, proxEnd, 1.0, 1.06, 1.06);
        spanBetween(achillesDistStump, distStart, heelWorld, 1.0, 1.0, 1.0);
        achillesDistStump.visible = true;
        achillesRuptureMarker.visible = true;
        achillesRuptureMarker.position.copy(proxEnd.clone().lerp(distStart, 0.5));
        achillesMat.emissive.setHex(0xef4444);
        achillesMat.emissiveIntensity = 0.55;
      } else {
        achillesDistStump.visible = false;
        achillesRuptureMarker.visible = false;
        spanBetween(achilles, achTop, heelWorld, 1.0, 1 + plantarStrain * 0.10, 1 + plantarStrain * 0.10);
        achillesMat.emissive.setHex(0xd97706);
        achillesMat.emissiveIntensity = 0.06 + plantarStrain * 0.78;
      }

      calfMat.emissive.setHex(plantarStrain > 0.45 ? 0x991b1b : 0x000000);
      calfMat.emissiveIntensity = plantarStrain * 0.42;

      const windlassStrain = isRupt ? 0.05 : THREE.MathUtils.clamp((ratio - 0.45) / 0.55, 0, 1);
      fasciaMat.emissive.setHex(windlassStrain > 0.15 ? 0xf59e0b : 0x92400e);
      fasciaMat.emissiveIntensity = 0.10 + windlassStrain * 1.15;
      plantarFascia.scale.set(1.0, 0.65 + windlassStrain * 0.22, 1.65 + windlassStrain * 0.30);

      const taBulge = 1.22 - ratio * 0.34;
      const taEnd = ankleAnchors.taOrig.clone().lerp(midFootWorld, 0.65).add(new THREE.Vector3(0.03, 0, 0));
      spanBetween(tibAnt, ankleAnchors.taOrig, taEnd, 1.0, taBulge, taBulge);
      spanBetween(tibAntTendon, taEnd, midFootWorld, 1.0, 1, 1);
    } else if (state.region === 'breathing') {
      // Inhalation: Diaphragm flattens downward, Real Z-Anatomy Ribs lift outward, Real NIH Lungs inflate!
      diaphGroup.position.y = -0.22 - ratio * 0.20;
      diaphGroup.scale.y = 1.0 - ratio * 0.40;
      ribContainer.scale.set(1 + ratio * 0.075, 1 + ratio * 0.035, 1 + ratio * 0.095);
      lungContainer.scale.set(1 + ratio * 0.11, 1 + ratio * 0.09, 1 + ratio * 0.12);
    } else if (state.region === 'jaw') {
      // Chewing / TMJ Mastication: ratio 0 = Clenched Bite (0°) -> ratio 1 = Wide Open (-34° + forward condyle glide!)
      const openRad = THREE.MathUtils.degToRad(-ratio * 34);
      mandiblePivot.rotation.z = openRad;
      mandiblePivot.updateMatrixWorld(true);
      jawGroup.updateMatrixWorld(true);

      const angleW = jawGroup.worldToLocal(mandiblePivot.localToWorld(jawAnchors.angleLoc.clone()));
      const coroW = jawGroup.worldToLocal(mandiblePivot.localToWorld(jawAnchors.coronoidLoc.clone()));
      const condW = jawGroup.worldToLocal(mandiblePivot.localToWorld(jawAnchors.condyleLoc.clone()));

      const biteStrain = 1.0 - ratio; // Masseter & Temporalis bulge + glow crimson on BITE CLOSURE!
      const openStrain = ratio;       // Lateral Pterygoid bulges + glows amber on JAW OPENING!
      const mBulge = 0.85 + biteStrain * 0.48;
      spanBetween(masseterSup, jawAnchors.zygAnt, angleW, 1.0, mBulge, mBulge * 0.62);
      spanBetween(masseterDeep, jawAnchors.zygPost, angleW.clone().add(new THREE.Vector3(-0.04, 0.08, -0.02)), 1.0, mBulge * 0.85, mBulge * 0.55);
      spanBetween(tempAnt, jawAnchors.tempOrigAnt, coroW, 1.0, mBulge * 0.9, mBulge * 0.42);
      spanBetween(tempMid, jawAnchors.tempOrigMid, coroW, 1.0, mBulge * 0.95, mBulge * 0.42);
      spanBetween(tempPost, jawAnchors.tempOrigPost, coroW, 1.0, mBulge * 0.85, mBulge * 0.38);
      spanBetween(latPterygoid, jawAnchors.pteryOrig, condW, 1.0, 0.82 + openStrain * 0.52, 0.82 + openStrain * 0.42);

      masseterMat.emissive.setHex(biteStrain > 0.45 ? 0x991b1b : 0x000000);
      masseterMat.emissiveIntensity = biteStrain * 0.48;
      tempMat.emissive.setHex(biteStrain > 0.45 ? 0x991b1b : 0x000000);
      tempMat.emissiveIntensity = biteStrain * 0.42;
      pteryMat.emissive.setHex(openStrain > 0.35 ? 0xf59e0b : 0x000000);
      pteryMat.emissiveIntensity = openStrain * 0.72;
    } else if (state.region === 'hip') {
      // Hip Flexion: ratio 0 = Standing Neutral (0°) -> ratio 1 = Deep Hip Flexion (+105° forward toward +X!)
      femurPivot.rotation.z = THREE.MathUtils.degToRad(ratio * 105);
      femurPivot.updateMatrixWorld(true);
      hipGroup.updateMatrixWorld(true);

      const lessW = hipGroup.worldToLocal(femurPivot.localToWorld(hipAnchors.lesserTrochLoc.clone()));
      const gTubW = hipGroup.worldToLocal(femurPivot.localToWorld(hipAnchors.glutTubLoc.clone()));
      const gTrochW = hipGroup.worldToLocal(femurPivot.localToWorld(hipAnchors.greaterTrochLoc.clone()));

      const flexStrain = ratio;
      const extStrain = 1.0 - ratio;
      const pBulge = 0.82 + flexStrain * 0.54;
      const gBulge = 0.82 + extStrain * 0.46;
      spanBetween(psoasMajor, hipAnchors.psoasOrig, lessW, 1.0, pBulge, pBulge * 0.85);
      spanBetween(iliacus, hipAnchors.iliacusOrig, lessW, 1.0, pBulge * 0.92, pBulge * 0.75);
      spanBetween(glutMax, hipAnchors.gMaxOrig, gTubW, 1.0, gBulge, gBulge * 0.72);
      spanBetween(glutMed, hipAnchors.gMedOrig, gTrochW, 1.0, 1.0 + Math.sin(ratio * Math.PI) * 0.22, 0.78);

      psoasMat.emissive.setHex(flexStrain > 0.35 ? 0xb91c1c : 0x000000);
      psoasMat.emissiveIntensity = flexStrain * 0.52;
      glutMaxMat.emissive.setHex(extStrain > 0.45 ? 0x7f1d1d : 0x000000);
      glutMaxMat.emissiveIntensity = extStrain * 0.42;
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
      jawGroup.visible = state.region === 'jaw';
      hipGroup.visible = state.region === 'hip';
    }
    if (typeof params.flexionDeg === 'number') {
      state.flexionDeg = params.flexionDeg;
    }
    if (typeof params.autoAnimate === 'boolean') state.autoAnimate = params.autoAnimate;
    if (params.achillesLayer) state.achillesLayer = params.achillesLayer;
    if (typeof params.achillesRupture === 'boolean') state.achillesRupture = params.achillesRupture;
    if (params.gaitMode) {
      state.gaitMode = params.gaitMode;
      const gaitMap = {
        heel_strike: 12,
        flat_foot: 40,
        push_off: 92,
        toe_off: 118,
        heel_raise: 132,
        swing: 20,
      };
      if (state.gaitMode === 'cycle') {
        state.autoAnimate = true;
      } else if (gaitMap[state.gaitMode] !== undefined) {
        state.autoAnimate = false;
        state.flexionDeg = gaitMap[state.gaitMode];
      }
    }
    applyMotion(state.flexionDeg);
  };

  const update = (time, dt) => {
    if (root.visible && !loadStarted) {
      ensureModelsLoaded();
    }
    if (loadRing.visible) {
      loadRing.rotation.z = time * 2.4;
    }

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
    const ratio = THREE.MathUtils.clamp((r - 5) / 127, 0, 1);
    if (state.region === 'arm') return { flexionDeg: r, bicepsState: r > 65 ? 'Biceps Contracting (Flexion)' : 'Triceps Contracting (Extension)' };
    if (state.region === 'knee') return { flexionDeg: r, bicepsState: r > 65 ? 'Hamstrings Flexing Knee' : 'Quadriceps Extending Knee' };
    if (state.region === 'ankle') {
      const isRupt = state.achillesRupture;
      const ankleDeg = isRupt ? Math.round(6 - ratio * 4) : Math.round(12 - ratio * 44);
      const achillesLoadPct = isRupt ? 0 : Math.round(12 + THREE.MathUtils.clamp((ratio - 0.2) / 0.8, 0, 1) * 88);
      const windlassPct = isRupt ? 4 : Math.round(THREE.MathUtils.clamp((ratio - 0.42) / 0.58, 0, 1) * 100);
      const gaitPhaseLabel = isRupt
        ? 'POSITIVE THOMPSON TEST (NO PLANTARFLEXION!)'
        : ratio < 0.16 ? 'Heel Strike (Dorsiflex)' :
        ratio < 0.40 ? 'Whole Foot (Midstance)' :
        ratio < 0.68 ? 'Ball Push-Off (Heel Rise)' :
        ratio < 0.88 ? 'Toe-Off (Windlass Active!)' :
        'Full Heel-Raise (32° Peak)';
      return {
        flexionDeg: r,
        gaitRatio: ratio,
        ankleDeg,
        achillesLoadPct,
        windlassPct,
        achillesRupture: isRupt,
        gaitPhaseLabel,
        bicepsState: isRupt
          ? `RUPTURE (+Thompson) · Calf Squeezes, Foot Limp (${ankleDeg}°)`
          : `${ankleDeg >= 0 ? '+' : ''}${ankleDeg}° · ${gaitPhaseLabel} · Load ${achillesLoadPct}%`,
      };
    }
    if (state.region === 'jaw') {
      const openDeg = Math.round(ratio * 34);
      return {
        flexionDeg: r,
        bicepsState: ratio < 0.45 ? `Bite Closure (${openDeg}° · Masseter & Temporalis)` : `Jaw Opening (${openDeg}° · Lateral Pterygoid)`,
      };
    }
    if (state.region === 'hip') {
      const hipDeg = Math.round(ratio * 105);
      return {
        flexionDeg: r,
        bicepsState: ratio > 0.45 ? `Hip Flexion (${hipDeg}° · Iliopsoas Contracting)` : `Hip Extension (${hipDeg}° · Gluteus Maximus)`,
      };
    }
    return { flexionDeg: r, bicepsState: r > 65 ? 'Inhaling (Diaphragm Flattens)' : 'Exhaling (Diaphragm Relaxes)' };
  };

  const getCameraForRegion = (reg) => {
    if (reg === 'jaw') return { pos: [0.48, 0.14, 3.85], target: [0.14, 0.02, 0] };
    if (reg === 'hip') return { pos: [-0.35, 0.22, 5.15], target: [0.36, -0.10, 0] };
    if (reg === 'breathing') return { pos: [0.35, 0.20, 4.45], target: [0.04, 0.16, 0] };
    if (reg === 'ankle') return { pos: [0.42, -0.05, 4.55], target: [0.06, -0.06, 0] };
    if (reg === 'knee') return { pos: [0.48, 0.02, 4.95], target: [0.04, -0.04, 0] };
    return { pos: [0.48, 0.08, 4.65], target: [0.08, -0.02, 0] };
  };

  return {
    root,
    update,
    setParams,
    getTelemetry,
    getCameraForRegion,
    get defaultCamera() {
      return getCameraForRegion(state.region);
    },
  };
}
