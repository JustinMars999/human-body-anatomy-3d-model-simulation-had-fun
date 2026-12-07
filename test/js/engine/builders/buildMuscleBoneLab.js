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
    region: 'arm', // 'arm' | 'knee' | 'ankle' | 'breathing'
    flexionDeg: 50,
    autoAnimate: true,
    showVectors: true,
    animTime: 0,
    zLoaded: false,
    gaitMode: 'cycle',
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
  tibAnt.userData.anatomyLabel = 'Tibialis Anterior (Ankle Dorsiflexor — Deep Fibular Nerve)';
  tibAntTendon.userData.anatomyLabel = 'Tibialis Anterior Tendon';

  ankleGroup.add(gastrocMed, gastrocLat, soleus, achilles, tibAnt, tibAntTendon);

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
      // 5-Phase Gait Cycle + Heel-Raise (32°): ratio 0 = Dorsiflexion (+12° Heel Strike/Swing) -> ratio 1 = Plantarflexion (-32° Heel-Raise / Toe-Off)!
      const ankleDeg = Math.round(12 - ratio * 44); // +12° dorsiflexion -> -32° plantarflexion
      footPivot.rotation.z = THREE.MathUtils.degToRad(ankleDeg);
      footPivot.updateMatrixWorld(true);
      ankleGroup.updateMatrixWorld(true);

      const heelWorld = ankleGroup.worldToLocal(footPivot.localToWorld(ankleAnchors.heelLoc.clone()));
      const midFootWorld = ankleGroup.worldToLocal(footPivot.localToWorld(ankleAnchors.midfootLoc.clone()));

      // Gastrocnemius & Soleus visibly shorten & swell (bulge) as Achilles pulls the Calcaneus heel upward!
      const plantarStrain = THREE.MathUtils.clamp((ratio - 0.25) / 0.75, 0, 1);
      const cBulge = 0.84 + plantarStrain * 0.56;
      const achTop = ankleAnchors.gOrigM.clone().lerp(heelWorld, 0.52).add(new THREE.Vector3(-0.072, 0.05 * plantarStrain, 0));
      spanBetween(gastrocMed, ankleAnchors.gOrigM, achTop.clone().setZ(0.03), 1.0, cBulge, cBulge);
      spanBetween(gastrocLat, ankleAnchors.gOrigL, achTop.clone().setZ(-0.035), 1.0, cBulge * 0.94, cBulge * 0.94);
      spanBetween(soleus, ankleAnchors.sOrig, achTop.clone().add(new THREE.Vector3(0.03, -0.14, 0)), 1.0, cBulge * 0.92, cBulge * 0.92);
      spanBetween(achilles, achTop, heelWorld, 1.0, 1 + plantarStrain * 0.10, 1 + plantarStrain * 0.10);

      // Live Achilles Tendon Load glow + Plantar Fascia Windlass illumination during Push-Off / Toe-Off / Heel-Raise!
      achillesMat.emissiveIntensity = 0.06 + plantarStrain * 0.78;
      calfMat.emissive.setHex(plantarStrain > 0.45 ? 0x991b1b : 0x000000);
      calfMat.emissiveIntensity = plantarStrain * 0.42;

      const windlassStrain = THREE.MathUtils.clamp((ratio - 0.45) / 0.55, 0, 1);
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
      const ankleDeg = Math.round(12 - ratio * 44);
      const achillesLoadPct = Math.round(12 + THREE.MathUtils.clamp((ratio - 0.2) / 0.8, 0, 1) * 88);
      const windlassPct = Math.round(THREE.MathUtils.clamp((ratio - 0.42) / 0.58, 0, 1) * 100);
      const gaitPhaseLabel =
        ratio < 0.16 ? 'Heel Strike (Dorsiflex)' :
        ratio < 0.40 ? 'Whole Foot (Midstance)' :
        ratio < 0.68 ? 'Ball Push-Off (Heel Rise)' :
        ratio < 0.88 ? 'Toe-Off (Windlass Active!)' :
        'Full Heel-Raise (32° Peak)';
      return {
        flexionDeg: r,
        ankleDeg,
        achillesLoadPct,
        windlassPct,
        gaitPhaseLabel,
        bicepsState: `${ankleDeg >= 0 ? '+' : ''}${ankleDeg}° · ${gaitPhaseLabel} · Load ${achillesLoadPct}%`,
      };
    }
    return { flexionDeg: r, bicepsState: r > 65 ? 'Inhaling (Diaphragm Flattens)' : 'Exhaling (Diaphragm Relaxes)' };
  };

  const getCameraForRegion = (reg) => {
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
