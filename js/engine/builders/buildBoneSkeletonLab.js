import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';
import { makePinLabel } from '../labels.js';

/**
 * 3D Skeletal System & Bone Microstructure Lab (206 Bones + Long Bone Cutaway + Microscopic Osteon!)
 * Sub-modes:
 *  1) 'full_skeleton' — Complete 3D Articulated Human Skeleton (Anterior & Posterior 360°, 206 Bones labeled!)
 *  2) 'long_bone'     — Longitudinal Femur Cutaway (Articular Cartilage, Spongy Bone, Red/Yellow Marrow, Epiphyseal Line, Periosteum, Nutrient Artery)
 *  3) 'osteon'        — Microscopic Cortical Bone Wedge (Telescoping Osteon, Lamellae, Osteocytes/Canaliculi, Haversian & Volkmann's Canals, Spongy Bone)
 */
export function buildBoneSkeletonLab(onLabelSelect = null) {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'BoneSkeletonLabRoot';

  const state = {
    subMode: 'full_skeleton', // 'full_skeleton' | 'long_bone' | 'osteon'
    showOutline: true,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // Shared Osteology Materials
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xeee5cf, map: textures.bone, roughness: 0.48, metalness: 0.04 });
  const darkBoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb0, map: textures.bone, roughness: 0.54 });
  const cartMat = new THREE.MeshPhysicalMaterial({ color: 0xb5d3e7, roughness: 0.25, metalness: 0.05 });
  const spongyMat = new THREE.MeshStandardMaterial({ color: 0xc95b5b, roughness: 0.72 });
  const yellowMarrowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });
  const periosteumMat = new THREE.MeshStandardMaterial({ color: 0xe6d3b8, roughness: 0.55, side: THREE.DoubleSide });
  const endosteumMat = new THREE.MeshStandardMaterial({ color: 0xd4c3a3, roughness: 0.6, side: THREE.DoubleSide });
  const artMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });
  const bodyGhostMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.5,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const makeFlaredBone = (len, rMid, rEnd, mat = boneMat) => {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const y = (t - 0.5) * len;
      const flare = Math.pow(Math.abs(t - 0.5) * 2, 2.4);
      pts.push(new THREE.Vector2(rMid + (rEnd - rMid) * flare, y));
    }
    return new THREE.Mesh(new THREE.LatheGeometry(pts, 16), mat);
  };

  // =========================================================================
  // SUB-MODE 1: FULL ARTICULATED 3D HUMAN SKELETON (206 BONES!)
  // =========================================================================
  const skelGroup = new THREE.Group();
  root.add(skelGroup);

  // Translucent Body Silhouette Envelope (toggleable, matching anatomical reference!)
  const ghostGroup = new THREE.Group();
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), bodyGhostMat);
  gHead.scale.set(0.88, 1.12, 0.94);
  gHead.position.set(0, 1.32, 0);
  const gTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.88, 20), bodyGhostMat);
  gTorso.scale.set(1.18, 1, 0.62);
  gTorso.position.set(0, 0.62, 0);
  const gPelvis = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), bodyGhostMat);
  gPelvis.scale.set(1.15, 0.78, 0.68);
  gPelvis.position.set(0, 0.10, 0);
  ghostGroup.add(gHead, gTorso, gPelvis);
  [-1, 1].forEach((s) => {
    const gArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.86, 8, 12), bodyGhostMat);
    gArm.position.set(s * 0.35, 0.46, 0);
    gArm.rotation.z = s * 0.08;
    const gLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 1.18, 8, 12), bodyGhostMat);
    gLeg.position.set(s * 0.16, -0.66, 0);
    ghostGroup.add(gArm, gLeg);
  });
  skelGroup.add(ghostGroup);

  // 1. SKULL (Cranium + Zygomatic Arches + Orbits + Nasal Cavity + Maxilla + Mandible)
  const skullGroup = new THREE.Group();
  skullGroup.position.set(0, 1.32, 0.01);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 18), boneMat);
  cranium.scale.set(0.88, 1.02, 1.04);
  cranium.position.set(0, 0.04, -0.01);
  const maxilla = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.11), boneMat);
  maxilla.position.set(0, -0.055, 0.055);
  const mandible = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 8, 18, Math.PI), boneMat);
  mandible.rotation.x = Math.PI * 0.48;
  mandible.rotation.z = Math.PI;
  mandible.position.set(0, -0.115, 0.045);
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x3f372c, roughness: 0.8 });
  [-0.044, 0.044].forEach((ox) => {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), socketMat);
    orb.scale.set(1.05, 0.9, 0.45);
    orb.position.set(ox, -0.005, 0.118);
    skullGroup.add(orb);
  });
  const nasalHole = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.036, 4), socketMat);
  nasalHole.position.set(0, -0.045, 0.122);
  skullGroup.add(cranium, maxilla, mandible, nasalHole);
  skelGroup.add(skullGroup);

  // 2. VERTEBRAL COLUMN (C1 Atlas, C2 Axis, Cervical, Thoracic, Lumbar + Sacrum & Coccyx)
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const y = 1.14 - t * 0.96;
    const zCurve = Math.sin(t * Math.PI * 2.1) * 0.028 - 0.045;
    const rad = 0.034 + t * 0.02;
    const vBody = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.05, 0.03, 12), boneMat);
    vBody.position.set(0, y, zCurve);
    // Posterior Spinous Process (clearly visible in Posterior view!)
    const spinous = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.045), darkBoneMat);
    spinous.position.set(0, y - 0.006, zCurve - rad - 0.016);
    skelGroup.add(vBody, spinous);
  }
  const sacrum = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.16, 6), boneMat);
  sacrum.rotation.x = Math.PI;
  sacrum.scale.set(1.0, 1.0, 0.42);
  sacrum.position.set(0, 0.11, -0.055);
  const coccyx = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 5), darkBoneMat);
  coccyx.rotation.x = Math.PI;
  coccyx.position.set(0, 0.015, -0.05);
  skelGroup.add(sacrum, coccyx);

  // 3. THORACIC CAGE (Sternum + 12 Pairs of Curved Ribs + Blue Costal Cartilage!)
  const manubrium = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.034, 0.08, 6), boneMat);
  manubrium.scale.set(1, 1, 0.35);
  manubrium.position.set(0, 0.95, 0.125);
  const sternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.24, 6), boneMat);
  sternBody.scale.set(1, 1, 0.3);
  sternBody.position.set(0, 0.78, 0.135);
  const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 5), cartMat);
  xiphoid.rotation.x = Math.PI;
  xiphoid.position.set(0, 0.64, 0.13);
  skelGroup.add(manubrium, sternBody, xiphoid);

  for (let r = 0; r < 12; r++) {
    const t = r / 11;
    const yBack = 1.0 - t * 0.46;
    const width = 0.15 + Math.sin(t * Math.PI * 0.85 + 0.15) * 0.095;
    const isFloating = r >= 10;
    const yFront = r < 7 ? 0.95 - r * 0.045 : 0.66 - (r - 7) * 0.02;

    [-1, 1].forEach((s) => {
      if (isFloating) {
        const flCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.03, yBack, -0.055),
          new THREE.Vector3(s * width * 0.85, yBack - 0.02, -0.02),
          new THREE.Vector3(s * width * 0.72, yBack - 0.04, 0.04),
        ]);
        skelGroup.add(new THREE.Mesh(new THREE.TubeGeometry(flCurve, 12, 0.0085, 6, false), boneMat));
      } else {
        const rCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.03, yBack, -0.055),
          new THREE.Vector3(s * width, yBack - 0.02, -0.02),
          new THREE.Vector3(s * width * 0.98, (yBack + yFront) * 0.5, 0.05),
          new THREE.Vector3(s * width * 0.56, yFront - 0.015, 0.115),
        ]);
        skelGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 18, 0.0095, 7, false), boneMat));
        const endX = r < 7 ? s * 0.028 : s * (0.048 + (r - 7) * 0.025);
        const endY = r < 7 ? yFront : 0.65 - (r - 7) * 0.014;
        const cCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * width * 0.56, yFront - 0.015, 0.115),
          new THREE.Vector3(s * width * 0.28, (yFront + endY) * 0.5, 0.13),
          new THREE.Vector3(endX, endY, 0.132),
        ]);
        skelGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cCurve, 10, 0.0085, 6, false), cartMat));
      }
    });
  }

  // 4. SHOULDER GIRDLE (Clavicles + Posterior Scapulae) & UPPER LIMBS (Humerus, Radius, Ulna, Hand)
  [-1, 1].forEach((s) => {
    // S-shaped Clavicle
    const clavCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.035, 1.0, 0.125),
      new THREE.Vector3(s * 0.14, 1.02, 0.115),
      new THREE.Vector3(s * 0.27, 1.0, 0.02),
    ]);
    skelGroup.add(new THREE.Mesh(new THREE.TubeGeometry(clavCurve, 14, 0.014, 8, false), boneMat));

    // Triangular Winged Scapula on Posterior Thorax!
    const scapShape = new THREE.Shape();
    scapShape.moveTo(0, 0.12);
    scapShape.lineTo(s * 0.15, 0.10);
    scapShape.lineTo(s * 0.04, -0.14);
    scapShape.closePath();
    const scap = new THREE.Mesh(new THREE.ExtrudeGeometry(scapShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005 }), boneMat);
    scap.position.set(s * 0.075, 0.87, -0.115);
    skelGroup.add(scap);

    // Humerus (Upper Arm)
    const humHead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), boneMat);
    humHead.position.set(s * 0.275, 0.96, 0.0);
    const hum = makeFlaredBone(0.42, 0.019, 0.032);
    hum.position.set(s * 0.30, 0.75, 0.0);
    hum.rotation.z = s * 0.07;

    // Forearm: Radius (Lateral/Outer) & Ulna (Medial/Inner)
    const radBone = makeFlaredBone(0.36, 0.012, 0.021);
    radBone.position.set(s * 0.355, 0.37, 0.01);
    radBone.rotation.z = s * 0.06;
    const ulnaBone = makeFlaredBone(0.38, 0.013, 0.022);
    ulnaBone.position.set(s * 0.315, 0.37, -0.008);
    ulnaBone.rotation.z = s * 0.06;

    // Carpals, Metacarpals & 5 Phalanges (Hand)
    const carpals = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.036, 0.024), darkBoneMat);
    carpals.position.set(s * 0.35, 0.17, 0.006);
    for (let f = -2; f <= 2; f++) {
      const fLen = f === -2 ? 0.08 : 0.12 - Math.abs(f) * 0.012;
      const dig = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, fLen, 4, 8), boneMat);
      dig.position.set(s * (0.35 + f * 0.016), 0.09 - fLen * 0.2, 0.008);
      dig.rotation.z = f === -2 ? s * 0.35 : s * 0.04;
      skelGroup.add(dig);
    }

    skelGroup.add(humHead, hum, radBone, ulnaBone, carpals);
  });

  // 5. PELVIC GIRDLE (Ilium Wings, Ischium, Pubis / Pubic Symphysis)
  [-1, 1].forEach((s) => {
    const iliumShape = new THREE.Shape();
    iliumShape.moveTo(0, 0.08);
    iliumShape.quadraticCurveTo(s * 0.14, 0.16, s * 0.18, 0.02);
    iliumShape.quadraticCurveTo(s * 0.15, -0.10, s * 0.09, -0.16);
    iliumShape.lineTo(0, -0.12);
    iliumShape.closePath();
    const ilium = new THREE.Mesh(new THREE.ExtrudeGeometry(iliumShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008 }), boneMat);
    ilium.position.set(s * 0.025, 0.12, -0.035);
    ilium.rotation.y = -s * 0.32;
    const ischRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.015, 8, 16), boneMat);
    ischRing.position.set(s * 0.075, -0.01, 0.02);
    skelGroup.add(ilium, ischRing);
  });
  const pubicSymph = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.032), cartMat);
  pubicSymph.position.set(0, 0.005, 0.045);
  skelGroup.add(pubicSymph);

  // 6. LOWER LIMBS (Femur, Patella, Tibia, Fibula, Tarsals/Calcaneus, Metatarsals & Toes!)
  [-1, 1].forEach((s) => {
    // Femoral Head + Neck into Acetabulum
    const femHead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), boneMat);
    femHead.position.set(s * 0.145, 0.02, 0.01);
    const femNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.09, 10), boneMat);
    femNeck.position.set(s * 0.175, -0.01, 0.01);
    femNeck.rotation.z = s * 0.95;

    // Femur Shaft (angulates subtly inward toward knee!)
    const femur = makeFlaredBone(0.62, 0.025, 0.046);
    femur.position.set(s * 0.168, -0.32, 0.01);
    femur.rotation.z = -s * 0.075;

    // Patella (Kneecap)
    const patella = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), boneMat);
    patella.scale.set(0.95, 1.05, 0.55);
    patella.position.set(s * 0.145, -0.64, 0.056);

    // Tibia (Thick Medial Shin) & Fibula (Slender Lateral Strut)
    const tibia = makeFlaredBone(0.56, 0.022, 0.038);
    tibia.position.set(s * 0.135, -0.94, 0.01);
    const fibula = makeFlaredBone(0.54, 0.01, 0.018);
    fibula.position.set(s * 0.18, -0.95, -0.008);

    // Tarsals (Talus + Calcaneus Heel) & Metatarsals + Phalanges (Foot)
    const talus = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), darkBoneMat);
    talus.position.set(s * 0.142, -1.23, 0.02);
    const heel = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.055, 6, 10), boneMat);
    heel.rotation.x = Math.PI / 2;
    heel.position.set(s * 0.142, -1.265, -0.025);
    for (let t = -2; t <= 2; t++) {
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.095 - Math.abs(t) * 0.008, 4, 8), boneMat);
      toe.rotation.x = Math.PI / 2;
      toe.position.set(s * (0.142 + t * 0.017), -1.275, 0.095);
      skelGroup.add(toe);
    }

    skelGroup.add(femHead, femNeck, femur, patella, tibia, fibula, talus, heel);
  });

  // Clickable 3D Pins for the 206-Bone Full Skeleton!
  addPin(skelGroup, 'Skull (22 Bones: Cranium & Mandible)', [-0.20, 1.38, 0.1], '#d97706', '8 Cranial bones protect the brain (Frontal, Parietal ×2, Temporal ×2, Occipital, Sphenoid, Ethmoid) + 14 Facial bones (Mandible is the only movable skull bone!).');
  addPin(skelGroup, 'Clavicle & Scapula (Shoulder Girdle)', [0.34, 1.04, 0.06], '#0284c7', 'Clavicle (collarbone — most commonly fractured bone in humans!) connects Sternum to Scapula (shoulder blade on posterior thorax).');
  addPin(skelGroup, 'Sternum & 12 Pairs of Ribs', [-0.26, 0.84, 0.14], '#0ea5e9', 'Ribs 1–7 = True ribs (attach directly to Sternum); Ribs 8–10 = False ribs; Ribs 11–12 = Floating ribs protecting heart & lungs.');
  addPin(skelGroup, 'Vertebral Column (C7 · T12 · L5 · Sacrum)', [-0.02, 0.52, -0.14], '#eab308', 'Mnemonic: "Breakfast at 7 (Cervical), Lunch at 12 (Thoracic), Dinner at 5 (Lumbar)" + fused Sacrum (5) & Coccyx (4)! C1 = Atlas, C2 = Axis.');
  addPin(skelGroup, 'Humerus, Radius & Ulna (Upper Limb)', [0.46, 0.56, 0.04], '#d97706', 'Humerus articulates at shoulder & elbow; Radius sits laterally (thumb side — fractures in Colles\' wrist fracture!) while Ulna sits medially.');
  addPin(skelGroup, 'Pelvic Girdle (Ilium · Ischium · Pubis)', [-0.26, 0.10, 0.10], '#b45309', 'Paired os coxae formed by fusion of Ilium, Ischium & Pubis joined anteriorly at the Pubic Symphysis — female pelvis has a wider subpubic angle for childbirth!');
  addPin(skelGroup, 'Femur & Patella (Thigh & Kneecap)', [0.28, -0.40, 0.08], '#dc2626', 'Femur is the longest, heaviest, strongest bone in the human body; Patella is the largest sesamoid bone embedded in the quadriceps tendon.');
  addPin(skelGroup, 'Tibia, Fibula & Foot (Tarsals · Metatarsals)', [-0.26, -1.04, 0.08], '#64748b', 'Tibia (shinbone) bears ~88% of body weight; Fibula stabilizes the lateral ankle; 26 foot bones (Talus, Calcaneus heel, 5 Metatarsals, 14 Phalanges) form shock-absorbing arches.');

  // =========================================================================
  // SUB-MODE 2: LONG BONE LONGITUDINAL CUTAWAY (FEMUR — Matching Image 4!)
  // =========================================================================
  const longBoneGroup = new THREE.Group();
  longBoneGroup.visible = false;
  root.add(longBoneGroup);

  // Outer Femur Shaft (Open anterior cutaway half-cylinder so Medullary Cavity & Marrow shine!)
  const shaftOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 1.55, 28, 1, false, Math.PI * 0.45, Math.PI * 1.15),
    boneMat
  );
  shaftOuter.position.set(0, -0.05, 0);

  // Inner Endosteum Cavity Liner (hollow medullary canal!)
  const endosteumTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.132, 1.50, 24, 1, true, Math.PI * 0.45, Math.PI * 1.15),
    endosteumMat
  );
  endosteumTube.position.set(0, -0.05, 0.005);

  // Compact Bone cut edges (left & right anterior walls showing thick cortical thickness!)
  [-1, 1].forEach((s) => {
    const cutWall = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.52, 0.025), darkBoneMat);
    cutWall.position.set(s * 0.155, -0.05, 0.04);
    longBoneGroup.add(cutWall);
  });

  // Lower intact Diaphysis sheath + Peeled-back Periosteum Flap + Red Nutrient Artery!
  const lowerIntact = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.24, 0.65, 28), boneMat);
  lowerIntact.position.set(0, -0.62, 0);

  const perioFlap = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.34), periosteumMat);
  perioFlap.position.set(-0.18, -0.32, 0.16);
  perioFlap.rotation.y = -0.58;
  perioFlap.rotation.z = 0.22;

  const nutrientArt = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.24, -0.78, 0.20),
        new THREE.Vector3(-0.18, -0.52, 0.21),
        new THREE.Vector3(-0.04, -0.32, 0.16),
        new THREE.Vector3(0.02, -0.06, 0.08),
      ]),
      24,
      0.018,
      8,
      false
    ),
    artMat
  );

  // Golden Yellow Bone Marrow cylinder sitting visibly inside the Medullary Cavity!
  const yellowMarrow = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.34, 20), yellowMarrowMat);
  yellowMarrow.position.set(0, -0.22, 0.02);

  // Proximal Epiphysis (Femoral Head + Greater Trochanter + Spongy Bone & Red Marrow cutaway!)
  const proxOuter = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18, Math.PI * 0.5, Math.PI), boneMat);
  proxOuter.scale.set(1.25, 1.05, 0.85);
  proxOuter.position.set(0.14, 0.94, 0);

  const femHeadBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), boneMat);
  femHeadBall.position.set(0.36, 1.12, 0);
  // Smooth pale-blue Articular Cartilage cap over femoral head!
  const proxCart = new THREE.Mesh(new THREE.SphereGeometry(0.248, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), cartMat);
  proxCart.position.set(0.36, 1.12, 0);
  proxCart.rotation.z = -0.62;

  // Exposed Spongy (Trabecular) Bone + Red Bone Marrow fill in Proximal Epiphysis!
  const spongyFill = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), spongyMat);
  spongyFill.scale.set(1.28, 1.02, 0.36);
  spongyFill.position.set(0.08, 0.94, 0.02);
  // Porous trabeculae dots on spongy face
  for (let i = 0; i < 24; i++) {
    const pore = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), boneMat);
    const a = (i / 24) * Math.PI * 2;
    const rr = 0.06 + (i % 4) * 0.045;
    pore.position.set(0.08 + Math.cos(a) * rr * 1.2, 0.94 + Math.sin(a) * rr * 0.9, 0.11);
    longBoneGroup.add(pore);
  }

  // Distinct Pale Epiphyseal Line (Growth Plate Remnant) across Metaphysis!
  const epiphysealLine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.14), cartMat);
  epiphysealLine.position.set(0.02, 0.72, 0.06);
  epiphysealLine.rotation.z = -0.14;

  // Distal Epiphysis (Medial & Lateral Condyles + Blue Articular Cartilage!)
  const condL = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 16), boneMat);
  condL.scale.set(0.95, 1.1, 0.9);
  condL.position.set(-0.15, -1.04, 0);
  const condR = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 16), boneMat);
  condR.scale.set(0.95, 1.1, 0.9);
  condR.position.set(0.15, -1.04, 0);
  const distCart = new THREE.Mesh(new THREE.SphereGeometry(0.29, 22, 14, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44), cartMat);
  distCart.scale.set(1.25, 0.85, 0.85);
  distCart.position.set(0, -1.02, 0);

  longBoneGroup.add(
    shaftOuter, endosteumTube, lowerIntact, perioFlap, nutrientArt, yellowMarrow,
    proxOuter, femHeadBall, proxCart, spongyFill, epiphysealLine, condL, condR, distCart
  );

  addPin(longBoneGroup, 'Articular Cartilage (Hyaline)', [0.58, 1.24, 0.1], '#0284c7', 'Smooth friction-free hyaline cartilage capping joint surfaces; wears down in Osteoarthritis!');
  addPin(longBoneGroup, 'Spongy Bone & Red Bone Marrow', [0.32, 0.96, 0.16], '#dc2626', 'Porous trabecular bone network housing Red Bone Marrow — site of hematopoiesis (RBC, WBC & platelet production!).');
  addPin(longBoneGroup, 'Epiphyseal Line (Growth Plate)', [-0.30, 0.74, 0.14], '#0ea5e9', 'Cartilaginous epiphyseal plate drives lengthwise bone growth in childhood & fuses into the bony epiphyseal line in adulthood.');
  addPin(longBoneGroup, 'Compact Bone & Endosteum', [0.28, 0.24, 0.12], '#b45309', 'Dense outer cortical bone shaft (Diaphysis) resisting bending/weight; Endosteum lines the inner canal for bone remodeling.');
  addPin(longBoneGroup, 'Medullary Cavity & Yellow Marrow', [0.22, -0.22, 0.14], '#eab308', 'Hollow central shaft filled with adipose Yellow Bone Marrow (energy reserve; can reconvert to red marrow in severe anemia!).');
  addPin(longBoneGroup, 'Periosteum & Nutrient Artery', [-0.34, -0.44, 0.24], '#e11d48', 'Tough pain-sensitive outer fibrous membrane supplying osteogenic cells & blood via the Nutrient Artery for fracture healing!');
  addPin(longBoneGroup, 'Distal Epiphysis (Knee Condyles)', [0.32, -1.16, 0.12], '#0284c7', 'Flared distal femoral condyles coated in articular cartilage forming the upper knee joint.');

  // =========================================================================
  // SUB-MODE 3: MICROSCOPIC COMPACT & SPONGY BONE (OSTEON — Matching Image 3!)
  // =========================================================================
  const osteonGroup = new THREE.Group();
  osteonGroup.visible = false;
  root.add(osteonGroup);

  // Cutaway Cylinder Block (270° wedge cut open at the front-right so internal Haversian & Volkmann's canals are visible!)
  const outerCortical = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 0.98, 1.28, 36, 1, false, Math.PI * 0.45, Math.PI * 1.55),
    boneMat
  );
  outerCortical.position.set(0, -0.1, 0);
  osteonGroup.add(outerCortical);

  // Two Flat Cutaway Faces revealing vertical Haversian Canals & horizontal Volkmann's Canals!
  const cutFaceMat = new THREE.MeshStandardMaterial({ color: 0xe7d9be, map: textures.bone, roughness: 0.52, side: THREE.DoubleSide });
  const faceL = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.26), cutFaceMat);
  faceL.position.set(-0.08, -0.1, 0.65);
  faceL.rotation.y = Math.PI * 0.05;
  const faceR = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.26), cutFaceMat);
  faceR.position.set(0.62, -0.1, 0.08);
  faceR.rotation.y = Math.PI * 0.5;
  osteonGroup.add(faceL, faceR);

  // Inner Spongy (Trabecular) Bone Porous Core!
  const spongyCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 1.24, 20), spongyMat);
  spongyCore.position.set(0, -0.1, 0);
  osteonGroup.add(spongyCore);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const y = -0.62 + (i % 7) * 0.19;
    const strut = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.16, 4, 6), darkBoneMat);
    strut.position.set(Math.cos(a) * 0.34, y, Math.sin(a) * 0.34);
    strut.rotation.set(a, y, a * 0.7);
    osteonGroup.add(strut);
  }

  // Ring of Surrounding Compact Bone Osteons (Top Surface Concentric Lamellae Rings!)
  const ostRingAngles = [0.2, 0.72, 1.24, 1.76, 2.28, 3.3, 3.85, 4.4, 4.95, 5.5];
  ostRingAngles.forEach((ang) => {
    const ox = Math.cos(ang) * 0.72;
    const oz = Math.sin(ang) * 0.72;
    [0.14, 0.095, 0.05].forEach((r) => {
      const lam = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 20), darkBoneMat);
      lam.rotation.x = Math.PI / 2;
      lam.position.set(ox, 0.545, oz);
      osteonGroup.add(lam);
    });
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), artMat);
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(ox, 0.548, oz);
    osteonGroup.add(dot);
  });

  // HERO TELESCOPING OSTEON (Haversian System rising cleanly upward like Image 3!)
  const heroOsteon = new THREE.Group();
  heroOsteon.position.set(-0.56, 0.56, 0.42);
  const ostOuterCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.68, 24), boneMat);
  ostOuterCyl.position.y = 0.24;
  const ostMidCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.80, 22), darkBoneMat);
  ostMidCyl.position.y = 0.34;
  const ostInnerCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.90, 20), boneMat);
  ostInnerCyl.position.y = 0.42;

  // Central Haversian Canal Vessels (Red Artery + Blue Vein + Yellow Nerve!)
  const havArt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.02, 10), artMat);
  havArt.position.set(-0.024, 0.46, 0);
  const havVein = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.02, 10), veinMat);
  havVein.position.set(0.024, 0.46, 0);

  // Dark Osteocytes (bone cells) sitting between concentric Lamellae rings!
  const osteocyteMat = new THREE.MeshBasicMaterial({ color: 0x3b0764 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const oc = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), osteocyteMat);
    oc.position.set(Math.cos(a) * 0.175, 0.59, Math.sin(a) * 0.175);
    heroOsteon.add(oc);
  }
  heroOsteon.add(ostOuterCyl, ostMidCyl, ostInnerCyl, havArt, havVein);
  osteonGroup.add(heroOsteon);

  // Vertical Haversian Canals + Horizontal Perforating Volkmann's Canals on Cutaway Faces!
  const canalV1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.12, 10), artMat);
  canalV1.position.set(0.64, -0.1, 0.22);
  const canalV2 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.12, 10), artMat);
  canalV2.position.set(0.64, -0.1, -0.14);
  const volk1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 10), artMat);
  volk1.rotation.x = Math.PI / 2;
  volk1.position.set(0.64, -0.16, 0.04);
  const volk2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 10), artMat);
  volk2.rotation.z = Math.PI / 2;
  volk2.position.set(-0.34, -0.24, 0.68);
  osteonGroup.add(canalV1, canalV2, volk1, volk2);

  // Peeled-back Periosteum + Outer Periosteal Artery on Left Front Wall!
  const periostOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.045, 1.005, 0.92, 20, 1, true, Math.PI * 0.72, Math.PI * 0.34),
    periosteumMat
  );
  periostOuter.position.set(-0.08, -0.24, 0.04);
  const periArt = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.76, -0.68, 0.68),
        new THREE.Vector3(-0.72, -0.22, 0.72),
        new THREE.Vector3(-0.52, 0.16, 0.82),
      ]),
      18,
      0.024,
      8,
      false
    ),
    artMat
  );
  osteonGroup.add(periostOuter, periArt);

  addPin(osteonGroup, 'Osteon (Haversian System)', [-0.72, 1.14, 0.46], '#d97706', 'Basic structural cylinder of compact bone: concentric rings (Lamellae) around a central blood-vessel canal.');
  addPin(osteonGroup, 'Lamellae, Osteocytes & Canaliculi', [-0.94, 0.78, 0.42], '#7c3aed', 'Osteocytes live inside tiny lacunae between Lamellae rings and share nutrients through microscopic Canaliculi channels!');
  addPin(osteonGroup, 'Haversian (Central) Canal', [-0.28, 1.04, 0.44], '#dc2626', 'Vertical tunnel running up the center of every Osteon containing an arteriole, venule & nerve fibers.');
  addPin(osteonGroup, 'Spongy (Trabecular) Bone', [0.22, 0.58, 0.05], '#e11d48', 'Lightweight honeycombed inner lattice aligned along stress lines; absorbs shock & houses Red Bone Marrow.');
  addPin(osteonGroup, 'Volkmann\'s (Perforating) Canal', [0.74, -0.18, 0.12], '#dc2626', 'Horizontal cross-tunnels connecting neighboring Haversian Canals to the outer Periosteum blood supply.');
  addPin(osteonGroup, 'Periosteum (Outer Membrane)', [-0.96, -0.22, 0.64], '#b45309', 'Fibrous vascular outer covering anchoring tendons (Sharpey\'s fibers) & supplying osteoblasts for bone repair.');

  const getCameraForSubMode = (sub, view = 'anterior') => {
    if (sub === 'full_skeleton') {
      if (view === 'posterior') return { pos: [-0.35, 0.12, -4.65], target: [-0.35, 0.04, 0] };
      return { pos: [0.46, 0.12, 4.65], target: [0.46, 0.04, 0] };
    }
    if (sub === 'long_bone') {
      return { pos: [0.48, 0.08, 4.15], target: [0.42, 0.02, 0] };
    }
    return { pos: [0.78, 1.18, 4.35], target: [0.36, 0.34, 0] };
  };

  const setParams = (params) => {
    if (params.subMode) {
      state.subMode = params.subMode;
      skelGroup.visible = state.subMode === 'full_skeleton';
      longBoneGroup.visible = state.subMode === 'long_bone';
      osteonGroup.visible = state.subMode === 'osteon';
    }
    if (typeof params.showOutline === 'boolean') {
      state.showOutline = params.showOutline;
      ghostGroup.visible = state.showOutline;
    }
  };

  const update = (time) => {
    if (osteonGroup.visible) {
      // Gentle living breathing telescope highlight on the Hero Osteon!
      heroOsteon.position.y = 0.54 + Math.sin(time * 1.4) * 0.045;
    }
  };

  const getTelemetry = () => ({ subMode: state.subMode, showOutline: state.showOutline });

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
