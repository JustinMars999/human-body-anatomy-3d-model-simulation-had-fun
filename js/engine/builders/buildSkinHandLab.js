import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';
import { makePinLabel } from '../labels.js';
import { loadNihAlignedOrgan, loadZAnatomyBody, buildZAnatomySubset } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

/**
 * Regional & Microscopic Anatomy Lab with Clickable 3D Labels + Functions:
 *  1) 'skin_histology' - 3D Skin Cross-Section (every layer & appendage labeled in 3D!)
 *  2) 'hand_wrist'     - Palmar Surgical Hand & Carpal Tunnel Release (every nerve/muscle/tendon labeled!)
 *  3) 'leg_knee'       - Surgical Leg, Knee & Foot Anatomy (Femur, Patella, Tibia/Fibula, Ligaments, Nerves, Arteries!)
 */
export function buildSkinHandLab(onLabelSelect = null) {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'SkinHandLabRoot';

  const state = {
    subMode: 'skin_histology', // 'skin_histology' | 'hand_wrist' | 'leg_knee' | 'female_repro' | 'male_repro' | 'eye_3d' | 'ear_3d' | 'nose_mouth_3d'
    carpalReleased: false,
    maleCircumcised: false,
    skinTemp: 'hot', // 'hot' (sweating!) | 'normal' | 'cold' (goosebumps!)
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  const muscleMat = new THREE.MeshStandardMaterial({ color: 0xc23b3b, map: textures.muscle, roughness: 0.42 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xf1eadb, map: textures.bone, roughness: 0.45 });
  const tendonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });
  const artMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.3 });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });
  const nerveMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x422006, roughness: 0.3 });

  // =========================================================================
  // SUB-MODE 1: 3D SKIN HISTOLOGY CROSS-SECTION BLOCK (FULLY LABELED!)
  // =========================================================================
  const skinGroup = new THREE.Group();
  root.add(skinGroup);

  const W = 2.0, D = 1.55;
  const epidermis = new THREE.Mesh(new THREE.BoxGeometry(W, 0.22, D), new THREE.MeshStandardMaterial({ color: 0xf4cfb5, roughness: 0.52 }));
  epidermis.position.set(0, 0.85, 0);

  const dermis = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.995, 1.05, D * 0.995),
    new THREE.MeshPhysicalMaterial({ color: 0xe68a8a, roughness: 0.45, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
  );
  dermis.position.set(0, 0.22, 0);

  const hypoBase = new THREE.Mesh(new THREE.BoxGeometry(W, 0.36, D), new THREE.MeshStandardMaterial({ color: 0xdfa777, roughness: 0.6 }));
  hypoBase.position.set(0, -0.48, 0);
  skinGroup.add(epidermis, dermis, hypoBase);

  const fatMat = new THREE.MeshStandardMaterial({ color: 0xf6d56f, roughness: 0.42 });
  for (let x = -0.82; x <= 0.82; x += 0.27) {
    for (let z = -0.6; z <= 0.6; z += 0.27) {
      const lob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), fatMat);
      lob.position.set(x, -0.42 + (Math.sin(x * 5 + z * 5) * 0.05), z);
      skinGroup.add(lob);
    }
  }

  const hairMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.5 });
  const follMat = new THREE.MeshStandardMaterial({ color: 0xf7e1d3, roughness: 0.45 });
  const glandMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.38 });

  const hairPivots = [];
  const arrectorMuscles = [];
  [[-0.55, 0.15, -0.18], [0.52, -0.15, -0.05]].forEach(([hx, hz, tilt]) => {
    const hPivot = new THREE.Group();
    hPivot.position.set(hx, 0.15, hz);
    hPivot.userData.baseTilt = tilt;
    skinGroup.add(hPivot);
    hairPivots.push(hPivot);

    const foll = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.92, 8, 14), follMat);
    foll.rotation.z = tilt;
    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-tilt * 0.5, -0.4, 0),
      new THREE.Vector3(0, 0.77, 0),
      new THREE.Vector3(0.26, 1.33, 0.06),
      new THREE.Vector3(0.52, 1.57, 0.1),
    ]);
    const hair = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 22, 0.032, 8, false), hairMat);
    const arrector = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.52, 6, 10), muscleMat);
    arrector.position.set(0.26, 0.27, 0.04);
    arrector.rotation.z = -0.78;
    arrectorMuscles.push(arrector);

    for (let s = 0; s < 4; s++) {
      const ac = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), glandMat);
      ac.position.set(-0.13 + (s % 2) * 0.06, 0.33 - Math.floor(s / 2) * 0.09, 0.05);
      hPivot.add(ac);
    }
    hPivot.add(foll, hair, arrector);
  });

  // =========================================================================
  // ECCRINE SWEAT GLAND (Tightly Coiled Gland Knot in Dermis -> Wavy Duct -> Surface Sweat Pore!)
  // + APOCRINE SWEAT GLAND (Coiled Knot draining into Hair Follicle — matching textbook plate!)
  // =========================================================================
  const eccrineCoilMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.34, transparent: true, opacity: 0.72 });
  const apocrineCoilMat = new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.36 });

  // 1. Tightly Coiled Eccrine Secretory Gland Knot deep in the Dermis!
  const eccCoilPts = [];
  for (let i = 0; i <= 42; i++) {
    const t = i / 42;
    const ang = t * Math.PI * 6.5;
    const r = 0.13 * Math.sin(t * Math.PI) + 0.04;
    eccCoilPts.push(new THREE.Vector3(
      0.16 + Math.cos(ang) * r,
      -0.22 + t * 0.24 + Math.sin(ang * 2) * 0.025,
      0.34 + Math.sin(ang) * r * 0.75
    ));
  }
  const eccCoilMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(eccCoilPts), 64, 0.026, 8, false),
    eccrineCoilMat
  );
  skinGroup.add(eccCoilMesh);

  // 2. Wavy Translucent Eccrine Excretory Duct rising from the Coiled Gland up to the Surface Sweat Pore!
  const ductCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, -0.02, 0.35),
    new THREE.Vector3(0.24, 0.22, 0.37),
    new THREE.Vector3(0.17, 0.48, 0.35),
    new THREE.Vector3(0.24, 0.74, 0.36),
    new THREE.Vector3(0.22, 0.97, 0.34),
  ]);
  skinGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(ductCurve, 32, 0.036, 10, false),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.44, depthWrite: false })
    )
  );

  // 3. Coiled Apocrine Sweat Gland deep on the right emptying directly into the Hair Follicle!
  const apoCoilPts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const ang = t * Math.PI * 5.5;
    const r = 0.12 * Math.sin(t * Math.PI) + 0.035;
    apoCoilPts.push(new THREE.Vector3(
      0.74 + Math.cos(ang) * r,
      -0.28 + t * 0.28,
      -0.06 + Math.sin(ang) * r * 0.7
    ));
  }
  const apoDuctCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.74, 0.0, -0.06),
    new THREE.Vector3(0.72, 0.32, -0.08),
    new THREE.Vector3(0.56, 0.56, -0.14), // drains straight into right hair follicle!
  ]);
  skinGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(apoCoilPts), 54, 0.025, 8, false), apocrineCoilMat),
    new THREE.Mesh(new THREE.TubeGeometry(apoDuctCurve, 22, 0.022, 8, false), apocrineCoilMat)
  );

  // Glossy Sweat Pore & Surface Pool Ring on Epidermis
  const poreRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.056, 0.015, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0x0284c7 })
  );
  poreRim.rotation.x = Math.PI / 2;
  poreRim.position.set(0.22, 0.966, 0.34);
  const surfaceSweatPool = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, transparent: true, opacity: 0.52 })
  );
  surfaceSweatPool.rotation.x = -Math.PI / 2;
  surfaceSweatPool.position.set(0.22, 0.968, 0.34);
  skinGroup.add(poreRim, surfaceSweatPool);

  // Sweat Droplets secreted FROM the coiled Eccrine gland & rising smoothly up INSIDE the duct to the pore!
  const sweatMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.45, roughness: 0.12 });
  const sweatDrops = [];
  for (let i = 0; i < 6; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), sweatMat);
    skinGroup.add(drop);
    sweatDrops.push({ mesh: drop, phase: i / 6 });
  }

  // Realistic Surface Sweat Beads spreading out across the Epidermis from the pore (plus gentle cooling shimmer!)
  const vaporDrops = [];
  const vaporMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.08, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 8; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), vaporMat.clone());
    bead.scale.set(1.15, 0.55, 1.15); // flattened glossy water droplet resting ON the skin surface!
    skinGroup.add(bead);
    vaporDrops.push({
      mesh: bead,
      phase: i / 8,
      angle: (i / 8) * Math.PI * 2,
      spread: 0.14 + (i % 3) * 0.11,
    });
  }

  // Pacinian Corpuscle
  const pac = new THREE.Group();
  [0.14, 0.1, 0.06].forEach((r) => pac.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 22), new THREE.MeshStandardMaterial({ color: 0xfde047 }))));
  pac.position.set(-0.04, -0.16, 0.48);
  skinGroup.add(pac);

  // Vessels (Scale smoothly for Vasodilation when Hot vs. Vasoconstriction when Cold!) & Nerve
  const skinArtMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.85, -0.4, 0.56), new THREE.Vector3(0.02, 0.48, 0.48), new THREE.Vector3(0.65, -0.38, 0.58)]), 28, 0.028, 8, false),
    artMat
  );
  const skinVeinMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.78, -0.46, 0.62), new THREE.Vector3(0.1, 0.44, 0.52), new THREE.Vector3(0.72, -0.44, 0.64)]), 28, 0.028, 8, false),
    veinMat
  );
  skinGroup.add(
    skinArtMesh,
    skinVeinMesh,
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.4, -0.58, 0.48), new THREE.Vector3(-0.04, -0.16, 0.48), new THREE.Vector3(0.0, 0.55, 0.25)]), 22, 0.018, 8, false), nerveMat)
  );

  // Clickable 3D Labels for EVERY Skin Structure!
  addPin(skinGroup, 'Hair Shaft', [-0.25, 1.55, 0.2], '#78350f', 'Keratinized protein filament emerging from hair follicle; provides thermal insulation and light touch sensation.');
  addPin(skinGroup, 'Epidermis (Outer Barrier)', [0.95, 0.9, 0.5], '#d97706', 'Stratified squamous epithelium forming waterproof barrier against microbes & UV; 1st-degree burns affect this layer only.');
  addPin(skinGroup, 'Dermis (Collagen & Glands)', [1.0, 0.28, 0.5], '#ec4899', 'Dense connective tissue providing skin strength/elasticity; holds blood vessels, nerves, sweat & oil glands (2nd-degree burns reach here).');
  addPin(skinGroup, 'Hypodermis (Adipose Fat)', [0.98, -0.48, 0.5], '#eab308', 'Subcutaneous fat layer for energy storage, shock absorption, insulation, and subcutaneous injection site (e.g., insulin).');
  addPin(skinGroup, 'Sebaceous (Oil) Gland', [-0.74, 0.48, 0.25], '#f59e0b', 'Secretes sebum (natural oil) into hair follicle to lubricate hair and waterproof skin.');
  addPin(skinGroup, 'Arrector Pili Muscle', [-0.22, 0.52, 0.25], '#dc2626', 'Tiny smooth muscle (sympathetic control) that contracts in cold/fear to pull hair upright ("goosebumps").');
  addPin(skinGroup, 'Eccrine Sweat Gland (Coiled -> Pore)', [0.16, -0.14, 0.44], '#0284c7', 'Tightly coiled tubular gland in the Dermis that produces watery sweat & pumps it up the wavy duct to the Epidermis Sweat Pore for evaporative cooling!');
  addPin(skinGroup, 'Apocrine Sweat Gland (To Hair Follicle)', [0.78, -0.14, -0.02], '#6366f1', 'Larger coiled gland (axilla/groin) draining into the Hair Follicle; becomes active at puberty.');
  addPin(skinGroup, 'Pacinian Corpuscle', [-0.08, -0.16, 0.62], '#eab308', 'Onion-like deep mechanoreceptor detecting high-frequency vibration and firm pressure.');
  addPin(skinGroup, 'Cutaneous Artery & Vein', [0.55, -0.25, 0.68], '#e11d48', 'Dermal vascular plexus delivering oxygen/nutrients and dilating/constricting for thermoregulation.');

  // =========================================================================
  // SUB-MODE 2: REAL Z-ANATOMY PALMAR SURGICAL HAND & CARPAL TUNNEL RELEASE!
  // Streams real Z-Anatomy Hand Bones + Forearm/Thenar Muscles + Interactive Carpal Ligament Release!
  // =========================================================================
  const handGroup = new THREE.Group();
  handGroup.visible = false;
  root.add(handGroup);

  const handRealHolder = new THREE.Group();
  handGroup.add(handRealHolder);

  const handFallbackGroup = new THREE.Group();
  handGroup.add(handFallbackGroup);

  const radius = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.95, 16), boneMat);
  radius.position.set(0.18, -1.15, -0.06);
  const ulna = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.95, 16), boneMat);
  ulna.position.set(-0.18, -1.15, -0.06);
  handFallbackGroup.add(radius, ulna);

  for (let i = -1.5; i <= 1.5; i += 1) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), boneMat);
    c.position.set(i * 0.16, -0.56, -0.08);
    handFallbackGroup.add(c);
  }

  const fingerX = [-0.42, -0.15, 0.14, 0.42];
  const fingerLen = [0.78, 1.02, 1.12, 0.96];
  fingerX.forEach((fx, idx) => {
    const meta = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.68, 12), boneMat);
    meta.position.set(fx * 0.85, -0.08, -0.06);
    meta.rotation.z = -fx * 0.14;
    const phal = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, fingerLen[idx], 8, 12), boneMat);
    phal.position.set(fx * 1.08, 0.34 + fingerLen[idx] * 0.48, -0.04);
    phal.rotation.z = -fx * 0.12;
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fx * 0.28, -1.45, 0.04),
      new THREE.Vector3(fx * 0.32, -0.56, 0.05),
      new THREE.Vector3(fx * 0.85, 0.02, 0.05),
      new THREE.Vector3(fx * 1.12, 0.32 + fingerLen[idx] * 0.82, 0.03),
    ]);
    const tendon = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 24, 0.026, 8, false), tendonMat);
    const lumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.34, 6, 10), muscleMat);
    lumb.position.set(fx * 0.72 + 0.06, 0.04, 0.04);
    lumb.rotation.z = -fx * 0.18;
    handFallbackGroup.add(meta, phal, tendon, lumb);
  });

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.56, 8, 12), boneMat);
  thumb.position.set(0.76, 0.14, 0.02);
  thumb.rotation.z = -0.82;
  const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), muscleMat);
  thenar.scale.set(1.1, 1.45, 0.65);
  thenar.position.set(0.42, -0.22, 0.08);
  thenar.rotation.z = -0.48;
  const fcu = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.78, 8, 14), muscleMat);
  fcu.position.set(-0.28, -1.08, 0.06);
  handFallbackGroup.add(thumb, thenar, fcu);

  let handRealLoaded = false;
  const ensureRealHandLoaded = () => {
    if (handRealLoaded) return;
    handRealLoaded = true;
    loadZAnatomyBody()
      .then((scene) => {
        const handRx =
          /^(Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum)|metacarpal bone|phalanx of .* finger of hand|^(Radius|Ulna)|pollicis|digiti minimi of hand|flexor carpi|flexor digitorum|lumbrical|interosse.*hand/i;
        const subset = buildZAnatomySubset(scene, (_raw, clean) => handRx.test(clean), {
          targetHeight: 2.35,
          targetCenter: [0.02, -0.18, -0.05],
          rotateX: Math.PI, // orient fingers pointing UPWARD cleanly in studio!
          rotateY: Math.PI * 0.12,
          sideFilter: 'left',
          materialFn: (clean) => {
            const isMuscle = /pollicis|digiti|flexor|lumbrical|interosse/i.test(clean);
            if (isMuscle) {
              return new THREE.MeshPhysicalMaterial({
                color: 0xb8383c,
                map: textures.muscle,
                roughness: 0.42,
                transparent: true,
                opacity: 0.88,
              });
            }
            return new THREE.MeshStandardMaterial({
              color: 0xeee4cc,
              map: textures.bone,
              roughness: 0.46,
            });
          },
        });
        if (subset.userData.meshCount > 0) {
          handRealHolder.add(subset);
          handFallbackGroup.visible = false;
        }
      })
      .catch(() => {});
  };

  handGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.02, -1.5, 0.085), new THREE.Vector3(0.02, -0.56, 0.095), new THREE.Vector3(0.08, -0.1, 0.09)]), 18, 0.032, 10, false), nerveMat));
  [0.52, 0.38, 0.14, -0.1].forEach((tx) => {
    handGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.08, -0.1, 0.09), new THREE.Vector3(tx * 0.85, 0.25, 0.08), new THREE.Vector3(tx, 0.72, 0.05)]), 14, 0.014, 8, false), nerveMat));
  });

  const ligMat = new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, roughness: 0.32, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const tclLeft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.06), ligMat);
  tclLeft.position.set(-0.21, -0.54, 0.15);
  const tclRight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.06), ligMat);
  tclRight.position.set(0.21, -0.54, 0.15);
  handGroup.add(tclLeft, tclRight);

  // Clickable 3D Labels for EVERY Hand Structure!
  addPin(handGroup, 'Lumbrical Muscles', [-0.45, 0.24, 0.14], '#dc2626', '4 intrinsic hand muscles that flex the MCP knuckles while extending the finger IP joints (writing & surgical suturing precision!).');
  addPin(handGroup, 'Flexor Tendons (FDS & FDP)', [0.22, 0.68, 0.14], '#64748b', '9 flexor tendons passing through the Carpal Tunnel to curl the fingers and thumb.');
  addPin(handGroup, 'Abductor Pollicis Brevis (Thenar)', [0.68, -0.18, 0.16], '#dc2626', 'Key thumb muscle supplied by the Median Nerve recurrent branch; wastes away in severe Carpal Tunnel Syndrome.');
  addPin(handGroup, 'Transverse Carpal Ligament', [0.58, -0.54, 0.2], '#0284c7', 'Tough fibrous roof of the Carpal Tunnel; surgically divided during Carpal Tunnel Release to relieve Median Nerve compression.');
  addPin(handGroup, 'Median Nerve (Carpal Tunnel)', [0.02, -0.42, 0.18], '#eab308', 'Supplies sensation to thumb, index, middle & lateral ring finger + Thenar motor function. Compressed in Carpal Tunnel Syndrome!');
  addPin(handGroup, 'Flexor Carpi Ulnaris', [-0.46, -1.02, 0.16], '#b91c1c', 'Medial forearm muscle flexing & adducting the wrist (Ulnar nerve); inserts onto Pisiform bone.');

  // =========================================================================
  // SUB-MODE 3: REAL Z-ANATOMY SURGICAL LEG, KNEE & FOOT ANATOMY!
  // =========================================================================
  const legGroup = new THREE.Group();
  legGroup.visible = false;
  root.add(legGroup);

  const legRealHolder = new THREE.Group();
  legGroup.add(legRealHolder);

  const legFallbackGroup = new THREE.Group();
  legGroup.add(legFallbackGroup);

  let legRealLoaded = false;
  const ensureRealLegLoaded = () => {
    if (legRealLoaded) return;
    legRealLoaded = true;
    loadZAnatomyBody()
      .then((scene) => {
        const legRx =
          /^(Femur|Patella|Tibia|Fibula|Talus|Calcaneus|Navicular|Cuboid|Intermediate cuneiform|Lateral cuneiform|Medial cuneiform)|metatarsal bone|phalanx of .* finger of foot|gastrocnemius|biceps femoris|rectus femoris|vastus|tibialis|soleus|extensor digitorum longus|extensor hallucis/i;
        const subset = buildZAnatomySubset(scene, (_raw, clean) => legRx.test(clean), {
          targetHeight: 2.85,
          targetCenter: [0.02, -0.08, 0.0],
          sideFilter: 'left',
          materialFn: (clean) => {
            const isMuscle = /gastrocnemius|femoris|vastus|tibialis|soleus|extensor|flexor/i.test(clean);
            if (isMuscle) {
              return new THREE.MeshPhysicalMaterial({
                color: 0xbd3a3d,
                map: textures.muscle,
                roughness: 0.42,
                transparent: true,
                opacity: 0.72,
              });
            }
            return new THREE.MeshStandardMaterial({
              color: 0xeee4cc,
              map: textures.bone,
              roughness: 0.46,
            });
          },
        });
        if (subset.userData.meshCount > 0) {
          legRealHolder.add(subset);
          legFallbackGroup.visible = false;
        }
      })
      .catch(() => {});
  };

  const makeFlaredBone = (len, rMid, rEnd) => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = (t - 0.5) * len;
      const flare = Math.pow(Math.abs(t - 0.5) * 2, 2.5);
      pts.push(new THREE.Vector2(rMid + (rEnd - rMid) * flare, y));
    }
    return new THREE.Mesh(new THREE.LatheGeometry(pts, 18), boneMat);
  };

  // Sculpted Femur + Femoral Condyles + Patella
  const fem = makeFlaredBone(1.25, 0.088, 0.145);
  fem.position.set(0, 0.72, 0);
  const pat = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), boneMat);
  pat.scale.set(0.95, 1.05, 0.55);
  pat.position.set(0, 0.04, 0.175);

  // Sculpted Tibia (with Medial Malleolus!) & Fibula (with Lateral Malleolus!)
  const tib = makeFlaredBone(1.24, 0.072, 0.118);
  tib.position.set(-0.045, -0.66, 0);
  const medMall = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), boneMat);
  medMall.position.set(-0.135, -1.26, 0.01);

  const fib = makeFlaredBone(1.2, 0.032, 0.056);
  fib.position.set(0.145, -0.68, -0.035);
  const latMall = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), boneMat);
  latMall.position.set(0.165, -1.29, -0.02);

  legFallbackGroup.add(fem, pat, tib, medMall, fib, latMall);

  // Articulated Foot Skeleton: Talus, Calcaneus (Heel), Tarsal Arch, 5 Metatarsals & 5 Toes!
  const talus = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), boneMat);
  talus.scale.set(1.05, 0.78, 1.2);
  talus.position.set(0.01, -1.32, 0.04);

  const calcaneus = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.16, 8, 14), boneMat);
  calcaneus.rotation.x = Math.PI / 2;
  calcaneus.position.set(0.01, -1.42, -0.09);

  const midfoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.18), boneMat);
  midfoot.position.set(0.02, -1.4, 0.15);
  legFallbackGroup.add(talus, calcaneus, midfoot);

  // 5 Metatarsals + 5 Toes (Big Toe / Hallux medial on -X -> Little Toe lateral on +X)
  const toeSpecs = [
    { x: -0.095, len: 0.24, r: 0.034, toeLen: 0.11 }, // Hallux (Big Toe)
    { x: -0.04, len: 0.25, r: 0.024, toeLen: 0.115 },
    { x: 0.012, len: 0.24, r: 0.023, toeLen: 0.105 },
    { x: 0.062, len: 0.22, r: 0.022, toeLen: 0.095 },
    { x: 0.108, len: 0.20, r: 0.022, toeLen: 0.08 }, // 5th Toe
  ];
  toeSpecs.forEach((t) => {
    const meta = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 0.85, t.r, t.len, 10), boneMat);
    meta.rotation.x = Math.PI / 2 + 0.12;
    meta.position.set(t.x, -1.43, 0.30);

    const toe = new THREE.Mesh(new THREE.CapsuleGeometry(t.r * 0.92, t.toeLen, 6, 10), boneMat);
    toe.rotation.x = Math.PI / 2;
    toe.position.set(t.x, -1.455, 0.45 + t.toeLen * 0.35);

    // Extensor Digitorum Tendon gliding across dorsum of foot!
    const extT = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.02, -1.16, 0.11),
          new THREE.Vector3(t.x * 0.7, -1.32, 0.22),
          new THREE.Vector3(t.x, -1.40, 0.42),
        ]),
        14,
        0.011,
        6,
        false
      ),
      tendonMat
    );
    legFallbackGroup.add(meta, toe, extT);
  });

  // Extensor Retinaculum strap across ankle front
  const extRet = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 20, Math.PI), ligMat);
  extRet.rotation.x = Math.PI / 2;
  extRet.rotation.z = Math.PI;
  extRet.position.set(0.02, -1.24, 0.03);
  legFallbackGroup.add(extRet);

  // Muscles: Quadriceps (front thigh), Tibialis Anterior (front shin!), Gastrocnemius & Achilles Tendon (back!)
  const qM = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.72, 8, 16), muscleMat);
  qM.position.set(0, 0.74, 0.135);
  const tibAntM = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.56, 8, 14), muscleMat);
  tibAntM.position.set(0.055, -0.58, 0.095);
  const calfM = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.52, 8, 16), muscleMat);
  calfM.position.set(0.02, -0.45, -0.155);
  const achT = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.62, 10), tendonMat);
  achT.position.set(0.015, -1.06, -0.145);
  legFallbackGroup.add(qM, tibAntM, calfM, achT);

  // ACL & MCL Knee Ligaments
  const acl = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 8), tendonMat);
  acl.position.set(0, 0.02, 0.02);
  acl.rotation.z = 0.45;
  const mcl = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.08), tendonMat);
  mcl.position.set(-0.14, 0.02, 0.02);
  legFallbackGroup.add(acl, mcl);

  // Anatomically Accurate Arteries (NEVER clipping through bone!):
  // Femoral -> Popliteal (behind knee) -> Anterior Tibial (between tibia & fibula) -> Dorsalis Pedis (top of foot!)
  const legArtCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 1.32, 0.08),
    new THREE.Vector3(-0.14, 0.55, 0.02),
    new THREE.Vector3(0.0, 0.0, -0.15),
    new THREE.Vector3(0.05, -0.35, -0.02),
    new THREE.Vector3(0.04, -0.82, 0.13),
    new THREE.Vector3(0.0, -1.24, 0.16),
    new THREE.Vector3(-0.04, -1.35, 0.34),
  ]);
  const legNerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 1.32, -0.16),
    new THREE.Vector3(0.06, 0.15, -0.17),
    new THREE.Vector3(0.21, -0.16, -0.02),
    new THREE.Vector3(0.2, -0.72, 0.05),
    new THREE.Vector3(0.12, -1.22, 0.13),
  ]);
  legGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(legArtCurve, 36, 0.022, 8, false), artMat),
    new THREE.Mesh(new THREE.TubeGeometry(legNerveCurve, 32, 0.02, 8, false), nerveMat)
  );

  // Clickable 3D Labels for EVERY Leg, Knee & Foot Structure!
  addPin(legGroup, 'Femur & Quadriceps', [-0.24, 0.82, 0.2], '#dc2626', 'Femur is the strongest bone; Quadriceps extends the knee via the Patellar Tendon (Femoral nerve).');
  addPin(legGroup, 'Patella & ACL / MCL Ligaments', [-0.26, 0.05, 0.22], '#0284c7', 'ACL prevents forward tibial slide; MCL resists lateral impact ("Unhappy Triad" = ACL + MCL + Medial Meniscus!).');
  addPin(legGroup, 'Common Fibular Nerve (Danger Zone!)', [0.34, -0.16, 0.06], '#eab308', 'Wraps superficially around the lateral neck of the Fibula — injury from leg casts or trauma causes "Foot Drop"!');
  addPin(legGroup, 'Tibialis Anterior & Tibia/Fibula', [-0.26, -0.62, 0.16], '#b91c1c', 'Tibialis Anterior dorsiflexes the ankle; Tibia bears ~88% of lower-leg weight while Fibula stabilizes the lateral ankle.');
  addPin(legGroup, 'Gastrocnemius & Achilles Tendon', [0.26, -0.82, -0.2], '#dc2626', 'Powerful calf plantarflexor inserting on the Calcaneus heel bone; tested by Thompson squeeze test for Achilles rupture.');
  addPin(legGroup, 'Ankle Malleoli & Calcaneus Heel', [-0.26, -1.32, 0.02], '#94a3b8', 'Medial (Tibia) & Lateral (Fibula) malleoli grip the Talus like a mortise joint; Calcaneus forms the heel lever.');
  addPin(legGroup, 'Dorsalis Pedis Artery & 5 Toes', [0.22, -1.4, 0.36], '#e11d48', 'Dorsalis Pedis pulse is palpated on top of the foot lateral to the big toe tendon — essential vascular check after leg/knee trauma!');

  // =========================================================================
  // SUB-MODE 4: REAL NIH CT-SCANNED FEMALE REPRODUCTIVE & PELVIC ANATOMY!
  // Streams genuine Visible Human Female CT meshes: Uterus & Cervix, Left/Right Fallopian Tubes
  // (Ampulla, Infundibulum, Fimbriae), Left/Right Ovaries, Anterior Urinary Bladder,
  // Pelvic Ureters ("Water under the bridge"!), and Translucent Female Bony Pelvis Frame!
  // =========================================================================
  const femaleReproGroup = new THREE.Group();
  femaleReproGroup.visible = false;
  root.add(femaleReproGroup);

  const femCcfHolder = new THREE.Group();
  const FEM_SCALE = 11.8;
  const FEM_ORIGIN = new THREE.Vector3(-0.014, 0.032, -0.056);
  femCcfHolder.scale.setScalar(FEM_SCALE);
  femaleReproGroup.add(femCcfHolder);

  const femLoadRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.015, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.72 })
  );
  femaleReproGroup.add(femLoadRing);

  let femaleStreamStarted = false;
  const ensureFemaleReproLoaded = () => {
    if (femaleStreamStarted) return;
    femaleStreamStarted = true;

    const addNihFemPart = (cfg) => {
      loadNihAlignedOrgan(cfg)
        .then((model) => {
          model.position.sub(FEM_ORIGIN);
          if (cfg.hideRegex) {
            model.traverse((ch) => {
              if (ch.isMesh && cfg.hideRegex.test(ch.name || '')) ch.visible = false;
            });
          }
          femCcfHolder.add(model);
          femLoadRing.visible = false;
        })
        .catch(() => {});
    };

    // 1. REAL CT Uterus & Cervix (rich vascular rose-terracotta)
    addNihFemPart({
      url: NIH_ORGANS.uterus.urlFemale,
      tr: NIH_ORGANS.uterus.trFemale,
      dim: NIH_ORGANS.uterus.dimFemale,
      name: 'Uterus & Cervix (NIH Visible Human CT)',
      materialFn: (meshName) => {
        const isCervix = /cervix|cervicovaginal/i.test(meshName || '');
        return new THREE.MeshPhysicalMaterial({
          color: isCervix ? 0xd97380 : 0xdc686e,
          roughness: 0.36,
          metalness: 0.04,
          clearcoat: 0.18,
          clearcoatRoughness: 0.4,
        });
      },
    });

    // 2. REAL CT Left & Right Fallopian Tubes (Ampulla, Infundibulum, Fimbriae)
    [
      { meta: NIH_ORGANS.ovary_left, label: 'Left Fallopian Tube (NIH CT)' },
      { meta: NIH_ORGANS.ovary_right, label: 'Right Fallopian Tube (NIH CT)' },
    ].forEach(({ meta, label }) => {
      addNihFemPart({
        url: meta.urlFemale,
        tr: meta.trFemale,
        dim: meta.dimFemale,
        name: label,
        materialFn: () =>
          new THREE.MeshPhysicalMaterial({
            color: 0xea8690,
            roughness: 0.38,
            metalness: 0.04,
            clearcoat: 0.14,
          }),
      });
    });

    // 3. REAL CT Left & Right Ovaries (distinct warm golden-ochre gonads!)
    addNihFemPart({
      url: 'https://cdn.humanatlas.io/digital-objects/ref-organ/ovary-female-left/v1.3/assets/3d-vh-f-ovary-l.glb',
      tr: [38.22, 48.98, -50.74],
      dim: [12.3, 23.9, 10.5],
      name: 'Left Ovary (NIH CT)',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xf5b841,
          roughness: 0.34,
          metalness: 0.05,
          clearcoat: 0.2,
        }),
    });
    addNihFemPart({
      url: 'https://cdn.humanatlas.io/digital-objects/ref-organ/ovary-female-right/v1.3/assets/3d-vh-f-ovary-r.glb',
      tr: [-76.72, 48.91, -50.82],
      dim: [12.3, 24.0, 10.6],
      name: 'Right Ovary (NIH CT)',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xf5b841,
          roughness: 0.34,
          metalness: 0.05,
          clearcoat: 0.2,
        }),
    });

    // 4. REAL CT Anterior Urinary Bladder (translucent clinical glass showing anteverted uterine relationship!)
    addNihFemPart({
      url: NIH_ORGANS.bladder.urlFemale,
      tr: NIH_ORGANS.bladder.trFemale,
      dim: NIH_ORGANS.bladder.dimFemale,
      name: 'Urinary Bladder (NIH CT — Anterior Landmark)',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xc084fc,
          roughness: 0.25,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        }),
    });

    // 5. REAL CT Pelvic Ureters ("Water under the bridge" surgical danger landmark!)
    addNihFemPart({
      url: 'https://cdn.humanatlas.io/digital-objects/ref-organ/ureter-female-left/v1.2/assets/3d-vh-f-ureter-l.glb',
      tr: [9.63, 9.13, -87.90],
      dim: [53.5, 219.7, 36.7],
      name: 'Left Pelvic Ureter (NIH CT)',
      hideRegex: /calyx|renal_pelvis/i,
      materialFn: () =>
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          roughness: 0.36,
          transparent: true,
          opacity: 0.82,
        }),
    });
    addNihFemPart({
      url: 'https://cdn.humanatlas.io/digital-objects/ref-organ/ureter-female-right/v1.2/assets/3d-vh-f-ureter-r.glb',
      tr: [-69.74, 11.18, -89.24],
      dim: [35.3, 224.3, 35.7],
      name: 'Right Pelvic Ureter (NIH CT)',
      hideRegex: /calyx|renal_pelvis/i,
      materialFn: () =>
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          roughness: 0.36,
          transparent: true,
          opacity: 0.82,
        }),
    });

    // 6. REAL CT Female Bony Pelvis Frame (ultra-subtle 13% glass ivory showing true obstetric pelvic inlet!)
    addNihFemPart({
      url: NIH_ORGANS.pelvis.urlFemale,
      tr: NIH_ORGANS.pelvis.trFemale,
      dim: NIH_ORGANS.pelvis.dimFemale,
      name: 'Female Bony Pelvis (NIH CT Reference)',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xe7dec8,
          roughness: 0.5,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
        }),
    });
  };

  addPin(femaleReproGroup, 'Uterus — Fundus & Body (NIH CT)', [0.02, 0.42, 0.14], '#dc2626', 'Real Visible Human CT-scanned thick-walled myometrium & endometrium lying anteverted over the urinary bladder.');
  addPin(femaleReproGroup, 'Fallopian Tubes — Ampulla & Fimbriae (NIH CT)', [-0.62, 0.58, 0.14], '#ec4899', 'Ciliated uterine tubes sweeping ovulated eggs from the ovary — Ampulla is the #1 site of fertilization AND ectopic pregnancy!');
  addPin(femaleReproGroup, 'Ovaries — Left & Right (NIH CT)', [0.76, 0.42, 0.14], '#eab308', 'Paired CT-reconstructed female gonads producing ova, Estrogen & Progesterone; drain to para-aortic lymph nodes.');
  addPin(femaleReproGroup, 'Cervix & Cervicovaginal Junction (NIH CT)', [0.22, -0.26, -0.14], '#e11d48', 'Fibrous lower uterine neck opening into vagina; dilates to 10 cm in labor (Pap smear transformation zone).');
  addPin(femaleReproGroup, 'Anterior Urinary Bladder (Glass Reference)', [0.02, -0.44, 0.42], '#9333ea', 'Sits directly anterior & inferior to the anteverted uterus — emptied before pelvic surgery/C-section to prevent injury.');
  addPin(femaleReproGroup, 'Pelvic Ureters ("Water Under Bridge")', [-0.46, 0.08, -0.22], '#eab308', 'CRITICAL OB/GYN LANDMARK: Uterine artery crosses superior to the Ureter ~2 cm lateral to the cervix — protect during hysterectomy!');
  addPin(femaleReproGroup, 'Female Bony Pelvis (Gynecoid Inlet)', [1.12, -0.12, -0.35], '#94a3b8', 'Translucent CT female pelvis showing wider subpubic angle (>90°) and broad gynecoid obstetric inlet.');

  // =========================================================================
  // SUB-MODE 5: MALE REPRODUCTIVE SYSTEM 3D (Clean Sagittal Textbook Model + Smooth Before/After!)
  // Matching Cleveland Clinic sagittal reference & smooth Before/After circumcision anatomy
  // =========================================================================
  const maleReproGroup = new THREE.Group();
  maleReproGroup.visible = false;
  root.add(maleReproGroup);

  const bladMat = new THREE.MeshStandardMaterial({ color: 0xe68a73, roughness: 0.42 });
  const prostMat = new THREE.MeshStandardMaterial({ color: 0xd97380, roughness: 0.4 });
  const testisMat = new THREE.MeshStandardMaterial({ color: 0xf1d5dc, roughness: 0.38 });
  const scrotumMat = new THREE.MeshPhysicalMaterial({ color: 0xebb99c, roughness: 0.48, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
  const shaftSkinMat = new THREE.MeshStandardMaterial({ color: 0xecb89a, roughness: 0.46 });
  const glansCleanMat = new THREE.MeshStandardMaterial({ color: 0xd27e88, roughness: 0.38 });
  const rectumMat = new THREE.MeshPhysicalMaterial({ color: 0xd89f82, roughness: 0.5, transparent: true, opacity: 0.45 });

  // 1. Pubic Bone (Anterior ivory landmark in front of bladder)
  const pubicBone = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 8, 14), boneMat);
  pubicBone.position.set(-0.36, 0.38, 0);
  pubicBone.rotation.z = 0.48;

  // 2. Urinary Bladder (Seated directly on top of the Prostate neck — zero gap!)
  const mBlad = new THREE.Mesh(new THREE.SphereGeometry(0.36, 26, 20), bladMat);
  mBlad.scale.set(1.18, 0.92, 0.88);
  mBlad.position.set(0.12, 0.50, 0);

  // 3. Prostate Gland (Directly beneath bladder neck) + Perineal Bulb & Corpus Spongiosum bridge!
  const mProst = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 18), prostMat);
  mProst.scale.set(1.06, 0.96, 0.95);
  mProst.position.set(0.16, 0.12, 0);

  // Smooth Perineal / Corpus Spongiosum Bulb connecting pelvic floor continuously to shaft root!
  const bulbBridge = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.16, 0.06, 0),
        new THREE.Vector3(0.02, -0.10, 0),
        new THREE.Vector3(-0.24, -0.02, 0),
        new THREE.Vector3(-0.46, 0.08, 0),
      ]),
      18,
      0.165,
      16,
      false
    ),
    shaftSkinMat
  );

  const mSemVes = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.26, 8, 12), prostMat);
  mSemVes.position.set(0.45, 0.38, -0.02);
  mSemVes.rotation.z = -0.52;

  // 4. Posterior Rectum Landmark (shows why prostate is palpable posteriorly on DRE!)
  const mRectum = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.66, 0.78, 0),
        new THREE.Vector3(0.60, 0.18, 0),
        new THREE.Vector3(0.54, -0.45, 0),
      ]),
      20,
      0.19,
      16,
      false
    ),
    rectumMat
  );

  // 5. Smooth Continuous Sculpted Shaft + Anatomical Corona & Glans (LatheGeometry — zero gaps!)
  const shaftGroup = new THREE.Group();
  shaftGroup.position.set(-0.56, -0.18, 0);
  shaftGroup.rotation.z = -0.34; // Natural gentle downward anatomical angle matching medical textbook!

  const shaftLathePts = [
    new THREE.Vector2(0.22, 0.45),
    new THREE.Vector2(0.19, 0.12),
    new THREE.Vector2(0.18, -0.22),
    new THREE.Vector2(0.175, -0.42), // coronal neck
  ];
  const mShaft = new THREE.Mesh(new THREE.LatheGeometry(shaftLathePts, 28), shaftSkinMat);

  // Smooth sculpted Glans with rounded corona ridge!
  const glansLathePts = [
    new THREE.Vector2(0.175, -0.41),
    new THREE.Vector2(0.215, -0.46), // rounded corona rim!
    new THREE.Vector2(0.20, -0.60),
    new THREE.Vector2(0.145, -0.76),
    new THREE.Vector2(0.06, -0.84),
    new THREE.Vector2(0.005, -0.86),
  ];
  const mGlans = new THREE.Mesh(new THREE.LatheGeometry(glansLathePts, 28), glansCleanMat);

  // Smooth Tapered Intact Prepuce (Before Circumcision — matching Cleveland Clinic Images 2 & 3!)
  const prepuceLathePts = [
    new THREE.Vector2(0.19, -0.36),
    new THREE.Vector2(0.225, -0.50),
    new THREE.Vector2(0.20, -0.70),
    new THREE.Vector2(0.125, -0.88),
    new THREE.Vector2(0.068, -0.96), // natural narrow preputial opening!
  ];
  const mPrepuce = new THREE.Mesh(new THREE.LatheGeometry(prepuceLathePts, 28), shaftSkinMat);

  shaftGroup.add(mShaft, mGlans, mPrepuce);

  // 6. Paired 3D Scrotal Sac enclosing BOTH Left & Right Testicles + Paired Epididymis!
  // Classic medical anatomy detail: the Left testicle naturally hangs slightly lower than the Right!
  const mScrotum = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 22), scrotumMat);
  mScrotum.scale.set(0.92, 1.15, 1.18);
  mScrotum.position.set(-0.22, -0.76, 0);
  maleReproGroup.add(mScrotum);

  [-1, 1].forEach((side) => {
    const zPos = side * 0.22; // Left (+0.22) and Right (-0.22) side-by-side in 3D!
    const yDrop = side > 0 ? -0.05 : 0.02; // Left testicle hangs slightly lower!

    const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 18), testisMat);
    tMesh.scale.set(0.86, 1.14, 0.78);
    tMesh.position.set(-0.22, -0.78 + yDrop, zPos);

    const epiMesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.20, -0.54 + yDrop, zPos),
          new THREE.Vector3(-0.02, -0.68 + yDrop, zPos),
          new THREE.Vector3(-0.08, -0.94 + yDrop, zPos),
        ]),
        18,
        0.054,
        12,
        false
      ),
      prostMat
    );

    // Paired Vas Deferens looping symmetrically up from EACH Epididymis over the Bladder -> Prostate!
    const vasMesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.08, -0.94 + yDrop, zPos),
          new THREE.Vector3(-0.18, -0.25, zPos * 0.85),
          new THREE.Vector3(-0.44, 0.50, zPos * 0.65),
          new THREE.Vector3(-0.16, 0.96, zPos * 0.5),
          new THREE.Vector3(0.36, 0.88, zPos * 0.35),
          new THREE.Vector3(0.45, 0.38, zPos * 0.2),
          new THREE.Vector3(0.18, 0.14, zPos * 0.1),
        ]),
        40,
        0.025,
        10,
        false
      ),
      artMat
    );

    maleReproGroup.add(tMesh, epiMesh, vasMesh);
  });

  // 8. Smooth Anatomical S-Curved Urethra (Centered internally at z = 0 with subtle translucency on shaft skin!)
  shaftSkinMat.transparent = true;
  shaftSkinMat.opacity = 0.84;
  const mUrethra = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.14, 0.36, 0),
        new THREE.Vector3(0.15, 0.12, 0),
        new THREE.Vector3(0.04, -0.08, 0),
        new THREE.Vector3(-0.26, -0.04, 0),
        new THREE.Vector3(-0.52, -0.14, 0),
        new THREE.Vector3(-0.70, -0.52, 0),
        new THREE.Vector3(-0.84, -0.92, 0),
      ]),
      36,
      0.026,
      10,
      false
    ),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28 })
  );

  maleReproGroup.add(pubicBone, mBlad, mProst, bulbBridge, mSemVes, mRectum, shaftGroup, mUrethra);

  addPin(maleReproGroup, 'Vas Deferens', [-0.48, 0.96, 0.1], '#dc2626', 'Muscular duct looping up over the pubic bone & bladder to carry sperm from epididymis to the ejaculatory duct.');
  addPin(maleReproGroup, 'Urinary Bladder', [0.12, 0.98, 0.1], '#d97706', 'Muscular urine reservoir sitting directly behind the Pubic Bone and above the Prostate.');
  addPin(maleReproGroup, 'Seminal Vesicle', [0.68, 0.56, 0.1], '#ec4899', 'Produces ~60–70% of alkaline fructose-rich seminal fluid joining the Vas Deferens at the Ejaculatory Duct.');
  addPin(maleReproGroup, 'Prostate Gland & Rectum', [0.64, 0.1, 0.12], '#e11d48', 'Encircles the prostatic urethra directly anterior to the Rectum (allowing Digital Rectal Examination of the posterior peripheral zone).');
  addPin(maleReproGroup, 'Pubic Bone', [-0.56, 0.42, 0.12], '#94a3b8', 'Anterior pelvic symphysis landmark directly in front of the bladder.');
  addPin(maleReproGroup, 'Urethra & Glans (Before / After)', [-0.96, -0.82, 0.16], '#0284c7', 'Shared urinary & reproductive canal; toggle Before vs. After Circumcision below to compare intact foreskin vs. uncovered glans!');
  addPin(maleReproGroup, 'Paired Testes (Left & Right), Epididymis & Scrotum', [0.16, -0.96, 0.26], '#b91c1c', 'Paired male gonads (Left normally hangs slightly lower than Right!) producing sperm & testosterone; Epididymis matures sperm; Scrotum keeps testes ~2°C cooler than core body.');

  // =========================================================================
  // SUB-MODE 6: HUMAN EYE 3D CROSS-SECTION (Matches Britannica Ophthalmology Plate + Live Light Rays!)
  // Clean open anterior sagittal slice facing +Z: Cornea -> Anterior Chamber -> Iris/Pupil ->
  // Ciliary Body & Zonule Ligaments -> Biconvex Lens -> Vitreous Body -> Sclera/Choroid/Retina -> Fovea & Optic Nerve CN II!
  // =========================================================================
  const eyeGroup = new THREE.Group();
  eyeGroup.visible = false;
  root.add(eyeGroup);

  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.36, side: THREE.DoubleSide });
  const choroidMat = new THREE.MeshStandardMaterial({ color: 0x3b1820, roughness: 0.55, side: THREE.DoubleSide });
  const retinaMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, side: THREE.DoubleSide });
  const vitreousMat = new THREE.MeshPhysicalMaterial({ color: 0xf9a8b8, roughness: 0.18, transparent: true, opacity: 0.34, depthWrite: false });
  const corneaMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.38, side: THREE.DoubleSide });
  const ciliaryMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.44, side: THREE.DoubleSide });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, emissive: 0x0284c7, emissiveIntensity: 0.18, roughness: 0.08, transparent: true, opacity: 0.85 });

  // 1. Three Concentric Posterior Eyeball Coats (Cut open cleanly facing +Z so ALL 3 layers show!)
  // Three.js SphereGeometry with phiStart = Math.PI, phiLength = Math.PI renders the BACK (-Z) hemisphere cleanly open toward +Z!
  const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.86, 36, 26, Math.PI, Math.PI), scleraMat);
  const choroid = new THREE.Mesh(new THREE.SphereGeometry(0.80, 32, 22, Math.PI, Math.PI), choroidMat);
  const retina = new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 22, Math.PI, Math.PI), retinaMat);

  // Crisp colored cutaway cross-section rings on z = 0 showing Sclera -> Choroid -> Retina walls!
  const cutScleraRing = new THREE.Mesh(new THREE.RingGeometry(0.80, 0.86, 48, 1, -Math.PI * 0.78, Math.PI * 1.56), scleraMat);
  cutScleraRing.position.z = 0.004;
  const cutChoroidRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.80, 48, 1, -Math.PI * 0.74, Math.PI * 1.48), choroidMat);
  cutChoroidRing.position.z = 0.006;
  const cutRetinaRing = new THREE.Mesh(new THREE.RingGeometry(0.71, 0.75, 48, 1, -Math.PI * 0.70, Math.PI * 1.40), retinaMat);
  cutRetinaRing.position.z = 0.008;

  // Translucent Pink Vitreous Body Gel filling the posterior cavity
  const vitreous = new THREE.Mesh(new THREE.SphereGeometry(0.70, 28, 20, Math.PI, Math.PI), vitreousMat);
  eyeGroup.add(sclera, choroid, retina, cutScleraRing, cutChoroidRing, cutRetinaRing, vitreous);

  // 2. Anterior Cornea Dome bulging smoothly to the LEFT (-X, matching textbook diagram!)
  const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.56, 28, 20, Math.PI, Math.PI, 0, Math.PI * 0.46), corneaMat);
  cornea.rotation.z = Math.PI / 2;
  cornea.position.set(-0.56, 0, 0);
  // Crisp cyan Cornea cross-section arc on z = 0
  const corneaArc = new THREE.Mesh(new THREE.RingGeometry(0.51, 0.565, 32, 1, Math.PI * 0.58, Math.PI * 0.84), corneaMat);
  corneaArc.position.set(-0.56, 0, 0.012);
  eyeGroup.add(cornea, corneaArc);

  // 3. Ciliary Body & Muscle + Iris Flaps (Upper & Lower) + Zonule Suspensory Ligaments + Biconvex Crystalline Lens!
  [-1, 1].forEach((s) => {
    // Ciliary Muscle wedge at Limbus
    const cilBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 8, 12), ciliaryMat);
    cilBody.position.set(-0.56, s * 0.52, -0.02);
    cilBody.rotation.z = s * 0.45;

    // Iris flap projecting inward framing the open central Pupil!
    const irisFlap = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.22, 6, 10), irisMat);
    irisFlap.position.set(-0.68, s * 0.30, 0.01);
    irisFlap.rotation.z = s * 0.14;

    // Fine golden Suspensory Ligaments (Zonules) anchoring Ciliary Body to Lens equator!
    for (let z = -1; z <= 1; z++) {
      const zon = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), tendonMat);
      zon.position.set(-0.52 + z * 0.03, s * 0.36, -0.02 + z * 0.03);
      zon.rotation.z = -s * 0.18;
      eyeGroup.add(zon);
    }
    eyeGroup.add(cilBody, irisFlap);
  });

  // Glowing Biconvex Crystalline Lens suspended right behind the Iris!
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.30, 26, 18), lensMat);
  lens.scale.set(0.46, 1.04, 0.82);
  lens.position.set(-0.52, 0, -0.02);
  eyeGroup.add(lens);

  // 4. Posterior Pole: Fovea Centralis (Yellow Visual Axis Focus Point!) + Optic Disc (Blind Spot) + Optic Nerve (CN II)!
  const foveaDot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  foveaDot.position.set(0.73, 0.04, 0.02);

  const blindSpot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
  blindSpot.position.set(0.73, -0.18, 0.02);

  const opticNerve = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.62, 18), nerveMat);
  opticNerve.rotation.z = -Math.PI / 2 - 0.16;
  opticNerve.position.set(1.06, -0.22, -0.04);
  const nerveSheath = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.195, 0.58, 18, 1, true), scleraMat);
  nerveSheath.rotation.z = -Math.PI / 2 - 0.16;
  nerveSheath.position.set(1.06, -0.22, -0.04);

  // Curved Extraocular Rectus Muscles hugging top & bottom of eyeball naturally!
  [-1, 1].forEach((s) => {
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, s * 0.78, -0.04),
      new THREE.Vector3(0.18, s * 0.90, -0.04),
      new THREE.Vector3(0.86, s * 0.72, -0.04),
    ]);
    eyeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(mCurve, 22, 0.068, 10, false), muscleMat));
  });

  // 5. Animated Light Rays Entering Cornea -> Refracting Through Lens -> Focusing on Fovea!
  const rayMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.75 });
  const lightPhotons = [];
  const rayPaths = [
    new THREE.CatmullRomCurve3([new THREE.Vector3(-1.38, 0.18, 0.04), new THREE.Vector3(-0.52, 0.16, 0.04), new THREE.Vector3(0.72, 0.04, 0.04)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(-1.38, 0.0, 0.04), new THREE.Vector3(-0.52, 0.0, 0.04), new THREE.Vector3(0.72, 0.04, 0.04)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(-1.38, -0.18, 0.04), new THREE.Vector3(-0.52, -0.16, 0.04), new THREE.Vector3(0.72, 0.04, 0.04)]),
  ];
  rayPaths.forEach((curve, idx) => {
    eyeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.009, 6, false), rayMat));
    for (let k = 0; k < 2; k++) {
      const photon = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      eyeGroup.add(photon);
      lightPhotons.push({ mesh: photon, curve, phase: (idx * 0.12 + k * 0.5) % 1 });
    }
  });

  eyeGroup.add(foveaDot, blindSpot, opticNerve, nerveSheath);

  addPin(eyeGroup, 'Cornea & Anterior Chamber', [-1.14, 0.36, 0.10], '#0284c7', 'Clear avascular dome providing ~70% of refraction; Anterior Chamber holds Aqueous Humor (blocked drainage causes Glaucoma!).');
  addPin(eyeGroup, 'Iris, Pupil & Ciliary Body', [-0.72, 0.68, 0.10], '#9f1239', 'Iris controls Pupil size (CN III constricts, Sympathetic dilates); Ciliary Muscle & Zonule ligaments bend the Lens for near focus!');
  addPin(eyeGroup, 'Crystalline Lens (Refraction)', [-0.52, -0.68, 0.10], '#38bdf8', 'Flexible biconvex lens focusing incoming light rays sharply onto the Fovea; clouding of this lens = Cataract!');
  addPin(eyeGroup, 'Vitreous Body & Extraocular Muscles', [0.18, 0.96, 0.08], '#dc2626', 'Clear gel maintaining eyeball pressure; 6 extraocular muscles (LR6 SO4, rest CN III) steer the eye smoothly.');
  addPin(eyeGroup, 'Sclera · Choroid · Retina (3 Coats)', [0.18, -0.92, 0.08], '#f59e0b', 'Outer tough Sclera, middle vascular Choroid, and inner photoreceptor Retina (Rods for night, Cones for color).');
  addPin(eyeGroup, 'Fovea Centralis & Blind Spot', [0.88, 0.34, 0.10], '#eab308', 'Fovea = sharpest cone-packed central vision focus point; Optic Disc = Blind Spot (zero photoreceptors where CN II exits!).');
  addPin(eyeGroup, 'Optic Nerve (CN II)', [1.26, -0.36, 0.10], '#eab308', 'Carries retinal visual signals to the occipital cortex; swelling of the optic disc (Papilledema) signals raised intracranial pressure!');

  // =========================================================================
  // SUB-MODE 7: HUMAN EAR 3D CROSS-SECTION (Outer, Middle & Inner Ear inside Temporal Bone!)
  // Sculpted to match clinical ENT textbook plate with animated sound waves!
  // =========================================================================
  const earGroup = new THREE.Group();
  earGroup.visible = false;
  root.add(earGroup);

  const earSkinMat = new THREE.MeshStandardMaterial({ color: 0xd6967a, roughness: 0.48 });
  const earFoldMat = new THREE.MeshStandardMaterial({ color: 0xb8765c, roughness: 0.52 });
  const tempBoneMat = new THREE.MeshStandardMaterial({ color: 0xebe0c6, map: textures.bone, roughness: 0.62 });
  const canalMat = new THREE.MeshStandardMaterial({ color: 0xc26e75, roughness: 0.45, side: THREE.DoubleSide });
  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x4c1d2b, roughness: 0.6 });
  const drumMat = new THREE.MeshPhysicalMaterial({ color: 0xf4a8bc, roughness: 0.28, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const labyrinthMat = new THREE.MeshStandardMaterial({ color: 0xb794d4, roughness: 0.34, metalness: 0.08 });

  // 1. Sculpted Realistic Pinna (Auricle with Helix & Earlobe via ExtrudeGeometry!)
  const pinnaShape = new THREE.Shape();
  pinnaShape.moveTo(-1.12, 0.72);
  pinnaShape.bezierCurveTo(-1.58, 0.96, -1.85, 0.52, -1.72, -0.12);
  pinnaShape.bezierCurveTo(-1.62, -0.58, -1.45, -0.96, -1.18, -0.94); // soft earlobe!
  pinnaShape.bezierCurveTo(-0.96, -0.90, -0.96, -0.52, -1.06, -0.34);
  pinnaShape.lineTo(-1.06, 0.34);
  pinnaShape.bezierCurveTo(-0.98, 0.48, -0.98, 0.64, -1.12, 0.72);
  const pinnaMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(pinnaShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 }),
    earSkinMat
  );
  pinnaMesh.position.set(0, 0, -0.14);

  // Inner antihelix cartilage ridge & concha hollow
  const antihelix = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.075, 10, 22, Math.PI * 1.25), earFoldMat);
  antihelix.position.set(-1.32, 0.08, 0.08);
  antihelix.rotation.z = Math.PI * 0.4;
  earGroup.add(pinnaMesh, antihelix);

  // 2. Temporal Bone Cross-Section Block framing Ear Canal, Middle Ear & Inner Ear!
  const boneShape = new THREE.Shape();
  boneShape.moveTo(-1.05, 0.72);
  boneShape.quadraticCurveTo(-0.85, 0.36, -0.45, 0.32);
  boneShape.quadraticCurveTo(0.28, 0.78, 0.65, 0.64); // petrous ridge over semicircular canals!
  boneShape.lineTo(1.52, 0.42);
  boneShape.lineTo(1.52, -0.68);
  boneShape.lineTo(-0.98, -0.62);
  boneShape.quadraticCurveTo(-1.08, -0.32, -1.05, 0.72);
  const temporalBone = new THREE.Mesh(
    new THREE.ExtrudeGeometry(boneShape, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }),
    tempBoneMat
  );
  temporalBone.position.set(0, 0, -0.30);
  earGroup.add(temporalBone);

  // 3. External Auditory Canal (OPEN ANTERIOR CUTAWAY TROUGH so cyan sound waves are 100% visible!)
  const canalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, -0.04, 0.07),
    new THREE.Vector3(-0.62, -0.02, 0.07),
    new THREE.Vector3(-0.14, 0.02, 0.07),
  ]);
  // Open posterior half-cylinder trough recessed cleanly so front face is wide open!
  const earCanalTrough = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 1.0, 20, 1, true, Math.PI * 0.5, Math.PI),
    canalMat
  );
  earCanalTrough.rotation.z = -Math.PI / 2;
  earCanalTrough.rotation.x = Math.PI * 0.5;
  earCanalTrough.position.set(-0.63, -0.01, 0.03);

  // Recessed Dark Tympanic Cavity Bowl (open anteriorly so Malleus · Incus · Stapes stand out cleanly!)
  const middleCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 22, 16, Math.PI, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x4c1d2b, roughness: 0.6, side: THREE.DoubleSide })
  );
  middleCavity.scale.set(1.02, 1.18, 0.72);
  middleCavity.position.set(0.08, 0.02, 0.02);

  // Eustachian Tube sloping cleanly downward-right into throat!
  const eustCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, -0.18, 0.03),
    new THREE.Vector3(0.62, -0.48, 0.03),
    new THREE.Vector3(0.92, -0.72, 0.03),
  ]);
  const eustachian = new THREE.Mesh(new THREE.TubeGeometry(eustCurve, 16, 0.082, 12, false), canalMat);
  earGroup.add(earCanalTrough, middleCavity, eustachian);

  // 4. Angled Oval Eardrum (Tympanic Membrane) + Sculpted Bright Ossicles (Malleus, Incus, Stapes!)
  const eardrum = new THREE.Mesh(new THREE.CircleGeometry(0.185, 24), drumMat);
  eardrum.scale.set(0.72, 1.12, 1);
  eardrum.rotation.y = Math.PI * 0.42;
  eardrum.rotation.z = -0.34;
  eardrum.position.set(-0.11, -0.02, 0.09);

  const ossicleMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0x713f12, emissiveIntensity: 0.22, roughness: 0.28 });
  const ossicleGroup = new THREE.Group();
  ossicleGroup.position.set(0.04, 0.04, 0.14);
  const malleus = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.19, 8, 12), ossicleMat);
  malleus.position.set(-0.09, 0.04, 0);
  malleus.rotation.z = -0.25;
  const incus = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.16, 8, 12), ossicleMat);
  incus.position.set(0.02, 0.07, 0);
  incus.rotation.z = 0.45;
  const stapes = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.018, 8, 16), ossicleMat);
  stapes.position.set(0.15, 0.01, 0);
  ossicleGroup.add(malleus, incus, stapes);
  earGroup.add(eardrum, ossicleGroup);

  // 5. Vivid Electric-Cyan Animated Sound Wave Rings traveling down the open Ear Canal!
  const soundWaves = [];
  const waveMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const wRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 10, 22), waveMat.clone());
    wRing.rotation.y = Math.PI / 2;
    earGroup.add(wRing);
    soundWaves.push({ mesh: wRing, phase: i / 4 });
  }

  // 6. Lavender-Purple Inner Ear: Vestibule + 3 Semicircular Canals + Tight 2.5-Turn Spiral Cochlea!
  const vestibule = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), labyrinthMat);
  vestibule.scale.set(1.15, 0.95, 0.85);
  vestibule.position.set(0.36, 0.08, 0.06);

  const sc1 = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 10, 26), labyrinthMat);
  sc1.position.set(0.42, 0.36, 0.04);
  const sc2 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 10, 24), labyrinthMat);
  sc2.rotation.y = Math.PI * 0.45;
  sc2.position.set(0.34, 0.34, 0.06);
  const sc3 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 10, 24), labyrinthMat);
  sc3.rotation.x = Math.PI * 0.42;
  sc3.position.set(0.28, 0.18, 0.08);

  // Tight 2.5-turn snail-shell Spiral Cochlea!
  const cochPts = [];
  for (let i = 0; i <= 56; i++) {
    const t = i / 56;
    const ang = t * Math.PI * 5.0;
    const rad = 0.25 * (1 - t * 0.78);
    cochPts.push(new THREE.Vector3(0.78 + Math.cos(ang) * rad, -0.02 + Math.sin(ang) * rad, 0.08 + t * 0.12));
  }
  const cochlea = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cochPts), 64, 0.056, 12, false), labyrinthMat);

  // 7. Yellow Branching Vestibular Nerve (upper) & Auditory Nerve (lower) -> CN VIII!
  const vestNerve = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.48, 0.24, 0.09), new THREE.Vector3(0.95, 0.24, 0.09), new THREE.Vector3(1.38, 0.18, 0.08)]), 16, 0.024, 8, false),
    nerveMat
  );
  const audNerve = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.78, 0.06, 0.12), new THREE.Vector3(1.08, 0.14, 0.09), new THREE.Vector3(1.38, 0.18, 0.08)]), 16, 0.028, 8, false),
    nerveMat
  );

  earGroup.add(vestibule, sc1, sc2, sc3, cochlea, vestNerve, audNerve);

  addPin(earGroup, 'Pinna (Outer Ear)', [-1.52, 0.56, 0.14], '#d97706', 'Cartilaginous funnel collecting & directing sound waves into the external ear canal.');
  addPin(earGroup, 'Temporal Bone & Ear Canal', [-0.62, -0.34, 0.14], '#94a3b8', 'Dense skull bone housing the middle & inner ear; ear canal channels sound to the eardrum.');
  addPin(earGroup, 'Eardrum (Tympanic Membrane)', [-0.14, -0.42, 0.16], '#ec4899', 'Translucent membrane vibrating with incoming sound waves; inspected via otoscope for Otitis Media.');
  addPin(earGroup, 'Malleus · Incus · Stapes', [-0.04, 0.42, 0.14], '#eab308', '3 tiny middle-ear ossicles amplifying eardrum vibrations ~20× onto the oval window!');
  addPin(earGroup, 'Semicircular Canals (Balance)', [0.42, 0.68, 0.12], '#9333ea', '3 fluid-filled loops sensing head rotation & equilibrium (inner-ear dysfunction causes Vertigo).');
  addPin(earGroup, 'Cochlea (Hearing Organ)', [0.88, -0.44, 0.16], '#a855f7', '2.5-turn fluid spiral containing hair cells (Organ of Corti) that convert vibrations into nerve signals.');
  addPin(earGroup, 'Vestibular & Auditory Nerves (CN VIII)', [1.34, 0.36, 0.14], '#eab308', 'Vestibular branch carries balance; Auditory (Cochlear) branch carries sound to the brainstem.');
  addPin(earGroup, 'Eustachian Tube', [0.52, -0.78, 0.12], '#64748b', 'Drains middle ear to nasopharynx to equalize air pressure (shorter & flatter in children → more ear infections).');

  // =========================================================================
  // SUB-MODE 8: NOSE, SINUSES, MOUTH & THROAT — 3D HUMAN HEAD SAGITTAL CROSS-SECTION!
  // Sculpted smooth face profile matching ENT medical sagittal plates!
  // =========================================================================
  const entGroup = new THREE.Group();
  entGroup.visible = false;
  root.add(entGroup);

  const headSkinMat = new THREE.MeshStandardMaterial({ color: 0xe8be9e, roughness: 0.48 });
  const mucosaMat = new THREE.MeshStandardMaterial({ color: 0xd96b7c, roughness: 0.42, side: THREE.DoubleSide });
  const deepCavMat = new THREE.MeshStandardMaterial({ color: 0x9f3b4c, roughness: 0.52 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xd95866, roughness: 0.42 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18 });
  const sinusMat = new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, roughness: 0.2, transparent: true, opacity: 0.72 });

  // 1. Sculpted 3D Human Head Sagittal Profile (Forehead -> Nose -> Lips -> Chin -> Neck!)
  // Facing LEFT (-X) just like your textbook diagram!
  const faceShape = new THREE.Shape();
  faceShape.moveTo(0.85, 1.15); // top-back cranium
  faceShape.lineTo(-0.22, 1.15); // upper forehead
  faceShape.bezierCurveTo(-0.36, 0.92, -0.44, 0.78, -0.46, 0.68); // brow bridge
  faceShape.bezierCurveTo(-0.56, 0.56, -0.78, 0.36, -0.84, 0.28); // nasal bridge to nose tip!
  faceShape.bezierCurveTo(-0.86, 0.22, -0.72, 0.14, -0.58, 0.14); // under nose / nostril
  faceShape.bezierCurveTo(-0.56, 0.04, -0.68, -0.02, -0.66, -0.08); // upper lip!
  faceShape.lineTo(-0.54, -0.14); // mouth opening
  faceShape.bezierCurveTo(-0.66, -0.18, -0.64, -0.28, -0.54, -0.32); // lower lip!
  faceShape.bezierCurveTo(-0.62, -0.46, -0.58, -0.64, -0.42, -0.68); // chin!
  faceShape.bezierCurveTo(-0.18, -0.72, 0.05, -0.74, 0.12, -0.92); // under jaw to anterior neck
  faceShape.lineTo(0.16, -1.22); // lower front neck
  faceShape.lineTo(0.85, -1.22); // lower back neck
  faceShape.closePath();

  const headSlab = new THREE.Mesh(
    new THREE.ExtrudeGeometry(faceShape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 4 }),
    headSkinMat
  );
  headSlab.position.set(0, 0, -0.36);
  entGroup.add(headSlab);

  // 2. Sculpted Nasal Cavity & Nasopharynx Curved Chamber (carved on front sagittal face!)
  const nasalShape = new THREE.Shape();
  nasalShape.moveTo(-0.68, 0.26); // nostril interior
  nasalShape.bezierCurveTo(-0.48, 0.52, -0.28, 0.68, -0.08, 0.70); // roof of nasal cavity
  nasalShape.bezierCurveTo(0.18, 0.70, 0.36, 0.54, 0.44, 0.32); // nasopharynx curve
  nasalShape.lineTo(0.48, -0.92); // posterior pharyngeal wall down into esophagus
  nasalShape.lineTo(0.32, -0.92);
  nasalShape.lineTo(0.28, 0.12); // anterior nasopharynx wall
  nasalShape.bezierCurveTo(0.08, 0.18, -0.32, 0.18, -0.68, 0.22); // floor of nose (hard palate)
  nasalShape.closePath();

  const nasalCavMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(nasalShape, { depth: 0.12, bevelEnabled: false }), deepCavMat);
  nasalCavMesh.position.set(0, 0, -0.02);
  entGroup.add(nasalCavMesh);

  // 3 Curved Nasal Turbinates (Superior, Middle, Inferior Conchae) inside Nasal Cavity!
  [
    [-0.12, 0.56, 0.34],
    [-0.14, 0.43, 0.44],
    [-0.18, 0.30, 0.50],
  ].forEach(([tx, ty, len]) => {
    const turb = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, len, 8, 12), mucosaMat);
    turb.rotation.z = Math.PI / 2 - 0.08;
    turb.position.set(tx, ty, 0.11);
    entGroup.add(turb);
  });

  // 3. Paranasal Sinuses (Frontal Sinus in forehead + Sphenoid Sinus behind nose!) & Olfactory Bulb
  const frontalSinus = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), sinusMat);
  frontalSinus.scale.set(0.75, 1.35, 0.65);
  frontalSinus.position.set(-0.32, 0.84, 0.04);

  const sphenoidSinus = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), sinusMat);
  sphenoidSinus.scale.set(1.15, 0.9, 0.65);
  sphenoidSinus.position.set(0.26, 0.68, 0.04);

  const olfBulb = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.28, 6, 10), nerveMat);
  olfBulb.rotation.z = Math.PI / 2;
  olfBulb.position.set(-0.12, 0.76, 0.08);

  // Adenoid (Pharyngeal Tonsil on upper posterior nasopharynx wall!)
  const adenoid = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), mucosaMat);
  adenoid.scale.set(0.72, 1.35, 0.7);
  adenoid.position.set(0.38, 0.36, 0.09);

  entGroup.add(frontalSinus, sphenoidSinus, olfBulb, adenoid);

  // 4. Hard Palate (Bone) + Curved Soft Palate & Uvula + Palatine Tonsil!
  const hardPalate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.072, 0.14), boneMat);
  hardPalate.position.set(-0.22, 0.14, 0.06);

  const softPalateCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.14, 0.08),
    new THREE.Vector3(0.20, 0.08, 0.08),
    new THREE.Vector3(0.26, -0.06, 0.08), // Uvula tip hanging into oropharynx!
  ]);
  const softPalate = new THREE.Mesh(new THREE.TubeGeometry(softPalateCurve, 16, 0.045, 10, false), mucosaMat);

  const palatineTonsil = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 }));
  palatineTonsil.scale.set(0.8, 1.25, 0.65);
  palatineTonsil.position.set(0.28, -0.24, 0.11);

  entGroup.add(hardPalate, softPalate, palatineTonsil);

  // 5. Smooth Rounded Oral Cavity, Upper & Lower Teeth, Mandible Chin Bone & Sculpted Curved Tongue!
  const oralShape = new THREE.Shape();
  oralShape.moveTo(-0.54, 0.06);
  oralShape.quadraticCurveTo(-0.14, 0.14, 0.28, 0.04);
  oralShape.quadraticCurveTo(0.42, -0.18, 0.34, -0.44);
  oralShape.quadraticCurveTo(0.0, -0.52, -0.46, -0.36);
  oralShape.quadraticCurveTo(-0.58, -0.16, -0.54, 0.06);
  const oralBack = new THREE.Mesh(new THREE.ExtrudeGeometry(oralShape, { depth: 0.10, bevelEnabled: false }), deepCavMat);
  oralBack.position.set(0, 0, -0.02);
  entGroup.add(oralBack);

  // Row of upper & lower white teeth (positioned clearly in front of tongue!)
  for (let i = 0; i < 4; i++) {
    const x = -0.50 + i * 0.08;
    const upTooth = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.095, 0.08), toothMat);
    upTooth.position.set(x, 0.045, 0.13);
    const loTooth = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.088, 0.08), toothMat);
    loTooth.position.set(x + 0.01, -0.31, 0.13);
    entGroup.add(upTooth, loTooth);
  }

  // Mandible symphysis (chin bone cross-section)
  const chinBone = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.18, 8, 12), boneMat);
  chinBone.position.set(-0.42, -0.48, 0.06);
  chinBone.rotation.z = 0.25;

  // Sculpted Curved Tongue (Tip -> Body -> Base of Tongue!)
  const tongueShape = new THREE.Shape();
  tongueShape.moveTo(-0.44, -0.16); // tongue tip behind teeth
  tongueShape.bezierCurveTo(-0.22, -0.04, 0.10, -0.04, 0.22, -0.22); // dorsum & base of tongue
  tongueShape.bezierCurveTo(0.24, -0.44, 0.02, -0.58, -0.24, -0.50); // muscular floor of mouth
  tongueShape.bezierCurveTo(-0.32, -0.34, -0.38, -0.26, -0.44, -0.16);
  const tongueMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(tongueShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3 }),
    tongueMat
  );
  tongueMesh.position.set(0, 0, 0.01);
  entGroup.add(chinBone, tongueMesh);

  // 6. Epiglottis + Anterior Ringed Trachea (Airway) vs. Posterior Esophagus!
  const epiglottis = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.22, 6, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
  epiglottis.position.set(0.24, -0.56, 0.10);
  epiglottis.rotation.z = 0.32;

  const entTrachea = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.56, 16), new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.35 }));
  entTrachea.position.set(0.22, -0.94, 0.06);
  for (let r = 0; r < 5; r++) {
    const trRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 6, 16), boneMat);
    trRing.rotation.x = Math.PI / 2;
    trRing.position.set(0.22, -0.74 - r * 0.1, 0.06);
    entGroup.add(trRing);
  }

  const entEsoph = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.62, 14), mucosaMat);
  entEsoph.position.set(0.45, -0.92, 0.06);

  entGroup.add(epiglottis, entTrachea, entEsoph);

  addPin(entGroup, 'Paranasal Sinuses (Frontal & Sphenoid)', [-0.36, 0.96, 0.12], '#0284c7', 'Air-filled skull cavities lightening head weight & resonating voice; blocked drainage causes Sinusitis.');
  addPin(entGroup, 'Nasal Cavity & Turbinates', [-0.72, 0.44, 0.14], '#ec4899', '3 curved nasal conchae warm, humidify & filter air; anterior septum (Kiesselbach\'s plexus) is the #1 nosebleed site.');
  addPin(entGroup, 'Adenoid & Nasopharynx', [0.56, 0.44, 0.14], '#dc2626', 'Lymphoid tissue in the upper throat behind the nose; enlarged adenoids can block nasal breathing in children.');
  addPin(entGroup, 'Hard/Soft Palate & Uvula', [0.46, 0.06, 0.14], '#94a3b8', 'Separates nose & mouth; soft palate & uvula rise during swallowing to block food from entering the nose.');
  addPin(entGroup, 'Tongue, Teeth & Floor of Mouth', [-0.66, -0.22, 0.16], '#dc2626', 'Chewing, taste (CN VII & IX), speech articulation, and tongue motor control (Hypoglossal Nerve CN XII).');
  addPin(entGroup, 'Palatine Tonsil & Oropharynx', [0.54, -0.26, 0.16], '#e11d48', 'Paired immune lymphoid pads flanking the throat (inflamed & swollen in Tonsillitis).');
  addPin(entGroup, 'Epiglottis (Airway Valve)', [0.12, -0.58, 0.18], '#f59e0b', 'Cartilage lid folding over the larynx when swallowing so food enters the Esophagus — NOT the Trachea!');
  addPin(entGroup, 'Trachea (Front) vs. Esophagus (Back)', [0.48, -1.04, 0.16], '#0284c7', 'Essential intubation landmark: ringed Trachea (airway) sits ANTERIOR; muscular Esophagus (food) sits POSTERIOR.');

  const setParams = (params) => {
    if (params.subMode) {
      state.subMode = params.subMode;
      skinGroup.visible = state.subMode === 'skin_histology';
      handGroup.visible = state.subMode === 'hand_wrist';
      legGroup.visible = state.subMode === 'leg_knee';
      femaleReproGroup.visible = state.subMode === 'female_repro';
      maleReproGroup.visible = state.subMode === 'male_repro';
      eyeGroup.visible = state.subMode === 'eye_3d';
      earGroup.visible = state.subMode === 'ear_3d';
      entGroup.visible = state.subMode === 'nose_mouth_3d';
    }
    if (typeof params.carpalReleased === 'boolean') state.carpalReleased = params.carpalReleased;
    if (typeof params.maleCircumcised === 'boolean') {
      state.maleCircumcised = params.maleCircumcised;
      mPrepuce.visible = !state.maleCircumcised;
    }
    if (params.skinTemp) state.skinTemp = params.skinTemp;
  };

  const update = (time, dt) => {
    const k = Math.min(1, dt * 6);

    if (femaleReproGroup.visible) {
      if (!femaleStreamStarted) ensureFemaleReproLoaded();
      if (femLoadRing.visible) femLoadRing.rotation.z = time * 2.5;
    }
    if (handGroup.visible && !handRealLoaded) ensureRealHandLoaded();
    if (legGroup.visible && !legRealLoaded) ensureRealLegLoaded();

    // Live Skin Thermoregulation Animation (Sweating + Vasodilation vs. Goosebumps + Vasoconstriction!)
    if (skinGroup.visible) {
      const isHot = state.skinTemp === 'hot';
      const isCold = state.skinTemp === 'cold';

      // 1. Sweat droplets produced INSIDE coiled Eccrine Gland -> travel up duct -> bead ON the skin surface & evaporate!
      surfaceSweatPool.visible = isHot;
      if (isHot) {
        const pulse = 0.85 + Math.sin(time * 2.5) * 0.15;
        surfaceSweatPool.scale.setScalar(pulse);
      }
      sweatDrops.forEach((d) => {
        d.mesh.visible = isHot;
        if (isHot) {
          d.phase = (d.phase + dt * 0.42) % 1.0;
          ductCurve.getPointAt(d.phase, d.mesh.position);
          d.mesh.scale.setScalar(0.85 + Math.sin(d.phase * Math.PI) * 0.35);
        }
      });

      vaporDrops.forEach((v) => {
        v.mesh.visible = isHot;
        if (isHot) {
          v.phase = (v.phase + dt * 0.34) % 1.0;
          // Spread outward across the Epidermis surface as glossy sweat beads, then evaporate gently off the skin!
          const r = v.spread * (0.25 + v.phase * 1.15);
          const lift = v.phase > 0.65 ? (v.phase - 0.65) * 0.38 : 0.012;
          v.mesh.position.set(
            0.22 + Math.cos(v.angle) * r,
            0.97 + lift,
            0.34 + Math.sin(v.angle) * r * 0.72
          );
          const sc = v.phase < 0.2 ? v.phase * 5 : 1.0 - (v.phase - 0.2) * 0.75;
          v.mesh.scale.set(sc * 1.15, sc * 0.55, sc * 1.15);
          v.mesh.material.opacity = (1 - v.phase) * 0.85;
        }
      });

      // 2. Hair erection (Goosebumps when Cold!) & Arrector Pili contraction!
      const targetHairRot = isCold ? 0.24 : isHot ? -0.1 : 0.0;
      hairPivots.forEach((hp) => {
        hp.rotation.z = THREE.MathUtils.lerp(hp.rotation.z, targetHairRot, k);
      });
      arrectorMuscles.forEach((am) => {
        const sc = isCold ? 1.35 : 0.95;
        am.scale.set(sc, isCold ? 0.82 : 1.0, sc);
      });

      // 3. Dermal Vasodilation (Hot -> wider bright vessels) vs. Vasoconstriction (Cold -> narrower)
      const targetVasc = isHot ? 1.18 : isCold ? 0.82 : 1.0;
      skinArtMesh.scale.set(1, targetVasc, targetVasc);
      skinVeinMesh.scale.set(1, targetVasc, targetVasc);
    }

    if (eyeGroup.visible) {
      // Animate golden photons traveling along the 3 refracted light rays -> focusing sharply on the Fovea!
      lightPhotons.forEach((p) => {
        p.phase = (p.phase + dt * 0.55) % 1.0;
        p.curve.getPointAt(p.phase, p.mesh.position);
      });
    }

    if (earGroup.visible) {
      // Live sound waves traveling down Ear Canal & vibrating Eardrum + Ossicles!
      soundWaves.forEach((w) => {
        w.phase = (w.phase + dt * 0.65) % 1.0;
        canalCurve.getPointAt(w.phase, w.mesh.position);
        w.mesh.scale.setScalar(0.6 + w.phase * 0.7);
        w.mesh.material.opacity = (1 - w.phase) * 0.85;
      });
      const vib = Math.sin(time * 22) * 0.012;
      eardrum.position.x = -0.1 + vib;
      ossicleGroup.rotation.z = vib * 2.5;
    }

    if (handGroup.visible) {
      const split = state.carpalReleased ? 0.38 : 0.21;
      tclLeft.position.x = THREE.MathUtils.lerp(tclLeft.position.x, -split, k);
      tclRight.position.x = THREE.MathUtils.lerp(tclRight.position.x, split, k);
      nerveMat.emissiveIntensity = state.carpalReleased ? 0.8 + Math.sin(time * 4) * 0.25 : 0.3;
    }
  };

  const getTelemetry = () => ({ subMode: state.subMode, carpalReleased: state.carpalReleased });

  const getCameraForSubMode = (sub) => {
    const map = {
      skin_histology: { pos: [0.68, 0.55, 4.65], target: [0.46, 0.34, 0] },
      ear_3d: { pos: [0.62, 0.12, 4.85], target: [0.50, -0.04, 0] },
      male_repro: { pos: [0.58, 0.14, 4.35], target: [0.36, -0.06, 0] },
      nose_mouth_3d: { pos: [0.48, 0.05, 4.35], target: [0.40, -0.08, 0] },
      female_repro: { pos: [0.32, 0.28, 3.25], target: [0.05, 0.08, 0.0] },
      eye_3d: { pos: [0.45, 0.08, 4.35], target: [0.38, 0.0, 0] },
      hand_wrist: { pos: [0.48, 0.08, 4.25], target: [0.40, -0.08, 0] },
      leg_knee: { pos: [0.55, 0.02, 4.65], target: [0.45, -0.14, 0] },
    };
    return map[sub] || map.skin_histology;
  };

  return {
    root,
    update,
    setParams,
    getTelemetry,
    getCameraForSubMode,
    get defaultCamera() {
      return getCameraForSubMode(state.subMode);
    },
  };
}
