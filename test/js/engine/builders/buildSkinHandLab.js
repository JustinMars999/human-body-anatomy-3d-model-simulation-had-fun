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
    showMuscles: true,
    eyeMode: 'gaze', // 'gaze' (6 Extraocular Muscles + CN III/IV/VI Palsy) | 'cutaway' (Optics Cross-Section)
    eyeGaze: 'center', // 'center' | 'right' | 'left' | 'up_right' | 'up_left' | 'down_right' | 'down_left' | 'up' | 'down'
    eyePalsy: 'normal', // 'normal' | 'cn3' | 'cn4' | 'cn6'
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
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

  const handMuscleMats = [];
  const carpalOverlayGroup = new THREE.Group();
  handGroup.add(carpalOverlayGroup);

  let handRealLoaded = false;
  const ensureRealHandLoaded = () => {
    if (handRealLoaded) return;
    handRealLoaded = true;
    loadZAnatomyBody()
      .then((scene) => {
        // STRICT hand-only filter (27 real hand bones + intrinsic palmar muscles ONLY — NEVER matches leg flexor digitorum!)
        const handRx =
          /^(Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum)|metacarpal bone|phalanx of .* finger of hand|abductor pollicis brevis|flexor pollicis brevis|opponens pollicis|adductor pollicis|abductor digiti minimi of hand|flexor digiti minimi.*hand|opponens digiti minimi|lumbrical.*hand|interosse.*hand/i;
        const subset = buildZAnatomySubset(scene, (_raw, clean) => handRx.test(clean), {
          targetHeight: 2.25,
          targetCenter: [0.0, 0.04, -0.04],
          rotateZ: Math.PI, // TRUE anatomical upright: fingertips +Y, PALM facing anterior (+Z)!
          rotateY: Math.PI * 0.08,
          sideFilter: 'left',
          materialFn: (clean) => {
            const isMuscle = /pollicis|digiti|lumbrical|interosse/i.test(clean);
            if (isMuscle) {
              const mm = new THREE.MeshPhysicalMaterial({
                color: 0xb8383c,
                map: textures.muscle,
                roughness: 0.42,
                clearcoat: 0.1,
                transparent: true,
                opacity: state.showMuscles ? 0.78 : 0.12,
                depthWrite: state.showMuscles,
              });
              handMuscleMats.push(mm);
              return mm;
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

          // Precision-align & scale Carpal Tunnel Overlay right onto the REAL Z-Anatomy Carpal Bones!
          subset.updateMatrixWorld(true);
          const carpalBox = new THREE.Box3();
          const handBox = new THREE.Box3().setFromObject(subset);
          let foundCarpal = false;
          subset.traverse((ch) => {
            if (ch.isMesh && /^(Capitate|Hamate|Lunate|Scaphoid|Trapezium|Trapezoid|Triquetrum|Pisiform)/i.test(ch.name)) {
              carpalBox.expandByObject(ch);
              foundCarpal = true;
            }
          });
          if (foundCarpal) {
            const cCenter = new THREE.Vector3();
            const cSize = new THREE.Vector3();
            carpalBox.getCenter(cCenter);
            carpalBox.getSize(cSize);
            // Rebuild carpalOverlayGroup scale proportionally to actual carpal wrist width (~0.62 units)!
            const wristScale = THREE.MathUtils.clamp(cSize.x / 0.56, 0.75, 1.35);
            carpalOverlayGroup.scale.setScalar(wristScale);
            carpalOverlayGroup.position.set(
              cCenter.x,
              cCenter.y + 0.54 * wristScale,
              carpalBox.max.z - 0.04 * wristScale
            );
          }
        }
      })
      .catch(() => {});
  };

  // Median Nerve (entering Carpal Tunnel & branching cleanly into Thumb, Index, Middle & Lateral Ring Finger!)
  const medMain = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, -1.05, 0.06),
        new THREE.Vector3(0.0, -0.54, 0.075),
        new THREE.Vector3(-0.02, -0.18, 0.075),
      ]),
      20,
      0.024,
      10,
      false
    ),
    nerveMat
  );
  medMain.userData.anatomyLabel = 'Median Nerve (Compressed inside Carpal Tunnel)';
  carpalOverlayGroup.add(medMain);
  // Left hand upright palm-forward: Thumb is on -X (radial), Pinky is on +X (ulnar)!
  [-0.36, -0.18, 0.0, 0.16].forEach((tx, idx) => {
    const br = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.02, -0.18, 0.075),
          new THREE.Vector3(tx * 0.78, idx === 0 ? -0.02 : 0.16, 0.065),
          new THREE.Vector3(tx, idx === 0 ? 0.18 : 0.52, 0.05),
        ]),
        14,
        0.011,
        8,
        false
      ),
      nerveMat
    );
    br.userData.anatomyLabel = 'Palmar Digital Branches of Median Nerve (Thumb · Index · Middle · Lateral Ring)';
    carpalOverlayGroup.add(br);
  });

  // Superficial Palmar Arterial Arch (Radial + Ulnar Anastomosis across the palm!)
  const palmArch = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, -0.95, 0.05),
        new THREE.Vector3(-0.20, -0.50, 0.07),
        new THREE.Vector3(-0.06, -0.16, 0.08),
        new THREE.Vector3(0.14, -0.16, 0.08),
        new THREE.Vector3(0.24, -0.50, 0.07),
        new THREE.Vector3(0.22, -0.95, 0.05),
      ]),
      30,
      0.014,
      8,
      false
    ),
    artMat
  );
  palmArch.userData.anatomyLabel = 'Superficial Palmar Arterial Arch (Radial & Ulnar Arteries)';
  carpalOverlayGroup.add(palmArch);

  const ligMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.28, clearcoat: 0.14, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const tclLeft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.04), ligMat);
  tclLeft.position.set(-0.13, -0.54, 0.12);
  tclLeft.userData.anatomyLabel = 'Transverse Carpal Ligament (Flexor Retinaculum — Radial Half)';
  const tclRight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.04), ligMat);
  tclRight.position.set(0.13, -0.54, 0.12);
  tclRight.userData.anatomyLabel = 'Transverse Carpal Ligament (Flexor Retinaculum — Ulnar Half)';
  carpalOverlayGroup.add(tclLeft, tclRight);

  // Clickable 3D Labels for EVERY Hand Structure!
  addPin(handGroup, 'Lumbrical Muscles & Real Phalanges', [-0.45, 0.34, 0.14], '#dc2626', '4 intrinsic hand muscles that flex the MCP knuckles while extending the finger IP joints (writing & surgical suturing precision!).');
  addPin(handGroup, 'Flexor Tendons & Palmar Arch', [0.28, 0.72, 0.14], '#e11d48', '9 flexor tendons (FDS, FDP, FPL) pass through the Carpal Tunnel; Superficial Palmar Arch supplies the digits (Allen test!).');
  addPin(handGroup, 'Thenar Eminence (Abductor Pollicis Brevis)', [-0.56, -0.14, 0.16], '#dc2626', 'Thumb-base muscle group supplied by the Median Nerve recurrent branch; wastes away in severe Carpal Tunnel Syndrome.');
  addPin(handGroup, 'Transverse Carpal Ligament', [0.54, -0.44, 0.20], '#0284c7', 'Tough fibrous roof of the Carpal Tunnel; click "Release Carpal Ligament" below to divide it surgically and decompress the Median Nerve!');
  addPin(handGroup, 'Median Nerve (Carpal Tunnel)', [0.02, -0.32, 0.18], '#eab308', 'Supplies sensation to thumb, index, middle & lateral ring finger + Thenar motor function. Compressed in Carpal Tunnel Syndrome!');
  addPin(handGroup, 'Distal Radius, Ulna & FCU', [0.46, -0.96, 0.16], '#94a3b8', 'Real CT Radius (lateral/thumb side — Colles\' fracture!) and Ulna (medial/pinky side — FCU inserts onto Pisiform).');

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

  const legMuscleMats = [];
  const legOverlayGroup = new THREE.Group();
  legGroup.add(legOverlayGroup);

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
              const mm = new THREE.MeshPhysicalMaterial({
                color: 0xbd3a3d,
                map: textures.muscle,
                roughness: 0.42,
                clearcoat: 0.1,
                transparent: true,
                opacity: state.showMuscles ? 0.62 : 0.08,
                depthWrite: false,
              });
              legMuscleMats.push(mm);
              return mm;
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

          // Dynamically route Femoral->Popliteal->Dorsalis Pedis Artery & Sciatic->Common Fibular Nerve onto the REAL Z-Anatomy leg bounds!
          subset.updateMatrixWorld(true);
          const legBox = new THREE.Box3().setFromObject(subset);
          const cx = (legBox.min.x + legBox.max.x) * 0.5;
          const kneeY = legBox.min.y + (legBox.max.y - legBox.min.y) * 0.49;
          const ankleY = legBox.min.y + (legBox.max.y - legBox.min.y) * 0.08;
          const topY = legBox.max.y - 0.12;

          // Clear fallback tubes and rebuild flush to real CT leg!
          while (legOverlayGroup.children.length > 0) legOverlayGroup.remove(legOverlayGroup.children[0]);

          const realArtCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(cx - 0.12, topY, legBox.max.z * 0.25),
            new THREE.Vector3(cx - 0.10, (topY + kneeY) * 0.5, 0.02),
            new THREE.Vector3(cx - 0.01, kneeY, legBox.min.z * 0.42), // Popliteal behind knee!
            new THREE.Vector3(cx + 0.02, (kneeY + ankleY) * 0.55, 0.06), // Anterior tibial
            new THREE.Vector3(cx - 0.01, ankleY + 0.08, legBox.max.z * 0.36),
            new THREE.Vector3(cx - 0.02, legBox.min.y + 0.12, legBox.max.z * 0.85), // Dorsalis Pedis on dorsum of foot!
          ]);
          const realArt = new THREE.Mesh(new THREE.TubeGeometry(realArtCurve, 44, 0.020, 10, false), artMat);
          realArt.userData.anatomyLabel = 'Femoral → Popliteal → Anterior Tibial → Dorsalis Pedis Artery';

          // Left leg: Lateral (Fibula) is at +X! Common Fibular Nerve wraps laterally around Fibular Neck!
          const realNerveCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(cx + 0.02, topY, legBox.min.z * 0.48),
            new THREE.Vector3(cx + 0.04, kneeY + 0.12, legBox.min.z * 0.46), // Sciatic bifurcating in popliteal fossa
            new THREE.Vector3(cx + 0.17, kneeY - 0.16, -0.01), // Common Fibular wrapping around LATERAL Fibular Neck!
            new THREE.Vector3(cx + 0.14, (kneeY + ankleY) * 0.5, 0.07),
            new THREE.Vector3(cx + 0.06, ankleY + 0.06, legBox.max.z * 0.34),
          ]);
          const realNerve = new THREE.Mesh(new THREE.TubeGeometry(realNerveCurve, 36, 0.018, 10, false), nerveMat);
          realNerve.userData.anatomyLabel = 'Sciatic → Common Fibular Nerve (Wraps Lateral Fibular Neck!)';

          // Tibial Nerve descending posteriorly behind medial malleolus (Tarsal Tunnel!)
          const tibialNerveCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(cx + 0.04, kneeY + 0.12, legBox.min.z * 0.46),
            new THREE.Vector3(cx - 0.01, (kneeY + ankleY) * 0.5, legBox.min.z * 0.36),
            new THREE.Vector3(cx - 0.08, ankleY, -0.04),
          ]);
          const tibialNerve = new THREE.Mesh(new THREE.TubeGeometry(tibialNerveCurve, 26, 0.016, 8, false), nerveMat);
          tibialNerve.userData.anatomyLabel = 'Tibial Nerve (Posterior Compartment & Tarsal Tunnel)';

          // ACL & MCL Knee Ligaments seated inside the real intercondylar notch
          const realAcl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.19, 8), tendonMat);
          realAcl.position.set(cx, kneeY - 0.01, 0.0);
          realAcl.rotation.z = 0.42;
          realAcl.userData.anatomyLabel = 'Anterior Cruciate Ligament (ACL — Prevents Anterior Tibial Slide)';

          const realMcl = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.28, 0.06), tendonMat);
          realMcl.position.set(cx - 0.14, kneeY - 0.02, 0.01);
          realMcl.userData.anatomyLabel = 'Medial Collateral Ligament (MCL — Unhappy Triad)';

          legOverlayGroup.add(realArt, realNerve, tibialNerve, realAcl, realMcl);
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
  legOverlayGroup.add(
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
  // SUB-MODE 5: REAL NIH CT MALE PELVIS, BLADDER & PROSTATE + UROGENITAL ANATOMY!
  // Streams genuine Visible Human Male CT meshes: Urinary Bladder, Prostate Gland,
  // and Sagittal-Clipped Male Bony Pelvis (Pubic Symphysis & Sacrum landmark!),
  // seamlessly integrated with lobulated Seminal Vesicles, Rectum (DRE landmark),
  // Paired Testes & Epididymis, Vas Deferens, S-curved Urethra & Before/After Toggle!
  // =========================================================================
  const maleReproGroup = new THREE.Group();
  maleReproGroup.visible = false;
  root.add(maleReproGroup);

  const maleCcfHolder = new THREE.Group();
  const MALE_SCALE = 11.4;
  // Exact NIH Male Bladder/Prostate center in meters (rotated -90° around Y so Anterior = -X, Posterior = +X!)
  const MALE_ORIGIN = new THREE.Vector3(-0.005, 0.022, -0.012);
  maleCcfHolder.scale.setScalar(MALE_SCALE);
  maleCcfHolder.rotation.y = -Math.PI / 2; // Classic sagittal view: Anterior (-X), Posterior (+X)
  maleCcfHolder.position.set(0.08, 0.24, 0);
  maleReproGroup.add(maleCcfHolder);

  const malePelvisClipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.04);
  const maleFallbackPelvis = new THREE.Group();
  maleReproGroup.add(maleFallbackPelvis);

  let maleStreamStarted = false;
  const ensureMaleReproLoaded = () => {
    if (maleStreamStarted) return;
    maleStreamStarted = true;

    const addNihMalePart = (cfg) => {
      loadNihAlignedOrgan(cfg)
        .then((model) => {
          model.position.sub(MALE_ORIGIN);
          maleCcfHolder.add(model);
          if (cfg.hideFallback) maleFallbackPelvis.visible = false;
        })
        .catch(() => {});
    };

    // 1. REAL NIH CT Male Urinary Bladder
    addNihMalePart({
      url: NIH_ORGANS.bladder.url,
      tr: NIH_ORGANS.bladder.tr,
      dim: NIH_ORGANS.bladder.dim,
      name: 'Urinary Bladder (NIH Visible Human Male CT)',
      hideFallback: true,
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xe68a73,
          roughness: 0.36,
          clearcoat: 0.16,
          transparent: true,
          opacity: 0.90,
        }),
    });

    // 2. REAL NIH CT Male Prostate Gland (Directly beneath bladder neck!)
    addNihMalePart({
      url: NIH_ORGANS.prostate.url,
      tr: NIH_ORGANS.prostate.tr,
      dim: NIH_ORGANS.prostate.dim,
      name: 'Prostate Gland (NIH Visible Human Male CT)',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xd97380,
          roughness: 0.34,
          clearcoat: 0.18,
        }),
    });

    // 3. REAL NIH CT Male Bony Pelvis (Sagittal-clipped translucent ivory showing Pubic Symphysis & Sacrum!)
    addNihMalePart({
      url: NIH_ORGANS.pelvis.url,
      tr: NIH_ORGANS.pelvis.tr,
      dim: NIH_ORGANS.pelvis.dim,
      name: 'Male Bony Pelvis — Pubic Symphysis & Sacrum (NIH CT)',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xebe1c9,
          map: textures.bone,
          roughness: 0.48,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          side: THREE.DoubleSide,
          clippingPlanes: [malePelvisClipPlane],
        }),
    });
  };

  const bladMat = new THREE.MeshStandardMaterial({ color: 0xe68a73, roughness: 0.42 });
  const prostMat = new THREE.MeshPhysicalMaterial({ color: 0xd97380, roughness: 0.36, clearcoat: 0.14 });
  const testisMat = new THREE.MeshPhysicalMaterial({ color: 0xf1d5dc, roughness: 0.34, clearcoat: 0.18 });
  const scrotumMat = new THREE.MeshPhysicalMaterial({ color: 0xebb99c, roughness: 0.48, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  const shaftSkinMat = new THREE.MeshPhysicalMaterial({ color: 0xecb89a, roughness: 0.44, clearcoat: 0.08, transparent: true, opacity: 0.78, depthWrite: false });
  const prepuceSleeveMat = new THREE.MeshPhysicalMaterial({ color: 0xecb89a, roughness: 0.44, clearcoat: 0.08, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false });
  const glansCleanMat = new THREE.MeshPhysicalMaterial({ color: 0xd27e88, roughness: 0.34, clearcoat: 0.22 });
  const rectumMat = new THREE.MeshPhysicalMaterial({ color: 0xd89f82, roughness: 0.5, transparent: true, opacity: 0.44 });

  // Fallback Bladder/Prostate/Pubic Bone (hidden automatically once real NIH CT Male Bladder/Prostate/Pelvis load!)
  const pubicBone = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 8, 14), boneMat);
  pubicBone.position.set(-0.36, 0.38, 0);
  pubicBone.rotation.z = 0.48;
  const mBlad = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), bladMat);
  mBlad.scale.set(1.16, 0.90, 0.86);
  mBlad.position.set(0.10, 0.48, 0);
  const mProst = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 16), prostMat);
  mProst.position.set(0.14, 0.12, 0);
  maleFallbackPelvis.add(pubicBone, mBlad, mProst);

  // Note: Real NIH CT Prostate GLB already includes the authentic Seminal Vesicles & Ampullae!
  const semVesGroup = new THREE.Group();

  // Smooth Perineal / Corpus Spongiosum Bulb connecting pelvic floor continuously to shaft root!
  const bulbBridge = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.12, 0.04, 0),
        new THREE.Vector3(-0.02, -0.09, 0),
        new THREE.Vector3(-0.26, -0.02, 0),
        new THREE.Vector3(-0.46, 0.06, 0),
      ]),
      18,
      0.145,
      16,
      false
    ),
    shaftSkinMat
  );
  bulbBridge.userData.anatomyLabel = 'Bulb of Corpus Spongiosum & Urogenital Diaphragm';

  // Posterior Rectum Landmark (shows why prostate peripheral zone is palpable posteriorly on DRE!)
  const mRectum = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.68, 0.78, 0),
        new THREE.Vector3(0.62, 0.18, 0),
        new THREE.Vector3(0.56, -0.45, 0),
      ]),
      20,
      0.18,
      16,
      false
    ),
    rectumMat
  );
  mRectum.userData.anatomyLabel = 'Rectum (Posterior Landmark for Digital Rectal Exam)';

  // Smooth Continuous Spline-Interpolated Shaft + Rounded Corona & Glans (Zero overlapping lips or hard edges!)
  const shaftGroup = new THREE.Group();
  shaftGroup.position.set(-0.56, -0.18, 0);
  shaftGroup.rotation.z = -0.34;

  const smoothLathe = (ctrlPts, segs = 28, radial = 36) => {
    const curve = new THREE.SplineCurve(ctrlPts.map(([r, y]) => new THREE.Vector2(r, y)));
    return new THREE.LatheGeometry(curve.getPoints(segs), radial);
  };

  const mShaft = new THREE.Mesh(
    smoothLathe([
      [0.205, 0.44],
      [0.188, 0.16],
      [0.176, -0.14],
      [0.168, -0.40],
    ]),
    shaftSkinMat
  );
  mShaft.userData.anatomyLabel = 'Corpora Cavernosa & Shaft Skin';

  const mGlans = new THREE.Mesh(
    smoothLathe([
      [0.168, -0.40],
      [0.194, -0.45],
      [0.196, -0.54],
      [0.172, -0.68],
      [0.118, -0.79],
      [0.052, -0.85],
      [0.004, -0.865],
    ]),
    glansCleanMat
  );
  mGlans.userData.anatomyLabel = 'Glans (Distal Expansion of Corpus Spongiosum)';

  // Flush continuous outer Prepuce sleeve (starts seamlessly at r=0.169, y=-0.40 — ZERO jutting overlap lip!)
  const mPrepuce = new THREE.Mesh(
    smoothLathe([
      [0.169, -0.40],
      [0.206, -0.49],
      [0.205, -0.64],
      [0.165, -0.80],
      [0.108, -0.90],
      [0.068, -0.94],
    ]),
    prepuceSleeveMat
  );
  mPrepuce.userData.anatomyLabel = 'Intact Prepuce (Foreskin — Toggle Before/After Below)';

  shaftGroup.add(mShaft, mGlans, mPrepuce);

  // Smooth Anatomically Tapered Scrotal Pouch (LatheGeometry merging seamlessly into perineum — NOT a detached egg!)
  const scrotumPts = [
    new THREE.Vector2(0.01, -0.54),
    new THREE.Vector2(0.20, -0.50),
    new THREE.Vector2(0.32, -0.34),
    new THREE.Vector2(0.33, -0.10),
    new THREE.Vector2(0.27, 0.16),
    new THREE.Vector2(0.22, 0.36),
    new THREE.Vector2(0.26, 0.50),
  ];
  const mScrotum = new THREE.Mesh(new THREE.LatheGeometry(scrotumPts, 32), scrotumMat);
  mScrotum.scale.set(0.95, 1.0, 1.16);
  mScrotum.position.set(-0.20, -0.52, 0);
  mScrotum.userData.anatomyLabel = 'Scrotum & Dartos Muscle (Thermoregulatory Pouch ~35°C)';
  maleReproGroup.add(mScrotum);

  const spermaticCordMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b89c,
    roughness: 0.45,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });

  [-1, 1].forEach((side) => {
    const zPos = side * 0.175;
    const yDrop = side > 0 ? -0.045 : 0.02;

    // Anatomically Proportioned Ovoid Testis (Tunica Albuginea)
    const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 18), testisMat);
    tMesh.scale.set(0.84, 1.18, 0.76);
    tMesh.position.set(-0.22, -0.74 + yDrop, zPos);
    tMesh.rotation.z = -0.12;
    tMesh.userData.anatomyLabel = side > 0 ? 'Left Testis (Tunica Albuginea & Seminiferous Tubules)' : 'Right Testis';

    // Tightly Hugging Sculpted Comma-Shaped Epididymis (Caput/Head on superior pole -> slender Corpus -> Cauda!)
    const epiHead = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), prostMat);
    epiHead.scale.set(1.15, 0.85, 0.85);
    epiHead.position.set(-0.18, -0.54 + yDrop, zPos);
    epiHead.userData.anatomyLabel = 'Epididymis — Head (Caput)';

    const epiBody = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.18, -0.54 + yDrop, zPos),
          new THREE.Vector3(-0.085, -0.66 + yDrop, zPos),
          new THREE.Vector3(-0.085, -0.82 + yDrop, zPos),
          new THREE.Vector3(-0.14, -0.90 + yDrop, zPos),
        ]),
        20,
        0.028,
        10,
        false
      ),
      prostMat
    );
    epiBody.userData.anatomyLabel = 'Epididymis — Body & Tail (Sperm Maturation & Storage)';

    // Vas Deferens ascending inside translucent Spermatic Cord sheath -> looping over Bladder into real NIH Prostate!
    const vasCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, -0.90 + yDrop, zPos),
      new THREE.Vector3(-0.14, -0.26, zPos * 0.88),
      new THREE.Vector3(-0.34, 0.44, zPos * 0.65),
      new THREE.Vector3(-0.10, 0.78, zPos * 0.48),
      new THREE.Vector3(0.24, 0.72, zPos * 0.34),
      new THREE.Vector3(0.30, 0.34, zPos * 0.22),
      new THREE.Vector3(0.14, 0.18, zPos * 0.12),
    ]);
    const vasMesh = new THREE.Mesh(new THREE.TubeGeometry(vasCurve, 44, 0.017, 10, false), artMat);
    vasMesh.userData.anatomyLabel = 'Vas Deferens (Ductus Deferens)';

    // Translucent Spermatic Cord fascia wrapping the lower ascending Vas Deferens
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, -0.54 + yDrop, zPos),
      new THREE.Vector3(-0.14, -0.22, zPos * 0.88),
      new THREE.Vector3(-0.26, 0.16, zPos * 0.75),
    ]);
    const cordSheath = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 16, 0.048, 10, false), spermaticCordMat);
    cordSheath.userData.anatomyLabel = 'Spermatic Cord (Vas Deferens, Testicular Artery & Pampiniform Plexus)';

    maleReproGroup.add(tMesh, epiHead, epiBody, vasMesh, cordSheath);
  });

  const mUrethra = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.12, 0.34, 0),
        new THREE.Vector3(0.13, 0.12, 0),
        new THREE.Vector3(0.02, -0.09, 0),
        new THREE.Vector3(-0.26, -0.04, 0),
        new THREE.Vector3(-0.52, -0.14, 0),
        new THREE.Vector3(-0.70, -0.52, 0),
        new THREE.Vector3(-0.84, -0.92, 0),
      ]),
      36,
      0.025,
      10,
      false
    ),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28 })
  );
  mUrethra.userData.anatomyLabel = 'Male Urethra (Prostatic → Membranous → Spongy)';

  maleReproGroup.add(semVesGroup, bulbBridge, mRectum, shaftGroup, mUrethra);

  addPin(maleReproGroup, 'Vas Deferens (Spermatic Cord)', [-0.46, 0.94, 0.10], '#dc2626', 'Muscular duct looping through the Inguinal Canal over the pubic bone & bladder to reach the Ejaculatory Duct.');
  addPin(maleReproGroup, 'Urinary Bladder (NIH Visible Human CT)', [0.12, 0.84, 0.12], '#d97706', 'Real CT-reconstructed muscular urine reservoir sitting directly behind the Pubic Symphysis and superior to the Prostate.');
  addPin(maleReproGroup, 'Seminal Vesicles (Lobulated)', [0.68, 0.50, 0.12], '#ec4899', 'Produce ~60–70% of alkaline fructose-rich seminal fluid joining the Vas Deferens at the Ejaculatory Duct.');
  addPin(maleReproGroup, 'Prostate Gland (NIH CT) & Rectum', [0.64, 0.08, 0.14], '#e11d48', 'Real CT prostate encircling the prostatic urethra directly anterior to the Rectum (allowing DRE palpation of the posterior peripheral zone).');
  addPin(maleReproGroup, 'Male Bony Pelvis (Pubic Symphysis · NIH CT)', [-0.66, 0.40, 0.14], '#94a3b8', 'Real hemisected CT male pelvis showing narrow subpubic angle (<70°) & pubic symphysis anterior to the bladder.');
  addPin(maleReproGroup, 'Urethra & Glans (Before / After)', [-0.96, -0.82, 0.16], '#0284c7', 'Shared urinary & reproductive canal; toggle Before vs. After Circumcision below to compare intact prepuce vs. uncovered glans!');
  addPin(maleReproGroup, 'Paired Testes, Epididymis & Scrotum', [0.16, -0.96, 0.26], '#b91c1c', 'Paired male gonads (Left normally hangs slightly lower than Right!) producing sperm & testosterone; Epididymis matures sperm; Scrotum maintains ~35°C.');

  // =========================================================================
  // SUB-MODE 6: HUMAN EYE 3D LAB — DUAL MODE:
  //   A) 'gaze' (DEFAULT): 6-Muscle Extraocular Gaze & CN III / IV / VI Palsy Lab!
  //   B) 'cutaway': Optics Cross-Section with Live Refracting Light Rays!
  // =========================================================================
  const eyeGroup = new THREE.Group();
  eyeGroup.visible = false;
  root.add(eyeGroup);

  const eyeCutawayGroup = new THREE.Group();
  eyeCutawayGroup.visible = false;
  eyeGroup.add(eyeCutawayGroup);

  const eyeGazeGroup = new THREE.Group();
  eyeGazeGroup.visible = true;
  eyeGroup.add(eyeGazeGroup);

  // --- MODE A: PHOTOREALISTIC 3D RIGHT EYEBALL + ALL 6 EXTRAOCULAR MUSCLES + TROCHLEA PULLEY! ---
  function makeIrisTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 22, 128, 128, 122);
    g.addColorStop(0.0, '#1c120c');
    g.addColorStop(0.28, '#4a2b17');
    g.addColorStop(0.55, '#6b3e22');
    g.addColorStop(0.84, '#3d2212');
    g.addColorStop(1.0, '#18100c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(218, 152, 88, 0.28)' : 'rgba(28, 14, 8, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 32, 128 + Math.sin(a) * 32);
      ctx.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const eyeBallPivot = new THREE.Group();
  eyeBallPivot.position.set(0.0, 0.0, 0.26);
  eyeGazeGroup.add(eyeBallPivot);

  const gazeScleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xfaf7f2,
    roughness: 0.18,
    clearcoat: 0.78,
    clearcoatRoughness: 0.12,
  });
  // Sclera sphere with an exact anterior Corneal Limbus opening (+Z pole) so sclera NEVER clips into the iris or pupil!
  const gazeGlobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 44, 32, 0, Math.PI * 2, Math.PI * 0.145, Math.PI * 0.855),
    gazeScleraMat
  );
  gazeGlobe.rotation.x = Math.PI / 2;
  gazeGlobe.userData.anatomyLabel = 'Sclera & Eyeball Globe (Right Eye — Rotates Across 6 Cardinal Gazes)';
  eyeBallPivot.add(gazeGlobe);

  // Dark posterior chamber backing + radial brown-amber Iris + deep obsidian jet-black Pupil + corneal specular catchlight!
  const gazeIrisBack = new THREE.Mesh(
    new THREE.CircleGeometry(0.315, 36),
    new THREE.MeshBasicMaterial({ color: 0x050608 })
  );
  gazeIrisBack.position.set(0, 0, 0.606);
  eyeBallPivot.add(gazeIrisBack);

  const gazeIris = new THREE.Mesh(
    new THREE.CircleGeometry(0.30, 40),
    new THREE.MeshStandardMaterial({ map: makeIrisTexture(), roughness: 0.36, metalness: 0.04 })
  );
  gazeIris.position.set(0, 0, 0.614);
  gazeIris.userData.anatomyLabel = 'Iris (Pupillary Sphincter CN III · Dilator Sympathetic)';
  eyeBallPivot.add(gazeIris);

  const gazePupil = new THREE.Mesh(
    new THREE.CircleGeometry(0.115, 32),
    new THREE.MeshBasicMaterial({ color: 0x030406 })
  );
  gazePupil.position.set(0, 0, 0.622);
  gazePupil.userData.anatomyLabel = 'Pupil (Dilates to Blown Mydriasis in CN III Palsy!)';
  eyeBallPivot.add(gazePupil);

  const gazeCatchlight = new THREE.Mesh(
    new THREE.CircleGeometry(0.032, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, depthWrite: false })
  );
  gazeCatchlight.position.set(-0.075, 0.085, 0.725);
  eyeBallPivot.add(gazeCatchlight);

  const gazeCornea = new THREE.Mesh(
    new THREE.SphereGeometry(0.355, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.44),
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.04, clearcoat: 1.0, transparent: true, opacity: 0.14, depthWrite: false })
  );
  gazeCornea.rotation.x = Math.PI / 2;
  gazeCornea.position.set(0, 0, 0.455);
  gazeCornea.userData.anatomyLabel = 'Cornea (Clear Avascular Anterior Refractive Dome)';
  eyeBallPivot.add(gazeCornea);

  // Posterior Optic Nerve (CN II) + Annulus of Zinn Origin Ring (fixed in orbit at z = -1.48)
  const gazeOpticNerve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 1.25, 18),
    nerveMat
  );
  gazeOpticNerve.rotation.x = Math.PI / 2;
  gazeOpticNerve.position.set(0.16, -0.04, -1.02);
  gazeOpticNerve.userData.anatomyLabel = 'Optic Nerve (CN II — Visual Pathway to Occipital Lobe)';
  eyeGazeGroup.add(gazeOpticNerve);

  const annulusRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.042, 12, 28),
    tendonMat
  );
  annulusRing.position.set(0.16, 0.0, -1.48);
  annulusRing.userData.anatomyLabel = 'Annulus of Zinn (Common Tendinous Ring Origin for Rectus Muscles)';
  eyeGazeGroup.add(annulusRing);

  // Fibrocartilaginous TROCHLEA Pulley at superomedial orbital roof (+X = Medial/Nose for Right Eye!)
  const trochleaPos = new THREE.Vector3(0.62, 0.66, 0.34);
  const trochleaRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.028, 10, 20),
    tendonMat
  );
  trochleaRing.position.copy(trochleaPos);
  trochleaRing.rotation.set(0.35, 0.65, 0);
  trochleaRing.userData.anatomyLabel = 'Trochlea Pulley (Redirects Superior Oblique Tendon — CN IV!)';
  eyeGazeGroup.add(trochleaRing);

  // Subtle Upper Eyelid Ptosis Hood (visible when CN III Palsy drops the Levator Palpebrae Superioris!)
  const ptosisLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.735, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshPhysicalMaterial({ color: 0xe6bd9a, roughness: 0.68, side: THREE.DoubleSide })
  );
  ptosisLid.position.set(0, 0.02, 0.26);
  ptosisLid.rotation.x = -0.35;
  ptosisLid.visible = false;
  ptosisLid.userData.anatomyLabel = 'Ptosis — Drooping Upper Eyelid (Levator Palpebrae Paralysis in CN III Palsy!)';
  eyeGazeGroup.add(ptosisLid);

  // Build ALL 6 Extraocular Muscles with individual highlightable materials so active agonists glow live!
  const makeEomMuscle = (id, label, colorHex = 0xc83e46) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      emissive: 0x3b080d,
      emissiveIntensity: 0.2,
      map: textures.muscle,
      roughness: 0.38,
      clearcoat: 0.14,
    });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.056, 1.0, 14), mat);
    mesh.userData.anatomyLabel = label;
    eyeGazeGroup.add(mesh);
    return { id, mesh, mat };
  };

  const eom = {
    SR: makeEomMuscle('SR', 'Superior Rectus (SR — CN III · Elevates in Abduction)'),
    IR: makeEomMuscle('IR', 'Inferior Rectus (IR — CN III · Depresses in Abduction)'),
    MR: makeEomMuscle('MR', 'Medial Rectus (MR — CN III · Pure Adduction Inward)'),
    LR: makeEomMuscle('LR', 'Lateral Rectus (LR — CN VI · Pure Abduction Outward)'),
    SO_belly: makeEomMuscle('SO', 'Superior Oblique (SO — CN IV · Depresses in Adduction via Trochlea)', 0xb93446),
    SO_tendon: new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.0, 10), tendonMat),
    IO: makeEomMuscle('IO', 'Inferior Oblique (IO — CN III · Elevates in Adduction)', 0xd14350),
  };
  eom.SO_tendon.userData.anatomyLabel = 'Superior Oblique Tendon (Passes Through Trochlea Pulley — CN IV!)';
  eyeGazeGroup.add(eom.SO_tendon);

  // Anatomical Insertion Points on the Outer Sclera Surface (R=0.72 -> placed at 0.76 so ZERO muscles poke through the globe!)
  const eomLocalIns = {
    SR: new THREE.Vector3(0.0, 0.76, 0.04),
    IR: new THREE.Vector3(0.0, -0.76, 0.04),
    MR: new THREE.Vector3(0.76, 0.0, 0.04),
    LR: new THREE.Vector3(-0.76, 0.0, 0.04),
    SO: new THREE.Vector3(-0.24, 0.70, -0.22),
    IO: new THREE.Vector3(-0.42, -0.64, -0.22),
  };
  const eomOrig = {
    SR: new THREE.Vector3(0.16, 0.34, -1.46),
    IR: new THREE.Vector3(0.16, -0.34, -1.46),
    MR: new THREE.Vector3(0.56, 0.0, -1.46),
    LR: new THREE.Vector3(-0.26, 0.0, -1.46),
    SO: new THREE.Vector3(0.38, 0.30, -1.46),
    IO: new THREE.Vector3(0.58, -0.74, 0.42), // Anteromedial maxillary orbital floor!
  };

  const _upVec = new THREE.Vector3(0, 1, 0);
  const _dirVec = new THREE.Vector3();
  const _midVec = new THREE.Vector3();
  const _eyeCenter = new THREE.Vector3(0.0, 0.0, 0.26);
  const _radialVec = new THREE.Vector3();
  const alignEomBand = (mesh, pA, pB, thick = 1.0) => {
    _midVec.addVectors(pA, pB).multiplyScalar(0.5);
    // Push muscle belly gently OUTSIDE the eyeball sclera sphere (R=0.72 -> min clear radius 0.80) so zero clipping occurs!
    _radialVec.subVectors(_midVec, _eyeCenter);
    const dist = _radialVec.length();
    if (dist > 0.01 && dist < 0.82 && _midVec.z > -0.75) {
      _midVec.copy(_eyeCenter).addScaledVector(_radialVec.normalize(), 0.82);
    }
    _dirVec.subVectors(pB, pA);
    const len = Math.max(0.05, _dirVec.length());
    mesh.position.copy(_midVec);
    mesh.quaternion.setFromUnitVectors(_upVec, _dirVec.normalize());
    mesh.scale.set(thick * 0.92, len, thick * 0.44);
  };

  addPin(eyeGazeGroup, 'Superior Rectus (CN III)', [0.0, 0.88, -0.32], '#dc2626', 'Elevates eye (strongest in abduction) + Intorts. Innervated by superior division of CN III.');
  addPin(eyeGazeGroup, 'Superior Oblique + Trochlea (CN IV)', [0.78, 0.82, 0.34], '#7c3aed', 'ONLY muscle innervated by CN IV (SO4)! Loops through Trochlea pulley to depress eye when looking down-in (stairs/reading).');
  addPin(eyeGazeGroup, 'Lateral Rectus (CN VI)', [-0.96, 0.08, -0.28], '#0284c7', 'ONLY muscle innervated by CN VI (LR6)! Pure abduction outward; CN VI palsy prevents looking laterally.');
  addPin(eyeGazeGroup, 'Medial Rectus (CN III)', [0.96, 0.08, -0.28], '#e11d48', 'Pure adduction inward toward the nose (CN III); pulls eye medially during near convergence.');
  addPin(eyeGazeGroup, 'Inferior Rectus (CN III)', [-0.12, -0.88, -0.32], '#ea580c', 'Depresses eye (strongest in abduction); most commonly entrapped muscle in orbital floor blowout fractures!');
  addPin(eyeGazeGroup, 'Inferior Oblique (CN III)', [0.68, -0.78, 0.36], '#d97706', 'ONLY extraocular muscle arising from the anterior orbital floor! Elevates the adducted eye & extorts.');

  // --- MODE B: CLASSIC OPTICS CROSS-SECTION (Mounted inside eyeCutawayGroup!) ---
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.36, side: THREE.DoubleSide });
  const choroidMat = new THREE.MeshStandardMaterial({ color: 0x3b1820, roughness: 0.55, side: THREE.DoubleSide });
  const retinaMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, side: THREE.DoubleSide });
  const vitreousMat = new THREE.MeshPhysicalMaterial({ color: 0xf9a8b8, roughness: 0.18, transparent: true, opacity: 0.34, depthWrite: false });
  const corneaMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.08, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.38, side: THREE.DoubleSide });
  const ciliaryMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.44, side: THREE.DoubleSide });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, emissive: 0x0284c7, emissiveIntensity: 0.18, roughness: 0.08, transparent: true, opacity: 0.85 });

  // 1. Three Concentric Posterior Eyeball Coats (Cut open cleanly facing +Z so ALL 3 layers show!)
  const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.86, 36, 26, Math.PI, Math.PI), scleraMat);
  const choroid = new THREE.Mesh(new THREE.SphereGeometry(0.80, 32, 22, Math.PI, Math.PI), choroidMat);
  const retina = new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 22, Math.PI, Math.PI), retinaMat);

  const cutScleraRing = new THREE.Mesh(new THREE.RingGeometry(0.80, 0.86, 48, 1, -Math.PI * 0.78, Math.PI * 1.56), scleraMat);
  cutScleraRing.position.z = 0.004;
  const cutChoroidRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.80, 48, 1, -Math.PI * 0.74, Math.PI * 1.48), choroidMat);
  cutChoroidRing.position.z = 0.006;
  const cutRetinaRing = new THREE.Mesh(new THREE.RingGeometry(0.71, 0.75, 48, 1, -Math.PI * 0.70, Math.PI * 1.40), retinaMat);
  cutRetinaRing.position.z = 0.008;

  const vitreous = new THREE.Mesh(new THREE.SphereGeometry(0.70, 28, 20, Math.PI, Math.PI), vitreousMat);
  eyeCutawayGroup.add(sclera, choroid, retina, cutScleraRing, cutChoroidRing, cutRetinaRing, vitreous);

  const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.56, 28, 20, Math.PI, Math.PI, 0, Math.PI * 0.46), corneaMat);
  cornea.rotation.z = Math.PI / 2;
  cornea.position.set(-0.56, 0, 0);
  const corneaArc = new THREE.Mesh(new THREE.RingGeometry(0.51, 0.565, 32, 1, Math.PI * 0.58, Math.PI * 0.84), corneaMat);
  corneaArc.position.set(-0.56, 0, 0.012);
  eyeCutawayGroup.add(cornea, corneaArc);

  [-1, 1].forEach((s) => {
    const cilBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 8, 12), ciliaryMat);
    cilBody.position.set(-0.56, s * 0.52, -0.02);
    cilBody.rotation.z = s * 0.45;
    const irisFlap = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.22, 6, 10), irisMat);
    irisFlap.position.set(-0.68, s * 0.30, 0.01);
    irisFlap.rotation.z = s * 0.14;
    for (let z = -1; z <= 1; z++) {
      const zon = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), tendonMat);
      zon.position.set(-0.52 + z * 0.03, s * 0.36, -0.02 + z * 0.03);
      zon.rotation.z = -s * 0.18;
      eyeCutawayGroup.add(zon);
    }
    eyeCutawayGroup.add(cilBody, irisFlap);
  });

  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.30, 26, 18), lensMat);
  lens.scale.set(0.46, 1.04, 0.82);
  lens.position.set(-0.52, 0, -0.02);
  eyeCutawayGroup.add(lens);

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

  [-1, 1].forEach((s) => {
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, s * 0.78, -0.04),
      new THREE.Vector3(0.18, s * 0.90, -0.04),
      new THREE.Vector3(0.86, s * 0.72, -0.04),
    ]);
    eyeCutawayGroup.add(new THREE.Mesh(new THREE.TubeGeometry(mCurve, 22, 0.068, 10, false), muscleMat));
  });

  const rayMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.75 });
  const lightPhotons = [];
  const rayPaths = [
    new THREE.CatmullRomCurve3([new THREE.Vector3(-1.38, 0.18, 0.04), new THREE.Vector3(-0.52, 0.16, 0.04), new THREE.Vector3(0.72, 0.04, 0.04)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(-1.38, 0.0, 0.04), new THREE.Vector3(-0.52, 0.0, 0.04), new THREE.Vector3(0.72, 0.04, 0.04)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(-1.38, -0.18, 0.04), new THREE.Vector3(-0.52, -0.16, 0.04), new THREE.Vector3(0.72, 0.04, 0.04)]),
  ];
  rayPaths.forEach((curve, idx) => {
    eyeCutawayGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.009, 6, false), rayMat));
    for (let k = 0; k < 2; k++) {
      const photon = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      eyeCutawayGroup.add(photon);
      lightPhotons.push({ mesh: photon, curve, phase: (idx * 0.12 + k * 0.5) % 1 });
    }
  });

  eyeCutawayGroup.add(foveaDot, blindSpot, opticNerve, nerveSheath);

  addPin(eyeCutawayGroup, 'Cornea & Anterior Chamber', [-1.14, 0.36, 0.10], '#0284c7', 'Clear avascular dome providing ~70% of refraction; Anterior Chamber holds Aqueous Humor (blocked drainage causes Glaucoma!).');
  addPin(eyeCutawayGroup, 'Iris, Pupil & Ciliary Body', [-0.72, 0.68, 0.10], '#9f1239', 'Iris controls Pupil size (CN III constricts, Sympathetic dilates); Ciliary Muscle & Zonule ligaments bend the Lens for near focus!');
  addPin(eyeCutawayGroup, 'Crystalline Lens (Refraction)', [-0.52, -0.68, 0.10], '#38bdf8', 'Flexible biconvex lens focusing incoming light rays sharply onto the Fovea; clouding of this lens = Cataract!');
  addPin(eyeCutawayGroup, 'Vitreous Body & Extraocular Muscles', [0.18, 0.96, 0.08], '#dc2626', 'Clear gel maintaining eyeball pressure; 6 extraocular muscles (LR6 SO4, rest CN III) steer the eye smoothly.');
  addPin(eyeCutawayGroup, 'Sclera · Choroid · Retina (3 Coats)', [0.18, -0.92, 0.08], '#f59e0b', 'Outer tough Sclera, middle vascular Choroid, and inner photoreceptor Retina (Rods for night, Cones for color).');
  addPin(eyeCutawayGroup, 'Fovea Centralis & Blind Spot', [0.88, 0.34, 0.10], '#eab308', 'Fovea = sharpest cone-packed central vision focus point; Optic Disc = Blind Spot (zero photoreceptors where CN II exits!).');
  addPin(eyeCutawayGroup, 'Optic Nerve (CN II)', [1.26, -0.36, 0.10], '#eab308', 'Carries retinal visual signals to the occipital cortex; swelling of the optic disc (Papilledema) signals raised intracranial pressure!');

  // =========================================================================
  // SUB-MODE 7: CLINICAL ENT HUMAN EAR 3D DISSECTION (Outer, Middle & Inner Ear!)
  // Sculpted 3D Auricle, Petrous Temporal Bone with Mastoid Air Cells, Pearly Otoscopic
  // Tympanic Membrane (Cone of Light & Umbo), Anatomically Shaped Malleus · Incus · Stirrup Stapes,
  // Oval & Round Windows, 3 Orthogonal Semicircular Canals w/ Ampullae, Tapered Cochlea & CN VII/VIII!
  // =========================================================================
  const earGroup = new THREE.Group();
  earGroup.visible = false;
  root.add(earGroup);

  const earSkinMat = new THREE.MeshPhysicalMaterial({ color: 0xdda185, roughness: 0.46, clearcoat: 0.08 });
  const earFoldMat = new THREE.MeshPhysicalMaterial({ color: 0xc07e64, roughness: 0.50 });
  const tempBoneMat = new THREE.MeshStandardMaterial({ color: 0xebe0c6, map: textures.bone, roughness: 0.56 });
  const canalMat = new THREE.MeshPhysicalMaterial({ color: 0xc76d74, roughness: 0.42, clearcoat: 0.14, side: THREE.DoubleSide });
  const drumMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.18, clearcoat: 0.35, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
  const labyrinthMat = new THREE.MeshPhysicalMaterial({ color: 0xa78bfa, roughness: 0.28, metalness: 0.08, clearcoat: 0.24 });

  // 1. Sculpted Realistic 3D Auricle (Pinna: Helix rim, Antihelix ridge, Tragus & Soft Lobule!)
  const pinnaShape = new THREE.Shape();
  pinnaShape.moveTo(-1.12, 0.74);
  pinnaShape.bezierCurveTo(-1.58, 0.98, -1.86, 0.54, -1.74, -0.10);
  pinnaShape.bezierCurveTo(-1.64, -0.58, -1.46, -0.96, -1.18, -0.94);
  pinnaShape.bezierCurveTo(-0.96, -0.90, -0.96, -0.52, -1.06, -0.34);
  pinnaShape.lineTo(-1.06, 0.34);
  pinnaShape.bezierCurveTo(-0.98, 0.48, -0.98, 0.64, -1.12, 0.74);
  const pinnaMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(pinnaShape, { depth: 0.20, bevelEnabled: true, bevelThickness: 0.065, bevelSize: 0.055, bevelSegments: 5 }),
    earSkinMat
  );
  pinnaMesh.position.set(0, 0, -0.14);
  pinnaMesh.userData.anatomyLabel = 'Auricle / Pinna (Helix, Concha & Lobule)';

  // Outer rolled Helix rim & inner Antihelix cartilage ridge + Tragus flap
  const helixCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.16, 0.26, 0.11),
    new THREE.Vector3(-1.38, 0.72, 0.10),
    new THREE.Vector3(-1.66, 0.44, 0.09),
    new THREE.Vector3(-1.66, -0.22, 0.09),
    new THREE.Vector3(-1.46, -0.62, 0.09),
  ]);
  const helixRim = new THREE.Mesh(new THREE.TubeGeometry(helixCurve, 28, 0.058, 10, false), earSkinMat);
  const antihelix = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.058, 10, 22, Math.PI * 1.2), earFoldMat);
  antihelix.position.set(-1.32, 0.08, 0.09);
  antihelix.rotation.z = Math.PI * 0.42;
  const tragus = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), earSkinMat);
  tragus.scale.set(0.75, 1.35, 0.75);
  tragus.position.set(-1.08, -0.08, 0.12);
  tragus.userData.anatomyLabel = 'Tragus (Cartilaginous Anterior Flap)';
  earGroup.add(pinnaMesh, helixRim, antihelix, tragus);

  // 2. Petrous Temporal Bone Cross-Section Block with Mastoid Air Cells!
  const boneShape = new THREE.Shape();
  boneShape.moveTo(-1.04, 0.74);
  boneShape.quadraticCurveTo(-0.82, 0.36, -0.44, 0.32);
  boneShape.quadraticCurveTo(0.28, 0.80, 0.68, 0.66);
  boneShape.lineTo(1.52, 0.42);
  boneShape.lineTo(1.52, -0.72);
  boneShape.lineTo(-0.98, -0.64);
  boneShape.quadraticCurveTo(-1.08, -0.32, -1.04, 0.74);
  const temporalBone = new THREE.Mesh(
    new THREE.ExtrudeGeometry(boneShape, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3 }),
    tempBoneMat
  );
  temporalBone.position.set(0, 0, -0.30);
  temporalBone.userData.anatomyLabel = 'Petrous Temporal Bone (Houses Middle & Inner Ear)';
  earGroup.add(temporalBone);

  // Honeycomb Mastoid Air Cells recessed in the lower temporal bone
  const airCellMat = new THREE.MeshStandardMaterial({ color: 0xb7a485, roughness: 0.75 });
  [[-0.78, -0.38], [-0.58, -0.46], [-0.38, -0.42], [-0.68, -0.52], [-0.46, -0.54]].forEach(([mx, my], i) => {
    const cell = new THREE.Mesh(new THREE.SphereGeometry(0.052 + (i % 2) * 0.014, 10, 8), airCellMat);
    cell.scale.set(1.1, 0.9, 0.45);
    cell.position.set(mx, my, -0.01);
    cell.userData.anatomyLabel = 'Mastoid Air Cells (Site of Mastoiditis Infection)';
    earGroup.add(cell);
  });

  // 3. External Auditory Canal (Open Anterior Cutaway Trough) + Middle Ear Tympanic Cavity + Eustachian Tube
  const canalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, -0.04, 0.07),
    new THREE.Vector3(-0.62, -0.02, 0.07),
    new THREE.Vector3(-0.14, 0.01, 0.07),
  ]);
  const earCanalTrough = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.98, 22, 1, true, Math.PI * 0.5, Math.PI),
    canalMat
  );
  earCanalTrough.rotation.z = -Math.PI / 2;
  earCanalTrough.rotation.x = Math.PI * 0.5;
  earCanalTrough.position.set(-0.62, -0.01, 0.03);
  earCanalTrough.userData.anatomyLabel = 'External Auditory Meatus (Ear Canal — Cerumen Glands)';

  const middleCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.30, 24, 18, Math.PI, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x4c1d2b, roughness: 0.58, side: THREE.DoubleSide })
  );
  middleCavity.scale.set(1.06, 1.24, 0.72);
  middleCavity.position.set(0.08, 0.03, 0.02);
  middleCavity.userData.anatomyLabel = 'Tympanic Cavity (Air-Filled Middle Ear)';

  const eustCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.20, -0.18, 0.03),
    new THREE.Vector3(0.62, -0.48, 0.03),
    new THREE.Vector3(0.96, -0.74, 0.03),
  ]);
  const eustachian = new THREE.Mesh(new THREE.TubeGeometry(eustCurve, 18, 0.076, 12, false), canalMat);
  eustachian.userData.anatomyLabel = 'Eustachian (Pharyngotympanic) Tube (Pressure Equalization)';
  earGroup.add(earCanalTrough, middleCavity, eustachian);

  // 4. Pearly-Grey Conical Otoscopic Tympanic Membrane (Eardrum) + Cone of Light + Anatomically Sculpted Ossicles!
  const eardrumGroup = new THREE.Group();
  eardrumGroup.position.set(-0.12, -0.01, 0.09);
  eardrumGroup.rotation.y = Math.PI * 0.38;
  eardrumGroup.rotation.z = -0.28;
  const eardrumCone = new THREE.Mesh(new THREE.ConeGeometry(0.185, 0.065, 28, 1, true), drumMat);
  eardrumCone.rotation.x = Math.PI / 2;
  eardrumCone.scale.set(0.82, 1.0, 1.12);
  eardrumCone.userData.anatomyLabel = 'Tympanic Membrane (Pearly-Grey Eardrum with Umbo & Cone of Light)';
  // Bright Cone of Light (Anterior-Inferior quadrant — classic normal otoscopy sign!)
  const coneOfLight = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 12, -Math.PI * 0.42, Math.PI * 0.24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  coneOfLight.position.set(0, 0, -0.012);
  eardrumGroup.add(eardrumCone, coneOfLight);
  earGroup.add(eardrumGroup);

  // Anatomically Sculpted Ossicular Chain (Malleus -> Incus -> TRUE Stirrup-shaped Stapes into Oval Window!)
  const ossicleMat = new THREE.MeshPhysicalMaterial({ color: 0xfef8d8, map: textures.bone, roughness: 0.28, clearcoat: 0.16 });
  const ossicleGroup = new THREE.Group();
  ossicleGroup.position.set(0.04, 0.04, 0.12);

  // Malleus: Rounded Head (superior) + curved Manubrium handle anchored onto Eardrum Umbo!
  const malleusHead = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), ossicleMat);
  malleusHead.position.set(-0.08, 0.13, 0);
  const malleusHandle = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.08, 0.12, 0), new THREE.Vector3(-0.11, 0.02, -0.01), new THREE.Vector3(-0.15, -0.06, -0.02)]), 14, 0.020, 8, false),
    ossicleMat
  );
  malleusHead.userData.anatomyLabel = 'Malleus (Hammer — Attached to Tympanic Membrane Umbo)';
  malleusHandle.userData.anatomyLabel = 'Malleus (Manubrium / Handle)';

  // Incus: Anvil Body + Short Crus + Long Crus curving down to Lenticular Process!
  const incusBody = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), ossicleMat);
  incusBody.scale.set(1.15, 0.95, 0.85);
  incusBody.position.set(0.02, 0.14, 0);
  const incusLongCrus = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.02, 0.13, 0), new THREE.Vector3(0.07, 0.05, 0), new THREE.Vector3(0.11, 0.01, 0)]), 14, 0.018, 8, false),
    ossicleMat
  );
  incusBody.userData.anatomyLabel = 'Incus (Anvil — Articulates Malleus to Stapes)';
  incusLongCrus.userData.anatomyLabel = 'Incus (Long Crus)';

  // Stapes (TRUE Stirrup Shape: Head + Arched Anterior & Posterior Crura + Oval Footplate in Oval Window!)
  const stapesHead = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), ossicleMat);
  stapesHead.position.set(0.12, 0.01, 0);
  const stapesArchTop = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.12, 0.01, 0), new THREE.Vector3(0.18, 0.055, 0.01), new THREE.Vector3(0.24, 0.035, 0)]), 12, 0.011, 8, false),
    ossicleMat
  );
  const stapesArchBot = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.12, 0.01, 0), new THREE.Vector3(0.18, -0.035, -0.01), new THREE.Vector3(0.24, -0.015, 0)]), 12, 0.011, 8, false),
    ossicleMat
  );
  const stapesFootplate = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.016, 16), ossicleMat);
  stapesFootplate.rotation.z = Math.PI / 2;
  stapesFootplate.scale.set(1.0, 1.0, 0.65);
  stapesFootplate.position.set(0.245, 0.01, 0);
  stapesFootplate.userData.anatomyLabel = 'Stapes (Smallest Bone in Human Body — Stirrup Footplate in Oval Window!)';
  ossicleGroup.add(malleusHead, malleusHandle, incusBody, incusLongCrus, stapesHead, stapesArchTop, stapesArchBot, stapesFootplate);
  earGroup.add(ossicleGroup);

  // Round Window (Secondary Tympanic Membrane below Oval Window for cochlear pressure relief)
  const roundWindow = new THREE.Mesh(new THREE.CircleGeometry(0.032, 14), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.3 }));
  roundWindow.position.set(0.32, -0.09, 0.14);
  roundWindow.userData.anatomyLabel = 'Round Window (Relieves Perilymph Pressure Waves in Cochlea)';
  earGroup.add(roundWindow);

  // 5. Animated Acoustic Sound Wave Rings traveling down the open Ear Canal!
  const soundWaves = [];
  const waveMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const wRing = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.016, 10, 22), waveMat.clone());
    wRing.rotation.y = Math.PI / 2;
    earGroup.add(wRing);
    soundWaves.push({ mesh: wRing, phase: i / 4 });
  }

  // 6. Inner Ear Bony/Membranous Labyrinth: Vestibule + 3 Orthogonal Semicircular Canals w/ Ampullae + Tapered 2.5-Turn Cochlea!
  const vestibule = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), labyrinthMat);
  vestibule.scale.set(1.15, 0.96, 0.85);
  vestibule.position.set(0.38, 0.07, 0.06);
  vestibule.userData.anatomyLabel = 'Vestibule (Utricle & Saccule — Linear Acceleration & Gravity)';

  // Superior, Posterior & Lateral Semicircular Canals + Ampullae!
  const scSup = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 12, 28, Math.PI * 1.45), labyrinthMat);
  scSup.position.set(0.42, 0.34, 0.04);
  scSup.rotation.z = -0.35;
  scSup.userData.anatomyLabel = 'Superior (Anterior) Semicircular Canal (Pitch Rotation)';

  const scPost = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.026, 12, 26, Math.PI * 1.45), labyrinthMat);
  scPost.rotation.y = Math.PI * 0.48;
  scPost.position.set(0.34, 0.31, 0.07);
  scPost.userData.anatomyLabel = 'Posterior Semicircular Canal (#1 Site of BPPV Crystals!)';

  const scLat = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.026, 12, 26, Math.PI * 1.45), labyrinthMat);
  scLat.rotation.x = Math.PI * 0.44;
  scLat.position.set(0.30, 0.16, 0.09);
  scLat.userData.anatomyLabel = 'Lateral (Horizontal) Semicircular Canal (Yaw Rotation)';

  // Bulging Ampullae (housing Cupula hair cells at the base of each canal)
  [[0.30, 0.22, 0.08], [0.46, 0.22, 0.05], [0.36, 0.15, 0.16]].forEach(([ax, ay, az]) => {
    const amp = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), labyrinthMat);
    amp.position.set(ax, ay, az);
    amp.userData.anatomyLabel = 'Ampulla (Contains Crista Ampullaris Balance Hair Cells)';
    earGroup.add(amp);
  });

  // Tapered 2.5-Turn Snail-Shell Spiral Cochlea (built from 3 successively narrower segments!)
  const cochSegs = [
    { t0: 0.0, t1: 0.38, rTube: 0.062 },
    { t0: 0.36, t1: 0.72, rTube: 0.048 },
    { t0: 0.70, t1: 1.0, rTube: 0.032 },
  ];
  cochSegs.forEach(({ t0, t1, rTube }) => {
    const pts = [];
    for (let i = 0; i <= 26; i++) {
      const t = t0 + (i / 26) * (t1 - t0);
      const ang = t * Math.PI * 5.0;
      const rad = 0.255 * (1 - t * 0.80);
      pts.push(new THREE.Vector3(0.80 + Math.cos(ang) * rad, -0.02 + Math.sin(ang) * rad, 0.07 + t * 0.16));
    }
    const segM = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, rTube, 12, false), labyrinthMat);
    segM.userData.anatomyLabel = 'Cochlea (2.5-Turn Spiral — Organ of Corti Hair Cells)';
    earGroup.add(segM);
  });

  // 7. Vestibulocochlear Nerve (CN VIII: Vestibular + Cochlear branches) & Facial Nerve (CN VII)!
  const vestNerve = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.48, 0.24, 0.09), new THREE.Vector3(0.95, 0.24, 0.09), new THREE.Vector3(1.42, 0.18, 0.08)]), 16, 0.024, 8, false),
    nerveMat
  );
  vestNerve.userData.anatomyLabel = 'Vestibular Branch of CN VIII (Equilibrium)';
  const audNerve = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.80, 0.04, 0.12), new THREE.Vector3(1.10, 0.13, 0.09), new THREE.Vector3(1.42, 0.17, 0.08)]), 16, 0.028, 8, false),
    nerveMat
  );
  audNerve.userData.anatomyLabel = 'Cochlear (Auditory) Branch of CN VIII (Hearing)';
  const facialNerve = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(1.42, 0.27, 0.04), new THREE.Vector3(0.75, 0.34, 0.01), new THREE.Vector3(0.24, 0.24, 0.01), new THREE.Vector3(0.18, -0.36, 0.01)]), 22, 0.017, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.3 })
  );
  facialNerve.userData.anatomyLabel = 'Facial Nerve (CN VII — Runs Directly Through Temporal Bone!)';

  earGroup.add(vestibule, scSup, scPost, scLat, vestNerve, audNerve, facialNerve);

  addPin(earGroup, 'Auricle / Pinna (Helix & Tragus)', [-1.52, 0.58, 0.14], '#d97706', 'Cartilaginous funnel collecting & directing sound waves into the external ear canal.');
  addPin(earGroup, 'Temporal Bone & Mastoid Air Cells', [-0.62, -0.38, 0.14], '#94a3b8', 'Dense petrous bone & mastoid air cells housing middle & inner ear (untreated otitis media can spread here → Mastoiditis!).');
  addPin(earGroup, 'Tympanic Membrane (Cone of Light)', [-0.14, -0.44, 0.16], '#ec4899', 'Pearly-grey conical membrane with anterior-inferior Cone of Light on otoscopy; bulges red in Acute Otitis Media.');
  addPin(earGroup, 'Malleus · Incus · Stirrup Stapes', [-0.04, 0.44, 0.14], '#eab308', '3 tiny middle-ear ossicles amplifying sound pressure ~20× onto the Oval Window (Stapes = smallest human bone!).');
  addPin(earGroup, '3 Semicircular Canals & Ampullae', [0.42, 0.68, 0.12], '#9333ea', '3 orthogonal fluid-filled loops sensing 3D head rotation (dislodged otoconia in Posterior Canal → BPPV Vertigo!).');
  addPin(earGroup, 'Spiral Cochlea & Round Window', [0.90, -0.44, 0.16], '#a855f7', '2.5-turn fluid spiral housing Organ of Corti hair cells (high pitches at base, low pitches at apex!).');
  addPin(earGroup, 'CN VIII (Hearing/Balance) & CN VII', [1.34, 0.38, 0.14], '#eab308', 'CN VIII exits via Internal Acoustic Meatus alongside Facial Nerve CN VII (Acoustic Neuroma compresses BOTH!).');
  addPin(earGroup, 'Eustachian Tube', [0.56, -0.78, 0.12], '#64748b', 'Drains middle ear to nasopharynx to equalize air pressure (shorter & more horizontal in kids → more ear infections!).');

  // =========================================================================
  // SUB-MODE 8: REAL Z-ANATOMY HEMISECTED SKULL & CERVICAL SPINE + ENT AIRWAY!
  // Streams REAL Z-Anatomy Mid-Sagittal Skull, Maxilla, Mandible, Real Teeth, Hyoid & C1–C7 Spine,
  // overlaid with Paranasal Sinuses, 3 Nasal Turbinates, Olfactory Bulb, Soft Palate/Uvula,
  // Striated Muscular Tongue, Epiglottis, Ringed Larynx/Trachea vs Esophagus & Live Airflow!
  // =========================================================================
  const entGroup = new THREE.Group();
  entGroup.visible = false;
  root.add(entGroup);

  const entRealSkullHolder = new THREE.Group();
  entGroup.add(entRealSkullHolder);
  const entSagittalClipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.008);

  const entSkullFallback = new THREE.Group();
  entGroup.add(entSkullFallback);

  let entRealLoaded = false;
  const ensureRealEntLoaded = () => {
    if (entRealLoaded) return;
    entRealLoaded = true;
    loadZAnatomyBody()
      .then((scene) => {
        const entBoneRx =
          /^(Parietal|Frontal|Occipital|Sphenoid|Temporal|Ethmoid|Inferior nasal concha|Lacrimal|Nasal|Vomer|Maxilla|Palatine|Zygomatic|Mandible|Hyoid|Atlas \(C1\)|Axis \(C2\)|Vertebra C[3-7]|Upper .*incisor|Lower .*incisor|Upper canine|Lower canine|Upper .*premolar|Lower .*premolar|Upper .*molar|Lower .*molar)/i;
        const subset = buildZAnatomySubset(scene, (_raw, clean) => entBoneRx.test(clean), {
          targetHeight: 2.38,
          targetCenter: [0.14, 0.12, -0.02],
          rotateY: -Math.PI / 2, // Classic ENT sagittal profile facing LEFT (-X)!
          materialFn: (clean) => {
            if (/incisor|canine|premolar|molar/i.test(clean)) {
              return new THREE.MeshStandardMaterial({
                color: 0xfafaf9,
                roughness: 0.18,
                side: THREE.DoubleSide,
                clippingPlanes: [entSagittalClipPlane],
              });
            }
            const bm = boneMat.clone();
            bm.side = THREE.DoubleSide;
            bm.clippingPlanes = [entSagittalClipPlane];
            return bm;
          },
        });
        if (subset.userData.meshCount > 0) {
          entRealSkullHolder.add(subset);
          entSkullFallback.visible = false;
        }
      })
      .catch(() => {});
  };

  const headSkinMat = new THREE.MeshPhysicalMaterial({ color: 0xe8be9e, roughness: 0.48, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide });
  const mucosaMat = new THREE.MeshPhysicalMaterial({ color: 0xd96b7c, roughness: 0.38, clearcoat: 0.16, side: THREE.DoubleSide });
  const deepCavMat = new THREE.MeshStandardMaterial({ color: 0x882c3e, roughness: 0.55, transparent: true, opacity: 0.65 });
  const tongueMat = new THREE.MeshPhysicalMaterial({ color: 0xcf4d5c, map: textures.muscle, roughness: 0.42, clearcoat: 0.14 });
  const sinusMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.16, transparent: true, opacity: 0.62 });

  // Subtle translucent soft-tissue facial silhouette framing the real CT skull nose, lips & chin!
  const faceShape = new THREE.Shape();
  faceShape.moveTo(0.82, 1.15);
  faceShape.lineTo(-0.26, 1.15);
  faceShape.bezierCurveTo(-0.42, 0.90, -0.50, 0.76, -0.52, 0.64);
  faceShape.bezierCurveTo(-0.62, 0.50, -0.84, 0.32, -0.90, 0.24);
  faceShape.bezierCurveTo(-0.92, 0.18, -0.78, 0.10, -0.64, 0.10);
  faceShape.bezierCurveTo(-0.62, 0.0, -0.72, -0.06, -0.70, -0.12);
  faceShape.lineTo(-0.58, -0.18);
  faceShape.bezierCurveTo(-0.70, -0.22, -0.68, -0.32, -0.58, -0.36);
  faceShape.bezierCurveTo(-0.66, -0.50, -0.60, -0.66, -0.44, -0.70);
  faceShape.bezierCurveTo(-0.20, -0.74, 0.02, -0.76, 0.10, -0.94);
  faceShape.lineTo(0.14, -1.24);
  faceShape.lineTo(0.82, -1.24);
  faceShape.closePath();

  const headSoftSilhouette = new THREE.Mesh(
    new THREE.ExtrudeGeometry(faceShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 3 }),
    headSkinMat
  );
  headSoftSilhouette.position.set(0, 0, -0.18);
  entGroup.add(headSoftSilhouette);

  // Subtle translucent Nasal & Pharyngeal Airway Backing
  const nasalShape = new THREE.Shape();
  nasalShape.moveTo(-0.74, 0.22);
  nasalShape.bezierCurveTo(-0.52, 0.48, -0.30, 0.62, -0.08, 0.64);
  nasalShape.bezierCurveTo(0.16, 0.64, 0.32, 0.48, 0.38, 0.26);
  nasalShape.lineTo(0.42, -0.96);
  nasalShape.lineTo(0.24, -0.96);
  nasalShape.lineTo(0.22, 0.08);
  nasalShape.bezierCurveTo(0.04, 0.14, -0.34, 0.14, -0.74, 0.18);
  nasalShape.closePath();
  const nasalCavMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(nasalShape, { depth: 0.06, bevelEnabled: false }), deepCavMat);
  nasalCavMesh.position.set(0, 0, -0.05);
  entGroup.add(nasalCavMesh);

  // 3 Sculpted Curved Nasal Turbinates (Superior, Middle & Inferior Conchae!)
  [
    [-0.14, 0.50, 0.28, 'Superior Nasal Concha (Turbinate)'],
    [-0.18, 0.38, 0.38, 'Middle Nasal Concha (Turbinate — Sinus Drainage Ostia)'],
    [-0.22, 0.25, 0.44, 'Inferior Nasal Concha (Turbinate — Warms & Humidifies Air)'],
  ].forEach(([tx, ty, len, lbl]) => {
    const turb = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, len, 8, 12), mucosaMat);
    turb.rotation.z = Math.PI / 2 - 0.08;
    turb.scale.set(1.0, 1.0, 0.65);
    turb.position.set(tx, ty, 0.02);
    turb.userData.anatomyLabel = lbl;
    entGroup.add(turb);
  });

  // Paranasal Sinuses (Frontal Sinus & Sphenoid Sinus) + Olfactory Bulb (CN I) on Cribriform Plate + Adenoid!
  const frontalSinus = new THREE.Mesh(new THREE.SphereGeometry(0.10, 16, 12), sinusMat);
  frontalSinus.scale.set(0.72, 1.32, 0.55);
  frontalSinus.position.set(-0.36, 0.78, 0.02);
  frontalSinus.userData.anatomyLabel = 'Frontal Paranasal Sinus';

  const sphenoidSinus = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), sinusMat);
  sphenoidSinus.scale.set(1.12, 0.88, 0.55);
  sphenoidSinus.position.set(0.18, 0.58, 0.02);
  sphenoidSinus.userData.anatomyLabel = 'Sphenoid Sinus (Directly Below Pituitary Sella Turcica!)';

  const olfBulb = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.24, 6, 10), nerveMat);
  olfBulb.rotation.z = Math.PI / 2;
  olfBulb.position.set(-0.14, 0.69, 0.03);
  olfBulb.userData.anatomyLabel = 'Olfactory Bulb & CN I Filaments (Cribriform Plate)';

  const adenoid = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), mucosaMat);
  adenoid.scale.set(0.72, 1.32, 0.65);
  adenoid.position.set(0.32, 0.30, 0.03);
  adenoid.userData.anatomyLabel = 'Adenoid (Pharyngeal Tonsil in Nasopharynx)';

  // Curved Soft Palate & Uvula + Palatine Tonsil
  const softPalateCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.12, 0.025),
    new THREE.Vector3(0.14, 0.06, 0.025),
    new THREE.Vector3(0.20, -0.08, 0.025),
  ]);
  const softPalate = new THREE.Mesh(new THREE.TubeGeometry(softPalateCurve, 16, 0.04, 10, false), mucosaMat);
  softPalate.userData.anatomyLabel = 'Soft Palate & Uvula (Seals Nasopharynx During Swallowing)';

  const palatineTonsil = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), new THREE.MeshPhysicalMaterial({ color: 0xe11d48, roughness: 0.38 }));
  palatineTonsil.scale.set(0.78, 1.22, 0.6);
  palatineTonsil.position.set(0.22, -0.26, 0.04);
  palatineTonsil.userData.anatomyLabel = 'Palatine Tonsil (Waldeyer\'s Lymphoid Ring)';

  // Sculpted Striated Muscular Tongue (Genioglossus fan!)
  const tongueShape = new THREE.Shape();
  tongueShape.moveTo(-0.48, -0.18);
  tongueShape.bezierCurveTo(-0.26, -0.06, 0.06, -0.06, 0.16, -0.24);
  tongueShape.bezierCurveTo(0.18, -0.44, -0.02, -0.56, -0.26, -0.48);
  tongueShape.bezierCurveTo(-0.36, -0.34, -0.42, -0.26, -0.48, -0.18);
  const tongueMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(tongueShape, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 4 }),
    tongueMat
  );
  tongueMesh.position.set(0, 0, -0.04);
  tongueMesh.userData.anatomyLabel = 'Muscular Tongue (Genioglossus — Motor CN XII, Taste CN VII & IX)';

  // Epiglottis + Anterior Ringed Larynx/Trachea (Airway) vs. Posterior Muscular Esophagus!
  const epiglottis = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.21, 6, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 }));
  epiglottis.position.set(0.16, -0.56, 0.04);
  epiglottis.rotation.z = 0.34;
  epiglottis.userData.anatomyLabel = 'Epiglottis (Elastic Cartilage Airway Valve)';

  const entTrachea = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.095, 0.56, 18), new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.32, transparent: true, opacity: 0.85 }));
  entTrachea.position.set(0.14, -0.94, 0.01);
  entTrachea.userData.anatomyLabel = 'Trachea (Anterior Ringed Airway — Intubation Target!)';
  for (let r = 0; r < 5; r++) {
    const trRing = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.014, 6, 18), boneMat);
    trRing.rotation.x = Math.PI / 2;
    trRing.position.set(0.14, -0.74 - r * 0.095, 0.01);
    entGroup.add(trRing);
  }

  const entEsoph = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.62, 14), mucosaMat);
  entEsoph.position.set(0.35, -0.92, 0.01);
  entEsoph.userData.anatomyLabel = 'Esophagus (Posterior Muscular Food Pipe)';

  // Live Animated Nasal -> Pharynx -> Trachea Airflow Stream!
  const entAirCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.82, 0.16, 0.06),
    new THREE.Vector3(-0.46, 0.32, 0.06),
    new THREE.Vector3(-0.08, 0.36, 0.06),
    new THREE.Vector3(0.24, 0.20, 0.06),
    new THREE.Vector3(0.26, -0.24, 0.06),
    new THREE.Vector3(0.16, -0.68, 0.06),
    new THREE.Vector3(0.14, -1.16, 0.06),
  ]);
  const entAirParticles = [];
  const entAirMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let i = 0; i < 8; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), entAirMat);
    entGroup.add(dot);
    entAirParticles.push({ mesh: dot, phase: i / 8 });
  }

  entGroup.add(frontalSinus, sphenoidSinus, olfBulb, adenoid, softPalate, palatineTonsil, tongueMesh, epiglottis, entTrachea, entEsoph);

  addPin(entGroup, 'Frontal & Sphenoid Sinuses (Real CT Skull)', [-0.42, 0.94, 0.12], '#0284c7', 'Air-filled skull cavities inside the real Frontal & Sphenoid bones lightening head weight & resonating voice; Sphenoid sinus provides surgical access to the Pituitary!');
  addPin(entGroup, 'Nasal Cavity, Turbinates & CN I', [-0.78, 0.42, 0.14], '#ec4899', '3 curved nasal conchae warm, humidify & filter inhaled air; Olfactory Bulb (CN I) sits on the Cribriform Plate; anterior septum = Kiesselbach\'s nosebleed plexus!');
  addPin(entGroup, 'Adenoid, Nasopharynx & C1–C7 Spine', [0.64, 0.36, 0.14], '#dc2626', 'Real CT Cervical Spine (C1 Atlas → C7) directly posterior to the Nasopharynx & Adenoid!');
  addPin(entGroup, 'Hard/Soft Palate & Uvula', [0.46, 0.04, 0.14], '#94a3b8', 'Real maxillary Hard Palate anteriorly + muscular Soft Palate & Uvula rising during swallowing to seal the nose.');
  addPin(entGroup, 'Muscular Tongue & Real Teeth/Mandible', [-0.70, -0.22, 0.16], '#dc2626', 'Chewing, taste (CN VII anterior 2/3, CN IX posterior 1/3), speech & Hypoglossal Nerve (CN XII) motor control.');
  addPin(entGroup, 'Palatine Tonsil & Oropharynx', [0.54, -0.28, 0.16], '#e11d48', 'Paired lymphoid pads flanking the throat (swollen with exudates in Bacterial Tonsillitis — Centor criteria!).');
  addPin(entGroup, 'Epiglottis (Airway Valve)', [-0.08, -0.58, 0.18], '#f59e0b', 'Elastic cartilage lid folding over the glottis during swallowing so food enters the Esophagus — NOT the Trachea!');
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
    if (typeof params.showMuscles === 'boolean') {
      state.showMuscles = params.showMuscles;
      handMuscleMats.forEach((m) => {
        m.opacity = state.showMuscles ? 0.82 : 0.12;
        m.depthWrite = state.showMuscles;
        m.needsUpdate = true;
      });
      legMuscleMats.forEach((m) => {
        m.opacity = state.showMuscles ? 0.62 : 0.08;
        m.needsUpdate = true;
      });
    }
    if (params.skinTemp) state.skinTemp = params.skinTemp;
    if (params.eyeMode) {
      state.eyeMode = params.eyeMode;
      eyeGazeGroup.visible = state.eyeMode === 'gaze';
      eyeCutawayGroup.visible = state.eyeMode === 'cutaway';
    }
    if (params.eyeGaze) state.eyeGaze = params.eyeGaze;
    if (params.eyePalsy) state.eyePalsy = params.eyePalsy;
  };

  const update = (time, dt) => {
    const k = Math.min(1, dt * 6);

    if (femaleReproGroup.visible) {
      if (!femaleStreamStarted) ensureFemaleReproLoaded();
      if (femLoadRing.visible) femLoadRing.rotation.z = time * 2.5;
    }
    if (maleReproGroup.visible && !maleStreamStarted) ensureMaleReproLoaded();
    if (handGroup.visible && !handRealLoaded) ensureRealHandLoaded();
    if (legGroup.visible && !legRealLoaded) ensureRealLegLoaded();
    if (entGroup.visible && !entRealLoaded) ensureRealEntLoaded();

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
      if (eyeCutawayGroup.visible) {
        lightPhotons.forEach((p) => {
          p.phase = (p.phase + dt * 0.55) % 1.0;
          p.curve.getPointAt(p.phase, p.mesh.position);
        });
      }
      if (eyeGazeGroup.visible) {
        // Compute target (yaw, pitch, activeMuscles) for Right Eye (+Y rot = look Medially/Inward, -Y rot = look Laterally/Outward!)
        const gazeTargets = {
          center:     { yaw: 0.0,   pitch: 0.0,   active: [] },
          out:        { yaw: -0.44, pitch: 0.0,   active: ['LR'] },
          in:         { yaw: 0.44,  pitch: 0.0,   active: ['MR'] },
          up_out:     { yaw: -0.34, pitch: -0.34, active: ['SR', 'LR'] },
          up:         { yaw: 0.0,   pitch: -0.36, active: ['SR', 'IO'] },
          up_in:      { yaw: 0.34,  pitch: -0.34, active: ['IO', 'MR'] },
          down_out:   { yaw: -0.34, pitch: 0.34,  active: ['IR', 'LR'] },
          down:       { yaw: 0.0,   pitch: 0.36,  active: ['IR', 'SO'] },
          down_in:    { yaw: 0.34,  pitch: 0.34,  active: ['SO', 'MR'] },
        };
        let tgt = { ...(gazeTargets[state.eyeGaze] || gazeTargets.center) };

        // Apply authentic Cranial Nerve Palsy biomechanics!
        if (state.eyePalsy === 'cn3') {
          // CN III Palsy: SR, IR, MR, IO paralyzed -> unopposed LR + SO pull eye "DOWN & OUT" + blown dilated pupil + Ptosis!
          tgt.yaw = -0.38;
          tgt.pitch = 0.28;
          tgt.active = ['LR', 'SO'];
        } else if (state.eyePalsy === 'cn4') {
          // CN IV Palsy: SO paralyzed -> eye drifts slightly UP (hypertropia) & cannot look down-in!
          if (tgt.pitch > 0 && tgt.yaw >= 0) tgt.pitch = -0.06;
          else tgt.pitch -= 0.14;
          tgt.active = tgt.active.filter((m) => m !== 'SO');
        } else if (state.eyePalsy === 'cn6') {
          // CN VI Palsy: LR paralyzed -> cannot abduct outward (yaw clamped >= +0.16 esotropia!)
          if (tgt.yaw < 0.14) tgt.yaw = 0.16;
          tgt.active = tgt.active.filter((m) => m !== 'LR');
        }

        eyeBallPivot.rotation.y = THREE.MathUtils.lerp(eyeBallPivot.rotation.y, tgt.yaw, k);
        eyeBallPivot.rotation.x = THREE.MathUtils.lerp(eyeBallPivot.rotation.x, tgt.pitch, k);
        eyeBallPivot.updateMatrixWorld(true);

        // Pupil dilation in CN III Palsy (blown mydriasis!) & Upper Eyelid Ptosis!
        const targetPupilSc = state.eyePalsy === 'cn3' ? 1.85 : 1.0;
        gazePupil.scale.setScalar(THREE.MathUtils.lerp(gazePupil.scale.x, targetPupilSc, k));
        ptosisLid.visible = state.eyePalsy === 'cn3';

        // Re-align ALL 6 Extraocular Muscles live to rotating globe insertion points + glow active agonists!
        const invGaze = new THREE.Matrix4().copy(eyeGazeGroup.matrixWorld).invert();
        const toGazeLocal = (localPt) => localPt.clone().applyMatrix4(eyeBallPivot.matrixWorld).applyMatrix4(invGaze);

        const insSR = toGazeLocal(eomLocalIns.SR);
        const insIR = toGazeLocal(eomLocalIns.IR);
        const insMR = toGazeLocal(eomLocalIns.MR);
        const insLR = toGazeLocal(eomLocalIns.LR);
        const insSO = toGazeLocal(eomLocalIns.SO);
        const insIO = toGazeLocal(eomLocalIns.IO);

        const isAct = (id) => tgt.active.includes(id);
        alignEomBand(eom.SR.mesh, eomOrig.SR, insSR, isAct('SR') ? 1.24 : 1.0);
        alignEomBand(eom.IR.mesh, eomOrig.IR, insIR, isAct('IR') ? 1.24 : 1.0);
        alignEomBand(eom.MR.mesh, eomOrig.MR, insMR, isAct('MR') ? 1.24 : 1.0);
        alignEomBand(eom.LR.mesh, eomOrig.LR, insLR, isAct('LR') ? 1.24 : 1.0);
        alignEomBand(eom.SO_belly.mesh, eomOrig.SO, trochleaPos, isAct('SO') ? 1.22 : 1.0);
        alignEomBand(eom.SO_tendon, trochleaPos, insSO, 1.0);
        alignEomBand(eom.IO.mesh, eomOrig.IO, insIO, isAct('IO') ? 1.24 : 1.0);

        [eom.SR, eom.IR, eom.MR, eom.LR, eom.SO_belly, eom.IO].forEach((m) => {
          const active = isAct(m.id);
          m.mat.emissive.setHex(active ? 0xef4444 : 0x3b080d);
          m.mat.emissiveIntensity = active ? 0.65 : 0.16;
        });
      }
    }

    if (earGroup.visible) {
      soundWaves.forEach((w) => {
        w.phase = (w.phase + dt * 0.65) % 1.0;
        canalCurve.getPointAt(w.phase, w.mesh.position);
        w.mesh.scale.setScalar(0.6 + w.phase * 0.7);
        w.mesh.material.opacity = (1 - w.phase) * 0.85;
      });
      const vib = Math.sin(time * 22) * 0.011;
      eardrumGroup.position.x = -0.12 + vib;
      ossicleGroup.rotation.z = vib * 2.4;
    }

    if (entGroup.visible) {
      entAirParticles.forEach((p) => {
        p.phase = (p.phase + dt * 0.36) % 1.0;
        entAirCurve.getPointAt(p.phase, p.mesh.position);
      });
    }

    if (handGroup.visible) {
      const split = state.carpalReleased ? 0.28 : 0.14;
      tclLeft.position.x = THREE.MathUtils.lerp(tclLeft.position.x, -split, k);
      tclRight.position.x = THREE.MathUtils.lerp(tclRight.position.x, split, k);
      nerveMat.emissiveIntensity = state.carpalReleased ? 0.8 + Math.sin(time * 4) * 0.25 : 0.3;
    }
  };

  const getTelemetry = () => ({ subMode: state.subMode, carpalReleased: state.carpalReleased, showMuscles: state.showMuscles });

  const getCameraForSubMode = (sub) => {
    const map = {
      skin_histology: { pos: [0.68, 0.55, 4.65], target: [0.46, 0.34, 0] },
      ear_3d: { pos: [-0.08, 0.08, 5.45], target: [-0.14, -0.02, 0] },
      male_repro: { pos: [0.45, 0.10, 5.05], target: [0.10, -0.04, 0] },
      nose_mouth_3d: { pos: [0.35, 0.08, 5.15], target: [0.12, 0.02, 0] },
      female_repro: { pos: [0.32, 0.28, 3.45], target: [0.05, 0.08, 0.0] },
      eye_3d: { pos: [-2.45, 0.62, 4.15], target: [0.06, 0.0, -0.25] },
      hand_wrist: { pos: [0.22, 0.08, 4.95], target: [0.02, 0.04, 0] },
      leg_knee: { pos: [0.48, 0.02, 5.45], target: [0.06, -0.06, 0] },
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
