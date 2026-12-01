import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';
import { makePinLabel } from '../labels.js';

/**
 * Detailed 3D Skeletal System & Bone Microstructure Lab (4 Interactive Modules!):
 *  1) 'full_skeleton' — Detailed 3D Human Skeleton (Sculpted Skull w/ Zygomatic Arches & Teeth, Spine w/ Discs,
 *                       Ribcage, Bowl Pelvis w/ Trochanters & Condyles, Articulated Hands & Feet — Anterior/Lateral/Posterior!)
 *  2) 'foot_bones'    — 26-Bone Foot Skeleton (Calcaneus, Talus, Cuboid, Navicular, 3 Cuneiforms, 5 Metatarsals,
 *                       Proximal/Middle/Distal Phalanges + Transverse Tarsal & Lisfranc Joint lines!)
 *  3) 'long_bone'     — Longitudinal Femur Cutaway (Articular Cartilage, Spongy Bone, Red/Yellow Marrow, Epiphyseal Line, Periosteum, Nutrient Artery)
 *  4) 'osteon'        — Microscopic Cortical Bone Wedge (Telescoping Osteon, Lamellae, Osteocytes/Canaliculi, Haversian & Volkmann's Canals, Spongy Bone)
 */
export function buildBoneSkeletonLab(onLabelSelect = null) {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'BoneSkeletonLabRoot';

  const state = {
    subMode: 'full_skeleton', // 'full_skeleton' | 'foot_bones' | 'long_bone' | 'osteon'
    showOutline: false,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // Shared Anatomical Osteology Materials
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe9dec6, map: textures.bone, roughness: 0.52, metalness: 0.04 });
  const darkBoneMat = new THREE.MeshStandardMaterial({ color: 0xd1c1a3, map: textures.bone, roughness: 0.58 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.22 });
  const cartMat = new THREE.MeshPhysicalMaterial({ color: 0xafcce0, roughness: 0.28, metalness: 0.04 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x94b8d1, roughness: 0.45 });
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
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const makeAnatLongBone = (len, rMid, rTop, rBot, mat = boneMat) => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const y = (t - 0.5) * len;
      const rEnd = t < 0.5 ? rBot : rTop;
      const flare = Math.pow(Math.abs(t - 0.5) * 2, 2.8);
      pts.push(new THREE.Vector2(rMid + (rEnd - rMid) * flare, y));
    }
    return new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mat);
  };

  // =========================================================================
  // SUB-MODE 1: DETAILED REALISTIC 3D HUMAN SKELETON (206 BONES!)
  // =========================================================================
  const skelGroup = new THREE.Group();
  root.add(skelGroup);

  // Optional Subtle Body Contour Envelope
  const ghostGroup = new THREE.Group();
  ghostGroup.visible = state.showOutline;
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), bodyGhostMat);
  gHead.scale.set(0.86, 1.12, 0.94);
  gHead.position.set(0, 1.32, 0);
  const gTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.88, 20), bodyGhostMat);
  gTorso.scale.set(1.18, 1, 0.62);
  gTorso.position.set(0, 0.62, 0);
  const gPelvis = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), bodyGhostMat);
  gPelvis.scale.set(1.15, 0.78, 0.68);
  gPelvis.position.set(0, 0.10, 0);
  ghostGroup.add(gHead, gTorso, gPelvis);
  [-1, 1].forEach((s) => {
    const gArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.86, 8, 12), bodyGhostMat);
    gArm.position.set(s * 0.35, 0.46, 0);
    gArm.rotation.z = s * 0.08;
    const gLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 1.18, 8, 12), bodyGhostMat);
    gLeg.position.set(s * 0.16, -0.66, 0);
    ghostGroup.add(gArm, gLeg);
  });
  skelGroup.add(ghostGroup);

  // 1. REALISTIC ANATOMICAL SKULL (Cranium, Sutures, Brow Ridge, Zygomatic Arches, Orbits, Piriform Aperture, Maxilla, Teeth & Mandible!)
  const skullGroup = new THREE.Group();
  skullGroup.position.set(0, 1.33, 0.01);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.132, 28, 22), boneMat);
  cranium.scale.set(0.84, 0.96, 1.06);
  cranium.position.set(0, 0.055, -0.02);

  // Subtle Coronal & Sagittal Cranial Sutures
  const sutureMat = new THREE.MeshBasicMaterial({ color: 0x8c7b65 });
  const coronalSuture = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.0022, 6, 28, Math.PI), sutureMat);
  coronalSuture.position.set(0, 0.068, 0.015);
  const sagittalSuture = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.0022, 6, 28, Math.PI * 0.85), sutureMat);
  sagittalSuture.rotation.y = Math.PI / 2;
  sagittalSuture.position.set(0, 0.056, -0.02);

  // Supraorbital Brow Ridge + Nasal Bridge + Zygomatic Cheekbone Arches!
  const browRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.11, 6, 10), boneMat);
  browRidge.rotation.z = Math.PI / 2;
  browRidge.position.set(0, 0.028, 0.105);

  const nasalBridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.044, 0.024), boneMat);
  nasalBridge.position.set(0, 0.002, 0.116);
  nasalBridge.rotation.x = -0.22;

  const cavityDark = new THREE.MeshStandardMaterial({ color: 0x261f18, roughness: 0.9 });
  [-1, 1].forEach((s) => {
    // Deep recessed eye orbit + bony orbital rim
    const orbHollow = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), cavityDark);
    orbHollow.scale.set(1.08, 0.92, 0.55);
    orbHollow.position.set(s * 0.042, 0.002, 0.098);
    const orbRim = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0085, 8, 18), boneMat);
    orbRim.position.set(s * 0.042, 0.002, 0.106);
    orbRim.rotation.y = s * 0.18;

    // Prominent Zygomatic (Cheekbone) Arch sweeping back to Temporal Bone!
    const zygoCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.058, -0.022, 0.098),
      new THREE.Vector3(s * 0.095, -0.026, 0.055),
      new THREE.Vector3(s * 0.094, -0.018, -0.018),
    ]);
    const zygoArch = new THREE.Mesh(new THREE.TubeGeometry(zygoCurve, 14, 0.014, 8, false), boneMat);

    // Temporal Mastoid Process behind ear
    const mastoid = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.038, 8), darkBoneMat);
    mastoid.rotation.x = Math.PI;
    mastoid.position.set(s * 0.088, -0.058, -0.042);

    // Mandibular Ramus ascending vertically to TMJ jaw hinge!
    const ramus = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.088, 0.042), boneMat);
    ramus.position.set(s * 0.072, -0.068, 0.015);
    ramus.rotation.x = 0.14;

    skullGroup.add(orbHollow, orbRim, zygoArch, mastoid, ramus);
  });

  // Piriform Nasal Aperture + Nasal Septum
  const nasalCav = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.045, 6), cavityDark);
  nasalCav.position.set(0, -0.032, 0.108);
  const septum = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.038, 0.018), darkBoneMat);
  septum.position.set(0, -0.032, 0.11);

  // Sculpted Upper Maxilla & Lower Mandible Horseshoe + Upper & Lower Teeth Rows!
  const maxillaArch = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.042, 18, 1, false, -Math.PI * 0.55, Math.PI * 1.1), boneMat);
  maxillaArch.position.set(0, -0.056, 0.052);
  const mandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, -0.098, 0.016),
    new THREE.Vector3(-0.052, -0.122, 0.082),
    new THREE.Vector3(0, -0.128, 0.104), // Mental protuberance (chin!)
    new THREE.Vector3(0.052, -0.122, 0.082),
    new THREE.Vector3(0.072, -0.098, 0.016),
  ]);
  const mandBody = new THREE.Mesh(new THREE.TubeGeometry(mandCurve, 22, 0.017, 10, false), boneMat);

  for (let i = -3; i <= 3; i++) {
    const ang = i * 0.22;
    const tx = Math.sin(ang) * 0.052;
    const tz = 0.052 + Math.cos(ang) * 0.052;
    const upT = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.017, 0.01), toothMat);
    upT.position.set(tx, -0.078, tz);
    upT.rotation.y = ang;
    const loT = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.016, 0.01), toothMat);
    loT.position.set(tx * 0.96, -0.098, tz * 0.98);
    loT.rotation.y = ang;
    skullGroup.add(upT, loT);
  }
  skullGroup.add(cranium, coronalSuture, sagittalSuture, browRidge, nasalBridge, nasalCav, septum, maxillaArch, mandBody);
  skelGroup.add(skullGroup);

  // 2. VERTEBRAL COLUMN (C1–C7, T1–T12, L1–L5 with Intervertebral Discs, Transverse & Spinous Processes + Sacrum & Coccyx!)
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const y = 1.15 - t * 0.96;
    const zCurve = Math.sin(t * Math.PI * 2.15) * 0.032 - 0.048; // realistic cervical/thoracic/lumbar S-curve!
    const rad = 0.028 + t * 0.024;
    const vBody = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.04, 0.025, 14), boneMat);
    vBody.position.set(0, y, zCurve);
    const ivDisc = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.96, rad * 0.96, 0.011, 14), discMat);
    ivDisc.position.set(0, y - 0.019, zCurve);
    const spinous = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 0.046), darkBoneMat);
    spinous.position.set(0, y - 0.008, zCurve - rad - 0.018);
    spinous.rotation.x = 0.35;
    const trans = new THREE.Mesh(new THREE.BoxGeometry(rad * 2.9, 0.011, 0.014), darkBoneMat);
    trans.position.set(0, y, zCurve - rad * 0.55);
    skelGroup.add(vBody, ivDisc, spinous, trans);
  }

  // Sculpted Triangular Sacrum with Sacral Foramina + Curved Coccyx
  const sacrumShape = new THREE.Shape();
  sacrumShape.moveTo(-0.075, 0.08);
  sacrumShape.lineTo(0.075, 0.08);
  sacrumShape.quadraticCurveTo(0.055, -0.02, 0.022, -0.09);
  sacrumShape.lineTo(-0.022, -0.09);
  sacrumShape.quadraticCurveTo(-0.055, -0.02, -0.075, 0.08);
  const sacrum = new THREE.Mesh(new THREE.ExtrudeGeometry(sacrumShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006 }), boneMat);
  sacrum.position.set(0, 0.10, -0.072);
  sacrum.rotation.x = 0.14;
  const coccyx = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 6), darkBoneMat);
  coccyx.rotation.x = Math.PI - 0.3;
  coccyx.position.set(0, -0.005, -0.048);
  skelGroup.add(sacrum, coccyx);

  // 3. THORACIC CAGE (Manubrium/Body/Xiphoid Sternum + 12 Pairs of Tapered Ribs + Costal Cartilage!)
  const manubrium = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.034, 0.082, 6), boneMat);
  manubrium.scale.set(1, 1, 0.34);
  manubrium.position.set(0, 0.96, 0.122);
  const sternBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.24, 6), boneMat);
  sternBody.scale.set(1, 1, 0.3);
  sternBody.position.set(0, 0.79, 0.132);
  const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.052, 5), cartMat);
  xiphoid.rotation.x = Math.PI;
  xiphoid.position.set(0, 0.65, 0.128);
  skelGroup.add(manubrium, sternBody, xiphoid);

  for (let r = 0; r < 12; r++) {
    const t = r / 11;
    const yBack = 1.01 - t * 0.48;
    const width = 0.145 + Math.sin(t * Math.PI * 0.86 + 0.14) * 0.102;
    const isFloating = r >= 10;
    const yFront = r < 7 ? 0.96 - r * 0.045 : 0.66 - (r - 7) * 0.02;

    [-1, 1].forEach((s) => {
      if (isFloating) {
        const flCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.032, yBack, -0.055),
          new THREE.Vector3(s * width * 0.85, yBack - 0.022, -0.02),
          new THREE.Vector3(s * width * 0.7, yBack - 0.045, 0.04),
        ]);
        skelGroup.add(new THREE.Mesh(new THREE.TubeGeometry(flCurve, 12, 0.0085, 7, false), boneMat));
      } else {
        const rCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.032, yBack, -0.055),
          new THREE.Vector3(s * width * 0.96, yBack - 0.02, -0.025),
          new THREE.Vector3(s * width, (yBack + yFront) * 0.5, 0.048),
          new THREE.Vector3(s * width * 0.55, yFront - 0.015, 0.112),
        ]);
        skelGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 20, 0.0095, 8, false), boneMat));
        const endX = r < 7 ? s * 0.028 : s * (0.046 + (r - 7) * 0.022);
        const endY = r < 7 ? yFront : 0.655 - (r - 7) * 0.014;
        const cCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * width * 0.55, yFront - 0.015, 0.112),
          new THREE.Vector3(s * width * 0.28, Math.min(yFront, endY) - 0.008, 0.128),
          new THREE.Vector3(endX, endY, 0.13),
        ]);
        skelGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cCurve, 10, 0.0082, 6, false), cartMat));
      }
    });
  }

  // 4. SHOULDER GIRDLE (S-Clavicles + Winged Posterior Scapulae with Spine Ridge) & DETAILED UPPER LIMBS
  [-1, 1].forEach((s) => {
    const clavCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.035, 1.01, 0.122),
      new THREE.Vector3(s * 0.13, 1.03, 0.12),
      new THREE.Vector3(s * 0.22, 1.01, 0.05),
      new THREE.Vector3(s * 0.285, 1.0, -0.01),
    ]);
    skelGroup.add(new THREE.Mesh(new THREE.TubeGeometry(clavCurve, 18, 0.0135, 8, false), boneMat));

    const scapShape = new THREE.Shape();
    scapShape.moveTo(0, 0.12);
    scapShape.lineTo(s * 0.16, 0.11);
    scapShape.quadraticCurveTo(s * 0.13, -0.02, s * 0.03, -0.15);
    scapShape.lineTo(-s * 0.01, -0.02);
    scapShape.closePath();
    const scap = new THREE.Mesh(new THREE.ExtrudeGeometry(scapShape, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004 }), boneMat);
    scap.position.set(s * 0.072, 0.87, -0.118);
    // Scapular Spine ridge posteriorly -> Acromion
    const scapSpine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.032), darkBoneMat);
    scapSpine.position.set(s * 0.155, 0.94, -0.122);
    scapSpine.rotation.z = s * 0.16;

    // Humerus with Spherical Head + Distal Epicondyles
    const humHead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), boneMat);
    humHead.position.set(s * 0.278, 0.96, 0.0);
    const hum = makeAnatLongBone(0.41, 0.017, 0.030, 0.034);
    hum.position.set(s * 0.305, 0.75, 0.0);
    hum.rotation.z = s * 0.075;
    const elbowCond = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.068, 12), darkBoneMat);
    elbowCond.rotation.z = Math.PI / 2;
    elbowCond.position.set(s * 0.322, 0.545, 0.0);

    // Forearm: Radius (Lateral/Thumb) & Ulna (Medial w/ Olecranon!)
    const radBone = makeAnatLongBone(0.35, 0.011, 0.017, 0.024);
    radBone.position.set(s * 0.36, 0.365, 0.01);
    radBone.rotation.z = s * 0.065;
    const ulnaBone = makeAnatLongBone(0.37, 0.012, 0.024, 0.015);
    ulnaBone.position.set(s * 0.318, 0.37, -0.008);
    ulnaBone.rotation.z = s * 0.06;

    // Articulated Hand: 2 Rows of Carpals + 5 Metacarpals + Proximal/Distal Phalanges!
    for (let c = 0; c < 4; c++) {
      const cb = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), darkBoneMat);
      cb.position.set(s * (0.325 + c * 0.016), 0.178, 0.006);
      skelGroup.add(cb);
    }
    for (let f = -2; f <= 2; f++) {
      const fx = s * (0.352 + f * 0.0165);
      const isThumb = f === 2;
      const mLen = isThumb ? 0.042 : 0.062 - Math.abs(f) * 0.005;
      const pLen = isThumb ? 0.042 : 0.068 - Math.abs(f) * 0.008;
      const meta = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0068, mLen, 8), boneMat);
      meta.position.set(fx, 0.135, 0.008);
      meta.rotation.z = isThumb ? -s * 0.38 : s * f * 0.03;
      const phal = new THREE.Mesh(new THREE.CapsuleGeometry(0.0052, pLen, 4, 8), boneMat);
      phal.position.set(fx + (isThumb ? s * 0.018 : 0), 0.065 + (isThumb ? 0.03 : 0), 0.01);
      phal.rotation.z = isThumb ? -s * 0.42 : s * f * 0.03;
      skelGroup.add(meta, phal);
    }

    skelGroup.add(scap, scapSpine, humHead, hum, elbowCond, radBone, ulnaBone);
  });

  // 5. ANATOMICAL BOWL-SHAPED PELVIC GIRDLE (Flared Iliac Wings + Curved Crests + Acetabulum + Obturator Foramen + Pubic Symphysis!)
  [-1, 1].forEach((s) => {
    const iliumShape = new THREE.Shape();
    iliumShape.moveTo(0, 0.04);
    iliumShape.bezierCurveTo(s * 0.08, 0.16, s * 0.18, 0.16, s * 0.20, 0.04); // flared iliac crest -> ASIS!
    iliumShape.bezierCurveTo(s * 0.18, -0.06, s * 0.14, -0.11, s * 0.11, -0.14);
    iliumShape.lineTo(s * 0.04, -0.10);
    iliumShape.closePath();
    const ilium = new THREE.Mesh(new THREE.ExtrudeGeometry(iliumShape, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.008, bevelSegments: 3 }), boneMat);
    ilium.position.set(s * 0.025, 0.12, -0.042);
    ilium.rotation.y = -s * 0.44; // curves naturally forward into pelvic bowl!

    // Obturator ring (Superior/Inferior Pubic Ramus + Ischial Tuberosity!)
    const obtRing = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.014, 10, 18), boneMat);
    obtRing.scale.set(0.95, 1.15, 0.85);
    obtRing.position.set(s * 0.072, -0.022, 0.015);
    obtRing.rotation.y = -s * 0.25;

    // Acetabulum hip socket rim
    const acetab = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 8, 16), darkBoneMat);
    acetab.rotation.y = s * Math.PI * 0.42;
    acetab.position.set(s * 0.142, 0.01, 0.01);

    skelGroup.add(ilium, obtRing, acetab);
  });
  const pubicSymph = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.044, 0.03), cartMat);
  pubicSymph.position.set(0, -0.018, 0.042);
  skelGroup.add(pubicSymph);

  // 6. DETAILED LOWER LIMBS (Femoral Head/Neck/Greater Trochanter/Condyles, Patella, Tibia/Fibula Malleoli, Articulated Foot!)
  [-1, 1].forEach((s) => {
    const femHead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), boneMat);
    femHead.position.set(s * 0.142, 0.012, 0.01);
    const femNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.095, 12), boneMat);
    femNeck.position.set(s * 0.175, -0.018, 0.01);
    femNeck.rotation.z = s * 0.92;
    // Prominent Greater Trochanter on lateral upper femur!
    const grTroch = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), darkBoneMat);
    grTroch.scale.set(0.95, 1.25, 0.9);
    grTroch.position.set(s * 0.205, -0.022, 0.004);

    const femur = makeAnatLongBone(0.60, 0.023, 0.036, 0.048);
    femur.position.set(s * 0.172, -0.33, 0.01);
    femur.rotation.z = -s * 0.088; // natural anatomical Q-angle toward knee!

    // Paired Femoral Condyles + Patella
    [-0.024, 0.024].forEach((cx) => {
      const cond = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), boneMat);
      cond.scale.set(0.9, 1.0, 1.25);
      cond.position.set(s * 0.145 + cx, -0.635, 0.005);
      skelGroup.add(cond);
    });
    const patella = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), boneMat);
    patella.scale.set(0.95, 1.05, 0.55);
    patella.position.set(s * 0.145, -0.635, 0.056);

    // Tibia (with Plateau & Medial Malleolus) + Fibula (with Head & Lateral Malleolus)
    const tibia = makeAnatLongBone(0.55, 0.020, 0.042, 0.030);
    tibia.position.set(s * 0.136, -0.94, 0.01);
    const fibula = makeAnatLongBone(0.53, 0.0095, 0.018, 0.017);
    fibula.position.set(s * 0.18, -0.955, -0.008);

    // Articulated Foot (Talus, Calcaneus Heel, Tarsals, 5 Metatarsals & Toes!)
    const talus = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), darkBoneMat);
    talus.scale.set(1.0, 0.85, 1.2);
    talus.position.set(s * 0.142, -1.23, 0.018);
    const heel = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.06, 6, 10), boneMat);
    heel.rotation.x = Math.PI / 2;
    heel.position.set(s * 0.142, -1.268, -0.03);
    for (let t = -2; t <= 2; t++) {
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.0078, 0.10 - Math.abs(t) * 0.008, 4, 8), boneMat);
      toe.rotation.x = Math.PI / 2;
      toe.position.set(s * (0.142 + t * 0.016), -1.276, 0.098);
      skelGroup.add(toe);
    }

    skelGroup.add(femHead, femNeck, grTroch, femur, patella, tibia, fibula, talus, heel);
  });

  // Clean Clickable 3D Labels for Full Skeleton
  addPin(skelGroup, 'Skull (Cranium · Zygomatic · Mandible)', [-0.22, 1.38, 0.1], '#d97706', '22 bones: 8 Cranial (Frontal, Parietal ×2, Temporal ×2, Occipital, Sphenoid, Ethmoid) + 14 Facial (Zygomatic, Maxilla, Mandible).');
  addPin(skelGroup, 'Clavicle & Scapula (Shoulder Girdle)', [0.34, 1.05, 0.06], '#0284c7', 'Clavicle (#1 fractured bone in humans!) links Sternum to the posterior triangular Scapula.');
  addPin(skelGroup, 'Sternum, 12 Ribs & Costal Cartilage', [-0.28, 0.84, 0.14], '#0ea5e9', 'Ribs 1–7 = True; Ribs 8–10 = False; Ribs 11–12 = Floating ribs protecting heart & lungs.');
  addPin(skelGroup, 'Vertebral Column (C7 · T12 · L5 · Sacrum)', [-0.02, 0.52, -0.14], '#eab308', 'Mnemonic: "Breakfast at 7 (C), Lunch at 12 (T), Dinner at 5 (L)" + fused Sacrum & Coccyx; C1 = Atlas, C2 = Axis.');
  addPin(skelGroup, 'Humerus, Radius, Ulna & Hand', [0.46, 0.56, 0.04], '#d97706', 'Humerus forms shoulder & elbow; Radius sits laterally (thumb side — Colles\' fracture!) while Ulna sits medially.');
  addPin(skelGroup, 'Pelvic Girdle (Ilium · Ischium · Pubis)', [-0.28, 0.08, 0.10], '#b45309', 'Paired os coxae forming the pelvic bowl & acetabulum hip socket — wider subpubic angle in females for childbirth.');
  addPin(skelGroup, 'Femur (Trochanter · Shaft) & Patella', [0.28, -0.40, 0.08], '#dc2626', 'Longest, heaviest, strongest bone in the body; Greater Trochanter anchors gluteal abductors; Patella boosts quadriceps leverage.');
  addPin(skelGroup, 'Tibia, Fibula & 26 Foot Bones', [-0.26, -1.06, 0.08], '#64748b', 'Tibia bears ~88% of body weight; switch to "🦶 Foot Bones (26)" below to inspect every single tarsal, metatarsal & phalanx in detail!');

  // =========================================================================
  // SUB-MODE 2: DETAILED 26-BONE FOOT SKELETON (Matches Britannica Foot Plate!)
  // Color-coded Tarsals (Ivory), Metatarsals (Coral-Pink), Proximal (Amber), Middle (Lavender), Distal (Teal)!
  // =========================================================================
  const footGroup = new THREE.Group();
  footGroup.visible = false;
  root.add(footGroup);

  const metaMat = new THREE.MeshStandardMaterial({ color: 0xf4a8a8, map: textures.bone, roughness: 0.44 });
  const proxPhalMat = new THREE.MeshStandardMaterial({ color: 0xf6c277, map: textures.bone, roughness: 0.44 });
  const midPhalMat = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, map: textures.bone, roughness: 0.44 });
  const distPhalMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, map: textures.bone, roughness: 0.44 });
  const jointLineMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });

  // 1. 7 TARSAL BONES (Posterior & Midfoot) — oriented vertically like Image 3 (Heel at TOP +Y, Toes at BOTTOM -Y!)
  // Calcaneus (Large Heel Bone — lateral-posterior)
  const fCalcaneus = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.48, 10, 18), boneMat);
  fCalcaneus.scale.set(0.95, 1.0, 0.72);
  fCalcaneus.position.set(-0.18, 0.72, -0.06);

  // Talus (Anklebone resting superiorly/medially atop Calcaneus!)
  const fTalus = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 18), darkBoneMat);
  fTalus.scale.set(1.05, 1.25, 0.85);
  fTalus.position.set(0.08, 0.56, 0.08);

  // Cuboid (Lateral midfoot, distal to Calcaneus!)
  const fCuboid = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.18), boneMat);
  fCuboid.position.set(-0.24, 0.16, 0.0);
  fCuboid.rotation.z = 0.08;

  // Navicular (Boat-shaped medial bone, distal to Talus!)
  const fNavicular = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.24, 8, 14), darkBoneMat);
  fNavicular.rotation.z = Math.PI / 2 - 0.1;
  fNavicular.position.set(0.12, 0.24, 0.03);

  // 3 Cuneiforms (Medial, Intermediate, Lateral — lined up distal to Navicular!)
  const fMedCun = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.16), boneMat);
  fMedCun.position.set(0.26, 0.0, 0.02);
  const fIntCun = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.17, 0.15), darkBoneMat);
  fIntCun.position.set(0.11, 0.02, 0.02);
  const fLatCun = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.20, 0.15), boneMat);
  fLatCun.position.set(-0.02, 0.0, 0.02);

  // Crisp Red Joint Curves: Transverse Tarsal Joint (Chopart) & Tarsometatarsal Joint (Lisfranc)!
  const chopartLine = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([new THREE.Vector3(-0.38, 0.30, 0.11), new THREE.Vector3(-0.06, 0.32, 0.12), new THREE.Vector3(0.32, 0.34, 0.11)]),
      20,
      0.011,
      8,
      false
    ),
    jointLineMat
  );
  const lisfrancLine = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.39, 0.02, 0.11),
        new THREE.Vector3(-0.18, -0.06, 0.11),
        new THREE.Vector3(0.08, -0.09, 0.11),
        new THREE.Vector3(0.35, -0.12, 0.11),
      ]),
      24,
      0.011,
      8,
      false
    ),
    jointLineMat
  );

  footGroup.add(fCalcaneus, fTalus, fCuboid, fNavicular, fMedCun, fIntCun, fLatCun, chopartLine, lisfrancLine);

  // 2. 5 METATARSALS (Coral-Pink) + 14 COLOR-CODED PHALANGES (Proximal Amber, Middle Lavender, Distal Teal!)
  // Right Foot Dorsal View: Medial Big Toe (Hallux) on RIGHT (+X), Little Toe (5th) on LEFT (-X), matching Image 3!
  const rays = [
    { x: 0.28, mLen: 0.56, r: 0.056, hasMid: false, pLen: 0.25, dLen: 0.20 }, // 1st Ray (Big Toe / Hallux — 2 phalanges!)
    { x: 0.12, mLen: 0.64, r: 0.036, hasMid: true, pLen: 0.22, mPLen: 0.13, dLen: 0.11 }, // 2nd Toe
    { x: -0.02, mLen: 0.60, r: 0.034, hasMid: true, pLen: 0.20, mPLen: 0.11, dLen: 0.10 }, // 3rd Toe
    { x: -0.16, mLen: 0.56, r: 0.033, hasMid: true, pLen: 0.18, mPLen: 0.10, dLen: 0.09 }, // 4th Toe
    { x: -0.30, mLen: 0.52, r: 0.034, hasMid: true, pLen: 0.16, mPLen: 0.085, dLen: 0.085 }, // 5th Toe (Pinky)
  ];

  rays.forEach((ray) => {
    const mTopY = -0.12;
    const mMidY = mTopY - ray.mLen * 0.5;
    const meta = makeAnatLongBone(ray.mLen, ray.r * 0.68, ray.r * 1.15, ray.r * 1.08, metaMat);
    meta.position.set(ray.x, mMidY, 0.02);
    footGroup.add(meta);

    // Proximal Phalanx (Amber)
    const pTopY = mTopY - ray.mLen - 0.03;
    const prox = makeAnatLongBone(ray.pLen, ray.r * 0.66, ray.r * 1.05, ray.r * 0.92, proxPhalMat);
    prox.position.set(ray.x, pTopY - ray.pLen * 0.5, 0.02);
    footGroup.add(prox);

    let nextY = pTopY - ray.pLen - 0.025;
    if (ray.hasMid) {
      const mid = makeAnatLongBone(ray.mPLen, ray.r * 0.58, ray.r * 0.85, ray.r * 0.82, midPhalMat);
      mid.position.set(ray.x, nextY - ray.mPLen * 0.5, 0.02);
      footGroup.add(mid);
      nextY -= ray.mPLen + 0.022;
    }

    // Distal Phalanx (Sky Teal)
    const dist = makeAnatLongBone(ray.dLen, ray.r * 0.55, ray.r * 0.82, ray.r * 0.92, distPhalMat);
    dist.position.set(ray.x, nextY - ray.dLen * 0.5, 0.02);
    footGroup.add(dist);
  });

  // Detailed 1-for-1 Individual Foot Bone & Joint Labels (Matching Britannica Foot Skeleton Plate!)
  addPin(footGroup, 'Calcaneus (Heel Bone)', [-0.36, 0.88, 0.08], '#b45309', 'Largest tarsal bone forming the heel & lever arm for the Achilles Tendon (fractures after falls from a height!).');
  addPin(footGroup, 'Talus (Anklebone)', [0.34, 0.68, 0.12], '#d97706', 'Articulates with Tibia & Fibula malleoli above; has NO muscle attachments & tenuous blood supply (avascular necrosis risk!).');
  addPin(footGroup, 'Transverse Tarsal Joint (Chopart)', [-0.46, 0.36, 0.12], '#dc2626', 'Red midfoot joint line between Talus/Calcaneus behind and Navicular/Cuboid ahead — enables foot inversion & eversion!');
  addPin(footGroup, 'Cuboid Bone', [-0.46, 0.16, 0.10], '#94a3b8', 'Cube-shaped lateral midfoot bone articulating posteriorly with Calcaneus and anteriorly with the 4th & 5th Metatarsals.');
  addPin(footGroup, 'Navicular Bone', [0.38, 0.28, 0.10], '#94a3b8', 'Boat-shaped medial tarsal bone acting as keystone of the medial longitudinal arch (site of Tibialis Posterior insertion!).');
  addPin(footGroup, 'Medial Cuneiform', [0.46, 0.02, 0.10], '#b45309', 'Largest of the 3 wedge-shaped cuneiforms; articulates distally with the 1st Metatarsal (Big Toe).');
  addPin(footGroup, 'Intermediate Cuneiform', [0.18, 0.09, 0.14], '#b45309', 'Smallest middle cuneiform bone wedged between Medial & Lateral Cuneiforms; articulates with the 2nd Metatarsal.');
  addPin(footGroup, 'Lateral Cuneiform', [-0.14, 0.04, 0.14], '#b45309', 'Lateral wedge bone positioned between Intermediate Cuneiform & Cuboid; articulates with the 3rd Metatarsal.');
  addPin(footGroup, 'Tarsometatarsal Joint (Lisfranc)', [-0.48, -0.06, 0.12], '#dc2626', 'Red Lisfranc joint line linking midfoot tarsals to all 5 Metatarsals — ligament tears here cause midfoot collapse!');
  addPin(footGroup, 'Metatarsal Bones (1st–5th)', [0.48, -0.44, 0.10], '#ec4899', '5 long forefoot bones (1st = thickest for big toe push-off; 5th base = classic Jones fracture site!).');
  addPin(footGroup, 'Proximal Phalanges (Amber)', [0.48, -0.82, 0.10], '#d97706', '5 proximal toe bones articulating with the Metatarsal heads at the MTP joints.');
  addPin(footGroup, 'Middle Phalanges (Lavender)', [-0.46, -0.96, 0.10], '#7c3aed', 'Present ONLY in toes 2–5 (the Big Toe / Hallux has NO middle phalanx!).');
  addPin(footGroup, 'Distal Phalanges (Teal)', [0.48, -1.08, 0.10], '#0284c7', '5 terminal tip toe bones supporting the toenails.');

  // =========================================================================
  // SUB-MODE 2B: MAGNIFIED COLOR-CODED SKULL (22 BONES — Individual Cranial & Facial Labels!)
  // =========================================================================
  const skullDetailGroup = new THREE.Group();
  skullDetailGroup.visible = false;
  root.add(skullDetailGroup);

  const frontalMat = new THREE.MeshStandardMaterial({ color: 0xf4d7a1, map: textures.bone, roughness: 0.48 });
  const parietalMat = new THREE.MeshStandardMaterial({ color: 0xdfd3b8, map: textures.bone, roughness: 0.5 });
  const occipMat = new THREE.MeshStandardMaterial({ color: 0xc8d9e6, map: textures.bone, roughness: 0.5 });
  const tempMat = new THREE.MeshStandardMaterial({ color: 0xe6b8b8, map: textures.bone, roughness: 0.48 });
  const sphenMat = new THREE.MeshStandardMaterial({ color: 0xc4b5fd, map: textures.bone, roughness: 0.48 });
  const zygoMat = new THREE.MeshStandardMaterial({ color: 0xf6c277, map: textures.bone, roughness: 0.46 });
  const maxMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, map: textures.bone, roughness: 0.48 });

  // Cranial Vault partitioned by real bone color zones!
  const skFrontal = new THREE.Mesh(new THREE.SphereGeometry(0.76, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.44), frontalMat);
  skFrontal.rotation.x = Math.PI * 0.28;
  skFrontal.scale.set(0.86, 0.96, 1.02);
  skFrontal.position.set(0, 0.24, 0.08);

  const skParietal = new THREE.Mesh(new THREE.SphereGeometry(0.77, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.48), parietalMat);
  skParietal.rotation.x = -Math.PI * 0.22;
  skParietal.scale.set(0.88, 0.96, 1.04);
  skParietal.position.set(0, 0.30, -0.14);

  const skOccipital = new THREE.Mesh(new THREE.SphereGeometry(0.66, 24, 18), occipMat);
  skOccipital.scale.set(0.84, 0.88, 0.72);
  skOccipital.position.set(0, 0.02, -0.46);

  [-1, 1].forEach((s) => {
    const skTemp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), tempMat);
    skTemp.scale.set(0.55, 0.95, 1.15);
    skTemp.position.set(s * 0.56, -0.04, -0.18);
    const skMast = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 10), tempMat);
    skMast.rotation.x = Math.PI;
    skMast.position.set(s * 0.54, -0.36, -0.26);

    const skSphen = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.30, 0.24), sphenMat);
    skSphen.position.set(s * 0.54, 0.04, 0.22);

    // Orbits + Zygomatic Arch
    const orbH = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), cavityDark);
    orbH.scale.set(1.06, 0.92, 0.55);
    orbH.position.set(s * 0.27, 0.02, 0.62);
    const orbR = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.048, 10, 20), frontalMat);
    orbR.position.set(s * 0.27, 0.02, 0.66);
    orbR.rotation.y = s * 0.16;

    const zCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.38, -0.14, 0.62),
      new THREE.Vector3(s * 0.60, -0.16, 0.32),
      new THREE.Vector3(s * 0.58, -0.12, -0.12),
    ]);
    const skZygo = new THREE.Mesh(new THREE.TubeGeometry(zCurve, 16, 0.088, 10, false), zygoMat);
    const skRamus = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.54, 0.24), boneMat);
    skRamus.position.set(s * 0.45, -0.44, 0.10);
    skRamus.rotation.x = 0.14;
    skullDetailGroup.add(skTemp, skMast, skSphen, orbH, orbR, skZygo, skRamus);
  });

  const skNasal = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.14), zygoMat);
  skNasal.position.set(0, 0.02, 0.72);
  skNasal.rotation.x = -0.22;
  const skNasCav = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.28, 6), cavityDark);
  skNasCav.position.set(0, -0.18, 0.68);
  const skMaxilla = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.35, 0.28, 22, 1, false, -Math.PI * 0.55, Math.PI * 1.1), maxMat);
  skMaxilla.position.set(0, -0.34, 0.34);

  const skMandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.45, -0.62, 0.10),
    new THREE.Vector3(-0.32, -0.78, 0.52),
    new THREE.Vector3(0, -0.82, 0.66),
    new THREE.Vector3(0.32, -0.78, 0.52),
    new THREE.Vector3(0.45, -0.62, 0.10),
  ]);
  const skMandible = new THREE.Mesh(new THREE.TubeGeometry(skMandCurve, 26, 0.105, 12, false), boneMat);

  for (let i = -4; i <= 4; i++) {
    const a = i * 0.18;
    const tx = Math.sin(a) * 0.32;
    const tz = 0.34 + Math.cos(a) * 0.33;
    const ut = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.10, 0.055), toothMat);
    ut.position.set(tx, -0.49, tz);
    ut.rotation.y = a;
    const lt = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.092, 0.055), toothMat);
    lt.position.set(tx * 0.96, -0.61, tz * 0.98);
    lt.rotation.y = a;
    skullDetailGroup.add(ut, lt);
  }
  skullDetailGroup.add(skFrontal, skParietal, skOccipital, skNasal, skNasCav, skMaxilla, skMandible);

  addPin(skullDetailGroup, 'Frontal Bone (Forehead)', [-0.46, 0.78, 0.42], '#d97706', 'Forms forehead, superior orbital rims & houses the Frontal Sinus.');
  addPin(skullDetailGroup, 'Parietal Bone (Roof & Sides)', [0.58, 0.78, -0.10], '#94a3b8', 'Paired vault bones joined along the Sagittal Suture and to the Frontal bone at the Coronal Suture.');
  addPin(skullDetailGroup, 'Occipital Bone (Back & Foramen Magnum)', [0.10, 0.12, -0.88], '#0284c7', 'Posterior skull base containing the Foramen Magnum where the Brainstem becomes the Spinal Cord!');
  addPin(skullDetailGroup, 'Temporal Bone & Mastoid Process', [0.76, -0.18, -0.22], '#ec4899', 'Houses the Middle & Inner Ear; Pterion (thin junction with Sphenoid) overlies the Middle Meningeal Artery — epidural hematoma danger!');
  addPin(skullDetailGroup, 'Sphenoid Bone (Greater Wing)', [-0.72, 0.10, 0.26], '#7c3aed', 'Butterfly-shaped central keystone bone articulating with ALL other cranial bones & housing the Pituitary (Sella Turcica)!');
  addPin(skullDetailGroup, 'Nasal & Zygomatic Bones', [-0.66, -0.16, 0.58], '#f59e0b', 'Nasal bones form the upper nose bridge (#1 fractured facial bone!); Zygomatic bones form the cheeks & lateral orbital rim.');
  addPin(skullDetailGroup, 'Maxilla (Upper Jaw)', [0.52, -0.34, 0.56], '#0ea5e9', 'Fused paired upper jaw holding upper teeth, forming hard palate & housing the Maxillary Sinus.');
  addPin(skullDetailGroup, 'Mandible (Lower Jaw — Only Movable Bone!)', [-0.52, -0.78, 0.56], '#b45309', 'Strongest facial bone articulating at the Temporomandibular Joint (TMJ) for chewing & speech.');

  // =========================================================================
  // SUB-MODE 2C: MAGNIFIED SPINE (33 VERTEBRAE) & PELVIC GIRDLE!
  // =========================================================================
  const spinePelvisGroup = new THREE.Group();
  spinePelvisGroup.visible = false;
  root.add(spinePelvisGroup);

  const cervMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, map: textures.bone, roughness: 0.45 });
  const thorMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, map: textures.bone, roughness: 0.45 });
  const lumbMat = new THREE.MeshStandardMaterial({ color: 0xfca5a5, map: textures.bone, roughness: 0.45 });

  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const y = 1.24 - t * 1.56;
    const zCurve = Math.sin(t * Math.PI * 2.15) * 0.08;
    const rad = 0.085 + t * 0.055;
    const vMat = i < 7 ? cervMat : i < 19 ? thorMat : lumbMat;
    const vb = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.04, 0.044, 16), vMat);
    vb.position.set(0, y, zCurve);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.96, rad * 0.96, 0.018, 16), discMat);
    disc.position.set(0, y - 0.032, zCurve);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.036, 0.11), vMat);
    sp.position.set(0, y - 0.015, zCurve - rad - 0.04);
    sp.rotation.x = 0.35;
    const tr = new THREE.Mesh(new THREE.BoxGeometry(rad * 2.9, 0.02, 0.026), vMat);
    tr.position.set(0, y, zCurve - rad * 0.48);
    spinePelvisGroup.add(vb, disc, sp, tr);
  }
  // Magnified Sacrum, Coccyx & Pelvic Girdle below L5!
  const spSacrum = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 6), boneMat);
  spSacrum.rotation.x = Math.PI;
  spSacrum.scale.set(1.0, 1.0, 0.45);
  spSacrum.position.set(0, -0.52, -0.08);
  const spCoccyx = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 6), darkBoneMat);
  spCoccyx.rotation.x = Math.PI - 0.25;
  spCoccyx.position.set(0, -0.74, -0.05);
  spinePelvisGroup.add(spSacrum, spCoccyx);

  [-1, 1].forEach((s) => {
    const ilSh = new THREE.Shape();
    ilSh.moveTo(0, 0.12);
    ilSh.bezierCurveTo(s * 0.22, 0.38, s * 0.48, 0.36, s * 0.52, 0.08);
    ilSh.bezierCurveTo(s * 0.46, -0.16, s * 0.34, -0.28, s * 0.26, -0.34);
    ilSh.lineTo(s * 0.10, -0.24);
    ilSh.closePath();
    const il = new THREE.Mesh(new THREE.ExtrudeGeometry(ilSh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015 }), boneMat);
    il.position.set(s * 0.08, -0.54, -0.08);
    il.rotation.y = -s * 0.42;

    const obt = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.036, 10, 18), darkBoneMat);
    obt.scale.set(0.95, 1.15, 0.85);
    obt.position.set(s * 0.19, -0.88, 0.06);
    obt.rotation.y = -s * 0.22;

    const ace = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 8, 16), cartMat);
    ace.rotation.y = s * Math.PI * 0.42;
    ace.position.set(s * 0.38, -0.78, 0.05);
    spinePelvisGroup.add(il, obt, ace);
  });
  const spPubSym = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.075), cartMat);
  spPubSym.position.set(0, -0.86, 0.13);
  spinePelvisGroup.add(spPubSym);

  addPin(spinePelvisGroup, 'C1 Atlas, C2 Axis & Cervical (7 — Blue)', [-0.34, 1.10, 0.10], '#0284c7', 'C1 Atlas holds skull ("Yes" nod); C2 Axis has Dens pivot ("No" shake); C3–C5 = Phrenic Nerve!');
  addPin(spinePelvisGroup, 'Thoracic Vertebrae (T1–T12 — Gold)', [0.36, 0.48, 0.10], '#d97706', '12 thoracic vertebrae with costal facets articulating with all 12 pairs of ribs.');
  addPin(spinePelvisGroup, 'Lumbar Vertebrae (L1–L5 — Coral) & Discs', [-0.38, -0.14, 0.12], '#dc2626', '5 massive weight-bearing lower-back vertebrae; Lumbar Puncture is performed safely at L3–L4 or L4–L5!');
  addPin(spinePelvisGroup, 'Sacrum (5 Fused) & Coccyx (Tailbone)', [0.38, -0.44, -0.06], '#b45309', 'Triangular wedge anchoring spine to pelvic girdle via Sacroiliac joints; Coccyx = 4 fused tailbone segments.');
  addPin(spinePelvisGroup, 'Ilium (Iliac Crest & ASIS)', [-0.58, -0.48, 0.08], '#94a3b8', 'Flared upper wing of hipbone; Iliac Crest sits at the L4 vertebral level (Lumbar Puncture landmark!).');
  addPin(spinePelvisGroup, 'Acetabulum (Hip Socket) & Ischium', [0.54, -0.82, 0.10], '#0ea5e9', 'Deep cup where Ilium, Ischium & Pubis fuse to grip the Femoral Head; Ischial Tuberosities are your "sitting bones"!');
  addPin(spinePelvisGroup, 'Pubis & Pubic Symphysis', [-0.14, -0.98, 0.18], '#0284c7', 'Anterior fibrocartilage joint uniting left & right pubic bones (widens slightly during childbirth!).');

  // =========================================================================
  // SUB-MODE 2D: MAGNIFIED RIBCAGE & SHOULDER GIRDLE (STERNUM, 12 RIBS, CLAVICLE, SCAPULA!)
  // =========================================================================
  const ribShoulderGroup = new THREE.Group();
  ribShoulderGroup.visible = false;
  root.add(ribShoulderGroup);

  const rsMan = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.105, 0.22, 6), boneMat);
  rsMan.scale.set(1, 1, 0.34);
  rsMan.position.set(0, 0.62, 0.38);
  const rsBody = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.62, 6), boneMat);
  rsBody.scale.set(1, 1, 0.3);
  rsBody.position.set(0, 0.20, 0.42);
  const rsXiph = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 5), cartMat);
  rsXiph.rotation.x = Math.PI;
  rsXiph.position.set(0, -0.18, 0.40);
  ribShoulderGroup.add(rsMan, rsBody, rsXiph);

  for (let v = 0; v < 12; v++) {
    const vb = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.095, 12), darkBoneMat);
    vb.position.set(0, 0.84 - v * 0.135, -0.34);
    ribShoulderGroup.add(vb);
  }

  for (let r = 0; r < 12; r++) {
    const t = r / 11;
    const yBack = 0.80 - t * 1.38;
    const width = 0.44 + Math.sin(t * Math.PI * 0.84 + 0.16) * 0.32;
    const isFloat = r >= 10;
    const isTrue = r < 7;
    const yFront = isTrue ? 0.66 - r * 0.115 : -0.14 - (r - 7) * 0.05;
    const rMat = isTrue ? boneMat : isFloat ? lumbMat : thorMat;

    [-1, 1].forEach((s) => {
      if (isFloat) {
        const flC = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.08, yBack, -0.34),
          new THREE.Vector3(s * width * 0.84, yBack - 0.05, -0.14),
          new THREE.Vector3(s * width * 0.68, yBack - 0.10, 0.08),
        ]);
        ribShoulderGroup.add(new THREE.Mesh(new THREE.TubeGeometry(flC, 14, 0.025, 8, false), rMat));
      } else {
        const bC = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.08, yBack, -0.34),
          new THREE.Vector3(s * width * 0.94, yBack - 0.05, -0.16),
          new THREE.Vector3(s * width, (yBack + yFront) * 0.5, 0.14),
          new THREE.Vector3(s * width * 0.56, yFront - 0.04, 0.36),
        ]);
        ribShoulderGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bC, 22, 0.025, 8, false), rMat));
        const endX = isTrue ? s * 0.08 : s * (0.14 + (r - 7) * 0.06);
        const endY = isTrue ? yFront : -0.12 - (r - 7) * 0.035;
        const cC = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * width * 0.56, yFront - 0.04, 0.36),
          new THREE.Vector3(s * width * 0.28, Math.min(yFront, endY) - 0.02, 0.41),
          new THREE.Vector3(endX, endY, 0.42),
        ]);
        ribShoulderGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cC, 12, 0.022, 8, false), cartMat));
      }
    });
  }

  // Prominent Clavicles & Posterior Winged Scapulae!
  [-1, 1].forEach((s) => {
    const clC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.10, 0.76, 0.38),
      new THREE.Vector3(s * 0.38, 0.84, 0.36),
      new THREE.Vector3(s * 0.68, 0.80, 0.12),
      new THREE.Vector3(s * 0.86, 0.78, -0.10),
    ]);
    ribShoulderGroup.add(new THREE.Mesh(new THREE.TubeGeometry(clC, 18, 0.038, 10, false), boneMat));

    const scSh = new THREE.Shape();
    scSh.moveTo(0, 0.34);
    scSh.lineTo(s * 0.48, 0.32);
    scSh.quadraticCurveTo(s * 0.38, -0.05, s * 0.10, -0.44);
    scSh.closePath();
    const sc = new THREE.Mesh(new THREE.ExtrudeGeometry(scSh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01 }), darkBoneMat);
    sc.position.set(s * 0.22, 0.42, -0.46);
    ribShoulderGroup.add(sc);
  });

  addPin(ribShoulderGroup, 'Clavicle (Collarbone — #1 Fractured)', [0.58, 0.96, 0.28], '#d97706', 'S-shaped strut connecting Sternum to Acromion of Scapula; most commonly broken bone in humans!');
  addPin(ribShoulderGroup, 'Scapula (Shoulder Blade — Posterior)', [-0.66, 0.66, -0.46], '#94a3b8', 'Triangular flat bone gliding across posterior ribs 2–7 with Glenoid socket for the Humerus.');
  addPin(ribShoulderGroup, 'Manubrium, Body & Xiphoid (Sternum)', [0.02, 0.44, 0.48], '#0284c7', 'Breastbone: Sternal Angle (Manubriosternal joint at Rib 2 / T4–T5) is the #1 chest landmark!');
  addPin(ribShoulderGroup, 'True Ribs (1–7) & Costal Cartilage', [-0.72, 0.24, 0.24], '#0ea5e9', 'Ribs 1–7 attach directly to the Sternum via flexible hyaline Costal Cartilage.');
  addPin(ribShoulderGroup, 'False Ribs (8–10 — Costal Margin)', [0.68, -0.26, 0.22], '#eab308', 'Ribs 8–10 attach indirectly upward into the 7th costal cartilage forming the inferior costal arch.');
  addPin(ribShoulderGroup, 'Floating Ribs (11–12 — Coral)', [-0.56, -0.68, -0.06], '#dc2626', 'Ribs 11–12 have NO anterior sternal attachment — they protect the posterior Kidneys & Spleen!');

  // =========================================================================
  // SUB-MODE 2E: DETAILED 27-BONE HAND & WRIST SKELETON (ALL 8 CARPALS INDIVIDUALLY LABELED!)
  // =========================================================================
  const handBonesGroup = new THREE.Group();
  handBonesGroup.visible = false;
  root.add(handBonesGroup);

  // Distal Radius (Lateral/Thumb side +X) & Ulna (Medial -X) reference stumps
  const hRad = makeAnatLongBone(0.45, 0.075, 0.14, 0.085, boneMat);
  hRad.position.set(0.18, -1.04, 0);
  const hUln = makeAnatLongBone(0.45, 0.055, 0.085, 0.065, darkBoneMat);
  hUln.position.set(-0.20, -1.04, 0);
  handBonesGroup.add(hRad, hUln);

  // 8 CARPAL BONES (Proximal Row: Scaphoid, Lunate, Triquetrum, Pisiform | Distal Row: Trapezium, Trapezoid, Capitate, Hamate!)
  const carpSpecs = [
    // Proximal row (Lateral -> Medial: +X to -X)
    { name: 'Scaphoid (#1 Fractured Carpal!)', x: 0.25, y: -0.66, r: 0.092, c: '#eab308', mat: frontalMat, fn: 'Boat-shaped radial wrist bone in the anatomical snuffbox — most frequently fractured carpal bone (avascular necrosis risk!).' },
    { name: 'Lunate (Moon-Shaped)', x: 0.06, y: -0.68, r: 0.085, c: '#d97706', mat: darkBoneMat, fn: 'Central proximal carpal bone — most commonly dislocated carpal bone (compresses Median Nerve!).' },
    { name: 'Triquetrum', x: -0.14, y: -0.66, r: 0.08, c: '#94a3b8', mat: boneMat, fn: 'Pyramid-shaped medial carpal bone articulating with the Lunate & Pisiform.' },
    { name: 'Pisiform (Sesamoid)', x: -0.26, y: -0.64, r: 0.055, c: '#64748b', mat: zygoMat, fn: 'Pea-shaped sesamoid bone embedded in the Flexor Carpi Ulnaris tendon.' },
    // Distal row (Lateral -> Medial: +X to -X)
    { name: 'Trapezium (Thumb Base)', x: 0.32, y: -0.46, r: 0.086, c: '#0284c7', mat: maxMat, fn: 'Saddle-joint carpal enabling thumb opposition ("Trapezium sits under the Thumb!").' },
    { name: 'Trapezoid', x: 0.14, y: -0.46, r: 0.074, c: '#0ea5e9', mat: darkBoneMat, fn: 'Small boot-shaped bone supporting the 2nd Metacarpal (Index finger).' },
    { name: 'Capitate (Largest Carpal)', x: -0.02, y: -0.45, r: 0.098, c: '#ec4899', mat: tempMat, fn: 'Largest central carpal bone sitting at the center of wrist rotation (3rd Metacarpal base).' },
    { name: 'Hamate (Hook of Hamate)', x: -0.22, y: -0.46, r: 0.088, c: '#7c3aed', mat: sphenMat, fn: 'Wedge bone with a palpable hook (Hook of Hamate protects the Ulnar Nerve in Guyon\'s canal!).' },
  ];
  carpSpecs.forEach((cb) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(cb.r, 16, 12), cb.mat);
    m.scale.set(1.08, 0.92, 0.78);
    m.position.set(cb.x, cb.y, cb.name.startsWith('Pisiform') ? 0.06 : 0);
    handBonesGroup.add(m);
  });

  // 5 METACARPALS (Coral) + 14 COLOR-CODED PHALANGES (Proximal Amber, Middle Lavender, Distal Teal!)
  const fingers = [
    { x: 0.56, y0: -0.34, rot: -0.58, mLen: 0.42, r: 0.044, hasMid: false, pLen: 0.28, dLen: 0.20 }, // Thumb (2 phalanges!)
    { x: 0.22, y0: -0.34, rot: -0.08, mLen: 0.56, r: 0.036, hasMid: true, pLen: 0.34, mPLen: 0.21, dLen: 0.15 }, // Index
    { x: 0.02, y0: -0.32, rot: 0.0, mLen: 0.60, r: 0.037, hasMid: true, pLen: 0.38, mPLen: 0.23, dLen: 0.16 }, // Middle
    { x: -0.17, y0: -0.34, rot: 0.06, mLen: 0.54, r: 0.034, hasMid: true, pLen: 0.34, mPLen: 0.21, dLen: 0.15 }, // Ring
    { x: -0.35, y0: -0.36, rot: 0.12, mLen: 0.48, r: 0.031, hasMid: true, pLen: 0.27, mPLen: 0.16, dLen: 0.14 }, // Pinky
  ];
  fingers.forEach((f) => {
    const fg = new THREE.Group();
    fg.position.set(f.x, f.y0, 0);
    fg.rotation.z = f.rot;
    const meta = makeAnatLongBone(f.mLen, f.r * 0.68, f.r * 1.15, f.r * 1.1, metaMat);
    meta.position.y = f.mLen * 0.5;
    fg.add(meta);

    let y = f.mLen + 0.04;
    const prox = makeAnatLongBone(f.pLen, f.r * 0.65, f.r * 0.95, f.r * 1.05, proxPhalMat);
    prox.position.y = y + f.pLen * 0.5;
    fg.add(prox);
    y += f.pLen + 0.03;

    if (f.hasMid) {
      const mid = makeAnatLongBone(f.mPLen, f.r * 0.58, f.r * 0.85, f.r * 0.88, midPhalMat);
      mid.position.y = y + f.mPLen * 0.5;
      fg.add(mid);
      y += f.mPLen + 0.03;
    }

    const dist = makeAnatLongBone(f.dLen, f.r * 0.52, f.r * 0.85, f.r * 0.78, distPhalMat);
    dist.position.y = y + f.dLen * 0.5;
    fg.add(dist);
    handBonesGroup.add(fg);
  });

  // Individual High-Yield Carpal & Finger Labels!
  addPin(handBonesGroup, 'Scaphoid & Lunate (Proximal Row)', [0.44, -0.70, 0.10], '#eab308', 'Scaphoid = #1 fractured carpal (anatomical snuffbox tenderness!); Lunate = #1 dislocated carpal!');
  addPin(handBonesGroup, 'Triquetrum & Pisiform', [-0.46, -0.70, 0.10], '#64748b', 'Medial proximal wrist bones; Pisiform is a pea-shaped sesamoid bone inside the FCU tendon.');
  addPin(handBonesGroup, 'Trapezium & Trapezoid', [0.54, -0.48, 0.10], '#0284c7', 'Trapezium forms the saddle joint at the base of the Thumb; Trapezoid supports the Index finger.');
  addPin(handBonesGroup, 'Capitate & Hamate (Distal Row)', [-0.46, -0.46, 0.10], '#7c3aed', 'Capitate = largest central carpal; Hamate has a bony hook protecting the Ulnar Nerve.');
  addPin(handBonesGroup, '5 Metacarpal Bones (Palm — Coral)', [-0.52, 0.02, 0.10], '#ec4899', '5 palm bones; 5th Metacarpal neck break = classic "Boxer\'s Fracture"!');
  addPin(handBonesGroup, 'Proximal Phalanges (Amber)', [0.46, 0.44, 0.10], '#d97706', '5 proximal finger bones articulating at the MCP knuckles.');
  addPin(handBonesGroup, 'Middle Phalanges (Lavender — Fingers 2–5)', [-0.48, 0.72, 0.10], '#7c3aed', 'Present only in Index, Middle, Ring & Pinky fingers (Thumb has ONLY 2 phalanges!).');
  addPin(handBonesGroup, 'Distal Phalanges (Teal — Fingertips)', [0.22, 1.06, 0.10], '#0284c7', '5 fingertip bones supporting the fingernails & tactile pads.');

  // =========================================================================
  // SUB-MODE 3: LONG BONE LONGITUDINAL CUTAWAY (FEMUR!)
  // =========================================================================
  const longBoneGroup = new THREE.Group();
  longBoneGroup.visible = false;
  root.add(longBoneGroup);

  const shaftOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 1.55, 28, 1, false, Math.PI * 0.45, Math.PI * 1.15),
    boneMat
  );
  shaftOuter.position.set(0, -0.05, 0);

  const endosteumTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.132, 1.50, 24, 1, true, Math.PI * 0.45, Math.PI * 1.15),
    endosteumMat
  );
  endosteumTube.position.set(0, -0.05, 0.005);

  [-1, 1].forEach((s) => {
    const cutWall = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.52, 0.025), darkBoneMat);
    cutWall.position.set(s * 0.155, -0.05, 0.04);
    longBoneGroup.add(cutWall);
  });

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

  const yellowMarrow = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.34, 20), yellowMarrowMat);
  yellowMarrow.position.set(0, -0.22, 0.02);

  const proxOuter = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18, Math.PI * 0.5, Math.PI), boneMat);
  proxOuter.scale.set(1.25, 1.05, 0.85);
  proxOuter.position.set(0.14, 0.94, 0);

  const femHeadBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), boneMat);
  femHeadBall.position.set(0.36, 1.12, 0);
  const proxCart = new THREE.Mesh(new THREE.SphereGeometry(0.248, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), cartMat);
  proxCart.position.set(0.36, 1.12, 0);
  proxCart.rotation.z = -0.62;

  const spongyFill = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), spongyMat);
  spongyFill.scale.set(1.28, 1.02, 0.36);
  spongyFill.position.set(0.08, 0.94, 0.02);
  for (let i = 0; i < 24; i++) {
    const pore = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), boneMat);
    const a = (i / 24) * Math.PI * 2;
    const rr = 0.06 + (i % 4) * 0.045;
    pore.position.set(0.08 + Math.cos(a) * rr * 1.2, 0.94 + Math.sin(a) * rr * 0.9, 0.11);
    longBoneGroup.add(pore);
  }

  const epiphysealLine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.14), cartMat);
  epiphysealLine.position.set(0.02, 0.72, 0.06);
  epiphysealLine.rotation.z = -0.14;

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
  // SUB-MODE 4: MICROSCOPIC COMPACT & SPONGY BONE (OSTEON / HAVERSIAN!)
  // =========================================================================
  const osteonGroup = new THREE.Group();
  osteonGroup.visible = false;
  root.add(osteonGroup);

  const outerCortical = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 0.98, 1.28, 36, 1, false, Math.PI * 0.45, Math.PI * 1.55),
    boneMat
  );
  outerCortical.position.set(0, -0.1, 0);
  osteonGroup.add(outerCortical);

  const cutFaceMat = new THREE.MeshStandardMaterial({ color: 0xe7d9be, map: textures.bone, roughness: 0.52, side: THREE.DoubleSide });
  const faceL = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.26), cutFaceMat);
  faceL.position.set(-0.08, -0.1, 0.65);
  faceL.rotation.y = Math.PI * 0.05;
  const faceR = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.26), cutFaceMat);
  faceR.position.set(0.62, -0.1, 0.08);
  faceR.rotation.y = Math.PI * 0.5;
  osteonGroup.add(faceL, faceR);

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

  const heroOsteon = new THREE.Group();
  heroOsteon.position.set(-0.56, 0.56, 0.42);
  const ostOuterCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.68, 24), boneMat);
  ostOuterCyl.position.y = 0.24;
  const ostMidCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.80, 22), darkBoneMat);
  ostMidCyl.position.y = 0.34;
  const ostInnerCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.90, 20), boneMat);
  ostInnerCyl.position.y = 0.42;

  const havArt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.02, 10), artMat);
  havArt.position.set(-0.024, 0.46, 0);
  const havVein = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.02, 10), veinMat);
  havVein.position.set(0.024, 0.46, 0);

  const osteocyteMat = new THREE.MeshBasicMaterial({ color: 0x3b0764 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const oc = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), osteocyteMat);
    oc.position.set(Math.cos(a) * 0.175, 0.59, Math.sin(a) * 0.175);
    heroOsteon.add(oc);
  }
  heroOsteon.add(ostOuterCyl, ostMidCyl, ostInnerCyl, havArt, havVein);
  osteonGroup.add(heroOsteon);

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
      if (view === 'lateral') return { pos: [4.55, 0.12, 0.42], target: [0.0, 0.04, 0.35] };
      return { pos: [0.46, 0.12, 4.65], target: [0.46, 0.04, 0] };
    }
    if (sub === 'skull_bones') {
      return { pos: [0.58, 0.14, 3.85], target: [0.32, 0.0, 0] };
    }
    if (sub === 'spine_pelvis') {
      return { pos: [0.58, 0.15, 4.45], target: [0.38, 0.08, 0] };
    }
    if (sub === 'ribcage_shoulder') {
      return { pos: [0.62, 0.22, 4.25], target: [0.42, 0.10, 0] };
    }
    if (sub === 'hand_bones') {
      return { pos: [0.52, 0.08, 4.15], target: [0.38, 0.0, 0] };
    }
    if (sub === 'foot_bones') {
      return { pos: [0.46, 0.02, 4.45], target: [0.38, -0.08, 0] };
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
      skullDetailGroup.visible = state.subMode === 'skull_bones';
      spinePelvisGroup.visible = state.subMode === 'spine_pelvis';
      ribShoulderGroup.visible = state.subMode === 'ribcage_shoulder';
      handBonesGroup.visible = state.subMode === 'hand_bones';
      footGroup.visible = state.subMode === 'foot_bones';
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
