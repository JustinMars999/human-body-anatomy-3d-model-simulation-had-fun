import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';

/**
 * High-Detail Regional & Microscopic Anatomy Lab matching Reference Images 7 & 8:
 *  - 'skin_histology': 3D Cross-Section of Human Skin (Epidermis, Dermis, Hypodermis, Hair Follicle,
 *                      Arrector Pili, Sebaceous Gland, Eccrine Sweat Gland, Pacinian Corpuscle, Vessels & Nerves)
 *  - 'hand_wrist':     3D Palmar Surgical Anatomy of Hand & Wrist (Transverse Carpal Ligament / Carpal Tunnel,
 *                      Median Nerve, Flexor Tendons, Lumbricals, Abductor Pollicis Brevis, Flexor Carpi Ulnaris)
 */
export function buildSkinHandLab() {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'SkinHandLabRoot';

  const state = {
    subMode: 'skin_histology', // 'skin_histology' | 'hand_wrist'
    carpalReleased: false,
  };

  // =========================================================================
  // SUB-MODE 1: 3D SKIN HISTOLOGY CROSS-SECTION BLOCK (Reference Image 7)
  // =========================================================================
  const skinGroup = new THREE.Group();
  root.add(skinGroup);

  const W = 2.0;
  const D = 1.6;

  // 1. Epidermis (Top stratified squamous epithelium)
  const epiMat = new THREE.MeshStandardMaterial({ color: 0xf4cfb5, roughness: 0.52 });
  const epidermis = new THREE.Mesh(new THREE.BoxGeometry(W, 0.22, D), epiMat);
  epidermis.position.set(0, 0.85, 0);

  // 2. Dermis (Thick rose-pink vascular connective tissue — semi-transparent front to reveal glands!)
  const dermMat = new THREE.MeshPhysicalMaterial({
    color: 0xe68a8a,
    roughness: 0.45,
    transparent: true,
    opacity: 0.64,
    side: THREE.DoubleSide,
  });
  const dermis = new THREE.Mesh(new THREE.BoxGeometry(W * 0.995, 1.05, D * 0.995), dermMat);
  dermis.position.set(0, 0.22, 0);

  // 3. Hypodermis / Subcutaneous Adipose Tissue (Lobulated golden fat globules!)
  const fatMat = new THREE.MeshStandardMaterial({ color: 0xf6d56f, roughness: 0.42 });
  const hypoBase = new THREE.Mesh(new THREE.BoxGeometry(W, 0.36, D), new THREE.MeshStandardMaterial({ color: 0xdfa777, roughness: 0.6 }));
  hypoBase.position.set(0, -0.48, 0);
  skinGroup.add(epidermis, dermis, hypoBase);

  for (let x = -0.82; x <= 0.82; x += 0.26) {
    for (let z = -0.62; z <= 0.62; z += 0.26) {
      const lobule = new THREE.Mesh(new THREE.SphereGeometry(0.14 + Math.random() * 0.04, 12, 10), fatMat);
      lobule.position.set(x + (Math.random() - 0.5) * 0.08, -0.44 + (Math.random() - 0.5) * 0.12, z + (Math.random() - 0.5) * 0.08);
      skinGroup.add(lobule);
    }
  }

  // 4. Hair Follicles + Curved Hair Shafts + Arrector Pili Muscle + Sebaceous Glands
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.5 });
  const follicleMat = new THREE.MeshStandardMaterial({ color: 0xf7e1d3, roughness: 0.45 });
  const muscleMat = new THREE.MeshStandardMaterial({ color: 0xc23b3b, map: textures.muscle, roughness: 0.42 });
  const glandMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.38 });

  [
    [-0.55, 0.15, -0.18],
    [0.52, -0.15, -0.05],
  ].forEach(([hx, hz, tilt]) => {
    // Follicle root sheath
    const foll = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.92, 8, 14), follicleMat);
    foll.position.set(hx, 0.15, hz);
    foll.rotation.z = tilt;

    // Hair shaft curving above epidermis
    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx - tilt * 0.5, -0.25, hz),
      new THREE.Vector3(hx, 0.92, hz),
      new THREE.Vector3(hx + 0.26, 1.48, hz + 0.06),
      new THREE.Vector3(hx + 0.52, 1.72, hz + 0.1),
    ]);
    const hair = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 22, 0.032, 8, false), hairMat);

    // Arrector Pili smooth muscle pulling diagonally from follicle to papillary dermis!
    const arrector = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.52, 6, 10), muscleMat);
    arrector.position.set(hx + 0.26, 0.42, hz + 0.04);
    arrector.rotation.z = -0.78;

    // Sebaceous (Oil) Gland clusters attached to upper follicle
    for (let s = 0; s < 4; s++) {
      const acinus = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), glandMat);
      acinus.position.set(hx - 0.13 + (s % 2) * 0.06, 0.48 - Math.floor(s / 2) * 0.09, hz + 0.05);
      skinGroup.add(acinus);
    }

    skinGroup.add(foll, hair, arrector);
  });

  // 5. Eccrine Sweat Gland (Coiled ball in deep dermis + wavy duct rising to pore on epidermis!)
  const sweatMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.35 });
  const ductCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, -0.15, 0.38),
    new THREE.Vector3(0.28, -0.05, 0.32),
    new THREE.Vector3(0.14, 0.08, 0.42),
    new THREE.Vector3(0.24, 0.36, 0.36),
    new THREE.Vector3(0.18, 0.68, 0.32),
    new THREE.Vector3(0.22, 0.97, 0.34),
  ]);
  skinGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ductCurve, 36, 0.032, 10, false), sweatMat));

  // 6. Pacinian Corpuscle (Concentric onion-like vibration/pressure mechanoreceptor!)
  const pacinian = new THREE.Group();
  [0.14, 0.1, 0.06].forEach((r, idx) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.014, 8, 22),
      new THREE.MeshStandardMaterial({ color: idx === 2 ? 0xfacc15 : 0xfde047, roughness: 0.35 })
    );
    pacinian.add(ring);
  });
  pacinian.position.set(-0.02, -0.15, 0.48);
  skinGroup.add(pacinian);

  // 7. Cutaneous Vascular Plexus (Red Artery & Blue Vein) + Yellow Sensory Nerve Fiber
  const artMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.3 });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });
  const nerveMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x422006, roughness: 0.3 });

  const artCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.88, -0.42, 0.56),
    new THREE.Vector3(-0.2, -0.35, 0.52),
    new THREE.Vector3(0.05, 0.48, 0.45),
    new THREE.Vector3(0.65, -0.38, 0.58),
  ]);
  const veinCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, -0.48, 0.62),
    new THREE.Vector3(-0.14, -0.4, 0.56),
    new THREE.Vector3(0.12, 0.44, 0.5),
    new THREE.Vector3(0.72, -0.44, 0.64),
  ]);
  const nerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.4, -0.58, 0.48),
    new THREE.Vector3(-0.02, -0.15, 0.48),
    new THREE.Vector3(0.02, 0.55, 0.25),
  ]);

  skinGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(artCurve, 32, 0.028, 8, false), artMat),
    new THREE.Mesh(new THREE.TubeGeometry(veinCurve, 32, 0.028, 8, false), veinMat),
    new THREE.Mesh(new THREE.TubeGeometry(nerveCurve, 24, 0.018, 8, false), nerveMat)
  );

  // =========================================================================
  // SUB-MODE 2: PALMAR SURGICAL ANATOMY OF HAND & WRIST (Reference Image 8)
  // =========================================================================
  const handGroup = new THREE.Group();
  handGroup.visible = false;
  root.add(handGroup);

  const boneMat = new THREE.MeshStandardMaterial({ color: 0xf1eadb, map: textures.bone, roughness: 0.45 });
  const tendonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });
  const ligamentMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    roughness: 0.32,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });

  // Distal Forearm (Radius & Ulna)
  const radius = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.95, 16), boneMat);
  radius.position.set(0.18, -1.15, -0.06);
  const ulna = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.95, 16), boneMat);
  ulna.position.set(-0.18, -1.15, -0.06);
  handGroup.add(radius, ulna);

  // Carpal Arch (8 wrist bones simplified into anatomical carpal tunnel floor)
  for (let i = -1.5; i <= 1.5; i += 1) {
    const carpal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), boneMat);
    carpal.position.set(i * 0.16, -0.56, -0.08);
    handGroup.add(carpal);
  }

  // 4 Fingers (Pinky -> Index) + Flexor Tendons + 4 Lumbrical Muscles!
  const fingerX = [-0.42, -0.15, 0.14, 0.42];
  const fingerLen = [0.78, 1.02, 1.12, 0.96];
  fingerX.forEach((fx, idx) => {
    // Metacarpal + Proximal/Middle/Distal Phalanges
    const meta = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.68, 12), boneMat);
    meta.position.set(fx * 0.85, -0.08, -0.06);
    meta.rotation.z = -fx * 0.14;

    const phal = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, fingerLen[idx], 8, 12), boneMat);
    phal.position.set(fx * 1.08, 0.34 + fingerLen[idx] * 0.48, -0.04);
    phal.rotation.z = -fx * 0.12;

    // Pearly-white Flexor Digitorum Tendon gliding through Carpal Tunnel -> Fingertip!
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fx * 0.28, -1.45, 0.04),
      new THREE.Vector3(fx * 0.32, -0.56, 0.05),
      new THREE.Vector3(fx * 0.85, 0.02, 0.05),
      new THREE.Vector3(fx * 1.12, 0.32 + fingerLen[idx] * 0.82, 0.03),
    ]);
    const tendon = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 26, 0.026, 8, false), tendonMat);

    // Lumbrical Muscle (striated red muscle belly between flexor tendons!)
    const lumbrical = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.34, 6, 10), muscleMat);
    lumbrical.position.set(fx * 0.72 + 0.06, 0.04, 0.04);
    lumbrical.rotation.z = -fx * 0.18;

    handGroup.add(meta, phal, tendon, lumbrical);
  });

  // Thumb + Abductor Pollicis Brevis (Thenar Eminence!)
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.56, 8, 12), boneMat);
  thumb.position.set(0.76, 0.14, 0.02);
  thumb.rotation.z = -0.82;
  const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), muscleMat);
  thenar.scale.set(1.1, 1.45, 0.65);
  thenar.position.set(0.42, -0.22, 0.08);
  thenar.rotation.z = -0.48;

  // Flexor Carpi Ulnaris (Medial wrist flexor on pinky/ulnar side!)
  const fcu = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.78, 8, 14), muscleMat);
  fcu.position.set(-0.28, -1.08, 0.06);
  handGroup.add(thumb, thenar, fcu);

  // MEDIAN NERVE (Bright yellow nerve running through Carpal Tunnel directly beneath ligament!)
  const medianCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, -1.5, 0.085),
    new THREE.Vector3(0.02, -0.56, 0.095),
    new THREE.Vector3(0.08, -0.1, 0.09),
  ]);
  const medianTrunk = new THREE.Mesh(new THREE.TubeGeometry(medianCurve, 20, 0.032, 10, false), nerveMat);
  handGroup.add(medianTrunk);
  // Palmar digital branches to thumb, index, middle, radial half of ring finger
  [0.52, 0.38, 0.14, -0.1].forEach((tx) => {
    const br = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, -0.1, 0.09),
      new THREE.Vector3(tx * 0.85, 0.25, 0.08),
      new THREE.Vector3(tx, 0.72, 0.05),
    ]);
    handGroup.add(new THREE.Mesh(new THREE.TubeGeometry(br, 14, 0.014, 8, false), nerveMat));
  });

  // TRANSVERSE CARPAL LIGAMENT (Flexor Retinaculum) — splits cleanly during Carpal Tunnel Release!
  const tclLeft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.06), ligamentMat);
  tclLeft.position.set(-0.21, -0.54, 0.15);
  const tclRight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.06), ligamentMat);
  tclRight.position.set(0.21, -0.54, 0.15);
  handGroup.add(tclLeft, tclRight);

  const setParams = (params) => {
    if (params.subMode) {
      state.subMode = params.subMode;
      skinGroup.visible = state.subMode === 'skin_histology';
      handGroup.visible = state.subMode === 'hand_wrist';
    }
    if (typeof params.carpalReleased === 'boolean') {
      state.carpalReleased = params.carpalReleased;
    }
  };

  const update = (time, dt) => {
    const k = Math.min(1, dt * 6);
    if (handGroup.visible) {
      const split = state.carpalReleased ? 0.38 : 0.21;
      tclLeft.position.x = THREE.MathUtils.lerp(tclLeft.position.x, -split, k);
      tclRight.position.x = THREE.MathUtils.lerp(tclRight.position.x, split, k);
      // Highlight decompressed Median Nerve gently!
      nerveMat.emissiveIntensity = state.carpalReleased ? 0.8 + Math.sin(time * 4) * 0.25 : 0.3;
    }
  };

  const getTelemetry = () => ({ subMode: state.subMode, carpalReleased: state.carpalReleased });

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.35, 0.45, 3.6], target: [0, 0.05, 0] },
  };
}
